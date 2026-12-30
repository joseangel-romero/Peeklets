import engineUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { severalCores } from './cores';
import { DownloadError, forgetOld, MODEL_BYTES, part } from './store';
import { Vocabulary } from './tokens';
import { transcribe, type Model, type Progress } from './whisper';

export interface SpeechRequest { audio: Float32Array<ArrayBuffer>; language: string | null; base: string }
export type SpeechProblem = 'download' | 'memory' | 'failed';
export type SpeechEvent = { download: number } | { starting: true } | { progress: Progress } | { done: true } | { problem: SpeechProblem };

const send = (event: SpeechEvent) => postMessage(event);
let model: Promise<Model> | null = null;

async function load(base: string): Promise<Model> {
  let received = 0;
  const onbytes = (bytes: number) => { received += bytes; send({ download: received / MODEL_BYTES }); };
  const ort = await import('onnxruntime-web/wasm').catch((error) => { throw new DownloadError(String(error)); });
  ort.env.wasm.wasmPaths = { mjs: new URL(engineUrl, location.href).href, wasm: new URL(wasmUrl, location.href).href };
  // Several cores need a page isolated from other sites, which the service worker provides.
  ort.env.wasm.numThreads = crossOriginIsolated && severalCores(navigator.userAgent) ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  ort.env.wasm.wasmBinary = await fetch(wasmUrl).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).catch((error) => { throw new DownloadError(String(error)); });
  const json = async (name: 'vocabulary' | 'settings') => JSON.parse(new TextDecoder().decode(await part(base, name, onbytes)));
  const vocabulary = new Vocabulary(await json('vocabulary'));
  const { suppress_tokens: banned } = await json('settings');
  const options = { executionProviders: ['wasm'], enableCpuMemArena: true };
  // One after the other, so that both are never twice in memory.
  const encoder = await ort.InferenceSession.create(await part(base, 'encoder', onbytes), options);
  const decoder = await ort.InferenceSession.create(await part(base, 'decoder', onbytes), options);
  forgetOld().catch(() => {});
  return { encoder, decoder, vocabulary, banned, layers: 6, heads: 8, Tensor: ort.Tensor };
}

onmessage = async ({ data: { audio, language, base } }: MessageEvent<SpeechRequest>) => {
  try {
    const ready = await (model ??= load(base));
    send({ starting: true });
    await transcribe(ready, audio, language, (progress) => send({ progress }));
    send({ done: true });
  } catch (error) {
    model = null;
    const memory = error instanceof RangeError || /memory|allocat|bad_alloc/i.test(String(error));
    send({ problem: error instanceof DownloadError ? 'download' : memory ? 'memory' : 'failed' });
  }
};
