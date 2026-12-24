// Water, boats, gravity, wind, shade, neighbours, herds, roads, paper and secrets: fold the land and check that
// each of them really does something else than before, and goes back when the fold is opened.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heapBeside } from '../game/fold/loose-things-roll-to-the-crease.js';
import { isDryBeside } from '../game/fold/rivers-stop-in-a-fold.js';
import { isInShade, windAt } from '../game/fold/standing-land-stops-wind.js';
import { foldedDistance } from '../game/fold/walk-across-the-crease.js';
import { tearUnder } from '../game/fold/third-fold-tears-paper.js';
import { findTheWay } from '../game/find/route-over-folded-land.js';
import { crossingAt } from '../game/find/stepping-stones-cross-for-good.js';
import { placeById } from '../game/land/24-landmarks-9-towns.js';
import { depthAt, printTheCountry } from '../game/land/print-the-country.js';
import { RIVERS } from '../game/land/rivers-run-to-the-sea.js';
import { isTuckedAway } from '../game/fold/what-the-fold-hides.js';
import { clipTheFold, openFold, passTime, pinchTheMap, setOut } from '../game/play/three-day-survey.js';

const country = printTheCountry();
const wait = (journey, seconds) => { for (let i = 0; i < seconds * 60; i += 1) passTime(journey, 1 / 60); };
const at = (id, dx = 0, dy = 60) => {
  const journey = setOut(country);
  journey.clips = 3;
  const mark = placeById(id);
  Object.assign(journey.walker, { x: mark.x + dx, y: mark.y + dy });
  return [journey, mark];
};
const hold = (journey, axis, a, b) => {
  assert.ok(pinchTheMap(journey, { axis, a, b }), journey.word);
  wait(journey, 2.2);
};
const shut = (journey, axis, a, b) => {
  hold(journey, axis, a, b);
  assert.ok(clipTheFold(journey));
  wait(journey, 2.6);
};
const open = (journey) => { openFold(journey); wait(journey, 4.2); };

test('water: a tucked river runs dry below the fold and comes back', () => {
  const [journey, mill] = at('bucketmill');
  const bed = RIVERS[0].line.filter((p) => Math.hypot(p.x - mill.x, p.y - mill.y) < 120 && p.level > 5)[0];
  assert.ok(depthAt(country, bed.x, bed.y, journey.water) > 1.9, 'too deep to wade');
  shut(journey, 1, 1300, 1400);
  wait(journey, 2);
  assert.ok(isDryBeside(journey.water, 0, mill));
  assert.equal(depthAt(country, bed.x, bed.y, journey.water), 0, 'the bed can be walked');
  open(journey);
  wait(journey, 8);
  assert.ok(!isDryBeside(journey.water, 0, mill));
  assert.ok(depthAt(country, bed.x, bed.y, journey.water) > 1.9);
});

test('boats: they queue above a stopped river, lie down below it, and float again', () => {
  const [journey] = at('ferrybell');
  wait(journey, 5);
  shut(journey, 1, 1050, 1100);
  wait(journey, 6);
  const mine = journey.boats.filter((boat) => boat.river === 1);
  const { block } = journey.water[1];
  const below = mine.filter((boat) => boat.run > block && RIVERS[1].line.find((p) => p.run >= boat.run).level > 5);
  assert.ok(below.length > 0 && below.every((boat) => boat.aground === 1), 'all aground below the fold');
  assert.ok(mine.filter((boat) => boat.run < block).every((boat) => boat.aground === 0), 'all afloat above it');
  assert.ok(journey.diary.some((entry) => entry.kind === 'dry' && entry.big === `3 RIVERS STOP: ${journey.boats.filter((boat) => boat.aground === 1).length} BOATS AGROUND`), journey.diary.map((entry) => entry.big).join(' | '));
  const lay = below[0].run;
  wait(journey, 5);
  assert.equal(below[0].run, lay, 'a boat on a dry bed goes nowhere');
  open(journey);
  wait(journey, 12);
  assert.ok(below.every((boat) => boat.aground === 0));
  assert.notEqual(below[0].run, lay);
});

test('stepping stones: found on a dry bed, they cross the river for good and save what they say', () => {
  const journey = setOut(country);
  journey.clips = 3;
  const stones = journey.secrets.find((s) => s.id === 'sunken8');
  const [spot] = stones.spots;
  const [near, far] = [-46, 46].map((t) => crossingAt(stones).over(t));
  const over = () => findTheWay(journey.chart, country, { folds: { shut: [], lift: null }, water: null, tears: [] }, near, far).metres;
  const round = over();
  assert.ok(depthAt(country, spot.x, spot.y, journey.water) > 1.9, 'too deep to wade');
  Object.assign(journey.walker, near);
  shut(journey, 1, 1050, 1100);
  assert.ok(!journey.found.has(stones.id));
  Object.assign(journey.walker, { x: spot.x, y: spot.y });
  wait(journey, 4);
  assert.ok(journey.found.has(stones.id));
  open(journey);
  wait(journey, 12);
  assert.equal(depthAt(country, spot.x, spot.y, journey.water), 0, 'dry feet, though the river is back');
  assert.ok(Math.abs(round - over() - stones.saves) <= 10, `said ${stones.saves}, saves ${round - over()}`);
  assert.ok(depthAt(country, spot.x, spot.y, setOut(country).water) > 1.9, 'a new survey starts without them');
});

test('gravity: loose things roll down standing land and home again when it lies flat', () => {
  const [journey, skep] = at('skep');
  const homes = journey.loose.map((thing) => [thing.x, thing.y]);
  assert.equal(heapBeside(journey.loose, journey.folds, skep, 210, 'apple'), 0);
  hold(journey, 0, 1200, 1250);
  wait(journey, 6);
  assert.ok(heapBeside(journey.loose, journey.folds, skep, 210, 'apple') >= 5);
  pinchTheMap(journey);
  wait(journey, 14);
  assert.deepEqual(journey.loose.map((thing) => [thing.x, thing.y]), homes);
});

test('wind and sun: standing land makes a lee and a shade, a shut crease makes a draught', () => {
  const [journey, mill] = at('quillmill');
  const open_ = windAt(journey, mill);
  hold(journey, 0, 1100, 1150);
  assert.ok(windAt(journey, mill) < open_ * 0.45, 'the lee is still');
  pinchTheMap(journey);
  wait(journey, 2);
  assert.ok(!isInShade(journey, mill));
  hold(journey, 0, 1300, 1350);
  assert.ok(isInShade(journey, mill), 'morning shade from the east');
  clipTheFold(journey);
  wait(journey, 3);
  assert.ok(windAt(journey, mill) > open_ + 0.15, 'the crease blows');
});

test('neighbours and herds: whoever is in the fold cannot be reached, and says so', () => {
  const [journey] = at('gnomon');
  const blotting = placeById('blotting');
  shut(journey, 0, 1900, 2350);
  assert.ok(isTuckedAway(journey.folds, blotting.x, blotting.y));
  const hidden = journey.residents.filter((one) => one.doing === 'hidden');
  assert.ok(hidden.length > 0);
  assert.equal(foldedDistance(journey.folds, journey.walker, hidden[0]), Infinity);
  assert.ok(journey.diary.some((entry) => entry.kind === 'word'));
  const goats = journey.herds[2];
  Object.assign(journey.walker, { x: 1500, y: 1000 });
  open(journey);
  shut(journey, 0, 2300, 2500);
  assert.ok(goats.animals.some((one) => !one.shown), 'part of the herd is away');
  open(journey);
  wait(journey, 1);
  assert.ok(goats.animals.every((one) => one.shown));
});

test('roads: the quickest way is another way once the country is folded', () => {
  const [journey] = at('gnomon');
  const way = () => findTheWay(journey.chart, country, { folds: journey.folds, water: journey.water, tears: journey.tears }, placeById('halfpenny'), placeById('oldcrane'));
  const before = way().metres;
  shut(journey, 0, 1850, 2150);
  assert.ok(way().metres < before - 120);
});

test('paper: the third fold of one line tears a gorge that stays, and tape bridges it', () => {
  const [journey] = at('gnomon');
  for (let n = 0; n < 3; n += 1) {
    assert.equal(journey.tears.length, 0);
    shut(journey, 0, 1800, 1850);
    open(journey);
  }
  assert.equal(journey.tears.length, 2);
  const [tear] = journey.tears;
  const middle = (tear.from + tear.to) / 2;
  assert.ok(tearUnder(journey.tears, tear.at, middle));
  tear.tapes.push(middle);
  assert.equal(tearUnder(journey.tears, tear.at, middle), null);
});

test('secrets: a half sign is finished only by the right fold, and says what it saves', () => {
  const journey = setOut(country);
  journey.clips = 3;
  const sign = journey.secrets.find((s) => s.kind === 'sign' && s.b - s.a <= 500);
  const [p] = sign.spots;
  Object.assign(journey.walker, sign.axis === 0 ? { x: sign.a - 60, y: p.y } : { x: p.x, y: sign.a - 60 });
  shut(journey, sign.axis, sign.a, sign.b);
  assert.ok(journey.found.has(sign.id));
  assert.ok(sign.saves >= sign.b - sign.a - 10, `saves ${sign.saves}`);
  assert.ok(journey.diary.some((entry) => entry.kind === 'secret' && entry.big.endsWith(`/64: SAVES ${sign.saves} M`)));
});
