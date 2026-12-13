// Combat engine: energy, piles, readable intents, interlocking statuses,
// and the EMBERLEDGER twist — every card banks unbanked Ember; taking
// unblocked damage spills half of it, so pushing deeper is a real gamble.
import { ENEMIES, BOSSES, ELITES } from './data-enemies.js';
import { relicSum } from './state.js';
import { shuffle, ri, pick } from './rng.js';

export function startCombat(run, rng, kind) {
  let foes;
  if (kind === 'boss') foes = [BOSSES[run.act]];
  else if (kind === 'elite') foes = [pick(rng, ELITES), pick(rng, ENEMIES.filter(e => e[2] === run.act + 1))];
  else {
    const pool = ENEMIES.filter(e => e[2] === run.act + 1);
    const count = run.visited.length <= 1 ? 1 : run.act === 0 ? 1 + ri(rng, 2) : 2 + ri(rng, 2);
    foes = shuffle(rng, pool).slice(0, count);
  }
  const scale = (run.act === 0 ? 0.8 : 1) + run.depthBonus * 0.12 + run.ascension * 0.08;
  const enemies = foes.map((f, i) => {
    // ENEMIES rows carry an act number; ELITES/BOSSES rows do not.
    const hasAct = f.length === 5;
    const name = f[0], hp = Math.round(f[1] * scale);
    const shape = hasAct ? f[3] : f[2];
    const pattern = hasAct ? f[4] : f[3];
    return { id: i, name, hp, maxHp: hp, block: 0, shape, pattern, step: ri(rng, pattern.length),
      str: 0, vuln: 0, weak: 0, poison: 0, intent: null };
  });
  const c = {
    kind, enemies, turn: 0, energy: 0, block: relicSum(run, 'startBlock'),
    str: relicSum(run, 'startStr'), dex: relicSum(run, 'startDex'),
    thorns: relicSum(run, 'startThorns'), regen: 0, vuln: 0, weak: 0, frail: run.frailNext ? 2 : 0,
    drawPile: shuffle(rng, run.deck), hand: [], discard: [], exhaust: [],
    dmgTaken: 0, poisonApplied: 0, blockThisTurn: 0, over: false, won: false, floaters: [],
  };
  run.frailNext = false;
  for (const e of enemies) e.intent = e.pattern[e.step % e.pattern.length];
  return c;
}
export function intentText(e) {
  const [kind, rest] = e.intent.split(':');
  if (kind === 'atk') {
    const m = rest.match(/(\d+)(x(\d+))?(\+(\w+))?/);
    const dmg = Math.max(0, Math.floor((parseInt(m[1]) + e.str) * (e.weak > 0 ? 0.75 : 1)));
    return '⚔ ' + dmg + (m[3] ? '×' + m[3] : '') + (m[5] ? ' +' + m[5] : '');
  }
  if (kind === 'def') return '🛡 Block ' + rest;
  if (kind === 'buff') return '▲ ' + rest.replace('str', 'Strength +');
  if (kind === 'debuff') return '▼ ' + rest;
  if (kind === 'poison') return '☠ Poison ' + rest;
  return e.intent;
}
export function drawCards(c, rng, n) {
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) { c.drawPile = shuffle(rng, c.discard); c.discard = []; }
    if (!c.drawPile.length || c.hand.length >= 10) break;
    c.hand.push(c.drawPile.pop());
  }
}
export function beginTurn(run, c, rng) {
  c.turn++; c.block = c.turn === 1 ? c.block : 0; c.blockThisTurn = 0;
  const heroEnergy = [3, 3, 4][run.heroIdx];
  c.energy = heroEnergy + (c.turn === 1 ? relicSum(run, 'turn1Energy') : 0);
  if (c.regen) run.hp = Math.min(run.maxHp, run.hp + c.regen);
  if (c.vuln) c.vuln--; if (c.weak) c.weak--; if (c.frail) c.frail--;
  drawCards(c, rng, 5 + relicSum(run, 'drawBonus'));
}
function damageEnemy(run, c, e, raw, fx) {
  let dmg = Math.floor((raw + c.str) * (e.vuln > 0 ? 1.5 : 1) * (c.weak > 0 ? 0.75 : 1));
  const blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  c.floaters.push({ target: e.id, text: '-' + (dmg + blocked), cls: 'dmg' });
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; run.kills++;
    if (fx && fx.goldKill) { run.gold += fx.goldKill; c.floaters.push({ target: e.id, text: '+' + fx.goldKill + 'g', cls: 'gold' }); }
  }
  return dmg;
}
export function playCard(run, c, rng, handIdx, targetId) {
  const card = c.hand[handIdx];
  if (!card || card.cost > c.energy || c.over) return { ok: false, why: 'Not enough energy' };
  const fx = card.fx;
  if (fx.dmg && !fx.aoe && targetId == null) return { ok: false, why: 'Choose a target' };
  c.energy -= card.cost;
  c.hand.splice(handIdx, 1);
  const alive = c.enemies.filter(e => !e.dead);
  const target = c.enemies.find(e => e.id === targetId && !e.dead) || alive[0];
  if (fx.dmg) {
    const targets = fx.aoe ? alive : [target];
    for (const e of targets) for (let h = 0; h < (fx.hits || 1); h++) if (!e.dead) damageEnemy(run, c, e, fx.dmg, fx);
  }
  const statusTargets = fx.aoe ? alive : [target];
  for (const e of statusTargets) {
    if (!e || e.dead) continue;
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.weak) e.weak += fx.weak;
    if (fx.poison) { e.poison += fx.poison; c.poisonApplied += fx.poison; }
  }
  if (fx.block) {
    const gain = Math.max(0, Math.floor((fx.block + c.dex) * (c.frail > 0 ? 0.75 : 1)));
    c.block += gain; c.blockThisTurn += gain;
  }
  if (fx.draw) drawCards(c, rng, fx.draw);
  if (fx.energy) c.energy += fx.energy;
  if (fx.str) c.str += fx.str;
  if (fx.dex) c.dex += fx.dex;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.regen) c.regen += fx.regen;
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.frailSelf) c.frail += 2;
  // The twist: every card played stokes unbanked Ember.
  const emberGain = 1 + (fx.ember || 0) + relicSum(run, 'emberBonus');
  run.ember += emberGain;
  if (card.type === 'power' || fx.exhaust) c.exhaust.push(card); else c.discard.push(card);
  if (c.enemies.every(e => e.dead)) { c.over = true; c.won = true; }
  return { ok: true, emberGain };
}
export function endTurn(run, c, rng) {
  c.discard.push(...c.hand); c.hand = [];
  const events = [];
  for (const e of c.enemies) {
    if (e.dead) continue;
    if (e.poison > 0) {
      e.hp -= e.poison; c.floaters.push({ target: e.id, text: '☠-' + e.poison, cls: 'poison' });
      e.poison = Math.max(0, e.poison - 1);
      if (e.hp <= 0) { e.dead = true; run.kills++; events.push(e.name + ' succumbs to poison.'); continue; }
    }
    const [kind, rest] = e.intent.split(':');
    if (kind === 'atk') {
      const m = rest.match(/(\d+)(x(\d+))?(\+(\w+))?/);
      const hits = m[3] ? parseInt(m[3]) : 1;
      for (let h = 0; h < hits; h++) {
        let dmg = Math.max(0, Math.floor((parseInt(m[1]) + e.str) * (e.weak > 0 ? 0.75 : 1) * (c.vuln > 0 ? 1.5 : 1)));
        const blocked = Math.min(c.block, dmg); c.block -= blocked; dmg -= blocked;
        if (dmg > 0) {
          run.hp -= dmg; c.dmgTaken += dmg;
          const spilled = Math.floor(run.ember / 2);
          if (spilled > 0) { run.ember -= spilled; events.push('Hit for ' + dmg + ' — ' + spilled + ' Ember spills!'); }
          else events.push(e.name + ' hits for ' + dmg + '.');
          if (c.thorns) { e.hp -= c.thorns; if (e.hp <= 0) { e.dead = true; run.kills++; } }
        } else events.push(e.name + ' is fully blocked.');
      }
      if (m[5] === 'weak') c.weak += 1;
      if (m[5] === 'steal') { const s = Math.min(15, run.gold); run.gold -= s; events.push(e.name + ' steals ' + s + ' gold.'); }
    } else if (kind === 'def') { e.block += parseInt(rest); events.push(e.name + ' blocks.'); }
    else if (kind === 'buff') { e.str += parseInt(rest.replace('str', '')); events.push(e.name + ' grows stronger.'); }
    else if (kind === 'debuff') {
      if (rest.startsWith('vuln')) c.vuln += 2; else if (rest.startsWith('weak')) c.weak += 2; else c.frail += 2;
      events.push(e.name + ' hexes you (' + rest + ').');
    } else if (kind === 'poison') { run.hp -= parseInt(rest); c.dmgTaken += parseInt(rest); events.push(e.name + ' poisons you for ' + rest + '.'); }
    if (e.vuln) e.vuln--; if (e.weak) e.weak--;
    e.step++; e.intent = e.pattern[e.step % e.pattern.length];
    if (run.hp <= 0) { c.over = true; c.won = false; return events; }
  }
  if (c.enemies.every(e => e.dead)) { c.over = true; c.won = true; return events; }
  beginTurn(run, c, rng);
  return events;
}
export function combatRewards(run, c, rng) {
  const base = c.kind === 'boss' ? 90 : c.kind === 'elite' ? 55 : 28;
  const spoils = base + ri(rng, 20);
  const mult = 1 + run.ember / 100 + relicSum(run, 'goldBonus') / 100;
  const gold = Math.round(spoils * mult);
  // spoils/bonus let the reward ledger show the multiplier working.
  return { gold, spoils, bonus: gold - spoils, emberMult: mult.toFixed(2) };
}
