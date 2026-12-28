'use strict';
// たいこ: 曲に合わせて、画面のどこでもたたくと、たぬきがたいこを打つ。失敗と点数はない
//  すきに ぽん(free) … 好きな時にたたく。いっしょに ぽん(ball) … 仲間がはこんでくるだんごが、たいこに落ちる時にたたく
(async () => {
  const { R, cl, TAU, spr, fx, put, shade, IM, S, g, COL, pick } = Kit, B = Snd.Band, SONG = Snd.SONGS;
  const BUILTIN = [['tanuki', 'moon-tanuki'], ['donguri', 'acorn'], ['kira', 'star'], ['musunde', 'hands'], ['kaeru', 'frogs'], ['bunbun', 'bee'], ['mary', 'lamb'], ['jingle', 'bell']];
  const BG = ['#ffe3a3', '#cdeac0', '#bfe3f5', '#fbd0dc', '#dccdf0', '#ffd2b0'], PER = 10;
  // 自分で足した曲を先に並べる
  const L = [...(await MySongs.load()).map((m) => ({ my: m, pic: m.pic, name: m.name })), ...BUILTIN.map(([song, pic]) => ({ song, pic, name: SONG[song].n }))];

  const WIN = .3;                                   // 合ったとみなす、前後の幅(秒)
  const DRUM = { x: 768, y: 752 }, TANUKI = { y: 1000, h: 560 };
  // 仲間。だんごは外側から、頭の上を1拍ずつはねてくる
  const F = [['frog', 176, 850, 300], ['fox', 446, 930, 340], ['rabbit', 1094, 930, 350], ['bear', 1364, 850, 320]].map(([n, x, y, h]) => ({ n, x, y, h, j: spr(), open: 0, hop: 0 }));
  const LT = [457, 659, 872, 1074, 1279].map((x, i) => ({ x, y: [167, 174, 174, 167, 147][i], on: 0, w: spr() }));
  const BALLS = ['ball-pink', 'ball-white', 'ball-green', 'ball-yellow'];

  let how = 'ball'; try { how = localStorage.getItem('ponpoko-taiko-how') || 'ball'; } catch (e) { /* 記録なし */ }
  let ready = 0, turnNo = 0, beatAt = [], unit = 1, one = 0, gap = 4, streak = 0, missed = 0, made = -1, side = 0, lit = 0, lastTap = -9, party = 0, out = 0, balls = [], rings = [];
  const pulse = spr(), tanuki = { hit: 9, j: spr() };

  // ---- 曲を始める ----
  // 拍を0.4秒より長い「1歩」にまとめる。だんごは1歩ずつはねる
  const steps = (beats, p, first) => {
    let k = 1; while (p * k < .4) k *= 2;
    beatAt = beats.filter((_, i) => i >= first % k && (i - first % k) % k === 0); unit = p * k; one = Math.ceil(first / k);
    gap = [2, 4, 8].find((n) => n * unit >= 1.5) || 8;
  };
  const start = async (i) => {
    const me = ++turnNo, q = L[i];
    ready = 0; balls = []; rings = []; streak = missed = lit = party = 0; made = -1; lastTap = -9; beatAt = [];
    for (const l of LT) l.on = 0;
    if (q.my) {
      B.stop();
      let buf; try { buf = await Snd.decode(await MySongs.file(q.my.id)); } catch (e) { if (me === turnNo && Kit.mode === 'play') Kit.toSel(); return; }
      if (me !== turnNo || Kit.mode !== 'play') return;
      const p = MySongs.plan(q.my); steps(p.beats, p.pulse, p.one); B.tape(buf, { ...p, wait: .6 });
    } else {
      const len = (() => { const c = B.build(q.song, { rep: 1, end: 0 }); return c.body - c.lead0; })();
      const c = B.play(q.song, { style: pick(SONG[q.song].s), rep: cl(Math.round(42 / len), 1, 4), wait: .8 }), t = []; for (let b = 0; b * c.pulse < c.body - .01; b++) t.push(b * c.pulse);
      steps(t, c.pulse, Math.round(c.lead0 / c.pulse));
    }
    ready = 1;
  };

  // ---- だんご ----
  const spot = (b, k) => {                          // k歩目にいる所。0=画面の外、1=外の仲間、2=内の仲間、3=たいこ
    const [a, c] = b.side ? [F[3], F[2]] : [F[0], F[1]];
    return [[b.side ? 1640 : -104, 640], [a.x, a.y - a.h - 40], [c.x, c.y - c.h - 40], [DRUM.x, DRUM.y - 52]][k];
  };
  const spawn = (t) => {
    // たいこに落ちる歩を、3歩前に決めて出す
    let n = beatAt.findIndex((q) => q > t + unit * 2.6); if (n < 0 || n <= made || beatAt[n] > t + unit * 3.6) return;
    made = n;
    if (((n - one) % gap + gap) % gap || n < 3) return;
    balls.push({ n, at: beatAt[n], side, im: BALLS[(n / gap | 0) % BALLS.length], k: 0, st: 'come', x: -200, y: 0, vx: 0, vy: 0, t: 0, r: 0 });
    side = 1 - side;
  };
  const level = (good) => {                         // よく合えば増やし、合わなければ減らす
    if (good) { missed = 0; if (++streak >= 6 && gap > 2 && unit * gap / 2 >= .8) { gap /= 2; streak = 0; } }
    else { streak = 0; if (++missed >= 3 && unit * gap < 3) { gap *= 2; missed = 0; } }
  };
  const lamp = (x, y) => {
    const l = LT[lit]; if (!l) return; l.on = 1; l.w.hit(9); lit++; fx(l.x, l.y, 6, 'star');
    if (lit === LT.length) { party = 2.2; Snd.kamifubuki(.6); Snd.hakushu(.4); for (const f of F) f.hop = 1; }
  };
  const hit = (b) => { b.st = 'fly'; b.t = 0; b.vx = R(-160, 160); b.vy = -1250; Snd.shan(1); fx(DRUM.x, DRUM.y - 60, 12); rings.push({ t: 0, c: pick(COL) }); lamp(); level(1); };

  // ---- たたく ----
  const down = (_, x, y, mode) => {
    tanuki.hit = 0; tanuki.j.hit(-5); rings.push({ t: 0, c: 'rgba(255,248,232,.9)' }); Snd.pon(1);
    const f = F.find((q) => Math.abs(x - q.x) < q.h * .4 && y < q.y && y > q.y - q.h);
    if (f) { f.hop = 1; f.open = .35; Snd.pyon(.5); fx(f.x, f.y - f.h, 5); }
    if (mode !== 'play' || !ready) return;
    const t = B.time;
    if (how === 'ball') { const b = balls.filter((q) => q.st !== 'fly' && q.st !== 'roll' && Math.abs(q.at - t) <= WIN).sort((p, q) => Math.abs(p.at - t) - Math.abs(q.at - t))[0]; if (b) hit(b); return; }
    // すきに ぽん: 拍に合った時は、ちょうちんもつく
    if (t - lastTap > .3) { fx(x, y, 5); if (beatAt.some((q) => Math.abs(q - t) < .14)) { Snd.shan(.8); lamp(); } }
    lastTap = t;
  };

  // ---- 動き ----
  const step = (d) => {
    const q = Kit.mode === 'play' && ready ? B.tick() : { beat: [] }, t = B.time;
    pulse.step(d); tanuki.hit += d; tanuki.j.step(d); party = Math.max(0, party - d);
    for (const l of LT) l.w.step(d);
    for (const f of F) { f.j.step(d); f.open = Math.max(0, f.open - d); f.hop = Math.max(0, f.hop - d * 2.4); if (party && !f.hop) f.hop = 1; }
    if (lit === LT.length && !party) { lit = 0; for (const l of LT) l.on = 0; }
    out += ((Kit.mode === 'fin' && Kit.finT > 2.4 ? 1 : 0) - out) * Math.min(1, d * 5);
    for (const r of rings) r.t += d; rings = rings.filter((r) => r.t < .5);
    if (Kit.mode === 'play' && ready) {
      while (step.n < beatAt.length && beatAt[step.n] <= t) { pulse.hit(3.4); for (const l of LT) l.w.hit(.6); step.n++; }
      if (t < .05) step.n = 0;
      if (how === 'ball') spawn(t);
      if (B.cur && B.cur.done) { balls = balls.filter((b) => b.st === 'fly'); Kit.finish(); }
    }
    for (const b of balls) {
      b.t += d; b.r += d * (b.side ? -3 : 3);
      if (b.st === 'come') {
        const n0 = b.n - 3, k = [0, 1, 2].find((i) => t < beatAt[n0 + i + 1]) ?? 3;
        if (k !== b.k) { b.k = k; const f = k < 3 ? F[b.side ? 4 - k : k - 1] : null; if (f) { f.j.hit(-6); f.open = .3; Snd.poyon(.35); } else { b.st = 'wait'; b.t = 0; } }
        if (k < 3) { const [x0, y0] = spot(b, k), [x1, y1] = spot(b, k + 1), u = cl((t - beatAt[n0 + k]) / (beatAt[n0 + k + 1] - beatAt[n0 + k])); b.x = x0 + (x1 - x0) * u; b.y = y0 + (y1 - y0) * u - Math.sin(Math.PI * u) * (k ? 190 : 120); }
      } else if (b.st === 'wait') {                 // たいこの上で小さくはねて、少し待つ
        [b.x, b.y] = spot(b, 3); b.y -= Math.sin(Math.PI * cl(b.t / WIN)) * 70;
        if (b.t > WIN) { b.st = 'roll'; b.t = 0; b.vx = b.side ? -420 : 420; b.vy = -420; Snd.poyon(.4); level(0); }
      } else { b.vy += (b.st === 'fly' ? 1900 : 1500) * d; b.x += b.vx * d; b.y += b.vy * d; if (b.st === 'fly' && b.t > .5 && !b.pop) { b.pop = 1; Snd.pop(); fx(b.x, b.y, 14, 'star'); } }
    }
    balls = balls.filter((b) => !b.pop && b.y < 1250);
    if (Kit.mode === 'fin' && Kit.finT < 4 && Math.random() < d * 5) fx(R(260, 1280), R(200, 420), 5);
  };
  step.n = 0;

  // ---- 絵 ----
  const lantern = (l) => {
    const z = l.on ? 1.18 + Math.abs(l.w.x) * .5 : 1;
    if (l.on) { const q = g.createRadialGradient(l.x, l.y, 20, l.x, l.y, 190); q.addColorStop(0, 'rgba(255,236,150,.95)'); q.addColorStop(.45, 'rgba(255,214,110,.45)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(l.x - 190, l.y - 190, 380, 380); }
    g.save(); g.translate(l.x, l.y - 72); g.rotate(l.w.x * (l.on ? .34 : .2)); g.scale(z, z); g.beginPath(); g.roundRect(-71, -6, 142, 146, 62); g.clip(); g.drawImage(IM.stage, l.x - 72, l.y - 78, 144, 152, -72, -6, 144, 152);
    if (l.on) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,240,170,.9)'; g.fillRect(-72, -6, 144, 152); } g.restore();
  };
  const draw = (_, T) => {
    const fin = Kit.mode === 'fin', b = Math.max(0, pulse.x), sx = -out * 150;
    g.drawImage(IM.stage, 0, 0, 1536, 1024); LT.forEach(lantern);
    for (const f of F) {
      const up = Math.sin(Math.PI * f.hop) * 90 + (fin ? Math.abs(Math.sin(T * 6 + f.x)) * 34 : 0), x = f.x + sx * (f.n === 'bear' ? 2 : f.x > 768 ? 1.4 : .3);
      shade(x, f.y, f.h * .3, .3); put(f.n + (f.open || party || fin ? '-2' : '-1'), x, f.y - up, f.h, { sq: b * .05 - f.j.x * .05, r: Math.sin(T * 3 + f.x) * .012 });
    }
    const tx = 768 + sx; shade(tx, TANUKI.y, 190, .3);
    put('tanuki-' + (tanuki.hit < .15 || (fin && Math.sin(T * 12) > 0) ? 2 : 1), tx + 0, TANUKI.y, TANUKI.h, { sq: b * .03 - tanuki.j.x * .04 });
    // だんごが近づくと、たいこの上の輪が小さくなる。重なった時がたたく時
    if (Kit.mode === 'play') for (const q of balls) if (q.st === 'come') { const u = cl((q.at - B.time) / (unit * 1.5)); if (u < 1) { g.lineWidth = 12; g.strokeStyle = `rgba(255,248,232,${.95 - u * .8})`; g.beginPath(); g.ellipse(DRUM.x, DRUM.y - 6, 118 + u * 190, (118 + u * 190) * .34, 0, 0, TAU); g.stroke(); } }
    for (const r of rings) { const u = r.t / .5; g.globalAlpha = 1 - u; g.lineWidth = 16 * (1 - u) + 2; g.strokeStyle = r.c; g.beginPath(); g.ellipse(DRUM.x + sx, DRUM.y - 6, 120 + u * 260, (120 + u * 260) * .4, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    for (const q of balls) { const z = 122, w = q.st === 'wait' ? Math.max(0, .22 - q.t) : 0; g.save(); g.translate(q.x, q.y); g.scale(1 + w, 1 - w); g.rotate(q.r); g.drawImage(IM[q.im], -z / 2, -z / 2, z, z); g.restore(); }
  };

  // ---- 選ぶ画面 ----
  let page = 0;
  const cards = () => [...document.querySelectorAll('.card')], pages = Math.ceil(L.length / PER);
  const turn = (d) => { page = (page + d + pages) % pages; cards().forEach((b, i) => { b.hidden = Math.floor(i / PER) !== page; }); };
  const init = () => {
    const sel = document.getElementById('sel');
    cards().forEach((b, i) => { b.style.setProperty('--k', BG[i % BG.length]); const s = document.createElement('span'); s.textContent = L[i].name; b.append(s); b.setAttribute('aria-label', L[i].name); });
    if (pages > 1) for (const [id, a, l, d] of [['pl', 'arrow-back', 'まえの うた', -1], ['pr', 'arrow-next', 'つぎの うた', 1]]) { const b = document.createElement('button'); b.id = id; b.className = 'pg'; b.setAttribute('aria-label', l); b.innerHTML = `<img src="${UI.src(a)}" alt="" draggable="false">`; b.onclick = () => { Snd.wake(); Snd.mekuri(); turn(d); }; sel.append(b); }
    turn(0);
    const modes = document.createElement('div'); modes.id = 'modes';
    for (const [k, name, pic] of [['free', 'すきに ぽん', ''], ['ball', 'いっしょに ぽん', '<img class="d" src="a/ball-pink.webp" alt="" style="left:15%!important;bottom:56%"><img class="d" src="a/ball-green.webp" alt="" style="left:85%!important;bottom:62%">']]) {
      const b = document.createElement('button'); b.className = 'b'; b.dataset.k = k; b.setAttribute('aria-label', name); b.innerHTML = `<span class="pic"><img src="a/tanuki-2.webp" alt="" draggable="false">${pic}</span><span>${name}</span>`;
      b.onclick = () => { Snd.wake(); Snd.pon(1); how = k; try { localStorage.setItem('ponpoko-taiko-how', k); } catch (e) { /* 残せない */ } face(); }; modes.append(b);
    }
    const face = () => [...modes.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === how)); face(); sel.append(modes);
    // 大人用のボタン。長押しで開く
    const plus = document.createElement('button'); plus.id = 'plus'; plus.setAttribute('aria-label', '曲を足す(大人用、長押し)'); plus.innerHTML = '<i>曲を<br>足す</i>'; let t0 = 0, raf = 0;
    const end = (ok) => { cancelAnimationFrame(raf); plus.style.setProperty('--h', '0deg'); const v = t0 && performance.now() - t0 >= 800; t0 = 0; if (ok && v) { Snd.wake(); MySongs.open(); } }, spin = () => { if (!t0) return; plus.style.setProperty('--h', Math.min(360, (performance.now() - t0) / 800 * 360) + 'deg'); raf = requestAnimationFrame(spin); };
    plus.addEventListener('pointerdown', (e) => { e.preventDefault(); try { plus.setPointerCapture(e.pointerId); } catch (x) { /* ない */ } t0 = performance.now(); spin(); }); plus.addEventListener('pointerup', () => end(1)); plus.addEventListener('pointercancel', () => end(0));
    sel.append(plus);
  };
  window.__t = { L, F, LT, hit, get how() { return how; }, set how(v) { how = v; }, get balls() { return balls; }, get gap() { return gap; }, get unit() { return unit; }, get lit() { return lit; }, get beatAt() { return beatAt; }, get ready() { return ready; } };
  Kit.run({ key: 'ponpoko-taiko-1', free: 1, cover: 'stage', cols: 5, cardW: 12.2, stages: L.map((q) => ({ song: q.song })), thumb: (i) => UI.src('s-' + L[i].pic), load: ['stage', 'kaki', 'tanuki-1', 'tanuki-2', ...F.flatMap((f) => [f.n + '-1', f.n + '-2']), ...BALLS], init, start, step, draw, down, leave: () => { turnNo++; ready = 0; B.stop(); } });
})();
