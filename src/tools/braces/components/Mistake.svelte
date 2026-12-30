<script lang="ts">
  import { fill, type Dict } from '../i18n';
  import { excerpt, placeOf, type JsonError } from '../lib/parse';

  let { t, text, error, title, onshow }: { t: Dict['error']; text: string; error: JsonError; title?: string; onshow?: () => void } = $props();

  const PYTHON: Record<string, string> = { True: 'true', False: 'false', None: 'null' };
  const place = $derived(placeOf(text, error.at));
  const near = $derived(excerpt(text, error.at));
  const found = $derived(error.found.length > 60 ? `${error.found.slice(0, 60)}…` : error.found);
  const message = $derived(fill(t.problems[error.problem], { found, fix: PYTHON[error.found] ?? '', line: error.open < 0 ? '' : placeOf(text, error.open).line }));
</script>

<div class="mistake" role="alert">
  {#if title}<h2>{title}</h2>{/if}
  <p class="where">{fill(t.place, { ...place })}</p>
  <p class="what">{message}</p>
  <pre aria-hidden="true">{#each near.lines as line}<span class="n">{line.number}</span>{line.text}{'\n'}{/each}<span class="n">{place.line}</span>{near.before}<mark>{near.mark.trim() ? near.mark : ' '}</mark>{near.after}</pre>
  {#if onshow}<button class="btn line" onclick={onshow}>{t.go}</button>{/if}
</div>

<style>
  .mistake { display: grid; justify-items: start; gap: 12px; padding: 24px; }
  h2 { font-size: 20px; }
  .where { color: light-dark(#b42318, #ff9d92); font-size: 15px; font-weight: 600; }
  .what { max-width: 60ch; font-size: 18px; line-height: 1.45; overflow-wrap: anywhere; }
  pre { width: 100%; margin: 0; padding: 14px 16px; overflow-x: auto; border-radius: 8px; background: var(--soft); font: 14px/1.7 var(--mono); font-variant-ligatures: none; tab-size: 4; }
  .n { display: inline-block; min-width: 3ch; margin-right: 2ch; color: var(--muted); text-align: right; user-select: none; }
  mark { border-radius: 3px; background: light-dark(#b42318, #ff9d92); color: var(--bg); }
</style>
