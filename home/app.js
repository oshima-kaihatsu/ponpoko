'use strict';
(() => {
  const msg = document.getElementById('m'); if (!G) { msg.textContent = 'このブラウザでは うごきません'; return; }
  const { S } = G, TAU = Math.PI * 2, R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  // ばね: 行きすぎて戻る動きのもと
  const spr = (x = 0, k = 160, c = 11) => ({ x, v: 0, to: x, k, c, step(d) { this.v += ((this.to - this.x) * this.k - this.v * this.c) * d; this.x += this.v * d; return this.x; }, hit(v) { this.v += v; } });
  let T = 0; const later = []; const after = (s, f) => later.push([T + s, f]);
  // ---- たぬき ----
  const TK = .765, TX = 217, TY = 216, px = (x, y) => [TX + x * TK, TY + y * TK];
  const tk = { pose: 'sleep', until: 0, last: 0, sq: spr(0, 260, 13), hop: 0, hv: 0, head: spr(0, 90, 7), earL: spr(0, 210, 7), earR: spr(0, 210, 7), tail: spr(0, 60, 4), hand: spr(0, 150, 8), fL: spr(0, 170, 7), fR: spr(0, 170, 7), hair: spr(0, 120, 5), belly: spr(0, 300, 9), mouth: spr(0, 240, 14), lx: spr(0, 120, 16), ly: spr(0, 120, 16), full: spr(0, 40, 7), blinkAt: 3, blink: 0, kick: 0 };
  const pose = (p, sec = 0) => { if (tk.pose !== p) { tk.sq.hit(p === 'surprise' ? 3.4 : -2.2); tk.earL.hit(R(-5, 5)); tk.earR.hit(R(-5, 5)); tk.hair.hit(5); tk.tail.hit(R(-2, 2)); } tk.pose = p; tk.until = sec ? T + sec : 0; };
  const mouthAt = () => px(725, 375), noseAt = () => px(690, 300);
  const awake = () => tk.pose !== 'sleep';
  const wake = () => { bub.r.to = 0; pose('surprise', .95); tk.hv = -560; tk.earL.hit(9); tk.earR.hit(-9); tk.tail.hit(6); Snd.wa(); shake.hit(26); puff(...px(800, 860), 10); tk.last = T; };
  // ---- ほかの登場物 ----
  const bub = { r: spr(0, 60, 7), ph: 0 }, shake = spr(0, 420, 13), f1 = spr(0, 190, 6), f2 = spr(0, 190, 6), rustle = { v: 0 }, splash = { v: 0 }, wind = spr(0, 14, 5);
  const frog = { e: 0, ph: 0, tired: 0, sq: spr(0, 260, 12), hop: 0, hv: 0, swing: 0, back: 0 };
  const FX = 292, FY = 850, FK = .40;
  const bell = { a: spr(.03, 16, .9), b: spr(0, 30, 1.6), sq: spr(0, 240, 9), snd: 0, side: 1 };
  const SPOT = [[1101, 78], [1284, 26], [1253, 134], [1363, 180]], KK = .136;
  const kaki = SPOT.map(([x, y], i) => ({ i, hx: x, hy: y, x, y, vx: 0, vy: 0, a: spr(0, 40, 2.2), rot: 0, st: 'tree', s: spr(1, 190, 10), sq: spr(0, 300, 12), t: 0 }));
  const DX = 1368, DY = 770, dango = { n: 3, st: 'plate', t: 0, x: DX, y: DY, rot: 1.32, s: spr(1, 190, 10), wob: spr(0, 200, 7) };
  let eaten = 0; const P = [], fly = [];
  const puff = (x, y, n, c = [1, .96, .86, .75]) => { for (let i = 0; i < n; i++) { const a = R(TAU), v = R(40, 190); P.push({ k: 8, x, y: y + R(-6, 6), vx: Math.cos(a) * v * 1.5, vy: -Math.abs(Math.sin(a) * v) * .5, g: -20, dr: 3.4, s: R(12, 26), gr: 26, l: R(.45, .8), t: 0, c, r: 0, vr: 0 }); } };
  const stars = (x, y, n, cs = [[1, .82, .25, 1], [1, .58, .55, 1], [.55, .8, 1, 1]]) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + R(.5), v = R(200, 390); P.push({ k: 7, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: 420, dr: 1.5, s: R(12, 21), gr: 0, l: R(.7, 1.05), t: 0, c: cs[i % cs.length], r: R(TAU), vr: R(-6, 6) }); } };
  const drops = (x, y, n, v = 300) => { for (let i = 0; i < n; i++) { const a = R(-2.5, -.6), w = R(.5, 1) * v; P.push({ k: 3, x: x + R(-30, 30), y, vx: Math.cos(a) * w, vy: Math.sin(a) * w, g: 900, dr: .3, s: R(12, 20), gr: 0, l: R(.6, .9), t: 0, c: [.45, .78, .96, 1], r: 0, vr: 0, up: 1 }); } };
  const notes = (x, y, n = 1) => { for (let i = 0; i < n; i++) P.push({ k: 9, x: x + R(-20, 20), y, vx: R(-50, 50), vy: R(-170, -110), g: 10, dr: .6, s: R(30, 40), gr: 0, l: 1.5, t: 0, c: [[1, .72, .2, 1], [1, .5, .5, 1], [.4, .75, .95, 1], [.55, .8, .35, 1]][Math.floor(R(4))], r: R(-.3, .3), vr: 0, sway: R(TAU) }); };
  const leaf = (x, y, vx = 0) => { if (P.length < 150) P.push({ k: 6, x, y, vx, vy: R(20, 70), g: 60, dr: .9, s: R(20, 28), gr: 0, l: R(3.4, 4.8), t: 0, c: [[.56, .72, .22, 1], [.72, .74, .24, 1], [.88, .58, .2, 1]][Math.floor(R(3))], r: R(TAU), vr: R(-2, 2), sway: R(TAU), lf: 1 }); };
  // ---- ぽんぽこまつり(夜) ----
  const fest = { on: false, t: 0, beat: -1, k: 0 }, BPS = 2.2;
  const MEL = [74, 0, 76, 79, 81, 0, 79, 0, 76, 79, 76, 74, 71, 0, 0, 0, 74, 0, 76, 79, 81, 0, 83, 0, 86, 83, 81, 79, 81, 0, 0, 0, 86, 0, 83, 81, 83, 0, 81, 0, 79, 81, 79, 76, 74, 0, 0, 0, 71, 0, 74, 76, 79, 76, 79, 81, 83, 0, 81, 0, 79, 0, 0, 0], BAS = [55, 52, 48, 50, 55, 52, 50, 50, 55, 52, 48, 50, 52, 48, 50, 55], hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const startFest = () => { if (fest.on) return; fest.on = true; fest.t = -2.6; fest.beat = -1; frog.tired = 0; Snd.kaze(); };
  const endFest = () => { fest.on = false; eaten = 0; tk.full.to = 0; pose('blink', .9); kaki.forEach((k, i) => after(1.6 + i * .32, () => { Object.assign(k, { st: 'tree', x: k.hx, y: k.hy, rot: 0, vx: 0, vy: 0 }); k.s.x = 0; k.s.to = 1; Snd.pop(); rustle.v = .5; })); after(1.6, () => { if (dango.st === 'gone' || dango.n < 3) newDango(); }); };
  // ---- 食べる ----
  const feed = (o, done) => { if (!awake()) wake(); if (tk.pose === 'eat') pose('idle'); const m = mouthAt(), d = Math.hypot(m[0] - o.x, m[1] - o.y); o.st = 'fly'; o.t = 0; o.fx = o.x; o.fy = o.y; o.d = cl(d / 900, .42, .85); o.wait = tk.pose === 'surprise' ? .5 : 0; o.r0 = o.rot; o.done = done; tk.last = T; Snd.pyon(); };
  const chew = (big) => { tk.sq.hit(-2.6); pose('eat', 1.65); Snd.mogu(); after(1.35, () => Snd.gokun()); after(1.7, () => { if (awake() && !fest.on) { pose('blink', .8); tk.hand.hit(9); tk.sq.hit(2.4); Snd.umai(); const m = px(620, 60); stars(m[0], m[1], 7); } }); for (let i = 0; i < 5; i++) after(.1 + i * .24, () => { tk.head.hit(i % 2 ? .5 : -.5); tk.sq.hit(-.8); }); if (big) { eaten++; tk.full.to = eaten; if (eaten >= 4) after(2.7, startFest); } };
  const newDango = () => { Object.assign(dango, { n: 3, st: 'plate', x: DX, y: DY, rot: 1.32 }); dango.s.x = 0; dango.s.to = 1; Snd.pop(); stars(DX, DY - 20, 5); };
  const pickKaki = (k) => { if (k.st === 'tree') { k.st = 'fall'; k.vx = R(-60, -20); k.vy = 0; k.b = 0; Snd.sawa(.8); rustle.v = Math.max(rustle.v, .6); for (let i = 0; i < 3; i++) leaf(k.x + R(-30, 30), k.y); } else if (k.st === 'floor') feed(k, () => { k.st = 'gone'; chew(true); }); };
  const pickDango = () => { if (dango.st !== 'plate') return; if (dango.n === 0) { dango.wob.hit(9); Snd.toki(); return; } feed(dango, () => { dango.n--; dango.st = 'back'; dango.t = 0; chew(false); Snd.toki(); if (dango.n === 0) after(7, () => { if (dango.n === 0 && !fest.on) { dango.s.to = 0; after(.4, newDango); } }); }); };
  const tapFrog = () => { if (frog.tired > 0) { frog.sq.hit(-4); Snd.kero(.6); return; } frog.e = Math.min(1.35, frog.e + .3); frog.sq.hit(-3.4); if (frog.hop === 0) frog.hv = -330; Snd.kero(); drops(FX - 40, FY - 190, 3, 260); };
  const ring = (v) => { bell.a.hit(v); bell.b.hit(-v * 1.6); bell.sq.hit(1.2); };
  // ---- さわる ----
  const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1; let look = null, hold = null, combo = 0, comboT = -9;
  const tap = (x, y) => {
    look = [x, y, T + 1.6];
    for (const k of kaki) if (k.st !== 'gone' && k.st !== 'fly' && Math.hypot(x - k.x, y - k.y) < (k.st === 'tree' ? 62 : 80)) { hold = { k, x0: x, y0: y, x, y, moved: false }; k.sq.hit(-4); Snd.toki(); return 'kaki'; }
    if (dango.st === 'plate' && inE(x, y, DX, DY - 4, 135, 74)) { pickDango(); return 'dango'; }
    if (bub.r.x > 14 && !awake()) { const [bx, by] = bubAt(); if (Math.hypot(x - bx, y - by) < bub.r.x + 34) { Snd.pop(); drops(bx, by, 9, 330); bub.r.x = 0; wake(); return 'bubble'; } }
    if (inE(x, y, FX - 6, FY - 105, 104, 122) || inE(x, y, FX + 110, FY - 190, 88, 95)) { tapFrog(); return 'frog'; }
    if (inE(x, y, 257, 175, 98, 185)) { ring((x < 257 ? 1 : -1) * 3.4); return 'bell'; }
    const u = (x - TX) / TK, v = (y - TY) / TK;
    if (inE(u, v, 750, 900, 125, 135) || inE(u, v, 1265, 765, 115, 125)) { if (!awake()) { wake(); return 'foot'; } const L = u < 1000; tk.kick = 1; (L ? tk.fL : tk.fR).hit(9); tk.sq.hit(-1.6); if (!fest.on && tk.pose !== 'eat') pose('blink', 1); Snd.kusu(); notes(...px(L ? 750 : 1265, 700)); tk.last = T; return 'foot'; }
    if (inE(u, v, 620, 310, 345, 275)) { if (tk.pose === 'eat' || fest.on) { tk.head.hit(2); tk.sq.hit(-2); Snd.kusu(); } else wake(); return 'face'; }
    if (inE(u, v, 840, 690, 290, 180)) { if (!awake()) { wake(); return 'belly'; } combo = T - comboT < .9 ? combo + 1 : 0; comboT = T; Snd.pon(1, combo % 4 === 3 || combo % 4 === 1 ? 1 : 0); tk.belly.hit(-7.5); tk.sq.hit(-2.2); tk.earL.hit(3); tk.earR.hit(-3); tk.tail.hit(2.6); if (!fest.on && tk.pose !== 'eat') pose('blink', .55); fly.push({ x: px(860, 640)[0], y: px(860, 640)[1], t: 0 }); if (combo > 1) notes(...px(860, 560)); if (combo === 7) startFest(); tk.last = T; return 'belly'; }
    if (inE(u, v, 1160, 560, 170, 150)) { tk.tail.hit(7); Snd.fuwa(1.2); if (!awake()) wake(); return 'tail'; }
    if (inE(x, y, 1452, 920, 150, 62)) { splash.v = 1; drops(x, y - 10, 10, 420); Snd.pota(); return 'water'; }
    if (inE(x, y, 75, 733, 88, 78)) { f1.hit(5); Snd.toot(0); notes(75, 690); return 'flower'; }
    if (inE(x, y, 133, 827, 76, 70)) { f2.hit(5); Snd.toot(1); notes(133, 790); return 'flower'; }
    if (x > 890 && y < 265) { rustle.v = 1; for (let i = 0; i < 5; i++) leaf(x + R(-90, 90), y + R(-30, 40)); Snd.sawa(); for (const k of kaki) if (k.st === 'tree') k.a.hit(R(-2.5, 2.5)); return 'tree'; }
    puff(x, y, 5, S.night > .5 ? [1, .9, .5, .5] : undefined); Snd.toki(); return 'air';
  };
  const move = (x, y) => { look = [x, y, T + 1.2]; if (!hold) return; const h = hold; if (Math.hypot(x - h.x0, y - h.y0) > 16) h.moved = true; h.x = x; h.y = y; if (h.moved && h.k.st !== 'hold') { h.k.st = 'hold'; Snd.pop(); rustle.v = Math.max(rustle.v, .4); } };
  const drop = () => { if (!hold) return; const { k, moved } = hold; hold = null; if (!moved) { pickKaki(k); return; } if (k.st !== 'hold') return; const m = mouthAt(); if (Math.hypot(k.x - m[0], k.y - m[1]) < 235) feed(k, () => { k.st = 'gone'; chew(true); }); else { k.st = 'fall'; k.b = 0; k.vx = cl(k.vx, -700, 700); k.vy = cl(k.vy, -900, 700); } };
  const bubAt = () => { const n = noseAt(), r = bub.r.x; return [n[0] - 14 - r * .5, n[1] + 12 + r * .62]; };
  // ---- 時間を進める ----
  const floorY = (x) => cl(812 - (x - 850) * .035, 780, 835);
  const beat = (b) => { // 8分音符ごと
    const n = MEL[b % 64]; if (n) { Snd.fue(hz(n), .30, 1); if (b % 4 === 0) notes(R(420, 900), R(300, 420)); }
    if (b % 4 === 0) { const g = BAS[(b >> 2) % 16]; Snd.koto(hz(g), 1.2); Snd.koto(hz(g + 7), .7); }
    const d = [1, 0, 0, 2, 1, 0, 2, 0][b % 8]; if (d) { Snd.pon(.8, d === 2); tk.belly.hit(-6); tk.sq.hit(-2.2); tk.earL.hit(2.4); tk.earR.hit(-2.4); fly.push({ x: px(860, 640)[0], y: px(860, 640)[1], t: 0 }); }
    if (b % 4 === 0) { pose((b >> 2) % 4 === 3 ? 'idle' : 'blink'); tk.head.hit((b >> 2) % 2 ? 1.6 : -1.6); tk.tail.hit((b >> 2) % 2 ? 4 : -4); tk.hand.hit(5); if (frog.hop === 0) frog.hv = -360; frog.sq.hit(-2.5); ring((b >> 2) % 2 ? 1.2 : -1.2); f1.hit(2); dango.wob.hit(3); }
    if (b % 4 === 2) { f2.hit(2); tk.fL.hit(4); tk.fR.hit(-4); } };
  const DAY = [62, 67, 69, 74, 71, 67, 69, 0, 64, 67, 71, 69, 67, 64, 62, 0]; let dayN = 0, dayAt = 1.5, hintAt = 9, zAt = 0, snore = 0, gust = 6;
  const step = (d) => {
    T += d; Snd.now = T; for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= T) later.splice(i, 1)[0][1]();
    // 夜と夕方
    if (fest.on) { fest.t += d; const n = Math.floor(fest.t * BPS * 2); if (fest.t >= 0 && n > fest.beat && n < 64) { fest.beat = n; beat(n); } if (fest.t > 64 / BPS / 2 + .6) endFest(); }
    fest.k = mix(fest.k, fest.on ? 1 : 0, 1 - Math.exp(-d * 1.5)); S.night = ss((fest.k - .35) / .5); S.dusk = ss(fest.k / .4);
    // 昼の小さな曲
    if (!fest.on && T > dayAt) { const m = DAY[dayN++ % 16]; if (m && dayN % 32 < 17) Snd.koto(hz(m), .42); dayAt = T + (dayN % 16 === 0 ? 1.5 : .48); }
    // たぬき
    if (tk.until && T > tk.until) { tk.until = 0; if (tk.pose !== 'sleep' && !fest.on) pose('idle'); }
    if (tk.pose === 'idle' && !fest.on && T - tk.last > 15 && !hold && dango.st !== 'fly') { pose('sleep'); bub.ph = 0; }
    tk.hv += 2300 * d; tk.hop += tk.hv * d; if (tk.hop > 0) { if (tk.hv > 260) { tk.sq.hit(-tk.hv * .006); Snd.don(.7); puff(...px(780, 880), 6); shake.hit(12); } tk.hop = 0; tk.hv = 0; }
    if (T > tk.blinkAt) { tk.blink = .13; tk.blinkAt = T + R(2, 5); } tk.blink -= d;
    const asleep = !awake(), br = Math.sin(T * (asleep ? 1.7 : 2.6)); wind.to = frog.tired > 0 ? 0 : cl(frog.e * 1.05); wind.step(d); const w = Math.max(0, wind.x);
    tk.hair.to = Math.sin(T * 9) * .10 * w + w * .22; tk.earL.to = Math.sin(T * 7) * .05 * w + w * .06; tk.earR.to = Math.sin(T * 7.7) * .05 * w + w * .05; tk.tail.to = Math.sin(T * (asleep ? .9 : 1.9)) * (asleep ? .03 : .085); tk.hand.to = tk.pose === 'idle' ? Math.sin(T * 1.6) * .06 : 0;
    tk.kick = Math.max(0, tk.kick - d * 1.1); tk.fL.to = Math.sin(T * 24) * .16 * tk.kick + Math.sin(T * 1.1) * .02; tk.fR.to = Math.cos(T * 24) * .16 * tk.kick + Math.sin(T * 1.3 + 1) * .035;
    tk.head.to = asleep ? br * .012 + .015 : Math.sin(T * .8) * .012;
    let tgt = null; for (const o of [...kaki, dango]) if (o.st === 'fly' || o.st === 'hold' || o.st === 'fall') tgt = o; const lk = tgt ? [tgt.x, tgt.y] : look && look[2] > T ? look : null, e = px(675, 290);
    if (lk) { const a = lk[0] - e[0], b = lk[1] - e[1], m = Math.hypot(a, b) || 1, q = Math.min(1, m / 160); tk.lx.to = a / m * 15 * q; tk.ly.to = b / m * 13 * q; } else { tk.lx.to = Math.sin(T * .43) * 6; tk.ly.to = Math.sin(T * .31) * 3; }
    const nearM = tgt ? cl(1 - (Math.hypot(tgt.x - mouthAt()[0], tgt.y - mouthAt()[1]) - 60) / 420) : 0; tk.mouth.to = nearM * .55;
    for (const k of ['sq', 'head', 'earL', 'earR', 'tail', 'hand', 'fL', 'fR', 'hair', 'belly', 'mouth', 'lx', 'ly', 'full']) tk[k].step(d); for (const s of [shake, f1, f2, bub.r, frog.sq, dango.s, dango.wob, bell.sq]) s.step(d);
    // はなちょうちん
    if (asleep) { bub.ph += d * 1.7; bub.r.to = 40 + 24 * Math.sin(bub.ph - 1.2) + Math.min(10, bub.ph); if (T > snore) { snore = T + TAU / 1.7; if (bub.ph > 1) { Snd.suu(); after(1.7, () => { if (!awake()) Snd.pii(); }); } } } else { bub.r.to = 0; if (bub.r.x < 0) bub.r.x = 0; }
    // かえる
    frog.e = Math.max(0, frog.e - d * .20); if (frog.e > 1.15 && frog.tired <= 0 && !fest.on) { frog.back += d; if (frog.back > .45) { frog.tired = 4.6; frog.e = 0; frog.back = 0; frog.sq.hit(-5); Snd.kyuu(); puff(FX, FY, 8); } } else frog.back = 0;
    if (frog.tired > 0) { frog.tired -= d; if (frog.tired <= 0) { frog.sq.hit(4); frog.hv = -380; Snd.kero(); } }
    const pp = frog.ph; frog.ph += d * (1.05 + frog.e * 3.3); if (Math.floor(pp) !== Math.floor(frog.ph) && frog.tired <= 0) { if (frog.e > .25) Snd.fuwa(.35 + frog.e * .6); if (!fest.on) bell.a.hit(.10 + w * .8); }
    frog.hv += 2300 * d; frog.hop += frog.hv * d; if (frog.hop > 0) { if (frog.hv > 200) frog.sq.hit(-2.6); frog.hop = 0; frog.hv = 0; }
    // 風鈴
    bell.a.step(d); bell.b.to = -bell.a.x * .5; bell.b.step(d); const sd = Math.sign(bell.a.v); if (sd !== bell.side && Math.abs(bell.a.x) > .065 && T > bell.snd) { Snd.chirin(cl(Math.abs(bell.a.x) * 2.6, .15, .9), [1, 1.125, 1.335][Math.floor(R(3))]); bell.snd = T + .16; } bell.side = sd;
    // 風と葉
    if (T > gust) { gust = T + R(7, 12); bell.a.hit(R(.5, .9)); rustle.v = Math.max(rustle.v, .22); leaf(R(930, 1400), R(120, 200), -60); } if (w > .55 && R() < d * 5) leaf(R(150, 420), R(420, 700), R(260, 480)); rustle.v *= Math.exp(-d * 3.2); splash.v *= Math.exp(-d * 1.6);
    // 柿
    for (const k of kaki) { k.s.step(d); k.sq.step(d); k.a.to = Math.sin(T * 1.4 + k.i * 1.7) * .05 * (1 + w); k.a.step(d);
      if (k.st === 'tree') { k.x = k.hx + Math.sin(T * 1.5 + k.i) * 1.6; k.y = k.hy; k.rot = k.a.x; }
      if (k.st === 'hold' && hold) { const nx = mix(k.x, hold.x, 1 - Math.exp(-d * 22)), ny = mix(k.y, hold.y - 18, 1 - Math.exp(-d * 22)); k.vx = mix(k.vx, (nx - k.x) / d, .35); k.vy = mix(k.vy, (ny - k.y) / d, .35); k.x = nx; k.y = ny; k.rot = mix(k.rot, cl(k.vx * .0009, -.6, .6), 1 - Math.exp(-d * 9)); if (!awake() && Math.hypot(k.x - mouthAt()[0], k.y - mouthAt()[1]) < 260) wake(); }
      if (k.st === 'fall') { k.vy += 1900 * d; k.x += k.vx * d; k.y += k.vy * d; k.rot += k.vx * d / 50; if (k.x < 60 || k.x > 1476) { k.vx *= -.6; k.x = cl(k.x, 60, 1476); } const f = floorY(k.x) - 48; if (k.y > f) { k.y = f; if (k.vy > 170) { Snd.don(cl(k.vy / 1100, .25, .9)); k.sq.hit(-cl(k.vy / 190, 2, 6)); if (k.vy > 500) puff(k.x, f + 46, 5); k.vy *= -.46; k.b++; } else { k.vy = 0; k.vx *= Math.exp(-d * 2.6); if (Math.abs(k.vx) < 14 || k.b > 5) { k.st = 'floor'; k.t = 0; } } } }
      if (k.st === 'fall' && k.b >= 3 && !fest.on) { k.st = 'floor'; k.t = .2; }
      if (k.st === 'floor') { k.t += d; k.rot = mix(k.rot, Math.round(k.rot / TAU) * TAU, 1 - Math.exp(-d * 5)); if (k.t > .45 && !fest.on && !busy()) feed(k, () => { k.st = 'gone'; chew(true); }); } }
    for (const o of [...kaki, dango]) if (o.st === 'fly') { if (o.wait > 0) { o.wait -= d; continue; } o.t += d / o.d; const k = cl(o.t), m = mouthAt(), dg = o === dango; o.x = mix(o.fx, m[0] + (dg ? 34 : 0), k); o.y = mix(o.fy, m[1] + (dg ? 12 : 0) + tk.hop, k) - Math.sin(k * Math.PI) * 190; o.rot = dg ? mix(o.r0, -1.0, ss(k)) : o.r0 + k * TAU * -1; if (k >= 1) o.done(); }
    if (dango.st === 'back') { dango.t += d / .7; const k = ss(dango.t), m = mouthAt(); dango.x = mix(m[0] + 34, DX, k); dango.y = mix(m[1] + 12, DY, k) - Math.sin(cl(dango.t) * Math.PI) * 130; dango.rot = mix(-1.0, 1.32, k); if (dango.t >= 1) { dango.st = 'plate'; dango.wob.hit(6); Snd.toki(); } }
    // さわれる物を、ときどき揺らして教える
    if (T > hintAt) { hintAt = T + R(4.5, 7); if (T - tk.last > 5 && !fest.on) { const c = kaki.filter((k) => k.st === 'tree'); if (R() < .6 && c.length) { const k = c[Math.floor(R(c.length))]; k.a.hit(3.4); k.sq.hit(3); } else dango.wob.hit(7); } }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += d; if (p.t > p.l) { P.splice(i, 1); continue; } p.vy += p.g * d; const q = Math.exp(-p.dr * d); p.vx *= q; p.vy *= q; if (p.lf) { p.vx += (Math.sin(T * 2.4 + p.sway) * 130 + w * 240) * d; p.vy = Math.min(p.vy, 90 + 40 * Math.sin(T * 3 + p.sway)); } if (p.k === 9) p.vx += Math.cos(T * 5 + p.sway) * 160 * d; p.x += p.vx * d; p.y += p.vy * d; p.r += p.vr * d; p.s += p.gr * d; }
    for (let i = fly.length - 1; i >= 0; i--) { fly[i].t += d * 2.6; if (fly[i].t > 1) fly.splice(i, 1); }
  };
  const busy = () => tk.pose === 'eat' || tk.pose === 'surprise' || kaki.some((k) => k.st === 'fly') || dango.st === 'fly' || dango.st === 'back';
  // ---- 描く ----
  const draw = () => {
    G.fit(); const sh = shake.x; G.begin(sh * .35, sh, 1.004 + fest.k * .012); const w = Math.max(0, wind.x), N = S.night;
    G.scene({ T, wind: w, rustle: rustle.v, splash: splash.v, f1: f1.x * .5, f2: f2.x * .5, room: 1 });
    if (N > .01) { const r = 62 * ss(N * 1.3); G.shape(2, 700, mix(260, 118, ss(N)), 190, 190, [.55 * N, .5 * N, .3 * N, 1]); G.shape(5, 700, mix(260, 118, ss(N)), r, r, [1, 1, 1, N]); }
    // 風鈴
    const bs = .35, q = bell.sq.x * .06; G.sprite('furin', 258, -4, 764, 18, bs * (1 - q), bs * (1 + q), bell.a.x, [{ c: [764, 910, 900, 430], p: [764, 520], a: bell.b.x }], 1, .4);
    for (const k of kaki) if (k.st === 'tree') drawK(k);
    // 影
    const lift = 1 + tk.hop / 260; G.shape(0, 830, 852, 440 * lift, 40 * lift, [.17, .09, .05, .55]); G.shape(0, FX - 4, FY - 4, 104 * (1 + frog.hop / 200), 17, [.17, .09, .05, .5]);
    for (const k of kaki) if (k.st === 'fall' || k.st === 'floor' || k.st === 'hold') { const f = floorY(k.x), h = cl(1 - (f - k.y - 48) / 620, .12); if (k.y < f + 20) G.shape(0, k.x, f, 58 * h, 12 * h, [.17, .09, .05, .55 * h]); }
    // 皿とだんご
    flies(4, 16);
    G.shape(0, DX, DY + 40, 128, 18, [.17, .09, .05, .5]); G.sprite('sara', DX, DY + 14, 130, 45, .86, .86); if (dango.st === 'plate') drawD();
    // たぬき
    const p = tk.pose, bl = p === 'idle' && tk.blink > 0, n = bl ? 'blink' : p, asleep = p === 'sleep', br = Math.sin(T * (asleep ? 1.7 : 2.6)), s = tk.sq.x * .06, fu = tk.full.x * .035;
    const B = [{ c: [590, 300, 560, 470], p: [720, 560], a: tk.head.x * .12, t: [0, asleep ? br * 3 : br * 1.5] }, { c: [300, 285, 215], p: [390, 340], a: tk.earL.x * .12 - (asleep ? .05 : 0) }, { c: [745, 80, 185, 160], p: [745, 190], a: tk.earR.x * .12 }, { c: [545, 95, 120, 90], p: [560, 150], a: tk.hair.x * .35 }, { c: [1185, 545, 245, 215], p: [1080, 690], a: tk.tail.x * .5 }, { c: [860, 660, 330, 230], p: [860, 690], s: [1 + br * .012 + fu + tk.belly.x * .045, 1 + br * .02 + fu + tk.belly.x * .06] }, { c: [1270, 770, 190], p: [1120, 780], a: tk.fR.x * .4 }, { c: [750, 900, 190], p: [790, 790], a: tk.fL.x * .4 }];
    if (p === 'idle' || p === 'blink') B.push({ c: [1045, 385, 165, 150], p: [955, 490], a: tk.hand.x * .35 });
    if (p === 'idle' && !bl) B.push({ c: [562, 322, 95, 100], p: [562, 322], t: [tk.lx.x, tk.ly.x] }, { c: [790, 255, 92, 92], p: [790, 255], t: [tk.lx.x, tk.ly.x] });
    if (p === 'idle' || p === 'blink') B.push({ c: [727, 372, 110, 105], p: [727, 330], s: [1 + tk.mouth.x * .35, 1 + tk.mouth.x] });
    if (p === 'eat') B.push({ c: [735, 420, 230, 150], p: [735, 420], s: [1 + Math.sin(T * 13) * .035, 1 - Math.sin(T * 13) * .045] });
    G.sprite(n, px(880, 860)[0], px(880, 860)[1] + tk.hop, 880, 860, TK * (1 - s), TK * (1 + s), 0, B);
    if (bub.r.x > 2) { const [bx, by] = bubAt(), r = bub.r.x; G.shape(1, bx, by, r * (1 + .03 * Math.sin(T * 5)), r * (1 - .03 * Math.sin(T * 5)), [1, 1, 1, 1]); }
    for (const f of fly) G.shape(4, f.x, f.y, 60 + f.t * 190, (60 + f.t * 190) * .8, [1, .97, .8, (1 - f.t) * .8]);
    // かえる
    const fs = frog.sq.x * .06, ph = frog.ph % 1, up = ph < .56, tired = frog.tired > 0; const Fx = FX, Fy = FY + frog.hop, base = [670, 918];
    if (tired) { G.sprite('frog-tired', Fx + 10, Fy, 650, 865, FK * (1 - fs), FK * (1 + fs), Math.sin(T * 3) * .03, [{ c: [620, 350, 260, 230], p: [640, 560], a: Math.sin(T * 3.4) * .09 }]); for (let i = 0; i < 3; i++) { const a = T * 3.6 + i * TAU / 3; G.shape(7, Fx + Math.cos(a) * 74, Fy - 262 + Math.sin(a) * 17, 15, 15, [1, .84, .3, 1], T * 2 + i); } }
    else { const u = ph / .56, a = up ? mix(-.30, .32, u * u) : mix(-.30, .10, Math.sin((ph - .56) / .44 * Math.PI)); const amp = 1 + frog.e * .25, lb = up ? { c: [1000, 270, 330, 330], p: [835, 650], a: a * amp } : { c: [1110, 780, 330, 240], p: [900, 770], a: a * amp }; const lean = (up ? mix(-.05, .03, u) : .045) * (1 + frog.e * .5);
      G.sprite(up ? 'frog-up' : 'frog-down', Fx, Fy, base[0], base[1], FK * (1 - fs), FK * (1 + fs), lean, [lb, { c: [430, 330, 90, 110], p: [430, 330], t: [Math.sin(T * 9) * 5, Math.cos(T * 11) * 6] }]);
      if (w > .12) for (let i = 0; i < 3; i++) { const z = (T * (1.1 + i * .23) + i * .37) % 1; G.shape(8, mix(470, 1050, z), 470 + i * 95 + Math.sin(z * 6 + i) * 24, 62, 3.4, [1, 1, 1, Math.sin(z * Math.PI) * w * .75], -.06); } }
    for (const k of kaki) if (k.st !== 'tree' && k.st !== 'gone') drawK(k); if (dango.st === 'fly' || dango.st === 'back') drawD();
    for (const p of P) { const k = p.t / p.l, f = p.k === 8 ? 1 - k : cl((1 - k) * 5), g = p.k === 8 ? 1 : cl(p.t * 9 + .5) * f, r = p.up ? Math.atan2(p.vy, p.vx) + Math.PI / 2 + Math.PI * 0 - Math.PI : p.k === 9 ? Math.sin(T * 5 + p.sway) * .25 : p.r; G.shape(p.k, p.x, p.y, p.s * g, p.s * g * (p.lf ? 1.5 * (0.35 + .65 * Math.abs(Math.cos(T * 2 + p.sway))) : 1), [p.c[0], p.c[1], p.c[2], (p.k === 8 ? f : 1) * p.c[3]], p.k === 3 ? r + Math.PI : r, p.k === 9 || p.k === 7 ? 1 : .55); }
    flies(0, 4);
  };
  // ほたる(ほとんどは、たぬきの後ろを飛ぶ)
  const flies = (a0, a1) => { const N = S.night; if (N > .02) for (let i = a0; i < a1; i++) { const a = T * (.25 + i % 5 * .05) + i * 2.4, x = 940 + Math.sin(a) * (300 + i * 20) + i * 12, y = 480 + Math.sin(a * 1.7 + i) * 190, b = N * (.35 + .65 * Math.max(0, Math.sin(T * 2.1 + i * 1.9))); G.shape(2, x, y, 40, 40, [.55 * b, .75 * b, .18 * b, 1]); G.shape(2, x, y, 11, 11, [b, b, .6 * b, 1]); } };
  const drawK = (k) => { const s = k.sq.x * .07, g = Math.max(0, k.s.x); G.sprite('kaki', k.x, k.y + (k.st === 'tree' ? 0 : 0), 767, k.st === 'tree' ? 330 : 560, KK * g * (1 - s), KK * g * (1 + s), k.rot, [], 1, .5); };
  const drawD = () => { const s = Math.max(0, dango.s.x), pl = dango.st === 'plate'; G.sprite('dango' + dango.n, dango.x + (pl ? 8 : 0), dango.y + (pl ? -4 + 3 * dango.n - 9 : 0), 767, pl ? 560 : 218 + (3 - dango.n) * 204, .205 * s, .205 * s, dango.rot + (pl ? dango.wob.x * .035 : 0)); };
  // ---- 入力 ----
  const c = G.gl.canvas; let pid = null;
  c.addEventListener('pointerdown', (e) => { Snd.wake(); const [x, y] = G.toScene(e.clientX, e.clientY); if (hold) { const h = hold; tap(x, y); hold = h; return; } if (tap(x, y) === 'kaki') pid = e.pointerId; });
  addEventListener('pointermove', (e) => { if (e.pointerId === pid || (pid === null && e.pointerType === 'mouse')) move(...G.toScene(e.clientX, e.clientY)); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { Snd.wake(); if (e.pointerId === pid) { pid = null; drop(); } });
  for (const n of ['touchend', 'click']) addEventListener(n, () => Snd.wake());
  for (const n of ['touchstart', 'touchmove', 'contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, (e) => { if (!e.target.closest || !e.target.closest('button')) e.preventDefault(); }, { passive: false });
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 400); });
  window.__e = { step, draw, tap, move, drop, tk, frog, bell, kaki, dango, fest, P, get T() { return T; }, get eaten() { return eaten; }, startFest };
  Promise.all(Object.keys(META).map(G.load)).then(() => { msg.remove(); if (location.hash === '#t') { window.__ready = 1; return; } let last = 0; const loop = (t) => { const d = Math.min(.05, (t - last) / 1000 || 0); last = t; for (let r = d; r > 1e-6; r -= 1 / 120) step(Math.min(r, 1 / 120)); draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }).catch((e) => { msg.textContent = 'よみこめませんでした。もういちど ひらいてね'; console.error(e); });
})();
