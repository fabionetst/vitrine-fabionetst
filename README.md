# Vitrine de Afiliados — fabionetst

Vitrine mobile-first de produtos recomendados de **Tech & Setup**, divulgados em vídeos curtos e redes sociais (Shopee e Mercado Livre).

## Stack e Arquitetura
- **100% estática:** HTML5 semântico + CSS3 + JavaScript (ES Modules) + TypeScript Orientado a Objetos
- **Sem framework e sem Node em produção:** o `tsc` apenas compila os arquivos de `src/` para `js/` antes do deploy
- **Dados (Fase atual):** arquivo estático `data/produtos.json`
- **Campo `preco` opcional:** só é exibido no card quando estiver preenchido
- **Preparado para REST:** o acesso a dados fica isolado em `src/services/produtosService.ts` (`ProdutosService` / interface `IProdutosRepository`)

## Estrutura de Pastas
```text
vitrine-fabionetst/
├── css/
│   ├── admin.css
│   └── styles.css
├── data/
│   └── produtos.json
├── js/                  # Gerado por `npx tsc` (usado pelo navegador e GitHub Pages)
├── src/                 # Código-fonte TypeScript Orientado a Objetos
│   ├── components/
│   │   ├── AdminApp.ts
│   │   ├── CartaoProduto.ts
│   │   └── VitrineApp.ts
│   ├── config/
│   │   └── AdminAuthConfig.ts
│   ├── models/
│   │   └── ProdutoItem.ts
│   ├── services/
│   │   ├── AdminAuthService.ts
│   │   ├── AdminProdutosService.ts
│   │   └── produtosService.ts
│   ├── types/
│   │   └── produto.ts
│   ├── utils/
│   │   ├── ClipboardHelper.ts
│   │   └── Icones.ts
│   ├── admin.ts
│   └── main.ts
├── admin.html           # Gerenciador estático (login + exportar JSON)
├── index.html           # Vitrine pública
├── package.json         # Apenas TypeScript (`tsc`) para compilação
└── tsconfig.json
```

## Como compilar o TypeScript
Sempre que alterar qualquer arquivo em `src/`, recompile para `js/`:

```bash
npx tsc
```
*(Ou `npm run build`, que executa `tsc`.)*

## Como visualizar localmente
Como o projeto é estático, basta abrir `index.html` com a extensão **Live Server (Go Live)** do VS Code, ou usar qualquer servidor HTTP estático:

```bash
python3 -m http.server 8000
```

- **Vitrine:** `http://localhost:8000/index.html`
- **Gerenciador:** `http://localhost:8000/admin.html`

## Validação e testes

Antes de publicar alterações no catálogo, execute:

```bash
npm run validate
npm test
```

O comando `validate` verifica o build e o conteúdo de `data/produtos.json`, incluindo campos obrigatórios, lojas, URLs e IDs duplicados.

## Gerenciador de Produtos (`admin.html`)
Por ser um site 100% estático, o navegador não sobrescreve arquivos do projeto diretamente:
O login administrativo controla apenas o acesso à interface do gerenciador neste navegador. Ele não altera o modelo estático nem publica o catálogo automaticamente.

1. Acesse `admin.html` e entre com sua conta administradora.
2. Adicione, edite, altere/remova preço ou exclua produtos (rascunho salvo automaticamente no navegador).
3. Clique em **Baixar produtos.json** e substitua `data/produtos.json` no repositório.
4. Execute `npm run validate`.
5. Faça `git commit` e `git push`.

## Deploy no GitHub Pages
Todos os caminhos são relativos (`./css/...`, `./js/...`, `./data/produtos.json`), então **funciona direto no GitHub Pages** sem bundler nem GitHub Actions de build:
1. Envie o repositório (incluindo a pasta `js/`) para o GitHub.
2. Em **Settings → Pages**, escolha **Deploy from a branch** → branch `main` → pasta `/ (root)`.
