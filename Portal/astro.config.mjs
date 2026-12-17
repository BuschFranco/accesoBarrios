// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Cambiá esta URL por el dominio definitivo antes de publicar.
const SITE = 'https://accesos.app';

// En GitHub Pages (GITHUB_PAGES=true) se publica como sitio 100% estático bajo
// /<repo>/portal, sin adapter de Vercel (el chat demo /api/chat no corre ahí).
const isPages = process.env.GITHUB_PAGES === 'true';
const PAGES_BASE = process.env.PAGES_BASE || '/accesoBarrios/portal';

// https://astro.build/config
export default defineConfig({
  site: isPages ? 'https://buschfranco.github.io' : SITE,
  base: isPages ? PAGES_BASE : undefined,
  // Las páginas siguen siendo estáticas (rápidas + SEO). Solo /api/chat
  // corre on-demand como función serverless en Vercel (prerender = false).
  output: 'static',
  adapter: isPages ? undefined : vercel(),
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
