// Draws the things that move by themselves: walkers, dogs, wheels, sails, the clip and the map in hand.
// Each part is one paper shape with a matrix; the map in hand is folded by the same rule as the land.
import { FOLD_THE_LAND_GLSL } from '../fold/fold-the-map-fold-the-land.js';
import { DEEP, WIDE } from '../land/3-km-by-2-km.js';
import { SHAPE_FLOATS, paperShape } from './cut-paper-shapes.js';
import { LIGHT_ON_PAPER_GLSL } from './light-on-paper.js';
import { makeProgram } from './webgl-program.js';

const FIGURE_VERTEX = `
layout(location = 0) in vec3 aPlace; layout(location = 1) in vec3 aFacing; layout(location = 2) in vec4 aPaper;
uniform mat4 uView; uniform mat4 uPose;
out vec3 vAt; out vec3 vNormal; out vec3 vPaper;
void main() {
  vAt = (uPose * vec4(aPlace, 1.0)).xyz;
  vNormal = mat3(uPose) * aFacing;
  vPaper = aPaper.rgb;
  gl_Position = uView * vec4(vAt, 1.0);
}`;

const FIGURE_FRAGMENT = `
in vec3 vAt; in vec3 vNormal; in vec3 vPaper;
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  colour = vec4(intoTheHaze(lightOnPaper(vPaper, n, vAt), vAt), 1.0);
}`;

const POCKET_VERTEX = `
layout(location = 0) in vec4 aSheet;  // map x, y, then the middle of its cell
uniform mat4 uView; uniform mat4 uPose;
${FOLD_THE_LAND_GLSL}
out vec2 vMap; out vec3 vAt; out vec3 vNormal;
void main() {
  Folded f = foldTheLand(aSheet.xy, aSheet.zw, 0.0);
  vMap = aSheet.xy;
  vAt = (uPose * vec4(f.at, 1.0)).xyz;
  vNormal = mat3(uPose) * f.up;
  gl_Position = f.shown > 0.5 ? uView * vec4(vAt, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const POCKET_FRAGMENT = `
in vec2 vMap; in vec3 vAt; in vec3 vNormal;
uniform sampler2D uPocket; uniform vec4 uCrease;
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
void main() {
  vec3 n = normalize(vNormal);
  vec3 ink = texture(uPocket, vMap / vec2(${WIDE}.0, ${DEEP}.0)).rgb;
  if (uCrease.w > 0.0) {
    // The same two fold lines, on the same strip, as on the land outside.
    float t = uCrease.x == 0.0 ? vMap.x : vMap.y;
    float edge = min(abs(t - uCrease.y), abs(t - uCrease.z));
    ink = mix(ink, vec3(0.992, 0.953, 0.855), 0.45 * step(uCrease.y, t) * step(t, uCrease.z) * step(0.6, fract((vMap.x + vMap.y) / 90.0)));
    ink = mix(ink, vec3(0.910, 0.294, 0.208), 1.0 - smoothstep(9.0, 13.0, edge));
  }
  if (!gl_FrontFacing) { n = -n; ink = vec3(0.985, 0.945, 0.86); }
  colour = vec4(lightOnPaper(ink, n, vAt), 1.0);
}`;

function pocketSheet() {
  const corners = [];
  const cell = 50;
  for (let y = 0; y < DEEP; y += cell) {
    for (let x = 0; x < WIDE; x += cell) {
      for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) corners.push(x + i * cell, y + j * cell, x + cell / 2, y + cell / 2);
    }
  }
  return new Float32Array(corners);
}

export function createFigurePainter(gl) {
  const programs = {
    paint: makeProgram(gl, 'figure', FIGURE_VERTEX, FIGURE_FRAGMENT),
    shadow: makeProgram(gl, 'figure shadow', FIGURE_VERTEX, 'void main() {}'),
    pocket: makeProgram(gl, 'pocket map', POCKET_VERTEX, POCKET_FRAGMENT),
    pocketShadow: makeProgram(gl, 'pocket map shadow', POCKET_VERTEX, 'void main() {}'),
  };
  const sheet = pocketSheet();
  const sheetVertices = gl.createVertexArray();
  gl.bindVertexArray(sheetVertices);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, sheet, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
  gl.bindVertexArray(null);

  return {
    programs,
    /** Turn a cutting function into a shape on the card. */
    cut(cutting) {
      const shape = paperShape();
      cutting(shape);
      const data = shape.finish();
      const vertices = gl.createVertexArray();
      gl.bindVertexArray(vertices);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [slot, size, at] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, size, gl.FLOAT, false, SHAPE_FLOATS * 4, at);
      }
      gl.bindVertexArray(null);
      return { vertices, corners: data.length / SHAPE_FLOATS };
    },
    /** Draw a list of { shape, pose }. */
    paint(program, parts) {
      program.use();
      for (const part of parts) {
        program.set('uPose', part.pose);
        gl.bindVertexArray(part.shape.vertices);
        gl.drawArrays(gl.TRIANGLES, 0, part.shape.corners);
      }
      gl.bindVertexArray(null);
    },
    paintPocketMap(program, pose) {
      program.use();
      program.set('uPose', pose);
      gl.bindVertexArray(sheetVertices);
      gl.drawArrays(gl.TRIANGLES, 0, sheet.length / 4);
      gl.bindVertexArray(null);
    },
  };
}
