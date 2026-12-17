/* ---------- voice ---------- */
let DICT = null,
  REC = null,
  VO = null,
  listening = false;
const voiceNote = () =>
  (DICT
    ? 'Your speech is turned into text by Claude’s dictation, through your Claude account.'
    : 'Your speech is turned into text by your browser’s or device’s speech service. Depending on the browser, the audio may go to its maker to be processed (Chrome uses Google’s service, Safari uses Apple’s).') +
  ' Questions are read aloud in a recorded voice that comes with the app (made once with ElevenLabs; nothing you say or type goes to ElevenLabs). Anything else is read by Claude’s text-to-speech inside Claude, or by your device’s own voice. Prefer not to speak? Type your answer in the box instead.';
cap('dictation').then((d) => {
  DICT = d;
  const n = document.getElementById('vnote');
  if (n) n.textContent = voiceNote();
});
// ADR 0020: the app's fixed questions, recorded once with ElevenLabs and shipped with the app, keyed
// by their exact English text. The build fills this in; the page only plays the files.
const VCLIPS = /*{{voice-clips}}*/ {};
let VAUD = null,
  SAYN = 0; // bumped by every say() and stopSay(), so a stopped or replaced line reports false
function playClip(t) {
  const k = String(t).replace(/\s+/g, ' ').trim();
  if (LANG !== 'en' || !Object.hasOwn(VCLIPS, k)) return null;
  stopSay();
  return new Promise((r) => {
    try {
      const a = new Audio(VCLIPS[k]);
      VAUD = a;
      a.onended = () => r(true);
      a.onpause = () => r(a.ended); // paused before the end: stopped, not finished
      a.onerror = () => r(false);
      a.play().catch(() => r(false));
    } catch (e) {
      r(false);
    }
  });
}
// Resolves true when the line was read to the end, false when it was stopped or replaced, so
// callers (the guide) don't open the microphone for a question that is no longer showing.
async function say(t) {
  const clip = playClip(t);
  const n = ++SAYN;
  // A recorded line if there is one; if it can't play (blocked, offline), fall through to a voice.
  if (clip && (await clip)) return n === SAYN;
  if (n !== SAYN) return false;
  const tt = await cap('tts');
  if (n !== SAYN) return false;
  if (tt) {
    try {
      await tt.speak(String(t).slice(0, 1900));
    } catch (e) {}
    return n === SAYN;
  }
  if ('speechSynthesis' in window) {
    await new Promise((r) => {
      try {
        const u = new SpeechSynthesisUtterance(t);
        u.onend = r;
        u.onerror = r;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } catch (e) {
        r();
      }
    });
  }
  return n === SAYN;
}
function stopSay() {
  SAYN++;
  if (VAUD) {
    try {
      VAUD.pause();
    } catch (e) {}
    VAUD = null;
  }
  cap('tts').then((tt) => {
    try {
      tt && tt.stop();
    } catch (e) {}
  });
  try {
    speechSynthesis.cancel();
  } catch (e) {}
}
let micCb = null,
  dictWired = false;
function micStart(onText) {
  micCb = onText;
  if (DICT) {
    if (!dictWired) {
      dictWired = true;
      DICT.onFinal(({ text }) => {
        if (micCb) micCb(text);
      });
      DICT.onState(({ state }) => {
        listening = state === 'listening';
        const b = document.getElementById('vmic');
        if (b) b.textContent = listening ? 'Stop listening' : 'Answer by voice';
      });
    }
    DICT.start().catch(() => {
      toast('The microphone is not available');
    });
    return true;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    toast('Voice input is not available in this browser. Type your answer.');
    return false;
  }
  try {
    REC = new SR();
    REC.continuous = true;
    REC.interimResults = false;
    REC.lang = 'en-US';
    REC.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++)
        if (e.results[i].isFinal) onText(e.results[i][0].transcript);
    };
    REC.onend = () => {
      listening = false;
      const b = document.getElementById('vmic');
      if (b) b.textContent = 'Answer by voice';
    };
    REC.start();
    listening = true;
    return true;
  } catch (e) {
    toast('Voice input is not available here');
    return false;
  }
}
function micStop() {
  listening = false;
  if (DICT) {
    DICT.stop().catch(() => {});
  }
  if (REC) {
    try {
      REC.stop();
    } catch (e) {}
    REC = null;
  }
}
const VQ_PROFILE = [
  ['name', 'What is your first name?'],
  ['former', 'What was your most recent job title?'],
  ['years', 'How many years of experience do you have?'],
  ['domain', 'What industries or domains have you worked in?'],
  ['wins', 'Tell me three results you are proud of, with numbers if you have them.'],
  ['ai', 'What AI, machine learning or data skills do you have?'],
  ['certs', 'Which certifications do you hold?'],
  ['target', 'What role do you want next?'],
  ['want', 'What do you want most from your next job?'],
  ['email', 'What email do you use for job tools? You can also type it.'],
];
function voiceOpen(kind) {
  const qs =
    kind === 'iv'
      ? S.iv.map((x, i) => ({
          q: x.q,
          get: () => S.iv[i].answer || '',
          set: (v) => {
            S.iv[i].answer = v;
          },
        }))
      : VQ_PROFILE.map(([k, q]) => ({
          q,
          get: () => S.profile[k] || '',
          set: (v) => {
            S.profile[k] = k === 'years' ? (v.match(/\d+/) || [v])[0] : v;
          },
        }));
  if (!qs.length) {
    toast('Start a sit-down first to get questions');
    return;
  }
  VO = { kind, qs, i: 0 };
  drawVoice();
  say(qs[0].q);
}
function drawVoice() {
  if (!VO) return;
  const q = VO.qs[VO.i];
  dlg.innerHTML = `<h2 id="dlgt" style="font-size:20px">Voice mode · ${VO.i + 1} of ${VO.qs.length}</h2><p style="font:700 22px/1.25 'Red Hat Display',sans-serif;margin:0 0 12px">${esc(q.q)}</p><textarea id="vans" aria-label="Your answer" style="min-height:120px">${esc(q.get())}</textarea><p class="small">Tap “Answer by voice”, speak, then tap Next. You can edit the words.</p><p class="note" id="vnote">${esc(voiceNote())}</p><div class="row sp"><div class="row"><button class="pri" id="vmic" data-v="mic">${listening ? 'Stop listening' : 'Answer by voice'}</button><button data-v="again">Read it again</button></div><div class="row"><button class="ghost" data-v="back" ${VO.i ? '' : 'disabled'}>Back</button><button data-v="next">${VO.i === VO.qs.length - 1 ? 'Finish' : 'Next'}</button></div></div>`;
  if (!dlg.open) dlg.showModal();
}
function voiceSave() {
  const q = VO.qs[VO.i],
    t = document.getElementById('vans');
  if (t) q.set(t.value.trim());
}
dlg.addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]');
  if (!b || !VO) return;
  const v = b.dataset.v;
  if (v === 'mic') {
    if (listening) {
      micStop();
      b.textContent = 'Answer by voice';
    } else {
      stopSay();
      if (
        micStart((txt) => {
          const t = document.getElementById('vans');
          if (t) {
            t.value = (t.value ? t.value.trim() + ' ' : '') + txt.trim();
          }
        })
      )
        b.textContent = 'Stop listening';
    }
  }
  if (v === 'again') {
    micStop();
    say(VO.qs[VO.i].q);
  }
  if (v === 'back' || v === 'next') {
    micStop();
    voiceSave();
    save();
    if (v === 'next' && VO.i === VO.qs.length - 1) {
      const k = VO.kind;
      VO = null;
      dlg.close();
      stopSay();
      render();
      toast(k === 'iv' ? 'Answers saved. Keep the good ones.' : 'Profile filled in. Check it in Profile.');
      return;
    }
    VO.i += v === 'next' ? 1 : -1;
    drawVoice();
    say(VO.qs[VO.i].q);
  }
});
dlg.addEventListener('close', () => {
  if (VO) {
    micStop();
    stopSay();
    voiceSave();
    save();
    VO = null;
    render();
  }
});
