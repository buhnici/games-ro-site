// ==== Derby — sunetul, sintetizat în browser (v1, 24.12.2026) ====
// Tribuna, fluierul, mingea și toba sunt zgomot filtrat și oscilatoare. Niciun fișier audio.
import { clamp } from "./derby.js?v=1";
export const Sunet = {
  ac: null, pornit: true, niv: 0, tT: 0, bataie: 0,
  init() {
    if (this.ac) { if (this.ac.state === "suspended") this.ac.resume(); return; } const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; const ac = (this.ac = new A()), g = (this.iesire = ac.createGain()), co = ac.createDynamicsCompressor(); g.gain.value = this.pornit ? .8 : 0; g.connect(co).connect(ac.destination);
    const n = ac.sampleRate * 4, b = (this.zgomot = ac.createBuffer(2, n, ac.sampleRate)); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let p = 0; for (let i = 0; i < n; i++) { p = p * .94 + (Math.random() * 2 - 1) * .24; d[i] = p + (Math.random() * 2 - 1) * .16; } for (let i = 0; i < 2000; i++) { const k = i / 2000; d[n - 2000 + i] = d[n - 2000 + i] * (1 - k) + d[i] * k; } }
    const strat = (f, q, v) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = "bandpass"; fl.frequency.value = f; fl.Q.value = q; const k = ac.createGain(); k.gain.value = v; s.connect(fl).connect(k).connect(g); s.start(0, Math.random() * 3); return { k, fl }; }; this.jos = strat(420, .6, 0); this.sus = strat(1050, .9, 0); this.strig = strat(700, 1.6, 0);
  },
  porneste(da) { this.pornit = da; if (this.iesire) this.iesire.gain.setTargetAtTime(da ? .8 : 0, this.ac.currentTime, .05); },
  /** Tribuna: tensiunea 0…1 se aude în volum și în culoare. */
  tribuna(tens, dt, viu = true) {
    const ac = this.ac; if (!ac) return; const t = ac.currentTime; this.niv += (tens - this.niv) * Math.min(1, dt * 2.2); const n = this.niv, v = viu ? 1 : .35; this.jos.k.gain.setTargetAtTime((.10 + .16 * n) * v, t, .2); this.sus.k.gain.setTargetAtTime((.018 + .10 * n * n) * v, t, .2); this.sus.fl.frequency.setTargetAtTime(900 + 500 * n, t, .3);
    if (viu) { this.tT -= dt; if (this.tT <= 0) { const R = [1, 0, 1, 0, 1, 1, 1, 0], i = this.bataie++ % 32; this.tT = .27; if (i < 24 && R[i % 8]) { this.toba(.10); if (i >= 8) this.palme(.035); } } }
  },
  env(g, v, a, d, t = this.ac.currentTime) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); },
  ton(f0, f1, v, a, d, tip = "sine", t = this.ac.currentTime) { const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = tip; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); this.env(g, v, a, d, t); o.connect(g).connect(this.iesire); o.start(t); o.stop(t + a + d + .05); },
  fas(f, q, v, a, d, tip = "bandpass") { const s = this.ac.createBufferSource(), fl = this.ac.createBiquadFilter(), g = this.ac.createGain(); s.buffer = this.zgomot; fl.type = tip; fl.frequency.value = f; fl.Q.value = q; this.env(g, v, a, d); s.connect(fl).connect(g).connect(this.iesire); s.start(0, Math.random() * 2); s.stop(this.ac.currentTime + a + d + .1); },
  toba(v) { this.ton(105, 58, v, .004, .22); }, palme(v) { this.fas(1500, 1.2, v * 3, .003, .07); },
  minge(forta) { if (!this.ac) return; const k = clamp(forta / 28, .15, 1); this.ton(190 + 60 * k, 70, .30 * k + .05, .002, .09 + .05 * k); this.fas(1900, .8, .30 * k, .002, .05); },
  atinge() { if (this.ac) this.ton(170, 90, .035, .002, .05); },
  bara() { if (!this.ac) return; this.ton(1180, 1150, .22, .002, .7); this.ton(2630, 2600, .10, .002, .45); }, plasa() { if (this.ac) this.fas(3200, .6, .35, .01, .35, "highpass"); },
  fluier(n = 1, lung = .22) { if (!this.ac) return; for (let i = 0; i < n; i++) { const t = this.ac.currentTime + i * (lung + .13), d = i === n - 1 && n > 1 ? lung * 2.4 : lung, o = this.ac.createOscillator(), l = this.ac.createOscillator(), lg = this.ac.createGain(), g = this.ac.createGain(); o.type = "square"; o.frequency.value = 2850; l.frequency.value = 38; lg.gain.value = 190; l.connect(lg).connect(o.frequency); const f = this.ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2900; f.Q.value = 3; this.env(g, .13, .012, d, t); o.connect(f).connect(g).connect(this.iesire); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); } },
  gol(al) { if (!this.ac) return; const t = this.ac.currentTime, k = this.strig.k.gain; k.cancelScheduledValues(t); k.setTargetAtTime(al ? .62 : .16, t, .12); k.setTargetAtTime(0, t + (al ? 2.6 : .8), al ? 1.3 : .5); this.niv = al ? 1.5 : .2; if (al) for (let i = 0; i < 10; i++) this.ton(230 + Math.random() * 260, 300 + Math.random() * 260, .012, .12, 1.6 + Math.random(), "sawtooth"); },
  oftat() { if (!this.ac) return; const t = this.ac.currentTime, k = this.strig.k.gain; k.cancelScheduledValues(t); k.setTargetAtTime(.30, t, .08); k.setTargetAtTime(0, t + .5, .45); },
  meniu(sus = true) { if (this.ac) this.ton(sus ? 520 : 380, sus ? 780 : 300, .05, .004, .08, "triangle"); },
};
