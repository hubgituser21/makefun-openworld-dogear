// Paper boats drift down the three rivers all day. Stop a river with a fold and they queue above the
// crease; below it the water leaves and each boat lies down on its side, until the fold opens again.
import { layerHeight } from '../land/hills-of-stacked-paper.js';
import { SEA, clamp, ease, mix } from '../land/3-km-by-2-km.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';
import { tell } from '../play/news-of-the-moment.js';
import { isDry } from './rivers-stop-in-a-fold.js';
import { isTuckedAway } from './what-the-fold-hides.js';

const ON_EACH_RIVER = 5;
const DRIFT = 6.5;
const BOAT_LONG = 30;
const BOAT_SIZE = 1.35;
const FIRST = 170;
const COATS = ['coral', 'marigold', 'teal', 'coral', 'navy'];
/** Seconds between the river stopping and the count of the boats it left behind. */
const COUNT_AFTER = 4;

export function launchBoats() {
  return RIVERS.flatMap((river, id) => COATS.map((coat, n) => ({
    river: id, run: FIRST + ((n + 0.4) / ON_EACH_RIVER) * (river.length - FIRST - 60), coat, aground: 0, size: 1, x: 0, y: 0, z: 0, yaw: 0, late: n * 1.7 + id,
  })));
}

/** The point of a river `run` metres from its spring, and which way the water goes there. */
function onRiver(river, run) {
  let i = clamp(Math.floor((run / river.length) * river.line.length), 1, river.line.length - 1);
  while (i > 1 && river.line[i - 1].run > run) i -= 1;
  while (i < river.line.length - 1 && river.line[i].run < run) i += 1;
  const [p, q] = [river.line[i - 1], river.line[i]];
  const t = clamp((run - p.run) / (q.run - p.run || 1), 0, 1);
  return { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), level: mix(p.level, q.level, t), yaw: Math.atan2(q.x - p.x, q.y - p.y) };
}

/** How far a boat may still go before the crease, the boat in front of it or the end of the water. */
function roomAhead(boat, boats, water) {
  const { block } = water[boat.river];
  let room = boat.run < block ? block - BOAT_LONG * 0.7 - boat.run : Infinity;
  for (const other of boats) if (other !== boat && other.river === boat.river && other.run > boat.run) room = Math.min(room, other.run - boat.run - BOAT_LONG);
  return isDry(water, boat.river, boat.run + BOAT_LONG * 0.7) ? 0 : room;
}

/** A while after a fold has stopped one river or more, count what it left lying on their beds. */
function countTheStranded({ boats, water, folds, ...journey }, dt) {
  const stopped = RIVERS.filter((_, id) => {
    const bed = water[id];
    const before = bed.stoppedFor ?? 0;
    bed.stoppedFor = bed.block === Infinity ? 0 : before + dt;
    return before < COUNT_AFTER && bed.stoppedFor >= COUNT_AFTER;
  });
  const count = boats.filter((boat) => stopped.includes(RIVERS[boat.river]) && boat.aground > 0 && !isTuckedAway(folds, boat.x, boat.y)).length;
  if (count === 0) return;
  const which = stopped.length > 1 ? `${stopped.length} RIVERS STOP` : `${stopped[0].name.toUpperCase()} STOPS`;
  tell(journey, 'dry', `${which}: ${count} BOAT${count > 1 ? 'S' : ''} AGROUND`, 'A DRY BED IS A ROAD UNTIL THE FOLD OPENS');
}

export function letBoatsDrift(journey, dt) {
  const { boats, water, country, time } = journey;
  for (const boat of boats) {
    const river = RIVERS[boat.river];
    const here = onRiver(river, boat.run);
    const dry = here.level > SEA + 0.4 && isDry(water, boat.river, boat.run);
    boat.aground = clamp(boat.aground + (dry ? dt : -dt) / 1.3, 0, 1);
    if (!dry && boat.aground === 0) boat.run += Math.min(DRIFT * dt, Math.max(0, roomAhead(boat, boats, water)));
    if (boat.run > river.length - 40) boat.run = FIRST;
    // Under a bridge a paper boat ducks.
    const over = country.bridges.reduce((least, b) => (b.river === boat.river ? Math.min(least, Math.abs(b.run - boat.run)) : least), Infinity);
    const afloat = here.level + 0.25 * Math.sin(time * 1.3 + boat.late) - 6 * (1 - ease(9, 24, over));
    boat.x = here.x;
    boat.y = here.y;
    boat.z = mix(afloat, layerHeight(country.heights, here.x, here.y), boat.aground);
    boat.yaw = here.yaw + 0.16 * Math.sin(time * 0.5 + boat.late) * (1 - boat.aground) + 0.3 * Math.sin(boat.late) * boat.aground;
    boat.size = BOAT_SIZE * ease(FIRST, FIRST + 50, boat.run) * (1 - ease(river.length - 90, river.length - 45, boat.run));
  }
  journey.solids.lying = boats.filter((boat) => boat.aground === 1).map((boat) => ({ x: boat.x, y: boat.y, r: 6.5 }));
  countTheStranded(journey, dt);
}
