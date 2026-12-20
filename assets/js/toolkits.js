/* Unreal Tournament AI Toolkits — Multi-Era Hub Runtime (/toolkit/)
 * Loads live GitHub release telemetry across Unreal, UT99, UT2003, UT2004, UT3 & UT4,
 * powers the Quick-Start game picker, copy buttons, inline YouTube players & reveals.
 */
(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmtNum = (n) => Math.round(n).toLocaleString('en-US');

  /* ---- nav scroll state & spy ---- */
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  const navLinks = $$('.nav nav a');
  if ('IntersectionObserver' in window && navLinks.length) {
    const spy = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((a) => {
      const h = a.getAttribute('href');
      const t = h && h.startsWith('#') ? $(h) : null;
      if (t) spy.observe(t);
    });
  }

  /* ---- scroll reveals ---- */
  const rev = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) rev.forEach((el) => el.classList.add('in'));
  else {
    $$('.hub-hero .reveal, .strip .reveal').forEach((el, idx) => {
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

  /* ---- inline YouTube click-to-play cinema embeds ---- */
  $$('[data-film]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const player = document.createElement('iframe');
      player.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(link.dataset.film) + '?autoplay=1';
      player.title = link.getAttribute('aria-label') || 'YouTube video player';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      link.replaceWith(player);
      player.focus();
    });
  });

  /* ---- copy buttons ---- */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const code = $('#' + b.dataset.copy);
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.textContent);
      b.textContent = 'Copied';
      b.classList.add('done');
    } catch {
      window.getSelection().selectAllChildren(code);
      b.textContent = 'Select & copy';
    }
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800);
  }));

  /* ---- Quick-Start game picker ---- */
  const pickTabs = $$('[data-pick-game]');
  const pickPanels = $$('[data-pick-panel]');
  function selectGame(game) {
    pickTabs.forEach((t) => {
      const on = t.dataset.pickGame === game;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    pickPanels.forEach((p) => { p.hidden = p.dataset.pickPanel !== game; });
  }
  pickTabs.forEach((t) => {
    t.addEventListener('click', () => selectGame(t.dataset.pickGame));
    t.addEventListener('keydown', (e) => {
      const idx = pickTabs.indexOf(t);
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) {
        e.preventDefault();
        const next = pickTabs[(idx + d + pickTabs.length) % pickTabs.length];
        selectGame(next.dataset.pickGame);
        next.focus();
      }
    });
  });

  /* ---- Live GitHub Release Telemetry across all 6 eras ---- */
  const REPOS = ['unreal', 'ut99', 'ut2003', 'ut2004', 'ut3', 'ut4'];
  const CACHE_KEY = 'utkits-hub-gh-v4';

  function applyTelemetry(data) {
    let totalDls = 0;
    let totalRels = 0;
    for (const key of REPOS) {
      const info = data[key];
      if (!info) continue;
      totalDls += info.downloads || 0;
      totalRels += info.count || 0;

      $$(`[data-ver="${key}"]`).forEach((el) => {
        if (info.tag) el.textContent = info.tag;
      });
      $$(`[data-dls="${key}"]`).forEach((el) => {
        if (info.downloads > 0) el.textContent = fmtNum(info.downloads);
      });
      $$(`[data-zip="${key}"]`).forEach((link) => {
        if (info.zipUrl) link.href = info.zipUrl;
        if (info.tag && link.dataset.zipLabel !== 'keep') {
          link.textContent = `Download ${info.tag} ↓`;
        }
      });
      if (Array.isArray(info.skills) && info.skills.length) {
        $$(`[data-skills-list="${key}"]`).forEach((box) => {
          box.innerHTML = info.skills
            .map((s) => {
              const titleAttr = s.summary ? ` title="${s.summary.replace(/"/g, '&quot;')}"` : '';
              return `<span class="hub-cmd"${titleAttr}>${s.cmd.replace(/[<>&]/g, '')}</span>`;
            })
            .join('');
        });
        $$(`[data-matrix-skills="${key}"]`).forEach((cell) => {
          const cmdsHtml = info.skills
            .map((s) => `<code>${s.cmd.replace(/[<>&]/g, '')}</code>`)
            .join(', ');
          cell.innerHTML = `Claude Code (${cmdsHtml}) &amp; Codex`;
        });
      }
      if (info.taskSkillCount) {
        $$(`[data-skill-count="${key}"]`).forEach((el) => {
          el.textContent = info.hasStartSkill ? `${info.taskSkillCount} + 1` : String(info.taskSkillCount);
        });
      }
    }
    const stripDls = $('#hubTotalDls');
    if (stripDls && totalDls > 0) stripDls.textContent = fmtNum(totalDls);
    const stripRels = $('#hubTotalRels');
    if (stripRels && totalRels > 0) stripRels.textContent = String(totalRels);
  }

  const MANIFEST_URL = `${document.body.dataset.portalRoot || '../'}data/releases.json`;
  let cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); } catch { /* ignore */ }
  if (cached && Date.now() - cached.t < 10 * 60 * 1000) {
    applyTelemetry(cached.d);
  } else {
    fetch(MANIFEST_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m) => {
        if (!m || !m.repos) return Promise.reject('empty');
        const out = {};
        for (const key of REPOS) {
          const info = m.repos[key];
          if (!info) continue;
          out[key] = {
            tag: info.latestTag || '',
            zipUrl: info.zipUrl || '',
            downloads: info.totalDownloads || 0,
            count: info.releaseCount || 0,
            skills: info.skills || [],
            taskSkillCount: info.taskSkillCount || 0,
            hasStartSkill: Boolean(info.hasStartSkill),
          };
        }
        return Object.keys(out).length ? out : Promise.reject('empty');
      })
      .catch(() =>
        Promise.allSettled(
          REPOS.map((key) =>
            fetch(`https://api.github.com/repos/bustacell/${key}-ai-toolkit/releases?per_page=20`, {
              headers: { Accept: 'application/vnd.github+json' },
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((rels) => {
                if (!Array.isArray(rels)) return null;
                const pub = rels.filter((r) => !r.draft && !r.prerelease)
                  .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
                const top = pub[0];
                const zip = top && (top.assets || []).find((a) => a.name.endsWith('.zip'));
                const downloads = pub.reduce(
                  (sum, r) => sum + (r.assets || []).reduce((s, a) => s + (a.download_count || 0), 0),
                  0
                );
                return [key, { tag: top ? top.tag_name : '', zipUrl: zip ? zip.browser_download_url : '', downloads, count: pub.length }];
              })
          )
        ).then((results) => {
          const out = {};
          for (const r of results) {
            if (r.status === 'fulfilled' && r.value) out[r.value[0]] = r.value[1];
          }
          return out;
        })
      )
      .then((out) => {
        if (out && Object.keys(out).length) {
          try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: out })); } catch { /* ignore */ }
          applyTelemetry(out);
        }
      })
      .catch(() => {});
  }
})();
