// E1 "What I handle in production": each tile holds a small picture of what it names. While the section is on
// screen, one tile at a time plays its picture (a highlight that walks the grid every few seconds, like a turn
// moving through the trace). Hovering or focusing a tile plays that one and holds the walk. The walk stops off
// screen, under a covering chapter, and under reduced motion, where every picture rests in its finished state.
const grid = document.querySelector('.craft-grid');
const still = matchMedia('(prefers-reduced-motion: reduce)');

if (grid) {
  const tiles = [...grid.children];
  const section = grid.closest('section');
  const STEP_MS = 3200;
  let index = -1;
  let timer = 0;
  let visible = false;
  let held = null;

  const show = (tile) => {
    tiles.forEach((t) => t.toggleAttribute('data-active', t === tile));
  };
  const next = () => {
    if (held || section.hasAttribute('data-covered')) return;
    index = (index + 1) % tiles.length;
    show(tiles[index]);
  };
  const run = () => {
    clearInterval(timer);
    timer = 0;
    if (!visible || still.matches) {
      show(null);
      return;
    }
    next();
    timer = setInterval(next, STEP_MS);
  };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }, { threshold: 0.35 }).observe(grid);

  const hold = (tile) => {
    if (still.matches) return;
    held = tile;
    if (tile) {
      index = tiles.indexOf(tile);
      show(tile);
    }
  };
  tiles.forEach((tile) => {
    tile.addEventListener('pointerenter', () => hold(tile));
    tile.addEventListener('pointerleave', () => hold(null));
  });
  grid.addEventListener('focusin', (e) => hold(e.target.closest('.craft-tile')));
  grid.addEventListener('focusout', () => hold(null));
  still.addEventListener('change', run);
}
