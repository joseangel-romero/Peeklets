import type { APIRoute } from 'astro';
import { mascotIcon } from '@/site/mascots';
import { toolList, type ToolId } from '@/site/tools';

export const getStaticPaths = () => toolList.map(({ id }) => ({ params: { id } }));
export const GET: APIRoute = ({ params }) => new Response(mascotIcon(params.id as ToolId), { headers: { 'Content-Type': 'image/svg+xml' } });
