// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Cambiá esta URL por el dominio definitivo antes de publicar.
const SITE = 'https://accesos.app';

// https://astro.build/config
export default defineConfig({
  site: SITE,
  // Las páginas siguen siendo estáticas (rápidas + SEO). Solo /api/chat
  // corre on-demand como función serverless en Vercel (prerender = false).
  output: 'static',
  adapter: vercel(),
  integrations: [sitemap()],
  build: {
    // Inlinea CSS chico para reducir round-trips (mejor LCP).
    inlineStylesheets: 'auto',
  },
  compressHTML: true,
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
});
