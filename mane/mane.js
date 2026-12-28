'use strict';
// まねっこ けんばん: たぬきの短いお手本を聞いて、鍵盤でまねして返す。返した音がそのまま曲の続きになる。返すまで曲は待つ(童謡)。
// 自分の音源の曲は止められないので、4拍ずつ交代する。失敗の表示と点数はない。合わない時は、ゆっくり、短くして、もう一度聞かせる
(async () => {
  const { cl, spr, g, IM, put, shade, fx, pick, R, TAU, COL } = Kit, B = Snd.Band;

  // ---- 曲。1つのまとまり = お手本1回。数字は8分音符いくつ分、: のあとは和音、! はたぬきだけが弾くつなぎ ----
  // 1回目(a)は短く区切り、よく返せた時は2回目(b)で2つずつつなげる
  const SETS = [
    { song: 'kira', pic: 'star', keys: 1, t: 108, a: 'C2C2:C|G2G2:C|A2A2G4:F|F2F2:F|E2E2:C|D2D2C4:G', b: 'C2C2G2G2:C|A2A2G4:F|F2F2E2E2:F|D2D2C4:G' },
    { song: 'kaeru', pic: 'frogs', keys: 1, t: 100, a: 'C2D2:C|E2F2:C|E2D2C4:C|E2F2:C|G2A2:F|G2F2E4:C', b: 'C4C4:C|C4C4:C|CCDD:C|EEFF:G|E2D2C4:C' },
    { song: 'kakko', pic: 'cuckoo', keys: 2, two: [64, 67], t: 116, a: 'G2E4:C|G2E4:C|!D2C2D2C6:G|!D2D2E2F4D2:G|!E2E2F2G4E2:C|G2E4:C|G2E4:C|!F2E2D2C6:G', b: 'G2E4G2E4:C|!D2C2D2C6:G|!E2E2F2G4E2:C|G2E4G2E4:C|!F2E2D2C6:G' },
    { song: 'kira', pic: 'star', keys: 2, two: [60, 67], t: 108, a: 'C2C2:C|G2G2:C|!A2A2G4F2F2E2E2D2D2C4:F|G2G2:C|!F2F2E2E2D4:F|G2G2:C|!F2F2E2E2D4:F', b: 'C2C2G2G2:C|!A2A2G4F2F2E2E2D2D2C4:F' },
  ];
  const SC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, CH = { C: [0, 4, 7], F: [5, 9, 12], G: [7, 11, 14] };
  const phrases = (s) => s.split('|').map((q) => { const solo = q[0] === '!', [m, c] = q.replace('!', '').split(':'); return { solo, c, n: [...m.matchAll(/([A-G])(\d*)/g)].map((z) => ({ m: 60 + SC[z[1]], l: (+z[2] || 1) / 2 })) }; });
  // 4つの音のまとまりを、2つずつに分ける
  const halve = (P) => P.flatMap((p) => p.solo || p.n.length < 4 ? [p] : [{ ...p, n: p.n.slice(0, 2) }, { ...p, n: p.n.slice(2) }]);
  const mine = (await MySongs.load()).map((m) => ({ my: m, pic: m.pic, name: m.name, keys: 1 }));
  const L = [...SETS.slice(0, 2), ...mine, ...SETS.slice(2)].map((q) => ({ name: q.song && Snd.SONGS[q.song].n, ...q }));
  const COLS = cl(Math.ceil(L.length / 2), 2, 5);
  const BG = ['#ffe3a3', '#cdeac0', '#bfe3f5', '#fbd0dc', '#dccdf0', '#ffd2b0'];

  // ---- 楽団。うまく返せるたびに1匹ずつ入り、子供が弾く音にいっしょに音を重ねる ----
  const F = [['rabbit', 520, 1], ['bear', 1035, 1], ['fox', 262, -1], ['frog', 1290, 1]].map(([n, x, s]) => ({ n, x, s, on: 0, k: 0, hit: 9, j: spr() }));
  const joined = () => F.filter((f) => f.on).length;
  const band = (c, v = 1) => {
    const [r, e, s] = CH[c] || CH.C;
    for (const f of F) if (f.on) {
      f.hit = 0; f.j.hit(3);
      if (tape) { Snd.hit({ rabbit: 'clap', bear: 'taiL', fox: 'clav', frog: 'mar' }[f.n], .5 * v); continue; }
      if (f.n === 'rabbit') { Snd.note('shami', 60 + e, .4, .3 * v); Snd.note('shami', 60 + s, .4, .3 * v); }
      if (f.n === 'bear') Snd.note('tuba', 36 + r, .4, .5 * v);
      if (f.n === 'fox') Snd.note('fue', 84 + r % 12, .35, .22 * v);
      if (f.n === 'frog') Snd.hit('mar', 1.6 * v);
    }
  };

  // ---- いまのようす ----
  // st: call=お手本 turn=子供の番 good=返せた again=もう一度 party=みんなで弾く off=何もしない
  let Q = null, st = 'off', s = 0, tape = 0, turnNo = 0;
  let P = [], i = 0, ph = null, want = 0, slow = 1, tries = 0, played = 0, taps = [], idle = 0, asks = 0, firstTry = [], verse = 0, restFrom = 0, lastTap = -9, said = 0;
  const tan = { j: spr(), tilt: spr(), hop: 0, hit: 9 }, keys = [], paw = { k: 0, on: 0, y: 0 };
  let icons = [];   // お手本の形。x=時間の位置、l=長さ、k=鍵盤、st: 0=まだ 1=鳴った 2=子供が弾いた
  const beat = () => 60 / (Q.t || 104) * slow, set = (n) => { st = n; s = 0; };
  const keyOf = (m) => Q.keys === 1 ? 0 : m === Q.two[0] ? 0 : m === Q.two[1] ? 1 : -1;
  const mkIcons = (n) => { let x = 0; const o = n.map((z) => { const q = { x, l: z.l, k: Math.max(0, keyOf(z.m)), st: 0, p: spr() }; x += z.l; return q; }); o.len = x; return o; };

  // ---- 案内。聞く番と弾く番を、絵と文字と声で知らせる。声は、はじめの数回と、やり直しの時だけ ----
  const GUIDE = { call: ['t-ear', 'きいてね'], turn: ['paw', 'まねしてね'] }, sign = { k: '', p: spr(0, 210, 15) };
  let warm = 0, spoke = 0, begin = null;
  const guide = (k) => { if (sign.k === k) return; sign.k = k; sign.p.x = .55; sign.p.v = 0; sign.p.to = 1; if (k && (spoke < 6 || tries === 1)) { spoke++; UI.say(GUIDE[k][1] + '!'); } else if (k === 'turn' && tries === 2) UI.say('いっしょに やってみよう!'); };

  // ---- 童謡: 返すまで待つ ----
  const call = () => { ph = P[i]; const N = ph.n.length; want = ph.solo ? N : tries >= 3 ? Math.min(2, N) : N; slow = tries ? 1.25 : 1; played = 0; restFrom = 0; icons = ph.solo ? [] : mkIcons(ph.n.slice(0, want)); set('call'); guide(ph.solo ? '' : 'call'); s = ph.solo ? -.2 : warm || spoke < 6 || tries ? -1.05 : -.5; };
  const next = () => {
    tries = asks = 0;
    if (++i < P.length) { call(); return; }
    if (warm) { warm = 0; const f = begin; begin = null; f(); return; }
    if (!verse) { verse = 1; i = 0; const V = phrases(Q.b), r = firstTry.filter(Boolean).length / Math.max(1, firstTry.length); P = r >= .6 ? V : halve(V); call(); return; }
    // 最後に、みんなで1回通して弾く
    icons = []; paw.on = 0; guide(''); for (const f of F) f.on = 1; set('party'); UI.say('みんなで えんそうだ!'); B.play(Q.song, { style: 'toybox', rep: 1, end: 1, wait: .5, key: 0, ...(Q.song === 'kira' ? { cut: [0, 4] } : {}) });
  };
  const ask = () => { set('turn'); guide('turn'); taps = []; idle = 0; paw.on = 0; for (const q of icons) q.st = 0; for (const k of keys) k.p.hit(-5); Snd.chirin(.5); };
  // 返した音が、お手本と合うか。数、鍵盤、間(ま)のくらべ。間は、子供の速さに合わせてから見る
  const judge = () => {
    const n = ph.n.slice(0, want), extra = taps.length - want; if (extra < 0 || extra > (warm ? 2 : tries >= 2 ? 1 : 0)) return false;
    const t = taps.slice(0, want); if (Q.keys > 1 && t.some((q, j) => q.k !== keyOf(n[j].m))) return false;
    if (want < 2 || tries >= 2) return true;
    const a = [], b = []; for (let j = 1; j < want; j++) { a.push(t[j].t - t[j - 1].t); b.push(n[j - 1].l); }
    const k = a.reduce((x, y) => x + y) / b.reduce((x, y) => x + y), u = 60 / (Q.t || 104), tol = tries || Q.keys > 1 ? .75 : .55;
    return k > u * .45 && k < u * (tries ? 2.8 : 2.2) && a.every((x, j) => Math.abs(x / (k * b[j]) - 1) <= tol);
  };
  const join = () => {
    const f = F.find((q) => !q.on); tan.hop = 1; Snd.pyon(.8);
    if (f) { f.on = 1; f.k = 0; fx(f.x, 380, 12); Snd.kira(); } else { for (const q of F) q.j.hit(9); fx(R(300, 1236), 230, 18, 'star'); Snd.kamifubuki(.5); }
  };
  const stepWait = (d) => {
    s += d;
    if (st === 'call') {
      let at = 0; const n = ph.n, u = beat();
      for (let j = 0; j < want; j++) { const t = (restFrom && j < restFrom ? -9 : at); if (j >= restFrom) at += n[j].l * u; if (j === played && s >= t && j >= restFrom) { played++; Snd.note('piano', n[j].m, Math.max(.35, n[j].l * u), .8); tan.j.hit(6); tan.hit = 0; if (icons[j] && !restFrom) { icons[j].st = 1; icons[j].p.hit(6); } if (ph.solo || restFrom) band(ph.c, .7); } }
      if (s >= at) { if (ph.solo || restFrom) next(); else ask(); }
    } else if (st === 'turn') {
      if (!taps.length) { idle += d; if (idle > (warm || tries || i < 2 && !verse ? .25 : 2.4)) { paw.on = 1; paw.k = keyOf(ph.n[0].m); } if (idle > 8 && asks < 3) { asks++; call(); } return; }
      const since = Kit.T - taps[taps.length - 1].t, u = beat(), longest = Math.max(...ph.n.slice(0, want).map((q) => q.l));
      if (taps.length < want ? since < Math.max(1.5, longest * u * 2.4) : since < .5) return;
      if (judge()) { if (!warm) firstTry.push(!tries); icons.forEach((q) => { q.st = 2; q.p.hit(8); }); guide(''); if (warm) { tan.hop = 1; Snd.kira(); fx(768, 420, 14, 'star'); } else join(); set('good'); }
      else { if (!tries && !warm) firstTry.push(0); tries++; tan.tilt.to = .16; Snd.poyon(.5); guide(''); set('again'); }
    } else if (st === 'good') {
      if (s < .9) return;
      // 短くした時は、残りをたぬきが弾いてつなぐ
      if (want < ph.n.length) { restFrom = want; played = want; want = ph.n.length; set('call'); } else next();
    } else if (st === 'again') { if (s > 1) { tan.tilt.to = 0; call(); } }
    else if (st === 'party') {
      const q = B.tick(); for (const b of q.beat) { for (const f of F) { f.hit = 0; f.j.hit(2.4); } tan.j.hit(3); if (b % 2) fx(R(260, 1280), R(170, 330), 3); }
      for (const e of q.ev) if (e.mel !== undefined && keys.length) { const k = keys[e.mel % keys.length]; k.lit = .16; k.p.hit(5); }
      if (B.cur && B.cur.done) { set('off'); Kit.finish(); }
    }
  };

  // ---- 自分の音源: 4拍ずつ交代。童謡とちがい、曲の拍に合っているかを見る ----
  const PAT = [[0], [0, 2], [0, 1, 2], [0, 2, 3], [0, 1, 2, 3]], WIN = .27;
  let bt = [], unit = .5, base = 0, pat = [], lv = 0, up = 0, bad = 0, hits = 0, bn = 0;
  const tapeStart = (beats, p, first) => {
    let k = 1; while (p * k < .4) k *= 2;
    bt = beats.filter((_, j) => j >= first % k && (j - first % k) % k === 0); unit = p * k; base = Math.ceil(first / k) + 4; lv = up = bad = bn = 0; cycle();
  };
  const cycle = () => { pat = PAT[lv]; hits = 0; taps = []; icons = pat.map((b, j) => ({ x: b, l: (pat[j + 1] ?? 4) - b, k: 0, st: 0, p: spr() })); icons.len = 4; set('call'); guide('call'); };
  const judgeTape = () => {
    if (taps.length < pat.length || taps.length > pat.length + 1) return 0;
    const H = pat.map((b) => bt[base + 4 + b]), lag = cl(taps[0].t - H[0], -.2, unit * 1.1), near = (o) => H.every((h) => taps.some((q) => Math.abs(q.t - o - h) <= WIN));
    return near(0) ? 2 : near(lag) ? 1 : 0;
  };
  const stepTape = () => {
    B.tick(); const t = B.time; if (B.cur && B.cur.done) { set('off'); icons = []; guide(''); Kit.finish(); return; }
    while (bn < bt.length && bt[bn] <= t) { bn++; tan.j.hit(1.6); for (const f of F) if (f.on) { f.j.hit(2); f.hit = 0; } }
    if (base + 8 >= bt.length) { if (st !== 'off') { set('off'); icons = []; paw.on = 0; guide(''); B.level(1); } return; }
    if (st === 'call') {
      if (hits < pat.length && t >= bt[base + pat[hits]]) { icons[hits].st = 1; icons[hits].p.hit(6); tan.j.hit(6); tan.hit = 0; Snd.hit('taiH', 1); hits++; }
      if (t > bt[base] - unit * .5) B.level(.6);
      if (t >= bt[base + 4] - unit * .45) { set('turn'); guide('turn'); hits = 0; paw.on = bad >= 2 || base < 20 ? 1 : 0; paw.k = 0; for (const q of icons) q.st = 0; keys[0].p.hit(-5); B.level(.32); }
    } else if (st === 'turn') {
      // 2回続けて合わない時は、手がいっしょに弾いて見せる
      if ((bad >= 2 || base < 20) && hits < pat.length && t >= bt[base + 4 + pat[hits]]) { paw.on = 1; paw.y = 1; hits++; }
      if (t < bt[base + 7] + unit * .62) return;
      const r = judgeTape(); B.level(1); paw.on = 0;
      if (r) { bad = 0; icons.forEach((q) => { q.st = 2; q.p.hit(8); }); join(); if (r > 1) fx(768, 560, 16, 'star'); if (++up >= 2 && lv < PAT.length - 1) { lv++; up = 0; } }
      else { up = 0; if (++bad >= 3 && lv) { lv--; bad = 2; } }
      base += 8; const keep = icons, ok = r > 0; cycle(); if (ok) { icons = Object.assign(icons, { old: keep, ot: .5 }); }
    }
  };

  // ---- 始める ----
  const layKeys = (n) => { keys.length = 0; const w = n === 1 ? 760 : 500, gap = 20; for (let k = 0; k < n; k++) keys.push({ x: 768 + (k - (n - 1) / 2) * (w + gap), w, p: spr(0, 260, 17), lit: 0, on: 0, c: n === 1 ? '#ffd45a' : ['#8fd0f2', '#ffb3c6'][k], f: n === 1 ? 'k-tanuki' : ['k-bear', 'k-chick'][k], fs: n === 1 ? 1 : [1.16, .84][k] }); };
  const start = (ix) => {
    const me = ++turnNo, live = () => me === turnNo && Kit.mode === 'play', my = L[ix].my; Q = L[ix]; B.stop(); B.bgm = false; tape = 0; st = 'off'; icons = []; paw.on = 0; tan.tilt.to = 0; lastTap = -9;
    for (const f of F) { f.on = 0; f.k = 0; } layKeys(Q.keys);
    // まず、たぬきが「ぽん」、子供が「ぽん」。どの曲も、この練習が返せてから始まる
    const one = (...m) => ({ c: 'C', n: m.map((q) => ({ m: q, l: 1 })) });
    warm = 1; spoke = i = verse = tries = asks = 0; firstTry = []; sign.k = ''; sign.p.to = 0; P = Q.keys > 1 ? Q.two.map((m) => one(m)) : my ? [one(67), one(67, 67)] : [one(67)];
    if (!my) { begin = () => { P = phrases(Q.a); i = 0; call(); }; call(); return; }
    // 自分の音源は、練習の間に読みこんでおく
    const buf = (async () => Snd.decode(await MySongs.file(my.id)))().catch(() => null);
    begin = async () => { st = 'off'; icons = []; const b = await buf; if (!live()) return; if (!b) { Kit.toSel(); return; } const p = MySongs.plan(my); tape = 1; spoke = 0; B.tape(b, { ...p, wait: .6 }); tapeStart(p.beats, p.pulse, p.one); };
    call();
  };

  // ---- 指 ----
  const down = (_, x, y, mode) => {
    if (mode !== 'play') { Snd.pon(.8); fx(x, y, 8); return; }
    // 手のひらで同時にさわった分は、1回と数える
    if (Kit.T - lastTap < .07) return; lastTap = Kit.T;
    const k = Q.keys === 1 ? 0 : x < 768 ? 0 : 1, q = keys[k]; q.p.hit(16);
    if (st === 'party') { q.lit = .2; Snd.pon(.7); fx(x, y, 5); return; }
    // 曲の番が変わるすぐ前にさわった分も、子供の番に入れる(st は拍の少し前に turn になる)
    if (st !== 'turn') { Snd.pon(.35, 1); return; }
    q.lit = .28; const n = taps.length, z = icons[n];
    if (tape) { taps.push({ t: B.time, k }); Snd.pon(1.1); if (z) { z.st = 2; z.p.hit(7); } fx(q.x, 742, 5); band('C', .8); return; }
    taps.push({ t: Kit.T, k }); paw.on = 0; if (tries >= 2 && n + 1 < want) { paw.on = 1; paw.k = keyOf(ph.n[n + 1].m); }
    if (n >= want) { Snd.kat(.5); return; }     // 多い分は、曲にならない音
    Snd.note('piano', Q.keys === 1 ? ph.n[n].m : Q.two[k], Math.max(.4, ph.n[n].l * beat()), 1); band(ph.c);
    if (z) { z.st = 2; z.k = k; z.p.hit(7); } fx(q.x, 742, 5);
  };
  const step = (d) => {
    if (Kit.mode === 'play' && st !== 'off') { if (tape) stepTape(); else stepWait(d); } else if (Kit.mode === 'play' && tape && B.cur) stepTape();
    for (const f of F) { f.k += (f.on - f.k) * Math.min(1, d * 7); f.hit += d; f.j.step(d); }
    for (const k of keys) { k.p.step(d); k.lit = Math.max(0, k.lit - d); k.on += ((st === 'turn' || st === 'party' || st === 'good' ? 1 : 0) - k.on) * Math.min(1, d * 12); } for (const q of icons) q.p.step(d); if (icons.old) { icons.ot -= d; if (icons.ot <= 0) icons.old = null; }
    tan.j.step(d); tan.hit += d; sign.p.step(d); tan.tilt.step(d); tan.hop = Math.max(0, tan.hop - d * 1.8); paw.y = Math.max(0, paw.y - d * 5);
    if (Kit.mode === 'fin' && Kit.finT < 4 && Math.random() < d * 5) fx(R(260, 1280), R(200, 420), 5);
  };

  // ---- 絵 ----
  const KY = 740, KH = 248, FY = 600, cache = {};
  // 鍵盤: ボタンと同じ木の板を、鍵盤の大きさに伸ばして色をのせる(1回だけ描いて使い回す)
  const plate = (w, h, c, lit) => {
    const id = [w, h, c, lit].join(); if (cache[id]) return cache[id]; const im = UI.art(lit ? 'plate-gold' : 'plate'); if (!im.width) return null;
    const cv = Kit.cvs(w, h), q = cv.getContext('2d'), e = 60, m = im.width - e * 2, b = 54, X = [0, b, w - b], W = [b, w - b * 2, b], Y = [0, b, h - b], H = [b, h - b * 2, b], A = [0, e, e + m], Z = [e, m, e];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) q.drawImage(im, A[k], A[j], Z[k], Z[j], X[k], Y[j], W[k], H[j]);
    if (c === 'dim') { q.globalCompositeOperation = 'source-in'; q.fillStyle = '#2b1c18'; q.fillRect(0, 0, w, h); return cache[id] = cv; }
    if (!lit) { q.globalCompositeOperation = 'multiply'; q.fillStyle = c; q.beginPath(); q.roundRect(29, 29, w - 58, h - 58, 30); q.fill(); }
    return cache[id] = cv;
  };
  const drawKey = (k, T) => {
    const my = st === 'turn', pr = cl(k.p.x * 1.1, -.25, 1), dy = pr * 20 + (1 - k.on) * 16 - (my && !taps.length ? Math.abs(Math.sin(T * 3)) * 9 : 0), x = k.x - k.w / 2, y = KY + dy, side = plate(k.w, KH, '#8a5a34'), top = plate(k.w, KH - 24, k.c, k.lit > 0); if (!side || !top) return;
    if (my) { const a = .8 + Math.sin(T * 6) * .2, o = 15 + Math.sin(T * 6) * 5; g.fillStyle = `rgba(255,250,205,${a})`; g.beginPath(); g.roundRect(x - o, KY - o, k.w + o * 2, KH + 4 + o * 2, 60); g.fill(); g.lineWidth = 7; g.strokeStyle = '#ff9d2e'; g.stroke(); }
    g.drawImage(side, x, KY + 14, k.w, KH - 10); g.drawImage(top, x, y);
    // 顔は、板の下のふちから のぞかせる
    const im = IM[k.f], h = 158 * k.fs, w = h * im.width / im.height; g.drawImage(im, k.x - w / 2, y + KH - 24 - 29 - h, w, h);
    // お手本の間は暗くして、まだ弾かないことを見せる
    const dim = plate(k.w, KH, 'dim'); if (dim && k.on < .97) { g.globalAlpha = (1 - k.on) * .55; g.drawImage(dim, x, y); g.globalAlpha = 1; }
  };
  // お手本の形: 板の上に音符をならべる。間が長いほど離れる。鳴った音符は大きく
  const strip = (A, T) => {
    if (!A.length) return; const w = Math.max(360, A.length * 118 + 90), x0 = 768 - w / 2, y0 = 612, im = [UI.art('note-blue'), UI.art('note-yellow'), UI.art('note-pink')]; UI.plate(g, x0, y0, w, 118, 34);
    const last = A[A.length - 1].x, sp = last ? (w - 170) / last : 0;
    A.forEach((q) => { const two = keys.length > 1, n = two ? IM[keys[q.k].f] : im[q.st]; if (!n.width) return; const z = (q.st ? 78 : 52) * (1 + q.p.x * .12), x = x0 + 85 + (last ? q.x * sp : (w - 170) / 2), y = y0 + 59; if (two && q.st) { g.fillStyle = q.st > 1 ? '#ff9ab5' : '#ffd23f'; g.beginPath(); g.arc(x, y, z * .6, 0, TAU); g.fill(); } g.drawImage(n, x - z / 2, y - z / 2 * n.height / n.width, z, z * n.height / n.width); });
  };
  const board = () => {
    const q = GUIDE[sign.k]; if (!q) return; const im = UI.art(q[0]), k = sign.p.x, w = 548, h = 142; if (!im.width) return;
    g.save(); g.translate(768, 192); g.scale(k, k); UI.plate(g, -w / 2, -h / 2, w, h, 38); const ih = 116, iw = ih * im.width / im.height; g.drawImage(im, -w / 2 + 88 - iw / 2, -ih / 2, iw, ih);
    g.fillStyle = Kit.INK; g.font = '800 58px "Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q[1], 58, 3); g.restore();
  };
  const draw = (_, T) => {
    g.drawImage(IM.garden, 0, 0, 1536, 1024); const fin = Kit.mode === 'fin', all = fin || st === 'party';
    for (const f of F) { if (f.k < .02) continue; const x = f.x + (1 - f.k) * f.s * 500 - (fin && f.x > 1200 ? 0 : 0), y = FY - Math.sin(Math.PI * cl(f.k)) * 160 - Math.max(0, f.j.x) * 26 - (all ? Math.abs(Math.sin(T * 6 + f.x)) * 22 : 0); shade(x, FY, 74, .25); put(f.n + (f.hit < .16 || fin ? '-2' : '-1'), x, y, 268, { sq: f.j.x * .02 }); }
    const ty = FY + 6 - Math.sin(Math.PI * cl(tan.hop)) * 90 - (all ? Math.abs(Math.sin(T * 6)) * 26 : 0); shade(768, FY + 6, 92, .3); put(fin ? 'cheer' : 'w-tanuki', 768, ty - (tan.hit < .2 && !all ? Math.sin(tan.hit / .2 * Math.PI) * 30 : 0), 296, { sq: tan.j.x * .03, r: tan.tilt.x + (st === 'turn' ? Math.sin(T * 5) * .03 : 0) });
    if (fin) return; board(); strip(icons.old || icons, T); for (const k of keys) drawKey(k, T);
    const im = UI.art('paw'), k = keys[paw.k]; if (paw.on && k && im.width) { const hint = st === 'turn' && !tape, z = hint ? Math.max(0, Math.sin(T * 5)) : cl(paw.y * 1.6), w = 128; g.save(); g.translate(k.x + k.w * .3, KY + 70 - (1 - z) * 62); g.rotate(-.18); g.drawImage(im, -w / 2, -w * .72, w, w * im.height / im.width); g.restore(); }
  };

  // ---- 選ぶ画面 ----
  const init = () => {
    for (const n of ['paw', 't-ear', 'plate', 'plate-gold', 'note-blue', 'note-yellow', 'note-pink']) UI.art(n); for (const n of ['i-piano', 'i-shami', 'i-tuba', 'i-fue']) Snd.load(n);
    [...document.querySelectorAll('.card')].forEach((b, j) => { const q = L[j], a = document.createElement('i'), t = document.createElement('span'); b.style.setProperty('--k', BG[j % BG.length]); a.innerHTML = (q.keys === 1 ? ['tanuki'] : ['bear', 'chick']).map((n) => `<b><img src="a/k-${n}.webp" alt="" draggable="false"></b>`).join(''); t.textContent = q.name; b.append(a, t); b.setAttribute('aria-label', `${q.name} けんばん${q.keys}つ`); });
    MySongs.button(document.getElementById('sel'));
  };
  window.__m = { L, F, keys, get st() { return st; }, get warm() { return warm; }, get tape() { return tape; }, get ph() { return ph; }, get i() { return i; }, get verse() { return verse; }, get want() { return want; }, get tries() { return tries; }, get joined() { return joined(); }, get two() { return Q && Q.two; }, get beat() { return beat(); }, get lv() { return lv; }, get pat() { return pat; }, get bt() { return bt; }, get base() { return base; }, get unit() { return unit; }, keyOf };
  Kit.run({ key: 'ponpoko-mane-1', free: 1, cover: 'garden', cols: COLS, cardW: [0, 0, 22, 19, 15.5, 13][COLS], stages: L.map((q) => ({ song: q.song })), thumb: (j) => UI.src('s-' + L[j].pic), load: ['garden', 'kaki', 'w-tanuki', 'cheer', 'k-tanuki', 'k-bear', 'k-chick', ...F.flatMap((f) => [f.n + '-1', f.n + '-2'])], init, start, step, draw, down, leave: () => { turnNo++; st = 'off'; B.stop(); B.bgm = true; } });
})();
