import { el, svg, clear, toast, fmtTime } from '../ui.js';
import { sfx } from '../audio.js';
import { ANATOMY } from '../data.js';
import { pumpCutaway } from '../art.js';
import { sceneHead, hud, objective, showResult } from './common.js';

export function renderEasy(root, { go }) {
  const comps = shuffle([...ANATOMY]);
  const placed = new Set();
  let wrong = 0;
  const start = Date.now();

  const hTime = hud('⏱️', '0:00');
  const hDone = hud('Komponen', `0/${comps.length}`);
  root.append(sceneHead('Level 1 · X-Ray Anatomi Pompa', [hTime, hDone]));

  root.append(objective('Seret setiap <b>nama komponen</b> ke lokasi yang benar pada pompa transparan (mode X-Ray). Referensi: Impeller, Mechanical Seal (API 682), Bearing (ISO 15), Shaft & Coupling, Wear Ring.'));

  const stage = el('div', { class: 'stage' });

  // --- Left: X-ray pump with hotspots ---
  const board = svg('svg', { viewBox: '0 0 100 100', class: 'xray-svg' });
  board.append(svg('rect', { x: 0, y: 0, width: 100, height: 100, fill: 'transparent' }));
  board.append(pumpCutaway());
  const hotspots = {};
  for (const c of ANATOMY) {
    const g = svg('g', { class: 'hotspot', dataset: undefined });
    g.dataset.id = c.id;
    g.append(svg('circle', { class: 'hit', cx: c.x, cy: c.y, r: 6 }));
    g.append(svg('text', { class: 'num', x: c.x, y: c.y + 1.5, text: '?' }));
    board.append(g);
    hotspots[c.id] = g;
  }
  const mainPanel = el('div', { class: 'card panel-main' }, [el('div', { class: 'xray-wrap' }, [board])]);

  // --- Right: draggable tokens ---
  const tokenWrap = el('div', { class: 'tokens' });
  const sidePanel = el('div', { class: 'card panel-side' }, [
    el('h4', { text: 'Label Komponen' }),
    el('p', { style: { color: 'var(--ink-dim)', fontSize: '13px', marginBottom: '12px', lineHeight: '1.5' }, text: 'Seret ke titik bertanda “?”. Salah tempat menambah waktu.' }),
    tokenWrap,
    el('div', { style: { marginTop: '16px' } }, [
      el('button', { class: 'btn ghost', text: '💡 Petunjuk', onclick: hintAll }),
    ]),
  ]);

  const tokenNodes = {};
  for (const c of comps) {
    const tk = el('div', { class: 'token', dataset: { id: c.id } }, [
      c.name, el('small', { text: c.hint }),
    ]);
    enableDrag(tk, c);
    tokenWrap.append(tk);
    tokenNodes[c.id] = tk;
  }

  stage.append(mainPanel, sidePanel);
  root.append(stage);

  const timer = setInterval(() => { hTime._set(fmtTime((Date.now() - start) / 1000)); }, 500);

  // --- pointer drag implementation (mouse + touch) ---
  function enableDrag(tk, comp) {
    tk.addEventListener('pointerdown', (e) => {
      if (placed.has(comp.id)) return;
      e.preventDefault();
      sfx.click();
      tk.classList.add('dragging');
      const ghost = tk.cloneNode(true);
      ghost.classList.add('ghost');
      Object.assign(ghost.style, { position: 'fixed', pointerEvents: 'none', zIndex: 999, opacity: '0.95', transform: 'scale(1.03)', margin: 0 });
      document.body.append(ghost);
      const move = (ev) => {
        ghost.style.left = (ev.clientX - 40) + 'px';
        ghost.style.top = (ev.clientY - 20) + 'px';
        const hs = hotspotAt(ev.clientX, ev.clientY);
        highlight(hs);
      };
      const up = (ev) => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        ghost.remove();
        tk.classList.remove('dragging');
        highlight(null);
        const hs = hotspotAt(ev.clientX, ev.clientY);
        if (hs && hs.dataset.id === comp.id) drop(comp);
        else if (hs) { wrong++; sfx.error(); toast('Bukan di situ — coba lagi', 'err'); }
      };
      move(e);
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
  }

  function hotspotAt(x, y) {
    const target = document.elementFromPoint(x, y);
    if (!target) return null;
    const g = target.closest('.hotspot');
    if (!g || placed.has(g.dataset.id)) return null;
    return g;
  }
  let lastHi = null;
  function highlight(g) {
    if (lastHi && lastHi !== g) lastHi.classList.remove('over');
    if (g) g.classList.add('over');
    lastHi = g;
  }

  function drop(comp) {
    placed.add(comp.id);
    sfx.place();
    const g = hotspots[comp.id];
    g.classList.remove('over'); g.classList.add('filled');
    clear(g);
    g.append(svg('circle', { class: 'hit', cx: comp.x, cy: comp.y, r: 6 }));
    g.append(svg('text', { class: 'lbl', x: comp.x, y: comp.y + 1.4, text: shortName(comp.name) }));
    tokenNodes[comp.id].classList.add('done');
    hDone._set(`${placed.size}/${comps.length}`);
    if (placed.size === ANATOMY.length) finish();
  }

  function hintAll() {
    sfx.beep();
    for (const c of ANATOMY) if (!placed.has(c.id)) {
      hotspots[c.id].querySelector('.num').textContent = String(ANATOMY.indexOf(c) + 1);
    }
    toast('Petunjuk: nomor menandai urutan aliran fluida → poros', 'info');
  }

  function finish() {
    clearInterval(timer);
    const secs = (Date.now() - start) / 1000;
    let score = 1000 - Math.round(secs * 6) - wrong * 120;
    score = Math.max(200, score);
    let st = 3;
    if (wrong > 0 || secs > 40) st = 2;
    if (wrong > 2 || secs > 75) st = 1;
    setTimeout(() => showResult({
      levelId: 'easy', nextId: 'medium', title: 'Anatomi Dikuasai!', score, stars: st, mttr: secs, wiringErrors: 0,
      rows: [
        { label: 'Komponen benar', value: `${ANATOMY.length}/${ANATOMY.length}`, kind: 'good' },
        { label: 'Salah tempat', value: String(wrong), kind: wrong ? 'bad' : 'good' },
      ], go,
    }), 500);
  }
}

function shortName(n) { return n.split(' ')[0].replace('Mechanical', 'Seal'); }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
