<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { download, FileError, readFileAsText } from '@/lib/files';
  import { LatestJob, TimeoutError } from '@/lib/latest-job';
  import { pixelsAreFalse } from '@/lib/pixels';
  import type { Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import Sheets from './components/Sheets.svelte';
  import TextReview from './components/TextReview.svelte';
  import { counter, fill, type Dict } from './i18n';
  import { covered, type Box } from './lib/boxes';
  import { KINDS, number, replace, type Finding, type Kind } from './lib/detect';
  import type { DetectRequest, DetectResult } from './lib/detect.worker';
  import { OpenError, openPages, openPicture, type Doc } from './lib/document';
  import { EXAMPLES } from './lib/example';

  let { t: dict, lang }: { t: Dict; lang: Lang } = $props();
  const t = $derived(dict.app);
  const count = $derived(counter(lang));

  const SETTINGS = 'peeklets:blot:settings';
  const MOST_TEXT = 1_000_000;
  const MOST_BYTES = 100 * 1024 * 1024;

  let text = $state('');
  let name = $state('');
  /** `null` while the text is being written. */
  let findings = $state.raw<Finding[] | null>(null);
  let terms = $state.raw<string[]>([]);
  /** Data that the person wants to leave in sight, by its key. */
  let kept = $state.raw<ReadonlySet<string>>(new Set());
  let off = $state.raw<ReadonlySet<Kind>>(new Set());
  let style = $state<'labels' | 'blocks'>('labels');
  let selection = $state('');

  let doc = $state.raw<Doc | null>(null);
  let boxes = $state.raw<Box[]>([]);
  let past = $state.raw<Box[][]>([]);
  let future = $state.raw<Box[][]>([]);
  let covering = $state(false);
  let sheets = $state<Sheets>();

  let word = $state('');
  let alert = $state('');
  let notice = $state('');
  let busy = $state('');
  let asking = $state<{ name: string; wrong: boolean; answer: (password: string | null) => void } | null>(null);
  let password = $state('');
  let dragging = $state(false);
  let celebrating = $state(false);
  let ready = $state(false);
  let root: HTMLElement;
  let area = $state<HTMLTextAreaElement>();
  let field = $state<HTMLInputElement>();

  const mode = $derived(doc ? 'pages' : findings ? 'text' : 'write');
  const numbers = $derived(number(findings ?? []));
  const groups = $derived(KINDS.map((kind) => ({ kind, total: findings?.filter((f) => f.kind === kind).length ?? 0 })).filter(({ total }) => total));
  const isHidden = (finding: Finding) => !off.has(finding.kind) && !kept.has(finding.key);
  const label = (finding: Finding) => (style === 'labels' ? `[${t.tags[finding.kind]} ${numbers.get(finding.key)}]` : '█████');
  const hidden = $derived(findings?.filter(isHidden).length ?? 0);

  const mood = $derived<Mood>(alert ? 'oops' : busy ? 'work' : celebrating ? 'done' : 'idle');
  // The mascot lives in the heading, outside this component.
  $effect(() => { setMood(mood); });
  let calm: ReturnType<typeof setTimeout>;
  function celebrate() {
    celebrating = true;
    clearTimeout(calm);
    calm = setTimeout(() => (celebrating = false), 2400);
  }
  let quiet: ReturnType<typeof setTimeout>;
  function say(message: string) {
    notice = message;
    clearTimeout(quiet);
    quiet = setTimeout(() => (notice = ''), 4000);
  }
  /** The page may be scrolled down, with the start of the result out of sight. */
  const toStart = () => tick().then(() => { if (root.getBoundingClientRect().top < 0) root.scrollIntoView(); });

  let session = 0;
  const job = new LatestJob<DetectRequest, DetectResult>(() => new Worker(new URL('./lib/detect.worker.ts', import.meta.url), { type: 'module' }), 20_000);

  // Texts

  async function search() {
    if (!text.trim()) return;
    if (text.length > MOST_TEXT) { alert = t.problems.long; return; }
    const turn = session;
    alert = '';
    busy = t.working;
    try {
      const result = await job.run({ text, terms: [...terms] });
      if (turn !== session || !result) return;
      findings = result;
      celebrate();
    } catch (e) { if (turn === session) alert = e instanceof TimeoutError ? t.problems.slow : t.saveFailed; }
    finally { if (turn === session) busy = ''; }
  }
  async function review(content: string, title: string) {
    close();
    // The same line breaks as in the text box.
    text = content.replace(/\r\n?/g, '\n');
    name = title;
    await search();
    toStart();
  }
  function edit() {
    findings = null;
    selection = '';
    tick().then(() => area?.focus());
  }
  function toggle(finding: Finding) {
    const wasOff = off.has(finding.kind);
    const next = new Set(kept);
    if (wasOff) {
      // Hides only this one, not the rest of its kind.
      off = new Set([...off].filter((kind) => kind !== finding.kind));
      for (const other of findings!) if (other.kind === finding.kind) next.add(other.key);
      next.delete(finding.key);
    } else if (!next.delete(finding.key)) next.add(finding.key);
    kept = next;
  }
  function toggleKind(kind: Kind, on: boolean) {
    const next = new Set(off);
    if (on) next.delete(kind); else next.add(kind);
    off = next;
    if (on) { const keys = new Set(findings!.filter((f) => f.kind === kind).map((f) => f.key)); kept = new Set([...kept].filter((key) => !keys.has(key))); }
  }
  async function hide(term: string) {
    const clean = term.trim();
    if (!clean || busy) return;
    if (doc) { await cover(clean); return; }
    if (terms.some((other) => other.toLowerCase() === clean.toLowerCase())) { word = ''; return; }
    const before = terms;
    terms = [...terms, clean];
    await search();
    const wanted = clean.toLowerCase().replace(/\s+/g, ' ');
    if (!findings?.some((f) => f.text.toLowerCase().replace(/\s+/g, ' ').includes(wanted))) { terms = before; say(fill(t.absent, { name: clean })); return; }
    word = '';
    off = new Set([...off].filter((kind) => kind !== 'custom'));
    selection = '';
    getSelection()?.removeAllRanges();
  }
  const cleaned = () => replace(text, findings!, (finding) => (isHidden(finding) ? label(finding) : null));
  async function copy() {
    try { await navigator.clipboard.writeText(cleaned()); say(t.copied); celebrate(); }
    catch { say(t.copyFailed); }
  }

  // Pages

  let nextId = 1;
  function change(next: Box[]) {
    past = [...past, boxes].slice(-200);
    future = [];
    boxes = next;
  }
  function undo() { if (past.length && !busy) { future = [boxes, ...future]; boxes = past.at(-1)!; past = past.slice(0, -1); } }
  function redo() { if (future.length && !busy) { past = [...past, boxes]; [boxes, ...future] = future; } }

  async function openDoc(file: File, isPdf: boolean) {
    close();
    const turn = session;
    if (file.size > MOST_BYTES) { alert = fill(t.problems.tooLarge, { name: file.name }); return; }
    if (pixelsAreFalse()) { alert = t.altered; return; }
    busy = fill(t.opening, { name: file.name });
    let opened: Doc | null = null;
    try {
      opened = isPdf ? await openPages(file, (wrong) => new Promise((resolve) => {
        if (turn !== session) { resolve(null); return; }
        password = '';
        asking = { name: file.name, wrong, answer: (value) => { asking = null; resolve(value); } };
        tick().then(() => field?.focus());
      })) : await openPicture(file);
      if (!opened) return;
      if (turn !== session) { opened.close(); return; }
      const total = opened.pages.length;
      const found = await opened.find(undefined, (n) => { if (turn === session) busy = fill(t.page, { n: n + 1, total }); });
      if (turn !== session) { opened.close(); return; }
      name = file.name;
      boxes = found.map((box) => ({ ...box, id: nextId++ }));
      doc = opened;
      covering = false;
      celebrate();
      toStart();
    } catch (e) {
      opened?.close();
      if (turn === session) alert = fill(t.problems[e instanceof OpenError ? e.problem : 'unreadable'], { name: file.name });
    } finally { if (turn === session) busy = ''; }
  }
  /** Covers a word wherever it is in the PDF. */
  async function cover(term: string) {
    const turn = session;
    busy = t.working;
    try {
      const found = await doc!.find(term);
      if (turn !== session) return;
      const added = found.map((box) => ({ ...box, id: nextId++ })).filter((box) => !covered(box, boxes));
      if (!found.length) { say(fill(t.absentPdf, { name: term })); return; }
      if (added.length) change([...boxes, ...added]);
      word = '';
    } catch { if (turn === session) alert = t.saveFailed; }
    finally { if (turn === session) busy = ''; }
  }

  async function save() {
    if (busy) return;
    if (findings) {
      const [, base, ext] = /^(.*?)(?:\.([^.]*))?$/s.exec(name === t.pasted || !name ? 'text.txt' : name)!;
      download(cleaned(), `${base}-blot.${!ext || ext.toLowerCase() === 'docx' ? 'txt' : ext}`);
      celebrate();
      return;
    }
    const turn = session;
    alert = '';
    busy = t.opening.replace('{name}', name);
    try {
      const total = doc!.pages.length;
      const blob = await doc!.save(boxes, (n) => { if (turn === session) busy = fill(t.page, { n: n + 1, total }); });
      if (turn !== session) return;
      const ext = blob.type === 'application/pdf' ? 'pdf' : blob.type === 'image/jpeg' ? 'jpg' : 'png';
      download(blob, `${name.replace(/\.[^.]*$/, '')}-blot.${ext}`);
      celebrate();
    } catch { if (turn === session) alert = t.saveFailed; }
    finally { if (turn === session) busy = ''; }
  }

  // What comes in

  async function openFile(file?: File | null) {
    if (!file) return;
    const ext = file.name.split('.').pop()!.toLowerCase();
    if (ext === 'pdf' || file.type === 'application/pdf') { openDoc(file, true); return; }
    if (file.type.startsWith('image/')) { openDoc(file, false); return; }
    close();
    const turn = session;
    busy = fill(t.opening, { name: file.name });
    try {
      const loaded = await readFileAsText(file);
      if (turn === session) await review(loaded.text, file.name);
    } catch (e) { if (turn === session) { alert = fill(t.problems[e instanceof FileError ? e.problem : 'unreadable'], { name: file.name }); busy = ''; } }
  }
  function paste(e: ClipboardEvent) {
    const target = e.target as Element | null;
    if (target?.closest?.('input')) return;
    const file = e.clipboardData!.files[0], content = e.clipboardData!.getData('text/plain');
    // Work in progress is not replaced by accident.
    if (doc || findings) return;
    if (content.trim() && !text) { e.preventDefault(); review(content, t.pasted); }
    else if (!content && file) { e.preventDefault(); openFile(file); }
    else if (content && target !== area) { e.preventDefault(); area?.focus(); area?.setRangeText(content, text.length, text.length, 'end'); text = area!.value; }
  }
  function close() {
    session++;
    asking?.answer(null);
    job.stop();
    doc?.close();
    doc = findings = null;
    text = name = word = alert = notice = busy = selection = '';
    terms = []; boxes = []; past = []; future = [];
    kept = new Set();
    celebrating = false;
  }
  function keys(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !doc || (e.target as Element | null)?.closest?.('input')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (key === 'y') { e.preventDefault(); redo(); }
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      if (saved.style === 'blocks') style = 'blocks';
    } catch { /* default settings */ }
    ready = true;
  });
  $effect(() => {
    const settings = JSON.stringify({ style });
    if (ready) try { localStorage.setItem(SETTINGS, settings); } catch { /* storage is blocked or full */ }
  });
  onDestroy(() => { if (ready) close(); });
</script>

<svelte:window onpaste={paste} onkeydown={keys}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dragging = true; } }}
  ondragleave={(e) => { if (!e.relatedTarget) dragging = false; }}
  ondrop={(e) => { dragging = false; if (e.dataTransfer?.files.length) { e.preventDefault(); openFile(e.dataTransfer.files[0]); } }} />

{#snippet also()}
  <form class="also" onsubmit={(e) => { e.preventDefault(); hide(word); }}>
    <label for="blot-word">{t.also}</label>
    <div><input id="blot-word" type="text" autocomplete="off" maxlength="300" placeholder={t.word} bind:value={word} /><button class="btn line" disabled={!word.trim() || !!busy}>{t.add}</button></div>
  </form>
{/snippet}

<div class={['tool', dragging && 'over']} bind:this={root} data-mode={mode === 'write' ? 'edit' : 'result'} data-ready={ready} aria-busy={!!busy}>
  {#if mode !== 'write'}
    <div class="bar">
      <p class="name"><strong title={name}>{name}</strong></p>
      <div class="end">
        {#if doc}
          <button class="btn icon" disabled={!past.length || !!busy} aria-label={t.undo} title={t.undo} onclick={undo}><Icon name="undo" /></button>
          <button class="btn icon" disabled={!future.length || !!busy} aria-label={t.redo} title={t.redo} onclick={redo}><Icon name="redo" /></button>
          <button class="btn line" disabled={!!busy} onclick={() => sheets?.addInView()}>{t.addArea}</button>
        {:else}
          <button class="btn line" disabled={!selection || !!busy} onpointerdown={(e) => e.preventDefault()} onclick={() => hide(selection)}>{t.hideSelection}</button>
          <button class="btn" onclick={edit}>{t.edit}</button>
        {/if}
        <button class="btn" onclick={close}>{t.close}</button>
      </div>
    </div>
  {/if}

  {#if alert}<p class="alert" role="alert">{alert}</p>{/if}
  {#if asking}
    <form class="ask" onsubmit={(e) => { e.preventDefault(); asking?.answer(password); }}>
      <label for="blot-password">{fill(asking.wrong ? t.wrong : t.protected, { name: asking.name })}</label>
      <input id="blot-password" type="password" autocomplete="off" required placeholder={t.password} bind:value={password} bind:this={field} />
      <button class="btn line">{t.open}</button><button class="btn" type="button" onclick={() => asking?.answer(null)}>{t.cancel}</button>
    </form>
  {/if}

  {#if findings}
    <div class="cols words">
      <div class="side" role="group" aria-label={t.panel}>
        <p class="tip">{findings.length ? t.review : t.nothing}</p>
        {#if groups.length}
          <div class="kinds">
            {#each groups as { kind, total } (kind)}
              <label class="check"><input type="checkbox" checked={!off.has(kind)} onchange={(e) => toggleKind(kind, e.currentTarget.checked)} />{t.kinds[kind]}<span>{total}</span></label>
            {/each}
          </div>
        {/if}
        {@render also()}
        {#if terms.length}
          <ul>{#each terms as term (term)}<li><span>{term}</span><button class="btn icon" aria-label={fill(t.remove, { name: term })} title={fill(t.remove, { name: term })} disabled={!!busy} onclick={() => { terms = terms.filter((other) => other !== term); search(); }}><Icon name="x" size={14} /></button></li>{/each}</ul>
        {/if}
        <div class="style">
          <span id="blot-style">{t.replaceWith}</span>
          <div class="seg full" role="group" aria-labelledby="blot-style">{#each ['labels', 'blocks'] as const as option}<button aria-pressed={style === option} onclick={() => (style = option)}>{t[option]}</button>{/each}</div>
        </div>
      </div>
      <TextReview t={dict.review} {text} {findings} {label} {isHidden} ontoggle={toggle} onselect={(part) => (selection = part)} />
    </div>
  {:else if doc}
    <div class="cols">
      <div class="side">
        <p class="tip">{#if doc.text}{t.review}{' '}{/if}<span class="mouse">{t.drawHint}</span><span class="finger">{t.touchHint}</span></p>
        <div class="style finger">
          <span id="blot-finger">{t.fingers}</span>
          <div class="seg full" role="group" aria-labelledby="blot-finger">{#each [false, true] as option}<button aria-pressed={covering === option} onclick={() => (covering = option)}>{option ? t.cover : t.scroll}</button>{/each}</div>
        </div>
        {#if doc.text}{@render also()}{/if}
        {#if doc.type === 'pdf' && doc.silent}<p class="tip">{count(t.silent, doc.silent)}</p>{/if}
      </div>
      {#key doc}<Sheets bind:this={sheets} t={dict.sheets} {doc} {boxes} {covering} busy={!!busy} onchange={change} />{/key}
    </div>
  {:else}
    <div class="sheet">
      <textarea bind:this={area} bind:value={text} aria-label={t.your} spellcheck="false" autocapitalize="off" placeholder={text ? t.placeholder : ''} maxlength={MOST_TEXT}></textarea>
      {#if !text}
        <div class="empty">
          <span class="tile"><Icon name="file" size={24} /></span>
          <p>{busy || (dragging ? t.dropHere : t.drop)}</p>
          <label class="btn line picker">{t.choose}<input type="file" onchange={(e) => { openFile(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
        </div>
      {/if}
    </div>
  {/if}

  <div class="foot">
    {#if mode === 'write'}
      {#if text}<button class="btn primary" disabled={!text.trim() || !!busy} onclick={() => { name ||= t.pasted; search(); }}>{t.find}<Icon name="search" /></button>
      {:else}<button class="btn primary" disabled={!!busy} onclick={() => review(EXAMPLES[lang], t.pasted)}>{t.example}<Icon name="right" /></button>{/if}
    {:else}
      <p class="count" role="status">{busy || (doc ? count(t.areas, boxes.length) : count(t.hidden, hidden))}</p>
      {#if findings}<button class="btn copy" disabled={!!busy} onclick={save}>{t.download}</button><button class="btn primary" disabled={!!busy} onclick={copy}>{t.copy}</button>
      {:else}<button class="btn primary" disabled={!!busy} onclick={save}>{t.download}<Icon name="download" /></button>{/if}
    {/if}
  </div>
</div>
<div class={['toast', notice && 'on']} role="status">{notice}</div>

<style>
  .tile { color: light-dark(#5d4a75, #cbb8ea); background: color-mix(in srgb, var(--tool) 16%, var(--bg)) !important; }
  .sheet { position: relative; display: flex; min-height: 300px; }
  textarea { flex: 1; width: 100%; min-height: 300px; padding: 20px 24px; border: 0; border-radius: inherit; outline: 0; resize: none; background: none; color: var(--ink); font: 17px/1.75 var(--sans); }
  .sheet:has(textarea:focus-visible) { box-shadow: inset 0 0 0 2px var(--focus); }
  .sheet .empty { inset: 20px; }
  .sheet .empty p { max-width: 36ch; }
  .name { min-width: 0; padding-left: 8px; } .name strong { display: block; max-width: min(46ch, 50vw); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .alert, .ask { border-bottom: 1px solid var(--line); }
  .ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 14px 10px 20px; }
  .ask label { margin-right: 6px; overflow-wrap: anywhere; }
  .ask input, .also input { min-height: 36px; min-width: 0; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: inherit; }
  .cols { display: grid; flex: 1 1 0; grid-template-columns: 300px minmax(0, 1fr); min-height: 0; }
  .cols > :global(:last-child) { height: 100%; }
  .side { min-height: 0; overflow-y: auto; border-right: 1px solid var(--line); }
  .side > * { margin: 0; padding: 14px 18px; } .side > * + * { border-top: 1px solid var(--line); }
  .check span { margin-left: auto; color: var(--muted); font-variant-numeric: tabular-nums; }
  .also label, .style > span { display: block; margin-bottom: 7px; font-size: 15px; font-weight: 550; }
  .also div { display: flex; gap: 6px; } .also input { flex: 1; }
  ul { list-style: none; } li { display: flex; align-items: center; justify-content: space-between; } li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tip { color: var(--muted); font-size: 15px; }
  .count { padding-left: 12px; font-variant-numeric: tabular-nums; }
  .copy { margin-left: auto; } .copy + .primary { margin-left: 6px !important; }
  .finger { display: none; }
  @media (any-pointer: coarse) { .style.finger { display: block; } }
  @media (pointer: coarse) { .mouse { display: none; } span.finger { display: inline; } }
  @media screen and (min-width: 901px) { .tool[data-mode='result'] { height: var(--tall); } }
  @media (max-width: 900px) {
    .cols { flex: 1 0 auto; grid-template-columns: minmax(0, 1fr); align-content: start; }
    .cols > :global(:last-child) { height: auto; }
    .side { border-right: 0; border-bottom: 1px solid var(--line); }
    /* The result goes first, and what can be changed after it. */
    .words > :global(:last-child) { order: -1; border-bottom: 1px solid var(--line); }
  }
  @media (max-width: 700px) {
    .name { width: 100%; } .bar .end { width: 100%; justify-content: space-between; } .bar .btn:not(.icon, .line) { padding-inline: 8px; }
    .count { width: 100%; padding: 0; text-align: center; } .copy { margin: 0 auto; } .copy + .primary { margin-left: 0 !important; }
    .ask input { flex: 1; } .ask input, .also input, textarea { font-size: 16px; }
    /* On a phone, the choice between covering and scrolling stays at hand. */
    .side { display: contents; } .side > * { border-bottom: 1px solid var(--line); border-top: 0 !important; }
    .style.finger { position: sticky; top: 0; z-index: 10; background: var(--bg); }
  }
</style>
