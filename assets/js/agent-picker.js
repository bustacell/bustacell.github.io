/* Claude Code / Codex selector, shared by the toolkit pages and /gnomon/.
 *
 * Load it WITHOUT defer in <head>: it sets html[data-agent] before the first paint.
 * Pages are written for Claude Code (/start); this script rewrites skill commands to Codex syntax ($start) and back.
 *
 *   <div data-agent-slot="bar|full"></div>      a selector is built here
 *   <div data-agent-only="claude|codex">         shown for that agent only (both are shown without JavaScript)
 *   <span data-agent-name>Claude Code</span>     name of the chosen agent
 *   <span data-agent-text data-codex="codex">claude</span>   any other short text that differs
 *   data-agent-fixed                             never rewrite commands inside this element
 *
 * Other scripts: UTAgent.cmd(text), UTAgent.name(), UTAgent.apply(root) after rendering, event "utagentchange" on document.
 */
(() => {
  'use strict';
  const KEY = 'utkit-agent';
  const AGENTS = {
    claude: { name: 'Claude Code', sigil: '/' },
    codex: { name: 'Codex', sigil: '$' },
  };
  const SKILLS = 'start|frag-movie|blender-studio|mapgen|map-gen|ut-mod|bot-film|map-atlas|port-map';
  // A skill command stands alone: "/map-atlas Draw…" yes, "../map-atlas/ut99/" and "bustacell.github.io/start" no.
  const CMD = new RegExp(`(^|[^\\w/.$:\\\\-])/(${SKILLS})(?![\\w/-])`, 'g');

  const valid = (a) => Object.prototype.hasOwnProperty.call(AGENTS, a);
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const fromUrl = new URLSearchParams(location.search).get('agent');

  let agent = valid(fromUrl) ? fromUrl : valid(stored()) ? stored() : 'claude';
  if (valid(fromUrl)) { try { localStorage.setItem(KEY, agent); } catch { /* private mode */ } }
  document.documentElement.dataset.agent = agent;

  const cmd = (text) => {
    const s = String(text);
    return agent === 'claude' ? s : s.replace(CMD, (_, before, skill) => before + AGENTS[agent].sigil + skill);
  };

  const originals = new WeakMap(); // text node -> { base: Claude text, shown: what we last wrote }
  const SKIP = 'script, style, noscript, textarea, [data-agent-fixed], .snav';

  function apply(root = document.body) {
    if (!root) return;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const known = originals.get(n);
      const base = known && known.shown === n.data ? known.base : n.data;
      if (!known && !base.includes('/')) continue;
      if (n.parentElement?.closest(SKIP)) continue;
      const shown = cmd(base);
      if (shown !== base || known) originals.set(n, { base, shown });
      if (n.data !== shown) n.data = shown;
    }
    root.querySelectorAll('[data-agent-name]').forEach((el) => { el.textContent = AGENTS[agent].name; });
    root.querySelectorAll('[data-agent-text]').forEach((el) => {
      if (el.dataset.claude === undefined) el.dataset.claude = el.textContent;
      el.textContent = el.dataset[agent];
    });
  }

  let live;
  function set(next, { save = true, announce = true } = {}) {
    if (!valid(next) || next === agent) return;
    agent = next;
    document.documentElement.dataset.agent = agent;
    if (save) { try { localStorage.setItem(KEY, agent); } catch { /* private mode: lasts for this page */ } }
    document.querySelectorAll('.agent-pick input').forEach((i) => { i.checked = i.value === agent; });
    apply();
    document.dispatchEvent(new CustomEvent('utagentchange', { detail: { agent } }));
    if (announce && live) live.textContent = `Commands are now written for ${AGENTS[agent].name}, for example ${AGENTS[agent].sigil}start.`;
  }

  function build(slot, i) {
    const full = slot.dataset.agentSlot === 'full';
    const fs = document.createElement('fieldset');
    fs.className = 'agent-pick' + (full ? ' is-full' : '');
    fs.innerHTML = `<legend>Your agent</legend><div class="agent-pick-row">${Object.entries(AGENTS).map(([id, a]) =>
      `<label><input type="radio" name="agent-${i}" value="${id}"${id === agent ? ' checked' : ''}><span>${a.name}${full ? ` <code data-agent-fixed>${a.sigil}start</code>` : ''}</span></label>`).join('')}</div>`;
    fs.addEventListener('change', (e) => set(e.target.value));
    slot.replaceChildren(fs);
  }

  window.UTAgent = {
    cmd,
    apply,
    set,
    name: () => AGENTS[agent].name,
    get current() { return agent; },
  };

  const init = () => {
    live = document.createElement('p');
    live.className = 'agent-live';
    live.setAttribute('role', 'status');
    document.body.append(live);
    document.querySelectorAll('[data-agent-slot]').forEach(build);
    apply();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // another tab changed it, or the page comes back from the back/forward cache
  window.addEventListener('storage', (e) => { if (e.key === KEY) set(e.newValue, { save: false, announce: false }); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) set(stored(), { save: false, announce: false }); });
})();
