import { MINUTE } from './time';

const stamp = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, '');
const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** Lines may not be longer than 75 bytes: they go on in the next one, after a space. */
function fold(line: string): string {
  const out = [''];
  let room = 75;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (size > room) { out.push(''); room = 74; }
    out[out.length - 1] += char;
    room -= size;
  }
  return out.join('\r\n ');
}

export interface Event { id: string; now: number; start: number; length: number; title: string; description: string; url: string }
/** An event that any calendar opens. Its time is in UTC, and each calendar shows it in its own zone. */
export const toCalendar = ({ id, now, start, length, title, description, url }: Event) => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Peeklets//Hoot//EN', 'BEGIN:VEVENT',
  `UID:${id}`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + length * MINUTE)}`,
  `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(description)}`, `URL:${url}`,
  'END:VEVENT', 'END:VCALENDAR', '',
].map(fold).join('\r\n');
