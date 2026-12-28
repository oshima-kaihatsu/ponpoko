'use strict';
// たいこ: 曲に合わせてたたく遊び。曲を始めることと、曲を選ぶ画面はここ。たたく所と、起きることは don.js。失敗と点数はない
(async () => {
  const { cl, pick } = Kit, B = Snd.Band, SONG = Snd.SONGS, D = Don(), PER = 10;
  const BUILTIN = [['tanuki', 'moon-tanuki'], ['donguri', 'acorn'], ['kira', 'star'], ['musunde', 'hands'], ['kaeru', 'frogs'], ['bunbun', 'bee'], ['mary', 'lamb'], ['jingle', 'bell']];
  const BG = ['#ffe3a3', '#cdeac0', '#bfe3f5', '#fbd0dc', '#dccdf0', '#ffd2b0'];
  // 自分で足した曲を先に並べる
  const L = [...(await MySongs.load()).map((m) => ({ my: m, pic: m.pic, name: m.name })), ...BUILTIN.map(([song, pic]) => ({ song, pic, name: SONG[song].n }))];
  let turnNo = 0, ready = 0;

  // 拍を0.4秒より長い「1歩」にまとめる
  const steps = (beats, p, first) => { let k = 1; while (p * k < .4) k *= 2; return { beats: beats.filter((_, i) => i >= first % k && (i - first % k) % k === 0), u: p * k, one: Math.ceil(first / k) }; };
  const start = async (i) => {
    const me = ++turnNo, q = L[i]; ready = 0; D.reset();
    if (q.my) {
      B.stop();
      let buf; try { buf = await Snd.decode(await MySongs.file(q.my.id)); } catch (e) { if (me === turnNo && Kit.mode === 'play') Kit.toSel(); return; }
      if (me !== turnNo || Kit.mode !== 'play') return;
      const p = MySongs.plan(q.my); D.chart({ ...steps(p.beats, p.pulse, p.one), buf, from: p.from }); B.tape(buf, { ...p, wait: 1.6 });
    } else {
      const one = B.build(q.song, { rep: 1, end: 0 }), len = one.body - one.lead0;
      const c = B.play(q.song, { style: pick(SONG[q.song].s), rep: cl(Math.round(42 / len), 1, 4), wait: .8, mute: D.QUIET }), t = []; for (let b = 0; b * c.pulse < c.body - .01; b++) t.push(b * c.pulse);
      D.chart({ ...steps(t, c.pulse, Math.round(c.lead0 / c.pulse)), ev: c.ev });
    }
    ready = 1;
  };
  const down = (id, x, y, mode) => { if (mode === 'play' && ready) D.tap(id, x, y); else { Snd.pon(.8); Kit.fx(x, y, 8); } };
  const step = (d) => { const on = Kit.mode === 'play' && ready; if (on) B.tick(); D.step(d, on); if (on && B.cur && B.cur.done) Kit.finish(); };

  // ---- 選ぶ画面 ----
  let page = 0; const cards = () => [...document.querySelectorAll('.card')], pages = Math.ceil(L.length / PER);
  const turn = (d) => { page = (page + d + pages) % pages; cards().forEach((b, i) => { b.hidden = Math.floor(i / PER) !== page; }); };
  const init = () => {
    const sel = document.getElementById('sel');
    cards().forEach((b, i) => { b.style.setProperty('--k', BG[i % BG.length]); const s = document.createElement('span'); s.textContent = L[i].name; b.append(s); b.setAttribute('aria-label', L[i].name); });
    if (pages > 1) for (const [id, a, l, d] of [['pl', 'arrow-back', 'まえの うた', -1], ['pr', 'arrow-next', 'つぎの うた', 1]]) { const b = document.createElement('button'); b.id = id; b.className = 'pg'; b.setAttribute('aria-label', l); b.innerHTML = `<img src="${UI.src(a)}" alt="" draggable="false">`; b.onclick = () => { Snd.wake(); Snd.mekuri(); turn(d); }; sel.append(b); }
    turn(0); UI.art('paw'); MySongs.button(sel);
  };
  window.__t = { L, D, get ready() { return ready; } };
  Kit.run({ key: 'ponpoko-taiko-1', free: 1, cover: 'stage', cols: 5, cardW: 13, stages: L.map((q) => ({ song: q.song })), thumb: (i) => UI.src('s-' + L[i].pic), load: D.load, init, start, step, draw: (_, T) => D.draw(T), down, up: (id) => D.up(id), leave: () => { turnNo++; ready = 0; B.stop(); } });
})();
