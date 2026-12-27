import { AdminApp } from './components/AdminApp.js';
import { AdminAuthService } from './services/AdminAuthService.js';
import { AdminProdutosService } from './services/AdminProdutosService.js';
function obterElemento(id) {
    const elemento = document.getElementById(id);
    if (!elemento) {
        throw new Error(`Elemento obrigatório não encontrado no HTML: #${id}`);
    }
    return elemento;
}
const elementos = {
    loginScreen: obterElemento('admin-login-screen'),
    loginForm: obterElemento('admin-login-form'),
    loginEmail: obterElemento('admin-email'),
    loginPassword: obterElemento('admin-password'),
    loginSubmit: obterElemento('admin-login-submit'),
    loginStatus: obterElemento('admin-auth-status'),
    appShell: obterElemento('admin-app-shell'),
    userEmail: obterElemento('admin-user-email'),
    btnLogout: obterElemento('btn-logout'),
    btnRecarregar: obterElemento('btn-recarregar'),
    inputImportar: obterElemento('input-importar-json'),
    statusRascunho: obterElemento('status-rascunho'),
    form: obterElemento('form-produto'),
    formTitulo: obterElemento('form-titulo'),
    inputId: obterElemento('campo-id'),
    inputNome: obterElemento('campo-nome'),
    inputCategoria: obterElemento('campo-categoria'),
    datalistCategorias: obterElemento('lista-categorias-sugestao'),
    selectLoja: obterElemento('campo-loja'),
    inputPreco: obterElemento('campo-preco'),
    inputDestaque: obterElemento('campo-destaque'),
    inputDescricao: obterElemento('campo-descricao'),
    inputImagem: obterElemento('campo-imagem'),
    inputLink: obterElemento('campo-link'),
    previewImagem: obterElemento('preview-imagem'),
    btnSalvar: obterElemento('btn-salvar'),
    btnCancelar: obterElemento('btn-cancelar'),
    btnBaixar: obterElemento('btn-baixar-json'),
    inputBusca: obterElemento('busca-admin'),
    contadorProdutos: obterElemento('contador-produtos'),
    aviso: obterElemento('admin-aviso'),
    listaProdutos: obterElemento('lista-produtos'),
};
const authService = new AdminAuthService();
const produtosService = new AdminProdutosService();
const app = new AdminApp(elementos, authService, produtosService);
app.iniciar();
