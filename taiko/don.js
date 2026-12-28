'use strict';
// たいこの遊び。曲は止まらない。たたく所は曲のリズムそのもの(童謡は主旋律の音、自分の音源は音の強い拍。端末の中だけで計算する)
//  左から来るひよこ=左でたたく / 右から=右でたたく / 両方から同時=両手でドン! / 小さい2羽=速くタタ / 風船=おさえたままふくらませる / 終わりの柿=好きなだけたたく
//  ひよこが4羽集まると仲間が1匹登場し、その楽器が曲に加わる
const Don = () => {
  const { R, cl, TAU, spr, fx, put, shade, IM, g, COL, pick, mix, ss } = Kit, B = Snd.Band, FIN = () => Kit.mode === 'fin', hump = (u) => Math.sin(Math.PI * cl(u));
  const D = { x: 768, y: 737, foot: 1005, h: 600, e: 66 }, STEP = 185, GO = 930, TALL = 4, ZH = 132, PASS = 1 / 3, ORDER = ['frog', 'bear', 'rabbit', 'fox'], PART = { frog: 'perc', bear: 'bass', rabbit: 'comp', fox: 'har' };
  const F = [['frog', 415, 262], ['rabbit', 160, 258], ['bear', 1121, 256], ['fox', 1376, 262]].map(([n, x, h]) => ({ n, x, y: 735, h, j: spr(), wob: spr(0, 90, 6), up: spr(0, 120, 11), pile: 0, want: 0, on: 0 })), by = (n) => F.find((f) => f.n === n);
  const LT = [[261, 146], [457, 167], [659, 174], [872, 174], [1074, 167], [1279, 147]].map(([x, y]) => ({ x, y, on: 0, w: spr() }));
  const drum = { hit: 9, side: 0, j: spr(0, 260, 13) };
  let N = [], bt = [], unit = .5, now = -9, fly = [], rings = [], good = 0, bad = 0, thin = 0, help = 0, party = 0, last = 0, big = null, hits = 0, turn = 0, tape = 0, beatN = 0, one = 0, seen = {}, later = [];
  const after = (s, f) => later.push([s, f]), width = () => Math.min(.27, unit * .52);

  // ---- たたく所を決める ----
  // 自分の音源: 8歩ごとに、音の強い所といちばん合う型を選ぶ。同じ型を2回くり返して、覚えやすくする
  const PAT = ['11101110', '11101111', '10101110', '11101010', '11111110', '10111011'].map((s) => [...s].map(Number));
  const strong = (buf, from) => {
    const x = buf.getChannelData(0), sr = buf.sampleRate, w = Math.round(sr * .045), amp = (t) => { const a = Math.max(0, Math.round((t + from) * sr)); let s = 0; for (let i = a; i < a + w && i < x.length; i += 4) s += Math.abs(x[i]); return s; };
    return bt.map((t) => Math.max(0, amp(t) - amp(t - .06)) + amp(t) * .15);
  };
  const byPower = (P) => {
    const on = bt.map(() => 0);
    for (let a = one; a < bt.length; a += 16) {
      let best = -1e9, p = PAT[0]; const s = P.slice(a, a + 16), m = s.reduce((q, v) => q + v, 0) / (s.length || 1) || 1;
      for (const c of PAT) { let v = 0; s.forEach((q, i) => { v += (c[i % 8] ? 1 : -1) * (q / m - .82); }); if (v > best) { best = v; p = c; } }
      for (let i = 0; i < 16 && a + i < bt.length; i++) on[a + i] = p[i % 8];
    }
    return on;
  };
  const chart = ({ beats, u, one: o, buf, from, ev }) => {
    reset(); bt = beats; unit = u; one = o; tape = !!buf;
    const mel = buf ? null : ev.filter((e) => e.mel !== undefined), at = (t) => mel && mel.find((e) => Math.abs(e.t - t) < .05), half = (n) => (bt[n] + bt[n + 1]) / 2;
    const on = buf ? byPower(strong(buf, from)) : bt.map((t) => at(t) ? 1 : 0);
    last = bt.length - 8; const first = Math.max(3, one), P = (n) => Math.floor((n - one) / 8), add = (n, kind, side, t, more) => { const e = at(t), q = { n, at: t, kind, side, st: 'come', t: 0, m: e && e.n, main: 1, ...more }; N.push(q); return q; };
    // 8歩を1つのまとまりとして、4つめ、9つめ…の前半を風船にする
    const hold = (n) => { const p = P(n); return p % 5 === 3 && n + 8 < last; };
    let side = -1, run = 0, k = 0;
    for (let n = first; n < last - 1; n++) {
      const p = P(n), i = (n - one) % 8;
      if (hold(n) && i < 4) { if (!i) add(n, 'hold', 0, bt[n], { len: 3, g: 0, down: 0, end: bt[n + 3] }); k = 0; continue; }
      if (!on[n]) { k = 0; continue; }
      if (!k || (!i && k >= 5)) { side = -side; run++; k = 0; } else if (p >= 4 && run % 2) side = -side;   // はじめは片側ずつ。あとから、左右をかわりばんこに
      const end = !on[n + 1] || n + 1 >= last - 1, both = p % 2 === 1 && i >= 4 && !on.slice(n + 1, n + 8 - i).some(Boolean);   // 2まとまりごとに、両手でしめる
      const q = add(n, both ? 'both' : 'one', side, bt[n], { main: (n - one) % 2 === 0 || both });
      if (p >= 2 && !both && !end && k === 1 && (tape ? run % 2 === 0 : at(half(n)))) q.pair = add(n + .5, 'one', side, half(n), { main: 0, small: q });
      k++;
    }
  };
  const reset = () => { N = []; bt = []; now = -9; fly = []; rings = []; later = []; good = bad = thin = help = party = hits = turn = beatN = 0; big = null; seen = {}; drum.hit = 9; for (const f of F) { f.pile = f.want = f.on = f.up.to = f.up.x = f.up.v = 0; } for (const l of LT) l.on = 0; };

  // 今が何歩目か(小数)
  const count = (t) => { if (t < bt[0]) return (t - bt[0]) / unit; let i = Math.max(0, Math.floor(now)); while (i > 0 && bt[i] > t) i--; while (i + 1 < bt.length && bt[i + 1] <= t) i++; const w = (bt[i + 1] ?? bt[i] + unit) - bt[i]; return i + (t - bt[i]) / w; };
  // あと r 歩の時の場所。s は左(1)か右(-1)から来る向き。拍ちょうどで着地し、少しつぶれてから、次へはねる
  const place = (r, s) => {
    const X = (k) => D.x - s * (k ? 165 + k * STEP : D.e); if (r <= 0) return [X(0), D.y - 6, 0];
    const i = Math.ceil(r) - 1, f = cl((1 - (r - i) - .22) / .78); return [mix(X(i + 1), X(i), f), mix(GO, i ? GO : D.y - 6, f) - hump(f) * (i ? 115 : 170), f];
  };
  const sides = (q) => q.kind === 'both' ? [1, -1] : [q.side];

  // ---- たたいた時 ----
  const lamp = () => { const l = LT.find((q) => !q.on); if (l) { l.on = 1; l.w.hit(8); fx(l.x, l.y, 5, 'star'); } };
  const boom = (x, y, n) => { const c = pick(COL); for (let i = 0; i < n; i++) { const a = i / n * TAU, v = R(260, 480); Kit.P.push({ k: i % 2 ? 'star' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, t: 0, l: R(.7, 1.1), r: R(10, 19), c: i % 3 ? c : '#fff8e8', q: R(0, 6) }); } };
  const join = (f) => { f.on = 1; f.up.to = 1; Snd.jaan(); Snd.pyon(1); boom(f.x, f.y - 200, 24); if (!tape) B.mute(PART[f.n], 0); };
  const land = (z) => { const f = z.f; f.j.hit(-7); f.wob.hit(z.s * 2.4); f.pile = Math.min(TALL, f.pile + 1); Snd.pyon(.3); if (f.pile >= TALL && !f.on) join(f); else if (F.every((q) => q.on && q.pile >= TALL) && !party) { party = 8 * unit; turn++; Snd.kamifubuki(.7); Snd.hakushu(.5); if (turn === 1) UI.say('すごい!'); } };
  // 1羽を、次に積む仲間の所へとばす
  const toss = (x, y, s, z = {}) => {
    const w = F.filter((f) => f.want < TALL), f = !w.length ? null : w.some((q) => !q.on) ? w.filter((q) => !q.on).sort((a, b) => ORDER.indexOf(a.n) - ORDER.indexOf(b.n))[0] : w.sort((a, b) => a.want - b.want)[0], k = f ? f.want++ : 0;
    fly.push({ t: 0, x, y, f, k, s, spin: Math.round(R(1, 2.4)), ...z });
  };
  const note = (q, t, v = .75) => { if (!q.m) return; const w = q.at - t, m = q.m + 12; if (w > .02) after(w, () => Snd.note('xylo', m, .4, v)); else Snd.note('xylo', m, .4, v); };
  const score = (q, t, fine) => {
    const p = place(q.n - now, q.side || 1); q.st = 'hit'; hits++; good++; bad = 0; seen[q.kind] = (seen[q.kind] || 0) + 1; note(q, t);
    if (q.kind === 'both') { Snd.don(1); Snd.hit('crash', .55); Snd.hit('taiL', 1); rings.push({ t: 0, c: '#fff3b0', s: 0, big: 2 }); boom(D.x - 90, D.y - 60, 18); boom(D.x + 90, D.y - 60, 18); drum.j.hit(-5); for (const s of [1, -1]) toss(D.x - s * D.e, D.y, s); lamp(); }
    else { rings.push({ t: 0, c: q.side > 0 ? '#ff8a5c' : '#5cc8ff', s: q.side, big: fine }); boom(p[0], D.y - 40, fine ? 14 : 7); if (fine) Snd.shan(.8); toss(p[0], p[1], q.side, { small: !!q.small }); if (hits % 5 === 0) lamp(); }
    if (good >= 6) { thin = help = 0; good = 0; }
  };
  // 左は低い音、右は高い音
  const sound = (s, v = 1) => { if (s > 0) { Snd.pon(v); Snd.don(.6 * v); } else { Snd.pon(v, 1); Snd.kat(.7 * v); } };
  const tap = (id, x) => {
    const t = B.heard, s = x < D.x ? 1 : -1, w = width(); drum.hit = 0; drum.side = s; drum.j.hit(-6);
    if (big && now >= last - .3) { big.n++; big.j.hit(5); rings.push({ t: 0, c: '#fcd23f', s: 0, big: 1 }); Snd.don(.9); sound(s, .8); fx(D.x + R(-120, 120), D.y - 140, 5, 'star'); return; }
    const h = N.find((q) => q.kind === 'hold' && q.st === 'come' && t > q.at - w && t < q.end); if (h) { h.down = 1; h.id = id; h.g += .3; h.n0 = 1; Snd.pon(.8); Snd.fuwa(.8); return; }
    const can = N.filter((z) => z.st === 'come' && z.kind !== 'hold' && !z.off && Math.abs(z.at - t) <= w).sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t)), q = can.find((z) => help || z.kind === 'both' || z.side === s);
    sound(s, q ? 1 : .7); if (!q) { rings.push({ t: 0, c: 'rgba(255,248,232,.8)', s }); return; }
    score(q, t, Math.abs(q.at - t) < .11);
  };
  const up = (id) => { for (const q of N) if (q.kind === 'hold' && q.down && q.id === id) q.down = 0; };

  // 1歩ごと。自分の音源では、加わった仲間が自分の楽器を重ねる(童謡は、曲の中の楽器の音を出す)
  const onBeat = (n) => {
    const i = ((n - one) % 4 + 4) % 4; if (!tape || FIN()) return;
    if (by('frog').on) { Snd.hit('mar', .5); after(unit / 2, () => Snd.hit('mar', .7)); } if (by('bear').on && !(i % 2)) Snd.hit('kick', .5); if (by('rabbit').on && i % 2) Snd.hit('clap', .5); if (by('fox').on && i === 3) after(unit / 2, () => Snd.hit('cow', .28));
  };
  const step = (d, on) => {
    const t = B.heard; if (on && bt.length) { now = count(t); while (beatN < bt.length && bt[beatN] <= t) onBeat(beatN++); }
    for (const l of later) l[0] -= d; const due = later.filter((l) => l[0] <= 0); later = later.filter((l) => l[0] > 0); for (const l of due) l[1]();
    drum.hit += d; drum.j.step(d); party = Math.max(0, party - d); for (const l of LT) l.w.step(d); for (const r of rings) r.t += d; rings = rings.filter((r) => r.t < .5);
    for (const f of F) { f.j.step(d); f.wob.step(d); f.up.step(d); }
    if (on) {
      for (const q of N) {
        if (q.kind === 'hold') {
          if (q.st === 'come' && t > q.at - .05) { if (q.down) q.g += d / unit; const k = Math.floor(now - q.n); if (q.n0 && k !== q.k && now < q.n + 3) { q.k = k; if (q.down) { Snd.fuwa(1); drum.j.hit(-4); fx(D.x, D.y - 200 - q.g * 60, 5, 'star'); } } }
          if (q.st === 'come' && t >= q.end) { q.st = 'go'; q.t = 0; q.win = q.g > 1.2; if (q.win) { hits++; good++; seen.hold = (seen.hold || 0) + 1; bad = 0; Snd.pii(1); Snd.jaan(); Snd.don(1); boom(D.x, D.y - 260, 34); lamp(); } else Snd.fuwa(.5); }
          if (q.st === 'go') q.t += d; continue;
        }
        // 合わない時は、1つおきに減らす。まだ遠くにいるものだけ消す
        if (q.st === 'come' && q.n - now > 4.4) q.off = thin && !q.main;
        if (q.st === 'come' && !q.off && t > q.at + width()) {
          // 小さい2羽は、1羽めが合えば、2羽めも勝手についていく
          if (q.small && q.small.st === 'hit') { q.st = 'hit'; toss(D.x - q.side * D.e, D.y, q.side, { small: 1 }); continue; }
          q.st = 'miss'; q.t = 0; good = 0; Snd.poyon(.3); if (++bad >= 3) help = 1; if (bad >= 5) { thin = 1; bad = 0; }
        }
        if (q.st === 'miss') q.t += d;
      }
      N = N.filter((q) => q.st !== 'hit' && q.t < 1.6 || q.pair && q.pair.st === 'come' && q.st === 'hit');
      if (!big && now > last - 3) big = { n: 0, j: spr(), t: 0 };
      if (party <= 0 && F.every((q) => q.on && q.pile >= TALL)) { for (const f of F) { f.pile = f.want = 0; boom(f.x, 330, 12); } for (const l of LT) l.on = 0; Snd.pyon(1); }
    }
    if (big) { big.t += d; big.j.step(d); if (FIN() && !big.pop) { big.pop = 1; boom(D.x, D.y - 180, 40); boom(D.x + 60, D.y - 260, 26); Snd.pachi(1); Snd.don(1); for (const f of F) if (!f.on) { f.on = 1; f.up.to = 1; } } }
    for (const z of fly) { z.t += d; if (z.t >= .72 && !z.done) { z.done = 1; if (z.f) land(z); } } fly = fly.filter((z) => !z.done);
    if (FIN() && Kit.finT < 3.5 && Math.random() < d * 3) boom(R(250, 1290), R(180, 400), 18);
  };

  // ---- 絵 ----
  const lantern = (l) => {
    const z = l.on ? 1.16 + Math.abs(l.w.x) * .5 : 1;
    if (l.on) { const q = g.createRadialGradient(l.x, l.y, 20, l.x, l.y, 190); q.addColorStop(0, 'rgba(255,236,150,.95)'); q.addColorStop(.45, 'rgba(255,214,110,.45)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(l.x - 190, l.y - 190, 380, 380); }
    g.save(); g.translate(l.x, l.y - 72); g.rotate(l.w.x * .3); g.scale(z, z); g.beginPath(); g.roundRect(-71, -6, 142, 146, 62); g.clip(); g.drawImage(IM.stage, l.x - 72, l.y - 78, 144, 152, -72, -6, 144, 152); g.restore();
  };
  const tall = (f) => f.h * .93 * cl(f.up.x, 0, 1.15), top = (f, k) => f.y - tall(f) - k * 62;
  const arc = (s, w, h) => { g.beginPath(); if (!s) g.ellipse(D.x, D.y - 4, w, h, 0, 0, TAU); else g.ellipse(D.x, D.y - 4, w, h, 0, s > 0 ? Math.PI * .5 : -Math.PI * .5, s > 0 ? Math.PI * 1.5 : Math.PI * .5); g.stroke(); };
  const pic = (n, x, y, w, o = {}) => { const i = IM[n], h = w * i.height / i.width; g.save(); g.translate(x, y); g.rotate(o.r || 0); g.scale(1 + (o.sq || 0), 1 - (o.sq || 0)); g.drawImage(i, -w / 2, -h, w, h); g.restore(); return h; };
  const draw = (T) => {
    const fin = FIN(), beat = fin ? T / .5 : now, fr = beat - Math.floor(beat), dip = Math.exp(-fr * 7), way = Math.floor(beat) % 2 ? 1 : -1, sway = -way * Math.cos(Math.PI * Math.min(1, fr * 1.4)), happy = fin || party > 0;
    g.drawImage(IM.stage, 0, 0, 1536, 1024); LT.forEach(lantern);
    // うしろの仲間。拍ごとに、右、左とゆれる
    for (const f of F) {
      const hop = happy ? hump(fr) * 70 : 0, rot = sway * .055 + f.wob.x * .05, z = cl(f.up.x, 0, 1.15); if (z > .02 || f.pile) shade(f.x, f.y, f.h * .32, .28);
      if (z > .02) { g.save(); g.beginPath(); g.rect(f.x - 300, 0, 600, f.y + 4); g.clip(); put(f.n + (happy || Math.floor(beat) % 2 ? '-2' : '-1'), f.x, f.y - hop + (1 - Math.min(1, z)) * f.h, f.h, { sq: dip * .055 - f.j.x * .05, r: rot }); g.restore(); }
      for (let k = 0; k < f.pile; k++) { const h = f.y - top(f, k), a = rot * (1 + k * .5); put('w-chick', f.x + Math.sin(a) * h, top(f, k) - hop * (1 + k * .12) + dip * (k + 1) * 5, 92, { r: a * 1.3 }); }
    }
    const hold = !fin && N.find((q) => q.kind === 'hold' && (q.st === 'go' ? q.t < 1.5 : q.n - now < 4)), near = !fin && N.find((q) => q.st === 'come' && !q.off && !(q.kind === 'hold' && q.down));
    const chick = (q, x, y, sq) => put('w-chick', x, y, q.small || q.pair ? 98 : q.kind === 'both' ? 152 : ZH, { sq });
    // はねてくる列。たいこに乗る前のもの
    if (!fin) for (let i = N.length; i--;) {
      const q = N[i]; if (q.off || q.st === 'hit' || q.kind === 'hold') continue; const r = q.n - now; if (r > 5.4) continue;
      if (q.st === 'miss') { for (const s of sides(q)) { const u = q.t, x = D.x + s * (60 + u * 330), y = u < .3 ? mix(D.y, GO + 50, u / .3) - hump(u / .3) * 60 : GO + 50 - Math.abs(Math.sin((u - .3) * 9)) * 40; q.pos = [x, y]; if (u > .3) put('w-chick', x, y, ZH); } continue; }
      for (const s of sides(q)) { const [x, y, f] = place(r, s), sq = f <= 0 ? .16 * (1 - cl((1 - (r - Math.ceil(r) + 1)) / .22)) : -.07 * hump(f); if (r > 1) { shade(x, GO + 2, 46 - hump(f) * 14, .28); chick(q, x, y, sq); } }
    }
    // たいこ。次に来る側の半分が光る
    const press = drum.hit < .13 || (fin && fr < .3) || (hold && hold.down); shade(D.x, D.foot - 4, 205, .32); put('tanuki-' + (press ? 2 : 1), D.x, D.foot, D.h, { sq: dip * .02 - drum.j.x * .05, r: (drum.hit < .18 ? -drum.side * .035 : 0) + sway * .012 });
    if (near) { const k = cl(1.15 - (near.n - now)), s = near.kind === 'one' ? near.side : 0; if (k > 0) { g.globalAlpha = k * .9; g.lineWidth = 17; g.strokeStyle = s > 0 ? '#ff7a45' : s < 0 ? '#39b6ff' : '#ffe14d'; arc(s, 150 + (1 - k) * 60, 48 + (1 - k) * 20); g.globalAlpha = 1; } }
    for (const r of rings) { const u = r.t / .5, w = 140 + u * (r.big ? 330 + r.big * 90 : 210); g.globalAlpha = 1 - u; g.lineWidth = (r.big ? 24 : 12) * (1 - u) + 2; g.strokeStyle = r.c; arc(r.s, w, w * .42); g.globalAlpha = 1; }
    if (!fin) for (const q of N) { const r = q.n - now; if (q.kind === 'hold' || q.st !== 'come' || q.off || r > 1 || r < -.6) continue; for (const s of sides(q)) { const [x, y] = place(r, s); chick(q, x, y, 0); } }
    // 風船: 上からおりて、たいこに乗る。おさえている間ふくらみ、いっぱいになると空へとぶ
    if (hold) { const r = hold.n - now, w = 120 + Math.min(3.4, hold.g) * 95, go = hold.st === 'go'; if (!go) pic('z-balloon', D.x, mix(D.y + 6, -60, cl(r / 3)), w * (1 + (hold.down ? Math.sin(T * 34) * .012 : 0)), { r: Math.sin(T * 3) * .05 * cl(r), sq: hold.down ? dip * .05 : 0 }); else { const u = hold.t / 1.5; pic('z-balloon', D.x + Math.sin(u * 9) * 60 * u, D.y - u * u * 1500 - u * 120, w, { r: Math.sin(u * 9) * .15 }); } }
    if (big && !fin) { const a = cl(1 - (last - now) / 3); pic('kaki', D.x, mix(-60, D.y + 6, a * a), 160 + Math.min(big.n, 26) * 13 + Math.max(0, big.j.x) * 60, { r: Math.sin(T * 30) * Math.min(.06, Math.abs(big.j.x) * .2), sq: big.j.x * .12 }); }
    for (const z of fly) { const u = z.t / .72, e = z.f ? [z.f.x, top(z.f, z.k)] : [D.x - z.s * 900, 300], x = mix(z.x, e[0], ss(u) * .5 + u * .5), y = mix(z.y, e[1], u) - hump(u) * 330; g.save(); g.translate(x, y - 50); g.rotate(-z.s * u * TAU * z.spin); put('w-chick', 0, 50, mix(z.small ? 98 : ZH, 92, u) * (1 + hump(u) * .35)); g.restore(); }
    // それぞれの、はじめの数回と、合わない時は、手の絵が同じ拍でたたいて見せる
    const paw = UI.art('paw'); if (fin || Kit.mode !== 'play' || !paw.width) return;
    const hand = (s, k) => { const w = 170; g.save(); g.translate(D.x - s * 92, D.y - 24 - (1 - k) * 105); g.scale(-s || 1, 1); g.rotate(.3 + k * .1); g.drawImage(paw, -w * .3, -w * .62, w, w * paw.height / paw.width); g.restore(); };
    if (big) { if (now > last - .5 && big.n < 3) hand(way, cl(1 - fr * 2)); return; }
    if (hold && hold.st === 'come' && now > hold.n - 1.2 && !(seen.hold > 1)) { hand(-1, cl(1 - (hold.n - now) / .45)); return; }
    if (near && near.kind !== 'hold' && ((seen[near.kind] || 0) < (near.kind === 'both' ? 2 : 8) || thin || help)) { const r = near.n - now, k = cl(1 - Math.abs(r) / .45); if (r < 1.2) for (const s of sides(near)) hand(s, k); }
  };
  return { load: ['stage', 'tanuki-1', 'tanuki-2', 'w-chick', 'kaki', 'z-balloon', ...F.flatMap((f) => [f.n + '-1', f.n + '-2'])], QUIET: { perc: 1, bass: 1, comp: 1, har: 1 }, chart, reset, tap, up, step, draw,
    get N() { return N; }, get now() { return now; }, get thin() { return thin; }, get hits() { return hits; }, get big() { return big; }, get last() { return last; }, get turn() { return turn; }, get seen() { return seen; }, get unit() { return unit; }, F };
};
