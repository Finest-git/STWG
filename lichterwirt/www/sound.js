/* Klang: Spieldose und Glöckchen, Feuer und eine ruhige Winternacht im Hintergrund.
   Alles wird berechnet, es gibt keine Tondateien. */
(function (root) {
  const SCALE = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1108.73, 1318.51, 1479.98]; // A-Dur-Pentatonik
  function engine(ctx) {
    const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), wet = ctx.createGain(), hall = ctx.createConvolver();
    master.gain.value = .8; limit.threshold.value = -14; limit.ratio.value = 6; limit.attack.value = .003; limit.release.value = .2;
    const noise = (sec, shape) => {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length);
      return b;
    };
    hall.buffer = noise(1.8, x => (1 - x) ** 3.5); wet.gain.value = .22; // Hall wie in einem verschneiten Tal
    master.connect(limit); hall.connect(wet).connect(master); limit.connect(ctx.destination);
    const hiss = noise(1, () => 1);
    const out = (g, room) => { g.connect(master); if (room) { const s = ctx.createGain(); s.gain.value = room; g.connect(s).connect(hall); } };

    /* Glöckchen: Grundton plus rasch verklingende Obertöne */
    function pluck(f, at, vol = .3, len = .9, room = .6) {
      const t = ctx.currentTime + at, g = ctx.createGain();
      out(g, room);
      for (const [mul, v, l] of [[1, 1, 1], [2, .1, .7], [2.76, .2, .4], [5.4, .1, .18]]) {
        const o = ctx.createOscillator(), e = ctx.createGain();
        o.frequency.value = f * mul;
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * v, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + len * l);
        o.connect(e).connect(g); o.start(t); o.stop(t + len * l + .02);
      }
    }
    /* Tropfen: kurzer, nach oben gezogener Ton wie eine Luftblase */
    function plop(f, at, vol = .3, len = .11) {
      const t = ctx.currentTime + at, o = ctx.createOscillator(), e = ctx.createGain();
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + len);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + .008); e.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(e); out(e, .35); o.start(t); o.stop(t + len + .02);
    }
    /* Rauschen durch einen wandernden Filter: Flamme, Schnee, Rakete */
    function wash(at, len, from, to, vol, q = .8, attack = .01) {
      const t = ctx.currentTime + at, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain();
      n.buffer = hiss; n.loop = true; f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(.0001, t + len);
      n.connect(f).connect(e); out(e, .3); n.start(t, Math.random() * .5); n.stop(t + len + .02);
    }
    /* Knistern: einzelne kurze Knackser */
    function crackle(at, n, span, vol) { for (let i = 0; i < n; i++) wash(at + Math.random() * span, .012 + Math.random() * .03, 1800 + Math.random() * 3500, 900, vol * (.4 + Math.random() * .6), 2, .001); }
    function boom(at, vol) { plop(70, at, vol, .18); wash(at, .7, 1800, 200, vol * .9, .5); crackle(at + .15, 9, .6, vol * .5); }
    const S = {
      tap: () => pluck(330, 0, .5, .12, .1),
      flake: () => { wash(0, .08, 3200, 1500, .5, .9, .01); pluck(1760 + Math.random() * 300, .03, .2, .5, .9); }, // Schnee knirscht
      melt: () => plop(520, 0, .6, .1),
      /* step: wievielte Fackel. Jede klingt einen Ton höher als die letzte, das Licht perlt durch die Gassen. */
      torch: (step = 0) => {
        const i = Math.min(step, SCALE.length - 4);
        wash(0, .09, 4200, 2600, .22, 1.5, .03);             // Zündholz
        wash(.12, .6, 260, 1100, .5, .6, .09); crackle(.3, 12, .7, .3); // Flamme
        [0, 1, 2, 3].forEach(k => pluck(SCALE[i + k], .24 + k * .085, .22 + (k === 3) * .06, 1.1, .8));
      },
      bad: () => { wash(0, .55, 5200, 900, .34, .7, .01); pluck(196, .05, .28, .4, .2); pluck(174.61, .2, .3, .5, .2); }, // zischt aus
      tip: () => { pluck(880, 0, .2, .9, .9); pluck(1318.51, .13, .16, 1.2, .9); },
      lose: () => { wash(0, .9, 3800, 500, .2, .6, .02); [440, 369.99, 329.63, 246.94].forEach((f, i) => pluck(f, .15 + i * .2, .26, .9)); },
      win: () => {
        [440, 554.37, 659.25, 880, 739.99, 880, 1108.73, 1318.51].forEach((f, i) => pluck(f, [0, .16, .32, .48, .8, .96, 1.12, 1.44][i], .27, 1.3));
        [[220, 0], [277.18, .32], [293.66, .8], [369.99, .8], [329.63, 1.12], [220, 1.44], [440, 1.44], [554.37, 1.46], [659.25, 1.48]].forEach(([f, t]) => pluck(f, t, .17, 1.9));
        [.5, .95, 1.45, 1.9, 2.25, 2.6].forEach((t, i) => { wash(t - .4, .4, 700, 2600, .05, 3, .3); boom(t, i % 2 ? .2 : .28); }); // Feuerwerk, passend zu FIREWORK in game.js
      },
      star: i => pluck([880, 1108.73, 1318.51][i], 0, .34, 1.1, .9),
      up: () => [554.37, 659.25, 880, 1108.73].forEach((f, i) => pluck(f, i * .07, .16, .7))
    };
    /* Winternacht: leiser Wind, knisterndes Feuer, ab und zu eine Spieldose */
    let night = null, timers = [];
    function nightOn() {
      if (night) return;
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain(), all = ctx.createGain();
      n.buffer = noise(6, () => 1); n.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.value = 330; g.gain.value = .22;
      lfo.frequency.value = .09; dep.gain.value = 130; lfo.connect(dep).connect(f.frequency); // der Wind hebt und senkt sich
      all.gain.setValueAtTime(0, ctx.currentTime); all.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
      n.connect(f).connect(g).connect(all).connect(master); n.start(); lfo.start();
      night = { n, lfo, all };
      const fire = () => { crackle(0, 1 + Math.floor(Math.random() * 4), .5, .22); timers[0] = setTimeout(fire, 350 + Math.random() * 1100); };
      const note = () => {
        const i = Math.floor(Math.random() * 6);
        pluck(SCALE[i], 0, .1, 2.2, 1.6); if (Math.random() < .6) pluck(SCALE[i + 2], .35, .08, 2.2, 1.6); if (Math.random() < .3) pluck(SCALE[i + 3], .7, .065, 2.2, 1.6);
        timers[1] = setTimeout(note, 3200 + Math.random() * 4500);
      };
      timers = [setTimeout(fire, 800), setTimeout(note, 2500)];
    }
    function nightOff() {
      if (!night) return;
      timers.forEach(clearTimeout);
      const { n, lfo, all } = night, t = ctx.currentTime; night = null;
      all.gain.cancelScheduledValues(t); all.gain.setTargetAtTime(0, t, .2); n.stop(t + 1.2); lfo.stop(t + 1.2);
    }
    return { S, nightOn, nightOff };
  }

  let ctx, eng, hidden = false;
  const on = { fx: true, night: true };
  function ready() { // erst nach der ersten Berührung erlaubt
    if (!ctx) { try { ctx = new AudioContext(); eng = engine(ctx); } catch (e) { return false; } }
    if (!hidden && ctx.state !== 'running') ctx.resume();
    return true;
  }
  root.Sound = {
    engine, names: ['tap', 'flake', 'melt', 'torch', 'bad', 'tip', 'lose', 'win', 'star', 'up'],
    play(name, arg) { if (on.fx && !hidden && ready()) eng.S[name](arg); },
    set(fx, night) { on.fx = fx; on.night = night; if (ctx) night ? eng.nightOn() : eng.nightOff(); },
    wake() { if (on.night && !hidden && ready()) eng.nightOn(); else if (on.fx) ready(); },
    pause(p) { hidden = p; if (ctx) p ? ctx.suspend() : ctx.resume(); }
  };
})(window);
