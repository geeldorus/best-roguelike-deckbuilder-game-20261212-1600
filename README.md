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

- **144 cards** — 36 hand-authored base cards × 4 ledger suits (Ember / Gilt / Thorn / Glass), each suit bending the numbers differently and painting its own card art (flames, coin stacks, thorn vines, glass shards); attacks, skills, powers, rarities, upgrades, exhaust
- **132 relics** (33 families × 4 tiers, each with its own glyph), **36 potions** (12 kinds × 3 strengths), deck / hand / discard / exhaust piles, energy, Block, Strength, Dexterity, Vulnerable, Weak, Poison, Thorns, Regen, Frail
- **3 named heroes** (Mira the Auditor, Tomas the Thornbroker, Vesper the Glass Gambler) with distinct decks, starting relics and code-drawn figures
- **30 named foes + 3 elites + 3 bosses** — knights, abacus nuns, vault serpents, monocled bats, skeleton clerks and more, each with its own silhouette and readable intents (⚔ damage with numbers, 🛡 block, ▲ buff, ▼ hex, ☠ poison)
- **3 acts** of branching maps: combat / elite / shop / rest / event nodes, boss at the end of each act, win and lose states
- **36 story events** with priced, data-driven choices (every outcome really resolves), a **codex** of cards / relics / potions / events / foes, **48 achievements**, run history, saved runs, and **6 ascension levels** unlocked by winning
- A payout-ledger reward screen that prices the bank-or-push decision, code-drawn SVG vault scenery, WebAudio synth sound, seeded RNG, no network, no assets

## Controls

Mouse: click a card (click a foe to target attacks), click potions, END TURN.
Keyboard: `1–9` play a card, `E` end turn, `M` map.

## Run

Serve `game/` with any static server and open `index.html`.
Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed — see LICENSE.
