import { VitrineApp } from './components/VitrineApp.js';
import { ProdutosService } from './services/produtosService.js';
function obterElemento(id) {
    const elemento = document.getElementById(id);
    if (!elemento) {
        throw new Error(`Elemento obrigatório não encontrado no HTML: #${id}`);
    }
    return elemento;
}
const elementos = {
    inputBusca: obterElemento('busca-produtos'),
    btnLimparBusca: obterElemento('btn-limpar-busca'),
    iconeBusca: obterElemento('icone-busca'),
    listaCategorias: obterElemento('lista-categorias'),
    listaLojas: obterElemento('lista-lojas'),
    anuncioCopia: obterElemento('anuncio-copia'),
    conteudoPrincipal: obterElemento('conteudo-principal'),
};
const app = new VitrineApp(elementos, new ProdutosService());
app.iniciar();
