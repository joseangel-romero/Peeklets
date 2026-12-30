<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { download } from '@/lib/files';
  import { withBase, type Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import Menu from '@/ui/Menu.svelte';
  import Pages from './components/Pages.svelte';
  import { counter, fill, type Dict } from './i18n';
  import { build, openSource, PdfError, staysLocked, type Source } from './lib/document';
  import { chunks, moveTo, partNames, step, turnBy, type Page } from './lib/pages';

  let { t: dict, lang }: { t: Dict; lang: Lang } = $props();
  const t = $derived(dict.app);

  const SETTINGS = 'peeklets:sheaf:settings';
  const EXAMPLES = ['trip-plan.pdf', 'tickets.pdf'];
  /** All the files together. The browser needs several times this much memory to save them. */
  const MAX_BYTES = 300 * 1024 * 1024;

  let sources = $state.raw<ReadonlyMap<number, Source>>(new Map());
  let pages = $state.raw<Page[]>([]);
  let past = $state.raw<Page[][]>([]);
  let future = $state.raw<Page[][]>([]);
  let selected = $state.raw<ReadonlySet<number>>(new Set());
  let size = $state(170);
  let every = $state<number | null>(1);
  let alerts = $state<string[]>([]);
  let busy = $state('');
  let asking = $state<{ name: string; wrong: boolean; answer: (password: string | null) => void } | null>(null);
  let password = $state('');
  let dragging = $state(false);
  let celebrating = $state(false);
  let ready = $state(false);
  let list = $state<Pages>();
  let field = $state<HTMLInputElement>();

  const count = $derived(counter(lang));
  const loaded = $derived(sources.size > 0);
  /** Files with some page left, in the order they were added. */
  const used = $derived([...sources.values()].filter(({ id }) => pages.some(({ file }) => file === id)));
  const chosen = $derived(pages.filter(({ id }) => selected.has(id)));
  const signed = $derived(used.filter((source) => source.signed));
  const restricted = $derived(used.filter((source) => source.restricted));
  const locked = $derived(used.some((source) => source.password !== undefined));

  const mood = $derived<Mood>(alerts.length ? 'oops' : busy ? 'work' : celebrating ? 'done' : 'idle');
  // The mascot lives in the heading, outside this component.
  $effect(() => { setMood(mood); });
  let calm: ReturnType<typeof setTimeout>;
  function celebrate() {
    celebrating = true;
    clearTimeout(calm);
    calm = setTimeout(() => (celebrating = false), 2400);
  }

  // Changes

  function change(next: Page[]) {
    if (next === pages) return;
    past = [...past, pages].slice(-200);
    future = [];
    show(next);
  }
  function show(next: Page[]) {
    pages = next;
    const left = new Set(next.map(({ id }) => id));
    selected = new Set([...selected].filter((id) => left.has(id)));
  }
  function undo() { if (past.length) { future = [pages, ...future]; const last = past.at(-1)!; past = past.slice(0, -1); show(last); } }
  function redo() { if (future.length) { past = [...past, pages]; const [next, ...rest] = future; future = rest; show(next); } }
  const remove = (ids: ReadonlySet<number>) => change(pages.filter(({ id }) => !ids.has(id)));

  // Files

  let nextFile = 1;
  let nextPage = 1;
  let session = 0;
  let queue = Promise.resolve();
  /** One at a time: each may ask for a password. Saving waits in the same line. */
  function add(files: Iterable<File> | null | undefined) {
    const list = [...(files ?? [])];
    if (!list.length) return;
    alerts = [];
    const at = session;
    queue = queue.then(() => load(list, at));
  }
  async function load(files: File[], at: number) {
    for (const file of files) {
      if (at !== session) return;
      const fail = (problem: keyof Dict['app']['problems']) => { alerts = [...alerts, fill(t.problems[problem], { name: file.name })]; };
      if ([...sources.values()].reduce((sum, source) => sum + source.size, file.size) > MAX_BYTES) { fail('tooLarge'); continue; }
      busy = fill(t.opening, { name: file.name });
      try {
        const source = await openSource(nextFile++, file, (wrong) => new Promise((resolve) => {
          if (at !== session) { resolve(null); return; }
          password = '';
          asking = { name: file.name, wrong, answer: (value) => { asking = null; resolve(value); } };
          tick().then(() => field?.focus());
        }));
        if (!source) continue;
        if (at !== session) { source.task.destroy(); return; }
        sources = new Map(sources).set(source.id, source);
        const added = Array.from({ length: source.doc.numPages }, (_, index): Page => ({ id: nextPage++, file: source.id, index, turn: 0 }));
        // Opening the first file is not a change that can be undone.
        if (pages.length || past.length) change([...pages, ...added]); else pages = added;
        celebrate();
      } catch (e) { if (at === session) fail(e instanceof PdfError ? e.problem : 'damaged'); }
      finally { if (at === session) busy = ''; }
    }
  }
  function startOver() {
    session++;
    // What was running may never answer once its files are closed.
    queue = Promise.resolve();
    asking?.answer(null);
    for (const { task } of sources.values()) task.destroy();
    sources = new Map();
    pages = []; past = []; future = []; selected = new Set();
    alerts = [];
    busy = '';
    celebrating = false;
  }
  async function example() {
    const at = session;
    try {
      const files = await Promise.all(EXAMPLES.map(async (name) => {
        const response = await fetch(withBase(`sheaf/${name}`));
        if (!response.ok) throw new Error(response.statusText);
        return new File([await response.blob()], name);
      }));
      if (at === session) add(files);
    } catch { alerts = [t.exampleFailed]; }
  }

  // Saving

  const base = $derived((used[0]?.name ?? 'sheaf').replace(/\.pdf$/i, ''));
  async function save(what: Page[], name: string) {
    await work(t.saving, async (still) => {
      const bytes = await build(what, sources);
      if (still()) download(new Blob([bytes], { type: 'application/pdf' }), name);
    });
  }
  async function split() {
    const n = Math.max(1, Math.floor(every ?? 1));
    const parts = chunks(pages, n);
    const names = partNames(base, pages.length, n);
    await work(t.saving, async (still) => {
      const files: { name: string; input: Uint8Array<ArrayBuffer> }[] = [];
      for (const [i, part] of parts.entries()) {
        busy = fill(t.savingPart, { n: i + 1, total: parts.length });
        files.push({ name: names[i], input: await build(part, sources) });
        if (!still()) return;
      }
      if (files.length === 1) { download(new Blob([files[0].input], { type: 'application/pdf' }), files[0].name); return; }
      const { downloadZip } = await import('client-zip');
      const zip = await downloadZip(files).blob();
      if (still()) download(zip, `${base}.zip`);
    });
  }
  function work(message: string, job: (still: () => boolean) => Promise<void>) {
    if (busy || !pages.length) return;
    const at = session;
    alerts = [];
    busy = message;
    return (queue = queue.then(async () => {
      try { await job(() => at === session); if (at === session) celebrate(); }
      catch { if (at === session) alerts = [t.failed]; }
      finally { if (at === session) busy = ''; }
    }));
  }

  function keys(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !loaded || busy || (e.target as Element | null)?.closest?.('input')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (key === 'y') { e.preventDefault(); redo(); }
  }

  onMount(() => {
    // Two pages side by side on a phone.
    if (innerWidth <= 700) size = 130;
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      if (saved.size >= 110 && saved.size <= 420) size = saved.size;
    } catch { /* default settings */ }
    ready = true;
  });
  $effect(() => {
    const settings = JSON.stringify({ size });
    if (ready) try { localStorage.setItem(SETTINGS, settings); } catch { /* storage is blocked or full */ }
  });
  onDestroy(() => { if (ready) startOver(); });
</script>

<svelte:window onkeydown={keys}
  onpaste={(e) => { if (e.clipboardData?.files.length) { e.preventDefault(); add(e.clipboardData.files); } }}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dragging = true; } }}
  ondragleave={(e) => { if (!e.relatedTarget) dragging = false; }}
  ondrop={(e) => { dragging = false; if (e.dataTransfer?.files.length) { e.preventDefault(); add(e.dataTransfer.files); } }} />

{#snippet picker(text: string)}
  <label class="btn line picker">{text}<input type="file" accept="application/pdf,.pdf" multiple onchange={(e) => { add([...(e.currentTarget.files ?? [])]); e.currentTarget.value = ''; }} /></label>
{/snippet}
{#snippet tool(label: string, icon: 'turnLeft' | 'turnRight' | 'left' | 'right' | 'trash', act: () => void)}
  <button class="btn icon" disabled={!chosen.length || !!busy} aria-label={label} title={label} onclick={act}><Icon name={icon} /></button>
{/snippet}

<div class={['tool', dragging && 'over']} data-mode={loaded ? 'result' : 'edit'} data-ready={ready} aria-busy={!!busy}>
  {#if loaded}
    <div class="bar">
      <div class="act">
        <div class="group" role="group" aria-label={t.actions}>
          {@render tool(t.left, 'turnLeft', () => change(turnBy(pages, selected, -90)))}
          {@render tool(t.right, 'turnRight', () => change(turnBy(pages, selected, 90)))}
          {@render tool(t.back, 'left', () => change(step(pages, selected, -1)))}
          {@render tool(t.forward, 'right', () => change(step(pages, selected, 1)))}
          {@render tool(t.remove, 'trash', () => { remove(selected); tick().then(() => list?.focus()); })}
        </div>
        <button class="btn" disabled={!pages.length} onclick={() => (selected = selected.size === pages.length ? new Set() : new Set(pages.map(({ id }) => id)))}>{selected.size && selected.size === pages.length ? t.none : t.all}</button>
      </div>
      <div class="end">
        <button class="btn icon" disabled={!past.length || !!busy} aria-label={t.undo} title={t.undo} onclick={undo}><Icon name="undo" /></button>
        <button class="btn icon" disabled={!future.length || !!busy} aria-label={t.redo} title={t.redo} onclick={redo}><Icon name="redo" /></button>
        <Menu label={t.split} icon="split">
          <button class="item" disabled={!chosen.length || !!busy} onclick={() => save(chosen, `${base}-sheaf.pdf`)}>{t.onlySelected}</button>
          {#if !chosen.length}<p class="tip">{t.selectFirst}</p>{/if}
          <hr />
          <form onsubmit={(e) => { e.preventDefault(); split(); }}>
            <label>{t.every}<input type="number" min="1" max={Math.max(1, pages.length)} inputmode="numeric" required bind:value={every} />{t.everyPages}</label>
            <button class="btn line" disabled={!pages.length || !!busy}>{t.zip}</button>
          </form>
        </Menu>
        {@render picker(t.add)}
        <button class="btn" onclick={startOver}>{t.startOver}</button>
      </div>
    </div>
  {/if}

  {#if alerts.length}<div class="alert" role="alert">{#each alerts as alert}<p>{alert}</p>{/each}</div>{/if}
  {#if asking}
    <form class="ask" onsubmit={(e) => { e.preventDefault(); asking?.answer(password); }}>
      <label for="sheaf-password">{fill(asking.wrong ? t.wrong : t.protected, { name: asking.name })}</label>
      <input id="sheaf-password" type="password" autocomplete="off" required placeholder={t.password} bind:value={password} bind:this={field} />
      <button class="btn line">{t.open}</button><button class="btn" type="button" onclick={() => asking?.answer(null)}>{t.skip}</button>
    </form>
  {/if}

  {#if loaded}
    {#if signed.length || restricted.length || locked}
      <div class="notes">
        {#each signed as { id, name } (id)}<p>{fill(t.signed, { name })}</p>{/each}
        {#each restricted as { id, name } (id)}<p>{fill(t.restricted, { name })}</p>{/each}
        {#if locked && pages.length}<p>{staysLocked(pages, sources) ? t.keeps : t.loses}</p>{/if}
      </div>
    {/if}
    {#if used.length > 1}
      <div class="files" role="group" aria-label={t.files}>
        {#each used as { id, name } (id)}
          <button class="btn line" title={fill(t.selectFile, { name })} aria-label={fill(t.selectFile, { name })} onclick={() => (selected = new Set(pages.flatMap((page) => (page.file === id ? [page.id] : []))))}><span>{name}</span></button>
        {/each}
      </div>
    {/if}
    {#if pages.length}
      <Pages bind:this={list} t={dict.pages} {pages} {sources} {selected} {size} onselect={(ids) => (selected = ids)} onmove={(ids, to) => { if (!busy) change(moveTo(pages, ids, to)); }}
        onstep={(ids, by) => { if (!busy) change(step(pages, ids, by)); }} onturn={(ids, by) => { if (!busy) change(turnBy(pages, ids, by)); }} onremove={(ids) => { if (!busy) remove(ids); }} />
    {:else}<p class="none">{t.empty}</p>{/if}
    <div class="foot">
      <p role="status">{busy || (selected.size ? count(t.selected, selected.size) : count(t.count, pages.length))}</p>
      <label class="size">{t.size}<input type="range" min="110" max="420" step="10" bind:value={size} /></label>
      <button class="btn primary" disabled={!pages.length || !!busy} onclick={() => save(pages, `${base}-sheaf.pdf`)}>{t.download}<Icon name="download" /></button>
    </div>
  {:else}
    <div class="drop">
      <div class="empty">
        <span class="tile"><Icon name="file" size={24} /></span>
        <p role="status">{busy || (dragging ? t.dropHere : t.drop)}</p>
        {@render picker(t.choose)}
      </div>
    </div>
    <div class="foot"><button class="btn primary" disabled={!!busy} onclick={example}>{t.example}<Icon name="right" /></button></div>
  {/if}
</div>

<style>
  .drop .tile { color: light-dark(#b93a2b, #ffa99c); }
  .group, .act { display: flex; } .act { gap: 14px; }
  .alert, .ask, .notes, .files { border-bottom: 1px solid var(--line); }
  .alert p + p, .notes p + p { margin-top: 4px; }
  .notes { flex: none; max-height: 130px; overflow-y: auto; padding: 10px 20px; background: light-dark(#fff4dc, #33270f); font-size: 15px; }
  .ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 14px 10px 20px; }
  .ask label { margin-right: 6px; overflow-wrap: anywhere; }
  .ask input { width: 220px; min-height: 36px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: inherit; }
  .files { display: flex; gap: 6px; padding: 8px 12px; overflow-x: auto; }
  .files .btn { flex: 0 0 auto; max-width: 260px; } .files span { overflow: hidden; text-overflow: ellipsis; line-height: 1.4; }
  .none { flex: 1; padding: 60px 20px; color: var(--muted); text-align: center; }
  .foot p { padding-left: 12px; font-variant-numeric: tabular-nums; }
  .size { display: flex; align-items: center; gap: 10px; margin-left: auto; color: var(--muted); font-size: 15px; }
  .size input { width: 130px; accent-color: var(--ink); } .size + .primary { margin-left: 18px !important; }
  .item:disabled { opacity: 0.4; cursor: default; }
  .tip { padding: 0 10px 8px; color: var(--muted); font-size: 14px; }
  .bar form { display: grid; gap: 10px; padding: 8px 10px; }
  .bar form label { display: flex; align-items: center; gap: 8px; }
  .bar form input { width: 68px; min-height: 36px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: inherit; }

  @media screen and (min-width: 701px) { .tool[data-mode='result'] { height: var(--tall); } }
  @media (max-width: 700px) {
    /* What acts on the selected pages stays at hand while the rest scrolls away. */
    .bar { display: contents; }
    .act { position: sticky; top: 0; z-index: 20; justify-content: space-between; gap: 0; padding: 6px 8px; border-bottom: 1px solid var(--line); border-radius: 6px 10px 0 0; background: var(--bg); }
    /* Five of them and “Select all” fit in one row, also where the buttons grow for the finger. */
    .act .group { flex: 0 1 220px; min-width: 0; } .act .icon { flex: 1 1 0; width: auto; min-width: 0; padding: 0; }
    .bar .end { justify-content: space-between; gap: 0; padding: 6px 8px; border-bottom: 1px solid var(--line); } .bar .btn:not(.icon) { padding-inline: 8px; }
    .foot p { width: 100%; padding: 0; text-align: center; } .size { margin: 0; } .size + .primary { margin-left: 0 !important; }
    .ask input { flex: 1; font-size: 16px; }
  }
</style>
