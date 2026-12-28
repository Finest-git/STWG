/* Prüft alle 100 Level und die Tipps. Aufruf: node tools/test.js */
const assert = require('assert'), L = require('../www/logic.js'), LV = require('../www/levels.js'), R = require('../www/rank.js');
assert.equal(LV.length, 100);
assert.equal(new Set(LV.map(l => l.reg.join())).size, 100);
LV.forEach(({ n, reg, sol }, k) => {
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
  // nur mit Tipps bis zum Ende spielen: jeder Tipp zeigt genau eine richtige Forelle
  const m = Array(n * n).fill(0); m[sol[1]] = 1;
  assert.equal(L.hint(n, reg, sol, m).cell, sol[1], name + ' falscher Köder');
  m[sol[1]] = 0;
  for (let t = 0; t < n; t++) {
    const h = L.hint(n, reg, sol, m);
    assert(h.why && !/undefined/.test(h.why) && sol.includes(h.cell) && m[h.cell] === 0, name);
    m[h.cell] = 2;
  }
  assert.deepEqual(m.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0), sol, name + ' mit Tipps lösbar');
});
// Rangliste: Start auf dem letzten Platz, Platz 1 mit guten Sternen erreichbar, virtuelle Punkte sinken nie
const done = {}; let prev = R.table(done);
assert.equal(R.place(done), 20);
for (let l = 0; l < 100; l++) {
  done[l] = 3; const t = R.table(done);
  t.filter(x => !x.me).forEach(x => assert(x.pts >= prev.find(y => y.id === x.id).pts));
  prev = t;
}
assert.equal(R.place(done), 1);
console.log('Alle 100 Level sind eindeutig, ohne Raten lösbar und mit Tipps spielbar.');
