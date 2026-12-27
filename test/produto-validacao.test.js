import test from 'node:test';
import assert from 'node:assert/strict';
import {
  imagemValida,
  urlHttpValida,
  validarProduto,
} from '../js/utils/ProdutoValidacao.js';

const produtoValido = {
  id: 'produto-teste',
  nome: 'Produto teste',
  categoria: 'Periféricos',
  loja: 'Shopee',
  preco: 'R$ 99,90',
  descricao: 'Descrição do produto.',
  imagem: './imgs/produto.webp',
  link: 'https://shopee.com.br/produto',
};

test('aceita produto válido com caminho local de imagem', () => {
  assert.deepEqual(validarProduto(produtoValido), produtoValido);
});

test('rejeita ID inválido', () => {
  assert.throws(
    () => validarProduto({ ...produtoValido, id: 'Produto Inválido' }),
    /ID inválido/,
  );
});

test('rejeita loja fora das opções', () => {
  assert.throws(
    () => validarProduto({ ...produtoValido, loja: 'Outra loja' }),
    /Loja inválida/,
  );
});

test('rejeita caminho de imagem inseguro', () => {
  assert.equal(imagemValida('../imgs/produto.webp'), false);
  assert.equal(imagemValida('/imgs/produto.webp'), false);
  assert.equal(imagemValida('javascript:alert(1)'), false);
});

test('aceita URL HTTP ou HTTPS', () => {
  assert.equal(urlHttpValida('https://example.com'), true);
  assert.equal(urlHttpValida('http://example.com'), true);
  assert.equal(urlHttpValida('javascript:alert(1)'), false);
});
