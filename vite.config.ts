import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * 이 게임은 네트워크를 쓰지 않는다. 그 원칙을 문서가 아니라 브라우저가 지키게 만든다 —
 * 실수로 외부 폰트나 CDN이 섞여 들어오면 배포본에서 바로 막혀 눈에 띈다.
 *
 * 빌드에만 넣는 이유는 개발 서버 때문이다. Vite는 HMR용 인라인 스크립트를 끼워 넣는데
 * script-src 'self'에 걸려 개발이 안 된다.
 * meta로는 frame-ancestors를 쓸 수 없어 빠져 있다. 호스팅에서 헤더로 넣으면 된다.
 */
const CSP =
  "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; " +
  "script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";

const cspMeta = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      },
    ],
  },
});

export default defineConfig({
  base: './',
  plugins: [
    react(),
    cspMeta(),
    VitePWA({
      registerType: 'autoUpdate',
      // 아이콘은 프리캐시하지 않는다. 설치할 때 브라우저가 알아서 받아가는데
      // 미리 넣으면 첫 방문에 290KB를 더 받고 시작한다. 오프라인 실행에는 필요 없다.
      includeAssets: [],
      manifest: {
        name: 'Hex Refinery',
        short_name: 'Hex Refinery',
        description: '같은 색 두 개만 붙어도 터지는 육각 버블 슈터',
        lang: 'ko',
        start_url: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0C1519',
        theme_color: '#0C1519',
        icons: [
          { src: './icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: './icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html}'] },
    }),
  ],
});
