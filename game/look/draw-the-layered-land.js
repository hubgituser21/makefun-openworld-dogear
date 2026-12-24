// Draws the ground: stacked layers with cream cut edges, printed roads, grid, map signs and names, and
// the rivers and sea laid between them. All of it passes through the fold.
import { FOLD_THE_LAND_GLSL } from '../fold/fold-the-map-fold-the-land.js';
import { SEAM_RISE_GLSL } from '../fold/seams-meet-at-the-crease.js';
import { LAND_STRIDE } from '../land/contours-cut-the-layers.js';
import { DEEP, LAYER, WIDE } from '../land/map-sheet.js';
import { LINE_REACH } from './print-paper-and-lines.js';
import { LIGHT_ON_PAPER_GLSL } from './light-on-paper.js';
import { makeProgram } from './webgl-program.js';

const LAND_VERTEX = `
layout(location = 0) in vec2 aMap;
layout(location = 1) in vec2 aCell;
layout(location = 2) in vec2 aHigh;   // layer height, smooth height
layout(location = 3) in vec4 aEdge;   // downhill x, y, wall?, up the wall
uniform mat4 uView;
${FOLD_THE_LAND_GLSL}
${SEAM_RISE_GLSL}
out vec2 vMap; out vec3 vAt; out vec3 vNormal; out float vSmooth; out float vTop; out vec2 vWall; out float vLean;
void main() {
  vec2 p = aMap / 20.0;
  vec2 middle = aCell * 10.0 + 5.0;
  Folded f = foldTheLand(p, middle, aHigh.x / 100.0 + seamRise(p, middle));
  vMap = p; vAt = f.at; vSmooth = aHigh.y / 100.0; vTop = aHigh.x / 100.0;
  vLean = f.lean;
  vWall = vec2(aEdge.z > 0.5 ? 1.0 : 0.0, aEdge.w / 127.0);
  vec2 down = aEdge.xy / 127.0;
  vNormal = aEdge.z > 0.5 ? f.east * down.x + f.south * down.y : f.up;
  gl_Position = f.shown > 0.5 ? uView * vec4(f.at, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const LAND_FRAGMENT = `
in vec2 vMap; in vec3 vAt; in vec3 vNormal; in float vSmooth; in float vTop; in vec2 vWall; in float vLean;
uniform sampler2D uPaper; uniform sampler2D uLines; uniform sampler2D uInk;
uniform vec4 uCrease;   // axis, a, b of the fold being chosen, how strongly to show it
uniform float uDry[4];
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
const vec3 NAVY = vec3(0.110, 0.165, 0.314);
const vec3 CREAM = vec3(0.992, 0.953, 0.855);
const vec3 CORAL = vec3(0.910, 0.294, 0.208);
const vec3 TEAL = vec3(0.122, 0.620, 0.588);
float stroke(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
// The little signs a map-maker stamps on open ground, a different one for each kind of country.
float mapSign(vec2 p, int region) {
  vec2 cell = floor(p / 26.0);
  float pick = hash(cell);
  if (pick > 0.62) return 9.0;
  vec2 q = p - (cell + 0.5) * 26.0 - (vec2(hash(cell + 7.0), hash(cell + 13.0)) - 0.5) * 10.0;
  if (region == 0) return min(min(stroke(q, vec2(-4, 3), vec2(-5, -3)), stroke(q, vec2(0, 3), vec2(0, -5))), stroke(q, vec2(4, 3), vec2(5, -3)));
  if (region == 1) return min(abs(length(q - vec2(0, -2)) - 4.0) + (q.y > 1.0 ? 9.0 : 0.0), stroke(q, vec2(0, 2), vec2(0, 5)));
  if (region == 2) return min(stroke(q, vec2(-6, 3), vec2(0, -4)), stroke(q, vec2(0, -4), vec2(6, 3)));
  if (region == 3) return min(stroke(q, vec2(-5, -3), vec2(-3, 3)), min(stroke(q, vec2(0, -3), vec2(2, 3)), stroke(q, vec2(5, -3), vec2(7, 3))));
  if (region == 4) return min(stroke(q, vec2(-7, 0), vec2(7, 0)), min(stroke(q, vec2(-3, 0), vec2(-3, -4)), stroke(q, vec2(3, 0), vec2(3, -4))));
  return min(length(q) - 0.7, min(length(q - vec2(7, 3)) - 0.7, length(q - vec2(-5, 5)) - 0.7));
}
void main() {
  float wide = max(fwidth(vMap.x), fwidth(vMap.y));
  vec2 uv = vMap / vec2(${WIDE}.0, ${DEEP}.0);
  vec4 paper = texture(uPaper, uv);
  int region = int(texelFetch(uPaper, ivec2(vMap / 2.0), 0).a * 255.0 / 40.0 + 0.5);
  float layer = floor(vTop / ${LAYER.toFixed(2)} + 0.5);
  vec3 ink = paper.rgb;
  float border = min(min(vMap.x, vMap.y), min(${WIDE}.0 - vMap.x, ${DEEP}.0 - vMap.y));
  ink = mix(ink, CREAM, smoothstep(41.0, 39.5, border));
  ink = mix(ink, vec3(1.0, 0.985, 0.94), clamp(vTop / 420.0, 0.0, 0.42));
  ink *= mod(layer, 2.0) > 0.5 ? 1.0 : 0.962;
  vec4 lines = texture(uLines, uv);
  float road = (1.0 - lines.r) * ${LINE_REACH.toFixed(1)};
  float river = (1.0 - lines.g) * ${LINE_REACH.toFixed(1)};
  float measured = (1.0 - lines.b) * ${LINE_REACH.toFixed(1)};
  vec3 normal = normalize(vNormal);
  if (vWall.x > 0.5) {
    // The cut edge of a sheet: bright paper above, the shadowed gap of the sheet beneath below.
    vec3 cut = mix(ink * 0.80, mix(CREAM, ink, 0.18), smoothstep(0.16, 0.30, vWall.y));
    ink = mix(cut, ink * 0.93, smoothstep(0.5, 3.0, wide));
  } else {
    float rise = vSmooth / ${LAYER.toFixed(2)} - layer;
    float perPixel = fwidth(rise) + 1e-4;
    float bold = mod(layer, 5.0) < 0.5 ? 1.0 : 0.0;
    ink *= 1.0 - 0.13 * smoothstep(0.72, 1.0, rise);
    ink = mix(ink, NAVY, (0.15 + 0.22 * bold) * (1.0 - smoothstep(perPixel * 0.6, perPixel * (1.5 + bold), rise)) * (1.0 - smoothstep(0.22, 0.7, perPixel)));
  }
  if (border > 40.0 && vWall.x < 0.5) {
    float sign = mapSign(vMap, region);
    float quiet = smoothstep(9.0, 12.0, road) * step(${LINE_REACH.toFixed(1)} - 0.5, river) * (1.0 - lines.a);
    ink = mix(ink, NAVY, 0.24 * quiet * smoothstep(0.025, 0.11, wide) * (1.0 - smoothstep(0.34, 0.34 + max(wide, 0.2), sign)) * (1.0 - smoothstep(1.2, 3.2, wide)));
    // Close to the walker the print shows its dots, as any map does under a magnifying glass.
    vec2 dots = mat2(0.866, 0.5, -0.5, 0.866) * vMap / 1.15;
    float dot1 = length(fract(dots) - 0.5) - 0.12 - 0.16 * grain(vMap / 7.0);
    ink = mix(ink, ink * vec3(0.86, 0.82, 0.80), 0.55 * quiet * (1.0 - smoothstep(0.0, 0.06 + wide, dot1)) * (1.0 - smoothstep(0.05, 0.28, wide)));
    vec2 grid = abs(fract(vMap / 100.0 + 0.5) - 0.5) * 100.0;
    float line = min(grid.x, grid.y);
    // On standing land the grid is printed bolder, so it reads as the page it is.
    float up = smoothstep(0.1, 0.6, vLean);
    float bar = 0.55 + 0.9 * up;
    ink = mix(ink, NAVY, (0.26 + 0.22 * up) * (0.45 + 0.55 * smoothstep(0.03, 0.14, wide)) * (1.0 - smoothstep(bar, bar + max(wide, 0.3), line)) / max(1.0, wide * 0.6));
  }
  if (river < 21.0 && vWall.x < 0.5) ink = mix(ink, mix(vec3(0.88, 0.78, 0.55), ink, 0.25), 1.0 - smoothstep(12.0, 21.0, river));
  ink = mix(ink, mix(CREAM, ink, 0.25), smoothstep(0.93, 0.97, lines.a));
  float soft = max(wide, 0.4);
  ink = mix(ink, CREAM, 1.0 - smoothstep(6.6, 6.6 + soft, road));
  ink = mix(ink, CORAL, 1.0 - smoothstep(4.1, 4.1 + soft, road));
  ink = mix(ink, CREAM, 1.0 - smoothstep(3.9, 3.9 + soft, measured));
  ink = mix(ink, CORAL * 0.92, 1.0 - smoothstep(2.6, 2.6 + soft, measured));
  float name = vWall.x > 0.5 ? 0.0 : texture(uInk, uv).r;
  ink = mix(ink, NAVY, 0.88 * smoothstep(0.30, 0.62, name) * smoothstep(0.0, 0.5, name + 0.2));
  if (uCrease.w > 0.0) {
    float t = uCrease.x == 0.0 ? vMap.x : vMap.y;
    float s = uCrease.x == 0.0 ? vMap.y : vMap.x;
    float inStrip = step(uCrease.y, t) * step(t, uCrease.z);
    float dash = step(0.38, fract(s / 34.0));
    float edge = min(abs(t - uCrease.y), abs(t - uCrease.z));
    ink = mix(ink, CREAM, uCrease.w * inStrip * 0.30 * step(0.72, fract((vMap.x + vMap.y) / 36.0)));
    ink = mix(ink, CREAM, uCrease.w * (1.0 - smoothstep(4.6, 4.6 + soft, edge)));
    ink = mix(ink, NAVY, uCrease.w * dash * (1.0 - smoothstep(2.7, 2.7 + soft, edge)));
  }
  ink *= 0.972 + 0.05 * grain(vMap * 2.7) * (1.0 - smoothstep(0.3, 1.2, wide)) + 0.018 * grain(vMap * 0.35);
  colour = vec4(intoTheHaze(lightOnPaper(ink, normal, vAt), vAt), 1.0);
}`;

const WATER_FRAGMENT = `
in vec2 vMap; in vec3 vAt; in vec3 vNormal; in float vSmooth; in float vRun; in vec2 vWater;
uniform sampler2D uLines; uniform float uDry[4]; uniform float uTime;
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
void main() {
  int river = int(vWater.x + 0.5);
  float run = vRun * 10.0;
  float dry = run - uDry[river];
  if (river < 3 && dry > 0.0) discard;
  float wide = max(fwidth(vMap.x), fwidth(vMap.y));
  // A river's edge is cut along its own line; only the sea finds its shore by depth.
  float middle = (1.0 - texture(uLines, vMap / vec2(3000.0, 2000.0)).g) * 24.0;
  float shore = river < 3 ? (8.6 - middle) * 0.7 : vWater.y / 10.0;
  if (shore < 0.0) discard;
  float depth = river < 3 ? shore : vWater.y / 10.0;
  vec3 ink = mix(vec3(0.38, 0.78, 0.71), vec3(0.122, 0.62, 0.588), smoothstep(1.2, 4.4, depth));
  float flow = river < 3 ? run - uTime * 9.0 : vMap.y * 0.8 + 5.0 * sin(vMap.x / 34.0 + uTime * 0.35) + uTime * 2.0;
  float sway = 3.0 * sin(vMap.x / 11.0 + vMap.y / 17.0);
  float ripple = abs(fract((flow + sway) / 17.0) - 0.5) * 17.0;
  ink = mix(ink, vec3(0.86, 0.96, 0.90), 0.55 * smoothstep(1.2, 4.0, depth) * (1.0 - smoothstep(0.7, 0.7 + max(wide, 0.35), ripple)) * step(0.45, grain(vMap / 21.0 + flow / 90.0)) * (1.0 - smoothstep(1.5, 4.5, wide)));
  float rim = river < 3 ? 1.25 : 0.3;
  ink = mix(vec3(0.992, 0.965, 0.89), ink, smoothstep(rim, rim + max(0.3, fwidth(depth)), depth));
  if (river < 3) ink = mix(vec3(0.985, 0.96, 0.88), ink, smoothstep(0.0, 14.0, -dry));
  colour = vec4(intoTheHaze(lightOnPaper(ink, normalize(vNormal), vAt), vAt), 1.0);
}`;

const WATER_VERTEX = LAND_VERTEX.replace('out float vTop; out vec2 vWall; out float vLean;', 'out float vRun; out vec2 vWater;')
  .replace('vLean = f.lean;', '')
  .replace('vTop = aHigh.x / 100.0;', 'vRun = aHigh.y / 100.0;')
  .replace('vWall = vec2(aEdge.z > 0.5 ? 1.0 : 0.0, aEdge.w / 127.0);', 'vWater = aEdge.xy;')
  .replace('aEdge.z > 0.5 ? f.east * down.x + f.south * down.y : f.up', 'f.up');

const SHADOW_FRAGMENT = 'in vec2 vMap; in vec3 vAt; void main() {}';

function landBuffer(gl, mesh) {
  const vertices = gl.createVertexArray();
  gl.bindVertexArray(vertices);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, false, LAND_STRIDE, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, false, LAND_STRIDE, 4);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.SHORT, false, LAND_STRIDE, 8);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.BYTE, false, LAND_STRIDE, 12);
  gl.bindVertexArray(null);
  return { vertices, count: mesh.count, tiles: mesh.tiles };
}

export function createLandPainter(gl, landMesh, waterMesh) {
  const land = landBuffer(gl, landMesh);
  const water = landBuffer(gl, waterMesh);
  const programs = {
    land: makeProgram(gl, 'land', LAND_VERTEX, LAND_FRAGMENT),
    water: makeProgram(gl, 'water', WATER_VERTEX, WATER_FRAGMENT),
    shadow: makeProgram(gl, 'land shadow', LAND_VERTEX, SHADOW_FRAGMENT),
  };
  return {
    programs,
    /** Draw every tile `sees` lets through. */
    paintLand(program, sees) {
      program.use();
      gl.bindVertexArray(land.vertices);
      let first = -1;
      let count = 0;
      for (const tile of land.tiles) {
        if (sees(tile)) {
          if (first < 0) first = tile.first;
          count += tile.count;
        } else if (first >= 0) {
          gl.drawArrays(gl.TRIANGLES, first, count);
          first = -1;
          count = 0;
        }
      }
      if (first >= 0) gl.drawArrays(gl.TRIANGLES, first, count);
      gl.bindVertexArray(null);
    },
    paintWater() {
      programs.water.use();
      gl.bindVertexArray(water.vertices);
      gl.drawArrays(gl.TRIANGLES, 0, water.count);
      gl.bindVertexArray(null);
    },
  };
}
