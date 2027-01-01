#!/usr/bin/env node
/**
 * Map Atlas hub search: engine tests against the real catalogs.
 * Zero dependencies, no browser, no server, writes nothing.  Run: node scripts/test-search.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ATLAS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'map-atlas');
vm.runInThisContext(fs.readFileSync(path.join(ATLAS, 'search.js'), 'utf8'), { filename: 'search.js' });
const S = globalThis.AtlasSearch;

const catalogs = Object.fromEntries(
  S.GAMES.map((g) => [g.key, JSON.parse(fs.readFileSync(path.join(ATLAS, g.key, 'data/catalog.json'), 'utf8'))])
);
const index = S.createIndex(catalogs);
const all = S.GAMES.flatMap((g) => catalogs[g.key].maps.map((m) => ({ ...m, g: g.key })));
const ref = (g, m) => `${g}:${m.id}`;
const ids = (q, f = {}) => S.search(index, { q, ...f }).hits.map((e) => ref(e.game, e.map));
const truth = (fn) => all.filter(fn).map((m) => ref(m.g, m)).sort();
const byMode = (mode) => truth((m) => m.mode === mode);

let passed = 0;
let failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e) { failed++; console.error(`  FAIL ${name}\n       ${e.message.split('\n').slice(0, 12).join('\n       ')}`); }
}
const same = (q, expected, f) => assert.deepEqual(ids(q, f).sort(), [...expected].sort(), `query "${q}"`);

test('index holds every catalog map', () => assert.equal(index.entries.length, all.length));
test('every mode in the catalogs has a filter', () => {
  const known = new Set(S.MODES.map((m) => m.key));
  assert.deepEqual([...new Set(all.map((m) => m.mode))].filter((m) => !known.has(m)), []);
});

// Counts of the current catalogs. A new map in a catalog may change them: then check and update.
test('Warfare = 20, all WAR', () => { same('Warfare', byMode('WAR')); assert.equal(ids('Warfare').length, 20); });
test('Bombing Run = 21, all BR', () => { same('Bombing Run', byMode('BR')); assert.equal(ids('Bombing Run').length, 21); });
test('Flag Run = 4, all FR', () => { same('Flag Run', byMode('FR')); assert.equal(ids('Flag Run').length, 4); });
test('Redeemer = 101, all with the weapon', () => {
  same('Redeemer', truth((m) => m.weaponList?.includes('Redeemer')));
  assert.equal(ids('Redeemer').length, 101);
});
test('every mode name and code equals its filter', () => {
  for (const m of S.MODES) for (const n of m.names) same(n, byMode(m.key));
});
test('Double Domination excludes the original UT99 mode', () => {
  same('double domination', truth(m => m.mode === 'DOM' && ['ut2003', 'ut2004'].includes(m.g)));
  same('ut99 double domination', []);
  assert.ok(!ids('double').some(id => id.startsWith('ut99:dom-')));
  assert.ok(ids('the').length < byMode('CTF').length);
});
test('game names', () => {
  for (const g of S.GAMES) same(g.label, truth((m) => m.g === g.key));
  same('unreal tournament 2004', truth((m) => m.g === 'ut2004'));
  same('UT2k4', truth((m) => m.g === 'ut2004'));
  same('unreal tournament', truth((m) => m.g !== 'unreal'));
});

test('UT99 Face = CTF-Face only', () => same('UT99 Face', ['ut99:ctf-face']));
test('word order and case do not matter', () => same('face   ut99', ids('UT99 FACE')));
test('Deck 16 = Deck16 = deck-16', () => {
  const want = ['unreal:dmdeck16', 'ut99:dm-deck16-2', 'ut2004:dm-deck17', 'ut3:dm-deck', 'ut4:dm-decktest'];
  for (const q of ['Deck 16', 'Deck16', 'deck-16']) {
    same(q, want);
    assert.deepEqual(ids(q).slice(0, 2), want.slice(0, 2), 'originals first');
  }
});
test('DM-Deck16][ is exactly the UT99 map', () => {
  for (const q of ['DM-Deck16][', 'deck16][', 'Deck 16 II', 'dm-deck16-2', 'ut99 deck16']) same(q, ['ut99:dm-deck16-2']);
});
test('Facing Worlds finds all versions, Face too', () => {
  const want = ['ut99:ctf-face', 'ut2003:ctf-face3', 'ut2004:ctf-face3', 'ut2004:ctf-faceclassic', 'ut3:ctf-facingworlds', 'ut4:ctf-face'];
  same('facing worlds', want);
  same('face', want);
});
test('every map is found first-rank by its full name and its id', () => {
  for (const m of all) {
    // The same file name exists in several games, so this looks within one game.
    for (const q of [m.name, m.id]) {
      const hits = ids(q, { game: m.g });
      assert.equal(hits[0], ref(m.g, m), `first hit for "${q}" in ${m.g}`);
    }
  }
});

test('several terms are ANDed', () => {
  same('ut3 warfare redeemer', truth((m) => m.g === 'ut3' && m.mode === 'WAR' && m.weaponList.includes('Redeemer')));
  same('maps with the redeemer', ids('redeemer'));
  same('warfare redeemer bombing-nonsense', []);
});
test('item names are phrases, not loose words', () => {
  const has = (re) => truth((m) => (m.weaponList || []).some((w) => re.test(w)));
  same('assault rifle', has(/assault rifle/i));
  same('rocket launcher', has(/rocket launcher/i));
  same('bio rifle', has(/bio.?rifle/i));
});
test('vehicles, monsters, campaign, designer', () => {
  same('darkwalker', truth((m) => m.vehicleList?.includes('Darkwalker')));
  same('skaarj', truth((m) => m.monsterFamilies?.Skaarj || /skaarj/i.test(`${m.title} ${m.song}`)));
  assert.ok(ids('rtnp').length === 20);
  assert.ok(ids('shane caudle').includes('ut99:as-frigate'));
});
test('game-wide marketing words match nothing by themselves', () => {
  for (const q of ['titan black', 'axon', 'pre-alpha']) same(q, []);
});
test('words match while being typed', () => {
  for (const q of ['warf', 'warfar']) assert.ok(byMode('WAR').every((id) => ids(q).includes(id)), q);
  assert.ok(byMode('BR').every((id) => ids('bomb').includes(id)));
  assert.deepEqual(new Set(ids('ut2').map((x) => x.split(':')[0])), new Set(['ut2003', 'ut2004']));
});

test('filters narrow the query and combine', () => {
  same('', byMode('WAR'), { mode: 'WAR' });
  same('', truth((m) => m.g === 'ut2004' && m.mode === 'BR'), { game: 'ut2004', mode: 'BR' });
  same('redeemer', truth((m) => m.g === 'ut4' && m.mode === 'DM' && m.hasRedeemer), { game: 'ut4', mode: 'DM' });
  same('', [], { game: 'ut99', mode: 'WAR' });
});
test('filter counts ignore their own filter', () => {
  const r = S.search(index, { q: 'redeemer', game: 'ut99' });
  assert.deepEqual(r.games, { ut99: 19, ut2003: 12, ut2004: 30, ut3: 29, ut4: 11 });
  assert.equal(Object.values(r.modes).reduce((a, b) => a + b, 0), 19);
});
test('empty, punctuation and hostile input', () => {
  for (const q of ['', '   ', '!!!', '][', '<script>alert(1)</script>', '(.*)+\\', '__proto__', 'x'.repeat(5000), 'de '.repeat(3000)]) ids(q);
  assert.equal(S.search(index, { q: '  ' }).active, false);
  same('!!!', []);
  same('zzzznothing', []);
});
test('a missing catalog only removes its own maps', () => {
  const part = S.createIndex({ ...catalogs, ut3: undefined });
  assert.equal(S.search(part, { q: 'redeemer' }).hits.length, 101 - 29);
});
test('fast enough for every keystroke (< 25 ms)', () => {
  const qs = ['r', 'redeemer', 'ut2004 bombing run damage amplifier', 'the deck 16', 'f'];
  const t = performance.now();
  for (let i = 0; i < 100; i++) S.search(index, { q: qs[i % qs.length] });
  const ms = (performance.now() - t) / 100;
  console.log(`       ${ms.toFixed(2)} ms per search`);
  assert.ok(ms < 25, `${ms} ms`);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
