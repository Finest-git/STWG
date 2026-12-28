'use strict';
const $ = id => document.getElementById(id);
const TILE = ['#f0706a', '#5b9bee', '#ffdd55', '#69c46d', '#a57be0', '#ff9f45', '#58d3cf', '#ffaed0', '#b48a68', '#c3ccd2'];
const WORLDS = [['Flachwasser', '#3cc9de', '#1386b4'], ['Lagune', '#2fc4c4', '#0e7f9c'], ['Seerosenteich', '#4fbf9c', '#14746f'], ['Korallenriff', '#3fb0e0', '#22609f'], ['Kaiserriff', '#6a8fe8', '#3b4ba8'],
  ['Sandbank', '#3a9cc4', '#1d5580'], ['Seegraswald', '#2f9d8a', '#0f4e5c'], ['Hohe See', '#2a7fbf', '#103d70'], ['Haibucht', '#3c6f94', '#12304c'], ['Tiefsee', '#2b3f7a', '#0c1236']];
const PER_TIP = 6, LIVES = 3, KEY = 'fischdoku1';
const STAR = '<svg class="star" viewBox="0 0 24 24"><path d="M12 1.5l3.2 6.9 7.3.9-5.4 5.1 1.5 7.4L12 18.1l-6.6 3.7 1.5-7.4L1.5 9.3l7.3-.9z"/></svg>';
const OFF = STAR.replace('"star"', '"star off"');
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C4 15 2 11 2 7.500a5 5 0 0 1 10-1.500 5 5 0 0 1 10 1.500C22 11 20 15 12 21z"/></svg>';

/* ---------- Spielstand ---------- */
let S = { done: {}, tips: 3, meter: 0, sound: true, vib: true, auto: true, rules: false, cur: null };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* neuer Spielstand */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ohne Speicher spielbar */ } };
const reached = () => { let i = 0; while (i < LEVELS.length && S.done[i]) i++; return i; };
const world = l => Math.floor(l / 10);
const starSum = () => Object.values(S.done).reduce((a, b) => a + b, 0);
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
const SND = {
  bubble: () => tone([[420, 0, .09, 900]], 'sine', .08),
  fish: () => tone([[520, 0, .12, 780], [780, .1, .2, 1040]]),
  bad: () => tone([[210, 0, .3, 90]], 'triangle', .3),
  win: () => tone([[523, 0, .2], [659, .13, .2], [784, .26, .2], [1047, .39, .5]]),
};
const buzz = p => { if (S.vib && navigator.vibrate) navigator.vibrate(p); };

/* ---------- Ansichten ---------- */
let view = 'home';
function show(v) {
  view = v;
  for (const s of ['home', 'levels', 'game']) $(s).hidden = s !== v;
  sea(world(v === 'game' ? G.l : Math.min(reached(), 99)));
}
function sea(w) {
  const st = document.documentElement.style;
  st.setProperty('--top', WORLDS[w][1]); st.setProperty('--bot', WORLDS[w][2]); st.setProperty('--sand', w > 6 ? .25 : 1);
}
function home() {
  closeDialog();
  const r = reached(), all = r === LEVELS.length;
  $('play').textContent = all ? 'Level aussuchen' : r ? `Weiter mit Level ${r + 1}` : 'Los geht’s';
  $('homeInfo').textContent = `${r} von ${LEVELS.length} Leveln gelöst, ${tipsText(S.tips)}`;
  const kinds = Math.min(world(r) + 1, 10), num = Math.max(4, kinds);
  $('tank').innerHTML = Array.from({ length: num }, (_, i) =>
    `<div class="swim" style="top:${(i * 37 % 78)}%;--w:${22 + i * 13 % 14}%;--t:${19 + i * 7 % 15}s;--d:-${2 + i * 5.3}s;--x:${i * 29 % 72}%">${fishSvg(i % kinds)}</div>`).join('');
  show('home');
}
function levels() {
  closeDialog();
  const r = reached();
  $('starSum').innerHTML = `${STAR}${starSum()} von 300`;
  $('list').innerHTML = WORLDS.map(([name, a, b], w) => {
    const locked = w * 10 > r;
    return `<section class="world${locked ? ' locked' : ''}" style="--top:${a};--bot:${b}"><h3>${fishSvg(w)}<span>${name}<small>${locked ? 'Hier wartet ein neuer Fisch' : FISH[w].name + ' entdeckt'}</small></span></h3><div class="grid">${
      Array.from({ length: 10 }, (_, i) => {
        const l = w * 10 + i, s = S.done[l] || 0;
        return `<button data-l="${l}" ${l > r ? 'disabled' : ''} class="${l === r ? 'next' : ''}" aria-label="Level ${l + 1}, ${l > r ? 'gesperrt' : s + ' Sterne'}">${l + 1}${s ? '<br>' + STAR.repeat(s) + OFF.repeat(3 - s) : ''}</button>`;
      }).join('')}</div></section>`;
  }).join('');
  show('levels');
  const n = $('list').querySelector('.next');
  if (n) n.scrollIntoView({ block: 'center' });
}

/* ---------- Spiel ---------- */
const G = { l: 0, n: 5, reg: [], sol: [], marks: [], errs: 0, undo: [], mode: 'bubble', tip: null, busy: false };
let cells = [];
const species = g => g % (world(G.l) + 1);
const persist = () => { S.cur = { l: G.l, marks: G.marks, errs: G.errs }; save(); };

function start(l, fresh) {
  closeDialog();
  const p = LEVELS[l], c = !fresh && S.cur && S.cur.l === l && S.cur.marks.length === p.n * p.n ? S.cur : null;
  Object.assign(G, { l, n: p.n, reg: p.reg, sol: p.sol, marks: c ? c.marks.slice() : Array(p.n * p.n).fill(0), errs: c ? c.errs : 0, undo: [], mode: 'bubble', tip: null, busy: false });
  $('lvl').textContent = `Level ${l + 1}`;
  const b = $('board'), n = G.n, w = n > 8 ? 2 : 2.5;
  b.className = ''; b.style.setProperty('--n', n);
  b.innerHTML = G.reg.map((g, i) => {
    const edge = (cond, j) => cond && G.reg[j] !== g ? w + 'px' : '0';
    return `<div class="cell" role="gridcell" tabindex="0" data-i="${i}" style="background:${TILE[g]};--r:${Math.floor(i / n)};border-width:${edge(i >= n, i - n)} ${edge(i % n < n - 1, i + 1)} ${edge(i < n * n - n, i + n)} ${edge(i % n, i - 1)}"></div>`;
  }).join('');
  cells = [...b.children];
  $('mFishIco').innerHTML = fishSvg(world(l));
  show('game'); paint(); persist();
}
function paint() {
  const { n, marks, tip } = G, step = tip && tip.steps[tip.at];
  cells.forEach((c, i) => {
    const m = marks[i];
    if (c.dataset.m !== String(m)) {
      c.dataset.m = m;
      c.innerHTML = m === 2 ? fishSvg(species(G.reg[i])) : m === 1 ? '<i class="bub"></i>' : '';
      c.setAttribute('aria-label', `Zeile ${Math.floor(i / n) + 1}, Spalte ${i % n + 1}, ${['leer', 'Blase', 'Fisch'][m]}`);
    }
    c.classList.toggle('dim', !!step && !step.focus.includes(i) && !step.cells.includes(i));
    c.classList.toggle('hit', !!step && step.cells.includes(i));
  });
  const f = marks.filter(m => m === 2).length;
  $('count').textContent = `${f} von ${n} Fischen gefunden`;
  $('hearts').innerHTML = Array.from({ length: LIVES }, (_, i) => i < LIVES - G.errs ? HEART : HEART.replace('<svg', '<svg class="off"')).join('');
  $('hearts').setAttribute('aria-label', `${LIVES - G.errs} von ${LIVES} Herzen`);
  $('mBubble').classList.toggle('on', G.mode === 'bubble'); $('mFish').classList.toggle('on', G.mode === 'fish');
  $('mBubble').setAttribute('aria-pressed', G.mode === 'bubble'); $('mFish').setAttribute('aria-pressed', G.mode === 'fish');
  $('undo').disabled = !G.undo.length;
  $('tip').textContent = tipsText(S.tips);
  $('tools').hidden = !!step; $('tipBox').hidden = !step;
  if (step) {
    $('tipText').textContent = step.why;
    $('tipNext').textContent = step.type === 'place' ? 'Fisch einsetzen' : step.type === 'fix' ? 'Blasen wegnehmen' : 'Weiter';
  }
}
const remember = () => { G.undo.push(G.marks.slice()); if (G.undo.length > 200) G.undo.shift(); };
function putFish(i) {
  G.marks[i] = 2;
  if (S.auto) Logic.peers(G.n, G.reg, i).forEach(j => { if (!G.marks[j]) G.marks[j] = 1; });
  SND.fish(); buzz(20);
}
function tryFish(i) {
  if (G.marks[i] === 2) return;
  remember();
  if (G.sol.includes(i)) { putFish(i); paint(); persist(); checkWin(); return; }
  G.errs++; G.marks[i] = 1;
  SND.bad(); buzz([60, 40, 60]);
  paint(); persist();
  const c = cells[i]; c.classList.add('bad'); setTimeout(() => c.classList.remove('bad'), 420);
  if (G.errs >= LIVES) { G.busy = true; S.cur = null; save(); setTimeout(lose, 600); }
}
function checkWin() {
  if (!G.sol.every(i => G.marks[i] === 2)) return;
  G.busy = true;
  const stars = LIVES - G.errs, first = !S.done[G.l], gain = Math.max(1, stars - (S.done[G.l] || 0));
  S.done[G.l] = Math.max(stars, S.done[G.l] || 0); S.cur = null;
  let won = 0;
  S.meter += gain;
  while (S.meter >= PER_TIP) { S.meter -= PER_TIP; won++; }
  const bonus = first && G.l % 10 === 9 ? 2 : 0;
  S.tips += won + bonus; save();
  SND.win(); buzz([30, 50, 30, 50, 80]);
  $('board').classList.add('win');
  const l = G.l;
  setTimeout(() => { if (view === 'game' && G.l === l && G.busy) winDialog(stars, gain, won + bonus, bonus); }, 1500);
}

/* Eingabe: tippen = Blase, zweimal tippen = Fisch, wischen = mehrere Blasen */
let drag = null, last = { i: -1, t: 0 };
const cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell'); return c ? +c.dataset.i : -1; };
function bubble(i, v) { if (G.marks[i] !== 2 && G.marks[i] !== v) { G.marks[i] = v; paint(); } }
$('board').addEventListener('pointerdown', e => {
  if (G.busy || G.tip || drag) return;
  const i = cellAt(e); if (i < 0) return;
  $('board').classList.remove('still');
  const now = performance.now(), twice = last.i === i && now - last.t < 380;
  last = { i, t: now };
  if (G.marks[i] === 2) return;
  if (G.mode === 'fish') return tryFish(i);
  if (twice) { last.i = -1; return tryFish(i); }
  remember();
  drag = { id: e.pointerId, v: G.marks[i] ? 0 : 1, at: i };
  bubble(i, drag.v); SND.bubble();
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const i = cellAt(e);
  if (i >= 0 && i !== drag.at) { drag.at = i; last.i = -1; bubble(i, drag.v); }
});
const drop = e => { if (drag && e.pointerId === drag.id) { drag = null; persist(); } };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('board').addEventListener('keydown', e => {
  const i = +e.target.dataset.i, d = { ArrowUp: -G.n, ArrowDown: G.n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (d) { cells[i + d]?.focus(); e.preventDefault(); }
  if (G.busy || G.tip || G.marks[i] === 2) return;
  if (e.key === 'Enter') tryFish(i);
  if (e.key === ' ') { e.preventDefault(); remember(); bubble(i, G.marks[i] ? 0 : 1); persist(); }
});

/* Tipps */
function useTip() {
  if (G.busy || G.tip) return;
  if (!S.tips) return noTips();
  S.tips--; G.tip = { steps: Logic.hint(G.n, G.reg, G.sol, G.marks), at: 0 };
  remember(); paint(); persist();
}
function tipNext() {
  if (!G.tip) return;
  const s = G.tip.steps[G.tip.at], end = ++G.tip.at >= G.tip.steps.length;
  if (s.type === 'place') putFish(s.cells[0]);
  else s.cells.forEach(i => { G.marks[i] = s.type === 'fix' ? 0 : 1; });
  if (end) G.tip = null;
  paint(); persist(); checkWin();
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
function winDialog(stars, gain, tips, bonus) {
  const l = G.l, end = l === LEVELS.length - 1, nw = world(l) + 1, fresh = bonus && !end;
  dialog(`${fresh ? `<div class="hero">${fishSvg(nw)}</div><h2>Neuer Fisch: ${FISH[nw].name}</h2>` : `<h2>${end ? 'Alle Fische gefunden!' : 'Gelöst!'}</h2>`}
    <div class="stars" role="img" aria-label="${stars} von 3 Sternen">${STAR.repeat(stars)}${OFF.repeat(3 - stars)}</div>
    ${tips ? `<p><b>${tipsText(tips)} freigespielt!</b> Du hast jetzt ${S.tips}.</p>` : ''}${meter()}
    <button class="big" data-a="next">${end ? 'Zur Levelübersicht' : 'Nächstes Level'}</button><button class="plain" data-a="again">Nochmals spielen</button>`,
  { next: () => end ? levels() : start(l + 1), again: () => start(l, true) }, levels);
}
function lose() {
  if (view !== 'game' || !G.busy) return;
  dialog(`<div class="hero">${fishSvg(world(G.l))}</div><h2>Keine Herzen mehr</h2><p>Drei Fische sassen am falschen Platz. Versuch es nochmals.</p><button class="big" data-a="again">Nochmals versuchen</button><button class="plain" data-a="list">Zur Levelübersicht</button>`,
    { again: () => start(G.l, true), list: levels }, levels);
}
function noTips() {
  dialog(`<h2>Keine Tipps übrig</h2><p>Für ${PER_TIP} Sterne gibt es einen neuen Tipp. Du kannst auch alte Level nochmals spielen: Jeder Sieg bringt mindestens einen Stern.</p>${meter()}<button class="big" data-a="ok">Weiterspielen</button><button class="plain" data-a="list">Altes Level spielen</button>`,
    { ok: closeDialog, list: levels });
}
function rules(then) {
  const mini = (cols, f) => `<div class="mini" aria-hidden="true">${cols.map((c, i) => `<span style="background:${TILE[c]}">${i === f ? fishSvg(0) : f < 0 ? '' : Logic.conflicts(3, cols, f, i) ? '<i class="bub"></i>' : ''}</span>`).join('')}</div>`;
  const line = [9, 9, 9, 9, 9, 9, 9, 9, 9].map((c, i) => i < 3 || i % 3 === 0 ? 6 : 9);
  const cross = `<div class="mini" aria-hidden="true">${line.map((c, i) => `<span style="background:${TILE[c]}">${i === 0 ? fishSvg(0) : c === 6 ? '<i class="bub"></i>' : ''}</span>`).join('')}</div>`;
  const zone = `<div class="mini" aria-hidden="true">${[1, 1, 2, 1, 2, 2, 1, 3, 3].map((c, i) => `<span style="background:${TILE[c]}">${i === 3 || i === 2 || i === 7 ? fishSvg(0) : ''}</span>`).join('')}</div>`;
  dialog(`<h2>So geht’s</h2>
    <div class="rule">${cross}<p>In jeder Zeile und jeder Spalte schwimmt genau ein Fisch.</p></div>
    <div class="rule">${zone}<p>In jedem Farbgebiet schwimmt genau ein Fisch.</p></div>
    <div class="rule">${mini([9, 9, 9, 9, 9, 9, 9, 9, 9], 4)}<p>Fische berühren sich nie, auch nicht über Eck.</p></div>
    <p>Einmal tippen setzt eine Blase: Hier ist kein Fisch. Zweimal tippen setzt einen Fisch. Mit Wischen setzt du mehrere Blasen.</p>
    <button class="big" data-a="ok">Alles klar</button>`, { ok: () => { closeDialog(); if (then) then(); } });
}
function options() {
  const o = (k, t, s) => `<button class="opt" role="switch" aria-checked="${S[k]}" data-a="${k}"><span>${t}${s ? `<small>${s}</small>` : ''}</span><i></i></button>`;
  const flip = k => b => { S[k] = !S[k]; b.setAttribute('aria-checked', S[k]); save(); if (k === 'sound') SND.fish(); if (k === 'vib') buzz(30); };
  dialog(`<h2>Einstellungen</h2>${o('sound', 'Töne')}${o('vib', 'Vibration')}${o('auto', 'Blasen automatisch setzen', 'Nach jedem Fisch werden die gesperrten Felder markiert')}<button class="big" data-a="ok">Fertig</button>`,
    { sound: flip('sound'), vib: flip('vib'), auto: flip('auto'), ok: closeDialog });
}

/* ---------- Knöpfe ---------- */
$('play').onclick = () => {
  const r = reached();
  if (r === LEVELS.length) return levels();
  if (!S.rules) { S.rules = true; save(); return rules(() => start(r)); }
  start(r);
};
$('toLevels').onclick = levels; $('toRules').onclick = () => rules(); $('toOpts').onclick = options;
document.querySelector('[data-home]').onclick = home; $('back').onclick = levels;
$('list').onclick = e => { const b = e.target.closest('[data-l]'); if (b) start(+b.dataset.l); };
$('mBubble').onclick = () => { G.mode = 'bubble'; paint(); };
$('mFish').onclick = () => { G.mode = 'fish'; paint(); };
$('undo').onclick = () => { if (G.busy || !G.undo.length) return; G.marks = G.undo.pop(); paint(); persist(); };
$('reset').onclick = () => { if (!G.busy) dialog('<h2>Neu starten?</h2><p>Alle Fische und Blasen in diesem Level verschwinden.</p><button class="big" data-a="yes">Neu starten</button><button class="plain" data-a="no">Abbrechen</button>', { yes: () => start(G.l, true), no: closeDialog }); };
$('tip').onclick = useTip; $('tipNext').onclick = tipNext;

/* Zurück-Taste von Android. true = im Spiel behandelt, false = App verlassen */
window.androidBack = () => {
  if (!$('veil').hidden) { onClose(); return true; }
  if (view === 'game') { levels(); return true; }
  if (view === 'levels') { home(); return true; }
  return false;
};
home();
