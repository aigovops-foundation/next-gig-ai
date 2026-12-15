import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

export async function serveApp() {
  const server = createServer((req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
    if (p === '' || p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, p);
    if (!f.startsWith(ROOT) || !existsSync(f) || statSync(f).isDirectory()) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', TYPES[extname(f)] || 'application/octet-stream');
    res.end(readFileSync(f));
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}

export async function navigationViews(page) {
  await page.locator('#nav a[href^="#"]').first().waitFor({ state: 'attached' });
  const hrefs = await page.locator('#nav a[href^="#"], #more a[href^="#"]').evaluateAll(
    (links) => links.map((link) => link.getAttribute('href').slice(1)).filter(Boolean),
  );
  return [...new Set(hrefs)];
}

export async function openView(page, view) {
  await page.evaluate((hash) => { location.hash = hash; }, view);
  const link = `a[href=${JSON.stringify('#' + view)}][aria-current="page"]`;
  await page.locator(`#nav ${link}, #more ${link}`).waitFor({ state: 'attached' });
}
