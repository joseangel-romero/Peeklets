import { detectLanguage, highlight, MAX_HIGHLIGHT_LENGTH } from './highlight';

export interface HighlightRequest { a: string; b: string; names: string[]; language: string }

self.onmessage = (e: MessageEvent<HighlightRequest>) => {
  const { a, b, names, language } = e.data;
  const id = language === 'auto' ? detectLanguage(names, b || a) : language;
  if (id === 'plain' || a.length + b.length > MAX_HIGHLIGHT_LENGTH) self.postMessage({ a: [], b: [] });
  else self.postMessage({ a: highlight(a, id), b: highlight(b, id) });
};
