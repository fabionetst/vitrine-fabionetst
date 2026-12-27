import { ProdutoItem } from '../models/ProdutoItem.js';
import { ClipboardHelper } from '../utils/ClipboardHelper.js';
import { Icones } from '../utils/Icones.js';
import { CartaoProduto } from './CartaoProduto.js';
const TODOS = 'Todas';
const ORDEM_LOJAS = ['Shopee', 'Mercado Livre'];
const TEMPO_FEEDBACK_COPIA_MS = 2200;
export class VitrineApp {
    constructor(elementos, repositorio) {
        this.produtos = [];
        this.carregando = true;
        this.erro = null;
        this.busca = '';
        this.categoriaSelecionada = TODOS;
        this.lojaSelecionada = TODOS;
        this.feedbackCopia = null;
        this.cartoesAtuais = new Map();
        this.abortController = null;
        this.timeoutCopiaId = null;
        this.onInputBusca = () => {
            this.busca = this.els.inputBusca.value;
            this.atualizarBotaoLimparBusca();
            this.renderizarConteudo();
        };
        this.onClickLimparBusca = () => {
            this.busca = '';
            this.els.inputBusca.value = '';
            this.atualizarBotaoLimparBusca();
            this.renderizarConteudo();
            this.els.inputBusca.focus();
        };
        this.onCopiarLink = async (produto) => {
            const copiado = await ClipboardHelper.copiar(produto.link);
            const status = copiado ? 'copiado' : 'erro';
            if (this.feedbackCopia && this.feedbackCopia.id !== produto.id) {
                this.cartoesAtuais.get(this.feedbackCopia.id)?.atualizarStatusCopia(undefined);
            }
            this.feedbackCopia = { id: produto.id, status };
            this.cartoesAtuais.get(produto.id)?.atualizarStatusCopia(status);
            this.els.anuncioCopia.textContent = copiado
                ? `Link de ${produto.nome} copiado para a área de transferência.`
                : `Não foi possível copiar o link de ${produto.nome}.`;
            if (this.timeoutCopiaId !== null) {
                window.clearTimeout(this.timeoutCopiaId);
            }
            this.timeoutCopiaId = window.setTimeout(() => {
                if (this.feedbackCopia) {
                    this.cartoesAtuais.get(this.feedbackCopia.id)?.atualizarStatusCopia(undefined);
                }
                this.feedbackCopia = null;
                this.els.anuncioCopia.textContent = '';
                this.timeoutCopiaId = null;
            }, TEMPO_FEEDBACK_COPIA_MS);
        };
        this.els = elementos;
        this.repositorio = repositorio;
    }
    iniciar() {
        this.els.iconeBusca.replaceChildren(Icones.busca());
        this.els.btnLimparBusca.replaceChildren(Icones.fechar());
        this.els.inputBusca.addEventListener('input', this.onInputBusca);
        this.els.btnLimparBusca.addEventListener('click', this.onClickLimparBusca);
        this.atualizarBotaoLimparBusca();
        void this.carregarProdutos();
    }
    destruir() {
        this.abortController?.abort();
        this.abortController = null;
        if (this.timeoutCopiaId !== null) {
            window.clearTimeout(this.timeoutCopiaId);
            this.timeoutCopiaId = null;
        }
        this.els.inputBusca.removeEventListener('input', this.onInputBusca);
        this.els.btnLimparBusca.removeEventListener('click', this.onClickLimparBusca);
    }
    async carregarProdutos() {
        this.abortController?.abort();
        const controller = new AbortController();
        this.abortController = controller;
        this.carregando = true;
        this.erro = null;
        this.renderizarFiltros();
        this.renderizarConteudo();
        try {
            const lista = await this.repositorio.listar(controller.signal);
            if (controller.signal.aborted) {
                return;
            }
            this.produtos = lista;
        }
        catch (err) {
            if (controller.signal.aborted) {
                return;
            }
            this.erro =
                err instanceof Error
                    ? err.message
                    : 'Não foi possível carregar os produtos agora.';
        }
        finally {
            if (!controller.signal.aborted) {
                this.carregando = false;
                this.renderizarFiltros();
                this.renderizarConteudo();
            }
        }
    }
    obterCategorias() {
        const unicas = new Set();
        for (const produto of this.produtos) {
            if (produto.categoria) {
                unicas.add(produto.categoria);
            }
        }
        return Array.from(unicas).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    }
    obterLojas() {
        const presentes = new Set();
        for (const produto of this.produtos) {
            presentes.add(produto.loja);
        }
        return ORDEM_LOJAS.filter((loja) => presentes.has(loja));
    }
    obterProdutosFiltrados() {
        const filtros = {
            termo: this.busca,
            categoria: this.categoriaSelecionada,
            loja: this.lojaSelecionada,
        };
        return this.produtos.filter((produto) => produto.correspondeAosFiltros(filtros, TODOS));
    }
    temFiltrosAtivos() {
        return (this.busca.trim().length > 0 ||
            this.categoriaSelecionada !== TODOS ||
            this.lojaSelecionada !== TODOS);
    }
    limparFiltros() {
        this.busca = '';
        this.els.inputBusca.value = '';
        this.categoriaSelecionada = TODOS;
        this.lojaSelecionada = TODOS;
        this.atualizarBotaoLimparBusca();
        this.renderizarFiltros();
        this.renderizarConteudo();
    }
    atualizarBotaoLimparBusca() {
        this.els.btnLimparBusca.hidden = this.busca.length === 0;
    }
    renderizarFiltros() {
        const categoriasDisponiveis = this.obterCategorias();
        const lojasDisponiveis = this.obterLojas();
        if (this.categoriaSelecionada !== TODOS &&
            !categoriasDisponiveis.includes(this.categoriaSelecionada)) {
            this.categoriaSelecionada = TODOS;
        }
        if (this.lojaSelecionada !== TODOS &&
            !lojasDisponiveis.includes(this.lojaSelecionada)) {
            this.lojaSelecionada = TODOS;
        }
        const grupoCategorias = this.els.listaCategorias.closest('.filtros-grupo');
        const exibirCategorias = !this.carregando && !this.erro && categoriasDisponiveis.length > 0;
        if (grupoCategorias) {
            grupoCategorias.hidden = !exibirCategorias;
        }
        if (exibirCategorias) {
            const categorias = [TODOS, ...categoriasDisponiveis];
            const chipsCategoria = categorias.map((categoria) => {
                const ativo = this.categoriaSelecionada === categoria;
                const botao = document.createElement('button');
                botao.type = 'button';
                botao.className = ativo ? 'chip chip-ativo' : 'chip';
                botao.setAttribute('aria-pressed', String(ativo));
                botao.textContent = categoria;
                botao.addEventListener('click', () => {
                    this.categoriaSelecionada = categoria;
                    this.renderizarFiltros();
                    this.renderizarConteudo();
                });
                return botao;
            });
            this.els.listaCategorias.replaceChildren(...chipsCategoria);
        }
        else {
            this.els.listaCategorias.replaceChildren();
        }
        const grupoLojas = this.els.listaLojas.closest('.filtros-grupo');
        const exibirLojas = !this.carregando && !this.erro && lojasDisponiveis.length > 0;
        if (grupoLojas) {
            grupoLojas.hidden = !exibirLojas;
        }
        if (exibirLojas) {
            const lojas = [TODOS, ...lojasDisponiveis];
            const chipsLoja = lojas.map((loja) => {
                const ativo = this.lojaSelecionada === loja;
                const botao = document.createElement('button');
                botao.type = 'button';
                botao.className = ativo ? 'chip chip-ativo' : 'chip';
                botao.setAttribute('aria-pressed', String(ativo));
                if (loja !== TODOS) {
                    const dot = document.createElement('span');
                    dot.className = `chip-dot dot-${ProdutoItem.obterClasseLoja(loja)}`;
                    dot.setAttribute('aria-hidden', 'true');
                    botao.appendChild(dot);
                }
                botao.appendChild(document.createTextNode(loja));
                botao.addEventListener('click', () => {
                    this.lojaSelecionada = loja;
                    this.renderizarFiltros();
                    this.renderizarConteudo();
                });
                return botao;
            });
            this.els.listaLojas.replaceChildren(...chipsLoja);
        }
        else {
            this.els.listaLojas.replaceChildren();
        }
    }
    criarSkeletonCard() {
        const card = document.createElement('div');
        card.className = 'produto-card skeleton-card';
        card.setAttribute('aria-hidden', 'true');
        const midia = document.createElement('div');
        midia.className = 'skeleton-bloco skeleton-midia';
        const corpo = document.createElement('div');
        corpo.className = 'produto-corpo';
        const l1 = document.createElement('div');
        l1.className = 'skeleton-bloco skeleton-linha skeleton-linha-curta';
        const l2 = document.createElement('div');
        l2.className = 'skeleton-bloco skeleton-linha skeleton-linha-titulo';
        const l3 = document.createElement('div');
        l3.className = 'skeleton-bloco skeleton-linha';
        const l4 = document.createElement('div');
        l4.className = 'skeleton-bloco skeleton-linha';
        l4.style.width = '72%';
        const btn = document.createElement('div');
        btn.className = 'skeleton-bloco skeleton-botao';
        corpo.append(l1, l2, l3, l4, btn);
        card.append(midia, corpo);
        return card;
    }
    criarPainelEstado(opcoes) {
        const section = document.createElement('section');
        section.className = opcoes.classeExtra
            ? `estado-painel ${opcoes.classeExtra}`
            : 'estado-painel';
        if (opcoes.role) {
            section.setAttribute('role', opcoes.role);
        }
        const icone = document.createElement('span');
        icone.className = 'estado-icone';
        icone.appendChild(opcoes.icone);
        const titulo = document.createElement('h2');
        titulo.className = 'estado-titulo';
        titulo.textContent = opcoes.titulo;
        const descricao = document.createElement('p');
        descricao.className = 'estado-descricao';
        if (typeof opcoes.descricao === 'string') {
            descricao.textContent = opcoes.descricao;
        }
        else {
            descricao.append(...opcoes.descricao);
        }
        section.append(icone, titulo, descricao);
        if (opcoes.botao) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-primario';
            btn.textContent = opcoes.botao.texto;
            btn.addEventListener('click', opcoes.botao.onClick);
            section.appendChild(btn);
        }
        return section;
    }
    renderizarConteudo() {
        this.cartoesAtuais.clear();
        if (this.carregando) {
            const grid = document.createElement('section');
            grid.className = 'produtos-grid';
            grid.setAttribute('aria-label', 'Carregando produtos');
            grid.append(this.criarSkeletonCard(), this.criarSkeletonCard(), this.criarSkeletonCard());
            this.els.conteudoPrincipal.replaceChildren(grid);
            return;
        }
        if (this.erro) {
            const painelErro = this.criarPainelEstado({
                icone: Icones.alerta(),
                titulo: 'Ops! Erro ao carregar a vitrine',
                descricao: this.erro,
                classeExtra: 'estado-erro',
                role: 'alert',
                botao: {
                    texto: 'Tentar novamente',
                    onClick: () => {
                        void this.carregarProdutos();
                    },
                },
            });
            this.els.conteudoPrincipal.replaceChildren(painelErro);
            return;
        }
        if (this.produtos.length === 0) {
            const code = document.createElement('code');
            code.textContent = 'data/produtos.json';
            const painelVazio = this.criarPainelEstado({
                icone: Icones.imagem(),
                titulo: 'Nenhum produto cadastrado ainda',
                descricao: [
                    document.createTextNode('Assim que novos itens forem adicionados em '),
                    code,
                    document.createTextNode(', eles aparecerão aqui automaticamente.'),
                ],
            });
            this.els.conteudoPrincipal.replaceChildren(painelVazio);
            return;
        }
        const filtrados = this.obterProdutosFiltrados();
        const barraResumo = document.createElement('div');
        barraResumo.className = 'resumo-barra';
        const resumoTexto = document.createElement('p');
        resumoTexto.className = 'resumo-texto';
        resumoTexto.setAttribute('aria-live', 'polite');
        const totalFiltrados = document.createElement('strong');
        totalFiltrados.textContent = String(filtrados.length);
        const totalGeral = document.createElement('strong');
        totalGeral.textContent = String(this.produtos.length);
        resumoTexto.append(document.createTextNode('Exibindo '), totalFiltrados, document.createTextNode(' de '), totalGeral, document.createTextNode(this.produtos.length === 1 ? ' produto' : ' produtos'));
        barraResumo.appendChild(resumoTexto);
        if (this.temFiltrosAtivos()) {
            const btnLimpar = document.createElement('button');
            btnLimpar.type = 'button';
            btnLimpar.className = 'btn-link-limpar';
            btnLimpar.textContent = 'Limpar filtros';
            btnLimpar.addEventListener('click', () => this.limparFiltros());
            barraResumo.appendChild(btnLimpar);
        }
        if (filtrados.length === 0) {
            const painelSemResultados = this.criarPainelEstado({
                icone: Icones.busca(28),
                titulo: 'Nenhum resultado encontrado',
                descricao: 'Tente buscar por outro termo ou limpe os filtros de categoria e loja.',
                botao: {
                    texto: 'Limpar filtros',
                    onClick: () => this.limparFiltros(),
                },
            });
            painelSemResultados.style.marginTop = '0.85rem';
            this.els.conteudoPrincipal.replaceChildren(barraResumo, painelSemResultados);
            return;
        }
        const grid = document.createElement('section');
        grid.className = 'produtos-grid';
        grid.style.marginTop = '0.85rem';
        grid.setAttribute('aria-label', 'Produtos recomendados');
        for (const produto of filtrados) {
            const status = this.feedbackCopia?.id === produto.id ? this.feedbackCopia.status : undefined;
            const cartao = new CartaoProduto(produto, this.onCopiarLink, status);
            this.cartoesAtuais.set(produto.id, cartao);
            grid.appendChild(cartao.elemento);
        }
        this.els.conteudoPrincipal.replaceChildren(barraResumo, grid);
    }
}
