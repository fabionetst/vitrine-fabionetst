import { ADMIN_AUTH_CONFIG } from '../config/AdminAuthConfig.js';

export interface AdminAuthResult {
  authenticated: boolean;
  message: string;
  email?: string;
}

interface StoredAdminSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  email: string;
}

const SESSION_STORAGE_KEY = 'vitrine-admin-session-v1';
const MARGEM_EXPIRACAO_MS = 60_000;
const TIMEOUT_REQUISICAO_MS = 15_000;

export class AdminAuthService {
  private sessaoAtual: StoredAdminSession | null = null;

  public get isConfigured(): boolean {
    try {
      const projectUrl = new URL(ADMIN_AUTH_CONFIG.projectUrl);
      return (
        projectUrl.protocol === 'https:' &&
        Boolean(ADMIN_AUTH_CONFIG.anonKey.trim()) &&
        Boolean(ADMIN_AUTH_CONFIG.adminEmail.trim())
      );
    } catch {
      return false;
    }
  }

  public get emailAtual(): string | null {
    return this.sessaoAtual?.email ?? null;
  }

  public async restore(): Promise<AdminAuthResult> {
    if (!this.isConfigured) {
      return {
        authenticated: false,
        message: 'A autenticação administrativa não está configurada.',
      };
    }

    let stored: string | null;
    try {
      stored = window.localStorage.getItem(SESSION_STORAGE_KEY);
    } catch (err) {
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

    let session: StoredAdminSession | null;
    try {
      session = this.parseStoredSession(JSON.parse(stored) as unknown);
    } catch {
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

      const email = this.parseUserEmail(
        await this.request('user', 'GET', undefined, session.accessToken),
      );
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
    } catch (err) {
      this.clearStoredSession();
      return {
        authenticated: false,
        message: `Não foi possível validar a sessão: ${this.mensagemErro(err)}`,
      };
    }
  }

  public async login(email: string, password: string): Promise<string> {
    if (!this.isConfigured) {
      throw new Error('A autenticação administrativa não está configurada.');
    }
    if (!this.isAdminEmail(email)) {
      throw new Error('Este e-mail não está autorizado como administrador.');
    }
    if (!password) {
      throw new Error('Informe a senha da conta administradora.');
    }

    const session = this.parseAuthResponse(
      await this.request('token?grant_type=password', 'POST', {
        email: email.trim(),
        password,
      }),
    );

    if (!session || !this.isAdminEmail(session.email)) {
      throw new Error('Não foi possível criar uma sessão válida para o administrador.');
    }

    this.storeSession(session);
    return session.email;
  }

  public async getAccessToken(): Promise<string> {
    if (!this.sessaoAtual) {
      throw new Error('Sessão expirada. Faça login novamente.');
    }

    if (this.sessaoAtual.expiresAt <= Date.now() + MARGEM_EXPIRACAO_MS) {
      try {
        this.sessaoAtual = await this.renovarSessao(this.sessaoAtual.refreshToken);
      } catch {
        this.clearStoredSession();
        throw new Error('Sessão expirada. Faça login novamente.');
      }
    }

    return this.sessaoAtual.accessToken;
  }

  public logout(): void {
    this.clearStoredSession();
  }

  private async renovarSessao(refreshToken: string): Promise<StoredAdminSession> {
    const refreshed = this.parseAuthResponse(
      await this.request('token?grant_type=refresh_token', 'POST', {
        refresh_token: refreshToken,
      }),
    );

    if (!refreshed || !this.isAdminEmail(refreshed.email)) {
      throw new Error('Não foi possível renovar a sessão administrativa.');
    }

    this.storeSession(refreshed);
    return refreshed;
  }

  private async request(
    endpoint: string,
    method: 'GET' | 'POST',
    body?: Record<string, string>,
    accessToken?: string,
  ): Promise<unknown> {
    const projectUrl = ADMIN_AUTH_CONFIG.projectUrl.trim().replace(/\/+$/, '');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_REQUISICAO_MS);

    const headers: Record<string, string> = {
      apikey: ADMIN_AUTH_CONFIG.anonKey.trim(),
      'Content-Type': 'application/json',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    let response: Response;
    try {
      response = await fetch(`${projectUrl}/auth/v1/${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        credentials: 'omit',
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timeout);
    }

    const responseText = await response.text();
    let payload: unknown = null;
    if (responseText) {
      try {
        payload = JSON.parse(responseText) as unknown;
      } catch {
        payload = responseText;
      }
    }

    if (!response.ok) {
      throw new Error(this.responseError(payload, response.status));
    }
    return payload;
  }

  private parseAuthResponse(raw: unknown): StoredAdminSession | null {
    if (raw === null || typeof raw !== 'object') {
      return null;
    }
    const response = raw as Record<string, unknown>;
    const email = this.parseUserEmail(response.user);
    if (
      typeof response.access_token !== 'string' ||
      typeof response.refresh_token !== 'string' ||
      typeof response.expires_in !== 'number' ||
      !Number.isFinite(response.expires_in) ||
      response.expires_in <= 0 ||
      !email
    ) {
      return null;
    }

    return {
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
      expiresAt: Date.now() + response.expires_in * 1000,
      email,
    };
  }

  private parseStoredSession(raw: unknown): StoredAdminSession | null {
    if (raw === null || typeof raw !== 'object') {
      return null;
    }
    const session = raw as Record<string, unknown>;
    if (
      typeof session.accessToken !== 'string' ||
      typeof session.refreshToken !== 'string' ||
      typeof session.expiresAt !== 'number' ||
      !Number.isFinite(session.expiresAt) ||
      typeof session.email !== 'string'
    ) {
      return null;
    }

    return {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
      email: session.email,
    };
  }

  private parseUserEmail(raw: unknown): string | null {
    if (raw === null || typeof raw !== 'object') {
      return null;
    }
    const user = raw as Record<string, unknown>;
    return typeof user.email === 'string' ? user.email : null;
  }

  private isAdminEmail(email: string): boolean {
    return email.trim().toLowerCase() === ADMIN_AUTH_CONFIG.adminEmail.trim().toLowerCase();
  }

  private storeSession(session: StoredAdminSession): void {
    this.sessaoAtual = session;
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  private clearStoredSession(): void {
    this.sessaoAtual = null;
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignora erro de acesso ao localStorage.
    }
  }

  private responseError(payload: unknown, status: number): string {
    if (payload !== null && typeof payload === 'object') {
      const response = payload as Record<string, unknown>;
      const message =
        response.msg ?? response.message ?? response.error_description ?? response.error;
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }
    return `O serviço de autenticação respondeu com HTTP ${status}.`;
  }

  private mensagemErro(err: unknown): string {
    return err instanceof Error ? err.message : 'Erro desconhecido';
  }
}
