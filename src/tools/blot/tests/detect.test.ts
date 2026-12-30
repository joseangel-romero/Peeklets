import { describe, expect, it } from 'vitest';
import { detect, isCard, isFrenchId, isIban, isSpanishId, number, replace, type Kind } from '../lib/detect';

const found = (text: string, terms?: string[]) => detect(text, terms).map(({ kind, text }) => [kind, text]);
const only = (text: string): [Kind, string][] => found(text) as [Kind, string][];

describe('check digits', () => {
  it('knows valid numbers from invented ones', () => {
    expect([isSpanishId('12345678Z'), isSpanishId('12.345.678-Z'), isSpanishId('X1234567L'), isSpanishId('12345678A'), isSpanishId('X12345678Z')]).toEqual([true, true, true, false, false]);
    expect([isCard('4111 1111 1111 1111'), isCard('4111 1111 1111 1112'), isCard('1234567890128')]).toEqual([true, false, false]);
    expect([isIban('ES91 2100 0418 4502 0005 1332'), isIban('ES91 2100 0418 4502 0005 1333'), isIban('GB82 WEST 1234 5698 7654 32')]).toEqual([true, false, true]);
    expect([isFrenchId('2 55 08 14 168 025 38'), isFrenchId('2 55 08 14 168 025 39')]).toEqual([true, false]);
  });
});

describe('detect', () => {
  it.each<[string, Kind, string]>([
    ['Write to noa.ruiz+trips@mail.example.com.', 'email', 'noa.ruiz+trips@mail.example.com'],
    ['Escribe a josé@correo.es, por favor', 'email', 'josé@correo.es'],
    ['Llámame al 600 111 222.', 'phone', '600 111 222'],
    ['tel. 91 555 01 23? no, 915 55 01 23', 'phone', '915 55 01 23'],
    ['Appelle le 06 12 34 56 78 demain', 'phone', '06 12 34 56 78'],
    ['Call +44 7700 900123 today', 'phone', '+44 7700 900123'],
    ['Call (415) 555-0132 today', 'phone', '(415) 555-0132'],
    ['Ring 020 7946 0958', 'phone', '020 7946 0958'],
    ['Tel: +34-600-111-222', 'phone', '+34-600-111-222'],
    ['mi DNI es 12345678Z', 'id', '12345678Z'],
    ['NIE X1234567L.', 'id', 'X1234567L'],
    ['DNI: 12345678A', 'id', '12345678A'],
    ['Passport number: PA1234567', 'id', 'PA1234567'],
    ['n° 2 55 08 14 168 025 38', 'id', '2 55 08 14 168 025 38'],
    ['a la cuenta ES91 2100 0418 4502 0005 1332 Gracias', 'iban', 'ES91 2100 0418 4502 0005 1332'],
    ['DE89370400440532013000', 'iban', 'DE89370400440532013000'],
    ['Card 4111-1111-1111-1111 exp 12/29', 'card', '4111-1111-1111-1111'],
    ['from 192.168.1.20:8080', 'ip', '192.168.1.20'],
    ['host 2001:db8:85a3::8a2e:370:7334 down', 'ip', '2001:db8:85a3::8a2e:370:7334'],
    ['Vive en la calle Mayor, 12, 3º B', 'address', 'calle Mayor, 12, 3º B'],
    ['au 12 rue de la Paix, 75002 Paris', 'address', '12 rue de la Paix, 75002 Paris'],
    ['at 221 Baker Street', 'address', '221 Baker Street'],
    ['password: hunter2!', 'secret', 'hunter2!'],
    ['key AKIAIOSFODNN7EXAMPLE here', 'secret', 'AKIAIOSFODNN7EXAMPLE'],
    ['Dear Emma Brown,', 'person', 'Emma Brown'],
    ['Me llamo Noa Ruiz de la Torre y', 'person', 'Noa Ruiz de la Torre'],
    ['Bonjour Mme Chloé Martin', 'person', 'Chloé Martin'],
    ['Paciente: María José López', 'person', 'María José López'],
  ])('%s', (text, kind, expected) => expect(only(text)).toContainEqual([kind, expected]));

  it.each([
    'Version 10.4.2 was released on 2026-10-14 at 09:30.', 'The total is 1.234.567,89 € for 600 units.', 'Order 4111111111111112 of 12345678 items',
    'Dear Sir, hello World. Hola Buenos días.', 'Room 415, floor 3, 1024 x 768', 'ISBN 978-3-16-148410-0', 'Ref. ES00 1234 5678 9012 3456 7890', '3.14159265358979', '20261014093000',
  ])('leaves this alone: %s', (text) => expect(only(text)).toEqual([]));

  it('hides a recognised name everywhere, with one label', () => {
    const text = 'Dear Emma Brown, I saw Emma today. Brown is her surname, not brown or Browning.';
    const list = detect(text);
    expect(list.map((f) => f.text)).toEqual(['Emma Brown', 'Emma', 'Brown']);
    expect(new Set(list.map((f) => f.key)).size).toBe(1);
  });
  it('hides chosen words as whole words, in any case', () => {
    expect(found('Acme, ACME and Acmeland', ['acme'])).toEqual([['custom', 'Acme'], ['custom', 'ACME']]);
    expect(found('Red\n  Fox runs (a+b)', ['red fox', '(a+b)', ' '])).toEqual([['custom', 'Red\n  Fox'], ['custom', '(a+b)']]);
  });
  it('never leaves part of something in sight when two findings overlap', () => {
    expect(found('Mail info@acme.com now', ['acme'])).toEqual([['email', 'info@acme.com']]);
    expect(found('Mail info@acme.com now', ['Mail info'])).toEqual([['email', 'Mail info@acme.com']]);
    expect(found('Ask Noa at a@x.com now', ['noa at a@x.com now'])).toEqual([['custom', 'Noa at a@x.com now']]);
  });
  it('gives the same label to the same data, however it is written', () => {
    const text = 'a@x.com, B@x.com, A@X.com, 600111222, +34 600 111 222';
    const list = detect(text), numbers = number(list);
    expect(replace(text, list, (f) => `[${f.kind} ${numbers.get(f.key)}]`)).toBe('[email 1], [email 2], [email 1], [phone 1], [phone 1]');
    expect(replace(text, list, (f) => (f.kind === 'email' ? null : 'X'))).toBe('a@x.com, B@x.com, A@X.com, X, X');
  });
  it('is quick with long and hostile texts', () => {
    const start = performance.now();
    for (const piece of ['a.', '1 ', '1-', 'Aa ', 'a@', 'ES11 ', '0:', 'calle a ', 'token ', '((((']) detect(piece.repeat(100_000 / piece.length));
    expect(performance.now() - start).toBeLessThan(3000);
  });
});
