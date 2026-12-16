import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/das-mei/',
  plugins: [
    // Sem este plugin o @import 'tailwindcss' não gera utilidade nenhuma:
    // o app abria sem estilo (auditoria de design 16/12/2026).
    tailwindcss(),
    react(),
    VitePWA({
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'],
      manifest: {
        background_color: '#ECFDF5',
        description:
          'DAS do MEI em dia — situação, vencimentos e risco de exclusão do Simples Nacional, offline, em pt-BR.',
        display: 'standalone',
        icons: [
          {
            purpose: 'any',
            sizes: '192x192',
            src: 'icons/icon-192.png',
            type: 'image/png',
          },
          {
            purpose: 'any',
            sizes: '512x512',
            src: 'icons/icon-512.png',
            type: 'image/png',
          },
          {
            purpose: 'maskable',
            sizes: '512x512',
            src: 'icons/maskable-512.png',
            type: 'image/png',
          },
        ],
        lang: 'pt-BR',
        name: 'DAS do MEI em dia',
        short_name: 'DAS MEI',
        start_url: '/das-mei/',
        theme_color: '#065F46',
      },
      registerType: 'autoUpdate',
      workbox: {
        // A29 (baseline): o service worker só cacheia o shell e os assets
        // públicos versionados. Não há API, login nem dado por usuário —
        // todo dado do MEI vive no IndexedDB do aparelho e nunca entra no
        // Cache Storage. O `navigateFallback` padrão serve o `index.html`
        // pré-cacheado (o shell público do app) para a navegação offline.
        globIgnores: [
          '**/*-cyrillic-*.woff2',
          '**/*-greek-*.woff2',
          '**/*-vietnamese-*.woff2',
        ],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
    }),
  ],
});
