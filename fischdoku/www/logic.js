/* Spiellogik: wird vom Spiel, vom Levelgenerator und von den Tests benutzt.
   Ein Rätsel ist n (Kantenlänge) und reg (Farbgebiet je Feld, zeilenweise). */
(function (root) {
  const COLORS = [
    { nom: 'rote', dat: 'roten' }, { nom: 'blaue', dat: 'blauen' },
    { nom: 'gelbe', dat: 'gelben' }, { nom: 'grüne', dat: 'grünen' },
    { nom: 'cremefarbene', dat: 'cremefarbenen' }, { nom: 'orange', dat: 'orangen' },
    { nom: 'hellblaue', dat: 'hellblauen' }, { nom: 'violette', dat: 'violetten' },
    { nom: 'braune', dat: 'braunen' }, { nom: 'rosa', dat: 'rosa' }];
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
  const EACH = ['jede Zeile', 'jede Spalte', 'jedes Farbgebiet'], NUM = ['', 'eine', 'zwei', 'drei', 'vier'];
  const acc = (k, u) => k === REG ? `das ${COLORS[u].nom} Gebiet` : nom(k, u);
  /* Mehrere Einheiten: «die Zeilen 2 und 3», «das rote und das blaue Gebiet» */
  function group(k, us) {
    if (k === REG) return join(us.map(u => 'das ' + COLORS[u].nom)) + ' Gebiet';
    return (k === ROW ? 'die Zeilen ' : 'die Spalten ') + join(us.map(u => u + 1));
  }
  const groupDat = (k, us) => k === REG ? 'im ' + join(us.map(u => COLORS[u].dat)) + ' Gebiet' : (k === ROW ? 'in den Zeilen ' : 'in den Spalten ') + join(us.map(u => u + 1));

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
      return { type: 'place', cells: x.cells, focus: x.cells, units: [[x.k, x.u]], cost: 1 };

    const pairs = [[REG, ROW], [REG, COL], [ROW, REG], [COL, REG]];
    const confined = size => {
      for (const [a, b] of pairs) for (const g of combos(units[a].filter(x => new Set(x.cells.map(i => unitOf(n, reg, i, b))).size <= size), size)) {
        const focus = g.flatMap(x => x.cells), into = [...new Set(focus.map(i => unitOf(n, reg, i, b)))].sort((p, q) => p - q);
        if (into.length !== size) continue;
        const own = new Set(focus), cells = [];
        for (let i = 0; i < N; i++) if (cand[i] && !own.has(i) && into.includes(unitOf(n, reg, i, b))) cells.push(i);
        if (!cells.length) continue;
        const many = cells.length > 1, end = many ? 'Auf die leuchtenden Felder gehören Köder.' : 'Auf das leuchtende Feld gehört ein Köder.';
        const lead = `Schau auf ${size === 1 ? acc(a, g[0].u) : group(a, g.map(x => x.u))}.`;
        const why = size === 1
          ? `Die freien Felder liegen alle ${dat(b, into[0])}, also schwimmt diese Forelle sicher dort. ${cap(EACH[b])} hat nur eine Forelle. Darum ist ${acc(b, into[0])} sonst überall gesperrt. ${end}`
          : `Alle freien Felder liegen ${groupDat(b, into)}. Diese ${NUM[size]} Forellen füllen dort also ${size === 2 ? 'beide' : 'alle ' + NUM[size]} Plätze. Für andere bleibt keiner. ${end}`;
        return { type: 'elim', cells, focus, lead, why, units: g.map(x => [a, x.u]), cost: [0, 2, 7, 14, 22][size] };
      }
      return null;
    };
    const one = confined(1);
    if (one) return one;
    for (const x of [...all].sort((p, q) => p.cells.length - q.cells.length)) {
      const cells = [];
      for (let i = 0; i < N; i++) if (cand[i] && x.cells.every(j => conflicts(n, reg, i, j))) cells.push(i);
      const many = cells.length > 1;
      if (cells.length) return { type: 'elim', cells, focus: x.cells, units: [[x.k, x.u]], cost: x.cells.length < 4 ? 3 : 5,
        lead: `Schau auf ${acc(x.k, x.u)}.`,
        why: `Stell dir vor, ${many ? 'auf einem leuchtenden Feld' : 'auf dem leuchtenden Feld'} schwimmt eine Forelle. Sie würde alle freien Felder (weiss umrandet) ${dat(x.k, x.u)} sperren. Dort muss aber eine Forelle hin. ${many ? 'Also gehören auf die leuchtenden Felder Köder.' : 'Also gehört hier ein Köder hin.'}` };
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
  function solve(n, reg, given = -1) {
    const cand = Array(n * n).fill(true), fish = [];
    let cost = 0, steps = 0, first = 0;
    if (given >= 0) apply(n, reg, cand, fish, { type: 'place', cells: [given] });
    while (fish.length < n) {
      const s = nextStep(n, reg, cand, fish);
      if (!s || s.type === 'dead') return null;
      cost += s.cost; steps++; if (steps === 1) first = s.cost;
      apply(n, reg, cand, fish, s);
    }
    return { fish: fish.sort((a, b) => a - b), cost, steps, first };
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

  /* Tipp: genau ein nachvollziehbarer Denkschritt. marks: 0 leer, 1 Köder, 2 Forelle.
     cells: Ergebnis, focus: freie Felder der Begründung, area: betrachtete Einheiten,
     by: Forellen, die dort Felder sperren, ghost: durch Forellen gesperrt, aber noch ohne Köder */
  function hint(n, reg, sol, marks) {
    const N = [...marks.keys()], fish = N.filter(i => marks[i] === 2);
    const blocks = i => fish.filter(f => conflicts(n, reg, f, i));
    const ghost = N.filter(i => marks[i] === 0 && blocks(i).length);
    const wrong = sol.find(i => marks[i] === 1);
    if (wrong !== undefined) return { type: 'fix', cells: [wrong], focus: [], area: [], by: [], ghost, lead: 'Ein Köder liegt falsch.',
      why: 'Auf dem leuchtenden Feld lässt sich eine Forelle nicht ausschliessen: Mit diesem Köder geht das Rätsel nicht mehr auf. Nimm ihn wieder weg.' };
    const cand = marks.map((m, i) => m === 0 && !ghost.includes(i));
    const s = nextStep(n, reg, cand, fish);
    if (!s || s.type === 'dead') return null; // kommt bei geprüften Leveln nicht vor
    const area = N.filter(i => s.units.some(([k, u]) => unitOf(n, reg, i, k) === u));
    const open = area.filter(i => ghost.includes(i));
    // möglichst wenige Forellen nennen: die, die am meisten der offenen Felder erklären
    const by = [];
    for (let rest = open; rest.length;) {
      const f = [...fish].sort((a, b) => rest.filter(i => conflicts(n, reg, b, i)).length - rest.filter(i => conflicts(n, reg, a, i)).length)[0];
      by.push(f); rest = rest.filter(i => !conflicts(n, reg, f, i));
    }
    if (s.type === 'place') {
      const [k, u] = s.units[0], baits = area.some(i => marks[i] === 1);
      s.lead = `Schau auf ${acc(k, u)}.`;
      const cause = join([...(baits ? ['deine Köder'] : []), ...(by.length ? [by.length > 1 ? 'die hellen Forellen' : 'die helle Forelle'] : [])]);
      s.why = area.length === 1 ? 'Es hat nur ein einziges Feld. Jedes Farbgebiet hat eine Forelle, also schwimmt sie hier.'
        : `${cap(EACH[k])} hat genau eine Forelle. ${area.length === 2 ? 'Das andere Feld ist' : `Hier sind ${area.length - 1} von ${area.length} Feldern`} gesperrt, durch ${cause}. Übrig bleibt nur das leuchtende Feld.`;
    }
    return { ...s, area, by, ghost };
  }

  /* Schwierigkeit in Angelhaken: 1 leicht, 2 mittel, 3 schwer */
  const difficulty = cost => cost <= 18 ? 1 : cost <= 34 ? 2 : 3;

  const api = { COLORS, conflicts, peers, nextStep, solve, solutions, hint, difficulty };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
