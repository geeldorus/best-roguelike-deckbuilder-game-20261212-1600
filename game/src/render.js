// DOM rendering for every screen: title, map, combat, reward, shop, rest,
// event, codex, achievements, history and the run's end. The combat screen
// carries the winner formula: progress fractions on the rails, a priced
// BANK-or-PUSH choice, and a totals strip along the bottom.
import { ALL_CARDS, RELICS, POTIONS, HEROES } from './data-cards.js';
import { ACT_NAMES, ACHIEVEMENTS, ENEMIES, BOSSES, ELITES } from './data-enemies.js';
import { intentText } from './combat.js';
import { reachableNodes, potionSlots } from './state.js';

export const TOTALS = '<b>144</b> cards (36×4 suits) · <b>44</b> relics · <b>21</b> named foes + <b>3</b> bosses · <b>3</b> acts · <b>12</b> events · <b>12</b> potions · <b>24</b> achievements · <b>6</b> ascensions';
const TYPE_ICON = { attack: '⚔', skill: '🛡', power: '✦' };
const NODE_ICON = { combat: '⚔', elite: '☠', shop: '⚖', rest: '🔥', event: '？', boss: '♛' };
const SHAPE_COLOR = { rogue:'#8e6cc8', imp:'#e74c3c', rat:'#95a5a6', hound:'#e67e22', knight:'#5d8aa8', moth:'#c8a2c8', nun:'#7f8c8d', golem:'#a67c52', spider:'#6c3483', ghost:'#aed6f1', serpent:'#27ae60' };

export function foeSVG(shape, size = 150, colorOverride) {
  const col = colorOverride || SHAPE_COLOR[shape] || '#c0392b';
  const bodies = {
    golem: '<rect x="28" y="34" width="64" height="66" rx="14"/><rect x="8" y="44" width="22" height="52" rx="10"/><rect x="90" y="44" width="22" height="52" rx="10"/><rect x="40" y="10" width="40" height="32" rx="8"/>',
    knight: '<path d="M60 6 L92 26 L88 96 L60 112 L32 96 L28 26 Z"/><rect x="86" y="20" width="7" height="76" rx="3" transform="rotate(18 90 58)"/>',
    ghost: '<path d="M28 108 L28 52 Q28 12 60 12 Q92 12 92 52 L92 108 L78 94 L66 108 L54 94 L42 108 Z"/>',
    serpent: '<path d="M14 104 Q14 66 52 66 Q90 66 90 40 Q90 16 66 16 L104 8 L92 30 Q106 52 92 78 Q76 108 40 108 Z"/>',
    spider: '<ellipse cx="60" cy="70" rx="30" ry="34"/><circle cx="60" cy="34" r="17"/><path d="M34 56 L6 34 M32 74 L4 74 M36 92 L10 112 M86 56 L114 34 M88 74 L116 74 M84 92 L110 112" stroke-width="7" stroke-linecap="round" fill="none"/>',
    nun: '<path d="M60 6 Q94 20 90 62 L98 110 L22 110 L30 62 Q26 20 60 6Z"/>',
    hound: '<ellipse cx="58" cy="74" rx="40" ry="28"/><circle cx="96" cy="50" r="20"/><path d="M84 36 L76 12 L96 28Z M104 34 L112 12 L116 34Z"/><rect x="30" y="92" width="10" height="22"/><rect x="76" y="92" width="10" height="22"/>',
    rat: '<ellipse cx="56" cy="80" rx="42" ry="28"/><circle cx="94" cy="62" r="18"/><path d="M16 84 Q-6 70 4 44" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="84" cy="44" r="9"/><circle cx="102" cy="44" r="9"/>',
    moth: '<ellipse cx="26" cy="58" rx="26" ry="40" transform="rotate(-24 26 58)"/><ellipse cx="94" cy="58" rx="26" ry="40" transform="rotate(24 94 58)"/><ellipse cx="60" cy="66" rx="15" ry="38"/>',
    imp: '<path d="M34 34 L18 6 L46 22 Q60 12 74 22 L102 6 L86 34 Q98 62 84 96 L36 96 Q22 62 34 34Z"/>',
    rogue: '<path d="M60 8 Q90 16 86 48 L94 110 L26 110 L34 48 Q30 16 60 8Z"/><rect x="84" y="52" width="6" height="44" rx="3" transform="rotate(-24 87 74)"/>',
  };
  return `<svg width="${size}" height="${size * 0.96}" viewBox="0 0 120 116"><g fill="${col}" stroke="rgba(0,0,0,.45)" stroke-width="2.5">${bodies[shape] || bodies.imp}</g>`
    + '<circle cx="48" cy="46" r="5.5" fill="#fff"/><circle cx="72" cy="46" r="5.5" fill="#fff"/>'
    + '<circle cx="48" cy="47" r="2.6" fill="#14100d"/><circle cx="72" cy="47" r="2.6" fill="#14100d"/>'
    + '<path d="M48 66 Q60 58 72 66" stroke="#14100d" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';
}
export function cardHTML(card, opts = {}) {
  const cls = ['card', card.rarity, opts.selected ? 'selected' : '', opts.unaffordable ? 'unaffordable' : ''].join(' ');
  return `<div class="${cls}" ${opts.action ? `data-action="${opts.action}" data-i="${opts.i}"` : ''} title="${card.text}">
    <div class="cost">${card.cost}</div><div class="cname">${card.name}</div>
    <div class="ctype">${card.type} · ${card.rarity}</div>
    <div class="art" style="background:linear-gradient(150deg,${card.color},#2a1a2e)">${TYPE_ICON[card.type]}</div>
    <div class="ctext">${describeFx(card)}</div><div class="rarity">${card.rarity}</div></div>`;
}
export function describeFx(card) {
  const fx = card.fx, parts = [];
  if (fx.dmg) parts.push(`Deal <b>${fx.dmg}${fx.hits ? '×' + fx.hits : ''}</b>${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.block) parts.push(`Gain <b>${fx.block}</b> Block.`);
  if (fx.vuln) parts.push(`<b>${fx.vuln}</b> Vulnerable.`);
  if (fx.weak) parts.push(`<b>${fx.weak}</b> Weak.`);
  if (fx.poison) parts.push(`<b>${fx.poison}</b> Poison.`);
  if (fx.str) parts.push(`+<b>${fx.str}</b> Strength.`);
  if (fx.dex) parts.push(`+<b>${fx.dex}</b> Dexterity.`);
  if (fx.thorns) parts.push(`<b>${fx.thorns}</b> Thorns.`);
  if (fx.regen) parts.push(`<b>${fx.regen}</b> Regen.`);
  if (fx.draw) parts.push(`Draw <b>${fx.draw}</b>.`);
  if (fx.energy) parts.push(`+<b>${fx.energy}</b> Energy.`);
  if (fx.heal) parts.push(`Heal <b>${fx.heal}</b>.`);
  if (fx.ember) parts.push(`Bank <b>${fx.ember}</b> Ember.`);
  if (fx.goldKill) parts.push(`Kill: +<b>${fx.goldKill}g</b>.`);
  if (fx.frailSelf) parts.push('You are Frail.');
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}
function topbar(G) {
  const run = G.run;
  const res = run ? `<span class="pill">❤ <b>${Math.max(0, run.hp)}/${run.maxHp}</b></span>
    <span class="pill">⚖ <b>${run.gold}g</b></span><span class="pill">🔥 Ember <b>${run.ember}</b> unbanked</span>
    <span class="pill">${ACT_NAMES[run.act]}</span><span class="pill">Asc <b>${run.ascension}</b></span>` : '';
  return `<div class="topbar"><div class="logo">EMBERLEDGER</div>
    <div class="slogan">Every card stokes Ember. Bank it safe — or burn deeper for ×loot.</div>
    <div class="res">${res}</div></div>`;
}
function progressRail(G) {
  const m = G.meta, run = G.run;
  const seenCards = Object.keys(m.seenCards).length;
  const seenFoes = Object.keys(m.seenFoes).length;
  const ach = Object.keys(m.achievements).length;
  const row = (label, v, max) => `<div class="prog"><span>${label}</span><b>${v} of ${max}</b></div><div class="bar"><i style="width:${Math.min(100, v / max * 100)}%"></i></div>`;
  return `<div class="rail"><h3>Ledger Progress</h3>
    ${row('CARDS SEEN', seenCards, 144)}${row('RELICS HELD', run ? run.relics.length : 0, 44)}
    ${row('FOES MET', seenFoes, 24)}${row('GOALS', ach, 24)}
    ${row('DECK', run ? run.deck.length : 0, 30)}${row('EMBER BANKED', run ? run.emberBanked : m.bankedTotal, 300)}
    <h3 style="margin-top:8px">Relics</h3><div class="relicrow">
    ${(run ? run.relics : []).map(r => `<div class="relic" title="${r.name}: ${r.desc}">✦</div>`).join('') || '<span class="piles">none yet</span>'}
    </div><h3 style="margin-top:8px">Potions (${run ? run.potions.length : 0}/${run ? potionSlots(run) : 3})</h3>
    ${(run ? run.potions : []).map((p, i) => `<button class="potion" data-action="potion" data-i="${i}" title="${(POTIONS.find(x => x[0] === p) || [])[3] || ''}">🧪 ${p}</button>`).join('')}
    <div class="piles" style="margin-top:auto">Keys: <span class="kbd">1–9</span> card · <span class="kbd">E</span> end turn · <span class="kbd">M</span> map</div></div>`;
}
function emberRail(G) {
  const run = G.run, c = G.combat;
  const bankGold = run.ember * 2, bankHeal = Math.min(14, 4 + Math.floor(run.ember / 6));
  const mult = (1 + run.ember / 100).toFixed(2);
  return `<div class="rail right"><div class="emberbox"><div style="letter-spacing:2px;font-size:11px;color:#ffb347">UNBANKED EMBER</div>
    <div class="big">🔥 ${run.ember}</div><div style="font-size:12.5px">loot multiplier ×${mult} · a hit spills half</div>
    <button class="choice bank" data-action="bank" ${c && !c.over ? 'disabled style="opacity:.55"' : ''}>🏦 BANK NOW<small>convert to +${bankGold}g and heal ${bankHeal} — safe forever</small></button>
    <button class="choice push" data-action="push" ${c && !c.over ? 'disabled style="opacity:.55"' : ''}>🔥 PUSH DEEPER<small>keep ×${mult} loot, foes +12% stronger (streak ${run.pushStreak})</small></button></div>
    ${c ? `<h3>Piles</h3><div class="piles">Draw <b>${c.drawPile.length}</b> · Discard <b>${c.discard.length}</b> · Exhaust <b>${c.exhaust.length}</b><br>Turn <b>${c.turn}</b> · Block <b>${c.block}</b> · Str <b>${c.str}</b> · Dex <b>${c.dex}</b>${c.thorns ? ' · Thorns <b>' + c.thorns + '</b>' : ''}${c.vuln ? ' · <span style="color:#ff9">Vulnerable ' + c.vuln + '</span>' : ''}${c.weak ? ' · Weak ' + c.weak : ''}${c.frail ? ' · Frail ' + c.frail : ''}</div>` : ''}
    <h3>Run Log</h3><div class="log">${run.log.slice(-7).map(l => `<div>· ${l}</div>`).join('')}</div></div>`;
}
export function renderCombat(G) {
  const run = G.run, c = G.combat, hero = HEROES[run.heroIdx];
  const targeting = G.selected != null;
  const foes = c.enemies.map(e => {
    const intentCls = e.intent.startsWith('def') ? 'def' : e.intent.startsWith('buff') ? 'buff' : e.intent.startsWith('poison') ? 'poison' : e.intent.startsWith('debuff') ? 'debuff' : '';
    const st = [e.block ? '🛡' + e.block : '', e.str ? '▲Str ' + e.str : '', e.vuln ? 'Vuln ' + e.vuln : '', e.weak ? 'Weak ' + e.weak : '', e.poison ? '☠' + e.poison : ''].filter(Boolean).join(' · ');
    return `<div class="foe ${e.dead ? 'dead' : ''} ${targeting && !e.dead ? 'targetable' : ''}" data-action="target" data-i="${e.id}">
      <div class="intent ${intentCls}">${e.dead ? '✝ slain' : intentText(e)}</div>
      ${foeSVG(e.shape, c.enemies.length > 2 ? 128 : 152)}
      <div class="foename">${e.name}</div>
      <div class="hpbar"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i><span>${Math.max(0, e.hp)} / ${e.maxHp} HP</span></div>
      <div class="statuses">${st}</div></div>`;
  }).join('');
  const hand = c.hand.map((card, i) => cardHTML(card, { action: 'card', i, selected: G.selected === i, unaffordable: card.cost > c.energy })).join('');
  return topbar(G) + `<div class="main">${progressRail(G)}
    <div class="stage"><div class="scene"><div class="moon"></div><div class="towers"></div>
      <div class="actlabel">${ACT_NAMES[run.act]} · ${c.kind.toUpperCase()} · Turn ${c.turn}</div>
      <div class="herofig">${foeSVG('knight', 118, hero.color)}<div class="heroname" style="color:${hero.color}">${hero.name}</div>
      <div class="hpbar"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i><span>${Math.max(0, run.hp)} / ${run.maxHp} HP${c.block ? ' · 🛡' + c.block : ''}</span></div></div>
      <div class="foes">${foes}</div></div>
      <div class="msg">${G.message || (targeting ? 'Choose a target…' : 'Play cards — each one stokes +1 Ember.')}</div>
      <div class="handwrap"><div class="energy">${c.energy}<small>ENERGY</small></div>
      <div class="hand">${hand || '<div class="piles">Hand empty — end the turn.</div>'}</div>
      <button class="endturn" data-action="endturn">END<br>TURN ⏎</button></div></div>
    ${emberRail(G)}</div><div class="totals">${TOTALS}</div>`;
}
export function renderMap(G) {
  const run = G.run, reach = reachableNodes(run).map(n => n.id);
  let lines = '', nodes = '';
  const pos = n => [90 + n.col * 220 + (n.row % 2) * 40, 500 - n.row * 64];
  for (const row of run.map) for (const n of row) for (const nx of n.next) {
    const t = run.map.flat().find(x => x.id === nx); if (!t) continue;
    const [x1, y1] = pos(n), [x2, y2] = pos(t);
    lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${reach.includes(nx) && (!run.atNode || run.atNode === n.id) ? '#ffb347' : '#5a3d20'}" stroke-width="3" stroke-dasharray="7 6"/>`;
  }
  for (const row of run.map) for (const n of row) {
    const [x, y] = pos(n);
    nodes += `<div class="mapnode ${n.type === 'boss' ? 'boss' : ''} ${reach.includes(n.id) ? 'reachable' : ''} ${n.done ? 'done' : ''}"
      style="left:${x}px;top:${y}px" ${reach.includes(n.id) ? `data-action="node" data-id="${n.id}"` : ''} title="${n.type}">${NODE_ICON[n.type]}<small>${n.type}</small></div>`;
  }
  return topbar(G) + `<div class="main">${progressRail(G)}<div class="panelwrap">
    <div class="panel"><h2>${ACT_NAMES[run.act]}</h2><div class="sub">Choose the road: ⚔ combat · ☠ elite · ⚖ shop · 🔥 rest · ？ event · ♛ boss ends the act. Ember ×${(1 + run.ember / 100).toFixed(2)} loot rides with you.</div>
    <div class="mapwrap"><svg width="860" height="560" style="position:absolute;inset:0">${lines}</svg>${nodes}</div>
    <div class="msg">${G.message || ''}</div>
    <div class="rowbtns"><button class="btn ghost" data-action="codex">📖 Codex</button>
    <button class="btn ghost" data-action="deck">🂠 Deck (${run.deck.length})</button>
    <button class="btn ghost" data-action="savequit">💾 Save &amp; title</button></div></div></div>
    ${emberRail(G)}</div><div class="totals">${TOTALS}</div>`;
}
export function renderTitle(G) {
  const m = G.meta;
  return topbar(G) + `<div class="panelwrap"><div class="panel">
    <h1>🔥 EMBERLEDGER</h1>
    <div class="sub">A roguelike deckbuilder where every card you play stokes unbanked Ember.<br>
    <b>Bank it</b> for gold and healing — or <b>push deeper</b> and let the loot multiplier ride, knowing one solid hit spills half.</div>
    <div class="heroes">${HEROES.map((h, i) => `<button class="herocard ${G.heroSel === i ? 'sel' : ''}" data-action="hero" data-i="${i}">
      <div class="glyph" style="background:${h.color}">${h.glyph}</div><b>${h.name}</b>
      <div style="font-size:13px;margin-top:5px">❤ ${h.hp} HP · ⚡ ${h.energy} Energy<br>${h.blurb}</div></button>`).join('')}</div>
    <div class="rowbtns"><span>Ascension:</span>${[0,1,2,3,4,5].map(a =>
      `<button class="btn ghost" data-action="asc" data-i="${a}" ${a > m.ascUnlocked ? 'disabled style="opacity:.35"' : ''} ${G.ascSel === a ? 'style="border-color:#ffb347"' : ''}>${a}${a > m.ascUnlocked ? ' 🔒' : ''}</button>`).join('')}</div>
    <div class="rowbtns"><button class="btn" data-action="start">▶ Begin the Run</button>
    ${G.hasSave ? '<button class="btn" data-action="continue">↻ Continue Saved Run</button>' : ''}
    <button class="btn ghost" data-action="codex">📖 Codex ${Object.keys(m.seenCards).length}/144</button>
    <button class="btn ghost" data-action="achievements">🏆 Goals ${Object.keys(m.achievements).length}/24</button>
    <button class="btn ghost" data-action="history">🕘 Run History</button></div>
    <div class="msg">${G.message || `Runs ${m.runs} · Wins ${m.wins} · Ember banked all-time ${m.bankedTotal}`}</div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderReward(G) {
  const r = G.reward;
  return topbar(G) + `<div class="panelwrap"><div class="panel" style="min-height:80vh;display:flex;flex-direction:column;justify-content:center"><h2>⚔ Victory — the ledger pays out</h2>
    <div class="sub">+${r.gold} gold (Ember multiplier ×${r.emberMult})${r.relic ? ' · Relic: <b>' + r.relic.name + '</b> — ' + r.relic.desc : ''}${r.potion ? ' · Potion: ' + r.potion : ''}<br>Choose a card for your deck, or skip for +15g:</div>
    <div class="offers">${r.cards.map((card, i) => cardHTML(card, { action: 'pickcard', i })).join('')}</div>
    <div class="rowbtns"><button class="btn ghost" data-action="skipcard">Skip (+15g)</button></div>
    <div class="sub" style="margin-top:14px">Then decide: <b>🏦 BANK</b> your ${G.run.ember} Ember (+${G.run.ember * 2}g, heal) or <b>🔥 PUSH DEEPER</b> (keep ×${(1 + G.run.ember / 100).toFixed(2)} loot, foes +12%).</div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderShop(G) {
  const s = G.shop;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>⚖ The Thorn Market</h2>
    <div class="sub">Gold ${G.run.gold}g · Ember ${G.run.ember} (banked value ${G.run.ember * 2}g). Prices rise with your push streak.</div>
    <div class="shopgrid">${s.cards.map((it, i) => `<div>${cardHTML(it.card, { action: 'buycard', i })}<div class="price">${it.sold ? 'SOLD' : it.price + 'g'}</div></div>`).join('')}
    ${s.relic ? `<div class="minicard" style="width:150px"><b>✦ ${s.relic.name}</b><br>${s.relic.desc}<div class="price">${s.relicSold ? 'SOLD' : s.relicPrice + 'g'}</div><button class="btn ghost" data-action="buyrelic">Buy relic</button></div>` : ''}
    <div class="minicard" style="width:150px"><b>🗑 Card removal</b><br>Remove a random basic card.<div class="price">${s.removePrice}g</div><button class="btn ghost" data-action="removecard">Remove</button></div>
    <div class="minicard" style="width:150px"><b>🧪 Potion</b><br>${s.potion}<div class="price">${s.potionPrice}g</div><button class="btn ghost" data-action="buypotion">Buy potion</button></div></div>
    <div class="msg">${G.message || ''}</div>
    <div class="rowbtns"><button class="btn" data-action="leaveshop">Leave → Map</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderRest(G) {
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>🔥 Ember Rest</h2>
    <div class="sub">The coals are banked low. HP ${G.run.hp}/${G.run.maxHp} · Ember ${G.run.ember}.</div>
    <div class="rowbtns"><button class="btn" data-action="restheal">Rest — heal ${Math.round(G.run.maxHp * 0.3)} HP</button>
    <button class="btn" data-action="restupgrade">Forge — upgrade a random card</button>
    <button class="btn ghost" data-action="restbank">Bank Ember (+${G.run.ember * 2}g)</button></div>
    <div class="msg">${G.message || ''}</div></div></div><div class="totals">${TOTALS}</div>`;
}
export function renderEvent(G) {
  const ev = G.event;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>？ ${ev[0]}</h2>
    <div class="sub">${ev[1]}</div>
    <div class="rowbtns" style="flex-direction:column;align-items:center">
    ${ev[2].map((ch, i) => `<button class="btn ghost" style="min-width:460px" data-action="eventchoice" data-i="${i}"><b>${ch[0]}</b> — ${ch[1]}</button>`).join('')}
    </div><div class="msg">${G.message || ''}</div></div></div><div class="totals">${TOTALS}</div>`;
}
export function renderCodex(G) {
  const seen = G.meta.seenCards;
  const grid = ALL_CARDS.map(card => {
    const key = card.base + '-' + card.suit, known = seen[key];
    return `<div class="minicard ${known ? '' : 'unseen'}"><b style="color:${card.color}">●</b> <b>${known ? card.name : '???'}</b><br>${card.type} · ${card.rarity} · ⚡${card.cost}<br>${known ? describeFx(card) : 'Not yet seen in a run.'}</div>`;
  }).join('');
  const relics = RELICS.map(r => `<div class="minicard"><b>✦ ${r.name}</b><br>${r.desc}</div>`).join('');
  const foes = [...ENEMIES.map(e => e[0]), ...ELITES.map(e => e[0] + ' (elite)'), ...BOSSES.map(e => e[0])];
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>📖 The Ember Codex — ${Object.keys(seen).length} of 144 cards seen</h2>
    <div class="sub">36 base cards × 4 ledger suits (Ember / Gilt / Thorn / Glass). Foes met: ${Object.keys(G.meta.seenFoes).length} of 24 — ${foes.join(' · ')}</div>
    <div class="codexgrid">${grid}</div><h2 style="margin-top:16px">44 Relics</h2><div class="codexgrid">${relics}</div>
    <div class="rowbtns"><button class="btn" data-action="back">← Back</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderAchievements(G) {
  const got = G.meta.achievements;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>🏆 Ledger Goals — ${Object.keys(got).length} of 24</h2>
    <div class="achgrid">${ACHIEVEMENTS.map(a => `<div class="ach ${got[a[0]] ? 'got' : ''}"><b>${got[a[0]] ? '🏆' : '○'} ${a[0]}</b><br>${a[1]}</div>`).join('')}</div>
    <div class="rowbtns"><button class="btn" data-action="back">← Back</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderHistory(G) {
  const h = G.meta.history;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>🕘 Run History</h2>
    <div class="sub">${h.length ? h.slice(-12).reverse().map(r => `<div>${r.won ? '🏆 WIN' : '✝ fell'} · ${r.hero} · Act ${r.act} · ${r.kills} kills · banked ${r.banked} Ember · deck ${r.deck} · Asc ${r.asc}</div>`).join('') : 'No finished runs yet. The ledger awaits its first entry.'}</div>
    <div class="rowbtns"><button class="btn" data-action="back">← Back</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderDeck(G) {
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>🂠 Your Deck (${G.run.deck.length})</h2>
    <div class="offers">${G.run.deck.map(card => cardHTML(card)).join('')}</div>
    <div class="rowbtns"><button class="btn" data-action="back">← Back to Map</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderEnd(G) {
  const run = G.run, won = G.endWon;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h1>${won ? '🏆 MOTHER LEDGER BALANCED' : '✝ THE LEDGER CLOSES'}</h1>
    <div class="sub">${won ? 'You banked the deep vault and lived. Ascension ' + Math.min(5, run.ascension + 1) + ' unlocked.' : 'Your unbanked Ember scatters on the road. The banked part is safe forever.'}<br>
    Kills ${run.kills} · Combats won ${run.combatsWon} · Ember banked ${run.emberBanked} · Deck ${run.deck.length} cards · Relics ${run.relics.length} · Gold ${run.gold}g</div>
    <div class="rowbtns"><button class="btn" data-action="title">← Title</button>
    <button class="btn ghost" data-action="codex">📖 Codex</button>
    <button class="btn ghost" data-action="achievements">🏆 Goals</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
