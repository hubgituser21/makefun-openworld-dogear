// Draws water as strips of teal paper with a cream edge. A river is cut along its own line, so its banks
// are smooth at any distance; past the place where a fold has stopped it, only the bed is left.
import { DEEP, WIDE } from '../land/map-sheet.js';
import { groundOnTheCard, groundVertex } from './draw-the-layered-land.js';
import { LIGHT_ON_PAPER_GLSL } from './light-on-paper.js';
import { LINE_REACH } from './print-paper-and-lines.js';
import { makeProgram } from './webgl-program.js';

const WATER_VERTEX = groundVertex('out vec3 vNormal; out float vRun; out vec2 vWater;', `
  vNormal = f.up;
  vRun = aHigh.y / 10.0;
  vWater = aEdge.xy;`);

const WATER_FRAGMENT = `
in vec2 vMap; in vec3 vAt; in vec3 vNormal; in float vRun; in vec2 vWater;
uniform sampler2D uLines; uniform vec2 uDry[3]; uniform float uTime;
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
void main() {
  int river = int(vWater.x + 0.5);
  // `past`: how far inside the drained reach this water would be; the ends of the water are round.
  float past = river < 3 ? min(vRun - uDry[river].x, uDry[river].y - vRun) : -100.0;
  if (past > 0.0) discard;
  float wide = max(fwidth(vMap.x), fwidth(vMap.y));
  float middle = (1.0 - texture(uLines, vMap / vec2(${WIDE}.0, ${DEEP}.0)).g) * ${LINE_REACH.toFixed(1)};
  float depth = river < 3 ? (8.6 - middle) * 0.7 : vWater.y / 10.0;
  if (depth < 0.0) discard;
  vec3 ink = mix(vec3(0.42, 0.80, 0.73), vec3(0.122, 0.62, 0.588), smoothstep(1.0, 5.2, depth));
  float flow = river < 3 ? vRun - uTime * 9.0 : vMap.y * 0.8 + 5.0 * sin(vMap.x / 34.0 + uTime * 0.35) + uTime * 2.0;
  float sway = 3.0 * sin(vMap.x / 11.0 + vMap.y / 17.0);
  float ripple = abs(fract((flow + sway) / 17.0) - 0.5) * 17.0;
  float crest = smoothstep(0.40, 0.55, grain(vMap / 21.0 + flow / 90.0));
  ink = mix(ink, vec3(0.86, 0.96, 0.90), 0.5 * smoothstep(1.4, 4.4, depth) * (1.0 - smoothstep(0.45, 0.55 + max(wide, 0.35), ripple)) * crest * (1.0 - smoothstep(1.5, 4.5, wide)));
  float rim = river < 3 ? 1.15 : 0.3;
  ink = mix(vec3(0.992, 0.965, 0.89), ink, smoothstep(rim, rim + max(0.22, fwidth(depth)), depth));
  if (river < 3) ink = mix(vec3(0.985, 0.96, 0.88), ink, smoothstep(0.0, 14.0, -past));
  colour = vec4(intoTheHaze(lightOnPaper(ink, normalize(vNormal), vAt), vAt), 1.0);
}`;

export function createWaterPainter(gl, mesh) {
  const water = groundOnTheCard(gl, mesh);
  const programs = { paint: makeProgram(gl, 'water', WATER_VERTEX, WATER_FRAGMENT) };
  return {
    programs,
    paint() {
      programs.paint.use();
      gl.bindVertexArray(water.vertices);
      gl.drawArrays(gl.TRIANGLES, 0, water.count);
      gl.bindVertexArray(null);
    },
  };
}
