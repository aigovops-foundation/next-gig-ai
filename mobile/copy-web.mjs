// Copies the single-file app from the repo root into www/ for Capacitor.
// The phone app is exactly the same file that GitHub Pages serves: no build, no server.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const www = join(here, 'www');
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest']) cpSync(join(root, f), join(www, f));
cpSync(join(root, 'icons'), join(www, 'icons'), { recursive: true });
console.log('Copied index.html, manifest.webmanifest and icons/ into mobile/www');
