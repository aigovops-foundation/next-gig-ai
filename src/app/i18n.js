/* ---------- Spanish edition (#68, ADR 0018) ----------
   The app is written in English. When a member picks Español, this module swaps the
   words on screen for Spanish from a fixed dictionary (src/content/es.json, translated by
   Claude and labelled as AI-translated). It only touches text the app wrote: text nodes
   and the placeholder, aria-label and title attributes. It never touches what is typed in
   a form field, never sends anything anywhere, and switching back restores the English
   exactly. The choice is kept in this browser only. */
const LANG_KEY = 'aigovops-nextgig-lang';
const ES_DICT = /*{{content:es}}*/ {};
const I18N_ATTRS = ['placeholder', 'aria-label', 'title'];
// Never translated: code, anything a member types (form fields, editable text), an option
// whose text is also its value, anything marked data-noi18n or translate="no", and the draft
// boxes (.out): their Copy buttons copy the English draft, so the preview must show the same.
const I18N_OUT = '[data-noi18n],[translate="no"],[contenteditable],.out';
const I18N_NOTEXT = 'script,style,textarea,option:not([value])';
const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const MON_EN_RE = new RegExp('\\b(' + MON_EN.join('|') + ')\\b', 'g'),
  MON_ES_RE = new RegExp('\\b(' + MON_ES.join('|') + ')\\b', 'g');
let LANG = 'en';
try {
  if (localStorage.getItem(LANG_KEY) === 'es') LANG = 'es';
} catch (_) {}
// A second, looser table: the same sentence with any number or month in it. It is used
// only when a sentence has no exact entry, and only for entries whose numbers and months
// come out in the same order in both languages, so "3 of 23 steps done." finds
// "0 of 23 steps done." and keeps the 3.
const ES_LOOSE = (() => {
  const m = new Map(),
    num = /\d+(?:[.,]\d+)*/g;
  for (const [en, es] of Object.entries(ES_DICT)) {
    if (!/\d|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.test(en)) continue;
    const ne = en.match(num) || [],
      ns = es.match(num) || [],
      me = [...en.matchAll(MON_EN_RE)].map((x) => MON_EN.indexOf(x[1])),
      ms = [...es.matchAll(MON_ES_RE)].map((x) => MON_ES.indexOf(x[1]));
    if (ne.join('|') !== ns.join('|') || me.join('|') !== ms.join('|')) continue;
    const k = en.replace(num, '\u0001').replace(MON_EN_RE, '\u0002');
    if (!m.has(k)) m.set(k, es.replace(num, '\u0001').replace(MON_ES_RE, '\u0002'));
  }
  return m;
})();
function esText(s) {
  const t = s.replace(/\s+/g, ' ').trim();
  if (!t) return null;
  let v = Object.prototype.hasOwnProperty.call(ES_DICT, t) ? ES_DICT[t] : null;
  if (v == null) {
    const nums = t.match(/\d+(?:[.,]\d+)*/g) || [],
      mons = [...t.matchAll(MON_EN_RE)].map((x) => MON_ES[MON_EN.indexOf(x[1])]);
    if (nums.length || mons.length) {
      const k = t.replace(/\d+(?:[.,]\d+)*/g, '\u0001').replace(MON_EN_RE, '\u0002'),
        w = ES_LOOSE.get(k);
      if (w != null) {
        let i = 0,
          j = 0;
        v = w.replace(/\u0001/g, () => nums[i++]).replace(/\u0002/g, () => mons[j++]);
      }
    }
  }
  if (v == null || v === t) return null;
  const a = s.match(/^\s*/)[0],
    z = s.match(/\s*$/)[0];
  return a + v + z;
}
// What each node said in English, and what this module put there, so English can come
// back exactly and so text the app rewrites later is picked up as new English.
const I18N_TXT = new WeakMap(),
  I18N_ATT = new WeakMap();
function skipI18n(el) {
  return !el || !!el.closest(I18N_OUT) || el.matches(I18N_NOTEXT);
}
function trNode(n) {
  if (n.nodeType === 3) {
    if (skipI18n(n.parentElement)) return;
    const r = I18N_TXT.get(n);
    if (LANG === 'es') {
      if (r && n.data === r.es) return;
      const es = esText(n.data);
      if (es != null) {
        I18N_TXT.set(n, { en: n.data, es });
        n.data = es;
      } else I18N_TXT.delete(n);
    } else if (r) {
      if (n.data === r.es) n.data = r.en;
      I18N_TXT.delete(n);
    }
    return;
  }
  if (n.nodeType !== 1 || n.closest(I18N_OUT)) return;
  trAttrs(n);
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (x) =>
      x.nodeType === 1 && x.matches(I18N_OUT) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  let x;
  while ((x = w.nextNode())) {
    if (x.nodeType === 3) trNode(x);
    else trAttrs(x);
  }
}
function trAttrs(el) {
  for (const a of I18N_ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const cur = el.getAttribute(a);
    let m = I18N_ATT.get(el);
    const r = m && m[a];
    if (LANG === 'es') {
      if (r && cur === r.es) continue;
      const es = esText(cur);
      if (es != null) {
        m = m || {};
        m[a] = { en: cur, es };
        I18N_ATT.set(el, m);
        el.setAttribute(a, es);
      } else if (r) delete m[a];
    } else if (r) {
      if (cur === r.es) el.setAttribute(a, r.en);
      delete m[a];
    }
  }
}
const I18N_OBS = new MutationObserver((recs) => {
  I18N_OBS.disconnect();
  try {
    for (const r of recs) {
      if (r.type === 'childList') r.addedNodes.forEach(trNode);
      else if (r.type === 'characterData') trNode(r.target);
      else if (r.type === 'attributes') trAttrs(r.target);
    }
  } finally {
    i18nWatch();
  }
});
function i18nWatch() {
  if (LANG === 'es')
    I18N_OBS.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: I18N_ATTRS,
    });
}
function paintLang() {
  document.documentElement.lang = LANG;
  const b = document.getElementById('langtog');
  if (b) {
    b.textContent = LANG === 'es' ? 'English' : 'Español';
    b.lang = LANG === 'es' ? 'en' : 'es';
    b.setAttribute('aria-label', LANG === 'es' ? 'Switch to English' : 'Cambiar a español');
  }
  const note = document.getElementById('i18nnote');
  if (note) note.hidden = LANG !== 'es';
}
function setLang(l) {
  LANG = l === 'es' ? 'es' : 'en';
  try {
    LANG === 'es' ? localStorage.setItem(LANG_KEY, 'es') : localStorage.removeItem(LANG_KEY);
  } catch (_) {}
  I18N_OBS.disconnect();
  trNode(document.body);
  paintLang();
  i18nWatch();
}
// The guided interview shows its choices in Spanish; a typed answer that is exactly one of
// those Spanish labels picks that choice, which is still saved in English.
function esPick(v, opts) {
  if (LANG !== 'es') return -1;
  v = String(v || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!v) return -1;
  return opts.findIndex((o) => {
    const t = esText(String(o));
    return t != null && t.trim().toLowerCase() === v;
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#langtog');
  if (b) setLang(LANG === 'es' ? 'en' : 'es');
});
paintLang();
if (LANG === 'es') {
  trNode(document.body);
  i18nWatch();
}
