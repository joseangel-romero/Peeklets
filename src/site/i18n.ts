export const LANGS = ['en', 'es', 'fr'] as const;
export type Lang = (typeof LANGS)[number];
/** Served without a prefix in the address. */
export const DEFAULT_LANG: Lang = 'en';
/** A text in every language. A missing translation is a type error. */
export type Text = Record<Lang, string>;

export const LANG_NAMES: Text = { en: 'English', es: 'Español', fr: 'Français' };
export const LOCALES: Text = { en: 'en_US', es: 'es_ES', fr: 'fr_FR' };

/** Path of a page inside the site. The default language has no prefix. */
export const pagePath = (lang: Lang, page = '') => (lang === DEFAULT_LANG ? '' : `${lang}/`) + page;

/** Prefixes a path with the address the site is served from. */
export const withBase = (path = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + path;

/** Value of the [...lang] route parameter. */
export const langParam = (lang: Lang) => (lang === DEFAULT_LANG ? undefined : lang);

/** Static paths for a page that exists once per language. */
export const langPaths = () => LANGS.map((lang) => ({ params: { lang: langParam(lang) }, props: { lang } }));

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));

export const common = {
  skip: { en: 'Skip to content', es: 'Saltar al contenido', fr: 'Aller au contenu' },
  language: { en: 'Language', es: 'Idioma', fr: 'Langue' },
  theme: { en: 'Switch between light and dark', es: 'Cambiar entre claro y oscuro', fr: 'Basculer entre clair et sombre' },
  privacy: { en: 'Privacy', es: 'Privacidad', fr: 'Confidentialité' },
  source: { en: 'Source code', es: 'Código fuente', fr: 'Code source' },
  report: { en: 'Report a problem', es: 'Informar de un problema', fr: 'Signaler un problème' },
  licences: { en: 'Licences', es: 'Licencias', fr: 'Licences' },
  expand: { en: 'Expand', es: 'Ampliar', fr: 'Agrandir' },
  reduce: { en: 'Reduce', es: 'Reducir', fr: 'Réduire' },
  height: { en: 'Height of the tool. Double-click to restore it.', es: 'Alto de la herramienta. Doble clic para restaurarlo.', fr: 'Hauteur de l’outil. Double-cliquez pour la rétablir.' },
  promise: { en: 'No account, no uploads.', es: 'Sin cuenta y sin subir archivos.', fr: 'Sans compte ni envoi de fichiers.' },
} satisfies Record<string, Text>;
