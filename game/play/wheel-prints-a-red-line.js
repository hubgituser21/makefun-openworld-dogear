// Wherever the wheel rolls it prints: one red line on the land and the same line on the map, with the
// metres counted. The line stays for the rest of the survey.

const EVERY = 9;

export function freshLine() {
  return { metres: 0, line: [], from: null };
}

/** Unfold the wheel and climb on. */
export function mountTheWheel(journey) {
  const { walker } = journey;
  walker.riding = true;
  journey.ride = freshLine();
  journey.ride.line.push([walker.x, walker.y]);
  journey.holding = 0;
}

/** Print what was rolled in this moment; `journey.measured.fresh` collects new pieces for the printer. */
export function printTheLine(journey, moved) {
  const { ride, walker, measured } = journey;
  ride.metres += moved;
  measured.metres += moved;
  const last = ride.line[ride.line.length - 1];
  const step = Math.hypot(walker.x - last[0], walker.y - last[1]);
  if (step < EVERY) return;
  // Across a shut crease the line jumps over the tucked strip and goes on.
  if (step < EVERY * 3) measured.fresh.push([last, [walker.x, walker.y]]);
  measured.pieces.push({ from: last, to: [walker.x, walker.y], jumps: step >= EVERY * 3 });
  ride.line.push([walker.x, walker.y]);
}

export function foldTheWheelAway(journey) {
  journey.walker.riding = false;
  journey.walker.speed *= 0.4;
  journey.walker.vx *= 0.4;
  journey.walker.vz *= 0.4;
}
