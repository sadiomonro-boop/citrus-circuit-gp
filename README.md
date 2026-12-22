# citrus-circuit-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sadiomonro-boop/citrus-circuit-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sadiomonro-boop/citrus-circuit-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Citrus Circuit GP** — a bright, sunny orchard kart racer for the browser. Eight big, colourful karts race 3 laps around a citrus grove circuit with thick red-and-white edges, glowing item boxes, chevron boost pads, offroad slowdown and one risky dirt shortcut.

## Features

- **8 racers, 3 laps** — countdown start lights, live position/lap HUD, minimap with coloured dots, wrong-way warning, finish banner, confetti and a full results panel with times.
- **Two-tier drift boost** — hold Shift/Space through corners; blue sparks charge tier 1, orange sparks tier 2, released as boost flames.
- **Five orchard items**, weighted by race position: Lemon Burst (speed), Soda Bubble (shield), Orange Peel (dropped hazard), Homing Bee (seeker), and the rare Starfruit Surge (invincible speed that spins rivals).
- **Risk/reward shortcut** — a signposted dirt cut across the south-east corner: shorter, narrower, slower surface.
- **Rival AI** with personal racing lines, corner braking, drift boosts, item use, shortcut gambles and gentle rubber-banding.
- **Synthesised WebAudio** — engine, drift squeal, pickup, boost, shield, spin and fanfare. No audio files, no network requests.
- **Deterministic screenshot poses** via `?shot=grid|drift|item|finish&seed=N`, plus a title screen with controls.

## Controls

| Key | Action |
|---|---|
| W A S D / Arrow keys | Drive and steer |
| Shift / Space | Drift (release for boost) |
| E / F / Mouse click | Use held item |
| Enter / Click | Start race |
| P / Esc | Pause |
| M | Mute |
| R | Restart |

## Run it

```sh
# Play locally (any static server works):
python3 -m http.server 8000 --directory game
# then open http://localhost:8000/

# Build the make.fun dossier (Node 22+):
OUTPUT_DIR=/tmp/citrus-output node main.ts
```

## Layout

- `main.ts` — Node entry that copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the static game: `index.html` plus single-job modules in `game/src/` (track layout, kart physics, rival AI, items, race state, track/kart rendering, HUD, audio, input, shot states).
- `screenshots/` — four real renders: starting grid, drift boost, shield/spin item moment, finish + results.
- `vendor/makefun-game.ts` — the make.fun kit starter, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
