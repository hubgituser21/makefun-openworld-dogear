// Uses the big map the way a hand would: drags folds, clicks a landmark, clicks a route, folds it.
// The map tells no positions, so the test first learns its scale from two drags of its own.
// Run: node tests/plan-on-the-big-map.mjs
import assert from 'node:assert/strict';
import { openEdge } from '../tools/edge.mjs';

const edge = await openEdge();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const mouse = (type, x, y) => edge.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const drag = async (x0, y0, x1, y1) => {
  await mouse('mousePressed', x0, y0);
  for (let i = 1; i <= 6; i += 1) await mouse('mouseMoved', x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6);
  await wait(80);
  await mouse('mouseReleased', x1, y1);
  await wait(120);
};
const click = async (x, y) => { await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); await wait(150); };
const tap = async (code) => { await edge.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: 'x' }); await wait(60); await edge.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: 'x' }); await wait(200); };
const journey = (what) => edge.run(`(() => { const j = dogear.journey; return ${what}; })()`);
try {
  await edge.visit('?play=1');
  await wait(1500);
  await tap('KeyM');
  assert.ok(await edge.run('dogear.layout.bigMap.isOpen()'), 'M spreads the map out');
  await tap('Digit1');
  await drag(520, 300, 760, 300);
  const wide = await journey('j.planned');
  assert.equal(wide?.axis, 0, 'a drag across makes a fold from west to east');
  await tap('Digit1');
  await drag(120, 180, 120, 420);
  const deep = await journey('j.planned');
  assert.equal(deep?.axis, 1, 'a drag down makes a fold from north to south');
  await tap('Digit1');
  const scale = (wide.b - wide.a + deep.b - deep.a) / 480;
  const [left, top] = [(520 - wide.a / scale + 760 - wide.b / scale) / 2, (180 - deep.a / scale + 420 - deep.b / scale) / 2];
  assert.ok(Math.abs((wide.b - wide.a) / 240 - scale) < 0.25, 'and the map is as wide as it is deep');
  const goal = await edge.run(`import('./land/24-landmarks-9-towns.js').then((m) => { const { x, y } = m.placeById('oldcrane'); return { x, y }; })`);
  await click(left + goal.x / scale, top + goal.y / scale);
  assert.equal(await journey('j.target.id'), 'oldcrane', 'a click on a landmark makes for it');
  const row = await edge.run(`(() => { const r = document.querySelectorAll('#routes .way')[1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await click(row.x, row.y);
  const strip = await journey('j.planned');
  assert.ok(strip, 'a click on a route plans its fold');
  await tap('KeyF');
  await wait(2300);
  const lift = await journey('({ a: j.folds.lift?.a, b: j.folds.lift?.b, doing: j.folds.lift?.doing })');
  assert.deepEqual(lift, { a: strip.a, b: strip.b, doing: 'hold' }, 'and F stands exactly that strip up');
  assert.deepEqual(edge.problems, []);
  console.log('the big map can be planned on by hand');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  edge.close();
}
