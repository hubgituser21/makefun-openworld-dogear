// Going back from the folded country to the printed map: which map point lies at a place once the shut
// folds have closed. The exact inverse of slideShut, for routes and for clicks on the folded map.

/** The map coordinate on one axis that a shut country shows at `flat`. */
export function unslide(folds, axis, flat) {
  const shut = folds.shut.filter((fold) => fold.axis === axis).sort((p, q) => p.a - q.a);
  for (let s = 0; s <= shut.length; s += 1) {
    let shift = 0;
    shut.forEach((fold, i) => {
      if (i < s && fold.side > 0) shift -= fold.b - fold.a;
      if (i >= s && fold.side < 0) shift += fold.b - fold.a;
    });
    const t = flat - shift;
    const from = s > 0 ? shut[s - 1].b : -Infinity;
    const to = s < shut.length ? shut[s].a : Infinity;
    if (t >= from - 1e-6 && t <= to + 1e-6) return Math.min(to, Math.max(from, t));
  }
  return flat;
}

export const unfoldPoint = (folds, u, v) => ({ x: unslide(folds, 0, u), y: unslide(folds, 1, v) });

/** The folds as they will be once the one in hand is closed too. */
export function asIfShut(folds, strip = folds.lift) {
  if (!strip) return folds;
  return { shut: [...folds.shut, { axis: strip.axis, a: strip.a, b: strip.b, side: strip.side ?? 1, clipOn: strip.clipOn ?? 0 }], lift: null };
}
