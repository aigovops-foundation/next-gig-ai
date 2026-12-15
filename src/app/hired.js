/* ---------- hired story ---------- */
function storyText() {
  const st = S.story || {},
    at = st.company && st.showCo ? ' at ' + st.company : '',
    role = st.role || 'a new role',
    how = st.how ? '\n\n' + st.how : '',
    link = `\n\nNext Gig, the free kit I used: ${APP_URL}?src=hire_card\n\n#AIGovOps #NeverSearchAlone`;
  if (st.tone === 'proud')
    return `I'm excited to share that I'm starting as ${role}${at}. The AIGovOps community helped me land it.${how}${link}`;
  if (st.tone === 'forward')
    return `I just landed my next role as ${role}${at}, with a lot of help from the AIGovOps community. Now it's my turn: if you're searching, message me for ten minutes of wisdom, and the coffee is on me.${how}${link}`;
  return `The AIGovOps community helped me land my next role. I'm starting as ${role}${at}, and I didn't search alone: my pod, my coffee mentors and a lot of warm intros made it happen.${how}${link}`;
}
function inviteText(name) {
  const P = S.pod;
  return `Hi ${String(name || 'there').split(' ')[0]}, I'm starting a small job-search pod${P.name ? ' (' + P.name + (P.cadence ? ', ' + P.cadence : '') + ')' : ''}: four to six people, 45 minutes a week, swapping leads, intros and honest feedback. Would you like to join? We use Next Gig, a free kit from the AIGovOps community: ${APP_URL}?src=pod_invite`;
}
function drawCard() {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 627;
  const g = c.getContext('2d'),
    st = S.story || {},
    p = S.profile;
  g.fillStyle = '#0b1f4b';
  g.fillRect(0, 0, 1200, 630);
  g.fillStyle = '#e0115f';
  g.beginPath();
  g.arc(1080, 120, 260, 0, 7);
  g.fill();
  g.fillStyle = '#ff5c95';
  g.beginPath();
  g.arc(1080, 120, 150, 0, 7);
  g.fill();
  g.strokeStyle = '#8fb3ff';
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(80, 520);
  g.lineTo(1120, 520);
  g.stroke();
  [80, 288, 496, 704, 912, 1120].forEach((x, i) => {
    g.fillStyle = i === 5 ? '#e0115f' : '#0b1f4b';
    g.beginPath();
    g.arc(x, 520, i === 5 ? 26 : 16, 0, 7);
    g.fill();
    g.strokeStyle = i === 5 ? '#ffffff' : '#8fb3ff';
    g.lineWidth = 6;
    g.stroke();
  });
  g.fillStyle = '#ffffff';
  g.font = '800 120px "Red Hat Display", system-ui, sans-serif';
  g.fillText('Hired.', 80, 200);
  g.font = '700 46px "Red Hat Display", system-ui, sans-serif';
  const line = (st.role || p.target || '') + (st.company && st.showCo ? ' at ' + st.company : '');
  g.fillText(line.length > 44 ? line.slice(0, 43) + '…' : line, 80, 290);
  g.font = '500 34px "Red Hat Text", system-ui, sans-serif';
  g.fillStyle = '#c9d4f2';
  g.fillText((st.showName && p.name ? p.name + ' · ' : '') + 'Never search alone with AIGovOps', 80, 360);
  g.fillStyle = '#ff6fa0';
  g.font = '700 30px "Red Hat Text", system-ui, sans-serif';
  g.fillText('claude.ai/artifact/CDGJ3qaNFpi51WZoGndX3w', 80, 440);
  return c;
}
async function saveCard() {
  const c = drawCard();
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const name = 'hired-with-aigovops.png';
  try {
    const dl = await Promise.race([cap('downloads'), new Promise((r) => setTimeout(() => r(null), 1500))]);
    if (dl) {
      await dl.save({ filename: name, data: blob });
      toast('Card saved');
      return;
    }
  } catch (e) {}
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Card downloaded');
  } catch (e) {
    toast('Download is not available here');
  }
}
function storyHtml() {
  const st = S.story || {};
  if (!S.jobs.some((j) => j.hired) && !st.role) return '';
  return `<section class="panel" style="grid-column:1/-1"><h3>You're hired. Tell the story when you're ready</h3><p class="small" style="margin-top:0">Every story helps the next person. Pick a tone, check the preview, then copy and post it yourself.</p><div class="row" style="margin-bottom:10px">${[
    ['grateful', 'Grateful'],
    ['proud', 'Proud'],
    ['forward', 'Pay it forward'],
  ]
    .map(
      ([k, l]) =>
        `<button class="mini ${(st.tone || 'grateful') === k ? 'pri' : ''}" data-a="tone" data-t="${k}">${l}</button>`,
    )
    .join(
      '',
    )}</div><div class="two"><label>New role<input id="st-role" data-st="role" value="${esc(st.role || '')}"></label><label>Company<input id="st-co" data-st="company" value="${esc(st.company || '')}"></label></div><label class="chk"><input type="checkbox" id="st-show" data-stc="showCo" ${st.showCo ? 'checked' : ''}><span>Name the employer (check they are happy with that first)</span></label><label class="chk"><input type="checkbox" id="st-name" data-stc="showName" ${st.showName ? 'checked' : ''}><span>Put my name on the card</span></label><label>How the community helped, in your words<textarea id="st-how" data-st="how" placeholder="My pod caught a typo in my portfolio, and a coffee mentor referred me.">${esc(st.how || '')}</textarea></label>
<p class="small" style="margin:0">Preview</p><div class="out" id="storyout">${esc(storyText())}</div><div class="row"><button class="pri mini" data-a="copystory">Copy post</button><button class="mini" data-a="storyshare" data-w="li">Open LinkedIn</button><button class="mini" data-a="storyshare" data-w="x">Open X</button><button class="mini" data-a="card">Download “Hired” card</button></div><p class="note">Copy, then press Post yourself. Nothing posts for you.</p></section>`;
}
