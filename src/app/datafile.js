/* ---------- my data file ----------
   One file holds everything a member has entered: state, interview library and buddy lists.
   It is locked with a passphrase only they know: PBKDF2-SHA256 (600,000 rounds) derives an
   AES-256-GCM key; the header (format, rounds, salt, iv) is bound in as additional data, so a changed
   header or body fails to open. Opening the file "signs in": everything loads into memory, and by
   default nothing is written to this browser or the account (file-only mode) until the member chooses.
   Imported content is validated with the same fix/cleanLib/bud rules as a restore, and every view is
   test-rendered before anything is replaced. ADR 0007. tests/datafile.mjs checks all of this. */
const VF_ITER = 600000,
  VF_MIN = 10,
  VF_MAX = 80e6,
  VF_TAG = 'next-gig-data-file';
let FILE = null; // {key,salt,name,dirty,keep,src}
function ngEmpty() {
  const R = S,
    P = R.profile,
    b = blank().profile,
    txt = (o) =>
      Object.values(o || {}).some((v) =>
        typeof v === 'string' ? v.trim() : v && typeof v === 'object' ? Object.keys(v).length : !!v,
      );
  if (['jobs', 'contacts', 'skills', 'wins', 'log', 'bank', 'iv', 'mentors'].some((k) => (R[k] || []).length))
    return false;
  if (
    Object.keys(P).some((k) => !['name', 'email'].includes(k) && String(P[k] || '').trim() && P[k] !== b[k])
  )
    return false;
  if (
    txt(R.kit) ||
    txt(R.signups) ||
    txt(R.journey) ||
    txt(R.plan) ||
    txt(R.story) ||
    (R.tooluse && Object.keys(R.tooluse).length)
  )
    return false;
  const F = R.reflect || {};
  if (
    (F.checks || []).length ||
    (F.values || []).length ||
    (F.likes || []).length ||
    ['best', 'more', 'done', 'next'].some((k) => String(F[k] || '').trim())
  )
    return false;
  if (R.pod && (R.pod.name || (R.pod.members || []).length || (R.pod.checkins || []).length)) return false;
  if (R.coffee && (R.coffee.q || R.coffee.spot)) return false;
  if (LIB.length || (BUD && ((BUD.ph || []).length || (BUD.li || []).length))) return false;
  return true;
}
function vfAsk() {
  try {
    return !localStorage.getItem(SKIPKEY);
  } catch (e) {
    return true;
  }
}
function vfOffer() {
  if (FILE || DEMO) return false;
  try {
    if (localStorage.getItem(SKIPKEY)) return false;
  } catch (e) {}
  return ngEmpty();
}
const fileOnly = () => !!(FILE && !FILE.keep);
let VFGEN = 0;
function fileDirty() {
  if (!FILE) return;
  if (!FILE.dirty) FILE.since = Date.now();
  FILE.dirty = true;
  VFGEN++;
  const n = document.getElementById('fbstate');
  if (n) n.textContent = dirtyText();
}
function dirtyText() {
  const m = FILE && FILE.since ? Math.floor((Date.now() - FILE.since) / 60000) : 0;
  return (
    'Unsaved changes' +
    (m >= 1 ? ' for ' + m + ' min' : '') +
    ': save your file before you close this page.' +
    (FILE && !FILE.keep ? ' Phones can close this page without asking.' : '')
  );
}
const b64e = (u) => {
  const a = new Uint8Array(u);
  let t = '';
  for (let i = 0; i < a.length; i += 32768) t += String.fromCharCode.apply(null, a.subarray(i, i + 32768));
  return btoa(t);
};
const b64d = (t) => {
  const r = atob(String(t)),
    a = new Uint8Array(r.length);
  for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i);
  return a;
};
const vfAad = (h) => new TextEncoder().encode([VF_TAG, h.v, h.kdf, h.iter, h.salt, h.iv].join('|'));
async function vfKey(pass, salt, iter) {
  const km = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(pass).normalize('NFKC')),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    km,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
function cleanBud(b) {
  const B = { ph: [], li: [], at: 0 };
  if (!b || typeof b !== 'object' || Array.isArray(b)) return B;
  const one = (x) =>
    x && typeof x === 'object' && !Array.isArray(x) && typeof x.n === 'string' && x.n.trim()
      ? {
          n: x.n.slice(0, 80),
          h: typeof x.h === 'string' ? x.h.slice(0, 16) : '',
          c: String(x.c || '').slice(0, 80),
          t: String(x.t || '').slice(0, 80),
          u: /^https:\/\/([a-z]{2,3}\.)?(www\.)?linkedin\.com\//i.test(String(x.u || ''))
            ? String(x.u).slice(0, 300)
            : '',
        }
      : null;
  for (const k of ['ph', 'li'])
    B[k] = (Array.isArray(b[k]) ? b[k] : []).slice(0, 20000).map(one).filter(Boolean);
  B.at = Number.isFinite(+b.at) && +b.at > 0 ? Math.min(+b.at, Date.now()) : Date.now();
  return B;
}
async function vfSeal(key, salt, iter = VF_ITER) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const h = { nextgig: VF_TAG, v: 1, kdf: 'PBKDF2-SHA256/AES-256-GCM', iter, salt: b64e(salt), iv: b64e(iv) };
  const body = JSON.stringify({
    app: 'next-gig',
    v: 1,
    saved: new Date().toISOString(),
    state: S,
    lib: LIB,
    bud: BUD,
  });
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: vfAad(h) },
    key,
    new TextEncoder().encode(body),
  );
  h.ct = b64e(ct);
  return JSON.stringify(h);
}
async function vfOpen(text, pass) {
  let h;
  try {
    h = JSON.parse(text);
  } catch (e) {
    throw new Error('That is not a Next Gig data file.');
  }
  if (!h || typeof h !== 'object' || Array.isArray(h) || h.nextgig !== VF_TAG)
    throw new Error('That is not a Next Gig data file. (Plain backups open under Restore.)');
  if (
    h.v !== 1 ||
    h.kdf !== 'PBKDF2-SHA256/AES-256-GCM' ||
    !Number.isInteger(h.iter) ||
    h.iter < 100000 ||
    h.iter > 5000000 ||
    typeof h.salt !== 'string' ||
    typeof h.iv !== 'string' ||
    typeof h.ct !== 'string'
  )
    throw new Error('This data file is damaged or from a newer version. Nothing was loaded.');
  let salt, iv, ct;
  try {
    salt = b64d(h.salt);
    iv = b64d(h.iv);
    ct = b64d(h.ct);
  } catch (e) {
    throw new Error('This data file is damaged. Nothing was loaded.');
  }
  if (salt.length !== 16 || iv.length !== 12 || ct.length < 17)
    throw new Error('This data file is damaged. Nothing was loaded.');
  const key = await vfKey(pass, salt, h.iter);
  let plain;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: vfAad(h) }, key, ct);
  } catch (e) {
    throw new Error('Wrong passphrase, or the file was changed. Nothing was loaded.');
  }
  let o;
  try {
    o = JSON.parse(new TextDecoder().decode(plain));
  } catch (e) {
    throw new Error('This data file is damaged. Nothing was loaded.');
  }
  if (
    !o ||
    typeof o !== 'object' ||
    o.app !== 'next-gig' ||
    !o.state ||
    typeof o.state !== 'object' ||
    Array.isArray(o.state) ||
    !Array.isArray(o.state.jobs)
  )
    throw new Error('This data file is damaged. Nothing was loaded.');
  return { key, salt, iter: h.iter, state: o.state, lib: o.lib, bud: o.bud };
}
async function saveTextFile(name, data) {
  try {
    const dl =
      window.claude && window.claude.use
        ? await Promise.race([
            window.claude.use('downloads'),
            new Promise((r) => setTimeout(() => r(null), 1500)),
          ])
        : null;
    if (dl) {
      await dl.save({ filename: name, data });
      return true;
    }
  } catch (e) {}
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
    return true;
  } catch (e) {
    return false;
  }
}
let vfBusy = false;
async function vfWrite(key, salt, iter = VF_ITER) {
  vfBusy = true;
  render();
  const gen = VFGEN;
  try {
    const name = 'next-gig-my-data-' + today() + '.nextgig',
      data = await vfSeal(key, salt, iter);
    const ok = await saveTextFile(name, data);
    if (!ok) throw 0;
    if (FILE) {
      FILE.dirty = VFGEN !== gen;
      FILE.name = name;
    } else FILE = { key, salt, iter, name, dirty: false, keep: true, src: 'save' };
    toast(
      FILE.dirty
        ? 'Data file saved: ' +
            name +
            '. You changed something while it saved, so save once more before you close.'
        : 'Data file saved: ' + name + '. Keep it somewhere safe, with your passphrase.',
    );
  } catch (e) {
    toast('Could not save the data file. Nothing changed.');
  }
  vfBusy = false;
  render();
}
const VF_PASS_NOTE =
  'Only you know this passphrase. Next Gig never stores it and never sends it anywhere: it is used only on this device, to lock and unlock your file. It cannot be recovered or reset. If you lose it, nobody can open the file: not you, not the AIGovOps Foundation, not anyone.';
const PW_WORDS =
  'apple anchor april arrow autumn badge baker bamboo banjo basket beacon berry bicycle birch blanket blossom bridge bright brook bucket butter button cabin cactus camera candle canoe canyon carpet castle cedar cello chalk cherry chess chimney circle clover cobalt comet copper coral cotton cradle crayon cricket crystal cypress daisy dancer delta desert diamond dolphin dragon drum eagle echo elbow ember emerald engine falcon feather fern fiddle field flute forest fossil fountain garden garnet giant ginger glacier globe golden granite grape gravel guitar hammer harbor harvest hazel helmet heron hollow honey horizon island ivory jacket jasmine jelly jungle kettle kitten ladder lagoon lantern laurel lemon library lily linen lizard lobster locket lotus magnet mango maple marble meadow melody mint mirror monsoon mosaic mountain muffin nectar needle nickel noodle ocean olive onion orange orbit orchid otter oyster paddle panda paper parade parrot pebble pencil pepper piano pillow pine planet plum pocket pony prairie puzzle quartz quill rabbit radar raven ribbon river robin rocket rose ruby saddle saffron salmon sandal satin scarf sequoia shadow shell silver sketch sleigh slipper snow socket sonnet spice spider spruce squirrel stable star stone storm summit sunset swan tablet tango teapot thistle thunder tiger timber toast topaz torch tower trumpet tulip tundra turtle twig umbrella valley velvet violet violin voyage wagon walnut walrus wander willow window winter wizard wool yarrow zebra zephyr acorn almond amber atlas aurora bison blizzard breeze bubble cargo cashew cinder clay cocoa compass cosmos crane dune ferry fiord flannel gazelle geyser goblet gopher hammock iris juniper kayak koala lilac lynx'.split(
    ' ',
  );
function pwSuggest(n = 5) {
  const r = crypto.getRandomValues(new Uint8Array(n));
  return [...r].map((x) => PW_WORDS[x]).join('-');
}
function pwStrength(p) {
  p = String(p || '').normalize('NFKC');
  const cp = [...p];
  if (cp.length < VF_MIN) return [0, 'Too short: use at least ' + VF_MIN + ' characters.'];
  const low = p.toLowerCase();
  if (
    /^(.{1,4})\1+$/su.test(p) ||
    new Set(cp).size < 5 ||
    /(password|passphrase|qwerty|123456|abcdef|letmein|nextgig|iloveyou)/.test(low)
  )
    return [1, 'Weak: this is easy to guess. Try a few unrelated words, or press Suggest one.'];
  const words = low.split(/[^a-z]+/).filter((w) => w.length >= 3).length,
    cls = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((x) => x.test(p)).length;
  if (words >= 4 || cp.length >= 20 || (cp.length >= 14 && cls >= 3)) return [3, 'Strong.'];
  return [2, 'OK. Four or more unrelated words would be stronger.'];
}
function vfSaveDialog(first) {
  if (FILE && !first) {
    vfWrite(FILE.key, FILE.salt, FILE.iter);
    return;
  }
  lastFocus = document.activeElement;
  let m0 = mode;
  const where = mode === 'cloud' ? 'my Claude login' : 'this browser';
  dlg.innerHTML = `<form id="vfs"><h2 id="dlgt">${first ? 'Create your data file' : 'Lock and save my data file'}</h2><p class="small">${first ? 'Your data file is where everything you enter in Next Gig lives: profile, pipeline, contacts, check-ins, sign-up answers, interview library and buddy lists. Next time, on any device, open it to pick up where you left off.' : 'One file with everything you have entered: profile, pipeline, contacts, check-ins, sign-up answers, interview library and buddy lists.'} It is locked with your passphrase (AES-256) before it is saved.</p>
<label>Choose a passphrase (at least ${VF_MIN} characters; a few unrelated words work well)<input id="vf-p1" type="password" autocomplete="new-password" required minlength="${VF_MIN}" aria-describedby="vf-note vf-str"></label><p class="small" id="vf-str" aria-live="polite" style="margin:2px 0 8px"></p><div class="row" style="margin:0 0 8px"><button type="button" class="mini ghost" id="vf-sug">Suggest a passphrase</button></div><p class="small" id="vf-sugout" style="margin:0 0 8px"></p><label>Type it again<input id="vf-p2" type="password" autocomplete="new-password" required minlength="${VF_MIN}"></label>
<p class="note" id="vf-note">${esc(VF_PASS_NOTE)} Write it down and keep it somewhere safe, away from the file.</p>
${first ? `<fieldset style="border:0;padding:0;margin:8px 0"><legend class="small"><b>Where should your data live?</b></legend><label class="chk"><input type="radio" name="vf-where" value="keep" checked><span>In my data file, and also in ${where} (safest: nothing is lost if a phone closes this page before I save).</span></label><label class="chk"><input type="radio" name="vf-where" value="file"><span>Only in my data file. Nothing is kept in ${where}; I save my file before I close, and lose any unsaved changes if this page is closed first.</span></label></fieldset>` : ''}
<label class="chk"><input type="checkbox" id="vf-ack" required><span>I understand: my passphrase is not stored anywhere and can’t be recovered. If I lose it, my data file is gone for good.</span></label>
<p class="small" id="vf-err" role="alert" style="color:var(--acc)"></p><div class="row"><button class="pri" type="submit">${first ? 'Create my data file' : 'Lock and save'}</button><button type="button" id="vf-x">${first ? 'Not now' : 'Cancel'}</button></div></form>`;
  dlg.showModal();
  $('#vf-x').onclick = () => dlg.close();
  const vfStr = () => {
    const [l, t] = pwStrength($('#vf-p1').value);
    const e = $('#vf-str');
    e.textContent = $('#vf-p1').value ? t : '';
    e.dataset.level = l;
  };
  const vfSugClr = () => {
    const o = $('#vf-sugout');
    if (o) o.textContent = '';
  };
  $('#vf-p1').oninput = () => {
    vfSugClr();
    vfStr();
  };
  $('#vf-p2').oninput = vfSugClr;
  dlg.addEventListener(
    'close',
    () => {
      vfSugClr();
      for (const id of ['#vf-p1', '#vf-p2']) {
        const i = $(id);
        if (i) i.value = '';
      }
    },
    { once: true },
  );
  $('#vf-sug').onclick = () => {
    const w = pwSuggest();
    $('#vf-p1').value = $('#vf-p2').value = w;
    $('#vf-sugout').textContent = 'Suggested: ' + w + '. Write it down now; it is shown only here.';
    vfStr();
  };
  $('#vfs').onsubmit = async (e) => {
    e.preventDefault();
    const p1 = $('#vf-p1').value,
      p2 = $('#vf-p2').value,
      er = $('#vf-err');
    if (p1.length < VF_MIN) {
      er.textContent = 'Use at least ' + VF_MIN + ' characters.';
      return;
    }
    if (p1 !== p2) {
      er.textContent = 'The two passphrases do not match.';
      return;
    }
    if (!$('#vf-ack').checked) {
      er.textContent = 'Please tick the box to confirm you understand the passphrase can’t be recovered.';
      return;
    }
    if (first && mode !== m0) {
      m0 = mode;
      const w2 = mode === 'cloud' ? 'my Claude login' : 'this browser';
      document.querySelectorAll('#vfs input[name="vf-where"]').forEach((r) => {
        const sp = r.nextElementSibling;
        if (sp)
          sp.textContent =
            r.value === 'keep'
              ? 'In my data file, and also in ' + w2 + '.'
              : 'Only in my data file. Nothing is kept in ' + w2 + '; I save my file before I close.';
      });
      er.textContent =
        'You signed in while this was open, so a kept copy would now go to ' +
        w2 +
        '. Check where your data should live, then press the button again.';
      return;
    }
    const wantOnly =
        first && (document.querySelector('input[name="vf-where"]:checked') || {}).value === 'file',
      only = wantOnly && ngEmpty();
    er.textContent = 'Locking…';
    const salt = crypto.getRandomValues(new Uint8Array(16));
    let key;
    try {
      key = await vfKey(p1, salt, VF_ITER);
    } catch (x) {
      er.textContent = 'This browser cannot lock files.';
      return;
    }
    $('#vf-p1').value = $('#vf-p2').value = '';
    dlg.close();
    if (first) {
      FILE = { key, salt, name: '', dirty: false, keep: !only, src: only ? 'new' : 'save' };
      location.hash = 'setup';
    }
    if (only) {
      try {
        for (const k of ngKeys()) localStorage.removeItem(k);
      } catch (x) {}
    }
    vfWrite(key, salt);
    if (wantOnly && !only)
      toast(
        'You already had data here, so it was kept. Once your file is saved, use “Keep nothing here” under Your data.',
      );
  };
}

function vfOpenDialog() {
  lastFocus = document.activeElement;
  dlg.innerHTML = `<form id="vfo"><h2 id="dlgt">Open my data file</h2><p class="small">Pick your <b>.nextgig</b> file and enter its passphrase. Everything loads on this device only; the file is never uploaded.</p><label>Data file<input id="vf-f" type="file" accept=".nextgig,application/octet-stream,application/json" required></label><label>Passphrase<input id="vf-p" type="password" autocomplete="current-password" required></label><label class="chk"><input type="checkbox" id="vf-keep"><span>Also keep a copy ${mode === 'cloud' ? 'in my Claude login' : 'in this browser'}. Leave this off on a shared computer: then nothing stays here when you close the page.</span></label><p class="note">What is on this page now is replaced by the file${mode === 'cloud' || localStorage.getItem(KEY) ? ', for this visit. Your saved copy here is not changed unless you tick the box above' : ''}.</p><p class="small" id="vf-err" role="alert" style="color:var(--acc)"></p><div class="row"><button class="pri" type="submit">Open</button><button type="button" id="vf-x">Cancel</button></div></form>`;
  dlg.showModal();
  let replaceOk = false;
  $('#vf-x').onclick = () => dlg.close();
  $('#vf-keep').onchange = () => {
    replaceOk = false;
  };
  $('#vfo').onsubmit = async (e) => {
    e.preventDefault();
    const f = $('#vf-f').files[0],
      pw = $('#vf-p').value,
      keep = $('#vf-keep').checked,
      er = $('#vf-err');
    if (!f) {
      er.textContent = 'Pick your data file.';
      return;
    }
    if (f.size > VF_MAX) {
      er.textContent = 'That file is too large to be a Next Gig data file.';
      return;
    }
    er.textContent = 'Unlocking…';
    try {
      const r = await vfOpen(await f.text(), pw);
      if (keep && !FILE && !ngEmpty() && !replaceOk) {
        let same = false;
        try {
          const fs = fix(JSON.parse(JSON.stringify(r.state)));
          same =
            JSON.stringify(fs.jobs) === JSON.stringify(S.jobs) &&
            JSON.stringify(fs.profile) === JSON.stringify(S.profile);
        } catch (x) {}
        if (!same) {
          replaceOk = true;
          er.textContent =
            'Careful: ' +
            (mode === 'cloud' ? 'your Claude login' : 'this browser') +
            ' already has Next Gig data, which may be newer than this file. Opening with “Also keep a copy” replaces it. To keep it, cancel and save a data file from Your data first. Press Open again to replace it.';
          return;
        }
      }
      $('#vf-p').value = '';
      const ok = vfLoad(r, f.name, keep);
      if (!ok) {
        er.textContent = 'The file opened, but its contents did not check out. Nothing was loaded.';
        return;
      }
      dlg.close();
      location.hash = 'today';
      render();
      toast(
        keep
          ? 'Your data is loaded and kept here too.'
          : 'Your data is loaded for this visit. Nothing is kept here; save your file before you close.',
      );
    } catch (x) {
      er.textContent = x.message || 'Could not open that file. Nothing was loaded.';
    }
  };
}
function vfLoad(r, name, keep) {
  const prev = [S, LIB, BUD, FILE];
  try {
    const n = fix(r.state);
    n.sample = false;
    S = n;
    LIB = cleanLib(Array.isArray(r.lib) ? r.lib : []).sort((a, b) => (a.d < b.d ? 1 : -1));
    BUD = budExpire(cleanBud(r.bud), BKA, !!keep);
    FILE = {
      key: r.key,
      salt: r.salt,
      iter: r.iter,
      name: String(name).slice(0, 120),
      dirty: false,
      keep: !!keep,
      src: 'open',
    };
    for (const k of Object.keys(V)) V[k]();
  } catch (e) {
    [S, LIB, BUD, FILE] = prev;
    return false;
  }
  PARSE = null;
  PQ = [];
  FOUND = null;
  if (keep) {
    save();
    vfReplaceLib();
    budSave();
    FILE.dirty = false;
  }
  return true;
}
async function vfReplaceLib() {
  if (mode === 'cloud' && DBC) {
    const ids = new Set(LIB.map((d) => 'lib_' + d.id));
    try {
      const ls = await DBC.get();
      await Promise.allSettled(
        (ls.docs || [])
          .filter((x) => String(x.id).startsWith('lib_') && !ids.has(String(x.id)))
          .map((x) => DBC.doc(x.id).delete()),
      );
    } catch (e) {}
    for (const d of LIB)
      DBC.doc('lib_' + d.id)
        .set({ json: JSON.stringify(d) })
        .catch(() => {});
    return;
  }
  try {
    localStorage.setItem(LIBKEY, JSON.stringify(LIB));
  } catch (e) {
    toast('This browser is out of room for documents');
  }
}
async function vfForgetStored() {
  try {
    for (const k of ngKeys()) localStorage.removeItem(k);
  } catch (e) {}
  if (mode === 'cloud' && DBC) {
    clearTimeout(stT);
    stT = null;
    try {
      const ls = await DBC.get();
      const rr = await Promise.allSettled((ls.docs || []).map((x) => DBC.doc(x.id).delete()));
      return rr.every((x) => x.status === 'fulfilled');
    } catch (e) {
      return false;
    }
  }
  return true;
}
function vfClose() {
  FILE = null;
  MAIL = null;
  S = blank();
  LIB = [];
  BUD = { ph: [], li: [], at: 0 };
  PARSE = null;
  PQ = [];
  FOUND = null;
  main.innerHTML = '';
  try {
    sessionStorage.setItem('ng-closed', '1');
  } catch (e) {}
  location.replace(location.pathname + location.search + '#start');
  location.reload();
}
function fileBar() {
  if (!FILE || DEMO) return '';
  return `<section class="panel" role="region" aria-label="Your data file" style="margin-bottom:16px;border:2px solid var(--blue)"><p style="margin:0"><b>Working from your data file</b>${FILE.name ? ' ' + esc(FILE.name) : ''}. ${FILE.keep ? (mode === 'cloud' ? 'A copy is also kept in your Claude login.' : 'A copy is also kept in this browser.') : 'Nothing is kept in this browser or your account.'}</p><p class="small" id="fbstate" style="margin:4px 0 8px">${FILE.dirty ? esc(dirtyText()) : 'Your file is up to date.'}</p><div class="row"><button class="mini pri" data-a="vfsave" ${vfBusy ? 'disabled' : ''}>${vfBusy ? 'Saving…' : 'Save my data file'}</button>${FILE.keep ? `<button class="mini ghost" data-a="vfonly" data-step="0">Keep nothing here</button><button class="mini ghost" data-a="vfdetach">Stop using the file</button>` : `<button class="mini ghost" data-a="vfclose" data-step="0">Close and forget</button>`}</div></section>`;
}
window.addEventListener('beforeunload', (e) => {
  if (FILE && !FILE.keep && FILE.dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});
// Phones close background tabs without beforeunload (issue #49): when the page comes back with unsaved file-only changes, say so.
let hidAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hidAt = Date.now();
    flushCloud();
    return;
  }
  if (FILE && !FILE.keep && FILE.dirty && hidAt && Date.now() - hidAt > 5000) {
    const n = document.getElementById('fbstate');
    if (n) n.textContent = dirtyText();
    toast(dirtyText());
  }
});
// Ask the browser not to clear saved data when space runs low or after days unused (Safari). Best effort; some browsers ignore it.
var persistAsked = false;
function askPersist() {
  if (persistAsked) return;
  persistAsked = true;
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {}
}
