# Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Dantee92/twin-lanterns-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Dantee92/twin-lanterns-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Built for make.fun — join via https://make.fun/r/4bbk343w

Two pictures, nearly identical. One of them is lying.

**V2 scale (counted from the scene data): 24 scenes · 197 forgeries ·
11 forgery kinds · 536+ props · 4 modes · 12 badges · 72 stars.**

Hunt across four worlds — Dawn Coast, Lantern Towns, Wild Places and the
Grand Tour: dawn harbor, lantern market, forest shrine, bakery window, koi
garden, observatory hill, lighthouse coast, desert caravan, snow village,
coral reef, night festival, clocktower square, autumn orchard, rainy
bookshop, firefly pond, pirate cove, cherry blossom lane, candy carnival,
aurora camp, sunken temple, spice bazaar, pumpkin patch, ice rink gala and
the grand lantern finale. Every scene is drawn procedurally on canvas;
there are no image assets and no network calls.

## How to play

- Click or tap a difference on **either** picture to mark it. Found
  differences are ringed on both panels, and the big counter shows how many
  remain.
- **11 forgery kinds**: change colour, vanish, appear, grow/shrink, move,
  flip, toggle a detail, **rotate/tilt, start glowing, change pattern
  (stripes/dots), or gain an extra mini twin**. The bottom bar tallies
  forgeries by kind live. Hidden by design, never by being tiny.
- Wrong guess: lose one of three hearts and 5 seconds.
- Quick successive finds build a combo multiplier with a flame meter.
- The hint button rings one unfound difference for a moment (costs 50
  points, limited per level). Hovering raises a magnifier lens.
- Beat the countdown; the timer bar pulses red under 15 seconds.
- Earn up to 3 stars per scene (finish, few mistakes, no hints), unlock the
  next scene, and chase a perfect 72 stars.
- **Four modes**: Campaign (24 scenes), **Daily Lantern** (one case seeded
  by the date — same board for everyone that day), **Endless** (chain
  scenes, score carries, chase rounds), and **90s Rush** (90-second clock,
  every find +4s, every clear +12s and +1 heart).
- Four difficulties: **Gentle**, **Keen**, **Eagle Eye** and **Master**
  change the difference count, clock, hints and score multiplier.
- **12 achievement badges** (combo flame, flawless, kind hunter, rush
  chain…) plus lifetime stats — accuracy, best combo, kinds found, best
  Rush chain / Endless round — on the map and win screen, saved locally.
- **The Lantern Ledger** (`G`): 37 long-term achievements across bronze,
  silver, gold and lantern tiers — finds, flawless clears, combo and
  streak records, Master clears, mode chains, per-kind hunting, speed
  and showing up — with progress bars, unlock dates and toast
  celebrations when a lantern lights.
- **Hunter's Almanac** (`Y`): deep statistics with hand-drawn canvas
  charts — forgeries found by kind with average seconds-to-spot, an
  accuracy trend line over the last 20 scenes, a combo-peak skyline and
  a per-difficulty win-rate table.
- **Lantern Guide** (`T`): an 11-step interactive tutorial that
  spotlights the real HUD and panels; it opens once on a fresh save and
  can be replayed any time from the map.
- **Seasonal Events + Lantern Collection** (`C`): four festivals turn
  with the calendar — Bloom Festival, Ember Nights, Harvest Glow and
  Frost Lanterns — each lending hunts a modifier (drop luck, combo
  points, bountiful clears, crystal rarity) and five reward tiers.
  Finds and clears drop collectible lanterns: **40 in all**, ten per
  festival, common to legendary, painted procedurally in the
  collection grid with duplicates melting into season points.
- **Adaptive soundtrack**: a procedural WebAudio score with one theme
  per world (Dawn Coast, Lantern Towns, Wild Places, Grand Tour) —
  different scale, tempo and timbre each, crossfading on bar lines
  when you change worlds and thickening from pad-and-bass to melody
  and arpeggio sparkle as your combo climbs or the clock runs low.
  Find/win stingers are pitched from the live theme's scale; `M`
  mutes everything.

## Controls

- Mouse / touch: hover to magnify, click or tap to mark.
- Keyboard: arrows or WASD move the lens, Tab switches picture,
  Enter/Space marks, `H` hint, `P` pause, `R` restart, `M` mute,
  `G` Lantern Ledger, `Y` Hunter's Almanac, `T` Lantern Guide,
  `?` help, `Esc` back.

## Features

- 24 distinct procedural scenes with layered backdrops, foreground
  silhouettes, drifting ambient motes and ambient motion (swaying
  lanterns, shimmering water, falling snow, a sweeping lighthouse beam)
  that is always identical in both panels; scene transitions rise/fade in.
- Campaign map with all 24 live scene miniatures, mode buttons, badge
  shelf and stats strip; progress, stats and badges saved locally.
- Juice: particle bursts, floating score, combo flame, screen shake and a
  red ripple on a wrong guess, panel glow on a find.
- Synthesized WebAudio sound: pentatonic pluck music, combo-climbing
  chimes, hint shimmer, win fanfare. No audio files.
- Deterministic seeds (`?seed=`) and screenshot modes (`?shot=cover|map|hard|win`).

## Run it

Open `game/index.html` in a browser, or serve the folder statically.
`node main.ts` packages `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
(or `/output`) with a `dossier.json`.

## Source layout

- `game/src/scenes.js` — the 24 places, prop recipes and scale totals
- `game/src/painters.js` — backdrop and prop painters
- `game/src/differences.js` — how the twin picture is mutated
- `game/src/state.js` — modes, campaign, clock, hearts, combo, badges, stats
- `game/src/render.js` — twin panels, markers, hint ring, magnifier
- `game/src/hud.js` / `game/src/screens.js` — HUD, map and overlays
- `game/src/input.js`, `game/src/audio.js`, `game/src/juice.js` — input,
  synthesized sound, and feel
- `game/src/achievements.js` — the Lantern Ledger: 37 achievements,
  progress tracking, unlock toasts and the medal panel
- `game/src/stats.js` — the Hunter's Almanac: deep stats and canvas
  charts (kind table, accuracy trend, combo skyline, difficulty table)
- `game/src/tutorial.js` — the Lantern Guide: 11-step spotlight tutorial
