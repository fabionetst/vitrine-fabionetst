export class ProdutoItem {
    constructor(dados) {
        this.id = dados.id;
        this.nome = dados.nome;
        this.categoria = dados.categoria.trim();
        this.loja = dados.loja;
        this.preco = dados.preco?.trim() || undefined;
        this.destaque = dados.destaque?.trim() || undefined;
        this.descricao = dados.descricao;
        this.imagem = dados.imagem;
        this.link = dados.link;
        this.textoIndexado = ProdutoItem.normalizarTexto([
            dados.nome,
            dados.descricao,
            dados.categoria,
            dados.loja,
            dados.destaque ?? '',
            dados.preco ?? '',
        ].join(' '));
    }
    static normalizarTexto(valor) {
        return valor
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }
    get linkValido() {
        try {
            const parsed = new URL(this.link);
            return parsed.protocol === 'https:' || parsed.protocol === 'http:';
        }
        catch {
            return false;
        }
    }
    static obterClasseLoja(loja) {
        return loja === 'Shopee' ? 'shopee' : 'ml';
    }
    get classeLoja() {
        return ProdutoItem.obterClasseLoja(this.loja);
    }
    correspondeABusca(termo) {
        const termoNormalizado = ProdutoItem.normalizarTexto(termo);
        if (!termoNormalizado) {
            return true;
        }
        return this.textoIndexado.includes(termoNormalizado);
    }
    correspondeAosFiltros(filtros, valorTodos) {
        if (filtros.categoria !== valorTodos && this.categoria !== filtros.categoria) {
            return false;
        }
        if (filtros.loja !== valorTodos && this.loja !== filtros.loja) {
            return false;
        }
        return this.correspondeABusca(filtros.termo);
    }
}
