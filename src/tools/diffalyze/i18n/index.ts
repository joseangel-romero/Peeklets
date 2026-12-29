import { pagePath as path, type Lang } from '@/site/i18n';
import en, { type Dict } from './en';
import es from './es';
import fr from './fr';

export { fill, LANGS, withBase, type Lang } from '@/site/i18n';
export type { Dict };
export const dictionaries: Record<Lang, Dict> = { en, es, fr };

export const PAGE_PATHS = { text: '', images: 'images/', documents: 'documents/' } as const;
export type PageId = keyof typeof PAGE_PATHS;
export const pagePath = (lang: Lang, page: PageId) => path(lang, `diffalyze/${PAGE_PATHS[page]}`);
