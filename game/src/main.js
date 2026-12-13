// EMBERLEDGER entry point: screen flow, input, rewards, shop/rest/event
// resolution, achievements and the screenshot demo states (?shot=...).
import { makeCard, BASE_CARDS, RELICS, POTIONS, HEROES } from './data-cards.js';
import { EVENTS, ACHIEVEMENTS } from './data-enemies.js';
import { makeRng, ri, pick, shuffle } from './rng.js';
import { loadMeta, saveMeta, newRun, genMap, saveRun, loadRun, clearRun, nodeById, potionSlots } from './state.js';
import { startCombat, beginTurn, playCard, endTurn, combatRewards, drawCards } from './combat.js';
import * as R from './render.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const G = {
  screen: 'title', meta: loadMeta(), run: null, combat: null, selected: null,
  heroSel: 0, ascSel: 0, message: '', reward: null, shop: null, event: null,
  rng: makeRng((Date.now() % 2147483647) || 7), hasSave: !!loadRun(), endWon: false, returnTo: 'title',
};
const app = document.getElementById('app');
function log(msg) { if (G.run) G.run.log.push(msg); G.message = msg; }
function unlock(name) {
  if (!G.meta.achievements[name]) { G.meta.achievements[name] = Date.now(); log('🏆 Goal unlocked: ' + name); }
  saveMeta(G.meta);
}
function seeCard(card) { G.meta.seenCards[card.base + '-' + card.suit] = 1; saveMeta(G.meta); }
// Generic goal checks: every ACHIEVEMENTS entry with a metric is tested
// against live counters whenever they move, so all 48 goals are earnable.
function checkGoals() {
  const run = G.run, m = G.meta;
  if (run && run.kills > (run.killsSynced || 0)) {
    m.totalKills = (m.totalKills || 0) + run.kills - (run.killsSynced || 0);
    run.killsSynced = run.kills;
  }
  const metrics = {
    runKills: run ? run.kills : 0, totalKills: m.totalKills || 0,
    runCombats: run ? run.combatsWon : 0, emberHeld: run ? run.ember : 0,
    runBanked: run ? run.emberBanked : 0, metaBanked: m.bankedTotal,
    pushStreak: run ? run.pushStreak : 0, deckSize: run ? run.deck.length : 0,
    relicCount: run ? run.relics.length : 0, goldHeld: run ? run.gold : 0,
    goldSpent: run ? run.goldSpent : 0, potionsDrunk: m.potionsDrunk,
    cardsSeen: Object.keys(m.seenCards).length, foesSeen: Object.keys(m.seenFoes).length,
    actReached: run ? run.act + 1 : 0, runsStarted: m.runs, runsWon: m.wins,
    cardsPlayed: run ? (run.cardsPlayed || 0) : 0,
    eventsResolved: run ? (run.eventsResolved || 0) : 0,
    elitesWon: run ? (run.elitesWon || 0) : 0,
    heroesUsed: Object.keys(m.heroesUsed).length,
  };
  for (const [name, , metric, threshold] of ACHIEVEMENTS)
    if (metric && metrics[metric] >= threshold) unlock(name);
  saveMeta(m);
}
function render() {
  const fn = { title: R.renderTitle, map: R.renderMap, combat: R.renderCombat, reward: R.renderReward,
    shop: R.renderShop, rest: R.renderRest, event: R.renderEvent, codex: R.renderCodex,
    achievements: R.renderAchievements, history: R.renderHistory, deck: R.renderDeck, end: R.renderEnd }[G.screen];
  app.innerHTML = fn(G);
  window.__shotReady = true;
  document.getElementById('status').textContent = G.message || G.screen;
}
function randomCard(rng, rarityBias) {
  const roll = rng();
  const rarity = rarityBias || (roll < 0.55 ? 'common' : roll < 0.87 ? 'uncommon' : 'rare');
  const pool = BASE_CARDS.map((b, i) => [b, i]).filter(([b]) => b[2] === rarity);
  const [, idx] = pick(rng, pool);
  const card = makeCard(idx, ri(rng, 4), rng() < 0.12);
  seeCard(card);
  return card;
}
function randomRelic(rng) {
  const owned = new Set(G.run.relics.map(r => r.name));
  const pool = RELICS.filter(r => !owned.has(r.name));
  return pool.length ? pick(rng, pool) : null;
}
function gainRelic(relic) {
  if (!relic) return;
  G.run.relics.push(relic);
  if (relic.kind === 'maxHp') { G.run.maxHp += relic.value; G.run.hp += relic.value; }
  checkGoals();
}
function gainPotion(name) {
  if (G.run.potions.length >= potionSlots(G.run)) return false;
  G.run.potions.push(name); return true;
}
function beginRun(heroIdx, asc, seed) {
  G.run = newRun(heroIdx, asc, seed);
  G.rng = makeRng(seed ^ 0x9e3779b9);
  G.meta.runs++; G.meta.heroesUsed[HEROES[heroIdx].id] = 1; saveMeta(G.meta);
  G.run.deck.forEach(seeCard); checkGoals();
  G.screen = 'map'; G.message = HEROES[heroIdx].name + ' enters Act I. Choose a road.';
  saveRun(G.run); render();
}
function enterNode(node) {
  const run = G.run;
  run.atNode = node.id; node.done = true; run.visited.push(node.id);
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    G.combat = startCombat(run, G.rng, node.type);
    G.combat.nodeType = node.type;
    for (const e of G.combat.enemies) G.meta.seenFoes[e.name] = 1;
    saveMeta(G.meta); checkGoals();
    beginTurn(run, G.combat, G.rng);
    G.selected = null; G.screen = 'combat';
    log(node.type === 'boss' ? '♛ ' + G.combat.enemies[0].name : '⚔ ' + G.combat.enemies.map(e => e.name).join(' + '));
  } else if (node.type === 'shop') {
    const price = base => Math.round(base * (1 + run.pushStreak * 0.15));
    G.shop = {
      cards: [0, 1, 2, 3].map(() => { const card = randomCard(G.rng); return { card, price: price(card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 90 : 55), sold: false }; }),
      relic: randomRelic(G.rng), relicPrice: price(160), relicSold: false,
      potion: pick(G.rng, POTIONS)[0], potionPrice: price(45), removePrice: price(75),
    };
    G.screen = 'shop'; G.message = 'The Thorn Market smells of coin and ash.';
  } else if (node.type === 'rest') { G.screen = 'rest'; G.message = ''; }
  else { G.event = pick(G.rng, EVENTS); G.screen = 'event'; G.message = ''; }
  saveRun(run); render();
}
function afterNode() {
  const run = G.run;
  const node = nodeById(run, run.atNode);
  if (node && node.type === 'boss') {
    if (run.act >= 2) return finishRun(true);
    run.act++; run.map = genMap(G.rng, run.act); run.atNode = null;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.25));
    checkGoals();
    log('Act cleared. The road descends.');
  }
  G.screen = 'map'; saveRun(run); render();
}
function finishRun(won) {
  const run = G.run;
  G.endWon = won; G.screen = 'end';
  if (won) {
    G.meta.wins++;
    G.meta.ascUnlocked = Math.max(G.meta.ascUnlocked, Math.min(5, run.ascension + 1));
    unlock('Mother’s Ruin');
    if (run.ascension >= 1) unlock('Ascendant');
    sfx.win();
  } else sfx.lose();
  G.meta.history.push({ won, hero: HEROES[run.heroIdx].name, act: run.act + 1, kills: run.kills,
    banked: run.emberBanked, deck: run.deck.length, asc: run.ascension });
  checkGoals();
  saveMeta(G.meta); clearRun(); G.hasSave = false; render();
}
function combatWon() {
  const run = G.run, c = G.combat;
  run.combatsWon++;
  if (c.kind === 'elite') run.elitesWon = (run.elitesWon || 0) + 1;
  if (run.hp >= run.maxHp) unlock('Balanced Books');
  if (c.turn <= 2) unlock('Glass Cannon');
  if (c.turn >= 10) unlock('Marathon');
  if (c.poisonApplied >= 20) unlock('Poison Pen Pal');
  if (c.kind === 'elite' && c.dmgTaken === 0) unlock('Untouchable');
  if (c.kind === 'boss') unlock(['Act I Auditor', 'Hydra Slayer', 'Mother’s Ruin'][run.act]);
  const heal = run.relics.filter(r => r.kind === 'healAfter').reduce((a, r) => a + r.value, 0);
  if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);
  const { gold, spoils, bonus, emberMult } = combatRewards(run, c, G.rng);
  run.gold += gold;
  const relic = (c.kind !== 'combat' || G.rng() < 0.25) ? randomRelic(G.rng) : null;
  if (relic) gainRelic(relic);
  let potion = G.rng() < 0.4 ? pick(G.rng, POTIONS)[0] : null;
  if (potion && !gainPotion(potion)) { run.gold += 25; potion = null; }
  G.reward = { gold, spoils, bonus, emberMult, relic, potion, cards: [randomCard(G.rng), randomCard(G.rng), randomCard(G.rng)] };
  checkGoals();
  G.screen = 'reward'; G.message = '';
  sfx.coin(); saveRun(run); render();
}
function bankEmber() {
  const run = G.run;
  const gold = run.ember * 2, heal = Math.min(14, 4 + Math.floor(run.ember / 6));
  run.gold += gold; run.hp = Math.min(run.maxHp, run.hp + heal);
  run.emberBanked += run.ember; G.meta.bankedTotal += run.ember;
  log(`🏦 Banked ${run.ember} Ember → +${gold}g, healed ${heal}.`);
  run.ember = 0; run.pushStreak = 0; run.depthBonus = 0;
  checkGoals();
  saveMeta(G.meta); sfx.bank();
}
function pushDeeper() {
  const run = G.run;
  run.pushStreak++; run.depthBonus++;
  checkGoals();
  log(`🔥 Pushing deeper — streak ${run.pushStreak}, loot ×${(1 + run.ember / 100).toFixed(2)}, foes +${run.depthBonus * 12}%.`);
  sfx.play();
}
const actions = {
  hero: el => { G.heroSel = +el.dataset.i; render(); },
  asc: el => { G.ascSel = +el.dataset.i; render(); },
  start: () => beginRun(G.heroSel, G.ascSel, (Date.now() % 100000000) + 11),
  continue: () => {
    const saved = loadRun();
    if (saved) { G.run = saved; G.rng = makeRng(saved.seed + saved.visited.length * 131); G.screen = 'map'; G.message = 'Run restored from the ledger.'; render(); }
  },
  title: () => { G.screen = 'title'; G.hasSave = !!loadRun(); G.message = ''; render(); },
  codex: () => { G.returnTo = G.screen; G.screen = 'codex'; render(); },
  achievements: () => { G.returnTo = G.screen; G.screen = 'achievements'; render(); },
  history: () => { G.returnTo = G.screen; G.screen = 'history'; render(); },
  deck: () => { G.returnTo = 'map'; G.screen = 'deck'; render(); },
  back: () => { G.screen = G.returnTo === 'codex' ? 'title' : (G.returnTo || 'title'); if (!G.run && G.screen === 'map') G.screen = 'title'; render(); },
  savequit: () => { saveRun(G.run); G.hasSave = true; G.screen = 'title'; G.message = 'Run saved.'; render(); },
  node: el => { const n = nodeById(G.run, el.dataset.id); if (n) enterNode(n); },
  card: el => {
    const i = +el.dataset.i, card = G.combat.hand[i];
    if (!card) return;
    if (card.cost > G.combat.energy) { G.message = 'Not enough energy for ' + card.name + '.'; render(); return; }
    if (card.fx.dmg && !card.fx.aoe && G.combat.enemies.filter(e => !e.dead).length > 1) {
      G.selected = G.selected === i ? null : i; G.message = 'Choose a target for ' + card.name + '.'; render(); return;
    }
    const target = G.combat.enemies.find(e => !e.dead);
    doPlay(i, target ? target.id : null);
  },
  target: el => { if (G.selected != null) doPlay(G.selected, +el.dataset.i); },
  endturn: () => {
    if (!G.combat || G.combat.over) return;
    const events = endTurn(G.run, G.combat, G.rng);
    G.selected = null;
    if (events.length) log(events[events.length - 1]);
    if (G.combat.dmgTaken > 0) sfx.hurt();
    if (G.run.hp <= 0) return finishRun(false);
    if (G.combat.over && G.combat.won) return combatWon();
    saveRun(G.run); render();
  },
  potion: el => {
    const run = G.run, i = +el.dataset.i, name = run.potions[i];
    const def = POTIONS.find(p => p[0] === name); if (!def) return;
    run.potions.splice(i, 1); G.meta.potionsDrunk++;
    const [, kind, v] = def, c = G.combat;
    if (kind === 'heal') run.hp = Math.min(run.maxHp, run.hp + v);
    else if (kind === 'gold') run.gold += v;
    else if (kind === 'ember') run.ember += v;
    else if (c && !c.over) {
      if (kind === 'block') c.block += v;
      if (kind === 'energy') c.energy += v;
      if (kind === 'draw') drawCards(c, G.rng, v);
      if (kind === 'str') c.str += v;
      if (kind === 'dex') c.dex += v;
      if (kind === 'thorns') c.thorns += v;
      if (kind === 'regen') c.regen += v;
      if (kind === 'poisonAll') for (const e of c.enemies) if (!e.dead) e.poison += v;
      if (kind === 'vulnAll') for (const e of c.enemies) if (!e.dead) e.vuln += v;
    }
    checkGoals();
    log('🧪 Drank ' + name + '.'); sfx.coin(); render();
  },
  pickcard: el => {
    const card = G.reward.cards[+el.dataset.i];
    G.run.deck.push(card); seeCard(card); checkGoals();
    log('Added ' + card.name + ' to the deck. Now: bank or push?');
    G.screen = 'map'; G.pendingDecision = true; render();
  },
  skipcard: () => { G.run.gold += 15; checkGoals(); log('Skipped the card (+15g). Now: bank or push?'); G.screen = 'map'; G.pendingDecision = true; render(); },
  bank: () => { if (G.combat && !G.combat.over && G.screen === 'combat') return; bankEmber(); G.pendingDecision = false; afterNode(); },
  push: () => { if (G.combat && !G.combat.over && G.screen === 'combat') return; pushDeeper(); G.pendingDecision = false; afterNode(); },
  buycard: el => {
    const it = G.shop.cards[+el.dataset.i];
    if (it.sold || G.run.gold < it.price) { G.message = it.sold ? 'Already sold.' : 'Not enough gold.'; render(); return; }
    G.run.gold -= it.price; G.run.goldSpent += it.price; it.sold = true;
    G.run.deck.push(it.card); seeCard(it.card); checkGoals();
    G.message = 'Bought ' + it.card.name + '.'; sfx.coin(); render();
  },
  buyrelic: () => {
    const s = G.shop;
    if (s.relicSold || G.run.gold < s.relicPrice) { G.message = 'Cannot buy that relic.'; render(); return; }
    G.run.gold -= s.relicPrice; G.run.goldSpent += s.relicPrice; s.relicSold = true; checkGoals();
    gainRelic(s.relic); G.message = 'Relic gained: ' + s.relic.name; sfx.bank(); render();
  },
  buypotion: () => {
    const s = G.shop;
    if (G.run.gold < s.potionPrice || G.run.potions.length >= potionSlots(G.run)) { G.message = 'Cannot buy that potion.'; render(); return; }
    G.run.gold -= s.potionPrice; G.run.goldSpent += s.potionPrice; gainPotion(s.potion); checkGoals(); G.message = 'Potion bought.'; render();
  },
  removecard: () => {
    const s = G.shop;
    if (G.run.gold < s.removePrice || G.run.deck.length <= 5) { G.message = 'Cannot remove a card now.'; render(); return; }
    G.run.gold -= s.removePrice; G.run.goldSpent += s.removePrice; checkGoals();
    const basics = G.run.deck.map((c, i) => [c, i]).filter(([c]) => c.rarity === 'common');
    const [, idx] = basics.length ? pick(G.rng, basics) : [null, ri(G.rng, G.run.deck.length)];
    const [gone] = G.run.deck.splice(idx, 1);
    G.message = 'Removed ' + gone.name + ' from the deck.'; render();
  },
  leaveshop: () => afterNode(),
  restheal: () => { const h = Math.round(G.run.maxHp * 0.3); G.run.hp = Math.min(G.run.maxHp, G.run.hp + h); log('Rested, healed ' + h + '.'); afterNode(); },
  restupgrade: () => {
    const pool = G.run.deck.map((c, i) => [c, i]).filter(([c]) => !c.upgraded);
    if (pool.length) { const [c, i] = pick(G.rng, pool); G.run.deck[i] = makeCard(c.base, c.suit, true); log('Forged ' + G.run.deck[i].name + '.'); }
    afterNode();
  },
  restbank: () => { bankEmber(); afterNode(); },
  eventchoice: el => resolveEvent(+el.dataset.i),
};
function doPlay(i, targetId) {
  const card = G.combat.hand[i];
  const res = playCard(G.run, G.combat, G.rng, i, targetId);
  G.selected = null;
  if (!res.ok) { G.message = res.why; render(); return; }
  seeCard(card);
  G.run.cardsPlayed = (G.run.cardsPlayed || 0) + 1;
  if (G.combat.blockThisTurn >= 30) unlock('Iron Wall');
  checkGoals();
  log('Played ' + card.name + ' (+' + res.emberGain + ' Ember → ' + G.run.ember + ').');
  if (card.fx.dmg) sfx.hit(); else if (card.fx.block) sfx.block(); else sfx.play();
  if (G.combat.over && G.combat.won) return combatWon();
  render();
}
// Data-driven event resolution: each choice in EVENTS carries an outcome
// object; this executes it. Prices (negative gold/ember, cost, gamble
// stakes) are checked first — if you cannot pay, the event stays open
// with an explanation instead of silently eating the choice.
function resolveEvent(choice) {
  const run = G.run, ev = G.event;
  const [, , o] = ev[2][choice] || [];
  if (!o) return;
  const price = (o.cost || 0) + (o.gold < 0 ? -o.gold : 0) + (o.gamble ? o.gamble.cost : 0);
  if (run.gold < price) { G.message = `That costs ${price}g — you hold ${run.gold}g. Choose another way.`; render(); return; }
  if (o.ember < 0 && run.ember < -o.ember) { G.message = 'Not enough unbanked Ember for that.'; render(); return; }
  if ((o.spendEmber || o.gambleEmber) && run.ember <= 0) { G.message = 'You hold no Ember to stake. Choose another way.'; render(); return; }
  const parts = [];
  const gainCard = rarity => { const c = randomCard(G.rng, rarity); run.deck.push(c); return c.name; };
  const gainPower = () => {
    const pool = BASE_CARDS.map((b, i) => [b, i]).filter(([b]) => b[1] === 'power');
    const [, idx] = pick(G.rng, pool);
    const c = makeCard(idx, ri(G.rng, 4), false); seeCard(c); run.deck.push(c); return c.name;
  };
  const gainRelicOrGold = () => {
    const r = randomRelic(G.rng);
    if (r) { gainRelic(r); return 'Gained relic ' + r.name + '.'; }
    run.gold += 40; return 'The relic shelf is bare — took 40g instead.';
  };
  const upgradeCards = n => {
    let done = 0;
    for (let k = 0; k < n; k++) {
      const pool = run.deck.map((c, i) => [c, i]).filter(([c]) => !c.upgraded);
      if (!pool.length) break;
      const [c, i] = pick(G.rng, pool);
      run.deck[i] = makeCard(c.base, c.suit, true); done++;
      parts.push('Upgraded ' + run.deck[i].name + '.');
    }
    if (!done) { run.gold += 20; parts.push('Nothing left to upgrade — took 20g.'); }
  };
  if (price) { run.gold -= price; run.goldSpent += price; }
  if (o.gold > 0) { run.gold += o.gold; parts.push('+' + o.gold + ' gold.'); }
  if (o.hp) { run.hp += o.hp; parts.push((o.hp < 0 ? 'Lost ' + -o.hp : 'Gained ' + o.hp) + ' HP.'); }
  if (o.heal) { const h = Math.min(o.heal, run.maxHp - run.hp); run.hp += h; parts.push('Healed ' + h + ' HP.'); }
  if (o.maxhp) { run.maxHp += o.maxhp; run.hp += o.maxhp; parts.push('+' + o.maxhp + ' Max HP.'); }
  if (o.ember) { run.ember += o.ember; parts.push((o.ember > 0 ? 'Banked ' : 'Spent ') + Math.abs(o.ember) + ' Ember (unbanked).'); }
  if (o.convertEmber) {
    const g = run.ember * o.convertEmber;
    run.gold += g; run.emberBanked += run.ember; G.meta.bankedTotal += run.ember;
    parts.push('Converted Ember to +' + g + 'g.'); run.ember = 0; saveMeta(G.meta);
  }
  if (o.spendEmber) { run.ember = 0; parts.push(gainRelicOrGold()); }
  if (o.card) for (let k = 0; k < (o.cards || 1); k++) parts.push('Gained ' + gainCard(o.card) + '.');
  if (o.power) parts.push('Gained ' + gainPower() + '.');
  if (o.relic) parts.push(gainRelicOrGold());
  if (o.potion) for (let k = 0; k < (o.potions || 1); k++) {
    const name = pick(G.rng, POTIONS)[0];
    if (gainPotion(name)) parts.push('Gained potion ' + name + '.');
    else { run.gold += 25; parts.push('Potion belt full — sold it for 25g.'); }
  }
  if (o.upgrade) upgradeCards(o.upgrade);
  if (o.remove) {
    if (run.deck.length > 5) {
      const basics = run.deck.map((c, i) => [c, i]).filter(([c]) => c.rarity === 'common');
      const [, idx] = basics.length ? pick(G.rng, basics) : [null, ri(G.rng, run.deck.length)];
      parts.push('Removed ' + run.deck.splice(idx, 1)[0].name + ' from the deck.');
    } else { run.gold += 25; parts.push('Deck too thin to cut — took 25g instead.'); }
  }
  if (o.frail) { run.frailNext = true; parts.push('Frail next combat.'); }
  if (o.gamble) {
    if (G.rng() < 0.5) { run.gold += o.gamble.winGold; parts.push('The gamble pays: +' + o.gamble.winGold + ' gold!'); }
    else parts.push('The gamble fails. The stake is gone.');
  }
  if (o.gambleEmber) {
    if (G.rng() < 0.5) { run.ember *= 2; parts.push('Ember doubled to ' + run.ember + '!'); }
    else { run.ember = 0; parts.push('Your Ember is lost to the gamble.'); }
  }
  if (o.gambleRelic) {
    if (G.rng() < 0.5) parts.push(gainRelicOrGold());
    else { run.hp -= o.gambleRelic.hp; parts.push('Trapped! Lost ' + o.gambleRelic.hp + ' HP.'); }
  }
  if (o.nothing) parts.push('You walk on. The road keeps its secrets.');
  run.eventsResolved = (run.eventsResolved || 0) + 1;
  if (o.elite) {
    checkGoals();
    const node = nodeById(run, run.atNode);
    node.type = 'elite';
    return enterNode({ ...node, type: 'elite' });
  }
  log(parts.join(' ') || 'Done.');
  checkGoals();
  if (run.hp <= 0) return finishRun(false);
  afterNode();
}
app.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el);
});
document.addEventListener('keydown', e => {
  if (G.screen === 'combat') {
    if (e.key >= '1' && e.key <= '9') { const i = +e.key - 1; if (G.combat.hand[i]) actions.card({ dataset: { i } }); }
    if (e.key.toLowerCase() === 'e') actions.endturn();
  }
  if (e.key.toLowerCase() === 'm' && G.run && G.screen !== 'combat') { G.screen = 'map'; render(); }
});
// ---- Screenshot demo states: late-run scenes, as the winner study demands.
function demoState(kind) {
  const seed = 20261213;
  G.rng = makeRng(seed);
  G.run = newRun(0, 2, seed);
  const run = G.run;
  run.act = 2; run.hp = 54; run.maxHp = 86; run.gold = 237; run.ember = 47; run.emberBanked = 186;
  run.pushStreak = 2; run.depthBonus = 2; run.kills = 23; run.killsSynced = 23; run.combatsWon = 14;
  run.cardsPlayed = 47; run.eventsResolved = 4; run.elitesWon = 3; run.goldSpent = 340;
  run.deck = shuffle(G.rng, [[25,0],[26,1],[32,0],[14,0],[19,3],[28,3],[12,0],[16,0],[22,2],[29,0],[24,0],[18,2],[13,3],[15,2],[34,0],[0,0],[1,2],[2,0],[6,2],[9,0],[27,1],[33,2]]
    .map(([b, s], i) => makeCard(b, s, i % 3 === 0)));
  run.relics = RELICS.filter((_, i) => i % 15 === 0).slice(0, 9);
  run.potions = ['Greater Ember Tonic', 'Grand Venom Vial', 'Spark Draught'];
  run.map = genMap(G.rng, 2);
  run.log = ['Beat the Gilt Hydra.', 'Pushed deeper — streak 2.', 'Played Ember Cascade (+6 Ember).', 'Madam Compound hexes you.'];
  for (let b = 0; b < 36; b++) for (let s = 0; s < 3; s++) G.meta.seenCards[b + '-' + s] = 1;
  for (let i = 0; i < 29; i++) G.meta.seenFoes['foe' + i] = 1;
  ['First Entry','Ember Baron','Act I Auditor','Hydra Slayer','Card Sharp','Relic Hunter','Deep Diver','Glass Cannon','Poison Pen Pal','Iron Wall','Winning Streak','Ledger of Blood','Red Ink Rising','Into the Deep','Suit Scholar','Foe Cataloguer','Road Scholar','Elite Hunter','Museum'].forEach(a => G.meta.achievements[a] = 1);
  if (kind === 'map') {
    run.atNode = run.map[3][1].id;
    run.map.slice(0, 4).forEach(row => row.forEach(n => n.done = true));
    G.screen = 'map'; G.message = 'Act III — Mother Ledger waits at the top. Ember ×1.47 rides with you.';
  } else if (kind === 'codex') { G.screen = 'codex'; G.returnTo = 'title'; }
  else if (kind === 'reward') {
    G.reward = { gold: 118, spoils: 80, bonus: 38, emberMult: '1.47', relic: RELICS[20], potion: 'Grand Venom Vial',
      cards: [makeCard(34, 0, true), makeCard(27, 1, false), makeCard(29, 3, true)] };
    G.screen = 'reward';
  } else {
    G.combat = startCombat(run, G.rng, kind === 'boss' ? 'boss' : 'elite');
    if (kind !== 'boss') {
      // Staged elite trio with three distinct silhouettes for the cover.
      const mk = (id, name, shape, hp, maxHp, intent) => ({ id, name, shape, hp, maxHp, block: 0,
        str: 0, vuln: 0, weak: 0, poison: 0, intent, pattern: [intent], step: 0, dead: false });
      G.combat.enemies = [
        mk(0, 'Thorn Knight Yara', 'knight', 76, 123, 'def:14'),
        mk(1, 'Madam Compound', 'nun', 97, 129, 'atk:12x2'),
        mk(2, 'Vault Serpent', 'serpent', 58, 129, 'poison:6'),
      ];
    }
    beginTurn(run, G.combat, G.rng);
    G.combat.turn = 4; G.combat.energy = 3; G.combat.block = 14; G.combat.str = 3; G.combat.thorns = 2;
    G.combat.hand = [makeCard(32, 0, true), makeCard(16, 0, false), makeCard(14, 0, false), makeCard(28, 3, true), makeCard(25, 0, false), makeCard(18, 2, true)];
    G.combat.enemies.forEach((e, i) => { e.vuln = i === 0 ? 2 : 0; e.poison = i === 2 ? 6 : 0; });
    G.screen = 'combat';
    G.message = 'Turn 4 — 47 Ember unbanked. One solid hit spills 23. Bank after this fight, or push?';
  }
  render();
}
const shot = params.get('shot');
if (shot) demoState(shot);
else if (params.get('autostart')) beginRun(0, 0, 424242);
else render();
window.__ember = G; // for CDP play-tests
