'use strict';
// たいこの場面。どれも、曲の拍に合わせて「来る→たたく→おもしろいことが起きる」のくり返し。外しても別のおもしろいことが起きるだけで、減るものはない
//  note(q) 1つ来た / hit(q) 合った / miss(q) 合わなかった / tap(x, y, 合ったか) たたいた / beat() 1歩ごと / step(d, t) / draw(T) / busy() 次を出さない間
//  q: at=たたく時刻、i=何番目、side=左右、t=合った(外れた)あとの秒。E.go(q) は 0(現れた)〜3(たたく時)で進む
const Scenes = (E) => {
  const { R, cl, TAU, spr, fx, put, shade, IM, g, COL, pick, shuf, mix, ss, box } = Kit, FIN = () => Kit.mode === 'fin';
  const hump = (u) => Math.sin(Math.PI * cl(u));
  const bg = (n) => g.drawImage(IM[n], 0, 0, 1536, 1024);
  // 花火。中くらいの星がひろがる
  const boom = (x, y, n = 26) => { const c = pick(COL); for (let i = 0; i < n; i++) { const a = i / n * TAU, v = R(300, 460); Kit.P.push({ k: i % 2 ? 'star' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, l: R(.8, 1.2), r: R(10, 18), c: i % 3 ? c : '#fff8e8', q: R(0, 6) }); } };
  // 順番に全部出てから、またまぜる
  const deck = (a) => { let d = []; return () => { if (!d.length) d = shuf(a); return d.pop(); }; };

  // ===== ぱっくん: とんでくる食べ物を食べる。食べるほどふくらみ、おなかがいっぱいになると、風船みたいにとんでいく =====
  const paku = (() => {
    const FULL = 7, FLY = 3.4, base = { x: 768, y: 985, w: 600 }, FOOD = ['e-kaki', 'e-onigiri', 'e-apple', 'ball-pink', 'ball-white', 'ball-green'];
    const food = deck(FOOD), fat = spr(0, 120, 8), jig = spr(), pals = [['w-rabbit', 190, 940, 300], ['w-fox', 1350, 940, 310]].map(([n, x, y, h]) => ({ n, x, y, h, hop: 0 }));
    let eaten = 0, chew = 0, shock = 0, fly = 0, spit = [];
    const TW = 600, TH = 519, PX = 90, PY = 150;  // たぬきの絵の大きさと余白(all/art-taiko2.py)
    const size = () => base.w * (1 + fat.x * .32), mouth = () => { const w = size(), h = w * TH / TW; return [base.x + w * (.425 - .5), base.y - h * (1 - .355)]; };
    return {
      bg: 'garden', load: ['garden', 'n-blink0', ...[0, 1, 2, 3, 4].flatMap((k) => ['n-idle' + k, 'n-eat' + k]), 'n-surprise', 'n-surprise0', 'n-surprise4', 'cheer', 'o-boot', ...FOOD, 'w-rabbit', 'w-fox'],
      reset() { eaten = 0; chew = shock = fly = 0; spit = []; fat.x = fat.to = 0; },
      busy: () => fly > 0 || (eaten >= FULL),
      // ときどき長ぐつがまざる
      note(q) { q.im = q.i % 6 === 4 ? 'o-boot' : food(); },
      hit(q) {
        chew = .42; jig.hit(7);
        if (q.im === 'o-boot') { shock = .9; chew = 0; Snd.poyon(1); Snd.after(.28, () => Snd.pyon(1)); spit.push({ im: q.im, t: 0, x: 0, y: 0, vx: q.side ? 900 : -900, vy: -900 }); return; }
        Snd.mogu(1); Snd.pop(); Snd.shan(.8); eaten++; fat.to = eaten / FULL; fat.hit(1.4); fx(...mouth(), 9);
        if (eaten >= FULL) { shock = 9; Snd.after(.5, () => Snd.gokun(1)); E.after(1, () => { fly = FLY; shock = 0; Snd.pii(1); Snd.kaze(1); }); }
      },
      // 食べそこねた物は、おなかではねて、仲間が食べる
      miss(q) { jig.hit(9); Snd.poyon(.7); const p = pals[q.side ? 0 : 1]; q.to = p; E.after(.55, () => { p.hop = 1; Snd.mogu(.7); fx(p.x, p.y - p.h * .6, 6); }); },
      tap(x, y, ok) { if (!ok) { if (!fly) { chew = .18; jig.hit(5); } Snd.pon(.8, 1); } },
      beat() { },
      step(d) {
        fat.step(d); jig.step(d); chew = Math.max(0, chew - d); shock = Math.max(0, shock - d); for (const p of pals) p.hop = Math.max(0, p.hop - d * 2);
        for (const s of spit) { s.t += d; if (s.t > .28) { if (!s.x) [s.x, s.y] = mouth(); s.vy += 1700 * d; s.x += s.vx * d; s.y += s.vy * d; } } spit = spit.filter((s) => s.y < 1300);
        if (fly) { const u0 = 1 - fly / FLY; fly = Math.max(0, fly - d); fat.to = 1 - ss(1 - fly / FLY); if (Math.random() < d * 26) { const [x, y] = this.air(1 - fly / FLY); Kit.P.push({ k: 'snow', x, y, vx: R(-60, 60), vy: R(-20, 60) - 200, t: 0, l: .7, r: R(16, 34), c: '#fff', q: 0 }); } if (u0 < .5 && 1 - fly / FLY >= .5) Snd.kaze(1); if (!fly) { eaten = 0; fat.to = 0; jig.hit(-14); Snd.don(1); Snd.kira(); Snd.hakushu(.4); for (const p of pals) p.hop = 1; boom(base.x, 420); } }
      },
      // しぼみながら画面をぐるぐるとぶ道すじ
      air(u) { const a = u * TAU * 2.25, r = Math.sin(Math.PI * u); return [768 + Math.sin(a) * 560 * r, 760 - r * 360 - Math.sin(a * 1.7) * 190 * r]; },
      draw(T) {
        bg('garden'); const b = Math.max(0, E.pulse.x);
        for (const p of pals) { const x = FIN() && p.x > 768 ? mix(p.x, 1120, ss((Kit.finT - 1.6) * 1.4)) : p.x; shade(x, p.y, 80, .25); put(p.n, x, p.y - hump(p.hop) * 110 - (FIN() ? Math.abs(Math.sin(T * 6 + p.x)) * 40 : 0), p.h, { sq: b * .06 }); }
        if (fly) { const u = 1 - fly / FLY, [x, y] = this.air(u), im = IM['n-surprise'], k = mix(1.25, .8, u) * 520; g.save(); g.translate(x, y); g.rotate(u * TAU * 3); g.scale(1 + Math.sin(T * 40) * .04, 1 - Math.sin(T * 40) * .04); g.drawImage(im, -k / 2, -k / 2 * im.height / im.width, k, k * im.height / im.width); g.restore(); }
        else if (FIN()) { shade(base.x, 975, 230); put('cheer', base.x, 985 - Math.abs(Math.sin(T * 6)) * 40, 520, {}); }
        else {
          const near = E.notes.some((q) => q.st === 'come' && E.go(q) > 2.1), k = Math.round(cl(fat.x) * 4), im = IM[shock ? 'n-surprise' + (shock > 1 ? 4 : 0) : chew ? 'n-eat' + k : !k && !near && T % 3.4 < .16 ? 'n-blink0' : 'n-idle' + k], w = size(), s = jig.x * .035 + b * .025; shade(base.x, base.y - 8, w * .46, .3);
          g.save(); g.translate(base.x, base.y); if (shock > 1) g.rotate(Math.sin(T * 46) * .02); g.scale(w / TW * (1 + s), w / TW * (1 - s)); g.drawImage(im, -TW / 2 - PX, PY - im.height); g.restore();
        }
        const [mx, my] = mouth();
        for (const q of E.notes) {
          const u = E.go(q), z = q.im === 'o-boot' ? 128 : 118; let x, y, k = 1;
          if (q.st === 'come') { const s = q.side ? 1 : -1, P = [[768 + s * 900, 560], [768 + s * 560, 600], [768 + s * 330, 470], [mx, my]], i = Math.min(2, Math.floor(u)), f = Math.min(1, u - i); x = mix(P[i][0], P[i + 1][0], f); y = mix(P[i][1], P[i + 1][1], f) - hump(f) * 170; if (u > 2.9) k = 1 - cl((u - 2.9) * 1.5) * .15; }
          else if (q.st === 'hit') { if (q.t > .1) continue; x = mx; y = my; k = 1 - q.t * 9; }
          else { const f = cl(q.t / .55), p = q.to; if (f >= 1) continue; x = mix(mx, p.x, f); y = mix(my, p.y - p.h * .6, f) - hump(f) * 260; }
          g.save(); g.translate(x, y); g.rotate(u * 1.4 * (q.side ? -1 : 1)); g.scale(k, k); const i = IM[q.im]; g.drawImage(i, -z / 2, -z / 2 * i.height / i.width, z, z * i.height / i.width); g.restore();
        }
        for (const s of spit) if (s.t > .28) { g.save(); g.translate(s.x, s.y); g.rotate(s.t * 14); g.drawImage(IM[s.im], -70, -70, 140, 140 * IM[s.im].height / IM[s.im].width); g.restore(); }
      },
      hint: () => [base.x + 60, base.y - 190],
    };
  })();

  // ===== ばあ!: ゆれるたるから、動物やきょうりゅうや車がとび出す。出てきたみんなは、うしろでおどる =====
  const baa = (() => {
    const WHO = ['z-dino', 'z-triceratops', 'z-digger', 'z-firetruck', 'z-train', 'z-whale', 'z-tako', 'z-fugu', 'z-balloon', 'z-sun', 'w-frog', 'w-rabbit', 'w-hedgehog', 'w-chick', 'w-tanuki', 'z-star'], who = deck(WHO);
    const B = [330, 768, 1206].map((x) => ({ x, y: 965, j: spr(), lid: 0 })), SPOT = [768, 520, 1016, 290, 1246, 640, 896, 400, 1136], RH = 300;
    let crowd = [], air = [], count = 0, last = -1, big = 0;
    const launch = (b, im, delay = 0) => { air.push({ im, x0: b.x, t: -delay, slot: count % SPOT.length, spin: R(-1, 1) < 0 ? -1 : 1 }); count++; };
    return {
      bg: 'festival', load: ['festival', 'o-barrel', ...WHO],
      reset() { crowd = []; air = []; count = 0; last = -1; big = 0; for (const b of B) b.lid = 0; }, busy: () => false,
      note(q) { q.big = q.i % 7 === 6; let k; do k = Math.floor(Math.random() * 3); while (k === last); last = k; q.b = q.big ? B : [B[k]]; q.im = q.b.map(() => who()); },
      hit(q) { q.b.forEach((b, i) => { launch(b, q.im[i], i * .09); b.j.hit(-13); b.lid = 1; fx(b.x, b.y - 300, 10); }); Snd.pon(1); Snd.shan(1); Snd.pyon(1); if (q.big) { big = 1; Snd.jaan(); UI.say('ばあ!'); for (const b of B) boom(b.x, 300); } else if (/dino|tricera|whale|train|truck|digger/.test(q.im[0])) Snd.after(.1, () => Snd.don(.8)); },
      // 合わなかった時は、ちょっとだけ顔を出して、またかくれる
      miss() { Snd.kusu(.9); },
      tap(x, y, ok) { if (ok) return; const b = B.reduce((a, c) => Math.abs(c.x - x) < Math.abs(a.x - x) ? c : a); b.j.hit(6); Snd.toki(); const c = crowd.find((q) => Math.abs(q.x - x) < 120 && y < 720); if (c) { c.hop = 1; Snd.pyon(.7); } },
      beat() { for (const q of E.notes) if (q.st === 'come') { const k = Math.round(E.go(q)); if (k < 3) for (const b of q.b) { b.j.hit(3 + k * 3); Snd.kat(.35 + k * .15); } } for (const c of crowd) c.hop = Math.max(c.hop, .55); },
      step(d) {
        for (const b of B) { b.j.step(d); b.lid = Math.max(0, b.lid - d * 2); } for (const c of crowd) c.hop = Math.max(0, c.hop - d * 2.2);
        for (const a of air) { a.t += d; if (a.t >= 1.15) { a.done = 1; const x = SPOT[a.slot]; crowd = crowd.filter((c) => c.x !== x); crowd.push({ im: a.im, x, hop: .5 }); crowd.sort((p, q) => SPOT.indexOf(q.x) - SPOT.indexOf(p.x)); Snd.don(.35); fx(x, 700, 5); } } air = air.filter((a) => !a.done);
      },
      draw(T) {
        bg('festival');
        for (const c of crowd) { const back = SPOT.indexOf(c.x) > 4, y = back ? 610 : 700, h = back ? 190 : 235; shade(c.x, y, 74, .22); put(c.im, c.x, y - hump(c.hop) * 70 - (FIN() ? Math.abs(Math.sin(T * 6 + c.x)) * 60 : 0), h, { r: Math.sin(T * 5 + c.x) * .06 }); }
        for (const q of E.notes) q.b.forEach((b, i) => { const u = E.go(q); let up = 0; if (q.st === 'come') up = u > 2 ? .16 * (u - 2) : 0; else if (q.st === 'miss') up = .55 * hump(q.t / .9); if (up > 0) put(q.im[i], b.x, b.y - 70 - up * 330, Math.min(270, 205 * box(q.im[i]).h / box(q.im[i]).w), { r: Math.sin(T * 30) * .03 }); });
        for (const b of B) { shade(b.x, b.y, 135, .32); put('o-barrel', b.x, b.y - Math.max(0, b.j.x) * 26, RH, { r: b.j.x * .09, sq: -b.j.x * .03 + Math.max(0, E.pulse.x) * .02 }); }
        // とび出した物は、目の前まで大きくなってから、うしろへおりる
        for (const a of air) if (a.t > 0) { const u = a.t / 1.15, x = mix(a.x0, SPOT[a.slot], ss(u)), y = mix(690, 700, u) - hump(u) * 300 + hump(u) * 130, h = 235 * (1 + hump(u) * 1.35); put(a.im, x, y, h, { r: a.spin * Math.sin(u * TAU) * .35 }); }
      },
      hint: () => { const q = E.notes.find((z) => z.st === 'come'); return q ? [q.b[0].x + 110, 860] : null; },
    };
  })();

  // ===== さんぽ: 曲に合わせて歩き、じゃまな物をとびこえる。とぶと仲間が出てきて、うしろにならぶ。けしきが変わって、お祭りに着く =====
  const sanpo = (() => {
    const X = 800, Y = 900, OB = ['o-bush', 'o-pot', 'o-barrel', 'o-basket', 'o-boot'], ob = deck(OB), PAL = ['w-chick', 'w-frog', 'w-rabbit', 'w-hedgehog', 'w-fox', 'z-dino', 'z-triceratops'], LAND = ['garden', 'snow', 'festival'], AHEAD = 170;
    let pals = [], hop = null, trip = 0, scroll = 0, foot = 0, hits = 0, land = 0, fade = 1, gone = [], flakes = [];
    const speed = () => 1080 / (3 * E.unit), jump = (len) => { hop = { t: 0, len }; pals.forEach((p, i) => p.q.push({ t: -.13 * (i + 1), len: .55 })); }, high = () => hop ? hump(hop.t / hop.len) * 330 : 0;
    // 横に長くつながって見えるように、左右を返した絵と交互にならべる
    const roll = (n, a) => { g.globalAlpha = a; const w = 1536, s = ((scroll * .45) % (w * 2) + w * 2) % (w * 2); for (let i = 0; i < 3; i++) { const x = i * w - s; if (x > w || x < -w) continue; g.save(); if (i % 2) { g.translate(x + w, 0); g.scale(-1, 1); } else g.translate(x, 0); g.drawImage(IM[n], 0, 0, w + 1, 1024); g.restore(); } g.globalAlpha = 1; };
    return {
      bg: 'garden', load: [...LAND, 'walk1', 'walk2', 'w-tanuki', 'n-surprise', 'cheer', 'e-kaki', ...OB, ...PAL],
      reset() { pals = []; hop = null; trip = scroll = foot = hits = land = 0; fade = 1; gone = []; flakes = Array.from({ length: 26 }, () => [R(0, 1536), R(0, 1024), R(5, 12)]); }, busy: () => false,
      note(q) { q.im = ob(); q.h = q.im === 'o-bush' ? 150 : 165; },
      hit(q) {
        jump(.62 + Math.max(0, q.at - E.time) * .9); hits++; Snd.pyon(1); Snd.shan(1); Snd.pon(.6); q.kaki = 1;
        // 2回とぶごとに、とびこえた物から仲間が出てくる
        if (hits % 2 && pals.length < PAL.length) E.after(.42, () => { const p = { n: PAL[pals.length], t: 0, x: X - 30, from: X, q: [] }; pals.push(p); Snd.kira(); fx(X, Y - 160, 14); }); else if (hits % 6 === 0) { Snd.hakushu(.4); boom(420, 260); boom(1150, 230); }
      },
      // ぶつかっても、くるんと1回まわって歩きだす
      miss(q) { trip = .8; Snd.don(1); Snd.after(.12, () => Snd.kusu(1)); q.vx = 700; q.vy = -900; fx(X + 80, Y - 120, 8); },
      tap(x, y, ok) { if (!ok) { if (!hop) jump(.5); Snd.pyon(.7); } }, beat() { foot++; },
      step(d, t) {
        const go = FIN() ? 0 : 1; scroll += speed() * d * go * (trip > .3 ? .3 : 1); trip = Math.max(0, trip - d);
        if (hop && (hop.t += d) >= hop.len) { hop = null; Snd.pota(.8); }
        pals.forEach((p, i) => { p.t += d; const to = X - 165 - i * 118; p.x += (to - p.x) * Math.min(1, d * 3.2); for (const q of p.q) q.t += d; p.q = p.q.filter((q) => q.t < q.len); });
        const u = E.length ? cl(t / E.length) : 0, want = u < .36 ? 0 : u < .68 ? 1 : 2; if (want > land && go) { land = want; fade = 0; Snd.fuwa(1); Snd.kira(); } fade = Math.min(1, fade + d * .9);
        for (const f of flakes) { f[1] += (60 + f[2] * 9) * d; f[0] -= speed() * .3 * d * go; if (f[1] > 1040) f[1] = -20; if (f[0] < -20) f[0] += 1580; }
        if (FIN() && Kit.finT < 3.5 && Math.random() < d * 2.4) { boom(R(250, 1290), R(180, 380)); Snd.pachi(.5); }
      },
      draw(T) {
        if (fade < 1) roll(LAND[land - 1], 1); roll(LAND[land], fade); if (LAND[land] === 'snow' || (fade < 1 && land === 2)) { g.fillStyle = '#fff'; g.globalAlpha = .9 * (land === 1 ? fade : 1 - fade); for (const f of flakes) { g.beginPath(); g.arc(f[0], f[1], f[2], 0, TAU); g.fill(); } g.globalAlpha = 1; }
        const b = Math.max(0, E.pulse.x), v = speed();
        for (let i = pals.length - 1; i >= 0; i--) { const p = pals[i], a = p.q.find((q) => q.t > 0), up = (a ? hump(a.t / a.len) * 210 : 0) + Math.abs(Math.sin(T * Math.PI / E.unit + i)) * 22 * (FIN() ? 3 : 1) + (p.t < .6 ? hump(p.t / .6) * 260 : 0); shade(p.x, Y - 8, 56, .25); put(p.n, p.x, Y - 8 - up, /z-/.test(p.n) ? 210 : 190, { r: Math.sin(T * 7 + i) * .07, sq: b * .05 }); }
        for (const q of E.notes) { const t = E.time, i = IM['e-kaki']; if (q.st === 'miss') { const x = X + 120 + q.vx * q.t, y = Y - 80 + q.vy * q.t + 1100 * q.t * q.t; g.save(); g.translate(x, y); g.rotate(q.t * 9); const m = IM[q.im], k = q.h / m.height; g.drawImage(m, -m.width * k / 2, -q.h / 2, m.width * k, q.h); g.restore(); continue; }
          const x = X + AHEAD + (q.at - t) * v; if (x < -200) continue; shade(x, Y + 6, 74, .28); put(q.im, x, Y + 10, q.h, { sq: b * .06 + (q.st === 'hit' && q.t < .3 ? .12 * hump(q.t / .3) : 0) }); if (!(q.kaki && x < X + 40)) g.drawImage(i, x - 46, Y - 440 + Math.sin(T * 5) * 10, 92, 92 * i.height / i.width); else if (!q.got) { q.got = 1; Snd.mogu(.8); fx(X, Y - 420, 9, 'star'); } }
        const y = Y - high(); shade(X, Y, 90 - high() * .12, .3);
        if (FIN()) put('cheer', X, Y + 20 - Math.abs(Math.sin(T * 6)) * 50, 330, {});
        else if (trip) { const u = 1 - trip / .8; g.save(); g.translate(X, Y - 150 - hump(u) * 130); g.rotate(ss(u) * TAU); const m = IM['n-surprise'], w = 330; g.drawImage(m, -w / 2, -w / 2 * m.height / m.width, w, w * m.height / m.width); g.restore(); }
        else { const n = hop ? 'w-tanuki' : foot % 2 ? 'walk1' : 'walk2', m = IM[n]; if (hop) put(n, X, y, 320, { r: Math.sin(hop.t / hop.len * Math.PI * 2) * .12, sq: hop.t < .1 ? .1 : -.05 }); else g.drawImage(m, X - 165, Y - 318 - b * 10 - Math.abs(Math.sin(T * Math.PI / E.unit)) * 10, 330, 330 * m.height / m.width); }
      },
      hint: () => [X - 10, Y - 420],
    };
  })();

  // ===== たいこ: 仲間の頭をはねてくるだんごが、たいこに落ちる時にたたく =====
  const drum = (() => {
    const D = { x: 768, y: 752 }, BALLS = ['ball-pink', 'ball-white', 'ball-green', 'ball-yellow'], tanuki = { hit: 9, j: spr() };
    const F = [['frog', 176, 850, 300], ['fox', 446, 930, 340], ['rabbit', 1094, 930, 350], ['bear', 1364, 850, 320]].map(([n, x, y, h]) => ({ n, x, y, h, j: spr(), open: 0, hop: 0 })), LT = [457, 659, 872, 1074, 1279].map((x, i) => ({ x, y: [167, 174, 174, 167, 147][i], on: 0, w: spr() }));
    let lit = 0, party = 0, out = 0, rings = [];
    const lamp = () => { const l = LT[lit]; if (!l) return; l.on = 1; l.w.hit(9); lit++; fx(l.x, l.y, 6, 'star'); if (lit === LT.length) { party = 2.2; Snd.kamifubuki(.6); Snd.hakushu(.4); for (const f of F) f.hop = 1; } };
    const lantern = (l) => {
      const z = l.on ? 1.18 + Math.abs(l.w.x) * .5 : 1;
      if (l.on) { const q = g.createRadialGradient(l.x, l.y, 20, l.x, l.y, 190); q.addColorStop(0, 'rgba(255,236,150,.95)'); q.addColorStop(.45, 'rgba(255,214,110,.45)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(l.x - 190, l.y - 190, 380, 380); }
      g.save(); g.translate(l.x, l.y - 72); g.rotate(l.w.x * (l.on ? .34 : .2)); g.scale(z, z); g.beginPath(); g.roundRect(-71, -6, 142, 146, 62); g.clip(); g.drawImage(IM.stage, l.x - 72, l.y - 78, 144, 152, -72, -6, 144, 152);
      if (l.on) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,240,170,.9)'; g.fillRect(-72, -6, 144, 152); } g.restore();
    };
    return {
      bg: 'stage', load: ['stage', 'tanuki-1', 'tanuki-2', ...F.flatMap((f) => [f.n + '-1', f.n + '-2']), ...BALLS],
      reset() { lit = party = 0; rings = []; for (const l of LT) l.on = 0; }, busy: () => false,
      note(q) { q.im = BALLS[q.i % BALLS.length]; q.k = 0; },
      hit(q) { q.vx = R(-160, 160); Snd.shan(1); fx(D.x, D.y - 60, 12); rings.push({ t: 0, c: pick(COL) }); lamp(); },
      miss(q) { q.vx = q.side ? -420 : 420; Snd.poyon(.4); },
      tap(x, y) { tanuki.hit = 0; tanuki.j.hit(-5); rings.push({ t: 0, c: 'rgba(255,248,232,.9)' }); Snd.pon(1); const f = F.find((q) => Math.abs(x - q.x) < q.h * .4 && y < q.y && y > q.y - q.h); if (f) { f.hop = 1; f.open = .35; Snd.pyon(.5); fx(f.x, f.y - f.h, 5); } },
      beat() { for (const l of LT) l.w.hit(.6); },
      step(d) {
        tanuki.hit += d; tanuki.j.step(d); party = Math.max(0, party - d); for (const l of LT) l.w.step(d); for (const r of rings) r.t += d; rings = rings.filter((r) => r.t < .5);
        for (const f of F) { f.j.step(d); f.open = Math.max(0, f.open - d); f.hop = Math.max(0, f.hop - d * 2.4); if (party && !f.hop) f.hop = 1; } if (lit === LT.length && !party) { lit = 0; for (const l of LT) l.on = 0; }
        out += ((FIN() && Kit.finT > 2.4 ? 1 : 0) - out) * Math.min(1, d * 5);
        for (const q of E.notes) { const k = Math.min(3, Math.floor(E.go(q))); if (q.st === 'come' && k !== q.k) { q.k = k; const f = k && k < 3 ? F[q.side ? 4 - k : k - 1] : null; if (f) { f.j.hit(-6); f.open = .3; Snd.poyon(.35); } } if (q.st === 'hit' && q.t > .5 && !q.pop) { q.pop = 1; Snd.pop(); fx(D.x + q.vx * .5, D.y - 440, 14, 'star'); } }
      },
      draw(T) {
        const fin = FIN(), b = Math.max(0, E.pulse.x), sx = -out * 150; bg('stage'); LT.forEach(lantern);
        for (const f of F) { const up = hump(f.hop) * 90 + (fin ? Math.abs(Math.sin(T * 6 + f.x)) * 34 : 0), x = f.x + sx * (f.n === 'bear' ? 2 : f.x > 768 ? 1.4 : .3); shade(x, f.y, f.h * .3, .3); put(f.n + (f.open || party || fin ? '-2' : '-1'), x, f.y - up, f.h, { sq: b * .05 - f.j.x * .05, r: Math.sin(T * 3 + f.x) * .012 }); }
        shade(768 + sx, 1000, 190, .3); put('tanuki-' + (tanuki.hit < .15 || (fin && Math.sin(T * 12) > 0) ? 2 : 1), 768 + sx, 1000, 560, { sq: b * .03 - tanuki.j.x * .04 });
        for (const r of rings) { const u = r.t / .5; g.globalAlpha = 1 - u; g.lineWidth = 16 * (1 - u) + 2; g.strokeStyle = r.c; g.beginPath(); g.ellipse(D.x + sx, D.y - 6, 120 + u * 260, (120 + u * 260) * .4, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
        for (const q of E.notes) {
          const u = E.go(q), z = 122; let x, y; if (q.st === 'come') { const [a, c] = q.side ? [F[3], F[2]] : [F[0], F[1]], P = [[q.side ? 1640 : -104, 640], [a.x, a.y - a.h - 40], [c.x, c.y - c.h - 40], [D.x, D.y - 52]], i = Math.min(2, Math.floor(u)), f = Math.min(1, u - i); x = mix(P[i][0], P[i + 1][0], f); y = mix(P[i][1], P[i + 1][1], f) - hump(f) * (i ? 190 : 120); if (u > 2) { const w = 1 - f; g.lineWidth = 12; g.strokeStyle = `rgba(255,248,232,${.95 - w * .8})`; g.beginPath(); g.ellipse(D.x, D.y - 6, 118 + w * 190, (118 + w * 190) * .34, 0, 0, TAU); g.stroke(); } }
          else { if (q.pop) continue; x = D.x + q.vx * q.t; y = D.y - 52 + (q.st === 'hit' ? -1250 * q.t + 950 * q.t * q.t : -420 * q.t + 750 * q.t * q.t); } g.save(); g.translate(x, y); g.rotate(u * (q.side ? -2 : 2)); g.drawImage(IM[q.im], -z / 2, -z / 2, z, z); g.restore();
        }
      },
      hint: () => [D.x + 190, D.y + 10], get lit() { return lit; },
    };
  })();

  return { paku, baa, sanpo, drum };
};
