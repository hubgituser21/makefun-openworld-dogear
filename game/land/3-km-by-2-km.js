// The printed sheet the whole country lives on is 3 km wide and 2 km deep. Distances are metres on the map.

/** The sheet runs from (0, 0) in the north-west to (WIDE, DEEP) in the south-east. */
export const WIDE = 3000;
export const DEEP = 2000;
/** The land is measured on a grid of squares this wide, and every crease runs along that grid. */
export const CELL = 5;
export const COLUMNS = WIDE / CELL;
export const ROWS = DEEP / CELL;
/** One layer of paper: hills are stacks of these. */
export const LAYER = 2.5;
/** Creases snap to the printed lines, one every so many metres. */
export const CREASE_EVERY = 50;
/** The unprinted border of the sheet, where nobody can walk. */
export const MARGIN = 40;
/** The height of still water. */
export const SEA = 4;

export const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (from, to, v) => {
  const t = clamp((v - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** A point kept inside the printed part of the sheet. */
export function keepOnSheet(point) {
  point.x = clamp(point.x, MARGIN + 6, WIDE - MARGIN - 6);
  point.y = clamp(point.y, MARGIN + 6, DEEP - MARGIN - 6);
  return point;
}
