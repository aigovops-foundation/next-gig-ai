/* ---------- offline copy and updates (GitHub Pages build only, ADR 0017) ---------- */
function swUpdateBar(w) {
  if (document.getElementById('swup')) return;
  const b = document.createElement('div');
  b.id = 'swup';
  b.className = 'updbar';
  b.setAttribute('role', 'status');
  b.innerHTML =
    '<span>A new version of Next Gig is ready.</span> <button type="button" class="mini pri">Reload</button> <button type="button" class="mini ghost">Later</button>';
  const [go, later] = b.querySelectorAll('button');
  go.onclick = () => {
    if (FILE && FILE.dirty) {
      toast('Save your data file first (Your data), then press Reload.');
      return;
    }
    swReload = true;
    w.postMessage('ng-update');
  };
  later.onclick = () => b.remove();
  document.body.appendChild(b);
}
let swReload = false;
function swStart() {
  if (!window.NG_LITE || !('serviceWorker' in navigator) || window.top !== window) return;
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => {
    if (swReload) location.reload();
  });
  sw.register('sw.js')
    .then((r) => {
      if (r.waiting && sw.controller) swUpdateBar(r.waiting);
      r.addEventListener('updatefound', () => {
        const w = r.installing;
        if (w)
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && sw.controller) swUpdateBar(w);
          });
      });
    })
    .catch(() => {});
}
