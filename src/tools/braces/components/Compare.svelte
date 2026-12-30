<script lang="ts">
  import { onMount } from 'svelte';
  import type { Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import { fill, type Dict } from '../i18n';
  import { compare, type Change } from '../lib/compare';
  import { NOTHING, read } from '../lib/document';
  import Mistake from './Mistake.svelte';
  import Source from './Source.svelte';

  let { t, source, error, lang }: { t: Dict['compare']; source: Dict['source']; error: Dict['error']; lang: Lang } = $props();

  const PAGE = 200;
  let a = $state('');
  let b = $state('');
  let docs = $state.raw({ a: NOTHING, b: NOTHING });
  let changes = $state.raw<Change[] | null>(null);
  let limit = $state(PAGE);
  let celebrating = $state(false);
  let ready = $state(false);
  let first: Source;
  let second: Source;

  const number = (n: number) => new Intl.NumberFormat(lang).format(n);
  const current = $derived(docs.a.text === a && docs.b.text === b);
  const mood = $derived<Mood>(docs.a.error || docs.b.error ? 'oops' : celebrating ? 'done' : 'idle');
  $effect(() => { setMood(mood); });

  let calm: ReturnType<typeof setTimeout>;
  $effect(() => {
    const [left, right] = [a, b];
    const timer = setTimeout(() => {
      docs = { a: left === docs.a.text ? docs.a : read(left), b: right === docs.b.text ? docs.b : read(right) };
      changes = docs.a.parsed && docs.b.parsed ? compare(docs.a.parsed.root, docs.b.parsed.root) : null;
      limit = PAGE;
      celebrating = !!changes;
      clearTimeout(calm);
      calm = setTimeout(() => (celebrating = false), 2400);
    }, left || right ? 200 : 0);
    return () => clearTimeout(timer);
  });

  function example() {
    a = '{\n  "name": "Blue mug",\n  "price": 12.50,\n  "colours": ["blue", "white"],\n  "stock": { "madrid": 4, "lima": 0 },\n  "sale": false\n}';
    b = '{\n  "sale": false,\n  "stock": { "lima": 7, "madrid": 4 },\n  "colours": ["blue", "green", "white"],\n  "price": 12.5,\n  "name": "Blue mug, large"\n}';
  }
  onMount(() => { ready = true; });
</script>

<div class="tool" data-mode={changes ? 'result' : 'edit'} data-ready={ready}>
  <div class="cols">
    <Source bind:this={first} t={source} label={source.first} bind:text={a} invalid={!!docs.a.error} />
    <Source bind:this={second} t={source} label={source.second} bind:text={b} invalid={!!docs.b.error} />
  </div>
  <div class="result">
    {#if docs.a.error}<Mistake t={error} title={t.errorFirst} text={docs.a.text} error={docs.a.error} onshow={current ? () => first.show(docs.a.error!.at) : undefined} />{/if}
    {#if docs.b.error}<Mistake t={error} title={t.errorSecond} text={docs.b.text} error={docs.b.error} onshow={current ? () => second.show(docs.b.error!.at) : undefined} />{/if}
    {#if changes}
      <p class={['summary', !changes.length && 'same']} role="status">{!changes.length ? t.same : changes.length === 1 ? t.one : fill(t.many, { n: number(changes.length) })}</p>
      {#if !changes.length && a !== b}<p class="hint">{t.sameHint}</p>{/if}
      <ul>
        {#each changes.slice(0, limit) as { type, path, before, after }}
          <li>
            <span class={['type', type]}>{t[type]}</span>
            <div>
              <b>{path || t.root}</b>
              {#if before !== undefined}<del aria-label={t.before}>{before}</del>{/if}
              {#if after !== undefined}<ins aria-label={t.after}>{after}</ins>{/if}
            </div>
          </li>
        {/each}
      </ul>
      {#if changes.length > limit}<button class="btn line more" onclick={() => (limit += PAGE)}>{fill(t.more, { n: number(Math.min(PAGE, changes.length - limit)) })}</button>{/if}
    {:else if !docs.a.error && !docs.b.error}<p class="wait">{t.waiting}</p>{/if}
  </div>
  <div class="foot">
    {#if a || b}
      <button class="btn" onclick={() => { a = b = ''; }}>{t.clear}</button>
      <button class="btn" onclick={() => { [a, b] = [b, a]; }}><Icon name="swap" />{t.swap}</button>
    {/if}
    <button class={['btn', a || b ? 'end' : 'primary']} onclick={example}>{t.example}<Icon name="right" /></button>
  </div>
</div>

<style>
  .cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); --box: 160px; border-bottom: 1px solid var(--line); }
  /* The texts have all the room until there are differences to show. */
  .tool .cols { flex: 1 0 auto; }
  .tool[data-mode='result'] .cols { flex: none; }
  .tool[data-mode='result'] .result { flex: 1 0 auto; }
  .cols > :global(* + *) { border-left: 1px solid var(--line); }
  .result { min-height: 120px; }
  .wait { padding: 46px 20px; color: var(--muted); text-align: center; }
  .summary { padding: 18px 20px 14px; font-size: 18px; font-weight: 600; } .same { color: var(--brand); }
  .hint { margin-top: -10px; padding: 0 20px 20px; color: var(--muted); font-size: 15px; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 16px; padding: 12px 20px; border-top: 1px solid var(--line); }
  li > div { display: grid; gap: 4px; justify-items: start; font: 14px/1.6 var(--mono); font-variant-ligatures: none; overflow-wrap: anywhere; }
  .type { justify-self: start; align-self: start; padding: 2px 9px; border-radius: 5px; background: var(--soft); font-size: 14px; font-weight: 500; }
  del, ins { max-width: 100%; padding: 1px 7px; border-radius: 4px; text-decoration: none; white-space: pre-wrap; }
  del, .type.removed { background: light-dark(#ffe3df, #45201f); } ins, .type.added { background: light-dark(#d8f5df, #143820); }
  .more { margin: 14px 20px; }
  .end { margin-left: auto; }
  @media (min-width: 701px) { .tool[data-mode='result'] .cols { --box: max(160px, calc(var(--tall) * 0.45 - 53px)); } }
  @media (max-width: 700px) {
    .cols { grid-template-columns: minmax(0, 1fr); --box: 167px; }
    .cols > :global(* + *) { border-left: 0; border-top: 1px solid var(--line); }
    li { grid-template-columns: minmax(0, 1fr); gap: 8px; padding-inline: 14px; }
    .end { margin: 0; }
  }
</style>
