// EMBERLEDGER entry point: screen flow, input, rewards, shop/rest/event
// resolution, achievements and the screenshot demo states (?shot=...).
import { makeCard, BASE_CARDS, RELICS, POTIONS, HEROES } from './data-cards.js';
import { EVENTS } from './data-enemies.js';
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
function checkMetaGoals() {
  const seen = Object.keys(G.meta.seenCards).length;
  if (seen >= 72) unlock('Codex Scholar');
  if (seen >= 144) unlock('Completionist');
  if (Object.keys(G.meta.heroesUsed).length >= 3) unlock('Three Heroes');
  if (G.meta.potionsDrunk >= 10) unlock('Potion Master');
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
  if (G.run.relics.length >= 6) unlock('Relic Hunter');
  if (G.run.relics.length >= 10) unlock('Museum');
}
function gainPotion(name) {
  if (G.run.potions.length < potionSlots(G.run)) G.run.potions.push(name);
}
function beginRun(heroIdx, asc, seed) {
  G.run = newRun(heroIdx, asc, seed);
  G.rng = makeRng(seed ^ 0x9e3779b9);
  G.meta.runs++; G.meta.heroesUsed[HEROES[heroIdx].id] = 1; saveMeta(G.meta); checkMetaGoals();
  G.run.deck.forEach(seeCard);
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
    saveMeta(G.meta);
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
  saveMeta(G.meta); clearRun(); G.hasSave = false; render();
}
function combatWon() {
  const run = G.run, c = G.combat;
  run.combatsWon++;
  unlock('First Entry');
  if (run.hp >= run.maxHp) unlock('Balanced Books');
  if (c.turn <= 2) unlock('Glass Cannon');
  if (c.turn >= 10) unlock('Marathon');
  if (c.poisonApplied >= 20) unlock('Poison Pen Pal');
  if (c.kind === 'elite' && c.dmgTaken === 0) unlock('Untouchable');
  if (c.kind === 'boss') unlock(['Act I Auditor', 'Hydra Slayer', 'Mother’s Ruin'][run.act]);
  const heal = run.relics.filter(r => r.kind === 'healAfter').reduce((a, r) => a + r.value, 0);
  if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);
  const { gold, emberMult } = combatRewards(run, c, G.rng);
  run.gold += gold;
  if (run.gold >= 400) unlock('Rich');
  const relic = (c.kind !== 'combat' || G.rng() < 0.25) ? randomRelic(G.rng) : null;
  if (relic) gainRelic(relic);
  const potion = G.rng() < 0.4 ? pick(G.rng, POTIONS)[0] : null;
  if (potion) gainPotion(potion);
  G.reward = { gold, emberMult, relic, potion, cards: [randomCard(G.rng), randomCard(G.rng), randomCard(G.rng)] };
  G.screen = 'reward'; G.message = '';
  sfx.coin(); saveRun(run); render();
}
function bankEmber() {
  const run = G.run;
  const gold = run.ember * 2, heal = Math.min(14, 4 + Math.floor(run.ember / 6));
  run.gold += gold; run.hp = Math.min(run.maxHp, run.hp + heal);
  run.emberBanked += run.ember; G.meta.bankedTotal += run.ember;
  if (run.emberBanked >= 200) unlock('Vault Keeper');
  log(`🏦 Banked ${run.ember} Ember → +${gold}g, healed ${heal}.`);
  run.ember = 0; run.pushStreak = 0; run.depthBonus = 0;
  saveMeta(G.meta); sfx.bank();
}
function pushDeeper() {
  const run = G.run;
  run.pushStreak++; run.depthBonus++;
  if (run.pushStreak >= 3) unlock('Deep Diver');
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
    run.potions.splice(i, 1); G.meta.potionsDrunk++; checkMetaGoals();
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
    log('🧪 Drank ' + name + '.'); sfx.coin(); render();
  },
  pickcard: el => {
    const card = G.reward.cards[+el.dataset.i];
    G.run.deck.push(card); seeCard(card);
    if (G.run.deck.length >= 20) unlock('Card Sharp');
    if (G.run.deck.length >= 30) unlock('Full Ledger');
    log('Added ' + card.name + ' to the deck. Now: bank or push?');
    G.screen = 'map'; G.pendingDecision = true; render();
  },
  skipcard: () => { G.run.gold += 15; log('Skipped the card (+15g). Now: bank or push?'); G.screen = 'map'; G.pendingDecision = true; render(); },
  bank: () => { if (G.combat && !G.combat.over && G.screen === 'combat') return; bankEmber(); G.pendingDecision = false; afterNode(); },
  push: () => { if (G.combat && !G.combat.over && G.screen === 'combat') return; pushDeeper(); G.pendingDecision = false; afterNode(); },
  buycard: el => {
    const it = G.shop.cards[+el.dataset.i];
    if (it.sold || G.run.gold < it.price) { G.message = it.sold ? 'Already sold.' : 'Not enough gold.'; render(); return; }
    G.run.gold -= it.price; G.run.goldSpent += it.price; it.sold = true;
    G.run.deck.push(it.card); seeCard(it.card);
    if (G.run.goldSpent >= 300) unlock('Big Spender');
    G.message = 'Bought ' + it.card.name + '.'; sfx.coin(); render();
  },
  buyrelic: () => {
    const s = G.shop;
    if (s.relicSold || G.run.gold < s.relicPrice) { G.message = 'Cannot buy that relic.'; render(); return; }
    G.run.gold -= s.relicPrice; G.run.goldSpent += s.relicPrice; s.relicSold = true;
    gainRelic(s.relic); G.message = 'Relic gained: ' + s.relic.name; sfx.bank(); render();
  },
  buypotion: () => {
    const s = G.shop;
    if (G.run.gold < s.potionPrice || G.run.potions.length >= potionSlots(G.run)) { G.message = 'Cannot buy that potion.'; render(); return; }
    G.run.gold -= s.potionPrice; gainPotion(s.potion); G.message = 'Potion bought.'; render();
  },
  removecard: () => {
    const s = G.shop;
    if (G.run.gold < s.removePrice || G.run.deck.length <= 5) { G.message = 'Cannot remove a card now.'; render(); return; }
    G.run.gold -= s.removePrice;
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
  if (G.run.ember >= 50) unlock('Ember Baron');
  if (G.combat.blockThisTurn >= 30) unlock('Iron Wall');
  log('Played ' + card.name + ' (+' + res.emberGain + ' Ember → ' + G.run.ember + ').');
  if (card.fx.dmg) sfx.hit(); else if (card.fx.block) sfx.block(); else sfx.play();
  if (G.combat.over && G.combat.won) return combatWon();
  render();
}
function resolveEvent(choice) {
  const run = G.run, ev = G.event, title = ev[0];
  const gainCard = rarity => { const c = randomCard(G.rng, rarity); run.deck.push(c); return c.name; };
  let msg = '';
  const key = title + ':' + choice;
  if (key === 'The Burning Ledger:0') { run.hp -= 6; msg = 'Gained ' + gainCard('rare') + ', lost 6 HP.'; }
  else if (key === 'The Burning Ledger:1') { run.hp = Math.min(run.maxHp, run.hp + 12); msg = 'Healed 12.'; }
  else if (key === 'The Burning Ledger:2') { run.ember += 15; msg = 'Banked 15 Ember (unbanked).'; }
  else if (key === 'A Toll of Teeth:0') { if (run.gold >= 40) { run.gold -= 40; const r = randomRelic(G.rng); gainRelic(r); msg = 'Paid 40g, gained ' + (r ? r.name : 'nothing') + '.'; } else msg = 'Not enough gold — you slip past, ashamed.'; }
  else if (key === 'A Toll of Teeth:1') { const node = nodeById(run, run.atNode); node.type = 'elite'; return enterNode({ ...node, type: 'elite' }); }
  else if (key === 'A Toll of Teeth:2') { run.hp -= 8; msg = 'Lost 8 HP on the long way round.'; }
  else if (key === 'The Glass Orchard:0') { run.maxHp += 6; run.hp += 6; msg = '+6 Max HP.'; }
  else if (key === 'The Glass Orchard:1') { run.gold += 70; msg = '+70 gold.'; }
  else if (key === 'The Glass Orchard:2') { const pool = run.deck.map((c, i) => [c, i]).filter(([c]) => !c.upgraded); if (pool.length) { const [c, i] = pick(G.rng, pool); run.deck[i] = makeCard(c.base, c.suit, true); msg = 'Upgraded ' + run.deck[i].name + '.'; } }
  else if (key === 'Old Mira’s Mirror:0') { const basics = run.deck.map((c, i) => [c, i]).filter(([c]) => c.rarity === 'common'); if (basics.length) { const [, idx] = pick(G.rng, basics); msg = 'Removed ' + run.deck.splice(idx, 1)[0].name + '.'; } }
  else if (key === 'Old Mira’s Mirror:1') { gainPotion(pick(G.rng, POTIONS)[0]); run.hp -= 5; msg = 'Gained a potion, lost 5 HP.'; }
  else if (key === 'The Ember Shrine:0') { const g = run.ember * 2; run.gold += g; run.emberBanked += run.ember; G.meta.bankedTotal += run.ember; run.ember = 0; msg = 'Converted Ember to +' + g + 'g.'; saveMeta(G.meta); }
  else if (key === 'The Ember Shrine:1') { run.hp = Math.min(run.maxHp, run.hp + 16); msg = 'Healed 16.'; }
  else if (key === 'The Ember Shrine:2') { run.ember += 20; run.frailNext = true; msg = '+20 Ember, Frail next combat.'; }
  else if (key === 'A Game of Ledger Dice:0') { if (run.gold >= 30) { run.gold -= 30; if (G.rng() < 0.5) { run.gold += 90; msg = 'You win 90g!'; } else msg = 'The dice say no. -30g.'; } else msg = 'Not enough gold to bet.'; }
  else if (key === 'A Game of Ledger Dice:1') { if (G.rng() < 0.5) { run.ember *= 2; msg = 'Ember doubled to ' + run.ember + '!'; } else { run.ember = 0; msg = 'Ember lost to the dice.'; } }
  else if (key === 'A Game of Ledger Dice:2') { run.hp = Math.min(run.maxHp, run.hp + 6); msg = 'Healed 6.'; }
  else if (key === 'The Flooded Vault:0') { const r = randomRelic(G.rng); gainRelic(r); run.hp -= 10; msg = 'Gained ' + (r ? r.name : 'a relic') + ', lost 10 HP.'; }
  else if (key === 'The Flooded Vault:1') { run.gold += 55; msg = '+55 gold.'; }
  else if (key === 'The Flooded Vault:2') { let n = 0; for (let k = 0; k < 2; k++) { const pool = run.deck.map((c, i) => [c, i]).filter(([c]) => !c.upgraded); if (pool.length) { const [c, i] = pick(G.rng, pool); run.deck[i] = makeCard(c.base, c.suit, true); n++; } } msg = 'Upgraded ' + n + ' cards.'; }
  else if (key === 'Thorn Market:0') { const basics = run.deck.map((c, i) => [c, i]).filter(([c]) => c.rarity === 'common'); if (basics.length) { const [, idx] = pick(G.rng, basics); run.deck.splice(idx, 1); } run.gold += 60; msg = 'Sold a memory: +60g, deck thinned.'; }
  else if (key === 'Thorn Market:1') msg = 'Gained ' + gainCard('uncommon') + '.';
  else if (key === 'Thorn Market:2') { gainPotion(pick(G.rng, POTIONS)[0]); msg = 'Gained a potion.'; }
  else if (key === 'The Silent Auction:0') { if (run.gold >= 50) { run.gold -= 50; msg = 'Won ' + gainCard('rare') + '.'; } else msg = 'Outbid — not enough gold.'; }
  else if (key === 'The Silent Auction:1') { const r = randomRelic(G.rng); gainRelic(r); run.ember = 0; msg = 'Traded all Ember for ' + (r ? r.name : 'a relic') + '.'; }
  else if (key === 'The Silent Auction:2') { run.hp = Math.min(run.maxHp, run.hp + 8); msg = 'Healed 8.'; }
  else if (key === 'Cinder Rain:0') { run.ember += 12; msg = '+12 Ember.'; }
  else if (key === 'Cinder Rain:1') { run.hp = Math.min(run.maxHp, run.hp + 10); msg = 'Healed 10.'; }
  else if (key === 'Cinder Rain:2') { run.hp -= 6; const pool = run.deck.map((c, i) => [c, i]).filter(([c]) => !c.upgraded); if (pool.length) { const [c, i] = pick(G.rng, pool); run.deck[i] = makeCard(c.base, c.suit, true); } msg = 'Lost 6 HP, upgraded a card.'; }
  else if (key === 'The Widow’s Abacus:0') { run.maxHp += 8; run.hp += 8; msg = '+8 Max HP.'; }
  else if (key === 'The Widow’s Abacus:1') msg = 'Gained ' + gainCard('uncommon') + '.';
  else if (key === 'The Widow’s Abacus:2') { run.gold += 40; msg = '+40 gold.'; }
  else if (key === 'A Door With No Wall:0') { gainPotion(pick(G.rng, POTIONS)[0]); run.gold += 30; msg = 'A potion and 30g.'; }
  else if (key === 'A Door With No Wall:1') { if (G.rng() < 0.5) { const r = randomRelic(G.rng); gainRelic(r); msg = 'Picked it: ' + (r ? r.name : 'relic') + '.'; } else { run.hp -= 12; msg = 'Trapped! Lost 12 HP.'; } }
  else msg = 'You walk on. The road keeps its secrets.';
  log(msg);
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
  run.pushStreak = 2; run.depthBonus = 2; run.kills = 23; run.combatsWon = 14;
  run.deck = shuffle(G.rng, [[25,0],[26,1],[32,0],[14,0],[19,3],[28,3],[12,0],[16,0],[22,2],[29,0],[24,0],[18,2],[13,3],[15,2],[34,0],[0,0],[1,2],[2,0],[6,2],[9,0],[27,1],[33,2]]
    .map(([b, s], i) => makeCard(b, s, i % 3 === 0)));
  run.relics = RELICS.filter((_, i) => i % 5 === 0).slice(0, 9);
  run.potions = ['Ember Tonic', 'Venom Vial', 'Spark Draught'];
  run.map = genMap(G.rng, 2);
  run.log = ['Beat the Gilt Hydra.', 'Pushed deeper — streak 2.', 'Played Ember Cascade (+6 Ember).', 'Madam Compound hexes you.'];
  for (let b = 0; b < 36; b++) for (let s = 0; s < 3; s++) G.meta.seenCards[b + '-' + s] = 1;
  for (let i = 0; i < 17; i++) G.meta.seenFoes['foe' + i] = 1;
  ['First Entry','Ember Baron','Act I Auditor','Hydra Slayer','Card Sharp','Relic Hunter','Deep Diver','Rich','Glass Cannon','Poison Pen Pal','Iron Wall'].forEach(a => G.meta.achievements[a] = 1);
  if (kind === 'map') {
    run.atNode = run.map[3][1].id;
    run.map.slice(0, 4).forEach(row => row.forEach(n => n.done = true));
    G.screen = 'map'; G.message = 'Act III — Mother Ledger waits at the top. Ember ×1.47 rides with you.';
  } else if (kind === 'codex') { G.screen = 'codex'; G.returnTo = 'title'; }
  else if (kind === 'reward') {
    G.reward = { gold: 118, emberMult: '1.47', relic: RELICS[20], potion: 'Venom Vial',
      cards: [makeCard(34, 0, true), makeCard(27, 1, false), makeCard(29, 3, true)] };
    G.screen = 'reward';
  } else {
    G.combat = startCombat(run, G.rng, kind === 'boss' ? 'boss' : 'elite');
    if (kind !== 'boss') {
      G.combat.enemies = G.combat.enemies.slice(0, 2);
      const extra = startCombat(run, G.rng, 'combat').enemies[0];
      extra.id = 2; G.combat.enemies.push(extra);
    }
    beginTurn(run, G.combat, G.rng);
    G.combat.turn = 4; G.combat.energy = 3; G.combat.block = 14; G.combat.str = 3; G.combat.thorns = 2;
    G.combat.hand = [makeCard(32, 0, true), makeCard(16, 0, false), makeCard(14, 0, false), makeCard(28, 3, true), makeCard(25, 0, false), makeCard(18, 2, true)];
    G.combat.enemies.forEach((e, i) => { e.hp = Math.round(e.maxHp * [0.62, 0.84, 0.45][i]); e.vuln = i === 0 ? 2 : 0; e.poison = i === 2 ? 6 : 0; });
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
