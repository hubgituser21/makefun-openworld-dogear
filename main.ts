// Hands DOGEAR in: copies game/ and screenshots/ to the output folder and writes dossier.json beside them
// with the vendored make.fun library. Nothing here depends on the clock or the machine, so two runs give
// the same bytes. To try it outside the grader:  MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The grader's own limits, so that an entry it would refuse is refused here first. */
const LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  rmSync(join(out, folder), { recursive: true, force: true });
  cpSync(join(here, folder), join(out, folder), { recursive: true });
}
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, LIMITS));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`no dossier written: ${error.message}`);
  process.exitCode = 1;
}
