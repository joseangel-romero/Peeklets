import { LatestJob } from '@/lib/latest-job';
import type { ConvertRequest, ConvertResult } from './convert.worker';

/** AVIF needs minutes for a large photo on a slow phone. */
const LIMIT = 5 * 60_000;

export const convertJob = () => new LatestJob<ConvertRequest, ConvertResult>(
  () => new Worker(new URL('./convert.worker.ts', import.meta.url), { type: 'module' }), LIMIT);
