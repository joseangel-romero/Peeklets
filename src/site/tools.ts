import { pagePath, withBase, type Lang, type Text } from './i18n.ts';

/** What a person may have at hand. Everything up to `audio` can also be recognised from a file. */
export const KINDS = ['image', 'pdf', 'word', 'text', 'csv', 'json', 'audio', 'link', 'meeting'] as const;
export type Kind = (typeof KINDS)[number];

export interface Tool {
  name: string;
  /** One sentence: what it does. */
  does: Text;
  accepts: readonly Kind[];
  /** Without it, the tool is shown as under construction. */
  ready?: boolean;
  /** Pages of the tool that suit one kind better than its first page. */
  pages?: Partial<Record<Kind, string>>;
}

/** Every tool, in the order it is shown. To launch one, set `ready`. */
export const tools = {
  diffalyze: {
    name: 'Diffalyze',
    does: {
      en: 'Compares two texts, images or documents and shows what changed.',
      es: 'Compara dos textos, imágenes o documentos y muestra qué ha cambiado.',
      fr: 'Compare deux textes, images ou documents et montre ce qui a changé.',
    },
    accepts: ['image', 'pdf', 'word', 'text', 'csv', 'json'],
    ready: true,
    pages: { image: 'images/', pdf: 'documents/', word: 'documents/' },
  },
  puff: {
    name: 'Puff',
    does: {
      en: 'Shrinks, converts and cleans images before you send or publish them.',
      es: 'Reduce, convierte y limpia imágenes antes de enviarlas o publicarlas.',
      fr: 'Allège, convertit et nettoie les images avant de les envoyer ou de les publier.',
    },
    accepts: ['image'],
    ready: true,
  },
  blot: {
    name: 'Blot',
    does: {
      en: 'Hides personal data in texts, screenshots and PDFs before you share them.',
      es: 'Oculta datos personales en textos, capturas y PDF antes de compartirlos.',
      fr: 'Masque les données personnelles des textes, captures et PDF avant de les partager.',
    },
    accepts: ['text', 'image', 'pdf'],
    ready: true,
  },
  sheaf: {
    name: 'Sheaf',
    does: {
      en: 'Joins, splits, sorts and rotates PDF pages.',
      es: 'Une, separa, ordena y gira páginas de PDF.',
      fr: 'Réunit, sépare, trie et fait pivoter les pages de PDF.',
    },
    accepts: ['pdf'],
    ready: true,
  },
  comb: {
    name: 'Comb',
    does: {
      en: 'Repairs CSV files: duplicates, columns, separators and broken accents.',
      es: 'Arregla archivos CSV: duplicados, columnas, separadores y acentos rotos.',
      fr: 'Répare les fichiers CSV : doublons, colonnes, séparateurs et accents abîmés.',
    },
    accepts: ['csv'],
    ready: true,
  },
  braces: {
    name: 'Braces',
    does: {
      en: 'Tidies, checks and converts JSON, and explains errors in plain words.',
      es: 'Ordena, revisa y convierte JSON, y explica los errores con palabras claras.',
      fr: 'Range, vérifie et convertit le JSON, et explique les erreurs simplement.',
    },
    accepts: ['json'],
    ready: true,
  },
  hoot: {
    name: 'Hoot',
    does: {
      en: 'Finds a reasonable time to meet across several countries.',
      es: 'Encuentra una hora razonable para reunirse entre varios países.',
      fr: 'Trouve une heure raisonnable pour se réunir entre plusieurs pays.',
    },
    accepts: ['meeting'],
    ready: true,
  },
  quirk: {
    name: 'Quirk',
    does: {
      en: 'Creates and reads QR codes that never expire.',
      es: 'Crea y lee códigos QR que no caducan.',
      fr: 'Crée et lit des codes QR qui n’expirent jamais.',
    },
    accepts: ['link', 'image'],
    ready: true,
    pages: { image: 'read/' },
  },
  squawk: {
    name: 'Squawk',
    does: {
      en: 'Turns audio into text without sending the recording anywhere.',
      es: 'Pasa audio a texto sin enviar la grabación a ningún sitio.',
      fr: 'Transcrit l’audio en texte sans envoyer l’enregistrement.',
    },
    accepts: ['audio'],
    ready: true,
  },
} as const satisfies Record<string, Tool>;

export type ToolId = keyof typeof tools;
/** Every tool, with its id. */
export const toolList = (Object.entries(tools) as [ToolId, Tool][]).map(([id, tool]) => ({ id, ...tool }));

/** Address of a tool, on the page that suits what the person has. */
export function toolUrl(id: ToolId, lang: Lang, kind?: Kind) {
  const { pages }: Tool = tools[id];
  return withBase(pagePath(lang, `${id}/${(kind && pages?.[kind]) ?? ''}`));
}

const EXTENSIONS: [Kind, RegExp][] = [
  ['image', /\.(png|jpe?g|webp|avif|gif|svg|bmp|heic|heif|tiff?)$/i],
  ['pdf', /\.pdf$/i],
  ['word', /\.docx$/i],
  ['csv', /\.(csv|tsv)$/i],
  ['json', /\.(json|jsonc|json5|geojson)$/i],
  ['audio', /\.(mp3|wav|m4a|ogg|opus|flac|aac)$/i],
  ['text', /\.(txt|md|log|xml|ya?ml|html?|css|[cm]?[jt]sx?|py|sql|sh|java|cs|go|rs|php|rb)$/i],
];

/** Recognises a file by its name, then by its declared type. The content is never read. */
export function kindOf(name: string, type = ''): Kind | null {
  const known = EXTENSIONS.find(([, pattern]) => pattern.test(name));
  if (known) return known[0];
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('audio/')) return 'audio';
  if (type.startsWith('text/')) return 'text';
  return null;
}
