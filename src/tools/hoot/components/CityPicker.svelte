<script lang="ts">
  import type { Lang } from '@/site/i18n';
  import Icon from '@/ui/Icon.svelte';
  import type { Dict } from '../i18n';
  import { search, type Place } from '../lib/cities';

  let { t, lang, disabled, country, onpick }: { t: Dict['app']; lang: Lang; disabled: boolean; country: (code: string) => string; onpick: (place: Place) => void } = $props();

  let text = $state('');
  let open = $state(false);
  let active = $state(0);
  const found = $derived(open ? search(text, lang, country) : []);
  const showing = $derived(open && !!text.trim());

  function pick(place: Place) {
    onpick(place);
    text = '';
    open = false;
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') { open = false; return; }
    if (!showing || !found.length || e.isComposing) return;
    if (e.key === 'ArrowDown') active = (active + 1) % found.length;
    else if (e.key === 'ArrowUp') active = (active - 1 + found.length) % found.length;
    else if (e.key === 'Enter') pick(found[active]);
    else return;
    e.preventDefault();
  }
</script>

<div class="picker-box">
  <Icon name="search" />
  <input type="text" role="combobox" aria-label={t.add} placeholder={t.add} aria-expanded={showing} aria-controls="hoot-cities" aria-autocomplete="list"
    aria-activedescendant={showing && found.length ? `hoot-city-${active}` : undefined} autocomplete="off" spellcheck="false" {disabled}
    bind:value={text} oninput={() => { open = true; active = 0; }} onfocus={() => (open = true)} onblur={() => (open = false)} {onkeydown} />
  <div class="list" id="hoot-cities" role="listbox" aria-label={t.add} hidden={!showing}>
    {#each found as place, i (place.id)}
      <!-- The keyboard is handled in the text field, which keeps the focus. -->
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
      <div id="hoot-city-{i}" role="option" aria-selected={i === active} onpointerdown={(e) => e.preventDefault()} onclick={() => pick(place)}>
        {place.names[lang]}<span>{place.country ? country(place.country) : place.zone.split('/')[0]}</span>
      </div>
    {:else}<p role="status">{t.noCity}</p>{/each}
  </div>
</div>

<style>
  .picker-box { position: relative; flex: 1 1 240px; max-width: 380px; }
  .picker-box > :global(svg) { position: absolute; left: 12px; top: 50%; translate: 0 -50%; color: var(--muted); pointer-events: none; }
  input { width: 100%; min-height: 42px; padding: 8px 12px 8px 38px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: 400 16px/1.5 var(--sans); }
  input::placeholder { color: var(--muted); }
  .list { position: absolute; left: 0; top: calc(100% + 4px); z-index: 30; width: 100%; min-width: 260px; padding: 6px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--bg); box-shadow: var(--shadow); }
  [role='option'] { display: flex; justify-content: space-between; gap: 12px; padding: 9px 10px; border-radius: 6px; font-size: 16px; cursor: pointer; }
  [role='option']:hover, [aria-selected='true'] { background: var(--soft); }
  span { color: var(--muted); font-size: 14px; text-align: right; }
  p { padding: 9px 10px; color: var(--muted); font-size: 15px; }
</style>
