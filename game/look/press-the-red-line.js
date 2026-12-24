// The printer behind the wheel. Each new piece of measured line is pressed into the land's line plate and
// onto the pocket map in the same moment, and an opened road is printed over it, broad and permanent.
import { cssInk } from './paper-palette.js';
import { PLATE_WIDE, pressLine } from './print-paper-and-lines.js';

const MEASURED = 2;
const ROADS = 0;

export function createLinePress(gl, texture, plate, pocketMap, pocketTexture) {
  const pen = pocketMap.getContext('2d');
  const patch = document.createElement('canvas');
  const wet = [];
  const send = (box) => {
    const [w, h] = [box.right - box.left + 1, box.bottom - box.top + 1];
    if (w <= 0 || h <= 0) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, PLATE_WIDE);
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, box.left);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, box.top);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, box.left, box.top, w, h, gl.RGBA, gl.UNSIGNED_BYTE, plate);
    for (const what of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS]) gl.pixelStorei(what, 0);
  };
  const stroke = (points, colour, width) => {
    pen.strokeStyle = cssInk(colour);
    pen.lineWidth = width;
    pen.lineCap = pen.lineJoin = 'round';
    pen.beginPath();
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.stroke();
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
    if (colour === 'cream') wet.push([Math.min(...xs) - width, Math.min(...ys) - width, Math.max(...xs) + width, Math.max(...ys) + width]);
  };
  return {
    /** Print everything the wheel has rolled since the last picture. */
    press(measured) {
      for (const piece of measured.fresh.splice(0)) {
        send(pressLine(plate, MEASURED, piece));
        stroke(piece, 'cream', 9);
        stroke(piece, 'coral', 5);
      }
      for (const road of measured.opened.splice(0)) {
        for (const line of road.pieces) {
          if (line.length < 2) continue;
          send(pressLine(plate, ROADS, line));
          stroke(line, 'cream', 17);
          stroke(line, 'coral', 9);
        }
      }
    },
    /** The map in the hands is a picture on the card: send over the wet patches, a few to a frame. */
    dryTheMap() {
      if (wet.length === 0) return;
      gl.bindTexture(gl.TEXTURE_2D, pocketTexture);
      for (const [x0, y0, x1, y1] of wet.splice(0, 6)) {
        const [x, y] = [Math.max(0, Math.floor(x0)), Math.max(0, Math.floor(y0))];
        [patch.width, patch.height] = [Math.min(pocketMap.width, Math.ceil(x1)) - x, Math.min(pocketMap.height, Math.ceil(y1)) - y];
        patch.getContext('2d').drawImage(pocketMap, -x, -y);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, patch);
      }
      gl.generateMipmap(gl.TEXTURE_2D);
    },
  };
}
