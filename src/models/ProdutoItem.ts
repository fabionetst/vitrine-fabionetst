import type { LojaAfiliado, Produto } from '../types/produto.js';

export interface FiltrosProduto {
  termo: string;
  categoria: string;
  loja: string;
}

export class ProdutoItem {
  public readonly id: string;
  public readonly nome: string;
  public readonly categoria: string;
  public readonly loja: LojaAfiliado;
  public readonly preco?: string;
  public readonly destaque?: string;
  public readonly descricao: string;
  public readonly imagem: string;
  public readonly link: string;

  private readonly textoIndexado: string;

  constructor(dados: Produto) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.categoria = dados.categoria.trim();
    this.loja = dados.loja;
    this.preco = dados.preco?.trim() || undefined;
    this.destaque = dados.destaque?.trim() || undefined;
    this.descricao = dados.descricao;
    this.imagem = dados.imagem;
    this.link = dados.link;

    this.textoIndexado = ProdutoItem.normalizarTexto(
      [
        dados.nome,
        dados.descricao,
        dados.categoria,
        dados.loja,
        dados.destaque ?? '',
        dados.preco ?? '',
      ].join(' '),
    );
  }

  public static normalizarTexto(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  public get linkValido(): boolean {
    try {
      const parsed = new URL(this.link);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  public static obterClasseLoja(loja: LojaAfiliado): string {
    return loja === 'Shopee' ? 'shopee' : 'ml';
  }

  public get classeLoja(): string {
    return ProdutoItem.obterClasseLoja(this.loja);
  }

  public correspondeABusca(termo: string): boolean {
    const termoNormalizado = ProdutoItem.normalizarTexto(termo);
    if (!termoNormalizado) {
      return true;
    }
    return this.textoIndexado.includes(termoNormalizado);
  }

  public correspondeAosFiltros(filtros: FiltrosProduto, valorTodos: string): boolean {
    if (filtros.categoria !== valorTodos && this.categoria !== filtros.categoria) {
      return false;
    }

    if (filtros.loja !== valorTodos && this.loja !== filtros.loja) {
      return false;
    }

    return this.correspondeABusca(filtros.termo);
  }
}
