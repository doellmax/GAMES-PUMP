import { el, modal, stars, fmtTime } from '../ui.js';
import * as store from '../state.js';
import { sfx } from '../audio.js';

// Standard scene header with objective + HUD slots.
export function sceneHead(title, huds = []) {
  return el('div', { class: 'scene-head' }, [
    el('h2', { text: title }),
    el('div', { class: 'meta' }, huds),
  ]);
}

export function hud(label, value, kind = '') {
  const b = el('b', { text: value });
  const node = el('div', { class: `hud ${kind}` }, [`${label} `, b]);
  node._set = (v, k) => { b.textContent = v; if (k != null) node.className = `hud ${k}`; };
  return node;
}

export function objective(text) {
  return el('div', { class: 'objective' }, [el('span', { class: 'i', text: '🎯' }), el('div', { html: text })]);
}

// Result modal shown at end of a level. Persists progress.
export function showResult({ levelId, nextId, title, score, stars: st, rows = [], mttr = 0, wiringErrors = 0, fatalViolations = 0, go }) {
  const res = store.completeLevel(levelId, { score, stars: st, mttr, wiringErrors, fatalViolations });
  st >= 3 ? sfx.win() : sfx.good();

  const card = el('div', { class: 'card result' }, [
    el('div', { class: 'big', style: { fontSize: '44px' }, text: st >= 3 ? '🏆' : st >= 1 ? '✅' : '🛠️' }),
    el('h3', { text: title }),
    stars(st),
    el('div', { class: 'score', text: score.toLocaleString('id') }),
    el('div', { style: { color: 'var(--ink-mute)', fontSize: '13px' }, text: res.newBest ? '🎉 Rekor skor baru!' : `Rekor: ${store.levelProgress(levelId).high_score.toLocaleString('id')}` }),
    el('div', { class: 'rows' }, [
      ...rows.map((r) => el('div', { class: `r ${r.kind || ''}` }, [el('span', { text: r.label }), el('span', { text: r.value })])),
      mttr ? el('div', { class: 'r' }, [el('span', { text: 'MTTR (waktu perbaikan)' }), el('span', { text: fmtTime(mttr) })]) : null,
    ]),
    el('div', { class: 'actions' }, [
      el('button', { class: 'btn ghost', text: '↻ Ulangi', onclick: () => { m.close(); go(levelId); } }),
      nextId && store.isUnlocked(nextId)
        ? el('button', { class: 'btn', text: 'Level Berikutnya →', onclick: () => { m.close(); go(nextId); } })
        : el('button', { class: 'btn', text: 'Kembali ke Menu', onclick: () => { m.close(); go('menu'); } }),
    ]),
  ]);
  const m = modal(card);
  return m;
}

// Full-screen consequence FX (water hammer / cavitation / vibration).
export function consequence({ emoji, title, text, onClose, shake = false, red = false }) {
  const card = el('div', { class: 'card fx-card' }, [
    el('div', { class: 'big', text: emoji }),
    el('h3', { text: title }),
    el('p', { html: text }),
    el('button', { class: 'btn amber', text: 'Mengerti, perbaiki', onclick: () => { ov.remove(); onClose && onClose(); } }),
  ]);
  const ov = el('div', { class: 'fx-overlay' + (red ? ' redflash' : '') }, [card]);
  document.body.append(ov);
  if (shake) { document.getElementById('app').classList.add('shake'); setTimeout(() => document.getElementById('app').classList.remove('shake'), 600); }
  return ov;
}
