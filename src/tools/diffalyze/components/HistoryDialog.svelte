<script lang="ts">
  import type { Dict } from '../i18n';
  import { clearHistory, deleteHistory, listHistory, type HistoryEntry } from '../lib/history';
  import Icon from '@/ui/Icon.svelte';

  let { t, lang, keep = $bindable(), onpick }:
    { t: Dict['app']; lang: string; keep: boolean; onpick: (entry: HistoryEntry) => void } = $props();

  let dialog: HTMLDialogElement;
  let entries = $state.raw<HistoryEntry[]>([]);

  const refresh = async () => { entries = await listHistory().catch(() => []); };
  export function show() { refresh(); dialog.showModal(); }

  const when = (id: number) => new Date(id).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' });
  const title = (e: HistoryEntry) =>
    e.nameA || e.nameB
      ? [...new Set([e.nameA, e.nameB].filter(Boolean))].join(' → ')
      : (e.changedText || e.originalText).trim().slice(0, 90) || t.untitled;
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} aria-labelledby="history-title" onclick={(e) => { if (e.target === dialog) dialog.close(); }}>
  <div class="inner">
    <header><h2 id="history-title">{t.history}</h2><button class="btn icon" aria-label={t.close} onclick={() => dialog.close()}><Icon name="x" /></button></header>
    <label class="check"><input type="checkbox" bind:checked={keep} />{t.historyKeep}</label>
    {#if entries.length}
      <ul>
        {#each entries as e (e.id)}
          <li>
            <button class="pick" onclick={() => { dialog.close(); onpick(e); }}>
              <span class="title">{title(e)}</span>
              <span class="meta">{when(e.id)} <span class="ins">+{e.stats.added + e.stats.modified}</span> <span class="del">−{e.stats.removed + e.stats.modified}</span></span>
            </button>
            <button class="btn icon" aria-label="{t.historyDelete}: {title(e)}" onclick={async () => { await deleteHistory(e.id); refresh(); }}><Icon name="trash" /></button>
          </li>
        {/each}
      </ul>
      <button class="btn line" onclick={async () => { await clearHistory(); refresh(); }}>{t.historyClear}</button>
    {:else}
      <p>{t.historyEmpty}</p>
    {/if}
  </div>
</dialog>

<style>
  dialog { margin: 0 0 0 auto; width: min(420px, 100vw); height: 100dvh; max-height: none; max-width: none; padding: 0; border: 0; border-left: 1px solid var(--line-strong); background: var(--bg); color: var(--ink); }
  dialog::backdrop { background: rgb(0 0 0 / 0.35); }
  .inner { min-height: 100%; padding: 20px; }
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  h2 { margin: 0; font-size: 22px; }
  p { color: var(--muted); }
  ul { list-style: none; margin: 16px 0; padding: 0; border-top: 1px solid var(--line); }
  li { display: flex; align-items: center; border-bottom: 1px solid var(--line); }
  .pick { flex: 1; min-width: 0; padding: 12px 8px 12px 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .pick:hover .title { text-decoration: underline; }
  .title { display: block; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { font-size: 14px; color: var(--muted); }
  .ins { color: var(--ins); } .del { color: var(--del); }
</style>
