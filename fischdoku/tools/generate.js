/* Erzeugt www/levels.js: 100 eindeutige, ohne Raten lösbare Rätsel. Aufruf: node tools/generate.js */
const fs = require('fs'), path = require('path'), L = require('../www/logic.js');
let seed = 20261228;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const near = (n, i) => { const r = Math.floor(i / n), c = i % n, o = []; if (r) o.push(i - n); if (r < n - 1) o.push(i + n); if (c) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; };

function connectedWithout(n, reg, x) {
  const cells = reg.map((g, i) => i).filter(i => reg[i] === reg[x] && i !== x);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]), q = [cells[0]];
  while (q.length) for (const j of near(n, q.pop())) if (j !== x && reg[j] === reg[x] && !seen.has(j)) { seen.add(j); q.push(j); }
  return seen.size === cells.length;
}
function make(n) {
  let sol;
  do { const p = shuffle([...Array(n).keys()]); sol = p.every((c, i) => !i || Math.abs(c - p[i - 1]) > 1) ? p.map((c, r) => r * n + c) : null; } while (!sol);
  const reg = Array(n * n).fill(-1), ids = shuffle([...Array(n).keys()]);
  sol.forEach((s, i) => { reg[s] = ids[i]; });
  const weight = ids.map(() => 0.25 + rnd());
  for (let left = n * n - n; left;) {
    const g = Math.floor(rnd() * n);
    if (rnd() > weight[g]) continue;
    const edge = [];
    reg.forEach((v, i) => { if (v === g) near(n, i).forEach(j => { if (reg[j] < 0) edge.push(j); }); });
    if (edge.length) { reg[pick(edge)] = g; left--; }
  }
  const key = sol.join();
  for (let t = 0; t < 150; t++) {
    const alts = L.solutions(n, reg, 12).filter(s => s.join() !== key);
    if (!alts.length) return { n, reg, sol };
    const alt = pick(alts), moves = [];
    for (const i of alt) if (!sol.includes(i) && connectedWithout(n, reg, i)) near(n, i).forEach(j => { if (reg[j] !== reg[i]) moves.push([i, reg[j]]); });
    if (!moves.length) return null;
    const [i, g] = pick(moves); reg[i] = g;
  }
  return null;
}
// Grösse, Anzahl Level, Auswahlpool, kleinste erlaubte Gebietsgrösse
const PLAN = [[5, 6, 60, 1], [6, 14, 160, 1], [7, 20, 260, 2], [8, 25, 300, 2], [9, 20, 240, 2], [10, 15, 200, 2]];
const levels = [], seen = new Set();
for (const [n, count, pool, min] of PLAN) {
  const list = [];
  while (list.length < pool) {
    const p = make(n);
    if (!p) continue;
    const sizes = Array(n).fill(0); p.reg.forEach(g => sizes[g]++);
    if (Math.min(...sizes) < min || Math.max(...sizes) > n * 2.8) continue;
    const s = L.solve(n, p.reg), id = p.reg.join('');
    if (!s || seen.has(id)) continue;
    seen.add(id); list.push({ ...p, cost: s.cost });
  }
  list.sort((a, b) => a.cost - b.cost);
  // von leicht bis zum 92. Perzentil gleichmässig verteilt
  for (let i = 0; i < count; i++) levels.push(list[Math.round(i / (count - 1) * (pool - 1) * 0.92)]);
  console.log(n, 'fertig', levels.slice(-count).map(l => l.cost).join(' '));
}
fs.writeFileSync(path.join(__dirname, '../www/levels.js'),
  '/* Erzeugt mit tools/generate.js. Je Level: Farbgebiet pro Feld, zeilenweise; dann Spalte des Fischs je Zeile. */\nconst LEVELS = [\n' +
  levels.map(l => `  ['${l.reg.join('')}', '${l.sol.map(i => i % l.n).join('')}'],`).join('\n') +
  "\n].map(([r, s]) => ({ n: s.length, reg: [...r].map(Number), sol: [...s].map((c, i) => i * s.length + +c) }));\nif (typeof module !== 'undefined') module.exports = LEVELS;\n");
