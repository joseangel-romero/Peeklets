<script lang="ts" module>
  export interface Picture { name: string; url: string; w: number; h: number }
</script>

<script lang="ts">
  import Icon from './Icon.svelte';

  /** Two pictures aligned at the top left, inside a `.canvas`, with a divider to drag. */
  let { a, b, label, position = $bindable(50) }: { a: Picture; b: Picture; label: string; position?: number } = $props();
  const width = $derived(Math.max(a.w, b.w));
</script>

<img src={a.url} alt={a.name} style:width="{(a.w / width) * 100}%" style:clip-path="inset(0 calc(100% - {(position * width) / a.w}%) 0 0)" />
<img src={b.url} alt={b.name} style:width="{(b.w / width) * 100}%" style:clip-path="inset(0 0 0 {(position * width) / b.w}%)" />
<input type="range" min="0" max="100" step="0.1" aria-label={label} bind:value={position} />
<div class="divider" style:left="{position}%"><span><Icon name="swap" size={16} /></span></div>

<style>
  .divider { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.45); pointer-events: none; }
  .divider span { position: absolute; top: 50%; left: 50%; display: grid; place-items: center; width: 38px; height: 38px; transform: translate(-50%, -50%); border-radius: 50%; background: #fff; color: #17191c; box-shadow: 0 1px 6px rgb(0 0 0 / 0.4); }
  input { position: absolute; inset: 0 -8px; width: calc(100% + 16px); height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; }
  input:focus-visible + .divider span { outline: 3px solid var(--ink); outline-offset: 2px; }
</style>
