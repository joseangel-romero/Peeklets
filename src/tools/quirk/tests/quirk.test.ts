import { describe, expect, it } from 'vitest';
import { contrast, fullSize, logoSide, makeCode, toSvg } from '../lib/code';
import { buildContact, buildLink, buildWifi, understand } from '../lib/payload';

const contact = { first: 'Ana', last: 'López; Ruiz', phone: '+34 600 000 000', email: 'ana@example.com', company: 'Pan, S.L.', website: '' };

describe('building', () => {
  it.each([
    ['example.com', 'https://example.com'], [' http://example.com/a?b=c#d ', 'http://example.com/a?b=c#d'], ['example.com:8080/x', 'https://example.com:8080/x'],
    ['localhost:4321', 'https://localhost:4321'], ['HTTPS://EXAMPLE.COM', 'HTTPS://EXAMPLE.COM'], ['ñandú.es/añil', 'https://ñandú.es/añil'],
    ['', ''], ['exam', ''], ['example.', ''], ['two words.com', ''], ['javascript:alert(1)', ''], ['mailto:a@b.com', ''],
  ])('link %s is %s', (value, link) => expect(buildLink(value)).toBe(link));

  it('escapes the special characters of a network', () => {
    expect(buildWifi({ name: 'My;Net', password: 'a:b\\c"', security: 'WPA', hidden: true })).toBe('WIFI:T:WPA;S:My\\;Net;P:a\\:b\\\\c\\";H:true;;');
    expect(buildWifi({ name: 'Open', password: 'left over', security: 'nopass', hidden: false })).toBe('WIFI:T:nopass;S:Open;;');
    expect(buildWifi({ name: 'Net', password: '', security: 'WPA', hidden: false })).toBe('');
  });
  it('writes a contact that phones understand', () => {
    expect(buildContact(contact).split('\r\n')).toEqual(['BEGIN:VCARD', 'VERSION:3.0', 'N:López\\; Ruiz;Ana;;;', 'FN:Ana López\\; Ruiz', 'ORG:Pan\\, S.L.', 'TEL;TYPE=CELL:+34 600 000 000', 'EMAIL:ana@example.com', 'END:VCARD']);
    expect(buildContact({ ...contact, phone: '', email: '', company: '' })).toBe('');
  });
});

describe('understand', () => {
  it('reads back what it builds', () => {
    const wifi = { name: 'My;Net\\', password: 'a:b;c', security: 'WPA' as const, hidden: true };
    expect(understand(buildWifi(wifi))).toEqual({ type: 'wifi', wifi });
    expect(understand(buildContact(contact))).toMatchObject({ type: 'contact', name: 'Ana López; Ruiz', details: ['Pan, S.L.', '+34 600 000 000', 'ana@example.com'] });
  });
  it.each([
    ['https://example.com/', []],
    ['http://example.com/', ['insecure']],
    ['https://bank.com@evil.example/', ['disguised']],
    ['https://аpple.com/', ['lookalike']],
    ['https://bit.ly/x', ['short']],
  ])('%s has the warnings %j', (url, warnings) => expect(understand(url)).toMatchObject({ type: 'link', warnings }));
  it('shows the real website of a disguised address', () => {
    expect(understand('https://www.bank.com@evil.example:81/login')).toMatchObject({ host: 'evil.example:81' });
  });
  it('never treats other schemes as links', () => {
    for (const text of ['javascript:alert(1)', 'data:text/html,x', 'intent://x', 'file:///etc/passwd', 'https://', 'hello', '']) expect(understand(text)).toEqual({ type: 'text' });
  });
  it('reads contacts written by others', () => {
    expect(understand('MECARD:N:Doe,Jane;TEL:123;EMAIL:j@x.com;;')).toMatchObject({ type: 'contact', name: 'Jane Doe', details: ['123', 'j@x.com'] });
    expect(understand('BEGIN:VCARD\nVERSION:4.0\nN:Doe;Jane;;;\nitem1.TEL;TYPE=cell:12\n 3\nNOTE:a\\nb\nEND:VCARD')).toMatchObject({ name: 'Jane Doe', details: ['123', 'a\nb'] });
  });
  it('accepts networks with fields in any order', () => {
    expect(understand('wifi:S:Net;P:x;T:WPA2;;')).toMatchObject({ wifi: { name: 'Net', security: 'WPA', hidden: false } });
    expect(understand('WIFI:T:WPA;;')).toEqual({ type: 'text' });
  });
});

describe('code', () => {
  it('rejects a text that does not fit', () => {
    expect(makeCode('x'.repeat(2300), false)).not.toBe(null);
    expect(makeCode('x'.repeat(2400), false)).toBe(null);
    expect(makeCode('half an emoji \ud83d', false)).not.toBe(null);
  });
  it('centres the logo on whole modules', () => {
    for (let size = 21; size <= 177; size += 4) { const side = logoSide(size); expect(side % 2).toBe(1); expect(side / size).toBeLessThan(0.26); }
  });
  it('leaves the margin and the square of the logo empty', () => {
    const code = makeCode('https://example.com', true)!;
    const logo = { url: 'data:image/png;base64,AA', picture: {} as CanvasImageSource, w: 200, h: 100 };
    const svg = toSvg(code, { dark: '#000000', light: '#ffffff', logo });
    const full = fullSize(code);
    expect(full).toBe(code.size + 8);
    const middle = full / 2;
    for (const [, x, y, n] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) {
      expect(Math.min(+x, +y)).toBeGreaterThanOrEqual(4);
      expect(+x + +n).toBeLessThanOrEqual(full - 4);
      if (Math.abs(+y + 0.5 - middle) < logoSide(code.size) / 2) expect(+x < middle && +x + +n > middle).toBe(false);
    }
    expect(svg).toContain('<image href="data:image/png');
  });
  it('measures contrast with its direction', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(-21);
  });
});
