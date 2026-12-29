/* Hängt 100 neue Rätsel an www/levels.js an und bestimmt die Startforellen.
   Vorhandene Level bleiben unverändert, damit Spielstände gültig bleiben.
   Aufruf: node tools/generate.js <Zufallszahl>   (nur Startforellen neu: node tools/generate.js 0) */
const fs = require('fs'), path = require('path'), L = require('../www/logic.js');
const { fork } = require('child_process');
let seed = +process.argv[2] || 1;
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
const PLAN = [[6, 8, 90, 1], [7, 20, 200, 2], [8, 26, 220, 2], [9, 26, 130, 2], [10, 20, 80, 2]];
function pool([n, count, size, min]) {
  const list = [], seen = new Set();
  while (list.length < size) {
    const p = make(n);
    if (!p) continue;
    const sizes = Array(n).fill(0); p.reg.forEach(g => sizes[g]++);
    if (Math.min(...sizes) < min || Math.max(...sizes) > n * 2.8) continue;
    const s = L.solve(n, p.reg), id = p.reg.join('');
    if (!s || seen.has(id)) continue;
    seen.add(id); list.push({ ...p, cost: s.cost });
  }
  list.sort((a, b) => a.cost - b.cost);
  return Array.from({ length: count }, (_, i) => list[Math.round((0.06 + 0.9 * i / (count - 1)) * (size - 1))]);
}
/* Mischen: Grösse und Schwierigkeit wechseln von Level zu Level, passend zum letzten vorhandenen Level. */
function mix(all, prev) {
  const rest = shuffle(all.map(l => ({ ...l, d: L.difficulty(l.cost) })).sort((a, b) => a.reg.join() < b.reg.join() ? -1 : 1)), out = [];
  const take = l => out.push(rest.splice(rest.indexOf(l), 1)[0]);
  while (rest.length) {
    const p = out[out.length - 1] || prev;
    let c = rest.filter(l => l.n !== p.n && l.d !== p.d);
    if (!c.length) c = rest.filter(l => l.n !== p.n);
    if (!c.length) return null;
    // häufige Stufen zuerst abbauen, damit der Wechsel bis zum Schluss aufgeht
    const left = l => rest.filter(x => x.d === l.d).length + rest.filter(x => x.n === l.n).length;
    c = shuffle(c).slice(0, 4).sort((a, b) => left(b) - left(a));
    take(c[0]);
  }
  return out;
}
/* Startforelle für schwere Level: Der nächste Schritt soll einfach sein, der Rest möglichst knifflig bleiben. */
function given({ n, reg, sol, d }) {
  if (d < 3) return -1;
  return sol.map(f => ({ f, ...L.solve(n, reg, f), fish: 0 })).sort((a, b) => Math.max(a.first, 3) - Math.max(b.first, 3) || b.cost - a.cost)[0].f;
}
if (process.argv[3]) { process.send(pool(PLAN[process.argv[3]])); process.disconnect(); } else (async () => {
  const old = require('../www/levels.js');
  let all = old;
  if (seed) { // jede Grösse in einem eigenen Prozess
    const fresh = (await Promise.all(PLAN.map((_, i) => new Promise(ok => fork(__filename, [seed + i, i]).on('message', ok))))).flat();
  const same = o => o.slice(1).filter((l, i) => l.d === o[i].d).length;
  let best = null;
  for (let t = 0; t < 300; t++) { const o = mix(fresh, old[old.length - 1]); if (o && (!best || same(o) < same(best))) best = o; }
    all = old.concat(best);
    console.log(best.map(l => l.n + '/' + l.d).join(' '), '| gleiche Stufe hintereinander:', same(best));
  }
  fs.writeFileSync(path.join(__dirname, '../www/levels.js'),
    '/* Erzeugt mit tools/generate.js. Je Level: Farbgebiet pro Feld, zeilenweise; Spalte der Forelle je Zeile; Schwierigkeit 1 bis 3; Feld der Startforelle oder -1. */\nconst LEVELS = [\n' +
    all.map(l => `  ['${l.reg.join('')}', '${l.sol.map(i => i % l.n).join('')}', ${l.d}, ${given(l)}],`).join('\n') +
    "\n].map(([r, s, d, given]) => ({ n: s.length, d, given, reg: [...r].map(Number), sol: [...s].map((c, i) => i * s.length + +c) }));\nif (typeof module !== 'undefined') module.exports = LEVELS;\n");
})();
