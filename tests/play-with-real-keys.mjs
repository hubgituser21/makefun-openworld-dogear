// Plays the real game, not the picture mode: real key and mouse events, real time, frame by frame.
// Run: node tests/play-with-real-keys.mjs [folder for pictures]
import { writeFileSync } from 'node:fs';
import { openEdge } from '../tools/edge.mjs';

const folder = process.argv[2];
const edge = await openEdge();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (type, code, letter = code.replace('Key', '').toLowerCase()) => edge.send('Input.dispatchKeyEvent', { type, code, key: letter });
const tap = async (code) => { await key('keyDown', code); await wait(60); await key('keyUp', code); };
const mouse = (type, x, y, more = {}) => edge.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more });
const now = () => edge.run(`(() => { const { walker, dog, folds, hour, plan, stamps, found, ride, target } = dogear.journey; return { x: Math.round(walker.x), y: Math.round(walker.y), speed: +walker.speed.toFixed(1), riding: walker.riding, dog: Math.round(Math.hypot(dog.x - walker.x, dog.y - walker.y)), lift: folds.lift?.doing ?? null, shut: folds.shut.length, to: target?.id, walk: Math.round(plan?.walk?.metres ?? -1), measured: Math.round(ride.metres), stamps: stamps.size, found: found.size, hour: +hour.toFixed(2) }; })()`);
const say = async (what) => console.log(what.padEnd(26), JSON.stringify(await now()));
const picture = async (name) => folder && writeFileSync(`${folder}/${name}.jpg`, await edge.picture());
const must = (yes, what) => { if (!yes) throw new Error(`not so: ${what}`); };
try {
  await edge.visit('');
  await edge.run(`(() => { const t = globalThis.beats = []; let last = performance.now(); const f = (n) => { t.push(n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
  await wait(2600);
  await picture('play-title');
  await mouse('mousePressed', 640, 700); await mouse('mouseReleased', 640, 700);
  await wait(400);
  await say('clicked to set out');
  await key('keyDown', 'KeyW'); await wait(1500);
  await key('keyDown', 'ShiftLeft', 'Shift'); await wait(2000); await say('walked, then ran');
  must((await now()).speed > 14, 'running is quicker than walking');
  await key('keyUp', 'ShiftLeft', 'Shift'); await key('keyUp', 'KeyW'); await wait(600);
  must((await now()).speed < 0.5, 'letting go stops the walker');
  await tap('KeyM'); await wait(500); await say('M opened the map'); await picture('play-map');
  const hour = (await now()).hour;
  await wait(400);
  must((await now()).hour === hour, 'time waits while the map is read');
  await tap('Digit2'); await wait(200); await tap('KeyF'); await wait(2500); await say('route 2, F raised it'); await picture('play-raised');
  must((await now()).lift === 'hold', 'the land stands');
  await tap('KeyE'); await wait(2700); await say('E clipped it shut');
  must((await now()).shut === 1, 'the fold is shut');
  await tap('KeyG'); await key('keyDown', 'KeyW'); await wait(3500); await say('rode the wheel'); await picture('play-riding');
  must((await now()).measured > 20, 'the wheel measures');
  for (let i = 0; i < 12; i += 1) { await mouse('mouseMoved', 640 + i * 14, 400, { button: 'none' }); await wait(30); }
  await wait(1500); await key('keyUp', 'KeyW'); await tap('KeyG'); await say('and got off');
  await tap('KeyR'); await wait(4200); await say('R opened the fold');
  must((await now()).shut === 0, 'the fold is open again');
  const beats = await edge.run('beats.slice(20)');
  beats.sort((a, b) => a - b);
  const at = (share) => beats[Math.floor(beats.length * share)].toFixed(1);
  console.log(`frames ${beats.length}: median ${at(0.5)} ms, 95% ${at(0.95)} ms, 99% ${at(0.99)} ms, worst ${beats.at(-1).toFixed(1)} ms`);
  const cost = await edge.run(`(async () => { const { page, journey, layout } = dogear; const gl = page.gl; const dot = new Uint8Array(4); const spent = []; for (let i = 0; i < 40; i += 1) { const t = performance.now(); page.paint(journey); layout.refresh(0.02); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); spent.push(performance.now() - t); } spent.sort((a, b) => a - b); return spent[20]; })()`);
  console.log(`one whole picture, card included: ${cost.toFixed(1)} ms`);
  console.log(edge.problems.length ? `PROBLEMS\n${edge.problems.join('\n')}` : 'no errors in the console');
  if (beats.at(-1) > 250) throw new Error(`the game froze for ${Math.round(beats.at(-1))} ms`);
} catch (error) {
  console.error(error.message, edge.problems.join('\n'));
  process.exitCode = 1;
} finally {
  edge.close();
}
