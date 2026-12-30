<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { download } from '@/lib/files';
  import type { Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import { fill, type Dict } from '../i18n';
  import Icon from '@/ui/Icon.svelte';
  import { findLists, toCsv, toTable } from '../lib/csv';
  import { NOTHING, read } from '../lib/document';
  import { paint, write } from '../lib/write';
  import Mistake from './Mistake.svelte';
  import Source from './Source.svelte';
  import TreeNode from './TreeNode.svelte';

  let { t, source, error, lang }: { t: Dict['tidy']; source: Dict['source']; error: Dict['error']; lang: Lang } = $props();

  const SETTINGS = 'peeklets:braces:settings';
  const VIEWS = ['tree', 'formatted', 'minified', 'csv'] as const;
  const INDENTS = ['2', '4', 'tab'] as const;
  const SEPARATORS = [',', ';', '\t'] as const;
  /** What is shown of a long result. */
  const LINES = 1500;
  const CHARS = 100_000;
  const ROWS = 100;
  const COLUMNS = 50;

  let text = $state('');
  let doc = $state.raw(NOTHING);
  let view = $state<(typeof VIEWS)[number]>('tree');
  let indent = $state<(typeof INDENTS)[number]>('2');
  let sort = $state(false);
  // Excel expects a semicolon in the languages that write decimals with a comma.
  let separator = $state<(typeof SEPARATORS)[number]>(',');
  let chosenList = $state('');
  let openTo = $state(1);
  let round = $state(0);
  let celebrating = $state(false);
  let started = $state(false);
  let notice = $state('');
  let ready = $state(false);
  let input: Source;
  let root: HTMLElement;

  const parsed = $derived(doc.parsed);
  const number = $derived((n: number) => new Intl.NumberFormat(lang).format(n));
  // Nothing is copied or saved while the result belongs to an earlier text.
  const current = $derived(!!parsed && doc.text === text);
  const pretty = $derived(parsed && (view === 'tree' || view === 'formatted') ? write(parsed.root, indent === 'tab' ? '\t' : ' '.repeat(Number(indent)), sort) : '');
  const small = $derived(parsed && view === 'minified' ? write(parsed.root, '', sort) : '');
  const lists = $derived(parsed && view === 'csv' ? findLists(parsed.root) : []);
  const list = $derived(lists.find(({ path }) => path === chosenList) ?? lists[0]);
  const table = $derived(list ? toTable(list.items) : null);
  const shownLines = $derived((view === 'formatted' ? pretty : small).slice(0, CHARS).split('\n').slice(0, LINES));
  const partial = $derived(view === 'formatted' ? pretty.length > CHARS || pretty.split('\n', LINES + 1).length > LINES : small.length > CHARS);

  const mood = $derived<Mood>(doc.error ? 'oops' : celebrating ? 'done' : 'idle');
  $effect(() => { setMood(mood); });

  let calm: ReturnType<typeof setTimeout>;
  function check(value: string) {
    doc = read(value);
    clearTimeout(calm);
    celebrating = !!doc.parsed;
    if (!doc.parsed) return;
    started = true;
    // A small document fits open; of a large one, only its first level.
    openTo = doc.parsed.notes.nodes <= 60 ? Infinity : 1;
    round++;
    calm = setTimeout(() => (celebrating = false), 2400);
  }
  $effect(() => {
    const value = text;
    if (!value) { doc = NOTHING; started = celebrating = false; return; }
    // The example has already been read. Doing it again would unfold what was collapsed since.
    if (untrack(() => doc.text) === value) return;
    // Waits for the keyboard to stop.
    const timer = setTimeout(() => check(value), 200);
    return () => clearTimeout(timer);
  });

  function unfold(to: number) { openTo = to; round++; }

  const content = () => (view === 'csv' ? (table ? toCsv(table, separator) : '') : view === 'minified' ? small : pretty);
  let timer: ReturnType<typeof setTimeout>;
  async function copy() {
    try { await navigator.clipboard.writeText(content()); notice = t.copied; } catch { notice = t.copyFailed; }
    clearTimeout(timer);
    timer = setTimeout(() => (notice = ''), 2500);
  }
  function save() {
    // Without the mark at the start, Excel breaks the accents.
    if (view === 'csv') download(`\ufeff${content()}`, 'data.csv', 'text/csv');
    else download(content(), 'data.json', 'application/json');
  }
  function example() {
    text = EXAMPLE;
    check(text);
    // The page may be scrolled down, with the start of the result out of sight.
    tick().then(() => { if (root.getBoundingClientRect().top < 0) root.scrollIntoView(); });
  }
  const canSave = $derived(current && (view !== 'csv' || !!table));

  const EXAMPLE = '{"order":9007199254740993,"date":"2027-01-14","customer":{"name":"Noa Ruiz","email":"noa@example.com","member":true},"items":[{"sku":"MUG-01","name":"Blue mug","quantity":2,"price":12.50},{"sku":"TEE-07","name":"Striped tee","quantity":1,"price":24.00,"size":"M"},{"sku":"PIN-22","name":"Owl pin","quantity":3,"price":4.95}],"discount":null}';

  onMount(() => {
    separator = lang === 'en' ? ',' : ';';
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      view = VIEWS.find((v) => v === saved.view) ?? view;
      indent = INDENTS.find((i) => i === saved.indent) ?? indent;
      separator = SEPARATORS.find((s) => s === saved.separator) ?? separator;
      sort = saved.sort === true;
    } catch { /* default settings */ }
    ready = true;
  });
  $effect(() => {
    const settings = JSON.stringify({ view, indent, separator, sort });
    if (ready) try { localStorage.setItem(SETTINGS, settings); } catch { /* storage is blocked or full */ }
  });
</script>

<div class="tool" bind:this={root} data-mode={started ? 'result' : 'edit'} data-ready={ready}>
  <div class="cols">
    <Source bind:this={input} t={source} label={source.label} bind:text invalid={!!doc.error} />
    <div class="output">
      <div class="head">
        <div class="seg" role="group" aria-label={t.view}>
          {#each VIEWS as v}<button aria-pressed={view === v} onclick={() => (view = v)}>{t[v]}</button>{/each}
        </div>
      </div>
      {#if doc.error}
        <div class="scroll"><Mistake t={error} text={doc.text} error={doc.error} onshow={current || doc.text === text ? () => input.show(doc.error!.at) : undefined} /></div>
      {:else if !parsed}
        <div class="wait"><p>{t.waiting}</p></div>
      {:else}
        <div class="options">
          {#if view === 'tree'}
            {#if parsed.notes.nodes <= 3000}<button class="btn" onclick={() => unfold(Infinity)}>{t.expand}</button>{/if}
            <button class="btn" onclick={() => unfold(1)}>{t.collapse}</button>
          {:else if view === 'csv'}
            {#if lists.length > 1}
              <label>{t.list}<select value={list?.path} onchange={(e) => (chosenList = e.currentTarget.value)}>{#each lists.slice(0, 200) as { path, items }}<option value={path}>{path || t.whole} ({number(items.length)})</option>{/each}</select></label>
            {/if}
            <label>{t.separator}<select bind:value={separator}><option value=",">{t.comma}</option><option value=";">{t.semicolon}</option><option value={'\t'}>{t.tab}</option></select></label>
          {:else}
            {#if view === 'formatted'}
              <label>{t.indent}<select bind:value={indent}>{#each INDENTS as i}<option value={i}>{i === 'tab' ? t.tab : fill(t.spaces, { n: i })}</option>{/each}</select></label>
            {/if}
            <label class="check"><input type="checkbox" bind:checked={sort} />{t.sort}</label>
          {/if}
        </div>
        {#if parsed.notes.repeated.length}<p class="warning">{fill(t.repeated, { names: [...new Set(parsed.notes.repeated)].slice(0, 5).join(', ') })}</p>{/if}
        {#if parsed.notes.rounded.length}<p class="warning">{fill(t.rounded, { number: parsed.notes.rounded[0].slice(0, 40) })}</p>{/if}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="scroll" tabindex="0" role="region" aria-label={t[view]}>
          {#if view === 'tree'}
            {#key round}<ul class="tree"><TreeNode {t} {number} value={parsed.root} depth={0} {openTo} /></ul>{/key}
          {:else if view === 'csv'}
            {#if table && list}
              <p class="part">{fill(list.items.length > ROWS ? t.partRows : t.rows, { n: number(list.items.length), m: number(table.columns.length), shown: ROWS })}</p>
              <table>
                <thead><tr>{#each table.columns.slice(0, COLUMNS) as column}<th>{column}</th>{/each}</tr></thead>
                <tbody>{#each table.rows.slice(0, ROWS) as row}<tr>{#each row.slice(0, COLUMNS) as cell}<td>{cell.length > 200 ? `${cell.slice(0, 200)}…` : cell}</td>{/each}</tr>{/each}</tbody>
              </table>
            {:else}<p class="part">{list ? t.tooWide : t.noList}</p>{/if}
          {:else}
            {#if partial}<p class="part">{t.partLines}</p>{/if}
            <pre class={{ wrap: view === 'minified' }}>{#each shownLines as line}{#each paint(line) as token}<span class={token.type}>{token.text}</span>{/each}{'\n'}{/each}</pre>
          {/if}
        </div>
      {/if}
    </div>
  </div>
  <div class="foot">
    <button class="btn" onclick={example}><Icon name="spark" />{t.example}</button>
    <button class="btn line copy" disabled={!canSave} onclick={copy}>{t.copy}</button>
    <button class="btn primary" disabled={!canSave} onclick={save}>{t.download}<Icon name="download" /></button>
  </div>
</div>
<div class={['toast', notice && 'on']} role="status">{notice}</div>

<style>
  .cols { display: grid; flex: 1 0 auto; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); --box: 200px; }
  /* As tall as the text box, whatever it holds. */
  .output { contain: size; display: flex; flex-direction: column; min-width: 0; min-height: 0; border-left: 1px solid var(--line); }
  .head { display: flex; align-items: center; min-height: 53px; padding: 6px 10px; border-bottom: 1px solid var(--line); }
  .options { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 18px; min-height: 50px; padding: 6px 14px; border-bottom: 1px solid var(--line); font-size: 15px; }
  .options .btn + .btn { margin-left: -14px; } .options > .btn:first-child { margin-left: -6px; }
  .options label { display: flex; align-items: center; gap: 8px; }
  select { max-width: 240px; min-height: 36px; padding: 4px 8px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: 400 15px/1.3 var(--sans); }
  .warning { padding: 9px 20px; border-bottom: 1px solid var(--line); background: light-dark(#fff4dc, #33270f); font-size: 14px; overflow-wrap: anywhere; }
  .scroll { flex: 1; min-height: 0; overflow: auto; }
  .scroll:focus-visible { outline-offset: -2px; }
  .wait { display: grid; flex: 1; place-items: center; padding: 24px; color: var(--muted); }
  .part { padding: 10px 20px; color: var(--muted); font-size: 14px; }
  .tree { margin: 0; padding: 12px; font: 14px/1.6 var(--mono); font-variant-ligatures: none; }
  pre { margin: 0; padding: 14px 20px; font: 14px/1.7 var(--mono); font-variant-ligatures: none; tab-size: 4; }
  pre.wrap { white-space: pre-wrap; overflow-wrap: anywhere; }
  .key { font-weight: 600; } .string { color: light-dark(#0a6b46, #7ee2b0); } .number { color: light-dark(#0b57b7, #8ec5ff); } .word { color: light-dark(#8a3aa8, #dda6f5); }
  table { border-collapse: collapse; font-size: 14px; }
  th, td { max-width: 320px; padding: 7px 14px; border: 1px solid var(--line); border-left: 0; overflow: hidden; text-align: left; text-overflow: ellipsis; white-space: nowrap; }
  th { position: sticky; top: 0; background: var(--soft); font-weight: 600; } :is(th, td):first-child { padding-left: 20px; }
  .copy { min-height: 46px; margin-left: auto; padding-inline: 18px; } .copy + .primary { margin-left: 8px !important; }

  @media (max-width: 800px) {
    .cols { grid-template-columns: minmax(0, 1fr); --box: 227px; }
    .output { contain: none; min-height: 300px; border-left: 0; border-top: 1px solid var(--line); }
    .scroll { max-height: 70vh; }
  }
  @media (max-width: 700px) {
    .head .seg { display: flex; width: 100%; } .head .seg button { flex: 1 1 auto; padding-inline: 4px; }
    .copy { order: -1; width: 100%; } .copy + .primary { margin-left: 0 !important; } .foot { gap: 8px !important; }
  }
</style>
