# When the Mountain Calls — the ASCII roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/nimonandang15/when-the-mountain-calls-ascii/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/nimonandang15/when-the-mountain-calls-ascii/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII — "lantern-lit ink": a
near-black pass, one warm lantern radius around `@`, each biome a two-colour
ink wash, and danger always in the same alarm red so threats read at a glance.

One adventurer crosses a **seeded mountain pass of nine connected regions**,
one keyboard turn at a time. Each seed sets a single quest — **recover the
Sun Relic, break the curse (three stones), or drive out the Beast** — a true
clue points the way, the gear you find gets you past the danger, and **the
pass is changed when you turn back through it**: storm elites wake, scree
collapses, hazards bloom. Death ends the run (permadeath; the seed is not
permanent — retry the same mountain).

## The tactical heart

Every dangerous enemy **telegraphs its blow a turn early in red**: chargers
draw their charge line, archers aim at your tile, spitters mark a 3×3, the
boss slams every tile around it. An ordinary encounter is a real choice —
step off the line, brace, dash through it, choke a doorway, take the high
ground (`^`, +2 harm), knock the teller into a wall or a hazard, or kill it
first. Gear shapes those choices: 30 weapons/armour/charms/pack pieces with
tradeoffs (element counters per biome, reach 2, knockback, crit, light,
thorns, regen, heavy dash costs, cursed pieces that stick until a shrine
lifts them), an 8-slot pack, shops, shrine blessings, bombs, scrolls.

## Content

- 9 regions / biomes, each with its own enemy table, hazards and weather
- 26 enemy kinds (pack, charger, ranged, spitter, summoner, ambush, skittish,
  3 quest bosses, 3 return-storm elites), all with weaknesses and field notes
- 30 gear pieces + 6 consumables + 6 shrine blessings, guaranteed quest-counter gear
- 3 quest shapes × 3 true clues, seeded RNG, FOV/lantern light + explored memory
- Status effects (poison, burn, slow, numb), levels, gold, score, win/lose screens

## Play

Open `game/index.html` via a static server (`node serve.ts`, then
http://localhost:8080). No network, no external assets — pure ASCII/CSS,
all art and code original to this entry (no itch.io assets used).

Controls: arrows/WASD/vi-keys move (bump = attack) · `.` wait · `z`/space
brace · Shift+move dash · `g` take · `i` pack · `q` potion · `e` eat ·
`f` throw/shoot · Shift+`F` bomb · `x` look/examine · `?` help · `N` new seed.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `dossier.json` with the vendored make.fun library.
Screenshots are the game's own seeded states (`?shot=explore|combat|return|end&seed=falcon-7`).

MIT licensed. Credits: design, code and ASCII art by the entrant.

---

<sub>Entered on [make.fun](https://make.fun/?ref=cydbk12s&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
