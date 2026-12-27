import { ProdutoItem } from '../models/ProdutoItem.js';
import type { Produto } from '../types/produto.js';
import { validarProduto } from '../utils/ProdutoValidacao.js';

const FONTE_PRODUTOS_PADRAO = './data/produtos.json';

export interface IProdutosRepository {
  listar(signal?: AbortSignal): Promise<ProdutoItem[]>;
}

export class ProdutosService implements IProdutosRepository {
  private readonly fonteUrl: string;

  constructor(fonteUrl: string = FONTE_PRODUTOS_PADRAO) {
    this.fonteUrl = fonteUrl;
  }

  public async buscarDadosBrutos(signal?: AbortSignal): Promise<Produto[]> {
    const resposta = await fetch(this.fonteUrl, { signal, cache: 'no-store' });

    if (!resposta.ok) {
      throw new Error(`Falha ao carregar produtos (${resposta.status})`);
    }

    const dados: unknown = await resposta.json();
    if (!Array.isArray(dados)) {
      throw new Error('O arquivo data/produtos.json deve conter uma lista de produtos.');
    }

    const ids = new Set<string>();
    return dados.map((item, indice) => {
      try {
        const validado = validarProduto(item);
        if (ids.has(validado.id)) {
          throw new Error(`ID duplicado: "${validado.id}".`);
        }
        ids.add(validado.id);
        return validado;
      } catch (err) {
        const mensagem = err instanceof Error ? err.message : 'Dados inválidos.';
        throw new Error(`Produto ${indice + 1}: ${mensagem}`);
      }
    });
  }

  public async listar(signal?: AbortSignal): Promise<ProdutoItem[]> {
    const dados = await this.buscarDadosBrutos(signal);
    return dados.map((produto) => new ProdutoItem(produto));
  }
}

export async function listarProdutos(signal?: AbortSignal): Promise<Produto[]> {
  return new ProdutosService().buscarDadosBrutos(signal);
}
