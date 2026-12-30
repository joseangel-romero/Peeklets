import type { InferenceSession, Tensor, TypedTensor } from 'onnxruntime-web';
import { BANDS, FRAMES, RATE, spectrogram, WINDOW } from './mel';
import { END, LANGUAGE_TOKENS, languageOf, languageToken, LAST, NO_SPEECH, NO_TIMES, repeats, START, TIMES, toSegments, TRANSCRIBE, Vocabulary, type Segment } from './tokens';

export interface Model {
  encoder: InferenceSession;
  decoder: InferenceSession;
  vocabulary: Vocabulary;
  /** Symbols that are never spoken, such as brackets and music notes. */
  banned: number[];
  layers: number;
  heads: number;
  Tensor: typeof Tensor;
}

const MOST_TOKENS = 224;
/** The space, which cannot be the only thing written. */
const BLANK = 220;

/** Only what may come next: times go in pairs and never back, and the first one is within a second. */
export function allow(scores: Float32Array, said: number[], banned: number[]) {
  const ban = (from: number, to = from + 1) => scores.fill(-Infinity, from, to);
  for (const token of banned) ban(token);
  ban(END + 1, TIMES);
  const isTime = (token: number | undefined) => token !== undefined && token >= TIMES;
  if (!said.length) { ban(BLANK); ban(END); ban(0, TIMES); ban(TIMES + 51, LAST + 1); return; }
  const last = said.at(-1);
  if (isTime(last)) {
    if (said.length < 2 || isTime(said.at(-2))) ban(TIMES, LAST + 1);
    else ban(0, END);
  }
  const latest = said.findLast(isTime);
  if (latest !== undefined) ban(TIMES, isTime(last) && !isTime(said.at(-2)) ? latest : latest + 1);
  // If a time is more likely than any word, it is a time.
  let max = -Infinity, word = -Infinity;
  for (const score of scores) if (score > max) max = score;
  let times = 0;
  for (let i = TIMES; i <= LAST; i++) times += Math.exp(scores[i] - max);
  for (let i = 0; i < TIMES; i++) if (scores[i] > word) word = scores[i];
  if (times > Math.exp(word - max)) ban(0, TIMES);
}

function pick(scores: Float32Array, temperature: number): { token: number; log: number } {
  let max = -Infinity, best = 0;
  scores.forEach((score, i) => { if (score > max) { max = score; best = i; } });
  let total = 0;
  for (const score of scores) total += Math.exp(score - max);
  if (temperature > 0) {
    let sum = 0;
    for (const score of scores) sum += Math.exp((score - max) / temperature);
    let left = Math.random() * sum;
    for (let i = 0; i < scores.length; i++) { left -= Math.exp((scores[i] - max) / temperature); if (left <= 0 && scores[i] > -Infinity) { best = i; break; } }
  }
  return { token: best, log: scores[best] - max - Math.log(total) };
}

const VOCABULARY_SIZE = LAST + 1;

/** One conversation with the decoder, which remembers what it has already read. */
class Decoder {
  private past: Record<string, Tensor> = {};
  private first = true;
  private model: Model;
  private heard: Tensor;
  constructor(model: Model, heard: Tensor) {
    this.model = model;
    this.heard = heard;
    for (let i = 0; i < model.layers; i++) for (const part of ['decoder', 'encoder']) for (const kind of ['key', 'value']) {
      this.past[`past_key_values.${i}.${part}.${kind}`] = new model.Tensor('float32', new Float32Array(0), [1, model.heads, 0, 64]);
    }
  }
  /** The scores of the next token, after each of those given. */
  async read(tokens: number[]): Promise<Float32Array[]> {
    const { Tensor, decoder } = this.model;
    const out = await decoder.run({
      input_ids: new Tensor('int64', BigInt64Array.from(tokens, BigInt), [1, tokens.length]),
      encoder_hidden_states: this.heard,
      use_cache_branch: new Tensor('bool', [!this.first], [1]),
      ...this.past,
    });
    for (const [name, tensor] of Object.entries(out)) {
      // After the first step, what was heard does not change and comes back empty.
      if (name.startsWith('present') && (this.first || name.includes('.decoder.'))) this.past[name.replace('present', 'past_key_values')] = tensor;
    }
    this.first = false;
    const scores = (out.logits as TypedTensor<'float32'>).data;
    return tokens.map((_, i) => scores.slice(i * VOCABULARY_SIZE, (i + 1) * VOCABULARY_SIZE));
  }
}

async function hear(model: Model, audio: Float32Array, from: number): Promise<Tensor> {
  const { last_hidden_state } = await model.encoder.run({ input_features: new model.Tensor('float32', spectrogram(audio, from), [1, BANDS, FRAMES]) });
  return last_hidden_state;
}

function likeliest(scores: Float32Array): string {
  return languageOf(LANGUAGE_TOKENS.reduce((best, token) => (scores[token] > scores[best] ? token : best)));
}

async function write(model: Model, heard: Tensor, language: string, temperature: number) {
  const decoder = new Decoder(model, heard);
  const said: number[] = [];
  let sum = 0, silence = 0;
  let scores = await decoder.read([START, languageToken(language), TRANSCRIBE]);
  {
    const [first] = scores;
    let max = -Infinity, total = 0;
    for (const score of first) if (score > max) max = score;
    for (const score of first) total += Math.exp(score - max);
    silence = Math.exp(first[NO_SPEECH] - max) / total;
  }
  while (said.length < MOST_TOKENS) {
    const next = scores.at(-1)!;
    next[NO_TIMES] = -Infinity;
    allow(next, said, model.banned);
    const { token, log } = pick(next, temperature);
    sum += log;
    if (token === END) break;
    said.push(token);
    // Nothing good comes after the third time around.
    if (said.length % 32 === 0 && repeats(said.slice(-64))) break;
    scores = await decoder.read([token]);
  }
  return { said, sure: sum / (said.length + 1), silence };
}

/** The loudest tenth of a second. */
export function loudness(audio: Float32Array, from: number, to: number): number {
  let loudest = 0;
  for (let i = from; i < to; i += 1600) {
    let sum = 0;
    const end = Math.min(to, i + 1600);
    for (let j = i; j < end; j++) sum += audio[j] ** 2;
    loudest = Math.max(loudest, Math.sqrt(sum / (end - i)));
  }
  return loudest;
}

export interface Progress { language: string; segments: Segment[]; done: number }

/**
 * Writes down a recording, sampled at 16 kHz. Each window starts where the last whole phrase ended, as in the
 * original program, so words are not cut. `report` receives the phrases as they come.
 */
export async function transcribe(model: Model, audio: Float32Array, language: string | null, report: (progress: Progress) => void) {
  let from = 0;
  while (from < audio.length) {
    const length = Math.min(WINDOW, audio.length - from) / RATE;
    // In silence, the model invents phrases it has read in subtitles.
    if (length < 0.1 || loudness(audio, from, Math.min(from + WINDOW, audio.length)) < 0.002) {
      from += WINDOW;
      report({ language: language ?? '', segments: [], done: Math.min(1, from / audio.length) });
      continue;
    }
    const heard = await hear(model, audio, from);
    language ??= likeliest((await new Decoder(model, heard).read([START]))[0]);
    let best = await write(model, heard, language, 0);
    // A stuck or very unsure answer is tried again with some chance in it.
    for (const temperature of [0.4, 0.8]) {
      if (!repeats(best.said) && best.sure > -1) break;
      if (best.silence > 0.6) break;
      const other = await write(model, heard, language, temperature);
      if (repeats(best.said) ? !repeats(other.said) || other.sure > best.sure : !repeats(other.said) && other.sure > best.sure) best = other;
    }
    const empty = (best.silence > 0.6 && best.sure < -1) || repeats(best.said);
    const { segments, next } = empty ? { segments: [], next: length } : toSegments(best.said, length, (tokens) => model.vocabulary.decode(tokens));
    const offset = from / RATE;
    // At least a second forward, so that it always ends.
    from += Math.round(Math.max(1, next) * RATE);
    report({ language, segments: segments.map((s) => ({ ...s, start: s.start + offset, end: s.end + offset })), done: Math.min(1, from / audio.length) });
  }
}
