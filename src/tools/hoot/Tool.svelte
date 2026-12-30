<script lang="ts">
  import { onMount } from 'svelte';
  import { download } from '@/lib/files';
  import type { Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import CityPicker from './components/CityPicker.svelte';
  import { fill, type Dict } from './i18n';
  import { toCalendar } from './lib/calendar';
  import { findPlace, localPlace, type Place } from './lib/cities';
  import { best, rate, stateAt, type State, type Work } from './lib/plan';
  import { decodeMeeting, decodeWork, encodeMeeting, LENGTHS, MAX_PLACES, MAX_TITLE } from './lib/share';
  import { addDays, dayOf, hours, isDate, MINUTE, moment, offset, slots, STEP, wall } from './lib/time';

  let { t, lang }: { t: Dict['app']; lang: Lang } = $props();

  const SETTINGS = 'peeklets:hoot:settings';
  const WORK: Work = { from: 9, to: 18 };

  let places = $state.raw<Place[]>([]);
  let date = $state('');
  /** The time that the user chose. Until then, the most reasonable one is shown. */
  let chosen = $state<number | null>(null);
  let length = $state(60);
  let work = $state.raw<Work>({ ...WORK });
  let title = $state('');
  let badLink = $state(false);
  /** The example or a meeting received in a link does not replace the cities of this browser. */
  let borrowed = $state(false);
  let dragging = $state(false);
  let notice = $state('');
  let ready = $state(false);
  let locale = $state<string>('en');

  const comparing = $derived(places.length > 1);
  const day = $derived(places.length ? dayOf(places[0].zone, date) : null);
  const total = $derived(day ? day[1] - day[0] : 1);
  const plan = $derived(places.length ? best(places, date, length, work) : null);
  const start = $derived(chosen ?? plan?.start ?? 0);
  const rows = $derived(day ? places.map((place) => ({ place, state: rate(place, start, length, work), cells: hours(place.zone, ...day) })) : []);
  const isBest = $derived(!!plan && plan.start === start);
  const me = $derived(ready ? localPlace() : null);
  const mineIsShown = $derived(!me || places.some(({ zone }) => offset(zone, start) === offset(me.zone, start)));
  const changing = $derived(day ? places.filter(({ zone }) => offset(zone, day[0]) !== offset(zone, day[1])) : []);
  const mood = $derived<Mood>(badLink ? 'oops' : dragging ? 'work' : comparing && rows.every((row) => row.state === 'work') ? 'done' : 'idle');
  $effect(() => { setMood(mood); });

  const shown = (options: Intl.DateTimeFormatOptions, at: number, zone: string) => new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(at);
  const clock = (at: number, zone: string) => shown({ hour: 'numeric', minute: '2-digit' }, at, zone);
  const weekday = (at: number, zone: string) => shown({ weekday: 'short', day: 'numeric', month: 'short' }, at, zone);
  const span = (from: number, to: number, zone: string) => `${clock(from, zone)} – ${clock(to, zone)}`;
  const end = $derived(start + length * MINUTE);
  const halfDay = $derived(ready && !!new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12);
  const hourLabel = (minutes: number) => { const hour = Math.floor(minutes / 60); return halfDay ? hour % 12 || 12 : hour; };
  const hourOption = (hour: number) => clock(Date.UTC(2027, 0, 1, hour), 'UTC');
  const utc = (zone: string) => {
    const minutes = offset(zone, start);
    const rest = Math.abs(minutes) % 60;
    return `UTC${minutes < 0 ? '−' : '+'}${Math.floor(Math.abs(minutes) / 60)}${rest ? `:${String(rest).padStart(2, '0')}` : ''}`;
  };
  const names = (list: Place[]) => new Intl.ListFormat(lang, { type: 'conjunction' }).format([...new Set(list.map((place) => place.names[lang]))]);
  let regions: Intl.DisplayNames | undefined;
  const country = (code: string) => (regions ??= new Intl.DisplayNames(lang, { type: 'region' })).of(code) ?? code;

  const verdicts = $derived((['night', 'weekend', 'awake'] as const).flatMap((state) => {
    const list = rows.filter((row) => row.state === state).map((row) => row.place);
    return list.length ? [fill(t[state], { cities: names(list) })] : [];
  }));

  /** Tomorrow, or Monday when that falls on a weekend. */
  function nextWorkday(zone: string) {
    let next = addDays(wall(zone, Date.now()).date, 1);
    while ([0, 6].includes(new Date(next).getUTCDay())) next = addDays(next, 1);
    return next;
  }

  function edited() {
    badLink = false;
    if (location.hash) history.replaceState(null, '', location.pathname);
  }
  function add(place: Place) {
    if (places.length >= MAX_PLACES || places.some((other) => other.id === place.id)) return;
    if (!places.length) date ||= nextWorkday(place.zone);
    places = [...places, place];
    edited();
  }
  function remove(place: Place) {
    const at = start;
    const rest = places.filter((other) => other !== place);
    // The day on screen is that of the first city: with another one, the same moment may fall on another date.
    if (rest.length && rest[0] !== places[0]) date = wall(rest[0].zone, at).date;
    places = rest;
    edited();
  }
  function setDate(value: string) {
    if (!isDate(value) || !places.length) return;
    if (chosen !== null) chosen = moment(places[0].zone, value, wall(places[0].zone, chosen).minutes);
    date = value;
    edited();
  }
  function choose(at: number | null) { chosen = at; edited(); }

  function pointAt(e: PointerEvent) {
    if (!day) return;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const at = day[0] + Math.min(0.9999, Math.max(0, (e.clientX - box.left) / box.width)) * (day[1] - day[0]);
    choose(day[0] + Math.floor((at - day[0]) / STEP) * STEP);
  }

  function open(meeting: NonNullable<ReturnType<typeof decodeMeeting>>) {
    ({ places, date, length, work, title } = meeting);
    chosen = meeting.start;
    borrowed = true;
  }
  function openLink() {
    if (!location.hash) return;
    const meeting = decodeMeeting(location.hash);
    badLink = !meeting;
    if (meeting) open(meeting);
  }

  function example() {
    places = ['madrid', 'new-york', 'nairobi'].flatMap((id) => findPlace(id) ?? []);
    date = nextWorkday(places[0].zone);
    chosen = null; length = 60; work = { ...WORK };
    borrowed = true;
    edited();
  }
  function startOver() {
    const place = localPlace();
    places = place ? [place] : [];
    date = place ? nextWorkday(place.zone) : '';
    chosen = null; length = 60; work = { ...WORK }; title = '';
    borrowed = false;
  }
  function clear() { startOver(); edited(); }

  const link = () => location.href.split('#')[0] + encodeMeeting({ places, date, start, length, work, title });
  let timer: ReturnType<typeof setTimeout>;
  async function copyLink() {
    const url = link();
    try { await navigator.clipboard.writeText(url); notice = t.copied; } catch {
      history.replaceState(null, '', url);
      notice = t.copyFailed;
    }
    clearTimeout(timer);
    timer = setTimeout(() => (notice = ''), Math.max(2500, notice.length * 65));
  }
  function saveEvent() {
    const description = places.map((place) => `${place.names[lang]}: ${weekday(start, place.zone)}, ${span(start, end, place.zone)}`).join('\n');
    download(toCalendar({ id: `${crypto.randomUUID()}@peeklets`, now: Date.now(), start, length, title: title.trim() || t.meeting, description, url: link() }), 'meeting.ics', 'text/calendar');
  }

  onMount(() => {
    // The region of the user decides between 15:00 and 3:00 PM, in the language of the page.
    locale = navigator.languages.find((l) => l.split('-')[0] === lang) ?? lang;
    startOver();
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? 'null');
      const list = Array.isArray(saved?.places) ? saved.places.slice(0, MAX_PLACES).flatMap((id: unknown) => findPlace(String(id)) ?? []) : [];
      if (list.length) { places = list; date = nextWorkday(list[0].zone); }
      if (LENGTHS.some((l) => l === saved?.length)) length = saved.length;
      work = decodeWork(String(saved?.work)) ?? work;
    } catch { /* starts from scratch */ }
    openLink();
    ready = true;
  });
  $effect(() => {
    if (!ready || borrowed) return;
    const settings = JSON.stringify({ places: places.map((place) => place.id), length, work: `${work.from}-${work.to}` });
    try { localStorage.setItem(SETTINGS, settings); } catch { /* storage is blocked or full */ }
  });
</script>

<svelte:window onhashchange={openLink} />

{#snippet strip(place: Place, cells: (typeof rows)[number]['cells'], state: State)}
  {#if day}
    <!-- The list of start times does the same with the keyboard. -->
    <div class="strip" aria-hidden="true"
      onpointerdown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); dragging = true; pointAt(e); }}
      onpointermove={(e) => { if (dragging) pointAt(e); }} onpointerup={() => (dragging = false)} onpointercancel={() => (dragging = false)}>
      {#each cells as cell (cell.from)}
        <span class={['cell', stateAt(cell, place, work), cell.minutes === 0 && cell.from !== day[0] && 'midnight']}
          style:left="{((cell.from - day[0]) / total) * 100}%" style:width="{((cell.to - cell.from) / total) * 100}%"><i>{cell.minutes % 60 ? '' : hourLabel(cell.minutes)}</i></span>
      {/each}
      <span class={['band', state]} style:left="{((start - day[0]) / total) * 100}%" style:width="{(Math.min(length * MINUTE, day[1] - start) / total) * 100}%"></span>
    </div>
  {/if}
{/snippet}

<div class="tool" data-mode={comparing ? 'result' : 'edit'} data-ready={ready}>
  <div class="bar">
    <CityPicker {t} {lang} {country} disabled={!ready || places.length >= MAX_PLACES} onpick={add} />
    <div class="fields">
      <label>{t.date}<input type="date" min="1970-01-02" max="2199-12-30" value={date} disabled={!places.length} oninput={(e) => setDate(e.currentTarget.value)} onblur={(e) => { e.currentTarget.value = date; }} /></label>
      <label>{t.start}
        <select value={start} disabled={!places.length} onchange={(e) => choose(Number(e.currentTarget.value))}>
          {#if places.length}{#each slots(places[0].zone, date) as at (at)}<option value={at}>{clock(at, places[0].zone)}</option>{/each}{/if}
        </select>
      </label>
      <label>{t.length}
        <select bind:value={length} onchange={edited}>
          {#each LENGTHS as l}<option value={l}>{l < 60 ? fill(t.minutes, { n: l }) : fill(t.hours, { n: new Intl.NumberFormat(lang).format(l / 60) })}</option>{/each}
        </select>
      </label>
      <div class="field">{t.work}
        <span>
          <select aria-label={t.workFrom} value={work.from} onchange={(e) => { const from = Number(e.currentTarget.value); work = { from, to: Math.max(work.to, from + 1) }; edited(); }}>
            {#if ready}{#each { length: 24 }, h}<option value={h}>{hourOption(h)}</option>{/each}{/if}
          </select>
          –
          <select aria-label={t.workTo} value={work.to} onchange={(e) => { const to = Number(e.currentTarget.value); work = { from: Math.min(work.from, to - 1), to }; edited(); }}>
            {#if ready}{#each { length: 24 }, h}<option value={h + 1}>{hourOption(h + 1)}</option>{/each}{/if}
          </select>
        </span>
      </div>
    </div>
  </div>
  {#if badLink}<p class="alert" role="alert">{t.badLink}</p>{/if}
  {#if places.length >= MAX_PLACES}<p class="hint">{fill(t.full, { n: MAX_PLACES })}</p>{/if}

  <ul>
    {#each rows as { place, state, cells } (place.id)}
      <li>
        <div class="who"><b>{place.names[lang]}</b><small>{place.country ? `${country(place.country)}, ` : ''}{utc(place.zone)}</small></div>
        <div class="when">
          <b>{span(start, end, place.zone)}</b>
          <small>{weekday(start, place.zone)}{#if comparing}<span class={['state', state]}>{t.states[state]}</span>{/if}</small>
        </div>
        {@render strip(place, cells, state)}
        <button class="btn icon" title={fill(t.remove, { city: place.names[lang] })} aria-label={fill(t.remove, { city: place.names[lang] })} onclick={() => remove(place)}><Icon name="x" /></button>
      </li>
    {/each}
  </ul>

  {#if comparing && plan}
    <div class="summary">
      <div role="status">
        <p class={['verdict', !verdicts.length && 'good']}>{verdicts.length ? verdicts.join(' ') : t.good}</p>
        {#if !mineIsShown && me}<p>{fill(t.yours, { time: `${weekday(start, me.zone)}, ${span(start, end, me.zone)}` })}</p>{/if}
        {#if changing.length}<p>{fill(t.change, { cities: names(changing) })}</p>{/if}
      </div>
      <div class="options">
        {#if plan.shared.length}
          <span>{t.shared}:</span>
          {#each plan.shared as { from, to }}<button class="btn line" onclick={() => choose(from)}>{span(from, to, places[0].zone)}</button>{/each}
          <span>({places[0].names[lang]})</span>
        {:else}
          <span>{t.none} {isBest ? t.isBest : ''}</span>
          {#if !isBest}<button class="btn line" onclick={() => choose(null)}>{t.best}</button>{/if}
        {/if}
      </div>
      <p class="tip">{t.drag}</p>
    </div>
  {:else}
    <div class="wait"><span class="tile"><Icon name="clock" size={24} /></span><p>{t.empty}</p></div>
  {/if}

  <div class="foot">
    {#if comparing}
      <button class="btn" onclick={clear}>{t.clear}</button>
      <label class="name"><span>{t.title}</span><input maxlength={MAX_TITLE} placeholder="{t.title} ({t.optional.toLowerCase()})" autocomplete="off" bind:value={title} /></label>
      <button class="btn line save" onclick={saveEvent}>{t.calendar}</button>
      <button class="btn primary" onclick={copyLink}>{t.link}<Icon name="link" /></button>
    {:else}
      <button class="btn primary" onclick={example}>{t.example}<Icon name="right" /></button>
    {/if}
  </div>
</div>
<div class={['toast', notice && 'on']} role="status">{notice}</div>

<style>
  .tool { --work: light-dark(#cfd6fb, #35409a); --awake: light-dark(#eef0f6, #1f2733); --night: light-dark(#c3c8d2, #0a0d12); }
  .bar { align-items: end; padding: 12px 14px; }
  .fields { display: flex; flex-wrap: wrap; align-items: end; gap: 8px 12px; margin-left: auto; }
  .fields :is(label, .field) { display: grid; gap: 3px; color: var(--muted); font-size: 13px; }
  .field span { display: flex; align-items: center; gap: 5px; }
  .fields :is(input, select), .name input { min-height: 42px; padding: 6px 10px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: 400 16px/1.4 var(--sans); }

  ul { margin: 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: 190px 210px minmax(0, 1fr) 36px; align-items: center; gap: 16px; padding: 12px 10px 12px 18px; border-bottom: 1px solid var(--line); }
  li b { display: block; font-size: 17px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  small { display: block; color: var(--muted); font-size: 14px; }
  .state { display: block; }
  .state.work { color: light-dark(#4150b5, #a9b4ff); } .state.night { color: light-dark(#b42318, #ff9d92); } .state.weekend { color: light-dark(#8a4b08, #eab676); }

  .strip { position: relative; height: 46px; border-radius: 6px; overflow: hidden; cursor: pointer; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
  .cell { position: absolute; inset-block: 0; display: grid; place-items: center; border-left: 1px solid var(--bg); background: var(--awake); color: var(--muted); font-size: 13px; }
  .cell i { font-style: normal; }
  .cell.work { background: var(--work); color: var(--ink); } .cell.night { background: var(--night); color: light-dark(#3c4450, #8a95a3); }
  .cell.midnight { border-left: 3px solid var(--ink); }
  .band { position: absolute; inset-block: 0; border: 3px solid var(--ink); border-radius: 6px; background: rgb(255 255 255 / 0.12); pointer-events: none; }

  .summary { display: grid; gap: 10px; padding: 18px; }
  .verdict { font-weight: 600; } .verdict.good { color: var(--brand); }
  .options { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
  .tip, .hint { color: var(--muted); font-size: 14px; }
  .hint { padding: 10px 18px; border-bottom: 1px solid var(--line); }
  .wait { display: grid; justify-items: center; align-content: center; gap: 12px; min-height: 200px; padding: 24px; color: var(--muted); text-align: center; }
  .wait .tile { background: color-mix(in srgb, var(--tool) 16%, var(--bg)); color: light-dark(#4150b5, #a9b4ff); }

  .name { flex: 0 1 300px; margin-left: 8px; } .name span { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  .name input { width: 100%; }
  .name input::placeholder { color: var(--muted); }
  .save { min-height: 46px; margin-left: auto; padding-inline: 18px; } .save + .primary { margin-left: 8px !important; }

  @media (max-width: 1000px) {
    .fields { margin-left: 0; }
    li { grid-template-columns: minmax(0, 1fr) auto 36px; gap: 8px 12px; padding: 12px 8px 14px 14px; }
    .when { text-align: right; }
    .strip { grid-column: 1 / -1; grid-row: 2; }
  }
  @media (max-width: 700px) {
    .bar { gap: 12px; }
    .fields { width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .fields :is(input, select) { width: 100%; min-width: 0; }
    .fields :is(.field, label:first-child) { grid-column: 1 / -1; }
    /* The numbers do not fit in every hour. */
    .cell i { display: none; } .cell:nth-of-type(3n + 1) i { display: block; }
    .cell { border-left-width: 0; font-size: 12px; } .cell.midnight { border-left-width: 2px; }
    .name { order: -3; flex-basis: 100%; margin: 0; } .save { order: -2; width: 100%; } .save + .primary { margin-left: 0 !important; }
    .tool .foot { gap: 8px; }
  }
</style>
