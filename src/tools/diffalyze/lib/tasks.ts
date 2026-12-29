import { LatestJob } from '@/lib/latest-job';
import type { DiffOptions, DiffResult } from './diff';
import type { LineToken } from './highlight';
import type { HighlightRequest } from './highlight.worker';
import type { ImageRequest, ImageResult } from './image.worker';

export const diffJob = new LatestJob<{ a: string; b: string; opts: DiffOptions }, DiffResult>(
  () => new Worker(new URL('./diff/worker.ts', import.meta.url), { type: 'module' }), 20_000);

export const highlightJob = new LatestJob<HighlightRequest, { a: LineToken[][]; b: LineToken[][] }>(
  () => new Worker(new URL('./highlight.worker.ts', import.meta.url), { type: 'module' }), 10_000);

export const imageJob = new LatestJob<ImageRequest, ImageResult>(
  () => new Worker(new URL('./image.worker.ts', import.meta.url), { type: 'module' }), 60_000);
