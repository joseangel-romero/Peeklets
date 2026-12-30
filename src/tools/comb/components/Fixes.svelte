<script lang="ts">
  import type { Lang } from '@/site/i18n';
  import { fill, type Count, type Dict } from '../i18n';
  import { repairAccents } from '../lib/accents';
  import { findDate, TARGETS, type DateColumn, type Order, type Target } from '../lib/dates';
  import type { Repeated, Study } from '../lib/fix';
  import type { Column, Sheet } from '../lib/read';

  export type Kind = 'accents' | 'spaces' | 'empty' | 'blank' | 'uneven' | 'lost' | 'repeated' | `dates-${number}`;
  export interface DateChoice { order: Order | null; target: Target }
  let { t, lang, count, unnamed, sheet, study, repeated, by = $bindable(), choice, pending, onchoose, seeing, onsee, onfix }: {
    t: Dict['fixes']; lang: Lang; count: Count; unnamed: string; sheet: Sheet; study: Study; repeated: Repeated; by: number | null;
    choice: (column: DateColumn) => DateChoice; pending: (column: DateColumn) => number; onchoose: (id: number, choice: DateChoice) => void;
    seeing: Kind | null; onsee: (kind: Kind | null) => void; onfix: (kind: Kind) => void;
  } = $props();

  const short = (text: string) => { const clean = text.replace(/\s+/g, ' ').trim(); return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean; };
  const label = (column?: Column) => column?.name || fill(unnamed, { n: (column?.id ?? 0) + 1 });
  const single = $derived(sheet.columns.length === 1);
  const lines = $derived(sheet.reading.quotes.slice(0, 5).join(', ') + (sheet.reading.quotes.length > 5 ? '…' : ''));
  const clean = $derived(!study.accents.count && !study.spaces.count && !study.empty.length && !study.blank.length && !study.uneven.length && !study.lost.count && !sheet.reading.quotes.length && !single && !repeated.extra.size);

  const last = new Date().getFullYear() + 20;
  function readAs(text: string, order: Order) {
    const { a, b, year } = findDate(text)!;
    const [month, day] = order === 'dmy' ? [b, a] : [a, b];
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
  }
</script>

{#snippet card(title: string, text: string, kind?: Kind, action?: string, sees = true)}
  <li>
    <h3>{title}</h3>
    <p>{text}</p>
    {#if kind}
      <div class="do">
        {#if action}<button class="btn line" onclick={() => onfix(kind)} aria-label="{action}: {title}">{action}</button>{/if}
        {#if sees}<button class="btn" aria-pressed={seeing === kind} aria-label="{t.see}: {title}" onclick={() => onsee(seeing === kind ? null : kind)}>{t.see}</button>{/if}
      </div>
    {/if}
  </li>
{/snippet}

<ul aria-label={t.title}>
  {#if clean}<li><p class="clean">{t.clean}</p></li>{/if}
  {#if single}{@render card(t.single, t.singleText)}{/if}
  {#if sheet.reading.names > 1}{@render card(t.skipped, fill(t.skippedText, { rows: count(t.rows, sheet.reading.names - 1) }))}{/if}
  {#if sheet.reading.quotes.length}{@render card(t.quotes, fill(t.quotesText, { lines }))}{/if}
  {#if study.accents.count}{@render card(t.accents, fill(t.accentsText, { cells: count(t.cells, study.accents.count), before: short(study.accents.example), after: short(repairAccents(study.accents.example)) }), 'accents', t.repair, study.accents.rows.length > 0)}{/if}
  {#if study.lost.count}{@render card(t.lost, fill(t.lostText, { cells: count(t.cells, study.lost.count), before: short(study.lost.example) }), 'lost', undefined, study.lost.rows.length > 0)}{/if}
  {#if study.spaces.count}{@render card(t.spaces, fill(t.spacesText, { cells: count(t.cells, study.spaces.count) }), 'spaces', t.remove, study.spaces.rows.length > 0)}{/if}
  {#if study.empty.length}{@render card(t.empty, fill(t.emptyText, { rows: count(t.rows, study.empty.length) }), 'empty', t.remove)}{/if}
  {#if study.blank.length}{@render card(t.blank, fill(t.blankText, { columns: count(t.columns, study.blank.length) }), 'blank', t.remove, false)}{/if}
  {#if study.uneven.length}{@render card(t.uneven, fill(t.unevenText, { rows: count(t.rows, study.uneven.length) }), 'uneven')}{/if}
  {#if !single || repeated.extra.size}
    <li>
      <h3>{t.repeated}</h3>
      <label>{t.by}<select value={by ?? -1} onchange={(e) => (by = Number(e.currentTarget.value) < 0 ? null : Number(e.currentTarget.value))}>
        <option value={-1}>{t.whole}</option>
        {#each sheet.columns.filter(({ on }) => on) as column (column.id)}<option value={column.id}>{label(column)}</option>{/each}
      </select></label>
      <p>{repeated.extra.size ? fill(t.repeatedText, { rows: count(t.rows, repeated.extra.size) }) : t.noRepeated}</p>
      {#if repeated.extra.size}
        <div class="do">
          <button class="btn line" aria-label="{t.remove}: {t.repeated}" onclick={() => onfix('repeated')}>{t.remove}</button>
          <button class="btn" aria-label="{t.see}: {t.repeated}" aria-pressed={seeing === 'repeated'} onclick={() => onsee(seeing === 'repeated' ? null : 'repeated')}>{t.see}</button>
        </div>
      {/if}
    </li>
  {/if}
  {#each study.dates as column (column.id)}
    {const chosen = $derived(choice(column))}
    {const kind = $derived(`dates-${column.id}` as const)}
    {const title = $derived(fill(t.dates, { column: label(sheet.columns.find(({ id }) => id === column.id)) }))}
    {const doubt = $derived(column.either > 0 && !chosen.order)}
    {const left = $derived(pending(column))}
    <li>
      <h3>{title}</h3>
      <p>{fill(t.datesText, { cells: count(t.cells, column.dates), shapes: count(t.shapes, column.shapes) })}{#if column.others}{' '}{fill(t.others, { cells: count(t.cells, column.others) })}{/if}{#if column.short}{' '}{fill(t.twoDigits, { from: last - 99, to: last })}{/if}</p>
      {#if column.either}
        <fieldset>
          <legend>{fill(t.doubt, { date: column.example })}</legend>
          {#each ['dmy', 'mdy'] as const as order}
            <label class="radio"><input type="radio" name="comb-{column.id}" checked={chosen.order === order} onchange={() => onchoose(column.id, { ...chosen, order })} />{readAs(column.example, order)}</label>
          {/each}
        </fieldset>
      {/if}
      <label>{t.format}<select value={chosen.target} onchange={(e) => onchoose(column.id, { ...chosen, target: e.currentTarget.value as Target })}>{#each TARGETS as target}<option value={target}>{t.target[target]}</option>{/each}</select></label>
      {#if doubt}<p>{fill(t.order, { date: column.example })}</p>{:else if !left}<p>{t.unified}</p>{/if}
      {#if doubt || left}
        <div class="do">
          <button class="btn line" disabled={doubt} aria-label="{t.unify}: {title}" onclick={() => onfix(kind)}>{t.unify}</button>
          <button class="btn" aria-label="{t.see}: {title}" aria-pressed={seeing === kind} onclick={() => onsee(seeing === kind ? null : kind)}>{t.see}</button>
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 14px 18px; border-bottom: 1px solid var(--line); }
  h3 { overflow-wrap: anywhere; font-size: 16px; font-weight: 600; line-height: 1.3; letter-spacing: 0; }
  p { margin-top: 4px; color: var(--muted); font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
  .clean { margin: 0; color: var(--ink); font-size: 15px; }
  .do { display: flex; gap: 4px; margin-top: 10px; }
  label:not(.radio), fieldset { margin-top: 8px; font-size: 14px; }
  label:not(.radio) { display: flex; align-items: center; gap: 10px; white-space: nowrap; }
  select { flex: 1; min-width: 0; min-height: 36px; padding: 4px 8px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: 400 15px/1.3 var(--sans); }
  fieldset { display: flex; flex-wrap: wrap; gap: 2px 16px; margin-inline: 0; padding: 0; border: 0; }
  legend { float: left; margin-right: 4px; padding: 4px 0; font-weight: 600; }
  .radio { display: flex; align-items: center; gap: 7px; padding: 4px 0; cursor: pointer; }
  .radio input { width: 17px; height: 17px; margin: 0; accent-color: var(--brand); }
</style>
