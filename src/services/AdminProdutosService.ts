import { ProdutoItem } from '../models/ProdutoItem';
import type { Produto } from '../types/produto';
import type { AdminAuthService } from './AdminAuthService';

const API_PRODUTOS = '/api/produtos';

interface RespostaErro {
  erro?: string;
}

export class AdminProdutosService {
  private readonly auth: AdminAuthService;
  private onNaoAutorizado?: (mensagem: string) => void;

  constructor(auth: AdminAuthService) {
    this.auth = auth;
  }

  public setOnNaoAutorizado(callback: (mensagem: string) => void): void {
    this.onNaoAutorizado = callback;
  }

  private async headersAutenticados(comJson = false): Promise<Record<string, string>> {
    const token = await this.auth.getAccessToken();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (comJson) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  }

  private async extrairErro(resposta: Response, padrao: string): Promise<string> {
    try {
      const json = (await resposta.json()) as RespostaErro;
      if (json && typeof json.erro === 'string' && json.erro.trim()) {
        return json.erro;
      }
    } catch {
      // Usa mensagem padrão se a resposta não for JSON.
    }
    return `${padrao} (${resposta.status})`;
  }

  private async verificarResposta(resposta: Response, padrao: string): Promise<void> {
    if (resposta.ok) {
      return;
    }

    const mensagem = await this.extrairErro(resposta, padrao);
    if (resposta.status === 401 || resposta.status === 403) {
      this.auth.logout();
      this.onNaoAutorizado?.(mensagem);
    }
    throw new Error(mensagem);
  }

  public async listar(signal?: AbortSignal): Promise<ProdutoItem[]> {
    const headers = await this.headersAutenticados(false);
    const resposta = await fetch(API_PRODUTOS, {
      headers,
      signal,
      cache: 'no-store',
    });

    await this.verificarResposta(resposta, 'Falha ao carregar produtos');

    const dados: unknown = await resposta.json();
    if (!Array.isArray(dados)) {
      return [];
    }
    return (dados as Produto[]).map((produto) => new ProdutoItem(produto));
  }

  public async criar(produto: Produto): Promise<ProdutoItem> {
    const headers = await this.headersAutenticados(true);
    const resposta = await fetch(API_PRODUTOS, {
      method: 'POST',
      headers,
      body: JSON.stringify(produto),
    });

    await this.verificarResposta(resposta, 'Falha ao cadastrar produto');

    const criado = (await resposta.json()) as Produto;
    return new ProdutoItem(criado);
  }

  public async atualizar(id: string, produto: Produto): Promise<ProdutoItem> {
    const headers = await this.headersAutenticados(true);
    const resposta = await fetch(`${API_PRODUTOS}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(produto),
    });

    await this.verificarResposta(resposta, 'Falha ao atualizar produto');

    const atualizado = (await resposta.json()) as Produto;
    return new ProdutoItem(atualizado);
  }

  public async excluir(id: string): Promise<void> {
    const headers = await this.headersAutenticados(false);
    const resposta = await fetch(`${API_PRODUTOS}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
    });

    await this.verificarResposta(resposta, 'Falha ao excluir produto');
  }

  public baixarJson(produtos: readonly ProdutoItem[]): void {
    const serializavel: Produto[] = produtos.map((item) => ({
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
