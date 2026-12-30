<script lang="ts">
  import { fill, type Dict } from '../i18n';
  import type { Source } from '../lib/document';
  import type { Page } from '../lib/pages';
  import Thumb from './Thumb.svelte';

  let { t, pages, sources, selected, size, onselect, onmove, onstep, onturn, onremove }: {
    t: Dict['pages']; pages: Page[]; sources: ReadonlyMap<number, Source>; selected: ReadonlySet<number>; size: number;
    onselect: (ids: Set<number>) => void; onmove: (ids: Set<number>, to: number) => void; onstep: (ids: ReadonlySet<number>, by: -1 | 1) => void;
    onturn: (ids: ReadonlySet<number>, by: 90 | -90) => void; onremove: (ids: ReadonlySet<number>) => void;
  } = $props();

  let grid: HTMLElement;
  let box: HTMLElement;
  /** The page that the keyboard is on, and the one where a range starts. */
  let active = $state(0);
  let anchor = 0;
  const current = $derived(pages.some(({ id }) => id === active) ? active : pages[0]?.id);
  const several = $derived(sources.size > 1);

  function label(page: Page, at: number) {
    const from = fill(t.from, { n: page.index + 1, name: sources.get(page.file)!.name });
    return `${fill(t.page, { n: at + 1 })}, ${from}${page.turn ? `, ${fill(t.turned, { n: page.turn })}` : ''}`;
  }

  function choose(id: number, range: boolean) {
    const next = new Set(selected);
    const [from, to] = [pages.findIndex((page) => page.id === anchor), pages.findIndex((page) => page.id === id)];
    if (range && from >= 0) for (const page of pages.slice(Math.min(from, to), Math.max(from, to) + 1)) next.add(page.id);
    else if (next.has(id)) next.delete(id);
    else next.add(id);
    if (!range) anchor = id;
    active = id;
    onselect(next);
  }

  export function focus() { grid.querySelector<HTMLElement>(`[data-id="${current}"]`)?.focus(); }

  function onkeydown(e: KeyboardEvent) {
    const at = pages.findIndex(({ id }) => id === current);
    if (at < 0) return;
    const ids = selected.has(current) ? selected : new Set([current]);
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns, Home: -at, End: pages.length - 1 - at }[e.key];
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { onstep(ids, e.key === 'ArrowLeft' ? -1 : 1); requestAnimationFrame(focus); }
    else if (e.ctrlKey || e.metaKey) { if (e.key.toLowerCase() !== 'a') return; onselect(new Set(pages.map(({ id }) => id))); }
    else if (by !== undefined) {
      const next = pages[Math.max(0, Math.min(pages.length - 1, at + by))].id;
      if (e.shiftKey) { if (!selected.size) anchor = current; choose(next, true); } else active = next;
      requestAnimationFrame(focus);
    }
    else if (e.key === ' ' || e.key === 'Enter') choose(current, e.shiftKey);
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      const rest = pages.filter(({ id }) => !ids.has(id));
      active = (pages.slice(at).find(({ id }) => !ids.has(id)) ?? rest.at(-1))?.id ?? 0;
      onremove(ids);
      requestAnimationFrame(focus);
    }
    else if (e.key.toLowerCase() === 'r') onturn(ids, e.shiftKey ? -90 : 90);
    else if (e.key === 'Escape' && selected.size) onselect(new Set());
    else return;
    e.preventDefault();
  }

  // Dragging. A mouse drags at once; a finger has to hold first, because moving it scrolls the page.
  interface Drag { id: number; ids: Set<number>; startX: number; startY: number; x: number; y: number; on: boolean; touch: boolean; spots: { x: number; y: number; w: number; h: number }[] }
  let drag: Drag | null = null;
  let ghost = $state.raw<{ x: number; y: number; ids: ReadonlySet<number> } | null>(null);
  let mark = $state<{ x: number; y: number; h: number } | null>(null);
  let target = 0;
  let hold: ReturnType<typeof setTimeout>;
  let justDragged = false;

  function begin() {
    if (!drag) return;
    drag.on = true;
    drag.spots = [...grid.children].map((el) => { const li = el as HTMLElement; return { x: li.offsetLeft, y: li.offsetTop, w: li.offsetWidth, h: li.offsetHeight }; });
    aim();
    requestAnimationFrame(creep);
  }
  /** Finds the gap that is closest to the pointer. */
  function aim() {
    if (!drag) return;
    const origin = grid.getBoundingClientRect();
    const [x, y] = [drag.x - origin.left, drag.y - origin.top];
    let best = Infinity, near = 0;
    drag.spots.forEach((spot, i) => {
      const dx = Math.max(spot.x - x, 0, x - spot.x - spot.w), dy = Math.max(spot.y - y, 0, y - spot.y - spot.h);
      // The row matters more than the column.
      const distance = dx + dy * 50;
      if (distance < best) { best = distance; near = i; }
    });
    const spot = drag.spots[near];
    const after = x > spot.x + spot.w / 2;
    target = near + (after ? 1 : 0);
    mark = { x: after ? spot.x + spot.w + 3 : spot.x - 5, y: spot.y, h: spot.h };
    ghost = { x: drag.x, y: drag.y, ids: drag.ids };
  }
  /** Scrolls while the pointer is near an edge. */
  function creep() {
    if (!drag?.on) return;
    const inside = box.scrollHeight > box.clientHeight + 1;
    const { top, bottom } = inside ? box.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const by = drag.y < top + 60 ? -12 : drag.y > bottom - 60 ? 12 : 0;
    if (by) { (inside ? box : window).scrollBy({ top: by, behavior: 'instant' }); aim(); }
    requestAnimationFrame(creep);
  }
  function onpointerdown(e: PointerEvent) {
    const li = (e.target as Element).closest<HTMLElement>('[data-id]');
    justDragged = false;
    if (!li || e.button || !e.isPrimary) return;
    const id = Number(li.dataset.id);
    drag = { id, ids: selected.has(id) ? new Set(selected) : new Set([id]), startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== 'mouse', spots: [] };
    clearTimeout(hold);
    if (drag.touch) hold = setTimeout(begin, 350);
  }
  function onpointermove(e: PointerEvent) {
    if (!drag) return;
    [drag.x, drag.y] = [e.clientX, e.clientY];
    const far = Math.hypot(drag.x - drag.startX, drag.y - drag.startY);
    if (drag.on) aim();
    else if (!drag.touch && far > 5) begin();
    else if (drag.touch && far > 10) end(false);
  }
  function end(drop: boolean) {
    clearTimeout(hold);
    const moved = drag;
    drag = ghost = mark = null;
    if (!moved?.on) return;
    justDragged = true;
    if (drop) { active = moved.id; onmove(moved.ids, target); }
  }
  // Only a listener that is not passive can stop the page from scrolling under the finger.
  $effect(() => {
    const still = (e: TouchEvent) => { if (drag?.on) e.preventDefault(); };
    grid.addEventListener('touchmove', still, { passive: false });
    return () => grid.removeEventListener('touchmove', still);
  });
</script>

<svelte:window {onpointermove} onpointerup={() => end(true)} onpointercancel={() => end(false)} onblur={() => end(false)}
  onkeydowncapture={(e) => { if (e.key === 'Escape' && drag?.on) { e.preventDefault(); e.stopPropagation(); end(false); } }} />

<div class="pages" bind:this={box}>
  <ul bind:this={grid} role="listbox" aria-multiselectable="true" aria-label={t.label} aria-describedby="sheaf-keys" tabindex="-1" class={{ dragging: ghost }} style:--size="{size}px" {onkeydown} {onpointerdown}
    oncontextmenu={(e) => { if (drag?.touch) e.preventDefault(); }}>
    {#each pages as page, i (page.id)}
      <!-- The list handles the keyboard. -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li role="option" data-id={page.id} aria-selected={selected.has(page.id)} aria-label={label(page, i)} tabindex={page.id === current ? 0 : -1}
        class={{ away: ghost?.ids.has(page.id) }} onfocus={() => (active = page.id)} onclick={(e) => { if (!justDragged) choose(page.id, e.shiftKey); }}>
        <Thumb doc={sources.get(page.file)!.doc} index={page.index} turn={page.turn} {size} failed={t.failed} />
        <span class="tick" aria-hidden="true"></span>
        <b>{i + 1}</b>
        {#if several}<small title={sources.get(page.file)!.name}><span>{sources.get(page.file)!.name}</span>&nbsp;· {page.index + 1}</small>{/if}
      </li>
    {/each}
    {#if mark}<i class="mark" style:left="{mark.x}px" style:top="{mark.y}px" style:height="{mark.h}px"></i>{/if}
  </ul>
</div>
<p id="sheaf-keys" hidden>{t.keys}</p>
{#if ghost}<div class="ghost" style:left="{ghost.x}px" style:top="{ghost.y}px">{ghost.ids.size === 1 ? t.one : fill(t.many, { n: ghost.ids.size })}</div>{/if}

<style>
  .pages { flex: 1 1 0; min-height: 0; overflow-y: auto; background: var(--paper); }
  ul { position: relative; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, calc(var(--size) + 20px)), 1fr)); gap: 8px; margin: 0; padding: 14px; list-style: none; }
  ul:focus { outline: 0; }
  li { position: relative; display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 9px 9px 7px; border: 1px solid transparent; border-radius: 8px; cursor: pointer; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; content-visibility: auto; contain-intrinsic-size: auto calc(var(--size) + 60px); }
  li:hover { background: var(--soft); }
  li[aria-selected='true'] { border-color: var(--focus); background: color-mix(in srgb, var(--focus) 14%, var(--bg)); }
  .dragging, .dragging li { cursor: grabbing; } .dragging li:hover { background: none; }
  .away { opacity: 0.4; }
  li > :global(.thumb) { max-width: var(--size); pointer-events: none; }
  .tick { position: absolute; left: 10px; top: 10px; display: grid; place-items: center; width: 22px; height: 22px; border: 1.5px solid var(--line-strong); border-radius: 6px; background: var(--bg); opacity: 0; }
  li:is(:hover, :focus-visible, [aria-selected='true']) .tick { opacity: 1; }
  [aria-selected='true'] .tick { border-color: var(--focus); background: var(--focus); }
  [aria-selected='true'] .tick::after { content: ''; width: 11px; height: 6px; margin-top: -3px; border: solid #fff; border-width: 0 0 2px 2px; transform: rotate(-45deg); }
  b { margin-top: 6px; font-size: 14px; font-weight: 600; line-height: 1.4; font-variant-numeric: tabular-nums; }
  small { display: flex; max-width: 100%; color: var(--muted); font-size: 13px; line-height: 1.4; white-space: nowrap; }
  small span { overflow: hidden; text-overflow: ellipsis; }
  .mark { position: absolute; width: 3px; border-radius: 2px; background: var(--focus); pointer-events: none; }
  .ghost { position: fixed; z-index: 60; padding: 7px 12px; border-radius: 7px; background: var(--ink); color: var(--bg); font-size: 14px; font-weight: 600; pointer-events: none; transform: translate(14px, 14px); }
  @media (pointer: coarse) { .tick { opacity: 1; } }
  @media (max-width: 700px) { .pages { flex: none; overflow: visible; } ul { gap: 4px; padding: 8px; } }
</style>
