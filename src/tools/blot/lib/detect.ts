export const KINDS = ['person', 'email', 'phone', 'id', 'iban', 'card', 'address', 'ip', 'secret', 'custom'] as const;
export type Kind = (typeof KINDS)[number];

export interface Finding {
  start: number;
  end: number;
  kind: Kind;
  text: string;
  /** The same for every way of writing the same data, so that all of them get the same label. */
  key: string;
}

// Numbers that carry their own proof

const LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
/** Spanish DNI and NIE. */
export function isSpanishId(text: string): boolean {
  const [, first, digits, letter] = /^([XYZ]?)(\d{7,8})([A-Z])$/.exec(text.replace(/[\s.-]/g, '').toUpperCase()) ?? [];
  if (!digits || digits.length !== (first ? 7 : 8)) return false;
  return LETTERS[Number((first ? 'XYZ'.indexOf(first) : '') + digits) % 23] === letter;
}
/** French social security number. */
export function isFrenchId(text: string): boolean {
  const clean = text.replace(/[\s.-]/g, '').toUpperCase();
  if (!/^[1-478]\d{4}(\d\d|2[AB])\d{8}$/.test(clean)) return false;
  const number = Number(clean.slice(0, 13).replace('2A', '19').replace('2B', '18'));
  return 97 - (number % 97) === Number(clean.slice(13));
}
export function isCard(text: string): boolean {
  const digits = text.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19 || !/^[2-6]/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const n = Number(digits[digits.length - 1 - i]) * (i % 2 ? 2 : 1);
    sum += n > 9 ? n - 9 : n;
  }
  return sum % 10 === 0;
}
export function isIban(text: string): boolean {
  const clean = text.replace(/[\s.-]/g, '').toUpperCase();
  let rest = 0;
  for (const letter of clean.slice(4) + clean.slice(0, 4)) {
    const value = parseInt(letter, 36);
    rest = (rest * (value > 9 ? 100 : 10) + value) % 97;
  }
  return rest === 1;
}
const IBAN_LENGTH: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, BY: 28, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27, GB: 22, GE: 22,
  GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18,
  NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SE: 24, SI: 19, SK: 24, SM: 27, TN: 24, TR: 26, UA: 29, VG: 24, XK: 20,
};

// Where each kind of data is looked for

type Rule = (text: string, add: (kind: Kind, start: number, end: number) => void) => void;
const each = (text: string, pattern: RegExp, react: (match: RegExpExecArray) => void) => { for (const match of text.matchAll(pattern)) react(match); };
/** Finds the part in the first group, for data that follows a word such as “DNI:”. */
const after = (kind: Kind, pattern: RegExp): Rule => (text, add) => each(text, pattern, (m) => { const at = m.index + m[0].length - m[1].length; add(kind, at, at + m[1].length); });
const whole = (kind: Kind, pattern: RegExp, proof: (text: string) => boolean = () => true): Rule => (text, add) =>
  each(text, pattern, (m) => { if (proof(m[0])) add(kind, m.index, m.index + m[0].length); });

const NAME = String.raw`\p{Lu}[\p{Ll}’']+(?:-\p{Lu}\p{Ll}+)?`;
const FULL_NAME = String.raw`${NAME}(?:[ \t]+(?:(?:de|del|de la|de los|da|du|van|von)[ \t]+)?${NAME}){0,3}`;
/** Words with a capital letter that follow a greeting but are not names. */
const NOT_NAMES = /^(?:Sir|Madam|All|Team|Everyone|Everybody|There|World|Customer|Friends?|Colleagues|Hiring|Señor(?:es|as?)?|Buen[oa]s|Todos|Equipo|Clientes?|Amig[oa]s?|Mundo|Madame|Monsieur|Messieurs|Tous|Toutes|Équipe|Clients?|Collègues|Monde|I|We|The|This|Je|Nous|Yo|El|La|Los|Las|Le|Les|Un|Una|Une)$/u;

const RULES: Rule[] = [
  whole('email', /[\p{L}\p{N}][\p{L}\p{N}._%+-]{0,63}@(?:[\p{L}\p{N}-]{1,63}\.){1,6}\p{L}{2,24}/gu),
  // Keys and passwords
  whole('secret', /\b(?:sk-[\w-]{16,}|sk_(?:live|test)_\w{16,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|glpat-[\w-]{20,}|xox[abprs]-[\w-]{10,}|A(?:KIA|SIA)[A-Z0-9]{16}|AIza[\w-]{35}|hf_\w{30,}|npm_\w{36}|eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,})/g),
  whole('secret', /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g),
  after('secret', /\b(?:password|passwd|pwd|contraseña|clave|mot de passe|api[ _-]?key|secret|token)["']?[ \t]*[:=][ \t]*["']?([^\s"',;]{4,200})/giu),
  (text, add) => each(text, /(?<![\p{L}\p{N}])([A-Z]{2})\d{2}(?:[ .-]?[A-Z0-9]){11,40}/giu, (m) => {
    const length = IBAN_LENGTH[m[1].toUpperCase()];
    let end = 0, count = 0;
    while (count < length && end < m[0].length) if (/[A-Z0-9]/i.test(m[0][end++])) count++;
    if (count === length && isIban(m[0].slice(0, end))) add('iban', m.index, m.index + end);
  }),
  whole('id', /(?<![\d.,-])[1-478][ .-]?\d{2}[ .-]?\d{2}[ .-]?(?:\d{2}|2[AB])[ .-]?\d{3}[ .-]?\d{3}[ .-]?\d{2}(?![\d-])/gi, isFrenchId),
  whole('card', /(?<![\d.,-])\d(?:[ -]?\d){12,18}(?![\d-])/g, isCard),
  whole('id', /(?<![\p{L}\p{N}])(?:[XYZ][ .-]?\d{7}|\d{8}|\d{1,2}\.\d{3}\.\d{3})[ .-]?[A-Z](?![\p{L}\p{N}])/giu, isSpanishId),
  // After its name, a number is hidden even if its letter is wrong.
  after('id', /(?<!\p{L})(?:DNI|NIF|NIE|CIF|NSS|SSN|NIN|passport|pasaporte|passeport|n[úu]mero de identidad)(?:[ \t]*(?:number|n[úu]mero|num[ée]ro|n[.ºo°]{1,2}|no\.?|#))?[ \t]*[:=]?[ \t]*((?=[\w.-]{0,12}\d{3})[A-Z0-9][A-Z0-9.-]{4,18}[A-Z0-9])/giu),
  whole('ip', /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.]*\d)/g),
  whole('ip', /(?<![\w:])(?:[\da-f]{1,4}:){3,7}(?::?[\da-f]{1,4}){1,4}(?![\w:])/gi, (t) => t.split(':').length === 8 || t.includes('::')),
  // Phones: with a country, or as they are written in Spain, France, the United Kingdom and North America
  whole('phone', /(?<![\p{L}\p{N}])(?:\+|00)[1-9]\d{0,2}(?:[ .\-/]?\(?\d{1,4}\)?){2,6}(?![\p{L}\p{N}])/gu, (t) => { const n = t.replace(/\D/g, '').length; return n >= 9 && n <= 16; }),
  whole('phone', /(?<![\p{L}\p{N}.,+-])[6-9]\d{2}(?:[ .-]?\d{3}[ .-]?\d{3}|[ .-]?\d{2}[ .-]?\d{2}[ .-]?\d{2})(?![\p{L}\p{N}]|[.,-]\d)/gu),
  whole('phone', /(?<![\p{L}\p{N}.,+-])0[1-9](?:[ .-]?\d{2}){4}(?![\p{L}\p{N}]|[.,-]\d)/gu),
  whole('phone', /(?<![\p{L}\p{N}.,+-])0\d{2,4}[ -]\d{3,4}[ -]?\d{3,4}(?![\p{L}\p{N}]|[.,-]\d)/gu),
  whole('phone', /(?<![\p{L}\p{N}.,+-])(?:\([2-9]\d{2}\)[ ]?|[2-9]\d{2}[ .-])\d{3}[ .-]\d{4}(?![\p{L}\p{N}]|[.,-]\d)/gu),
  // Streets, with their number
  whole('address', /(?<!\p{L})(?:calle|c\/|avenida|avda\.?|av\.|plaza|pza\.?|paseo|camino|carretera|ronda|travesía)[ \t]+[\p{L}\p{N}ºª.’' -]{2,50}?,?[ \t]*(?:n[.ºo°]{1,2}[ \t]*)?\d{1,4}(?!\d)(?:[ \t]*,?[ \t]*\d{1,2}[.ºª]{1,2}[ \t]*(?:[A-Z]|izq\.?|dcha\.?)?(?!\p{L}))?(?:[ \t]*,[ \t]*\d{5}(?:[ \t]+\p{Lu}\p{L}+)?)?/giu),
  whole('address', /(?<![\p{L}\p{N}])\d{1,4}(?:[ \t]?(?:bis|ter))?,?[ \t]+(?:rue|avenue|boulevard|bd|place|chemin|allée|impasse|quai|route)[ \t]+(?:(?:de|du|des|la|le|les|l’|l'|d’|d')[ \t]*){0,3}\p{Lu}[\p{L}’'-]+(?:[ \t-]\p{Lu}[\p{L}’'-]+){0,3}(?:[ \t]*,?[ \t]*\d{5}(?:[ \t]+\p{Lu}[\p{L}-]+)?)?/gu),
  whole('address', /(?<![\p{L}\p{N}])\d{1,5}[ \t]+(?:\p{Lu}[\p{L}’']+[ \t]+){1,3}(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Square|Sq|Boulevard|Blvd|Court|Ct|Way|Terrace|Close|Crescent)(?!\p{L})\.?/gu),
  // Names, only where the text says that they are names
  (text, add) => {
    const lead = String.raw`(?<!\p{L})(?:(?:[Ss]r|[Ss]ra|[Ss]rta|[Dd]r|[Dd]ra|[Mm]r|[Mm]rs|[Mm]s|D|Dña)\.|(?:Mr|Mrs|Ms|Miss|Dr|Mme|Mlle|M\.|Don|Doña|don|doña|Señora?|señora?|Monsieur|Madame|Hola|Hi|Hello|Dear|Bonjour|Cher|Chère|Querid[oa]|Estimad[oa]|[Mm]e llamo|[Ss]oy|[Mm]y name is|[Jj]e m[’']appelle)|(?:[Nn]ombre(?: y apellidos| completo)?|[Aa]pellidos|[Tt]itular|[Pp]aciente|[Nn]ame|[Ff]ull name|[Nn]om(?: complet)?|[Pp]rénom|[Ff]irmado|[Ss]igned|[Ss]igné)[ \t]*:)`;
    each(text, new RegExp(String.raw`${lead}(?:[ \t]*,)?[ \t]+(?:(?:[Ss]r|[Ss]ra|[Dd]r|[Dd]ra|D|Dña|Mr|Mrs|Ms|M)\.[ \t]+|(?:Don|Doña|Mme|Monsieur|Madame)[ \t]+)?(${FULL_NAME})`, 'gu'), (m) => {
      const words = m[1].split(/[ \t]+/);
      if (NOT_NAMES.test(words[0])) return;
      const at = m.index + m[0].length - m[1].length;
      add('person', at, at + m[1].length);
    });
  },
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The text on its own, not inside another word. Spaces and line breaks are the same. */
const exactly = (term: string, flags: string) => new RegExp(String.raw`(?<![\p{L}\p{N}])${term.trim().split(/\s+/).map(escape).join(String.raw`\s+`)}(?![\p{L}\p{N}])`, flags);

function keyOf(kind: Kind, text: string): string {
  if (kind === 'phone') return text.replace(/\D/g, '').slice(-9);
  if (kind === 'secret') return text;
  if (kind === 'person' || kind === 'custom' || kind === 'address') return text.toLowerCase().replace(/\s+/g, ' ');
  return text.toLowerCase().replace(/[\s.-]/g, (c) => (kind === 'email' || kind === 'ip' ? c : ''));
}

/** Finds personal data, in the order of the text. `terms` are words that the person wants to hide. */
export function detect(text: string, terms: string[] = []): Finding[] {
  const found: Finding[] = [];
  const add = (kind: Kind, start: number, end: number) => {
    const part = text.slice(start, end);
    found.push({ kind, start, end, text: part, key: `${kind}:${keyOf(kind, part)}` });
  };
  for (const term of terms) if (term.trim()) each(text, exactly(term, 'giu'), (m) => add('custom', m.index, m.index + m[0].length));
  for (const rule of RULES) rule(text, add);

  // A name that was recognised once is also hidden where it appears alone.
  const names = new Map(found.filter(({ kind }) => kind === 'person').map((f) => [f.key, f.text]));
  for (const [key, name] of names) {
    each(text, exactly(name, 'gu'), (m) => add('person', m.index, m.index + m[0].length));
    const [first, ...rest] = name.split(/\s+/);
    if (rest.length) for (const part of [first, rest.join(' ')]) {
      // Unless that part is a name on its own.
      if (part.length > 2 && !names.has(`person:${part.toLowerCase()}`)) each(text, exactly(part, 'gu'), (m) => found.push({ kind: 'person', start: m.index, end: m.index + m[0].length, text: m[0], key }));
    }
  }

  // Pieces that overlap become one, so that no part of any of them stays in sight. The longest gives its name.
  const order = new Map(found.map((f, i) => [f, i]));
  found.sort((a, b) => a.start - b.start || b.end - a.end || order.get(a)! - order.get(b)!);
  const out: Finding[] = [];
  for (const next of found) {
    const last = out.at(-1);
    if (!last || next.start >= last.end) { out.push(next); continue; }
    if (next.end <= last.end) continue;
    const part = text.slice(last.start, next.end);
    const { kind } = next.end - next.start > last.end - last.start ? next : last;
    out[out.length - 1] = { kind, start: last.start, end: next.end, text: part, key: `${kind}:${keyOf(kind, part)}` };
  }
  return out;
}

/** Numbers each different piece of data within its kind: Email 1, Email 2… */
export function number(findings: Finding[]): Map<string, number> {
  const count = new Map<Kind, number>();
  const numbers = new Map<string, number>();
  for (const { key, kind } of findings) {
    if (numbers.has(key)) continue;
    count.set(kind, (count.get(kind) ?? 0) + 1);
    numbers.set(key, count.get(kind)!);
  }
  return numbers;
}

/** The text without the data. `cover` says what to write in place of each piece, or `null` to leave it. */
export function replace(text: string, findings: Finding[], cover: (finding: Finding) => string | null): string {
  let out = '', at = 0;
  for (const finding of findings) {
    const mark = cover(finding);
    if (mark === null) continue;
    out += text.slice(at, finding.start) + mark;
    at = finding.end;
  }
  return out + text.slice(at);
}
