import { ProdutoItem } from '../models/ProdutoItem.js';
import type { LojaAfiliado, Produto } from '../types/produto.js';

const FONTE_PRODUTOS = './data/produtos.json';
const DRAFT_STORAGE_KEY = 'vitrine-admin-draft-v1';
const LOJAS_VALIDAS = new Set<LojaAfiliado>(['Shopee', 'Mercado Livre']);
const ID_REGEX = /^[a-z0-9][a-z0-9-]*$/;

export interface ResultadoCargaAdmin {
  produtos: ProdutoItem[];
  temRascunhoLocal: boolean;
}

export class AdminProdutosService {
  private urlHttpValida(valor: string): boolean {
    try {
      const parsed = new URL(valor);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  public validar(dados: unknown, idForcado?: string): Produto {
    if (!dados || typeof dados !== 'object') {
      throw new Error('Dados do produto inválidos.');
    }

    const bruto = dados as Record<string, unknown>;
    const texto = (campo: string): string =>
      typeof bruto[campo] === 'string' ? (bruto[campo] as string).trim() : '';

    const id = idForcado ?? texto('id');
    const nome = texto('nome');
    const categoria = texto('categoria');
    const loja = texto('loja') as LojaAfiliado;
    const descricao = texto('descricao');
    const imagem = texto('imagem');
    const link = texto('link');
    const preco = texto('preco');
    const destaque = texto('destaque');

    if (!id || !ID_REGEX.test(id)) {
      throw new Error(
        'ID inválido. Use apenas letras minúsculas, números e hífen (ex.: teclado-65).',
      );
    }
    if (!nome) {
      throw new Error('Informe o nome do produto.');
    }
    if (!categoria) {
      throw new Error('Informe a categoria.');
    }
    if (!LOJAS_VALIDAS.has(loja)) {
      throw new Error('Loja inválida. Escolha Shopee ou Mercado Livre.');
    }
    if (!descricao) {
      throw new Error('Informe a descrição.');
    }
    if (!imagem || !this.urlHttpValida(imagem)) {
      throw new Error('Informe uma URL de imagem válida (http:// ou https://).');
    }
    if (!link || !this.urlHttpValida(link)) {
      throw new Error('Informe um link de afiliado válido (http:// ou https://).');
    }

    return {
      id,
      nome,
      categoria,
      loja,
      ...(preco ? { preco } : {}),
      ...(destaque ? { destaque } : {}),
      descricao,
      imagem,
      link,
    };
  }

  private serializarLista(produtos: readonly ProdutoItem[]): Produto[] {
    return produtos.map((item) => ({
      id: item.id,
      nome: item.nome,
      categoria: item.categoria,
      loja: item.loja,
      ...(item.preco ? { preco: item.preco } : {}),
      ...(item.destaque ? { destaque: item.destaque } : {}),
      descricao: item.descricao,
      imagem: item.imagem,
      link: item.link,
    }));
  }

  private lerRascunho(): ProdutoItem[] | null {
    try {
      const salvo = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!salvo) {
        return null;
      }
      const dados: unknown = JSON.parse(salvo);
      if (!Array.isArray(dados)) {
        return null;
      }
      return dados.map((item) => new ProdutoItem(this.validar(item)));
    } catch {
      this.limparRascunho();
      return null;
    }
  }

  public salvarRascunho(produtos: readonly ProdutoItem[]): void {
    try {
      const lista = this.serializarLista(produtos);
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(lista));
    } catch {
      // Ignora erro caso localStorage esteja indisponível.
    }
  }

  public limparRascunho(): void {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignora erro caso localStorage esteja indisponível.
    }
  }

  public async carregarOriginal(signal?: AbortSignal): Promise<ProdutoItem[]> {
    const resposta = await fetch(FONTE_PRODUTOS, { signal, cache: 'no-store' });
    if (!resposta.ok) {
      throw new Error(`Falha ao carregar data/produtos.json (${resposta.status}).`);
    }

    const dados: unknown = await resposta.json();
    if (!Array.isArray(dados)) {
      return [];
    }

    return dados.map((item) => new ProdutoItem(this.validar(item)));
  }

  public async carregarInicial(signal?: AbortSignal): Promise<ResultadoCargaAdmin> {
    const rascunho = this.lerRascunho();
    if (rascunho) {
      return { produtos: rascunho, temRascunhoLocal: true };
    }

    const produtos = await this.carregarOriginal(signal);
    return { produtos, temRascunhoLocal: false };
  }

  public async importarArquivo(arquivo: File): Promise<ProdutoItem[]> {
    const texto = await arquivo.text();
    let dados: unknown;
    try {
      dados = JSON.parse(texto);
    } catch {
      throw new Error('O arquivo selecionado não contém um JSON válido.');
    }

    if (!Array.isArray(dados)) {
      throw new Error('O arquivo JSON deve conter uma lista de produtos ([...]).');
    }

    const ids = new Set<string>();
    const produtos = dados.map((item) => {
      const validado = this.validar(item);
      if (ids.has(validado.id)) {
        throw new Error(`ID duplicado encontrado no JSON: "${validado.id}".`);
      }
      ids.add(validado.id);
      return new ProdutoItem(validado);
    });

    this.salvarRascunho(produtos);
    return produtos;
  }

  public baixarJson(produtos: readonly ProdutoItem[]): void {
    const serializavel = this.serializarLista(produtos);
    const blob = new Blob([`${JSON.stringify(serializavel, null, 2)}\n`], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'produtos.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
