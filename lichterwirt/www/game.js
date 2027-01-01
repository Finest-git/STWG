'use strict';
const $ = id => document.getElementById(id);
const PER_TIP = 6, LIVES = 3, PER_VILLAGE = 10, KEY = 'lichterwirt1';
const STAR = '<svg class="star" viewBox="0 0 24 24"><path d="M12 2l3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.800l-6.300 3.600 1.500-7.100L1.800 9.400l7.200-.8z"/></svg>';
const FIRE = '<svg class="fire" viewBox="0 0 20 24"><path d="M11 0c1 6 8 8 8 15 0 6-4 9-9 9s-9-3-9-9c0-4 3-6 3-10 2 1 3 3 3 5 3-3 5-6 4-10z"/></svg>';
const MATCH = '<svg class="match" viewBox="0 0 22 38"><path class="s" d="M14 35L9 13"/><path class="h" d="M8 15c-5-1-5-7 0-13 4 5 6 11 3 13z"/></svg>';
const off = s => s.replace(/class="(\w+)"/, 'class="$1 off"');
const stars = n => `<span class="set" role="img" aria-label="${n} von 3 Sternen">${STAR.repeat(n)}${off(STAR).repeat(3 - n)}</span>`;
const fires = d => `<span class="set" role="img" aria-label="Schwierigkeit ${d} von 3">${FIRE.repeat(d)}${off(FIRE).repeat(3 - d)}</span>`;
const villageOf = l => Math.floor(l / PER_VILLAGE);
const pick = a => a[Math.floor(Math.random() * a.length)];
const snow = n => range(n).map(i => `<i class="snow" style="--x:${i * 37 % 100}%;--s:${3 + i % 4}px;--t:${6 + i * 7 % 6}s;--d:-${i * 13 % 12}s;--dx:${i * 29 % 50 - 25}px"></i>`).join('');

/* ---------- Spielstand ---------- */
let S = { done: {}, tips: 3, meter: 0, sound: true, night: true, vib: true, rules: false, cur: null };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* neuer Spielstand */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ohne Speicher spielbar */ } };
const reached = () => { let i = 0; while (i < LEVELS.length && S.done[i]) i++; return i; };

/* ---------- Ton und Vibration ---------- */
Sound.set(S.sound, S.night);
addEventListener('pointerdown', () => Sound.wake(), true);
addEventListener('click', e => { if (e.target.closest('button:not(.quiet)')) Sound.play('tap'); }, true);
document.addEventListener('visibilitychange', () => Sound.pause(document.hidden));
window.appPause = p => Sound.pause(p); // von Android gerufen
const buzz = p => { if (S.vib && navigator.vibrate) navigator.vibrate(p); };

/* ---------- Ansichten ---------- */
let view = 'home';
function show(v) {
  view = v; $('party').innerHTML = '';
  for (const s of ['home', 'levels', 'rank', 'game']) $(s).hidden = s !== v;
}
/* Startbild: das Dorf, in dem man gerade ist. Gelöste Level sind beleuchtete Häuser */
const SPOTS = [[6, 150, 52], [24, 158, 46], [66, 162, 46], [83, 148, 52], [-3, 88, 72], [15, 96, 66], [67, 98, 66], [84, 84, 72], [3, 14, 92], [73, 12, 92]];
function home() {
  closeDialog();
  const r = reached(), v = Math.min(villageOf(r), VILLAGES.length - 1);
  $('play').textContent = r === LEVELS.length ? 'Dorf aussuchen' : r ? `Weiter mit Level ${r + 1}` : 'Los geht’s';
  $('toRank').textContent = `Rangliste: Platz ${Rank.place(S.done, 0)}`;
  $('scene').innerHTML = sky(v) + `<i class="snow1"></i><div class="church">${church(r === LEVELS.length)}</div><i class="snow2"></i>` +
    SPOTS.map(([x, y, w], i) => { const on = !!S.done[v * PER_VILLAGE + i]; return `<div class="hs${on ? ' on' : ''}" style="--x:${x}%;--y:${y}px;--w:${w}px">${chalet(null, on)}</div>`; }).join('') + torch() + snow(26);
  show('home');
}
function levels() {
  closeDialog();
  const r = reached(), sum = Object.values(S.done).reduce((a, b) => a + b, 0);
  $('levelInfo').textContent = `${sum} von ${LEVELS.length * 3} Sternen`;
  $('list').innerHTML = VILLAGES.map((name, v) => {
    const ls = range(PER_VILLAGE).map(i => v * PER_VILLAGE + i), lit = ls.filter(l => S.done[l]).length;
    return `<section class="dorf">${sky(v)}<div class="head"><div><h2>${name}</h2><p>${lit === PER_VILLAGE ? 'Das ganze Dorf leuchtet' : `${lit} von ${PER_VILLAGE} Häusern hell`}</p></div><div class="church">${church(lit === PER_VILLAGE)}</div></div><div class="cards">${ls.map(l => {
      const L = LEVELS[l], d = S.done[l];
      return `<button class="lv${l === r ? ' now' : ''}${d ? ' lit' : ''}" data-l="${l}" aria-label="Level ${l + 1}" ${l > r ? 'disabled' : ''}>${chalet(l + 1, !!d)}<span>${L.n} × ${L.n}</span>${d ? stars(d) : fires(L.d)}</button>`;
    }).join('')}</div></section>`;
  }).join('');
  show('levels');
  const n = $('list').querySelector('.now'); if (n) n.scrollIntoView({ block: 'center' });
}
const rankRow = x => `<b>${x.place}</b><i>${x.me ? torch() : lamp(x.id)}</i><span>${x.name}</span><span>${x.pts}</span>`;
function rank() {
  closeDialog();
  const t = Rank.table(S.done, 0), me = t.findIndex(x => x.me);
  $('rankInfo').textContent = me ? `Noch ${t[me - 1].pts - t[me].pts} Punkte, dann überholst du ${t[me - 1].name}.` : 'Du stehst auf Platz 1. Du bist der hellste Kopf im Tal!';
  $('rankList').innerHTML = t.map(x => `<li class="rk${x.me ? ' me' : ''}${x.place < 4 ? ' top' : ''}">${rankRow(x)}</li>`).join('') +
    '<li><p>Alle ausser dir sind virtuelle Spieler. Punkte gibt es für jedes gelöste Level: mehr für grosse und schwere, volle Punkte für drei Sterne.</p></li>';
  show('rank');
  $('rankList').children[me].scrollIntoView({ block: 'center' });
}

/* ---------- Spiel ---------- marks: 0 leer, 1 Schneeflocke, 2 Fackel */
const G = { l: 0, n: 5, g: null, sol: [], marks: [], errs: 0, undo: [], mode: 'flake', tip: null, busy: false, run: 0, paid: -1 };
let cells = [];
const persist = () => { S.cur = { l: G.l, marks: G.marks, errs: G.errs, paid: G.paid }; save(); };
const torches = () => G.g.floor.filter(c => G.marks[c] === 2);
const burning = () => torches().length;

function start(l, fresh) {
  closeDialog();
  const p = LEVELS[l], c = !fresh && S.cur && S.cur.l === l && S.cur.marks.length === p.map.length ? S.cur : null;
  Object.assign(G, { l, n: p.n, g: Logic.geometry(p.n, p.map), sol: p.sol, marks: c ? c.marks.slice() : Array(p.map.length).fill(0), errs: c ? c.errs : 0, undo: [], mode: 'flake', tip: null, busy: false, run: G.run + 1, paid: c ? c.paid : -1 });
  if (p.given >= 0) G.marks[p.given] = 2; // Startfackel bei schweren Leveln
  drag = null; last = { i: -1, t: 0 };
  $('lvl').textContent = `Level ${l + 1}`; $('village').textContent = VILLAGES[villageOf(l)];
  $('game').classList.remove('bright'); $('frame').className = '';
  $('band').innerHTML = sky(villageOf(l), 258);
  $('board').style.setProperty('--n', p.n);
  $('board').innerHTML = [...p.map].map((m, i) => `<div class="cell${m === '.' ? '' : ' home'}${i === p.given ? ' given' : ''}" role="gridcell" tabindex="0" data-i="${i}" style="--w:${Math.floor(i / p.n) + i % p.n}">${m === '.' ? '<i class="lit"></i>' : ''}</div>`).join('');
  cells = [...$('board').children];
  $('mFlake').innerHTML = `${flake()}<span>Schneeflocke</span>`;
  $('mTorch').innerHTML = `${torch()}<span>Fackel</span>`;
  show('game'); paint([], false); persist();
}
const dist = (a, b) => Math.abs(Math.floor(a / G.n) - Math.floor(b / G.n)) + Math.abs(a % G.n - b % G.n);
/* fresh: gerade angezündete Fackeln, von ihnen läuft das Licht los */
function paint(fresh = [], anim = true) {
  const { n, marks, tip, g } = G, T = torches(), lit = Logic.litBy(g, T);
  cells.forEach((c, i) => {
    const pos = `Zeile ${Math.floor(i / n) + 1}, Spalte ${i % n + 1}, `, ch = g.map[i];
    if (ch !== '.') { // Haus: hell, wenn die Zahl stimmt. 0 und Häuser ohne Zahl: wenn alle Gassen daneben hell sind
      const want = +ch, on = want > 0 ? g.next[i].filter(x => marks[x] === 2).length === want : g.next[i].every(x => lit.has(x));
      if (c.dataset.on !== String(on)) {
        const first = c.dataset.on === undefined; c.dataset.on = on;
        c.innerHTML = chalet(ch === '#' ? null : ch, on, on && !first && anim ? 'pop' : '');
        c.setAttribute('aria-label', pos + (ch === '#' ? 'Haus ohne Zahl' : `Haus mit der ${ch}`) + (on ? ', hell' : ''));
      }
      return;
    }
    const on = lit.has(i), from = fresh.filter(f => f === i || g.sees[f].has(i));
    if (on) c.style.setProperty('--l', T.some(t => dist(t, i) < 2) ? .75 : .25);
    c.style.setProperty('--d', anim && from.length ? `${240 + Math.min(...from.map(f => dist(f, i))) * 75}ms` : '0s');
    c.classList.toggle('on', on);
    const m = marks[i] === 1 && on ? 0 : marks[i]; // auf hellen Gassen schmilzt der Schnee
    if (c.dataset.m !== String(m)) {
      c.dataset.m = m;
      c.querySelectorAll('.torch,.flake').forEach(x => x.remove());
      if (m) c.insertAdjacentHTML('beforeend', m === 2 ? torch(fresh.includes(i) ? 'new' : '') : flake(anim ? 'new' : ''));
    }
    c.setAttribute('aria-label', pos + (m === 2 ? 'Fackel' : on ? 'hell' : m ? 'Schneeflocke' : 'dunkel'));
  });
  $('hint').innerHTML = tip ? hintLayer(tip) : '';
  $('info').hidden = !!tip;
  const dark = g.floor.length - lit.size;
  $('info').innerHTML = `<span>${n} × ${n}</span>${fires(LEVELS[G.l].d)}<span>${dark ? `noch ${dark} dunkel` : 'alles hell'}</span>`;
  $('lives').innerHTML = range(LIVES).map(i => i < LIVES - G.errs ? MATCH : off(MATCH)).join('');
  $('lives').setAttribute('aria-label', `${LIVES - G.errs} von ${LIVES} Zündhölzern`);
  for (const [b, m] of [['mFlake', 'flake'], ['mTorch', 'torch']]) { $(b).classList.toggle('on', G.mode === m); $(b).setAttribute('aria-pressed', G.mode === m); }
  $('undo').disabled = !G.undo.length;
  $('tip').innerHTML = isFree() ? 'Weiterhelfen<small>gratis bis zur Fackel</small>' : `1 Tipp nehmen<small>noch ${S.tips} übrig</small>`;
  $('tools').hidden = !!tip; $('tipBox').hidden = !tip;
  if (tip) {
    const many = tip.cells.length > 1;
    $('tipLead').textContent = tip.lead; $('tipText').textContent = tip.why;
    $('tipDo').textContent = { torch: many ? 'Fackeln anzünden' : 'Fackel anzünden', mark: many ? 'Flocken setzen' : 'Flocke setzen', fix: 'Flocke wegnehmen' }[tip.type];
  }
}
/* Tipp-Bild: abgedunkelt ist, was nicht zählt; weiss umrandet: worauf man schauen soll; weisser Punkt: mögliche Plätze; leuchtend: das Ergebnis */
function hintLayer(t) {
  const n = G.n, at = i => [i % n, Math.floor(i / n)], seen = new Set([...t.houses, ...t.focus, ...t.src, ...t.cells, ...t.focus.flatMap(f => G.g.see[f]), ...t.houses.flatMap(h => G.g.next[h])]);
  const box = (i, cls) => { const [x, y] = at(i); return `<rect class="${cls}" x="${x + .05}" y="${y + .05}" width=".9" height=".9" rx=".11"/>`; };
  const dark = cells.map((_, i) => { const [x, y] = at(i); return seen.has(i) ? '' : `M${x} ${y}h1v1h-1z`; }).join('');
  return `<svg viewBox="0 0 ${n} ${n}"><path class="dark" d="${dark}"/>${[...t.houses, ...t.focus].filter(i => !t.cells.includes(i)).map(i => box(i, 'why')).join('')}${t.src.map(i => { const [x, y] = at(i); return `<circle class="by" cx="${x + .5}" cy="${y + .5}" r=".15"/>`; }).join('')}${t.cells.map(i => box(i, 'aim')).join('')}</svg>`;
}
const isFree = () => G.paid === burning(); // ein bezahlter Tipp hilft weiter, bis die nächste Fackel brennt
const remember = () => { G.undo.push(G.marks.slice()); if (G.undo.length > 200) G.undo.shift(); };

function shout(text, low) {
  $('frame').querySelectorAll('.shout').forEach(s => s.remove());
  const s = document.createElement('span'); s.className = low ? 'shout low' : 'shout'; s.textContent = text;
  $('frame').append(s); setTimeout(() => s.remove(), 1400);
}
/* Fackel steckt sich in den Schnee, flammt auf, und das Licht läuft durch die Gassen */
function light(list) {
  list.forEach(i => { G.marks[i] = 2; });
  paint(list);
  list.forEach(i => {
    cells[i].insertAdjacentHTML('beforeend', range(8).map(k => `<i class="spark" style="--a:${k * 45 + 10}deg"></i>`).join(''));
    setTimeout(() => cells[i]?.querySelectorAll('.spark').forEach(x => x.remove()), 1100);
  });
  Sound.play('torch', burning() - 1); buzz([15, 200, 40]); persist();
  if (G.sol.every(x => G.marks[x] === 2)) win();
  else shout(pick(['Es werde Licht!', 'Schön hell!', 'Das brennt!', 'Gut gezündet!', 'Warm und hell!']), list[0] < G.n * G.n / 2);
}
function tryTorch(i) {
  if (G.g.map[i] !== '.' || G.marks[i] === 2) return;
  if (cells[i].classList.contains('on')) return shout('Hier ist es schon hell', i < G.n * G.n / 2);
  remember();
  if (G.sol.includes(i)) return light([i]);
  G.errs++; G.marks[i] = 1;
  Sound.play('bad'); buzz([60, 40, 60]);
  paint(); persist();
  $('lives').children[LIVES - G.errs]?.classList.add('lost');
  const c = cells[i]; c.classList.add('bad'); c.insertAdjacentHTML('beforeend', [0, 1, 2].map(k => `<i class="smoke" style="--i:${k}"></i>`).join(''));
  setTimeout(() => c.classList.remove('bad'), 440); setTimeout(() => c.querySelectorAll('.smoke').forEach(x => x.remove()), 1300);
  if (G.errs >= LIVES) { G.busy = true; S.cur = null; save(); later(1000, lose); }
}
/* Nur ausführen, wenn noch dasselbe Spiel offen ist */
function later(ms, f) { const run = G.run; setTimeout(() => { if (G.run === run && view === 'game' && G.busy) f(); }, ms); }

const FIREWORK = [[24, 13, 0, '#ffdb7a'], [72, 9, .45, '#ff7a5c'], [48, 20, .95, '#9fe0c8'], [82, 24, 1.4, '#ffdb7a'], [17, 27, 1.75, '#c9b6ff'], [56, 8, 2.1, '#ff9a3c']];
function win() {
  G.busy = true;
  const st = LIVES - G.errs, before = Rank.place(S.done, 0), old = S.done[G.l] || 0;
  S.done[G.l] = Math.max(st, old); S.cur = null;
  S.meter += Math.max(1, st - old);
  const tip = S.meter >= PER_TIP; // höchstens 3 Sterne je Sieg, also nie mehr als ein Tipp
  if (tip) { S.meter -= PER_TIP; S.tips++; }
  save();
  let open = false;
  const done = () => { if (!open) { open = true; winDialog(st, tip, before, !old); } };
  later(1000, () => {
    Sound.play('win'); buzz([30, 60, 30, 60, 30, 60, 120]);
    $('game').classList.add('bright'); $('frame').classList.add('win');
    $('party').innerHTML = snow(40) + FIREWORK.map(([x, y, d, c]) => `<div class="boom" style="--x:${x}%;--y:${y}%;--d:${d + .5}s;--c:${c}">${range(14).map(k => `<i style="--a:${k * 360 / 14}deg"></i>`).join('')}</div>`).join('');
    shout('Das Dorf leuchtet!');
    later(3400, done);
    $('game').addEventListener('pointerdown', () => later(0, done), { once: true }); // antippen überspringt
  });
}

/* Eingabe: tippen = Schneeflocke, zweimal tippen = Fackel, wischen = mehrere Flocken */
let drag = null, last = { i: -1, t: 0 };
const cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell'); return c ? +c.dataset.i : -1; };
const dark = i => G.g.map[i] === '.' && !cells[i].classList.contains('on');
function setFlake(i, v) { if (dark(i) && G.marks[i] !== v) { G.marks[i] = v; Sound.play(v ? 'flake' : 'melt'); paint(); } }
/* Haus antippen zeigt kurz die Gassen daneben */
function peek(h) { Sound.play('tap'); G.g.next[h].forEach(i => { cells[i].classList.add('peek'); setTimeout(() => cells[i]?.classList.remove('peek'), 700); }); }
$('board').addEventListener('pointerdown', e => {
  if (G.busy || G.tip || drag) return;
  const i = cellAt(e); if (i < 0) return;
  const now = performance.now(), twice = last.i === i && now - last.t < 380;
  last = { i, t: now };
  if (G.g.map[i] !== '.') return peek(i);
  if (G.mode === 'torch') return tryTorch(i);
  if (!dark(i)) return;
  if (twice) { last.i = -1; G.marks = G.undo.pop(); return tryTorch(i); } // Flocke vom ersten Tippen zurücknehmen
  remember();
  drag = { id: e.pointerId, v: G.marks[i] ? 0 : 1, at: i };
  setFlake(i, drag.v);
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const i = cellAt(e);
  if (i >= 0 && i !== drag.at) { drag.at = i; last.i = -1; setFlake(i, drag.v); }
});
const drop = e => { if (drag && e.pointerId === drag.id) { drag = null; if (view === 'game' && !G.busy) persist(); } };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('board').addEventListener('keydown', e => {
  const i = +e.target.dataset.i, d = { ArrowUp: -G.n, ArrowDown: G.n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { cells[i + d]?.focus(); e.preventDefault(); }
  if (G.busy || G.tip) return;
  if (e.key === 'Enter') tryTorch(i);
  if (e.key === ' ') { e.preventDefault(); if (dark(i)) { remember(); setFlake(i, G.marks[i] ? 0 : 1); persist(); } }
});

/* Ein Tipp zeigt genau einen Denkschritt mit Begründung */
function useTip() {
  if (G.busy || G.tip) return;
  if (!isFree() && !S.tips) return noTips();
  const t = Logic.hint(G.g, G.sol, G.marks);
  if (!t) return;
  if (!isFree()) { S.tips--; G.paid = burning(); }
  $('frame').querySelectorAll('.shout').forEach(s => s.remove());
  G.tip = t; Sound.play('tip'); paint(); persist();
}
function closeTip(act) {
  const t = G.tip; if (!t) return;
  G.tip = null;
  if (!act) return paint();
  remember();
  if (t.type === 'torch') return light(t.cells);
  t.cells.forEach(i => { G.marks[i] = t.type === 'fix' ? 0 : 1; });
  Sound.play('flake'); paint(); persist();
}

/* ---------- Dialoge ---------- */
let onClose = null;
function dialog(html, acts, close) {
  $('dialog').innerHTML = html; $('dialog').scrollTop = 0;
  onClose = close || closeDialog;
  $('dialog').querySelectorAll('[data-a]').forEach(b => { b.onclick = () => acts[b.dataset.a](b); });
  $('veil').hidden = false;
}
function closeDialog() { $('veil').hidden = true; onClose = null; }
const meter = () => `<div><div class="meter"><i style="width:${S.meter / PER_TIP * 100}%"></i></div><p>Noch ${PER_TIP - S.meter} ${PER_TIP - S.meter === 1 ? 'Stern' : 'Sterne'} bis zum nächsten Tipp</p></div>`;
function ladder(before) {
  const t = Rank.table(S.done, 0), me = t.findIndex(x => x.me), from = Math.max(0, Math.min(me - 1, t.length - 3)), up = t[me].place < before;
  const text = up ? `Platz ${before} auf ${me + 1}: Du hast ${t[me + 1].name} überholt!`
    : me === 0 ? 'Du bleibst auf Platz 1!' : `Platz ${me + 1}. Noch ${t[me - 1].pts - t[me].pts} Punkte bis ${t[me - 1].name}.`;
  return `<p>${text}</p><div class="ladder${up ? ' up' : ''}">${t.slice(from, from + 3).map(x => `<div class="rk${x.me ? ' me' : ''}">${rankRow(x)}</div>`).join('')}</div>`;
}
function winDialog(st, tip, before, first) {
  const l = G.l, v = villageOf(l), end = l === LEVELS.length - 1, full = first && l % PER_VILLAGE === PER_VILLAGE - 1;
  dialog(`<h2>${end ? 'Das ganze Tal leuchtet!' : full ? `${VILLAGES[v]} leuchtet!` : 'Alles hell!'}</h2>
    <div class="stars" role="img" aria-label="${st} von 3 Sternen">${[0, 1, 2].map(i => (i < st ? STAR : off(STAR)).replace('<svg', `<svg style="--i:${i}"`)).join('')}</div>
    <div class="row10" aria-hidden="true">${range(PER_VILLAGE).map(i => { const k = v * PER_VILLAGE + i; return chalet(null, !!S.done[k], k === l && first ? 'fresh' : ''); }).join('')}</div>
    ${full && !end ? `<div class="news">Weiter geht’s nach ${VILLAGES[v + 1]}</div>` : ''}
    ${ladder(before)}
    ${tip ? '<div class="news">1 Tipp freigespielt!</div>' : meter()}
    <button class="btn" data-a="next">${end ? 'Zur Rangliste' : full ? 'Nächstes Dorf' : 'Nächstes Level'}</button><button class="sec" data-a="again">Nochmals spielen</button>`,
  { next: () => end ? rank() : start(l + 1), again: () => start(l, true) }, levels);
  for (let i = 0; i < st; i++) setTimeout(() => { if (!$('veil').hidden) Sound.play('star', i); }, 300 + i * 220);
  if (Rank.place(S.done, 0) < before) setTimeout(() => { if (!$('veil').hidden) Sound.play('up'); }, 1150);
}
function lose() {
  Sound.play('lose');
  dialog(`<div class="hero">${torch()}</div><h2>Kein Feuer mehr!</h2><p>Alle drei Zündhölzer sind verbraucht. Versuch es nochmals.</p><button class="btn" data-a="again">Nochmals versuchen</button><button class="sec" data-a="list">Zu den Dörfern</button>`,
    { again: () => start(G.l, true), list: levels }, levels);
}
function noTips() {
  dialog(`<h2>Keine Tipps übrig</h2><p>Für ${PER_TIP} Sterne gibt es einen neuen Tipp. Du kannst auch alte Level nochmals spielen: Jeder Sieg bringt mindestens einen Stern.</p>${meter()}<button class="btn" data-a="ok">Weiterspielen</button><button class="sec" data-a="list">Altes Level spielen</button>`,
    { ok: closeDialog, list: levels });
}
function rules(then) {
  const mini = s => `<div class="mini" aria-hidden="true">${[...s].map(c => c === 'F' ? `<span class="l">${torch()}</span>` : c === 'X' ? `<span class="x">${torch()}</span>` : c === 'l' ? '<span class="l"></span>' : c === '*' ? `<span>${flake()}</span>` : c === ' ' ? '<span></span>' : `<span class="h">${chalet(c === '#' ? null : c, c !== '0')}</span>`).join('')}</div>`;
  dialog(`<h2>Regeln</h2>
    <div class="rule">${mini(' l lFl l ')}<p>Eine Fackel leuchtet geradeaus in alle vier Richtungen, bis ein Haus im Weg steht. Jede Gasse muss hell werden.</p></div>
    <div class="rule">${mini('XlX      ')}<p>Keine Fackel darf eine andere anleuchten. Steht ein Haus dazwischen, ist es erlaubt.</p></div>
    <div class="rule">${mini('lF F2l l ')}<p>Die Zahl am Haus sagt, wie viele Fackeln direkt daneben stehen. Über Eck zählt nicht. Häuser ohne Zahl verraten nichts.</p></div>
    <p>Einmal tippen setzt eine Schneeflocke: Hier kommt sicher keine Fackel hin. Zweimal tippen zündet eine Fackel an. Mit Wischen setzt du mehrere Flocken.</p>
    <p>Jede falsche Fackel kostet ein Zündholz. In schweren Leveln brennt die erste Fackel schon.</p>
    <button class="btn" data-a="ok">Alles klar</button>`, { ok: () => { closeDialog(); if (then) then(); } });
}
function options() {
  const o = (k, t) => `<button class="opt" role="switch" aria-checked="${S[k]}" data-a="${k}"><span>${t}</span><i></i></button>`;
  const flip = k => b => { S[k] = !S[k]; b.setAttribute('aria-checked', S[k]); save(); Sound.set(S.sound, S.night); if (k === 'vib') buzz(30); else Sound.wake(); };
  dialog(`<h2>Optionen</h2>${o('sound', 'Töne')}${o('night', 'Feuer und Wind im Hintergrund')}${o('vib', 'Vibration')}<button class="btn" data-a="ok">Fertig</button>`, { sound: flip('sound'), night: flip('night'), vib: flip('vib'), ok: closeDialog });
}

/* ---------- Knöpfe ---------- */
$('play').onclick = () => {
  const r = reached();
  if (r === LEVELS.length) return levels();
  if (!S.rules) { S.rules = true; save(); return rules(() => start(r)); }
  start(r);
};
$('toLevels').onclick = levels; $('toRank').onclick = rank; $('toRules').onclick = () => rules(); $('toOpts').onclick = options;
document.querySelectorAll('[data-home]').forEach(b => { b.onclick = home; }); $('back').onclick = levels;
$('list').onclick = e => { const b = e.target.closest('[data-l]'); if (b) start(+b.dataset.l); };
$('mFlake').onclick = () => { G.mode = 'flake'; paint(); };
$('mTorch').onclick = () => { G.mode = 'torch'; paint(); };
$('undo').onclick = () => { if (G.busy || !G.undo.length) return; G.marks = G.undo.pop(); paint([], false); persist(); };
$('reset').onclick = () => { if (!G.busy) dialog('<h2>Neu starten?</h2><p>Alle Fackeln und Schneeflocken in diesem Level verschwinden.</p><button class="btn" data-a="yes">Neu starten</button><button class="sec" data-a="no">Abbrechen</button>', { yes: () => start(G.l, true), no: closeDialog }); };
$('tip').onclick = useTip; $('tipDo').onclick = () => closeTip(true); $('tipSelf').onclick = () => closeTip(false);

/* Zurück-Taste von Android. true = im Spiel behandelt, false = App verlassen */
window.androidBack = () => {
  if (!$('veil').hidden) { onClose(); return true; }
  if (view === 'game') { if (G.tip) closeTip(false); else levels(); return true; }
  if (view !== 'home') { home(); return true; }
  return false;
};
home();
