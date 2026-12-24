// Scissors and glue: every tower, tree, coat and paw is built from these few folded shapes.
import { inkRgb } from './paper-palette.js';
import { chain, grow, identity, place, shift, turnX, turnY, turnZ } from './matrix.js';

/** Numbers per corner: place 3, facing 3, colour 3, how much of the copy's own tint it takes 1. */
export const SHAPE_FLOATS = 10;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function paperShape() {
  const corners = [];
  const moves = [identity()];
  let ink = inkRgb('cream');
  let tint = 0;
  const shape = {
    /** Choose the paper for what is cut next; `takesTint` lets each copy colour it differently. */
    paper(colour, takesTint = 0) {
      ink = Array.isArray(colour) ? colour : inkRgb(colour);
      tint = takesTint;
      return shape;
    },
    /** Cut the shapes in `cutting` moved to (x, y, z), turned and scaled. */
    at(x, y, z, cutting, { yaw = 0, pitch = 0, roll = 0, size = 1 } = {}) {
      moves.push(chain(moves[moves.length - 1], shift(x, y, z), turnY(yaw), turnX(pitch), turnZ(roll), Array.isArray(size) ? grow(...size) : grow(size)));
      cutting(shape);
      moves.pop();
      return shape;
    },
    /** One flat face from corners listed counter-clockwise as seen from outside. */
    face(points) {
      const m = moves[moves.length - 1];
      const p = points.map((q) => place(m, q[0], q[1], q[2]));
      let n = [0, 0, 1];
      for (let i = 1; i < p.length - 1; i += 1) {
        const c = cross(less(p[i], p[0]), less(p[i + 1], p[0]));
        const size = Math.hypot(...c);
        if (size > 1e-9) {
          n = c.map((v) => v / size);
          break;
        }
      }
      for (let i = 1; i < p.length - 1; i += 1) for (const q of [p[0], p[i], p[i + 1]]) corners.push(q[0], q[1], q[2], n[0], n[1], n[2], ink[0], ink[1], ink[2], tint);
      return shape;
    },
    /** A box standing on y = 0, optionally narrower at the top. */
    box(w, h, d, topW = w, topD = d) {
      const [a, b, c, e] = [w / 2, d / 2, topW / 2, topD / 2];
      const low = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b]];
      const top = [[-c, h, e], [c, h, e], [c, h, -e], [-c, h, -e]];
      for (let i = 0; i < 4; i += 1) {
        const k = (i + 1) % 4;
        shape.face([low[i], low[k], top[k], top[i]]);
      }
      shape.face(top);
      return shape.face([...low].reverse());
    },
    /** A many-sided tube standing on y = 0. */
    tube(low, high, h, sides = 10, caps = true) {
      const ring = (r, y) => Array.from({ length: sides }, (_, i) => [r * Math.sin((i / sides) * Math.PI * 2), y, r * Math.cos((i / sides) * Math.PI * 2)]);
      const a = ring(low, 0);
      const b = ring(high, h);
      for (let i = 0; i < sides; i += 1) {
        const k = (i + 1) % sides;
        shape.face(high > 1e-4 ? [a[i], a[k], b[k], b[i]] : [a[i], a[k], [0, h, 0]]);
      }
      if (caps && high > 1e-4) shape.face(b);
      if (caps && low > 1e-4) shape.face([...a].reverse());
      return shape;
    },
    /** A ball of flat facets around the origin; squash it with `at`. */
    ball(r, rings = 6, sides = 10, from = -1, to = 1) {
      const ring = (t) => {
        const a = Math.asin(from + (to - from) * t);
        return Array.from({ length: sides }, (_, i) => [r * Math.cos(a) * Math.sin((i / sides) * Math.PI * 2), r * Math.sin(a), r * Math.cos(a) * Math.cos((i / sides) * Math.PI * 2)]);
      };
      for (let j = 0; j < rings; j += 1) {
        const low = ring(0.5 - 0.5 * Math.cos((j / rings) * Math.PI));
        const top = ring(0.5 - 0.5 * Math.cos(((j + 1) / rings) * Math.PI));
        for (let i = 0; i < sides; i += 1) shape.face([low[i], low[(i + 1) % sides], top[(i + 1) % sides], top[i]]);
      }
      return shape;
    },
    /** A flat outline of [x, y] corners cut from card of some thickness, standing in the x-y plane. */
    card(outline, thick = 1) {
      const z = thick / 2;
      shape.fan(outline.map(([x, y]) => [x, y, z]));
      shape.fan([...outline].reverse().map(([x, y]) => [x, y, -z]));
      for (let i = 0; i < outline.length; i += 1) {
        const [p, q] = [outline[i], outline[(i + 1) % outline.length]];
        shape.face([[p[0], p[1], z], [p[0], p[1], -z], [q[0], q[1], -z], [q[0], q[1], z]]);
      }
      return shape;
    },
    /** A flat outline that may bend inwards, cut into triangles ear by ear. */
    fan(points) {
      const left = [...points];
      const area = left.reduce((sum, p, i) => sum + p[0] * left[(i + 1) % left.length][1] - left[(i + 1) % left.length][0] * p[1], 0);
      const turn = Math.sign(area) || 1;
      const side = (a, b, c) => turn * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      let guard = left.length * left.length;
      while (left.length > 3 && guard > 0) {
        guard -= 1;
        const [a, b, c] = left;
        const ear = side(a, b, c) > 0 && !left.slice(3).some((p) => side(a, b, p) > 0 && side(b, c, p) > 0 && side(c, a, p) > 0);
        if (ear) {
          shape.face([a, b, c]);
          left.splice(1, 1);
        } else left.push(left.shift());
      }
      return shape.face(left);
    },
    /** A hoop around the z axis: a wheel's rim, a ring, a loop of wire. */
    hoop(r, thick, deep, sides = 28, from = 0, to = 1) {
      const spot = (t, rr, z) => [rr * Math.cos(t), rr * Math.sin(t), z];
      for (let i = 0; i < sides; i += 1) {
        const a = Math.PI * 2 * (from + ((to - from) * i) / sides);
        const b = Math.PI * 2 * (from + ((to - from) * (i + 1)) / sides);
        const [o, n, z] = [r + thick / 2, r - thick / 2, deep / 2];
        shape.face([spot(a, o, z), spot(a, o, -z), spot(b, o, -z), spot(b, o, z)]);
        shape.face([spot(a, n, -z), spot(a, n, z), spot(b, n, z), spot(b, n, -z)]);
        shape.face([spot(a, n, z), spot(a, o, z), spot(b, o, z), spot(b, n, z)]);
        shape.face([spot(a, o, -z), spot(a, n, -z), spot(b, n, -z), spot(b, o, -z)]);
      }
      return shape;
    },
    /** A straight rod between two points. */
    rod(from, to, r, sides = 5) {
      const d = less(to, from);
      const long = Math.hypot(...d);
      return shape.at(from[0], from[1], from[2], (s) => s.tube(r, r, long, sides), { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(Math.max(-1, Math.min(1, d[1] / long))) });
    },
    /** A gabled roof standing on y = 0, its ridge along x. */
    roof(w, h, d, over = 0) {
      const [a, b] = [w / 2 + over, d / 2 + over];
      shape.face([[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0]]);
      shape.face([[a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, h, 0]]);
      shape.face([[a, 0, b], [a, 0, -b], [a, h, 0]]);
      return shape.face([[-a, 0, -b], [-a, 0, b], [-a, h, 0]]);
    },
    finish: () => new Float32Array(corners),
  };
  return shape;
}
