/* Spiellogik: wird vom Spiel, vom Levelgenerator und von den Tests benutzt.
   Ein Rätsel ist n (Kantenlänge) und reg (Farbgebiet je Feld, zeilenweise). */
(function (root) {
  const COLORS = [
    { nom: 'rote', dat: 'roten' }, { nom: 'blaue', dat: 'blauen' },
    { nom: 'gelbe', dat: 'gelben' }, { nom: 'grüne', dat: 'grünen' },
    { nom: 'violette', dat: 'violetten' }, { nom: 'orange', dat: 'orangen' },
    { nom: 'türkise', dat: 'türkisen' }, { nom: 'rosa', dat: 'rosa' },
    { nom: 'braune', dat: 'braunen' }, { nom: 'graue', dat: 'grauen' }];
  const ROW = 0, COL = 1, REG = 2;

  const unitOf = (n, reg, i, kind) => kind === ROW ? Math.floor(i / n) : kind === COL ? i % n : reg[i];
  function conflicts(n, reg, a, b) {
    if (a === b) return false;
    const ra = Math.floor(a / n), rb = Math.floor(b / n), ca = a % n, cb = b % n;
    return ra === rb || ca === cb || reg[a] === reg[b] || (Math.abs(ra - rb) < 2 && Math.abs(ca - cb) < 2);
  }
  function peers(n, reg, i) {
    const out = [];
    for (let j = 0; j < n * n; j++) if (conflicts(n, reg, i, j)) out.push(j);
    return out;
  }
  function combos(list, k) {
    if (!k) return [[]];
    const out = [];
    list.forEach((x, i) => combos(list.slice(i + 1), k - 1).forEach(c => out.push([x, ...c])));
    return out;
  }
  const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
  const nom = (k, u) => k === ROW ? `Zeile ${u + 1}` : k === COL ? `Spalte ${u + 1}` : `Das ${COLORS[u].nom} Gebiet`;
  const dat = (k, u) => k === ROW ? `in Zeile ${u + 1}` : k === COL ? `in Spalte ${u + 1}` : `im ${COLORS[u].dat} Gebiet`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function group(k, us) {
    if (k === REG) return 'die Gebiete ' + join(us.map(u => COLORS[u].nom.replace(/^./, c => c.toUpperCase())));
    return (k === ROW ? 'die Zeilen ' : 'die Spalten ') + join(us.map(u => u + 1));
  }

  /* Nächster logischer Schritt. cand[i]: hier könnte noch ein Fisch hin. fish: gesetzte Felder. */
  function nextStep(n, reg, cand, fish) {
    const N = n * n, units = [[], [], []];
    for (let k = 0; k < 3; k++) {
      const done = new Set(fish.map(f => unitOf(n, reg, f, k)));
      for (let u = 0; u < n; u++) if (!done.has(u)) {
        const cells = [];
        for (let i = 0; i < N; i++) if (cand[i] && unitOf(n, reg, i, k) === u) cells.push(i);
        units[k].push({ k, u, cells });
      }
    }
    const all = [...units[REG], ...units[ROW], ...units[COL]];
    if (all.some(x => !x.cells.length)) return { type: 'dead' };
    for (const x of all) if (x.cells.length === 1)
      return { type: 'place', cells: x.cells, focus: x.cells, unit: [x.k, x.u], cost: 1,
        why: `${cap(dat(x.k, x.u))} ist nur noch ein Feld frei. Dort muss der Fisch hin.` };

    const pairs = [[REG, ROW], [REG, COL], [ROW, REG], [COL, REG]];
    const confined = size => {
      for (const [a, b] of pairs) for (const g of combos(units[a].filter(x => new Set(x.cells.map(i => unitOf(n, reg, i, b))).size <= size), size)) {
        const focus = g.flatMap(x => x.cells), into = [...new Set(focus.map(i => unitOf(n, reg, i, b)))].sort((p, q) => p - q);
        if (into.length !== size) continue;
        const own = new Set(focus), cells = [];
        for (let i = 0; i < N; i++) if (cand[i] && !own.has(i) && into.includes(unitOf(n, reg, i, b))) cells.push(i);
        if (!cells.length) continue;
        const why = size === 1
          ? `${nom(a, g[0].u)} hat nur noch ${dat(b, into[0])} Platz. Dort fallen alle anderen Felder weg.`
          : `${cap(group(a, g.map(x => x.u)))} passen nur noch in ${group(b, into)}. Dort ist für andere Fische kein Platz mehr.`;
        return { type: 'elim', cells, focus, why, cost: [0, 2, 7, 14, 22][size] };
      }
      return null;
    };
    const one = confined(1);
    if (one) return one;
    for (const x of [...all].sort((p, q) => p.cells.length - q.cells.length)) {
      const cells = [];
      for (let i = 0; i < N; i++) if (cand[i] && x.cells.every(j => conflicts(n, reg, i, j))) cells.push(i);
      if (cells.length) return { type: 'elim', cells, focus: x.cells, cost: x.cells.length < 4 ? 3 : 5,
        why: `Ein Fisch auf ${cells.length > 1 ? 'einem der markierten Felder' : 'dem markierten Feld'} würde ${dat(x.k, x.u)} jeden Platz wegnehmen. Also ${cells.length > 1 ? 'fallen sie' : 'fällt es'} weg.` };
    }
    for (let s = 2; s < 5; s++) { const r = confined(s); if (r) return r; }
    return null;
  }

  function apply(n, reg, cand, fish, step) {
    if (step.type === 'elim') step.cells.forEach(i => { cand[i] = false; });
    else {
      const f = step.cells[0];
      fish.push(f); cand[f] = false;
      peers(n, reg, f).forEach(i => { cand[i] = false; });
    }
  }

  /* Löst nur mit Logik. Ergebnis null, wenn Raten nötig wäre. */
  function solve(n, reg) {
    const cand = Array(n * n).fill(true), fish = [];
    let cost = 0, steps = 0;
    while (fish.length < n) {
      const s = nextStep(n, reg, cand, fish);
      if (!s || s.type === 'dead') return null;
      cost += s.cost; steps++;
      apply(n, reg, cand, fish, s);
    }
    return { fish: fish.sort((a, b) => a - b), cost, steps };
  }

  /* Zählt Lösungen durch Ausprobieren (höchstens max). */
  function solutions(n, reg, max) {
    const out = [], pos = [];
    (function go(r, cols, regs) {
      if (r === n) { out.push(pos.map((c, i) => i * n + c)); return; }
      for (let c = 0; c < n && out.length < max; c++) {
        const g = reg[r * n + c];
        if (cols >> c & 1 || regs >> g & 1 || (r && Math.abs(pos[r - 1] - c) < 2)) continue;
        pos[r] = c; go(r + 1, cols | 1 << c, regs | 1 << g);
      }
    })(0, 0, 0);
    return out;
  }

  /* Tipp: alle Denkschritte bis zum nächsten Fisch. marks: 0 leer, 1 Blase, 2 Fisch. */
  function hint(n, reg, sol, marks) {
    const wrong = sol.filter(i => marks[i] === 1);
    if (wrong.length) return [{ type: 'fix', cells: wrong, focus: [], why: wrong.length > 1
      ? 'Auf diesen Feldern liegt eine Blase, obwohl dort ein Fisch hingehört. Ich nehme die Blasen weg.'
      : 'Auf diesem Feld liegt eine Blase, obwohl dort ein Fisch hingehört. Ich nehme sie weg.' }];
    const fish = sol.filter(i => marks[i] === 2), cand = marks.map(m => m === 0);
    fish.forEach(f => peers(n, reg, f).forEach(i => { cand[i] = false; }));
    const steps = [];
    while (fish.length < n) {
      let s = nextStep(n, reg, cand, fish);
      if (!s || s.type === 'dead') {
        const f = sol.find(i => !fish.includes(i));
        s = { type: 'place', cells: [f], focus: [f], why: 'Hier gehört ein Fisch hin.' };
      }
      steps.push(s);
      if (s.type === 'place') break;
      apply(n, reg, cand, fish, s);
    }
    return steps;
  }

  const api = { COLORS, conflicts, peers, nextStep, solve, solutions, hint };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
