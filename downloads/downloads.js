/* Downloads page: picture tabs and the game filter. Works without this script, too (all cards and links are plain HTML). */
(() => {
  'use strict';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  $$('[data-stage]').forEach((stage) => {
    const img = stage.querySelector('.dl-pic img');
    const tabs = $$('[data-src]', stage);
    tabs.forEach((b) => b.addEventListener('click', () => {
      tabs.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      const next = new Image();
      next.onload = () => {
        if (b.getAttribute('aria-pressed') !== 'true') return;
        img.src = next.src;
        img.alt = b.dataset.alt;
      };
      next.src = b.dataset.src;
    }));
  });

  const games = $$('[data-game]');
  const cards = $$('.dl-card');
  const status = document.getElementById('dlStatus');
  const pick = (game) => {
    games.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.game === game)));
    cards.forEach((c) => {
      c.hidden = game !== 'all' && !c.dataset.games.split(' ').includes(game);
      $$('.dl-btn', c).forEach((a) => a.classList.toggle('is-other', game !== 'all' && a.dataset.era !== game));
    });
    document.getElementById('dlGrid').classList.toggle('is-filtered', game !== 'all');
    status.hidden = game !== 'ut4' && game !== 'ut99';
    if (game === 'ut4') {
      status.innerHTML = 'No ready-made file for UT4 yet. The <a href="../toolkit/ut4/">UT4 toolkit</a> contains DM-Parallax, an arena you can walk through without the game.';
    } else if (game === 'ut99') {
      status.innerHTML = 'For UT99 there is also <a href="#lumen">Lumen</a>, further up on this page.';
    }
  };
  games.forEach((b) => b.addEventListener('click', () => pick(b.dataset.game)));
})();
