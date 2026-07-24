import { el, svg, clear, toast } from '../ui.js';
import { sfx } from '../audio.js';
import { WIRE_COLORS, CURVE } from '../data.js';
import { sceneHead, hud, objective, showResult, consequence } from './common.js';

export function renderMedium(root, { go }) {
  const state = { phase: 'wire', wiringErrors: 0, start: Date.now(), cavitationHits: 0 };

  const hPhase = hud('Tahap', '1/2 · Wiring');
  const hErr = hud('Error', '0', '');
  root.append(sceneHead('Level 2 · Wiring IEC & Kurva Q/H', [hPhase, hErr]));

  const host = el('div', {});
  root.append(host);

  wiringPhase();

  // ---------------- PHASE 1: WIRING ----------------
  function wiringPhase() {
    clear(host);
    host.append(objective('Sambungkan konduktor dari <b>breaker</b> ke <b>terminal motor</b> sesuai warna IEC 60364: <b style="color:var(--wire-red)">R→U (Merah)</b>, <b style="color:var(--wire-yellow)">S→V (Kuning)</b>, <b style="color:#8fa3ad">T→W (Hitam)</b>, <b style="color:var(--wire-ge)">PE→PE (Kuning-Hijau)</b>. Motor 3-fasa <b>tidak memakai Netral</b>!'));

    const stage = el('div', { class: 'stage' });

    // sources (breaker output) & destinations (motor)
    const sources = [
      { id: 'R', y: 20, color: WIRE_COLORS.R },
      { id: 'S', y: 38, color: WIRE_COLORS.S },
      { id: 'T', y: 56, color: WIRE_COLORS.T },
      { id: 'N', y: 74, color: WIRE_COLORS.N },
      { id: 'PE', y: 92, color: WIRE_COLORS.PE },
    ];
    const dests = [
      { id: 'U', y: 26 }, { id: 'V', y: 46 }, { id: 'W', y: 66 }, { id: 'PE', y: 92 },
    ];
    const correct = { R: 'U', S: 'V', T: 'W', PE: 'PE' }; // N has no valid dest
    const need = Object.keys(correct).length;

    const board = svg('svg', { viewBox: '0 0 100 105', class: 'wire-svg' });
    // panels
    board.append(svg('rect', { x: 4, y: 8, width: 26, height: 92, rx: 3, fill: '#0e2230', stroke: '#1f3f50' }));
    board.append(svg('text', { x: 17, y: 5, 'text-anchor': 'middle', fill: '#64808f', 'font-size': 4, text: 'BREAKER (Q1)' }));
    board.append(svg('rect', { x: 70, y: 8, width: 26, height: 92, rx: 3, fill: '#0e2230', stroke: '#1f3f50' }));
    board.append(svg('text', { x: 83, y: 5, 'text-anchor': 'middle', fill: '#64808f', 'font-size': 4, text: 'MOTOR (M1)' }));

    const wireLayer = svg('g', {});
    board.append(wireLayer);

    const srcNodes = {}, dstNodes = {};
    let selected = null;

    for (const s of sources) {
      const g = svg('g', { class: 'terminal' });
      g.append(svg('circle', { cx: 30, cy: s.y, r: 3.4, fill: s.color.css, stroke: '#0a1622', 'stroke-width': 0.6 }));
      g.append(svg('text', { x: 20, y: s.y + 1.4, 'text-anchor': 'middle', fill: '#cfe0ea', 'font-size': 4.4, 'font-weight': 700, text: s.id }));
      g.addEventListener('pointerdown', () => selectSrc(s, g));
      board.append(g);
      srcNodes[s.id] = { g, x: 30, y: s.y, s };
    }
    for (const d of dests) {
      const g = svg('g', { class: 'terminal' });
      g.append(svg('circle', { cx: 70, cy: d.y, r: 3.4, fill: '#16303e', stroke: '#3a6076', 'stroke-width': 0.8 }));
      g.append(svg('text', { x: 80, y: d.y + 1.4, 'text-anchor': 'middle', fill: '#cfe0ea', 'font-size': 4.4, 'font-weight': 700, text: d.id }));
      g.addEventListener('pointerdown', () => selectDst(d, g));
      board.append(g);
      dstNodes[d.id] = { g, x: 70, y: d.y, d, used: false };
    }

    const done = new Set();

    function selectSrc(s, g) {
      if (done.has(s.id)) return;
      sfx.click();
      selected = s;
      board.querySelectorAll('.terminal').forEach((t) => t.classList.remove('active'));
      g.classList.add('active');
      toast(`Terpilih fasa ${s.id} (${s.color.label})`, 'info');
    }
    function selectDst(d, g) {
      if (!selected) { toast('Pilih terminal breaker dulu', 'err'); sfx.error(); return; }
      if (dstNodes[d.id].used) return;
      const src = selected;
      if (correct[src.id] === d.id) {
        // correct
        drawWire(srcNodes[src.id], dstNodes[d.id], src.color.css);
        done.add(src.id); dstNodes[d.id].used = true;
        srcNodes[src.id].g.classList.remove('active');
        selected = null; sfx.place();
        if (done.size === need) setTimeout(curvePhase, 450);
      } else {
        state.wiringErrors++; hErr._set(String(state.wiringErrors), 'danger');
        sfx.error();
        if (src.id === 'N') toast('❌ Motor 3-fasa tak butuh Netral! Bahaya.', 'err');
        else toast(`❌ Salah warna: ${src.color.label} tidak ke ${d.id}`, 'err');
        flashWrong(srcNodes[src.id], dstNodes[d.id]);
      }
    }

    function drawWire(a, b, color) {
      const midX = (a.x + b.x) / 2;
      const p = svg('path', {
        d: `M${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`,
        fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round',
        'stroke-dasharray': 200, 'stroke-dashoffset': 200,
      });
      wireLayer.append(p);
      requestAnimationFrame(() => { p.style.transition = 'stroke-dashoffset .4s ease'; p.setAttribute('stroke-dashoffset', '0'); });
    }
    function flashWrong(a, b) {
      const midX = (a.x + b.x) / 2;
      const p = svg('path', { d: `M${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`, fill: 'none', stroke: 'var(--red)', 'stroke-width': 2, 'stroke-dasharray': '3 2' });
      wireLayer.append(p);
      setTimeout(() => p.remove(), 500);
      srcNodes[a.s.id].g.classList.remove('active'); selected = null;
    }

    const mainPanel = el('div', { class: 'card panel-main' }, [el('div', { class: 'wire-board' }, [board])]);
    const legend = el('div', { class: 'card panel-side' }, [
      el('h4', { text: 'Kode Warna IEC 60364' }),
      ...Object.values(WIRE_COLORS).map((c) => el('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 0' } }, [
        el('span', { style: { width: '18px', height: '18px', borderRadius: '5px', background: c.css, border: '1px solid rgba(255,255,255,.2)' } }),
        el('div', {}, [el('div', { style: { fontSize: '13.5px', fontWeight: '650' }, text: `${c.key} — ${c.label}` }), el('small', { style: { color: 'var(--ink-mute)', fontSize: '11px' }, text: c.name })]),
      ])),
      el('div', { class: 'objective', style: { marginTop: '14px' }, html: '<span class="i">⚠️</span><div>K3: pastikan breaker <b>OFF</b> sebelum menyentuh terminal. Netral & PE jangan tertukar.</div>' }),
    ]);
    stage.append(mainPanel, legend);
    host.append(stage);
  }

  // ---------------- PHASE 2: Q/H CURVE ----------------
  function curvePhase() {
    state.phase = 'curve';
    hPhase._set('2/2 · Duty Point');
    clear(host);
    sfx.good();
    host.append(objective('Setel bukaan katup discharge agar <b>Duty Point</b> berada di <b>BEP</b> (Best Efficiency Point ≈ 120 m³/h). Jaga margin <b>NPSH</b> tetap positif — jika NPSHa &lt; NPSHr, terjadi <b>kavitasi</b>!'));

    const stage = el('div', { class: 'stage' });
    const canvas = el('canvas', { width: 640, height: 420 });
    const curveBox = el('div', { class: 'curve-box' }, [canvas]);

    let q = 60; // current operating flow
    const slider = el('input', { type: 'range', min: '20', max: String(CURVE.qMax), value: String(q), step: '1' });

    const cQ = cell('Flow Q', '—', 'm³/h');
    const cH = cell('Head H', '—', 'm');
    const cEff = cell('Efisiensi', '—', '%');
    const cN = cell('Margin NPSH', '—', 'm');
    const readout = el('div', { class: 'readout' }, [cQ, cH, cEff, cN]);

    const confirmBtn = el('button', { class: 'btn', style: { marginTop: '14px', width: '100%' }, text: '✓ Kunci Duty Point', onclick: confirm });

    const mainPanel = el('div', { class: 'card panel-main' }, [
      curveBox,
      el('div', { class: 'slider-row' }, [el('label', { text: 'Katup' }), slider]),
      readout,
    ]);
    const sidePanel = el('div', { class: 'card panel-side' }, [
      el('h4', { text: 'Instrumen HMI' }),
      el('p', { style: { color: 'var(--ink-dim)', fontSize: '13px', lineHeight: '1.55', marginBottom: '10px' }, html: 'Kurva <b>Q/H</b> (ISO 9906). Zona hijau = jendela efisiensi optimal di sekitar BEP. Garis merah putus-putus = <b>NPSHr</b>; jika kurva NPSHa (7.5 m) turun di bawahnya, pompa kavitasi.' }),
      confirmBtn,
      el('div', { id: 'verdict', style: { marginTop: '14px' } }),
    ]);
    stage.append(mainPanel, sidePanel);
    host.append(stage);

    const ctx = canvas.getContext('2d');
    slider.addEventListener('input', () => { q = +slider.value; sfx.beep(); draw(); });
    draw();

    function metrics(qq) {
      const H = CURVE.H0 - CURVE.k * qq * qq;
      const eff = CURVE.effAt(qq);
      const npshr = CURVE.npshrAt(qq);
      const margin = CURVE.npsha - npshr;
      return { H, eff, npshr, margin };
    }

    function draw() {
      const w = canvas.width, h = canvas.height;
      const padL = 46, padB = 40, padT = 20, padR = 20;
      const X = (qq) => padL + (qq / CURVE.qMax) * (w - padL - padR);
      const Ymax = 70;
      const Y = (hh) => padT + (1 - hh / Ymax) * (h - padT - padB);
      ctx.clearRect(0, 0, w, h);
      // grid
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1; ctx.font = '11px monospace'; ctx.fillStyle = '#64808f';
      for (let g = 0; g <= Ymax; g += 10) { ctx.beginPath(); ctx.moveTo(padL, Y(g)); ctx.lineTo(w - padR, Y(g)); ctx.stroke(); ctx.fillText(String(g), 8, Y(g) + 4); }
      for (let g = 0; g <= CURVE.qMax; g += 40) { ctx.beginPath(); ctx.moveTo(X(g), padT); ctx.lineTo(X(g), h - padB); ctx.stroke(); ctx.fillText(String(g), X(g) - 8, h - padB + 16); }
      ctx.fillText('Q (m³/h)', w - 70, h - 6); ctx.save(); ctx.translate(14, 30); ctx.fillText('H (m)', 0, 0); ctx.restore();

      // BEP efficiency window (green band 105..135)
      ctx.fillStyle = 'rgba(56,209,122,.12)';
      ctx.fillRect(X(105), padT, X(135) - X(105), h - padT - padB);

      // Q/H curve
      ctx.strokeStyle = '#34b6ff'; ctx.lineWidth = 3; ctx.beginPath();
      for (let qq = 0; qq <= CURVE.qMax; qq += 2) { const yy = Y(CURVE.H0 - CURVE.k * qq * qq); qq === 0 ? ctx.moveTo(X(qq), yy) : ctx.lineTo(X(qq), yy); }
      ctx.stroke();
      // label curve
      ctx.fillStyle = '#34b6ff'; ctx.fillText('Kurva Q/H', X(6), Y(CURVE.H0) - 6);

      // NPSHr curve (scaled onto same axis for visualization, x8)
      ctx.strokeStyle = '#ff5470'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath();
      for (let qq = 0; qq <= CURVE.qMax; qq += 2) { const yy = Y(CURVE.npshrAt(qq) * 4); qq === 0 ? ctx.moveTo(X(qq), yy) : ctx.lineTo(X(qq), yy); }
      ctx.stroke();
      // NPSHa line
      ctx.strokeStyle = 'rgba(255,84,112,.5)'; ctx.beginPath(); ctx.moveTo(padL, Y(CURVE.npsha * 4)); ctx.lineTo(w - padR, Y(CURVE.npsha * 4)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff5470'; ctx.fillText('NPSHr ×4', X(150), Y(CURVE.npshrAt(150) * 4) - 6);

      // BEP marker
      const m = metrics(q);
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(X(CURVE.bepQ), Y(CURVE.H0 - CURVE.k * CURVE.bepQ * CURVE.bepQ), 4, 0, 7); ctx.fill();
      ctx.fillText('BEP', X(CURVE.bepQ) - 8, Y(CURVE.H0 - CURVE.k * CURVE.bepQ * CURVE.bepQ) - 10);

      // operating point
      const cav = m.margin < 0;
      ctx.fillStyle = cav ? '#ff5470' : '#21d4a8';
      ctx.beginPath(); ctx.arc(X(q), Y(m.H), 7, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.moveTo(X(q), Y(m.H)); ctx.lineTo(X(q), h - padB); ctx.stroke();

      // readouts
      cQ.set(q.toFixed(0)); cH.set(m.H.toFixed(1));
      cEff.set((m.eff * 100).toFixed(0), m.eff > 0.75 ? 'good' : m.eff < 0.5 ? 'bad' : '');
      cN.set(m.margin.toFixed(1), cav ? 'bad' : m.margin < 1 ? '' : 'good');
    }

    function confirm() {
      const m = metrics(q);
      const verdict = document.getElementById('verdict');
      if (m.margin < 0) {
        state.cavitationHits++;
        consequence({
          emoji: '🌀', red: true, shake: true, title: 'KAVITASI!',
          text: `NPSHa (7.5 m) < NPSHr (${m.npshrAt || CURVE.npshrAt(q).toFixed(1)} m). Gelembung uap menghantam impeller — bunyi gemuruh & erosi. Turunkan flow di bawah 150 m³/h.`,
          onClose: () => {},
        });
        sfx.cavitation();
        verdict.innerHTML = '<div class="safety-banner live">⚠️ Kavitasi terdeteksi — atur ulang katup.</div>';
        return;
      }
      const dist = Math.abs(q - CURVE.bepQ);
      if (dist > 20) {
        sfx.error();
        verdict.innerHTML = `<div class="safety-banner live">Duty point jauh dari BEP (Δ${dist.toFixed(0)} m³/h). Efisiensi rendah & risiko keausan. Dekatkan ke 120 m³/h.</div>`;
        return;
      }
      // success
      finish(dist, m);
    }

    function finish(dist, m) {
      const secs = (Date.now() - state.start) / 1000;
      let precision = Math.max(0, 100 - dist * 4);
      let score = 700 + Math.round(precision * 3) - state.wiringErrors * 100 - state.cavitationHits * 150;
      score = Math.max(200, score);
      let st = 3;
      if (state.wiringErrors > 0 || dist > 8 || state.cavitationHits > 0) st = 2;
      if (state.wiringErrors > 2 || dist > 15 || state.cavitationHits > 1) st = 1;
      showResult({
        levelId: 'medium', nextId: 'hard', title: 'Instalasi & Duty Point OK!', score, stars: st, mttr: secs,
        wiringErrors: state.wiringErrors,
        rows: [
          { label: 'Kesalahan wiring', value: String(state.wiringErrors), kind: state.wiringErrors ? 'bad' : 'good' },
          { label: 'Presisi BEP', value: `${precision.toFixed(0)}%`, kind: precision > 90 ? 'good' : '' },
          { label: 'Efisiensi kerja', value: `${(m.eff * 100).toFixed(0)}%`, kind: m.eff > 0.75 ? 'good' : '' },
          { label: 'Insiden kavitasi', value: String(state.cavitationHits), kind: state.cavitationHits ? 'bad' : 'good' },
        ], go,
      });
    }
  }
}

function cell(label, val, unit) {
  const b = el('b', { text: val });
  const node = el('div', { class: 'cell' }, [b, el('span', { text: `${label} (${unit})` })]);
  node.set = (v, k = '') => { b.textContent = v; node.className = `cell ${k}`; };
  return node;
}
