<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon, { type IconName } from './Icon.svelte';

  let { label, icon, children, closeOnClick = false }:
    { label: string; icon: IconName; children: Snippet; closeOnClick?: boolean } = $props();

  let open = $state(false);
  let root: HTMLElement;
  let trigger: HTMLButtonElement;

  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) { open = false; trigger.focus(); }
  }
</script>

<!-- On the window, because Safari does not focus a button that is clicked. -->
<svelte:window {onkeydown} onpointerdown={(e) => { if (open && !root.contains(e.target as Node)) open = false; }} />

<div class="menu" bind:this={root}
  onfocusout={(e) => { if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) open = false; }}>
  <button class="btn" bind:this={trigger} aria-expanded={open} aria-label={label} onclick={() => (open = !open)}>
    <Icon name={icon} /><span class="wide">{label}</span><Icon name="chevron" size={14} />
  </button>
  {#if open}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="panel" onclick={(e) => { if (closeOnClick && (e.target as Element).closest('button')) { open = false; trigger.focus(); } }}>
      {@render children()}
    </div>
  {/if}
</div>

<style>
  .menu { position: relative; }
  .panel {
    position: absolute; right: 0; top: calc(100% + 6px); z-index: 30;
    width: max-content; min-width: 240px; max-width: min(320px, calc(100vw - 32px));
    max-height: min(70vh, 620px); overflow-y: auto; padding: 8px;
    background: var(--bg); border: 1px solid var(--line-strong); border-radius: 10px; box-shadow: var(--shadow);
  }
  .panel :global(.item) { display: block; width: 100%; padding: 9px 10px; border: 0; border-radius: 6px; background: none; color: var(--ink); font: inherit; text-align: left; cursor: pointer; }
  .panel :global(.item:hover) { background: var(--soft); }
  .panel :global(hr) { margin: 6px 0; border: 0; border-top: 1px solid var(--line); }
</style>
