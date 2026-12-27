import { ProdutoItem } from '../models/ProdutoItem.js';
import { validarProduto } from '../utils/ProdutoValidacao.js';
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
        if (!Array.isArray(dados)) {
            throw new Error('O arquivo data/produtos.json deve conter uma lista de produtos.');
        }
        const ids = new Set();
        return dados.map((item, indice) => {
            try {
                const validado = validarProduto(item);
                if (ids.has(validado.id)) {
                    throw new Error(`ID duplicado: "${validado.id}".`);
                }
                ids.add(validado.id);
                return validado;
            }
            catch (err) {
                const mensagem = err instanceof Error ? err.message : 'Dados inválidos.';
                throw new Error(`Produto ${indice + 1}: ${mensagem}`);
            }
        });
    }
    async listar(signal) {
        const dados = await this.buscarDadosBrutos(signal);
        return dados.map((produto) => new ProdutoItem(produto));
    }
}
export async function listarProdutos(signal) {
    return new ProdutosService().buscarDadosBrutos(signal);
}
