import type { Lang } from '@/site/i18n';

/** Those that the model writes reasonably well. It knows more, but with too many mistakes to be useful. */
export const LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ca', 'gl', 'nl', 'pl', 'ru', 'uk', 'tr', 'sv', 'da', 'no', 'fi', 'cs', 'ro', 'el', 'hu', 'id', 'ja', 'ko', 'zh', 'ar', 'hi', 'vi'];

export function languageNames(lang: Lang): { code: string; name: string }[] {
  const names = new Intl.DisplayNames(lang, { type: 'language' });
  const name = (code: string) => { const text = names.of(code) ?? code; return text[0].toLocaleUpperCase(lang) + text.slice(1); };
  return LANGUAGES.map((code) => ({ code, name: name(code) })).sort((a, b) => a.name.localeCompare(b.name, lang));
}
export function languageName(code: string, lang: Lang): string { return new Intl.DisplayNames(lang, { type: 'language' }).of(code) ?? code; }
