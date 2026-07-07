import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import pagefind from 'astro-pagefind';

export default defineConfig({
  site: 'https://example.pages.dev', // 部署后替换为正式域名
  integrations: [react(), pagefind()],
  vite: { plugins: [tailwindcss()] },
});
