// Draws everything that stands on the land, from reeds to lighthouses. Each copy knows only its place on
// the map; the fold carries it, so when the country stands up its towers point straight at you.
import { FOLD_THE_LAND_GLSL } from '../fold/fold-the-map-fold-the-land.js';
import { SEAM_RISE_GLSL } from '../fold/seams-meet-at-the-crease.js';
import { SHAPE_FLOATS } from './cut-paper-shapes.js';
import { LIGHT_ON_PAPER_GLSL } from './light-on-paper.js';
import { inkRgb } from './paper-palette.js';
import { makeProgram } from './webgl-program.js';

/** Numbers per copy: map x, map y, height, turn, size, tint. */
const COPY_FLOATS = 8;

const STANDING_VERTEX = `
layout(location = 0) in vec3 aPlace;
layout(location = 1) in vec3 aFacing;
layout(location = 2) in vec4 aPaper;
layout(location = 3) in vec4 aSpot;
layout(location = 4) in vec4 aCopy;
uniform mat4 uView;
uniform float uTime; uniform float uSway; uniform float uBreeze; uniform vec3 uEye;
${FOLD_THE_LAND_GLSL}
${SEAM_RISE_GLSL}
out vec3 vAt; out vec3 vNormal; out vec3 vPaper;
void main() {
  Folded f = foldTheLand(aSpot.xy, aSpot.xy, aSpot.z + seamRise(aSpot.xy, aSpot.xy));
  float c = cos(aSpot.w), s = sin(aSpot.w);
  vec3 p = vec3(c * aPlace.x + s * aPlace.z, aPlace.y, -s * aPlace.x + c * aPlace.z) * aCopy.x;
  vec3 n = vec3(c * aFacing.x + s * aFacing.z, aFacing.y, -s * aFacing.x + c * aFacing.z);
  p.x += max(uSway, 0.0) * p.y * (0.012 + 0.09 * uBreeze * uBreeze) * sin(uTime * (1.1 + uBreeze) + aSpot.x * 0.05 + aSpot.y * 0.03);
  // Things fold flat, like a pop-up book, as the crease swallows the ground under them.
  // Trees and sheaves duck out of the way of the lens.
  if (aCopy.x > 0.0 && uSway >= 0.0) p *= smoothstep(9.0, 24.0, distance(f.at.xz, uEye.xz));
  if (uHold.y > 0.0 && f.room < 26.0) p *= clamp(f.room / 26.0, 0.0, 1.0);
  vAt = f.at + f.east * p.x + f.up * p.y + f.south * p.z;
  vNormal = f.east * n.x + f.up * n.y + f.south * n.z;
  vPaper = aPaper.rgb * mix(vec3(1.0), aCopy.yzw, aPaper.a);
  gl_Position = f.shown > 0.5 ? uView * vec4(vAt, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const STANDING_FRAGMENT = `
in vec3 vAt; in vec3 vNormal; in vec3 vPaper;
out vec4 colour;
${LIGHT_ON_PAPER_GLSL}
void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  colour = vec4(intoTheHaze(lightOnPaper(vPaper, n, vAt), vAt), 1.0);
}`;

export function createStandingPainter(gl) {
  const programs = {
    paint: makeProgram(gl, 'standing', STANDING_VERTEX, STANDING_FRAGMENT),
    shadow: makeProgram(gl, 'standing shadow', STANDING_VERTEX, 'void main() {}'),
  };
  const kinds = [];
  return {
    programs,
    /** Add one shape and its copies [{ x, y, z, yaw, size, tint }], with room for more of them later. */
    add(shape, copies, { sways = 0, room = copies.length } = {}) {
      const vertices = gl.createVertexArray();
      gl.bindVertexArray(vertices);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
      const stride = SHAPE_FLOATS * 4;
      for (const [slot, size, at] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, at);
      }
      const data = new Float32Array(room * COPY_FLOATS);
      const buffer = gl.createBuffer();
      const fill = (list) => list.forEach((copy, i) => {
        const [r, g, b] = inkRgb(copy.tint ?? 'cream');
        const at = i * COPY_FLOATS;
        data[at] = copy.x;
        data[at + 1] = copy.y;
        data[at + 2] = copy.z;
        data[at + 3] = copy.yaw;
        data[at + 4] = copy.size;
        data[at + 5] = r;
        data[at + 6] = g;
        data[at + 7] = b;
      });
      fill(copies);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      for (const [slot, at] of [[3, 0], [4, 16]]) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, COPY_FLOATS * 4, at);
        gl.vertexAttribDivisor(slot, 1);
      }
      gl.bindVertexArray(null);
      const kind = { vertices, corners: shape.length / SHAPE_FLOATS, copies: copies.length, sways };
      kinds.push(kind);
      return {
        /** Send new places for the copies, as many as there are now. */
        refresh(list) {
          kind.copies = Math.min(room, list.length);
          if (kind.copies === 0) return;
          fill(list.length > room ? list.slice(0, room) : list);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, kind.copies * COPY_FLOATS);
        },
      };
    },
    paint(program) {
      program.use();
      for (const kind of kinds) {
        if (kind.copies === 0) continue;
        program.set('uSway', kind.sways);
        gl.bindVertexArray(kind.vertices);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, kind.corners, kind.copies);
      }
      gl.bindVertexArray(null);
    },
  };
}
