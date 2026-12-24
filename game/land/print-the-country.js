// Prints the whole country once, in order: hills and rivers, then roads, then everything that grows, and
// answers the questions walkers ask about the ground.
import { isDry } from '../fold/rivers-stop-in-a-fold.js';
import { seamRise } from '../fold/seams-meet-at-the-crease.js';
import { footHeight, printHills, slopeAt, smoothHeight } from './hills-of-stacked-paper.js';
import { CELL, COLUMNS, ROWS, SEA, clamp } from './3-km-by-2-km.js';
import { layRoads } from './roads-between-towns.js';
import { cutRoadsIn } from './roads-cut-into-the-hills.js';
import { REGIONS, regionIndexAt } from './six-regions.js';
import { plantTheLand, roadFinder } from './where-things-grow.js';

const DECK = { half: 6.5, long: 25, above: 3.4 };

export function printTheCountry() {
  const { heights, rivers } = printHills();
  const { roads, bridges } = layRoads(heights);
  cutRoadsIn(heights, rivers, roads);
  const growing = plantTheLand(heights, roads);
  const country = { heights, rivers, roads, bridges, growing, roadAway: roadFinder(roads) };
  // What feet, paws and wheels ask of it, wherever they are.
  country.groundAt = (folds, x, y) => groundAt(country, folds, x, y);
  country.depthAt = (x, y, beds) => depthAt(country, x, y, beds);
  country.footingAt = (x, y) => footingAt(country, x, y);
  country.slopeAt = (x, y, out) => slopeAt(heights, x, y, out);
  return country;
}

/** The bridge or row of stepping stones under a map point, if there is one. */
export function bridgeAt(country, x, y) {
  for (const bridge of country.bridges) {
    const [dx, dy] = [x - bridge.x, y - bridge.y];
    const [c, s] = [Math.cos(bridge.yaw), Math.sin(bridge.yaw)];
    if (Math.abs(dx * c + dy * s) < DECK.long && Math.abs(-dx * s + dy * c) < DECK.half) return bridge;
  }
  return null;
}

/** Where feet stand at a map point, seams and bridges included. */
export function groundAt(country, folds, x, y) {
  const ground = footHeight(country.heights, x, y);
  const bridge = bridgeAt(country, x, y);
  return Math.max(ground, bridge ? bridge.level + (bridge.above ?? DECK.above) : -Infinity) + seamRise(folds, country.heights, x, y);
}

/** How deep the water is at a map point: 0 on land and on bridges. `beds` says which reaches are dry. */
export function depthAt(country, x, y, beds = null) {
  if (bridgeAt(country, x, y)) return 0;
  const k = Math.round(clamp(y / CELL, 0, ROWS)) * (COLUMNS + 1) + Math.round(clamp(x / CELL, 0, COLUMNS));
  const { away, river, run, level } = country.rivers;
  let water = SEA;
  if (away[k] < 24 && level[k] > SEA + 0.4) water = isDry(beds, river[k], run[k]) ? -Infinity : level[k];
  return Math.max(0, water - smoothHeight(country.heights, x, y));
}

/** What the ground is like to walk on. */
export function footingAt(country, x, y) {
  const bridge = bridgeAt(country, x, y);
  if (bridge) return bridge.stones ? 'rock' : 'planks';
  if (country.roadAway(x, y) < 5 || country.measuredAway?.(x, y) < 5) return 'road';
  return REGIONS[regionIndexAt(x, y)].footing;
}
