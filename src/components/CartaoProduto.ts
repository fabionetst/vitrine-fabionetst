import type { ProdutoItem } from '../models/ProdutoItem.js';
import { Icones } from '../utils/Icones.js';

export type StatusCopia = 'copiado' | 'erro';

export class CartaoProduto {
  private readonly produto: ProdutoItem;
  private readonly onCopiarLink: (produto: ProdutoItem) => void;
  private readonly botaoCopiar: HTMLButtonElement;
  public readonly elemento: HTMLElement;

  constructor(
    produto: ProdutoItem,
    onCopiarLink: (produto: ProdutoItem) => void,
    statusCopia?: StatusCopia,
  ) {
    this.produto = produto;
    this.onCopiarLink = onCopiarLink;
    this.botaoCopiar = this.criarBotaoCopiar();
    this.elemento = this.construirCard();
    this.atualizarStatusCopia(statusCopia);
  }

  public atualizarStatusCopia(status?: StatusCopia): void {
    this.botaoCopiar.replaceChildren();

    if (status === 'copiado') {
      this.botaoCopiar.className = 'btn btn-secundario btn-copiado';
      this.botaoCopiar.setAttribute('aria-label', `Link de ${this.produto.nome} copiado`);
      this.botaoCopiar.append(Icones.check(), this.criarTexto('Copiado!'));
      return;
    }

    if (status === 'erro') {
      this.botaoCopiar.className = 'btn btn-secundario btn-erro-copia';
      this.botaoCopiar.setAttribute(
        'aria-label',
        `Erro ao copiar link de ${this.produto.nome}`,
      );
      this.botaoCopiar.append(Icones.alerta(16), this.criarTexto('Falhou'));
      return;
    }

    this.botaoCopiar.className = 'btn btn-secundario';
    this.botaoCopiar.setAttribute('aria-label', `Copiar link de ${this.produto.nome}`);
    this.botaoCopiar.append(Icones.copiar(), this.criarTexto('Copiar link'));
  }

  private criarTexto(conteudo: string): HTMLSpanElement {
    const span = document.createElement('span');
    span.textContent = conteudo;
    return span;
  }

  private criarBotaoCopiar(): HTMLButtonElement {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.disabled = !this.produto.linkValido;
    botao.addEventListener('click', () => {
      this.onCopiarLink(this.produto);
    });
    return botao;
  }

  private criarMidia(): HTMLDivElement {
    const midia = document.createElement('div');
    midia.className = 'produto-midia';

    if (this.produto.imagem) {
      const img = document.createElement('img');
      img.src = this.produto.imagem;
      img.alt = this.produto.nome;
      img.className = 'produto-imagem';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => {
        img.replaceWith(this.criarFallbackImagem());
      });
      midia.appendChild(img);
    } else {
      midia.appendChild(this.criarFallbackImagem());
    }

    if (this.produto.destaque) {
      const selo = document.createElement('span');
      selo.className = 'produto-destaque';
      selo.textContent = this.produto.destaque;
      midia.appendChild(selo);
    }

    return midia;
  }

  private criarFallbackImagem(): HTMLDivElement {
    const fallback = document.createElement('div');
    fallback.className = 'produto-imagem-fallback';
    fallback.setAttribute('role', 'img');
    fallback.setAttribute('aria-label', `Sem imagem para ${this.produto.nome}`);

    fallback.append(Icones.imagem(), this.criarTexto('Imagem indisponível'));
    return fallback;
  }

  private criarAcoes(): HTMLDivElement {
    const acoes = document.createElement('div');
    acoes.className = 'produto-acoes';

    if (this.produto.linkValido) {
      const link = document.createElement('a');
      link.href = this.produto.link;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'btn btn-primario';
      link.setAttribute(
        'aria-label',
        `Ver oferta de ${this.produto.nome} na ${this.produto.loja}`,
      );
      link.append(this.criarTexto('Ver oferta'), Icones.linkExterno());
      acoes.appendChild(link);
    } else {
      const desabilitado = document.createElement('button');
      desabilitado.type = 'button';
      desabilitado.className = 'btn btn-desabilitado';
      desabilitado.disabled = true;
      desabilitado.textContent = 'Link indisponível';
      acoes.appendChild(desabilitado);
    }

    acoes.appendChild(this.botaoCopiar);
    return acoes;
  }

  private construirCard(): HTMLElement {
    const card = document.createElement('article');
    card.className = 'produto-card';

    const corpo = document.createElement('div');
    corpo.className = 'produto-corpo';

    const meta = document.createElement('div');
    meta.className = 'produto-meta';

    const categoria = document.createElement('span');
    categoria.className = 'produto-categoria';
    categoria.textContent = this.produto.categoria;

    const lojaBadge = document.createElement('span');
    lojaBadge.className = `loja-badge loja-${this.produto.classeLoja}`;

    const dot = document.createElement('span');
    dot.className = `chip-dot dot-${this.produto.classeLoja}`;
    dot.setAttribute('aria-hidden', 'true');

    lojaBadge.append(dot, document.createTextNode(this.produto.loja));
    meta.append(categoria, lojaBadge);

    const nome = document.createElement('h2');
    nome.className = 'produto-nome';
    nome.textContent = this.produto.nome;

    const descricao = document.createElement('p');
    descricao.className = 'produto-descricao';
    descricao.textContent = this.produto.descricao;

    corpo.append(meta, nome, descricao);

    if (this.produto.preco) {
      const preco = document.createElement('p');
      preco.className = 'produto-preco';
      preco.textContent = this.produto.preco;
      corpo.appendChild(preco);
    }

    corpo.appendChild(this.criarAcoes());
    card.append(this.criarMidia(), corpo);
    return card;
  }
}
