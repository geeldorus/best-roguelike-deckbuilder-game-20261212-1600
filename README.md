# EMBERLEDGER — Bank the Ember or Burn Deeper

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/geeldorus/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/geeldorus/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Built for the [make.fun best roguelike deckbuilder bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) · [join make.fun](https://make.fun/r/wrkfr1gn)

A roguelike deckbuilder where **every card you play stokes unbanked Ember**.
Ember multiplies your loot — but one solid unblocked hit spills half of it.
After each fight: **🏦 BANK** it into gold and healing, safe forever, or
**🔥 PUSH DEEPER** and let the multiplier ride while the foes grow stronger.

## What's inside

- **144 cards** — 36 hand-authored base cards × 4 ledger suits (Ember / Gilt / Thorn / Glass), each suit bending the numbers differently; attacks, skills, powers, rarities, upgrades, exhaust
- **44 relics** (11 families × 4 tiers), **12 potions**, deck / hand / discard / exhaust piles, energy, Block, Strength, Dexterity, Vulnerable, Weak, Poison, Thorns, Regen, Frail
- **3 named heroes** (Mira the Auditor, Tomas the Thornbroker, Vesper the Glass Gambler) with distinct decks and starting relics
- **21 named foes + 3 elites + 3 bosses** with readable intents (⚔ damage with numbers, 🛡 block, ▲ buff, ▼ hex, ☠ poison)
- **3 acts** of branching maps: combat / elite / shop / rest / event nodes, boss at the end of each act, win and lose states
- **12 story events** with priced choices, a card **codex** (seen 0/144), **24 achievements**, run history, saved runs, and **6 ascension levels** unlocked by winning
- Code-drawn SVG foes, WebAudio synth sound, seeded RNG, no network, no assets

## Controls

Mouse: click a card (click a foe to target attacks), click potions, END TURN.
Keyboard: `1–9` play a card, `E` end turn, `M` map.

## Run

Serve `game/` with any static server and open `index.html`.
Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed — see LICENSE.
