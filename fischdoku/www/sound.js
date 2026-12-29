/* Klang: gezupfte Holz- und Glockentöne, Wasser und ein ruhiger Bergsee im Hintergrund.
   Alles wird berechnet, es gibt keine Tondateien. */
(function (root) {
  const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]; // G-Pentatonik-Leiter
  function engine(ctx) {
    const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), wet = ctx.createGain(), hall = ctx.createConvolver();
    master.gain.value = .8; limit.threshold.value = -14; limit.ratio.value = 6; limit.attack.value = .003; limit.release.value = .2;
    const noise = (sec, shape) => {
      const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length);
      return b;
    };
    hall.buffer = noise(1.8, x => (1 - x) ** 3.5); wet.gain.value = .22; // Hall wie über einem See
    master.connect(limit); hall.connect(wet).connect(master); limit.connect(ctx.destination);
    const hiss = noise(1, () => 1);
    const out = (g, room) => { g.connect(master); if (room) { const s = ctx.createGain(); s.gain.value = room; g.connect(s).connect(hall); } };

    /* Holzstab-Ton: Grundton plus rasch verklingende Obertöne */
    function pluck(f, at, vol = .3, len = .9, room = .6) {
      const t = ctx.currentTime + at, g = ctx.createGain();
      out(g, room);
      for (const [mul, v, l] of [[1, 1, 1], [2, .16, .5], [3.93, .22, .16], [9.2, .05, .05]]) {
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
    /* Rauschen durch einen wandernden Filter: Schnur, Gischt, Platschen */
    function wash(at, len, from, to, vol, q = .8, attack = .01) {
      const t = ctx.currentTime + at, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain();
      n.buffer = hiss; n.loop = true; f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(.0001, t + len);
      n.connect(f).connect(e); out(e, .3); n.start(t, Math.random() * .5); n.stop(t + len + .02);
    }
    function splash(at, size = 1) {
      plop(150, at, .4 * size, .16);
      wash(at, .5 * size, 2600, 500, .4 * size, .6);
      for (let i = 0; i < 5; i++) plop(500 + Math.random() * 900, at + .16 + i * .06 + Math.random() * .04, .07 * size, .06);
    }
    const S = {
      tap: () => pluck(330, 0, .34, .12, .1),
      bait: () => { wash(0, .11, 900, 3400, .07, 1.4, .05); plop(430 + Math.random() * 90, .09, .26); },
      unbait: () => plop(330, 0, .42, .1),
      /* step: wievielte Forelle. Jede klingt einen Ton höher als die letzte. */
      fish: (step = 0) => {
        const i = Math.min(step, SCALE.length - 3);
        wash(0, .3, 500, 2600, .1, 1, .15);
        pluck(SCALE[i], .12, .3); pluck(SCALE[i + 2], .24, .3, 1.2);
        splash(.55, .75);
      },
      bad: () => { pluck(196, 0, .34, .35, .2); pluck(174.61, .13, .36, .5, .2); wash(.02, .16, 420, 160, .16); },
      tip: () => { pluck(783.99, 0, .2, .9, .9); pluck(1174.66, .13, .16, 1.2, .9); },
      lose: () => [392, 329.63, 293.66, 220].forEach((f, i) => pluck(f, i * .2, .28, .9)),
      win: () => {
        [392, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, [0, .15, .3, .45, .7, .85, 1][i], .3, 1.2));
        [[261.63, 0], [349.23, .45], [392, .85], [261.63, 1.3], [523.25, 1.3], [659.25, 1.32], [783.99, 1.34]].forEach(([f, t]) => pluck(f, t, .2, 1.8));
        wash(.5, .9, 400, 2400, .1, .8, .6); splash(1.85, 1);
      },
      star: i => pluck([783.99, 987.77, 1174.66][i], 0, .38, 1.1, .9),
      up: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, i * .07, .16, .7))
    };
    /* Bergsee: sanfte Wellen, dazu ab und zu ein leiser Ton */
    let lake = null, timer = 0;
    function lakeOn() {
      if (lake) return;
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain(), all = ctx.createGain();
      n.buffer = noise(6, () => 1); n.loop = true; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = .1;
      lfo.frequency.value = .13; dep.gain.value = .065; lfo.connect(dep).connect(g.gain);
      all.gain.setValueAtTime(0, ctx.currentTime); all.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5);
      n.connect(f).connect(g).connect(all).connect(master); n.start(); lfo.start();
      lake = { n, lfo, all };
      const note = () => {
        const i = Math.floor(Math.random() * 6);
        pluck(SCALE[i] / 2, 0, .1, 2.4, 1.4); if (Math.random() < .5) pluck(SCALE[i + 2] / 2, .4, .075, 2.4, 1.4);
        timer = setTimeout(note, 2600 + Math.random() * 3800);
      };
      timer = setTimeout(note, 2500);
    }
    function lakeOff() {
      if (!lake) return;
      clearTimeout(timer);
      const { n, lfo, all } = lake, t = ctx.currentTime; lake = null;
      all.gain.cancelScheduledValues(t); all.gain.setTargetAtTime(0, t, .2); n.stop(t + 1.2); lfo.stop(t + 1.2);
    }
    return { S, lakeOn, lakeOff };
  }

  let ctx, eng, hidden = false;
  const on = { fx: true, lake: true };
  function ready() { // erst nach der ersten Berührung erlaubt
    if (!ctx) { try { ctx = new AudioContext(); eng = engine(ctx); } catch (e) { return false; } }
    if (!hidden && ctx.state !== 'running') ctx.resume();
    return true;
  }
  root.Sound = {
    engine, names: ['tap', 'bait', 'unbait', 'fish', 'bad', 'tip', 'lose', 'win', 'star', 'up'],
    play(name, arg) { if (on.fx && !hidden && ready()) eng.S[name](arg); },
    set(fx, lake) { on.fx = fx; on.lake = lake; if (ctx) lake ? eng.lakeOn() : eng.lakeOff(); },
    wake() { if (on.lake && !hidden && ready()) eng.lakeOn(); else if (on.fx) ready(); },
    pause(p) { hidden = p; if (ctx) p ? ctx.suspend() : ctx.resume(); }
  };
})(window);
