// Two pointer touches, mouse and trackpad only, never under reduced motion.
// M1 spotlight: a soft glow follows the pointer across any [data-spot] card (work cases, project cards, the
//   production tiles). The glow is CSS (::after on the card); this file only feeds it the pointer position.
// M2 magnet: the main buttons ([data-magnet]) lean up to 6px toward a pointer that comes within reach, and
//   settle back when it leaves.
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const still = matchMedia('(prefers-reduced-motion: reduce)');

if (fine.matches) {
  const REACH = 90;
  const PULL = 6;
  const magnets = [...document.querySelectorAll('[data-magnet]')];
  let event = null;
  let frame = 0;

  const step = () => {
    frame = 0;
    if (!event) return;
    const { clientX: x, clientY: y, target } = event;
    const card = target.closest?.('[data-spot]');
    if (card) {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(x - box.left).toFixed(0)}px`);
      card.style.setProperty('--my', `${(y - box.top).toFixed(0)}px`);
    }
    if (still.matches) return;
    magnets.forEach((button) => {
      const box = button.getBoundingClientRect();
      if (!box.width) return;
      // distance from the pointer to the button's edge, so wide buttons pull as readily as narrow ones
      const dx = x - Math.min(Math.max(x, box.left), box.right);
      const dy = y - Math.min(Math.max(y, box.top), box.bottom);
      const gap = Math.hypot(dx, dy);
      if (gap > REACH) {
        if (button.style.translate) button.style.translate = '';
        return;
      }
      const k = (1 - gap / REACH) * PULL;
      const cx = x - (box.left + box.width / 2);
      const cy = y - (box.top + box.height / 2);
      const len = Math.hypot(cx, cy) || 1;
      button.style.translate = `${((cx / len) * k).toFixed(1)}px ${((cy / len) * k).toFixed(1)}px`;
    });
  };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    event = e;
    if (!frame) frame = requestAnimationFrame(step);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => magnets.forEach((b) => { b.style.translate = ''; }));
  still.addEventListener('change', () => magnets.forEach((b) => { b.style.translate = ''; }));
}
