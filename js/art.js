// Reusable inline SVG illustrations (no external assets). Coordinate space is
// a 0..100 viewBox so the X-Ray hotspots in data.js line up directly.
import { svg } from './ui.js';

// A stylized centrifugal-pump cutaway used by the Easy X-Ray scene.
export function pumpCutaway() {
  const g = svg('g', {});
  // volute casing
  g.append(svg('path', {
    d: 'M20 30 Q6 50 20 70 L20 74 Q45 88 66 74 L66 66 Q80 60 80 50 Q80 40 66 34 L66 26 Q45 12 20 26 Z',
    fill: '#12303f', stroke: '#2b5266', 'stroke-width': 1.2,
  }));
  // inner spiral chamber
  g.append(svg('path', { d: 'M24 34 Q14 50 24 66 Q44 78 60 66 Q70 60 70 50 Q70 40 60 40 Q44 32 24 34 Z', fill: '#0c2230', stroke: '#1f3f50', 'stroke-width': 0.8 }));
  // impeller (rotating vanes)
  const imp = svg('g', { class: 'spin', transform: 'translate(30 52)' });
  for (let i = 0; i < 6; i++) {
    imp.append(svg('path', { d: 'M0 0 Q6 -3 11 -9', fill: 'none', stroke: '#34b6ff', 'stroke-width': 1.6, 'stroke-linecap': 'round', transform: `rotate(${i * 60})` }));
  }
  imp.append(svg('circle', { r: 3.2, fill: '#21d4a8' }));
  g.append(imp);
  // shaft
  g.append(svg('rect', { x: 30, y: 50.5, width: 52, height: 3, rx: 1.5, fill: '#4a6b7c' }));
  // mechanical seal
  g.append(svg('rect', { x: 46, y: 47, width: 8, height: 10, rx: 1.5, fill: '#1b4a3a', stroke: '#38d17a', 'stroke-width': 0.8 }));
  // bearing housing
  g.append(svg('rect', { x: 66, y: 40, width: 18, height: 24, rx: 3, fill: '#16303e', stroke: '#2b5266', 'stroke-width': 1 }));
  g.append(svg('circle', { cx: 72, cy: 44, r: 2.4, fill: 'none', stroke: '#ffb020', 'stroke-width': 1.1 }));
  g.append(svg('circle', { cx: 72, cy: 60, r: 2.4, fill: 'none', stroke: '#ffb020', 'stroke-width': 1.1 }));
  // wear ring
  g.append(svg('circle', { cx: 22, cy: 66, r: 3, fill: 'none', stroke: '#ff5470', 'stroke-width': 1.2, 'stroke-dasharray': '2 1.5' }));
  // discharge flange (top)
  g.append(svg('rect', { x: 40, y: 12, width: 12, height: 8, rx: 1, fill: '#1c3c4d', stroke: '#2b5266' }));
  // suction flange (left)
  g.append(svg('rect', { x: 4, y: 44, width: 8, height: 12, rx: 1, fill: '#1c3c4d', stroke: '#2b5266' }));
  return g;
}

// Decorative hero art (bigger, glossier pump on a baseplate).
export function heroPumpSVG() {
  return `
  <svg viewBox="0 0 400 340" xmlns="http://www.w3.org/2000/svg" class="hero-art" aria-hidden="true">
    <defs>
      <linearGradient id="mtl" x1="0" x2="1"><stop offset="0" stop-color="#2b5266"/><stop offset="1" stop-color="#16303e"/></linearGradient>
      <radialGradient id="gl" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#34b6ff" stop-opacity=".5"/><stop offset="1" stop-color="#34b6ff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="40" y="250" width="320" height="26" rx="6" fill="#0e2230" stroke="#1f3f50"/>
    <!-- motor -->
    <rect x="210" y="150" width="130" height="90" rx="14" fill="url(#mtl)" stroke="#3a6076"/>
    ${Array.from({ length: 9 }).map((_, i) => `<line x1="${222 + i * 13}" y1="156" x2="${222 + i * 13}" y2="234" stroke="#0c1c26" stroke-width="3"/>`).join('')}
    <rect x="196" y="182" width="20" height="26" rx="4" fill="#16303e" stroke="#3a6076"/>
    <!-- pump volute -->
    <circle cx="120" cy="196" r="70" fill="url(#mtl)" stroke="#3a6076" stroke-width="2"/>
    <circle cx="120" cy="196" r="70" fill="url(#gl)"/>
    <circle cx="120" cy="196" r="30" fill="#0c1c26" stroke="#21d4a8" stroke-width="2"/>
    <g transform="translate(120 196)">
      ${Array.from({ length: 6 }).map((_, i) => `<path d="M0 0 Q14 -6 26 -20" fill="none" stroke="#21d4a8" stroke-width="4" stroke-linecap="round" transform="rotate(${i * 60})"/>`).join('')}
      <circle r="7" fill="#34b6ff"/>
    </g>
    <rect x="104" y="104" width="32" height="26" rx="4" fill="#16303e" stroke="#3a6076"/>
    <rect x="30" y="182" width="24" height="30" rx="4" fill="#16303e" stroke="#3a6076"/>
    <text x="120" y="300" text-anchor="middle" fill="#64808f" font-size="13" font-family="monospace" letter-spacing="2">WILO · CENTRIFUGAL</text>
  </svg>`;
}
