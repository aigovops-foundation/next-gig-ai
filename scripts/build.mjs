import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const text = (path) => read(path).toString('utf8').replace(/\r\n?/g, '\n');
const libraries = ['pdf.min.mjs', 'pdf.worker.min.mjs', 'mammoth.browser.min.js'];

function inline(template, marker, value) {
  const pos = template.indexOf(marker);
  if (pos === -1 || template.indexOf(marker, pos + marker.length) !== -1) {
    throw new Error(`Expected exactly one ${marker} marker`);
  }
  return template.slice(0, pos) + value + template.slice(pos + marker.length);
}

function vendorBase64(name, record) {
  if (!record?.sha256) throw new Error(`No vendor lock hash for ${name}`);
  const bytes = read(`src/vendor/${name}`);
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (hash !== record.sha256) {
    throw new Error(`src/vendor/${name}: SHA-256 ${hash} does not match lock ${record.sha256}`);
  }
  return bytes.toString('base64');
}

function build() {
  const lock = JSON.parse(text('scripts/vendor-lock.json'));
  const fonts = text('src/styles/fonts.css').replace(/\{\{font:([\w.-]+)\}\}/g, (_, name) =>
    vendorBase64(name, Object.hasOwn(lock.fonts, name) ? lock.fonts[name] : null));
  let app = inline(text('src/app/app.js'), '{{content:career-guidance}}', text('src/content/career-guidance.js') + '\n');
  for (const name of ['filescan', 'guide', 'built']) app = inline(app, `{{module:${name}}}`, text(`src/app/${name}.js`));
  const entries = libraries.map((name) => `${JSON.stringify(name)}: ${JSON.stringify(vendorBase64(name, lock[name]))}`);
  const vendor = inline(text('src/app/vendor-inline.js'), '{{vendor-libraries}}', `{${entries.join(', ')}}`);

  let html = text('src/index.html');
  for (const [name, body] of [
    ['theme-init', text('src/app/theme-init.js')],
    ['fonts', fonts],
    ['styles', text('src/styles/app.css')],
    ['app', app],
    ['vendor', vendor],
  ]) {
    html = inline(html, `{{inline:${name}}}`, body);
  }
  return Buffer.from(addCsp(html), 'utf8');
}

// #65: the browser itself enforces "nothing is sent anywhere". Every inline script is allowed by
// its SHA-256 hash (computed here, so an injected script or handler cannot run), and connect-src
// 'none' blocks fetch, XHR, WebSocket and beacons. blob: scripts are the inlined PDF reader.
function addCsp(html) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    (m) => `'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  const policy = [
    "default-src 'none'",
    `script-src 'self' ${hashes.join(' ')} blob:`,
    "style-src 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src data:",
    "connect-src 'none'",
    "manifest-src 'self'",
    "worker-src blob:",
    "base-uri 'none'",
    "object-src 'none'",
  ].join('; ');
  return inline(html, '{{csp}}', policy);
}

try {
  const args = process.argv.slice(2);
  const check = args.length === 1 && args[0] === '--check';
  if (args.length && !check) throw new Error('Usage: node scripts/build.mjs [--check]');

  const html = build();
  if (check) {
    let current;
    try {
      current = read('index.html');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (!current?.equals(html)) {
      throw new Error('index.html is missing or differs from src/. Run node scripts/build.mjs and commit the result.');
    }
    console.log('index.html matches the build.');
  } else {
    writeFileSync(new URL('index.html', root), html);
    console.log('Built index.html.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
