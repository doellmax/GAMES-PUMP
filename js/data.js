// Learning-asset catalog driven by the PRD: Wilo pump families, IEC wiring colours,
// anatomy components, Q/H curve params, and the Hard-level troubleshooting case.

export const STANDARDS = [
  { code: 'IEC 60364 / 61439', note: 'Perakitan panel tegangan rendah, warna kabel & K3.' },
  { code: 'ISO 9906', note: 'Pengujian performa hidrolik (verifikasi titik operasi Q/H).' },
  { code: 'NFPA 20', note: 'Instalasi fire pump — overload hanya memicu alarm, tak mematikan pompa.' },
  { code: 'API 682', note: 'Desain & pengujian sistem mechanical seal.' },
  { code: 'ISO 1940-1 / ISO 15', note: 'Balancing rotor & toleransi bantalan (bearing).' },
];

export const PUMPS = [
  { id: 'mhi', name: 'Wilo-MHI', type: 'Sentrifugal Multistage Ringan', use: 'Komersial ringan / booster' },
  { id: 'helix', name: 'Wilo-Helix V', type: 'Vertical Multistage', use: 'Booster tekanan tinggi' },
  { id: 'giga-n', name: 'Wilo-Atmos GIGA-N', type: 'End-Suction Baseplate', use: 'Sirkulasi industri' },
  { id: 'stratos', name: 'Wilo-Stratos MAXO', type: 'Smart Circulator', use: 'HVAC pintar' },
  { id: 'fire', name: 'Wilo-Fire Set', type: 'Jockey + Main Pump', use: 'Proteksi kebakaran (NFPA 20)' },
];

// IEC 60364 conductor colours (Indonesian common practice per PRD)
export const WIRE_COLORS = {
  R: { key: 'R', name: 'Fasa R', css: 'var(--wire-red)', label: 'Merah' },
  S: { key: 'S', name: 'Fasa S', css: 'var(--wire-yellow)', label: 'Kuning' },
  T: { key: 'T', name: 'Fasa T', css: 'var(--wire-black)', label: 'Hitam' },
  N: { key: 'N', name: 'Netral', css: 'var(--wire-blue)', label: 'Biru' },
  PE: { key: 'PE', name: 'Grounding (PE)', css: 'var(--wire-ge)', label: 'Kuning-Hijau' },
};

// Anatomy components for the Easy X-Ray drag-drop.
// Positions are % coords over the pump SVG (0..100).
export const ANATOMY = [
  { id: 'impeller', name: 'Impeller', hint: 'Sudu pemindah energi ke fluida', x: 30, y: 52 },
  { id: 'seal', name: 'Mechanical Seal', hint: 'Penyekat poros (API 682)', x: 50, y: 52 },
  { id: 'bearing', name: 'Bearing', hint: 'Bantalan poros (ISO 15)', x: 72, y: 44 },
  { id: 'shaft', name: 'Shaft & Coupling', hint: 'Poros + kopling (alignment)', x: 62, y: 60 },
  { id: 'wearring', name: 'Wear Ring', hint: 'Cincin aus celah impeller', x: 22, y: 66 },
];

// Q/H curve model for the Medium level (Helix V-ish). H = H0 - k*Q^2
export const CURVE = {
  H0: 62,          // shutoff head (m)
  k: 0.0016,       // curve steepness
  bepQ: 120,       // best-efficiency flow (m3/h)
  qMax: 200,
  npshrAt: (q) => 1.2 + 0.00028 * q * q,   // NPSHr rises with flow
  npsha: 7.5,      // available NPSH from installation (m) — kavitasi jika NPSHr > ini
  effAt: (q) => {  // efficiency bell centered on BEP
    const d = (q - 120) / 70;
    return Math.max(0, 0.82 * Math.exp(-d * d * 2));
  },
};

// Hard-level troubleshooting case: motor tak mau start.
export const TROUBLE_CASE = {
  title: 'Pompa Wilo-Helix V tidak mau start',
  brief: 'Operator melapor: tombol START ditekan, kontaktor tidak menutup. Panel masih bertegangan. Lakukan troubleshooting sesuai SOP K3.',
  // Correct ordered procedure (subset must be followed)
  // testpoints & their live readings BEFORE isolation
  testpoints: [
    { id: 'incoming', label: 'Incoming MCB (L1-L2-L3)', v: 400, expect: 'ada tegangan', ok: true },
    { id: 'contactor_in', label: 'Input Kontaktor', v: 400, expect: 'ada tegangan', ok: true },
    { id: 'contactor_out', label: 'Output Kontaktor', v: 0, expect: 'tidak menutup', ok: false },
    { id: 'coil', label: 'Coil Kontaktor A1-A2', v: 0, expect: '24V DC hilang', ok: false, fault: true },
    { id: 'tor', label: 'Kontak bantu TOR (95-96)', v: 0, expect: 'TERBUKA — trip!', ok: false, fault: true, root: true },
    { id: 'motor', label: 'Terminal Motor U-V-W', v: 0, expect: 'tidak ada suplai', ok: false },
  ],
  faultText: 'Thermal Overload Relay (TOR) trip → kontak 95-96 membuka → coil kontaktor tak mendapat suplai → motor tak start.',
  rootId: 'tor',
};
