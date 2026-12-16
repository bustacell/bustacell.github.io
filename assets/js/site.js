/* UT99 AI Toolkit landing page: live GitHub releases, interactive Claude Code terminal,
 * film category filters, quick-command jumps, scroll reveals.
 */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');
  const REPO = 'bustacell/ut99-ai-toolkit';
  const REPO_URL = 'https://github.com/' + REPO;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---- nav: solid on scroll, active section ---- */
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const links = $$('.nav nav a');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a) => { const h = a.getAttribute('href'); const t = h && h.startsWith('#') ? $(h) : null; if (t) spy.observe(t); });
  }

  /* ---- reveal on scroll ---- */
  const rev = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) rev.forEach((el) => el.classList.add('in'));
  else {
    // Reveal above-the-fold hero items immediately so nothing ever waits on scroll
    $$('.hero .reveal, .strip .reveal').forEach((el, idx) => {
      el.style.transitionDelay = idx * 45 + 'ms';
      requestAnimationFrame(() => el.classList.add('in'));
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = $$('.reveal', e.target.parentElement);
      e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 4) * 50 + 'ms';
      e.target.classList.add('in');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px 80px 0px', threshold: 0.01 });
    rev.forEach((el) => { if (!el.classList.contains('in')) io.observe(el); });
  }

  /* ---- start here: game picker (#start?game=ut4 or #start-ut4 preselects) ---- */
  const startSec = $('#start');
  if (startSec) {
    const pick = (game) => {
      startSec.dataset.game = game;
      $$('[data-game-pick]', startSec).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.gamePick === game)));
    };
    $$('[data-game-pick]', startSec).forEach((b) => b.addEventListener('click', () => pick(b.dataset.gamePick)));
    const m = location.hash.match(/^#start-(ut99|ut2004|ut4)$/) || location.search.match(/[?&]game=(ut99|ut2004|ut4)/);
    if (m) pick(m[1]);
    // content above (images, live releases) can push the section down after the jump: land on it again
    if (location.hash.startsWith('#start')) {
      window.addEventListener('load', () => setTimeout(() => {
        const t = document.getElementById(location.hash.slice(1));
        if (t) t.scrollIntoView({ block: 'start' });
      }, 400));
    }
  }

  /* ---- copy buttons ---- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const text = $('#' + b.dataset.copy).textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; b.classList.add('done'); }
    catch { b.textContent = 'Select & copy'; }
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800);
  }));

  /* ---- illustrative terminal sessions ---- */
  const SESSIONS = [
    {
      cmd: '/frag-movie',
      lines: [
        ['u', '> /frag-movie'],
        ['s', '● Found 42 demos · scanning at 32× (UT owns the screen meanwhile)'],
        ['s', '● 318 moments: 61 shock combos, 22 air kills, 9 flag saves'],
        ['d', '  ranked by skill · own deaths and spawn kills count against a moment'],
        ['p', '? Three concepts: GRAVITY (air kills only) · COMBO KING · ONE TAKE'],
        ['u', '> GRAVITY, clean HUD, Skyward'],
        ['s', '● Beat grid 148 BPM · 58 shots planned · scripted cameras'],
        ['s', '● Recording with OBS · resumable, finished shots are reused'],
        ['ok', '✓ gravity.mp4 · 2:44 · cut on the beat · −14 LUFS'],
      ],
    },
    {
      cmd: '/blender-studio',
      lines: [
        ['u', '> /blender-studio a silent short on DM-Deck16][: a janitor mops a combo burn off the wall'],
        ['s', '● Extracting the map, the Commando mesh, animations and sounds from your UT'],
        ['s', '● Blocking the shots · measuring every grip so hands really hold the mop'],
        ['p', '? Style frames ready, take a look before the long render'],
        ['u', '> Love it. Warmer light on the crate wall'],
        ['s', '● Cycles 1080p, denoised · frames resume after a reboot'],
        ['s', '● Score, foley and the original UT sounds mixed to −14 LUFS'],
        ['ok', '✓ the-cleaner_2160p.mp4 · 3 thumbnails · title, description, tags'],
      ],
    },
    {
      cmd: '/mapgen',
      lines: [
        ['u', '> /mapgen an indoor CTF map for ComboGib, a domed atrium in the middle'],
        ['s', '● Writing the map as Python: brushes, lights, paths, flags'],
        ['s', '● Distances tuned with your demos: typical flag runs and shot lengths'],
        ['s', '● ucc build → CTF-MyMap.unr (no UnrealEd)'],
        ['s', '● Screenshots from fixed spots · frame-rate check'],
        ['s', '● Bot playtest: 4 bots · flags grabbed and captured'],
        ['ok', '✓ CTF-MyMap.unr is ready to play'],
      ],
    },
    {
      cmd: '/ut-mod',
      lines: [
        ['u', '> /ut-mod build a Low Gravity Plus mutator with air-control boost'],
        ['s', '● New-UTMod.ps1 → ut\\LowGravPlus\\Classes\\LowGravPlus.uc + .int'],
        ['s', '● Writing UnrealScript 1 mutator (ModifyPlayer + CheckReplacement)'],
        ['s', '● Build-UTPackage.ps1 → ucc make compiles LowGravPlus.u (0 warnings)'],
        ['s', '● Testing from UT99 menu with -FORCELOGFLUSH · UnrealTournament.log clean'],
        ['s', '● Pack-UTRelease.ps1 → release_check.py verified deps & private-data scan'],
        ['ok', '✓ output\\release\\LowGravPlus.zip ready for UT99 & UnrealArchive'],
      ],
    },
  ];

  const body = $('#term-body');
  const tabs = $$('.term-tabs [role="tab"]');
  const btnReplay = $('#btnTermReplay');
  const btnCopyCmd = $('#btnTermCopy');
  let activeSession = 0;
  let run = 0;
  let started = false;

  const line = (kind, text) => `<span class="${kind}">${esc(text)}</span>\n`;
  async function play(i) {
    activeSession = i;
    const id = ++run;
    const lines = SESSIONS[i].lines;
    if (reduce) { body.innerHTML = lines.map(([k, t]) => line(k, t)).join(''); return; }
    body.innerHTML = '';
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [k, t] of lines) {
      if (id !== run) return;
      const span = document.createElement('span');
      span.className = k;
      body.appendChild(span);
      const caret = document.createElement('span');
      caret.className = 'caret';
      body.appendChild(caret);
      if (k === 'u') {
        for (let c = 0; c < t.length; c++) {
          if (id !== run) return;
          span.textContent = t.slice(0, c + 1);
          await wait(t[c] === ' ' ? 10 : 22);
        }
        await wait(320);
      } else {
        span.textContent = t;
        await wait(k === 'ok' ? 180 : 440);
      }
      caret.remove();
      body.appendChild(document.createTextNode('\n'));
    }
    if (id === run) { const c = document.createElement('span'); c.className = 'caret'; body.appendChild(c); }
  }

  function select(i, focus) {
    started = true;
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    $('#term').setAttribute('aria-labelledby', 'tab-' + i);
    play(i);
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select((i + d + tabs.length) % tabs.length, true); }
    });
  });

  if (btnReplay) btnReplay.addEventListener('click', () => play(activeSession));
  if (btnCopyCmd) {
    btnCopyCmd.addEventListener('click', async () => {
      const cmd = SESSIONS[activeSession].cmd;
      try {
        await navigator.clipboard.writeText(cmd);
        btnCopyCmd.textContent = 'Copied ' + cmd;
        btnCopyCmd.classList.add('done');
      } catch {
        btnCopyCmd.textContent = cmd;
      }
      setTimeout(() => {
        btnCopyCmd.textContent = 'Copy cmd';
        btnCopyCmd.classList.remove('done');
      }, 1800);
    });
  }

  // Hero quick-command pills + module "You say" buttons jump to terminal and play that session
  $$('[data-jump-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpSession) || 0;
      const how = $('#how');
      if (how) how.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      select(idx);
    });
  });

  if ('IntersectionObserver' in window && $('#term')) {
    new IntersectionObserver((es, o) => {
      if (es[0].isIntersecting && !started) { started = true; play(0); o.disconnect(); }
    }, { threshold: 0.28 }).observe($('#term'));
  } else if ($('#term')) play(0);

  /* ---- film category filters ---- */
  const filterBtns = $$('[data-film-filter]');
  const filmCards = $$('.films .film');
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filmFilter;
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      filmCards.forEach((li) => {
        const cats = (li.dataset.cat || '').split(' ');
        li.hidden = cat !== 'all' && !cats.includes(cat);
        if (!li.hidden) li.classList.add('in');
      });
    });
  });

  /* ---- releases (live from GitHub) ---- */
  const list = $('#release-list');
  const meta = $('#hero-meta');
  const dlBtns = $$('[data-dl-latest]');
  const verBadge = $('#hero-ver-badge');
  const stripVer = $('#strip-ver');
  const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');
  const fmtDate = (s) => new Date(s).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
  const news = (body) => {
    const m = /###\s*What's new\s*\n([\s\S]*?)(?:\n###|$)/i.exec((body || '').replace(/\r/g, ''));
    return m ? m[1].split('\n').map((l) => l.replace(/^\s*[-*]\s+/, '').replace(/\s*\(#\d+\)\s*$/, '').trim())
      .filter(Boolean).slice(0, 3) : [];
  };

  function preview() {
    list.innerHTML = `<div class="rel-empty"><b>Private preview</b>The toolkit is being polished in private.
      Releases appear here, live, the moment the repository goes public.</div>`;
    dlBtns.forEach((dl) => {
      dl.classList.add('is-preview');
      const sp = dl.querySelector('span');
      if (sp) sp.textContent = 'Coming soon';
      dl.setAttribute('aria-disabled', 'true');
      dl.addEventListener('click', (e) => e.preventDefault());
    });
    if (meta) meta.textContent = 'Free · MIT licensed · public release coming soon';
    $$('[data-repo-link]').forEach((a) => { a.href = 'https://github.com/bustacell'; });
  }

  function render(rels) {
    rels = rels.filter((r) => !r.draft && !r.prerelease)
      .sort((a, b) => new Date(b.published_at) - new Date(a.published_at)).slice(0, 5);
    if (!rels.length) return preview();
    list.innerHTML = rels.map((r, i) => {
      const zip = (r.assets || []).find((a) => a.name.endsWith('.zip'));
      const href = zip ? zip.browser_download_url : r.html_url;
      const size = zip ? ' · ' + fmtSize(zip.size) : '';
      return `<article class="rel${i === 0 ? ' latest' : ''}">
        <span class="rel-badge">${i === 0 ? 'Latest' : 'Earlier'}</span>
        <div class="rel-main"><b>${esc(r.name || r.tag_name)}</b><span>${esc(r.tag_name)} · ${fmtDate(r.published_at)}${size}</span>${
          news(r.body).map((n) => `<em class="rel-new">${esc(n).replace(/`([^`]+)`/g, '<code>$1</code>')}</em>`).join('')}</div>
        <a class="btn ${i === 0 ? 'btn-primary' : 'btn-ghost'} btn-sm" href="${esc(href)}">${zip ? 'Download ZIP' : 'View'}</a>
      </article>`;
    }).join('') + `<p class="fine"><a href="${REPO_URL}/releases">All releases on GitHub →</a></p>`;
    const top = rels[0];
    const zip = (top.assets || []).find((a) => a.name.endsWith('.zip'));
    if (zip) {
      dlBtns.forEach((dl) => { dl.href = zip.browser_download_url; });
    }
    if (verBadge) verBadge.textContent = `Latest ${top.tag_name}`;
    if (stripVer) stripVer.textContent = top.tag_name;
    if (meta) meta.innerHTML = `Latest <b>${esc(top.tag_name)}</b> · ${fmtDate(top.published_at)}${zip ? ' · ' + fmtSize(zip.size) : ''} · MIT · bring your own UT99`;
  }

  const KEY = 'ut99kit-releases';
  let cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { /* ignore */ }
  if (cached && Date.now() - cached.t < 10 * 60 * 1000) render(cached.d);
  else fetch(`https://api.github.com/repos/${REPO}/releases?per_page=6`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => { try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* ignore */ } render(d); })
    .catch(preview);
})();
