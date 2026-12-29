<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import type { Mood } from '@/site/mascots';
  import { download } from '@/lib/files';
  import { TimeoutError } from '@/lib/latest-job';
  import CompareSlider from '@/ui/CompareSlider.svelte';
  import Icon from '@/ui/Icon.svelte';
  import { fill, withBase, type Dict } from './i18n';
  import type { Converted, ConvertProblem } from './lib/convert.worker';
  import { FORMAT_NAMES, FORMATS, formatBytes, MAX_PIXELS, outputName, uniqueNames, type Format } from './lib/formats';
  import { inspect } from './lib/metadata';
  import { convertJob } from './lib/tasks';

  let { t, lang }: { t: Dict['app']; lang: string } = $props();

  type Problem = ConvertProblem | 'timeout';
  interface Item {
    id: number; file: File; url: string; w: number; h: number; source: Format; location: boolean;
    status: 'wait' | 'work' | 'done' | 'error';
    problem?: Problem;
    thumb?: string;
    /** Latest result. It stays in sight, dimmed, while a newer one is on its way. */
    out?: Omit<Converted, 'thumb'> & { url: string; format: Format };
  }
  const SETTINGS = 'peeklets:puff:settings';
  const EXAMPLES = ['example-harbour.jpg', 'example-poster.png'];

  let items = $state<Item[]>([]);
  let selected = $state(0);
  let format = $state<Format | 'keep'>('keep');
  let quality = $state(75);
  let maxW = $state<number | null>(null);
  let maxH = $state<number | null>(null);
  let full = $state(false);
  let position = $state(50);
  let alerts = $state<string[]>([]);
  let dragging = $state(false);
  let celebrating = $state(false);
  let ready = $state(false);
  let list = $state<HTMLElement>();
  let view = $state<HTMLElement>();

  const target = (item: Item) => (format === 'keep' ? item.source : format);
  const current = $derived(items.find((item) => item.id === selected) ?? items[0]);
  const finished = $derived(items.filter((item) => item.status === 'done'));
  const working = $derived(items.some((item) => item.status === 'wait' || item.status === 'work'));
  const failed = $derived(items.some((item) => item.status === 'error'));
  const lossless = $derived(items.length > 0 && items.every((item) => target(item) === 'png'));
  const names = $derived(uniqueNames(items.map((item) => outputName(item.file.name, item.out?.format ?? target(item)))));
  const total = $derived({
    before: finished.reduce((sum, item) => sum + item.file.size, 0),
    after: finished.reduce((sum, item) => sum + item.out!.blob.size, 0),
  });
  const mood = $derived<Mood>(alerts.length || failed ? 'oops' : working ? 'work' : celebrating ? 'done' : 'idle');

  const bytes = (n: number) => formatBytes(n, lang);
  const change = (before: number, after: number) => (after / before - 1).toLocaleString(lang, { style: 'percent', signDisplay: 'exceptZero' });
  const size = (w: number, h: number) => `${w} × ${h}`;

  // The mascot lives in the heading, outside this component.
  $effect(() => { document.querySelector('.hero .mk')?.setAttribute('data-mood', mood); });

  // Workers

  // Two at once on a computer. A phone may not have the memory for two photos.
  const lanes = Array.from({ length: typeof matchMedia === 'undefined' || matchMedia('(pointer: coarse)').matches ? 1 : 2 },
    () => ({ job: convertJob(), item: 0, turn: 0 }));
  let calm: ReturnType<typeof setTimeout>;

  async function work(lane: (typeof lanes)[number]) {
    const turn = ++lane.turn;
    for (;;) {
      const item = current?.status === 'wait' ? current : items.find((i) => i.status === 'wait');
      if (!item) break;
      lane.item = item.id;
      item.status = 'work';
      const to = target(item);
      let result: Awaited<ReturnType<typeof lane.job.run>> | { problem: 'timeout' };
      try { result = await lane.job.run({ file: item.file, format: to, quality, maxW, maxH, thumb: !item.thumb }); }
      catch (e) { result = { problem: e instanceof TimeoutError ? 'timeout' : 'failed' }; }
      if (turn !== lane.turn || !result) return;
      if (item.out) URL.revokeObjectURL(item.out.url);
      if ('problem' in result) {
        item.out = undefined;
        item.problem = result.problem;
        item.status = 'error';
        // Whatever went wrong may have left the encoder unusable.
        lane.job.stop();
      } else {
        const { thumb, ...out } = result;
        if (thumb) item.thumb = URL.createObjectURL(thumb);
        item.out = { ...out, format: to, url: URL.createObjectURL(out.blob) };
        item.status = 'done';
      }
    }
    lane.item = 0;
    if (items.length && !working && !failed) {
      celebrating = true;
      clearTimeout(calm);
      calm = setTimeout(() => (celebrating = false), 2400);
    }
  }
  function halt(lane: (typeof lanes)[number]) {
    if (!lane.item) return;
    lane.turn++;
    lane.item = 0;
    lane.job.stop();
  }
  const start = () => { for (const lane of lanes) if (!lane.item) work(lane); };

  /** Converts everything again after a change of settings. Old results can no longer be downloaded all at once. */
  let timer: ReturnType<typeof setTimeout>;
  function redo(delay = 0) {
    clearTimeout(timer);
    lanes.forEach(halt);
    for (const item of items) { item.status = 'wait'; item.problem = undefined; }
    timer = setTimeout(start, delay);
  }
  // Waits for the slider or the keyboard to stop.
  const redoSoon = () => redo(300);

  // Images

  /** The browser only reads the header to answer this, so a huge image does not fill the memory. */
  function measure(url: string): Promise<{ w: number; h: number } | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  let nextId = 1;
  let session = 0;
  async function add(files: Iterable<File> | null | undefined) {
    const chosen = [...(files ?? [])];
    if (!chosen.length) return;
    const at = session;
    alerts = [];
    const reject = (problem: keyof Dict['app']['rejected'], file: File) => { alerts.push(fill(t.rejected[problem], { name: file.name })); };
    for (const file of chosen) {
      const info = await file.arrayBuffer().then((buffer) => inspect(new Uint8Array(buffer)), () => null);
      if (at !== session) return;
      if (!info) { reject('damaged', file); continue; }
      if (info.format === 'heic') { reject('heic', file); continue; }
      if (!info.format) { reject('unsupported', file); continue; }
      if (info.animated) { reject('animated', file); continue; }
      const url = URL.createObjectURL(file);
      const dimensions = await measure(url);
      if (at !== session || !dimensions || dimensions.w * dimensions.h > MAX_PIXELS) {
        URL.revokeObjectURL(url);
        if (at !== session) return;
        reject(dimensions ? 'tooLarge' : 'damaged', file);
        continue;
      }
      items.push({ id: nextId++, file, url, ...dimensions, source: info.format, location: info.location, status: 'wait' });
      if (items.length === 1) selected = items[0].id;
      start();
    }
  }

  function release(item: Item) {
    for (const url of [item.url, item.thumb, item.out?.url]) if (url) URL.revokeObjectURL(url);
  }
  function remove(item: Item) {
    if (items.length === 1) { startOver(); return; }
    const index = items.findIndex((i) => i.id === item.id);
    items.splice(index, 1);
    release(item);
    if (selected === item.id) selected = items[Math.min(index, items.length - 1)].id;
    for (const lane of lanes) if (lane.item === item.id) halt(lane);
    start();
    tick().then(() => list?.querySelectorAll<HTMLElement>('.pick')[Math.min(index, items.length - 1)]?.focus());
  }
  function startOver() {
    session++;
    clearTimeout(timer);
    lanes.forEach(halt);
    items.forEach(release);
    items = [];
    alerts = [];
    celebrating = full = false;
    position = 50;
  }

  async function example() {
    const at = session;
    try {
      const files = await Promise.all(EXAMPLES.map(async (name) => {
        const response = await fetch(withBase(`puff/${name}`));
        if (!response.ok) throw new Error(response.statusText);
        return new File([await response.blob()], name);
      }));
      if (at === session) await add(files);
    } catch { alerts = [t.exampleFailed]; }
  }

  async function downloadAll() {
    const ready = items.flatMap((item, i) => (item.status === 'done' ? [{ name: names[i], input: item.out!.blob }] : []));
    if (ready.length === 1) { download(ready[0].input, ready[0].name); return; }
    try {
      const { downloadZip } = await import('client-zip');
      download(await downloadZip(ready).blob(), 'puff.zip');
    } catch { alerts = [t.zipFailed]; }
  }

  async function zoom(value: boolean) {
    full = value;
    await tick();
    // Start where the divider is.
    if (full && view) view.scrollTo((view.scrollWidth * position) / 100 - view.clientWidth / 2, (view.scrollHeight - view.clientHeight) / 2);
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      if (saved.format === 'keep' || FORMATS.includes(saved.format)) format = saved.format;
      if (saved.quality >= 1 && saved.quality <= 100) quality = Math.round(saved.quality);
    } catch { /* storage blocked or corrupt: use the defaults */ }
    ready = true;
  });
  $effect(() => {
    const value = JSON.stringify({ format, quality });
    if (ready) try { localStorage.setItem(SETTINGS, value); } catch { /* storage blocked */ }
  });
  onDestroy(() => { if (ready) startOver(); });
</script>

<svelte:window
  onpaste={(e) => { if (e.clipboardData?.files.length) { e.preventDefault(); add(e.clipboardData.files); } }}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dragging = true; } }}
  ondragleave={(e) => { if (!e.relatedTarget) dragging = false; }}
  ondrop={(e) => { dragging = false; if (e.dataTransfer?.files.length) { e.preventDefault(); add(e.dataTransfer.files); } }} />

{#snippet picker(text: string)}
  <label class="btn line picker">{text}
    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onchange={(e) => { add([...(e.currentTarget.files ?? [])]); e.currentTarget.value = ''; }} />
  </label>
{/snippet}

<div class={['tool', dragging && 'over']} data-mode={items.length ? 'result' : 'edit'} data-ready={ready}>
  {#if items.length}
    <div class="bar">
      <div class="seg" role="group" aria-label={t.format}>
        <button aria-pressed={format === 'keep'} onclick={() => { format = 'keep'; redo(); }}>{t.keep}</button>
        {#each FORMATS as f}<button aria-pressed={format === f} onclick={() => { format = f; redo(); }}>{FORMAT_NAMES[f]}</button>{/each}
      </div>
      {#if !lossless}
        <label class="quality">{t.quality}<input type="range" min="1" max="100" bind:value={quality} oninput={redoSoon} /><output>{quality}</output></label>
      {/if}
      <div class="limits" role="group" aria-label={t.maxSize}>
        <span>{t.maxSize}</span>
        <input type="number" min="1" inputmode="numeric" placeholder={t.any} aria-label={t.maxWidth} bind:value={maxW} oninput={redoSoon} />×<input
          type="number" min="1" inputmode="numeric" placeholder={t.any} aria-label={t.maxHeight} bind:value={maxH} oninput={redoSoon} />px
      </div>
      <div class="end">
        {@render picker(t.add)}
        <button class="btn" onclick={startOver}>{t.startOver}</button>
      </div>
    </div>
  {/if}

  {#if alerts.length}<div class="alert" role="alert">{#each alerts as alert}<p>{alert}</p>{/each}</div>{/if}

  {#if items.length && current}
    {#if lossless}<p class="note">{t.pngHint}</p>{/if}
    <div class="sheet">
      <ul aria-label={t.images} bind:this={list}>
        {#each items as item, i (item.id)}
          <li class={{ on: item.id === current.id, stale: item.out && item.status !== 'done' }}>
            <button class="pick" aria-label={fill(t.show, { name: item.file.name })} aria-pressed={item.id === current.id} onclick={() => (selected = item.id)}></button>
            <span class="thumb">{#if item.thumb}<img src={item.thumb} alt="" />{:else}<Icon name="image" size={20} />{/if}</span>
            <div class="about">
              <strong title={names[i]}>{names[i]}</strong>
              <span>
                {#if item.out}{bytes(item.file.size)} → {bytes(item.out.blob.size)}
                {:else}{bytes(item.file.size)}{#if item.status !== 'error'} · {item.status === 'work' ? t.working : t.waiting}{/if}{/if}
              </span>
              {#if item.location && item.out}<span>{t.location}</span>{/if}
            </div>
            {#if item.out}
              <b class={{ less: item.out.blob.size < item.file.size }}>{change(item.file.size, item.out.blob.size)}</b>
              <a class="btn icon" href={item.out.url} download={names[i]} title={fill(t.download, { name: names[i] })} aria-label={fill(t.download, { name: names[i] })}><Icon name="download" /></a>
            {:else if item.status === 'error'}
              <button class="btn retry" onclick={() => { item.status = 'wait'; item.problem = undefined; start(); }}>{t.retry}</button>
            {/if}
            <button class="btn icon" title={fill(t.remove, { name: item.file.name })} aria-label={fill(t.remove, { name: item.file.name })} onclick={() => remove(item)}><Icon name="x" /></button>
            {#if item.status === 'error'}<p class="problem">{t.problems[item.problem!]}</p>{/if}
          </li>
        {/each}
      </ul>

      <section class="compare">
        <header>
          <p><strong>{t.before}</strong><span>{FORMAT_NAMES[current.source]} · {size(current.w, current.h)} · {bytes(current.file.size)}</span></p>
          <div class="seg" role="group" aria-label={t.zoom}>
            <button aria-pressed={!full} onclick={() => zoom(false)}>{t.zoomFit}</button>
            <button aria-pressed={full} onclick={() => zoom(true)}>{t.zoomFull}</button>
          </div>
          <p class="after"><strong>{t.after}</strong><span>
            {#if current.out}{FORMAT_NAMES[current.out.format]} · {size(current.out.w, current.out.h)} · {bytes(current.out.blob.size)}
            {:else if current.status === 'error'}–
            {:else}{FORMAT_NAMES[target(current)]} · {t.working}{/if}
          </span></p>
        </header>
        <div class={['view', full && 'full']} bind:this={view}>
          <div class={['canvas', current.status !== 'done' && 'stale']} style:aspect-ratio="{current.w} / {current.h}"
            style:width={full ? `${current.w}px` : `min(100%, ${(52 * current.w) / current.h}vh, ${current.w * 2}px)`}>
            {#if current.out}
              <CompareSlider label={t.position} bind:position a={{ name: t.before, url: current.url, w: current.w, h: current.h }}
                b={{ name: t.after, url: current.out.url, w: current.w, h: current.h }} />
            {:else}
              <img src={current.url} alt={current.file.name} style:width="100%" />
            {/if}
          </div>
        </div>
        {#if current.out?.kept}<p class="note last">{t.kept}</p>{/if}
      </section>
    </div>
    <div class="foot">
      <p role="status">
        {#if working}{fill(t.progress, { n: finished.length, total: items.length })}
        {:else if finished.length}{fill(t.total, { before: bytes(total.before), after: bytes(total.after) })} <b class={{ less: total.after < total.before }}>{change(total.before, total.after)}</b>{/if}
      </p>
      <button class="btn primary" disabled={working || !finished.length} onclick={downloadAll}>{finished.length === 1 && items.length === 1 ? t.downloadOne : t.downloadAll}<Icon name="download" /></button>
    </div>
  {:else}
    <div class="drop">
      <div class="empty">
        <span class="tile"><Icon name="image" size={24} /></span>
        <p>{dragging ? t.dropHere : t.drop}</p>
        {@render picker(t.choose)}
      </div>
    </div>
    <div class="foot"><button class="btn primary" onclick={example}>{t.example}<Icon name="right" /></button></div>
  {/if}
</div>

<style>
  .over { outline: 3px dashed var(--focus); outline-offset: 4px; }
  .drop { position: relative; height: clamp(270px, 42vh, 520px); }
  .drop .empty { inset: 20px; }
  .drop .tile { background: color-mix(in srgb, var(--tool) 16%, var(--bg)); color: light-dark(#1762c4, #83bdf5); }

  .quality, .limits { display: flex; align-items: center; gap: 8px; font-size: 15px; white-space: nowrap; }
  .quality input { width: 130px; margin: 0; accent-color: var(--ink); }
  output { min-width: 1.8em; font-variant-numeric: tabular-nums; }
  .limits input { width: 74px; min-height: 36px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: inherit; appearance: textfield; }
  .limits input::-webkit-inner-spin-button { display: none; }
  .limits input::placeholder { color: var(--muted); }

  .alert, .note { border-bottom: 1px solid var(--line); }
  .alert p + p { margin-top: 4px; }
  .note { padding: 12px 20px; color: var(--muted); }
  .note.last { border-top: 1px solid var(--line); border-bottom: 0; }

  .sheet { display: grid; grid-template-columns: minmax(320px, 2fr) 5fr; }
  ul { max-height: calc(52vh + 106px); margin: 0; padding: 0; border-right: 1px solid var(--line); overflow-y: auto; list-style: none; }
  li { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 2px; padding: 8px 8px 8px 14px; border-bottom: 1px solid var(--line); }
  li:hover { background: var(--paper); }
  li.on { background: var(--soft); box-shadow: inset 3px 0 var(--tool); }
  /* The whole row selects; the links and buttons sit above it. */
  .pick { position: absolute; inset: 0; border: 0; background: none; cursor: pointer; }
  .pick:focus-visible { outline-offset: -2px; }
  li .btn { position: relative; flex: none; }
  .thumb { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 6px; background: var(--soft); color: var(--muted); overflow: hidden; }
  .thumb img { width: 100%; height: 100%; object-fit: cover; }
  .about { flex: 1; min-width: 0; margin: 0 8px 0 12px; font-size: 14px; line-height: 1.45; }
  .about strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; font-weight: 600; }
  .about span { display: block; color: var(--muted); font-variant-numeric: tabular-nums; }
  .problem { width: 100%; padding: 6px 6px 4px 0; color: light-dark(#b42318, #ff9d92); font-size: 14px; line-height: 1.45; }
  b { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  b.less { color: var(--brand); }
  li b { margin-right: 4px; }
  .stale { opacity: 0.6; }

  .compare { min-width: 0; }
  header { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 14px; padding: 8px 20px; border-bottom: 1px solid var(--line); font-size: 14px; line-height: 1.45; }
  header p { align-self: start; }
  header strong, header span { display: block; }
  header span { color: var(--muted); font-variant-numeric: tabular-nums; }
  .after { text-align: right; }
  .view.full { max-height: calc(52vh + 48px); }
  .foot p { padding-left: 12px; font-variant-numeric: tabular-nums; }
  .foot b { margin-left: 6px; font-size: 16px; }

  @media (max-width: 1000px) {
    .sheet { grid-template-columns: minmax(0, 1fr); }
    .compare { grid-row: 1; }
    ul { max-height: none; border-right: 0; border-top: 1px solid var(--line); }
    li:last-child { border-bottom: 0; }
  }
  @media (max-width: 700px) {
    header { grid-template-columns: 1fr 1fr; padding-inline: 12px; }
    header .seg { grid-area: 2 / 1 / 3 / 3; justify-self: center; }
    .quality, .limits { width: 100%; }
    .quality input { flex: 1; }
    .limits input { flex: 1; min-width: 0; font-size: 16px; }
    .foot p { padding: 0 0 4px; }
  }
  @media (pointer: coarse) { .limits input { min-height: 44px; } }
</style>
