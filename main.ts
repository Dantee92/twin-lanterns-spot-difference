// Twin Lanterns V2 — entry packager (v2.3, Seasons/Soundtrack update).
// Stages a clean copy of the static game (24 scenes, 197 forgeries,
// 11 forgery kinds, 4 modes, 12 badges, 37 Lantern Ledger achievements,
// Hunter's Almanac charts, 11-step Lantern Guide tutorial, four
// seasonal festivals with a 40-lantern collection, adaptive per-world
// procedural soundtrack) and its four
// screenshots into the
// output directory, then writes dossier.json with the kit's vendored
// builder so the grader sees exactly what was packaged here. The game is
// fully static: zero network calls, zero image/audio assets.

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
// v2.2 feature note: achievements.js / stats.js / tutorial.js ship inside
// game/src and are staged with the rest of the static game above.
console.log(`Twin Lanterns V2 packaged into ${outDir} (${shotCount} screenshots, dossier ${dossier.length} bytes)`);
