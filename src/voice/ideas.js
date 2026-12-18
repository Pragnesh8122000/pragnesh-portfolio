// Nine design ideas (Dec 2026), the parts that need script. Styles live in ideas.css.
// I1 a waveform rule of the logo's bars opens each main section and grows in when it arrives.
// I2 + I3 the GitHub strip under the hero: a year of public commits as squares. When it first comes into view
//   the squares draw in week by week, turn into a voice waveform, spell "pragnesh", then settle back.
//   Tapping or clicking the strip plays it again. Under reduced motion it just shows the squares.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.22, 1, .36, 1)';

// ------------------------------------------------------------------ I1 waveform rules
const rules = [];
for (const wrap of document.querySelectorAll('#craft > .wrap, #projects > .wrap, #systems > .wrap, #about > .wrap')) {
  const rule = document.createElement('div');
  rule.className = 'bar-rule';
  rule.setAttribute('aria-hidden', 'true');
  rule.innerHTML = Array.from({ length: 90 }, (_, i) => {
    const h = 4 + Math.round(13 * Math.abs(Math.sin(i * 0.47) * Math.cos(i * 0.13 + 1)));
    return `<i style="--h:${h}px;--i:${i}"></i>`;
  }).join('');
  wrap.prepend(rule);
  rules.push(rule);
}
const ruleSeen = new IntersectionObserver((entries) => {
  for (const entry of entries) if (entry.isIntersecting) { entry.target.setAttribute('data-on', ''); ruleSeen.unobserve(entry.target); }
}, { threshold: 0.6 });
rules.forEach((rule) => ruleSeen.observe(rule));

// ------------------------------------------------------------------ I2 + I3 GitHub strip
const FONT = {
  p: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  r: ['00000', '10110', '11001', '10000', '10000', '10000', '10000'],
  a: ['00000', '01110', '00001', '01111', '10001', '10011', '01101'],
  g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
  n: ['00000', '10110', '11001', '10001', '10001', '10001', '10001'],
  e: ['00000', '01110', '10001', '11111', '10000', '10001', '01110'],
  s: ['00000', '01111', '10000', '01110', '00001', '00001', '11110'],
  h: ['10000', '10000', '10110', '11001', '10001', '10001', '10001'],
};
const NAME = [...'pragnesh'].flatMap((ch, ci) =>
  FONT[ch].flatMap((row, y) => [...row].flatMap((on, x) => (on === '1' ? [[ci * 6 + x, y]] : []))));
const LEVELS = ['color-mix(in srgb, var(--line) 70%, transparent)', '#b9c8ff', '#7d95ff', '#3f5fd6', '#2346bd'];

const strip = document.querySelector('[data-gh]');
if (strip) setUpStrip(strip).catch(() => strip.remove());

async function setUpStrip(strip) {
  const res = await fetch('/github-activity.json');
  if (!res.ok) throw new Error('no activity data');
  const data = await res.json();
  if (!Array.isArray(data.days) || !data.days.length) throw new Error('empty activity data');
  strip.querySelector('.gh-count').textContent = `${Number(data.total) || 0} ${String(data.label || 'public commits in the last year')}`;
  strip.hidden = false;

  const field = strip.querySelector('.gh-field');
  let cells = [];
  let states;
  let running = 0;

  const level = (n) => (n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);

  function layout() {
    const W = field.clientWidth;
    const H = field.clientHeight;
    const weeks = Math.ceil(data.days.length / 7);
    const cols = Math.min(weeks, W < 420 ? 26 : 52);
    const days = data.days.slice((weeks - cols) * 7);
    const step = Math.min(W / cols, H / 7);
    const size = Math.max(3, step - 2);
    const top = (H - step * 7) / 2;

    const grid = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) {
      const n = days[c * 7 + r];
      grid.push({ x: c * step, y: top + r * step, o: n === undefined ? 0 : 1, c: LEVELS[level(n ?? 0)], col: c });
    }
    // the waveform: each week's column rises by its total commits, centred like an audio track
    const totals = Array.from({ length: cols }, (_, c) => days.slice(c * 7, c * 7 + 7).reduce((a, b) => a + b, 0));
    const peak = Math.max(1, ...totals);
    const wave = grid.map((g, i) => {
      const r = i % 7;
      const h = Math.max(1, Math.round(1 + 6 * Math.sqrt(totals[g.col] / peak)));
      const y0 = top + ((7 - h) / 2) * step;
      return { x: g.x, y: y0 + r * step, o: r < h ? 1 : 0, c: '#2346bd', col: g.col };
    });
    // the name in square letters, centred
    const wstep = Math.min(step * 1.2, W / 48);
    const wx = (W - 47 * wstep) / 2;
    const wy = (H - 7 * wstep) / 2;
    const name = grid.map((g, i) => (i < NAME.length
      ? { x: wx + NAME[i][0] * wstep, y: wy + NAME[i][1] * wstep, o: 1, c: 'var(--ink)', col: g.col }
      : { ...g, o: 0 }));

    field.replaceChildren();
    cells = grid.map((g) => {
      const cell = document.createElement('i');
      cell.className = 'gh-cell';
      cell.style.width = cell.style.height = `${size}px`;
      place(cell, g);
      field.append(cell);
      return cell;
    });
    states = { grid, wave, name };
  }

  function place(cell, s) {
    cell.style.transform = `translate(${s.x}px, ${s.y}px)`;
    cell.style.opacity = s.o;
    cell.style.setProperty('--c', s.c);
  }

  function moveTo(target, duration) {
    return Promise.all(cells.map((cell, i) => {
      const s = target[i];
      const anim = cell.animate(
        [{ transform: `translate(${s.x}px, ${s.y}px)`, opacity: s.o, background: s.c }],
        { duration, delay: s.col * 9, easing: EASE, fill: 'forwards' });
      return anim.finished.then(() => { place(cell, s); cell.style.background = s.c; anim.cancel(); }, () => {});
    }));
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function play() {
    if (still.matches) return;
    const run = ++running;
    const live = () => run === running;
    layout();
    await Promise.all(cells.map((cell, i) => cell.animate(
      [{ opacity: 0, transform: `translate(${states.grid[i].x}px, ${states.grid[i].y + 6}px)` }, {}],
      { duration: 320, delay: states.grid[i].col * 16, easing: EASE, fill: 'backwards' }).finished.catch(() => {})));
    await wait(900); if (!live()) return;
    await moveTo(states.wave, 800);
    await wait(1100); if (!live()) return;
    await moveTo(states.name, 900);
    await wait(1700); if (!live()) return;
    await moveTo(states.grid, 800);
  }

  layout();
  let width = field.clientWidth;
  new ResizeObserver(() => {
    if (Math.abs(field.clientWidth - width) < 2) return;
    width = field.clientWidth;
    running++;
    layout();
  }).observe(field);

  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    setTimeout(play, 400);
  }, { threshold: 0.5 });
  seen.observe(field);
  field.addEventListener('click', play);
}
