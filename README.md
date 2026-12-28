# Aurora House Curling

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/lele309/makefun-aurora-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/lele309/makefun-aurora-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling game under the northern lights, built for the
[Make the best curling game](https://make.fun/bounty/best-curling-game-20261228-2125)
competition on make.fun.

You skip Aurora against the Ember AI over four ends, six stones each. Aim
with the mouse, choose the curl with Q/E, hold SPACE to build weight and
release to deliver, then hold SPACE again to sweep your stone home. Draws,
guards, freezes and take-outs all work through one physics simulation:
friction, rotation curl, sweeping and stone collisions. The team that does
not score takes the hammer.

Play it by serving the `game/` folder with any static server and opening
`index.html` in a desktop browser. No network requests, no build step.

Source layout: `game/src/config.js` (rink and tuning), `physics.js` (stone
motion and scoring), `ai.js` (the Ember skip), `render.js` (all drawing),
`audio.js` (generated rink sounds) and `main.js` (game flow and input).
`main.ts` hands the game in and writes the dossier with the vendored
make.fun library in `vendor/`.
