import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  server: {
    // Em desenvolvimento, /api vai para o backend na AWS por HTTPS (evita CORS).
    // ATENÇÃO: esse backend é o de PRODUÇÃO (dados reais). Para testar com a API rodando na sua
    // máquina, defina API_PROXY_TARGET, ex.: API_PROXY_TARGET=http://localhost:8081 npm run dev
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'https://api.xepamais.com.br',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
