import type { APIRoute } from 'astro';
import { texts } from '@/home/texts';
import { withBase } from '@/site/i18n';

export const GET: APIRoute = () =>
  new Response(JSON.stringify({
    name: 'Peeklets', short_name: 'Peeklets', description: texts.description.en,
    start_url: withBase(), scope: withBase(), display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
    icons: [192, 512].map((s) => ({ src: withBase(`icon-${s}.png`), sizes: `${s}x${s}`, type: 'image/png' })),
  }), { headers: { 'Content-Type': 'application/manifest+json' } });
