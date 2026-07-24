import { el, svg, clear, toast } from '../ui.js';
import { sfx } from '../audio.js';
import { sceneHead, hud, objective, showResult } from './common.js';

export function renderHMI(root, { go }) {
  const S = { start: Date.now(), view: 'front', seated: new Set(), pinchFixed: false, fumbles: 0 };
  const CONN = [
    { id: 'a', label: 'RS485 A (+)', x: 30, y: 30 },
    { id: 'b', label: 'RS485 B (−)', x: 30, y: 48 },
    { id: 'v+', label: '24V DC +', x: 30, y: 66 },
    { id: 'v-', label: '24V DC −', x: 30, y: 84 },
  ];

  const hStat = hud('Komunikasi', 'BLANK', 'danger');
  root.append(sceneHead('Bonus · HMI Kinco & Jalur RS485', [hStat]));
  root.append(objective('Layar HMI <b>blank</b> — komunikasi terputus. Putar pandangan ke <b>belakang pintu panel</b>, rapatkan semua konektor <b>RS485</b> & <b>power 24V DC</b>, dan bebaskan kabel yang <b>terjepit</b> di area cut-out sticker HMI yang presisi.'));

  const stage = el('div', { class: 'stage' });
  const mainPanel = el('div', { class: 'card panel-main' });
  const sidePanel = el('div', { class: 'card panel-side' }, [
    el('h4', { text: 'Checklist' }),
    el('div', { id: 'chk' }),
    el('div', { style: { marginTop: '16px' } }, [
      el('button', { class: 'btn ghost', id: 'flipBtn', style: { width: '100%' }, text: '🔄 Putar Pandangan', onclick: flip }),
    ]),
    el('div', { class: 'objective', style: { marginTop: '14px' }, html: '<span class="i">📌</span><div>Cut-out sticker HMI sangat presisi — kabel mudah terjepit di pinggiran potongan. Periksa area itu.</div>' }),
  ]);
  stage.append(mainPanel, sidePanel);
  root.append(stage);

  renderView();
  paintChecklist();

  function flip() { S.view = S.view === 'front' ? 'back' : 'front'; sfx.click(); renderView(); }

  function renderView() {
    clear(mainPanel);
    document.getElementById('flipBtn').textContent = S.view === 'front' ? '🔄 Lihat Belakang Pintu' : '🔄 Lihat Depan HMI';
    S.view === 'front' ? frontView() : backView();
  }

  function frontView() {
    const live = allDone();
    const box = svg('svg', { viewBox: '0 0 100 80', style: 'width:100%;max-width:520px;display:block;margin:0 auto' });
    // panel door
    box.append(svg('rect', { x: 4, y: 4, width: 92, height: 72, rx: 4, fill: '#0e2230', stroke: '#1f3f50' }));
    // HMI cut-out (precise sticker frame)
    box.append(svg('rect', { x: 24, y: 16, width: 52, height: 44, rx: 2, fill: '#05120a', stroke: live ? '#21d4a8' : '#c8102e', 'stroke-width': 1.4 }));
    box.append(svg('rect', { x: 22, y: 14, width: 56, height: 48, rx: 2.5, fill: 'none', stroke: '#2b5266', 'stroke-width': 0.6, 'stroke-dasharray': '2 1.5' }));
    if (live) {
      box.append(svg('text', { x: 50, y: 28, 'text-anchor': 'middle', fill: '#21d4a8', 'font-size': 5, 'font-weight': 700, text: 'WILO PUMP · RUN' }));
      box.append(svg('text', { x: 50, y: 38, 'text-anchor': 'middle', fill: '#7dffb0', 'font-size': 3.6, 'font-family': 'monospace', text: 'Q=118 m³/h  H=42m' }));
      box.append(svg('text', { x: 50, y: 46, 'text-anchor': 'middle', fill: '#7dffb0', 'font-size': 3.6, 'font-family': 'monospace', text: 'P=15kW  RS485 ✓' }));
      box.append(svg('circle', { cx: 32, cy: 53, r: 1.6, fill: '#38d17a' }));
    } else {
      box.append(svg('text', { x: 50, y: 40, 'text-anchor': 'middle', fill: '#334', 'font-size': 5, 'font-family': 'monospace', text: 'NO SIGNAL' }));
    }
    mainPanel.append(box);
    mainPanel.append(el('p', { style: { textAlign: 'center', color: 'var(--ink-dim)', fontSize: '13.5px', marginTop: '12px' }, text: live ? '✅ HMI menyala — komunikasi pulih!' : 'Layar tetap blank. Periksa koneksi di belakang pintu.' }));
    if (live && !S._finished) { S._finished = true; setTimeout(finish, 700); }
  }

  function backView() {
    const box = svg('svg', { viewBox: '0 0 100 80', style: 'width:100%;max-width:520px;display:block;margin:0 auto' });
    box.append(svg('rect', { x: 4, y: 4, width: 92, height: 72, rx: 4, fill: '#0b1a24', stroke: '#1f3f50' }));
    box.append(svg('text', { x: 50, y: 11, 'text-anchor': 'middle', fill: '#64808f', 'font-size': 3.4, text: 'BELAKANG PINTU — TERMINAL HMI' }));
    // sticker cut-out edge from behind
    box.append(svg('rect', { x: 55, y: 18, width: 34, height: 44, rx: 2, fill: '#0e2230', stroke: '#2b5266', 'stroke-width': 0.6 }));
    box.append(svg('text', { x: 72, y: 16, 'text-anchor': 'middle', fill: '#4a6b7c', 'font-size': 2.8, text: 'area cut-out sticker' }));

    // terminal block on left with connectors
    box.append(svg('rect', { x: 16, y: 22, width: 18, height: 52, rx: 2, fill: '#16303e', stroke: '#3a6076' }));
    for (const c of CONN) {
      const seated = S.seated.has(c.id);
      const g = svg('g', { class: 'terminal', style: 'cursor:pointer' });
      g.append(svg('circle', { cx: c.x, cy: c.y * 0.8 + 4, r: 3, fill: seated ? '#38d17a' : '#c8102e', stroke: '#0a1622', 'stroke-width': 0.5 }));
      // wire stub
      g.append(svg('line', { x1: c.x + 3, y1: c.y * 0.8 + 4, x2: c.x + 14, y2: c.y * 0.8 + 4, stroke: seated ? '#38d17a' : '#ff5470', 'stroke-width': 1.4, 'stroke-dasharray': seated ? '0' : '2 1.5' }));
      g.append(svg('text', { x: c.x - 5, y: c.y * 0.8 + 5, 'text-anchor': 'end', fill: '#cfe0ea', 'font-size': 2.8, text: c.label }));
      g.addEventListener('click', () => seat(c));
      box.append(g);
    }

    // pinched cable near cut-out edge
    if (!S.pinchFixed) {
      const pg = svg('g', { style: 'cursor:pointer' });
      pg.append(svg('path', { d: 'M55 40 q-8 -4 -16 0', fill: 'none', stroke: '#ffb020', 'stroke-width': 1.6 }));
      pg.append(svg('rect', { x: 53, y: 37, width: 4, height: 6, rx: 1, fill: '#ff5470' }));
      pg.append(svg('text', { x: 55, y: 48, 'text-anchor': 'middle', fill: '#ffb020', 'font-size': 2.8, text: '⚠ terjepit' }));
      pg.addEventListener('click', freePinch);
      box.append(pg);
    } else {
      box.append(svg('path', { d: 'M55 40 q-8 -4 -16 0', fill: 'none', stroke: '#38d17a', 'stroke-width': 1.4 }));
    }
    mainPanel.append(box);
    mainPanel.append(el('p', { style: { textAlign: 'center', color: 'var(--ink-dim)', fontSize: '13px', marginTop: '10px' }, html: 'Klik konektor <b style="color:var(--red)">merah</b> untuk merapatkan, dan bebaskan kabel yang <b style="color:var(--amber)">terjepit</b>.' }));
  }

  function seat(c) {
    if (S.seated.has(c.id)) { S.fumbles++; return; }
    S.seated.add(c.id); sfx.relay(); toast(`${c.label} dirapatkan ✓`, 'info');
    renderView(); paintChecklist();
  }
  function freePinch() {
    S.pinchFixed = true; sfx.place(); toast('Kabel dibebaskan dari jepitan cut-out ✓', 'info');
    renderView(); paintChecklist();
  }

  function allDone() { return S.seated.size === CONN.length && S.pinchFixed; }

  function paintChecklist() {
    const chk = document.getElementById('chk');
    clear(chk);
    const items = [
      ...CONN.map((c) => ({ label: c.label, ok: S.seated.has(c.id) })),
      { label: 'Bebaskan kabel terjepit', ok: S.pinchFixed },
    ];
    for (const it of items) {
      chk.append(el('div', { style: { display: 'flex', alignItems: 'center', gap: '9px', padding: '7px 0', fontSize: '13.5px', color: it.ok ? 'var(--green)' : 'var(--ink-dim)' } }, [
        el('span', { text: it.ok ? '✅' : '⭕' }), it.label,
      ]));
    }
    if (allDone()) { hStat._set('ONLINE', 'safe'); }
  }

  function finish() {
    const secs = (Date.now() - S.start) / 1000;
    let score = 600 - Math.round(secs * 5) - S.fumbles * 40;
    score = Math.max(150, score);
    let st = S.fumbles > 3 || secs > 60 ? 2 : 3;
    if (secs > 100) st = 1;
    showResult({
      levelId: 'hmi', nextId: null, title: 'HMI Online! Komunikasi Pulih 🖥️', score, stars: st, mttr: secs,
      rows: [
        { label: 'Konektor dirapatkan', value: `${CONN.length}/${CONN.length}`, kind: 'good' },
        { label: 'Kabel terjepit', value: 'Dibebaskan', kind: 'good' },
      ], go,
    });
  }
}
