import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 주소를 옮길 때는 여기 두 줄만 바꾼다(커스텀 도메인이면 base를 '/'로).
export const SITE = 'https://monandoll.github.io';
export const BASE = '/play/';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !page.includes('/obs/') && !page.includes(`/${(process.env.ADMIN_PATH || 'console').replace(/[^a-z0-9-]/gi, '')}/`) })],
});
