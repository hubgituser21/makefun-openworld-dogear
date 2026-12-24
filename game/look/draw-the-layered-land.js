// Draws the ground: stacked layers with softly shaded cut edges, printed roads, grid, signs and names. Near
// the walker every sheet of paper shows; far away the sheets melt into one smooth, evenly lit hill.
import { FOLD_THE_LAND_GLSL } from '../fold/fold-the-map-fold-the-land.js';
import { SEAM_RISE_GLSL } from '../fold/seams-meet-at-the-crease.js';
import { LAND_STRIDE, SLOPE_SCALE } from '../land/contours-cut-the-layers.js';
import { CELL, DEEP, LAYER, WIDE } from '../land/3-km-by-2-km.js';
import { LIGHT_ON_PAPER_GLSL } from './light-on-paper.js';
import { LINE_REACH } from './print-paper-and-lines.js';
import { MAP_SIGNS_GLSL } from './signs-a-map-maker-stamps.js';
import { TORN_PAPER_GLSL } from './torn-paper-gorge.js';
import { makeProgram } from './webgl-program.js';

/** The corners of land and water alike, carried by the fold; `own` fills in what each one passes on. */
export const groundVertex = (passes, own) => `
layout(location = 0) in vec2 aMap;
layout(location = 1) in vec2 aCell;
layout(location = 2) in vec2 aHigh;
layout(location = 3) in vec4 aEdge;
uniform mat4 uView;
${FOLD_THE_LAND_GLSL}
${SEAM_RISE_GLSL}
${TORN_PAPER_GLSL}
out vec2 vMap; out vec3 vAt; ${passes}
void main() {
  vec2 p = aMap / 20.0;
  vec2 middle = (aCell + 0.5) * ${CELL.toFixed(1)};
  Folded f = foldTheLand(p, middle, aHigh.x / 100.0 + seamRise(p, middle) - tearDrop(p));
  vMap = p;
  vAt = f.at;
  ${own}
  gl_Position = f.shown > 0.5 ? uView * vec4(f.at, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const LAND_VERTEX = groundVertex('out vec3 vNormal; out vec3 vHill; out vec2 vHigh; out vec3 vEdge; out float vLean;', `
  vec2 slope = aEdge.xy / ${SLOPE_SCALE.toFixed(1)};
  vHigh = aHigh / 100.0;
  vEdge = vec3(aEdge.z, aEdge.w / 127.0, length(slope));
  vLean = f.lean;
  vHill = f.up - f.east * slope.x - f.south * slope.y;
  vNormal = aEdge.z > 0.5 ? -(f.east * slope.x + f.south * slope.y) : f.up;`);

const LAND_FRAGMENT = `
in vec2 vMap; in vec3 vAt; in vec3 vNormal; in vec3 vHill; in vec2 vHigh; in vec3 vEdge; in float vLean;
uniform sampler2D uPaper; uniform sampler2D uLines; uniform sampler2D uInk; uniform sampler2D uHidden;
uniform vec4 uCrease;   // axis, a, b of the fold being chosen, how strongly to show it
uniform float uPixel;   // how wide one dot of the screen is, a metre away
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
${MAP_SIGNS_GLSL}
${TORN_PAPER_GLSL}
const vec3 NAVY = vec3(0.110, 0.165, 0.314);
const vec3 CREAM = vec3(0.992, 0.953, 0.855);
const vec3 CORAL = vec3(0.910, 0.294, 0.208);
const float LAYER = ${LAYER.toFixed(2)};
const float REACH = ${LINE_REACH.toFixed(1)};

// The mud of a riverbed, dried into plates: 0 on a crack, more inside a plate.
float plates(vec2 p) {
  vec2 at = floor(p);
  float one = 9.0, two = 9.0;
  for (int j = -1; j <= 1; j += 1) for (int i = -1; i <= 1; i += 1) {
    vec2 cell = at + vec2(i, j);
    vec2 heart = cell + 0.5 + 0.42 * sin(vec2(dot(cell, vec2(12.7, 31.1)), dot(cell, vec2(26.9, 18.3))));
    float away = distance(heart, p);
    if (away < one) { two = one; one = away; } else two = min(two, away);
  }
  return two - one;
}

void main() {
  float wide = max(fwidth(vMap.x), fwidth(vMap.y));
  bool cut = vEdge.x > 0.5;
  float slope = max(vEdge.z, 0.02);
  // Layers thinner than about three dots cannot be drawn cleanly: there the hill is shown whole.
  float melt = smoothstep(0.14, 0.40, distance(vAt, uEye) * uPixel * slope / LAYER);
  vec2 uv = vMap / vec2(${WIDE}.0, ${DEEP}.0);
  vec4 paper = texture(uPaper, uv);
  int region = int(texelFetch(uPaper, ivec2(vMap / 2.0), 0).a * 255.0 / 40.0 + 0.5);
  float layer = floor(vHigh.x / LAYER + 0.5);
  float border = min(min(vMap.x, vMap.y), min(${WIDE}.0 - vMap.x, ${DEEP}.0 - vMap.y));
  vec3 ink = mix(paper.rgb, CREAM, smoothstep(41.0, 39.5, border));
  ink = mix(ink, vec3(1.0, 0.985, 0.94), clamp(vHigh.y / 420.0, 0.0, 0.42));
  vec3 whole = ink * 0.955;
  vec4 lines = texture(uLines, uv);
  float road = (1.0 - lines.r) * REACH;
  float river = (1.0 - lines.g) * REACH;
  float measured = (1.0 - lines.b) * REACH;
  if (cut) {
    // The cut edge of a sheet: its own paper seen from the side, darker where it rests on the sheet below.
    float up = vEdge.y;
    vec3 side = mix(ink, CREAM, 0.42);
    ink = side * (0.80 + 0.20 * smoothstep(0.0, 0.55, up));
    ink = mix(ink, CREAM, 0.55 * smoothstep(0.80, 0.93, up));
  } else {
    float rise = vHigh.y / LAYER - layer;
    float toFoot = (1.0 - rise) * LAYER / slope;
    float toBrim = rise * LAYER / slope;
    ink *= 0.985 + 0.015 * mod(layer, 2.0);
    // Where the next sheet lies on this one the shade gathers, a tight line and a wide breath of it.
    ink *= 1.0 - 0.17 * exp(-toFoot / 1.1) - 0.09 * exp(-toFoot / 5.5);
    ink = mix(ink, CREAM, 0.42 * (1.0 - smoothstep(0.10, 0.20 + wide, toBrim)) * (1.0 - smoothstep(0.1, 0.5, wide)));
    float index = mod(layer, 5.0) < 0.5 ? 1.0 : 0.0;
    ink = mix(ink, NAVY, 0.26 * index * (1.0 - smoothstep(0.35 + wide * 0.4, 0.55 + wide * 1.3, toBrim)));
  }
  ink = mix(ink, whole, melt);
  if (border > 40.0) {
    if (!cut) {
      float quiet = smoothstep(8.0, 13.0, road) * smoothstep(REACH - 3.0, REACH - 0.5, river) * (1.0 - lines.a);
      ink = mix(ink, NAVY, quiet * signInk(vMap, region, wide));
    }
    vec2 grid = abs(fract(vMap / 100.0 + 0.5) - 0.5) * 100.0;
    // On standing land the grid is printed bolder, so it reads as the page it is.
    float page = smoothstep(0.1, 0.6, vLean);
    float bar = 0.11 + 1.0 * page;
    float line = min(grid.x, grid.y);
    ink = mix(ink, NAVY, (0.20 + 0.20 * page) * (1.0 - smoothstep(bar, bar + max(wide, 0.05), line)) / max(1.0, wide * 0.6) * (cut ? melt : 1.0));
  }
  ink = mix(ink, mix(vec3(0.93, 0.83, 0.60), ink, 0.25), 1.0 - smoothstep(9.0, 22.0, river));
  if (river < 8.0 && !cut && wide < 1.4) {
    // The bed: covered by water all day, and seen only when a fold has stopped the river.
    float bed = (1.0 - smoothstep(5.0, 8.0, river)) * (1.0 - smoothstep(0.7, 1.4, wide));
    float crack = plates(vMap / 7.5 + 0.3 * grain(vMap / 5.0)) * 7.5;
    ink = mix(ink, vec3(0.90, 0.80, 0.62), 0.7 * bed);
    ink = mix(ink, vec3(0.42, 0.33, 0.30), 0.75 * bed * (1.0 - smoothstep(0.22, 0.42 + wide, crack)));
  }
  ink = mix(ink, mix(CREAM, ink, 0.25), smoothstep(0.90, 0.98, lines.a));
  float soft = max(wide, 0.18);
  ink = mix(ink, mix(CREAM, ink, 0.2), 1.0 - smoothstep(6.5, 6.5 + soft, road));
  ink = mix(ink, CORAL * (cut ? 0.93 : 1.0), 1.0 - smoothstep(4.4, 4.4 + soft, road));
  ink = mix(ink, CREAM, 1.0 - smoothstep(3.9, 3.9 + soft, measured));
  ink = mix(ink, CORAL * 0.92, 1.0 - smoothstep(2.6, 2.6 + soft, measured));
  float name = cut ? 0.0 : texture(uInk, uv).r;
  ink = mix(ink, NAVY, 0.88 * smoothstep(0.32, 0.60, name));
  vec2 hidden = texture(uHidden, uv).rg;
  // Half signs lie open to anyone who walks past; the great pictures need the land on its feet.
  ink = mix(ink, vec3(0.78, 0.20, 0.16), 0.9 * smoothstep(0.30, 0.62, hidden.g));
  ink = mix(ink, NAVY, 0.86 * smoothstep(0.30, 0.60, hidden.r) * smoothstep(0.45, 0.95, vLean));
  float torn = tornAway(vMap);
  if (torn < 16.0) {
    float ragged = torn + 3.2 * (grain(vMap * 0.22) - 0.5) + 1.4 * (grain(vMap * 1.3) - 0.5);
    if (taped(vMap) > 0.5) ink = mix(vec3(1.0, 0.93, 0.70), vec3(0.98, 0.80, 0.42), step(0.5, fract((vMap.x + vMap.y) / 5.0)) * 0.35);
    else ink = mix(mix(vec3(0.07, 0.10, 0.20), vec3(0.20, 0.16, 0.24), smoothstep(0.0, 8.0, ragged)), mix(vec3(1.0, 0.99, 0.95), ink, smoothstep(10.6, 11.4, ragged)), smoothstep(7.8, 8.3, ragged));
  }
  if (uCrease.w > 0.0) {
    float t = uCrease.x == 0.0 ? vMap.x : vMap.y;
    float s = uCrease.x == 0.0 ? vMap.y : vMap.x;
    float edge = min(abs(t - uCrease.y), abs(t - uCrease.z));
    float stripe = smoothstep(0.68, 0.70, fract((vMap.x + vMap.y) / 36.0));
    ink = mix(ink, CREAM, uCrease.w * step(uCrease.y, t) * step(t, uCrease.z) * 0.24 * stripe);
    ink = mix(ink, CREAM, uCrease.w * (1.0 - smoothstep(4.6, 4.6 + soft, edge)));
    ink = mix(ink, NAVY, uCrease.w * step(0.38, fract(s / 34.0)) * (1.0 - smoothstep(2.7, 2.7 + soft, edge)));
  }
  // Paper has a wash to it, and up close a fibre.
  ink *= 0.985 + 0.03 * grain(vMap * 0.045) + 0.020 * (grain(vMap * vec2(5.0, 13.0)) - 0.5) * (1.0 - smoothstep(0.05, 0.25, wide));
  vec3 normal = normalize(mix(normalize(vNormal), normalize(vHill), melt));
  colour = vec4(intoTheHaze(lightOnPaper(ink, normal, vAt), vAt), 1.0);
}`;

/** Put a mesh of ground corners on the card. */
export function groundOnTheCard(gl, mesh) {
  const vertices = gl.createVertexArray();
  gl.bindVertexArray(vertices);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  for (const [slot, size, type, at] of [[0, 2, gl.UNSIGNED_SHORT, 0], [1, 2, gl.UNSIGNED_SHORT, 4], [2, 2, gl.SHORT, 8], [3, 4, gl.BYTE, 12]]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, type, false, LAND_STRIDE, at);
  }
  gl.bindVertexArray(null);
  return { vertices, count: mesh.count, tiles: mesh.tiles };
}

export function createLandPainter(gl, mesh) {
  const land = groundOnTheCard(gl, mesh);
  const programs = {
    paint: makeProgram(gl, 'land', LAND_VERTEX, LAND_FRAGMENT),
    shadow: makeProgram(gl, 'land shadow', groundVertex('', ''), 'void main() {}'),
  };
  return {
    programs,
    /** Draw every tile `sees` lets through, neighbours together. */
    paint(program, sees) {
      program.use();
      gl.bindVertexArray(land.vertices);
      let first = -1;
      let count = 0;
      const draw = () => {
        if (first >= 0) gl.drawArrays(gl.TRIANGLES, first, count);
        first = -1;
        count = 0;
      };
      for (const tile of land.tiles) {
        if (!sees(tile)) draw();
        else {
          if (first < 0) first = tile.first;
          count += tile.count;
        }
      }
      draw();
      gl.bindVertexArray(null);
    },
  };
}
