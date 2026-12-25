'use strict';
// 全部のゲームで同じ見た目にするボタン。字が読めなくてもわかるように、行き先の絵そのものを大きく見せ、しるしを重ねる。左上はいつも「1つ戻る」
const UI = (() => {
  const st = document.createElement('style'); st.textContent = `
:root{--tp:max(calc(var(--u)*2.8),calc(env(safe-area-inset-top,0px) + var(--u)*1));--bt:max(calc(var(--u)*2.8),calc(env(safe-area-inset-bottom,0px) + var(--u)*1.2));--sd:calc(var(--u)*3)}
.b{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*.35);flex:none;box-sizing:border-box;min-width:calc(var(--u)*10.6);height:calc(var(--u)*10.6);padding:0 calc(var(--u)*.8);background:#fff8e8;border:calc(var(--u)*.4) solid #2b1c18;border-radius:calc(var(--u)*2.2);box-shadow:0 calc(var(--u)*.6) 0 #2b1c18;color:#2b1c18;font-weight:800;font-size:calc(var(--u)*1.6);line-height:1.1;white-space:nowrap;touch-action:manipulation}
.b>svg{width:calc(var(--u)*6);height:calc(var(--u)*6);flex:none}
.b:active{transform:translateY(calc(var(--u)*.5));box-shadow:0 calc(var(--u)*.1) 0 #2b1c18}
.b .pic{position:relative;display:block;width:calc(var(--u)*10.5);height:calc(var(--u)*7);border-radius:calc(var(--u)*1.1);overflow:hidden;background:#fff}
.b .pic>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}.b .pic.fit{background:none}.b .pic.fit>img{object-fit:contain}
.b .pic.four{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*.35);background:none}.b .pic.four>*{position:relative;inset:auto;width:100%;height:100%;min-width:0;min-height:0;border-radius:calc(var(--u)*.6);overflow:hidden;object-fit:cover}
.b .mk{position:absolute;width:calc(var(--u)*5);height:calc(var(--u)*5);pointer-events:none}.b .mk svg{width:100%;height:100%;display:block;overflow:visible}
.b .mk.l{left:calc(var(--u)*-1.2);top:calc(var(--u)*2)}.b .mk.r{right:calc(var(--u)*-2.4);top:50%;transform:translateY(-50%);width:calc(var(--u)*7);height:calc(var(--u)*7)}.b .mk.c{right:calc(var(--u)*-1.6);top:calc(var(--u)*-1.4)}
.b.big{height:calc(var(--u)*14);background:#ffc23c;font-size:calc(var(--u)*2);animation:uinext 1s ease-in-out infinite alternate}.b.big .pic{width:calc(var(--u)*15);height:calc(var(--u)*10)}
@keyframes uinext{to{transform:translateX(calc(var(--u)*1.1))}}
.b.tl0{position:fixed;top:var(--tp);left:var(--sd)}.b.tr0{position:fixed;top:var(--tp);right:var(--sd)}`; document.head.append(st);
  const O = 'stroke="#2b1c18" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"', s = (b) => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`, petal = [0, 72, 144, 216, 288].map((a) => `<circle cx="12" cy="5.400" r="4.300" transform="rotate(${a} 12 12)"/>`).join('');
  const loop = 'M18.600 8.200A7.600 7.600 0 1 0 19.600 13', K = {
    back: ['もどる', s(`<path ${O} fill="#6aa9dd" d="M1.800 12 11 3.200v5h11v7.600H11v5z"/>`)],
    home: ['おうち', s(`<g ${O}><path d="M5 11v10h14V11" fill="#fff"/><path d="M1.500 12.300 12 2.500l10.500 9.800-2.300 1.900L12 6.800l-8.200 7.400z" fill="#ee6a3a"/><path d="M9.700 21v-6h4.600v6z" fill="#c4824a"/></g>`)],
    next: ['つぎ', s(`<path ${O} fill="#ee6a3a" d="M22.200 12 13 3.200v5H2v7.600h11v5z"/>`)],
    again: ['もういちど', s(`<path d="${loop}" fill="none" stroke="#2b1c18" stroke-width="6.200" stroke-linecap="round"/><path ${O} fill="#7fb23a" d="M22.600 2.400v8.800h-8.800z"/><path d="${loop}" fill="none" stroke="#7fb23a" stroke-width="2.900" stroke-linecap="round"/>`)],
    draw: ['かく', s(`<g transform="rotate(45 12 12)" ${O}><path d="M9 6 12 0l3 6z" fill="#fcd23f"/><rect x="7.500" y="6" width="9" height="17" rx="1.500" fill="#fcd23f"/></g>`)],
    move: ['いく', s(`<path ${O} fill="#ee6a3a" d="M22.200 12 13 3.200v5H2v7.600h11v5z"/>`)],
    done: ['できた', s(`<g fill="#ff8fa6" ${O}>${petal}</g><circle cx="12" cy="12" r="5" fill="#fff" ${O}/><path d="M9.700 12.200l1.700 1.700 3-3.400" fill="none" stroke="#e2432f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`)],
    wall: ['さくひん', s(`<g ${O}><rect x="2.500" y="7" width="19" height="14.500" rx="1.500" fill="#c98b52"/><rect x="5.500" y="10" width="13" height="8.500" fill="#97d9f5"/><path d="M5.500 18.500l4-4.500 3 3 2.200-2.200 3.800 3.700z" fill="#4aa653"/><path d="M7 7l5-5 5 5" fill="none"/></g>`)] };
  const DIR = document.currentScript.src.replace(/[^/]*$/, ''), im = (u) => `<img src="${u}" alt="" draggable="false">`, POS = { back: 'l', home: 'l', next: 'r', again: 'c', done: 'c', wall: 'c', draw: 'c', move: 'r' };
  // 押した時に、ことばを声で言う(端末に入っている日本語の声。なければ何もしない)
  const say = (t) => { try { const y = window.speechSynthesis; if (!y) return; const v = y.getVoices().find((q) => q.lang.replace('_', '-') === 'ja-JP'); if (!v) return; y.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = 'ja-JP'; u.pitch = 1.25; u.rate = .95; u.volume = .9; y.speak(u); } catch (e) { /* 声が使えない端末 */ } };
  // pic: 行き先の絵。画像の場所、HTML、またはその配列(4つまで)
  return { say, put(el, k, cls = '', pic) { const [name, icon] = K[k], h = (q) => q.startsWith('<') ? q : im(q); let p = '', m = k === 'home' ? K.back[1] : icon; if (k === 'home') pic = DIR + 'u-home.webp'; if (k === 'done') pic = DIR + 'u-cheer.webp';
    if (pic) p = Array.isArray(pic) ? `<span class="pic four">${pic.slice(0, 4).map(h).join('')}</span>` : `<span class="pic${k === 'done' ? ' fit' : ''}">${h(pic)}</span>`; else m = '';
    el.className = 'b ' + cls; el.innerHTML = (p || icon) + (m ? `<span class="mk ${POS[k]}">${m}</span>` : '') + `<span>${name}</span>`; el.setAttribute('aria-label', name); return el; } };
})();
