# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yashlive2002-sudo/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yashlive2002-sudo/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Bait Chain: every catch becomes the next bait - 1,000 m deep, 128 species.** A fishing game for keyboard and mouse. A worm catches a link-1 fish; that fish goes in the bait bucket and catches a link-2 fish; and so on, seven links down the food chain from the village pier to the sea lord asleep at 1,000 m. A fish only takes bait exactly one link below it, so every landing is also your next cast.

- **The one-line mechanic, counted on screen:** `FOOD CHAIN TODAY 5 of 7 links`, with the fish you climbed through drawn in the links.
- **Decision aid:** the bait bucket shows three numbered choices, each with the depth its prey swims at (`REACH 540-709 m`), their size (`PREY 84-241 cm · 5/5 feeding`), `SNAP RISK 30%` for your rod, and what they are worth. A bait with no takers here says where to sail.
- **A fight you read:** the fish runs left or right, head-shakes or tires, with the next move shown just before it comes. Hold to reel, lean the rod against the run (A/D or the mouse), ease off on shakes, reel hard when it tires. `TENSION 78%` in the green band; over 100% for half a second and the line snaps; slack too long and it spits the hook.
- **Spots and times that matter:** 16 spots from Willow Pier (0-30 m) to Lord's Hollow (800-1,000 m), each with 8 species in their own depth bands and feeding hours (dawn, day, dusk, night). Deep water folds on screen so the boat stays in view while the hook is at 640 m.
- **Gear that changes the cast:** 12 rods set how deep the line reaches and how much pull it holds; 24 shop baits differ in sink speed, scent, glow (for the deep) and dawn/dusk bonus.
- **The stakes, before you land it:** `LAND IT = +1,270 coins · LINK 6 of 7 → then live bait for 4 link-7 fish here, BOSS Glimmer King too`.
- **What the day was worth:** every catch lands with a headline (`ABYSS ROCKFISH 172 cm = +1,270 coins · LINK 6`) on a measuring tape, and the day ends at 21:00 in a catch log with coins by food-chain link (`THE DAY WAS WORTH 3,255 coins`) beside the harbor shop.
- **Out of the water:** the bait bucket, the fight gauge and the quests sit on a wooden sidebar, the toasts hang in the sky, so the water shows only fish, line and the sea floor.
- **Size:** 128 species, 6 size grades each (768 fish forms), 9 bosses, 40 quests, a codex and a sea chart. Saved in the browser.

Controls: 1 2 3 pick bait (Tab for more) · SPACE / hold mouse cast, sink, strike and reel · A D lean · W raise · R reel in · M sea chart · C codex · L end the day · X mute.

Code: `game/src/data/` (spots, species, gear, bosses, quests), `game/src/game/` (the food-chain rule and bait forecast in `foodchain.js`, cast/bite/fight in `fishing.js`, the day and quests in `day.js`, the saved profile), `game/src/render/` (sky, sea, fish art by body family, boat and angler, HUD, panels, screens), `game/src/shots.js` (screenshot scenes), `tools/simulate.mjs` (a bot plays whole days on the game's rules), `tools/shoot.mjs` and `tools/smoke.mjs` (headless Chrome screenshots and a live play test).

## Run it

```sh
node serve.ts   # then open http://localhost:8080
node tools/simulate.mjs 5   # a bot plays five days
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=7vgp79bp&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
