// DOM rendering for every screen: title, map, combat, reward, shop, rest,
// event, codex, achievements, history and the run's end. The combat screen
// carries the winner formula: progress fractions on the rails, a priced
// BANK-or-PUSH choice, and a totals strip along the bottom.
import { ALL_CARDS, RELICS, POTIONS, HEROES, SUITS } from './data-cards.js';
import { ACT_NAMES, ACHIEVEMENTS, ENEMIES, BOSSES, ELITES, EVENTS } from './data-enemies.js';
import { intentText } from './combat.js';
import { reachableNodes, potionSlots } from './state.js';

export const TOTALS = '<b>144</b> cards (36×4 suits) · <b>132</b> relics · <b>36</b> potions · <b>36</b> events · <b>30</b> named foes + <b>3</b> elites + <b>3</b> bosses · <b>48</b> achievements · <b>3</b> acts · <b>6</b> ascensions';
const TYPE_ICON = { attack: '⚔', skill: '🛡', power: '✦' };
const NODE_ICON = { combat: '⚔', elite: '☠', shop: '⚖', rest: '🔥', event: '？', boss: '♛' };
// Per-shape palettes [light, main, dark, accent] for gradient-shaded foes.
const PALETTE = {
  knight:['#bcd6ea','#5d8aa8','#2e4a63','#e74c3c'], nun:['#e8e2d4','#8a8f98','#33383f','#f2c14e'],
  ghost:['#eaf6ff','#aed6f1','#5d84a8','#7fd4ff'], golem:['#d8b98a','#a67c52','#5d4023','#ff7a3c'],
  serpent:['#a8e6b0','#27ae60','#145a32','#f2c14e'], spider:['#b07cc8','#6c3483','#35154a','#e74c3c'],
  rogue:['#c8aee8','#8e6cc8','#46305f','#f2c14e'], imp:['#ffb09a','#e74c3c','#7a1616','#ffd98a'],
  rat:['#d5dbdb','#95a5a6','#4d5656','#f2a2b8'], hound:['#ffcf9a','#e67e22','#7a3c08','#c0392b'],
  moth:['#ecd8f2','#c8a2c8','#6b4a73','#f2c14e'], bat:['#9a8ac8','#4a3a73','#211638','#e74c3c'],
  wizard:['#a8c8f2','#3a5a9a','#1c2c4d','#ffd98a'], skeleton:['#fdf6e0','#d8cfae','#8a7f5d','#14100d'],
  crab:['#ffb09a','#c0392b','#6b1a10','#7fd069'], hero:['#ffe9a8','#c86a2b','#5d3410','#fff3cf'],
};
let svgUid = 0;

// Code-drawn SVG figures: every shape has its own silhouette, accessories
// and face — a knight's plume and shield emblem, a nun's abacus, a bat's
// monocle — over a ground shadow, with gradient shading per palette.
export function foeSVG(shape, size = 150, colorOverride, glyph) {
  const pal = PALETTE[shape] || PALETTE.imp;
  const [light, main0, dark, accent] = pal;
  const main = colorOverride || main0;
  const id = 'fg' + (++svgUid);
  const ink = '#1c130b';
  const bodies = {
    knight:
      `<path d="M38 44 Q16 70 24 112 L44 112 Q38 74 46 50Z" fill="${dark}"/>`
      + `<path d="M60 2 Q78 10 74 30 Q66 16 54 14 Q66 8 60 2Z" fill="${accent}"/>`
      + `<path d="M38 34 Q38 12 60 12 Q82 12 82 34 L82 46 L38 46Z"/>`
      + `<rect x="44" y="34" width="32" height="6" rx="3" fill="${ink}"/><path d="M52 40 v8 M60 40 v9 M68 40 v8" stroke="${ink}" stroke-width="3"/>`
      + `<circle cx="30" cy="56" r="13"/><circle cx="90" cy="56" r="13"/>`
      + `<path d="M60 46 L88 56 L84 96 Q72 108 60 112 Q48 108 36 96 L32 56Z"/>`
      + `<path d="M60 46 L88 56 L84 96 Q72 108 60 112Z" fill="${dark}" opacity=".45"/>`
      + `<path d="M60 58 q8 12 0 24 q-8-12 0-24Z" fill="${accent}"/><path d="M48 88 h24" stroke="${light}" stroke-width="3"/>`
      + `<g transform="rotate(24 100 66)"><rect x="97" y="26" width="6" height="52" rx="3" fill="#dfe9f2"/><path d="M97 26 L100 14 L103 26Z" fill="#dfe9f2"/><rect x="90" y="76" width="20" height="6" rx="3" fill="#f2c14e"/><rect x="97" y="82" width="6" height="14" rx="3" fill="#5d3410"/></g>`,
    nun:
      `<path d="M60 4 Q92 14 90 52 L100 112 L20 112 L30 52 Q28 14 60 4Z" fill="${dark}"/>`
      + `<ellipse cx="60" cy="36" rx="19" ry="23" fill="#f3e2c8"/>`
      + `<path d="M41 30 Q60 12 79 30 Q76 16 60 14 Q44 16 41 30Z" fill="#fdf6e0"/>`
      + `<circle cx="52" cy="36" r="2.8" fill="${ink}"/><circle cx="68" cy="36" r="2.8" fill="${ink}"/>`
      + `<path d="M46 29 l10 3 M74 29 l-10 3" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<path d="M52 50 Q60 45 68 50" stroke="#8a4a3a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
      + `<path d="M44 60 L76 60 L82 112 L38 112Z"/>`
      + `<g><rect x="38" y="72" width="44" height="34" rx="4" fill="#5d3410"/>`
      + [0,1,2].map(r => `<line x1="42" y1="${80+r*9}" x2="78" y2="${80+r*9}" stroke="#c99b5f" stroke-width="1.6"/>`
        + [0,1,2,3].map(c => `<circle cx="${48+c*8+(r%2)*3}" cy="${80+r*9}" r="3.4" fill="${c%2?accent:'#e8d5a8'}"/>`).join('')).join('')
      + `</g><path d="M60 58 v10 M55 63 h10" stroke="${accent}" stroke-width="3"/>`,
    ghost:
      `<path d="M26 110 L26 54 Q26 10 60 10 Q94 10 94 54 L94 110 L80 96 L68 110 L56 96 L44 110 L34 98Z" opacity=".94"/>`
      + `<path d="M26 54 Q10 62 8 78 Q20 76 27 68Z M94 54 Q110 62 112 78 Q100 76 93 68Z"/>`
      + `<ellipse cx="47" cy="44" rx="6" ry="9" fill="${ink}"/><ellipse cx="73" cy="44" rx="6" ry="9" fill="${ink}"/>`
      + `<circle cx="47" cy="46" r="2.2" fill="${accent}"/><circle cx="73" cy="46" r="2.2" fill="${accent}"/>`
      + `<ellipse cx="60" cy="66" rx="7" ry="10" fill="${ink}"/>`
      + `<path d="M34 84 q6 5 12 0 M74 90 q6 5 12 0" stroke="${dark}" stroke-width="2.4" fill="none"/>`
      + `<path d="M30 100 q14 8 30 2 q16 6 30-2" stroke="#8a9aa8" stroke-width="3" fill="none" stroke-dasharray="5 4"/>`
      + `<rect x="52" y="84" width="16" height="12" rx="2" fill="#5d6a76"/><circle cx="60" cy="90" r="2.6" fill="${ink}"/>`,
    golem:
      `<rect x="6" y="42" width="26" height="54" rx="11"/><rect x="88" y="42" width="26" height="54" rx="11"/>`
      + `<circle cx="19" cy="100" r="13"/><circle cx="101" cy="100" r="13"/>`
      + `<path d="M30 38 L90 38 L96 112 L24 112Z"/><path d="M60 38 L90 38 L96 112 L60 112Z" fill="${dark}" opacity=".4"/>`
      + `<path d="M38 40 L42 12 L78 12 L82 40Z"/><path d="M42 12 L54 4 L66 12Z" fill="${dark}"/>`
      + `<circle cx="51" cy="27" r="3.6" fill="${accent}"/><circle cx="69" cy="27" r="3.6" fill="${accent}"/>`
      + `<path d="M48 36 h24" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`
      + `<path d="M34 52 l12 8 l-6 10 M84 58 l-10 10 l8 8" stroke="${dark}" stroke-width="2.6" fill="none"/>`
      + `<circle cx="60" cy="74" r="13" fill="${accent}"/><circle cx="60" cy="74" r="7" fill="#ffd98a"/>`
      + `<path d="M30 44 q8-8 16-2 M74 42 q10-6 16 2" stroke="#7fd069" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    serpent:
      `<ellipse cx="58" cy="100" rx="46" ry="14"/><ellipse cx="58" cy="86" rx="36" ry="13" fill="${dark}" opacity=".55"/>`
      + `<path d="M78 92 Q96 66 88 42 Q84 26 68 22 L76 44 Q82 66 64 88Z"/>`
      + `<path d="M52 30 Q58 6 82 8 Q104 12 102 30 Q100 44 82 46 L58 46 Q48 42 52 30Z"/>`
      + `<circle cx="72" cy="26" r="4" fill="${ink}"/><circle cx="90" cy="26" r="4" fill="${ink}"/>`
      + `<path d="M62 18 l6 6 M98 18 l-6 6" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M98 38 q12 2 16-4 M114 34 l-6 1 M114 34 l-5-4" stroke="#e74c3c" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
      + `<path d="M60 40 l4 8 l4-8 M74 42 l4 8 l4-8" fill="#fff"/>`
      + `<path d="M30 96 q10-8 20 0 M58 104 q10-8 20 0 M40 82 q10-8 20 0" stroke="${accent}" stroke-width="2.6" fill="none"/>`
      + `<circle cx="24" cy="84" r="6" fill="${accent}"/><circle cx="18" cy="94" r="5" fill="${accent}"/>`,
    spider:
      `<path d="M38 52 L10 26 M34 68 L4 60 M36 86 L12 108 M82 52 L110 26 M86 68 L116 60 M84 86 L108 108" stroke="${dark}" stroke-width="7" fill="none" stroke-linecap="round"/>`
      + `<path d="M40 44 L24 18 M80 44 L96 18" stroke="${dark}" stroke-width="6" fill="none" stroke-linecap="round"/>`
      + `<ellipse cx="60" cy="78" rx="31" ry="33"/><ellipse cx="60" cy="78" rx="31" ry="33" fill="${dark}" opacity=".25"/>`
      + `<path d="M60 56 l9 13 l-9 13 l-9-13Z" fill="${accent}"/>`
      + `<circle cx="60" cy="38" r="19"/>`
      + `<circle cx="52" cy="34" r="3.6" fill="#ff5a4e"/><circle cx="68" cy="34" r="3.6" fill="#ff5a4e"/><circle cx="45" cy="41" r="2.4" fill="#ff5a4e"/><circle cx="75" cy="41" r="2.4" fill="#ff5a4e"/>`
      + `<path d="M50 48 l4 9 l4-8 M62 49 l4 8 l4-9" fill="#fff"/>`
      + `<path d="M60 18 v-12 M52 8 h16" stroke="#d8d8d8" stroke-width="1.8"/>`,
    rogue:
      `<path d="M60 4 Q92 12 88 48 L98 112 L22 112 L32 48 Q28 12 60 4Z"/>`
      + `<path d="M60 4 Q92 12 88 48 L98 112 L60 112Z" fill="${dark}" opacity=".45"/>`
      + `<ellipse cx="60" cy="34" rx="18" ry="20" fill="#e8c39a"/>`
      + `<rect x="41" y="28" width="38" height="11" rx="5" fill="${ink}"/>`
      + `<circle cx="52" cy="33" r="2.6" fill="#fff"/><circle cx="68" cy="33" r="2.6" fill="#fff"/>`
      + `<path d="M50 50 Q60 56 71 48" stroke="${ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`
      + `<path d="M42 58 Q60 70 78 58 L74 72 Q60 80 46 72Z" fill="${accent}"/>`
      + `<circle cx="42" cy="92" r="11" fill="#8a5a2b"/><path d="M36 84 q6-6 12 0" stroke="#5d3410" stroke-width="3" fill="none"/><text x="42" y="97" font-size="12" text-anchor="middle" fill="${accent}" font-weight="bold">g</text>`
      + `<g transform="rotate(-28 94 74)"><path d="M90 44 L94 32 L98 44 L96 72 L92 72Z" fill="#dfe9f2"/><rect x="86" y="72" width="16" height="5" rx="2" fill="#f2c14e"/><rect x="91" y="77" width="6" height="13" rx="3" fill="#5d3410"/></g>`,
    imp:
      `<path d="M28 62 Q4 52 6 28 Q22 40 34 44Z M92 62 Q116 52 114 28 Q98 40 86 44Z" fill="${dark}"/>`
      + `<path d="M40 26 L26 4 L50 16Z M80 26 L94 4 L70 16Z" fill="#f3e2c8"/>`
      + `<path d="M34 34 Q60 14 86 34 Q96 66 82 100 L38 100 Q24 66 34 34Z"/>`
      + `<ellipse cx="60" cy="78" rx="17" ry="20" fill="${light}" opacity=".8"/>`
      + `<circle cx="48" cy="44" r="4.4" fill="${ink}"/><circle cx="72" cy="44" r="4.4" fill="${ink}"/>`
      + `<path d="M40 35 l13 5 M80 35 l-13 5" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`
      + `<path d="M44 58 Q60 70 76 58 L72 66 L66 60 L60 67 L54 60 L48 66Z" fill="#fff"/>`
      + `<path d="M84 96 Q104 104 108 88" stroke="${main}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M108 88 l-9-2 l5 9Z" fill="${accent}"/>`
      + `<path d="M44 100 l-4 12 M76 100 l4 12" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>`,
    rat:
      `<path d="M18 92 Q-4 84 6 52" stroke="#d88aa0" stroke-width="6" fill="none" stroke-linecap="round"/>`
      + `<ellipse cx="54" cy="82" rx="42" ry="27"/>`
      + `<ellipse cx="54" cy="90" rx="28" ry="16" fill="${light}" opacity=".75"/>`
      + `<path d="M78 58 Q108 52 112 70 Q108 88 80 86 Q68 72 78 58Z"/>`
      + `<circle cx="80" cy="46" r="11"/><circle cx="80" cy="46" r="6" fill="#f2a2b8"/>`
      + `<circle cx="94" cy="64" r="3.6" fill="${ink}"/><circle cx="110" cy="71" r="3.4" fill="#d86a8a"/>`
      + `<path d="M104 78 l3 8 l4-7" fill="#fff"/>`
      + `<path d="M104 66 l14-4 M105 74 l14 2" stroke="#e8e8e8" stroke-width="1.8"/>`
      + `<circle cx="66" cy="98" r="9" fill="${accent}"/><text x="66" y="103" font-size="11" text-anchor="middle" fill="#7a4a08" font-weight="bold">g</text>`
      + `<path d="M34 104 v8 M78 104 v8" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>`,
    hound:
      `<path d="M22 70 Q6 56 14 38 Q28 50 34 60Z"/>`
      + `<ellipse cx="56" cy="76" rx="40" ry="27"/>`
      + `<path d="M78 44 Q104 34 112 54 Q114 74 92 78 L76 72Z"/>`
      + `<path d="M80 42 L70 14 L94 30Z M100 40 L106 12 L114 36Z" fill="${dark}"/>`
      + `<circle cx="94" cy="52" r="3.8" fill="${ink}"/>`
      + `<ellipse cx="110" cy="64" rx="6" ry="5" fill="${ink}"/>`
      + `<path d="M92 72 l4 8 l4-7 M102 72 l3 7 l4-6" fill="#fff"/>`
      + `<path d="M74 66 Q86 78 100 76" stroke="${accent}" stroke-width="7" fill="none"/><path d="M82 74 l3 8 l4-7 M94 76 l3 8 l4-7" fill="#dfe9f2"/>`
      + `<path d="M34 96 v16 M76 96 v16" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>`
      + `<path d="M44 58 q6-10 14-4 M52 52 q4-8 12-6" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    moth:
      `<ellipse cx="28" cy="56" rx="27" ry="42" transform="rotate(-22 28 56)"/>`
      + `<ellipse cx="92" cy="56" rx="27" ry="42" transform="rotate(22 92 56)"/>`
      + `<circle cx="24" cy="44" r="9" fill="${accent}" opacity=".85"/><circle cx="96" cy="44" r="9" fill="${accent}" opacity=".85"/>`
      + `<circle cx="34" cy="76" r="6" fill="${dark}" opacity=".6"/><circle cx="86" cy="76" r="6" fill="${dark}" opacity=".6"/>`
      + `<ellipse cx="60" cy="68" rx="16" ry="40" fill="${dark}"/>`
      + `<path d="M46 56 h28 M45 72 h30 M47 88 h26" stroke="${light}" stroke-width="3"/>`
      + `<circle cx="60" cy="30" r="14" fill="${dark}"/>`
      + `<circle cx="54" cy="29" r="3.4" fill="${accent}"/><circle cx="66" cy="29" r="3.4" fill="${accent}"/>`
      + `<path d="M52 18 Q40 2 28 4 M68 18 Q80 2 92 4" stroke="${dark}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
      + `<circle cx="28" cy="4" r="4" fill="${accent}"/><circle cx="92" cy="4" r="4" fill="${accent}"/>`,
    bat:
      `<path d="M44 48 Q14 30 4 52 Q16 56 14 70 Q28 64 32 80 Q42 66 48 62Z M76 48 Q106 30 116 52 Q104 56 106 70 Q92 64 88 80 Q78 66 72 62Z" fill="${dark}"/>`
      + `<ellipse cx="60" cy="66" rx="24" ry="34"/>`
      + `<ellipse cx="60" cy="76" rx="14" ry="22" fill="${light}" opacity=".7"/>`
      + `<path d="M44 36 L38 10 L56 26Z M76 36 L82 10 L64 26Z"/>`
      + `<path d="M45 30 L42 17 L52 26Z M75 30 L78 17 L68 26Z" fill="#d88aa0"/>`
      + `<circle cx="51" cy="48" r="3.6" fill="#ff5a4e"/><circle cx="69" cy="48" r="3.6" fill="#ff5a4e"/>`
      + `<circle cx="69" cy="48" r="8.5" fill="none" stroke="${accent}" stroke-width="2.4"/><path d="M74 55 q6 12 2 24" stroke="${accent}" stroke-width="1.8" fill="none"/>`
      + `<path d="M50 60 Q60 66 70 60 L66 68 L60 62 L54 68Z" fill="#fff"/>`
      + `<path d="M50 98 l-3 10 M70 98 l3 10" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`,
    wizard:
      `<path d="M34 112 L44 56 L76 56 L86 112Z"/>`
      + `<path d="M60 56 L76 56 L86 112 L60 112Z" fill="${dark}" opacity=".45"/>`
      + `<path d="M46 62 Q60 96 74 62 L70 104 Q60 112 50 104Z" fill="#e8e2d4"/>`
      + `<ellipse cx="60" cy="46" rx="15" ry="16" fill="#e8c39a"/>`
      + `<circle cx="54" cy="45" r="2.6" fill="${ink}"/><circle cx="66" cy="45" r="2.6" fill="${ink}"/>`
      + `<circle cx="54" cy="45" r="6" fill="none" stroke="${accent}" stroke-width="1.8"/><circle cx="66" cy="45" r="6" fill="none" stroke="${accent}" stroke-width="1.8"/>`
      + `<path d="M34 36 Q60 24 86 36 L82 42 Q60 34 38 42Z" fill="${dark}"/>`
      + `<path d="M44 32 Q48 6 72 2 Q64 16 74 30 Q58 24 44 32Z"/>`
      + `<text x="56" y="24" font-size="11" fill="${accent}">✦</text><text x="66" y="14" font-size="9" fill="${accent}">✦</text>`
      + `<rect x="94" y="34" width="5" height="78" rx="2.5" fill="#5d3410"/><circle cx="96" cy="27" r="10" fill="${accent}"/><circle cx="93" cy="24" r="3.4" fill="#fff3cf"/>`
      + `<rect x="16" y="76" width="24" height="30" rx="3" fill="#7a1616" transform="rotate(-8 28 91)"/><path d="M22 84 h13 M22 92 h13" stroke="#e8d5a8" stroke-width="2.4"/>`,
    skeleton:
      `<path d="M38 112 L42 66 L78 66 L82 112Z" fill="#2e3440"/>`
      + `<path d="M48 68 h24 M47 78 h26 M47 88 h26" stroke="#e8e2d4" stroke-width="4" stroke-linecap="round"/>`
      + `<path d="M52 64 L60 74 L68 64 L64 60 L60 65 L56 60Z" fill="#c0392b"/>`
      + `<path d="M36 30 Q36 6 60 6 Q84 6 84 30 Q84 46 74 50 L74 60 L46 60 L46 50 Q36 46 36 30Z"/>`
      + `<ellipse cx="49" cy="32" rx="7" ry="9" fill="${ink}"/><ellipse cx="71" cy="32" rx="7" ry="9" fill="${ink}"/>`
      + `<circle cx="49" cy="33" r="2.4" fill="#ff7a3c"/><circle cx="71" cy="33" r="2.4" fill="#ff7a3c"/>`
      + `<path d="M60 38 l-4 9 h8Z" fill="${ink}"/>`
      + `<path d="M48 54 h24 M52 50 v9 M60 50 v10 M68 50 v9" stroke="${ink}" stroke-width="2.2"/>`
      + `<path d="M44 14 l8 8 l-5 6" stroke="${dark}" stroke-width="2" fill="none"/>`
      + `<path d="M86 84 Q104 66 100 44 Q112 62 96 88Z" fill="#fdf6e0"/><path d="M88 86 Q100 68 99 48" stroke="#c99b5f" stroke-width="2" fill="none"/>`,
    crab:
      `<path d="M34 84 L14 100 M40 92 L24 110 M86 84 L106 100 M80 92 L96 110" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>`
      + `<circle cx="18" cy="56" r="19"/><circle cx="102" cy="56" r="19"/>`
      + `<path d="M8 44 Q20 34 30 44 L20 54Z M112 44 Q100 34 90 44 L100 54Z" fill="${light}"/>`
      + `<ellipse cx="60" cy="78" rx="38" ry="30"/>`
      + `<path d="M28 66 Q60 48 92 66" stroke="${dark}" stroke-width="3" fill="none"/>`
      + `<path d="M38 84 q8-7 16 0 M66 84 q8-7 16 0" stroke="${accent}" stroke-width="2.6" fill="none"/>`
      + `<path d="M48 54 L44 34 M72 54 L76 34" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`
      + `<circle cx="44" cy="30" r="8" fill="#fff"/><circle cx="76" cy="30" r="8" fill="#fff"/>`
      + `<circle cx="44" cy="31" r="3.6" fill="${ink}"/><circle cx="76" cy="31" r="3.6" fill="${ink}"/>`
      + `<path d="M48 94 Q60 88 72 94" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      + `<circle cx="36" cy="62" r="5" fill="#7fd069"/><circle cx="84" cy="60" r="4" fill="#7fd069"/><circle cx="60" cy="56" r="6" fill="#f2c14e"/>`,
    hero:
      `<path d="M36 52 Q20 84 28 112 L44 112 Q40 78 46 56Z" fill="${dark}"/>`
      + `<path d="M42 112 L48 60 L74 60 L80 112Z"/>`
      + `<path d="M48 60 L61 60 L61 112 L42 112Z" fill="${dark}" opacity=".35"/>`
      + `<ellipse cx="61" cy="42" rx="15" ry="17" fill="#f0c8a0"/>`
      + `<circle cx="55" cy="41" r="2.6" fill="${ink}"/><circle cx="67" cy="41" r="2.6" fill="${ink}"/>`
      + `<path d="M49 34 l10 3 M73 34 l-10 3" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`
      + `<path d="M54 52 Q61 57 68 52" stroke="#8a4a3a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
      + `<ellipse cx="61" cy="28" rx="27" ry="7" fill="${dark}"/><path d="M45 28 Q47 10 61 10 Q75 10 77 28Z" fill="${dark}"/>`
      + `<rect x="45" y="23" width="32" height="6" fill="${main}"/><circle cx="77" cy="18" r="5" fill="#ff7a3c"/>`
      + `<path d="M46 58 Q61 68 76 58 L72 70 Q61 76 50 70Z" fill="#f2c14e"/>`
      + `<g transform="rotate(-7 34 84)"><rect x="18" y="64" width="32" height="42" rx="4" fill="#5d3410"/><rect x="22" y="68" width="24" height="34" rx="2" fill="#fdf6e0"/><text x="34" y="92" font-size="19" text-anchor="middle" fill="${main}" font-weight="bold" font-family="Georgia">${glyph || 'E'}</text></g>`
      + `<path d="M84 96 Q102 70 98 40 Q112 66 92 100Z" fill="#fdf6e0"/><path d="M86 98 Q100 72 98 44" stroke="#c99b5f" stroke-width="2.2" fill="none"/>`
      + `<rect x="44" y="104" width="14" height="8" fill="${ink}"/><rect x="66" y="104" width="14" height="8" fill="${ink}"/>`,
  };
  return `<svg width="${size}" height="${size * 0.96}" viewBox="0 0 120 116" role="img" aria-label="${shape}">`
    + `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0.7" y2="1">`
    + `<stop offset="0" stop-color="${light}"/><stop offset="0.55" stop-color="${main}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`
    + `<ellipse cx="60" cy="110" rx="42" ry="6" fill="rgba(0,0,0,.45)"/>`
    + `<g fill="url(#${id})" stroke="rgba(20,12,6,.55)" stroke-width="2.2" stroke-linejoin="round">${bodies[shape] || bodies.imp}</g></svg>`;
}
// Suit-specific card art: a little patterned scene per ledger suit —
// flames, coin stacks, thorn vines, glass shards — with the type medallion.
export function cardArt(card) {
  const suit = SUITS[card.suit].id, off = (card.base % 5) * 7 - 14;
  const scenes = {
    ember: `<rect width="120" height="62" fill="#4a1408"/>`
      + [16,60,104].map((x,i) => `<path d="M${x+off} 58 Q${x-16+off} 32 ${x+off} ${4+i*5} Q${x+17+off} 34 ${x+6+off} 58Z" fill="${['#e74c3c','#ff7a3c','#f2a03c'][i]}" opacity=".92"/>`).join('')
      + [30,90].map(x => `<path d="M${x-off} 58 Q${x-9-off} 40 ${x-off} 24 Q${x+10-off} 42 ${x+4-off} 58Z" fill="#ffd98a" opacity=".85"/>`).join('')
      + `<circle cx="${34+off}" cy="18" r="2.4" fill="#ffd98a"/><circle cx="${92-off}" cy="12" r="2" fill="#ffd98a"/><circle cx="64" cy="8" r="1.8" fill="#ffb347"/>`
      + `<ellipse cx="60" cy="58" rx="52" ry="7" fill="#2a0c04"/>`,
    gilt: `<rect width="120" height="62" fill="#4a3408"/>`
      + [24,48,74,98].map((x,i) => `<g><ellipse cx="${x+off/2}" cy="${52-i*4}" rx="13" ry="5" fill="#c98a2b"/><ellipse cx="${x+off/2}" cy="${46-i*4}" rx="13" ry="5" fill="#f2c14e"/><ellipse cx="${x+off/2}" cy="${40-i*4}" rx="13" ry="5" fill="#ffd98a"/><text x="${x+off/2}" y="${44-i*4}" font-size="9" text-anchor="middle" fill="#7a4a08" font-weight="bold">g</text></g>`).join('')
      + `<path d="M8 16 Q60 2 112 16" stroke="#f2c14e" stroke-width="2" fill="none" stroke-dasharray="4 4"/>`,
    thorn: `<rect width="120" height="62" fill="#14301a"/>`
      + `<path d="M-4 54 Q30 ${18+off} 62 40 Q92 58 124 22" stroke="#3f7a34" stroke-width="5" fill="none"/>`
      + `<path d="M-4 22 Q40 48 78 30 Q102 18 124 44" stroke="#2e5c26" stroke-width="4" fill="none"/>`
      + [18,46,76,102].map((x,i) => `<ellipse cx="${x}" cy="${i%2?20:44}" rx="10" ry="5" fill="#7fd069" transform="rotate(${i%2?-30:30} ${x} ${i%2?20:44})"/>`).join('')
      + `<circle cx="${60+off}" cy="30" r="9" fill="#c0392b"/><circle cx="${60+off}" cy="30" r="4.5" fill="#e74c3c"/>`
      + [30,62,94].map(x => `<path d="M${x} 44 l5-9 l3 10Z" fill="#d8e8c8"/>`).join(''),
    glass: `<rect width="120" height="62" fill="#10283d"/>`
      + [[8,58,34,10,52,58],[40,58,66,4,88,58],[76,58,100,16,116,58],[22,58,44,26,62,58]].map((pts,i) =>
        `<polygon points="${pts.map((v,j) => j%2 ? v : v+off/2).join(',')}" fill="${['#7fd4ff','#aee6ff','#4a9ac8','#c8f0ff'][i]}" opacity="${0.45+i*0.13}" stroke="#dff4ff" stroke-width="1.2"/>`).join('')
      + `<path d="M14 12 l16 12 M96 8 l-12 16" stroke="#dff4ff" stroke-width="1.6" opacity=".8"/>`
      + `<circle cx="${88-off}" cy="14" r="2.2" fill="#fff"/>`,
  };
  return `<svg viewBox="0 0 120 62" preserveAspectRatio="xMidYMid slice" width="100%" height="62" aria-hidden="true">${scenes[suit]}`
    + `<circle cx="60" cy="31" r="17" fill="rgba(253,246,224,.94)" stroke="${card.color}" stroke-width="3"/>`
    + `<text x="60" y="40" font-size="21" text-anchor="middle" fill="#2a1a0f">${TYPE_ICON[card.type]}</text></svg>`;
}
// The vault itself: rose window, arches, suit banners, lanterns, braziers
// and a tiled floor, so the combat stage is a place, not a gradient.
export function vaultBackdrop() {
  const banners = SUITS.map((su, i) => {
    const x = 118 + i * 208;
    return `<g><rect x="${x}" y="0" width="64" height="118" fill="${su.color}" opacity=".82"/>`
      + `<path d="M${x} 118 L${x+32} 96 L${x+64} 118Z" fill="${su.color}" opacity=".82"/>`
      + `<rect x="${x}" y="0" width="64" height="10" fill="#2a1a0f"/>`
      + `<text x="${x+32}" y="58" font-size="30" text-anchor="middle">${['🔥','🪙','🌿','🔷'][i]}</text>`
      + `<text x="${x+32}" y="84" font-size="13" text-anchor="middle" fill="#fff3cf" font-weight="bold" letter-spacing="2">${su.name.toUpperCase()}</text></g>`;
  }).join('');
  const columns = [40, 250, 470, 680, 820].map(x =>
    `<g><rect x="${x}" y="70" width="34" height="330" fill="#3a2a3d"/><rect x="${x-6}" y="56" width="46" height="18" fill="#54405c"/>`
    + `<rect x="${x-6}" y="392" width="46" height="18" fill="#54405c"/><path d="M${x+8} 80 v310 M${x+26} 80 v310" stroke="#2a1c2e" stroke-width="4"/></g>`).join('');
  const lanterns = [62, 254, 462, 670, 808].map((x, i) =>
    `<g><line x1="${x}" y1="0" x2="${x}" y2="${64+i*14}" stroke="#8a5a2b" stroke-width="2.4"/>`
    + `<circle cx="${x}" cy="${82+i*14}" r="17" fill="#ffb347" opacity=".28"/><rect x="${x-9}" y="${68+i*14}" width="18" height="26" rx="5" fill="#3a2412" stroke="#c99b5f" stroke-width="2"/>`
    + `<circle cx="${x}" cy="${81+i*14}" r="6" fill="#ffd98a"/></g>`).join('');
  const embers = Array.from({length: 26}, (_, i) =>
    `<circle cx="${(i*173)%860}" cy="${(i*97)%380+30}" r="${1.4+(i%3)}" fill="#ffb347" opacity="${0.35+(i%4)*0.15}"/>`).join('');
  const floor = Array.from({length: 9}, (_, i) =>
    `<polygon points="${i*110-60},520 ${i*110+30},404 ${i*110+86},404 ${i*110+50},520" fill="${i%2?'#4a2f18':'#5d3a1e'}" stroke="#2a1a0f" stroke-width="2"/>`).join('');
  return `<svg class="backdrop" viewBox="0 0 860 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<defs><radialGradient id="rose" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".6" stop-color="#c86a8a"/><stop offset="1" stop-color="#5d2a4d"/></radialGradient></defs>`
    + `<rect width="860" height="520" fill="#2b1c2e"/>`
    + `<path d="M60 404 L60 150 Q60 40 200 40 L660 40 Q800 40 800 150 L800 404Z" fill="#38253d"/>`
    + `<circle cx="430" cy="168" r="104" fill="url(#rose)" stroke="#c99b5f" stroke-width="7"/>`
    + Array.from({length: 8}, (_, i) => { const a = i*Math.PI/4;
        return `<line x1="430" y1="168" x2="${430+100*Math.cos(a)}" y2="${168+100*Math.sin(a)}" stroke="#2a1a0f" stroke-width="5"/>`
        + `<circle cx="${430+68*Math.cos(a+0.39)}" cy="${168+68*Math.sin(a+0.39)}" r="17" fill="${['#ff7a3c','#f2c14e','#7fd069','#7fd4ff'][i%4]}" opacity=".75"/>`; }).join('')
    + `<circle cx="430" cy="168" r="30" fill="#2a1a0f" stroke="#c99b5f" stroke-width="4"/><text x="430" y="182" font-size="34" text-anchor="middle">🔥</text>`
    + columns + banners + lanterns + embers
    + `<rect y="404" width="860" height="116" fill="#3a2412"/>${floor}`
    + `<g><path d="M52 404 h56 l-8 26 h-40Z" fill="#2a1a0f"/><path d="M80 404 q-16-34 0-58 q16 24 0 58Z" fill="#ff7a3c"/><path d="M80 404 q-8-20 0-34 q8 14 0 34Z" fill="#ffd98a"/></g>`
    + `<g><path d="M752 404 h56 l-8 26 h-40Z" fill="#2a1a0f"/><path d="M780 404 q-16-34 0-58 q16 24 0 58Z" fill="#ff7a3c"/><path d="M780 404 q-8-20 0-34 q8 14 0 34Z" fill="#ffd98a"/></g>`
    + `</svg>`;
}
export function cardHTML(card, opts = {}) {
  const cls = ['card', card.rarity, opts.selected ? 'selected' : '', opts.unaffordable ? 'unaffordable' : ''].join(' ');
  return `<div class="${cls}" ${opts.action ? `data-action="${opts.action}" data-i="${opts.i}"` : ''} title="${card.text}">
    <div class="cost">${card.cost}</div><div class="cname">${card.name}</div>
    <div class="ctype">${card.type} · ${card.rarity}</div>
    <div class="art">${cardArt(card)}</div>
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
    ${row('CARDS SEEN', seenCards, 144)}${row('RELICS HELD', run ? run.relics.length : 0, 132)}
    ${row('FOES MET', seenFoes, 36)}${row('GOALS', ach, 48)}
    ${row('DECK', run ? run.deck.length : 0, 30)}${row('EMBER BANKED', run ? run.emberBanked : m.bankedTotal, 300)}
    <h3 style="margin-top:8px">Relics</h3><div class="relicrow">
    ${(run ? run.relics : []).map(r => `<div class="relic" title="${r.name}: ${r.desc}">${r.glyph || '✦'}${r.tier > 1 ? '<small>' + 'I'.repeat(r.tier) + '</small>' : ''}</div>`).join('') || '<span class="piles">none yet</span>'}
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
    <div class="stage"><div class="scene">${vaultBackdrop()}
      <div class="actlabel">${ACT_NAMES[run.act]} · ${c.kind.toUpperCase()} · Turn ${c.turn}</div>
      <div class="herofig">${foeSVG('hero', 132, hero.color, hero.glyph)}<div class="heroname" style="color:${hero.color}">${hero.name}</div>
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
  // Boss centred at the top; rows spaced so node pills never touch.
  const pos = n => n.type === 'boss' ? [400, 38]
    : [86 + n.col * 202 + (n.row % 2) * 36, 440 - n.row * 55];
  for (const row of run.map) for (const n of row) for (const nx of n.next) {
    const t = run.map.flat().find(x => x.id === nx); if (!t) continue;
    const [x1, y1] = pos(n), [x2, y2] = pos(t);
    lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${reach.includes(nx) && (!run.atNode || run.atNode === n.id) ? '#ffb347' : '#6b4a26'}" stroke-width="3" stroke-dasharray="7 6"/>`;
  }
  for (const row of run.map) for (const n of row) {
    const [x, y] = pos(n);
    nodes += `<div class="mapnode ${n.type === 'boss' ? 'boss' : ''} ${reach.includes(n.id) ? 'reachable' : ''} ${n.done ? 'done' : ''}"
      style="left:${x}px;top:${y}px" ${reach.includes(n.id) ? `data-action="node" data-id="${n.id}"` : ''} title="${n.type}"><span class="nicon">${NODE_ICON[n.type]}</span><small>${n.type}</small></div>`;
  }
  const all = run.map.flat();
  const counts = {};
  for (const n of all) counts[n.type] = (counts[n.type] || 0) + 1;
  const cleared = all.filter(n => n.done).length;
  const legend = ['combat','elite','shop','rest','event','boss']
    .map(t => `<span class="legenditem">${NODE_ICON[t]} ${t} <b>${counts[t] || 0}</b></span>`).join('');
  return topbar(G) + `<div class="main">${progressRail(G)}<div class="panelwrap">
    <div class="panel"><h2>${ACT_NAMES[run.act]}</h2>
    <div class="mapstats"><span>Act progress <b>${cleared} of ${all.length}</b> nodes cleared</span><span>Roads open <b>${reach.length}</b></span><span>Ember <b>${run.ember}</b> · loot ×${(1 + run.ember / 100).toFixed(2)}</span><span>Gold <b>${run.gold}g</b></span><span>HP <b>${run.hp}/${run.maxHp}</b></span></div>
    <div class="maplegend">${legend}</div>
    <div class="mapwrap"><svg width="800" height="488" style="position:absolute;inset:0">${lines}</svg>${nodes}</div>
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
    <button class="btn ghost" data-action="achievements">🏆 Goals ${Object.keys(m.achievements).length}/48</button>
    <button class="btn ghost" data-action="history">🕘 Run History</button></div>
    <div class="msg">${G.message || `Runs ${m.runs} · Wins ${m.wins} · Ember banked all-time ${m.bankedTotal}`}</div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderReward(G) {
  const r = G.reward, run = G.run, m = G.meta;
  const spoils = r.spoils != null ? r.spoils : Math.round(r.gold / parseFloat(r.emberMult));
  const bonus = r.bonus != null ? r.bonus : r.gold - spoils;
  const bankGold = run.ember * 2, bankHeal = Math.min(14, 4 + Math.floor(run.ember / 6));
  const mult = (1 + run.ember / 100).toFixed(2);
  const suitCount = [0,1,2,3].map(i => run.deck.filter(c => c.suit === i).length);
  const typeCount = t => run.deck.filter(c => c.type === t).length;
  const avgCost = run.deck.length ? (run.deck.reduce((a,c) => a + c.cost, 0) / run.deck.length).toFixed(2) : '0';
  const upgraded = run.deck.filter(c => c.upgraded).length;
  const ledgerRow = (label, val, cls='') => `<div class="ledgerrow ${cls}"><span>${label}</span><b>${val}</b></div>`;
  return topbar(G) + `<div class="panelwrap rewardwrap"><div class="panel rewardpanel">
    <h2>⚔ Victory — the ledger pays out</h2>
    <div class="rewardgrid">
      <div class="rewardcol">
        <h3>📜 Payout Ledger</h3>
        ${ledgerRow('Combat spoils', spoils + 'g')}
        ${ledgerRow('Ember multiplier', '×' + r.emberMult)}
        ${ledgerRow('Multiplier bonus', '+' + bonus + 'g')}
        ${ledgerRow('Gold paid', '+' + r.gold + 'g', 'total')}
        ${ledgerRow('Gold held now', run.gold + 'g')}
        ${ledgerRow('Relic gained', r.relic ? (r.relic.glyph || '✦') + ' ' + r.relic.name : '— none this fight')}
        ${r.relic ? `<div class="ledgernote">${r.relic.desc}</div>` : ''}
        ${ledgerRow('Potion gained', r.potion ? '🧪 ' + r.potion : '— none this fight')}
        ${ledgerRow('HP', run.hp + ' / ' + run.maxHp)}
        <h3 style="margin-top:12px">Ledger Progress</h3>
        ${ledgerRow('Cards seen', Object.keys(m.seenCards).length + ' of 144')}
        ${ledgerRow('Relics held', run.relics.length + ' of 132')}
        ${ledgerRow('Foes met', Object.keys(m.seenFoes).length + ' of 36')}
        ${ledgerRow('Goals', Object.keys(m.achievements).length + ' of 48')}
        ${ledgerRow('Combats won', run.combatsWon + ' · kills ' + run.kills)}
      </div>
      <div class="rewardcol centre">
        <h3>Choose a card for your deck</h3>
        <div class="offers">${r.cards.map((card, i) => cardHTML(card, { action: 'pickcard', i })).join('')}</div>
        <div class="rowbtns"><button class="btn ghost" data-action="skipcard">Skip (+15g)</button></div>
        <div class="ledgernote" style="text-align:center">Picking or skipping moves you to the map,<br>where the bank-or-push decision waits.</div>
        <div class="rewardcol" style="margin-top:14px">
          <h3>Run State</h3>
          ${ledgerRow('Hero', ['Mira the Auditor','Tomas the Thornbroker','Vesper the Glass Gambler'][run.heroIdx])}
          ${ledgerRow('Act', (run.act + 1) + ' of 3 · Ascension ' + run.ascension)}
          ${ledgerRow('Push streak', run.pushStreak + ' · foes +' + (run.depthBonus * 12) + '%')}
          ${ledgerRow('Ember banked this run', run.emberBanked + ' of 300')}
          ${ledgerRow('Events resolved', (run.eventsResolved || 0) + ' of 36')}
          ${ledgerRow('Elite fights won', run.elitesWon || 0)}
        </div>
      </div>
      <div class="rewardcol">
        <h3>Next Decision — priced</h3>
        <div class="decision bank"><b>🏦 BANK NOW</b><span>Convert ${run.ember} Ember → +${bankGold}g and heal ${bankHeal}. Safe forever, multiplier resets.</span></div>
        <div class="decision push"><b>🔥 PUSH DEEPER</b><span>Keep ×${mult} loot on every payout. Foes +12% stronger (streak ${run.pushStreak}); one solid hit spills ${Math.floor(run.ember/2)} Ember.</span></div>
        <h3 style="margin-top:12px">Your Deck — ${run.deck.length} cards</h3>
        ${SUITS.map((su,i) => ledgerRow(`<i class="suitdot" style="background:${su.color}"></i>${su.name}`, suitCount[i])).join('')}
        ${ledgerRow('Attacks / Skills / Powers', typeCount('attack') + ' / ' + typeCount('skill') + ' / ' + typeCount('power'))}
        ${ledgerRow('Average cost', avgCost + ' ⚡')}
        ${ledgerRow('Upgraded', upgraded + ' of ' + run.deck.length)}
        ${ledgerRow('Potions carried', run.potions.length + ' / ' + potionSlots(run))}
      </div>
    </div>
    <div class="rewardfoot"><span><b>Relics held (${run.relics.length}):</b> ${run.relics.map(r => `<span class="footrelic" title="${r.name}: ${r.desc}">${r.glyph || '✦'} ${r.name}</span>`).join(' ') || 'none yet'}</span>
    <span class="footlog">${run.log.slice(-3).map(l => '· ' + l).join('<br>')}</span></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderShop(G) {
  const s = G.shop;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>⚖ The Thorn Market</h2>
    <div class="sub">Gold ${G.run.gold}g · Ember ${G.run.ember} (banked value ${G.run.ember * 2}g). Prices rise with your push streak.</div>
    <div class="shopgrid">${s.cards.map((it, i) => `<div>${cardHTML(it.card, { action: 'buycard', i })}<div class="price">${it.sold ? 'SOLD' : it.price + 'g'}</div></div>`).join('')}
    ${s.relic ? `<div class="minicard" style="width:150px"><b>${s.relic.glyph || '✦'} ${s.relic.name}</b><br>${s.relic.desc}<div class="price">${s.relicSold ? 'SOLD' : s.relicPrice + 'g'}</div><button class="btn ghost" data-action="buyrelic">Buy relic</button></div>` : ''}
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
  const relics = RELICS.map(r => `<div class="minicard"><b>${r.glyph || '✦'} ${r.name}</b><br>${r.desc}</div>`).join('');
  const potions = POTIONS.map(p => `<div class="minicard"><b>🧪 ${p[0]}</b><br>${p[3]}</div>`).join('');
  const events = EVENTS.map(ev => `<div class="minicard" style="width:172px"><b>？ ${ev[0]}</b><br>${ev[2].map(c => c[0]).join(' · ')}</div>`).join('');
  const foes = [...ENEMIES.map(e => e[0]), ...ELITES.map(e => e[0] + ' (elite)'), ...BOSSES.map(e => e[0])];
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>📖 The Ember Codex — ${Object.keys(seen).length} of 144 cards seen</h2>
    <div class="sub">36 base cards × 4 ledger suits (Ember / Gilt / Thorn / Glass). Foes met: ${Object.keys(G.meta.seenFoes).length} of 36 — ${foes.join(' · ')}</div>
    <div class="codexgrid">${grid}</div><h2 style="margin-top:16px">132 Relics (33 families × 4 tiers)</h2><div class="codexgrid">${relics}</div>
    <h2 style="margin-top:16px">36 Potions (12 kinds × 3 strengths)</h2><div class="codexgrid">${potions}</div>
    <h2 style="margin-top:16px">36 Events</h2><div class="codexgrid">${events}</div>
    <div class="rowbtns"><button class="btn" data-action="back">← Back</button></div>
    </div></div><div class="totals">${TOTALS}</div>`;
}
export function renderAchievements(G) {
  const got = G.meta.achievements;
  return topbar(G) + `<div class="panelwrap"><div class="panel"><h2>🏆 Ledger Goals — ${Object.keys(got).length} of 48</h2>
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
