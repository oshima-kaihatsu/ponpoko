'use strict';
// たいこ: 曲に合わせてたたく遊び。曲と拍、合ったかの見分け、選ぶ画面はここ。何が起きるかは scenes.js の場面が決める。失敗と点数はない
(async () => {
  const { cl, spr, S, g, pick } = Kit, B = Snd.Band, SONG = Snd.SONGS;
  const BUILTIN = [['tanuki', 'moon-tanuki'], ['donguri', 'acorn'], ['kira', 'star'], ['musunde', 'hands'], ['kaeru', 'frogs'], ['bunbun', 'bee'], ['mary', 'lamb'], ['jingle', 'bell']];
  const BG = ['#ffe3a3', '#cdeac0', '#bfe3f5', '#fbd0dc', '#dccdf0', '#ffd2b0'], PER = 10;
  // 自分で足した曲を先に並べる
  const L = [...(await MySongs.load()).map((m) => ({ my: m, pic: m.pic, name: m.name })), ...BUILTIN.map(([song, pic]) => ({ song, pic, name: SONG[song].n }))];
  const WIN = .3;                                   // 合ったとみなす、前後の幅(秒)

  let turnNo = 0, ready = 0, beatAt = [], one = 0, gap = 4, streak = 0, missed = 0, made = -1, side = 0, count = 0, next = 0, last = -1, ended = 0, later = [];
  // 場面から見える、曲のようす
  const E = {
    notes: [], pulse: spr(), unit: .5, length: 0, get time() { return B.time; },
    after(s, f) { later.push([s, f]); },
    // 0(現れた)〜3(たたく時)。拍と拍の間は、なめらかに進む
    go(q) { if (q.st !== 'come') return 3; const t = B.time, a = q.n - 3; for (let i = 0; i < 3; i++) if (t < beatAt[a + i + 1]) return i + cl((t - beatAt[a + i]) / (beatAt[a + i + 1] - beatAt[a + i])); return 3 + Math.max(0, t - q.at) / E.unit; },
  };
  Snd.after = E.after;
  const SC = Scenes(E), MODES = [['paku', 'ぱっくん'], ['baa', 'ばあ!'], ['sanpo', 'さんぽ'], ['drum', 'たいこ']], keep = 'ponpoko-taiko-how';
  let how = 'paku'; try { const h = localStorage.getItem(keep); if (SC[h]) how = h; } catch (e) { /* 記録なし */ }
  const setHow = (k) => { how = k; try { localStorage.setItem(keep, k); } catch (e) { /* 残せない */ } face(); };

  // ---- 曲を始める ----
  // 拍を0.4秒より長い「1歩」にまとめる
  const steps = (beats, p, first) => {
    let k = 1; while (p * k < .4) k *= 2;
    beatAt = beats.filter((_, i) => i >= first % k && (i - first % k) % k === 0); E.unit = p * k; one = Math.ceil(first / k);
    gap = [2, 4, 8].find((n) => n * E.unit >= 1.5) || 8;
  };
  const start = async (i) => {
    // 「つぎ」で進んだ時は、遊びも次のものにかわる
    if (ended && last >= 0 && i === (last + 1) % L.length) setHow(MODES[(MODES.findIndex((m) => m[0] === how) + 1) % MODES.length][0]);
    const me = ++turnNo, q = L[i]; last = i; ended = 0;
    ready = 0; E.notes = []; later = []; streak = missed = count = next = 0; made = -1; beatAt = []; SC[how].reset();
    if (q.my) {
      B.stop();
      let buf; try { buf = await Snd.decode(await MySongs.file(q.my.id)); } catch (e) { if (me === turnNo && Kit.mode === 'play') Kit.toSel(); return; }
      if (me !== turnNo || Kit.mode !== 'play') return;
      const p = MySongs.plan(q.my); steps(p.beats, p.pulse, p.one); B.tape(buf, { ...p, wait: .6 });
    } else {
      const one1 = B.build(q.song, { rep: 1, end: 0 }), len = one1.body - one1.lead0;
      const c = B.play(q.song, { style: pick(SONG[q.song].s), rep: cl(Math.round(42 / len), 1, 4), wait: .8 }), t = []; for (let b = 0; b * c.pulse < c.body - .01; b++) t.push(b * c.pulse);
      steps(t, c.pulse, Math.round(c.lead0 / c.pulse));
    }
    E.length = B.cur.body; ready = 1;
  };

  // ---- 来るもの ----
  const spawn = (t) => {
    const n = beatAt.findIndex((q) => q > t + E.unit * 2.6); if (n < 0 || n <= made || beatAt[n] > t + E.unit * 3.6) return;
    made = n; if (((n - one) % gap + gap) % gap || n < 3 || SC[how].busy()) return;
    const q = { n, at: beatAt[n], i: count++, side, st: 'come', t: 0, paw: count <= 3 || missed >= 2 }; side = 1 - side; SC[how].note(q); E.notes.push(q);
  };
  // よく合えば増やし、合わなければ減らす
  const level = (good) => {
    if (good) { missed = 0; if (++streak >= 6 && gap > 2 && E.unit * gap / 2 >= .8) { gap /= 2; streak = 0; } }
    else { streak = 0; if (++missed >= 3 && E.unit * gap < 3) gap *= 2; }
  };
  const down = (_, x, y, mode) => {
    if (mode !== 'play' || !ready) { Snd.pon(.8); Kit.fx(x, y, 8); return; }
    const t = B.time, q = SC[how].busy() ? null : E.notes.filter((z) => z.st === 'come' && Math.abs(z.at - t) <= WIN).sort((a, b) => Math.abs(a.at - t) - Math.abs(b.at - t))[0];
    SC[how].tap(x, y, !!q); if (q) { q.st = 'hit'; q.t = 0; SC[how].hit(q); level(1); }
  };
  const step = (d) => {
    const play = Kit.mode === 'play' && ready, t = B.time; if (play) B.tick();
    E.pulse.step(d); for (const l of later) l[0] -= d; const due = later.filter((l) => l[0] <= 0); later = later.filter((l) => l[0] > 0); for (const l of due) l[1]();
    if (play) {
      while (next < beatAt.length && beatAt[next] <= t) { E.pulse.hit(3.4); next++; SC[how].beat(); }
      spawn(t); if (SC[how].busy()) E.notes = E.notes.filter((q) => q.st !== 'come');
      for (const q of E.notes) if (q.st === 'come' && t > q.at + WIN) { q.st = 'miss'; q.t = 0; SC[how].miss(q); level(0); }
      if (B.cur && B.cur.done) { ended = 1; E.notes = []; Kit.finish(); }
    }
    for (const q of E.notes) if (q.st !== 'come') q.t += d; E.notes = E.notes.filter((q) => q.t < 2.2);
    SC[how].step(d, t);
    if (Kit.mode === 'fin' && Kit.finT < 4 && Math.random() < d * 5) Kit.fx(Kit.R(260, 1280), Kit.R(200, 420), 5);
  };
  // はじめの3回と、合わない時は、たたく時を手の形で見せる
  const draw = (_, T) => {
    SC[how].draw(T); if (Kit.mode !== 'play' || !ready) return;
    const q = E.notes.find((z) => z.st === 'come' && z.paw), p = q && SC[how].hint(), im = UI.art('paw'); if (!p || !im.width) return;
    const u = E.go(q); if (u < 1) return; const a = cl((u - 1) * 3), k = cl((u - 2.5) / .5), w = 150 - Math.sin(k * Math.PI / 2) * 26; g.globalAlpha = a; g.save(); g.translate(p[0], p[1] - (1 - k) * 90); g.rotate(-.25); g.drawImage(im, -w / 2, -w / 2, w, w * im.height / im.width); g.restore(); g.globalAlpha = 1;
  };

  // ---- 選ぶ画面 ----
  let page = 0, modes = null; const cards = () => [...document.querySelectorAll('.card')], pages = Math.ceil(L.length / PER);
  const face = () => { if (modes) [...modes.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === how)); };
  const turn = (d) => { page = (page + d + pages) % pages; cards().forEach((b, i) => { b.hidden = Math.floor(i / PER) !== page; }); };
  const init = () => {
    const sel = document.getElementById('sel');
    cards().forEach((b, i) => { b.style.setProperty('--k', BG[i % BG.length]); const s = document.createElement('span'); s.textContent = L[i].name; b.append(s); b.setAttribute('aria-label', L[i].name); });
    if (pages > 1) for (const [id, a, l, d] of [['pl', 'arrow-back', 'まえの うた', -1], ['pr', 'arrow-next', 'つぎの うた', 1]]) { const b = document.createElement('button'); b.id = id; b.className = 'pg'; b.setAttribute('aria-label', l); b.innerHTML = `<img src="${UI.src(a)}" alt="" draggable="false">`; b.onclick = () => { Snd.wake(); Snd.mekuri(); turn(d); }; sel.append(b); }
    turn(0); UI.art('paw');
    modes = document.createElement('div'); modes.id = 'modes';
    for (const [k, name] of MODES) { const b = document.createElement('button'); b.className = 'b'; b.dataset.k = k; b.setAttribute('aria-label', name); b.innerHTML = `<span class="pic"><img src="a/m-${k}.webp" alt="" draggable="false"></span><span>${name}</span>`; b.onclick = () => { Snd.wake(); Snd.pon(1); setHow(k); }; modes.append(b); }
    face(); sel.append(modes);
    // 大人用のボタン。長押しで開く
    const plus = document.createElement('button'); plus.id = 'plus'; plus.setAttribute('aria-label', '曲を足す(大人用、長押し)'); plus.innerHTML = '<i>曲を<br>足す</i>'; let t0 = 0, raf = 0;
    const end = (ok) => { cancelAnimationFrame(raf); plus.style.setProperty('--h', '0deg'); const v = t0 && performance.now() - t0 >= 800; t0 = 0; if (ok && v) { Snd.wake(); MySongs.open(); } }, spin = () => { if (!t0) return; plus.style.setProperty('--h', Math.min(360, (performance.now() - t0) / 800 * 360) + 'deg'); raf = requestAnimationFrame(spin); };
    plus.addEventListener('pointerdown', (e) => { e.preventDefault(); try { plus.setPointerCapture(e.pointerId); } catch (x) { /* ない */ } t0 = performance.now(); spin(); }); plus.addEventListener('pointerup', () => end(1)); plus.addEventListener('pointercancel', () => end(0));
    sel.append(plus);
  };
  window.__t = { L, E, SC, setHow, get how() { return how; }, get gap() { return gap; }, get beatAt() { return beatAt; }, get ready() { return ready; } };
  Kit.run({ key: 'ponpoko-taiko-1', free: 1, cover: 'stage', cols: 5, cardW: 12.2, stages: L.map((q) => ({ song: q.song })), thumb: (i) => UI.src('s-' + L[i].pic), load: [...new Set(['kaki', ...Object.values(SC).flatMap((s) => s.load)])], init, start, step, draw, down, leave: () => { turnNo++; ready = 0; last = -1; B.stop(); } });
})();
