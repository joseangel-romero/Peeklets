import { describe, expect, it } from 'vitest';
import { compare } from '../lib/compare';
import { findLists, toCsv, toTable } from '../lib/csv';
import { excerpt, JsonError, parse, placeOf, plainNumber, type Json } from '../lib/parse';
import { joinPath, paint, write } from '../lib/write';

const root = (source: string): Json => parse(source).root;
const failure = (source: string) => {
  try { parse(source); } catch (e) { if (e instanceof JsonError) return { problem: e.problem, at: e.at, found: e.found, open: e.open }; throw e; }
  return null;
};
/** Always the same sequence, so a failure can be repeated. */
function random(seed: number) { return (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n) % n; }; }

describe('parse', () => {
  it('agrees with the browser on what is valid, and on its value', () => {
    const next = random(7);
    const pieces = ['{', '}', '[', ']', ',', ':', '"a"', '"b\\n"', '"\\u00e9"', '1', '-0', '1.5e3', '0', 'true', 'null', ' ', '\n', '"', '\\', '01', '-', '.', 'x', "'", '\t', '//', '1e', '\u00a0', 'é'];
    const make = (depth: number): string => {
      const kind = next(depth > 3 ? 4 : 6);
      if (kind < 4) return ['"tèxt \\" \\\\ \\ud83d"', '-12.50E+2', 'false', 'null'][kind];
      const items = Array.from({ length: next(4) }, () => (kind === 4 ? make(depth + 1) : `"k${next(3)}" : ${make(depth + 1)}`));
      return kind === 4 ? `[ ${items.join(' ,')}]` : `{${items.join(',\n')}}`;
    };
    let valid = 0;
    for (let n = 0; n < 30_000; n++) {
      let source = n % 3 ? make(0) : Array.from({ length: 1 + next(7) }, () => pieces[next(pieces.length)]).join('');
      if (n % 3 === 2) { const cut = next(source.length + 1); source = source.slice(0, cut) + pieces[next(pieces.length)] + source.slice(cut + next(2)); }
      let expected: unknown;
      let ok = true;
      try { expected = JSON.parse(source); } catch { ok = false; }
      const mine = failure(source);
      expect(mine === null, source).toBe(ok);
      if (mine) { expect(mine.at, source).toBeGreaterThanOrEqual(0); expect(mine.at, source).toBeLessThanOrEqual(source.length); continue; }
      valid++;
      for (const indent of ['', '  ', '\t']) expect(JSON.parse(write(root(source), indent)), source).toEqual(expected);
      expect(compare(root(source), root(write(root(source), ' ', true))), source).toEqual([]);
    }
    expect(valid).toBeGreaterThan(8000);
  });
  it.each([
    ["{'a': 1}", 'singleQuotes', 1], ['{“a”: 1}', 'curlyQuotes', 1], ['{a: 1}', 'unquotedKey', 1], ['{"a": 1,}', 'trailingComma', 7], ['[1, 2,\n]', 'trailingComma', 5],
    ['[1,,2]', 'extraComma', 3], ['{"a": 1 "b": 2}', 'missingComma', 8], ['{"a" 1}', 'missingColon', 5], ['{"a": }', 'missingValue', 6], ['{"a": True}', 'python', 6],
    ['[NaN]', 'notJson', 1], ['[-Infinity]', 'notJson', 1], ['[hello]', 'unquotedText', 1], ['[2027-01-01]', 'number', 1], ['[01]', 'number', 1], ['[.5]', 'number', 1], ['[+1]', 'number', 1], ['[0x1F]', 'number', 1], ['[12abc]', 'unquotedText', 1],
    ['{"a": 1} // note', 'comment', 9], ['/* x */ 1', 'comment', 0], ['# x', 'comment', 0], ['{"a": "b}', 'openText', 6], ['["a\nb"]', 'lineBreak', 3], ['{"a": "b\n"c": 1}', 'openText', 6], ['["a\tb"]', 'control', 3],
    ['["C:\\dir"]', 'escape', 4], ['["\\u12"]', 'escape', 2], ['[1, 2', 'unclosed', 5], ['{"a": [1, 2}', 'mismatch', 11], ['', 'end', 0], ['{"a":1}\n{"a":2}', 'lines', 8], ['1 2', 'extra', 2], ['[1]]', 'extra', 3], ['[@]', 'value', 1],
  ])('explains %s as %s', (source, problem, at) => expect(failure(source)).toMatchObject({ problem, at }));
  it('says where the bracket was opened', () => {
    expect(failure('{\n "a": [1\n}')).toMatchObject({ problem: 'mismatch', open: 8, found: '}' });
    expect(failure('{"a": {"b": 1}')).toMatchObject({ problem: 'unclosed', open: 0, found: '{' });
  });
  it('keeps what others would lose', () => {
    const { root, notes } = parse('{"id": 12345678901234567890, "id": 0.1, "price": 1.10, "n": 9007199254740993, "ok": 1234567890123456}');
    expect(write(root, '')).toBe('{"id":12345678901234567890,"id":0.1,"price":1.10,"n":9007199254740993,"ok":1234567890123456}');
    expect(notes).toMatchObject({ repeated: ['id'], rounded: ['12345678901234567890', '9007199254740993'] });
  });
  it('stops at an absurd depth instead of failing', () => {
    expect(failure('['.repeat(100_000))).toMatchObject({ problem: 'tooDeep' });
    const deep = '['.repeat(500) + ']'.repeat(500);
    expect(write(root(deep), '')).toBe(deep);
  });
  it('ignores the mark at the start of some files', () => expect(write(root('\ufeff[1]'), '')).toBe('[1]'));
});

describe('places', () => {
  it('counts lines and characters', () => {
    expect(placeOf('a\nb', 0)).toEqual({ line: 1, column: 1 });
    expect(placeOf('a\r\n🎈x', 5)).toEqual({ line: 2, column: 2 });
    expect(placeOf('a\n', 2)).toEqual({ line: 2, column: 1 });
  });
  it('shows the lines around', () => {
    expect(excerpt('1\n2\n3\n4x5\n6', 7)).toEqual({ lines: [{ number: 2, text: '2' }, { number: 3, text: '3' }], before: '4', mark: 'x', after: '5' });
    expect(excerpt('\n\nx', 2)).toMatchObject({ lines: [{ number: 1, text: '' }, { number: 2, text: '' }], mark: 'x' });
    expect(excerpt('[1', 2)).toEqual({ lines: [], before: '[1', mark: '', after: '' });
    const long = excerpt(`${'a'.repeat(500)}X${'b'.repeat(500)}`, 500);
    expect(long.before).toHaveLength(61);
    expect(long.mark).toBe('X');
  });
});

describe('write', () => {
  it('indents, keeps empty brackets together and sorts keys at every level', () => {
    expect(write(root('{"b":[1,{"z":1,"a":{}}],"a":[]}'), '  ')).toBe('{\n  "b": [\n    1,\n    {\n      "z": 1,\n      "a": {}\n    }\n  ],\n  "a": []\n}');
    expect(write(root('{"b":[2,1,{"z":1,"a":{}}],"a":[]}'), '', true)).toBe('{"a":[],"b":[2,1,{"a":{},"z":1}]}');
  });
  it('writes paths as a program would', () => {
    expect(['a', 2, 'b c', 'ñ', '1'].reduce(joinPath as (path: string, step: string | number) => string, '')).toBe('a[2]["b c"].ñ["1"]');
  });
  it('colours without losing a character', () => {
    for (const line of ['  "a\\"b": "x: 1", ', '-1.5e3,', '[true, null]', '"open']) expect(paint(line).map((p) => p.text).join('')).toBe(line);
    expect(paint('"a": "b"').map((p) => p.type)).toEqual(['key', '', '', 'string']);
  });
});

describe('compare', () => {
  const changes = (a: string, b: string) => compare(root(a), root(b)).map((c) => [c.type, c.path, c.before, c.after]);
  it('ignores key order, spaces and ways of writing the same', () => {
    expect(changes('{"a":1,"b":{"c":"é","d":1.50}}', '{ "b": {"d": 15e-1, "c": "\\u00e9"}, "a": 1.0 }')).toEqual([]);
  });
  it('tells long numbers apart', () => expect(changes('[12345678901234567890]', '[12345678901234567891]')).toEqual([['changed', '[0]', '12345678901234567890', '12345678901234567891']]));
  it('names each change', () => {
    expect(changes('{"a":1,"b":[1,2,3],"c":null}', '{"a":"1","b":[1,3],"d":{}}')).toEqual([['changed', 'a', '1', '"1"'], ['removed', 'b[1]', '2', undefined], ['removed', 'c', 'null', undefined], ['added', 'd', undefined, '{}']]);
  });
  it('recognises an item that moved down because of a new one', () => {
    expect(changes('[{"id":1},{"id":2,"v":1}]', '[{"id":0},{"id":1},{"id":2,"v":2}]')).toEqual([['added', '[0]', undefined, '{"id":0}'], ['changed', '[2].v', '1', '2']]);
  });
  it('is not confused by special names', () => {
    expect(changes('{"__proto__":1,"constructor":2}', '{"constructor":2}')).toEqual([['removed', '__proto__', '1', undefined]]);
  });
});

describe('numbers', () => {
  it.each([['1.50e1', '15'], ['-0', '0'], ['0.0010', '1e-3'], ['100', '1E+2']])('%s is %s', (a, b) => expect(plainNumber(a)).toBe(plainNumber(b)));
});

describe('csv', () => {
  const csv = (source: string, separator = ',') => toCsv(toTable(findLists(root(source))[0].items)!, separator);
  it('makes a column for each value inside', () => {
    expect(csv('[{"a":1,"b":{"c":"x"}},{"b":{"c":null,"d":[1,2]},"e":true}]')).toBe('a,b.c,b.d,e\r\n1,x,,\r\n,,"[1,2]",true\r\n');
  });
  it('accepts lists of plain values and lists of lists', () => {
    expect(csv('[1,"a,b"]')).toBe('value\r\n1\r\n"a,b"\r\n');
    expect(csv('[[1,2],[3]]')).toBe('[0],[1]\r\n1,2\r\n3,\r\n');
  });
  it('finds the lists inside an object, the longest first', () => {
    expect(findLists(root('{"a":[1],"b":{"c":[1,2]},"d":[]}')).map((l) => l.path)).toEqual(['b.c', 'a']);
    expect(csv('{"a":1,"b":2}')).toBe('a,b\r\n1,2\r\n');
    expect(findLists(root('5'))).toEqual([]);
  });
  it('disarms formulas but not numbers', () => {
    expect(csv('["=1+1","-5","+34 600","@x",-5]', ';')).toBe("value\r\n'=1+1\r\n-5\r\n'+34 600\r\n'@x\r\n-5\r\n");
  });
  it('quotes what needs it and keeps long numbers', () => {
    expect(csv('[{"a":"x\\ny \\"z\\"","b":12345678901234567890}]')).toBe('a,b\r\n"x\ny ""z""",12345678901234567890\r\n');
  });
  it('keeps apart columns with similar names', () => expect(csv('[{"a.b":1,"a":{"b":2}}]')).toBe('"[""a.b""]",a.b\r\n1,2\r\n'));
});
