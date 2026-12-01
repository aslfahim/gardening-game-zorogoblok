# ROOTBOUND HOLLOW — a gardening game

[![make.fun](https://make.fun/badge.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original gardening game built for the make.fun bounty
[Make the best gardening game](https://make.fun/c/best-gardening-game-20261201-2200).

You are the keeper of a root cellar far below the surface. In the dark, warm
earth you tend beds of glowcap mushrooms, cave carrots, sporeberries, deep
truffles and lantern squash by lantern light. Plant seeds, water the beds,
squash root mites, harvest at the right moment and sell the haul before the
season turns. Each of the four hollow seasons favours a different crop — plant
with the season, not against it.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network requests, no build step.

- **1–5** select a seed · **W** equip the watering can · **H** equip hands
- **Click** a bed to plant / water / harvest · **Click a mite** to squash it
- **Space** end the day · **P** pause · **R** instant restart

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — bootstrap and game loop
- `game/src/state.js` — crops, seasons, game state
- `game/src/sim.js` — growth, water, pests, days and seasons
- `game/src/sprites.js` — canvas-drawn original crop sprites
- `game/src/render.js` — all drawing: beds, HUD, panels, screens
- `game/src/audio.js` — WebAudio synthesized sound effects
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=`)
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
