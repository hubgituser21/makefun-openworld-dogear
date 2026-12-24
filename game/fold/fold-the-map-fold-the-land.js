// The one rule of the world. Everything lives in map coordinates (x east, y south, in metres) and
// this function alone turns a map point plus the state of the folds into a place in the world.
// The JavaScript below moves walkers, dogs, routes and the little map; the GLSL twin under it moves
// every hill, river, tree and tower. They are the same sums in the same order.
//
// folds.shut   up to three finished folds: { axis, a, b, side }, the strip a..b is tucked away and
//              the land on `side` of it has slid over to close the gap
// folds.lift   the one fold in the player's hands, or null: { axis, a, b, side, near, width, angle,
//              tuck, clipAt }, the land beyond the near crease stands up by `angle` (0..1) and the
//              strip has gone into the crease by `tuck` (0..1)

export const MOST_SHUT = 3;
/** How far a fully raised country leans back: a page held nearly upright, in radians. */
export const STAND_ANGLE = 1.0;
/** The radius of the bend at the crease, and how strongly the standing page curls over above it. */
export const BEND_RADIUS = 70;
export const CURL = 0.00056;
/** The land stands fully within the first distance of the clip and lies flat beyond the second. */
export const STAND_REACH = [760, 1250];

const smooth = (from, to, v) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function blankFoldedPoint() {
  return { x: 0, y: 0, z: 0, shown: true, axis: 0, side: 1, lean: 0 };
}

/** Where a map coordinate on one axis lies once the shut folds have closed; NaN when it is tucked away. */
export function slideShut(folds, axis, t) {
  let flat = t;
  for (const fold of folds.shut) {
    if (fold.axis !== axis) continue;
    if (fold.side > 0) {
      if (t >= fold.b) flat -= fold.b - fold.a;
      else if (t > fold.a) return NaN;
    } else if (t <= fold.a) flat += fold.b - fold.a;
    else if (t < fold.b) return NaN;
  }
  return flat;
}

/** The world place of map point (x, y) at `height` above the sheet, written into `out`. */
export function foldTheLand(folds, x, y, height, out) {
  const flatX = slideShut(folds, 0, x);
  const flatY = slideShut(folds, 1, y);
  out.shown = flatX === flatX && flatY === flatY;
  out.lean = 0;
  out.x = flatX;
  out.y = height;
  out.z = flatY;
  const lift = folds.lift;
  if (!lift || !out.shown) return out;
  const across = lift.axis === 0 ? flatX : flatY;
  const along = lift.axis === 0 ? flatY : flatX;
  const u = (across - lift.near) * lift.side;
  if (u <= 0) return out;
  const beyond = u - lift.tuck * lift.width;
  let reach = 0;
  let rise = 0;
  let lean = 0;
  let tall = height;
  if (beyond <= 0) {
    if (lift.tuck > 0.999) out.shown = false;
    rise = beyond;
    tall = height * Math.max(0, 1 + beyond / 40);
  } else {
    const stand = lift.angle * (1 - smooth(STAND_REACH[0], STAND_REACH[1], Math.abs(along - lift.clipAt)));
    const full = stand * STAND_ANGLE;
    const arc = BEND_RADIUS * full;
    if (beyond < arc) {
      lean = beyond / BEND_RADIUS;
      reach = BEND_RADIUS * Math.sin(lean);
      rise = BEND_RADIUS * (1 - Math.cos(lean));
    } else {
      const curl = CURL * stand + 1e-7;
      lean = full + curl * (beyond - arc);
      reach = BEND_RADIUS * Math.sin(full) + (Math.sin(lean) - Math.sin(full)) / curl;
      rise = BEND_RADIUS * (1 - Math.cos(full)) - (Math.cos(lean) - Math.cos(full)) / curl;
    }
  }
  const landed = lift.near + lift.side * (reach - tall * Math.sin(lean));
  out.y = rise + tall * Math.cos(lean);
  if (lift.axis === 0) out.x = landed;
  else out.z = landed;
  out.axis = lift.axis;
  out.side = lift.side;
  out.lean = lean;
  return out;
}

export const FOLD_THE_LAND_GLSL = `
uniform vec4 uShut[${MOST_SHUT}];  // axis, a, b, side (side 0: no fold here)
uniform vec4 uLift;                // axis, near crease, strip width, side (side 0: nothing in hand)
uniform vec3 uHold;                // angle, tuck, where the clip bites along the crease

struct Folded { vec3 at; vec3 east; vec3 up; vec3 south; float shown; float lean; float room; };

// Which side of each crease a point belongs to is asked of its cell's middle, so no triangle straddles a crease.
Folded foldTheLand(vec2 p, vec2 middle, float height) {
  Folded f;
  f.shown = 1.0;
  f.room = 1e5;
  f.lean = 0.0;
  for (int i = 0; i < ${MOST_SHUT}; i++) {
    vec4 s = uShut[i];
    if (s.w == 0.0) continue;
    float t = s.x == 0.0 ? middle.x : middle.y;
    float shift = 0.0;
    if (s.w > 0.0) { if (t >= s.z) shift = s.y - s.z; else if (t > s.y) f.shown = 0.0; }
    else { if (t <= s.y) shift = s.z - s.y; else if (t < s.z) f.shown = 0.0; }
    if (s.x == 0.0) { p.x += shift; middle.x += shift; } else { p.y += shift; middle.y += shift; }
  }
  f.at = vec3(p.x, height, p.y);
  f.east = vec3(1, 0, 0); f.up = vec3(0, 1, 0); f.south = vec3(0, 0, 1);
  if (uLift.w == 0.0) return f;
  bool isX = uLift.x == 0.0;
  float u = ((isX ? p.x : p.y) - uLift.y) * uLift.w;
  float uMiddle = ((isX ? middle.x : middle.y) - uLift.y) * uLift.w;
  if (uMiddle <= 0.0) return f;
  float along = isX ? p.y : p.x;
  float beyond = u - uHold.y * uLift.z;
  f.room = beyond;
  float reach = 0.0, rise = 0.0, lean = 0.0, tall = height;
  if (beyond <= 0.0) {
    if (uHold.y > 0.999 && uMiddle - uLift.z < 0.0) f.shown = 0.0;
    rise = beyond;
    tall = height * max(0.0, 1.0 + beyond / 40.0);
  } else {
    float stand = uHold.x * (1.0 - smoothstep(${STAND_REACH[0].toFixed(1)}, ${STAND_REACH[1].toFixed(1)}, abs(along - uHold.z)));
    float full = stand * ${STAND_ANGLE.toFixed(4)};
    float R = ${BEND_RADIUS.toFixed(1)};
    float arc = R * full;
    if (beyond < arc) {
      lean = beyond / R;
      reach = R * sin(lean);
      rise = R * (1.0 - cos(lean));
    } else {
      float curl = ${CURL} * stand + 1e-7;
      float past = beyond - arc;
      lean = full + curl * past;
      // Half-angle forms: the same place as the script's. A card's sine is a millionth off, which divided by an
      // almost flat curl would be metres, so a gentle curl is taken from its series instead.
      float half_ = 0.5 * curl * past;
      float chord = past * (half_ < 0.06 ? 1.0 - half_ * half_ / 6.0 : sin(half_) / half_);
      reach = R * sin(full) + chord * cos(full + 0.5 * curl * past);
      rise = R * (1.0 - cos(full)) + chord * sin(full + 0.5 * curl * past);
    }
  }
  float c = cos(lean), s = sin(lean) * uLift.w;
  float landed = uLift.y + uLift.w * reach - tall * s;
  f.at.y = rise + tall * c;
  f.lean = lean;
  if (isX) { f.at.x = landed; f.east = vec3(c, s, 0); f.up = vec3(-s, c, 0); }
  else { f.at.z = landed; f.south = vec3(0, s, c); f.up = vec3(0, c, -s); }
  return f;
}
`;
