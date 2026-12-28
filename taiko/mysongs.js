'use strict';
// 「曲を足す」(大人用)。自分の音源を選んで、この端末の中(IndexedDB)だけにしまう。外へは送らない
const MySongs = (() => {
  const PICS = ['trumpet', 'sunrise', 'popper', 'flags', 'train', 'bigdrum', 'bouquet', 'mountain', 'peach', 'bubbles', 'dog', 'boat', 'kite', 'piano', 'butterfly', 'star', 'acorn', 'bell', 'frogs', 'moon-tanuki'];
  const MAX = 100, MB = 40;  // 流す長さ(秒)と、1曲のファイルの大きさの上限
  let list = [], changed = false;

  // ---- しまう所。meta は曲の情報、file は音源そのもの ----
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, ng) => {
    const q = indexedDB.open('ponpoko-taiko', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('meta', { keyPath: 'id' }); q.result.createObjectStore('file'); };
    q.onsuccess = () => ok(q.result);
    q.onerror = () => { dbp = null; ng(q.error); };
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((ok, ng) => {
      const t = db.transaction(['meta', 'file'], mode), r = fn(t.objectStore('meta'), t.objectStore('file'));
      t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ng(t.error || new Error('abort'));
    });
  };
  const load = async () => { try { list = (await tx('readonly', (m) => m.getAll())).sort((a, b) => a.at - b.at); } catch (e) { list = []; } return list; };
  const file = (id) => tx('readonly', (_, f) => f.get(id));
  const put = (meta) => tx('readwrite', (m) => m.put(meta));

  // ---- 音源をしらべる ----
  const study = async (ab) => {
    const b = await Snd.decode(ab, 22050), n = b.length, x = new Float32Array(n);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / b.numberOfChannels; }
    return { x, sr: b.sampleRate, dur: b.duration };
  };
  const add = async (f) => {
    if (f.size > MB * 1048576) throw new Error(`大きすぎます(${MB}MBまで)`);
    const ab = await f.arrayBuffer();
    let s; try { s = await study(ab); } catch (e) { throw new Error('読めない形式か、保護のかかった曲です'); }
    if (s.dur < 8) throw new Error('短すぎます(8秒以上)');
    const r = Beat.find(s.x, s.sr);
    if (r.beats.length < 8) throw new Error('拍が見つかりませんでした');
    const m = { id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, '').normalize('NFC'), at: Date.now(), dur: s.dur, from: Math.max(0, Beat.head(s.x, s.sr) - .1), vol: Beat.gain(s.x), pic: PICS.find((p) => !list.some((q) => q.pic === p)) || PICS[0], ...r };
    await tx('readwrite', (M, F) => { M.put(m); F.put(ab, m.id); });
    list.push(m); changed = true;
    return m;
  };

  // ゲームで流す形にする。拍の時刻は、流し始めからの秒に直す
  const plan = (m) => { const i = m.beats.findIndex((t) => t >= m.from); return { from: m.from, len: Math.min(MAX, m.dur - m.from), vol: m.vol, pulse: 60 / m.bpm, beats: m.beats.slice(Math.max(0, i)).map((t) => t - m.from), one: ((m.one - i) % 4 + 4) % 4 }; };

  // ---- 画面 ----
  let dl = null, raf = 0;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const quiet = () => { cancelAnimationFrame(raf); if (Snd.Band.cur && Snd.Band.cur.id === 'tape') Snd.Band.stop(.1); };
  const show = (h) => { quiet(); if (!dl) { dl = document.createElement('div'); dl.id = 'dl'; dl.setAttribute('role', 'dialog'); document.body.append(dl); } dl.innerHTML = `<div>${h}</div>`; };
  const on = (q, fn) => dl.querySelectorAll(q).forEach((b) => b.addEventListener('click', () => fn(b)));
  const close = () => { quiet(); if (changed) { location.reload(); return; } if (dl) dl.remove(); dl = null; Snd.Band.bgm = true; };
  const mmss = (t) => `${Math.floor(t / 60)}分${String(Math.round(t % 60)).padStart(2, '0')}秒`;

  const main = (note = '') => {
    Snd.Band.bgm = false;
    show(`<button class="x" data-x>とじる</button><h2>曲を足す(大人の方へ)</h2>
<p>CDや購入した曲の音源ファイル(MP3、AAC、WAVなど)を選ぶと、たいこと けんばんで遊べます。曲はこのiPadの中だけにしまい、外へは送りません。${MAX}秒より長い曲は、使う所を選べます。</p>
<label class="f go">ファイルを選ぶ<input type="file" multiple aria-label="音源ファイルを選ぶ"></label>
<div class="msg" role="status">${note}</div><ul>${list.map((m) => `<li><img src="${UI.src('s-' + m.pic)}" alt=""><b>${esc(m.name)}</b><button data-e="${m.id}">調整</button></li>`).join('')}</ul>`);
    on('[data-x]', close); on('[data-e]', (b) => edit(list.find((m) => m.id === b.dataset.e)));
    // accept を付けると、iPadで音のファイルが選べなくなる不具合がある(WebKit bug 242110)
    dl.querySelector('input').addEventListener('change', async (e) => {
      const F = [...e.target.files], out = [], msg = dl.querySelector('.msg');
      e.target.disabled = true;
      for (const f of F) {
        msg.textContent = `「${f.name}」を読みこんでいます…`;
        await new Promise((r) => setTimeout(r, 60));
        try { const m = await add(f); out.push(`<p>「${esc(m.name)}」を足しました(1分間に${Math.round(m.bpm)}拍)</p>`); } catch (x) { out.push(`<p class="er">「${esc(f.name)}」は足せませんでした: ${esc(x.name === 'QuotaExceededError' ? 'iPadの空きが足りません' : x.message || String(x))}</p>`); }
      }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
      main(out.join(''));
    });
  };

  const edit = async (m) => {
    show('<p>読みこんでいます…</p>');
    let ab, buf; try { ab = await file(m.id); buf = await Snd.decode(ab); } catch (e) { main('<p class="er">音源を読めませんでした</p>'); return; }
    let taps = [], tapping = false;
    const long = m.dur > MAX + 5;
    show(`<button class="x" data-b>もどる</button><h2>${esc(m.name)}</h2>
<p><span class="bt"></span>ためしに流すと、拍に合わせて「カッ」と鳴り、赤い丸が光ります。ずれていたら、下で直せます。</p>
<button class="go" data-p>ためしに流す</button><button data-s="-.03">拍を早める</button><button data-s=".03">拍を遅らせる</button><button data-h>裏の拍にずらす</button>
<button class="tap" data-t>たたいて合わせ直す</button><p class="msg" role="status">1分間に約${Math.round(m.bpm)}拍</p>
${long ? `<p>使う所の始まり: <span id="fr">${mmss(m.from)}</span>(ここから${MAX}秒)</p><input type="range" min="0" max="${Math.floor(m.dur - MAX)}" value="${Math.round(m.from)}" aria-label="使う所の始まり">` : ''}
<p>絵</p><div class="g">${PICS.map((p) => `<button data-g="${p}" aria-pressed="${p === m.pic}"><img src="${UI.src('s-' + p)}" alt="${p}"></button>`).join('')}</div>
<p><button data-d>この曲を消す</button></p>`);
    const msg = dl.querySelector('.msg'), dot = dl.querySelector('.bt'), tap = dl.querySelector('.tap');
    const save = () => { changed = true; put(m).catch(() => { msg.textContent = '保存できませんでした'; }); };
    const play = (click) => {
      Snd.wake(); const p = plan(m); Snd.Band.tape(buf, p);
      cancelAnimationFrame(raf); let n = 0;
      const loop = () => { const t = Snd.Band.time; if (!Snd.Band.cur || t > p.len) { dot.classList.remove('on'); return; } while (n < p.beats.length && p.beats[n] <= t) { if (click) Snd.kat(n % 4 === p.one ? 1.3 : .8); n++; } dot.classList.toggle('on', n > 0 && t - p.beats[n - 1] < .12); raf = requestAnimationFrame(loop); };
      loop();
    };
    on('[data-b]', () => main()); on('[data-p]', () => { tapping = false; play(true); });
    on('[data-s]', (b) => { m.beats = m.beats.map((t) => Math.round((t + +b.dataset.s) * 1000) / 1000); save(); play(true); });
    on('[data-h]', () => { const h = 30 / m.bpm; m.beats = m.beats.map((t) => Math.round((t + h) * 1000) / 1000); save(); play(true); });
    on('[data-g]', (b) => { m.pic = b.dataset.g; save(); dl.querySelectorAll('[data-g]').forEach((q) => q.setAttribute('aria-pressed', q === b)); });
    on('[data-d]', () => { show(`<h2>「${esc(m.name)}」を消しますか</h2><p>このiPadのアプリの中から消えます。元のファイルは消えません。</p><button data-n>やめる</button><button data-y>消す</button>`); on('[data-n]', () => edit(m)); on('[data-y]', async () => { try { await tx('readwrite', (M, F) => { M.delete(m.id); F.delete(m.id); }); list = list.filter((q) => q !== m); changed = true; main('<p>消しました</p>'); } catch (e) { main('<p class="er">消せませんでした</p>'); } }); });
    // 1回目で流し始め、2回目からの8回を数える
    tap.addEventListener('pointerdown', async (e) => {
      e.preventDefault();
      if (!tapping) { tapping = true; taps = []; play(false); tap.textContent = '曲に合わせて8回たたく'; return; }
      taps.push(Snd.Band.time + m.from); tap.textContent = `あと${8 - taps.length}回`;
      if (taps.length < 8) return;
      tapping = false; quiet(); tap.textContent = 'たたいて合わせ直す'; msg.textContent = 'しらべています…';
      await new Promise((r) => setTimeout(r, 60));
      const s = await study(ab), r = Beat.guided(s.x, s.sr, taps);
      if (!(r.bpm > 40 && r.bpm < 260) || r.beats.length < 8) { msg.textContent = 'うまく合わせられませんでした。もう一度どうぞ'; return; }
      Object.assign(m, r); save(); msg.textContent = `合わせました。1分間に約${Math.round(m.bpm)}拍`; play(true);
    });
    const rg = dl.querySelector('input[type=range]');
    if (rg) rg.addEventListener('change', () => { m.from = +rg.value; dl.querySelector('#fr').textContent = mmss(m.from); save(); play(true); });
  };

  // ---- 選ぶ画面の右下に置く、大人用のボタン。長押しで開く(たいこ と けんばん で共用) ----
  const CSS = `
/* 大人用: 曲を足す */
#plus{position:fixed;right:var(--sd);bottom:var(--bt);width:calc(var(--u)*7);height:calc(var(--u)*7);border-radius:50%;background:conic-gradient(#ff9d2e var(--h,0deg),#fff8e8 0);border:calc(var(--u)*.36) solid #2b1c18;font-size:calc(var(--u)*1.35);line-height:1.15;touch-action:none}
#plus i{display:grid;place-items:center;position:absolute;inset:calc(var(--u)*.55);border-radius:50%;background:#fff8e8;font-style:normal}
#dl{position:fixed;inset:0;z-index:5;display:grid;place-items:center;background:rgba(43,20,10,.62);font-size:16px;line-height:1.6}
#dl>div{width:min(760px,92vw);max-height:88vh;overflow:auto;padding:22px 26px;border-radius:20px;background:#fff8e8;border:4px solid #2b1c18;-webkit-overflow-scrolling:touch}
#dl h2{margin:0 0 6px;font-size:22px}#dl p{margin:6px 0 12px;font-weight:500}
#dl button,#dl .f{display:inline-grid;place-items:center;min-height:44px;padding:6px 16px;margin:4px 6px 4px 0;border:3px solid #2b1c18;border-radius:12px;background:#fff;font-weight:700;cursor:pointer}
#dl .go{background:#ffd23f}#dl .x{float:right;margin:0}#dl .f{position:relative;overflow:hidden}#dl .f input{position:absolute;inset:0;opacity:0;font-size:60px;cursor:pointer}
#dl ul{list-style:none;margin:8px 0;padding:0}#dl li{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:2px solid #e4d3b4}#dl li b{flex:1;min-width:0;overflow-wrap:anywhere}#dl li img{width:54px;height:44px;object-fit:contain}
#dl .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}#dl .g button{margin:0;padding:4px}#dl .g img{width:100%;height:44px;object-fit:contain}#dl .g [aria-pressed=true]{background:#ffd23f}
#dl .tap{width:100%;min-height:120px;font-size:22px;background:#ffd9a0;touch-action:none}#dl input[type=range]{width:100%;height:44px}#dl .er{color:#b3261e;font-weight:700}
#dl .bt{display:inline-block;width:18px;height:18px;border-radius:50%;margin-right:8px;background:#e4d3b4;vertical-align:-3px}#dl .bt.on{background:#e94b35}`;
  const button = (sel) => {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    const plus = document.createElement('button'); plus.id = 'plus'; plus.setAttribute('aria-label', '曲を足す(大人用、長押し)'); plus.innerHTML = '<i>曲を<br>足す</i>'; let t0 = 0, raf = 0;
    const end = (ok) => { cancelAnimationFrame(raf); plus.style.setProperty('--h', '0deg'); const v = t0 && performance.now() - t0 >= 800; t0 = 0; if (ok && v) { Snd.wake(); main(); } }, spin = () => { if (!t0) return; plus.style.setProperty('--h', Math.min(360, (performance.now() - t0) / 800 * 360) + 'deg'); raf = requestAnimationFrame(spin); };
    plus.addEventListener('pointerdown', (e) => { e.preventDefault(); try { plus.setPointerCapture(e.pointerId); } catch (x) { /* ない */ } t0 = performance.now(); spin(); }); plus.addEventListener('pointerup', () => end(1)); plus.addEventListener('pointercancel', () => end(0));
    sel.append(plus);
  };

  return { load, file, plan, open: main, add, button, PICS, get list() { return list; } };
})();
