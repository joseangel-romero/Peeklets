/** Whisper hears 30 seconds at a time, as 80 bands of sound every 10 milliseconds. */
export const RATE = 16_000;
export const WINDOW = 30 * RATE;
export const BANDS = 80;
export const FRAMES = 3000;
const SIZE = 400, HOP = 160, BINS = SIZE / 2 + 1;

const hann = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
const COS = Float64Array.from({ length: SIZE }, (_, i) => Math.cos((2 * Math.PI * i) / SIZE));
const SIN = Float64Array.from({ length: SIZE }, (_, i) => Math.sin((2 * Math.PI * i) / SIZE));

/** Fourier transform that halves the signal while it can: 400, 200, 100, 50 and 25. */
function transform(input: Float32Array, start: number, stride: number, n: number, re: Float64Array, im: Float64Array, out: number) {
  const turn = SIZE / n;
  if (n % 2) {
    for (let k = 0; k < n; k++) {
      let r = 0, i = 0;
      for (let j = 0; j < n; j++) {
        const at = ((j * k) % n) * turn, value = input[start + j * stride];
        r += value * COS[at];
        i -= value * SIN[at];
      }
      re[out + k] = r;
      im[out + k] = i;
    }
    return;
  }
  const half = n / 2;
  transform(input, start, stride * 2, half, re, im, out);
  transform(input, start + stride, stride * 2, half, re, im, out + half);
  for (let k = 0; k < half; k++) {
    const c = COS[k * turn], s = SIN[k * turn], a = out + k, b = a + half;
    const r = re[b] * c + im[b] * s, i = im[b] * c - re[b] * s;
    re[b] = re[a] - r; im[b] = im[a] - i;
    re[a] += r; im[a] += i;
  }
}

/** The bands follow how people hear: narrow for low sounds, wide for high ones. This is Slaney's scale. */
const toMel = (hz: number) => (hz < 1000 ? (3 * hz) / 200 : 15 + (27 * Math.log(hz / 1000)) / Math.log(6.4));
const toHz = (mel: number) => (mel < 15 ? (200 * mel) / 3 : 1000 * Math.exp((Math.log(6.4) * (mel - 15)) / 27));
const filters = Array.from({ length: BANDS }, (_, band) => {
  const edge = (i: number) => toHz((toMel(RATE / 2) * i) / (BANDS + 1));
  const [low, mid, high] = [edge(band), edge(band + 1), edge(band + 2)];
  const weights: [bin: number, weight: number][] = [];
  for (let bin = 0; bin < BINS; bin++) {
    const hz = (bin * RATE) / SIZE;
    const weight = Math.min((hz - low) / (mid - low), (high - hz) / (high - mid));
    if (weight > 0) weights.push([bin, (weight * 2) / (high - low)]);
  }
  return weights;
});

/** What the model receives for the 30 seconds that start at `from`. After the end there is silence. */
export function spectrogram(audio: Float32Array, from: number): Float32Array {
  const padded = new Float32Array(WINDOW + SIZE);
  padded.set(audio.subarray(from, from + WINDOW), SIZE / 2);
  // The edges are mirrored, so that they do not sound like a click.
  for (let i = 0; i < SIZE / 2; i++) {
    padded[i] = padded[SIZE - i];
    padded[WINDOW + SIZE / 2 + i] = padded[WINDOW + SIZE / 2 - 2 - i];
  }
  const out = new Float32Array(BANDS * FRAMES);
  const frame = new Float32Array(SIZE), re = new Float64Array(SIZE), im = new Float64Array(SIZE);
  let max = -Infinity;
  for (let t = 0; t < FRAMES; t++) {
    for (let i = 0; i < SIZE; i++) frame[i] = padded[t * HOP + i] * hann[i];
    transform(frame, 0, 1, SIZE, re, im, 0);
    for (let band = 0; band < BANDS; band++) {
      let sum = 0;
      for (const [bin, weight] of filters[band]) sum += weight * (re[bin] ** 2 + im[bin] ** 2);
      const value = Math.log10(Math.max(sum, 1e-10));
      out[band * FRAMES + t] = value;
      if (value > max) max = value;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = (Math.max(out[i], max - 8) + 4) / 4;
  return out;
}
