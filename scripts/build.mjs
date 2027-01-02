import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const text = (path) => read(path).toString('utf8').replace(/\r\n?/g, '\n');
const MODULES = ['demo', 'views', 'offline', 'filescan', 'parse', 'connectors', 'voice', 'buddies', 'autopilot', 'hired', 'coffee', 'forms', 'datafile', 'guide', 'built', 'autogig', 'scams', 'pay', 'i18n'];
const libraries = ['pdf.min.mjs', 'pdf.worker.min.mjs', 'mammoth.browser.min.js'];

// ADR 0020: the app's fixed spoken lines, recorded once with ElevenLabs (src/content/voice-lines.json,
// audio in src/voice/). The page only ever plays these files; it never calls ElevenLabs.
function voiceLines() {
  const manifest = JSON.parse(text('src/content/voice-lines.json'));
  const source = MODULES.map((name) => text(`src/app/${name}.js`)).join('\n');
  const seen = new Set();
  return manifest.lines.map(({ id, text: line }) => {
    if (!/^[a-z0-9-]+$/.test(id) || seen.has(id)) throw new Error(`voice-lines.json: bad or repeated id ${id}`);
    // A reworded question would leave a recording nobody hears: re-record it or remove the line.
    if (!source.includes(line)) throw new Error(`voice-lines.json: "${id}" is no longer said anywhere in src/app/. Re-record it or remove it (ADR 0020).`);
    seen.add(id);
    return { id, line, bytes: read(`src/voice/${id}.mp3`) };
  });
}
// Keyed by the spoken text, with runs of spaces collapsed, exactly as say() looks it up.
function voiceClips(lite) {
  const clips = {};
  for (const { id, line, bytes } of voiceLines())
    clips[line.replace(/\s+/g, ' ').trim()] = lite ? `voice/${id}.mp3` : `data:audio/mpeg;base64,${bytes.toString('base64')}`;
  return JSON.stringify(clips);
}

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

// #66 (ADR 0017): two builds from one source.
//  - next-gig.html: everything inlined (readers as base64), for the claude.ai artifact and the download.
//  - index.html + vendor/*: the GitHub Pages build. The readers are separate same-origin files, pinned
//    by SRI hashes and loaded only when a resume is imported, and sw.js keeps the app working offline.
function sri(bytes) {
  return 'sha384-' + createHash('sha384').update(bytes).digest('base64');
}

function build(lite) {
  const lock = JSON.parse(text('scripts/vendor-lock.json'));
  const fonts = text('src/styles/fonts.css').replace(/\{\{font:([\w.-]+)\}\}/g, (_, name) =>
    vendorBase64(name, Object.hasOwn(lock.fonts, name) ? lock.fonts[name] : null));
  let app = inline(text('src/app/app.js'), '/*{{content:career-guidance}}*/', text('src/content/career-guidance.js'));
  // Spanish edition (#68): the dictionary is parsed here, so a broken es.json fails the build.
  const es = JSON.stringify(JSON.parse(text('src/content/es.json')));
  const moduleText = (name) => {
    if (name === 'i18n') return inline(text('src/app/i18n.js'), '/*{{content:es}}*/ {}', es);
    if (name === 'voice') return inline(text('src/app/voice.js'), '/*{{voice-clips}}*/ {}', voiceClips(lite));
    return text(`src/app/${name}.js`);
  };
  // #64: app.js is the core (state, storage, helpers, routing and events); each section lives in
  // src/app/<name>.js and is inlined where its marker stands, in order, into one script.
  for (const name of MODULES) app = inline(app, `/*{{module:${name}}}*/`, moduleText(name).replace(/\n$/, ''));
  const left = app.match(/\/\*\{\{module:[\w-]+\}\}\*\//);
  if (left) throw new Error(`${left[0]} has no entry in MODULES in scripts/build.mjs`);
  let vendor;
  if (lite) {
    const pins = libraries.map((name) => { vendorBase64(name, lock[name]); return `${JSON.stringify(name)}: ${JSON.stringify(sri(read(`src/vendor/${name}`)))}`; });
    vendor = `window.NG_LITE=true;window.NG_SRI={${pins.join(', ')}}`;
  } else {
    const entries = libraries.map((name) => `${JSON.stringify(name)}: ${JSON.stringify(vendorBase64(name, lock[name]))}`);
    vendor = inline(text('src/app/vendor-inline.js'), '{{vendor-libraries}}', `{${entries.join(', ')}}`);
  }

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
  return Buffer.from(addCsp(html, lite), 'utf8');
}

// Offline copy for the Pages build. The cache name carries a hash of every cached file, so any change
// gives a new sw.js; the page then offers a reload instead of swapping versions under the member.
const SHELL = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
function serviceWorker(indexHtml) {
  const h = createHash('sha256').update(indexHtml);
  for (const f of SHELL) h.update(read(f));
  for (const name of libraries) h.update(read(`src/vendor/${name}`));
  const files = ['./', ...SHELL]; // readers (vendor/) are cached on first use, not on install
  // The worker checks the page it caches is the one it was built with, and keeps each reader under
  // its own SHA-256, so an update that doesn't change a reader keeps it for offline use.
  const page = createHash('sha256').update(indexHtml).digest('hex');
  const readers = Object.fromEntries(libraries.map((n) => [n, createHash('sha256').update(read(`src/vendor/${n}`)).digest('hex')]));
  return Buffer.from(inline(text('src/app/sw.js'), '/*{{sw-config}}*/', [
    `const CACHE = ${JSON.stringify('next-gig-' + h.digest('hex').slice(0, 16))};`,
    `const FILES = ${JSON.stringify(files)};`,
    `const PAGE_SHA256 = ${JSON.stringify(page)};`,
    `const READERS = ${JSON.stringify(readers)};`,
  ].join('\n')), 'utf8');
}

function outputs() {
  const index = build(true);
  const out = [['index.html', index], ['next-gig.html', build(false)], ['sw.js', serviceWorker(index)]];
  for (const name of libraries) out.push([`vendor/${name}`, read(`src/vendor/${name}`)]);
  for (const { id, bytes } of voiceLines()) out.push([`voice/${id}.mp3`, bytes]);
  return out;
}

// #65: the browser itself enforces "nothing is sent anywhere". Every inline script is allowed by
// its SHA-256 hash (computed here, so an injected script or handler cannot run), and connect-src
// 'none' blocks fetch, XHR, WebSocket and beacons. blob: scripts are the inlined PDF reader.
function addCsp(html, lite) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    (m) => `'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
  const policy = [
    "default-src 'none'",
    `script-src 'self' ${hashes.join(' ')} blob:`,
    "style-src 'unsafe-inline'",
    "img-src 'self' data: blob:",
    // The recorded voice clips: same-origin files on Pages, inlined in the single file.
    lite ? "media-src 'self'" : 'media-src data:',
    "font-src data:",
    "connect-src 'none'",
    "manifest-src 'self'",
    lite ? "worker-src 'self' blob:" : "worker-src blob:",
    "base-uri 'none'",
    "object-src 'none'",
  ].join('; ');
  return inline(html, '{{csp}}', policy);
}

try {
  const args = process.argv.slice(2);
  const check = args.length === 1 && args[0] === '--check';
  if (args.length && !check) throw new Error('Usage: node scripts/build.mjs [--check]');

  mkdirSync(new URL('vendor/', root), { recursive: true });
  mkdirSync(new URL('voice/', root), { recursive: true });
  const stale = [];
  for (const [path, bytes] of outputs()) {
    if (check) {
      let current;
      try {
        current = read(path);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      if (!current?.equals(bytes)) stale.push(path);
    } else {
      writeFileSync(new URL(path, root), bytes);
    }
  }
  if (stale.length) throw new Error(`${stale.join(', ')} missing or differ from src/. Run node scripts/build.mjs and commit the result.`);
  console.log(check ? 'index.html, next-gig.html, sw.js, vendor/ and voice/ match the build.' : 'Built index.html, next-gig.html, sw.js, vendor/ and voice/.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
