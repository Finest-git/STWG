'use strict';
const $ = id => document.getElementById(id);
$('defs').innerHTML = DEFS; $('poster').innerHTML = POSTER; $('heroFish').innerHTML = trout(); $('band').innerHTML = BAND;

const PER_TIP = 6, LIVES = 3, PER_BAIT = 5, KEY = 'fischdoku2';
const STAR = '<svg class="star" viewBox="0 0 24 24"><path d="M12 2l3 6.600 7.200.8-5.400 4.900 1.500 7.100L12 17.800l-6.300 3.600 1.500-7.100L1.800 9.400l7.200-.8z"/></svg>';
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C4 15 2 11 2 7.500a5 5 0 0 1 10-1.500 5 5 0 0 1 10 1.500C22 11 20 15 12 21z"/></svg>';
const HOOK = '<svg class="hook" viewBox="0 0 24 24"><path d="M15 2v13a5 5 0 0 1-10 0v-3l-3 3"/></svg>';
const off = s => s.replace(/class="(\w+)"/, 'class="$1 off"');
const stars = n => STAR.repeat(n) + off(STAR).repeat(3 - n);
const hooks = d => `<span class="set" role="img" aria-label="Schwierigkeit ${d} von 3">${HOOK.repeat(d)}${off(HOOK).repeat(3 - d)}</span>`;
const baitOf = l => Math.floor(l / PER_BAIT) % BAITS.length;
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Spielstand ---------- */
let S = { done: {}, tips: 3, meter: 0, sound: true, vib: true, rules: false, cur: null };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* neuer Spielstand */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ohne Speicher spielbar */ } };
const reached = () => { let i = 0; while (i < LEVELS.length && S.done[i]) i++; return i; };
const tipsText = n => n === 1 ? '1 Tipp' : `${n} Tipps`;

/* ---------- Ton und Vibration ---------- */
let audio;
function tone(notes, type = 'sine', vol = .16) {
  if (!S.sound) return;
  try {
    audio = audio || new AudioContext(); audio.resume();
    notes.forEach(([f, at, len, to]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
    });
  } catch (e) { /* kein Ton verfügbar */ }
}
function splash(at, vol = .22) { // Platschen: kurzes, dumpfer werdendes Rauschen
  if (!S.sound) return;
  try {
    audio = audio || new AudioContext(); audio.resume();
    const len = .4, buf = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime + at;
    n.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(400, t + len); g.gain.value = vol;
    n.connect(f).connect(g).connect(audio.destination); n.start(t);
  } catch (e) { /* kein Ton verfügbar */ }
}
const SND = {
  bait: () => tone([[520, 0, .08, 260]], 'sine', .1),
  fish: () => { tone([[440, 0, .14, 660], [660, .12, .16, 990], [1175, .28, .25]]); splash(.55); },
  bad: () => tone([[210, 0, .3, 90]], 'triangle', .3),
  win: () => { tone([[523, .1, .2], [659, .25, .2], [784, .4, .2], [1047, .55, .35], [784, .9, .15], [1047, 1.05, .7]]); splash(2.1, .35); }
};
const buzz = p => { if (S.vib && navigator.vibrate) navigator.vibrate(p); };

/* ---------- Ansichten ---------- */
let view = 'home';
function show(v) {
  view = v; $('party').innerHTML = '';
  for (const s of ['home', 'levels', 'rank', 'game']) $(s).hidden = s !== v;
}
function home() {
  closeDialog();
  const r = reached();
  $('play').textContent = r === LEVELS.length ? 'Level aussuchen' : r ? `Weiter mit Level ${r + 1}` : 'Los geht’s';
  $('toRank').textContent = `Rangliste: Platz ${Rank.place(S.done)}`;
  show('home');
}
function levels() {
  closeDialog();
  const r = reached(), sum = Object.values(S.done).reduce((a, b) => a + b, 0);
  $('levelInfo').textContent = `${sum} von 300 Sternen`;
  let h = '';
  for (let s = 0; s < LEVELS.length; s += PER_BAIT) {
    h += `<div class="stage">${bait(baitOf(s))}Level ${s + 1} bis ${s + PER_BAIT}</div><div class="cards">`;
    for (let l = s; l < s + PER_BAIT; l++) {
      const L = LEVELS[l], d = S.done[l];
      h += `<button class="lv${l === r ? ' now' : ''}" data-l="${l}" ${l > r ? 'disabled' : ''}><b>${l + 1}</b><span>${L.n} × ${L.n}</span>${hooks(L.d)}${d ? `<span class="set" role="img" aria-label="${d} von 3 Sternen">${stars(d)}</span>` : ''}</button>`;
    }
    h += '</div>';
  }
  $('list').innerHTML = h;
  show('levels');
  const n = $('list').querySelector('.now'); if (n) n.scrollIntoView({ block: 'center' });
}
const rankRow = x => `<b>${x.place}</b><i style="--c:${TILE[(x.id + 10) % 10]}">${x.me ? trout('', false) : bait(x.id % BAITS.length)}</i><span>${x.name}</span><span>${x.pts}</span>`;
function rank() {
  closeDialog();
  const t = Rank.table(S.done), me = t.findIndex(x => x.me);
  $('rankInfo').textContent = me ? `Noch ${t[me - 1].pts - t[me].pts} Punkte, dann überholst du ${t[me - 1].name}.` : 'Du stehst auf Platz 1. Petri Heil!';
  $('rankList').innerHTML = t.map(x => `<li class="rk${x.me ? ' me' : ''}${x.place < 4 ? ' top' : ''}">${rankRow(x)}</li>`).join('') +
    '<li><p>Alle ausser dir sind virtuelle Spieler. Punkte gibt es für jedes gelöste Level: mehr für grosse und schwere, volle Punkte für drei Sterne.</p></li>';
  show('rank');
  $('rankList').children[me].scrollIntoView({ block: 'center' });
}

/* ---------- Spiel ---------- */
const G = { l: 0, n: 5, reg: [], sol: [], marks: [], errs: 0, undo: [], mode: 'bait', tip: null, busy: false, run: 0 };
let cells = [];
const persist = () => { S.cur = { l: G.l, marks: G.marks, errs: G.errs }; save(); };

function start(l, fresh) {
  closeDialog();
  const p = LEVELS[l], c = !fresh && S.cur && S.cur.l === l && S.cur.marks.length === p.n * p.n ? S.cur : null;
  Object.assign(G, { l, n: p.n, reg: p.reg, sol: p.sol, marks: c ? c.marks.slice() : Array(p.n * p.n).fill(0), errs: c ? c.errs : 0, undo: [], mode: 'bait', tip: null, busy: false, run: G.run + 1 });
  drag = null; last = { i: -1, t: 0 };
  $('lvl').textContent = `Level ${l + 1}`;
  $('game').style.cssText = vars(baitOf(l));
  $('frame').className = '';
  $('mosaic').innerHTML = mosaic(p.n, p.reg);
  $('board').style.setProperty('--n', p.n);
  $('board').innerHTML = p.reg.map((g, i) => `<div class="cell" role="gridcell" tabindex="0" data-i="${i}" style="--w:${Math.floor(i / p.n) + i % p.n}"></div>`).join('');
  cells = [...$('board').children];
  $('mBait').innerHTML = `${bait(baitOf(l))}<span>${BAITS[baitOf(l)].name}</span>`;
  $('mFish').innerHTML = `${trout('', false)}<span>Forelle</span>`;
  show('game'); paint(false); persist();
}
function paint(anim = true) {
  const { n, marks, tip } = G;
  cells.forEach((c, i) => {
    const m = marks[i];
    if (c.dataset.m !== String(m)) {
      c.dataset.m = m;
      c.innerHTML = m === 2 ? `<span class="disc"></span>${trout()}` : m === 1 ? bait(baitOf(G.l), anim ? 'new' : '') : '';
      c.setAttribute('aria-label', `Zeile ${Math.floor(i / n) + 1}, Spalte ${i % n + 1}, ${['leer', 'Köder', 'Forelle'][m]}`);
    }
    c.classList.toggle('hole', !!tip && tip.cell === i);
  });
  $('frame').classList.toggle('tipping', !!tip);
  $('info').innerHTML = `<span>${n} × ${n}</span>${hooks(LEVELS[G.l].d)}<span>${marks.filter(m => m === 2).length} von ${n} Forellen</span>`;
  $('hearts').innerHTML = Array.from({ length: LIVES }, (_, i) => i < LIVES - G.errs ? HEART : HEART.replace('<svg', '<svg class="off"')).join('');
  $('hearts').setAttribute('aria-label', `${LIVES - G.errs} von ${LIVES} Herzen`);
  for (const [b, m] of [['mBait', 'bait'], ['mFish', 'fish']]) { $(b).classList.toggle('on', G.mode === m); $(b).setAttribute('aria-pressed', G.mode === m); }
  $('undo').disabled = !G.undo.length;
  $('tip').innerHTML = `1 Tipp nehmen<small>noch ${S.tips} übrig</small>`;
  $('tools').hidden = !!tip; $('tipBox').hidden = !tip;
  if (tip) $('tipText').textContent = tip.why;
}
const remember = () => { G.undo.push(G.marks.slice()); if (G.undo.length > 200) G.undo.shift(); };

function shout(text, low) {
  $('frame').querySelectorAll('.shout').forEach(s => s.remove());
  const s = document.createElement('span'); s.className = low ? 'shout low' : 'shout'; s.textContent = text;
  $('frame').append(s); setTimeout(() => s.remove(), 1400);
}
/* Forelle springt aus dem Wasser, platscht ins Feld, Tropfen und Ring */
function putFish(i) {
  G.marks[i] = 2; paint();
  const c = cells[i];
  c.insertAdjacentHTML('beforeend', '<i class="ring"></i>' + Array.from({ length: 9 }, (_, k) => `<i class="drop" style="--a:${-84 + k * 21}deg;--d:${.56 + k % 3 * .04}s"></i>`).join(''));
  c.classList.add('catch');
  setTimeout(() => { c.classList.remove('catch'); c.querySelectorAll('.ring,.drop').forEach(x => x.remove()); }, 1500);
  SND.fish(); buzz([15, 520, 40]); persist();
  if (G.sol.every(x => G.marks[x] === 2)) win();
  else shout(pick(['Angebissen!', 'Schöner Fang!', 'Petri Heil!', 'Sitzt!', 'Ein Prachtstück!']), i < G.n * G.n / 2);
}
function tryFish(i) {
  if (G.marks[i] === 2) return;
  remember();
  if (G.sol.includes(i)) return putFish(i);
  G.errs++; G.marks[i] = 1;
  SND.bad(); buzz([60, 40, 60]);
  paint(); persist();
  $('hearts').children[LIVES - G.errs]?.classList.add('lost');
  const c = cells[i]; c.classList.add('bad'); setTimeout(() => c.classList.remove('bad'), 440);
  if (G.errs >= LIVES) { G.busy = true; S.cur = null; save(); later(700, lose); }
}
/* Nur ausführen, wenn noch dasselbe Spiel offen ist */
function later(ms, f) { const run = G.run; setTimeout(() => { if (G.run === run && view === 'game' && G.busy) f(); }, ms); }

function win() {
  G.busy = true;
  const st = LIVES - G.errs, before = Rank.place(S.done), old = S.done[G.l] || 0, gain = Math.max(1, st - old);
  S.done[G.l] = Math.max(st, old); S.cur = null;
  S.meter += gain;
  const tip = S.meter >= PER_TIP; // höchstens 3 Sterne je Sieg, also nie mehr als ein Tipp
  if (tip) { S.meter -= PER_TIP; S.tips++; }
  save();
  let open = false;
  const done = () => { if (!open) { open = true; winDialog(st, tip, before, !old); } };
  later(950, () => {
    SND.win(); buzz([30, 60, 30, 60, 30, 60, 120]);
    $('frame').classList.add('win');
    $('party').innerHTML = Array.from({ length: 46 }, (_, i) => `<i class="bit" style="--x:${i * 37 % 100}%;--c:${TILE[i % 10]};--t:${1.7 + i * 7 % 11 / 9}s;--d:${i % 12 * .09}s;--dx:${(i * 29 % 90) - 45}px;--r:${300 + i * 53 % 600}deg"></i>`).join('') + `<div class="giant">${trout()}</div>`;
    shout('Alle gefangen!');
    later(3000, done);
    $('game').addEventListener('pointerdown', () => later(0, done), { once: true }); // antippen überspringt
  });
}

/* Eingabe: tippen = Köder, zweimal tippen = Forelle, wischen = mehrere Köder */
let drag = null, last = { i: -1, t: 0 };
const cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell'); return c ? +c.dataset.i : -1; };
function setBait(i, v) { if (G.marks[i] !== 2 && G.marks[i] !== v) { G.marks[i] = v; SND.bait(); paint(); } }
$('board').addEventListener('pointerdown', e => {
  if (G.busy || G.tip || drag) return;
  const i = cellAt(e); if (i < 0) return;
  const now = performance.now(), twice = last.i === i && now - last.t < 380;
  last = { i, t: now };
  if (G.marks[i] === 2) return;
  if (G.mode === 'fish') return tryFish(i);
  if (twice) { last.i = -1; G.marks = G.undo.pop(); return tryFish(i); } // Köder vom ersten Tippen zurücknehmen
  remember();
  drag = { id: e.pointerId, v: G.marks[i] ? 0 : 1, at: i };
  setBait(i, drag.v);
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const i = cellAt(e);
  if (i >= 0 && i !== drag.at) { drag.at = i; last.i = -1; setBait(i, drag.v); }
});
const drop = e => { if (drag && e.pointerId === drag.id) { drag = null; if (view === 'game' && !G.busy) persist(); } };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('board').addEventListener('keydown', e => {
  const i = +e.target.dataset.i, d = { ArrowUp: -G.n, ArrowDown: G.n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { cells[i + d]?.focus(); e.preventDefault(); }
  if (G.busy || G.tip || G.marks[i] === 2) return;
  if (e.key === 'Enter') tryFish(i);
  if (e.key === ' ') { e.preventDefault(); remember(); setBait(i, G.marks[i] ? 0 : 1); persist(); }
});

/* Ein Tipp zeigt genau eine Forelle */
function useTip() {
  if (G.busy || G.tip) return;
  if (!S.tips) return noTips();
  S.tips--; G.tip = Logic.hint(G.n, G.reg, G.sol, G.marks);
  paint(); persist();
}
function takeTip() {
  if (!G.tip) return;
  const i = G.tip.cell; G.tip = null; remember(); putFish(i);
}

/* ---------- Dialoge ---------- */
let onClose = null;
function dialog(html, acts, close) {
  $('dialog').innerHTML = html;
  onClose = close || closeDialog;
  $('dialog').querySelectorAll('[data-a]').forEach(b => { b.onclick = () => acts[b.dataset.a](b); });
  $('veil').hidden = false;
}
function closeDialog() { $('veil').hidden = true; onClose = null; }
const meter = () => `<div><div class="meter"><i style="width:${S.meter / PER_TIP * 100}%"></i></div><p>Noch ${PER_TIP - S.meter} ${PER_TIP - S.meter === 1 ? 'Stern' : 'Sterne'} bis zum nächsten Tipp</p></div>`;
function ladder(before) {
  const t = Rank.table(S.done), me = t.findIndex(x => x.me), from = Math.max(0, Math.min(me - 1, t.length - 3)), up = t[me].place < before;
  const text = up ? `Platz ${before} auf ${me + 1}: Du hast ${t[me + 1].name} überholt!`
    : me === 0 ? 'Du bleibst auf Platz 1!' : `Platz ${me + 1}. Noch ${t[me - 1].pts - t[me].pts} Punkte bis ${t[me - 1].name}.`;
  return `<p>${text}</p><div class="ladder${up ? ' up' : ''}">${t.slice(from, from + 3).map(x => `<div class="rk${x.me ? ' me' : ''}">${rankRow(x)}</div>`).join('')}</div>`;
}
function winDialog(st, tip, before, first) {
  const l = G.l, end = l === LEVELS.length - 1, change = first && !end && baitOf(l + 1) !== baitOf(l);
  dialog(`<h2>${end ? 'Alle 100 gelöst!' : 'Petri Heil!'}</h2>
    <div class="stars" role="img" aria-label="${st} von 3 Sternen">${[0, 1, 2].map(i => (i < st ? STAR : off(STAR)).replace('<svg', `<svg style="--i:${i}"`)).join('')}</div>
    ${ladder(before)}
    ${change ? `<div class="news">${bait(baitOf(l + 1))}Köderwechsel: ${BAITS[baitOf(l + 1)].name}</div>` : ''}
    ${tip ? `<div class="news">1 Tipp freigespielt!</div>` : meter()}
    <button class="btn" data-a="next">${end ? 'Zur Rangliste' : 'Nächstes Level'}</button><button class="sec" data-a="again">Nochmals spielen</button>`,
  { next: () => end ? rank() : start(l + 1), again: () => start(l, true) }, levels);
}
function lose() {
  dialog(`<div class="hero">${trout()}</div><h2>Entwischt!</h2><p>Drei Forellen waren am falschen Platz. Versuch es nochmals.</p><button class="btn" data-a="again">Nochmals versuchen</button><button class="sec" data-a="list">Zur Levelübersicht</button>`,
    { again: () => start(G.l, true), list: levels }, levels);
}
function noTips() {
  dialog(`<h2>Keine Tipps übrig</h2><p>Für ${PER_TIP} Sterne gibt es einen neuen Tipp. Du kannst auch alte Level nochmals spielen: Jeder Sieg bringt mindestens einen Stern.</p>${meter()}<button class="btn" data-a="ok">Weiterspielen</button><button class="sec" data-a="list">Altes Level spielen</button>`,
    { ok: closeDialog, list: levels });
}
function rules(then) {
  const mini = (cols, fish, baits) => `<div class="mini" aria-hidden="true">${cols.map((c, i) => `<span style="background:${TILE[c]}">${fish.includes(i) ? trout() : baits.includes(i) ? bait(0) : ''}</span>`).join('')}</div>`;
  dialog(`<h2>Regeln</h2>
    <div class="rule">${mini([6, 6, 6, 6, 4, 4, 6, 4, 4], [0], [1, 2, 3, 6])}<p>In jeder Zeile und jeder Spalte schwimmt genau eine Forelle.</p></div>
    <div class="rule">${mini([1, 1, 1, 1, 2, 2, 2, 2, 2], [1], [0, 2, 3])}<p>In jedem Farbgebiet schwimmt genau eine Forelle.</p></div>
    <div class="rule">${mini([4, 4, 4, 4, 4, 4, 4, 4, 4], [4], [0, 1, 2, 3, 5, 6, 7, 8])}<p>Forellen berühren sich nie, auch nicht über Eck.</p></div>
    <p>Einmal tippen setzt einen Köder: Hier ist sicher keine Forelle. Zweimal tippen setzt eine Forelle. Mit Wischen setzt du mehrere Köder.</p>
    <button class="btn" data-a="ok">Alles klar</button>`, { ok: () => { closeDialog(); if (then) then(); } });
}
function options() {
  const o = (k, t) => `<button class="opt" role="switch" aria-checked="${S[k]}" data-a="${k}"><span>${t}</span><i></i></button>`;
  const flip = k => b => { S[k] = !S[k]; b.setAttribute('aria-checked', S[k]); save(); if (k === 'sound') SND.fish(); else buzz(30); };
  dialog(`<h2>Optionen</h2>${o('sound', 'Töne')}${o('vib', 'Vibration')}<button class="btn" data-a="ok">Fertig</button>`, { sound: flip('sound'), vib: flip('vib'), ok: closeDialog });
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
$('mBait').onclick = () => { G.mode = 'bait'; paint(); };
$('mFish').onclick = () => { G.mode = 'fish'; paint(); };
$('undo').onclick = () => { if (G.busy || !G.undo.length) return; G.marks = G.undo.pop(); paint(false); persist(); };
$('reset').onclick = () => { if (!G.busy) dialog('<h2>Neu starten?</h2><p>Alle Forellen und Köder in diesem Level verschwinden.</p><button class="btn" data-a="yes">Neu starten</button><button class="sec" data-a="no">Abbrechen</button>', { yes: () => start(G.l, true), no: closeDialog }); };
$('tip').onclick = useTip; $('tipNext').onclick = takeTip;

/* Zurück-Taste von Android. true = im Spiel behandelt, false = App verlassen */
window.androidBack = () => {
  if (!$('veil').hidden) { onClose(); return true; }
  if (view === 'game') { levels(); return true; }
  if (view !== 'home') { home(); return true; }
  return false;
};
home();
