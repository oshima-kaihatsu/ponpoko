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
<p>CDや購入した曲の音源ファイル(MP3、AAC、WAVなど)を選ぶと、たいこで遊べます。曲はこのiPadの中だけにしまい、外へは送りません。${MAX}秒より長い曲は、使う所を選べます。</p>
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

  return { load, file, plan, open: main, add, PICS, get list() { return list; } };
})();
