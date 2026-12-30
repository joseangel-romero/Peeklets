import { describe, expect, test } from 'vitest';
import { isLost, repairAccents } from '../lib/accents';
import { convertDate, findDate, studyDates } from '../lib/dates';
import { findRepeated, hideColumns, isFormula, mapCells, moveColumn, removeRows, study, toCsv, trimCell, unifyDates } from '../lib/fix';
import { parse } from '../lib/parse';
import { findSeparator, read, type Options } from '../lib/read';

const cells = (text: string, separator = ',') => parse(text, separator).rows.map((row) => row.cells);
const sheet = (text: string, options?: Options) => read({ text }, options);
const plain = { separator: ',', mark: false, protect: false };

describe('reading', () => {
  test('follows the usual rules', () => {
    expect(cells('a,b\r\n"x, ""y""\nz",\n\n1,2\n')).toEqual([['a', 'b'], ['x, "y"\nz', ''], [''], ['1', '2']]);
    expect(cells('a\rb')).toEqual([['a'], ['b']]);
    expect(cells('1, "Ruiz, Noa" ,3')).toEqual([['1', 'Ruiz, Noa', '3']]);
    expect(cells('')).toEqual([['']]);
  });
  test('knows the line of each row', () => {
    expect(parse('a\n"b\r\nb"\r\nc\n', ',').rows.map((row) => row.line)).toEqual([1, 2, 4]);
  });
  test('a stray quote does not swallow the rows that follow', () => {
    expect(parse('a;b\n1;"two\n3;four\n5;six', ';')).toEqual({ rows: [{ line: 1, cells: ['a', 'b'] }, { line: 2, cells: ['1', '"two'] }, { line: 3, cells: ['3', 'four'] }, { line: 4, cells: ['5', 'six'] }], quotes: [2] });
    expect(cells('1,"x"y,2\n3,"ok",5')).toEqual([['1', '"x"y', '2'], ['3', 'ok', '5']]);
    expect(cells('1,"two\n3,"ok",5')).toEqual([['1', '"two'], ['3', 'ok', '5']]);
    expect(cells('1,"a 5" pipe",2')).toEqual([['1', 'a 5" pipe', '2']]);
  });
  test('many stray quotes do not take forever', () => {
    const start = performance.now();
    expect(parse('"a\n'.repeat(200_000), ',').rows).toHaveLength(200_000);
    expect(performance.now() - start).toBeLessThan(2000);
  });
  test('finds the separator', () => {
    expect(findSeparator('name;price;tax\nx;1,50;2,30\ny;3,10;4,20')).toBe(';');
    expect(findSeparator('1,5;2,5\n3,5;4,5')).toBe(';');
    expect(findSeparator('a,b\n"x;y",1\n"z;w",2')).toBe(',');
    expect(findSeparator('a\tb\n1,2\t3')).toBe('\t');
    expect(findSeparator('a|b\n1|2')).toBe('|');
    expect(findSeparator('only one column\nhere')).toBe(',');
  });
  test('honours the first line that Excel writes', () => {
    const { columns, rows, reading } = sheet('sep=;\na;b\n1,2;3');
    expect([columns.map(({ name }) => name), rows, reading.separator]).toEqual([['a', 'b'], [{ line: 3, cells: ['1,2', '3'] }], ';']);
  });
  test('skips the title above the table, but not data', () => {
    const bank = 'Account movements\n\nDate;Concept;Amount\n1/2/2026;Rent;-500\n2/2/2026;Pay;900';
    expect(sheet(bank).reading.names).toBe(3);
    expect(sheet(bank).columns.map(({ name }) => name)).toEqual(['Date', 'Concept', 'Amount']);
    expect(sheet('a;b;c\n1;2;3').reading.names).toBe(1);
    expect(sheet('1;2;3\n4;5;6', { names: 0 }).rows).toHaveLength(2);
  });
  test('reads files that are not UTF-8', () => {
    const latin = Uint8Array.from('a;b\nMálaga;1', (c) => c.charCodeAt(0));
    expect(read({ bytes: latin })).toMatchObject({ reading: { encoding: 'windows-1252' }, rows: [{ cells: ['Málaga', '1'] }] });
    expect(read({ bytes: Uint8Array.of(0x61, 0x0a, 0x8e) }, { encoding: 'macintosh' }).rows[0].cells).toEqual(['é']);
  });
});

describe('accents', () => {
  const broken = (text: string) => new TextDecoder('windows-1252').decode(new TextEncoder().encode(text));
  test.each(['Málaga', 'Logroño', 'Malmö', 'À Paris', 'voilà', '“Í”', 'l’été…', '5 €', 'Łódź', 'Привет', 'Αθήνα', '👍', 'œuvre', '20 °C'])('repairs %s', (text) => {
    expect(repairAccents(broken(text))).toBe(text);
    expect(repairAccents(broken(broken(text)))).toBe(text);
  });
  test.each(['Málaga', '“CAFÉ”', '« À »', 'NÃO', 'CORAÇÃO', 'Ångström', 'ÑANDÚ', 'château', 'naïf', '«Ñ»', '20 °C', 'Â', '日本'])('leaves %s alone', (text) => {
    expect(repairAccents(text)).toBe(text);
  });
  test('knows what cannot be recovered', () => expect([isLost('M\ufffdlaga'), isLost('Mï¿½laga'), isLost('Málaga')]).toEqual([true, true, false]));
});

describe('dates', () => {
  test.each([
    ['2026-04-03', '2026-04-03'], ['2026/4/3', '2026-04-03'], ['14/03/2026', '2026-03-14'], ['03/14/2026', '2026-03-14'], ['5.5.2026', '2026-05-05'],
    ['3 Apr 2026', '2026-04-03'], ['April 3rd, 2026', '2026-04-03'], ['3 de abril de 2026', '2026-04-03'], ['1er août 2026', '2026-08-01'], ['3-dic-26', '2026-12-03'],
    ['14/03/2026 9:30', '2026-03-14 9:30'], ['2026-04-03T10:00:00Z', '2026-04-03T10:00:00Z'], ['29/02/2024', '2024-02-29'],
  ])('reads %s', (from, to) => expect(convertDate(from, null, 'ymd')).toBe(to));
  test.each(['03/04/2026', '29/02/2025', '31/11/2026', '00123', '12-34-5678', '10.0.0.1', '3 kg 2026', '2026', '45000', '600 111 222', ''])('does not decide on %s', (text) => {
    expect(convertDate(text, null, 'ymd')).toBeNull();
  });
  test('uses the chosen order only where there is a doubt', () => {
    expect(convertDate('03/04/2026', 'dmy', 'ymd')).toBe('2026-04-03');
    expect(convertDate('03/04/2026', 'mdy', 'ymd')).toBe('2026-03-04');
    expect(convertDate('14/03/2026', 'mdy', 'mdy')).toBe('03/14/2026');
    expect(convertDate('2026-04-03T10:00Z', null, 'dmy')).toBe('03/04/2026 10:00Z');
  });
  test('two digits are a close year', () => {
    const year = new Date().getFullYear();
    expect(findDate(`05/05/${String(year).slice(2)}`)?.year).toBe(year);
    expect(findDate(`05/05/${String(year - 60).slice(2)}`)?.year).toBe(year - 60);
  });
  test('studies a column', () => {
    expect(studyDates(0, ['14/03/2026', '03/04/2026', '', 'pending'])).toMatchObject({ dates: 2, others: 1, either: 1, example: '03/04/2026', hint: 'dmy' });
    expect(studyDates(0, ['14/03/2026', '03/14/2026', '01/02/2026'])?.hint).toBeNull();
    expect(studyDates(0, ['01/02/2026'])?.hint).toBeNull();
    expect(studyDates(0, ['a', 'b', '01/02/2026'])).toBeNull();
  });
});

describe('fixing', () => {
  const messy = sheet('code;city ;empty\n001; MÃ¡laga ;\n001; MÃ¡laga ;\n;;\n002;Lyon;\n002;Leeds\n');
  test('finds the problems', () => {
    const found = study(messy);
    expect(found).toMatchObject({ empty: [2], blank: [2], uneven: [4], accents: { rows: [0, 1], count: 2 }, dates: [] });
    // The name of the column. Those with broken accents wait.
    expect(found.spaces).toEqual({ rows: [], count: 1, example: 'city ' });
  });
  test('repairs accents before spaces', () => {
    expect(trimCell('voilÃ\u00a0')).toBe('voilÃ\u00a0');
    expect(trimCell(' a b ')).toBe('a b');
    const fixed = mapCells(mapCells(messy, repairAccents, { names: true }), trimCell, { names: true });
    expect(fixed.rows[0].cells).toEqual(['001', 'Málaga', '']);
    expect(fixed.columns[1].name).toBe('city');
    // The earlier table is intact, to undo, and shares the rows that did not change.
    expect(messy.rows[0].cells[1]).toBe(' MÃ¡laga ');
    expect(fixed.rows[3]).toBe(messy.rows[3]);
  });
  test('finds repeated rows, whole or by a column', () => {
    expect(findRepeated(messy, null)).toEqual({ rows: [0, 1], extra: new Set([1]) });
    expect(findRepeated(messy, 0)).toEqual({ rows: [0, 1, 3, 4], extra: new Set([1, 4]) });
    expect(findRepeated(sheet('a;b\nx;yz\nxy;z'), null).rows).toEqual([]);
    expect(removeRows(messy, [1, 2]).rows.map((row) => row.line)).toEqual([2, 5, 6]);
  });
  test('ignores the columns that are left out', () => {
    const table = sheet('id,name\n1,Noa\n2,Noa');
    expect(findRepeated(table, null).rows).toEqual([]);
    expect(findRepeated(hideColumns(table, [0]), null).rows).toEqual([0, 1]);
  });
  test('moves columns', () => {
    const { columns } = sheet('a,b,c\n1,2,3');
    expect(moveColumn(columns, 2, -1).map(({ name }) => name)).toEqual(['a', 'c', 'b']);
    expect(moveColumn(columns, 0, -1)).toBe(columns);
  });
  test('unifies the dates of one column', () => {
    const table = unifyDates(sheet('d,e\n03/04/2026,03/04/2026\nsoon,x'), 0, 'dmy', 'ymd');
    expect(table.rows.map((row) => row.cells)).toEqual([['2026-04-03', '03/04/2026'], ['soon', 'x']]);
  });
});

describe('saving', () => {
  test('keeps zeros, and quotes only what needs it', () => {
    const table = sheet('code;text;more\n00123;a,b;1,50\n1;"say ""hi""\nagain";x');
    expect(toCsv(table, plain)).toBe('code,text,more\r\n00123,"a,b","1,50"\r\n1,"say ""hi""\nagain",x\r\n');
    const again = sheet(toCsv(table, plain), { separator: ',' });
    expect(again.rows.map((row) => row.cells)).toEqual(table.rows.map((row) => row.cells));
  });
  test('fills short rows, and leaves out what was hidden', () => {
    expect(toCsv(hideColumns(sheet('a,b,c\n1,2'), [0]), plain)).toBe('b,c\r\n2,\r\n');
    expect(toCsv(sheet('1,2', { names: 0 }), plain)).toBe('1,2\r\n');
  });
  test('stops formulas, but not phones or amounts', () => {
    expect(['=1+1', '@SUM(A1)', "+cmd|' /C calc'!A0", '-A1', '-1+HYPERLINK("x")'].every(isFormula)).toBe(true);
    expect(['+34 600 111 222', '-12,50', '-1.5', '(555) 12-34', 'a=b', ''].some(isFormula)).toBe(false);
    expect(toCsv(sheet('a,b\n=1+1,x'), { separator: ';', mark: true, protect: true })).toBe("\ufeffa;b\r\n'=1+1;x\r\n");
  });
});
