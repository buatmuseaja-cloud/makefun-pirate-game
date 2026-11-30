# Saltwind — a pirate game

[![make.fun](https://make.fun/badge/competition/best-pirate-game-20261130-1000)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![make.fun](https://make.fun/badge/entrant/buatmuseaja-cloud)](https://make.fun/profile/buatmuseaja-cloud)
[![make.fun](https://make.fun/badge/entry/best-pirate-game-20261130-1000)](https://make.fun/bounty/best-pirate-game-20261130-1000)

**Saltwind** is an original 2D canvas pirate game, written from scratch for
make.fun's "Make the best pirate game" bounty ($100). It plays offline in a
desktop browser from static files — no build step, no network request.

## How it plays

You captain a sloop on a charted sea. The wind veers slowly and decides how
fast you sail: run with it and you fly, beat against it and you crawl. Gather
drifting cargo — every barrel pays gold, but a full hold slows the ship and
dulls the helm. Enemy sails close from the horizon and fire on your beam;
answer with a broadside of your own (the dashed arc on the water shows the
cannons' reach). Sink them for gold and loot. Lose your hull and the voyage
ends.

- **← →** helm · **↑ ↓** sail · **Space** fire broadside · **click the sea**
  to sail there · **M** cannon arc · **P** pause · **R** restart
- The crew & cargo panel (top left) tracks hull, crew, cargo, gold and wave.
  More crew reloads the guns faster; a hard hit can cost a hand — and spill
  cargo over the side.
- Waves grow: each cleared wave brings more and faster enemies.

## Layout

- `game/index.html` — the page; `game/src/main.js` runs the loop
- `game/src/config.js` — canvas, ship, wind and wave constants
- `game/src/random.js` — seeded randomness (a scene replays from one number)
- `game/src/world.js` — islands, cargo, enemies, cannonballs, wind
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — the charted sea, the ships, the arc, the HUD
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=…&seed=…`)
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes
  `dossier.json` with the vendored make.fun library)
- `screenshots/` — 4 real renders of the game's own code

## Run it

```
node serve.ts        # then open http://localhost:8080
```

Or hand it in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT. All art is drawn in code; no assets are copied from anywhere.
