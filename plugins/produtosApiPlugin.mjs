import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const LOJAS_VALIDAS = new Set(['Shopee', 'Mercado Livre']);
const MAX_BODY_BYTES = 1024 * 1024;
const ID_REGEX = /^[a-z0-9][a-z0-9-]*$/;

function enviarJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function urlHttpValida(valor) {
  try {
    const parsed = new URL(valor);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function textoLimpo(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function extrairCampoConfig(conteudo, chave) {
  const regex = new RegExp(`${chave}\\s*:\\s*['"]([^'"]+)['"]`);
  const match = conteudo.match(regex);
  return match ? match[1].trim() : '';
}

async function lerConfigAuth(configPath) {
  const conteudo = await readFile(configPath, 'utf-8');
  const projectUrl = extrairCampoConfig(conteudo, 'projectUrl').replace(/\/+$/, '');
  const anonKey = extrairCampoConfig(conteudo, 'anonKey');
  const adminEmail = extrairCampoConfig(conteudo, 'adminEmail');

  if (!projectUrl || !anonKey || !adminEmail) {
    throw new Error('Configuração de autenticação incompleta.');
  }

  return { projectUrl, anonKey, adminEmail };
}

async function verificarAcessoAdmin(req, configPath) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, erro: 'Acesso não autorizado. Faça login.' };
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { ok: false, status: 401, erro: 'Token de acesso ausente. Faça login.' };
  }

  const config = await lerConfigAuth(configPath);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  let response;
  try {
    response = await fetch(`${config.projectUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });
  } catch {
    return {
      ok: false,
      status: 502,
      erro: 'Não foi possível validar o token de acesso.',
    };
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 401,
      erro: 'Sessão inválida ou expirada. Faça login novamente.',
    };
  }

  const user = await response.json();
  const email =
    user && typeof user === 'object' && typeof user.email === 'string'
      ? user.email.trim().toLowerCase()
      : '';

  if (!email || email !== config.adminEmail.toLowerCase()) {
    return {
      ok: false,
      status: 403,
      erro: 'Esta conta não tem permissão para administrar a vitrine.',
    };
  }

  return { ok: true, email };
}

function validarProduto(dados, idForcado) {
  if (!dados || typeof dados !== 'object') {
    return { erro: 'Dados do produto inválidos.' };
  }

  const id = idForcado ?? textoLimpo(dados.id);
  const nome = textoLimpo(dados.nome);
  const categoria = textoLimpo(dados.categoria);
  const loja = textoLimpo(dados.loja);
  const descricao = textoLimpo(dados.descricao);
  const imagem = textoLimpo(dados.imagem);
  const link = textoLimpo(dados.link);
  const preco = textoLimpo(dados.preco);
  const destaque = textoLimpo(dados.destaque);

  if (!id || !ID_REGEX.test(id)) {
    return {
      erro: 'ID inválido. Use apenas letras minúsculas, números e hífen (ex.: teclado-65).',
    };
  }
  if (!nome) {
    return { erro: 'Informe o nome do produto.' };
  }
  if (!categoria) {
    return { erro: 'Informe a categoria.' };
  }
  if (!LOJAS_VALIDAS.has(loja)) {
    return { erro: 'Loja inválida. Escolha Shopee ou Mercado Livre.' };
  }
  if (!descricao) {
    return { erro: 'Informe a descrição.' };
  }
  if (!imagem || !urlHttpValida(imagem)) {
    return { erro: 'Informe uma URL de imagem válida (http:// ou https://).' };
  }
  if (!link || !urlHttpValida(link)) {
    return { erro: 'Informe um link de afiliado válido (http:// ou https://).' };
  }

  const produto = {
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

  return { produto };
}

function lerCorpoJson(req) {
  return new Promise((resolvePromise, rejectPromise) => {
    let tamanho = 0;
    const partes = [];

    req.on('data', (chunk) => {
      tamanho += chunk.length;
      if (tamanho > MAX_BODY_BYTES) {
        rejectPromise(new Error('Corpo da requisição excedeu o limite permitido.'));
        req.destroy();
        return;
      }
      partes.push(chunk);
    });

    req.on('end', () => {
      const texto = Buffer.concat(partes).toString('utf-8');
      if (!texto.trim()) {
        rejectPromise(new Error('Corpo JSON vazio.'));
        return;
      }
      try {
        resolvePromise(JSON.parse(texto));
      } catch {
        rejectPromise(new Error('JSON inválido.'));
      }
    });

    req.on('error', rejectPromise);
  });
}

async function lerListaProdutos(arquivoPath) {
  try {
    const conteudo = await readFile(arquivoPath, 'utf-8');
    const dados = JSON.parse(conteudo);
    return Array.isArray(dados) ? dados : [];
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function salvarListaProdutos(arquivoPath, lista) {
  await writeFile(arquivoPath, `${JSON.stringify(lista, null, 2)}\n`, 'utf-8');
}

export function produtosApiPlugin() {
  return {
    name: 'vitrine-produtos-api',
    configureServer(server) {
      const arquivoPath = resolve(server.config.root, 'public/produtos.json');
      const authConfigPath = resolve(server.config.root, 'src/config/AdminAuthConfig.ts');

      server.middlewares.use(async (req, res, next) => {
        const urlBruta = req.url ?? '';
        const pathname = urlBruta.split('?')[0];

        if (pathname !== '/api/produtos' && !pathname.startsWith('/api/produtos/')) {
          next();
          return;
        }

        const method = (req.method ?? 'GET').toUpperCase();

        try {
          const auth = await verificarAcessoAdmin(req, authConfigPath);
          if (!auth.ok) {
            enviarJson(res, auth.status, { erro: auth.erro });
            return;
          }

          if (pathname === '/api/produtos' && method === 'GET') {
            const lista = await lerListaProdutos(arquivoPath);
            enviarJson(res, 200, lista);
            return;
          }

          if (pathname === '/api/produtos' && method === 'POST') {
            const body = await lerCorpoJson(req);
            const resultado = validarProduto(body);
            if (resultado.erro) {
              enviarJson(res, 400, { erro: resultado.erro });
              return;
            }

            const lista = await lerListaProdutos(arquivoPath);
            if (lista.some((item) => item && item.id === resultado.produto.id)) {
              enviarJson(res, 409, {
                erro: `Já existe um produto com o ID "${resultado.produto.id}".`,
              });
              return;
            }

            lista.push(resultado.produto);
            await salvarListaProdutos(arquivoPath, lista);
            enviarJson(res, 201, resultado.produto);
            return;
          }

          if (pathname.startsWith('/api/produtos/')) {
            const id = decodeURIComponent(pathname.slice('/api/produtos/'.length));
            if (!id || id.includes('/')) {
              enviarJson(res, 400, { erro: 'ID inválido na URL.' });
              return;
            }

            if (method === 'PUT') {
              const body = await lerCorpoJson(req);
              const resultado = validarProduto(body, id);
              if (resultado.erro) {
                enviarJson(res, 400, { erro: resultado.erro });
                return;
              }

              const lista = await lerListaProdutos(arquivoPath);
              const indice = lista.findIndex((item) => item && item.id === id);
              if (indice === -1) {
                enviarJson(res, 404, { erro: `Produto "${id}" não encontrado.` });
                return;
              }

              lista[indice] = resultado.produto;
              await salvarListaProdutos(arquivoPath, lista);
              enviarJson(res, 200, resultado.produto);
              return;
            }

            if (method === 'DELETE') {
              const lista = await lerListaProdutos(arquivoPath);
              const novaLista = lista.filter((item) => item && item.id !== id);
              if (novaLista.length === lista.length) {
                enviarJson(res, 404, { erro: `Produto "${id}" não encontrado.` });
                return;
              }

              await salvarListaProdutos(arquivoPath, novaLista);
              enviarJson(res, 200, { ok: true, id });
              return;
            }
          }

          enviarJson(res, 405, { erro: 'Método não permitido.' });
        } catch (err) {
          const mensagem =
            err instanceof Error ? err.message : 'Erro interno ao processar produtos.';
          enviarJson(res, 500, { erro: mensagem });
        }
      });
    },
  };
}
