// Persistent game state via localStorage. Stands in for the Firebase/Supabase
// BaaS described in the PRD (async score sync, sessions, analytics) — same schema,
// local-first so the game runs offline and deploys as a static site.

const KEY = 'pump_sim_state_v1';

const DEFAULT = {
  user: null,                 // { username, role, created_at }
  progress: {},               // levelId -> { status, stars, high_score, best_mttr }
  analytics: [],              // Analytics_Logs: { level, mttr, wiringErrors, fatalViolations, ts }
  leaderboard: [],            // { name, score, level, ts }
  totalScore: 0,
  settings: { sound: true },
};

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...structuredClone(DEFAULT), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return structuredClone(DEFAULT);
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ }
}

export function get() { return state; }

export function setUser(username, role) {
  state.user = { username, role, created_at: new Date().toISOString() };
  save();
}

export function levelProgress(id) {
  return state.progress[id] || { status: id === 'easy' ? 'unlocked' : 'locked', stars: 0, high_score: 0, best_mttr: null };
}

// Unlock order for the main campaign
const ORDER = ['easy', 'medium', 'hard'];

export function isUnlocked(id) {
  if (id === 'easy') return true;
  if (id === 'hmi' || id === 'cavitation') return (levelProgress('medium').stars > 0); // bonus after medium
  const idx = ORDER.indexOf(id);
  if (idx <= 0) return true;
  const prev = ORDER[idx - 1];
  return levelProgress(prev).stars > 0;
}

// Record a level completion; returns { newBest, prevStars }
export function completeLevel(id, { score, stars, mttr, wiringErrors = 0, fatalViolations = 0 }) {
  const cur = levelProgress(id);
  const prevStars = cur.stars || 0;
  const newBest = score > (cur.high_score || 0);
  state.progress[id] = {
    status: 'completed',
    stars: Math.max(prevStars, stars),
    high_score: Math.max(cur.high_score || 0, score),
    best_mttr: cur.best_mttr == null ? mttr : Math.min(cur.best_mttr, mttr),
  };
  state.analytics.push({ level: id, mttr, wiringErrors, fatalViolations, ts: Date.now() });
  if (state.analytics.length > 200) state.analytics.shift();

  // recompute total score = sum of high scores
  state.totalScore = Object.values(state.progress).reduce((a, p) => a + (p.high_score || 0), 0);

  // leaderboard (personal + a few seeded rivals for flavor)
  pushLeaderboard(state.user?.username || 'Teknisi', state.totalScore, id);
  save();
  return { newBest, prevStars };
}

const SEED = [
  { name: 'DOELL', role: 'Lead', base: 2450 },
  { name: 'Andi (Wilo)', role: 'Engineer', base: 1980 },
  { name: 'Rizky', role: 'Sales', base: 1520 },
  { name: 'Maya', role: 'Teknisi', base: 1240 },
  { name: 'Bagus', role: 'Teknisi', base: 900 },
];

export function pushLeaderboard(name, score) {
  state.leaderboard = state.leaderboard.filter((r) => r.name !== name);
  state.leaderboard.push({ name, score, ts: Date.now(), me: true });
  save();
}

export function leaderboard() {
  const rows = [...state.leaderboard];
  for (const s of SEED) {
    if (!rows.find((r) => r.name === s.name)) rows.push({ name: s.name, score: s.base, ts: 0 });
  }
  return rows.sort((a, b) => b.score - a.score).slice(0, 8);
}

export function analyticsSummary() {
  const a = state.analytics;
  if (!a.length) return null;
  const avg = (arr) => arr.reduce((x, y) => x + y, 0) / arr.length;
  return {
    runs: a.length,
    avgMttr: avg(a.map((x) => x.mttr || 0)),
    totalWiringErrors: a.reduce((x, y) => x + (y.wiringErrors || 0), 0),
    fatalViolations: a.reduce((x, y) => x + (y.fatalViolations || 0), 0),
  };
}

export function resetAll() {
  state = structuredClone(DEFAULT);
  save();
}
