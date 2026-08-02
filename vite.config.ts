import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [],
      manifest: {
        name: '정련소',
        short_name: '정련소',
        description: '같은 등급을 셋 모아 합치는 육각 버블 슈터',
        lang: 'ko',
        start_url: './',
        display: 'standalone',
        background_color: '#0C1519',
        theme_color: '#0C1519',
        icons: [],
      },
      workbox: { globPatterns: ['**/*.{js,css,html}'] },
    }),
  ],
});
