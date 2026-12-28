'use strict';
// 音源から、拍の速さと位置をしらべる。端末の中だけで計算し、結果は端末の外へ出さない
const Beat = (() => {
  const HOP_SEC = .01, N = 1024;

  // 実数の列の、周波数ごとの大きさ(FFT)
  const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), win = new Float32Array(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  const re = new Float32Array(N), im = new Float32Array(N);
  const fft = () => {
    for (let i = 1, j = 0; i < N; i++) {
      let b = N >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const half = len >> 1, st = N / len;
      for (let i = 0; i < N; i += len) for (let k = 0; k < half; k++) {
        const c = cos[k * st], s = sin[k * st], a = i + k, b = a + half;
        const xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  };

  // 音の立ち上がりの強さ。10ミリ秒ごと。low は低い音(たいこやベース)だけ
  const onset = (x, sr) => {
    const hop = sr * HOP_SEC, n = Math.max(0, Math.floor((x.length - N) / hop)), all = new Float32Array(n), low = new Float32Array(n);
    let prev = new Float32Array(N / 2), now = new Float32Array(N / 2);
    const lowBin = Math.ceil(180 / (sr / N));
    for (let f = 0; f < n; f++) {
      const at = Math.round(f * hop);
      for (let i = 0; i < N; i++) { re[i] = x[at + i] * win[i]; im[i] = 0; }
      fft();
      let a = 0, l = 0;
      for (let k = 0; k < N / 2; k++) {
        const m = Math.log1p(1000 * Math.hypot(re[k], im[k]) / N), d = m - prev[k];
        now[k] = m;
        if (d > 0 && f) { a += d; if (k <= lowBin) l += d; }
      }
      all[f] = a; low[f] = l;
      [prev, now] = [now, prev];
    }
    return { all: flat(all), low: flat(low) };
  };
  // まわり0.5秒の平均を引き、大きさをそろえる
  const flat = (o) => {
    const n = o.length, r = new Float32Array(n), w = 25;
    let sum = 0, sq = 0;
    for (let i = 0; i < Math.min(w, n); i++) sum += o[i];
    for (let i = 0; i < n; i++) {
      if (i + w < n) sum += o[i + w];
      if (i - w - 1 >= 0) sum -= o[i - w - 1];
      r[i] = Math.max(0, o[i] - sum / (Math.min(n - 1, i + w) - Math.max(0, i - w) + 1));
      sq += r[i] * r[i];
    }
    const k = 1 / (Math.sqrt(sq / Math.max(1, n)) || 1);
    for (let i = 0; i < n; i++) r[i] *= k;
    return r;
  };

  // 速さ(1分間の拍)。歩く速さ(120)に近いものを少しだけ優先する
  const tempo = (o) => {
    let best = 0, bpm = 120;
    for (let b = 70; b <= 180; b += .25) {
      let score = 0;
      for (const [mul, g] of [[1, 1], [2, .5]]) {
        const w = 2 * Math.PI * b * mul / 60 * HOP_SEC;
        let c = 0, s = 0;
        for (let i = 0; i < o.length; i++) if (o[i]) { c += o[i] * Math.cos(w * i); s += o[i] * Math.sin(w * i); }
        score += g * Math.hypot(c, s);
      }
      score *= Math.exp(-.5 * (Math.log2(b / 120) / .8) ** 2);
      if (score > best) { best = score; bpm = b; }
    }
    return bpm;
  };

  // 拍の位置。立ち上がりの強い所を、だいたい同じ間隔でつないでいく(演奏の速さのゆれにもついていく)
  const track = (o, bpm, tight = 400) => {
    const n = o.length, p = 60 / bpm / HOP_SEC, score = new Float32Array(n), from = new Int32Array(n).fill(-1), smooth = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let j = -4; j <= 4; j++) if (o[i + j]) smooth[i] += o[i + j] * Math.exp(-.5 * (j / 2) ** 2);
    const lo = Math.round(p * .6), hi = Math.round(p * 1.6);
    for (let i = 0; i < n; i++) {
      let b = 0, k = -1;
      for (let d = lo; d <= hi && d <= i; d++) { const v = score[i - d] - tight * Math.log(d / p) ** 2; if (v > b) { b = v; k = i - d; } }
      score[i] = smooth[i] + b; from[i] = k;
    }
    let e = n - 1;
    for (let i = Math.max(0, n - Math.round(p * 1.5)); i < n; i++) if (score[i] > score[e]) e = i;
    const t = [];
    for (; e >= 0; e = from[e]) t.push(e * HOP_SEC);
    return t.reverse();
  };
  // 前後3拍にあてはめた直線の上に置き直して、1拍ずつのふらつきを取る
  const even = (t) => t.map((_, i) => {
    const a = Math.max(0, i - 3), b = Math.min(t.length - 1, i + 3), m = b - a + 1;
    let sx = 0, sy = 0, xx = 0, xy = 0;
    for (let k = a; k <= b; k++) { sx += k; sy += t[k]; xx += k * k; xy += k * t[k]; }
    const den = m * xx - sx * sx, g = den ? (m * xy - sx * sy) / den : 0;
    return (sy - g * sx) / m + g * i;
  });

  // 4拍のうち、低い音がいちばん強く入る拍を「1」とみなす
  const first = (low, t) => {
    const v = [0, 0, 0, 0];
    t.forEach((q, i) => { const c = Math.round(q / HOP_SEC); let m = 0; for (let j = -3; j <= 3; j++) m = Math.max(m, low[c + j] || 0); v[i % 4] += m; });
    return v.indexOf(Math.max(...v));
  };

  // 分析の窓の真ん中までのずれ。立ち上がりは、窓に入り始めてすぐに見つかる
  const finish = (o, bpm, sr) => {
    const t = even(track(o.all, bpm)), lag = N / sr * .62;
    return { bpm: Math.round(bpm * 10) / 10, beats: t.map((q) => Math.round((q + lag) * 1000) / 1000), one: first(o.low, t) };
  };
  const find = (x, sr) => { const o = onset(x, sr); return finish(o, tempo(o.all), sr); };

  // 大人がたたいた時刻(秒)から合わせ直す。速さと位置はたたいた所を信じ、曲全体へ広げる
  const tapped = (taps, len) => {
    const n = taps.length, k = taps.map((_, i) => i), mx = (n - 1) / 2, my = taps.reduce((a, b) => a + b, 0) / n;
    const p = k.reduce((a, i) => a + (i - mx) * (taps[i] - my), 0) / k.reduce((a, i) => a + (i - mx) ** 2, 0);
    let t0 = my - mx * p, one = 0;
    while (t0 - p >= 0) { t0 -= p; one++; }
    const beats = [];
    for (let t = t0; t < len; t += p) if (t >= 0) beats.push(Math.round(t * 1000) / 1000);
    return { bpm: Math.round(600 / p) / 10, beats, one: one % 4 };
  };
  // たたいた速さを手がかりに、音の立ち上がりへ合わせる
  const guided = (x, sr, taps) => {
    const r = tapped(taps, x.length / sr), o = onset(x, sr);
    let bpm = r.bpm, best = -1;
    for (let b = r.bpm * .96; b <= r.bpm * 1.04; b += .1) { let c = 0, s = 0; const w = 2 * Math.PI * b / 60 * HOP_SEC; for (let i = 0; i < o.all.length; i++) { c += o.all[i] * Math.cos(w * i); s += o.all[i] * Math.sin(w * i); } if (Math.hypot(c, s) > best) { best = Math.hypot(c, s); bpm = b; } }
    // 曲の拍が、たたいた所から大きくずれる(裏の拍に乗る)時は、たたいた位置のほうを使う
    const g = finish(o, bpm, sr), p = 60 / bpm, off = taps.map((t) => { const q = g.beats.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a, 1e9); return t - q; }).sort((a, b) => a - b)[taps.length >> 1];
    if (Math.abs(off) > p * .25) g.beats = g.beats.map((t) => Math.round((t + off) * 1000) / 1000).filter((t) => t >= 0);
    const near = g.beats.reduce((a, t, i) => Math.abs(t - taps[0]) < Math.abs(g.beats[a] - taps[0]) ? i : a, 0);
    g.one = near % 4;
    return g;
  };

  // 音の大きさ(静かな所は除く)から、ほかの曲とそろえるための倍率を出す
  const gain = (x) => {
    const w = 4096, L = [];
    let peak = 0;
    for (let i = 0; i + w <= x.length; i += w) { let s = 0; for (let k = 0; k < w; k++) { const v = x[i + k]; s += v * v; if (Math.abs(v) > peak) peak = Math.abs(v); } L.push(s / w); }
    const mean = L.reduce((a, b) => a + b, 0) / (L.length || 1), loud = L.filter((v) => v > mean * .1), rms = Math.sqrt(loud.reduce((a, b) => a + b, 0) / (loud.length || 1));
    return Math.min(.13 / (rms || .13), 1.1 / (peak || 1), 6);
  };
  // 鳴り始める所(秒)
  const head = (x, sr) => { let i = 0; while (i < x.length && Math.abs(x[i]) < .012) i++; return i < x.length ? i / sr : 0; };

  return { find, guided, tapped, gain, head };
})();
if (typeof module !== 'undefined') module.exports = Beat;
