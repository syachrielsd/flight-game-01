// Solstice Run — hand-in program.
//
// Running this file publishes the finished game: it stages the static
// bundle that lives next to it and then asks the vendored dossier builder
// to summarise exactly what was staged. The judge reads that summary, so
// nothing is renamed, filtered or transformed on the way through.
//
//   MAKEFUN_OUTPUT_DIR=<some dir> node main.ts
//
// When the variable is absent the grader's mount point, /output, is used.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as url from 'node:url';

import * as makefunGame from './vendor/makefun-game.ts';

// Directory containing this file; every source path is anchored here so
// the caller's working directory never influences what gets handed in.
const repoRoot = path.dirname(url.fileURLToPath(import.meta.url));

// Destination for the staged game, honouring the grader's override.
function targetRoot() {
  const override = process.env.MAKEFUN_OUTPUT_DIR;
  return override === undefined ? '/output' : override;
}

// Copy one top-level folder of the repository into the destination.
// The screenshots folder is optional in the layout, so its absence is
// tolerated; anything else missing is a genuine error and propagates.
function stageFolder(name, dest, { optional = false } = {}) {
  const from = path.join(repoRoot, name);
  if (optional && !fs.existsSync(from)) return;
  fs.cpSync(from, path.join(dest, name), { recursive: true });
}

// The dossier builder refuses bundles that break the scorer's limits, so
// the caps handed to it spell out those limits: the text budget, how many
// screenshots may ride along and how large each may be, and the ceiling
// on the game tree's file count, total size and longest path.
function scorerCaps() {
  const fileCeiling = 993;
  const pathCeiling = 1_000;
  return {
    text_max_bytes: 163_840,
    screenshots: { max: 4, max_bytes: 262_144 },
    game_max_files: fileCeiling,
    game_max_bytes: 50_331_648,
    game_path_max_bytes: pathCeiling,
  };
}

function main() {
  const dest = targetRoot();

  // Stage first, summarise second: the dossier is built from the copies
  // in the destination, never from the repository originals, so what the
  // judge reads is provably what was handed in.
  fs.mkdirSync(dest, { recursive: true });
  stageFolder('game', dest);

  // Create the screenshots slot even when there is nothing to put in it,
  // then fill it from the repository copy when one exists.
  fs.mkdirSync(path.join(dest, 'screenshots'), { recursive: true });
  stageFolder('screenshots', dest, { optional: true });

  const dossierBytes = makefunGame.buildDossier(dest, scorerCaps());
  fs.writeFileSync(path.join(dest, 'dossier.json'), dossierBytes);
}

main();
