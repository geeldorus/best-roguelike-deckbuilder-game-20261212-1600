// Card, relic and potion catalogue for EMBERLEDGER.
// 36 hand-authored base cards x 4 ledger suits = 144 named cards in the codex.
// Each suit bends the numbers a different way, so a Gilt Strike and a Thorn
// Strike are genuinely different picks, not recolours.
export const SUITS = [
  { id: 'ember', name: 'Ember', color: '#ff7a3c', note: '+2 damage, +1 Ember banked' },
  { id: 'gilt', name: 'Gilt', color: '#f2c14e', note: 'draws toward gold: +gold on kill' },
  { id: 'thorn', name: 'Thorn', color: '#7fd069', note: '+3 Block, applies Weak' },
  { id: 'glass', name: 'Glass', color: '#7fd4ff', note: 'cheaper echoes: +1 draw when upgraded' },
];
// fx keys: dmg hits block draw energy vuln weak poison str dex heal ember
// aoe thorns regen frailEnemy exhaust retain goldKill
export const BASE_CARDS = [
  ['Strike','attack','common',1,{dmg:6},'Deal 6 damage.'],
  ['Guard','skill','common',1,{block:6},'Gain 6 Block.'],
  ['Ledger Jab','attack','common',1,{dmg:4,ember:2},'Deal 4. Bank 2 Ember.'],
  ['Quick Quill','attack','common',0,{dmg:3,draw:1},'Deal 3. Draw 1.'],
  ['Iron Receipt','skill','common',1,{block:8},'Gain 8 Block.'],
  ['Double Entry','attack','common',1,{dmg:3,hits:2},'Deal 3 twice.'],
  ['Smudge','skill','common',1,{weak:2,block:3},'Apply 2 Weak. Gain 3 Block.'],
  ['Red Ink','attack','common',1,{dmg:5,vuln:1},'Deal 5. Apply 1 Vulnerable.'],
  ['Coin Toss','attack','common',1,{dmg:7,goldKill:6},'Deal 7. +6 gold if it kills.'],
  ['Warm Pocket','skill','common',0,{ember:3},'Bank 3 Ember.'],
  ['Paper Cut','attack','common',0,{dmg:2,poison:2},'Deal 2. Apply 2 Poison.'],
  ['Second Breakfast','skill','common',1,{heal:4,block:4},'Heal 4. Gain 4 Block.'],
  ['Heavy Stamp','attack','uncommon',2,{dmg:14},'Deal 14 damage.'],
  ['Audit Trail','skill','uncommon',1,{draw:3},'Draw 3 cards.'],
  ['Compound Interest','power','uncommon',1,{str:2},'Gain 2 Strength.'],
  ['Padded Ledger','power','uncommon',1,{dex:2},'Gain 2 Dexterity.'],
  ['Cinder Fan','attack','uncommon',1,{dmg:5,aoe:1,ember:2},'Deal 5 to ALL. Bank 2 Ember.'],
  ['Poison Pen','attack','uncommon',1,{dmg:4,poison:5},'Deal 4. Apply 5 Poison.'],
  ['Briar Coat','skill','uncommon',1,{block:7,thorns:3},'Gain 7 Block and 3 Thorns.'],
  ['Overdraft','skill','uncommon',0,{energy:2,exhaust:1},'Gain 2 Energy. Exhaust.'],
  ['Margin Call','attack','uncommon',2,{dmg:9,vuln:2},'Deal 9. Apply 2 Vulnerable.'],
  ['Triage Note','skill','uncommon',1,{heal:7,exhaust:1},'Heal 7. Exhaust.'],
  ['Filing Storm','attack','uncommon',2,{dmg:4,hits:3},'Deal 4 three times.'],
  ['Glass Vault','skill','uncommon',2,{block:16},'Gain 16 Block.'],
  ['Tithe','skill','uncommon',1,{ember:6,draw:1},'Bank 6 Ember. Draw 1.'],
  ['Debt Collector','attack','rare',2,{dmg:11,goldKill:14,ember:3},'Deal 11. Kill: +14 gold, bank 3 Ember.'],
  ['Bank Run','attack','rare',3,{dmg:24},'Deal 24 damage.'],
  ['Phoenix Ledger','power','rare',2,{regen:3,str:1},'Gain 3 Regen and 1 Strength.'],
  ['House of Cards','skill','rare',1,{draw:2,energy:1,block:6},'Draw 2. Gain 1 Energy, 6 Block.'],
  ['Final Audit','attack','rare',2,{dmg:8,aoe:1,vuln:1},'Deal 8 to ALL. Apply 1 Vulnerable.'],
  ['Golden Parachute','skill','rare',1,{block:10,heal:5,exhaust:1},'Gain 10 Block, heal 5. Exhaust.'],
  ['Usury','power','rare',1,{str:3,frailSelf:1},'Gain 3 Strength. You are Frail.'],
  ['Cascade','attack','rare',2,{dmg:6,hits:2,ember:4},'Deal 6 twice. Bank 4 Ember.'],
  ['Silent Partner','power','rare',2,{dex:2,thorns:2,regen:1},'Gain 2 Dexterity, 2 Thorns, 1 Regen.'],
  ['All In','attack','rare',3,{dmg:18,ember:8},'Deal 18. Bank 8 Ember.'],
  ['Debt Forgiven','skill','rare',2,{heal:12,draw:2,exhaust:1},'Heal 12. Draw 2. Exhaust.'],
];
export function makeCard(baseIdx, suitIdx, upgraded) {
  const [name, type, rarity, cost, fx0, text] = BASE_CARDS[baseIdx];
  const suit = SUITS[suitIdx];
  const fx = { ...fx0 };
  if (suit.id === 'ember') { if (fx.dmg) fx.dmg += 2; fx.ember = (fx.ember || 0) + 1; }
  if (suit.id === 'gilt') { fx.goldKill = (fx.goldKill || 0) + 4; if (fx.dmg) fx.dmg += 1; }
  if (suit.id === 'thorn') { fx.block = (fx.block || 0) + 3; if (type === 'attack') fx.weak = (fx.weak || 0) + 1; }
  if (suit.id === 'glass') { if (upgraded) fx.draw = (fx.draw || 0) + 1; if (fx.block) fx.block += 2; }
  if (upgraded) {
    if (fx.dmg) fx.dmg += Math.ceil(fx.dmg / 3);
    if (fx.block) fx.block += 3;
    if (fx.heal) fx.heal += 3;
    if (fx.poison) fx.poison += 2;
    if (fx.ember) fx.ember += 2;
  }
  return {
    uid: Math.random().toString(36).slice(2, 9),
    base: baseIdx, suit: suitIdx, upgraded: !!upgraded,
    name: suit.name + ' ' + name + (upgraded ? '+' : ''),
    type, rarity, cost, fx, text, color: suit.color,
  };
}
export const ALL_CARDS = [];
for (let b = 0; b < BASE_CARDS.length; b++) for (let s = 0; s < 4; s++) ALL_CARDS.push(makeCard(b, s, false));

// 33 relic families x 4 tiers = 132 relics. kind drives the passive hook;
// families sharing a kind stack, so a build can lean hard into one column
// of the ledger. glyph is the rail/codex icon, distinct per family.
const RELIC_FAMILIES = [
  ['Ledger Stone','startBlock','Begin combat with {v} Block',6,'▣'],
  ['Quill of Dawn','turn1Energy','+{v} Energy on turn 1',1,'✒'],
  ['Iron Abacus','startStr','Begin combat with {v} Strength',1,'🧮'],
  ['Velvet Glove','startDex','Begin combat with {v} Dexterity',1,'🧤'],
  ['Ember Jar','emberBonus','Bank {v} extra Ember per card played',1,'🏺'],
  ['Coin Purse','goldBonus','+{v}% gold from combat',25,'👛'],
  ['Field Dressing','healAfter','Heal {v} HP after combat',4,'🩹'],
  ['Wide Sleeve','drawBonus','Draw {v} extra card each turn',1,'🃏'],
  ['Thorn Brooch','startThorns','Begin combat with {v} Thorns',2,'🌹'],
  ['Second Heart','maxHp','+{v} Max HP',10,'❤'],
  ['Potion Belt','potionSlot','+{v} potion slot',1,'🧪'],
  ['Vault Door','startBlock','Begin combat with {v} Block',9,'🚪'],
  ['Brass Buckler','startBlock','Begin combat with {v} Block',4,'🛡'],
  ['Cinder Bell','turn1Energy','+{v} Energy on turn 1',1,'🔔'],
  ['Gilt Spur','startStr','Begin combat with {v} Strength',1,'⚔'],
  ['War Ledger','startStr','Begin combat with {v} Strength',2,'📕'],
  ['Glass Slippers','startDex','Begin combat with {v} Dexterity',1,'👠'],
  ['Tailor’s Thimble','startDex','Begin combat with {v} Dexterity',2,'🧵'],
  ['Coal Scuttle','emberBonus','Bank {v} extra Ember per card played',1,'🪣'],
  ['Phoenix Feather','emberBonus','Bank {v} extra Ember per card played',2,'🪶'],
  ['Taxman’s Seal','goldBonus','+{v}% gold from combat',15,'⚖'],
  ['Dragon’s IOU','goldBonus','+{v}% gold from combat',40,'🐉'],
  ['Herbal Satchel','healAfter','Heal {v} HP after combat',3,'🌿'],
  ['Saint’s Bandage','healAfter','Heal {v} HP after combat',7,'✚'],
  ['Card Sharp’s Fan','drawBonus','Draw {v} extra card each turn',1,'🪭'],
  ['Briar Crown','startThorns','Begin combat with {v} Thorns',3,'👑'],
  ['Cactus Heart','startThorns','Begin combat with {v} Thorns',1,'🌵'],
  ['Iron Ribcage','maxHp','+{v} Max HP',7,'🦴'],
  ['Giant’s Belt','maxHp','+{v} Max HP',14,'🥋'],
  ['Alchemist’s Rack','potionSlot','+{v} potion slot',1,'⚗'],
  ['Bottomless Flask','potionSlot','+{v} potion slot',1,'🍶'],
  ['Stone Ledger','startBlock','Begin combat with {v} Block',12,'🪨'],
  ['Ember Crown','emberBonus','Bank {v} extra Ember per card played',1,'🔥'],
];
const TIERS = [['',1],[' II',2],[' III',3],[' Prime',4]];
export const RELICS = [];
for (const [name, kind, desc, base, glyph] of RELIC_FAMILIES)
  for (const [suffix, mult] of TIERS)
    RELICS.push({ id: name + suffix, name: name + suffix, kind, value: base * mult, desc: desc.replace('{v}', base * mult), tier: mult, glyph });

// 12 potion kinds x 3 strengths = 36 potions, all drinkable via one handler.
const POTION_BASES = [
  ['Ember Tonic','heal',14,'Heal {v} HP'],['Stone Skin','block',14,'Gain {v} Block'],
  ['Spark Draught','energy',2,'Gain {v} Energy'],['Clear Mind','draw',3,'Draw {v} cards'],
  ['Giant Ale','str',3,'Gain {v} Strength'],['Swift Tea','dex',3,'Gain {v} Dexterity'],
  ['Venom Vial','poisonAll',8,'Apply {v} Poison to ALL'],['Flash Powder','vulnAll',2,'Apply {v} Vulnerable to ALL'],
  ['Ember Flask','ember',10,'Bank {v} Ember'],['Iron Wine','thorns',6,'Gain {v} Thorns'],
  ['Regen Salve','regen',4,'Gain {v} Regen'],['Goldleaf','gold',40,'Gain {v} gold'],
];
export const POTIONS = [];
for (const [name, kind, v, desc] of POTION_BASES)
  for (const [prefix, mult] of [['',1],['Greater ',1.7],['Grand ',2.5]]) {
    const val = Math.max(1, Math.round(v * mult));
    POTIONS.push([prefix + name, kind, val, desc.replace('{v}', val)]);
  }
export const HEROES = [
  { id:'mira', name:'Mira the Auditor', hp:72, energy:3, color:'#ff7a3c', glyph:'M',
    blurb:'Balanced ledger-keeper. Starts with an Ember Jar.',
    deck:[[0,0],[0,0],[0,1],[1,2],[1,2],[2,0],[6,2],[9,0],[4,2],[11,1]], relic:'Ember Jar' },
  { id:'tomas', name:'Tomas the Thornbroker', hp:84, energy:3, color:'#7fd069', glyph:'T',
    blurb:'Tough, thorny, slow. Starts with a Thorn Brooch.',
    deck:[[0,2],[0,2],[1,2],[1,2],[18,2],[6,2],[4,2],[10,2],[2,2],[11,2]], relic:'Thorn Brooch' },
  { id:'vesper', name:'Vesper the Glass Gambler', hp:60, energy:4, color:'#7fd4ff', glyph:'V',
    blurb:'Fragile, 4 Energy, draws deep. Starts with a Wide Sleeve.',
    deck:[[3,3],[3,3],[0,3],[1,3],[13,3],[9,3],[7,3],[2,3],[5,3],[24,3]], relic:'Wide Sleeve' },
];
