import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// Static site; only /api/lead runs as a Vercel function.
export default defineConfig({
  site: 'https://roneperformance.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  adapter: vercel(),
  devToolbar: { enabled: false },
  integrations: [sitemap({
    filter: p => !/\/(api|blog)\//.test(p) && !p.endsWith('/404/'),
    customPages: ['https://roneperformance.com/studio/'],
  })],
});
