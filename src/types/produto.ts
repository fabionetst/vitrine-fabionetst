export type LojaAfiliado = 'Shopee' | 'Mercado Livre';

export interface Produto {
  id: string;
  nome: string;
  categoria: string;
  loja: LojaAfiliado;
  preco?: string;
  destaque?: string;
  descricao: string;
  imagem: string;
  link: string;
}