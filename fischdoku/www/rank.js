/* Rangliste mit virtuellen Anglern. Sie wachsen mit dem Fortschritt des Spielers mit;
   wer fast überall drei Sterne holt, steht nach etwa 80 bis 95 Leveln auf Platz 1. */
(function (root) {
  const LV = typeof module !== 'undefined' ? require('./levels.js') : LEVELS;
  const NAMES = ['Forellen-Fritz', 'Petri-Heidi', 'Hecht-Hansli', 'Angel-Anni', 'Köder-Karl', 'Barsch-Babs', 'Schilf-Sepp', 'Wathosen-Walti', 'Fliegen-Flo', 'Kescher-Käthi',
    'Bach-Beat', 'Steg-Steffi', 'Ruder-Ruedi', 'Schnur-Susi', 'Zander-Zoe', 'Nebel-Noldi', 'Wellen-Wanda', 'Haken-Housi', 'Teich-Trudi'];
  const full = l => LV[l].n * 10 + LV[l].d * 20;               // Punkte für drei Sterne
  const points = (l, stars) => Math.round(full(l) * stars / 3 / 5) * 5;
  const MAX = LV.reduce((a, _, l) => a + points(l, 3), 0);
  const player = done => Object.keys(done).reduce((a, l) => a + points(+l, done[l]), 0);
  function rivals(solved) {
    return NAMES.map((name, i) => {
      const k = 1 - i / (NAMES.length - 1), every = 2 + i % 3;   // k: 1 stärkster, 0 schwächster
      const at = solved >= LV.length ? solved : Math.max(0, solved - (solved + i) % every);
      let p = 0; for (let l = 0; l < at; l++) p += points(l, 3);
      return { name, id: i, pts: Math.round((MAX * (0.004 + 0.42 * k ** 1.6) + p * (0.1 + 0.42 * k)) / 5) * 5 };
    });
  }
  function table(done) {
    const solved = Object.keys(done).length;
    const t = [...rivals(solved), { name: 'Du', id: -1, me: true, pts: player(done) }];
    t.sort((a, b) => b.pts - a.pts || (a.me ? -1 : b.me ? 1 : a.id - b.id));
    t.forEach((x, i) => { x.place = i + 1; });
    return t;
  }
  const place = done => table(done).find(x => x.me).place;
  const api = { points, table, place, MAX };
  if (typeof module !== 'undefined') module.exports = api; else root.Rank = api;
})(this);
