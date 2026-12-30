<script lang="ts">
  import { tick } from 'svelte';
  import Icon from '@/ui/Icon.svelte';
  import { fill, type Dict } from '../i18n';
  import { moveColumn } from '../lib/fix';
  import type { Column } from '../lib/read';

  let { t, unnamed, columns, onchange }: { t: Dict['columns']; unnamed: string; columns: Column[]; onchange: (columns: Column[]) => void } = $props();

  let list: HTMLElement;
  const label = ({ id, name }: Column) => name || fill(unnamed, { n: id + 1 });
  const edit = (id: number, change: Partial<Column>) => onchange(columns.map((column) => (column.id === id ? { ...column, ...change } : column)));
  const setAll = (on: boolean) => onchange(columns.map((column) => ({ ...column, on })));

  async function move(id: number, by: -1 | 1) {
    onchange(moveColumn(columns, id, by));
    await tick();
    // The column has moved, and the keyboard goes with it.
    const buttons = [...list.querySelectorAll<HTMLButtonElement>(`[data-id="${id}"] button`)];
    const wanted = buttons[by < 0 ? 0 : 1];
    (wanted?.disabled ? buttons.find((button) => !button.disabled) : wanted)?.focus();
  }
</script>

<p>{t.hint}</p>
<div class="all"><button class="btn" onclick={() => setAll(true)}>{t.all}</button><button class="btn" onclick={() => setAll(false)}>{t.none}</button></div>
<ul bind:this={list}>
  {#each columns as column, i (column.id)}
    <li data-id={column.id} class={{ off: !column.on }}>
      <input type="checkbox" checked={column.on} aria-label={fill(t.keep, { name: label(column) })} onchange={(e) => edit(column.id, { on: e.currentTarget.checked })} />
      <input type="text" value={column.name} placeholder={fill(unnamed, { n: column.id + 1 })} aria-label={fill(t.name, { n: i + 1 })} autocomplete="off" spellcheck="false"
        onchange={(e) => edit(column.id, { name: e.currentTarget.value.trim() })} onkeydown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      <button class="btn icon" disabled={!i} aria-label={fill(t.up, { name: label(column) })} title={fill(t.up, { name: label(column) })} onclick={() => move(column.id, -1)}><Icon name="up" size={16} /></button>
      <button class="btn icon" disabled={i === columns.length - 1} aria-label={fill(t.down, { name: label(column) })} title={fill(t.down, { name: label(column) })} onclick={() => move(column.id, 1)}><Icon name="down" size={16} /></button>
    </li>
  {/each}
</ul>

<style>
  p { padding: 14px 18px 2px; color: var(--muted); font-size: 14px; }
  .all { padding: 0 6px 6px; }
  ul { margin: 0; padding: 0; border-top: 1px solid var(--line); list-style: none; }
  li { display: flex; align-items: center; gap: 2px; padding: 5px 8px 5px 18px; border-bottom: 1px solid var(--line); }
  input[type='checkbox'] { flex: none; width: 17px; height: 17px; margin: 0 10px 0 0; accent-color: var(--brand); }
  input[type='text'] { flex: 1; min-width: 0; min-height: 36px; padding: 0 8px; border: 1px solid transparent; border-radius: 6px; background: none; color: var(--ink); font: inherit; font-size: 15px; text-overflow: ellipsis; }
  input[type='text']:is(:hover, :focus) { border-color: var(--line-strong); background: var(--bg); }
  .off input[type='text'] { color: var(--muted); text-decoration: line-through; }
  @media (max-width: 700px) { input[type='text'] { font-size: 16px; border-color: var(--line); } }
</style>
