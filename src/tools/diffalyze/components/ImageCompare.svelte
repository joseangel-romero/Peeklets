<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { fill, withBase, type Dict } from '../i18n';
  import { imageJob } from '../lib/tasks';
  import Icon from '@/ui/Icon.svelte';

  let { t, lang }: { t: Dict['image']; lang: string } = $props();

  type Side = 'a' | 'b';
  interface Picture { name: string; url: string; el: HTMLImageElement; w: number; h: number }
  const MODES = ['slider', 'overlay', 'difference', 'side'] as const;
  const MAX_PIXELS = 25_000_000;

  let pics = $state.raw<{ a: Picture | null; b: Picture | null }>({ a: null, b: null });
  let mode = $state<(typeof MODES)[number]>('slider');
  let position = $state(50);
  let opacity = $state(50);
  let tolerance = $state(10);
  let full = $state(false);
  let error = $state('');
  let busy = $state(false);
  let ready = $state(false);
  let dragging = $state<Side | null>(null);
  let result = $state.raw<{ url: string; percent: number; identical: boolean } | null>(null);
  let root: HTMLElement;

  const both = $derived(pics.a && pics.b ? { a: pics.a, b: pics.b } : null);
  const width = $derived(both ? Math.max(both.a.w, both.b.w) : 1);
  const height = $derived(both ? Math.max(both.a.h, both.b.h) : 1);
  const size = (p: Picture) => `${p.w} × ${p.h}`;

  async function decode(file: File): Promise<Picture | null> {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.src = url;
    try {
      await el.decode();
      const w = el.naturalWidth || 1000;
      const h = el.naturalHeight || 1000;
      if (w * h <= MAX_PIXELS) return { name: file.name, url, el, w, h };
      error = fill(t.tooLarge, { name: file.name });
    } catch { error = fill(t.error, { name: file.name }); }
    URL.revokeObjectURL(url);
    return null;
  }

  /** Latest reading of each side; older ones, and those from before starting over, are dropped. */
  const reading = { a: 0, b: 0 };
  async function load(files: FileList | File[] | null | undefined, side: Side) {
    const list = [...(files ?? [])].slice(0, 2);
    if (!list.length) return;
    error = '';
    const targets: Side[] = list.length === 2 ? ['a', 'b'] : [side];
    const ids = targets.map((target) => ++reading[target]);
    for (const [i, file] of list.entries()) {
      const target = targets[i];
      const pic = await decode(file);
      if (!pic) continue;
      if (reading[target] !== ids[i]) { URL.revokeObjectURL(pic.url); continue; }
      const replaced = pics[target];
      if (replaced) URL.revokeObjectURL(replaced.url);
      pics = { ...pics, [target]: pic };
    }
    diff();
  }

  function pixels(p: Picture): ImageData {
    const canvas = new OffscreenCanvas(p.w, p.h);
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(p.el, 0, 0, p.w, p.h);
    return ctx.getImageData(0, 0, p.w, p.h);
  }

  let runId = 0;
  async function diff() {
    const id = ++runId;
    if (!both) return;
    busy = true;
    try {
      const out = await imageJob.run({ a: pixels(both.a), b: pixels(both.b), tolerance: tolerance / 100 });
      if (!out || id !== runId) return;
      const canvas = new OffscreenCanvas(out.image.width, out.image.height);
      canvas.getContext('2d')!.putImageData(out.image, 0, 0);
      const url = URL.createObjectURL(await canvas.convertToBlob());
      if (id !== runId) { URL.revokeObjectURL(url); return; }
      if (result) URL.revokeObjectURL(result.url);
      result = { url, percent: out.percent, identical: out.identical };
    } catch {
      if (id === runId) error = fill(t.error, { name: `${both.a.name}, ${both.b.name}` });
    } finally { if (id === runId) busy = false; }
  }

  async function example() {
    const get = async (name: string) =>
      new File([await (await fetch(withBase(`diffalyze/${name}`))).blob()], name, { type: 'image/svg+xml' });
    try { load(await Promise.all([get('example-a.svg'), get('example-b.svg')]), 'a'); }
    catch { error = fill(t.error, { name: 'example-a.svg' }); }
  }

  function release() {
    for (const p of [pics.a, pics.b]) if (p) URL.revokeObjectURL(p.url);
    if (result) URL.revokeObjectURL(result.url);
  }
  function startOver() {
    runId++;
    reading.a++; reading.b++;
    release();
    pics = { a: null, b: null };
    result = null; error = ''; busy = false;
  }

  const percent = (p: number) => (p > 0 && p < 0.01 ? '< 0.01' : p.toLocaleString(lang, { maximumFractionDigits: 2 }));
  let timer: ReturnType<typeof setTimeout>;
  onMount(() => { ready = true; });
  onDestroy(() => { if (ready) release(); });
</script>

<svelte:window onpaste={(e) => { const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/')); if (files.length) load(files, pics.a ? 'b' : 'a'); }} />

{#snippet picker(side: Side, text: string, cls: string)}
  <label class={cls}>{text}
    <input type="file" accept="image/*" multiple aria-label="{text}: {t[side === 'a' ? 'original' : 'changed']}"
      onchange={(e) => { load(e.currentTarget.files, side); e.currentTarget.value = ''; }} />
  </label>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="tool" data-mode={both ? 'result' : 'edit'} bind:this={root} data-ready={ready}
  ondragover={(e) => { e.preventDefault(); const r = root.getBoundingClientRect(); dragging = e.clientX < r.left + r.width / 2 ? 'a' : 'b'; }}
  ondragleave={(e) => { if (!root.contains(e.relatedTarget as Node)) dragging = null; }}
  ondrop={(e) => { e.preventDefault(); load(e.dataTransfer?.files, dragging ?? 'a'); dragging = null; }}>

  {#if both}
    <div class="bar">
      <div class="seg" role="group" aria-label={t.view}>
        {#each MODES as m}<button aria-pressed={mode === m} onclick={() => (mode = m)}>{t[m]}</button>{/each}
      </div>
      <p class="result" role="status">
        {#if busy}{t.working}{:else if result}{result.identical ? t.same : result.percent === 0 ? t.sameTolerance : fill(t.result, { p: percent(result.percent) })}{/if}
      </p>
      <div class="end">
        <button class="btn icon" title={t.swap} aria-label={t.swap} onclick={() => { pics = { a: pics.b, b: pics.a }; diff(); }}><Icon name="swap" /></button>
        <div class="seg" role="group" aria-label={t.zoom}>
          <button aria-pressed={!full} onclick={() => (full = false)}>{t.zoomFit}</button>
          <button aria-pressed={full} onclick={() => (full = true)}>{t.zoomFull}</button>
        </div>
        <button class="btn line" onclick={startOver}>{t.startOver}</button>
      </div>
    </div>
  {/if}
  {#if error}<p class="alert" role="alert">{error}</p>{/if}

  {#if both}
    <div class="sheet">
    <div class="names">
      {#each ['a', 'b'] as const as side}
        <div><span class="dot {side}">{both[side].name}</span><span class="size">{size(both[side])}</span>{@render picker(side, t.replace, 'btn pick')}</div>
      {/each}
    </div>
    {#if both.a.w !== both.b.w || both.a.h !== both.b.h}<p class="note">{fill(t.sizes, { a: size(both.a), b: size(both.b) })}</p>{/if}

    <div class={['view', full && 'full']}>
      {#if mode === 'side'}
        <div class="pair"><div><img src={both.a.url} alt={both.a.name} /></div><div><img src={both.b.url} alt={both.b.name} /></div></div>
      {:else}
        <div class="canvas" style:aspect-ratio="{width} / {height}" style:width={full ? `${width}px` : `min(100%, ${(70 * width) / height}vh, ${width * 2}px)`}>
          {#if mode === 'difference'}
            {#if result}<img src={result.url} alt={t.difference} style:width="100%" />{/if}
          {:else}
            <img src={both.a.url} alt={both.a.name} style:width="{(both.a.w / width) * 100}%" style:clip-path={mode === 'slider' ? `inset(0 calc(100% - ${(position * width) / both.a.w}%) 0 0)` : 'none'} />
            <img src={both.b.url} alt={both.b.name} style:width="{(both.b.w / width) * 100}%" style:opacity={mode === 'overlay' ? opacity / 100 : 1}
              style:clip-path={mode === 'slider' ? `inset(0 0 0 ${(position * width) / both.b.w}%)` : 'none'} />
            {#if mode === 'slider'}
              <div class="divider" style:left="{position}%"><span><Icon name="swap" size={16} /></span></div>
              <input class="drag" type="range" min="0" max="100" step="0.1" aria-label={t.position} bind:value={position} />
            {/if}
          {/if}
        </div>
      {/if}
    </div>

    {#if mode === 'overlay'}
      <label class="range">{t.opacity}<input type="range" min="0" max="100" bind:value={opacity} /><output>{opacity}%</output></label>
    {:else if mode === 'difference'}
      <div class="range">
        <label for="tolerance">{t.tolerance}</label>
        <input id="tolerance" type="range" min="0" max="50" bind:value={tolerance} oninput={() => { clearTimeout(timer); timer = setTimeout(diff, 200); }} /><output>{tolerance}%</output>
        {#if result}<a class="btn line" href={result.url} download="diffalyze.png">{t.download}</a>{/if}
      </div>
    {/if}
    </div>
  {:else}
    <div class="cards">
      {#each ['a', 'b'] as const as side}
        <section class={['card', side, dragging === side && 'over']}>
          <header>
            <span class="dot {side}">{pics[side]?.name ?? t[side === 'a' ? 'original' : 'changed']}</span>
            {#if pics[side]}{@render picker(side, t.replace, 'btn pick')}{/if}
          </header>
          {#if pics[side]}
            <img src={pics[side]!.url} alt={pics[side]!.name} />
          {:else}
            <div class="empty">
              <span class="tile"><Icon name="image" size={24} /></span>
              <p>{t.drop}</p>
              {@render picker(side, t.choose, 'btn line pick')}
            </div>
          {/if}
        </section>
      {/each}
    </div>
    <div class="foot"><button class="btn primary" onclick={example}>{t.example}<Icon name="right" /></button></div>
  {/if}
</div>

<style>
  .result { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
  .alert, .note { margin: 0; padding: 12px 20px; border-bottom: 1px solid var(--line); }
  .alert { background: var(--del-bg); } .note { color: var(--muted); }
  .names { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid var(--line); }
  .names > div { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 4px 20px; }
  .names > div + div { border-left: 1px solid var(--line); }
  .size { color: var(--muted); font-size: 14px; white-space: nowrap; flex: 1; }
  .pick { position: relative; cursor: pointer; }
  .pick input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; font-size: 0; }
  .pick:focus-within { outline: 2px solid var(--ink); outline-offset: 2px; }

  .card img { flex: 1; min-height: 0; max-width: calc(100% - 40px); object-fit: contain; margin: 8px 20px 20px; }

  .view { padding: 24px; background: var(--soft); overflow: auto; }
  .view.full { max-height: 82vh; }
  .canvas { position: relative; margin-inline: auto; background: repeating-conic-gradient(var(--line) 0 25%, var(--bg) 0 50%) 0 0 / 18px 18px; }
  .canvas img { position: absolute; left: 0; top: 0; display: block; height: auto; }
  .divider { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.45); pointer-events: none; }
  .divider span { position: absolute; top: 50%; left: 50%; display: grid; place-items: center; width: 38px; height: 38px; transform: translate(-50%, -50%); border-radius: 50%; background: #fff; color: #17191c; box-shadow: 0 1px 6px rgb(0 0 0 / 0.4); }
  .drag { position: absolute; inset: 0 -8px; width: calc(100% + 16px); height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; }
  .canvas:has(.drag:focus-visible) .divider span { outline: 3px solid var(--ink); outline-offset: 2px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .pair div { min-width: 0; overflow: auto; }
  .pair img { max-width: 100%; display: block; margin-inline: auto; }
  .full .pair img { max-width: none; }
  .range { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding: 12px 20px; border-top: 1px solid var(--line); }
  .range input { flex: 0 1 320px; accent-color: var(--ink); } output { min-width: 3.500em; font-variant-numeric: tabular-nums; }

  @media (max-width: 700px) {
    .names { grid-template-columns: 1fr; }
    .names > div + div { border-left: 0; border-top: 1px solid var(--line); }
    .view { padding: 10px; } .pair { gap: 8px; }
  }
</style>
