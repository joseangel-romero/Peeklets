import { diffTexts, type DiffOptions } from './index';

self.onmessage = (e: MessageEvent<{ a: string; b: string; opts: DiffOptions }>) => {
  const { a, b, opts } = e.data;
  self.postMessage(diffTexts(a, b, opts));
};
