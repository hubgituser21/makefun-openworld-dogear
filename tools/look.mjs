// Takes quick looks while the game is being made: node tools/look.mjs <folder> name=query name=query ...
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openEdge } from './edge.mjs';

const [folder, ...looks] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const edge = await openEdge();
try {
  const card = await edge.card();
  console.log(card);
  if (!/NVIDIA GeForce GTX 1650 Ti/.test(card)) throw new Error('not on the NVIDIA card');
  for (const look of looks) {
    const cut = look.indexOf('=');
    const began = Date.now();
    const query = look.slice(cut + 1);
    await edge.visit(query.startsWith('shot=') ? `?${query}` : `?shot=1&${query}`);
    const picture = await edge.picture();
    writeFileSync(join(folder, `${look.slice(0, cut)}.jpg`), picture);
    console.log(look.slice(0, cut), `${picture.length} bytes`, `${Date.now() - began} ms`, edge.problems.join('\n'));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  edge.close();
}
