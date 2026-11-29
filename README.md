![make.fun — Best Two-Player Fighting Game](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![Rank — make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sayaaku12/makefun-scrap-brawl-game/rank.svg)
![Reward — make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sayaaku12/makefun-scrap-brawl-game/reward.svg)

[Best Two-Player Fighting Game bounty on make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# SCRAP BRAWL — Two Junkyard Robots Walk Into a Scrapyard

A complete two-player fighting game. Two junkyard robots — **BOLT** and **SPARK** — duke it out in a sunset scrapyard: jabs and kicks up close, a lunging Haymaker, an armoured Scrap Stomp, a Magnet Pull that drags your rival in, a Grapple Hook, and an Electric Arc projectile. Best of three rounds, 60 seconds on the clock, 100 HP each. Block to chip away less damage, build meter on hits, and spend it on specials.

Bounty: https://make.fun/bounty/best-two-player-fighting-game-20261129-1200

## How to play

Pick a mode on the title screen — **1P vs CPU** (you are BOLT), **2P local versus** (two players, one keyboard), or **CPU demo** (AI vs AI) — with keys **1 / 2 / 3** or by clicking. **Enter / Space / click** confirms, **Esc** cancels, **M** mutes.

First to win 2 rounds takes the match. A round ends on KO or when the timer hits zero (higher HP wins the round).

## Controls

| Player 1 (BOLT) | Player 2 (SPARK) | Action |
| --- | --- | --- |
| A / D | ← / → | Walk (hold Down to crouch-block) |
| W | ↑ | Jump |
| F | , | Jab |
| G | . | Kick |
| H | / | Special (Magnet Pull / Electric Arc / Grapple Hook, depending on range and meter) |

## Moves

- **Jab / Kick** — fast close-range strikes.
- **Haymaker** — slow, long-reaching lunge with heavy hitstop.
- **Scrap Stomp** — crouching armoured stomp, ploughs through attacks.
- **Magnet Pull** — drags the opponent across the arena into range.
- **Electric Arc** — a crackling projectile (costs meter).
- **Grapple Hook** — yanks the opponent in close.
- **Arc Roundhouse** — a spinning kick that covers both sides.

Hits freeze the action for a few frames (hitstop), blocked hits chip 20% damage, and landing hits builds meter for specials.

## Notes

- Fixed timestep (1/60 s) with a seeded RNG, so the same seed always plays the same way. `?shot=<name>&seed=<n>` renders fixed scenes for screenshots.
- Fighters are original vector-drawn robots (no copied sprites); the stage is a hand-drawn scrapyard at sunset.
- Sound is synthesised with WebAudio (impacts, sparks, magnet hum, KO thud). No audio files.

## Files

- `game/index.html` — page and styling
- `game/js/main.js` — game glue: screens, modes, match loop
- `game/js/match.js` — rounds, timer, KO, winner flow
- `game/js/fighter.js` — fighter state, physics, hitboxes
- `game/js/moves.js` — the move set (jab, kick, Haymaker, Stomp, Magnet, Arc, Grapple)
- `game/js/arena.js` — the scrapyard stage
- `game/js/render.js` — all canvas drawing (fighters, stage, HUD, sparks)
- `game/js/ai.js` — CPU opponent and demo mode
- `game/js/input.js` — keyboard + mouse input
- `game/js/audio.js` — synthesised WebAudio sounds
- `game/js/config.js` — all tuning constants in one place
- `game/js/rng.js` — seeded RNG
- `game/js/shots.js` — deterministic staged scenes (`?shot=`)
- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via `vendor/makefun-game.ts`

Play it offline: serve `game/` with any static server and open `index.html`.
No network requests, no external files.

## Screenshots

![Gameplay](screenshots/1-play.jpg)
![Title screen](screenshots/2-title.jpg)
![Special move](screenshots/3-special.jpg)
![KO](screenshots/4-ko.jpg)

## License

MIT — see [LICENSE](LICENSE).

---

Entry for the [Best Two-Player Fighting Game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) on [make.fun](https://make.fun).
