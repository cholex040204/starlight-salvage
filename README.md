# Starlight Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/cholex040204/starlight-salvage/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/cholex040204/starlight-salvage/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Starlight Salvage is an original arcade game, built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

Steer your little comet through a neon nebula. Catch falling star shards, dodge the void rocks, and dash through danger for a DARING bonus. Every 20 shards the next wave gets faster. You have 3 lives — a heart sometimes falls to give one back.

## How to play

- Move: WASD / Arrow keys / Mouse (hold to steer toward the cursor)
- Dash: SPACE or Click (brief burst, short cooldown, use it to escape or to grab a shard next to a rock)
- P: Pause · R: Restart · M: Mute · Enter: Start / Play again

Scoring: a shard is 10 points × your combo (up to ×5), a golden shard is 50 × combo, and catching a shard right next to a rock adds a +25 DARING bonus. Missing a shard breaks your combo. Getting hit costs a life and resets the combo.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files, all sound is synthesised with WebAudio.

## Test it

```sh
node --check game/src/main.js
node test/playtest.mjs   # Playwright: starts, plays, checks score/lives/game-over, takes screenshots
```

## Hand it in (make.fun)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# check out/dossier.json, then submit the public GitHub repo + commit + transcript bundle
# with the kit CLI: node kit/cli/makefun.mjs submit --competition best-arcade-game-20261201-2000 \
#   --repo-url <url> --commit <sha> --title "Starlight Salvage" --bundle <file> --keypair <file>
```

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning constants and colours
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/input.js` — keyboard + mouse input
- `game/src/world.js` — player, shards, rocks, waves, scoring, collisions
- `game/src/render.js` — all canvas drawing and the HUD
- `game/src/main.js` — game loop and state machine (title / playing / paused / game over)
- `vendor/makefun-game.ts` — the kit's file, unchanged
- `screenshots/` — 3–4 real renders of the game

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
