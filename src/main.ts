import { VitrineApp, type ElementosVitrine } from './components/VitrineApp';
import { ProdutosService } from './services/produtosService';
import './styles.css';

function obterElemento<T extends HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (!elemento) {
    throw new Error(`Elemento obrigatório não encontrado no HTML: #${id}`);
  }
  return elemento as T;
}

const elementos: ElementosVitrine = {
  inputBusca: obterElemento<HTMLInputElement>('busca-produtos'),
  btnLimparBusca: obterElemento<HTMLButtonElement>('btn-limpar-busca'),
  iconeBusca: obterElemento<HTMLElement>('icone-busca'),
  listaCategorias: obterElemento<HTMLElement>('lista-categorias'),
  listaLojas: obterElemento<HTMLElement>('lista-lojas'),
  anuncioCopia: obterElemento<HTMLElement>('anuncio-copia'),
  conteudoPrincipal: obterElemento<HTMLElement>('conteudo-principal'),
};

const app = new VitrineApp(elementos, new ProdutosService());
app.iniciar();
