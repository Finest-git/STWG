/* Rangliste mit virtuellen Lichterwirten, je 100 Level eine Saison. Sie wachsen mit dem Fortschritt des Spielers mit;
   wer fast überall drei Sterne holt, steht nach etwa 80 bis 95 Leveln auf Platz 1. */
(function (root) {
  const LV = typeof module !== 'undefined' ? require('./levels.js') : LEVELS;
  const NAMES = ['Fackel-Fritz', 'Laternen-Leni', 'Glüh-Guido', 'Funken-Fränzi', 'Kerzen-Köbi', 'Zündholz-Züsi', 'Schnee-Sepp', 'Lawinen-Lisi', 'Docht-Dölf', 'Mondschein-Moni',
    'Eiszapfen-Emil', 'Flocken-Flurina', 'Chalet-Chasper', 'Wachs-Wanda', 'Kamin-Kari', 'Schlitten-Sina', 'Pulver-Peter', 'Gletscher-Gret', 'Nebel-Nik'];
  const full = l => LV[l].n * 10 + LV[l].d * 20;               // Punkte für drei Sterne
  const points = (l, stars) => Math.round(full(l) * stars / 3 / 5) * 5;
  const PER = 100;
  const range = s => Array.from({ length: PER }, (_, i) => s * PER + i);
  const max = s => range(s).reduce((a, l) => a + points(l, 3), 0);
  const seasonOf = l => Math.floor(l / PER);
  function rivals(solved, s) {
    const MAX = max(s);
    return NAMES.map((_, i) => {
      const id = (i + s * 7) % NAMES.length;                       // jede Saison eine andere Reihenfolge
      const k = 1 - i / (NAMES.length - 1), every = 2 + i % 3;     // k: 1 stärkster, 0 schwächster
      const at = solved >= PER ? solved : Math.max(0, solved - (solved + i) % every);
      let p = 0; for (let l = 0; l < at; l++) p += points(s * PER + l, 3);
      return { name: NAMES[id], id, pts: Math.round((MAX * (0.004 + 0.42 * k ** 1.6) + p * (0.1 + 0.42 * k)) / 5) * 5 };
    });
  }
  function table(done, s = 0) {
    const mine = range(s).filter(l => done[l]);
    const t = [...rivals(mine.length, s), { name: 'Du', id: -1, me: true, pts: mine.reduce((a, l) => a + points(l, done[l]), 0) }];
    t.sort((a, b) => b.pts - a.pts || (a.me ? -1 : b.me ? 1 : a.id - b.id));
    t.forEach((x, i) => { x.place = i + 1; });
    return t;
  }
  const place = (done, s) => table(done, s).find(x => x.me).place;
  const api = { points, table, place, seasonOf, seasons: LV.length / PER };
  if (typeof module !== 'undefined') module.exports = api; else root.Rank = api;
})(this);
