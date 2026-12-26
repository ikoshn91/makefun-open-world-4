// LENTERA SENJA — penyalin hasil akhir untuk make.fun.
// Menyalin game/ dan screenshots/ ke folder keluaran, lalu menulis dossier.json
// memakai buildDossier dari kit vendor (tidak diubah).
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

if (outDir === repoDir) {
  throw new Error('MAKEFUN_OUTPUT_DIR tidak boleh sama dengan folder repo');
}

mkdirSync(outDir, { recursive: true });

// Bersihkan salinan lama supaya keluaran selalu persis isi repo saat ini.
for (const name of ['game', 'screenshots']) {
  const target = join(outDir, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  cpSync(join(repoDir, name), target, { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier.json tertulis: ${dossier.length} byte -> ${outDir}`);
