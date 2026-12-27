import fs from 'node:fs';
import { validarProduto } from '../js/utils/ProdutoValidacao.js';

const caminho = new URL('../data/produtos.json', import.meta.url);

let dados;
try {
  dados = JSON.parse(fs.readFileSync(caminho, 'utf8'));
} catch (err) {
  const mensagem = err instanceof Error ? err.message : 'Erro desconhecido.';
  console.error(`JSON inválido: ${mensagem}`);
  process.exit(1);
}

if (!Array.isArray(dados)) {
  console.error('data/produtos.json deve conter uma lista de produtos.');
  process.exit(1);
}

const ids = new Set();

dados.forEach((produto, indice) => {
  try {
    const validado = validarProduto(produto);
    if (ids.has(validado.id)) {
      throw new Error(`ID duplicado: "${validado.id}".`);
    }
    ids.add(validado.id);
  } catch (err) {
    const mensagem = err instanceof Error ? err.message : 'Dados inválidos.';
    console.error(`Produto ${indice + 1}: ${mensagem}`);
    process.exitCode = 1;
  }
});

if (!process.exitCode) {
  console.log(`${dados.length} produto(s) válido(s).`);
}
