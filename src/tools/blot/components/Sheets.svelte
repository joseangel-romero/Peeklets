<script lang="ts" module>
  const seen = new WeakMap<Element, (visible: boolean) => void>();
  let watcher: IntersectionObserver | undefined;
  /** Pages are drawn a little before they come into view, and forgotten when they are far. */
  function watch(el: Element, react: (visible: boolean) => void) {
    watcher ??= new IntersectionObserver((entries) => { for (const entry of entries) seen.get(entry.target)?.(entry.isIntersecting); }, { rootMargin: '800px 0px' });
    seen.set(el, react);
    watcher.observe(el);
    return () => { watcher!.unobserve(el); seen.delete(el); };
  }
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import { fill, type Dict } from '../i18n';
  import { inside, type Box } from '../lib/boxes';
  import type { Doc } from '../lib/document';
  import Icon from '@/ui/Icon.svelte';

  let { t, doc, boxes, covering, busy, onchange }: {
    t: Dict['sheets']; doc: Doc; boxes: Box[];
    /** On a touch screen, whether a finger covers or scrolls. A mouse always covers. */
    covering: boolean; busy: boolean; onchange: (boxes: Box[]) => void;
  } = $props();

  let box: HTMLElement;
  let live = $state.raw<Box | null>(null);
  let failed = $state<Record<number, boolean>>({});
  let nextId = -1;

  function show(canvas: HTMLCanvasElement, n: number) {
    let run = 0;
    let width = 0;
    let visible = false;
    let timer: ReturnType<typeof setTimeout>;
    let chain = Promise.resolve();
    const paint = () => {
      clearTimeout(timer);
      const turn = ++run;
      if (!visible) { canvas.width = canvas.height = 0; return; }
      timer = setTimeout(() => {
        // One drawing at a time on the same canvas.
        chain = chain.then(async () => {
          if (turn !== run) return;
          const scale = (canvas.clientWidth * Math.min(2, devicePixelRatio || 1)) / doc.pages[n].w;
          // Drawn apart, so that the page does not blink.
          const next = document.createElement('canvas');
          await doc.draw(n, next, Math.min(scale, 4000 / Math.max(doc.pages[n].w, doc.pages[n].h)));
          if (turn !== run) return;
          canvas.width = next.width;
          canvas.height = next.height;
          canvas.getContext('2d')!.drawImage(next, 0, 0);
          canvas.dataset.drawn = 'true';
          failed[n] = false;
        }).catch(() => { if (turn === run) failed[n] = true; });
      }, 60);
    };
    const stop = watch(canvas, (value) => { visible = value; paint(); });
    const resize = new ResizeObserver(([{ contentRect }]) => { if (Math.abs(contentRect.width - width) > 1) { width = contentRect.width; paint(); } });
    resize.observe(canvas);
    return () => { run++; clearTimeout(timer); stop(); resize.disconnect(); };
  }

  // Covering

  type Way = 'draw' | 'move' | 'size';
  let act: { way: Way; box: Box; startX: number; startY: number; scale: number; moved: boolean; el: HTMLElement } | null = null;

  function onpointerdown(e: PointerEvent) {
    if (e.button || !e.isPrimary || busy) return;
    const el = (e.target as Element).closest<HTMLElement>('[data-page]');
    if (!el || (e.target as Element).closest('.x')) return;
    const own = (e.target as Element).closest<HTMLElement>('[data-box]');
    if (e.pointerType !== 'mouse' && !covering && !own) return;
    const page = Number(el.dataset.page), frame = el.getBoundingClientRect();
    const scale = doc.pages[page].w / frame.width;
    const [x, y] = [(e.clientX - frame.left) * scale, (e.clientY - frame.top) * scale];
    const existing = own && boxes.find(({ id }) => id === Number(own.dataset.box));
    act = {
      way: !existing ? 'draw' : (e.target as Element).closest('.corner') ? 'size' : 'move', box: existing || { id: 0, page, x, y, w: 0, h: 0, kind: 'manual' },
      startX: x, startY: y, scale, moved: false, el,
    };
    if (!existing) { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }
  }
  function onpointermove(e: PointerEvent) {
    if (!act) return;
    const { way, box: from, startX, startY, scale, el } = act;
    const frame = el.getBoundingClientRect(), page = doc.pages[from.page];
    const x = Math.min(page.w, Math.max(0, (e.clientX - frame.left) * scale)), y = Math.min(page.h, Math.max(0, (e.clientY - frame.top) * scale));
    if (!act.moved && Math.hypot(x - startX, y - startY) < 4 * scale) return;
    act.moved = true;
    if (way === 'draw') live = { ...from, x: Math.min(x, startX), y: Math.min(y, startY), w: Math.abs(x - startX), h: Math.abs(y - startY) };
    else if (way === 'move') live = inside({ ...from, x: from.x + x - startX, y: from.y + y - startY }, page);
    else live = inside({ ...from, w: Math.min(page.w - from.x, from.w + x - startX), h: Math.min(page.h - from.y, from.h + y - startY) }, page);
  }
  function finish(keep: boolean) {
    const [done, result] = [act, live];
    act = live = null;
    if (!keep || !done?.moved || !result) return;
    if (done.way === 'draw') add(inside(result, doc.pages[result.page]));
    else onchange(boxes.map((b) => (b.id === result.id ? result : b)));
  }
  function add(area: Box) {
    const id = nextId--;
    onchange([...boxes, { ...area, id }]);
    focus(id);
  }
  const focus = (id: number) => tick().then(() => box.querySelector<HTMLElement>(`[data-box="${id}"] .body`)?.focus({ preventScroll: true }));

  /** Puts an area in the middle of the page in view, to be moved with the keyboard. */
  export function addInView() {
    const middle = innerHeight / 2;
    const frames = [...box.querySelectorAll<HTMLElement>('[data-page]')].map((el) => ({ n: Number(el.dataset.page), rect: el.getBoundingClientRect() }));
    const { n, rect } = frames.reduce((a, b) => (Math.abs(b.rect.top + b.rect.height / 2 - middle) < Math.abs(a.rect.top + a.rect.height / 2 - middle) ? b : a));
    const { w, h } = doc.pages[n], area = box.getBoundingClientRect();
    const [top, bottom] = [Math.max(rect.top, area.top, 0), Math.min(rect.bottom, area.bottom, innerHeight)];
    const y = ((Math.max(top, (top + bottom) / 2) - rect.top) / rect.height) * h;
    add(inside({ id: 0, page: n, kind: 'manual', x: w * 0.35, y: y - h * 0.02, w: w * 0.3, h: Math.min(h * 0.05, w * 0.06) }, doc.pages[n]));
  }
  function remove(id: number) {
    const at = boxes.findIndex((b) => b.id === id);
    const next = boxes.filter((b) => b.id !== id);
    onchange(next);
    if (next.length) focus(next[Math.min(at, next.length - 1)].id);
  }
  function onkeydown(e: KeyboardEvent, target: Box) {
    if (busy || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(target.id); return; }
    const page = doc.pages[target.page], step = page.w / 100;
    const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key] ?? [0, 0];
    if (!dx && !dy) return;
    e.preventDefault();
    const next = e.shiftKey ? { ...target, w: target.w + dx, h: target.h + dy } : { ...target, x: target.x + dx, y: target.y + dy };
    onchange(boxes.map((b) => (b.id === target.id ? inside(next, page) : b)));
  }
  const name = (b: Box, i: number) => fill(t.area, { n: i + 1, kind: t.kinds[b.kind] });
</script>

<svelte:window {onpointermove} onpointerup={() => finish(true)} onpointercancel={() => finish(false)} onkeydown={(e) => { if (e.key === 'Escape') finish(false); }} />

<div class={['sheets', covering && 'covering']} bind:this={box}>
  {#each doc.pages as { w, h }, n (n)}
    {const own = $derived(boxes.filter((b) => b.page === n))}
    <!-- The button “Add an area” does the same with the keyboard. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="page" data-page={n} style:aspect-ratio="{w} / {h}" role="group" aria-label={fill(t.page, { n: n + 1 })} {onpointerdown}>
      <canvas {@attach (el) => show(el, n)}></canvas>
      {#if failed[n]}<p>{t.failed}</p>{/if}
      {#each own as original, i (original.id)}
        {const b = $derived(live?.id === original.id ? live : original)}
        <div class="box" data-box={b.id} style:left="{(b.x / w) * 100}%" style:top="{(b.y / h) * 100}%" style:width="{(b.w / w) * 100}%" style:height="{(b.h / h) * 100}%">
          <button class="body" aria-label={name(b, i)} title={t.kinds[b.kind]} onkeydown={(e) => onkeydown(e, original)} onclick={(e) => e.currentTarget.focus()}></button>
          <button class="x" aria-label="{t.remove}: {name(b, i)}" title={t.remove} disabled={busy} onclick={() => remove(b.id)}><Icon name="x" size={14} /></button>
          <span class="corner"></span>
        </div>
      {/each}
      {#if live && !live.id && live.page === n}<div class="box new" style:left="{(live.x / w) * 100}%" style:top="{(live.y / h) * 100}%" style:width="{(live.w / w) * 100}%" style:height="{(live.h / h) * 100}%"></div>{/if}
    </div>
  {/each}
</div>

<style>
  .sheets { flex: 1 1 0; min-width: 0; min-height: 0; overflow: auto; display: grid; justify-items: center; align-content: start; gap: 22px; padding: 22px; background: var(--paper); }
  .page { position: relative; width: min(100%, 900px); background: #fff; box-shadow: 0 0 0 1px var(--line-strong), 0 2px 8px rgb(0 0 0 / 0.1); cursor: crosshair; user-select: none; -webkit-user-select: none; }
  .covering .page { touch-action: none; }
  canvas { display: block; width: 100%; height: 100%; }
  .page > p { position: absolute; inset: 40% 20px auto; color: #4b5563; text-align: center; }
  .box { position: absolute; background: #000; touch-action: none; }
  .new { opacity: 0.7; }
  .body { position: absolute; inset: 0; width: 100%; padding: 0; border: 0; background: none; cursor: move; }
  .body:focus-visible, .body:focus { outline: 2px solid var(--focus); outline-offset: 1px; }
  .x { position: absolute; right: -13px; top: -13px; z-index: 2; display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 1px solid #cbd2cd; border-radius: 50%; background: #fff; color: #0b0d0c; cursor: pointer; opacity: 0; }
  .corner { position: absolute; right: -6px; bottom: -6px; z-index: 1; width: 13px; height: 13px; border: 2px solid #fff; border-radius: 4px; background: #1f7cf2; cursor: nwse-resize; opacity: 0; }
  .box:is(:hover, :focus-within) :is(.x, .corner) { opacity: 1; } .box:is(:hover, :focus-within) { z-index: 3; }
  @media (max-width: 900px) { .sheets { flex: none; overflow: visible; padding: 14px 14px 24px; } }
  @media (pointer: coarse) { .x { width: 32px; height: 32px; right: -18px; top: -18px; } .corner { width: 20px; height: 20px; right: -10px; bottom: -10px; } }
</style>
