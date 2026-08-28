// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { SITE } from './src/config/site.ts';

// Static output → Cloudflare Pages sert simplement /dist.
// Aucun runtime serveur → coût nul, cache CDN maximal.
export default defineConfig({
  site: SITE.url,
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  i18n: {
    defaultLocale: 'fr',
    locales: ['fr', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    mdx(),
    sitemap({
      // On exclut les pages "brouillon" éventuelles.
      filter: (page) => !page.includes('/draft/'),
    }),
  ],
  vite: {
    // Cast : Astro épingle une version interne de Vite, différente de celle sur
    // laquelle @tailwindcss/vite est typé. Les shapes sont compatibles au runtime,
    // seul le type strict diverge → cast propre plutôt que @ts-ignore aveugle.
    plugins: [/** @type {any} */ (tailwindcss())],
  },
  markdown: {
    // Shiki thème sombre custom — voir styles/global.css pour l'accent à gauche.
    shikiConfig: {
      theme: 'github-dark-dimmed',
      wrap: false,
    },
  },
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },
  experimental: {},
});
