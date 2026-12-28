'use strict';
// どんどん: 曲は止まらない。ひよこが拍に合わせて1列ではねてきて、たいこに乗る時にたたくと、とび上がって仲間の頭に積み重なる。
// たたく所は曲のリズムそのもの。童謡は主旋律の音、自分の音源は音の強い拍から決める(端末の中だけで計算する)
//  chart(曲のこと) 曲の始めに呼ぶ / tap(x, y) / beat() 1歩ごと / step(d, t) / draw(T)
const Don = (E) => {
  const { R, cl, TAU, spr, fx, put, shade, IM, g, COL, pick, mix, ss } = Kit, B = Snd.Band, FIN = () => Kit.mode === 'fin', hump = (u) => Math.sin(Math.PI * cl(u));
  const D = { x: 330, y: 742, foot: 985, h: 545 }, STEP = 212, GO = 928, TALL = 4, ZH = 132;
  const F = [['frog', 700], ['rabbit', 915], ['bear', 1130], ['fox', 1345]].map(([n, x], i) => ({ n, x, y: 742, h: i === 2 ? 262 : 270, j: spr(), wob: spr(0, 90, 6), pile: 0 }));
  const LT = [[261, 146], [457, 167], [659, 174], [872, 174], [1074, 167], [1279, 147]].map(([x, y]) => ({ x, y, on: 0, w: spr() }));
  const drum = { hit: 9, j: spr(0, 260, 13) };
  let N = [], bt = [], unit = .5, now = -9, fly = [], rings = [], good = 0, bad = 0, run = 0, thin = 0, party = 0, last = 0, big = null, hits = 0, turn = 0, seen = 0, mel = null;

  // ---- たたく所を決める ----
  // 自分の音源: 8歩ごとに、音の強い所といちばん合う型を選ぶ。同じ型を2回くり返して、覚えやすくする
  const PAT = ['11101110', '11101111', '10101110', '11101010', '11111110', '10111011'].map((s) => [...s].map(Number));
  const strong = (buf, from) => {
    const x = buf.getChannelData(0), sr = buf.sampleRate, w = Math.round(sr * .045), amp = (t) => { const a = Math.max(0, Math.round((t + from) * sr)); let s = 0; for (let i = a; i < a + w && i < x.length; i += 4) s += Math.abs(x[i]); return s; };
    return bt.map((t) => Math.max(0, amp(t) - amp(t - .06)) + amp(t) * .15);
  };
  const byPower = (P, one) => {
    const on = bt.map(() => 0);
    for (let a = one; a < bt.length; a += 16) {
      let best = -1e9, p = PAT[0]; const s = P.slice(a, a + 16), m = s.reduce((q, v) => q + v, 0) / (s.length || 1) || 1;
      for (const c of PAT) { let v = 0; s.forEach((q, i) => { v += (c[i % 8] ? 1 : -1) * (q / m - .82); }); if (v > best) { best = v; p = c; } }
      for (let i = 0; i < 16 && a + i < bt.length; i++) on[a + i] = p[i % 8];
    }
    return on;
  };
  const chart = ({ beats, u, one, buf, from, ev }) => {
    bt = beats; unit = u; now = -9; fly = []; rings = []; good = bad = run = thin = party = hits = turn = seen = 0; big = null; drum.hit = 9; mel = null;
    for (const f of F) f.pile = 0; for (const l of LT) l.on = 0;
    let on; if (buf) on = byPower(strong(buf, from), one); else { mel = ev.filter((e) => e.mel !== undefined); on = bt.map((t) => mel.some((e) => Math.abs(e.t - t) < .05) ? 1 : 0); }
    // 終わりの8歩は、大きな柿を好きなだけたたく
    last = bt.length - 8; const first = Math.max(3, one);
    N = []; on.forEach((v, n) => { if (v && n >= first && n < last - 1) { const e = mel && mel.find((q) => Math.abs(q.t - bt[n]) < .05); N.push({ n, at: bt[n], st: 'come', t: 0, main: (n - one) % 2 === 0, m: e && e.n, seed: R(0, 9) }); } });
  };
  // 今が何歩目か(小数)
  const count = (t) => { if (t < bt[0]) return (t - bt[0]) / unit; let i = Math.max(0, Math.floor(now)); while (i > 0 && bt[i] > t) i--; while (i + 1 < bt.length && bt[i + 1] <= t) i++; const w = (bt[i + 1] ?? bt[i] + unit) - bt[i]; return i + (t - bt[i]) / w; };
  // あと r 歩の時の場所。拍ちょうどで着地し、少しつぶれてから、次へはねる
  const place = (r) => {
    if (r <= 0) return [D.x, D.y - 6, 0]; const i = Math.ceil(r) - 1, f = cl((1 - (r - i) - .22) / .78), X = (k) => k ? D.x + 118 + k * STEP : D.x;
    return [mix(X(i + 1), X(i), f), mix(GO, i ? GO : D.y - 6, f) - hump(f) * (i ? 120 : 175), f];
  };

  // ---- たたいた時 ----
  const lamp = () => { const l = LT.find((q) => !q.on); if (l) { l.on = 1; l.w.hit(8); fx(l.x, l.y, 5, 'star'); } };
  const land = (z) => { const f = z.f; f.j.hit(-7); f.wob.hit(z.side * 2.4); f.pile = Math.max(f.pile, z.k + 1); Snd.pyon(.35); if (F.every((q) => q.pile >= TALL) && !party) { party = 8 * unit; turn++; Snd.jaan(); Snd.kamifubuki(.7); Snd.hakushu(.5); if (turn === 1) UI.say('すごい!'); } };
  const boom = (x, y, n) => { const c = pick(COL); for (let i = 0; i < n; i++) { const a = i / n * TAU, v = R(260, 480); Kit.P.push({ k: i % 2 ? 'star' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, l: R(.7, 1.1), r: R(10, 19), c: i % 3 ? c : '#fff8e8', q: R(0, 6) }); } };
  const tap = (x, y) => {
    drum.hit = 0; drum.j.hit(-6); const t = B.heard;
    if (big && now >= last - .3) { big.n++; big.j.hit(5); rings.push({ t: 0, c: '#fcd23f', big: 1 }); Snd.don(.9); Snd.pon(.8, 1); fx(D.x + R(-120, 120), D.y - 140, 5, 'star'); return; }
    const w = Math.min(.27, unit * .52), q = N.filter((z) => z.st === 'come' && !z.off && Math.abs(z.at - t) <= w).sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t))[0];
    if (!q) { Snd.pon(.75, 1); rings.push({ t: 0, c: 'rgba(255,248,232,.8)' }); return; }
    // 早めにたたいた時は、旋律の音を拍ちょうどに合わせる
    const fine = Math.abs(q.at - t) < .11, wait = Math.max(0, q.at - t), p = place(q.n - now);
    Snd.pon(1); Snd.don(fine ? .9 : .6); if (q.m) { const m = q.m; if (wait > .02) E.after(wait, () => Snd.note('xylo', m + 12, .4, .75)); else Snd.note('xylo', m + 12, .4, .75); }
    q.st = 'hit'; hits++; run++; good++; bad = 0; rings.push({ t: 0, c: pick(COL), big: fine }); boom(D.x, D.y - 40, fine ? 18 : 9); if (fine) Snd.shan(.9);
    const k = Math.min(...F.map((z) => z.want ?? z.pile)), f = pick(F.filter((z) => (z.want ?? z.pile) === k)); f.want = k + 1;
    fly.push({ t: 0, x: p[0], y: p[1], f, k: Math.min(k, TALL - 1), side: R(-1, 1) < 0 ? -1 : 1, spin: Math.round(R(1, 2.4)), over: k >= TALL }); if (hits % 4 === 0) lamp();
    // 続けて合ったら、間引きをやめる
    if (thin && good >= 6) { thin = 0; good = 0; }
  };
  const step = (d, _t) => {
    const t = B.heard; if (Kit.mode === 'play' && bt.length) now = count(t);
    drum.hit += d; drum.j.step(d); party = Math.max(0, party - d); for (const l of LT) l.w.step(d); for (const r of rings) r.t += d; rings = rings.filter((r) => r.t < .5);
    for (const f of F) { f.j.step(d); f.wob.step(d); }
    if (!FIN() && Kit.mode === 'play') {
      for (const q of N) {
        // 合わない時は、1つおきに減らす。まだ遠くにいるものだけ消す
        if (q.st === 'come' && q.n - now > 5.6) q.off = thin && !q.main;
        if (q.st === 'come' && !q.off && t > q.at + Math.min(.27, unit * .52)) { q.st = 'miss'; q.t = 0; run = 0; good = 0; Snd.poyon(.3); if (++bad >= 5) { thin = 1; bad = 0; } }
        if (q.st === 'miss') q.t += d;
      }
      N = N.filter((q) => q.st !== 'hit' && q.t < 1.6);
      if (!big && now > last - 3) { big = { n: 0, j: spr(), t: 0 }; Snd.pyuu && Snd.pyuu(.6); }
      if (party <= 0 && F.every((q) => q.pile >= TALL)) { for (const f of F) { f.pile = 0; f.want = 0; boom(f.x, 330, 12); } for (const l of LT) l.on = 0; Snd.pyon(1); }
    }
    if (big) { big.t += d; big.j.step(d); if (FIN() && !big.pop) { big.pop = 1; boom(D.x, D.y - 180, 40); boom(D.x + 60, D.y - 260, 26); Snd.pachi(1); Snd.don(1); } }
    for (const z of fly) { z.t += d; if (z.t >= .72 && !z.done) { z.done = 1; if (!z.over) land(z); } } fly = fly.filter((z) => !z.done);
    if (FIN() && Kit.finT < 3.5 && Math.random() < d * 3) boom(R(250, 1290), R(180, 400), 18);
  };

  // ---- 絵 ----
  const lantern = (l) => {
    const z = l.on ? 1.16 + Math.abs(l.w.x) * .5 : 1;
    if (l.on) { const q = g.createRadialGradient(l.x, l.y, 20, l.x, l.y, 190); q.addColorStop(0, 'rgba(255,236,150,.95)'); q.addColorStop(.45, 'rgba(255,214,110,.45)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(l.x - 190, l.y - 190, 380, 380); }
    g.save(); g.translate(l.x, l.y - 72); g.rotate(l.w.x * .3); g.scale(z, z); g.beginPath(); g.roundRect(-71, -6, 142, 146, 62); g.clip(); g.drawImage(IM.stage, l.x - 72, l.y - 78, 144, 152, -72, -6, 144, 152); g.restore();
  };
  const top = (f, k) => f.y - f.h * .93 - k * 62;
  const draw = (T) => {
    const fin = FIN(), beat = fin ? T / .5 : now, fr = beat - Math.floor(beat), dip = Math.exp(-fr * 7), way = Math.floor(beat) % 2 ? 1 : -1, sway = way * Math.cos(Math.PI * Math.min(1, fr * 1.4)) * -1;
    g.drawImage(IM.stage, 0, 0, 1536, 1024); LT.forEach(lantern);
    const happy = fin || party > 0;
    // うしろの仲間。拍ごとに、右、左とゆれる
    for (const f of F) {
      const up = (happy ? hump(fr) * 70 : 0), rot = sway * .055 + f.wob.x * .05; shade(f.x, f.y, f.h * .32, .28);
      put(f.n + (happy || Math.floor(beat) % 2 ? '-2' : '-1'), f.x, f.y - up, f.h, { sq: dip * .055 - f.j.x * .05, r: rot });
      for (let k = 0; k < f.pile; k++) { const h = f.y - top(f, k), a = rot * (1 + k * .5); put('w-chick', f.x + Math.sin(a) * h, top(f, k) - up * (1 + k * .12) + dip * (k + 1) * 5, 92, { r: a * 1.3 }); }
    }
    // はねてくる列。着く所に影
    if (!fin) for (let i = N.length; i--;) {
      const q = N[i]; if (q.off || q.st === 'hit') continue; const r = q.n - now; if (r > 6.4) continue;
      if (q.st === 'miss') { const u = q.t, x = D.x - 60 - u * 330, y = u < .3 ? mix(D.y, GO + 40, u / .3) - hump(u / .3) * 60 : GO + 40 - Math.abs(Math.sin((u - .3) * 9)) * 40; put('w-chick', x, y, ZH, { fx: 1, r: u < .3 ? -u * 2 : 0 }); continue; }
      const [x, y, f] = place(r), sq = f <= 0 ? .16 * (1 - cl((1 - (r - Math.ceil(r) + 1)) / .22)) : -.07 * hump(f); if (r > 1 || f <= 0) shade(x, GO + 2, 46 - hump(f) * 14, .28); put('w-chick', x, y, ZH, { sq });
    }
    // たいこ。次に来るものが近いほど、面が光る
    const near = !fin && N.find((q) => q.st === 'come' && !q.off), glow = near ? cl(1.15 - (near.n - now)) : big && now > last - .3 && !fin ? .6 + .4 * Math.sin(T * 18) : 0;
    const wt = Math.max(0, drum.j.x), press = drum.hit < .13 || (fin && fr < .3); shade(D.x, D.foot, 190, .32); put('tanuki-' + (press ? 2 : 1), D.x, D.foot, D.h, { sq: dip * .02 - drum.j.x * .05 + wt * 0 });
    if (glow > 0) { g.save(); g.globalAlpha = glow * .85; g.lineWidth = 15; g.strokeStyle = '#ffe14d'; g.beginPath(); g.ellipse(D.x - 8, D.y - 4, 134 + (1 - glow) * 60, 42 + (1 - glow) * 20, 0, 0, TAU); g.stroke(); g.restore(); }
    for (const r of rings) { const u = r.t / .5, w = 130 + u * (r.big ? 420 : 210); g.globalAlpha = 1 - u; g.lineWidth = (r.big ? 24 : 12) * (1 - u) + 2; g.strokeStyle = r.c; g.beginPath(); g.ellipse(D.x, D.y - 4, w, w * .42, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (!fin) for (const q of N) { const r = q.n - now; if (q.st !== 'come' || q.off || r >= 1 || r < -.6) continue; const [x, y] = place(r); put('w-chick', x, y, ZH, {}); }
    if (big && !fin) { const a = cl(1 - (last - now) / 3), s = 150 + Math.min(big.n, 26) * 13 + Math.max(0, big.j.x) * 60, i = IM.kaki, y = mix(-200, D.y - 4, a * a); g.save(); g.translate(D.x, y); g.rotate(Math.sin(T * 30) * Math.min(.06, Math.abs(big.j.x) * .2)); g.scale(1 + big.j.x * .12, 1 - big.j.x * .12); g.drawImage(i, -s / 2, -s * i.height / i.width * .94, s, s * i.height / i.width); g.restore(); }
    for (const z of fly) { const u = z.t / .72, e = z.over ? [z.f.x + z.side * 260, 1100] : [z.f.x, top(z.f, z.k)], x = mix(z.x, e[0], ss(u) * .5 + u * .5), y = mix(z.y, e[1], u) - hump(u) * 330; g.save(); g.translate(x, y - 50); g.rotate(u * TAU * z.spin); put('w-chick', 0, 50, mix(ZH, 92, u) * (1 + hump(u) * .35)); g.restore(); }
    // はじめの5回と、合わない時は、手の絵がひよこと同じ拍でたたいて見せる
    const paw = UI.art('paw'), show = !fin && Kit.mode === 'play' && paw.width && (big ? now > last - .5 && big.n < 3 : near && (hits < 5 || thin || bad >= 3)), r = big ? 1 - fr : near ? near.n - now : 9;
    if (show && r < 1.4) { const k = cl(1 - Math.abs(r) / .45), w = 176; g.save(); g.translate(D.x + 150, D.y - 20 - (1 - k) * 105); g.rotate(.32 + k * .1); g.drawImage(paw, -w / 2, -w * .62, w, w * paw.height / paw.width); g.restore(); }
  };
  return { load: ['stage', 'tanuki-1', 'tanuki-2', 'w-chick', 'kaki', ...F.flatMap((f) => [f.n + '-1', f.n + '-2'])], bg: 'stage', chart, tap, step, draw, reset() { N = []; bt = []; for (const f of F) { f.pile = 0; f.want = 0; } }, beat() { }, busy: () => false,
    get N() { return N; }, get now() { return now; }, get thin() { return thin; }, get hits() { return hits; }, get big() { return big; }, get last() { return last; }, F };
};
