import { defineConfig } from 'vite';
import { produtosApiPlugin } from './plugins/produtosApiPlugin.mjs';

export default defineConfig({
  plugins: [produtosApiPlugin()],
});
