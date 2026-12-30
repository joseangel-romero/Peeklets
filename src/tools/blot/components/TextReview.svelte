<script lang="ts">
  import type { Dict } from '../i18n';
  import type { Finding } from '../lib/detect';

  let { t, text, findings, label, isHidden, ontoggle, onselect }: {
    t: Dict['review']; text: string; findings: Finding[]; label: (finding: Finding) => string; isHidden: (finding: Finding) => boolean;
    ontoggle: (finding: Finding) => void; onselect: (selection: string) => void;
  } = $props();

  /** The page would slow down with more. What is copied or downloaded always has everything. */
  const MOST = 200_000;
  let box: HTMLElement;

  type Piece = { start: number; end: number; finding?: Finding };
  const pieces = $derived.by(() => {
    const out: Piece[] = [];
    let at = 0;
    for (const finding of findings) {
      if (finding.start > MOST) break;
      if (finding.start > at) out.push({ start: at, end: finding.start });
      out.push({ start: finding.start, end: finding.end, finding });
      at = finding.end;
    }
    const end = Math.max(at, Math.min(text.length, MOST));
    if (end > at) out.push({ start: at, end });
    return out;
  });

  /** The place in the original text of one end of the selection. */
  function place(node: Node, offset: number, last: boolean): number | null {
    const el = (node.nodeType === Node.TEXT_NODE ? node.parentElement! : node as Element).closest<HTMLElement>('[data-start]');
    if (!el || !box.contains(el)) return null;
    if (el.dataset.end) return Number(last ? el.dataset.end : el.dataset.start);
    return Number(el.dataset.start) + (node.nodeType === Node.TEXT_NODE ? offset : 0);
  }
  function selection() {
    const chosen = getSelection();
    if (!chosen?.rangeCount || chosen.isCollapsed) { onselect(''); return; }
    const range = chosen.getRangeAt(0);
    const [from, to] = [place(range.startContainer, range.startOffset, false), place(range.endContainer, range.endOffset, true)];
    const part = from !== null && to !== null ? text.slice(from, to).trim() : '';
    onselect(part.length <= 300 ? part : '');
  }
</script>

<svelte:document onselectionchange={selection} />

<!-- It scrolls, so the keyboard has to reach it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="text" bind:this={box} role="region" aria-label={t.label} tabindex="0">{#each pieces as { start, end, finding } (start)}{#if finding}{const hidden = $derived(isHidden(finding))}<button
  class={['mark', hidden && 'hidden']} data-start={start} data-end={end} aria-pressed={hidden} title={hidden ? finding.text : t.kept} onclick={() => ontoggle(finding)}>{hidden ? label(finding) : finding.text}</button>{:else}<span data-start={start}>{text.slice(start, end)}</span>{/if}{/each}{#if text.length > MOST}<p>{t.cut}</p>{/if}</div>

<style>
  .text { flex: 1 1 0; min-width: 0; min-height: 0; overflow-y: auto; padding: 20px 24px 40px; font-size: 17px; line-height: 1.75; white-space: pre-wrap; overflow-wrap: anywhere; }
  .text:focus-visible { outline-offset: -2px; }
  .mark { display: inline; padding: 1px 6px; border: 1px dashed var(--line-strong); border-radius: 5px; background: none; color: inherit; font: inherit; line-height: 1.4; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; cursor: pointer; user-select: text; -webkit-user-select: text; }
  .hidden { border: 1px solid transparent; background: light-dark(#57447a, #cbb8ea); color: light-dark(#fff, #1c1529); font-size: 0.92em; font-weight: 550; }
  .mark:hover { box-shadow: 0 0 0 2px var(--focus); }
  p { margin-top: 20px; color: var(--muted); }
  @media (max-width: 900px) { .text { flex: none; max-height: none; padding: 16px; } }
</style>
