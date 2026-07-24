import { el, stars, fmtTime } from '../ui.js';
import * as store from '../state.js';
import { sfx } from '../audio.js';
import { STANDARDS } from '../data.js';
import { heroPumpSVG } from '../art.js';

const LEVELS = [
  { id: 'easy', tag: 'easy', icon: '🔍', title: 'Level 1 · X-Ray Anatomi', desc: 'Kenali komponen internal pompa. Drag-and-drop nama komponen (Impeller, Seal, Bearing) ke bagian anatomi transparan.' },
  { id: 'medium', tag: 'medium', icon: '🔌', title: 'Level 2 · Wiring & Kurva Q/H', desc: 'Rangkai wiring panel sesuai warna IEC, lalu setel Duty Point pada BEP di HMI tanpa memicu kavitasi (NPSH).' },
  { id: 'hard', tag: 'hard', icon: '🧰', title: 'Level 3 · Troubleshooting', desc: 'Gunakan multimeter virtual & patuhi K3: matikan MCB sebelum kerja, telusuri akar masalah kelistrikan, reset alarm.' },
  { id: 'hmi', tag: 'bonus', icon: '🖥️', title: 'Bonus · HMI & RS485', desc: 'Layar HMI blank! Buka pintu panel, rapatkan kabel RS485 & power 24V DC pada area cut-out yang presisi.' },
];

export function renderMenu(root, { go }) {
  const s = store.get();

  // Hero
  const hero = el('section', { class: 'hero' });
  hero.insertAdjacentHTML('beforeend', heroPumpSVG());
  hero.append(
    el('div', { class: 'chip' }, [el('span', { class: 'dot' }), 'Simulator Edukasi · v1.0']),
    el('h1', { text: 'Kuasai Pompa Industri & Panel Kontrolnya.' }),
    el('p', { class: 'lead', text: 'Simulasi pemecahan masalah pompa air Wilo yang realistis — dari anatomi impeller & mechanical seal hingga troubleshooting kelistrikan sesuai standar IEC, ISO, NFPA, dan API.' }),
    el('div', { class: 'cta-row' }, [
      el('button', { class: 'btn', text: '▶ Mulai Bermain', onclick: () => { sfx.click(); startFirstUnfinished(go); } }),
      el('button', { class: 'btn ghost', text: 'Lihat Standar Acuan', onclick: () => document.getElementById('standards').scrollIntoView({ behavior: 'smooth' }) }),
    ]),
    el('div', { class: 'std-row' }, STANDARDS.map((st) => el('span', { class: 'chip', text: st.code }))),
  );
  root.append(hero);

  // Levels
  root.append(sectionTitle('Kampanye Pelatihan', 'Selesaikan berurutan untuk membuka level berikutnya'));
  const grid = el('div', { class: 'levels' });
  for (const lv of LEVELS) grid.append(levelCard(lv, go));
  root.append(grid);

  // Dashboard: leaderboard + analytics
  root.append(sectionTitle('Statistik & Peringkat', 'Data tersimpan lokal di perangkat Anda'));
  const dash = el('div', { class: 'levels' });
  dash.append(leaderboardCard());
  dash.append(analyticsCard());
  dash.append(standardsCard());
  root.append(dash);

  root.append(el('div', { class: 'footer', id: 'foot' }, [
    el('div', { html: 'Dibuat sebagai implementasi PRD <b>Pump &amp; Control Simulator</b> · Project Lead: DOELL' }),
    el('div', { html: 'Aset pembelajaran mengacu pada jajaran <b>Wilo</b> & standar internasional. Progres disimpan via localStorage.' }),
  ]));
}

function startFirstUnfinished(go) {
  const order = ['easy', 'medium', 'hard', 'hmi'];
  for (const id of order) {
    if (store.isUnlocked(id) && store.levelProgress(id).stars === 0) return go(id);
  }
  go('easy');
}

function sectionTitle(t, sub) {
  return el('div', { class: 'section-title', id: t === 'Kampanye Pelatihan' ? 'campaign' : undefined }, [
    el('h2', { text: t }), el('span', { text: sub }),
  ]);
}

function levelCard(lv, go) {
  const p = store.levelProgress(lv.id);
  const locked = !store.isUnlocked(lv.id);
  const card = el('div', {
    class: 'card level-card', dataset: { locked: String(locked) },
    onclick: () => { if (locked) { sfx.error(); return; } sfx.click(); go(lv.id); },
  }, [
    el('div', { class: `tag ${lv.tag}`, text: lv.tag }),
    el('div', { class: 'icon', text: lv.icon }),
    el('h3', { text: lv.title }),
    el('p', { text: lv.desc }),
    el('div', { class: 'foot' }, [
      stars(p.stars),
      locked
        ? el('span', { class: 'lock-badge', text: '🔒 Terkunci' })
        : el('span', { class: 'lock-badge mono', text: p.high_score ? `Skor ${p.high_score}` : 'Belum dimainkan' }),
    ]),
  ]);
  return card;
}

function leaderboardCard() {
  const rows = store.leaderboard();
  const me = store.get().user?.username;
  const list = el('div', { class: 'lb' });
  rows.forEach((r, i) => {
    list.append(el('div', { class: `row ${r.name === me ? 'me' : ''}` }, [
      el('div', { class: `rk ${i < 3 ? 'top' : ''}`, text: i < 3 ? ['🥇', '🥈', '🥉'][i] : `#${i + 1}` }),
      el('div', { class: 'nm', text: r.name }),
      el('div', { class: 'sc', text: r.score.toLocaleString('id') }),
    ]));
  });
  return el('div', { class: 'card', style: { padding: '18px' } }, [
    el('h4', { style: hstyle(), text: '🏆 Papan Peringkat' }), list,
  ]);
}

function analyticsCard() {
  const a = store.analyticsSummary();
  const body = a
    ? el('div', {}, [
        stat('Rata-rata MTTR', fmtTime(a.avgMttr), 'Waktu perbaikan'),
        stat('Total Percobaan', String(a.runs), 'Sesi latihan'),
        stat('Kesalahan Wiring', String(a.totalWiringErrors), 'Kumulatif'),
        stat('Pelanggaran Fatal K3', String(a.fatalViolations), 'MCB tidak dimatikan', a.fatalViolations > 0),
      ])
    : el('p', { style: { color: 'var(--ink-mute)', fontSize: '13.5px', lineHeight: '1.6' }, text: 'Belum ada data. Selesaikan sebuah level untuk melihat metrik MTTR, kesalahan wiring, dan pelanggaran K3 Anda.' });
  return el('div', { class: 'card', style: { padding: '18px' } }, [
    el('h4', { style: hstyle(), text: '📊 Analitik Pelatihan' }), body,
  ]);
}

function stat(label, value, sub, bad = false) {
  return el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid var(--panel-edge)' } }, [
    el('div', {}, [el('div', { style: { fontSize: '13.5px' }, text: label }), el('small', { style: { color: 'var(--ink-mute)', fontSize: '11px' }, text: sub })]),
    el('b', { style: { fontSize: '19px', color: bad ? 'var(--red)' : 'var(--accent)', fontFamily: 'var(--mono)' }, text: value }),
  ]);
}

function standardsCard() {
  return el('div', { class: 'card', id: 'standards', style: { padding: '18px' } }, [
    el('h4', { style: hstyle(), text: '📐 Standar Acuan' }),
    el('div', {}, STANDARDS.map((st) => el('div', { style: { padding: '9px 0', borderBottom: '1px solid var(--panel-edge)' } }, [
      el('div', { class: 'mono', style: { color: 'var(--accent-2)', fontSize: '13px', fontWeight: '700' }, text: st.code }),
      el('div', { style: { color: 'var(--ink-dim)', fontSize: '12.5px', lineHeight: '1.5', marginTop: '2px' }, text: st.note }),
    ]))),
  ]);
}

function hstyle() { return { fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1.4px', color: 'var(--ink-mute)', marginBottom: '12px' }; }
