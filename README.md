# Vitrine de Afiliados — fabionetst

Vitrine mobile-first de produtos recomendados de **Tech & Setup**, divulgados em vídeos curtos e redes sociais (Shopee e Mercado Livre).

## Stack e Arquitetura
- **Front-end:** HTML5 semântico + CSS3 + TypeScript Orientado a Objetos (sem frameworks)
- **Compilação / Dev server:** Vite (apenas para compilar TS e servir os arquivos em desenvolvimento)
- **Dados (Fase atual):** Arquivo estático `public/produtos.json`
- **Campo `preco` opcional:** só é exibido no card quando estiver preenchido.
- **Preparado para REST:** O acesso a dados fica isolado em `src/services/produtosService.ts` (`ProdutosService` / interface `IProdutosRepository`). Para migrar para API REST futuramente, basta alterar a origem da requisição ou injetar outra implementação de `IProdutosRepository`.

## Gerenciador Local de Produtos
Com o servidor de desenvolvimento rodando (`npm run dev`), abra:

```text
http://localhost:5173/admin.html
```

Por ele você pode **inserir, editar, alterar/remover preço e excluir** produtos com gravação direta em `public/produtos.json` (e também baixar uma cópia em JSON). O acesso exige login via **Supabase Auth** (mesma configuração do projeto `loterias`, definida em `src/config/AdminAuthConfig.ts`), e a API local (`/api/produtos`, definida em `plugins/produtosApiPlugin.mjs`) valida o token JWT no Supabase antes de permitir qualquer leitura/escrita. Essa API funciona **apenas em modo `dev`** e não entra no build de produção (`dist/`).

## Estrutura de Pastas
```text
vitrine-fabionetst/
├── plugins/
│   ├── produtosApiPlugin.d.mts
│   └── produtosApiPlugin.mjs
├── public/
│   └── produtos.json
├── src/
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
│   ├── admin.css
│   ├── admin.ts
│   ├── main.ts
│   ├── styles.css
│   └── vite-env.d.ts
├── admin.html
├── index.html
├── package.json
└── vite.config.ts
```

## Como executar
```bash
npm install
npm run dev
```

Para gerar o build estático em `dist/`:
```bash
npm run build
```
