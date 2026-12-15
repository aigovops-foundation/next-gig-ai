// Copies the single-file app (next-gig.html, every reader inlined) into www/index.html for Capacitor.
// It is the same file as the claude.ai artifact and the download: no build, no server (ADR 0017).
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const www = join(here, 'www');
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
cpSync(join(root, 'next-gig.html'), join(www, 'index.html'));
cpSync(join(root, 'manifest.webmanifest'), join(www, 'manifest.webmanifest'));
cpSync(join(root, 'icons'), join(www, 'icons'), { recursive: true });
console.log('Copied next-gig.html (as index.html), manifest.webmanifest and icons/ into mobile/www');
