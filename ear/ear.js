// 合言葉を聞きとる係(別の糸で動く)。日本語の音声認識 chibi-asr を iPad の中だけで動かし、読みが「ママダイスキ」に近いかを見る。声は送らない、残さない
import init, * as A from './chibi_asr.js';
/* 聞きとった読み(カタカナ)が、合言葉「ママダイスキ」にどれだけ近いか。0 = 同じ。
   小さい子の言い方(ダイチュキ、ダイシュキ、マンマ)や、聞きまちがい(マモダイスキ)を近いとみなす。 */
var Near = (function () {
  var V = 'aiueo', T = {}, rows = {
    'アイウエオ': '', 'カキクケコ': 'k', 'ガギグゲゴ': 'g', 'サシスセソ': 's', 'ザジズゼゾ': 'z', 'タチツテト': 't', 'ダヂヅデド': 'd',
    'ナニヌネノ': 'n', 'ハヒフヘホ': 'h', 'バビブベボ': 'b', 'パピプペポ': 'p', 'マミムメモ': 'm', 'ラリルレロ': 'r' };
  for (var r in rows) for (var i = 0; i < 5; i++) T[r[i]] = [rows[r], V[i]];
  T['ヤ'] = ['y', 'a']; T['ユ'] = ['y', 'u']; T['ヨ'] = ['y', 'o']; T['ワ'] = ['w', 'a']; T['ヲ'] = ['', 'o']; T['ヴ'] = ['b', 'u'];
  T['シ'][0] = T['チ'][0] = 'c'; T['ツ'][0] = 'c'; T['ジ'][0] = T['ヂ'][0] = 'j';
  var SM = { 'ャ': 'a', 'ュ': 'u', 'ョ': 'o', 'ァ': 'a', 'ィ': 'i', 'ゥ': 'u', 'ェ': 'e', 'ォ': 'o' };
  function ph(s) {
    var o = [];
    s = s.replace(/[ぁ-ゖ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 96); });
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (SM[c]) { if (o.length) o[o.length - 1] = SM[c]; continue; }
      if (c === 'ン') { o.push('n'); continue; }
      var t = T[c]; if (!t) continue;                       // ー、ッ、記号はとばす
      if (t[0]) o.push(t[0]);
      if (t[0] || o[o.length - 1] !== t[1]) o.push(t[1]);
    }
    return o;
  }
  var G = ['mnbwp', 'drnt', 'scjzt', 'kgtc', 'hsk'];
  function sub(a, b) {
    if (a === b) return 0;
    var x = V.indexOf(a) >= 0, y = V.indexOf(b) >= 0;
    if (x !== y) return 1.2;
    if (x) return .5;
    for (var i = 0; i < G.length; i++) if (G[i].indexOf(a) >= 0 && G[i].indexOf(b) >= 0) return .35;
    return 1;
  }
  function dist(a, b) {                                     // 前後のよけいな言葉は軽く数える
    var n = a.length, m = b.length, D = [], i, j;
    for (i = 0; i <= n; i++) { D[i] = []; for (j = 0; j <= m; j++) {
      if (!i) D[i][j] = j; else if (!j) D[i][j] = D[i - 1][0] + .2;
      else D[i][j] = Math.min(D[i - 1][j - 1] + sub(a[i - 1], b[j - 1]), D[i - 1][j] + (j < m ? .6 : .2), D[i][j - 1] + 1);
    } }
    return D[n][m] / m;
  }
  var K = ['ママダイスキ', 'ママダイチュキ', 'マンマダイスキ'].map(ph);
  return { ph: ph, of: function (s) { var a = ph(s); return a.length ? Math.min.apply(null, K.map(function (k) { return dist(a, k); })) : 1; } };
})();

const RATE = [1, 1.3];  // 小さい子の声は高く、のどが短いので、少し遅くして大人の声に近づけたものも聞く
let R = null;
const ready = (async () => { await init({ module_or_path: new URL('./chibi_asr_bg.wasm', import.meta.url) }); const r = await fetch(new URL('./chibi-asr-1d64ede8.gguf', import.meta.url)); if (!r.ok) throw new Error('model ' + r.status); const b = new Uint8Array(await r.arrayBuffer()), at = A.reserve(b.length); new Uint8Array(A.wasm_memory().buffer).set(b, at); R = A.Recognizer.from_reserved(); })();
// sr から 16kHz へ。slow 倍に引きのばす
const to16 = (x, sr, slow) => { const st = sr / 16000 / slow, c = Math.min(1, 1 / st) * .94, W = Math.ceil(12 / c), n = Math.floor(x.length / st), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * st, a = Math.max(0, Math.ceil(p - W)), b = Math.min(x.length - 1, Math.floor(p + W)); let s = 0; for (let k = a; k <= b; k++) { const d = k - p, z = Math.PI * d * c; s += x[k] * (Math.abs(z) < 1e-6 ? 1 : Math.sin(z) / z) * (.5 + .5 * Math.cos(Math.PI * d / W)); } y[i] = s * c; } return y; };
const kana = (s) => s.replace(/大/g, 'ダイ').replace(/好/g, 'ス').replace(/生/g, 'ナマ').replace(/桃/g, 'モモ');
const far = (o) => { let d = Near.of(o.kana || ''); for (const c of o.cands || []) if (!/[一-龠]/.test(c[0].replace(/[大好生桃]/g, ''))) d = Math.min(d, Near.of(kana(c[0]))); return d; };
self.onmessage = async (e) => { const { id, x, sr, lim } = e.data; try { await ready; if (!x) { postMessage({ id, ok: true }); return; } let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); const g = m > 0 ? .5 / m : 0; let best = { d: 9, kana: '' }; for (const r of RATE) { const y = to16(x, sr, r), z = new Int16Array(y.length); for (let i = 0; i < z.length; i++) z[i] = Math.max(-32768, Math.min(32767, y[i] * g * 32767)); const o = JSON.parse(R.recognize(z)), d = far(o); if (d < best.d) best = { d, kana: o.kana }; if (d <= lim) break; } postMessage({ id, ...best }); } catch (err) { postMessage({ id, err: String(err && err.message || err) }); } };
ready.catch(() => { });
