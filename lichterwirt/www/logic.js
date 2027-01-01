/* Spiellogik: wird vom Spiel, vom Levelgenerator und von den Tests benutzt.
   Ein Level ist n (Kantenlänge) und map: '.' Gasse, '0'-'4' Haus mit Zahl, '#' Haus ohne Zahl.
   Eine Fackel leuchtet waagrecht und senkrecht bis zum nächsten Haus. */
(function (root) {
  function geometry(n, map) {
    const N = [...map].map((_, i) => i), floor = N.filter(i => map[i] === '.');
    const see = N.map(i => {
      const o = []; if (map[i] !== '.') return o;
      for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]])
        for (let r = Math.floor(i / n) + dr, c = i % n + dc; r >= 0 && c >= 0 && r < n && c < n && map[r * n + c] === '.'; r += dr, c += dc) o.push(r * n + c);
      return o;
    });
    const next = N.map(i => [i >= n ? i - n : -1, i % n < n - 1 ? i + 1 : -1, i + n < n * n ? i + n : -1, i % n ? i - 1 : -1].filter(j => j >= 0 && map[j] === '.'));
    return { n, map, floor, see, next, houses: N.filter(i => /[0-4]/.test(map[i])), sees: see.map(s => new Set(s)) };
  }
  function litBy(g, torches) {
    const lit = new Set(torches);
    torches.forEach(t => g.see[t].forEach(c => lit.add(c)));
    return lit;
  }
  const WORD = ['keine', 'eine', 'zwei', 'drei', 'vier'];
  const fackeln = k => `${WORD[k]} Fackel${k === 1 ? '' : 'n'}`;

  /* Nächster logischer Schritt. torches: gesetzte Fackeln, no: Felder mit Schneeflocke (Set).
     type: torch oder mark; cells: Ergebnis; house/focus/src: was die Begründung zeigt */
  function nextStep(g, torches, no) {
    const lit = litBy(g, torches), T = new Set(torches), can = c => !lit.has(c) && !no.has(c);
    const open = g.floor.filter(can), dark = g.floor.filter(c => !lit.has(c));
    const H = g.houses.map(h => ({ h, want: +g.map[h], need: +g.map[h] - g.next[h].filter(c => T.has(c)).length, free: g.next[h].filter(can) }));
    const sources = new Map(dark.map(c => [c, [c, ...g.see[c]].filter(can)]));
    if (H.some(x => x.need < 0 || x.need > x.free.length) || [...sources.values()].some(s => !s.length)) return { type: 'dead' };
    const name = x => `das Haus mit der ${x.want}`, active = H.filter(x => x.free.length);

    for (const x of active) if (x.need === x.free.length) return { type: 'torch', cells: x.free, houses: [x.h], focus: [], src: [], cost: 1, lead: `Schau auf ${name(x)}.`,
      why: x.need === x.want ? `Daneben sind nur noch ${WORD[x.need] === 'eine' ? 'ein Feld' : WORD[x.need] + ' Felder'} frei, und es braucht ${fackeln(x.need)}. Also kommt auf ${x.need > 1 ? 'jedes leuchtende Feld eine' : 'das leuchtende Feld eine'}.`
        : `Es fehl${x.need > 1 ? 'en' : 't'} noch ${fackeln(x.need)}, und daneben ${x.need > 1 ? `sind nur noch ${WORD[x.need]} Felder` : 'ist nur noch ein Feld'} frei. Also kommt ${x.need > 1 ? 'auf jedes leuchtende Feld eine' : 'sie auf das leuchtende Feld'}.` };
    for (const x of active) if (x.need === 0) return { type: 'mark', cells: x.free, houses: [x.h], focus: [], src: [], cost: 1, lead: `Schau auf ${name(x)}.`,
      why: `${x.want ? `Es hat schon ${x.want === 1 ? 'seine Fackel' : `alle ${WORD[x.want]} Fackeln`}` : 'Die 0 heisst: Daneben steht keine Fackel'}. Auf ${x.free.length > 1 ? 'die leuchtenden Felder gehören Schneeflocken' : 'das leuchtende Feld gehört eine Schneeflocke'}.` };
    for (const [c, s] of sources) if (s.length === 1) return { type: 'torch', cells: s, houses: [], focus: [c], src: [], cost: 3, lead: s[0] === c ? 'Schau auf das leuchtende Feld.' : 'Schau auf das weiss umrandete Feld.',
      why: s[0] === c ? 'Es ist noch dunkel, und kein anderes Feld kann Licht hierher bringen: Alle in Sichtweite sind schon hell oder haben eine Schneeflocke. Also muss die Fackel hier selbst stehen.'
        : 'Es ist noch dunkel. Licht kann nur noch von einem einzigen Platz kommen, alle anderen in Sichtweite sind schon hell oder haben eine Schneeflocke. Also steht dort eine Fackel.' };

    const hits = (x, c) => x === c || g.sees[x].has(c);
    for (const x of active) { // Fackel würde einem Haus die nötigen Plätze nehmen
      const cells = open.filter(c => { const own = x.free.includes(c) ? 1 : 0; return x.free.filter(f => !hits(c, f)).length < x.need - own; });
      if (cells.length) return { type: 'mark', cells, houses: [x.h], focus: [], src: x.free.filter(f => !cells.includes(f)), cost: 5, lead: `Schau auf ${name(x)}.`,
        why: `Es braucht ${x.need === x.want ? '' : 'noch '}${fackeln(x.need)}. Stell dir eine Fackel auf ${cells.length > 1 ? 'einem leuchtenden Feld' : 'dem leuchtenden Feld'} vor: Ihr Licht fiele auf Plätze neben dem Haus, und es blieben zu wenige übrig. Also ${cells.length > 1 ? 'kommen dort Schneeflocken hin' : 'kommt dort eine Schneeflocke hin'}.` };
    }
    for (const [c, s] of [...sources].sort((a, b) => a[1].length - b[1].length)) { // Fackel würde ein Feld für immer dunkel lassen
      const cells = open.filter(x => !s.includes(x) && s.every(f => hits(x, f)));
      if (cells.length) return { type: 'mark', cells, houses: [], focus: [c], src: s.filter(f => f !== c), cost: 5, lead: 'Schau auf das weiss umrandete Feld.',
        why: `Es braucht Licht von sich selbst oder von einem Feld mit weissem Punkt. Eine Fackel auf ${cells.length > 1 ? 'einem leuchtenden Feld' : 'dem leuchtenden Feld'} würde alle diese Plätze sperren, und es bliebe dunkel. Also ${cells.length > 1 ? 'kommen dort Schneeflocken hin' : 'kommt dort eine Schneeflocke hin'}.` };
    }
    for (const x of active) { // alle Anordnungen um ein Haus durchgehen
      let sets = [[]];
      x.free.forEach(f => { sets = sets.concat(sets.map(s => [...s, f])); });
      const total = sets.filter(s => s.length === x.need);
      const ok = total.filter(s => H.every(y => {
        const need = y.need - y.free.filter(f => s.includes(f)).length;
        return need >= 0 && y.free.filter(f => !s.some(t => hits(t, f))).length >= need;
      }));
      if (!ok.length) return { type: 'dead' };
      const always = x.free.filter(f => ok.every(s => s.includes(f))), never = open.filter(c => x.free.includes(c) ? ok.every(s => !s.includes(c)) : ok.every(s => s.some(t => hits(t, c))));
      const others = ok.length < total.length ? H.filter(y => y.h !== x.h && y.free.some(f => x.free.some(t => hits(t, f)))).map(y => y.h) : [];
      const poss = `Für ${fackeln(x.need)} gibt es hier ${ok.length === 1 ? 'nur eine Möglichkeit' : `${ok.length} Möglichkeiten`}${others.length ? ', sonst stimmt ein umrandetes Nachbarhaus nicht mehr' : ''}.`;
      if (always.length) return { type: 'torch', cells: always, houses: [x.h, ...others], focus: [], src: x.free.filter(f => !always.includes(f)), cost: 9, lead: `Schau auf ${name(x)}.`,
        why: `${poss} ${ok.length === 1 ? 'Dabei' : 'In jeder davon'} steht auf ${always.length > 1 ? 'den leuchtenden Feldern' : 'dem leuchtenden Feld'} eine Fackel.` };
      if (never.length) return { type: 'mark', cells: never, houses: [x.h, ...others], focus: [], src: x.free.filter(f => !never.includes(f)), cost: 9, lead: `Schau auf ${name(x)}.`,
        why: `${poss} Die Plätze dafür haben einen weissen Punkt. ${ok.length === 1 ? 'Dabei' : 'In jeder davon'} ${never.length > 1 ? 'bleiben die leuchtenden Felder ohne Fackel' : 'bleibt das leuchtende Feld ohne Fackel'}. Also Schneeflocke${never.length > 1 ? 'n' : ''}.` };
    }
    return null;
  }

  /* Löst nur mit Logik. null, wenn Raten nötig wäre. Damit ist die Lösung auch eindeutig. */
  function solve(g, given = []) {
    const torches = [...given], no = new Set();
    let cost = 0, steps = 0, first = 0;
    while (litBy(g, torches).size < g.floor.length || g.houses.some(h => g.next[h].filter(c => torches.includes(c)).length !== +g.map[h])) {
      const s = nextStep(g, torches, no);
      if (!s || s.type === 'dead') return null;
      cost += s.cost; if (!steps++) first = s.cost;
      s.cells.forEach(c => s.type === 'torch' ? torches.push(c) : no.add(c));
    }
    return { sol: torches.sort((a, b) => a - b), cost, steps, first };
  }
  /* Tipp: genau ein begründeter Denkschritt. marks: 0 leer, 1 Schneeflocke, 2 Fackel */
  function hint(g, sol, marks) {
    const torches = g.floor.filter(c => marks[c] === 2), lit = litBy(g, torches);
    const wrong = sol.filter(c => marks[c] === 1);
    if (wrong.length) return { type: 'fix', cells: [wrong[0]], houses: [], focus: [], src: [], lead: 'Eine Schneeflocke liegt falsch.',
      why: 'Auf dem leuchtenden Feld lässt sich eine Fackel nicht ausschliessen: Mit dieser Schneeflocke geht das Rätsel nicht mehr auf. Nimm sie wieder weg.' };
    const s = nextStep(g, torches, new Set(g.floor.filter(c => marks[c] === 1 && !lit.has(c))));
    return s && s.type !== 'dead' ? s : null;
  }
  const api = { geometry, litBy, nextStep, solve, hint };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(typeof window === 'undefined' ? globalThis : window);
