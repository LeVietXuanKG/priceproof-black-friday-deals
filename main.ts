// PriceProof Black Friday 2026 Deal Finder — deterministic Node 22 packager (stdlib only).
// Copies static app/ and browser screenshots/ to /output and emits /output/dossier.json.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function ensureReadableTree(dir: string): void {
  if (!existsSync(dir)) return;
  try { chmodSync(dir, 0o755); } catch {}
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) ensureReadableTree(full);
    else { try { chmodSync(full, 0o644); } catch {} }
  }
}

mkdirSync(out, { recursive: true, mode: 0o755 });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true, mode: 0o755 });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

ensureReadableTree(join(out, 'app'));
ensureReadableTree(join(out, 'screenshots'));

const dossier = buildDossier(out, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  app_max_files: 993,
  app_max_bytes: 16_777_216,
});
writeFileSync(join(out, 'dossier.json'), dossier, { mode: 0o644 });
try { chmodSync(out, 0o755); } catch {}

process.stdout.write(`priceproof: built dossier (${Buffer.byteLength(dossier)} bytes) in ${out}\n`);
