'use strict';
// 音は全部その場で合成する
const Snd = (() => {
  let ac = null, out, wet, nb; const R = Math.random;
  const init = () => { out = ac.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 5; out.connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const L = Math.round(ac.sampleRate * 1.1), ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < L; i++) b[i] = (R() * 2 - 1) * Math.pow(1 - i / L, 3.2) * .5; } wet = ac.createConvolver(); wet.buffer = ir; const g = ac.createGain(); g.gain.value = .22; wet.connect(g); g.connect(out); };
  const go = (n, g, w) => { n.connect(g); g.connect(out); if (w) g.connect(wet); };
  const tone = (t, f, d, g = .2, o = {}) => { const s = ac.createOscillator(), a = ac.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.in || d)); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.a || .004)); a.gain.exponentialRampToValueAtTime(.0006, t + d); go(s, a, o.w); s.start(t); s.stop(t + d + .02); return s; };
  const hiss = (t, d, f, g = .2, q = 1, o = {}) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = nb; s.loop = true; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (o.a || .005)); a.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(b); go(b, a, o.w); s.start(t, R() * .5); s.stop(t + d + .02); };
  const K = {
    pon: (t, v = 1, hi = 0) => { tone(t, hi ? 330 : 215, .34, .62 * v, { to: hi ? 205 : 128, in: .07, w: 1 }); tone(t, hi ? 640 : 430, .12, .16 * v, { to: hi ? 400 : 260 }); hiss(t, .03, 1500, .22 * v, .8); },
    koto: (t, f, v = 1) => { tone(t, f, 1.1, .11 * v, { type: 'triangle', w: 1, a: .002 }); tone(t, f * 2.004, .5, .045 * v, { w: 1, a: .002 }); tone(t, f * 3.01, .2, .025 * v, { a: .002 }); hiss(t, .018, 3200, .05 * v); },
    fue: (t, f, d, v = 1) => { const s = tone(t, f * .97, d, .10 * v, { type: 'triangle', to: f, in: .05, a: .035, w: 1 }); const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 5.6; g.gain.value = f * .009; l.connect(g); g.connect(s.frequency); l.start(t + .1); l.stop(t + d + .02); hiss(t, d * .7, f * 2, .018 * v, 3); },
    chirin: (t, v = 1, k = 1) => { const f = 2093 * k; [[1, .12, 2.2], [2.32, .05, 1.3], [4.25, .022, .7], [1.004, .08, 2.4]].forEach(([m, g, d]) => tone(t, f * m, d, g * v, { w: 1, a: .001 })); },
    wa: (t) => { tone(t, 420, .3, .2, { type: 'triangle', to: 1180, in: .13, w: 1 }); tone(t + .12, 900, .22, .1, { type: 'triangle', to: 620 }); },
    pop: (t) => { tone(t, 380, .09, .4, { to: 1500, in: .05 }); hiss(t, .05, 2600, .3, .7, { w: 1 }); },
    mogu: (t) => { for (let i = 0; i < 5; i++) { hiss(t + i * .24, .09, 700 + R() * 500, .26, 1.6, { to: 380 }); tone(t + i * .24, 190, .08, .13, { to: 130 }); } },
    gokun: (t) => { tone(t, 250, .1, .26, { to: 130 }); tone(t + .09, 140, .16, .26, { to: 330 }); },
    umai: (t) => [784, 988, 1175, 1568].forEach((f, i) => K.koto(t + i * .075, f, 1.15)),
    kero: (t, v = 1) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) tone(t + k * .19 + i * .021, 520 + i * 55 + k * 60, .03, .17 * v, { type: 'square', to: 760 + i * 50, a: .003 }); },
    kyuu: (t) => { tone(t, 760, .8, .13, { type: 'triangle', to: 180, in: .75, w: 1 }); [0, .16, .32, .48].forEach((d, i) => tone(t + .1 + d, 1300 - i * 130, .1, .05, { to: 900 })); },
    fuwa: (t, v = 1) => hiss(t, .32, 420, .13 * v, .7, { to: 1100, a: .1 }),
    don: (t, v = 1) => { tone(t, 150, .15, .4 * v, { to: 70 }); hiss(t, .05, 500, .2 * v); },
    pyon: (t) => tone(t, 300, .2, .17, { to: 880, in: .16, type: 'triangle' }),
    pota: (t) => { for (let i = 0; i < 4; i++) tone(t + i * .06 + R() * .03, 500 + R() * 500, .1, .16, { to: 1300 + R() * 500, in: .07, w: 1 }); hiss(t, .3, 1300, .16, .6, { w: 1 }); },
    sawa: (t, v = 1) => { for (let i = 0; i < 3; i++) hiss(t + i * .09, .22, 3400, .11 * v, .6, { a: .06 }); },
    kusu: (t) => [0, .11, .22, .33].forEach((d, i) => tone(t + d, 900 + (i % 2) * 130, .09, .12, { type: 'triangle', to: 720, w: 1 })),
    suu: (t) => hiss(t, 1.3, 300, .05, 1.4, { to: 620, a: .7 }), pii: (t) => tone(t, 1050, .9, .018, { to: 760, a: .3, w: 1 }),
    toot: (t, k) => K.fue(t, k ? 1175 : 880, .35, 1.2), kira: (t) => [1568, 1976, 2349, 3136].forEach((f, i) => K.chirin(t + i * .09, .3, f / 2093)), kaze: (t) => hiss(t, 1.6, 500, .12, .5, { to: 1500, a: .7 }), pachi: (t) => { hiss(t, .03, 2300, .5, 1.4); tone(t, 930, .06, .3, { to: 520 }); tone(t, 260, .09, .3, { to: 150 }); }, suzu: (t, f, v = 1) => { tone(t, f, .9, .16 * v, { w: 1, a: .002 }); tone(t, f * 2, .5, .07 * v, { w: 1, a: .002 }); tone(t, f * 3.98, .22, .035 * v, { w: 1 }); }, shan: (t, v = 1) => { hiss(t, .09, 7800, .10 * v, .9); hiss(t + .012, .07, 6100, .06 * v, 2); }, poyon: (t) => { tone(t, 300, .22, .2, { to: 520, in: .08, type: 'triangle' }); tone(t + .1, 480, .2, .1, { to: 260 }); },
    chapon: (t, v = 1) => { tone(t, 240, .16, .34 * v, { to: 900, in: .1, w: 1 }); tone(t + .07, 520, .14, .16 * v, { to: 1400, in: .08, w: 1 }); hiss(t, .26, 1500, .2 * v, .6, { to: 700, w: 1 }); },
    zabaan: (t) => { hiss(t, 1.5, 900, .3, .5, { to: 300, a: .02, w: 1 }); hiss(t + .05, 1.0, 3200, .14, .5, { to: 1200, a: .03, w: 1 }); tone(t, 110, 0.5, .34, { to: 48 }); for (let i = 0; i < 9; i++) tone(t + .15 + R() * .7, 500 + R() * 700, .1, .1, { to: 1500 + R() * 500, in: .07, w: 1 }); },
    maku: (t, v = 1) => { for (let i = 0; i < 6; i++) { hiss(t + i * .028, .016, 2500 + i * 170, .22 * v, 3); tone(t + i * .028, 900 + i * 60, .02, .05 * v, { type: 'square' }); } },
    biin: (t) => { const s = tone(t, 190, .5, .2, { type: 'triangle', to: 330, in: .22 }); tone(t, 384, .3, .06, { type: 'triangle', to: 660, in: .2 }); },
    chari: (t, v = 1) => { for (let i = 0; i < 3; i++) { const f = 2400 + R() * 1500; tone(t + i * .04, f, .35, .07 * v, { w: 1, a: .001 }); tone(t + i * .04, f * 1.51, .2, .04 * v, { a: .001 }); } },
    kosu: (t, v = 1) => hiss(t, .1, 2600 + R() * 900, .07 * v, .8, { a: .02 }), shuwa: (t) => { hiss(t, .5, 700, .1, .7, { to: 3000, a: .05, w: 1 }); tone(t, 420, .3, .12, { to: 980, in: .25, type: 'triangle' }); },
    toki: (t) => tone(t, 700, .07, .1, { to: 900 }),
  };
  const api = { log: [], wake() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); init(); } if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; } }, get on() { return !!ac && ac.state === 'running'; } };
  for (const k in K) api[k] = (...a) => { if (api.rec) api.log.push([api.now, k, a]); if (ac && ac.state === 'running') K[k](ac.currentTime + .005, ...a); };
  api.render = async (sec) => { const keep = [ac, out, wet, nb]; ac = new OfflineAudioContext(1, 44100 * sec, 44100); init(); for (const [t, k, a] of api.log) if (t < sec) K[k](t + .005, ...a); const b = await ac.startRendering();[ac, out, wet, nb] = keep; return b; };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return api;
})();
