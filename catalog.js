(() => {
  const grid = document.querySelector('.shop-list .shop-tiles');
  const filters = [...document.querySelectorAll('.shop-filters button')];
  const cards = [...grid.children];
  const status = document.getElementById('shop-count');
  let visible = cards;
  function select(name) {
    filters.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.filter === name)));
    visible = cards.filter(card => {
      card.hidden = name !== 'all' && !card.dataset.category.split(' ').includes(name);
      return !card.hidden;
    });
    status.textContent = visible.length + ' results';
  }
  for (const btn of filters) btn.addEventListener('click', () => select(btn.dataset.filter));
  const filter = new URLSearchParams(location.search).get('filter');
  if (filters.some(btn => btn.dataset.filter === filter)) select(filter);
  const dialog = document.getElementById('shop-viewer');
  if (!dialog) return;
  let index = 0;
  function show(n) {
    index = (n + visible.length) % visible.length;
    const card = visible[index];
    const title = card.querySelector('span').textContent;
    document.getElementById('shop-preview').src = card.querySelector('img').src;
    document.getElementById('shop-caption').textContent = title;
    document.getElementById('shop-detail').href = card.dataset.page;
    document.getElementById('shop-position').textContent = title + ' · ' + (index+1) + ' of ' + visible.length;
  }
  for (const card of cards) card.addEventListener('click', () => {
    show(visible.indexOf(card));
    dialog.showModal();
  });
  document.getElementById('shop-prev').addEventListener('click', () => show(index-1));
  document.getElementById('shop-next').addEventListener('click', () => show(index+1));
  document.getElementById('shop-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(index-1);
    if (event.key === 'ArrowRight') show(index+1);
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
})();
