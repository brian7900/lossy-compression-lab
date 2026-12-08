// Answers saved only in this browser (localStorage, one key). No accounts, no network.
// Students' own photos are never saved.
const KEY = 'lossy-compression-lab-v1';
const blank = () => ({ theme: 'auto', scenarios: {}, quiz: {} });
let state = blank();
let saveOK = true;

try {
  const raw = localStorage.getItem(KEY);
  if (raw) state = { ...blank(), ...JSON.parse(raw) };
} catch { saveOK = false; }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveOK = true; } catch { saveOK = false; }
}

export const canSave = () => saveOK;

export const getTheme = () => state.theme || 'auto';
export function setTheme(t) { state.theme = t; save(); }

export const getScenario = id => state.scenarios[id] || null;
export function setScenario(id, choice) { state.scenarios[id] = choice; save(); }

export const getQuiz = id => state.quiz[id] ?? null;
export function setQuiz(id, letter) { state.quiz[id] = letter; save(); }
export function resetQuiz() { state.quiz = {}; save(); }

export function resetAll() { const theme = state.theme; state = blank(); state.theme = theme; save(); }
