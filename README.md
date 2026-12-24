# makefun-openworld-dogear

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/hubgituser21/makefun-openworld-dogear/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/hubgituser21/makefun-openworld-dogear/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**DOGEAR. Fold the map. The land folds too.**

You are a surveyor in a printed country, with a paper map in both hands. Pinch two lines on the map and
half the country stands up in front of you like a wall. Clip it shut and the strip in between is gone: a
tower two kilometres off is suddenly a short walk away, but the river below the fold runs dry, the mill
stops, and whoever lived in there cannot open the door until you unfold it again.

![Half the country stands up over a surveyor and a dog](screenshots/01-half-the-country-stands-up.jpg)

**The task.** Fill the atlas. Each of 24 landmarks wants something before it can be stamped, and most of
them want the right fold: less wind, more weight, a dry river bed, a shorter cable. There are three days
of light, one clip to begin with, and ten endings that depend on what you leave folded.

| Key | |
| --- | --- |
| `W A S D`, `Shift`, mouse | walk, run, look |
| `F` | stand the land up, or let it down again |
| `E` | clip it shut |
| `R` | open the last fold again |
| `Q`, mouse wheel | show the strip ahead, and choose how wide it is |
| `M` | the big map: drag to try a fold, click a landmark, choose between routes |
| `G` | get on or off the measuring wheel |
| `Space` | pick up what lies at your feet, or tape a tear |
| `H`, `L` | hand the atlas in, sound off and on |

**What answers a fold.** Rivers stop, their paper boats lie down in the mud and their beds can be walked; set
the old stepping stones upright and you can cross there for good. Mills lose their wind or their water.
Apples and snowballs roll to the crease. Herds and neighbours take the new road, or complain. Half signs on
the ground meet and become one of 64 secrets; others can only be read while the land is standing. The third
fold along the same line tears the paper for good, unless you carry tape. The wheel prints a red line
behind you, and a measured route becomes a real road that everyone uses.

**How it is made.** Plain JavaScript modules and WebGL2, no library, no downloads and no network: the land,
the letters, the landmarks, the sound and the tune are all made by the code in `game/`. One function,
`foldTheLand` in `game/fold/fold-the-map-fold-the-land.js`, says where every map point is; the graphics
card, the feet, the route finder and the little map all use it, so what you see is where you walk. The four
pictures in `screenshots/` are taken from a survey that the game plays by its own rules.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. `node --test tests/*.test.mjs` plays the whole survey
without a screen; `MAKEFUN_OUTPUT_DIR=out node main.ts` writes the entry's dossier.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
