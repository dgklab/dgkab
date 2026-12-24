// The loading screen: a tree that grows while the title is made ready. It is
// part of index.html, so that it is there before anything else has arrived, and
// a few lines there count the files. This is the rest of the way: it is taken
// away once the whole title screen, picture and all, has been drawn behind it.
const at = () => document.querySelector('#loading');

// How far it has come, 0..1. Never backwards. `last`: one long piece is left, that
// says nothing of how far it is, so the bar goes slowly.
export function loadedTo(p, last = false) { const l = at(); if (l && last) l.classList.add('last'); if (l && p > (+l.dataset.p || 0)) { l.dataset.p = p; l.style.setProperty('--p', p); } }
// Something to read instead, when it cannot go on.
export function loadingSays(text) { const l = at(); if (!l) return; l.classList.add('stuck'); l.querySelector('p').textContent = text; }
export function loadingDone(after = () => {}) {
  const l = at(); if (!l || l.classList.contains('away')) return after();
  loadedTo(1); l.classList.add('away');
  document.querySelector('.boot-inner')?.removeAttribute('inert');
  setTimeout(() => { l.remove(); after(); }, 750);
}
