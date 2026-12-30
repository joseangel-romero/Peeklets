<script lang="ts">
  import { FileError, isLarge, readFileAsText } from '@/lib/files';
  import Icon from '@/ui/Icon.svelte';
  import { fill, type Dict } from '../i18n';
  import { placeOf } from '../lib/parse';

  let { t, label, text = $bindable(), invalid }: { t: Dict['source']; label: string; text: string; invalid: boolean } = $props();

  let area = $state<HTMLTextAreaElement>();
  let over = $state(false);
  let problem = $state('');
  const large = $derived(isLarge(text));
  const id = $props.id();

  export async function open(file: File | null | undefined) {
    if (!file) return;
    problem = '';
    try { ({ text } = await readFileAsText(file)); } catch (e) {
      problem = fill(e instanceof FileError && e.problem === 'tooLarge' ? t.tooLarge : t.unreadable, { name: file.name });
    }
  }
  /** Selects the character of a mistake and brings it into view. */
  export function show(at: number) {
    if (!area) return;
    const { line, column } = placeOf(text, at);
    area.focus();
    area.setSelectionRange(at, Math.min(at + 1, text.length));
    const height = parseFloat(getComputedStyle(area).lineHeight);
    area.scrollTop = Math.max(0, (line - 4) * height);
    area.scrollLeft = column > 40 ? (column - 20) * height * 0.35 : 0;
  }

  function paste(e: ClipboardEvent) {
    const file = e.clipboardData?.files[0];
    if (file) { e.preventDefault(); open(file); return; }
    const pasted = e.clipboardData?.getData('text/plain') ?? '';
    if (!area || !isLarge(pasted)) return;
    e.preventDefault();
    text = text.slice(0, area.selectionStart) + pasted + text.slice(area.selectionEnd);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['source', over && 'over']}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); over = true; } }}
  ondragleave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) over = false; }}
  ondrop={(e) => { over = false; if (e.dataTransfer?.files.length) { e.preventDefault(); open(e.dataTransfer.files[0]); } }}>
  <div class="head">
    <label for={id}>{label}</label>
    {#if text}<button class="btn" onclick={() => { text = ''; problem = ''; area?.focus(); }}>{t.clear}</button>{/if}
    <label class="btn line picker">{t.open}
      <input type="file" accept=".json,.geojson,.webmanifest,.har,.ipynb,.txt,application/json,text/plain" onchange={(e) => { open(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
    </label>
  </div>
  {#if problem}<p class="alert" role="alert">{problem}</p>{/if}
  {#if large}
    <p class="note">{t.preview}</p>
    <pre class="body">{text.slice(0, 20_000)}</pre>
  {:else}
    <div class="body">
      <textarea {id} bind:this={area} bind:value={text} onpaste={paste} wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" aria-invalid={invalid}></textarea>
      {#if !text}<div class="hint"><span class="tile"><Icon name="file" size={24} /></span><p>{t.hint}</p></div>{/if}
    </div>
  {/if}
</div>

<style>
  .source { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
  .over { outline: 3px dashed var(--focus); outline-offset: -4px; }
  .head { display: flex; align-items: center; gap: 4px; min-height: 53px; padding: 8px 10px 8px 20px; border-bottom: 1px solid var(--line); }
  .head label:first-child { margin-right: auto; font-size: 15px; font-weight: 600; }
  .body { position: relative; display: flex; flex-direction: column; flex: 1 0 auto; margin: 0; }
  /* Dragging its corner sets the height; growing fills the row when the other side is taller. */
  textarea, pre { flex: 1 0 auto; width: 100%; height: var(--box); min-height: 120px; resize: vertical; padding: 14px 20px; overflow: auto; font: 14px/1.7 var(--mono); font-variant-ligatures: none; tab-size: 4; }
  textarea { display: block; border: 0; outline: 0; background: transparent; color: var(--ink); caret-color: var(--brand); white-space: pre; }
  .source:has(textarea:focus-visible) { box-shadow: inset 0 0 0 2px var(--focus); border-radius: 4px; }
  textarea::selection { background: light-dark(#ffb4a8, #8c2f26); }
  .hint { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; pointer-events: none; }
  .hint p { color: var(--muted); font-size: 17px; }
  .hint .tile { background: color-mix(in srgb, var(--tool) 16%, var(--bg)); color: light-dark(#0b7f6e, #6fe0cd); }
  .note { padding: 10px 20px; border-bottom: 1px solid var(--line); color: var(--muted); font-size: 14px; }
  @media (max-width: 700px) { textarea { font-size: 16px; } .head { padding-left: 14px; } textarea, pre { padding-inline: 14px; } }
</style>
