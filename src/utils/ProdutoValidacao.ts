import type { LojaAfiliado, Produto } from '../types/produto.js';

export const LOJAS_VALIDAS = new Set<LojaAfiliado>(['Shopee', 'Mercado Livre']);
export const ID_REGEX = /^[a-z0-9][a-z0-9-]*$/;

export function urlHttpValida(valor: string): boolean {
  try {
    const parsed = new URL(valor);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function imagemValida(valor: string): boolean {
  if (!valor) {
    return false;
  }

  if (urlHttpValida(valor)) {
    return true;
  }

  if (
    valor.startsWith('//') ||
    valor.startsWith('/') ||
    valor.includes('\\') ||
    /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(valor)
  ) {
    return false;
  }

  const semPrefixo = valor.startsWith('./') ? valor.slice(2) : valor;
  const caminho = semPrefixo.split(/[?#]/, 1)[0];
  if (!caminho) {
    return false;
  }

  const segmentos = caminho.split('/');
  return !segmentos.some((segmento) => segmento === '' || segmento === '..');
}

export function validarProduto(dados: unknown, idForcado?: string): Produto {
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
  if (!imagem || !imagemValida(imagem)) {
    throw new Error(
      'Informe uma URL (http:// ou https://) ou um caminho relativo válido (ex.: ./imgs/produto.webp).',
    );
  }
  if (!link || !urlHttpValida(link)) {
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
