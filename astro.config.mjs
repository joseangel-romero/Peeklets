import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';
import { defineConfig } from 'astro/config';
import licenses from './integrations/licenses.mjs';
import offline from './integrations/offline.mjs';
import pdfMaps from './integrations/pdf-maps.mjs';
import pdfWorker from './integrations/pdf-worker.mjs';
import speechModel from './integrations/speech-model.mjs';
import { DEFAULT_LANG, LANGS } from './src/site/i18n.ts';
import { toolList } from './src/site/tools.ts';

// The deploy workflow passes the real address from the GitHub Pages settings, so links stay right
// with or without a custom domain. GitHub reports an http origin unless HTTPS is enforced; the site
// is always served over https.
const site = (process.env.SITE_URL || 'https://joseangel-romero.github.io').replace(/^http:/, 'https:');
const base = (process.env.BASE_PATH ?? '/Peeklets') || '/';
const unfinished = toolList.filter((tool) => !tool.ready).map((tool) => tool.id);
const themeScript = readFileSync(new URL('./src/site/theme.js', import.meta.url), 'utf8');

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  integrations: [
    svelte(),
    sitemap({ i18n: { defaultLocale: DEFAULT_LANG, locales: Object.fromEntries(LANGS.map((l) => [l, l])) }, filter: (page) => !page.split('/').some((part) => part === '404' || unfinished.includes(part)) }),
    pdfMaps(),
    speechModel(),
    licenses(),
    offline(),
  ],
  // Workers load their large libraries on demand, which needs modules.
  vite: {
    plugins: [pdfWorker()],
    worker: { format: 'es', plugins: () => [pdfWorker()] },
    optimizeDeps: { exclude: ['@jsquash/avif', '@jsquash/jpeg', '@jsquash/webp', 'onnxruntime-web', 'pdfjs-dist/build/pdf.worker.mjs'] },
  },
  security: {
    // Enforces the privacy promise: a page may only talk to its own origin.
    csp: {
      directives: [
        "default-src 'self'", "img-src 'self' blob: data:", "font-src 'self' data:", "worker-src 'self' blob:",
        "connect-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'none'",
      ],
      scriptDirective: { hashes: [`sha256-${createHash('sha256').update(themeScript).digest('base64')}`] },
    },
  },
});
