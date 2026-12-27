import { ProdutoItem } from '../models/ProdutoItem.js';
import type { AdminAuthService } from '../services/AdminAuthService.js';
import type { AdminProdutosService } from '../services/AdminProdutosService.js';
import type { LojaAfiliado, Produto } from '../types/produto.js';
import { Icones } from '../utils/Icones.js';

type TipoAviso = 'sucesso' | 'erro';

export interface ElementosAdmin {
  loginScreen: HTMLElement;
  loginForm: HTMLFormElement;
  loginEmail: HTMLInputElement;
  loginPassword: HTMLInputElement;
  loginSubmit: HTMLButtonElement;
  loginStatus: HTMLElement;
  appShell: HTMLElement;
  userEmail: HTMLElement;
  btnLogout: HTMLButtonElement;
  btnRecarregar: HTMLButtonElement;
  inputImportar: HTMLInputElement;
  statusRascunho: HTMLElement;
  form: HTMLFormElement;
  formTitulo: HTMLElement;
  inputId: HTMLInputElement;
  inputNome: HTMLInputElement;
  inputCategoria: HTMLInputElement;
  datalistCategorias: HTMLDataListElement;
  selectLoja: HTMLSelectElement;
  inputPreco: HTMLInputElement;
  inputDestaque: HTMLInputElement;
  inputDescricao: HTMLTextAreaElement;
  inputImagem: HTMLInputElement;
  inputLink: HTMLInputElement;
  previewImagem: HTMLDivElement;
  btnSalvar: HTMLButtonElement;
  btnCancelar: HTMLButtonElement;
  btnBaixar: HTMLButtonElement;
  inputBusca: HTMLInputElement;
  contadorProdutos: HTMLElement;
  aviso: HTMLElement;
  listaProdutos: HTMLElement;
}

export class AdminApp {
  private readonly els: ElementosAdmin;
  private readonly auth: AdminAuthService;
  private readonly service: AdminProdutosService;

  private produtos: ProdutoItem[] = [];
  private temAlteracoesNaoExportadas = false;
  private idEmEdicao: string | null = null;
  private idConfirmandoExclusao: string | null = null;
  private idEditadoManualmente = false;
  private busca = '';
  private timeoutAvisoId: number | null = null;

  constructor(
    elementos: ElementosAdmin,
    auth: AdminAuthService,
    service: AdminProdutosService,
  ) {
    this.els = elementos;
    this.auth = auth;
    this.service = service;
  }

  public iniciar(): void {
    this.els.loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      void this.handleLogin();
    });

    this.els.btnLogout.addEventListener('click', () => {
      this.handleLogout();
    });

    this.els.btnRecarregar.addEventListener('click', () => {
      void this.recarregarOriginal();
    });

    this.els.inputImportar.addEventListener('change', () => {
      const arquivo = this.els.inputImportar.files?.[0];
      if (arquivo) {
        void this.importarJson(arquivo);
      }
      this.els.inputImportar.value = '';
    });

    this.els.form.addEventListener('submit', (event) => {
      event.preventDefault();
      this.handleSubmit();
    });

    this.els.inputNome.addEventListener('input', () => {
      if (!this.idEmEdicao && !this.idEditadoManualmente) {
        this.els.inputId.value = AdminApp.gerarSlug(this.els.inputNome.value);
      }
    });

    this.els.inputId.addEventListener('input', () => {
      this.idEditadoManualmente = true;
    });

    this.els.inputImagem.addEventListener('input', () => {
      this.atualizarPreviewImagem();
    });

    this.els.btnCancelar.addEventListener('click', () => {
      this.limparFormulario();
    });

    this.els.btnBaixar.addEventListener('click', () => {
      this.service.baixarJson(this.produtos);
      const rascunhoLimpo = this.service.limparRascunho();
      this.temAlteracoesNaoExportadas = !rascunhoLimpo;
      this.atualizarStatusRascunho();
      if (rascunhoLimpo) {
        this.mostrarAviso(
          'Arquivo produtos.json baixado. Substitua data/produtos.json no projeto para publicar.',
          'sucesso',
        );
      } else {
        this.mostrarAviso(
          'Arquivo baixado, mas não foi possível limpar o rascunho deste navegador.',
          'erro',
        );
      }
    });

    this.els.inputBusca.addEventListener('input', () => {
      this.busca = this.els.inputBusca.value;
      this.renderizarLista();
    });

    this.atualizarPreviewImagem();
    void this.restaurarSessao();
  }

  private async restaurarSessao(): Promise<void> {
    this.definirLoginOcupado(true);
    this.definirStatusLogin('Verificando sessão...', false);

    try {
      const resultado = await this.auth.restore();
      if (resultado.authenticated && resultado.email) {
        this.mostrarPainelAdmin(resultado.email);
        return;
      }
      this.mostrarTelaLogin(resultado.message, !this.auth.isConfigured);
    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : 'Erro inesperado ao verificar sessão.';
      this.mostrarTelaLogin(`Não foi possível verificar a sessão: ${mensagem}`, true);
    } finally {
      this.definirLoginOcupado(false);
    }
  }

  private async handleLogin(): Promise<void> {
    this.definirLoginOcupado(true);
    this.definirStatusLogin('Verificando acesso...', false);

    try {
      const email = await this.auth.login(
        this.els.loginEmail.value,
        this.els.loginPassword.value,
      );
      this.els.loginPassword.value = '';
      this.mostrarPainelAdmin(email);
    } catch (err) {
      this.els.loginPassword.value = '';
      const mensagem = err instanceof Error ? err.message : 'Erro ao autenticar.';
      this.definirStatusLogin(`Não foi possível entrar: ${mensagem}`, true);
    } finally {
      this.definirLoginOcupado(false);
    }
  }

  private handleLogout(): void {
    this.auth.logout();
    this.mostrarTelaLogin('Você saiu da área administrativa.', false);
  }

  private mostrarTelaLogin(mensagem: string, isErro: boolean): void {
    this.produtos = [];
    this.temAlteracoesNaoExportadas = false;
    this.idConfirmandoExclusao = null;
    this.limparFormulario();
    this.els.listaProdutos.replaceChildren();
    this.els.aviso.hidden = true;
    this.els.statusRascunho.hidden = true;
    this.els.appShell.hidden = true;
    this.els.loginScreen.hidden = false;
    this.definirStatusLogin(mensagem, isErro);
  }

  private mostrarPainelAdmin(email: string): void {
    this.els.userEmail.textContent = email;
    this.els.loginScreen.hidden = true;
    this.els.appShell.hidden = false;
    void this.carregarProdutos();
  }

  private definirLoginOcupado(ocupado: boolean): void {
    this.els.loginEmail.disabled = ocupado;
    this.els.loginPassword.disabled = ocupado;
    this.els.loginSubmit.disabled = ocupado;
  }

  private definirStatusLogin(mensagem: string, isErro: boolean): void {
    this.els.loginStatus.classList.toggle('is-error', isErro);
    this.els.loginStatus.textContent = mensagem;
  }

  private static gerarSlug(texto: string): string {
    return ProdutoItem.normalizarTexto(texto)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  private atualizarStatusRascunho(): void {
    this.els.statusRascunho.hidden = !this.temAlteracoesNaoExportadas;
  }

  private async carregarProdutos(): Promise<void> {
    this.els.listaProdutos.replaceChildren(this.criarMensagemLista('Carregando produtos...'));

    try {
      const resultado = await this.service.carregarInicial();
      this.produtos = resultado.produtos;
      this.temAlteracoesNaoExportadas = resultado.temRascunhoLocal;
      this.atualizarStatusRascunho();
      this.atualizarCategoriasDatalist();
      this.renderizarLista();
    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : 'Não foi possível carregar data/produtos.json.';
      this.els.listaProdutos.replaceChildren(this.criarMensagemLista(mensagem));
      this.mostrarAviso(mensagem, 'erro');
    }
  }

  private async recarregarOriginal(): Promise<void> {
    try {
      const produtos = await this.service.carregarOriginal();
      const rascunhoLimpo = this.service.limparRascunho();
      this.produtos = produtos;
      this.temAlteracoesNaoExportadas = !rascunhoLimpo;
      this.atualizarStatusRascunho();
      this.limparFormulario();
      this.atualizarCategoriasDatalist();
      this.renderizarLista();
      if (rascunhoLimpo) {
        this.mostrarAviso('Lista restaurada a partir de data/produtos.json.', 'sucesso');
      } else {
        this.mostrarAviso(
          'Lista restaurada nesta sessão, mas não foi possível limpar o rascunho salvo.',
          'erro',
        );
      }
    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : 'Não foi possível recarregar data/produtos.json.';
      this.mostrarAviso(mensagem, 'erro');
    }
  }

  private async importarJson(arquivo: File): Promise<void> {
    try {
      const produtos = await this.service.importarArquivo(arquivo);
      this.produtos = produtos;
      const rascunhoSalvo = this.service.salvarRascunho(produtos);
      this.temAlteracoesNaoExportadas = true;
      this.atualizarStatusRascunho();
      this.limparFormulario();
      this.atualizarCategoriasDatalist();
      this.renderizarLista();
      if (rascunhoSalvo) {
        this.mostrarAviso(
          `${produtos.length} produto(s) importado(s). Clique em "Baixar produtos.json" quando terminar.`,
          'sucesso',
        );
      } else {
        this.mostrarAviso(
          `${produtos.length} produto(s) importado(s) nesta sessão, mas o rascunho não pôde ser salvo neste navegador.`,
          'erro',
        );
      }
    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : 'Erro ao importar o arquivo JSON.';
      this.mostrarAviso(mensagem, 'erro');
    }
  }

  private mostrarAviso(mensagem: string, tipo: TipoAviso): void {
    this.els.aviso.textContent = mensagem;
    this.els.aviso.className =
      tipo === 'sucesso' ? 'admin-aviso aviso-sucesso' : 'admin-aviso aviso-erro';
    this.els.aviso.hidden = false;

    if (this.timeoutAvisoId !== null) {
      window.clearTimeout(this.timeoutAvisoId);
    }

    this.timeoutAvisoId = window.setTimeout(() => {
      this.els.aviso.hidden = true;
      this.timeoutAvisoId = null;
    }, 5000);
  }

  private lerDadosFormulario(): Produto {
    const preco = this.els.inputPreco.value.trim();
    const destaque = this.els.inputDestaque.value.trim();

    return {
      id: this.els.inputId.value.trim(),
      nome: this.els.inputNome.value.trim(),
      categoria: this.els.inputCategoria.value.trim(),
      loja: this.els.selectLoja.value as LojaAfiliado,
      ...(preco ? { preco } : {}),
      ...(destaque ? { destaque } : {}),
      descricao: this.els.inputDescricao.value.trim(),
      imagem: this.els.inputImagem.value.trim(),
      link: this.els.inputLink.value.trim(),
    };
  }

  private handleSubmit(): void {
    try {
      const dadosBrutos = this.lerDadosFormulario();
      const validado = this.service.validar(dadosBrutos, this.idEmEdicao ?? undefined);
      const item = new ProdutoItem(validado);
      const estavaEditando = this.idEmEdicao !== null;

      if (estavaEditando) {
        this.produtos = this.produtos.map((atual) =>
          atual.id === this.idEmEdicao ? item : atual,
        );
      } else {
        if (this.produtos.some((atual) => atual.id === item.id)) {
          throw new Error(`Já existe um produto com o ID "${item.id}".`);
        }
        this.produtos.push(item);
      }

      const rascunhoSalvo = this.service.salvarRascunho(this.produtos);
      this.temAlteracoesNaoExportadas = true;
      this.atualizarStatusRascunho();
      this.atualizarCategoriasDatalist();
      this.limparFormulario();
      this.renderizarLista();

      if (rascunhoSalvo) {
        this.mostrarAviso(
          estavaEditando
            ? `"${item.nome}" atualizado localmente. Baixe o produtos.json para publicar.`
            : `"${item.nome}" adicionado localmente. Baixe o produtos.json para publicar.`,
          'sucesso',
        );
      } else {
        this.mostrarAviso(
          `"${item.nome}" foi alterado nesta sessão, mas o rascunho não pôde ser salvo neste navegador.`,
          'erro',
        );
      }
    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : 'Erro ao salvar o produto.';
      this.mostrarAviso(mensagem, 'erro');
    }
  }

  private iniciarEdicao(produto: ProdutoItem): void {
    this.idEmEdicao = produto.id;
    this.idConfirmandoExclusao = null;
    this.idEditadoManualmente = true;

    this.els.formTitulo.textContent = `Editando: ${produto.nome}`;
    this.els.inputId.value = produto.id;
    this.els.inputId.readOnly = true;
    this.els.inputNome.value = produto.nome;
    this.els.inputCategoria.value = produto.categoria;
    this.els.selectLoja.value = produto.loja;
    this.els.inputPreco.value = produto.preco ?? '';
    this.els.inputDestaque.value = produto.destaque ?? '';
    this.els.inputDescricao.value = produto.descricao;
    this.els.inputImagem.value = produto.imagem;
    this.els.inputLink.value = produto.link;

    this.els.btnSalvar.textContent = 'Salvar alterações';
    this.els.btnCancelar.hidden = false;
    this.atualizarPreviewImagem();
    this.renderizarLista();

    this.els.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.els.inputNome.focus();
  }

  private limparFormulario(): void {
    this.idEmEdicao = null;
    this.idEditadoManualmente = false;

    this.els.form.reset();
    this.els.formTitulo.textContent = 'Novo produto';
    this.els.inputId.readOnly = false;
    this.els.btnSalvar.textContent = 'Adicionar produto';
    this.els.btnCancelar.hidden = true;
    this.atualizarPreviewImagem();
    this.renderizarLista();
  }

  private excluirProduto(produto: ProdutoItem): void {
    this.produtos = this.produtos.filter((item) => item.id !== produto.id);
    this.idConfirmandoExclusao = null;

    if (this.idEmEdicao === produto.id) {
      this.limparFormulario();
    }

    const rascunhoSalvo = this.service.salvarRascunho(this.produtos);
    this.temAlteracoesNaoExportadas = true;
    this.atualizarStatusRascunho();
    this.atualizarCategoriasDatalist();
    this.renderizarLista();
    if (rascunhoSalvo) {
      this.mostrarAviso(
        `"${produto.nome}" removido localmente. Baixe o produtos.json para publicar.`,
        'sucesso',
      );
    } else {
      this.mostrarAviso(
        `"${produto.nome}" foi removido nesta sessão, mas o rascunho não pôde ser salvo neste navegador.`,
        'erro',
      );
    }
  }

  private atualizarCategoriasDatalist(): void {
    const unicas = new Set<string>();
    for (const produto of this.produtos) {
      if (produto.categoria) {
        unicas.add(produto.categoria);
      }
    }

    const opcoes = Array.from(unicas)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .map((categoria) => {
        const opt = document.createElement('option');
        opt.value = categoria;
        return opt;
      });

    this.els.datalistCategorias.replaceChildren(...opcoes);
  }

  private atualizarPreviewImagem(): void {
    const url = this.els.inputImagem.value.trim();
    this.els.previewImagem.replaceChildren();

    if (!url) {
      this.els.previewImagem.append(Icones.imagem(22), this.criarSpan('Prévia da imagem'));
      return;
    }

    if (!this.service.imagemValida(url)) {
      this.els.previewImagem.append(
        Icones.alerta(20),
        this.criarSpan('URL ou caminho de imagem inválido'),
      );
      return;
    }

    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Prévia do produto';
    img.addEventListener('error', () => {
      this.els.previewImagem.replaceChildren(
        Icones.imagem(22),
        this.criarSpan('Não foi possível carregar a imagem'),
      );
    });
    this.els.previewImagem.appendChild(img);
  }

  private criarSpan(texto: string, classe?: string): HTMLSpanElement {
    const span = document.createElement('span');
    span.textContent = texto;
    if (classe) {
      span.className = classe;
    }
    return span;
  }

  private criarMensagemLista(texto: string): HTMLDivElement {
    const div = document.createElement('div');
    div.className = 'admin-lista-vazia';
    div.textContent = texto;
    return div;
  }

  private renderizarLista(): void {
    const filtrados = this.produtos.filter((produto) =>
      produto.correspondeABusca(this.busca),
    );

    this.els.contadorProdutos.textContent = `${filtrados.length} de ${this.produtos.length}`;

    if (filtrados.length === 0) {
      this.els.listaProdutos.replaceChildren(
        this.criarMensagemLista(
          this.produtos.length === 0
            ? 'Nenhum produto cadastrado ainda. Use o formulário para adicionar o primeiro.'
            : 'Nenhum produto encontrado para essa busca.',
        ),
      );
      return;
    }

    const itens = filtrados.map((produto) => this.criarItemLista(produto));
    this.els.listaProdutos.replaceChildren(...itens);
  }

  private criarItemLista(produto: ProdutoItem): HTMLElement {
    const item = document.createElement('article');
    item.className =
      this.idEmEdicao === produto.id ? 'admin-item admin-item-ativo' : 'admin-item';

    const thumb = document.createElement('div');
    thumb.className = 'admin-item-thumb';
    if (produto.imagem) {
      const img = document.createElement('img');
      img.src = produto.imagem;
      img.alt = produto.nome;
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        thumb.replaceChildren(Icones.imagem(20));
      });
      thumb.appendChild(img);
    } else {
      thumb.appendChild(Icones.imagem(20));
    }

    const info = document.createElement('div');
    info.className = 'admin-item-info';

    const topo = document.createElement('div');
    topo.className = 'admin-item-meta';
    const lojaBadge = document.createElement('span');
    lojaBadge.className = `loja-badge loja-${produto.classeLoja}`;
    const dot = document.createElement('span');
    dot.className = `chip-dot dot-${produto.classeLoja}`;
    dot.setAttribute('aria-hidden', 'true');
    lojaBadge.append(dot, document.createTextNode(produto.loja));

    topo.append(
      this.criarSpan(produto.categoria, 'produto-categoria'),
      lojaBadge,
    );

    const titulo = document.createElement('h3');
    titulo.className = 'admin-item-nome';
    titulo.textContent = produto.nome;

    const detalhes = document.createElement('div');
    detalhes.className = 'admin-item-detalhes';
    detalhes.appendChild(this.criarSpan(produto.id, 'admin-item-id'));

    if (produto.preco) {
      detalhes.appendChild(this.criarSpan(produto.preco, 'admin-item-preco'));
    }

    if (produto.destaque) {
      detalhes.appendChild(this.criarSpan(produto.destaque, 'admin-item-destaque'));
    }

    info.append(topo, titulo, detalhes);

    const acoes = document.createElement('div');
    acoes.className = 'admin-item-acoes';

    if (this.idConfirmandoExclusao === produto.id) {
      const btnConfirmar = document.createElement('button');
      btnConfirmar.type = 'button';
      btnConfirmar.className = 'btn btn-perigo btn-sm';
      btnConfirmar.textContent = 'Confirmar';
      btnConfirmar.addEventListener('click', () => {
        this.excluirProduto(produto);
      });

      const btnManter = document.createElement('button');
      btnManter.type = 'button';
      btnManter.className = 'btn btn-secundario btn-sm';
      btnManter.textContent = 'Cancelar';
      btnManter.addEventListener('click', () => {
        this.idConfirmandoExclusao = null;
        this.renderizarLista();
      });

      acoes.append(btnConfirmar, btnManter);
    } else {
      const btnEditar = document.createElement('button');
      btnEditar.type = 'button';
      btnEditar.className = 'btn btn-secundario btn-sm';
      btnEditar.textContent = 'Editar';
      btnEditar.addEventListener('click', () => this.iniciarEdicao(produto));

      const btnExcluir = document.createElement('button');
      btnExcluir.type = 'button';
      btnExcluir.className = 'btn btn-perigo-suave btn-sm';
      btnExcluir.textContent = 'Excluir';
      btnExcluir.addEventListener('click', () => {
        this.idConfirmandoExclusao = produto.id;
        this.renderizarLista();
      });

      acoes.append(btnEditar, btnExcluir);
    }

    item.append(thumb, info, acoes);
    return item;
  }
}
