<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { download } from '@/lib/files';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import { fill, withBase, type Dict } from '../i18n';
  import { understand, type Content } from '../lib/payload';
  import { openPicture, ReadError, readPicture, stopReading, type Found } from '../lib/read';

  let { t, problems, retry }: { t: Dict['read']; problems: Dict['problems']; retry: string } = $props();

  type Code = Found & { content: Content };
  let shown = $state.raw<{ file: File; url: string; w: number; h: number } | null>(null);
  let codes = $state.raw<Code[]>([]);
  let busy = $state(false);
  let error = $state('');
  let canRetry = $state(false);
  let notice = $state('');
  let dragging = $state(false);
  let celebrating = $state(false);
  let ready = $state(false);

  const mood = $derived<Mood>(busy ? 'work' : error ? 'oops' : celebrating ? 'done' : 'idle');
  $effect(() => { setMood(mood); });

  let latest = 0;
  let calm: ReturnType<typeof setTimeout>;
  async function open(file: File | null | undefined) {
    if (!file) return;
    const id = ++latest;
    error = notice = ''; canRetry = false; busy = true; celebrating = false;
    try {
      const picture = await openPicture(file).catch(() => null);
      if (id !== latest) { if (picture) URL.revokeObjectURL(picture.url); return; }
      if (!picture) { error = fill(t.error, { name: file.name }); return; }
      if (shown) URL.revokeObjectURL(shown.url);
      shown = { file, url: picture.url, w: picture.w, h: picture.h };
      codes = [];
      const found = await readPicture(picture);
      if (id !== latest || !found) return;
      codes = found.map((code) => ({ ...code, content: understand(code.text) }));
      if (!codes.length) { error = t.none; return; }
      celebrating = true;
      clearTimeout(calm);
      calm = setTimeout(() => (celebrating = false), 2400);
    } catch (e) {
      if (id === latest) { error = problems[e instanceof ReadError ? e.problem : 'failed']; canRetry = true; }
    } finally { if (id === latest) busy = false; }
  }

  function startOver() {
    latest++;
    stopReading();
    if (shown) URL.revokeObjectURL(shown.url);
    shown = null; codes = []; error = notice = ''; busy = celebrating = false;
  }
  async function example() {
    const id = latest;
    try {
      const response = await fetch(withBase('quirk/example.jpg'));
      if (!response.ok) throw new Error(response.statusText);
      const blob = await response.blob();
      if (id === latest) open(new File([blob], 'example.jpg', { type: blob.type }));
    } catch { error = t.exampleFailed; }
  }

  let noticeTimer: ReturnType<typeof setTimeout>;
  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); notice = t.copied; } catch { notice = t.copyFailed; }
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice = ''), 2500);
  }

  onMount(() => { ready = true; });
  onDestroy(() => { if (ready) startOver(); });
</script>

<svelte:window
  onpaste={(e) => { const file = [...(e.clipboardData?.files ?? [])][0]; if (file) { e.preventDefault(); open(file); } }}
  ondragover={(e) => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); dragging = true; } }}
  ondragleave={(e) => { if (!e.relatedTarget) dragging = false; }}
  ondrop={(e) => { dragging = false; if (e.dataTransfer?.files.length) { e.preventDefault(); open(e.dataTransfer.files[0]); } }} />

{#snippet picker(text: string)}
  <label class="btn line picker">{text}
    <input type="file" accept="image/*" onchange={(e) => { open(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
  </label>
{/snippet}

<div class={['tool', dragging && 'over']} data-mode={shown ? 'result' : 'edit'} data-ready={ready}>
  {#if shown}
    <div class="bar">
      <p class="summary" role="status">{busy ? t.reading : codes.length === 1 ? t.one : codes.length ? fill(t.many, { n: codes.length }) : ''}</p>
      <div class="end">{@render picker(t.another)}<button class="btn" onclick={startOver}>{t.startOver}</button></div>
    </div>
  {/if}
  {#if error}<p class="alert" role="alert">{error} {#if canRetry && shown}<button class="btn line" onclick={() => open(shown!.file)}>{retry}</button>{/if}</p>{/if}

  {#if shown}
    <div class={['sheet', codes.length && 'found']}>
      <div class="view">
        <div class="canvas" style:aspect-ratio="{shown.w} / {shown.h}" style:width="min(100%, {(56 * shown.w) / shown.h}vh, {shown.w * 2}px)">
          <img src={shown.url} alt={t.picture} width="100%" />
          <svg class="marks" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
            {#each codes as { corners }}<polygon points={corners.map(({ x, y }) => `${x},${y}`).join(' ')} vector-effect="non-scaling-stroke" />{/each}
          </svg>
          {#if codes.length > 1}
            {#each codes as { corners }, i}<b class="number" aria-hidden="true" style:left="{corners[0].x * 100}%" style:top="{corners[0].y * 100}%">{i + 1}</b>{/each}
          {/if}
        </div>
      </div>
      {#if codes.length}
        <ul>
          {#each codes as { text, content }, i}
            <li>
              <h2>{#if codes.length > 1}<b class="number">{i + 1}</b>{/if}{t[content.type]}</h2>
              {#if content.type === 'link'}
                <p class="main">{fill(t.leads, { host: content.host })}</p>
                <p class="raw">{content.url}</p>
                {#each content.warnings as warning}<p class={['warning', warning !== 'insecure' && warning !== 'short' && 'serious']}>{fill(t.warnings[warning], { host: content.host })}</p>{/each}
                <div class="actions">
                  <a class="btn line" href={content.url} target="_blank" rel="noopener noreferrer">{t.openLink}<Icon name="right" size={16} /></a>
                  <button class="btn" onclick={() => copy(text)}>{t.copy}</button>
                </div>
              {:else if content.type === 'wifi'}
                <dl>
                  <dt>{t.network}</dt><dd>{content.wifi.name}{#if content.wifi.hidden} ({t.hidden}){/if}</dd>
                  <dt>{t.password}</dt><dd>{content.wifi.password || t.noPassword}</dd>
                </dl>
                {#if content.wifi.password}<div class="actions"><button class="btn line" onclick={() => copy(content.wifi.password)}>{t.copyPassword}</button></div>{/if}
              {:else if content.type === 'contact'}
                <p class="main">{content.name}</p>
                {#each content.details as detail}<p class="raw">{detail}</p>{/each}
                <div class="actions">
                  {#if content.card}<button class="btn line" onclick={() => download(content.card, 'contact.vcf', 'text/vcard')}>{t.saveContact}</button>{/if}
                  <button class="btn" onclick={() => copy(text)}>{t.copy}</button>
                </div>
              {:else}
                <p class="raw">{text}</p>
                <div class="actions"><button class="btn line" onclick={() => copy(text)}>{t.copy}</button></div>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {:else}
    <div class="drop">
      <div class="empty">
        <span class="tile"><Icon name="qr" size={24} /></span>
        <p>{busy ? t.reading : dragging ? t.dropHere : t.drop}</p>
        {@render picker(t.choose)}
      </div>
    </div>
    <div class="foot"><button class="btn primary" onclick={example}>{t.example}<Icon name="right" /></button></div>
  {/if}
</div>
<div class={['toast', notice && 'on']} role="status">{notice}</div>

<style>
  .drop .tile { color: light-dark(#5f2cab, #cfa9ff); }
  .summary { padding-left: 10px; font-weight: 600; }
  .alert { border-bottom: 1px solid var(--line); }
  .alert .btn { margin-left: 8px; }

  .sheet.found { display: grid; grid-template-columns: minmax(0, 5fr) minmax(320px, 4fr); }
  .view { display: grid; align-content: center; padding: 24px; }
  .canvas img { width: 100%; }
  .marks { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  polygon { fill: rgb(169 112 245 / 0.18); stroke: #a970f5; stroke-width: 4; stroke-linejoin: round; }
  .number { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #5f2cab; color: #fff; font-size: 14px; font-weight: 600; }
  .canvas .number { position: absolute; transform: translate(-50%, -50%); }

  ul { margin: 0; padding: 0; border-left: 1px solid var(--line); list-style: none; }
  li { padding: 20px 24px 22px; border-bottom: 1px solid var(--line); }
  li:last-child { border-bottom: 0; }
  h2 { display: flex; align-items: center; gap: 9px; margin-bottom: 10px; color: var(--muted); font-size: 15px; font-weight: 500; letter-spacing: 0; }
  .main { font-size: 20px; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
  .raw { max-height: 14em; margin-top: 4px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
  .main + .raw { color: var(--muted); font-size: 15px; }
  .warning { margin-top: 10px; padding: 9px 12px; border-radius: 6px; background: light-dark(#fff4dc, #33270f); font-size: 15px; }
  .warning.serious { background: light-dark(#ffecea, #361a1b); }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 18px; margin: 0; }
  dt { color: var(--muted); } dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  .actions { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 16px; }

  @media (max-width: 800px) {
    .sheet.found { grid-template-columns: minmax(0, 1fr); }
    ul { border-left: 0; border-top: 1px solid var(--line); } li { padding-inline: 16px; }
    .view { padding: 10px; }
  }
</style>
