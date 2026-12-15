# Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Dantee92/twin-lanterns-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Dantee92/twin-lanterns-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Built for make.fun — join via https://make.fun/r/4bbk343w

Two pictures, nearly identical. One of them is lying. Hunt the differences
across 12 hand-built places — a dawn harbor, a lantern market, a forest
shrine, a bakery window, a koi garden, an observatory hill, a lighthouse
coast, a desert caravan, a snow village, a coral reef, a night festival and
a clocktower square. Every scene is drawn procedurally on canvas; there are
no image assets and no network calls.

## How to play

- Click or tap a difference on **either** picture to mark it. Found
  differences are ringed on both panels, and the big counter shows how many
  remain.
- Differences can change colour, vanish, appear, grow or shrink, move, flip
  direction, or toggle a detail (a lit lantern, a striped fish, a cat's
  stripes). They are hidden by design, never by being tiny.
- Wrong guess: lose one of three hearts and 5 seconds.
- Quick successive finds build a combo multiplier with a flame meter.
- The hint button rings one unfound difference for a moment (costs 50
  points, limited per level). Hovering raises a magnifier lens.
- Beat the countdown; the timer bar pulses red under 15 seconds.
- Earn up to 3 stars per scene (finish, few mistakes, no hints), unlock the
  next scene, and chase a perfect 36 stars.
- Three difficulties: **Gentle**, **Keen** and **Eagle Eye** change the
  difference count, clock, hints and score multiplier.

## Controls

- Mouse / touch: hover to magnify, click or tap to mark.
- Keyboard: arrows or WASD move the lens, Tab switches picture,
  Enter/Space marks, `H` hint, `P` pause, `R` restart, `M` mute,
  `?` help, `Esc` back.

## Features

- 12 distinct procedural scenes with layered backdrops and ambient motion
  (swaying lanterns, shimmering water, falling snow, a sweeping lighthouse
  beam) that is always identical in both panels.
- Campaign map with live scene miniatures, star ratings and unlocks;
  progress saved locally.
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

- `game/src/scenes.js` — the twelve places and their prop recipes
- `game/src/painters.js` — backdrop and prop painters
- `game/src/differences.js` — how the twin picture is mutated
- `game/src/state.js` — campaign, clock, hearts, combo, scoring
- `game/src/render.js` — twin panels, markers, hint ring, magnifier
- `game/src/hud.js` / `game/src/screens.js` — HUD, map and overlays
- `game/src/input.js`, `game/src/audio.js`, `game/src/juice.js` — input,
  synthesized sound, and feel
