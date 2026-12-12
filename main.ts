// TIDEGLASS — Depths of the Sunken Orrery: the make.fun hand-in program.
//
// The game itself is game/: plain static files (one index.html, one stylesheet and a tree of
// vanilla ES modules that draw everything on a canvas), no build step, no library, no network
// request. This program is what make.fun runs: it copies game/ and screenshots/ from beside
// itself into /output and writes /output/dossier.json with the kit's own buildDossier, which is
// the view the judge reads. Node 22+, standard library only.
//
//   node serve.ts                                   # play it at http://localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Two runs must write the same bytes, so this does nothing but copy and summarise: no clock, no
// randomness, no network.

import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The sealed scorer's own limits, restated so a local run fails here rather than at the gate. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy one directory of the repository into /output, creating it even when the source is empty. */
function handIn(name: string): void {
  const from = join(root, name);
  const to = join(outDir, name);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

/** Every file under `dir`, relative to it, in a stable order, with its size in bytes. */
function listFiles(dir: string, prefix = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) found.push(...listFiles(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push({ path: rel, bytes: statSync(join(dir, entry.name)).size });
  }
  return found;
}

/** One line per screenshot and a total for game/, so a local run shows what was handed in. */
function describe(): string {
  const shots = listFiles(join(outDir, 'screenshots'));
  const game = listFiles(join(outDir, 'game'));
  const bytes = game.reduce((sum, file) => sum + file.bytes, 0);
  const lines = [`game/: ${game.length} files, ${bytes} bytes`];
  for (const shot of shots) lines.push(`screenshots/${shot.path}: ${shot.bytes} bytes${shots[0] === shot ? ' (cover)' : ''}`);
  return lines.join('\n');
}

mkdirSync(outDir, { recursive: true });
handIn('game');
handIn('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(describe());
  process.exitCode = 1;
}

if (process.exitCode === undefined) console.log(describe());
