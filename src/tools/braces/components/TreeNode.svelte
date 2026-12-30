<script lang="ts">
  import { untrack } from 'svelte';
  import { fill, type Dict } from '../i18n';
  import { textOf, type Json } from '../lib/parse';
  import { isPlain } from '../lib/write';
  import TreeNode from './TreeNode.svelte';

  let { t, value, name, depth, openTo, number }:
    { t: Dict['tidy']; value: Json; name?: string | number; depth: number; openTo: number; number: (n: number) => string } = $props();

  /** Large lists appear little by little. */
  const PAGE = 100;
  let open = $state(untrack(() => depth < openTo));
  let limit = $state(PAGE);
</script>

{#snippet label()}{#if name !== undefined}<span class={typeof name === 'number' ? 'index' : 'key'}>{name}</span><span class="colon">{': '}</span>{/if}{/snippet}

<li>
  {#if isPlain(value)}
    <span class="leaf">{@render label()}<span class={['value', value.kind]}>{value.kind === 'string' ? textOf(value.raw) || '""' : value.raw}</span></span>
  {:else if !value.items.length}
    <span class="leaf">{@render label()}<span class="count">{value.kind === 'object' ? '{ }' : '[ ]'}</span></span>
  {:else}
    <button aria-expanded={open} onclick={() => (open = !open)}>
      {@render label()}<span class="count">{value.kind === 'object' ? '{ }' : '[ ]'} {value.items.length === 1 ? t.item : fill(t.items, { n: number(value.items.length) })}</span>
    </button>
    {#if open}
      <ul>
        {#each { length: Math.min(limit, value.items.length) }, i}
          <TreeNode {t} {number} value={value.items[i]} name={value.kind === 'object' ? textOf(value.keys[i]) : i} depth={depth + 1} {openTo} />
        {/each}
        {#if limit < value.items.length}
          <li><button class="more" onclick={() => (limit += PAGE * 5)}>{fill(t.more, { n: number(Math.min(PAGE * 5, value.items.length - limit)) })}</button></li>
        {/if}
      </ul>
    {/if}
  {/if}
</li>

<style>
  li { list-style: none; }
  ul { margin: 0 0 0 9px; padding: 0 0 0 14px; border-left: 1px solid var(--line); }
  .leaf, button { display: block; padding: 2px 6px 2px 20px; overflow-wrap: anywhere; white-space: pre-wrap; }
  button { position: relative; max-width: 100%; border: 0; border-radius: 5px; background: none; color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
  button:hover { background: var(--soft); }
  button[aria-expanded]::before { content: ''; position: absolute; left: 6px; top: 0.62em; border: 4.5px solid transparent; border-left: 6px solid var(--muted); }
  button[aria-expanded='true']::before { left: 3px; top: 0.85em; rotate: 90deg; transform-origin: 50% 50%; translate: 2px -3px; }
  .key { font-weight: 600; } .index, .colon, .count { color: var(--muted); }
  .more { color: var(--muted); text-decoration: underline; }
  .string { color: light-dark(#0a6b46, #7ee2b0); } .number { color: light-dark(#0b57b7, #8ec5ff); } .boolean, .null { color: light-dark(#8a3aa8, #dda6f5); }
  @media (pointer: coarse) { .leaf, button { padding-block: 7px; } button[aria-expanded]::before { margin-top: 5px; } }
</style>
