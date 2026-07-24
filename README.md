# 💧 Pump & Control Simulator

Game **web edukatif (2D/2.5D)** untuk melatih teknisi, insinyur, dan tenaga penjualan
memahami operasional **pompa air industri Wilo** beserta **panel kontrol kelistrikannya** —
mengacu pada standar internasional **IEC, ISO, NFPA, dan API**.

> Implementasi dari PRD *Pump & Control Simulator* (Project Lead: DOELL), dikembangkan
> lebih jauh menjadi aplikasi yang playable, interaktif, dan siap-deploy.

## 🎮 Cara Bermain

Buka aplikasi, masukkan nama & peran, lalu selesaikan kampanye berurutan:

| Level | Fokus | Mekanik |
|-------|-------|---------|
| **1 · X-Ray Anatomi** | Identifikasi komponen | Drag-and-drop nama komponen (Impeller, Mechanical Seal, Bearing, Shaft & Coupling, Wear Ring) ke pompa transparan. |
| **2 · Wiring & Kurva Q/H** | Instalasi & SOP | Sambungkan konduktor sesuai **warna IEC 60364** (R→U, S→V, T→W, PE→PE), lalu setel **Duty Point** di **BEP** pada kurva Q/H tanpa memicu **kavitasi** (NPSH). |
| **3 · Troubleshooting** | Diagnosa terpadu | **Multimeter virtual** (ACV/DCV), telusuri akar masalah (TOR trip), dan patuhi **K3**: wajib turunkan **MCB** sebelum perbaikan fisik. |
| **Bonus · HMI RS485** | Komunikasi presisi | Layar HMI Kinco blank — rapatkan konektor **RS485 & 24V DC** dan bebaskan kabel yang terjepit di area cut-out sticker. |

### Konsekuensi kesalahan (mini-game fisika fluida)
- 🌀 **Kavitasi** — jika NPSHa < NPSHr: getaran layar, suara gemuruh, erosi impeller.
- 🔨 **Water Hammer** & **Vibrasi (misalignment)** — efek visual/audio saat prosedur salah.
- ⚠️ **Pelanggaran K3 Fatal** — menyentuh panel saat MCB masih ON (dicatat di analitik).

## 📐 Standar yang Disimulasikan
`IEC 60364 / 61439` · `ISO 9906` · `NFPA 20` · `API 682` · `ISO 1940-1 / ISO 15`

## 🧱 Arsitektur Teknis

Zero-build, **static web app** — tidak butuh bundler, langsung deploy ke GitHub Pages / hosting statis apa pun.

```
GAMES-PUMP/
├── index.html
├── css/style.css
└── js/
    ├── main.js          # Router & bootstrap (login, topbar, navigasi)
    ├── state.js         # Persistensi (localStorage) — schema Users/Level_Progress/Analytics_Logs
    ├── data.js          # Katalog aset: pompa Wilo, warna IEC, anatomi, kurva Q/H, kasus troubleshooting
    ├── audio.js         # SFX tersintesis (Web Audio) — water hammer, kavitasi, alarm
    ├── art.js           # Ilustrasi SVG inline (pump cutaway, hero)
    ├── ui.js            # Helper DOM, toast, modal
    └── scenes/
        ├── menu.js      # Home, level select, leaderboard, analitik
        ├── common.js    # Scene shell, HUD, result modal, overlay konsekuensi
        ├── easy.js      # Level 1 — X-Ray drag-drop
        ├── medium.js    # Level 2 — Wiring IEC + kurva Q/H (canvas)
        ├── hard.js      # Level 3 — Multimeter troubleshooting + K3
        └── hmi.js       # Bonus — HMI RS485
```

**Catatan implementasi:** PRD menyebut React/Vue + Phaser/Pixi + Firebase/Supabase.
Untuk menjaga game **ringan, offline-first, dan bebas build-step**, versi ini memakai
**Vanilla JS + SVG/Canvas + Web Audio**, dengan **localStorage** menggantikan BaaS
(skema data tetap sama: `Users`, `Level_Progress`, `Analytics_Logs` — MTTR, kesalahan
wiring, pelanggaran fatal K3). Semua tetap mudah dimigrasikan ke Firebase/Supabase nanti.

## 🚀 Menjalankan

Karena memakai ES Modules, jalankan lewat server statis (bukan `file://`):

```bash
# pilih salah satu
python3 -m http.server 8000
npx serve .
```

Lalu buka `http://localhost:8000`.

### Deploy ke GitHub Pages
Aktifkan **Settings → Pages → Deploy from branch** (root). Tidak ada langkah build.

## ✨ Fitur
- 4 level interaktif + sistem bintang, skor, dan unlock berjenjang
- Papan peringkat & dashboard analitik pelatihan (MTTR, error wiring, pelanggaran K3)
- Efek konsekuensi fisika (kavitasi, water hammer, getaran) dengan audio tersintesis
- Desain industrial gelap, responsif (desktop & sentuh/mobile), tanpa dependensi eksternal
- Progres tersimpan otomatis di perangkat

---
Dibuat sebagai implementasi & pengembangan PRD *Pump & Control Simulator*.
