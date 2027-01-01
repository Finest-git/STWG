/* Prüft alle 100 Level und die Tipps. Aufruf: node tools/test.js */
const assert = require('assert'), L = require('../www/logic.js'), LV = require('../www/levels.js'), R = require('../www/rank.js');
/* Zählt Lösungen durch blosses Ausprobieren, unabhängig von der Logik der Tipps */
function count(g, max) {
  let found = 0;
  const torch = new Set(), lit = new Map(), no = new Set();
  const free = c => !lit.get(c) && !no.has(c), add = (c, d) => [c, ...g.see[c]].forEach(x => lit.set(x, (lit.get(x) || 0) + d));
  (function go() {
    if (found >= max) return;
    for (const h of g.houses) { const k = g.next[h].filter(c => torch.has(c)).length, w = +g.map[h]; if (k > w || k + g.next[h].filter(free).length < w) return; }
    let best = null;
    for (const c of g.floor) if (!lit.get(c)) { const s = [c, ...g.see[c]].filter(free); if (!best || s.length < best.length) best = s; }
    if (!best) { if (g.houses.every(h => g.next[h].filter(c => torch.has(c)).length === +g.map[h])) found++; return; }
    const banned = [];
    for (const c of best) { torch.add(c); add(c, 1); go(); torch.delete(c); add(c, -1); no.add(c); banned.push(c); }
    banned.forEach(c => no.delete(c));
  })();
  return found;
}
assert.equal(LV.length, 100);
assert.equal(new Set(LV.map(l => l.map)).size, 100);
let steps = 0;
LV.forEach(({ n, map, sol, d, given }, k) => {
  const name = `Level ${k + 1}`, g = L.geometry(n, map);
  assert.equal(map.length, n * n, name);
  // Lösung hält alle Regeln ein
  assert.equal(L.litBy(g, sol).size, g.floor.length, name + ' alles hell');
  sol.forEach(a => sol.forEach(b => assert(!g.sees[a].has(b), name + ' Fackeln sehen sich')));
  g.houses.forEach(h => assert.equal(g.next[h].filter(c => sol.includes(c)).length, +map[h], name + ' Zahl'));
  assert.equal(count(g, 2), 1, name + ' eindeutig');
  assert.deepEqual(L.solve(g).sol, sol, name + ' ohne Raten');
  if (k && k < 99) assert.notEqual(n, LV[k - 1].n, name + ' Grösse wechselt');
  assert.equal(given >= 0, d === 3, name + ' Startfackel nur bei schweren');
  if (given >= 0) assert(sol.includes(given), name);
  // nur mit Tipps bis zum Ende spielen, einmal ohne und mehrmals mit zufälligen eigenen Flocken und Fackeln
  for (const own of [0, .2, .4, .7]) {
    const m = [...map].map((c, i) => i === given ? 2 : c !== '.' ? 0 : sol.includes(i) ? (Math.random() < own / 2 ? 2 : 0) : Math.random() < own ? 1 : 0);
    const free = sol.find(i => m[i] === 0);
    if (free !== undefined) { m[free] = 1; const f = L.hint(g, sol, m); assert.equal(f.type, 'fix'); assert.deepEqual(f.cells, [free]); m[free] = 0; }
    while (sol.some(i => m[i] !== 2)) {
      const h = L.hint(g, sol, m), lit = L.litBy(g, g.floor.filter(c => m[c] === 2));
      assert(h && h.lead && h.why && !/undefined|NaN/.test(h.lead + h.why), name + ' Tipp vorhanden');
      assert(h.cells.length && h.cells.every(i => m[i] === 0 && !lit.has(i)), name + ' zeigt Neues');
      assert(h.src.every(i => m[i] === 0 && !lit.has(i) && !h.cells.includes(i)), name + ' Punkte sind freie Plätze');
      h.cells.forEach(i => { assert.equal(sol.includes(i), h.type === 'torch', name + ' Tipp stimmt'); m[i] = h.type === 'torch' ? 2 : 1; });
      steps++;
    }
  }
});
// Rangliste: Beginn auf dem letzten Platz, Platz 1 mit guten Sternen erreichbar, virtuelle Punkte sinken nie
const done = {}; let prev = R.table(done);
assert.equal(R.place(done), 20);
for (let l = 0; l < 100; l++) { done[l] = 3; const t = R.table(done); t.filter(x => !x.me).forEach(x => assert(x.pts >= prev.find(y => y.id === x.id).pts)); prev = t; }
assert.equal(R.place(done), 1);
console.log(`Alle 100 Level sind eindeutig und ohne Raten lösbar. ${steps} Tipps geprüft, alle richtig.`);
