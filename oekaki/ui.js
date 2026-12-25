'use strict';
// 全部のゲームで同じ見た目にするボタン。字が読めなくてもわかるように、行き先の絵そのものを大きく見せ、しるしを重ねる。左上はいつも「1つ戻る」
const UI = (() => {
  const DIR = document.currentScript.src.replace(/[^/]*$/, ''), A = (n) => DIR + '../ui/' + n + '.webp', im = (u) => `<img src="${u}" alt="" draggable="false">`;
  for (const n of ['plate', 'plate-gold', 'arrow-back', 'arrow-next', 'arrow-again']) new Image().src = A(n);
  // --tp / --bt: 上と下の、ボタンを置いてよい所。まとめたアプリ(html.in)では、上にのれんが 3.8vw だけ下がっている
  const st = document.createElement('style'); st.textContent = `
:root{--tp:max(calc(var(--u)*2.8),calc(env(safe-area-inset-top,0px) + var(--u)*1));--bt:max(calc(var(--u)*2.8),calc(env(safe-area-inset-bottom,0px) + var(--u)*1.2));--sd:calc(var(--u)*3)}
:root.in{--tp:calc(3.8vw + var(--u)*1.3)}
.b,button.card,.sg,#lv button,#rec,#book{position:relative;box-sizing:border-box;background:none;border:calc(var(--u)*.95) solid transparent;border-image:url(${A('plate')}) 52 fill / calc(var(--u)*2) stretch;border-radius:calc(var(--u)*2.2);box-shadow:0 calc(var(--u)*.75) 0 calc(var(--u)*-.1) rgba(43,20,10,.42)}
.b.big,.b[aria-pressed=true],#lv button[aria-pressed=true],#rec.new,#done.b{background:none;border-image-source:url(${A('plate-gold')})}
#lv button{padding:calc(var(--u)*.35) calc(var(--u)*1.8) calc(var(--u)*.35) calc(var(--u)*1.2)}#lv svg{width:calc(var(--u)*4.4);height:calc(var(--u)*4.4)}#rec,#book{padding:calc(var(--u)*.5) calc(var(--u)*1.6)}
.b[aria-pressed=true]{transform:translateY(calc(var(--u)*-.7)) scale(1.05);box-shadow:0 calc(var(--u)*1.2) 0 calc(var(--u)*-.1) rgba(43,20,10,.42)}
.b{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*.35);flex:none;min-width:calc(var(--u)*11);height:calc(var(--u)*11);padding:0 calc(var(--u)*.4);color:#2b1c18;font-weight:800;font-size:calc(var(--u)*1.6);line-height:1.1;white-space:nowrap;touch-action:manipulation;transition:transform .09s}
.bk{position:relative;display:block;flex:none;font-style:normal;background:url(${A('t-bucket')}) 50%/contain no-repeat}.bk::after{content:"";position:absolute;inset:0;background:var(--k);-webkit-mask:url(${A('t-bucket-p')}) 50%/contain no-repeat;mask:url(${A('t-bucket-p')}) 50%/contain no-repeat}#lv img{width:calc(var(--u)*4.6);height:calc(var(--u)*4.6);object-fit:contain;-webkit-user-drag:none}
.b>svg,.b>.bk,.b>img.ic{width:calc(var(--u)*6.4);height:calc(var(--u)*6.4);flex:none;object-fit:contain;-webkit-user-drag:none}
.b:active{transform:translateY(calc(var(--u)*.6)) scale(.97);box-shadow:0 calc(var(--u)*.2) 0 calc(var(--u)*-.1) rgba(43,20,10,.42)}
.b .pic{position:relative;display:block;width:calc(var(--u)*10.2);height:calc(var(--u)*6.5);border-radius:calc(var(--u)*1.1);overflow:hidden;background:#fff}
.b .pic>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}.b .pic.fit{background:none}.b .pic.fit>img{object-fit:contain}
.b .pic.four{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*.35);background:none}.b .pic.four>*{position:relative;inset:auto;width:100%;height:100%;min-width:0;min-height:0;border-radius:calc(var(--u)*.6);overflow:hidden;object-fit:cover}
.b .mk{position:absolute;width:calc(var(--u)*6);height:calc(var(--u)*6);pointer-events:none}.b .mk img{width:100%;height:100%;display:block;object-fit:contain;-webkit-user-drag:none}
.b .mk.l{left:calc(var(--u)*-2);top:calc(var(--u)*1.2);width:calc(var(--u)*7);height:calc(var(--u)*7)}.b .mk.r{right:calc(var(--u)*-3.4);top:50%;margin-top:calc(var(--u)*-4.6);width:calc(var(--u)*9.2);height:calc(var(--u)*9.2)}.b .mk.c{right:calc(var(--u)*-2.4);top:calc(var(--u)*-2.4)}
.b.big{height:calc(var(--u)*14.6);font-size:calc(var(--u)*2);animation:uinext 1s ease-in-out infinite alternate}.b.big .pic{width:calc(var(--u)*14.4);height:calc(var(--u)*9.6)}
@keyframes uinext{to{transform:translateX(calc(var(--u)*1.1))}}
.b.big .mk.r{animation:uiarr .5s ease-in-out infinite alternate}@keyframes uiarr{from{transform:translateX(calc(var(--u)*-.5))}to{transform:translateX(calc(var(--u)*.6)) scale(1.06)}}
.cy{position:relative;display:block;height:100%;aspect-ratio:400/143;flex:none;font-style:normal}.cy::before,.cy::after{content:"";position:absolute;inset:0;background:url(${A('cray-t')}) 0/100% 100%}.cy::before{background:url(${A('cray-b')}) 0/100% 100%,var(--k);background-blend-mode:multiply;-webkit-mask:url(${A('cray-b')}) 0/100% 100%;mask:url(${A('cray-b')}) 0/100% 100%}
.cy b{position:absolute;z-index:1;left:52%;width:20%;top:0;height:96%;display:grid;place-items:center;font-size:calc(var(--u)*2.7);line-height:1}.b>.cy{height:auto;width:calc(var(--u)*8.2);margin:calc(var(--u)*1.6) 0 calc(var(--u)*1.9);transform:rotate(-42deg)}
.b.tl0{position:fixed;top:var(--tp);left:var(--sd)}.b.tr0{position:fixed;top:var(--tp);right:var(--sd)}`; document.head.append(st);
  const K = { back: ['もどる', 'arrow-back'], home: ['おうち', 'arrow-back'], next: ['つぎ', 'arrow-next'], again: ['もういちど', 'arrow-again'], draw: ['かく', 'mark-draw'], move: ['いく', 'arrow-next'], done: ['できた', 'mark-done'], wall: ['さくひん', 'mark-wall'] };
  const POS = { back: 'l', home: 'l', next: 'r', again: 'c', done: 'c', wall: 'c', draw: 'c', move: 'r' };
  // nt(): 上ののれんが下がっている高さ(px)。plate(): キャンバスの中に、ボタンと同じ木の板を描く
  const AR = {}, art = (n) => { let i = AR[n]; if (!i) { i = AR[n] = new Image(); i.src = A(n); } return i; }, PL = art('plate'); const nt = () => document.documentElement.classList.contains('in') ? innerWidth * .0386 : 0;
  const plate = (g, x, y, w, h, c = 34) => { if (!PL.width) return; const s = 60, q = PL.width - s * 2, X = [x, x + c, x + w - c], W = [c, w - c * 2, c], Y = [y, y + c, y + h - c], Z = [c, h - c * 2, c], P = [0, s, s + q], Q = [s, q, s]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.drawImage(PL, P[i], P[j], Q[i], Q[j], X[i] - .4, Y[j] - .4, W[i] + .8, Z[j] + .8); };
  // ことばを声で言う。先に作っておいた声のファイル(Google TTS、VO)を使い、ないことばは端末に入っている日本語の声で言う
  const VO = {}, sys = (t) => { try { const y = window.speechSynthesis; if (!y) return; const v = y.getVoices().find((q) => q.lang.replace('_', '-') === 'ja-JP'); if (!v) return; y.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = 'ja-JP'; u.pitch = 1.2; u.rate = 1.2; u.volume = 1; y.speak(u); Snd.duck(.5 + t.length * .12); } catch (e) { /* 声が使えない端末 */ } };
  const say = (t) => { if (UI.log) UI.log.push(t); const f = VO[t]; if (!f) { sys(t); return; } try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ない */ } Snd.say(DIR + '../voice/' + f).catch(() => sys(t)); };
  // できた時のほめことば。続けて同じにならない
  let lastP = ''; const PRAISE = ['できた!', 'すごい!', 'やったね!', 'じょうず!', 'ばっちり!', 'さいこう!'], praise = () => { const a = PRAISE.filter((q) => q !== lastP); say(lastP = a[Math.floor(Math.random() * a.length)]); };
  // pic: 行き先の絵。画像の場所、HTML、またはその配列(4つまで)
  const crayon = (k, n) => `<i class="cy" style="--k:${k}">${n ? `<b>${n}</b>` : ''}</i>`, bucket = (k) => `<i class="bk" style="--k:${k}"></i>`, tool = (n) => `<img class="ic" src="${A('t-' + n)}" alt="" draggable="false">`, RAINBOW = 'linear-gradient(180deg,#f2614e 12%,#fcd23f 34%,#6cbf5a 54%,#5aa9e6 74%,#b07fd0 92%)';
  return { crayon, bucket, tool, RAINBOW, say, praise, PRAISE, nt, plate, art, src: A, put(el, k, cls = '', pic) { const [name, icon] = K[k], h = (q) => q.startsWith('<') ? q : im(q); let p = '', m = icon; if (k === 'home') pic = DIR + 'u-home.webp'; if (k === 'done') pic = DIR + 'u-cheer.webp';
    if (pic) p = Array.isArray(pic) ? `<span class="pic four">${pic.slice(0, 4).map(h).join('')}</span>` : `<span class="pic${k === 'done' ? ' fit' : ''}">${h(pic)}</span>`; else m = '';
    el.className = 'b ' + cls; el.innerHTML = (p || `<img class="ic" src="${A(icon)}" alt="" draggable="false">`) + (m ? `<span class="mk ${POS[k]}">${im(A(m))}</span>` : '') + `<span>${name}</span>`; el.setAttribute('aria-label', name); return el; } };
})();
