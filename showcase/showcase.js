(() => {
  const cards = [...document.querySelectorAll('#channels article')];
  const search = document.querySelector('.filters input');
  const game = document.querySelector('.filters select');
  const results = document.querySelector('#results');
  const hint = results.textContent;

  function filter() {
    const words = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const card of cards) {
      const text = card.textContent.toLowerCase();
      card.hidden = (game.value && card.dataset.game !== game.value) ||
        !words.every(word => text.includes(word));
      if (!card.hidden) count++;
    }
    results.textContent = !count ? 'No channels found. Try another search or reset the filters.'
      : count === cards.length ? hint : count + ' of ' + cards.length + ' channels. ' + hint;
  }

  function update(clearHash = true) {
    filter();
    const url = new URL(location.href);
    if (clearHash) url.hash = '';
    for (const [key, value] of [['q', search.value.trim()], ['game', game.value]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, '', url);
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    search.value = (params.get('q') || '').slice(0, search.maxLength);
    game.value = params.get('game') || '';
    if (game.selectedIndex < 0) game.selectedIndex = 0;
    filter();
    const target = cards.find(card => '#' + card.id === location.hash);
    if (target?.hidden) {
      search.value = game.value = '';
      update(false);
      target.scrollIntoView();
    }
  }

  search.addEventListener('input', () => update());
  game.addEventListener('change', () => update());
  document.querySelector('#reset').addEventListener('click', () => {
    search.value = game.value = '';
    update();
    search.focus();
  });
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', restore);
  document.querySelector('.filters').hidden = false;
  restore();

  const surprise = document.querySelector('#surprise');
  surprise.addEventListener('click', () => {
    const choices = cards.filter(card => '#' + card.id !== location.hash);
    location.hash = choices[Math.floor(Math.random() * choices.length)].id;
  });
  surprise.hidden = false;

  const feature = document.querySelector('#feature');
  const image = feature.querySelector('img');
  const label = document.querySelector('#feature-label');
  const initialImage = image.src;
  const initialLabel = label.textContent;
  const first = cards.findIndex(card => card.querySelector('.scene').href === feature.href);
  let current = first;
  function step(direction) {
    current = (current + direction + cards.length) % cards.length;
    const card = cards[current];
    feature.href = card.querySelector('.scene').href;
    image.hidden = false;
    image.src = current === first ? initialImage : card.querySelector('.cover img').src;
    label.textContent = current === first ? initialLabel :
      card.querySelector('h3').firstChild.textContent.trim() + ' · ' +
      card.querySelector('strong').textContent.split(' · ').pop() + ' ↗';
  }
  const controls = document.querySelector('.controls');
  controls.firstElementChild.addEventListener('click', () => step(-1));
  controls.lastElementChild.addEventListener('click', () => step(1));
  controls.hidden = false;

  // Keep the text links usable even if an external image is blocked or removed.
  for (const img of document.querySelectorAll('main img[src^="https:"]')) {
    const fallback = () => {
      if (img.src.endsWith('/maxresdefault.jpg')) {
        img.src = img.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
      } else {
        img.hidden = true;
      }
    };
    const checkSize = () => {
      // YouTube sometimes serves a small placeholder for a missing thumbnail.
      if (!img.naturalWidth || (img.src.startsWith('https://i.ytimg.com/') && img.naturalWidth <= 120)) fallback();
    };
    img.addEventListener('error', fallback);
    img.addEventListener('load', checkSize);
    if (img.complete) checkSize();
  }
})();
