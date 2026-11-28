// D3/R2 the contact ending: a live Bengaluru clock beside "Open to roles", a Copy button for the email address,
// and the "Let's talk" band, which only moves while it is on screen.
const time = document.querySelector('.local-time');
if (time) {
  const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  const tick = () => {
    const now = new Date();
    time.textContent = `${format.format(now)} `;
    time.dateTime = now.toISOString();
  };
  tick();
  time.hidden = false;
  // update on the minute
  setTimeout(() => { tick(); setInterval(tick, 60000); }, 60000 - (Date.now() % 60000));
}

const copy = document.querySelector('.copy-email');
const status = document.querySelector('.copy-status');
if (copy && navigator.clipboard?.writeText) {
  copy.hidden = false;
  let reset = 0;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      copy.textContent = 'Copied';
      if (status) status.textContent = 'Email address copied.';
    } catch {
      if (status) status.textContent = 'Copy didn’t work. Select the address instead.';
    }
    clearTimeout(reset);
    reset = setTimeout(() => {
      copy.textContent = 'Copy';
      if (status) status.textContent = '';
    }, 2200);
  });
}

const band = document.querySelector('.talk');
if (band) {
  new IntersectionObserver(([entry]) => band.toggleAttribute('data-run', entry.isIntersecting)).observe(band);
}
