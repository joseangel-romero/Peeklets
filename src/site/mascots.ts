import type { ToolId } from './tools';

/** idle: waiting. work: busy. done: finished. oops: error. sleep: not available yet. */
export type Mood = 'idle' | 'work' | 'done' | 'oops' | 'sleep';

/** Every mascot shares these eyes: that is what makes them a family. */
const eyes = (a: number, b: number, y: number, r = 9, lid = '#14171a') => {
  const each = (draw: (x: number) => string) => draw(a) + draw(b);
  return `<g class="mk-open">${each((x) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.2}" fill="#fff"/>`)}<g class="mk-pupils">${
    each((x) => `<circle cx="${x}" cy="${y + 1}" r="${r * 0.58}" fill="#14171a"/><circle cx="${x + 2}" cy="${y - 2}" r="${r * 0.2}" fill="#fff"/>`)}</g></g>`
    + `<g fill="none" stroke="${lid}" stroke-width="4" stroke-linecap="round"><path class="mk-happy" d="${each((x) => `M${x - 7} ${y + 3}q7-10 14 0`)}"/><path class="mk-asleep" d="${each((x) => `M${x - 7} ${y}q7 7 14 0`)}"/></g>`;
};
const smile = (x: number, y: number) => `<path d="M${x - 6} ${y}q6 6 12 0" fill="none" stroke="#14171a" stroke-width="3" stroke-linecap="round"/>`;

// Drawn on a 120 × 100 sheet whose lower edge is the bar they peek over. Bodies go
// on to y=140 so that no gap shows when they jump. `mk-t` marks the part that tells
// what the tool does; mascots.css moves it while working.
const art: Record<ToolId, string> = {
  diffalyze: `<g class="mk-t"><path d="M37 40V22" stroke="#d9402f" stroke-width="5"/><path d="M27 17h20" stroke="#f0604d" stroke-width="8" stroke-linecap="round"/></g><g class="mk-t mk-t2"><path d="M83 40V22" stroke="#0b7a3b" stroke-width="5"/><path d="M73 15h20M83 5v20" stroke="#1fa855" stroke-width="8" stroke-linecap="round"/></g><path d="M60 32H42Q12 32 12 64v76h48z" fill="#f0604d"/><path d="M60 32h18q30 0 30 32v76H60z" fill="#1fa855"/>${eyes(43, 77, 60, 10.5)}${smile(60, 75)}`,
  puff: `<g class="mk-t"><path d="M54 24h12l4-9H50z" fill="#1762c4"/><circle cx="60" cy="66" r="43" fill="#3f93f7"/><path d="M28 55q5-21 25-26" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>${eyes(47, 73, 64)}${smile(60, 81)}</g>`,
  blot: `<circle cx="33" cy="42" r="9" fill="#5d4a75"/><circle cx="87" cy="42" r="9" fill="#5d4a75"/><path d="M20 140V72q0-40 40-40t40 40v68z" fill="#7a639a"/>${eyes(45, 75, 63)}<ellipse cx="60" cy="78" rx="9" ry="6.500" fill="#ff9fb0"/><rect class="mk-t mk-ink" x="14" y="35" width="92" height="15" rx="2"/><path d="M8 140V97a11 11 0 0122 0v43zM90 140V97a11 11 0 0122 0v43z" fill="#ff9fb0"/>`,
  sheaf: `<path class="mk-t mk-t2" d="M30 24h52l16 16v100H30z" fill="#b93a2b"/><path class="mk-t" d="M24 30h52l16 16v94H24z" fill="#d94f3d"/><path d="M18 36h52l16 16v88H18z" fill="#f4705d"/><path d="M70 36l16 16H70z" fill="#ffd0c8"/><path d="M25 45h16" stroke="#e8edf0" stroke-width="5" stroke-linecap="round"/><path d="M25 45h16" stroke="#6b7680" stroke-width="2" stroke-linecap="round"/>${eyes(39, 65, 68)}${smile(52, 86)}`,
  comb: `<g fill="#bfe3ff" stroke="#8cc5ee" stroke-width="2"><g class="mk-t"><ellipse cx="24" cy="50" rx="19" ry="11" transform="rotate(28 24 50)"/></g><g class="mk-t mk-t2"><ellipse cx="96" cy="50" rx="19" ry="11" transform="rotate(-28 96 50)"/></g></g><path d="M48 32q-3-16-13-17M72 32q3-16 13-17" fill="none" stroke="#a37a12" stroke-width="4" stroke-linecap="round"/><path d="M60 26l34 19v95H26V45z" fill="#ffc93c"/><path d="M26 86h68v12H26zM26 110h68v12H26z" fill="#2b2618"/>${eyes(46, 74, 59)}${smile(60, 75)}`,
  braces: `<g fill="none" stroke="#0b7f6e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path class="mk-t" d="M27 42h-3q-8 0-8 8v8q0 8-9 8q9 0 9 8v8q0 8 8 8h3"/><path class="mk-t mk-t2" d="M93 42h3q8 0 8 8v8q0 8 9 8q-9 0-9 8v8q0 8-8 8h-3"/></g><rect x="29" y="32" width="62" height="108" rx="13" fill="#18b39b"/><rect x="36" y="42" width="48" height="34" rx="8" fill="#0a3f39"/>${eyes(49, 71, 59, 8, '#d8fff8')}${smile(60, 87)}`,
  hoot: `<path d="M24 24l24 14h24l24-14v116H24z" fill="#4856b8"/><circle cx="43" cy="59" r="18" fill="#dfe4ff"/><circle cx="77" cy="59" r="18" fill="#dfe4ff"/><g stroke="#4856b8" stroke-width="3" stroke-linecap="round"><path class="mk-t" d="M43 43v3M27 59h3M56 59h3M43 73v2"/><path class="mk-t" d="M77 43v3M61 59h3M90 59h3M77 73v2"/></g>${eyes(43, 77, 59, 10)}<path d="M54 74h12l-6 11z" fill="#ffb02e"/>`,
  quirk: `<rect x="20" y="22" width="80" height="118" rx="6" fill="#a970f5"/><g fill="#5f2cab"><path class="mk-t" d="M28 30h9v9h-9zM64 30h9v9h-9zM55 84h9v9h-9z"/><path class="mk-t mk-t2" d="M46 30h9v9h-9zM82 30h9v9h-9zM28 84h9v9h-9zM82 84h9v9h-9z"/></g><path d="M26 44h31v31H26zM63 44h31v31H63z" fill="#2d1457"/>${eyes(41.5, 78.5, 59, 9, '#ecdcff')}`,
  squawk: `<path d="M50 28q-7-18-19-15q10 5 9 20M60 26q0-20-11-23q5 11 2 24M69 28q5-13-1-21q-2 10-7 19" fill="#f2b632"/><path d="M22 140V64q0-38 38-38t38 38v76z" fill="#23a559"/><path d="M22 140V74q14 4 16 26v40zM98 140V74q-14 4-16 26v40z" fill="#1f7cf2"/>${eyes(44, 76, 56)}<path class="mk-t" d="M52 74h16q-1 11-8 17q-7-6-8-17z" fill="#d9572a"/><path d="M49 74q0-12 11-12t11 12z" fill="#ff7a45"/>`,
};

/** The mascot as an SVG string. Decorative: name the tool in text beside it. */
export const mascotSvg = (id: ToolId, mood: Mood = 'idle') =>
  `<svg class="mk" data-tool="${id}" data-mood="${mood}" viewBox="0 0 120 100" aria-hidden="true"><g class="mk-body">${art[id]}</g><g class="mk-zzz" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"><path d="M96 26h7l-7 8h7"/><path d="M107 11h6l-6 7h6"/></g></svg>`;

/** Standalone file for favicons: open eyes only, no animation. */
export const mascotIcon = (id: ToolId) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 0 100 100"><style>.mk-happy,.mk-asleep{display:none}.mk-ink{fill:#14171a}</style>${art[id]}</svg>`;

/** Changes the mood of the mascot in the heading of a tool. */
export const setMood = (mood: Mood) => document.querySelector('.hero .mk')?.setAttribute('data-mood', mood);

/** Makes the pupils of awake mascots follow the pointer. Returns a function that stops it. */
export function followPointer(root: ParentNode = document): () => void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let frame = 0;
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      for (const svg of root.querySelectorAll<SVGElement>('.mk')) {
        const box = svg.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) continue;
        const x = e.clientX - (box.left + box.width / 2), y = e.clientY - (box.top + box.height * 0.6);
        const reach = 3.5 * Math.min(1, Math.hypot(x, y) / 90) / (Math.hypot(x, y) || 1);
        svg.style.setProperty('--gx', `${x * reach}px`);
        svg.style.setProperty('--gy', `${y * reach}px`);
        svg.classList.add('mk-watching');
      }
    });
  };
  addEventListener('pointermove', move, { passive: true });
  return () => { cancelAnimationFrame(frame); removeEventListener('pointermove', move); };
}
