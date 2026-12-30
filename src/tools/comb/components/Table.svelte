<script lang="ts">
  import { fill, type Dict } from '../i18n';
  import { shown } from '../lib/fix';
  import type { Sheet } from '../lib/read';

  export interface Look {
    /** Rows to show, in this order. */
    rows: number[];
    /** Rows that would be removed. */
    out?: Set<number>;
    /** What a cell would become, or the same text when it does not change. */
    change?: (cell: string, column: number) => string;
    /** Cells to point out. */
    mark?: (cell: string, column: number, row: number) => boolean;
  }
  let { t, sheet, look, label, lang }: { t: Dict['table']; sheet: Sheet; look: Look | null; label: string; lang: string } = $props();

  /** Only the rows in sight exist in the page. Browsers cannot draw anything much taller than this. */
  const HEIGHT = 36;
  const MOST_ROWS = 400_000;
  const MOST_COLUMNS = 100;
  const EXTRA = 8;

  let top = $state(0);
  let height = $state(600);
  let box: HTMLElement;

  const all = $derived(shown(sheet));
  const columns = $derived(all.slice(0, MOST_COLUMNS));
  const total = $derived(look ? look.rows.length : sheet.rows.length);
  const drawn = $derived(Math.min(total, MOST_ROWS));
  const from = $derived(Math.max(0, Math.min(Math.floor(top / HEIGHT) - EXTRA, drawn - 1)));
  const to = $derived(Math.min(drawn, Math.ceil((top + height) / HEIGHT) + EXTRA));
  const rows = $derived(Array.from({ length: Math.max(0, to - from) }, (_, i) => (look ? look.rows[from + i] : from + i)));
  const digits = $derived(String(sheet.rows.at(-1)?.line ?? 1).length);
  // Fixed from the first rows. If each screen had its own widths, columns would jump while scrolling.
  const widths = $derived(columns.map(({ id, name }) => {
    let most = name.length;
    for (const { cells } of sheet.rows.slice(0, 100)) most = Math.max(most, cells[id]?.length ?? 0);
    // Before a repair, a cell holds both the old value and the new one.
    if (look?.change) for (const index of look.rows.slice(0, 100)) {
      const cell = sheet.rows[index].cells[id] ?? '';
      const next = look.change(cell, id);
      if (next !== cell) most = Math.max(most, cell.length + next.length + 1);
    }
    return Math.max(96, Math.min(look?.change ? 480 : 320, most * 8.4 + 34));
  }));

  $effect(() => { void look; box.scrollTop = 0; });

  const LONG = 200;
  const text = (cell: string) => (cell.length > LONG ? `${cell.slice(0, LONG)}…` : cell).replace(/\r\n?|\n/g, ' ⏎ ');
</script>

{#if all.length > MOST_COLUMNS}<p>{fill(t.wide, { n: MOST_COLUMNS })}</p>{/if}
{#if total > MOST_ROWS}<p>{fill(t.long, { n: MOST_ROWS.toLocaleString(lang) })}</p>{/if}
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="scroll" bind:this={box} bind:clientHeight={height} onscroll={() => (top = box.scrollTop)} tabindex="0" role="region" aria-label={label}>
  <table aria-rowcount={total + 1} style:width="{widths.reduce((sum, w) => sum + w, digits * 9 + 30)}px">
    <colgroup><col style:width="{digits * 9 + 30}px" />{#each widths as width}<col style:width="{width}px" />{/each}</colgroup>
    <thead><tr aria-rowindex="1"><th class="line" title={t.line}><span>{t.line}</span></th>{#each columns as { id, name } (id)}<th class={{ unnamed: !name }} title={name}>{name || fill(t.unnamed, { n: id + 1 })}</th>{/each}</tr></thead>
    <tbody>
      {#if from}<tr class="gap" aria-hidden="true"><td style:height="{from * HEIGHT}px"></td></tr>{/if}
      {#each rows as index, i}
        {const row = $derived(sheet.rows[index])}
        <tr aria-rowindex={from + i + 2} class={{ out: look?.out?.has(index) }}>
          <td class="line">{row.line}</td>
          {#each columns as { id } (id)}
            {const cell = $derived(row.cells[id] ?? '')}
            {const next = $derived(look?.change?.(cell, id) ?? cell)}
            <td title={cell.length > 30 ? cell.slice(0, 1000) : undefined} class={{ mark: next !== cell || look?.mark?.(cell, id, index) }}>
              {#if next !== cell && next.trim() !== cell.trim()}<del>{text(cell)}</del> <ins>{text(next)}</ins>{:else}<span>{text(cell)}</span>{/if}
            </td>
          {/each}
        </tr>
      {/each}
      {#if to < drawn}<tr class="gap" aria-hidden="true"><td style:height="{(drawn - to) * HEIGHT}px"></td></tr>{/if}
    </tbody>
  </table>
  {#if !total}<p class="none">{t.noRows}</p>{/if}
</div>

<style>
  p { padding: 9px 20px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 14px; }
  .none { border: 0; }
  .scroll { flex: 1; min-height: 0; overflow: auto; overflow-anchor: none; }
  .scroll:focus-visible { outline-offset: -2px; }
  table { table-layout: fixed; border-collapse: separate; border-spacing: 0; font-size: 14px; line-height: 20px; }
  th, td { height: 36px; padding: 0 12px; border: solid var(--line); border-width: 0 1px 1px 0; overflow: hidden; text-align: left; text-overflow: ellipsis; white-space: pre; }
  th { position: sticky; top: 0; z-index: 1; background: var(--soft); font-weight: 600; }
  .unnamed { color: var(--muted); font-weight: 400; }
  .line { color: var(--muted); font-size: 13px; font-weight: 400; text-align: right; }
  th.line span { display: block; width: 1px; height: 1px; overflow: hidden; }
  .gap td { height: auto; padding: 0; border: 0; }
  .out td { background: light-dark(#ffecea, #361a1b); text-decoration: line-through; } .out .line { text-decoration: none; }
  .mark { background: light-dark(#fff4dc, #33270f); }
  /* Spaces at the ends are seen. */
  .mark span { background: light-dark(#ffdf94, #6b5113); }
  del { color: var(--muted); } ins { font-weight: 600; text-decoration: none; }
</style>
