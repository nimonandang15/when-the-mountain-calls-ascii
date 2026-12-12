// When the Mountain Calls — entry program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules under game/src/,
// pure ASCII/CSS art, no library, no network request). This program copies
// game/ and screenshots/ beside it into /output and writes /output/dossier.json
// with the vendored make.fun library, exactly as the kit's starter does.
// Locally: `node serve.ts` plays it on http://localhost:8080, and
// `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SLUG = 'u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890';

// The scorer's own caps, as in the kit starter: text shapes the dossier bytes;
// the rest refuse an entry the scorer would refuse (over 4 screenshots or one
// over 256 KiB; over 993 entries in game/ or 48 MiB of game files in all).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

/** Count plain files and bytes under a directory, for the hand-in summary. */
function treeSummary(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = treeSummary(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const game = treeSummary(join(out, 'game'));
  const shots = treeSummary(join(out, 'screenshots'));
  console.log('when-the-mountain-calls: game/, screenshots/ and dossier.json written to ' + out);
  console.log('hand-in: game ' + game.files + ' files / ' + game.bytes + ' bytes, ' +
    'screenshots ' + shots.files + ' files / ' + shots.bytes + ' bytes, ' +
    'dossier ' + statSync(join(out, 'dossier.json')).size + ' bytes');
  console.log('competition: https://make.fun/bounty/' + SLUG);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry: ' + err.message);
  process.exitCode = 1;
}
