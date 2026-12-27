import { ADMIN_AUTH_CONFIG } from '../config/AdminAuthConfig.js';
const SESSION_STORAGE_KEY = 'vitrine-admin-session-v1';
const MARGEM_EXPIRACAO_MS = 60000;
const TIMEOUT_REQUISICAO_MS = 15000;
export class AdminAuthService {
    constructor() {
        this.sessaoAtual = null;
    }
    get isConfigured() {
        try {
            const projectUrl = new URL(ADMIN_AUTH_CONFIG.projectUrl);
            return (projectUrl.protocol === 'https:' &&
                Boolean(ADMIN_AUTH_CONFIG.anonKey.trim()) &&
                Boolean(ADMIN_AUTH_CONFIG.adminEmail.trim()));
        }
        catch {
            return false;
        }
    }
    get emailAtual() {
        return this.sessaoAtual?.email ?? null;
    }
    async restore() {
        if (!this.isConfigured) {
            return {
                authenticated: false,
                message: 'A autenticação administrativa não está configurada.',
            };
        }
        let stored;
        try {
            stored = window.localStorage.getItem(SESSION_STORAGE_KEY);
        }
        catch (err) {
            return {
                authenticated: false,
                message: `Não foi possível ler a sessão salva: ${this.mensagemErro(err)}`,
            };
        }
        if (!stored) {
            return {
                authenticated: false,
                message: 'Entre com sua conta administradora para gerenciar a vitrine.',
            };
        }
        let session;
        try {
            session = this.parseStoredSession(JSON.parse(stored));
        }
        catch {
            this.clearStoredSession();
            return {
                authenticated: false,
                message: 'A sessão salva está inválida. Entre novamente.',
            };
        }
        if (!session || !this.isAdminEmail(session.email)) {
            this.clearStoredSession();
            return {
                authenticated: false,
                message: 'Entre com sua conta administradora para gerenciar a vitrine.',
            };
        }
        try {
            if (session.expiresAt <= Date.now() + MARGEM_EXPIRACAO_MS) {
                session = await this.renovarSessao(session.refreshToken);
            }
            const email = this.parseUserEmail(await this.request('user', 'GET', undefined, session.accessToken));
            if (!email || !this.isAdminEmail(email)) {
                this.clearStoredSession();
                return {
                    authenticated: false,
                    message: 'A conta conectada não está autorizada como administradora.',
                };
            }
            this.sessaoAtual = session;
            return {
                authenticated: true,
                message: 'Sessão administrativa restaurada.',
                email,
            };
        }
        catch (err) {
            this.clearStoredSession();
            return {
                authenticated: false,
                message: `Não foi possível validar a sessão: ${this.mensagemErro(err)}`,
            };
        }
    }
    async login(email, password) {
        if (!this.isConfigured) {
            throw new Error('A autenticação administrativa não está configurada.');
        }
        if (!this.isAdminEmail(email)) {
            throw new Error('Este e-mail não está autorizado como administrador.');
        }
        if (!password) {
            throw new Error('Informe a senha da conta administradora.');
        }
        const session = this.parseAuthResponse(await this.request('token?grant_type=password', 'POST', {
            email: email.trim(),
            password,
        }));
        if (!session || !this.isAdminEmail(session.email)) {
            throw new Error('Não foi possível criar uma sessão válida para o administrador.');
        }
        this.storeSession(session);
        return session.email;
    }
    async getAccessToken() {
        if (!this.sessaoAtual) {
            throw new Error('Sessão expirada. Faça login novamente.');
        }
        if (this.sessaoAtual.expiresAt <= Date.now() + MARGEM_EXPIRACAO_MS) {
            try {
                this.sessaoAtual = await this.renovarSessao(this.sessaoAtual.refreshToken);
            }
            catch {
                this.clearStoredSession();
                throw new Error('Sessão expirada. Faça login novamente.');
            }
        }
        return this.sessaoAtual.accessToken;
    }
    logout() {
        this.clearStoredSession();
    }
    async renovarSessao(refreshToken) {
        const refreshed = this.parseAuthResponse(await this.request('token?grant_type=refresh_token', 'POST', {
            refresh_token: refreshToken,
        }));
        if (!refreshed || !this.isAdminEmail(refreshed.email)) {
            throw new Error('Não foi possível renovar a sessão administrativa.');
        }
        this.storeSession(refreshed);
        return refreshed;
    }
    async request(endpoint, method, body, accessToken) {
        const projectUrl = ADMIN_AUTH_CONFIG.projectUrl.trim().replace(/\/+$/, '');
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_REQUISICAO_MS);
        const headers = {
            apikey: ADMIN_AUTH_CONFIG.anonKey.trim(),
            'Content-Type': 'application/json',
        };
        if (accessToken) {
            headers.Authorization = `Bearer ${accessToken}`;
        }
        let response;
        try {
            response = await fetch(`${projectUrl}/auth/v1/${endpoint}`, {
                method,
                headers,
                body: body ? JSON.stringify(body) : undefined,
                credentials: 'omit',
                signal: controller.signal,
            });
        }
        finally {
            window.clearTimeout(timeout);
        }
        const responseText = await response.text();
        let payload = null;
        if (responseText) {
            try {
                payload = JSON.parse(responseText);
            }
            catch {
                payload = responseText;
            }
        }
        if (!response.ok) {
            throw new Error(this.responseError(payload, response.status));
        }
        return payload;
    }
    parseAuthResponse(raw) {
        if (raw === null || typeof raw !== 'object') {
            return null;
        }
        const response = raw;
        const email = this.parseUserEmail(response.user);
        if (typeof response.access_token !== 'string' ||
            typeof response.refresh_token !== 'string' ||
            typeof response.expires_in !== 'number' ||
            !Number.isFinite(response.expires_in) ||
            response.expires_in <= 0 ||
            !email) {
            return null;
        }
        return {
            accessToken: response.access_token,
            refreshToken: response.refresh_token,
            expiresAt: Date.now() + response.expires_in * 1000,
            email,
        };
    }
    parseStoredSession(raw) {
        if (raw === null || typeof raw !== 'object') {
            return null;
        }
        const session = raw;
        if (typeof session.accessToken !== 'string' ||
            typeof session.refreshToken !== 'string' ||
            typeof session.expiresAt !== 'number' ||
            !Number.isFinite(session.expiresAt) ||
            typeof session.email !== 'string') {
            return null;
        }
        return {
            accessToken: session.accessToken,
            refreshToken: session.refreshToken,
            expiresAt: session.expiresAt,
            email: session.email,
        };
    }
    parseUserEmail(raw) {
        if (raw === null || typeof raw !== 'object') {
            return null;
        }
        const user = raw;
        return typeof user.email === 'string' ? user.email : null;
    }
    isAdminEmail(email) {
        return email.trim().toLowerCase() === ADMIN_AUTH_CONFIG.adminEmail.trim().toLowerCase();
    }
    storeSession(session) {
        this.sessaoAtual = session;
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
    clearStoredSession() {
        this.sessaoAtual = null;
        try {
            window.localStorage.removeItem(SESSION_STORAGE_KEY);
        }
        catch {
            // Ignora erro de acesso ao localStorage.
        }
    }
    responseError(payload, status) {
        if (payload !== null && typeof payload === 'object') {
            const response = payload;
            const message = response.msg ?? response.message ?? response.error_description ?? response.error;
            if (typeof message === 'string' && message.trim()) {
                return message;
            }
        }
        return `O serviço de autenticação respondeu com HTTP ${status}.`;
    }
    mensagemErro(err) {
        return err instanceof Error ? err.message : 'Erro desconhecido';
    }
}
