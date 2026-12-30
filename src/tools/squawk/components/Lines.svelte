<script lang="ts">
  import { tick } from 'svelte';
  import { fill, type Dict } from '../i18n';
  import { clock, cut, join, type Line } from '../lib/lines';

  let { t, lines, now, locked, onplay, onwrite, onchange }: {
    t: Dict['lines']; lines: Line[];
    /** Second that is playing, or `null`. */
    now: number | null; locked: boolean; onplay: (from: number) => void;
    /** Text being written. `onchange` is called when a change is complete. */
    onwrite: (lines: Line[]) => void; onchange: (before: Line[], after: Line[]) => void;
  } = $props();

  let list: HTMLElement;
  let before: Line[] | null = null;
  let nextId = -1;
  const current = $derived(now === null ? undefined : lines.findLast(({ start }) => start <= now + 0.01)?.id);

  function commit() {
    if (before && before !== lines) onchange(before, lines);
    before = null;
  }
  async function structure(next: Line[], focus: number, caret: number) {
    if (next === lines) return;
    commit();
    onchange(lines, next);
    await tick();
    const area = list.querySelector<HTMLTextAreaElement>(`[data-id="${focus}"] textarea`);
    area?.focus();
    area?.setSelectionRange(caret, caret);
  }
  function onkeydown(e: KeyboardEvent & { currentTarget: HTMLTextAreaElement }, line: Line) {
    const { selectionStart: at, selectionEnd: to } = e.currentTarget;
    if (locked || e.isComposing) return;
    const i = lines.findIndex(({ id }) => id === line.id);
    if (e.key === 'Enter') { e.preventDefault(); if (at > 0 && at < line.text.length) { const id = nextId--; structure(cut(lines, line.id, at, id), id, 0); } }
    else if (e.key === 'Backspace' && at === 0 && to === 0 && i > 0) { e.preventDefault(); const { id, text } = lines[i - 1]; structure(join(lines, line.id), id, text.trim().length); }
    else if ((e.key === 'ArrowUp' && at === 0 && i > 0) || (e.key === 'ArrowDown' && at === line.text.length && i < lines.length - 1)) {
      e.preventDefault();
      list.querySelector<HTMLElement>(`[data-id="${lines[i + (e.key === 'ArrowUp' ? -1 : 1)].id}"] textarea`)?.focus();
    }
  }
</script>

<p id="squawk-keys" hidden>{t.keys}</p>
<ol bind:this={list} aria-label={t.label}>
  {#each lines as line (line.id)}
    {const time = $derived(clock(line.start))}
    <li data-id={line.id} class={{ on: line.id === current }}>
      <button class="btn" aria-label={fill(t.play, { time })} title={fill(t.play, { time })} onclick={() => onplay(line.start)}>{time}</button>
      <!-- The copy of the text behind the box gives it its height. -->
      <div class="grow" data-text={`${line.text} `}>
        <textarea rows="1" value={line.text} readonly={locked} aria-label={fill(t.line, { time })} aria-describedby="squawk-keys"
          onfocus={() => (before = lines)} onblur={commit} onkeydown={(e) => onkeydown(e, line)}
          oninput={(e) => { const text = e.currentTarget.value.replace(/\s*\n\s*/g, ' '); onwrite(lines.map((other) => (other.id === line.id ? { ...other, text } : other))); }}></textarea>
      </div>
    </li>
  {/each}
</ol>

<style>
  ol { margin: 0; padding: 12px 14px 24px; list-style: none; }
  li { display: grid; grid-template-columns: 72px minmax(0, 1fr); align-items: start; border-radius: 8px; content-visibility: auto; contain-intrinsic-size: auto 44px; }
  li:hover { background: var(--soft); } .on, .on:hover { background: color-mix(in srgb, var(--tool) 16%, var(--bg)); }
  .btn { min-height: 40px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .grow { display: grid; }
  .grow::after { content: attr(data-text); visibility: hidden; }
  .grow::after, textarea { grid-area: 1 / 1; min-width: 0; margin: 0; padding: 6px 10px; border: 0; font: 17px/1.65 var(--sans); white-space: pre-wrap; overflow-wrap: anywhere; }
  textarea { width: 100%; border-radius: 6px; outline: 0; background: none; color: var(--ink); resize: none; overflow: hidden; }
  textarea:focus-visible { box-shadow: 0 0 0 2px var(--focus); background: var(--bg); }
  @media (max-width: 700px) { ol { padding: 8px 6px 16px; } li { grid-template-columns: 60px minmax(0, 1fr); } .btn { padding: 0; } }
</style>
