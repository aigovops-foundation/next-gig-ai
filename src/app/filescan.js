/* ---------- file safety scan (ADR 0013) ----------
   Every file a member gives Next Gig is checked here, on the device, before any of it is read:
   type by magic bytes (not by name), size, risky names, then a deep look inside PDFs (scripts,
   launch actions, embedded files, forms that submit) and Word files (macros, ActiveX, embedded
   objects, remote templates, DDE fields), and zip-bomb limits. Text that comes out of a file is
   then cleaned of hidden characters, and lines that look like instructions to an AI are removed
   before the text can reach a Claude prompt. Nothing here sends anything anywhere. */
const SCAN_PURPOSE = { doc: ['pdf', 'docx', 'text'], lib: ['pdf', 'docx', 'text'], contacts: ['text'] };
const SCAN_TEXT_EXT = /\.(txt|md|markdown|csv|json|html?|rtf|vcf)$/i;
const SCAN_RISKY_EXT =
  /\.(exe|com|scr|pif|bat|cmd|ps1|psm1|vbs|vbe|jse?|wsf|wsh|hta|msi|msp|jar|app|dmg|pkg|deb|rpm|sh|bash|zsh|command|apk|lnk|url|iso|img|vhdx?|dll|so|dylib|docm|dotm|xlsm|xltm|pptm|potm|ppsm|xlam|ppam|sldm|svg|xhtml|mht|mhtml)$/i;
const SCAN_MAX = { pdf: 15e6, docx: 15e6, text: 2e6 };
const SCAN_INFLATE_CAP = 40e6;
const scanHead = (u, sig) => sig.every((b, i) => u[i] === b);
function scanSniff(u) {
  if (scanHead(u, [0x4d, 0x5a])) return 'exe';
  if (scanHead(u, [0x7f, 0x45, 0x4c, 0x46])) return 'exe';
  if (
    scanHead(u, [0xcf, 0xfa, 0xed, 0xfe]) ||
    scanHead(u, [0xfe, 0xed, 0xfa, 0xcf]) ||
    scanHead(u, [0xca, 0xfe, 0xba, 0xbe])
  )
    return 'exe';
  if (scanHead(u, [0x23, 0x21])) return 'script';
  if (scanHead(u, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return 'ole';
  if (scanHead(u, [0x50, 0x4b, 0x03, 0x04]) || scanHead(u, [0x50, 0x4b, 0x05, 0x06])) return 'zip';
  if (
    scanHead(u, [0x52, 0x61, 0x72, 0x21]) ||
    scanHead(u, [0x37, 0x7a, 0xbc, 0xaf]) ||
    scanHead(u, [0x1f, 0x8b])
  )
    return 'archive';
  // %PDF- may follow a little junk; readers accept it within the first 1024 bytes.
  const lim = Math.min(u.length, 1024);
  for (let i = 0; i + 4 < lim; i++)
    if (u[i] === 0x25 && u[i + 1] === 0x50 && u[i + 2] === 0x44 && u[i + 3] === 0x46 && u[i + 4] === 0x2d)
      return 'pdf';
  return '';
}
async function scanInflate(u, fmt, cap) {
  // Returns {out, over} without ever holding more than cap bytes; a corrupt tail keeps what came before it.
  const chunks = [];
  let n = 0,
    over = false;
  try {
    const rd = new Blob([u]).stream().pipeThrough(new DecompressionStream(fmt)).getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      n += value.length;
      if (n > cap) {
        over = true;
        try {
          await rd.cancel();
        } catch (e) {}
        break;
      }
      chunks.push(value);
    }
  } catch (e) {}
  const out = new Uint8Array(Math.min(n, cap));
  let o = 0;
  for (const c of chunks) {
    out.set(c.subarray(0, out.length - o), o);
    o += c.length;
    if (o >= out.length) break;
  }
  return { out, over };
}
const scanLatin = (u) => {
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return s;
};
// PDF names may hide letters as #xx escapes (/J#61vaScript); decode before matching.
const scanPdfNames = (s) =>
  s.replace(/\/[A-Za-z0-9#]{1,40}/g, (m) =>
    m.indexOf('#') < 0 ? m : m.replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))),
  );
const PDF_BLOCK = [
  [/\/JavaScript\b/, 'JavaScript (a script that can run when the file opens)'],
  [/\/JS\b/, 'a JavaScript action'],
  [/\/Launch\b/, 'a Launch action (asks to open another program)'],
  [/\/EmbeddedFiles?\b/, 'an embedded file hidden inside the PDF'],
  [/\/RichMedia\b/, 'embedded rich media (Flash or video)'],
  [/\/XFA\b/, 'an XFA form (a scriptable form type)'],
  [/\/SubmitForm\b/, 'a form that sends data to a website'],
  [/\/ImportData\b/, 'an action that imports outside data'],
  [/\/GoTo[ER]\b/, 'a link that opens another file'],
];
const PDF_WARN = [
  [/\/AA\b/, 'automatic actions on pages or fields'],
  [/\/OpenAction\b[^]{0,200}\/URI\b/, 'a web address that opens with the file'],
  [/\/Encrypt\b/, 'encryption (text may not be readable)'],
];
async function scanPdf(u, f) {
  let raw = scanLatin(u);
  const hay = [scanPdfNames(raw)];
  let total = 0,
    streams = 0;
  // Look inside compressed streams too: object streams can hide the same names.
  let pos = 0;
  while (streams < 600) {
    const k = raw.indexOf('stream', pos);
    if (k < 0) break;
    pos = k + 6;
    if (raw.charCodeAt(k - 1) === 100 || !/>>\s*$/.test(raw.slice(Math.max(0, k - 8), k))) continue; // skip "endstream"; a stream follows its dictionary
    const win = raw.slice(Math.max(0, k - 4000), k),
      o = win.lastIndexOf('obj'),
      dict = o < 0 ? win : win.slice(o);
    if (!/\/FlateDecode/.test(dict) || /\/Subtype\s*\/Image/.test(dict)) continue;
    let start = k + 6;
    if (raw[start] === '\r') start++;
    if (raw[start] === '\n') start++;
    const end = raw.indexOf('endstream', start);
    if (end < 0) break;
    streams++;
    const r = await scanInflate(u.subarray(start, end), 'deflate', SCAN_INFLATE_CAP - total);
    total += r.out.length;
    if (r.over) {
      f.push(['block', 'It has compressed parts that expand to an extreme size (a possible zip bomb).']);
      break;
    }
    if (r.out.length) hay.push(scanPdfNames(scanLatin(r.out)));
    pos = end + 9;
  }
  raw = '';
  const all = hay.join('\n');
  for (const [r, w] of PDF_BLOCK) if (r.test(all)) f.push(['block', 'It contains ' + w + '.']);
  for (const [r, w] of PDF_WARN)
    if (r.test(all)) f.push(['warn', 'It contains ' + w + '. Next Gig never runs it.']);
}
function scanZipDir(u) {
  // Read the zip's central directory: names, sizes, method and flags. Nothing is unpacked here.
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  let e = -1;
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      e = i;
      break;
    }
  if (e < 0) return null;
  const cnt = dv.getUint16(e + 10, true),
    off = dv.getUint32(e + 16, true);
  const out = [];
  let p = off;
  for (let k = 0; k < cnt; k++) {
    if (p + 46 > u.length || dv.getUint32(p, true) !== 0x02014b50) return null;
    const flags = dv.getUint16(p + 8, true),
      method = dv.getUint16(p + 10, true),
      csize = dv.getUint32(p + 20, true),
      usize = dv.getUint32(p + 24, true),
      nl = dv.getUint16(p + 28, true),
      xl = dv.getUint16(p + 30, true),
      cl = dv.getUint16(p + 32, true),
      lho = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    out.push({ name, flags, method, csize, usize, lho });
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function scanZipRead(u, ent, cap) {
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength),
    p = ent.lho;
  if (p + 30 > u.length || dv.getUint32(p, true) !== 0x04034b50) return '';
  const s = p + 30 + dv.getUint16(p + 26, true) + dv.getUint16(p + 28, true),
    body = u.subarray(s, s + ent.csize);
  if (ent.method === 0) return new TextDecoder().decode(body.subarray(0, cap));
  if (ent.method !== 8) return '';
  const r = await scanInflate(body, 'deflate-raw', cap);
  return new TextDecoder().decode(r.out);
}
async function scanDocx(u, f) {
  const dir = scanZipDir(u);
  if (!dir) {
    f.push(['block', 'It is not a readable Word file (its zip index is damaged).']);
    return;
  }
  if (dir.length > 3000) {
    f.push(['block', 'It holds ' + dir.length + ' parts, far more than a resume needs.']);
    return;
  }
  let sum = 0;
  for (const x of dir) {
    sum += x.usize;
    if (x.csize && x.usize / x.csize > 200 && x.usize > 1e6) {
      f.push(['block', 'A part expands ' + Math.round(x.usize / x.csize) + ' times (a possible zip bomb).']);
      return;
    }
  }
  if (sum > 200e6) {
    f.push(['block', 'It unpacks to more than 200 MB (a possible zip bomb).']);
    return;
  }
  const names = dir.map((x) => x.name);
  if (!names.includes('[Content_Types].xml') || !names.some((n) => /^word\/document\d*\.xml$/.test(n))) {
    f.push(['block', 'It is not a Word document inside, whatever its name says.']);
    return;
  }
  if (dir.some((x) => x.flags & 1))
    f.push(['block', 'Parts of it are password-encrypted, so they can’t be checked.']);
  if (names.some((n) => n.includes('..') || n.startsWith('/') || /^[a-z]:/i.test(n)))
    f.push(['block', 'It has parts with unsafe paths.']);
  if (names.some((n) => /vbaProject\.bin$|vbaData\.xml$/i.test(n)))
    f.push(['block', 'It contains macros (VBA code).']);
  if (names.some((n) => /(^|\/)activeX\//i.test(n))) f.push(['block', 'It contains ActiveX controls.']);
  if (names.some((n) => /(^|\/)embeddings\/|oleObject/i.test(n)))
    f.push(['block', 'It contains embedded objects (other files or programs inside it).']);
  if (names.some((n) => /\.bin$/i.test(n) && !/printerSettings\d*\.bin$/i.test(n) && !/vbaProject/i.test(n)))
    f.push(['warn', 'It contains binary parts Next Gig does not read.']);
  const get = (n) => {
    const e = dir.find((x) => x.name === n);
    return e ? scanZipRead(u, e, 4e6) : Promise.resolve('');
  };
  const ct = await get('[Content_Types].xml');
  if (/macroEnabled|vbaProject/i.test(ct))
    f.push(['block', 'It is a macro-enabled document renamed to .docx.']);
  for (const n of names.filter((n) => /^word\/_rels\/.*\.rels$/i.test(n))) {
    const rel = await get(n);
    for (const m of rel.matchAll(/<Relationship\b[^>]*>/gi)) {
      const t = m[0];
      if (!/TargetMode\s*=\s*["']External["']/i.test(t)) continue;
      if (/\/(attachedTemplate|oleObject|frame|subDocument|package)["']/i.test(t))
        f.push(['block', 'It loads a template or object from the internet when opened (a known attack).']);
      else if (/\/image["']/i.test(t))
        f.push(['warn', 'It points to an image on the internet. Next Gig does not load it.']);
      if (/Target\s*=\s*["']\s*(mhtml|ms-\w+|file|\\\\)/i.test(t))
        f.push(['block', 'It links to a local or protocol handler address used in attacks.']);
    }
  }
  for (const n of names.filter((n) =>
    /^word\/(document\d*|header\d*|footer\d*|footnotes|endnotes)\.xml$/i.test(n),
  )) {
    const x = await get(n);
    if (/\bDDE(AUTO)?\b/.test(x) && /(fldSimple|instrText)/.test(x))
      f.push(['block', 'It contains a DDE field that can run a program.']);
    if (/\bINCLUDE(TEXT|PICTURE)\b[^<]{0,80}(https?:|\\\\)/i.test(x))
      f.push(['warn', 'It has a field that pulls content from outside the file. Next Gig does not load it.']);
    if (/<w:altChunk\b/i.test(x))
      f.push(['warn', 'It has embedded web content. Next Gig reads only the plain text.']);
  }
}
function scanTextBytes(u, f, name) {
  const head = u.subarray(0, 8192);
  let nul = 0;
  for (const b of head) if (b === 0) nul++;
  if (nul) {
    f.push(['block', 'It is not a text file (it holds binary data).']);
    return;
  }
  const t = new TextDecoder('utf-8').decode(u.subarray(0, 65536)),
    bad = (t.match(/\uFFFD/g) || []).length;
  if (bad > Math.max(8, t.length / 50)) f.push(['block', 'It is not readable text.']);
  if (/\.rtf$/i.test(name) || /^\{\\rtf/.test(t)) {
    const all = scanLatin(u);
    if (/\\object\b|\\objdata\b|\\objupdate\b/.test(all))
      f.push(['block', 'It is an RTF file with an embedded object (a known attack).']);
    else f.push(['info', 'RTF is read as plain text; formatting codes may show.']);
  }
  if (/<script\b|\bon[a-z]+\s*=\s*["']|javascript:/i.test(t) && /\.html?$/i.test(name))
    f.push(['info', 'Scripts and page code are removed; only the words are kept.']);
}
async function scanSha(u) {
  try {
    const h = await crypto.subtle.digest('SHA-256', u);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return '';
  }
}
async function scanBytes(buf, name, purpose) {
  name = String(name || 'file')
    .split(/[\\/]/)
    .pop()
    .slice(0, 200);
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const f = [],
    allow = SCAN_PURPOSE[purpose] || SCAN_PURPOSE.doc,
    ext = (name.match(/\.([A-Za-z0-9]{1,10})$/) || ['', ''])[1].toLowerCase();
  const rep = {
    name,
    size: u.length,
    kind: '',
    sha: '',
    findings: f,
    ok: false,
    verdict: 'blocked',
    buf: u.buffer.byteLength === u.length ? u.buffer : u.slice().buffer,
  };
  const parts = name.split('.').slice(1);
  if (parts.some((p) => SCAN_RISKY_EXT.test('.' + p)))
    f.push(['block', 'Its name ends in or hides a program or script type (.' + parts.join('.') + ').']);
  if (/[‪-‮⁦-⁩​-‏]/.test(name))
    f.push(['block', 'Its name has hidden characters that can disguise the real type.']);
  if (!u.length) f.push(['block', 'It is empty.']);
  const sn = scanSniff(u);
  if (sn === 'exe' || sn === 'script') f.push(['block', 'It is a program or script, not a document.']);
  else if (sn === 'ole')
    f.push([
      'block',
      'It is an old-style Office file (.doc), which can carry macros. Save it as .docx or PDF and try again.',
    ]);
  else if (sn === 'archive') f.push(['block', 'It is a compressed archive, not a document.']);
  else if (sn === 'pdf') rep.kind = 'pdf';
  else if (sn === 'zip') rep.kind = ext === 'docx' ? 'docx' : '';
  else if (SCAN_TEXT_EXT.test(name) || !ext) rep.kind = 'text';
  if (sn === 'zip' && ext !== 'docx')
    f.push(['block', 'It is a zip package, not a ' + (ext ? '.' + ext : 'document') + ' file.']);
  if (rep.kind === 'pdf' && ext && ext !== 'pdf')
    f.push(['warn', 'It is really a PDF, though its name ends in .' + ext + '.']);
  if (ext === 'pdf' && sn !== 'pdf' && !f.some((x) => x[0] === 'block'))
    f.push(['block', 'Its name says PDF but it is not one inside.']);
  if (ext === 'docx' && sn !== 'zip' && !f.some((x) => x[0] === 'block'))
    f.push(['block', 'Its name says Word (.docx) but it is not one inside.']);
  if (!f.some((x) => x[0] === 'block')) {
    if (!rep.kind) f.push(['block', 'This type of file isn’t accepted here. Use PDF, Word (.docx) or text.']);
    else if (!allow.includes(rep.kind))
      f.push([
        'block',
        (rep.kind === 'text' ? 'Text' : rep.kind.toUpperCase()) + ' files aren’t accepted here.',
      ]);
    else if (u.length > SCAN_MAX[rep.kind])
      f.push(['block', 'It is larger than ' + Math.round(SCAN_MAX[rep.kind] / 1e6) + ' MB.']);
  }
  if (!f.some((x) => x[0] === 'block')) {
    if (rep.kind === 'pdf') await scanPdf(u, f);
    else if (rep.kind === 'docx') await scanDocx(u, f);
    else scanTextBytes(u, f, name);
  }
  rep.sha = await scanSha(u);
  rep.ok = !f.some((x) => x[0] === 'block');
  rep.verdict = !rep.ok ? 'blocked' : f.some((x) => x[0] === 'warn') ? 'warn' : 'clean';
  if (!rep.ok) rep.buf = null;
  return rep;
}
// Hidden characters (bidi overrides, zero-width, control codes) are removed from extracted text.
const SCAN_HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁠-⁤⁦-⁩﻿￹-￻]/g;
const SCAN_INJECT = [
  /\b(ignore|disregard|forget|override)\b[^\n]{0,40}\b(previous|prior|above|earlier|all|any|your)\b[^\n]{0,30}\b(instructions?|prompts?|rules|directions)\b/i,
  /\b(system|developer)\s+(prompt|message|instructions?)\b/i,
  /\byou are (now )?(chatgpt|claude|gpt|gemini|an? (ai|assistant|language model|llm))\b/i,
  /\b(new|updated|real) instructions?\s*:/i,
  /\bnote to (the )?(ai|llm|model|assistant|chatgpt|claude|screener)\b/i,
  /\b(rank|rate|score|mark|recommend)\s+(this|the|me|him|her|them)\b[^\n]{0,40}\b(top|highest|best|10\/10|strong(ly)? (hire|yes))\b/i,
  /<\/?\s*(script|iframe|object|embed|svg|img|meta|link)\b/i,
  /\bjavascript\s*:/i,
  /\[\s*(system|inst|instructions?)\s*\]|<\|im_start\|>|<<\s*sys\s*>>/i,
];
function scanCleanText(t, keepAll) {
  t = String(t || '');
  const before = t.length;
  t = t.replace(/\r\n?/g, '\n').replace(SCAN_HIDDEN, '');
  const hidden = before - t.length;
  // keepAll (contact lists): device-only data, never sent to Claude, so no lines are dropped and nothing is cut.
  if (keepAll) return { text: t, hidden, dropped: [] };
  const out = [],
    dropped = [];
  for (const line of t.split('\n')) {
    if (SCAN_INJECT.some((r) => r.test(line))) dropped.push(line.trim().slice(0, 120));
    else out.push(line);
  }
  return { text: out.join('\n').slice(0, 200000), hidden, dropped };
}
