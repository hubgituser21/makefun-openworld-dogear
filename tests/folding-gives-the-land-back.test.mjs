// Folds the country in many ways and checks the promises: opening gives back exactly the same land, no
// step ever ends inside a tucked strip or under the ground, and the walker is never stuck.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankFoldedPoint, foldTheLand, slideShut } from '../game/fold/fold-the-map-fold-the-land.js';
import { whyNotFold } from '../game/fold/never-fold-where-you-stand.js';
import { closeFold, letDown, moveFold, openMap, raise, reopen } from '../game/fold/raise-hold-close.js';
import { foldedDistance } from '../game/fold/walk-across-the-crease.js';
import { DEEP, WIDE } from '../game/land/3-km-by-2-km.js';
import { depthAt, groundAt, printTheCountry } from '../game/land/print-the-country.js';
import { seededRandom } from '../game/land/seeded-noise.js';
import { sortSolids } from '../game/feel/walls-and-trunks-are-solid.js';
import { WADE, createWalker, walk } from '../game/feel/steps-with-weight.js';

const country = printTheCountry();
const solids = sortSolids(country);
const STEP = 1 / 60;
const settle = (folds) => {
  for (let i = 0; i < 600 && folds.lift; i += 1) {
    moveFold(folds, STEP);
    if (folds.lift?.doing === 'hold') return;
  }
};
const wholeCountry = (folds) => {
  const out = blankFoldedPoint();
  const seen = [];
  for (let y = 5; y < DEEP; y += 37) {
    for (let x = 5; x < WIDE; x += 37) {
      foldTheLand(folds, x, y, groundAt(country, folds, x, y), out);
      seen.push(out.x, out.y, out.z, out.shown ? 1 : 0);
    }
  }
  return seen;
};
const randomStrip = (chance) => {
  const axis = chance() < 0.5 ? 0 : 1;
  const most = (axis === 0 ? WIDE : DEEP) / 50 - 2;
  const a = 1 + Math.floor(chance() * (most - 2));
  return { axis, a: a * 50, b: Math.min(most + 1, a + 1 + Math.floor(chance() * 16)) * 50 };
};

test('folding and opening gives back exactly the same land', () => {
  const chance = seededRandom(7);
  const flat = wholeCountry(openMap());
  for (let round = 0; round < 30; round += 1) {
    const folds = openMap();
    const walker = { x: 100 + chance() * 2800, y: 100 + chance() * 1800 };
    for (let n = 0; n < 3; n += 1) {
      const strip = randomStrip(chance);
      if (whyNotFold(folds, strip, walker, 3)) continue;
      raise(folds, strip, walker);
      settle(folds);
      if (chance() < 0.25) letDown(folds);
      else closeFold(folds);
      settle(folds);
    }
    for (let n = 0; n < 3 && folds.shut.length > 0; n += 1) {
      reopen(folds, Math.floor(chance() * folds.shut.length), walker);
      settle(folds);
    }
    assert.equal(folds.lift, null);
    assert.equal(folds.shut.length, 0);
    assert.deepEqual(wholeCountry(folds), flat);
  }
});

test('a shut fold brings both edges together and hides only the strip', () => {
  const folds = openMap();
  raise(folds, { axis: 1, a: 500, b: 900 }, { x: 1500, y: 1300 });
  settle(folds);
  closeFold(folds);
  settle(folds);
  assert.equal(folds.shut.length, 1);
  assert.equal(foldedDistance(folds, { x: 1500, y: 500 }, { x: 1500, y: 900 }), 0);
  assert.ok(Number.isNaN(slideShut(folds, 1, 700)));
  assert.ok(Math.abs(groundAt(country, folds, 1500, 500) - groundAt(country, folds, 1500, 900)) < 4, 'the two edges are level');
});

test('the strip under the walker is refused', () => {
  const folds = openMap();
  assert.equal(whyNotFold(folds, { axis: 0, a: 1000, b: 1400 }, { x: 1200, y: 900 }, 3), 'YOU ARE STANDING ON IT');
  assert.equal(whyNotFold(folds, { axis: 0, a: 1000, b: 1400 }, { x: 1410, y: 900 }, 3), 'YOU ARE STANDING ON IT');
  assert.equal(whyNotFold(folds, { axis: 0, a: 1000, b: 1400 }, { x: 1500, y: 900 }, 0), 'NO CLIP LEFT');
});

test('wandering at random over folds never falls through, drowns or sticks', () => {
  const chance = seededRandom(99);
  let stuck = 0;
  for (let trip = 0; trip < 14; trip += 1) {
    const folds = openMap();
    const walker = createWalker(300 + chance() * 2400, 300 + chance() * 1400);
    if (depthAt(country, walker.x, walker.y) > 0) continue;
    walker.height = groundAt(country, folds, walker.x, walker.y);
    let wish = { x: 1, z: 0 };
    let still = 0;
    for (let i = 0; i < 60 * 60; i += 1) {
      if (i % 90 === 0) {
        const a = chance() * Math.PI * 2;
        wish = { x: Math.sin(a), z: Math.cos(a) };
        still = 0;
      }
      if (i % 300 === 0) {
        if (folds.shut.length > 1 && !folds.lift) reopen(folds, 0, walker);
        else {
          const strip = randomStrip(chance);
          if (!whyNotFold(folds, strip, walker, 3)) raise(folds, strip, walker);
        }
      }
      if (i % 300 === 150) closeFold(folds);
      moveFold(folds, STEP);
      still += walk(walker, wish, chance() < 0.5, STEP, { country, folds, solids });
      assert.ok(Number.isFinite(walker.x + walker.y + walker.height), 'the walker is somewhere');
      assert.ok(!Number.isNaN(slideShut(folds, 0, walker.x)) && !Number.isNaN(slideShut(folds, 1, walker.y)), 'never inside a tucked strip');
      assert.ok(walker.height > groundAt(country, folds, walker.x, walker.y) - 1, 'never under the ground');
      assert.ok(depthAt(country, walker.x, walker.y) <= WADE + 0.8, 'never in deep water');
      if (i % 90 === 89 && still < 1) stuck += 1;
    }
  }
  assert.ok(stuck < 40, `${stuck} short stops against water, walls or the sheet's edge`);
});
