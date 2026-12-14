#!/usr/bin/env node
// Next Gig AI — checks the optional Capacitor wrapper in mobile/ without native SDKs (issue #10).
// Runs mobile/copy-web.mjs and confirms mobile/www holds byte-identical copies of the app files,
// and that capacitor.config.json points Capacitor at that folder.
// Run: node scripts/check-mobile.mjs   (exit 1 on any failure)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOBILE = join(ROOT, 'mobile');
let fail = 0;
const bad = (m) => { console.log('  ✗ ' + m); fail++; };
const good = (m) => console.log('  ✓ ' + m);

execFileSync(process.execPath, [join(MOBILE, 'copy-web.mjs')], { stdio: 'inherit' });
const cfg = JSON.parse(readFileSync(join(MOBILE, 'capacitor.config.json'), 'utf8'));
cfg.webDir === 'www' ? good('capacitor.config.json webDir is www') : bad(`capacitor.config.json webDir is ${cfg.webDir}, expected www`);
const same = (a, b) => existsSync(b) && readFileSync(a).equals(readFileSync(b));
for (const [src, f] of [['next-gig.html', 'index.html'], ['manifest.webmanifest', 'manifest.webmanifest']]) same(join(ROOT, src), join(MOBILE, 'www', f)) ? good(`www/${f} matches ${src}`) : bad(`www/${f} missing or different from ${src}`);
for (const f of readdirSync(join(ROOT, 'icons'))) same(join(ROOT, 'icons', f), join(MOBILE, 'www', 'icons', f)) ? good(`www/icons/${f} matches`) : bad(`www/icons/${f} missing or different`);
const man = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
for (const i of man.icons || []) existsSync(join(MOBILE, 'www', i.src)) ? good(`manifest icon ${i.src} is copied`) : bad(`manifest icon ${i.src} is not in mobile/www`);
console.log(fail ? `\n  ${fail} mobile check(s) failed\n` : '\n  mobile wrapper checks passed\n');
process.exit(fail ? 1 : 0);
