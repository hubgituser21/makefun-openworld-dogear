// The sun crosses the sheet from east to west in one day. Low in the morning, it draws the long shadows
// that make the layers readable; two shadow sheets are kept, a sharp one by the walker and a wide one.
import { lookFrom, parallelLens, place, times } from './matrix.js';

const NEAR = { size: 2048, half: 95 };
const FAR = { size: 4096, half: 1150 };

/** Which way the sun stands at an hour of the day (6 to 20), pointing from the ground to the sun. */
export function sunAt(hour, out = [0, 1, 0]) {
  const day = Math.min(1, Math.max(0, (hour - 5.4) / 15.2));
  const high = 0.2 + 0.62 * Math.sin(day * Math.PI);
  // East, then round by the south, then west; it never stands in the north.
  const round = Math.PI * (0.06 + 0.88 * day);
  out[0] = Math.cos(round) * Math.cos(high);
  out[1] = Math.sin(high);
  out[2] = Math.sin(round) * Math.cos(high);
  return out;
}

function shadowSheet(gl, size) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, frame, size };
}

/** A view from the sun, moved only in whole dots so shadow edges do not crawl. */
function viewFromSun(sun, focus, { half, size }) {
  const eye = [focus[0] + sun[0] * 3000, focus[1] + sun[1] * 3000, focus[2] + sun[2] * 3000];
  const view = times(parallelLens(half, 200, 6500), lookFrom(eye, focus));
  const origin = place(view, 0, 0, 0);
  const dot = 2 / size;
  view[12] += Math.round(origin[0] / dot) * dot - origin[0];
  view[13] += Math.round(origin[1] / dot) * dot - origin[1];
  return view;
}

export function createShadows(gl) {
  const near = shadowSheet(gl, NEAR.size);
  const far = shadowSheet(gl, FAR.size);
  return {
    near,
    far,
    aim(sun, walker, distance) {
      near.view = viewFromSun(sun, walker, NEAR);
      far.view = viewFromSun(sun, distance, FAR);
    },
    begin(sheet) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.frame);
      gl.viewport(0, 0, sheet.size, sheet.size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.6, 3);
    },
    end() {
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
}
