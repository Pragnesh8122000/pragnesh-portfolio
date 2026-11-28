// The real AI Bestie recording (34 s, with sound). "Hear it talk" in the hero opens it in a modal <dialog> and
// starts it. "Keep playing while I scroll" turns the same dialog into a small non-modal player docked in the
// corner, so the video carries on while the visitor reads; the expand button brings it back to full size.
// Nothing is fetched until the first click (no src or poster in the markup). Only one voice plays at a time:
// the recording and the simulated console demo tell each other to stop through a "voice:solo" event.
const dialog = document.getElementById('demo-player');
const openers = [...document.querySelectorAll('[data-demo-open]')];
const SRC = '/demo/ai-bestie-demo.mp4';
const POSTER = '/demo/ai-bestie-demo.jpg';
const ME = 'recording';

if (dialog && typeof HTMLDialogElement === 'function' && 'showModal' in HTMLDialogElement.prototype) {
  const video = dialog.querySelector('video');
  const button = (name) => dialog.querySelector(`[data-dp="${name}"]`);
  const dockButton = button('dock');
  const expandButton = button('expand');
  let opener;
  // close() then show()/showModal() switches mode; the close event that follows is not a real close
  let switching = false;

  const load = () => {
    if (video.src) return;
    video.poster = POSTER;
    video.src = SRC;
  };

  const setMode = (mode) => {
    dialog.dataset.mode = mode;
    dockButton.hidden = mode === 'dock';
    expandButton.hidden = mode !== 'dock';
  };

  const reopen = (modal) => {
    if (dialog.open) {
      switching = true;
      dialog.close();
    }
    setMode(modal ? 'modal' : 'dock');
    if (modal) dialog.showModal();
    else dialog.show();
  };

  const play = () => video.play().catch(() => {});

  openers.forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => {
      opener = b;
      load();
      reopen(true);
      openers.forEach((o) => o.setAttribute('aria-expanded', 'true'));
      dockButton.focus();
      play();
    });
  });

  dockButton.addEventListener('click', () => {
    reopen(false);
    expandButton.focus({ preventScroll: true });
    if (video.paused && !video.ended) play();
  });
  expandButton.addEventListener('click', () => {
    reopen(true);
    dockButton.focus();
  });
  button('close').addEventListener('click', () => dialog.close());

  // a click on the backdrop lands on the dialog itself, outside the panel
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && dialog.dataset.mode === 'modal') dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (switching) {
      switching = false;
      return;
    }
    const docked = dialog.dataset.mode === 'dock';
    video.pause();
    setMode('modal');
    openers.forEach((o) => o.setAttribute('aria-expanded', 'false'));
    // from the corner player the visitor is somewhere down the page: don't jump them back to the hero
    if (opener && (!docked || dialog.contains(document.activeElement) || document.activeElement === document.body)) {
      opener.focus({ preventScroll: docked });
    }
  });

  // the docked player gets out of the way once the recording has finished
  video.addEventListener('ended', () => {
    if (dialog.open && dialog.dataset.mode === 'dock') dialog.close();
  });

  video.addEventListener('play', () => document.dispatchEvent(new CustomEvent('voice:solo', { detail: ME })));
  document.addEventListener('voice:solo', (event) => {
    if (event.detail !== ME && !video.paused) video.pause();
  });
} else {
  openers.forEach((b) => { b.hidden = true; });
}
