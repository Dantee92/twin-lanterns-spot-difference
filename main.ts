// Twin Lanterns — entry packager.
// Stages a clean copy of the static game and its four screenshots into the
// output directory, then writes dossier.json with the kit's vendored
// builder so the grader sees exactly what was packaged here.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Remove any stale staging from a previous run so renamed or deleted
// files can never leak into the dossier.
for (const part of ['game', 'screenshots', 'dossier.json']) {
  const target = join(outDir, part);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
mkdirSync(outDir, { recursive: true });

cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

const shotCount = readdirSync(join(outDir, 'screenshots')).length;
console.log(`Twin Lanterns packaged into ${outDir} (${shotCount} screenshots, dossier ${dossier.length} bytes)`);
