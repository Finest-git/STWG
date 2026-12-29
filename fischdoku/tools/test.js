/* Prüft alle 200 Level und die Tipps. Aufruf: node tools/test.js */
const assert = require('assert'), L = require('../www/logic.js'), LV = require('../www/levels.js'), R = require('../www/rank.js');
assert.equal(LV.length, 200);
assert.equal(new Set(LV.map(l => l.reg.join())).size, 200);
LV.forEach(({ n, reg, sol, given }, k) => {
  const name = `Level ${k + 1}`;
  assert.equal(reg.length, n * n, name);
  assert.equal(new Set(reg).size, n, name);
  assert.deepEqual(L.solutions(n, reg, 2), [sol], name + ' eindeutig');
  assert.deepEqual(L.solve(n, reg).fish, sol, name + ' ohne Raten');
  for (let g = 0; g < n; g++) { // Gebiete hängen zusammen
    const c = reg.map((v, i) => i).filter(i => reg[i] === g), seen = new Set([c[0]]), q = [c[0]];
    while (q.length) { const i = q.pop(); for (const j of c) if (!seen.has(j) && (Math.abs(i - j) === n || (Math.abs(i - j) === 1 && Math.floor(i / n) === Math.floor(j / n)))) { seen.add(j); q.push(j); } }
    assert.equal(seen.size, c.length, name + ' Gebiet ' + g);
  }
  assert.equal(L.difficulty(L.solve(n, reg).cost), LV[k].d, name + ' Schwierigkeit');
  if (k) assert.notEqual(n, LV[k - 1].n, name + ' Grösse wechselt');
  assert.equal(given >= 0, LV[k].d === 3, name + ' Startforelle nur bei schweren');
  if (given >= 0) assert(sol.includes(given), name);
  // nur mit Tipps bis zum Ende spielen: jeder Schritt begründet, richtig und nützlich. Einmal ohne, einmal mit zufälligen eigenen Ködern
  for (const own of [0, .4]) {
    const m = reg.map((_, i) => i === given ? 2 : !sol.includes(i) && Math.random() < own ? 1 : 0);
    const free = sol.find(i => i !== given); m[free] = 1;
    const fix = L.hint(n, reg, sol, m); assert.equal(fix.type, 'fix'); assert.deepEqual(fix.cells, [free]); m[free] = 0;
    while (m.filter(v => v === 2).length < n) {
      const h = L.hint(n, reg, sol, m);
      assert(h && h.lead && h.why && !/undefined|NaN/.test(h.lead + h.why), name);
      const open = m.map((v, i) => i).filter(i => m[i] === 0 && !h.ghost.includes(i));
      assert(h.cells.length && h.cells.every(i => open.includes(i)), name + ' zeigt Neues');
      if (h.type === 'place') { // alle anderen Felder der Einheit sind sichtbar gesperrt
        assert(sol.includes(h.cells[0]) && h.area.includes(h.cells[0]), name);
        h.area.forEach(i => assert(i === h.cells[0] || m[i] === 1 || h.by.some(f => L.conflicts(n, reg, f, i)), name + ' Begründung'));
        m[h.cells[0]] = 2;
      } else { // weisse Felder sind genau die freien Felder der betrachteten Einheiten
        assert.deepEqual([...h.focus].sort((a, b) => a - b), h.area.filter(i => open.includes(i)), name + ' Begründung');
        h.cells.forEach(i => { assert(!sol.includes(i), name); m[i] = 1; });
      }
    }
    assert.deepEqual(m.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0), sol, name + ' mit Tipps lösbar');
  }
});
// Rangliste: jede Saison beginnt auf dem letzten Platz, Platz 1 ist mit guten Sternen erreichbar, virtuelle Punkte sinken nie
const done = {};
for (let s = 0; s < R.seasons; s++) {
  let prev = R.table(done, s);
  assert.equal(R.place(done, s), 20);
  for (let l = s * 100; l < s * 100 + 100; l++) {
    done[l] = 3; const t = R.table(done, s);
    t.filter(x => !x.me).forEach(x => assert(x.pts >= prev.find(y => y.id === x.id).pts));
    prev = t;
  }
  assert.equal(R.place(done, s), 1);
}
console.log('Alle 200 Level sind eindeutig, ohne Raten lösbar, und jeder Tipp ist begründet.');
