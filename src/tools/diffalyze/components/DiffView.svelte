<script lang="ts">
  import { tick } from 'svelte';
  import type { DiffResult, Row } from '../lib/diff';
  import type { LineToken } from '../lib/highlight';
  import { findHits, segments } from '../lib/segments';
  import { fill, type Dict } from '../i18n';
  import Icon from '@/ui/Icon.svelte';

  type Side = 'a' | 'b';
  type Item =
    | { kind: 'row'; row: Row; index: number; hunk: number }
    | { kind: 'fold'; from: number; to: number };

  interface Props {
    t: Dict['app'];
    result: DiffResult;
    linesA: string[];
    linesB: string[];
    tokensA: LineToken[][];
    tokensB: LineToken[][];
    view: 'split' | 'unified';
    wrap: boolean;
    collapse: boolean;
    query: string;
    current: number;
    onmerge: (hunk: number, from: Side) => void;
    onedit: (side: Side, line: number, value: string) => void;
    onfocushunk: (hunk: number) => void;
  }
  let { t, result, linesA, linesB, tokensA, tokensB, view, wrap, collapse, query, current, onmerge, onedit, onfocushunk }: Props = $props();

  const BLOCK = 60;
  const CONTEXT = 3;
  const LINE_HEIGHT = 21;

  let root: HTMLElement;
  let scroller = $state<HTMLElement>();
  let opened = $state<Record<number, boolean>>({});
  let mounted = $state<Record<number, boolean>>({ 0: true });
  let mountAll = $state(false);
  let selecting = $state<Side | null>(null);
  let editing = $state<{ side: Side; line: number; value: string } | null>(null);
  let scrollX = $state(0);

  $effect.pre(() => { result; collapse; opened = {}; });

  const items = $derived.by(() => {
    const out: Item[] = [];
    let h = 0;
    const { rows, hunks } = result;
    for (let i = 0; i < rows.length;) {
      while (h < hunks.length && hunks[h].rowTo <= i) h++;
      const hunk = hunks[h];
      if (hunk && i >= hunk.rowFrom) {
        const row = rows[i];
        if (view === 'unified' && row.t === 'mod') {
          // Unified view lists a run of edited lines as all removals, then all additions.
          let end = i;
          while (end < hunk.rowTo && rows[end].t === 'mod') end++;
          for (let k = i; k < end; k++) out.push({ kind: 'row', row: { ...rows[k], t: 'del', b: -1 }, index: k, hunk: h });
          for (let k = i; k < end; k++) out.push({ kind: 'row', row: { ...rows[k], t: 'ins', a: -1 }, index: k, hunk: h });
          i = end;
        } else out.push({ kind: 'row', row, index: i++, hunk: h });
        continue;
      }
      const end = hunk ? hunk.rowFrom : rows.length;
      const from = i === 0 ? 0 : i + CONTEXT;
      const to = hunk ? end - CONTEXT : end;
      if (collapse && !opened[i] && to - from > 3 && hunks.length) {
        for (let k = i; k < from; k++) out.push({ kind: 'row', row: rows[k], index: k, hunk: -1 });
        out.push({ kind: 'fold', from: i, to: to - from });
        for (let k = to; k < end; k++) out.push({ kind: 'row', row: rows[k], index: k, hunk: -1 });
      } else for (let k = i; k < end; k++) out.push({ kind: 'row', row: rows[k], index: k, hunk: -1 });
      i = end;
    }
    return out;
  });

  const blocks = $derived(Array.from({ length: Math.ceil(items.length / BLOCK) }, (_, i) => items.slice(i * BLOCK, (i + 1) * BLOCK)));
  const digits = $derived(Math.max(3, String(Math.max(linesA.length, linesB.length)).length));
  const widest = $derived.by(() => {
    if (wrap) return 0;
    let max = 0;
    for (const list of [linesA, linesB]) for (const line of list) if (line.length > max) max = line.length;
    return max;
  });

  /** Position of each hunk along the document, for the change map. */
  const marks = $derived.by(() => {
    const seen = new Set<number>();
    const out: { hunk: number; top: number; height: number; type: string }[] = [];
    items.forEach((item, at) => {
      if (item.kind !== 'row' || item.hunk < 0 || seen.has(item.hunk)) return;
      seen.add(item.hunk);
      const { rowFrom, rowTo } = result.hunks[item.hunk];
      const kinds = new Set<string>();
      for (let k = rowFrom; k < rowTo && kinds.size < 3; k++) kinds.add(result.rows[k].t);
      const type = kinds.size === 1 && !kinds.has('mod') ? [...kinds][0] : 'mod';
      out.push({ hunk: item.hunk, top: (at / items.length) * 100, height: ((rowTo - rowFrom) / items.length) * 100, type });
    });
    return out.length > 400 ? out.filter((_, i) => i % Math.ceil(out.length / 400) === 0) : out;
  });

  const lazy = (index: number) => (node: HTMLElement) => {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { mounted[index] = true; io.disconnect(); }
    }, { rootMargin: '1200px' });
    io.observe(node);
    return () => io.disconnect();
  };

  async function reveal(at: number) {
    if (at < 0) return;
    const block = Math.floor(at / BLOCK);
    for (const b of [block - 1, block, block + 1]) if (b >= 0) mounted[b] = true;
    await tick();
    const find = () => root.querySelector(`[data-item="${at}"]`);
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const node = find();
    const near = node && Math.abs(node.getBoundingClientRect().top) < innerHeight * 3;
    node?.scrollIntoView({ block: 'center', behavior: smooth && near ? 'smooth' : 'instant' });
    // Blocks passed on the way may have changed height once rendered.
    if (!near) requestAnimationFrame(() => find()?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  }

  export function scrollToHunk(hunk: number) {
    return reveal(items.findIndex((i) => i.kind === 'row' && i.hunk === hunk));
  }

  /** Move to the n-th row containing the query and return how many there are. */
  export async function scrollToHit(row: number) {
    let at = items.findIndex((i) => i.kind === 'row' && i.index === row);
    if (at < 0) {
      for (const i of items) if (i.kind === 'fold' && i.from <= row) opened[i.from] = true;
      await tick();
      at = items.findIndex((i) => i.kind === 'row' && i.index === row);
    }
    return reveal(at);
  }

  export async function renderAll() { mountAll = true; await tick(); }
  export function renderLazily() { mountAll = false; }

  function commit(save: boolean) {
    if (!editing) return;
    const { side, line, value } = editing;
    editing = null;
    if (save && value !== (side === 'a' ? linesA : linesB)[line]) onedit(side, line, value);
  }

  const autofocus = (node: HTMLElement) => { node.focus(); };
  const typeOf = (row: Row, side: Side) =>
    row.t === 'mod' ? (side === 'a' ? 'del' : 'ins')
    : row.t === 'eq' || row.t === 'skip' || row[side] >= 0 ? row.t : 'none';
</script>

<svelte:window onbeforeprint={renderAll} onafterprint={renderLazily} />

{#snippet code(side: Side, row: Row, numbered = true)}
  {const line = $derived(row[side])}
  {const type = $derived(typeOf(row, side))}
  {#if line < 0}
    <div class="num none"></div><div class="code none"></div>
  {:else}
    {const text = $derived((side === 'a' ? linesA : linesB)[line])}
    {#if numbered}<div class="num {type}">{line + 1}</div>{/if}
    {#if editing && editing.side === side && editing.line === line}
      <div class="code {type}">
        <input {@attach autofocus} aria-label={t.editing} bind:value={editing.value} spellcheck="false"
          onkeydown={(e) => { if (e.key === 'Enter') commit(true); else if (e.key === 'Escape') commit(false); }} onblur={() => commit(true)} />
      </div>
    {:else}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="code {type}" data-side={side} title={row.t === 'eq' ? undefined : t.editLine}
        ondblclick={() => (editing = { side, line, value: text })}>
        <span class="sign">{type === 'del' ? '−' : type === 'ins' ? '+' : ' '}</span><span class="clip"><span class="text"
          >{#each segments(text, (side === 'a' ? tokensA : tokensB)[line], side === 'a' ? row.ra : row.rb, query ? findHits(text, query) : []) as s}{#if s.cls}<span class={s.cls}>{s.text}</span>{:else}{s.text}{/if}{/each}</span>
        {#if row.moved !== undefined}<span class="moved">{fill(side === 'a' ? t.movedTo : t.movedFrom, { n: row.moved + 1 })}</span>{/if}</span>
      </div>
    {/if}
  {/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['diff', view, !wrap && 'nowrap', selecting && `sel-${selecting}`]} bind:this={root}
  style:--digits={digits} style:--sx="{wrap ? 0 : -scrollX}px"
  onwheel={(e) => { if (scroller && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); scroller.scrollLeft += e.deltaX; } }}
  onpointerdown={(e) => { selecting = ((e.target as Element).closest('[data-side]') as HTMLElement | null)?.dataset.side as Side ?? null; }}>
  <div class="body">
    {#each blocks as block, b (b)}
      {#if mounted[b] || mountAll}
        <div>
          {#each block as item, i}
            {#if item.kind === 'fold'}
              <button class="fold" onclick={() => (opened[item.from] = true)}>
                <Icon name="unfold" size={16} />{fill(t.showLines, { n: item.to.toLocaleString() })}
              </button>
            {:else}
              {const first = $derived(item.hunk >= 0 && result.hunks[item.hunk].rowFrom === item.index && !(view === 'unified' && item.row.t === 'ins' && result.rows[item.index].t === 'mod'))}
              <div class={['row', item.hunk >= 0 && item.hunk === current && 'active']} data-item={b * BLOCK + i}>
                {#if view === 'split'}
                  {@render code('a', item.row)}
                  <div class="merge">
                    {#if first}
                      <button title={t.toRight} aria-label={t.toRight} onclick={() => onmerge(item.hunk, 'a')}><Icon name="right" size={14} /></button>
                      <button title={t.toLeft} aria-label={t.toLeft} onclick={() => onmerge(item.hunk, 'b')}><Icon name="left" size={14} /></button>
                    {/if}
                  </div>
                  {@render code('b', item.row)}
                {:else}
                  {const side = $derived<Side>(item.row.b >= 0 ? 'b' : 'a')}
                  <div class="num {typeOf(item.row, side)}">{item.row.a >= 0 ? item.row.a + 1 : ''}</div>
                  <div class="num {typeOf(item.row, side)}">{item.row.b >= 0 ? item.row.b + 1 : ''}</div>
                  {@render code(side, item.row, false)}
                {/if}
              </div>
            {/if}
          {/each}
        </div>
      {:else}
        <div {@attach lazy(b)} style:height="{block.length * LINE_HEIGHT}px"></div>
      {/if}
    {/each}
  </div>
  {#if marks.length && items.length > 45}
    <div class="map" aria-hidden="true">
      {#each marks as m (m.hunk)}
        <button tabindex="-1" aria-label={t.next} class={[m.type, m.hunk === current && 'on']} style:top="{m.top}%" style:height="max(3px, {m.height}%)" onclick={() => onfocushunk(m.hunk)}></button>
      {/each}
    </div>
  {/if}
  {#if !wrap}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="hscroll" bind:this={scroller} tabindex="0" role="group" aria-label={t.wrap} onscroll={(e) => (scrollX = e.currentTarget.scrollLeft)}>
      <div style:width="calc({widest}ch + {view === 'split' ? '50% + var(--gutter) + 76px' : 'var(--gutter) * 2 + 60px'})"></div>
    </div>
  {/if}
</div>

<style>
  .diff { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; font: 13px/21px var(--mono); font-variant-ligatures: none; --gutter: calc(var(--digits) * 1ch + 20px); }
  .body { min-width: 0; padding-block: 6px; }
  .row { display: grid; min-height: 21px; }
  .split .row { grid-template-columns: var(--gutter) minmax(0, 1fr) 46px var(--gutter) minmax(0, 1fr); }
  .unified .row { grid-template-columns: var(--gutter) var(--gutter) minmax(0, 1fr); }
  .unified .active .num + .num { box-shadow: none; }
  .num { padding-right: 10px; text-align: right; color: var(--muted); user-select: none; font-variant-numeric: tabular-nums; }
  .code { position: relative; padding: 0 10px 0 24px; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 4; }
  .nowrap .code { white-space: pre; }
  .nowrap .clip { display: block; overflow: clip; }
  .nowrap .text { display: inline-block; transform: translateX(var(--sx)); }
  .sign { position: absolute; left: 8px; user-select: none; color: var(--muted); }
  .num.del, .code.del { background: var(--del-bg); }
  .num.ins, .code.ins { background: var(--ins-bg); }
  .num.del, .del > .sign { color: var(--del); }
  .num.ins, .ins > .sign { color: var(--ins); }
  .none { background: var(--hatch); }
  .del :global(.chg) { background: var(--del-mark); border-radius: 3px; }
  .ins :global(.chg) { background: var(--ins-mark); border-radius: 3px; }
  /* Syntax colours are hard to read on top of a mark. */
  .text :global(.chg) { color: var(--ink); }
  .code :global(.hit) { background: var(--hit); color: #17191c; border-radius: 2px; }
  .active .num { font-weight: 700; color: var(--ink); box-shadow: inset 3px 0 var(--brand); }
  .split .active .num ~ .num { box-shadow: none; }
  .moved { margin-left: 12px; padding: 1px 7px; border-radius: 5px; font: 500 12px/1.4 var(--sans); background: var(--bg); color: var(--ink); user-select: none; }
  .sel-a .code[data-side='b'], .sel-b .code[data-side='a'] { user-select: none; }
  .code input { width: 100%; margin: 0; padding: 0; font: inherit; color: var(--ink); background: var(--bg); border: 0; outline: 2px solid var(--brand); border-radius: 2px; }

  .merge { display: flex; align-items: start; justify-content: center; user-select: none; }
  .merge button { display: grid; place-items: center; width: 22px; height: 21px; padding: 0; border: 0; background: none; color: var(--muted); border-radius: 4px; cursor: pointer; }
  .merge button:hover { background: var(--brand); color: var(--bg); }

  .fold { display: flex; align-items: center; gap: 8px; width: 100%; margin: 6px 0; padding: 7px 16px; border: 0; background: var(--soft); color: var(--muted); font: 500 13px/1.4 var(--sans); cursor: pointer; text-align: left; }
  .fold:hover { color: var(--ink); }

  .map { position: sticky; top: 76px; width: 14px; height: calc(100vh - 100px); max-height: 100%; border-left: 1px solid var(--line); }
  .map button { position: absolute; left: 3px; right: 2px; padding: 0; border: 0; border-radius: 2px; background: var(--muted); cursor: pointer; }
  .map .del { background: var(--del); } .map .ins { background: var(--ins); }
  .map .on { outline: 2px solid var(--brand); }

  .hscroll { grid-column: 1 / -1; position: sticky; bottom: 0; overflow-x: auto; background: var(--bg); border-top: 1px solid var(--line); }
  .hscroll div { height: 1px; }
  .hscroll::-webkit-scrollbar { height: 12px; }
  .hscroll::-webkit-scrollbar-thumb { background: var(--line-strong); border: 3px solid var(--bg); border-radius: 6px; }

  @media (max-width: 700px) {
    .diff { font-size: 12px; --gutter: calc(var(--digits) * 1ch + 10px); }
    .num { padding-right: 5px; }
    .split .row { grid-template-columns: var(--gutter) minmax(0, 1fr) var(--gutter) minmax(0, 1fr); }
    .split .merge { display: none; }
    .code { padding: 0 4px 0 14px; } .sign { left: 3px; }
  }
  @media print { .map, .merge button, .hscroll { display: none; } .row { break-inside: avoid; min-height: 15px; } .diff { font-size: 10px; line-height: 15px; } }
</style>
