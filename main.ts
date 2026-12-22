// Citrus Circuit GP — entry program (Node 22).
// Copies game/ and screenshots/ beside this file into /output and writes
// /output/dossier.json via the kit's buildDossier, so the grader receives
// the playable static game plus its screenshots as one dossier.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.OUTPUT_DIR || '/output';   // grader output mount

mkdirSync(join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror this competition's limits: at most 4 screenshots, each at
// most 256 KiB, dossier text within the kit ceiling.
const caps = {
  text_max_bytes: 1572864,
  screenshots: { max: 4, max_bytes: 262144 },
};
const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Citrus Circuit GP ready: dossier ${dossier.length} bytes -> ${join(out, 'dossier.json')}`);
