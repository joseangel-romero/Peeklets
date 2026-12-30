<script lang="ts">
  import { fill, type Count, type Dict } from '../i18n';
  import { ENCODINGS, SEPARATORS, type Options, type Reading, type Separator } from '../lib/read';

  export interface Saving { separator: Separator | 'same'; mark: boolean; protect: boolean }
  let { t, count, reading, formulas, saving = $bindable(), onread }:
    { t: Dict['file']; count: Count; reading: Reading; formulas: number; saving: Saving; onread: (options: Options) => void } = $props();

  const names = $derived<Record<Separator, string>>({ ',': t.comma, ';': t.semicolon, '\t': t.tab, '|': t.bar });
  const now = $derived<Options>({ encoding: reading.encoding ?? undefined, separator: reading.separator, names: reading.names });
</script>

<section>
  <h3>{t.opening}</h3>
  <p>{t.openingHint}</p>
  {#if reading.encoding}
    <label>{t.encoding}<select value={reading.encoding} onchange={(e) => onread({ ...now, encoding: e.currentTarget.value as Options['encoding'], names: undefined })}>{#each ENCODINGS as id}<option value={id}>{t.encodings[id]}</option>{/each}</select></label>
  {/if}
  <!-- With another separator, the names may be in another row. -->
  <label>{t.separator}<select value={reading.separator} onchange={(e) => onread({ ...now, separator: e.currentTarget.value as Separator, names: undefined })}>{#each SEPARATORS as id}<option value={id}>{names[id]}</option>{/each}</select></label>
  <label>{t.names}<select value={reading.names} onchange={(e) => onread({ ...now, names: Number(e.currentTarget.value) })}>
    <option value={0}>{t.noNames}</option>
    {#each { length: Math.max(reading.top.length, reading.names) } as _, i}<option value={i + 1}>{fill(t.row, { n: i + 1, text: reading.top[i] ?? '' })}</option>{/each}
  </select></label>
</section>
<section>
  <h3>{t.saving}</h3>
  <label>{t.separator}<select bind:value={saving.separator}><option value="same">{t.same}</option>{#each SEPARATORS as id}<option value={id}>{names[id]}</option>{/each}</select></label>
  <label class="check"><input type="checkbox" bind:checked={saving.mark} aria-describedby="comb-mark" />{t.mark}</label>
  <p id="comb-mark" class="under">{t.markHint}</p>
  <label class="check"><input type="checkbox" bind:checked={saving.protect} aria-describedby="comb-protect" />{t.protect}</label>
  <p id="comb-protect" class="under">{formulas ? (saving.protect ? count(t.protectHint, formulas) : '') : t.protectNone}</p>
</section>

<style>
  section { padding: 16px 18px; border-bottom: 1px solid var(--line); font-size: 15px; }
  h3 { font-size: 16px; font-weight: 600; letter-spacing: 0; }
  p { margin: 5px 0 6px; color: var(--muted); font-size: 14px; }
  .under { margin: -2px 0 6px 26px; }
  label:not(.check) { display: block; margin-top: 10px; font-size: 14px; }
  .check { margin-top: 8px; }
  select { display: block; width: 100%; min-height: 38px; margin-top: 4px; padding: 4px 8px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: 400 15px/1.3 var(--sans); }
</style>
