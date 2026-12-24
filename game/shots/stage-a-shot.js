// Sets a journey up for a picture. Four moments have names; for anything else, say where and how: walk somewhere, face a way, raise a fold with the game's own hands and
// let the same simulation run until the moment asked for.
import { raise, closeFold } from '../fold/raise-hold-close.js';
import { handInTheAtlas } from '../play/endings-from-what-stays-folded.js';
import { groundAt } from '../land/print-the-country.js';
import { placeById } from '../land/24-landmarks-9-towns.js';
import { MOMENTS, stageMoment } from './four-moments-of-one-survey.js';
import { mountOrDismount, passTime } from '../play/three-day-survey.js';
import { planAtOnce } from '../find/keep-the-route-fresh.js';

const STEP = 1 / 60;

export function stageShot(journey, query, layout) {
  if (MOMENTS[query.get('shot')]) {
    stageMoment(query.get('shot'), journey, layout, query);
    return;
  }
  const number = (name, fallback) => (query.has(name) ? Number(query.get(name)) : fallback);
  const { walker, dog, camera, folds, country } = journey;
  walker.x = number('x', walker.x);
  walker.y = number('y', walker.y);
  walker.yaw = number('face', Math.PI);
  walker.height = groundAt(country, folds, walker.x, walker.y);
  dog.x = walker.x - 6;
  dog.y = walker.y - 4;
  dog.height = groundAt(country, folds, dog.x, dog.y);
  camera.yaw = number('yaw', Math.PI);
  camera.pitch = number('pitch', 0.2);
  journey.hour = number('hour', 7.6);
  for (let i = 0; i < 60; i += 1) passTime(journey, STEP);
  if (query.has('a')) {
    raise(folds, { axis: number('axis', 1), a: number('a', 700), b: number('b', 1100) }, walker);
    const hold = number('hold', 3);
    for (let i = 0; i < hold / STEP; i += 1) passTime(journey, STEP);
    if (query.has('close')) {
      closeFold(folds);
      for (let i = 0; i < number('close', 1) / STEP; i += 1) passTime(journey, STEP);
    }
  }
  if (query.has('back')) camera.photo = { back: number('back', 30), lens: number('lens', 1), tilt: number('tilt', 0), up: number('up', 0), side: number('side', 0) };
  const go = number('go', 0);
  if (camera.photo) passTime(journey, STEP);
  if (query.has('ride')) mountOrDismount(journey);
  for (let i = 0; i < go / STEP; i += 1) passTime(journey, STEP, { wish: { x: Math.sin(walker.yaw), z: Math.cos(walker.yaw) }, running: true });
  if (query.has('tear')) journey.tears.push({ axis: 0, at: number('tear', 1450), from: walker.y - 230, to: walker.y + 200, tapes: [walker.y - 60] });
  journey.chosen = query.has('to') ? placeById(query.get('to')) : null;
  passTime(journey, STEP);
  planAtOnce(journey);
  if (query.has('map')) layout.bigMap.open(journey);
  if (query.has('map') && query.has('pick')) layout.bigMap.choose(number('pick', 1));
  if (query.has('end')) handInTheAtlas(journey);
  if (query.has('cover')) layout.cover();
}
