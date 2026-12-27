import { AdminApp, type ElementosAdmin } from './components/AdminApp.js';
import { AdminAuthService } from './services/AdminAuthService.js';
import { AdminProdutosService } from './services/AdminProdutosService.js';

function obterElemento<T extends HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (!elemento) {
    throw new Error(`Elemento obrigatório não encontrado no HTML: #${id}`);
  }
  return elemento as T;
}

const elementos: ElementosAdmin = {
  loginScreen: obterElemento<HTMLElement>('admin-login-screen'),
  loginForm: obterElemento<HTMLFormElement>('admin-login-form'),
  loginEmail: obterElemento<HTMLInputElement>('admin-email'),
  loginPassword: obterElemento<HTMLInputElement>('admin-password'),
  loginSubmit: obterElemento<HTMLButtonElement>('admin-login-submit'),
  loginStatus: obterElemento<HTMLElement>('admin-auth-status'),
  appShell: obterElemento<HTMLElement>('admin-app-shell'),
  userEmail: obterElemento<HTMLElement>('admin-user-email'),
  btnLogout: obterElemento<HTMLButtonElement>('btn-logout'),
  btnRecarregar: obterElemento<HTMLButtonElement>('btn-recarregar'),
  inputImportar: obterElemento<HTMLInputElement>('input-importar-json'),
  statusRascunho: obterElemento<HTMLElement>('status-rascunho'),
  form: obterElemento<HTMLFormElement>('form-produto'),
  formTitulo: obterElemento<HTMLElement>('form-titulo'),
  inputId: obterElemento<HTMLInputElement>('campo-id'),
  inputNome: obterElemento<HTMLInputElement>('campo-nome'),
  inputCategoria: obterElemento<HTMLInputElement>('campo-categoria'),
  datalistCategorias: obterElemento<HTMLDataListElement>('lista-categorias-sugestao'),
  selectLoja: obterElemento<HTMLSelectElement>('campo-loja'),
  inputPreco: obterElemento<HTMLInputElement>('campo-preco'),
  inputDestaque: obterElemento<HTMLInputElement>('campo-destaque'),
  inputDescricao: obterElemento<HTMLTextAreaElement>('campo-descricao'),
  inputImagem: obterElemento<HTMLInputElement>('campo-imagem'),
  inputLink: obterElemento<HTMLInputElement>('campo-link'),
  previewImagem: obterElemento<HTMLDivElement>('preview-imagem'),
  btnSalvar: obterElemento<HTMLButtonElement>('btn-salvar'),
  btnCancelar: obterElemento<HTMLButtonElement>('btn-cancelar'),
  btnBaixar: obterElemento<HTMLButtonElement>('btn-baixar-json'),
  inputBusca: obterElemento<HTMLInputElement>('busca-admin'),
  contadorProdutos: obterElemento<HTMLElement>('contador-produtos'),
  aviso: obterElemento<HTMLElement>('admin-aviso'),
  listaProdutos: obterElemento<HTMLElement>('lista-produtos'),
};

const authService = new AdminAuthService();
const produtosService = new AdminProdutosService();
const app = new AdminApp(elementos, authService, produtosService);
app.iniciar();
