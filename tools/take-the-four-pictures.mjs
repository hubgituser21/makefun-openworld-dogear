// Takes the four pictures of the entry straight from the game: node tools/take-the-four-pictures.mjs
// Each is one screenshot of the running page at 1280 x 800, saved as it comes from the browser.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { openEdge } from './edge.mjs';

const PICTURES = [
  ['01-half-the-country-stands-up.jpg', 'cover'],
  ['02-riding-up-a-river-that-stopped.jpg', 'ride'],
  ['03-walk-round-or-fold.jpg', 'map'],
  ['04-the-atlas-with-a-town-missing.jpg', 'end'],
];
const MOST_BYTES = 256 * 1024;
const folder = fileURLToPath(new URL('../screenshots', import.meta.url));

async function take([file, moment]) {
  const edge = await openEdge({ width: 1280, height: 800 });
  try {
    const card = await edge.card();
    if (!/NVIDIA GeForce GTX 1650 Ti/.test(card)) throw new Error(`not on the NVIDIA card but on ${card}`);
    await edge.visit(`?shot=${moment}`);
    if (edge.problems.length) throw new Error(edge.problems.join('\n'));
    let quality = 90;
    let picture = await edge.picture(quality);
    while (picture.length > MOST_BYTES) picture = await edge.picture((quality -= 3));
    writeFileSync(join(folder, file), picture);
    console.log(file, `${picture.length} bytes at quality ${quality}`);
  } finally {
    edge.close();
  }
}

mkdirSync(folder, { recursive: true });
await Promise.all(PICTURES.map(take));
