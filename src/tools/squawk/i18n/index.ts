import { fill, type Lang } from '@/site/i18n';
import en, { type Dict, type Plural } from './en';
import es from './es';
import fr from './fr';

export { fill };
export type { Dict };
export const dictionaries: Record<Lang, Dict> = { en, es, fr };

/** Writes amounts, such as “1 minute” or “20 minutes”. */
export function counter(lang: Lang) {
  const format = new Intl.NumberFormat(lang);
  return (words: Plural, n: number) => fill(words[n === 1 ? 0 : 1], { n: format.format(n) });
}
export type Count = ReturnType<typeof counter>;
