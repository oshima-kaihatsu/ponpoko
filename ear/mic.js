// マイクの音をためて渡す。音の糸で動くので、画面の動きが重い時も声がとぎれない
registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1920); this.n = 0; }
  process(i) { const c = i[0] && i[0][0]; if (c) for (let k = 0; k < c.length; k++) { this.b[this.n++] = c[k]; if (this.n === this.b.length) { this.port.postMessage(this.b); this.b = new Float32Array(1920); this.n = 0; } } return true; }
});
