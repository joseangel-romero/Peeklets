<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fill, type Dict } from '../i18n';
  import { applyHunk, DEFAULT_OPTIONS, replaceLine, splitLines, type DiffResult } from '../lib/diff';
  import { createPatch } from '../lib/diff/patch';
  import { EXAMPLE_A, EXAMPLE_B } from '../lib/example';
  import { download, FileError, readFileAsText } from '@/lib/files';
  import type { LineToken } from '../lib/highlight';
  import { saveHistory, type HistoryEntry } from '../lib/history';
  import { createReport } from '../lib/report';
  import { cleanOptions, decodeShare, encodeShare, MAX_LINK_LENGTH } from '../lib/share';
  import { TimeoutError } from '@/lib/latest-job';
  import { diffJob, highlightJob } from '../lib/tasks';
  import DiffView from './DiffView.svelte';
  import HistoryDialog from './HistoryDialog.svelte';
  import Icon from '@/ui/Icon.svelte';
  import Menu from '@/ui/Menu.svelte';

  let { t, lang, documents = false }: { t: Dict['app']; lang: string; documents?: boolean } = $props();

  type Side = 'a' | 'b';
  const SETTINGS = 'peeklets:diffalyze:settings';
  /** Browsers freeze for seconds when a textarea holds this much, so show a preview instead. */
  const isLarge = (value: string) => value.length > 200_000 || (value.length > 5_000 && value.split('\n', 5_001).length > 5_000);
  const LANGUAGES = ['bash', 'c', 'cpp', 'csharp', 'css', 'diff', 'go', 'graphql', 'ini', 'java', 'javascript', 'json', 'kotlin', 'less', 'lua', 'makefile', 'markdown', 'objectivec', 'perl', 'php', 'python', 'r', 'ruby', 'rust', 'scss', 'sql', 'swift', 'typescript', 'vbnet', 'xml', 'yaml'];

  let text = $state({ a: '', b: '' });
  let name = $state({ a: '', b: '' });
  let mode = $state<'edit' | 'split' | 'unified'>('edit');
  let preferred = $state<'split' | 'unified'>('split');
  let opts = $state({ ...DEFAULT_OPTIONS });
  let wrap = $state(true);
  let collapse = $state(true);
  let syntax = $state('auto');
  let keep = $state(true);
  let ready = $state(false);

  let shown = $state.raw<{ result: DiffResult; linesA: string[]; linesB: string[]; a: string; b: string } | null>(null);
  let tokens = $state.raw<{ a: LineToken[][]; b: LineToken[][] }>({ a: [], b: [] });
  let busy = $state('');
  let error = $state('');
  let toast = $state('');
  let dragging = $state<Side | null>(null);
  let current = $state(-1);
  let query = $state('');
  let hit = $state(-1);
  let past = $state.raw<{ a: string; b: string }[]>([]);
  let future = $state.raw<{ a: string; b: string }[]>([]);

  let root: HTMLElement;
  let diffView = $state<DiffView>();
  let history: HistoryDialog;
  let toastTimer: ReturnType<typeof setTimeout>;

  const label = (side: Side) => name[side] || (side === 'a' ? t.original : t.changed);
  const countLines = (value: string) => {
    const n = splitLines(value).length;
    return n === 1 ? t.lineCountOne : fill(t.lineCount, { n: n.toLocaleString(lang) });
  };
  /** Spanish and French labels are plural and lose their final s for a single line. */
  const count = (n: number, word: string) => `${n.toLocaleString(lang)} ${n === 1 ? word.replace(/s$/, '') : word}`;
  const patternValid = $derived.by(() => { try { new RegExp(opts.ignorePattern, 'g'); return true; } catch { return false; } });
  const ignoring = $derived(opts.ignoreWhitespace || opts.ignoreCase || opts.ignoreBlankLines || !!opts.ignorePattern);
  const hunks = $derived(shown?.result.hunks.length ?? 0);
  const hits = $derived.by(() => {
    if (!shown || !query) return [];
    const q = query.toLowerCase();
    const { result, linesA, linesB } = shown;
    return result.rows.flatMap((r, i) =>
      (r.a >= 0 && linesA[r.a].toLowerCase().includes(q)) || (r.b >= 0 && linesB[r.b].toLowerCase().includes(q)) ? [i] : []);
  });
  const verdict = $derived.by(() => {
    if (!shown || hunks) return '';
    if (shown.a === shown.b) return t.identical;
    return splitLines(shown.a).join('\n') === splitLines(shown.b).join('\n') ? t.onlyEol : t.equalIgnoring;
  });

  function notify(message: string) {
    toast = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = ''), Math.max(2500, message.length * 65));
  }

  let runId = 0;
  async function run(): Promise<DiffResult | undefined> {
    const id = ++runId;
    const { a, b } = text;
    const slow = setTimeout(() => { if (id === runId) busy = t.working; }, 150);
    try {
      const result = await diffJob.run({ a, b, opts: { ...$state.snapshot(opts), ignorePattern: patternValid ? opts.ignorePattern : '' } });
      if (!result || id !== runId) return;
      error = '';
      tokens = { a: [], b: [] };
      shown = { result, linesA: splitLines(a), linesB: splitLines(b), a, b };
      if (current >= result.hunks.length) current = result.hunks.length - 1;
      colour();
      return result;
    } catch (e) {
      if (id === runId) error = e instanceof TimeoutError ? t.timeout : t.failed;
    } finally {
      clearTimeout(slow);
      if (id === runId) busy = '';
    }
  }

  async function colour() {
    const at = shown;
    if (!at) return;
    const result = await highlightJob
      .run({ a: at.a, b: at.b, names: [name.b, name.a].filter(Boolean), language: syntax })
      .catch(() => null);
    if (result && at === shown) tokens = result;
  }

  async function compare(save = true) {
    if (!text.a && !text.b) { notify(t.needBoth); return; }
    current = -1;
    past = future = [];
    shown = null;
    mode = preferred;
    const result = await run();
    if (save && keep && result) {
      const { added, removed, modified } = result.stats;
      saveHistory({ originalText: text.a, changedText: text.b, nameA: name.a, nameB: name.b, stats: { added, removed, modified } }).catch(() => {});
    }
  }

  function setMode(next: typeof mode) {
    if (next === 'edit') { mode = next; return; }
    preferred = next;
    if (mode === 'edit') compare();
    else mode = next;
  }

  /** Change the texts from the result view, keeping an undo step. */
  function change(next: { a: string; b: string }) {
    past = [...past.slice(-49), { ...text }];
    future = [];
    text = next;
    run();
  }
  function step(from: 'past' | 'future') {
    const stack = from === 'past' ? past : future;
    const target = stack[stack.length - 1];
    if (!target) return;
    if (from === 'past') { past = past.slice(0, -1); future = [...future, { ...text }]; }
    else { future = future.slice(0, -1); past = [...past, { ...text }]; }
    text = target;
    run();
  }

  function merge(index: number, from: Side) {
    // Ignore clicks that land while a newer result is still being computed.
    if (!shown || shown.a !== text.a || shown.b !== text.b) return;
    const hunk = shown.result.hunks[index];
    change(from === 'a' ? { ...text, b: applyHunk(text.a, text.b, hunk, 'a') } : { ...text, a: applyHunk(text.b, text.a, hunk, 'b') });
  }

  function go(delta: number) {
    if (!hunks) return;
    current = current < 0 ? (delta > 0 ? 0 : hunks - 1) : (current + delta + hunks) % hunks;
    diffView?.scrollToHunk(current);
  }
  function goHit(delta: number) {
    if (!hits.length) return;
    hit = hit < 0 ? 0 : (hit + delta + hits.length) % hits.length;
    diffView?.scrollToHit(hits[hit]);
  }

  /** Latest reading of each side; older ones, and those from before starting over, are dropped. */
  const reading = { a: 0, b: 0 };
  let pending = 0;
  async function load(files: FileList | File[] | null | undefined, side: Side) {
    const list = [...(files ?? [])].slice(0, 2);
    if (!list.length) return;
    // Two files at once fill both sides.
    const targets: Side[] = list.length === 2 ? ['a', 'b'] : [side];
    const ids = targets.map((target) => ++reading[target]);
    error = '';
    busy = t.reading;
    pending++;
    for (const [i, file] of list.entries()) {
      const target = targets[i];
      const latest = () => reading[target] === ids[i];
      try {
        const loaded = await readFileAsText(file);
        if (!latest()) continue;
        text[target] = loaded.text;
        name[target] = loaded.name;
      } catch (e) {
        if (latest()) error = fill(t.fileErrors[e instanceof FileError ? e.problem : 'unreadable'], { name: file.name });
      }
    }
    if (--pending) return;
    busy = '';
    if (error) mode = 'edit';
    else if (text.a && text.b) compare();
  }

  function paste(e: ClipboardEvent & { currentTarget: HTMLTextAreaElement }, side: Side) {
    const pasted = e.clipboardData?.getData('text/plain') ?? '';
    if (!isLarge(pasted)) return;
    e.preventDefault();
    const { selectionStart, selectionEnd } = e.currentTarget;
    text[side] = text[side].slice(0, selectionStart) + pasted + text[side].slice(selectionEnd);
  }

  async function copy(value: string, message = t.copied) {
    try { await navigator.clipboard.writeText(value); notify(message); }
    catch { notify(t.copyFailed); }
  }
  async function share() {
    const hash = await encodeShare({ a: text.a, b: text.b, nameA: name.a, nameB: name.b, opts: $state.snapshot(opts) });
    const url = location.href.split('#')[0] + hash;
    if (url.length > MAX_LINK_LENGTH) notify(t.linkTooLong);
    else copy(url, t.linkCopied);
  }
  const patch = () => createPatch(text.a, text.b, name.a ? `a/${name.a}` : 'original', name.b ? `b/${name.b}` : 'changed');
  function report() {
    if (shown) download(createReport(shown.result, shown.linesA, shown.linesB, label('a'), label('b'), lang), 'diffalyze.html', 'text/html');
  }
  async function print() {
    await diffView?.renderAll();
    window.print();
  }

  function startOver() {
    runId++;
    reading.a++; reading.b++;
    text = { a: '', b: '' }; name = { a: '', b: '' };
    shown = null; error = busy = query = ''; mode = 'edit';
    if (location.hash) window.history.replaceState(null, '', location.pathname);
    tick().then(() => root.querySelector('textarea')?.focus());
  }
  function swap() {
    const next = { a: text.b, b: text.a };
    name = { a: name.b, b: name.a };
    if (mode === 'edit') text = next; else change(next);
  }
  function restore(e: HistoryEntry) {
    text = { a: e.originalText, b: e.changedText };
    name = { a: e.nameA, b: e.nameB };
    compare();
  }

  function onkeydown(e: KeyboardEvent) {
    if (document.querySelector('dialog[open]')) return;
    const typing = (e.target as Element).matches?.('input, textarea, select');
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); compare(); }
    else if (mode === 'edit') return;
    else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); go(e.key === 'ArrowDown' ? 1 : -1); }
    else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); step(e.shiftKey ? 'future' : 'past'); }
    else if (!typing && e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); step('future'); }
  }

  async function openLink() {
    try {
      const shared = await decodeShare(location.hash);
      if (!shared) return;
      text = { a: shared.a, b: shared.b };
      name = { a: shared.nameA, b: shared.nameB };
      opts = shared.opts;
      await compare(false);
    } catch { error = t.badLink; }
  }

  onMount(() => {
    if (matchMedia('(max-width: 700px)').matches) preferred = 'unified';
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      opts = cleanOptions(saved.opts);
      wrap = saved.wrap !== false;
      collapse = saved.collapse !== false;
      keep = saved.keep !== false;
      if (saved.view === 'split' || saved.view === 'unified') preferred = saved.view;
    } catch { /* storage blocked or corrupt: use the defaults */ }
    ready = true;
    openLink();
  });

  $effect(() => {
    const value = JSON.stringify({ opts, wrap, collapse, keep, view: preferred });
    if (ready) try { localStorage.setItem(SETTINGS, value); } catch { /* storage blocked */ }
  });

  function rerun() { if (mode !== 'edit') run(); }
  let patternTimer: ReturnType<typeof setTimeout>;
</script>

<svelte:window {onkeydown} onhashchange={openLink} />

{#snippet opener(side: Side, cls: string)}
  <label class="{cls} file">{t.open}
    <input type="file" aria-label="{t.open}: {label(side)}" multiple accept={documents ? '.pdf,.docx' : undefined}
      onchange={(e) => { load(e.currentTarget.files, side); e.currentTarget.value = ''; }} />
  </label>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="tool" data-mode={mode === 'edit' ? 'edit' : 'result'} bind:this={root} data-ready={ready}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); const r = root.getBoundingClientRect(); dragging = e.clientX < r.left + r.width / 2 ? 'a' : 'b'; } }}
  ondragleave={(e) => { if (!root.contains(e.relatedTarget as Node)) dragging = null; }}
  ondrop={(e) => { if (e.dataTransfer?.files.length) { e.preventDefault(); load(e.dataTransfer.files, dragging ?? 'a'); } dragging = null; }}>

  {#if mode !== 'edit'}
  <div class="bar">
    <div class="seg" role="group" aria-label={t.view}>
      <button aria-pressed="false" onclick={() => setMode('edit')}>{t.edit}</button>
      <button aria-pressed={mode === 'split'} onclick={() => setMode('split')}>{t.split}</button>
      <button aria-pressed={mode === 'unified'} onclick={() => setMode('unified')}>{t.unified}</button>
    </div>

    {#if shown && hunks}
      <div class="nav">
        <button class="btn icon" title="{t.prev} (Alt+↑)" aria-label={t.prev} onclick={() => go(-1)}><Icon name="up" /></button>
        <span>{current < 0 ? '–' : current + 1}/{hunks}</span>
        <button class="btn icon" title="{t.next} (Alt+↓)" aria-label={t.next} onclick={() => go(1)}><Icon name="down" /></button>
      </div>
    {/if}

    <div class="end">
        <button class="btn icon" title={t.undo} aria-label={t.undo} disabled={!past.length} onclick={() => step('past')}><Icon name="undo" /></button>
        <button class="btn icon" title={t.redo} aria-label={t.redo} disabled={!future.length} onclick={() => step('future')}><Icon name="redo" /></button>
      <button class="btn icon" title={t.history} aria-label={t.history} onclick={() => history.show()}><Icon name="history" /></button>
      <Menu label={t.options} icon="options">
        <fieldset>
          <legend>{t.precision}</legend>
          <div class="seg full">
            {#each ['smart', 'word', 'char'] as const as p}
              <button aria-pressed={opts.precision === p} onclick={() => { opts.precision = p; rerun(); }}>{t[p]}</button>
            {/each}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t.ignore}</legend>
          <label class="check"><input type="checkbox" bind:checked={opts.ignoreWhitespace} onchange={rerun} />{t.whitespace}</label>
          <label class="check"><input type="checkbox" bind:checked={opts.ignoreCase} onchange={rerun} />{t.case}</label>
          <label class="check"><input type="checkbox" bind:checked={opts.ignoreBlankLines} onchange={rerun} />{t.blankLines}</label>
          <label class="opt">{t.pattern}
            <input type="text" id="ignore-pattern" spellcheck="false" autocapitalize="off" autocomplete="off" aria-invalid={!patternValid} aria-describedby="pattern-hint"
              bind:value={opts.ignorePattern} oninput={() => { clearTimeout(patternTimer); patternTimer = setTimeout(rerun, 300); }} />
          </label>
          <small id="pattern-hint" class={{ bad: !patternValid }}>{patternValid ? t.patternHint : t.patternInvalid}</small>
        </fieldset>
        <fieldset>
          <legend>{t.display}</legend>
          <label class="check"><input type="checkbox" bind:checked={collapse} />{t.collapse}</label>
          <label class="check"><input type="checkbox" bind:checked={wrap} />{t.wrap}</label>
          <label class="opt">{t.language}
            <select id="syntax" bind:value={syntax} onchange={colour}>
              <option value="auto">{t.auto}</option><option value="plain">{t.plain}</option>
              {#each LANGUAGES as l}<option value={l}>{l}</option>{/each}
            </select>
          </label>
        </fieldset>
      </Menu>
        <Menu label={t.export} icon="export" closeOnClick>
          <button class="item" onclick={share}>{t.copyLink}</button>
          <hr />
          <button class="item" onclick={print}>{t.print}</button>
          <button class="item" onclick={report}>{t.downloadHtml}</button>
          <button class="item" onclick={() => download(patch(), 'diffalyze.patch', 'text/x-diff')}>{t.downloadPatch}</button>
          <button class="item" onclick={() => copy(patch())}>{t.copyPatch}</button>
          <hr />
          <button class="item" onclick={() => copy(text.a)}>{t.copyA}</button>
          <button class="item" onclick={() => copy(text.b)}>{t.copyB}</button>
          <button class="item" onclick={() => download(text.b, (name.b || 'diffalyze.txt').replace(/\.(pdf|docx)$/i, '.txt'))}>{t.downloadB}</button>
        </Menu>
        <button class="btn line" aria-label={t.startOver} title={t.startOver} onclick={startOver}><span class="narrow"><Icon name="x" /></span><span class="wide">{t.startOver}</span></button>
    </div>
  </div>
  {/if}

  {#if error}<p class="alert" role="alert">{error}</p>{/if}

  {#if mode === 'edit'}
    <div class="cards">
      {#each ['a', 'b'] as const as side}
        <section class={['card', side, dragging === side && 'over']}>
          <header>
            <label class="dot {side}" for="text-{side}">{label(side)}</label>
            {#if text[side]}
              <span class="count">{countLines(text[side])}</span>
              <button class="btn icon" title={t.clear} aria-label="{t.clear}: {label(side)}" onclick={() => { text[side] = ''; name[side] = ''; }}><Icon name="x" /></button>
              {@render opener(side, 'btn')}
            {/if}
          </header>
          {#if isLarge(text[side])}
            <div class="large"><p>{t.large}</p><pre>{text[side].slice(0, 20_000).split('\n', 100).join('\n')}</pre></div>
          {:else}
            <textarea id="text-{side}" spellcheck="false" autocapitalize="off" autocomplete="off" bind:value={text[side]} onpaste={(e) => paste(e, side)}
              aria-describedby={text[side] ? undefined : `hint-${side}`}></textarea>
          {/if}
          {#if !text[side]}
            <div class="empty">
              <span class="tile"><Icon name="file" size={24} /></span>
              <p id="hint-{side}">{documents ? (side === 'a' ? t.docPlaceholderA : t.docPlaceholderB) : (side === 'a' ? t.placeholderA : t.placeholderB)}</p>
              {@render opener(side, 'btn line')}
            </div>
          {/if}
        </section>
      {/each}
      <button class="seam" title={t.swap} aria-label={t.swap} disabled={!text.a && !text.b} onclick={swap}><Icon name="swap" /></button>
    </div>
    <div class="foot">
      <button class="btn" onclick={() => history.show()}><Icon name="history" />{t.history}</button>
      {#if !documents}
        <button class="btn" onclick={() => { text = { a: EXAMPLE_A, b: EXAMPLE_B }; name = { a: 'total.js', b: 'total.js' }; compare(false); }}><Icon name="spark" />{t.example}</button>
      {/if}
      <button class="btn primary" onclick={() => compare()} title="Ctrl+Enter / ⌘+Enter">{busy || t.compare}<Icon name="right" /></button>
    </div>
  {:else}
    <div class="sheet">
    <div class="names">
      <span class="dot a">{label('a')}</span>
      <button class="btn icon" title={t.swap} aria-label={t.swap} onclick={swap}><Icon name="swap" size={16} /></button>
      <span class="dot b">{label('b')}</span>
      {#if hunks && shown}
        {const s = $derived(shown.result.stats)}
        <p class="stats" aria-live="polite">
          {#if s.added}<span class="ins">+{count(s.added, t.added)}</span>{/if}
          {#if s.removed}<span class="del">−{count(s.removed, t.removed)}</span>{/if}
          {#if s.modified}<span>{count(s.modified, t.modified)}</span>{/if}
          {#if s.moved}<span>{count(s.moved, t.moved)}</span>{/if}
        </p>
      {/if}
      <div class="find">
        <Icon name="search" size={16} />
        <input id="diff-search" type="search" placeholder={t.search} aria-label={t.search} bind:value={query} oninput={() => (hit = -1)}
          onkeydown={(e) => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) goHit(e.shiftKey ? -1 : 1); }} />
        {#if query}<span aria-live="polite">{hits.length ? `${hit + 1 || '–'}/${hits.length}` : t.noHits}</span>{/if}
      </div>
    </div>
    {#if shown}
      {#if verdict}<p class="verdict" role="status">{verdict}</p>{/if}
      <div class={{ stale: !!busy }}>
        <DiffView bind:this={diffView} {t} result={shown.result} linesA={shown.linesA} linesB={shown.linesB} tokensA={tokens.a} tokensB={tokens.b}
          view={mode} {wrap} {collapse} {query} {current} onmerge={merge}
          onedit={(side, line, value) => change({ ...text, [side]: replaceLine(text[side], line, value) })}
          onfocushunk={(h) => { current = h; diffView?.scrollToHunk(h); }} />
      </div>
    {:else if !error}
      <p class="verdict" role="status">{busy || ' '}</p>
    {/if}
    </div>
  {/if}
</div>

{#if dragging && mode !== 'edit'}<div class="dropnote">{dragging === 'a' ? t.placeholderA : t.placeholderB}</div>{/if}
<div class={['toast', toast && 'on']} role="status">{toast}</div>
<HistoryDialog bind:this={history} {t} {lang} bind:keep onpick={restore} />

<style>
  .stats { display: flex; flex-wrap: wrap; gap: 4px 6px; margin: 0 0 0 12px; font-size: 14px; font-variant-numeric: tabular-nums; }
  .stats span { padding: 3px 10px; border-radius: 20px; background: var(--soft); font-weight: 600; }
  .stats .ins { color: var(--ins); background: var(--ins-bg); } .stats .del { color: var(--del); background: var(--del-bg); }
  .nav { display: flex; align-items: center; font-size: 14px; font-variant-numeric: tabular-nums; color: var(--muted); }

  textarea, .large { flex: 1; min-height: 0; width: 100%; margin: 0; padding: 6px 20px 20px; overflow: auto; }
  textarea { resize: none; border: 0; outline: 0; background: transparent; color: var(--ink); caret-color: var(--brand); font: 14px/1.7 var(--mono); font-variant-ligatures: none; tab-size: 4; }
  .large p { margin: 0 0 12px; color: var(--muted); } .large pre { margin: 0; font: 14px/1.7 var(--mono); }
  .count { color: var(--muted); font-size: 14px; white-space: nowrap; }
  .file { position: relative; white-space: nowrap; }
  .file input { position: absolute; inset: 0; opacity: 0; width: 100%; cursor: pointer; font-size: 0; }
  .file:focus-within { outline: 2px solid var(--brand); outline-offset: 2px; }

  .names { display: flex; align-items: center; gap: 8px; padding: 6px 10px 6px 20px; min-height: 54px; border-bottom: 1px solid var(--line); }
  .find { display: flex; align-items: center; gap: 6px; margin-left: auto; color: var(--muted); font-size: 14px; white-space: nowrap; }
  .find input { width: 190px; min-width: 0; padding: 7px 4px; border: 0; background: none; color: var(--ink); font: inherit; }
  .verdict { margin: 0; padding: 72px 24px; text-align: center; font-size: clamp(24px, 3vw, 36px); font-weight: 750; letter-spacing: -0.02em; }
  .stale { opacity: 0.6; }
  .alert { margin: 0; padding: 12px 18px; background: var(--del-bg); color: var(--ink); }

  fieldset { margin: 0; padding: 8px; border: 0; }
  fieldset + fieldset { border-top: 1px solid var(--line); }
  legend { float: left; width: 100%; padding: 0 0 6px; font-weight: 600; }
  legend + * { clear: both; }
  .opt { display: grid; gap: 4px; padding: 6px 0; }
  .opt input, .opt select { width: 100%; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: 7px; background: var(--bg); color: var(--ink); font: 14px var(--mono); }
  .opt select { font-family: var(--sans); }
  small { color: var(--muted); font-size: 13px; } small.bad { color: var(--del); }

  .toast, .dropnote { position: fixed; left: 50%; bottom: 24px; z-index: 50; max-width: min(520px, calc(100vw - 32px)); width: max-content; padding: 11px 16px; border-radius: 9px; background: var(--ink); color: var(--bg); transform: translateX(-50%); }
  .toast { opacity: 0; visibility: hidden; transition: opacity 0.15s, visibility 0.15s; }
  .toast.on { opacity: 1; visibility: visible; }

  @media (max-width: 700px) {
    textarea { font-size: 16px; }
    .names { flex-wrap: wrap; } .stats { width: 100%; margin: 0; }
    .find { width: 100%; margin: 0; } .find input { flex: 1; font-size: 16px; }
  }
  @media print { .find, .names button, .toast { display: none; } }
</style>
