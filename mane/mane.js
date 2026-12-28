'use strict';
// けんばん: たぬきが鍵盤の上に立つ。その鍵盤を押すと、たぬきは次の鍵盤へ跳び、曲が1音進む。押すまで曲は待つ。決まりはこれだけ
// 跳んでいる時間は音の長さと同じなので、着いた時に押すと、曲のリズムになる。右へ行くほど高い音なのは、本物のピアノと同じ
// 自分の音源の曲は、1回押すと4拍ぶん流れる。次に押すまで、そこで待つ
(async () => {
  const { cl, spr, g, IM, put, shade, fx, R, TAU } = Kit, B = Snd.Band;
  const WHITE = [60, 62, 64, 65, 67, 69, 71, 72], COLOR = ['#f58a7c', '#fbb268', '#f7a8c4', '#a8d977', '#8fd0f2', '#c3a3e6'];

  // ---- 曲。n=鍵盤の数(ドから) ----
  const SETS = [{ song: 'mary', pic: 'lamb', n: 5 }, { song: 'kakko', pic: 'cuckoo', n: 5 }, { song: 'kaeru', pic: 'frogs', n: 6 }, { song: 'kira', pic: 'star', n: 6 }];
  const mine = (await MySongs.load()).map((m) => ({ my: m, pic: m.pic, name: m.name, n: 3 }));
  const L = [...SETS.slice(0, 1).map((q) => ({ ...q, name: Snd.SONGS[q.song].n })), ...mine, ...SETS.slice(1).map((q) => ({ ...q, name: Snd.SONGS[q.song].n }))];
  const BG = ['#ffe3a3', '#cdeac0', '#bfe3f5', '#fbd0dc', '#dccdf0', '#ffd2b0'], COLS = cl(Math.ceil(L.length / 2), 2, 5);

  // ---- 楽団。曲が進むと1匹ずつ入り、受け持ちの音(p)が伴奏に加わる ----
  const F = [['frog', 1300, 1, ['drum', 'perc']], ['rabbit', 480, -1, ['comp']], ['bear', 1060, 1, ['bass']], ['fox', 236, -1, ['har']]].map(([n, x, s, p]) => ({ n, x, s, p, on: 0, k: 0, hit: 9, j: spr() }));

  // ---- いまのようす ----
  // st: play=遊んでいる party=みんなで弾く off=何もしない
  let Q = null, st = 'off', turnNo = 0, keys = [], notes = [], ev = [], at = 0, idle = 0, done = 0, last = -1, lastTap = -9;
  // たぬき。a から b の鍵盤へ、d 秒で跳ぶ(u は経った秒)
  const tan = { a: 0, b: 0, u: 9, d: .5, j: spr() }, landed = () => tan.u >= tan.d, hop = (k, d) => { tan.a = tan.b; tan.b = k; tan.u = 0; tan.d = d; };
  const keyOf = (m) => WHITE.indexOf(m), cheer = (f) => { f.hit = 0; f.j.hit(3); };
  const join = (n) => { F.forEach((f, i) => { if (i < n && !f.on) { f.on = 1; Snd.pyon(.6); fx(f.x, 380, 10); } }); };
  const layKeys = (n) => { const gap = 12, w = Math.min(330, Math.floor((1400 - gap * (n - 1)) / n)); keys = Array.from({ length: n }, (_, k) => ({ x: 768 + (k - (n - 1) / 2) * (w + gap), w, p: spr(0, 260, 17), lit: 0, c: COLOR[n === 3 ? k * 2 : k] })); };
  const sink = (k) => { keys[k].p.hit(17); keys[k].lit = .22; };

  // ---- 童謡: 1回押すと1音 ----
  const tune = () => {
    const c = B.build(Q.song, { style: 'u1', rep: 1, end: 0, intro: false, key: 0, round: 0, speed: .86 });
    ev = c.ev.filter((e) => e.p !== 'lead'); const cut = Q.song === 'kira' ? c.bar * 4 : c.body;
    const M = c.ev.filter((e) => e.mel !== undefined && e.t < cut - .01); notes = M.map((e, i) => ({ t: e.t, m: e.n, k: keyOf(e.n), d: (M[i + 1] ? M[i + 1].t : cut) - e.t, sound: e.l }));
  };
  const playNote = () => {
    const q = notes[at], on = F.filter((f) => f.on), P = on.flatMap((f) => f.p); Snd.note('piano', q.m, Math.max(.45, q.sound), 1);
    B.burst(ev.filter((e) => e.t >= q.t - .01 && e.t < q.t + q.d - .01 && P.includes(e.p)), q.t, .8); on.forEach(cheer);
    at++; join(Math.floor(at / notes.length * 5)); if (at < notes.length) hop(notes[at].k, cl(q.d, .24, 1.1)); else { done = 1; hop(tan.b, .5); }
  };
  const party = () => { st = 'party'; join(4); UI.say('みんなで えんそうだ!'); B.play(Q.song, { style: 'u1', rep: 1, end: 1, wait: .7, key: 0, ...(Q.song === 'kira' ? { cut: [0, 4] } : {}) }); };

  // ---- 自分の音源: 1回押すと、次の区切りまで流れる ----
  // bt=拍の時刻 cue=次に押す拍の番号 seg=区切りの拍数 pos()=曲の中の今の時刻 hold=待っている first=まだ1回も押していない
  // leg: wait=次の鍵盤に着いて、押すのを待つ run=押したあと、流れている end=最後まで流すだけ
  let buf = null, plan = null, bt = [], unit = .5, cue = 0, seg = 4, from = 0, hold = 1, leg = 'wait', good = 0, late = 0, order = 1, beatN = 0, total = 0, first = 1;
  const pos = () => hold ? from : from + Math.max(0, B.time), tapeOn = (t) => { from = t; hold = 0; B.tape(buf, { from: plan.from + t, len: plan.len - t, vol: plan.vol, wait: 0 }); };
  const tapeInit = (p) => {
    plan = p; let k = 1; while (p.pulse * k < .4) k *= 2;
    bt = p.beats.filter((_, j) => j >= p.one % k && (j - p.one % k) % k === 0); unit = p.pulse * k; cue = Math.ceil(p.one / k); seg = 4; hold = 1; leg = 'wait'; good = late = total = 0; beatN = 0; order = 1; from = 0; at = 0; first = 1;
  };
  const nextKey = () => { let k = tan.b + order; if (k < 0 || k >= keys.length) { order = -order; k = tan.b + order; } return k; };
  // 押した。待っている時はすぐ流し、流れている時(次の区切りの少し前)は、そのまま続ける
  const tapeHit = () => {
    const on = F.filter((f) => f.on); Snd.pon(1.1); on.forEach((f) => { cheer(f); Snd.hit({ frog: 'mar', rabbit: 'clap', bear: 'taiL', fox: 'clav' }[f.n], .5); }); total++; join(Math.floor(total / 4));
    if (hold) { if (!first && late++ >= 1) { seg = 4; good = 0; } tapeOn(first ? 0 : bt[cue]); } else { late = 0; if (++good >= 6 && seg === 4) { seg = 2; good = 0; } }
    if (first) { first = 0; if (cue < 2) cue += seg; } else cue += seg; leg = 'run';
  };
  const stepTape = () => {
    if (first) return; const t = pos(); if (B.cur && !hold) B.tick();
    while (beatN < bt.length && bt[beatN] <= t) { beatN++; tan.j.hit(2.2); for (const f of F) if (f.on) f.j.hit(1.6); }
    if (cue >= bt.length - 1) { if (!hold && (B.cur && B.cur.done || t >= plan.len - .05)) { st = 'off'; Kit.finish(); } leg = 'end'; return; }
    // 区切りの1拍前に、次の鍵盤へ着くように跳ぶ
    if (leg === 'run' && t >= bt[cue] - unit * 2) { leg = 'wait'; hop(nextKey(), unit * .9); }
    if (!hold && leg === 'wait' && t >= bt[cue]) { B.stop(.06); from = bt[cue]; hold = 1; }
  };

  // ---- 始める ----
  const start = (ix) => {
    const me = ++turnNo, live = () => me === turnNo && Kit.mode === 'play', my = L[ix].my; Q = L[ix]; B.stop(); B.bgm = false; st = 'off'; at = idle = done = 0; last = -1; lastTap = -9; for (const f of F) { f.on = 0; f.k = 0; } layKeys(Q.n); buf = null;
    if (!my) { tune(); tan.a = tan.b = notes[0].k; tan.u = 9; st = 'play'; sayHow(); return; }
    tan.a = tan.b = 0; tan.u = 9;
    (async () => { let b = null; try { b = await Snd.decode(await MySongs.file(my.id)); } catch (e) { /* 読めない */ } if (!live()) return; if (!b) { Kit.toSel(); return; } buf = b; tapeInit(MySongs.plan(my)); st = 'play'; sayHow(); })();
  };
  const sayHow = () => UI.say('ひかった ところを おしてね!');
  // 今押せるか。着く少し前から受けつける
  const open = () => st === 'play' && !done && tan.u > tan.d * .5 && (!Q.my || leg === 'wait'), tapped = () => Q.my ? total : at;

  // ---- 指 ----
  const down = (_, x, y, mode) => {
    if (mode !== 'play') { Snd.pon(.8); fx(x, y, 8); return; }
    if (y < 300) return; let k = 0; for (let i = 1; i < keys.length; i++) if (Math.abs(x - keys[i].x) < Math.abs(x - keys[k].x)) k = i;
    if (Kit.T - lastTap < .06 && k === last) return; lastTap = Kit.T; last = k; sink(k);
    if (k === tan.b && open()) { idle = 0; tan.u = Math.max(tan.u, tan.d); fx(keys[k].x, KY - 20, 8, 'star'); if (Q.my) tapeHit(); else playNote(); return; }
    // ほかの鍵盤も、押せばその音が鳴る。曲は進まない
    if (st === 'party') { Snd.pon(.6); return; } if (Q.my) Snd.pon(.4, 1); else if (k !== tan.b) { Snd.note('piano', WHITE[k], .3, .4); tan.j.hit(4); }
  };
  const step = (d) => {
    tan.u += d; tan.j.step(d); for (const k of keys) { k.p.step(d); k.lit = Math.max(0, k.lit - d); } for (const f of F) { f.k += (f.on - f.k) * Math.min(1, d * 7); f.hit += d; f.j.step(d); }
    if (Kit.mode === 'play' && st === 'play') { if (open()) idle += d; if (Q.my) stepTape(); else if (done) { done += d; if (done > 2) party(); } }
    else if (Kit.mode === 'play' && st === 'party') {
      // 弾いた曲を、たぬきが鍵盤の上でもう一度
      const q = B.tick(); for (const e of q.ev) { if (e.mel !== undefined) { const k = keyOf(e.n); if (k >= 0 && keys[k]) { hop(k, .16); sink(k); } } } for (const b of q.beat) { F.forEach(cheer); if (b % 2) fx(R(260, 1280), R(170, 330), 3); }
      if (B.cur && B.cur.done) { st = 'off'; Kit.finish(); }
    }
    if (Kit.mode === 'fin' && Kit.finT < 4 && Math.random() < d * 5) fx(R(260, 1280), R(200, 420), 5);
  };

  // ---- 絵 ----
  const KY = 700, KH = 296, FY = 520, cache = {};
  // 鍵盤: ボタンと同じ木の板を、鍵盤の大きさに伸ばして色をのせる(1回だけ描いて使い回す)
  const plate = (w, h, c, lit) => {
    const id = [w, h, c, lit].join(); if (cache[id]) return cache[id]; const im = UI.art(lit ? 'plate-gold' : 'plate'); if (!im.width) return null;
    const cv = Kit.cvs(w, h), q = cv.getContext('2d'), e = 60, m = im.width - e * 2, b = 48, X = [0, b, w - b], W = [b, w - b * 2, b], Y = [0, b, h - b], H = [b, h - b * 2, b], A = [0, e, e + m], Z = [e, m, e];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) q.drawImage(im, A[k], A[j], Z[k], Z[j], X[k], Y[j], W[k], H[j]);
    if (!lit) { q.globalCompositeOperation = 'multiply'; q.fillStyle = c; q.beginPath(); q.roundRect(26, 26, w - 52, h - 52, 26); q.fill(); }
    return cache[id] = cv;
  };
  const sunk = (k) => cl(k.p.x * 1.1, -.2, 1) * 26;
  const drawKey = (k, i, T) => {
    const now = open() && i === tan.b, x = k.x - k.w / 2, y = KY + sunk(k), side = plate(k.w, KH, '#8a5a34'), top = plate(k.w, KH - 28, k.c, now || k.lit > 0); if (!side || !top) return;
    if (now) { const o = 13 + Math.sin(T * 7) * 5; g.fillStyle = 'rgba(255,250,205,.95)'; g.beginPath(); g.roundRect(x - o, KY - o, k.w + o * 2, KH + 2 + o * 2, 56); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ff7a2e'; g.stroke(); }
    g.drawImage(side, x, KY + 16, k.w, KH - 12); g.drawImage(top, x, y);
  };
  const draw = (_, T) => {
    g.drawImage(IM.garden, 0, 0, 1536, 1024); const fin = Kit.mode === 'fin', all = fin || st === 'party', fy = fin ? 640 : FY;
    for (const f of F) { if (f.k < .02) continue; const x = f.x + (1 - f.k) * f.s * 500, y = fy - Math.sin(Math.PI * cl(f.k)) * 160 - Math.max(0, f.j.x) * 26 - (all ? Math.abs(Math.sin(T * 6 + f.x)) * 22 : 0); shade(x, fy, 74, .25); put(f.n + (f.hit < .16 || fin ? '-2' : '-1'), x, y, fin ? 300 : 252, { sq: f.j.x * .02 }); }
    if (fin) { shade(768, 650, 110, .3); put('cheer', 768, 650 - Math.abs(Math.sin(T * 6)) * 30, 360); return; }
    keys.forEach((k, i) => drawKey(k, i, T)); if (!keys.length) return;
    // たぬき。鍵盤の奥のふちに立ち、次の鍵盤へ弧をえがいて跳ぶ
    const u = cl(tan.u / tan.d), a = keys[tan.a] || keys[0], b = keys[tan.b] || a, x = a.x + (b.x - a.x) * u, far = Math.abs(tan.b - tan.a), y = KY + 34 + sunk(u < .5 ? a : b) - Math.sin(Math.PI * u) * (90 + far * 26) - Math.max(0, tan.j.x) * 14, w = Math.min(1, u * 3) ;
    if (u >= 1) shade(x, KY + 32, 78, .3); put('w-tanuki', x, y, 268, { sq: tan.j.x * .03 + (u >= 1 ? Math.max(0, .12 - (tan.u - tan.d)) * .9 : -.05 * w), r: (b.x - a.x) / 1400 * Math.sin(Math.PI * u) });
    // 手: はじめの3回と、しばらく押さない時に、押す所を見せる
    const im = UI.art('paw'); if (open() && landed() && im.width && (tapped() < 3 ? idle > .15 : idle > 2.6)) { const z = Math.max(0, Math.sin(T * 6)), pw = 150; g.save(); g.translate(b.x + 8, KY + 212 - (1 - z) * 58); g.rotate(-.12); g.drawImage(im, -pw / 2, -pw * .62, pw, pw * im.height / im.width); g.restore(); if (z > .9) sinkSoft(tan.b); }
  };
  const sinkSoft = (k) => { if (keys[k].p.x < .15) keys[k].p.hit(3); };

  // ---- 選ぶ画面 ----
  const init = () => {
    for (const n of ['paw', 'plate', 'plate-gold']) UI.art(n); for (const n of ['piano', 'shami', 'tuba', 'xylo', 'fue']) Snd.load('i-' + n);
    [...document.querySelectorAll('.card')].forEach((b, j) => { const q = L[j], t = document.createElement('span'); b.style.setProperty('--k', BG[j % BG.length]); t.textContent = q.name; b.append(t); b.setAttribute('aria-label', q.name); });
    MySongs.button(document.getElementById('sel'));
  };
  window.__m = { L, F, tan, get keys() { return keys; }, get st() { return st; }, get at() { return at; }, get notes() { return notes; }, get open() { return open(); }, get joined() { return F.filter((f) => f.on).length; }, get hold() { return hold; }, get total() { return total; }, get seg() { return seg; }, get pos() { return pos(); }, get cue() { return bt[cue]; }, get unit() { return unit; }, get len() { return plan && plan.len; } };
  Kit.run({ key: 'ponpoko-mane-1', free: 1, cover: 'garden', cols: COLS, cardW: [0, 0, 22, 19, 15.5, 13][COLS], stages: L.map((q) => ({ song: q.song })), thumb: (j) => UI.src('s-' + L[j].pic), load: ['garden', 'kaki', 'w-tanuki', 'cheer', ...F.flatMap((f) => [f.n + '-1', f.n + '-2'])], init, start, step, draw, down, leave: () => { turnNo++; st = 'off'; B.stop(); B.bgm = true; } });
})();
