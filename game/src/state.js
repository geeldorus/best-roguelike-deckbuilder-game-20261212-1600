// Run state, branching map generation and persistent meta progression.
import { makeCard, RELICS, HEROES } from './data-cards.js';
import { makeRng, ri, shuffle } from './rng.js';

export const META_KEY = 'emberledger-meta-v1';
export const RUN_KEY = 'emberledger-run-v1';
export function loadMeta() {
  try { return { ...freshMeta(), ...(JSON.parse(localStorage.getItem(META_KEY)) || {}) }; }
  catch (e) { return freshMeta(); }
}
function freshMeta() {
  return { bankedTotal: 0, wins: 0, runs: 0, ascUnlocked: 0, achievements: {}, seenCards: {}, seenFoes: {}, heroesUsed: {}, history: [], potionsDrunk: 0, totalKills: 0 };
}
export function saveMeta(m) { try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch (e) {} }

const NODE_TYPES = ['combat','combat','combat','elite','shop','rest','event','combat','event','rest'];
export function genMap(rng, act) {
  const rows = [];
  for (let r = 0; r < 7; r++) {
    const width = r === 0 ? 3 : 3 + ri(rng, 2);
    const row = [];
    for (let i = 0; i < width; i++) {
      let type = NODE_TYPES[ri(rng, NODE_TYPES.length)];
      if (r === 0) type = 'combat';
      if (r === 3 && i === 0) type = 'rest';
      if (r === 5 && i === width - 1) type = 'shop';
      if (r === 6) type = i === 1 ? 'elite' : 'combat';
      row.push({ id: act + '-' + r + '-' + i, row: r, col: i, type, done: false, next: [] });
    }
    rows.push(row);
  }
  rows.push([{ id: act + '-boss', row: 7, col: 1, type: 'boss', done: false, next: [] }]);
  for (let r = 0; r < 7; r++) {
    for (const node of rows[r]) {
      const targets = rows[r + 1].filter(n => Math.abs(n.col - node.col) <= 1);
      node.next = shuffle(rng, targets).slice(0, 1 + ri(rng, Math.min(2, targets.length))).map(n => n.id);
      if (!node.next.length) node.next = [rows[r + 1][0].id];
    }
    // every node in the next row must be reachable from somewhere
    for (const n of rows[r + 1]) {
      if (!rows[r].some(p => p.next.includes(n.id))) {
        const parent = rows[r].reduce((a, b) => Math.abs(b.col - n.col) < Math.abs(a.col - n.col) ? b : a);
        parent.next.push(n.id);
      }
    }
  }
  return rows;
}
export function newRun(heroIdx, ascension, seed) {
  const hero = HEROES[heroIdx];
  const rng = makeRng(seed);
  const relic = RELICS.find(r => r.name === hero.relic);
  const run = {
    seed, heroIdx, ascension, act: 0, hp: hero.hp, maxHp: hero.hp, gold: 99,
    deck: hero.deck.map(([b, s]) => makeCard(b, s, false)),
    relics: [relic], potions: ['Ember Tonic'],
    ember: 0, emberBanked: 0, pushStreak: 0, depthBonus: 0,
    map: genMap(rng, 0), atNode: null, visited: [], kills: 0, combatsWon: 0,
    goldSpent: 0, cardsPlayed: 0, eventsResolved: 0, elitesWon: 0, killsSynced: 0,
    frailNext: false, log: ['The ledger opens. Bank the ember, or burn deeper.'],
  };
  if (ascension >= 1) run.maxHp -= 5, run.hp -= 5;
  if (ascension >= 3) run.gold = 49;
  return run;
}
export function relicSum(run, kind) {
  return run.relics.filter(r => r.kind === kind).reduce((a, r) => a + r.value, 0);
}
export function potionSlots(run) { return 3 + relicSum(run, 'potionSlot'); }
export function saveRun(run) { try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch (e) {} }
export function loadRun() { try { return JSON.parse(localStorage.getItem(RUN_KEY)); } catch (e) { return null; } }
export function clearRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) {} }
export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}
export function reachableNodes(run) {
  if (!run.atNode) return run.map[0];
  const cur = nodeById(run, run.atNode);
  return cur ? cur.next.map(id => nodeById(run, id)).filter(Boolean) : [];
}
