# sprout-and-spade

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/z1ef/sprout-and-spade/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/z1ef/sprout-and-spade/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sprout & Spade** — a cozy little gardening game that plays offline in a desktop browser. Till 24 plots of grass into garden beds, plant six crops (lettuce, carrot, strawberry, sunflower, tomato, pumpkin), water them every day, shoo away snails, and harvest ripe crops to sell at the Harvest Festival. Crops grow in four visible stages, grow faster in their own season, and rain waters every plot for free. Reach 300 coins by Festival day for the blue ribbon.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly in a desktop browser. No build step, no network requests, no libraries; the game is plain canvas 2D and synthesized WebAudio.

## How to play

- **Mouse:** click a plot to use the selected tool; click tools and seed packets in the left toolbar; click **End day** or **Sell basket** in the right panel.
- **Keys:** `1` hoe, `2` watering can, `3` basket, `4`–`9` seeds, `WASD` / arrows move the gardener, `Space` use the tool, `N` end the day, `P` pause, `M` mute.
- **Goal:** 30 days (Spring, Summer, Autumn) plus the Harvest Festival on day 31. In-season crops grow a full stage a day when watered; out-of-season crops grow half as fast. A dry crop wilts after two days without water — water it to revive it.

## Layout

- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the playable game as static files (`index.html` + ES modules under `src/`).
- `screenshots/` — 4 real renders of the game's own code, staged by `game/src/shots.js` (`?shot=garden|planting|harvest|autumn`).
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
