<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { download } from '@/lib/files';
  import { withBase, type Lang } from '@/site/i18n';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import Menu from '@/ui/Menu.svelte';
  import Lines from './components/Lines.svelte';
  import { counter, fill, type Dict } from './i18n';
  import { AudioError, Player, readAudio } from './lib/audio';
  import { severalCores } from './lib/cores';
  import { languageName, languageNames, LANGUAGES } from './lib/languages';
  import { clock, toSrt, toText, toTimedText, toVtt, type Line } from './lib/lines';
  import { RATE } from './lib/mel';
  import type { SpeechEvent, SpeechRequest } from './lib/speech.worker';
  import { forget, isStored, MODEL_BYTES } from './lib/store';

  let { t: dict, lang }: { t: Dict; lang: Lang } = $props();
  const t = $derived(dict.app);
  const count = $derived(counter(lang));

  const SETTINGS = 'peeklets:squawk:settings';
  /** The engine that runs the model is downloaded with it. */
  const ENGINE_BYTES = 15_000_000;
  const base = withBase('');

  let name = $state('');
  let audio = $state.raw<Float32Array<ArrayBuffer> | null>(null);
  let language = $state('');
  let stored = $state(false);
  let phase = $state<'idle' | 'opening' | 'download' | 'starting' | 'working'>('idle');
  let share = $state(0);
  let left = $state<number | null>(null);
  let heard = $state('');
  /** Whether this recording has been transcribed, at least in part. */
  let written = $state(false);
  let stopped = $state(false);
  let lines = $state.raw<Line[]>([]);
  let past = $state.raw<Line[][]>([]);
  let future = $state.raw<Line[][]>([]);
  /** What the last click would have lost: a second one goes ahead. */
  let warned = $state('');
  let edited = $state(false);
  let alert = $state('');
  let notice = $state('');
  let dragging = $state(false);
  let celebrating = $state(false);
  let ready = $state(false);
  let playing = $state(false);
  let time = $state(0);
  let box = $state<HTMLElement>();

  const duration = $derived(audio ? audio.length / RATE : 0);
  const names = $derived(languageNames(lang));
  const working = $derived(phase !== 'idle' && phase !== 'opening');
  const percent = $derived(Math.floor(share * 100));
  const status = $derived(phase === 'opening' ? fill(t.opening, { name }) : phase === 'download' ? fill(t.downloading, { n: percent }) : phase === 'starting' ? t.starting
    : phase === 'working' ? `${fill(t.working, { n: percent })}${left === null ? '' : ` · ${left < 60 ? t.seconds : count(t.left, Math.round(left / 60))}`}`
      : stopped ? t.partial : `${count(t.lines, lines.length)}${heard ? ` · ${fill(t.heard, { name: languageName(heard, lang) })}` : ''}`);

  const mood = $derived<Mood>(alert ? 'oops' : phase !== 'idle' ? 'work' : celebrating ? 'done' : 'idle');
  // The mascot lives in the heading, outside this component.
  $effect(() => { setMood(mood); });
  let calm: ReturnType<typeof setTimeout>;
  function celebrate() {
    celebrating = true;
    clearTimeout(calm);
    calm = setTimeout(() => (celebrating = false), 2400);
  }
  let quiet: ReturnType<typeof setTimeout>;
  function say(message: string) {
    notice = message;
    clearTimeout(quiet);
    quiet = setTimeout(() => (notice = ''), 4000);
  }

  // Recording

  let session = 0;
  let player: Player | null = null;
  async function open(file?: Blob | null, title = file instanceof File ? file.name : '') {
    if (!file) return;
    close();
    const turn = session;
    name = title;
    phase = 'opening';
    try {
      const [sound, kept] = await Promise.all([readAudio(file), isStored(base)]);
      if (turn !== session) return;
      stored = kept;
      audio = sound;
      player = new Player(sound, () => { playing = false; time = 0; });
    } catch (e) { if (turn === session) alert = fill(t.problems[e instanceof AudioError ? e.problem : 'unreadable'], { name: title }); }
    finally { if (turn === session) phase = 'idle'; }
  }
  async function example() {
    const turn = session;
    try {
      const response = await fetch(withBase('squawk/kennedy-1961.wav'));
      if (!response.ok) throw new Error(response.statusText);
      const sound = await response.blob();
      if (turn === session) await open(sound, 'kennedy-1961.wav');
    } catch { if (turn === session) alert = t.exampleFailed; }
  }

  function play(from?: number) {
    player!.play(from);
    playing = true;
    const turn = session;
    const follow = () => {
      if (!playing || turn !== session) return;
      time = player!.time;
      requestAnimationFrame(follow);
    };
    follow();
  }
  function pause() { player?.pause(); playing = false; time = player?.time ?? 0; }
  function seek(to: number) { if (playing) play(to); else { player!.play(to); player!.pause(); time = to; } }

  // Transcription

  let worker: Worker | null = null;
  let nextId = 1;
  function start() {
    if (working || !audio) return;
    if (!sure('start')) return;
    stopped = written = edited = false;
    warned = '';
    alert = heard = '';
    lines = []; past = []; future = [];
    share = 0; left = null;
    phase = stored ? 'starting' : 'download';
    let since = 0;
    worker ??= new Worker(new URL('./lib/speech.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<SpeechEvent>) => {
      if ('download' in data) { if (!stored) share = Math.min(1, data.download); }
      else if ('starting' in data) { phase = 'working'; share = 0; stored = true; since = performance.now(); isStored(base).then((kept) => (stored = kept)); }
      else if ('progress' in data) {
        const { segments, language, done } = data.progress;
        lines = [...lines, ...segments.map((segment) => ({ ...segment, id: nextId++ }))];
        if (language) heard = language;
        share = done;
        const gone = (performance.now() - since) / 1000;
        left = done > 0 && duration > 60 ? (gone / done) * (1 - done) : null;
        written = true;
        // Follows the text while the reader is at the end.
        if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 120) requestAnimationFrame(() => box?.scrollTo({ top: box.scrollHeight, behavior: 'instant' }));
      } else if ('done' in data) { phase = 'idle'; written = true; celebrate(); }
      else fail(data.problem);
    };
    // The file of the worker itself may be missing without a connection.
    worker.onerror = (e) => { e.preventDefault(); fail(navigator.onLine ? 'failed' : 'download'); };
    worker.postMessage({ audio, language: language || null, base } satisfies SpeechRequest);
  }
  function fail(problem: keyof Dict['app']['problems']) { alert = fill(t.problems[problem], { name }); halt(); }
  /** Corrections are not lost with a single click. */
  function sure(action: string) {
    if (!edited || warned === action) return true;
    warned = action;
    say(t.replace);
    return false;
  }
  function halt() { worker?.terminate(); worker = null; phase = 'idle'; }
  function stop() { halt(); if (lines.length) { written = stopped = true; } }
  async function removeModel() { halt(); await forget(); stored = false; say(t.forgotten); }

  function close() {
    session++;
    halt();
    player?.close();
    player = null;
    audio = null;
    lines = []; past = []; future = [];
    name = alert = notice = heard = warned = '';
    written = stopped = edited = playing = celebrating = false;
    time = 0;
  }

  // Corrections

  function change(before: Line[], after: Line[]) { past = [...past, before].slice(-200); future = []; lines = after; edited = true; warned = ''; }
  function undo() { if (past.length) { future = [lines, ...future]; lines = past.at(-1)!; past = past.slice(0, -1); } }
  function redo() { if (future.length) { past = [...past, lines]; [lines, ...future] = future; } }

  const title = $derived(name.replace(/\.[^.]*$/, '') || 'squawk');
  const save = (content: string, ext: string, type = 'text/plain') => { download(content, `${title}.${ext}`, type); celebrate(); };
  async function copy() {
    try { await navigator.clipboard.writeText(toText(lines)); say(t.copied); celebrate(); }
    catch { say(t.copyFailed); }
  }

  function keys(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || working || !lines.length || (e.target as Element | null)?.closest?.('input, textarea')) return;
    const key = e.key.toLowerCase();
    if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (key === 'y') { e.preventDefault(); redo(); }
  }

  /**
   * The first visit is not isolated from other sites, because the service worker has just arrived. Loading the page
   * again while it is still empty lets the model use several cores.
   */
  async function isolate() {
    if (crossOriginIsolated || !severalCores(navigator.userAgent) || !('serviceWorker' in navigator) || !document.querySelector('meta[name=peeklets-offline]')) return;
    try {
      if (sessionStorage.getItem('peeklets:squawk:isolated')) return;
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
      if (audio || phase !== 'idle' || alert) return;
      sessionStorage.setItem('peeklets:squawk:isolated', '1');
      location.reload();
    } catch { /* one core will do */ }
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? '{}');
      if (LANGUAGES.includes(saved.language)) language = saved.language;
    } catch { /* default settings */ }
    ready = true;
    isolate();
  });
  $effect(() => {
    const settings = JSON.stringify({ language });
    if (ready) try { localStorage.setItem(SETTINGS, settings); } catch { /* storage is blocked or full */ }
  });
  onDestroy(() => { if (ready) close(); });
</script>

<svelte:window onkeydown={keys}
  onbeforeunload={(e) => { if (edited || phase === 'working') e.preventDefault(); }}
  onpaste={(e) => { if (e.clipboardData?.files.length && !audio) { e.preventDefault(); open(e.clipboardData.files[0]); } }}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dragging = true; } }}
  ondragleave={(e) => { if (!e.relatedTarget) dragging = false; }}
  ondrop={(e) => { dragging = false; if (e.dataTransfer?.files.length) { e.preventDefault(); if (sure('drop')) open(e.dataTransfer.files[0]); } }} />

{#snippet choice()}
  <label class="language">{t.language}<select bind:value={language} disabled={working}><option value="">{t.detect}</option>{#each names as { code, name } (code)}<option value={code}>{name}</option>{/each}</select></label>
{/snippet}

<div class={['tool', dragging && 'over']} data-mode={audio ? 'result' : 'edit'} data-ready={ready} aria-busy={phase !== 'idle'}>
  {#if audio}
    <div class="bar">
      <p class="name"><strong title={name}>{name}</strong></p>
      <div class="end">
        {#if written || working}
          {@render choice()}
          {#if !working}<button class="btn" onclick={start}>{t.again}</button>{/if}
          <button class="btn icon" disabled={!past.length || working} aria-label={t.undo} title={t.undo} onclick={undo}><Icon name="undo" /></button>
          <button class="btn icon" disabled={!future.length || working} aria-label={t.redo} title={t.redo} onclick={redo}><Icon name="redo" /></button>
        {/if}
        <button class="btn close" onclick={() => { if (sure('close')) close(); }}>{t.close}</button>
      </div>
    </div>
    <div class="player">
      <button class="btn icon" aria-label={playing ? t.pause : t.play} title={playing ? t.pause : t.play} onclick={() => (playing ? pause() : play())}><Icon name={playing ? 'pause' : 'play'} /></button>
      <input type="range" min="0" max={duration} step="0.1" value={time} aria-label={t.position} aria-valuetext={clock(time)} oninput={(e) => seek(Number(e.currentTarget.value))} />
      <span>{clock(time)} / {clock(duration)}</span>
    </div>
  {/if}
  {#if alert}<p class="alert" role="alert">{alert}</p>{/if}

  {#if audio}
    <div class="body" bind:this={box}>
      {#if lines.length}
        <Lines t={dict.lines} {lines} now={playing || time ? time : null} locked={working} onplay={play} onwrite={(next) => { lines = next; edited = true; }} onchange={change} />
      {:else if working || written}
        <p class="middle">{working ? status : t.nothing}</p>
      {:else}
        <div class="middle">
          {@render choice()}
          <p>{stored ? t.stored : fill(t.first, { size: Math.round((MODEL_BYTES + ENGINE_BYTES) / 1e6) })}</p>
          <p>{t.mistakes}</p>
          {#if stored}<button class="btn line" onclick={removeModel}>{t.forget}</button>{/if}
        </div>
      {/if}
    </div>
    {#if working}<progress max="1" value={phase === 'starting' ? undefined : share} aria-label={status}></progress>{/if}
    <div class="foot">
      {#if working}
        <p class="count" role="status">{status}</p><button class="btn line stop" onclick={stop}>{t.stop}</button>
      {:else if lines.length}
        <p class="count" role="status">{status}</p>
        <div class="export"><Menu label={t.export} icon="export" closeOnClick>
          <button class="item" onclick={() => save(toText(lines), 'txt')}>{t.text}</button>
          <button class="item" onclick={() => save(toTimedText(lines), 'txt')}>{t.timed}</button>
          <button class="item" onclick={() => save(toSrt(lines), 'srt', 'application/x-subrip')}>{t.srt}</button>
          <button class="item" onclick={() => save(toVtt(lines), 'vtt', 'text/vtt')}>{t.vtt}</button>
        </Menu></div>
        <button class="btn primary" onclick={copy}>{t.copy}</button>
      {:else if !written}<button class="btn primary" onclick={start}>{t.start}<Icon name="right" /></button>{/if}
    </div>
  {:else}
    <div class="drop">
      <div class="empty">
        <span class="tile"><Icon name="sound" size={24} /></span>
        <p role="status">{phase === 'opening' ? status : dragging ? t.dropHere : t.drop}</p>
        <label class="btn line picker">{t.choose}<input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.oga,.opus,.flac,.aac,.weba,.mp4,.webm" onchange={(e) => { open(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
      </div>
    </div>
    <div class="foot"><button class="btn primary" disabled={phase !== 'idle'} onclick={example}>{t.example}<Icon name="right" /></button></div>
  {/if}
</div>
<div class={['toast', notice && 'on']} role="status">{notice}</div>

<style>
  .drop .tile { color: light-dark(#0d6b35, #7fe0a5); }
  .name { min-width: 0; padding-left: 8px; } .name strong { display: block; max-width: min(40ch, 50vw); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  .player { display: flex; align-items: center; gap: 10px; padding: 6px 18px 6px 10px; border-bottom: 1px solid var(--line); font-size: 15px; font-variant-numeric: tabular-nums; }
  .player input { flex: 1; min-width: 60px; accent-color: var(--ink); } .player span { color: var(--muted); }
  .alert { border-bottom: 1px solid var(--line); }
  .body { flex: 1 1 0; min-height: 260px; overflow-y: auto; }
  .middle { display: grid; justify-items: center; align-content: center; gap: 14px; min-height: 260px; height: 100%; max-width: 62ch; margin: auto; padding: 24px 20px; color: var(--muted); text-align: center; }
  .language { display: flex; align-items: center; gap: 10px; color: var(--ink); font-size: 15px; }
  select { min-height: 36px; max-width: 200px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: inherit; }
  .end .language { margin-right: 6px; }
  progress { display: block; width: 100%; height: 4px; border: 0; appearance: none; background: var(--soft); }
  progress::-webkit-progress-bar { background: var(--soft); } progress::-webkit-progress-value { background: var(--tool); } progress::-moz-progress-bar { background: var(--tool); }
  .count { padding-left: 12px; font-variant-numeric: tabular-nums; }
  .foot { min-height: 67px; }
  .stop, .export { margin-left: auto; } .export + .primary { margin-left: 6px !important; }
  .export :global(.panel) { top: auto; bottom: calc(100% + 6px); }
  @media screen and (min-width: 701px) { .tool[data-mode='result'] { height: var(--tall); } }
  @media (max-width: 700px) {
    .name { width: 100%; } .bar .end { width: 100%; justify-content: space-between; } .bar .btn:not(.icon) { padding-inline: 8px; } .close { margin-left: auto; }
    .body { flex: none; overflow: visible; }
    .player { position: sticky; top: 0; z-index: 10; background: var(--bg); }
    .count { width: 100%; padding: 0; text-align: center; } .stop, .export { margin: 0 auto; } .export + .primary { margin-left: 0 !important; }
    select { font-size: 16px; }
  }
</style>
