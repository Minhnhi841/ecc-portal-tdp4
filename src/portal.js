(() => {
  const dialog = document.querySelector('dialog');
  let opener;
  for (const item of document.querySelectorAll('[data-chat]')) {
    item.addEventListener('click', () => {
      if (dialog.open) return;
      opener = item;
      dialog.showModal();
      dialog.querySelector('button').focus();
    });
  }
  dialog.addEventListener('close', () => opener?.focus());
  const services = [...document.querySelectorAll('[data-service]')];
  const empty = document.querySelector('[data-service-empty]');
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    let upcoming = Infinity;
    let visible = 0;
    for (const card of services) {
      const start = card.dataset.start ? Date.parse(card.dataset.start) : -Infinity;
      const end = card.dataset.end ? Date.parse(card.dataset.end) : Infinity;
      card.hidden = !(start <= now && now < end);
      if (!card.hidden) visible++;
      for (const boundary of [start, end]) if (boundary > now) upcoming = Math.min(upcoming, boundary);
    }
    if (empty) empty.hidden = visible > 0;
    if (Number.isFinite(upcoming)) timer = setTimeout(refresh, Math.max(1, Math.min(2147483647, upcoming - now)));
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
})();

// Navigation stays available without scripting.
for (const toggle of document.querySelectorAll('.menu')) {
  const bar = toggle.parentElement;
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const close = () => toggle.setAttribute('aria-expanded', 'false');
  toggle.hidden = false;
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(!isOpen())));
  bar.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      close();
      toggle.focus();
    }
  });
  bar.addEventListener('focusout', event => {
    if (!bar.contains(event.relatedTarget)) close();
  });
  document.addEventListener('click', event => {
    if (!bar.contains(event.target)) close();
  });
  window.addEventListener('pageshow', close);
}
