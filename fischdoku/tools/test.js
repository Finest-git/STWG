/* Prüft alle 100 Level und die Tipps. Aufruf: node tools/test.js */
const assert = require('assert'), L = require('../www/logic.js'), LV = require('../www/levels.js');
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
  // nur mit Tipps bis zum Ende spielen, jeder Schritt muss stimmen
  const m = Array(n * n).fill(0); m[sol[0]] = 1;
  assert.equal(L.hint(n, reg, sol, m)[0].type, 'fix'); m[sol[0]] = 0;
  for (let t = 0; t < n; t++) for (const s of L.hint(n, reg, sol, m)) {
    assert(s.why && !/undefined/.test(s.why) && s.why !== 'Hier gehört ein Fisch hin.', name);
    if (s.type === 'place') { assert(sol.includes(s.cells[0]), name); m[s.cells[0]] = 2; }
    else s.cells.forEach(i => { assert(!sol.includes(i), name); m[i] = 1; });
  }
  assert.deepEqual(m.map((v, i) => v === 2 ? i : -1).filter(i => i >= 0), sol, name + ' mit Tipps lösbar');
});
console.log('Alle 100 Level sind eindeutig, ohne Raten lösbar und mit Tipps spielbar.');
