import type { APIRoute } from 'astro';
import { logo } from '@/site/logo';

export const GET: APIRoute = () =>
  new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34">${logo('#0f9d45')}</svg>`, { headers: { 'Content-Type': 'image/svg+xml' } });
