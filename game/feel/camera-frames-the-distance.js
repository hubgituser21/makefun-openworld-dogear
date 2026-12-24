// The camera walks behind, but it looks at the far country: it opens wider with speed, climbs to show the
// horizon from high ground, and steps back and tilts up when the land rises.
import { blankFoldedPoint, foldTheLand } from '../fold/fold-the-map-fold-the-land.js';
import { groundAt } from '../land/print-the-country.js';
import { clamp, mix } from '../land/map-sheet.js';

const spot = blankFoldedPoint();

export function createCamera(yaw = Math.PI) {
  return { yaw, pitch: 0.2, back: 17, lens: 0.95, eye: [0, 0, 0], target: [0, 0, 0], at: null, settled: false, mounted: 0 };
}

export function turnCamera(camera, dx, dy) {
  camera.yaw -= dx * 0.0042;
  camera.pitch = clamp(camera.pitch + dy * 0.0032, -0.35, 1.15);
}

/** The direction the camera looks, flat on the ground. */
export const lookingFrom = (camera) => ({ x: Math.sin(camera.yaw), z: Math.cos(camera.yaw) });

/** When the land gets up, look at it: the camera turns until the standing country fills the view. */
function turnToTheWall(camera, lift, dt) {
  if (lift?.doing !== 'raise' || camera.photo) return;
  const wall = lift.axis === 0 ? (lift.side * Math.PI) / 2 : lift.side > 0 ? 0 : Math.PI;
  const off = Math.atan2(Math.sin(wall - camera.yaw), Math.cos(wall - camera.yaw));
  if (Math.abs(off) > 0.3) camera.yaw += off * Math.min(1, 2.8 * dt);
  if (camera.pitch > 0.24) camera.pitch += (0.24 - camera.pitch) * Math.min(1, 2 * dt);
}

export function frameTheDistance(camera, walker, dt, country, folds) {
  turnToTheWall(camera, folds.lift, dt);
  foldTheLand(folds, walker.x, walker.y, walker.height, spot);
  const ease = camera.settled ? Math.min(1, 9 * dt) : 1;
  if (!camera.at) camera.at = [spot.x, spot.y, spot.z];
  camera.at[0] = mix(camera.at[0], spot.x, Math.min(1, ease * 1.6));
  camera.at[1] = mix(camera.at[1], spot.y, ease * 0.6);
  camera.at[2] = mix(camera.at[2], spot.z, Math.min(1, ease * 1.6));
  const standing = folds.lift ? folds.lift.angle * (1 - 0.6 * folds.lift.tuck) : 0;
  const fast = clamp((walker.speed - 10) / 26, 0, 1);
  const slow = camera.settled ? Math.min(1, 2.6 * dt) : 1;
  camera.back = mix(camera.back, 17 + 7 * fast + 16 * standing + (walker.riding ? 9 : 0), slow);
  camera.lens = mix(camera.lens, 0.95 + 0.14 * fast + 0.23 * standing, slow);
  camera.mounted = mix(camera.mounted, walker.riding ? 4.2 : 0, slow);
  camera.settled = true;
  if (camera.photo) [camera.back, camera.lens] = [camera.photo.back, camera.photo.lens];
  const pitch = camera.pitch * (1 - 0.72 * standing);
  const [sin, cos] = [Math.sin(camera.yaw), Math.cos(camera.yaw)];
  const flat = Math.cos(pitch) * camera.back;
  // Beside the wheel rather than behind it, or all its spokes would be one line.
  const shoulder = camera.photo ? camera.photo.side : 2.2 + camera.mounted * 1.5;
  const pivot = [camera.at[0] - cos * shoulder, camera.at[1] + 5.4 + camera.mounted, camera.at[2] + sin * shoulder];
  camera.eye[0] = pivot[0] - sin * flat;
  camera.eye[1] = pivot[1] + Math.sin(pitch) * camera.back + 1.2;
  camera.eye[2] = pivot[2] - cos * flat;
  // Never let the lens sink into a hill behind the walker.
  const behind = { x: walker.x - sin * flat, y: walker.y - cos * flat };
  camera.eye[1] = Math.max(camera.eye[1], groundAt(country, folds, behind.x, behind.y) + 2.4);
  // The nearer the crease, the higher the wall above it, and the further the look goes up.
  const close = folds.lift ? 1 - clamp((Math.abs((folds.lift.axis === 0 ? spot.x : spot.z) - folds.lift.near) - 60) / 330, 0, 1) : 0;
  const ahead = 60;
  camera.target[0] = camera.eye[0] + sin * ahead * Math.cos(pitch);
  camera.target[1] = camera.eye[1] - Math.sin(pitch) * ahead + ahead * (camera.photo ? camera.photo.tilt : 0.05 + (0.3 + 0.26 * close) * standing);
  camera.target[2] = camera.eye[2] + cos * ahead * Math.cos(pitch);
}

/** When a fold opens from the other side the whole picture slides; the camera slides with it, unseen. */
export function slideCamera(camera, by) {
  if (!camera.at) return;
  camera.at[0] += by.x;
  camera.at[2] += by.z;
}
