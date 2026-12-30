import { describe, expect, it } from 'vitest';
import { severalCores } from '../lib/cores';
import { captions, clock, cut, join, toSrt, toText, toTimedText, toVtt, type Line } from '../lib/lines';
import { BANDS, FRAMES, RATE, spectrogram } from '../lib/mel';
import { END, languageOf, languageToken, LAST, LANGUAGE_TOKENS, repeats, TIMES, toSegments, Vocabulary } from '../lib/tokens';
import { allow, loudness } from '../lib/whisper';
import { LANGUAGES } from '../lib/languages';

const at = (seconds: number) => TIMES + Math.round(seconds / 0.02);

describe('spectrogram', () => {
  it('puts a tone in its band, and silence after the end', () => {
    const loudest = (hz: number) => {
      const out = spectrogram(Float32Array.from({ length: RATE }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / RATE)), 0);
      expect(out.length).toBe(BANDS * FRAMES);
      const column = (t: number) => Array.from({ length: BANDS }, (_, band) => out[band * FRAMES + t]);
      expect(Math.max(...column(2000))).toBeCloseTo(Math.max(...column(50)) - 2, 5);
      return column(50).indexOf(Math.max(...column(50)));
    };
    // Slaney's scale: 1,000 Hz is 15 mels, and the bands are 0.5593 mels apart.
    expect(loudest(1000)).toBe(26);
    expect(loudest(440)).toBe(11);
    expect(loudest(4000)).toBe(62);
  });
});

describe('tokens', () => {
  it('knows the languages of the model', () => {
    expect(LANGUAGE_TOKENS).toHaveLength(99);
    expect([languageToken('en'), languageToken('es'), languageToken('fr'), languageOf(50262)]).toEqual([50259, 50262, 50265, 'es']);
    for (const code of LANGUAGES) expect(languageOf(languageToken(code))).toBe(code);
  });
  it('joins letters that are split between tokens', () => {
    expect(new Vocabulary({ 'Ġma': 0, 'Ã': 1, '±': 2, ana: 3 }).decode([0, 1, 2, 3, END, TIMES])).toBe(' mañana');
  });
  const decode = (tokens: number[]) => tokens.map((n) => `w${n}`).join(' ');
  it('turns times into segments', () => {
    expect(toSegments([at(0), 1, 2, at(2), at(2), 3, at(5)], 30, decode)).toEqual({ segments: [{ start: 0, end: 2, text: 'w1 w2' }, { start: 2, end: 5, text: 'w3' }], next: 30 });
  });
  it('goes back to a phrase that was cut', () => {
    expect(toSegments([at(0), 1, at(26), at(26)], 30, decode)).toEqual({ segments: [{ start: 0, end: 26, text: 'w1' }], next: 26 });
    expect(toSegments([at(0), 1, at(20), at(20), 2, 3], 30, decode)).toEqual({ segments: [{ start: 0, end: 20, text: 'w1' }], next: 20 });
  });
  it('accepts a single phrase without an end, and never goes past the sound', () => {
    expect(toSegments([at(1), 1, 2], 7, decode)).toEqual({ segments: [{ start: 1, end: 7, text: 'w1 w2' }], next: 7 });
    expect(toSegments([at(0), 1, at(29)], 7, decode).segments[0].end).toBe(7);
    expect(toSegments([], 30, decode)).toEqual({ segments: [], next: 30 });
  });
  it('notices when the model is stuck', () => {
    expect(repeats(Array.from({ length: 60 }, (_, i) => i % 4))).toBe(true);
    expect(repeats(Array.from({ length: 60 }, (_, i) => i))).toBe(false);
    expect(repeats([1, 1, 1, 1])).toBe(false);
  });
});

describe('what may come next', () => {
  const next = (said: number[], favourite: number, second = 100) => {
    const scores = new Float32Array(LAST + 1);
    scores[favourite] = 50;
    scores[second] = 40;
    allow(scores, said, [7]);
    return scores.indexOf(Math.max(...scores));
  };
  it('starts with a time of the first second', () => {
    expect(next([], 100, at(0.5))).toBe(at(0.5));
    expect(next([], at(8), at(1))).toBe(at(1));
  });
  it('writes times in pairs that never go back', () => {
    expect(next([at(0)], at(3))).toBe(100);
    expect(next([at(0), 5, at(3)], 100, at(3))).toBe(at(3));
    expect(next([at(0), 5, at(3)], at(2), at(4))).toBe(at(4));
    expect(next([at(0), 5], 7)).toBe(100);
  });
});

it('uses one core in WebKit', () => {
  const webkit = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  expect(severalCores(`${webkit} Version/27.2 Safari/605.1.15`)).toBe(false);
  expect(severalCores('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/150.0.0.0 Mobile/15E148 Safari/604.1')).toBe(false);
  expect(severalCores('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36')).toBe(true);
  expect(severalCores('Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0')).toBe(true);
});

it('measures the loudest moment', () => {
  const audio = new Float32Array(RATE);
  expect(loudness(audio, 0, RATE)).toBe(0);
  audio.fill(0.5, 8000, 9600);
  expect(loudness(audio, 0, RATE)).toBeCloseTo(0.5);
});

describe('lines', () => {
  const lines: Line[] = [{ id: 1, start: 0, end: 4, text: 'Hello there, Emma.' }, { id: 2, start: 4, end: 6, text: 'A < B & C' }, { id: 3, start: 3725.5, end: 3727, text: ' ' }, { id: 4, start: 3727, end: 3729.25, text: 'Bye.' }];
  it('cuts and joins', () => {
    const two = cut(lines, 1, 9, 9);
    expect(two.slice(0, 2)).toEqual([{ id: 1, start: 0, end: 2, text: 'Hello the' }, { id: 9, start: 2, end: 4, text: 're, Emma.' }]);
    expect(join(cut(lines, 1, 6, 9), 9)).toEqual(lines);
    expect(join(lines, 1)).toBe(lines);
  });
  it('writes text and subtitles', () => {
    expect(toText(lines)).toBe('Hello there, Emma. A < B & C\n\nBye.\n');
    expect(toTimedText(lines)).toBe('[0:00:00] Hello there, Emma.\n[0:00:04] A < B & C\n[1:02:07] Bye.\n');
    expect(toSrt(lines)).toBe('1\n00:00:00,000 --> 00:00:04,000\nHello there, Emma.\n\n2\n00:00:04,000 --> 00:00:06,000\nA < B & C\n\n3\n01:02:07,000 --> 01:02:09,250\nBye.\n');
    expect(toVtt(lines)).toContain('WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nHello there, Emma.\n\n00:00:04.000 --> 00:00:06.000\nA &lt; B &amp; C\n');
    expect([clock(5), clock(65), clock(3725), clock(65, true)]).toEqual(['0:05', '1:05', '1:02:05', '0:01:05']);
  });
  it('shares a long phrase between screens of two rows', () => {
    const text = Array.from({ length: 40 }, () => 'word').join(' ');
    const list = captions([{ id: 1, start: 10, end: 30, text }]);
    expect(list.every(({ rows }) => rows.length <= 2 && rows.every((row) => row.length <= 42))).toBe(true);
    expect(list.flatMap(({ rows }) => rows).join(' ')).toBe(text);
    expect([list[0].start, list.at(-1)!.end]).toEqual([10, expect.closeTo(30)]);
  });
});
