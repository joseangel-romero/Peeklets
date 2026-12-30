import { RATE } from './mel';

export type AudioProblem = 'large' | 'long' | 'unreadable' | 'silent';
export class AudioError extends Error {
  constructor(public problem: AudioProblem) { super(problem); }
}
export const MAX_BYTES = 300 * 1024 * 1024;
export const MAX_SECONDS = 60 * 60;

/** The sound of a file, in one channel at 16 kHz. */
export async function readAudio(file: Blob): Promise<Float32Array<ArrayBuffer>> {
  if (file.size > MAX_BYTES) throw new AudioError('large');
  let sound: AudioBuffer;
  // This context plays nothing: it only sets the rate.
  try { sound = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer()); } catch { throw new AudioError('unreadable'); }
  if (sound.duration > MAX_SECONDS) throw new AudioError('long');
  if (!sound.length) throw new AudioError('silent');
  const mono = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) {
    const channel = sound.getChannelData(c);
    for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / sound.numberOfChannels;
  }
  return mono;
}

/** Plays the recording. An <audio> element would need a looser security policy. */
export class Player {
  private context: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;
  private startedAt = 0;
  private from = 0;
  constructor(private audio: Float32Array<ArrayBuffer>, private onend: () => void) {}

  get time() { return this.source ? Math.min(this.audio.length / RATE, this.from + Math.max(0, this.context!.currentTime - this.startedAt)) : this.from; }
  play(from = this.from) {
    this.halt();
    const context = (this.context ??= new AudioContext());
    context.resume();
    if (!this.buffer) { this.buffer = context.createBuffer(1, this.audio.length, RATE); this.buffer.copyToChannel(this.audio, 0); }
    this.from = from >= this.buffer.duration - 0.05 ? 0 : from;
    const source = context.createBufferSource();
    source.buffer = this.buffer;
    source.connect(context.destination);
    source.onended = () => { if (this.source === source) { this.source = null; this.from = 0; this.onend(); } };
    source.start(0, this.from);
    this.startedAt = context.currentTime;
    this.source = source;
  }
  pause() { this.from = this.time; this.halt(); }
  private halt() { const { source } = this; this.source = null; source?.stop(); }
  close() { this.halt(); this.context?.close(); this.context = null; }
}
