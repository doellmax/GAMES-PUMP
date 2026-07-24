import { el, clear, toast, fmtTime } from '../ui.js';
import { sfx } from '../audio.js';
import { TROUBLE_CASE } from '../data.js';
import { sceneHead, hud, objective, showResult, consequence } from './common.js';

export function renderHard(root, { go }) {
  const S = {
    start: Date.now(), mode: 'ACV', measured: new Set(), wrongMeasure: 0,
    mcbOn: true, rootPicked: false, torReset: false, fatal: 0, step: 1, rootWrong: 0,
  };
  const STEPS = [
    { n: 1, t: 'Ukur tegangan jalur daya (mode <b>ACV</b>) untuk melokalisir hilangnya tegangan.' },
    { n: 2, t: 'Ukur suplai <b>coil kontaktor</b> A1-A2 (mode <b>DCV</b>) — harusnya 24V DC.' },
    { n: 3, t: 'Tentukan <b>akar masalah</b> dari hasil pengukuran.' },
    { n: 4, t: '<b>K3:</b> Isolasi daya — turunkan <b>MCB</b> sebelum perbaikan fisik.' },
    { n: 5, t: 'Reset perangkat yang trip (hanya aman saat MCB OFF).' },
    { n: 6, t: 'Naikkan MCB, tekan <b>START</b>, verifikasi motor berjalan.' },
  ];

  const hTime = hud('⏱️', '0:00');
  const hFatal = hud('K3', 'AMAN', 'safe');
  root.append(sceneHead('Level 3 · Troubleshooting Terpadu', [hTime, hFatal]));
  root.append(objective(`<b>Kasus:</b> ${TROUBLE_CASE.title}. ${TROUBLE_CASE.brief}`));

  const timer = setInterval(() => hTime._set(fmtTime((Date.now() - S.start) / 1000)), 500);

  const stage = el('div', { class: 'stage' });

  // ---- LEFT: safety banner + panel (MCB, contactor, motor) + multimeter ----
  const banner = el('div', { class: 'safety-banner live' }, ['⚡ PANEL BERTEGANGAN — jangan lakukan perbaikan fisik sebelum isolasi daya.']);

  // MCB
  const mcb = el('div', { class: 'mcb on' }, [el('div', { class: 'label', text: 'MCB Q1' }), el('div', { class: 'lever', text: 'ON' })]);
  mcb.addEventListener('click', toggleMcb);

  const motorViz = el('div', { style: { width: '70px', height: '70px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 35%, #2b5266, #10222e)', border: '2px solid #3a6076', display: 'grid', placeItems: 'center', fontSize: '26px' }, text: '⚙️' });
  const motorLabel = el('div', { style: { fontSize: '12px', color: 'var(--ink-mute)', textAlign: 'center', marginTop: '6px' }, text: 'Motor OFF' });

  const panelRow = el('div', { style: { display: 'flex', gap: '22px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', margin: '6px 0 18px' } }, [
    el('div', { class: 'big-switch' }, [mcb]),
    el('div', { style: { textAlign: 'center' } }, [motorViz, motorLabel]),
  ]);

  // Multimeter
  const mmScreen = el('div', { class: 'screen', text: '---' });
  const modeBtns = {};
  const modeRow = el('div', { class: 'mode' }, ['ACV', 'DCV', 'OHM'].map((mo) => {
    const b = el('button', { class: mo === 'ACV' ? 'on' : '', text: mo, onclick: () => setMode(mo) });
    modeBtns[mo] = b; return b;
  }));
  const multimeter = el('div', { class: 'multimeter' }, [mmScreen, modeRow, el('div', { class: 'probes', text: '🔴 COM+  ⚫ COM−  ·  pilih titik uji →' })]);

  // Test points
  const tpList = el('div', { class: 'tp-list' });
  TROUBLE_CASE.testpoints.forEach((tp, i) => {
    const node = el('div', { class: 'tp', dataset: { id: tp.id } }, [
      el('div', { class: 'n', text: String(i + 1) }),
      el('div', {}, [tp.label]),
    ]);
    node.addEventListener('click', () => measure(tp, node));
    tpList.append(node);
  });

  const mainPanel = el('div', { class: 'card panel-main' }, [
    banner, panelRow,
    el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px', alignItems: 'start' } }, [
      el('div', {}, [el('h4', { style: h4s(), text: 'Multimeter' }), multimeter,
        el('button', { class: 'btn', style: { marginTop: '14px', width: '100%' }, id: 'startBtn', text: '▶ Tekan START', onclick: pressStart })]),
      el('div', {}, [el('h4', { style: h4s(), text: 'Titik Uji' }), tpList]),
    ]),
  ]);

  // ---- RIGHT: procedure steps + actions ----
  const stepsWrap = el('div', { class: 'steps' });
  const stepNodes = STEPS.map((s) => {
    const node = el('div', { class: 'step', dataset: { n: String(s.n) } }, [
      el('div', { class: 'badge', text: String(s.n) }), el('div', { class: 'body', html: s.t }),
    ]);
    stepsWrap.append(node); return node;
  });

  const actionArea = el('div', { style: { marginTop: '14px' } });
  const sidePanel = el('div', { class: 'card panel-side' }, [
    el('h4', { text: 'Prosedur SOP' }), stepsWrap, actionArea,
  ]);

  stage.append(mainPanel, sidePanel);
  root.append(stage);
  paintSteps();

  // ---------- logic ----------
  function setMode(mo) { S.mode = mo; sfx.click(); Object.entries(modeBtns).forEach(([k, b]) => b.classList.toggle('on', k === mo)); mmScreen.textContent = '---'; }

  function measure(tp, node) {
    sfx.relay();
    // reading depends on MCB and mode
    let reading;
    const powered = S.mcbOn;
    if (tp.id === 'coil') {
      if (S.mode !== 'DCV') { reading = '---'; toast('Coil kontrol memakai 24V DC — pindah ke mode DCV', 'err'); S.wrongMeasure++; }
      else { reading = powered ? '0.0 V' : '0.0 V'; }
    } else {
      if (S.mode !== 'ACV') { reading = '---'; toast('Jalur daya 3-fasa — gunakan mode ACV', 'err'); S.wrongMeasure++; }
      else { reading = powered ? `${tp.v} V` : '0 V'; }
    }
    mmScreen.textContent = reading;
    node.classList.add('sel');
    if (reading !== '---') {
      S.measured.add(tp.id + ':' + S.mode);
      if (!node.querySelector('.tick')) node.append(el('div', { class: 'tick', text: `✓ ${tp.expect}` }));
    }
    evalProgress();
  }

  function evalProgress() {
    // Step 1: measured 3 power points in ACV
    const acvPts = ['incoming', 'contactor_in', 'contactor_out'].filter((id) => S.measured.has(id + ':ACV'));
    if (S.step === 1 && acvPts.length >= 3) { S.step = 2; toast('Tegangan hilang di output kontaktor — kontaktor tak menutup', 'info'); paintSteps(); }
    // Step 2: measured coil in DCV
    if (S.step === 2 && S.measured.has('coil:DCV')) { S.step = 3; toast('Coil tak dapat 24V — telusuri rangkaian kontrol', 'info'); showRootPicker(); paintSteps(); }
  }

  function showRootPicker() {
    clear(actionArea);
    actionArea.append(el('div', { style: { fontSize: '12px', color: 'var(--ink-mute)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }, text: 'Akar masalah?' }));
    const opts = [
      { id: 'incoming', t: 'MCB / suplai incoming rusak' },
      { id: 'tor', t: 'TOR trip (kontak 95-96 buka)' },
      { id: 'motor', t: 'Belitan motor terbakar' },
    ];
    for (const o of opts) {
      actionArea.append(el('button', { class: 'btn ghost', style: { width: '100%', marginBottom: '8px', textAlign: 'left' }, text: o.t, onclick: () => pickRoot(o.id) }));
    }
  }
  function pickRoot(id) {
    if (id === TROUBLE_CASE.rootId) {
      S.rootPicked = true; S.step = 4; sfx.good();
      toast('✅ Benar: TOR trip memutus rangkaian coil.', 'info');
      clear(actionArea);
      actionArea.append(el('div', { class: 'objective', html: `<span class="i">🔎</span><div>${TROUBLE_CASE.faultText}</div>` }));
      showRepairActions();
      paintSteps();
    } else {
      S.rootWrong++; sfx.error(); toast('❌ Bukan itu. Tinjau ulang hasil pengukuran.', 'err');
    }
  }

  function showRepairActions() {
    const resetBtn = el('button', { class: 'btn amber', style: { width: '100%', marginTop: '12px' }, text: '🔧 Reset TOR (95-96)', onclick: resetTor });
    actionArea.append(resetBtn);
  }

  function toggleMcb() {
    S.mcbOn = !S.mcbOn;
    sfx.relay();
    mcb.classList.toggle('on', S.mcbOn);
    mcb.querySelector('.lever').textContent = S.mcbOn ? 'ON' : 'OFF';
    if (S.mcbOn) {
      banner.className = 'safety-banner live'; banner.textContent = '⚡ PANEL BERTEGANGAN — jangan lakukan perbaikan fisik sebelum isolasi daya.';
    } else {
      banner.className = 'safety-banner safe'; banner.textContent = '✅ Daya terisolasi (MCB OFF) — aman untuk perbaikan fisik.';
      if (S.step === 4) { S.step = 5; paintSteps(); }
    }
  }

  function resetTor() {
    if (S.mcbOn) {
      // FATAL K3 violation — reset attempted on live panel
      S.fatal++;
      hFatal._set('PELANGGARAN', 'danger');
      sfx.alarm();
      consequence({
        emoji: '⚠️', red: true, shake: true, title: 'PELANGGARAN K3 FATAL!',
        text: 'Anda menyentuh perangkat panel saat <b>MCB masih ON</b>. Risiko sengatan/arc-flash. Selalu isolasi daya (turunkan MCB) sebelum perbaikan fisik. (IEC 60364)',
      });
      return;
    }
    S.torReset = true; S.step = 6; sfx.good();
    toast('TOR di-reset. Naikkan MCB & tekan START.', 'info');
    paintSteps();
  }

  function pressStart() {
    if (!S.torReset) { sfx.error(); toast('Motor belum bisa start — perbaiki dulu akar masalahnya.', 'err'); return; }
    if (!S.mcbOn) { sfx.error(); toast('Naikkan MCB dulu untuk menyalakan.', 'err'); return; }
    // success
    motorViz.classList.add('spin'); motorViz.textContent = '⚙️';
    motorLabel.textContent = 'Motor RUNNING ✓'; motorLabel.style.color = 'var(--green)';
    sfx.win();
    clearInterval(timer);
    finish();
  }

  function paintSteps() {
    stepNodes.forEach((node) => {
      const n = +node.dataset.n;
      node.classList.toggle('done', n < S.step);
      node.classList.toggle('active', n === S.step);
    });
  }

  function finish() {
    const secs = (Date.now() - S.start) / 1000;
    let score = 1200 - Math.round(secs * 4) - S.fatal * 350 - S.wrongMeasure * 60 - S.rootWrong * 100;
    score = Math.max(200, score);
    let st = 3;
    if (S.fatal > 0 || S.wrongMeasure > 1 || S.rootWrong > 0 || secs > 90) st = 2;
    if (S.fatal > 0 || secs > 150) st = 1;
    setTimeout(() => showResult({
      levelId: 'hard', nextId: 'hmi', title: S.fatal ? 'Selesai (dengan pelanggaran K3)' : 'Troubleshooting Tuntas! 🎯',
      score, stars: st, mttr: secs, fatalViolations: S.fatal,
      rows: [
        { label: 'Pelanggaran K3 fatal', value: String(S.fatal), kind: S.fatal ? 'bad' : 'good' },
        { label: 'Salah mode ukur', value: String(S.wrongMeasure), kind: S.wrongMeasure ? 'bad' : 'good' },
        { label: 'Diagnosa akar masalah', value: S.rootWrong ? `${S.rootWrong}× salah` : 'Tepat', kind: S.rootWrong ? 'bad' : 'good' },
      ], go,
    }), 900);
  }

  function h4s() { return { fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1.2px', color: 'var(--ink-mute)', marginBottom: '10px' }; }
}
