# Senja Sheet — Championship Curling

An original top-down curling game for the desktop browser, built for the
make.fun bounty "Make the best curling game"
(https://make.fun/bounty/best-curling-game-20261228-2125).

You skip **EMBER** against the rival **FROST** skip over 4 ends, 8 stones
each. The hammer (last stone) passes to the team that did not score, a blank
end keeps it, and the closest stone to the button counts every stone nearer
than the opponent's best.

## How to play

Open `game/index.html` in desktop Chrome (or serve this folder statically).
No network, no build step.

- **Mouse** aims the delivery line; **wheel** or **↑/↓** sets the weight
  (guard, draw, hack, take-out and peel weights are called out on screen)
- **Q / E** set the curl — in-turn or out-turn; the dotted preview shows the
  bending line and where the stone should rest
- **Click** or **SPACE** delivers the stone
- **Hold mouse / SPACE** while it runs to sweep: the brush trail polishes the
  ice, the stone runs farther and holds straighter
- Stones curl late as they slow, collide with real granite physics, and are
  removed short of the hog line, out the side, or through the back
- The Frost skip reads the house and calls draws, guards and take-outs
- **F** fast-forward · **P** pause · **R** new match · **M** sound

Sound is synthesised with WebAudio: sliding granite, brush strokes, stone
clacks and a scoring chime.

## Layout

- `game/` — the static game (`index.html` + ES modules under `src/`:
  config, physics, AI skip, audio, rendering, match flow)
- `main.ts` — Node 22 program that hands the entry in (copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`)
- `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — real renders of the game

MIT licensed; see `LICENSE`.
