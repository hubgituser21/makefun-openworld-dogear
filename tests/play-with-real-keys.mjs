// Plays the real game, not the picture mode: real key and mouse events, real time, frame by frame.
// Run: node tests/play-with-real-keys.mjs
import { writeFileSync } from 'node:fs';
import { openEdge } from '../tools/edge.mjs';

const edge = await openEdge();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const key = (type, code, letter = code.replace('Key', '').toLowerCase()) => edge.send('Input.dispatchKeyEvent', { type, code, key: letter });
const tap = async (code) => { await key('keyDown', code); await wait(60); await key('keyUp', code); };
const now = () => edge.run(`(() => { const { walker, dog, folds, hour } = dogear.journey; return { x: Math.round(walker.x), y: Math.round(walker.y), speed: +walker.speed.toFixed(1), high: +walker.height.toFixed(1), dog: Math.round(Math.hypot(dog.x - walker.x, dog.y - walker.y)), lift: folds.lift?.doing ?? null, shut: folds.shut.length, hour: +hour.toFixed(2) }; })()`);
const say = async (what) => console.log(what.padEnd(26), JSON.stringify(await now()));
try {
  await edge.visit('');
  await edge.run(`(() => { const t = globalThis.beats = []; let last = performance.now(); const f = (n) => { t.push(n - last); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); })()`);
  await wait(500);
  await say('start');
  await key('keyDown', 'KeyW'); await wait(2500); await say('walked 2.5 s north');
  await key('keyDown', 'ShiftLeft', 'Shift'); await wait(2500); await say('ran 2.5 s');
  await key('keyUp', 'ShiftLeft', 'Shift'); await key('keyUp', 'KeyW'); await wait(700); await say('let go');
  await tap('KeyF'); await wait(2600); await say('F raised the land');
  if (process.argv[2]) writeFileSync(`${process.argv[2]}/play-raised.jpg`, await edge.picture());
  await tap('KeyE'); await wait(2700); await say('E clipped it shut');
  await key('keyDown', 'ShiftLeft', 'Shift'); await key('keyDown', 'KeyW'); await wait(9000); await say('ran on across the seam');
  if (process.argv[2]) writeFileSync(`${process.argv[2]}/play-across.jpg`, await edge.picture());
  await key('keyUp', 'KeyW'); await key('keyUp', 'ShiftLeft', 'Shift');
  await tap('KeyR'); await wait(4200); await say('R opened it again');
  const beats = await edge.run('beats.slice(20)');
  beats.sort((a, b) => a - b);
  const at = (share) => beats[Math.floor(beats.length * share)].toFixed(1);
  console.log(`frames ${beats.length}: median ${at(0.5)} ms, 95% ${at(0.95)} ms, 99% ${at(0.99)} ms, worst ${beats.at(-1).toFixed(1)} ms`);
  if (beats.at(-1) > 250) throw new Error(`the game froze for ${Math.round(beats.at(-1))} ms`);
  const cost = await edge.run(`(async () => { const { page, journey } = dogear; const gl = page.gl; const dot = new Uint8Array(4); const spent = []; for (let i = 0; i < 40; i += 1) { const t = performance.now(); page.paint(journey); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); spent.push(performance.now() - t); } spent.sort((a, b) => a - b); return spent[20]; })()`);
  console.log(`one whole picture, card included: ${cost.toFixed(1)} ms`);
  console.log(edge.problems.length ? `PROBLEMS\n${edge.problems.join('\n')}` : 'no errors in the console');
} catch (error) {
  console.error(error.message, edge.problems.join('\n'));
  process.exitCode = 1;
} finally {
  edge.close();
}
