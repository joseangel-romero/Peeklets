/** What a QR code says: builds the text for each kind of content and understands it back. */

export interface Wifi { name: string; password: string; security: 'WPA' | 'WEP' | 'nopass'; hidden: boolean }
export const CONTACT_FIELDS = ['first', 'last', 'phone', 'email', 'company', 'website'] as const;
export type Contact = Record<(typeof CONTACT_FIELDS)[number], string>;

/** The full address of a link, or an empty text while it is not one yet. */
export function buildLink(value: string): string {
  const text = value.trim();
  if (!text || /\s/.test(text)) return '';
  // In example.com:8080, what comes before the colon is not a scheme.
  const full = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(text) ? text : `https://${text}`;
  try {
    const { protocol, hostname } = new URL(full);
    return /^https?:$/.test(protocol) && /[^.]\.[^.]|^localhost$|^\[/.test(hostname) ? full : '';
  } catch { return ''; }
}

const escapeWifi = (text: string) => text.replace(/[\\;,:"]/g, '\\$&');
export function buildWifi({ name, password, security, hidden }: Wifi): string {
  if (!name || (security !== 'nopass' && !password)) return '';
  return `WIFI:T:${security};S:${escapeWifi(name)};${security === 'nopass' ? '' : `P:${escapeWifi(password)};`}${hidden ? 'H:true;' : ''};`;
}

const escapeCard = (text: string) => text.trim().replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
export function buildContact(contact: Contact): string {
  const c = Object.fromEntries(CONTACT_FIELDS.map((key) => [key, escapeCard(contact[key])])) as Contact;
  const name = [c.first, c.last].filter(Boolean).join(' ') || c.company;
  if (!name || !(c.phone || c.email || c.website || c.company)) return '';
  // Version 3.0 is the one that phones understand best.
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:${c.last};${c.first};;;`, `FN:${name}`,
    c.company && `ORG:${c.company}`, c.phone && `TEL;TYPE=CELL:${c.phone}`, c.email && `EMAIL:${c.email}`, c.website && `URL:${c.website}`,
    'END:VCARD'].filter(Boolean).join('\r\n');
}

export type LinkWarning = 'insecure' | 'lookalike' | 'disguised' | 'short';
export type Content =
  | { type: 'link'; url: string; host: string; warnings: LinkWarning[] }
  | { type: 'wifi'; wifi: Wifi }
  | { type: 'contact'; name: string; details: string[]; card: string }
  | { type: 'text' };

/** Services that hide the final address. Only the best known: the warning is a help, not a filter. */
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'ow.ly', 'cutt.ly', 'rebrand.ly', 'rb.gy', 't.ly', 'qr.co', 'qrco.de', 'me-qr.com', 'l.ead.me', 'shorturl.at', 's.id', 'v.gd', 'buff.ly', 'tiny.cc'];

/** Splits at a character unless a backslash comes before it, and removes the backslashes. */
function split(text: string, at: string): string[] {
  const out = [''];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\\' && i + 1 < text.length) out[out.length - 1] += text[++i] === 'n' && at !== ':' ? '\n' : text[i];
    else if (text[i] === at) out.push('');
    else out[out.length - 1] += text[i];
  }
  return out;
}
/** Fields such as `S:name;P:password;`, used by Wi-Fi codes and MECARD contacts. */
function fields(text: string): [string, string][] {
  return (text.match(/(?:\\.|[^;\\])+/gs) ?? []).map((field) => {
    const colon = field.indexOf(':');
    return [field.slice(0, colon).toUpperCase(), field.slice(colon + 1).replace(/\\(.)/gs, '$1')];
  });
}

export function understand(text: string): Content {
  const trimmed = text.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const warnings: LinkWarning[] = [];
      if (url.username || url.password) warnings.push('disguised');
      if (/(^|\.)xn--/.test(url.hostname)) warnings.push('lookalike');
      if (SHORTENERS.includes(url.hostname.replace(/^www\./, ''))) warnings.push('short');
      if (url.protocol === 'http:') warnings.push('insecure');
      return { type: 'link', url: url.href, host: url.host, warnings };
    } catch { return { type: 'text' }; }
  }
  if (/^WIFI:/i.test(trimmed)) {
    const found = new Map(fields(trimmed.slice(5)));
    const security = /^WEP$/i.test(found.get('T') ?? '') ? 'WEP' : /^(nopass)?$/i.test(found.get('T') ?? '') ? 'nopass' : 'WPA';
    return found.get('S') ? { type: 'wifi', wifi: { name: found.get('S')!, password: found.get('P') ?? '', security, hidden: /^true$/i.test(found.get('H') ?? '') } } : { type: 'text' };
  }
  if (/^BEGIN:VCARD/i.test(trimmed)) {
    // Long lines go on in the next one, after a space.
    const lines = trimmed.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).map((line) => {
      const colon = line.indexOf(':');
      return [line.slice(0, colon).split(';')[0].replace(/^.*\./, '').toUpperCase(), line.slice(colon + 1)];
    });
    const values = (key: string) => lines.filter(([k, v]) => k === key && v).map(([, v]) => split(v, ';').filter(Boolean).join(', '));
    const name = values('FN')[0] ?? split(lines.find(([k]) => k === 'N')?.[1] ?? '', ';').slice(0, 2).reverse().filter(Boolean).join(' ');
    return { type: 'contact', name, details: ['ORG', 'TITLE', 'TEL', 'EMAIL', 'URL', 'ADR', 'NOTE'].flatMap(values), card: trimmed };
  }
  if (/^MECARD:/i.test(trimmed)) {
    const found = fields(trimmed.slice(7)).filter(([, v]) => v);
    const [last = '', first = ''] = (found.find(([k]) => k === 'N')?.[1] ?? '').split(',').map((part) => part.trim());
    const one = (key: string) => found.find(([k]) => k === key)?.[1] ?? '';
    const contact = { first, last, phone: one('TEL'), email: one('EMAIL'), company: one('ORG'), website: one('URL') };
    return { type: 'contact', name: [first, last].filter(Boolean).join(' '), details: found.filter(([k]) => k !== 'N').map(([, v]) => v), card: buildContact(contact) };
  }
  return { type: 'text' };
}
