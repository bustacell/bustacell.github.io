/* Gnomon: plan highlights, picture comparison, bot paths, prompt per game.
 * Copy buttons and scroll effects come from toolkits.js, the agent selector from agent-picker.js. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NAMES = { ut99: 'UT99', ut2004: 'UT2004', ut3: 'UT3' };
  const press = (buttons, on) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

  /* ---- the plan: point at a part, it lights up ---- */
  const plan = $('#ideaPlan');
  const partButtons = $$('[data-show]');
  let pinned = '';
  const show = (part) => {
    plan.classList.toggle('has-focus', Boolean(part));
    $$('[data-part]', plan).forEach((g) => g.classList.toggle('is-on', g.dataset.part === part));
    partButtons.forEach((b) => b.classList.toggle('is-on', b.dataset.show === part));
  };
  const pin = (part) => {
    pinned = pinned === part ? '' : part;
    partButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === pinned)));
    show(pinned);
  };
  const point = (el, part) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(part); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(pinned); });
    el.addEventListener('click', () => pin(part));
  };
  partButtons.forEach((b) => point(b, b.dataset.show));
  $$('[data-part]', plan).forEach((g) => point(g, g.dataset.part));

  /* ---- comparison ---- */
  const box = $('#gnCompare');
  const wipe = $('#gnWipe');
  const range = $('#gnRange');
  const all = $('#gnAll');
  const modeBtn = $('#gnMode');
  const views = $$('[data-view]', box);
  const pics = { left: $('#gnLeft'), right: $('#gnRight') };
  const state = { view: 'hall', left: 'ut99', right: 'ut3' };
  const viewName = () => views.find((b) => b.dataset.view === state.view).textContent;

  function load(img, game) {
    const url = `img/${state.view}-${game}.webp`;
    img.alt = `${viewName()} in ${NAMES[game]}`;
    img.dataset.want = url;
    if (img.getAttribute('src') === url) return;
    const next = new Image();
    next.onload = () => { if (img.dataset.want === url) img.src = url; };
    next.src = url;
  }
  const slide = () => {
    wipe.style.setProperty('--p', range.value + '%');
    range.setAttribute('aria-valuetext', `${range.value} % ${NAMES[state.left]}, ${100 - range.value} % ${NAMES[state.right]}`);
  };
  function draw() {
    const wide = box.dataset.mode === 'all';
    wipe.hidden = wide;
    all.hidden = !wide;
    $$('.gn-side', box).forEach((g) => { g.hidden = wide; });
    if (wide) $$('figure', all).forEach((f) => load($('img', f), f.dataset.era));
    else ['left', 'right'].forEach((side) => load(pics[side], state[side]));
    $$('[data-side]', box).forEach((b) => b.setAttribute('aria-pressed', String(state[b.dataset.side] === b.dataset.g)));
    slide();
  }
  range.addEventListener('input', slide);
  views.forEach((b) => b.addEventListener('click', () => {
    state.view = b.dataset.view;
    press(views, b);
    $('#gnNote').textContent = b.dataset.note;
    draw();
  }));
  $$('[data-side]', box).forEach((b) => b.addEventListener('click', () => {
    const side = b.dataset.side;
    const other = side === 'left' ? 'right' : 'left';
    if (state[other] === b.dataset.g) state[other] = state[side]; // the same game twice: swap them
    state[side] = b.dataset.g;
    draw();
  }));
  modeBtn.addEventListener('click', () => {
    const wide = box.dataset.mode !== 'all';
    box.dataset.mode = wide ? 'all' : 'wipe';
    modeBtn.textContent = wide ? 'Back to the slider' : 'Show all three';
    draw();
  });
  draw();

  /* ---- bot paths ---- */
  const layer = $('#botLayer');
  const bot = { game: 'ut99', route: 0 };
  let nav = null;
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  function drawBots() {
    const data = nav[bot.game];
    const p = data.points;
    let links = '';
    for (let i = 0; i < data.links.length; i += 2) {
      const a = p[data.links[i]];
      const b = p[data.links[i + 1]];
      links += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
    }
    const route = data.route[bot.route];
    const way = 'M' + route.path.map((k) => `${p[k][0]} ${p[k][1]}`).join('L');
    layer.innerHTML = `<path class="b-links" d="${links}"/>`
      + p.map((q) => `<circle class="b-node k${q[2]}" cx="${q[0]}" cy="${q[1]}" r="${q[2] === 1 ? 46 : 15}"/>`).join('')
      + `<path class="b-route-edge" d="${way}"/><path class="b-route" pathLength="1" d="${way}"/>`;
    const [from, to] = bot.route ? ['blue', 'red'] : ['red', 'blue'];
    $('#botPlan').setAttribute('aria-label', `Bot paths in ${NAMES[bot.game]} on the floor plan, with the shortest way from the ${from} to the ${to} flag`);
    $('#botNote').textContent = `In ${NAMES[bot.game]} the shortest way from the ${from} to the ${to} flag is ${fmt(route.len)} units long.`;
  }
  [['nav', 'game'], ['route', 'route']].forEach(([attr, key]) => {
    const buttons = $$(`[data-${attr}]`);
    buttons.forEach((b) => b.addEventListener('click', () => {
      bot[key] = key === 'route' ? Number(b.dataset[attr]) : b.dataset[attr];
      press(buttons, b);
      if (nav) drawBots();
    }));
  });
  fetch('nav.json?v=1')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => { nav = d; drawBots(); })
    .catch(() => { $('#botNote').textContent = 'The bot paths could not be loaded. Please reload the page.'; });

  /* ---- prompt: the UT99 toolkit calls its skill mapgen, the others map-gen ---- */
  const code = $('#gnPromptText');
  const brief = code.textContent.replace(/^\S+\s/, '');
  const kits = $$('[data-kit]');
  kits.forEach((b) => b.addEventListener('click', () => {
    const kit = b.dataset.kit;
    press(kits, b);
    $('#gnPrompt').dataset.era = kit;
    code.textContent = `${kit === 'ut99' ? '/mapgen' : '/map-gen'} ${brief}`;
    window.UTAgent?.apply(code);
    const link = $('#gnKit');
    link.href = `../toolkit/${kit}/#start`;
    link.textContent = `Get the ${NAMES[kit]} toolkit`;
  }));
})();
