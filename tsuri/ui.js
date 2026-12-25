'use strict';
// 全部のゲームで同じ見た目にする、絵+ひらがなのボタン。左上はいつも「1つ戻る」
const UI = (() => {
  const st = document.createElement('style'); st.textContent = `
:root{--tp:max(calc(var(--u)*2.8),calc(env(safe-area-inset-top,0px) + var(--u)*1));--bt:max(calc(var(--u)*2.8),calc(env(safe-area-inset-bottom,0px) + var(--u)*1.2));--sd:calc(var(--u)*3)}
.b{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*.3);flex:none;box-sizing:border-box;min-width:calc(var(--u)*10.6);height:calc(var(--u)*10.6);padding:0 calc(var(--u)*1.1);background:#fff8e8;border:calc(var(--u)*.4) solid #2b1c18;border-radius:calc(var(--u)*2.4);box-shadow:0 calc(var(--u)*.6) 0 #2b1c18;color:#2b1c18;font-weight:800;font-size:calc(var(--u)*1.95);line-height:1.1;white-space:nowrap}
.b svg{width:calc(var(--u)*5.8);height:calc(var(--u)*5.8);flex:none}
.b:active{transform:translateY(calc(var(--u)*.5));box-shadow:0 calc(var(--u)*.1) 0 #2b1c18}
.b.big{min-width:calc(var(--u)*13.6);height:calc(var(--u)*13.6);background:#ffc23c;font-size:calc(var(--u)*2.7)}.b.big svg{width:calc(var(--u)*7.4);height:calc(var(--u)*7.4)}
.b.tl0{position:fixed;top:var(--tp);left:var(--sd)}.b.tr0{position:fixed;top:var(--tp);right:var(--sd)}`; document.head.append(st);
  const O = 'stroke="#2b1c18" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"', s = (b) => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`, petal = [0, 72, 144, 216, 288].map((a) => `<circle cx="12" cy="5.400" r="4.300" transform="rotate(${a} 12 12)"/>`).join('');
  const loop = 'M18.600 8.200A7.600 7.600 0 1 0 19.600 13', K = {
    back: ['もどる', s(`<path ${O} fill="#6aa9dd" d="M1.800 12 11 3.200v5h11v7.600H11v5z"/>`)],
    home: ['おうち', s(`<g ${O}><path d="M5 11v10h14V11" fill="#fff"/><path d="M1.500 12.300 12 2.500l10.500 9.800-2.300 1.900L12 6.800l-8.200 7.400z" fill="#ee6a3a"/><path d="M9.700 21v-6h4.600v6z" fill="#c4824a"/></g>`)],
    next: ['つぎ', s(`<path ${O} fill="#ee6a3a" d="M22.200 12 13 3.200v5H2v7.600h11v5z"/>`)],
    again: ['もういちど', s(`<path d="${loop}" fill="none" stroke="#2b1c18" stroke-width="6.200" stroke-linecap="round"/><path ${O} fill="#7fb23a" d="M22.600 2.400v8.800h-8.800z"/><path d="${loop}" fill="none" stroke="#7fb23a" stroke-width="2.900" stroke-linecap="round"/>`)],
    done: ['できた', s(`<g fill="#ff8fa6" ${O}>${petal}</g><circle cx="12" cy="12" r="5" fill="#fff" ${O}/><path d="M9.700 12.200l1.700 1.700 3-3.400" fill="none" stroke="#e2432f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`)],
    wall: ['さくひん', s(`<g ${O}><rect x="2.500" y="7" width="19" height="14.500" rx="1.500" fill="#c98b52"/><rect x="5.500" y="10" width="13" height="8.500" fill="#97d9f5"/><path d="M5.500 18.500l4-4.500 3 3 2.200-2.200 3.800 3.700z" fill="#4aa653"/><path d="M7 7l5-5 5 5" fill="none"/></g>`)] };
  return { put(el, k, cls = '') { el.className = 'b ' + cls; el.innerHTML = K[k][1] + `<span>${K[k][0]}</span>`; el.setAttribute('aria-label', K[k][0]); return el; } };
})();
