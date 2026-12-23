// Native disclosures keep the navigation reachable with the keyboard.
(() => {
  const header = document.querySelector('.shop-header');
  if (!header) return;
  const menu = header.querySelector('.shop-menu');
  const nav = header.querySelector('.shop-links');
  const groups = [...nav.querySelectorAll('details')];
  const compact = matchMedia('(max-width: 930px)');

  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open) groups.forEach(group => group.open = false);
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  groups.forEach(group => {
    group.addEventListener('toggle', () => {
      if (group.open) groups.forEach(other => { if (other !== group) other.open = false; });
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = groups.find(group => group.open);
    if (open) {
      open.open = false;
      open.querySelector('summary').focus();
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  compact.addEventListener('change', () => setMenu(false));

  // A choice on a service detail page should carry through to its quote.
  const svc = document.body.dataset.service;
  const search = new URLSearchParams(location.search);
  const quoteLinks = [...document.querySelectorAll('a[href*="quote.html"]')];
  for (const anchor of quoteLinks) {
    const url = new URL(anchor.href);
    if (url.origin !== location.origin || url.pathname !== '/quote.html') continue;
    if (svc && !url.searchParams.has('audience') && !url.searchParams.has('service')) url.searchParams.set('service', svc);
    for (const key of ['year','make','model']) {
      if (search.get(key)) url.searchParams.set(key, search.get(key));
    }
    anchor.href = url.pathname + url.search + url.hash;
  }
})();
