/** Lets people choose how much room a tool takes: an edge to drag, and a view with nothing else around. */
export function makeRoom() {
  const stage = document.querySelector<HTMLElement>('.stage[data-fills]');
  const grip = stage?.querySelector<HTMLElement>('.grip');
  const button = document.querySelector<HTMLButtonElement>('.expand');
  if (!stage || !grip || !button) return;

  const LEAST = 320;
  const MOST = 4000;
  const STEP = 40;
  const KEY = `peeklets:${stage.dataset.tool}:height`;
  const current = () => stage.querySelector('.tool')?.getBoundingClientRect().height ?? 0;

  /** Without a height, the tool goes back to that of the window. */
  function set(height: number | null) {
    if (height === null) stage!.style.removeProperty('--chosen');
    else {
      const value = Math.round(Math.max(LEAST, Math.min(MOST, height)));
      stage!.style.setProperty('--chosen', `${value}px`);
      grip!.setAttribute('aria-valuenow', String(value));
    }
  }
  function keep() {
    const height = parseInt(stage!.style.getPropertyValue('--chosen'));
    try { if (height) localStorage.setItem(KEY, String(height)); else localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  }
  /** Text boxes that were resized on their own follow the tool again. */
  const release = () => { for (const area of stage!.querySelectorAll('textarea')) area.style.height = ''; };

  grip.setAttribute('aria-valuemin', String(LEAST));
  grip.setAttribute('aria-valuemax', String(MOST));
  grip.setAttribute('aria-valuenow', String(Math.round(innerHeight)));
  try {
    const saved = Number(localStorage.getItem(KEY));
    if (saved >= LEAST && saved <= MOST) set(saved);
  } catch { /* storage blocked */ }

  let drag: { from: number; height: number; y: number; moved: boolean } | null = null;
  const follow = () => { if (drag) set(drag.height + drag.y + scrollY - drag.from); };
  function creep() {
    if (!drag) return;
    // The edge starts at the bottom of the window. Holding it there makes the page advance.
    if (drag.moved && drag.y > innerHeight - 24) { scrollBy({ top: 10, behavior: 'instant' }); follow(); }
    requestAnimationFrame(creep);
  }
  grip.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    grip.focus({ preventScroll: true });
    grip.setPointerCapture(e.pointerId);
    drag = { from: e.clientY + scrollY, height: current(), y: e.clientY, moved: false };
    grip.classList.add('on');
    requestAnimationFrame(creep);
  });
  grip.addEventListener('pointermove', (e) => {
    if (!drag) return;
    // A click, or the first half of a double one, is not a change.
    if (!drag.moved && Math.abs(e.clientY + scrollY - drag.from) < 3) return;
    if (!drag.moved) { drag.moved = true; release(); }
    drag.y = e.clientY;
    follow();
  });
  grip.addEventListener('lostpointercapture', () => {
    if (drag?.moved) keep();
    drag = null;
    grip.classList.remove('on');
  });
  grip.addEventListener('dblclick', () => { release(); set(null); keep(); });
  grip.addEventListener('keydown', (e) => {
    const by = { ArrowDown: STEP, ArrowUp: -STEP, PageDown: STEP * 5, PageUp: -STEP * 5 }[e.key];
    if (by) { const height = current(); release(); set(height + by); }
    else if (e.key === 'Enter') { release(); set(null); }
    else return;
    e.preventDefault();
    keep();
    grip.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });

  const label = button.querySelector('span')!;
  let before = 0;
  function expand(on: boolean) {
    if (on) before = scrollY;
    document.documentElement.toggleAttribute('data-expanded', on);
    button!.setAttribute('aria-pressed', String(on));
    label.textContent = (on ? button!.dataset.reduce : button!.dataset.expand)!;
    scrollTo({ top: on ? 0 : before, behavior: 'instant' });
  }
  const expanded = () => document.documentElement.hasAttribute('data-expanded');
  button.addEventListener('click', () => expand(!expanded()));
  // Before anything else reacts: Escape first closes whatever is open, or leaves a field.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !expanded() || e.isComposing) return;
    if (document.querySelector('dialog[open], .tool .menu > [aria-expanded="true"]')) return;
    if ((e.target as Element).closest('select, input:not([type=checkbox], [type=radio], [type=range], [type=file])')) return;
    expand(false);
    button.focus({ preventScroll: true });
  }, true);
  // On a small screen there is nothing to expand, nor a button to go back.
  matchMedia('(max-width: 700px)').addEventListener('change', (e) => { if (e.matches && expanded()) expand(false); });
}
