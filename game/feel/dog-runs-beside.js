// Dogear the dog keeps company: he runs a little ahead when you hurry, sits when you stop, and hangs back
// from a crease that is about to go.
import { groundAt } from '../land/print-the-country.js';
import { keepOnSheet } from '../land/map-sheet.js';
import { stepAcross, foldedDistance } from '../fold/walk-across-the-crease.js';
import { slideShut } from '../fold/fold-the-map-fold-the-land.js';
import { restOnGround } from './steps-with-weight.js';

export function createDog(walker) {
  return { x: walker.x + 5, y: walker.y - 3, vx: 0, vz: 0, yaw: Math.PI, stride: 0, height: 0, climb: 0, speed: 0, sitting: 0, side: 1, ear: 0 };
}

export function runBeside(dog, walker, dt, country, folds) {
  // Near a crease with one fold left in it he will not go first.
  // Beside the tall wheel he runs out in front, on the open side, where he can be seen and not run over.
  const ahead = dog.afraid ? -5 : 2.5 + walker.speed * (walker.riding ? 0.56 : 0.34);
  const aside = walker.riding ? -9 : 5.4 * dog.side;
  const [sin, cos] = [Math.sin(walker.yaw), Math.cos(walker.yaw)];
  const spot = stepAcross(folds, { x: walker.x, y: walker.y }, sin * ahead + cos * aside, cos * ahead - sin * aside);
  if (foldedDistance(folds, dog, walker) > 130) {
    dog.x = spot.x;
    dog.y = spot.y;
  }
  const [dx, dz] = [slideShut(folds, 0, spot.x) - slideShut(folds, 0, dog.x) || 0, slideShut(folds, 1, spot.y) - slideShut(folds, 1, dog.y) || 0];
  const far = Math.hypot(dx, dz);
  const wish = far < 1.4 && walker.speed < 1 ? 0 : Math.min(Math.max(32, walker.speed * 1.25 + 6), far * 3.2);
  const pull = Math.min(1, 7 * dt);
  dog.vx += ((far > 0.01 ? (dx / far) * wish : 0) - dog.vx) * pull;
  dog.vz += ((far > 0.01 ? (dz / far) * wish : 0) - dog.vz) * pull;
  keepOnSheet(stepAcross(folds, dog, dog.vx * dt, dog.vz * dt));
  dog.speed = Math.hypot(dog.vx, dog.vz);
  dog.stride = (dog.stride + (dog.speed * dt) / 5.2) % 1;
  const facing = dog.speed > 1 ? Math.atan2(dog.vx, dog.vz) : walker.yaw;
  dog.yaw += Math.atan2(Math.sin(facing - dog.yaw), Math.cos(facing - dog.yaw)) * Math.min(1, 8 * dt);
  dog.sitting += ((dog.speed < 0.8 ? 1 : 0) - dog.sitting) * Math.min(1, 5 * dt);
  restOnGround(dog, dt, groundAt(country, folds, dog.x, dog.y));
}
