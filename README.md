# STARFALL VOYAGE

[![Competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Revaaa28/makefun-space-exploration-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Revaaa28/makefun-space-exploration-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A 3D space exploration game for [make.fun's "Make the best space exploration game" bounty](https://make.fun/c/best-space-exploration-game-20261204-1200). Pilot the **SS Kestrel** and her rover **MULE-9** across the nine sites of the Kestrel System: survey each world, land, drill out its resource, and write every find into the discovery log — the log is the score.

**9 sites · 8 planets · 3 expeditions.** Veskar's iron, Thalassa's water, Cryopeak's helium-3, Duneheart's silica, Mycelia's biomass, Ringward's helium gas — and, far out, a black Relic on Obsidian and a pattern in the Whisper nebula that is not noise.

## How it plays

- **Survey chain** — scan a world to reveal its survey data (yield, hazard, +150 science), land the rover, drill, and every find lands in the numbered discovery log.
- **Fuel is a decision** — every leg burns 12 fuel; the route panel prices both sides of the choice (take the yield now, or sell the hold first and pay the round trip) and prints your margin home.
- **Three expeditions** — First Light (survey 3), Harvest Run (extract from 3), The Prize (the Relic + the Anomaly), with science banked per expedition in the final ledger: `Science = 150 x survey + 2 x unit extracted + 500 relic + 300 anomaly`.

Keys: **1–9** fly to a world · **S** scan · **L** land/stow · **D** drill · **R** home · **M** star chart · **Space** thrust.

## Run it

The game is plain static files under `game/` — no build step, no network. Serve the folder and open it in a desktop browser:

```
node -e "require('http').createServer((q,s)=>{const fs=require('fs'),p=require('path');const f=p.join('game',q.url==='/'?'index.html':q.url);s.end(fs.existsSync(f)?fs.readFileSync(f):'')}).listen(8080)"
```

`main.ts` is the hand-in program: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the HUD shell: resource bar, star map, discovery log, route decision panel, expedition ledger
- `game/js/` — one job per file: `system` (the nine sites + mission ladder), `economy` (the science formula), `log` (the discovery log), `scan` (the survey chain), `ship`, `rover`, `physics`, `render`, `staging`, `main`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- Three.js r149 is vendored at `game/js/vendor/three.min.js`

MIT licensed.
