import { el, clear, modal, toast } from './ui.js';
import * as store from './state.js';
import { unlockAudio, sfx } from './audio.js';
import { renderMenu } from './scenes/menu.js';
import { renderEasy } from './scenes/easy.js';
import { renderMedium } from './scenes/medium.js';
import { renderHard } from './scenes/hard.js';
import { renderHMI } from './scenes/hmi.js';

const app = document.getElementById('app');

const ROUTES = {
  menu: renderMenu,
  easy: renderEasy,
  medium: renderMedium,
  hard: renderHard,
  hmi: renderHMI,
};

export function go(route, params = {}) {
  unlockAudio();
  clear(app);
  const view = ROUTES[route] || renderMenu;
  app.append(topbar(route));
  const container = el('div', { class: 'wrap fade-in' });
  app.append(container);
  view(container, { go, params });
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function topbar(route) {
  const s = store.get();
  const bar = el('div', { class: 'topbar' }, [
    el('div', { class: 'brand', onclick: () => go('menu'), style: { cursor: 'pointer' } }, [
      el('div', { class: 'logo', text: '💧' }),
      el('div', {}, [
        el('div', { text: 'Pump & Control Simulator' }),
        el('small', { text: 'WILO · IEC · ISO · NFPA · API' }),
      ]),
    ]),
    el('div', { class: 'spacer' }),
    soundToggle(),
    route !== 'menu'
      ? el('button', { class: 'btn ghost', onclick: () => { sfx.click(); go('menu'); }, text: '← Menu' })
      : el('div', { class: 'stat' }, [el('b', { text: String(s.totalScore) }), el('span', { text: 'Total Skor' })]),
  ]);
  return bar;
}

function soundToggle() {
  const s = store.get();
  const btn = el('button', { class: 'btn ghost', title: 'Toggle suara' });
  const paint = () => { btn.textContent = s.settings.sound !== false ? '🔊' : '🔇'; };
  paint();
  btn.addEventListener('click', () => {
    s.settings.sound = !(s.settings.sound !== false);
    store.save(); paint(); if (s.settings.sound) sfx.click();
  });
  return btn;
}

// ---- First-run login (username + role, per PRD Users schema) ----
function ensureUser() {
  if (store.get().user) return;
  const form = el('div', { class: 'card login-modal' }, [
    el('h3', { text: 'Selamat datang, Teknisi 👷' }),
    el('p', { text: 'Masukkan identitas untuk menyimpan progres, skor, dan analitik pelatihan Anda (MTTR & pelanggaran K3).' }),
    field('Nama / Username', input('text', 'username', 'mis. Budi')),
    field('Peran', select('role', ['Teknisi', 'Engineer', 'Sales', 'Trainer'])),
    el('button', { class: 'btn', style: { width: '100%', marginTop: '6px' }, text: 'Mulai Simulasi →', onclick: submit }),
  ]);
  const m = modal(form);
  function submit() {
    const name = form.querySelector('#username').value.trim() || 'Teknisi';
    const role = form.querySelector('#role').value;
    store.setUser(name, role);
    sfx.good();
    m.close();
    go('menu');
    toast(`Halo, ${name}! Progres akan tersimpan otomatis.`);
  }
  form.querySelector('#username').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}

function field(label, control) {
  return el('div', { class: 'field' }, [el('label', { text: label }), control]);
}
function input(type, id, ph) { return el('input', { type, id, placeholder: ph, autocomplete: 'off' }); }
function select(id, opts) { return el('select', { id }, opts.map((o) => el('option', { value: o, text: o }))); }

// boot
go('menu');
ensureUser();
