/* Alle Zeichnungen: Forelle, Köder, Landschaft, Mosaik */
const NAVY = '#0a2b4c', CREAM = '#fffaf0', RED = '#e8502f';
const TILE = ['#ec6a4c', '#4c93c9', '#f4c550', '#4fa388', '#f7e7c3', '#f39a4f', '#a9d3de', '#9a8cc4', '#c98a5e', '#e79aa0'];

const BODY = 'M28 46C46 27 82 14 120 16 156 18 182 31 195 45 186 59 160 71 120 72 80 72 48 62 28 46Z';
const FINS = ['M34 46C22 38 12 26 4 20 10 38 10 54 4 74 13 67 24 56 34 46Z', 'M90 20C94 4 112 1 128 8L132 18Z', 'M58 30C53 20 46 19 45 24L49 34Z', 'M104 70C100 82 90 88 84 87L86 69Z', 'M66 66C62 77 53 82 47 80L50 59Z'];
const fin = p => `<path d="${p}" fill="${RED}" stroke="${NAVY}" stroke-width="1.8" stroke-linejoin="round"/>`;
const line = (d, w) => `<path d="${d}" fill="none" stroke="${NAVY}" stroke-width="${w}" stroke-linecap="round"/>`;
const TROUT = `<g>${FINS.map(fin).join('')}<g opacity=".55">${line('M9 28L30 45M10 38L30 46M10 54L30 47M9 65L30 48M100 17L104 5M110 16L114 4M120 16L122 6M92 72L88 84M98 72L93 84M55 63L51 77M60 65L56 77', 1)}</g>
<g clip-path="url(#body)"><path d="M0 0H200V95H0Z" fill="#e9b949"/><path d="M0 0H200V34C160 26 90 24 30 46L0 60Z" fill="#2f6b6a"/><path d="M20 50C70 66 150 62 200 48V95H20Z" fill="${CREAM}"/><path d="M36 45C80 40 140 40 166 44L166 51C130 54 80 54 36 50Z" fill="${RED}" opacity=".75"/>
${[[60, 34], [72, 27], [74, 38], [86, 22], [88, 33], [100, 22], [102, 32], [114, 21], [116, 31], [128, 22], [130, 32], [141, 25], [144, 35], [50, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${NAVY}"/>`).join('')}
${[[66, 50], [82, 48], [98, 51], [113, 49], [129, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.7" fill="${CREAM}"/><circle cx="${x}" cy="${y}" r="2.1" fill="${RED}"/>`).join('')}
<path d="M160 20C150 34 152 54 162 70L200 70V20Z" fill="#4f8a7e"/></g>
<path d="${BODY}" fill="none" stroke="${NAVY}" stroke-width="2"/>${line('M160 23C150 36 152 54 161 66', 1.6)}${line('M195 46C187 49 180 51 172 54', 1.8)}${fin('M150 57C138 58 126 66 121 76 136 78 150 70 157 60Z')}<circle cx="177" cy="38" r="5" fill="${CREAM}" stroke="${NAVY}" stroke-width="1.6"/><circle cx="177.600" cy="38" r="2.600" fill="${NAVY}"/></g>`;
const GLOW = `<g fill="${CREAM}" stroke="${CREAM}" stroke-width="9" stroke-linejoin="round"><path d="${BODY}"/>${FINS.map(p => `<path d="${p}"/>`).join('')}</g>`;

const st = `stroke="${NAVY}" stroke-linecap="round" stroke-linejoin="round"`;
const BAITS = [
  { name: 'Wurm', svg: `<path d="M58 8V58a18 18 0 0 1-36 0v-8l-7 9" fill="none" ${st} stroke-width="6"/><path d="M84 24C70 14 58 26 66 38 74 50 58 56 48 66 38 78 44 90 60 86 72 82 80 88 88 80" fill="none" ${st} stroke-width="19"/><path d="M84 24C70 14 58 26 66 38 74 50 58 56 48 66 38 78 44 90 60 86 72 82 80 88 88 80" fill="none" stroke="#f0a09a" stroke-width="11" stroke-linecap="round"/>` },
  { name: 'Blinker', svg: `<circle cx="50" cy="10" r="6" fill="none" ${st} stroke-width="5"/><path d="M50 17C72 30 74 56 50 72 26 56 28 30 50 17Z" fill="#f4c550" ${st} stroke-width="6"/><path d="M50 19C70 31 71 55 50 70Z" fill="${RED}"/><path d="M50 72V80M50 78c0 16-20 16-20 2M50 78c0 16 20 16 20 2" fill="none" ${st} stroke-width="6"/>` },
  { name: 'Fliege', svg: `<path d="M20 48H70c18 0 18 30 0 30-8 0-12-5-12-10" fill="none" ${st} stroke-width="6"/><path d="M26 44C34 14 60 6 78 10 74 28 56 42 34 46Z" fill="${CREAM}" ${st} stroke-width="5"/><path d="M24 40H60a8 8 0 0 1 0 16H24a8 8 0 0 1 0-16Z" fill="${RED}" ${st} stroke-width="5"/><path d="M36 41v14M47 41v14M26 56l-8 16M34 57l-5 17M42 57l-1 16M68 46l24-10M68 50h26" fill="none" ${st} stroke-width="4"/>` },
  { name: 'Wobbler', svg: `<path d="M10 44C24 20 62 20 84 42L94 54 78 54C58 68 24 64 10 44Z" fill="${CREAM}" ${st} stroke-width="6"/><path d="M13 43C27 24 60 23 80 41Z" fill="${RED}"/><circle cx="68" cy="43" r="5" fill="#fff" ${st} stroke-width="4"/><path d="M34 62v8c0 14-16 14-16 2M34 70c0 14 16 14 16 2M62 62v8c0 14-14 14-14 2M62 70c0 14 14 14 14 2" fill="none" ${st} stroke-width="5"/>` },
  { name: 'Mais', svg: `<path d="M54 6V60a17 17 0 0 1-34 0v-6l-7 8" fill="none" ${st} stroke-width="6"/><path d="M36 58C40 36 76 34 82 56 86 76 66 88 54 84 40 80 34 70 36 58Z" fill="#f4c550" ${st} stroke-width="6"/><path d="M46 78C50 66 62 64 70 76 64 84 52 84 46 78Z" fill="${CREAM}"/>` }];

/* Einmal in die Seite eingebaut, danach nur noch verwiesen */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="body"><path d="${BODY}"/></clipPath>
<symbol id="trout" viewBox="-2 -4 202 98">${TROUT}</symbol><symbol id="troutG" viewBox="-2 -4 202 98">${GLOW}${TROUT}</symbol>${BAITS.map((b, i) => `<symbol id="bait${i}" viewBox="0 0 100 100">${b.svg}</symbol>`).join('')}</defs></svg>`;
const trout = (cls = '', glow = true) => `<svg class="trout ${cls}" viewBox="-2 -4 202 98" aria-hidden="true"><use href="#trout${glow ? 'G' : ''}"/></svg>`;
const bait = (k, cls = '') => `<svg class="bait ${cls}" viewBox="0 0 100 100" aria-hidden="true"><use href="#bait${k}"/></svg>`;

/* Kulissen wechseln zusammen mit dem Köder: Himmel, Sonne, ferne Berge, Wald, Ufer, Wasser */
const SCENES = [
  ['#f6e3b4', '#e8502f', '#7fa3b5', '#2f6b6a', '#1d4a4c', '#17527f'],
  ['#cfe6ea', '#f4c550', '#7c9fc0', '#4f8f6d', '#2c6150', '#1a5f8c'],
  ['#f8cfae', '#e8502f', '#a886a5', '#5f5a86', '#3b3f69', '#24487c'],
  ['#dcecd2', '#f39a4f', '#86b3a4', '#3f8465', '#24573f', '#176273'],
  ['#f3d9d3', '#f4c550', '#8c9cc4', '#4d6a9c', '#2d4676', '#1b447a']];
const vars = k => ['sky', 'sun', 'far', 'mid', 'near', 'water'].map((n, i) => `--${n}:${SCENES[k][i]}`).join(';');
const BAND = `<svg viewBox="0 0 390 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="296" cy="68" r="50" fill="var(--sun)"/><path d="M0 108L62 36 108 78 178 2 236 76 296 40 390 106V180H0Z" fill="var(--far)"/><path d="M178 2L205 37 188 32 176 48 160 22ZM62 36L82 55 66 58 50 50ZM296 40L316 54 300 60 284 47Z" fill="${CREAM}"/><path d="M0 124L64 94 132 122 214 84 302 120 390 90V180H0Z" fill="var(--mid)"/><path d="M0 144C90 130 260 148 390 132V180H0Z" fill="var(--near)"/><path d="M0 157H390V181H0Z" fill="var(--water)"/></svg>`;
const POSTER = `<svg viewBox="0 0 390 470" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#f6e3b4" d="M0 0H390V470H0Z"/><circle cx="315" cy="148" r="80" fill="${RED}"/><path d="M0 250L58 216 98 274 200 130 285 254 345 202 390 236V330H0Z" fill="#7fa3b5"/><path d="M200 130L234 180 212 174 200 194 176 164ZM30 232L58 216 74 240 46 246ZM345 202L390 236V244L362 238 330 216Z" fill="${CREAM}"/><path d="M0 322L60 280 130 312 215 286 300 330 390 292V360H0Z" fill="#2f6b6a"/><path d="M0 348C90 334 260 350 390 336V380H0Z" fill="#1d4a4c"/><path d="M0 362H390V470H0Z" fill="#17527f"/><path d="M235 368h155v8H235zM252 388h128v7H252zM220 408h170v5H220z" fill="${RED}"/><path d="M0 428q50-14 98 0t98 0 98 0 98 0V470H0Z" fill="#0f3d66"/></svg>`;

/* Umriss eines Farbgebiets mit gerundeten Ecken. u: Feldgrösse, rad: Eckenradius */
function outline(n, reg, g, u, rad) {
  const has = (r, c) => r >= 0 && c >= 0 && r < n && c < n && reg[r * n + c] === g, E = new Map();
  const add = (x, y, dx, dy) => { const k = x + ',' + y; if (!E.has(k)) E.set(k, []); E.get(k).push([dx, dy]); };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (has(r, c)) {
    if (!has(r - 1, c)) add(c, r, 1, 0);
    if (!has(r, c + 1)) add(c + 1, r, 0, 1);
    if (!has(r + 1, c)) add(c + 1, r + 1, -1, 0);
    if (!has(r, c - 1)) add(c, r + 1, 0, -1);
  }
  let d = '';
  while (E.size) {
    let [x, y] = E.keys().next().value.split(',').map(Number), dir = null;
    const pts = [];
    for (;;) {
      const k = x + ',' + y, l = E.get(k);
      if (!l) break;
      const j = dir && l.length > 1 ? Math.max(0, l.findIndex(([a, b]) => a === -dir[1] && b === dir[0])) : 0;
      const e = l.splice(j, 1)[0];
      if (!l.length) E.delete(k);
      pts.push([x, y, e]); dir = e; x += e[0]; y += e[1];
    }
    pts.map((p, i) => [p[0] * u, p[1] * u, pts[(i + pts.length - 1) % pts.length][2], p[2]])
      .filter(p => p[2][0] !== p[3][0] || p[2][1] !== p[3][1])
      .forEach(([x, y, a, b], i) => { d += `${i ? 'L' : 'M'}${x - a[0] * rad} ${y - a[1] * rad}Q${x} ${y} ${x + b[0] * rad} ${y + b[1] * rad}`; });
    d += 'Z';
  }
  return d;
}
/* Ton-in-Ton-Muster, eines je Farbe */
const PAT = ['<path d="M0 6q5-7 10 0t10 0M0 16q5-7 10 0t10 0"/>', '<path d="M0 0a10 10 0 0 0 20 0M-10 10a10 10 0 0 0 20 0M10 10a10 10 0 0 0 20 0"/>', '<path d="M-5 5L5-5M0 20L20 0M15 25L25 15"/>', '<path d="M0 10L5 4 10 10 15 4 20 10M0 20L5 14 10 20 15 14 20 20"/>', '<circle cx="5" cy="5" r="1.2"/><circle cx="15" cy="15" r="1.2"/>',
  '<path d="M5 0V20M15 0V20"/>', '<path d="M0 5H20M0 15H20"/>', '<path d="M10 2L18 10 10 18 2 10Z"/>', '<path d="M0 0L20 20M20 0L0 20"/>', '<circle cx="10" cy="10" r="5"/>'];
function mosaic(n, reg) {
  const W = 340, u = W / n, gs = [...Array(n).keys()];
  return `<svg viewBox="-2 -2 ${W + 4} ${W + 4}" aria-hidden="true"><defs>${gs.map(g => `<pattern id="p${g}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H20V20H0Z" fill="${TILE[g]}"/><g fill="none" stroke="${NAVY}" stroke-opacity=".19" stroke-width="1.6">${PAT[g]}</g></pattern>`).join('')}</defs>${
    reg.map((g, i) => `<rect x="${i % n * u + 1.5}" y="${Math.floor(i / n) * u + 1.5}" width="${u - 3}" height="${u - 3}" rx="3" fill="url(#p${g})"/>`).join('')}${
    gs.map(g => `<path d="${outline(n, reg, g, u, 4)}" fill="none" stroke="${NAVY}" stroke-width="4"/>`).join('')}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { DEFS, POSTER, trout, bait };
