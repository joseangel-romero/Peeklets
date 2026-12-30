<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { download, FileError, MAX_BYTES } from '@/lib/files';
  import type { Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import Columns from './components/Columns.svelte';
  import FileOptions, { type Saving } from './components/FileOptions.svelte';
  import Fixes, { type DateChoice, type Kind } from './components/Fixes.svelte';
  import Table, { type Look } from './components/Table.svelte';
  import { counter, fill, type Dict } from './i18n';
  import { isLost, repairAccents } from './lib/accents';
  import { convertDate, type DateColumn } from './lib/dates';
  import { countFormulas, findRepeated, hideColumns, mapCells, removeRows, shown, study, toCsv, trimCell, unifyDates } from './lib/fix';
  import { isBlank, read, SEPARATORS, type Options, type Sheet, type Source } from './lib/read';

  let { t, lang }: { t: Dict; lang: Lang } = $props();

  const SETTINGS = 'peeklets:comb:settings';
  const TABS = ['fixes', 'columnsTab', 'file'] as const;
  const EXAMPLE = [
    'code;customer;city;joined;phone;total', '00123;José Pérez;MÃ¡laga;2026-03-14;+34 600 111 222;120,50', '00124;Zoé Martin ;Lyon;14/03/2026;+33 6 11 22 33 44;80,00',
    '00124;Zoé Martin ;Lyon;14/03/2026;+33 6 11 22 33 44;80,00', '00125;Noa Ruiz;LogroÃ±o;03/04/2026;+34 600 333 444;45,10', ';;;;;', '00126; Emma Brown;Leeds;3 Apr 2026;+44 7700 900123;210,00',
    '00127;Björn Berg;MalmÃ¶;28/04/26;+46 70 123 45 67;15,75', '00128;Aoife Kelly;Cork;2026-05-06;+353 85 012 3456;99,90', '',
  ].join('\n');

  let source: Source | null = null;
  let name = $state('');
  let sheet = $state.raw<Sheet | null>(null);
  let past = $state.raw<Sheet[]>([]);
  let future = $state.raw<Sheet[]>([]);
  let tab = $state<(typeof TABS)[number]>('fixes');
  let by = $state<number | null>(null);
  let choices = $state<Record<number, DateChoice>>({});
  let seeing = $state<Kind | null>(null);
  let saving = $state<Saving>({ separator: 'same', mark: true, protect: true });
  let alert = $state('');
  let notice = $state('');
  let dragging = $state(false);
  let working = $state(false);
  let celebrating = $state(false);
  let ready = $state(false);
  let root: HTMLElement;
  let panel = $state<HTMLElement>();
  let data = $state<HTMLElement>();

  const count = $derived(counter(lang));
  const found = $derived(sheet ? study(sheet) : null);
  // A column that is no longer there cannot be compared.
  const equalIn = $derived(sheet?.columns.some(({ id, on }) => on && id === by) ? by : null);
  const repeated = $derived(sheet ? findRepeated(sheet, equalIn) : { rows: [], extra: new Set<number>() });
  const formulas = $derived(sheet && tab === 'file' ? countFormulas(sheet) : 0);
  const visible = $derived(sheet ? shown(sheet) : []);

  const choice = $derived((column: DateColumn): DateChoice => choices[column.id] ?? { order: column.hint, target: 'ymd' });
  /** Rows whose date would change, or still raises a doubt. */
  const dateRows = $derived.by(() => {
    const out = new Map<number, number[]>();
    if (!sheet || !found) return out;
    for (const column of found.dates) {
      const { order, target } = choice(column);
      const rows: number[] = [];
      sheet.rows.forEach(({ cells }, index) => {
        const cell = cells[column.id];
        if (!cell?.trim()) return;
        const next = convertDate(cell, order, target);
        if (next === null ? !order && convertDate(cell, 'dmy', target) !== null : next !== cell) rows.push(index);
      });
      out.set(column.id, rows);
    }
    return out;
  });

  const look = $derived.by((): Look | null => {
    if (!sheet || !found || !seeing) return null;
    const { width } = sheet;
    const rows = sheet.rows;
    switch (seeing) {
      case 'accents': return { rows: found.accents.rows, change: repairAccents };
      case 'spaces': return { rows: found.spaces.rows, change: trimCell };
      case 'lost': return { rows: found.lost.rows, mark: isLost };
      case 'empty': return { rows: found.empty, out: new Set(found.empty) };
      case 'uneven': return { rows: found.uneven, mark: (_, id, row) => id >= Math.min(width, rows[row].cells.length) };
      case 'repeated': return { rows: repeated.rows, out: repeated.extra };
      case 'blank': return null;
    }
    const id = Number(seeing.slice('dates-'.length));
    const column = found.dates.find((dates) => dates.id === id);
    if (!column) return null;
    const { order, target } = choice(column);
    return { rows: dateRows.get(id) ?? [], change: (cell, at) => (at === id ? convertDate(cell, order, target) ?? cell : cell), mark: (_, at) => at === id };
  });

  const mood = $derived<Mood>(alert ? 'oops' : working ? 'work' : celebrating ? 'done' : 'idle');
  // The mascot lives in the heading, outside this component.
  $effect(() => { setMood(mood); });

  let calm: ReturnType<typeof setTimeout>;
  let hush: ReturnType<typeof setTimeout>;
  function celebrate(message = '') {
    celebrating = true;
    notice = message;
    clearTimeout(calm); clearTimeout(hush);
    calm = setTimeout(() => (celebrating = false), 2400);
    hush = setTimeout(() => (notice = ''), 2500);
  }

  // Changes. Earlier tables share the rows that stay the same, but many versions of a large file still fill the memory.
  function change(next: Sheet, message = '') {
    if (!sheet) return;
    const steps = Math.max(3, Math.min(100, Math.floor(20_000_000 / (sheet.rows.length * sheet.columns.length + 1))));
    past = [...past, sheet].slice(-steps);
    future = [];
    sheet = next;
    seeing = null;
    if (message) celebrate(message);
  }
  function undo() {
    if (!sheet || !past.length) return;
    future = [sheet, ...future];
    sheet = past.at(-1)!;
    past = past.slice(0, -1);
    seeing = null;
  }
  function redo() {
    if (!sheet || !future.length) return;
    past = [...past, sheet];
    [sheet, ...future] = future as [Sheet, ...Sheet[]];
    seeing = null;
  }

  /** On a narrow screen, the table is far below the button. */
  async function see(kind: Kind | null) {
    seeing = kind;
    await tick();
    if (kind && data && data.getBoundingClientRect().top > innerHeight * 0.6) data.scrollIntoView({ block: 'nearest' });
  }
  function showAll() {
    const kind = seeing;
    const back = panel?.querySelector<HTMLElement>('.do [aria-pressed=true]');
    seeing = null;
    if (kind) back?.focus();
  }

  function fix(kind: Kind) {
    if (!sheet || !found) return;
    if (kind === 'accents') change(mapCells(sheet, repairAccents, { names: true }), count(t.done.cells, found.accents.count));
    else if (kind === 'spaces') change(mapCells(sheet, trimCell, { names: true }), count(t.done.cells, found.spaces.count));
    else if (kind === 'empty') change(removeRows(sheet, found.empty), count(t.done.rows, found.empty.length));
    else if (kind === 'blank') change(hideColumns(sheet, found.blank), count(t.done.columns, found.blank.length));
    else if (kind === 'repeated') change(removeRows(sheet, repeated.extra), count(t.done.rows, repeated.extra.size));
    else {
      const column = found.dates.find(({ id }) => kind === `dates-${id}`);
      if (!column) return;
      const { order, target } = choice(column);
      // Once unified, 03/04 would raise the doubt again. The answer is already known.
      choices[column.id] = { order: target === 'ymd' ? order : target, target };
      change(unifyDates(sheet, column.id, order, target), count(t.done.dates, dateRows.get(column.id)?.length ?? 0));
    }
    // The button may have gone with its card.
    tick().then(() => { if (document.activeElement === document.body) panel?.focus({ preventScroll: true }); });
  }

  // Opening

  /** Lets the page show that it is busy before a large file blocks it for a moment. */
  const painted = () => new Promise((resolve) => setTimeout(resolve, 30));
  let session = 0;

  async function open(next: Source, title: string) {
    const turn = ++session;
    alert = '';
    working = true;
    await painted();
    if (turn !== session) return;
    try {
      const opened = read(next);
      if (opened.rows.every(({ cells }) => isBlank(cells)) && opened.columns.every((column) => !column.name.trim())) { alert = t.app.noTable; return; }
      source = next; sheet = opened; name = title;
      past = []; future = []; choices = {}; by = null; seeing = null; tab = 'fixes';
      celebrate();
      // The page may be scrolled down, with the start of the result out of sight.
      tick().then(() => { if (root.getBoundingClientRect().top < 0) root.scrollIntoView(); });
    } catch (e) {
      if (!(e instanceof FileError)) throw e;
      alert = fill(t.app.binary, { name: title });
    } finally { if (turn === session) working = false; }
  }
  async function openFile(file?: File | null) {
    if (!file) return;
    const turn = ++session;
    working = false;
    if (file.size > MAX_BYTES) { alert = fill(t.app.tooLarge, { name: file.name }); return; }
    if (/\.(xls[xmb]?|ods|numbers)$/i.test(file.name)) { alert = fill(t.app.excel, { name: file.name }); return; }
    const buffer = await file.arrayBuffer().catch(() => null);
    if (turn !== session) return;
    if (!buffer) { alert = fill(t.app.binary, { name: file.name }); return; }
    await open({ bytes: new Uint8Array(buffer) }, file.name);
  }
  function paste(e: ClipboardEvent) {
    if ((e.target as Element | null)?.closest?.('input, select, textarea')) return;
    const { files } = e.clipboardData!;
    // Excel also offers a picture of the cells; the text is what counts.
    const text = e.clipboardData!.getData('text/plain');
    if (!text && !files.length) return;
    // A table with changes is not replaced by accident.
    if (sheet) return;
    e.preventDefault();
    if (text.length > MAX_BYTES) alert = fill(t.app.tooLarge, { name: t.app.pasted });
    else if (text) open({ text }, t.app.pasted);
    else openFile(files[0]);
  }
  async function readAgain(options: Options) {
    if (!source || !sheet) return;
    working = true;
    await painted();
    choices = {}; by = null;
    change(read(source, options), t.done.read);
    working = false;
  }
  function close() {
    session++;
    source = sheet = null;
    past = []; future = [];
    alert = notice = '';
    working = celebrating = false;
  }

  function save() {
    if (!sheet) return;
    const separator = saving.separator === 'same' ? sheet.reading.separator : saving.separator;
    const base = name === t.app.pasted ? 'data' : name.replace(/\.[^.]*$/, '');
    download(toCsv(sheet, { ...saving, separator }), `${base}-comb.${separator === '\t' ? 'tsv' : 'csv'}`, 'text/csv');
  }

  function keys(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !sheet || (e.target as Element | null)?.closest?.('input[type=text]')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (key === 'y') { e.preventDefault(); redo(); }
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      saving = { separator: SEPARATORS.find((s) => s === saved.separator) ?? 'same', mark: saved.mark !== false, protect: saved.protect !== false };
    } catch { /* default settings */ }
    ready = true;
  });
  $effect(() => {
    const settings = JSON.stringify(saving);
    if (ready) try { localStorage.setItem(SETTINGS, settings); } catch { /* storage is blocked or full */ }
  });
</script>

<svelte:window onpaste={paste} onkeydown={keys}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dragging = true; } }}
  ondragleave={(e) => { if (!e.relatedTarget) dragging = false; }}
  ondrop={(e) => { dragging = false; if (e.dataTransfer?.files.length) { e.preventDefault(); openFile(e.dataTransfer.files[0]); } }} />

<div class={['tool', dragging && 'over']} bind:this={root} data-mode={sheet ? 'result' : 'edit'} data-ready={ready} aria-busy={working}>
  {#if sheet && found}
    <div class="bar">
      <p class="name"><strong title={name}>{name}</strong><span>{count(t.app.rows, sheet.rows.length)} · {count(t.app.columns, visible.length)}</span></p>
      <div class="end">
        <button class="btn icon" disabled={!past.length} aria-label={t.app.undo} title={t.app.undo} onclick={undo}><Icon name="undo" /></button>
        <button class="btn icon" disabled={!future.length} aria-label={t.app.redo} title={t.app.redo} onclick={redo}><Icon name="redo" /></button>
        <button class="btn" onclick={close}>{t.app.close}</button>
      </div>
    </div>
    {#if alert}<p class="alert" role="alert">{alert}</p>{/if}
    <div class="cols">
      <div class="side">
        <div class="tabs"><div class="seg full" role="group" aria-label={t.app.panel}>{#each TABS as id}<button aria-pressed={tab === id} onclick={() => (tab = id)}>{t.app[id]}</button>{/each}</div></div>
        <div class="panel" bind:this={panel} tabindex="-1">
          {#if tab === 'fixes'}
            <Fixes t={t.fixes} {lang} {count} unnamed={t.table.unnamed} {sheet} study={found} {repeated} bind:by={() => equalIn, (value) => { by = value; if (seeing === 'repeated') seeing = null; }}
              {choice} pending={(column) => dateRows.get(column.id)?.length ?? 0} onchoose={(id, value) => (choices[id] = value)} {seeing} onsee={see} onfix={fix} />
          {:else if tab === 'columnsTab'}
            <Columns t={t.columns} unnamed={t.table.unnamed} columns={sheet.columns} onchange={(columns) => change({ ...sheet!, columns })} />
          {:else}
            <FileOptions t={t.file} {count} reading={sheet.reading} {formulas} bind:saving onread={readAgain} />
          {/if}
        </div>
      </div>
      <div class="data" bind:this={data}>
        {#if look}<div class="looking"><span>{count(t.app.rows, look.rows.length)}</span><button class="btn" onclick={showAll}>{t.table.all}</button></div>{/if}
        <Table t={t.table} {sheet} {look} {lang} label={t.app.table} />
      </div>
    </div>
    <div class="foot"><button class="btn primary" disabled={!visible.length} onclick={save}>{t.app.download}<Icon name="download" /></button></div>
  {:else}
    {#if alert}<p class="alert" role="alert">{alert}</p>{/if}
    <div class="drop">
      <div class="empty">
        <span class="tile"><Icon name="file" size={24} /></span>
        <p>{dragging ? t.app.dropHere : t.app.drop}</p>
        <label class="btn line picker">{t.app.choose}<input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" onchange={(e) => { openFile(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
      </div>
    </div>
    <div class="foot"><button class="btn primary" onclick={() => open({ text: EXAMPLE }, 'customers.csv')}>{t.app.example}<Icon name="right" /></button></div>
  {/if}
</div>
<div class={['toast', notice && 'on']} role="status">{notice}</div>

<style>
  .drop .tile { color: light-dark(#8a6400, #ffd66b); }
  .name { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 12px; min-width: 0; padding-left: 8px; }
  .name strong { max-width: min(46ch, 60vw); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .name span { color: var(--muted); font-size: 15px; }
  .alert { border-bottom: 1px solid var(--line); }
  .tool[data-mode='result'] { height: var(--tall); }
  .cols { display: grid; flex: 1 1 0; grid-template-columns: 372px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); min-height: 0; }
  .side { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--line); }
  .tabs { padding: 8px 10px; border-bottom: 1px solid var(--line); }
  .panel { flex: 1; min-height: 0; overflow-y: auto; }
  .panel:focus { outline: 0; }
  .data { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
  .looking { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px 4px 14px; border-bottom: 1px solid var(--line); font-size: 14px; }

  @media (max-width: 900px) {
    .tool[data-mode='result'] { height: auto; }
    .cols { flex: 1 0 auto; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto; }
    .side { border-right: 0; border-bottom: 1px solid var(--line); }
    .panel { flex: none; max-height: none; }
    .data { max-height: 64vh; min-height: 200px; }
  }
  @media (max-width: 700px) { .bar { flex-wrap: nowrap; } .name { flex: 1; } .bar .end { flex-wrap: nowrap; } }
</style>
