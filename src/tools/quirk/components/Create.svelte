<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { download } from '@/lib/files';
  import { setMood, type Mood } from '@/site/mascots';
  import Icon from '@/ui/Icon.svelte';
  import { fill, type Dict } from '../i18n';
  import { fullSize, makeCode, toCanvas, toSvg, type Logo } from '../lib/code';
  import { buildContact, buildLink, buildWifi, CONTACT_FIELDS, type Contact, type Wifi } from '../lib/payload';
  import { check, openPicture, ReadError, stopReading, type ReadProblem, type Verdict } from '../lib/read';

  let { t, problems, retry }: { t: Dict['create']; problems: Dict['problems']; retry: string } = $props();

  const KINDS = ['link', 'text', 'wifi', 'contact'] as const;
  const COLOURS = { dark: '#000000', light: '#ffffff' };
  /** Enough for print at the size of a business card, without making the file heavy. */
  const PNG_SIDE = 1200;
  const emptyWifi = (): Wifi => ({ name: '', password: '', security: 'WPA', hidden: false });
  const emptyContact = () => Object.fromEntries(CONTACT_FIELDS.map((key) => [key, ''])) as Contact;
  const INPUTS: Partial<Record<keyof Contact, { type: 'tel' | 'email' | 'url' }>> = { phone: { type: 'tel' }, email: { type: 'email' }, website: { type: 'url' } };

  let kind = $state<(typeof KINDS)[number]>('link');
  let link = $state('');
  let text = $state('');
  let wifi = $state(emptyWifi());
  let contact = $state(emptyContact());
  let colours = $state({ ...COLOURS });
  let logo = $state.raw<Logo | null>(null);
  let logoError = $state('');
  let verdict = $state<Verdict | null>(null);
  let problem = $state<ReadProblem | null>(null);
  let attempt = $state(0);
  let celebrating = $state(false);
  let ready = $state(false);

  const payload = $derived(kind === 'link' ? buildLink(link) : kind === 'text' ? text : kind === 'wifi' ? buildWifi(wifi) : buildContact(contact));
  const look = $derived({ ...colours, logo });
  const code = $derived(payload ? makeCode(payload, !!logo) : null);
  const tooLong = $derived(!!payload && !code);
  const picture = $derived(code && `data:image/svg+xml,${encodeURIComponent(toSvg(code, look))}`);
  const usable = $derived(!!code && (verdict === 'good' || verdict === 'weak'));
  const mood = $derived<Mood>(tooLong || problem || verdict === 'bad' ? 'oops' : code && !verdict ? 'work' : celebrating ? 'done' : 'idle');
  $effect(() => { setMood(mood); });

  // No code is offered until it has been read.
  let latest = 0;
  let calm: ReturnType<typeof setTimeout>;
  $effect(() => {
    void attempt;
    const [current, style, expected] = [code, look, payload];
    const id = ++latest;
    verdict = null; problem = null; celebrating = false;
    if (!current) return;
    // Waits for the keyboard to stop.
    const timer = setTimeout(async () => {
      try {
        const result = await check(current, style, expected);
        if (id !== latest || !result) return;
        verdict = result;
        celebrating = result === 'good';
        clearTimeout(calm);
        calm = setTimeout(() => (celebrating = false), 2400);
      } catch (e) { if (id === latest) problem = e instanceof ReadError ? e.problem : 'failed'; }
    }, 250);
    return () => clearTimeout(timer);
  });

  let loading = 0;
  async function addLogo(file: File | undefined) {
    if (!file) return;
    const id = ++loading;
    logoError = '';
    try {
      const { url, el, w, h } = await openPicture(file);
      // A small copy keeps the SVG light, and leaves out the metadata of the original.
      const scale = Math.min(1, 320 / Math.max(w, h));
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) });
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      if (id === loading) logo = { url: canvas.toDataURL('image/png'), picture: canvas, w: canvas.width, h: canvas.height };
    } catch { if (id === loading) logoError = fill(t.logoError, { name: file.name }); }
  }

  async function savePng() {
    if (!code) return;
    download(await toCanvas(code, look, Math.ceil(PNG_SIDE / fullSize(code))).convertToBlob({ type: 'image/png' }), 'qr-code.png');
  }
  const saveSvg = () => { if (code) download(toSvg(code, look), 'qr-code.svg', 'image/svg+xml'); };

  function example() {
    kind = 'link';
    link = 'https://joseangel-romero.github.io/Peeklets/';
    colours = { dark: '#2d1457', light: '#ffffff' };
  }
  function clear() {
    link = text = logoError = '';
    wifi = emptyWifi(); contact = emptyContact(); colours = { ...COLOURS };
    logo = null;
    loading++;
  }
  const touched = $derived(!!(link || text || wifi.name || wifi.password || logo || Object.values(contact).some(Boolean) || colours.dark !== COLOURS.dark || colours.light !== COLOURS.light));

  onMount(() => { ready = true; });
  onDestroy(() => { if (ready) { latest++; stopReading(); } });
</script>

<div class="tool" data-ready={ready}>
  <div class="cols">
    <div class="form">
      <div class="seg full" role="group" aria-label={t.kind}>
        {#each KINDS as k}<button aria-pressed={kind === k} onclick={() => (kind = k)}>{t[k]}</button>{/each}
      </div>

      {#if kind === 'link'}
        <label>{t.linkLabel}<input type="url" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="example.com" bind:value={link} /></label>
      {:else if kind === 'text'}
        <label>{t.textLabel}<textarea rows="5" bind:value={text}></textarea></label>
      {:else if kind === 'wifi'}
        <label>{t.wifiName}<input autocapitalize="off" autocomplete="off" spellcheck="false" bind:value={wifi.name} /></label>
        <div class="two">
          <label>{t.security}<select bind:value={wifi.security}><option value="WPA">WPA, WPA2, WPA3</option><option value="WEP">WEP</option><option value="nopass">{t.open}</option></select></label>
          {#if wifi.security !== 'nopass'}
            <label>{t.wifiPassword}<input autocapitalize="off" autocomplete="off" spellcheck="false" bind:value={wifi.password} /></label>
          {/if}
        </div>
        <label class="check"><input type="checkbox" bind:checked={wifi.hidden} />{t.hidden}</label>
        {#if wifi.security !== 'nopass'}<p class="hint">{t.wifiNote}</p>{/if}
      {:else}
        <div class="two">
          {#each CONTACT_FIELDS as field}
            <label>{t[field]}<input type={INPUTS[field]?.type ?? 'text'} autocomplete="off" bind:value={contact[field]} /></label>
          {/each}
        </div>
      {/if}

      <fieldset>
        <legend>{t.look}</legend>
        <label class="colour"><input type="color" bind:value={colours.dark} />{t.dark}</label>
        <label class="colour"><input type="color" bind:value={colours.light} />{t.light}</label>
        <div class="logo">
          <label class="btn line picker">{logo ? t.changeLogo : t.logo}
            <input type="file" accept="image/*" onchange={(e) => { addLogo(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
          </label>
          {#if logo}<button class="btn icon" title={t.removeLogo} aria-label={t.removeLogo} onclick={() => { logo = null; }}><Icon name="x" /></button>{/if}
        </div>
      </fieldset>
      {#if logoError}<p class="hint bad" role="alert">{logoError}</p>{/if}
    </div>

    <div class="result">
      {#if picture}
        <img src={picture} alt={t.code} class={{ bad: verdict === 'bad' }} />
        {#if kind === 'link'}<p class="says">{payload}</p>{/if}
      {:else}
        <div class="blank"><Icon name="qr" size={40} /><p>{t.placeholder}</p></div>
      {/if}
      <p class={['verdict', (tooLong || problem || verdict === 'bad') && 'bad', verdict]} role="status">
        {#if tooLong}{t.tooLong}
        {:else if problem}{problems[problem]}
        {:else if verdict}{t[verdict]}
        {:else if code}{t.checking}{/if}
      </p>
      {#if problem}<button class="btn line" onclick={() => attempt++}>{retry}</button>{/if}
    </div>
  </div>
  <div class="foot">
    <button class="btn" onclick={example}><Icon name="spark" />{t.example}</button>
    {#if touched}<button class="btn" onclick={clear}>{t.clear}</button>{/if}
    <button class="btn line svg" disabled={!usable} onclick={saveSvg}>{t.svg}</button>
    <button class="btn primary" disabled={!usable} onclick={savePng}>{t.png}<Icon name="download" /></button>
  </div>
</div>

<style>
  .cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 440px; }
  .form { display: flex; flex-direction: column; gap: 18px; padding: 22px 24px 24px; border-right: 1px solid var(--line); }
  label { display: grid; gap: 6px; font-size: 15px; font-weight: 500; }
  label :is(input:not([type]), input[type='text'], input[type='url'], input[type='tel'], input[type='email'], select, textarea) { width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--bg); color: var(--ink); font: 400 16px/1.5 var(--sans); }
  textarea { resize: vertical; }
  ::placeholder { color: var(--muted); }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .check { display: flex; font-weight: 400; }
  .hint { color: var(--muted); font-size: 14px; }

  fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; margin: auto 0 0; padding: 18px 0 0; border: 0; border-top: 1px solid var(--line); }
  legend { float: left; width: 100%; padding: 0; font-size: 15px; font-weight: 600; }
  .colour { display: flex; align-items: center; gap: 9px; font-weight: 400; cursor: pointer; }
  .colour input { width: 32px; height: 32px; padding: 0; border: 1px solid var(--line-strong); border-radius: 6px; background: none; cursor: pointer; overflow: hidden; }
  .colour input::-webkit-color-swatch-wrapper { padding: 0; } .colour input::-webkit-color-swatch { border: 0; }
  .logo { display: flex; align-items: center; gap: 2px; }

  .result { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-width: 0; padding: 24px; text-align: center; }
  .result img { width: min(100%, 300px); border: 1px solid var(--line); border-radius: 8px; }
  .result img.bad { opacity: 0.45; }
  .blank { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; width: min(100%, 300px); aspect-ratio: 1; border: 1px dashed var(--line-strong); border-radius: 8px; color: var(--muted); }
  .says { max-width: 100%; max-height: 4.6em; overflow: auto; color: var(--muted); font-size: 14px; overflow-wrap: anywhere; }
  .verdict { min-height: 1.55em; max-width: 44ch; font-size: 15px; font-weight: 500; text-wrap: balance; }
  .verdict.good { color: var(--brand); } .verdict.weak { color: light-dark(#8a4b08, #eab676); }
  .bad:not(img) { color: light-dark(#b42318, #ff9d92); }

  .svg { margin-left: auto; min-height: 46px; padding-inline: 18px; }
  .svg + .primary { margin-left: 8px !important; }

  @media (max-width: 800px) {
    .cols { grid-template-columns: minmax(0, 1fr); }
    .form { padding: 14px 14px 20px; border-right: 0; border-bottom: 1px solid var(--line); }
  }
  @media (max-width: 700px) { .svg { order: -1; width: 100%; } .svg + .primary { margin: 0 !important; } .foot { gap: 8px !important; } }
  @media (max-width: 480px) { .two { grid-template-columns: minmax(0, 1fr); } }
</style>
