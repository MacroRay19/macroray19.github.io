import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import remarkWikilinks from './src/plugins/remark-wikilinks.mjs';

// Tailwind 4 is wired CSS-first (see src/styles/global.css); the Vite plugin
// is what actually compiles the @import 'tailwindcss' entry.
// Astro 7: remark plugins go on the markdown processor, not markdown.remarkPlugins.
export default defineConfig({
  integrations: [mdx(), sitemap()],
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({ remarkPlugins: [remarkWikilinks] }),
    shikiConfig: { theme: 'github-dark-dimmed', wrap: true },
  },
  vite: { plugins: [tailwindcss()] },
  site: 'https://macroray19.github.io/',
});
