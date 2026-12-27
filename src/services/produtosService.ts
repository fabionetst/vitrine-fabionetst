import { ProdutoItem } from '../models/ProdutoItem';
import type { Produto } from '../types/produto';

const FONTE_PRODUTOS_PADRAO = `${import.meta.env.BASE_URL}produtos.json`;

export interface IProdutosRepository {
  listar(signal?: AbortSignal): Promise<ProdutoItem[]>;
}

export class ProdutosService implements IProdutosRepository {
  private readonly fonteUrl: string;

  constructor(fonteUrl: string = FONTE_PRODUTOS_PADRAO) {
    this.fonteUrl = fonteUrl;
  }

  public async buscarDadosBrutos(signal?: AbortSignal): Promise<Produto[]> {
    const resposta = await fetch(this.fonteUrl, { signal });

    if (!resposta.ok) {
      throw new Error(`Falha ao carregar produtos (${resposta.status})`);
    }

    const dados: unknown = await resposta.json();
    return Array.isArray(dados) ? (dados as Produto[]) : [];
  }

  public async listar(signal?: AbortSignal): Promise<ProdutoItem[]> {
    const dados = await this.buscarDadosBrutos(signal);
    return dados.map((produto) => new ProdutoItem(produto));
  }
}

export async function listarProdutos(signal?: AbortSignal): Promise<Produto[]> {
  return new ProdutosService().buscarDadosBrutos(signal);
}
