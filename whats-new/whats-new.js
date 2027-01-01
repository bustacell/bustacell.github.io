/* What's new: filters that live in the address (?type=film&game=ut99), so a view can be shared.
 * The list itself is plain HTML written by scripts/build-news.mjs. */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');

  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const $ = (id) => document.getElementById(id);
  const buttons = { type: [...document.querySelectorAll('button[data-type]')], game: [...document.querySelectorAll('button[data-game]')] };
  const items = [...document.querySelectorAll('.wn-item')].map((el) => ({
    el, type: el.dataset.types.split(' '), game: el.dataset.games.split(' '),
  }));
  const groups = [...document.querySelectorAll('.wn-day'), ...document.querySelectorAll('.wn-month')];
  const state = { type: 'all', game: 'all' };

  const readAddress = () => {
    const params = new URLSearchParams(location.search);
    for (const key of ['type', 'game']) {
      const value = (params.get(key) || 'all').toLowerCase();
      state[key] = buttons[key].some((b) => b.dataset[key] === value) ? value : 'all';
    }
  };
  const address = () => {
    const url = new URL(location.href);
    for (const key of ['type', 'game']) {
      if (state[key] === 'all') url.searchParams.delete(key);
      else url.searchParams.set(key, state[key]);
    }
    url.hash = '';
    return url.href;
  };
  const show = () => {
    let count = 0;
    for (const it of items) {
      const on = ['type', 'game'].every((key) => state[key] === 'all' || it[key].includes(state[key]));
      it.el.hidden = !on;
      if (on) count++;
    }
    for (const g of groups) g.hidden = !g.querySelector('.wn-item:not([hidden])');
    for (const key of ['type', 'game']) {
      for (const b of buttons[key]) b.setAttribute('aria-pressed', String(b.dataset[key] === state[key]));
    }
    const filtered = state.type !== 'all' || state.game !== 'all';
    $('status').textContent = filtered ? `${count} of ${items.length} updates` : `${items.length} updates`;
    $('reset').hidden = !filtered;
    $('empty').hidden = count > 0;
  };
  /** A link to one update must work even when the filter in the same address hides it. */
  const revealTarget = () => {
    const el = location.hash && document.getElementById(location.hash.slice(1));
    if (!el || !el.closest('#list')) return;
    if (el.closest('[hidden]')) {
      state.type = state.game = 'all';
      history.replaceState(null, '', address() + location.hash);
      show();
    }
    el.scrollIntoView({ behavior: 'instant' });
  };
  const choose = (next) => {
    Object.assign(state, next);
    if (address() !== location.href) history.pushState(null, '', address());
    show();
  };

  for (const key of ['type', 'game']) {
    for (const b of buttons[key]) b.addEventListener('click', () => choose({ [key]: b.dataset[key] }));
  }
  $('reset').addEventListener('click', () => {
    choose({ type: 'all', game: 'all' });
    buttons.type[0].focus();
  });

  const copy = $('copy');
  const copyLabel = copy.textContent;
  let copyTimer;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address());
      copy.textContent = 'Link copied';
    } catch {
      copy.textContent = 'Copy it from the address bar';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = copyLabel; }, 2500);
  });

  addEventListener('popstate', () => { readAddress(); show(); revealTarget(); });
  readAddress();
  show();
  revealTarget();
})();
