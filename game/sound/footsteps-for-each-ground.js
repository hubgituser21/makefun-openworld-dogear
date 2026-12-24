// A step sounds like what it lands on: a tap on the road, a crunch in snow, a suck of mud, dry leaves;
// and the wheel ticks once for every metre it counts.

const STEPS = {
  road: { from: 900, to: 300, wide: 1.4, seconds: 0.07, level: 0.16 },
  planks: { from: 420, to: 180, wide: 4, seconds: 0.11, level: 0.3 },
  stubble: { from: 3200, to: 1600, wide: 0.8, seconds: 0.1, level: 0.1 },
  leaf: { from: 4600, to: 1900, wide: 0.6, seconds: 0.15, level: 0.12 },
  snow: { from: 1500, to: 700, wide: 2.2, seconds: 0.19, level: 0.17 },
  rock: { from: 2100, to: 700, wide: 2.4, seconds: 0.06, level: 0.15 },
  mud: { from: 380, to: 900, wide: 3, seconds: 0.17, level: 0.24 },
  salt: { from: 5200, to: 2600, wide: 1.2, seconds: 0.08, level: 0.09 },
};
const TICK = 3;
/** A step lasts a twentieth of a second, so it has to start loud to be heard over the wind. */
const FIRM = 5.5;

export function followTheFeet({ rustle, note }) {
  let beat = 0;
  let ticked = 0;
  let wade = 0;
  return ({ walker, dog }, deep) => {
    if (walker.riding) {
      const now = Math.floor(walker.travelled / TICK);
      if (now !== ticked && walker.speed > 1) {
        note({ pitch: now % 10 === 0 ? 1760 : 1320, seconds: 0.03, level: now % 10 === 0 ? 0.05 : 0.022, wave: 'square' });
        if (now % 2) rustle({ from: 260, to: 160, wide: 1, seconds: 0.09, level: 0.3 });
      }
      ticked = now;
      return;
    }
    const step = Math.floor(walker.stride * 2);
    if (step !== beat && walker.speed > 2) {
      if (deep > 0.15) rustle({ from: 700, to: 2300, wide: 1.5, seconds: 0.24, level: 0.5 });
      else rustle({ ...STEPS[walker.footing], level: FIRM * STEPS[walker.footing].level * (0.6 + walker.speed / 40) });
    }
    beat = step;
    wade += 1;
    if (dog.speed > 9 && wade % 9 === 0) rustle({ from: 3400, to: 2400, wide: 3, seconds: 0.03, level: 0.16 });
  };
}
