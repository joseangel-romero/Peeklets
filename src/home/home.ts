import { fill } from '@/site/i18n';
import { followPointer, type Mood } from '@/site/mascots';
import { kindOf, type Kind } from '@/site/tools';

const all = <T extends Element>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];
const status = document.getElementById('status')!;
const showAll = document.getElementById('all') as HTMLButtonElement;
const tiles = all<HTMLElement>('.tile');
const cast = all<HTMLElement>('.cast li');
const kinds = all<HTMLButtonElement>('[data-kind]');
const say = status.dataset as Record<'hint' | 'tap' | 'drop' | 'unknown' | 'one' | 'many' | 'ready' | 'none', string>;
const still = matchMedia('(prefers-reduced-motion: reduce)');

const setMood = (el: Element, mood: Mood) => el.querySelector('.mk')!.setAttribute('data-mood', mood);
const accepts = (tile: HTMLElement, kind: Kind) => tile.dataset.accepts!.split(' ').includes(kind);

// There is nothing to drop from on a touch screen.
const hint = matchMedia('(hover: none)').matches ? say.tap : say.hint;
status.textContent = hint;

let current: Kind | null = null;
let settle = 0;

/** Shows the tools for one kind of thing, or all of them. */
function show(kind: Kind | null) {
  current = kind;
  clearTimeout(settle);
  for (const button of kinds) button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
  const found = tiles.filter((tile) => !kind || accepts(tile, kind));
  for (const tile of tiles) {
    tile.hidden = !found.includes(tile);
    const link = tile.querySelector<HTMLAnchorElement>('[data-links]');
    if (link) link.href = JSON.parse(link.dataset.links!)[kind ?? ''];
  }
  for (const li of cast) {
    const chosen = found.some((tile) => tile.dataset.tool === li.dataset.tool);
    li.classList.toggle('away', !chosen);
    setMood(li, kind && chosen ? 'done' : 'idle');
  }
  if (kind) settle = window.setTimeout(() => cast.forEach((li) => setMood(li, 'idle')), 2400);
  showAll.hidden = !kind;
  if (!kind) { status.textContent = hint; return; }
  const ready = found.filter((tile) => 'ready' in tile.dataset).length;
  status.textContent = `${found.length === 1 ? say.one : fill(say.many, { n: found.length })}, ${ready ? fill(say.ready, { n: ready }) : say.none}.`;
}

for (const button of kinds) {
  button.addEventListener('click', () => {
    const kind = button.dataset.kind as Kind;
    show(kind === current ? null : kind);
  });
}
showAll.addEventListener('click', () => {
  show(null);
  document.getElementById('family')!.focus({ preventScroll: true });
});

for (const li of cast) {
  // A tile hidden by the filter cannot be scrolled to.
  li.querySelector('a')!.addEventListener('click', () => { if (current) show(null); });
  for (const type of ['pointerenter', 'focusin']) li.addEventListener(type, () => setMood(li, 'work'));
  for (const type of ['pointerleave', 'focusout']) li.addEventListener(type, () => setMood(li, 'idle'));
}

// Tools under construction sleep until somebody comes near.
for (const tile of tiles) {
  const rest: Mood = 'ready' in tile.dataset ? 'idle' : 'sleep';
  tile.addEventListener('pointerenter', () => setMood(tile, rest === 'sleep' ? 'idle' : 'work'));
  tile.addEventListener('pointerleave', () => setMood(tile, rest));
}

// Dropping a file only looks at its name and type.
let depth = 0;
const dragging = (on: boolean) => {
  if (!on) depth = 0;
  document.body.classList.toggle('dragging', on);
};
const hasFile = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
addEventListener('dragenter', (e) => {
  if (!hasFile(e)) return;
  if (++depth === 1) { dragging(true); status.textContent = say.drop; cast.forEach((li) => { li.classList.remove('away'); setMood(li, 'oops'); }); }
});
addEventListener('dragover', (e) => { if (hasFile(e)) e.preventDefault(); });
addEventListener('dragleave', (e) => { if (hasFile(e) && --depth <= 0) { dragging(false); show(current); } });
addEventListener('drop', (e) => {
  if (!hasFile(e)) return;
  e.preventDefault();
  dragging(false);
  const file = e.dataTransfer!.files[0];
  const kind = file ? kindOf(file.name, file.type) : null;
  show(kind);
  if (!kind) status.textContent = say.unknown;
  document.querySelector('.finder')!.scrollIntoView({ block: 'nearest' });
});

followPointer();

// Now and then, one of them does its thing.
setInterval(() => {
  if (still.matches || document.hidden || current || depth) return;
  const li = cast[Math.floor(Math.random() * cast.length)];
  if (li.matches(':hover, :focus-within')) return;
  setMood(li, 'work');
  setTimeout(() => { if (!li.matches(':hover, :focus-within') && !current && !depth) setMood(li, 'idle'); }, 1800);
}, 3200);
