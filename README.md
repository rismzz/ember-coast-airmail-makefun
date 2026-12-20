# ember-coast-airmail-makefun

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/rismzz/ember-coast-airmail-makefun/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/rismzz/ember-coast-airmail-makefun/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Ember Coast Air Mail.** One little cream-and-ember mail plane, seven islands, and the last light of the day. The whole coast is painted procedurally on canvas — no image files, no libraries, no network requests: a sunset sea with a glitter path, heightfield islands with beaches, pine forests and lamplit villages, two airfields with blinking edge lights and windsocks, sailboats, a lighthouse sweeping its beam through the dusk, cloud banks, birds, and a detailed high-wing monoplane with a blurred propeller, nav lights, exhaust puffs and wingtip vapour in hard turns.

Four sorties: **Dawn Ring Run** (thread 10 shrinking brass rings, centre hits score more), **Island Mail Drop** (release 5 parcels under striped canopies onto three village pads — wind drift and bullseyes), **Sunset Landing** (line up on Gullwing Field runway 27; sink, alignment, speed and bank are graded), and **Free Flight** (pop 9 striped balloons, low-pass bonuses, smooth-touchdown scoring). The flight model is arcade-but-honest: throttle makes speed, pitch trades speed for height, bank turns, the wing stalls with a rock and a warning, and fuel burn, gear drag, gusts, damage and smoke turn every sortie into decisions. Chase / close / cockpit cameras, a full instrument HUD (compass strip, airspeed and altitude tapes, artificial horizon, vertical speed, throttle/fuel/hull bars, gear indicator, island minimap with objective marker, stall/fuel/sink warnings), procedural WebAudio (engine follows throttle, wind follows airspeed, musical cues), pause, results cards with S–D grades, and best scores per mission in localStorage.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step — the game is plain static files under `game/` and runs fully offline. To hand the entry in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

**Controls:** click a mission or press 1–4 · ↑/W nose down, ↓/S pull to climb · ←→/AD bank and turn (or drag the mouse) · Shift/Ctrl throttle, wheel for fine steps · SPACE drop parcel · G gear · B brake · C camera · P pause · M mute · R restart · Esc menu.

---

<sub>Entered on [make.fun](https://make.fun/?ref=aa4mcy45&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
