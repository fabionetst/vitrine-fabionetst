import { ProdutoItem } from '../models/ProdutoItem.js';
const FONTE_PRODUTOS_PADRAO = './data/produtos.json';
export class ProdutosService {
    constructor(fonteUrl = FONTE_PRODUTOS_PADRAO) {
        this.fonteUrl = fonteUrl;
    }
    async buscarDadosBrutos(signal) {
        const resposta = await fetch(this.fonteUrl, { signal, cache: 'no-store' });
        if (!resposta.ok) {
            throw new Error(`Falha ao carregar produtos (${resposta.status})`);
        }
        const dados = await resposta.json();
        return Array.isArray(dados) ? dados : [];
    }
    async listar(signal) {
        const dados = await this.buscarDadosBrutos(signal);
        return dados.map((produto) => new ProdutoItem(produto));
    }
}
export async function listarProdutos(signal) {
    return new ProdutosService().buscarDadosBrutos(signal);
}
