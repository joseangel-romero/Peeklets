<script lang="ts" module>
  /** One watcher for every page. They are drawn a little before they come into view. */
  const seen = new WeakMap<Element, (visible: boolean) => void>();
  let watcher: IntersectionObserver | undefined;
  function watch(el: Element, react: (visible: boolean) => void) {
    watcher ??= new IntersectionObserver((entries) => { for (const entry of entries) seen.get(entry.target)?.(entry.isIntersecting); }, { rootMargin: '500px 0px' });
    seen.set(el, react);
    watcher.observe(el);
    return () => { watcher!.unobserve(el); seen.delete(el); };
  }
</script>

<script lang="ts">
  import type { PDFDocumentProxy } from '@/lib/pdf';
  import { draw } from '../lib/thumbs';

  let { doc, index, turn, size, failed }: { doc: PDFDocumentProxy; index: number; turn: number; size: number; failed: string } = $props();

  let canvas: HTMLCanvasElement;
  let box: HTMLElement;
  let visible = $state(false);
  let phase = $state<'wait' | 'done' | 'failed'>('wait');

  $effect(() => watch(box, (value) => (visible = value)));
  $effect(() => {
    if (!visible) {
      // A long document would fill the memory with pages that nobody is looking at.
      canvas.width = canvas.height = 0;
      phase = 'wait';
      return;
    }
    const pixels = Math.round(size * Math.min(2, devicePixelRatio || 1));
    let stop: (() => void) | undefined;
    // Waits for the slider to stop.
    const timer = setTimeout(() => { stop = draw(doc, index, canvas, pixels, (ok) => (phase = ok ? 'done' : 'failed')); }, 60);
    return () => { clearTimeout(timer); stop?.(); };
  });
</script>

<span class={['thumb', phase]} bind:this={box}><canvas bind:this={canvas} class="t{turn}"></canvas>{#if phase === 'failed'}<small>{failed}</small>{/if}</span>

<style>
  .thumb { position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 1; }
  canvas { position: absolute; inset: 0; margin: auto; max-width: 100%; max-height: 100%; background: #fff; box-shadow: 0 0 0 1px var(--line-strong), 0 2px 6px rgb(0 0 0 / 0.1); transition: transform 0.18s; }
  .wait canvas { visibility: hidden; }
  .wait::before { content: ''; position: absolute; inset: 4% 16%; border-radius: 2px; background: var(--soft); }
  .t90 { transform: rotate(90deg); } .t180 { transform: rotate(180deg); } .t270 { transform: rotate(270deg); }
  small { position: absolute; padding: 0 20px; color: #4b5563; font-size: 13px; text-align: center; }
</style>
