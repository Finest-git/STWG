/* Erzeugt www/levels.js: 100 eindeutige, ohne Raten lösbare Rätsel. Aufruf: node tools/generate.js <Zufallszahl>
   Achtung: Neue Level machen alte Spielstände unpassend. */
const fs = require('fs'), path = require('path'), { fork } = require('child_process'), L = require('../www/logic.js');
let seed = +process.argv[2] || 1;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Grösse, Anzahl, Auswahlpool
const PLAN = [[5, 8, 200], [6, 20, 420], [7, 30, 500], [8, 26, 320], [9, 16, 160]];
function make(n) {
  const N = n * n, map = Array(N).fill('.'), walls = Math.round(N * (0.17 + rnd() * 0.1));
  const sym = rnd() < 0.5 ? i => N - 1 - i : i => Math.floor(i / n) * n + n - 1 - i % n; // Punkt- oder Spiegelsymmetrie
  for (const i of shuffle([...Array(N).keys()])) { if (map.filter(x => x === '#').length >= walls) break; map[i] = map[sym(i)] = '#'; }
  let g = L.geometry(n, map.join(''));
  const torches = [], lit = new Set();
  for (const c of shuffle(g.floor.slice())) if (!lit.has(c)) { torches.push(c); lit.add(c); g.see[c].forEach(x => lit.add(x)); }
  const houses = [...map.keys()].filter(i => map[i] === '#');
  if (houses.some(h => !g.next[h].length)) return null;
  houses.forEach(h => { map[h] = String(g.next[h].filter(c => torches.includes(c)).length); });
  if (!L.solve(L.geometry(n, map.join('')))) return null;
  // Zahlen weglassen, solange es ohne Raten lösbar bleibt; Nullen zuerst
  const keep = Math.floor(rnd() * houses.length * 0.5);
  for (const h of shuffle(houses).sort((a, b) => (map[b] === '0') - (map[a] === '0'))) {
    if (houses.filter(x => map[x] !== '#').length <= Math.max(3, keep)) break;
    const old = map[h]; map[h] = '#';
    if (!L.solve(L.geometry(n, map.join('')))) map[h] = old;
  }
  const s = L.solve(L.geometry(n, map.join('')));
  return { n, map: map.join(''), sol: s.sol, cost: s.cost };
}
function pool([n, count, size]) {
  const list = [], seen = new Set();
  while (list.length < size) { const p = make(n); if (p && !seen.has(p.map)) { seen.add(p.map); list.push(p); } }
  list.sort((a, b) => a.cost - b.cost);
  return Array.from({ length: count }, (_, i) => list[Math.round((0.05 + 0.93 * i / (count - 1)) * (size - 1))]);
}
const difficulty = l => l.cost <= 20 ? 1 : l.cost <= 36 ? 2 : 3;
/* Startfackel für schwere Level: nächster Schritt einfach, der Rest möglichst knifflig */
function given(l) {
  if (l.d < 3) return -1;
  const g = L.geometry(l.n, l.map);
  return l.sol.map(f => ({ f, ...L.solve(g, [f]) })).sort((a, b) => Math.max(a.first, 3) - Math.max(b.first, 3) || b.cost - a.cost)[0].f;
}
/* Grösse und Schwierigkeit wechseln von Level zu Level, der Einstieg ist sanft */
function mix(all) {
  const last = all.reduce((a, b) => b.cost > a.cost ? b : a); // das schwerste kommt zum Schluss
  const rest = shuffle(all.filter(l => l !== last)), out = [], take = l => out.push(rest.splice(rest.indexOf(l), 1)[0]);
  for (const n of [5, 6, 5, 7]) take(rest.filter(l => l.n === n).sort((a, b) => a.cost - b.cost)[0]);
  while (rest.length) {
    const p = out[out.length - 1], cap = 12 + out.length * 5;
    let c = rest.filter(l => l.n !== p.n && l.d !== p.d && l.cost <= cap);
    if (!c.length) c = rest.filter(l => l.n !== p.n && l.cost <= Math.max(cap, 30));
    if (!c.length) return null;
    const left = l => rest.filter(x => x.d === l.d).length + rest.filter(x => x.n === l.n).length;
    take(shuffle(c).slice(0, 4).sort((a, b) => left(b) - left(a))[0]);
  }
  return [...out, last];
}
if (process.argv[3]) { process.send(pool(PLAN[process.argv[3]])); process.disconnect(); } else (async () => {
  const all = (await Promise.all(PLAN.map((_, i) => new Promise(ok => fork(__filename, [seed + i, i]).on('message', ok))))).flat();
  all.forEach(l => { l.d = difficulty(l); });
  console.log('Kosten', all.map(l => l.n + ':' + l.cost).join(' '));
  const same = o => o.slice(1).filter((l, i) => l.d === o[i].d).length;
  let best = null;
  for (let t = 0; t < 300; t++) { const o = mix(all); if (o && (!best || same(o) < same(best))) best = o; }
  console.log(best.map(l => l.n + '/' + l.d).join(' '), '| gleiche Stufe hintereinander:', same(best));
  fs.writeFileSync(path.join(__dirname, '../www/levels.js'),
    "/* Erzeugt mit tools/generate.js. Je Level: Karte zeilenweise ('.' Gasse, Zahl oder # Haus), Felder der Fackeln, Schwierigkeit 1 bis 3, Startfackel oder -1 */\nconst LEVELS = [\n" +
    best.map(l => `  ['${l.map}', [${l.sol}], ${l.d}, ${given(l)}],`).join('\n') +
    "\n].map(([map, sol, d, given]) => ({ n: Math.sqrt(map.length), map, sol, d, given }));\nif (typeof module !== 'undefined') module.exports = LEVELS;\n");
})();
