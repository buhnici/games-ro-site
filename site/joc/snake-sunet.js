// ==== Snake — sunetele (v1, 24.12.2026) ====
// Ce se aude într-o grădină, aproape de pământ: solzi pe țărână, un fruct care cade și se sparge în dinți, o nuia care plesnește. Fără bipuri: niciun ton nu stă singur, iar fiecare e făcut din zgomot de frunze, de lemn și de zeamă.
// Se sintetizează pe loc, cu `creeazaSunet` din grafica-comun.js; niciun fișier audio, în afara muzicii.
const intre = (a, b) => a + Math.random() * (b - a);

/** Cât de zemos (0–1) și cât de tare (0–1) e fiecare fruct sub dinți. */
const FEL = { mar: [0.45, 1], gutuie: [0.3, 0.95], para: [0.75, 0.6], pruna: [0.85, 0.3], caisa: [0.8, 0.3], piersica: [0.95, 0.3], capsuna: [0.8, 0.25], cirese: [0.9, 0.35], strugure: [1, 0.35] };

export function creeazaSunete(S) {
  let fosnit = 0;
  /** Un pocnet de lemn: două moduri scurte peste o plesnitură uscată. */
  function lemn(f, v, cand) { S.fosnet(0.018, 0.5 * v, { f0: 3800, f1: 1400, q: 0.7, cand, atac: 0.001, sala: 0.15 }); for (const [r, a, d] of [[1, 0.24, 0.055], [2.71, 0.13, 0.032], [4.9, 0.06, 0.02]]) S.ton(f * r * intre(0.97, 1.03), d, a * v, { cand, tip: "triangle", f1: f * r * 0.86, atac: 0.001, sala: 0.12 }); }
  return {
    /** Corpul trage țărâna la viraj: un foșnet moale, din alt loc de fiecare dată. */
    viraj(lungime) { const t = performance.now(), des = t - fosnit < 260 ? 0.55 : 1, v = (0.045 + 0.0011 * Math.min(40, lungime)) * des; fosnit = t; S.fosnet(intre(0.12, 0.17), v, { f0: intre(1700, 2300), f1: intre(780, 1050), q: 0.7, atac: 0.035 }); S.fosnet(0.09, v * 0.5, { tip: "highpass", f0: 4600, f1: 3600, q: 0.3, atac: 0.03, cand: 0.02 }); },
    /** Mușcătura: coaja cedează, apoi zeama. */
    mancat(fel) {
      const [z, t] = FEL[fel] || FEL.mar; S.fosnet(0.03 + 0.02 * t, 0.16 + 0.24 * t, { f0: 1500 + 1500 * t, f1: 620, q: 0.8, atac: 0.002 }); if (t > 0.5) S.fosnet(0.035, 0.16 * t, { f0: 2600, f1: 900, q: 0.9, cand: 0.045, atac: 0.002 });
      S.fosnet(0.11, 0.20 * z, { tip: "lowpass", f0: 1150, f1: 260, q: 5, cand: 0.035, atac: 0.014 }); S.fosnet(0.07, 0.12 * z, { tip: "bandpass", f0: 520, f1: 1300, q: 4.5, cand: 0.10, atac: 0.02 }); S.ton(intre(150, 175), 0.07, 0.16, { cand: 0.01, f1: 84, atac: 0.004 });
    },
    /** Fructul nou atinge pământul: un „puf” scurt, cât să te întorci spre el. */
    cade(fel) { const [, t] = FEL[fel] || FEL.mar; S.ton(intre(112, 128), 0.075, 0.13 + 0.05 * t, { f1: 62, atac: 0.002 }); S.fosnet(0.06, 0.075, { tip: "lowpass", f0: 900, f1: 220, atac: 0.003 }); },
    /** Nuiaua plesnește, câteva fire mai trosnesc, apoi cade țărâna. */
    gard() { S.ton(96, 0.13, 0.42, { f1: 48, atac: 0.002, sala: 0.1 }); lemn(620, 1, 0.012); lemn(840, 0.55, 0.075); lemn(1120, 0.3, 0.15); lemn(760, 0.2, 0.27); S.fosnet(0.42, 0.13, { tip: "lowpass", f0: 1900, f1: 300, cand: 0.05, atac: 0.02 }); S.fosnet(0.5, 0.035, { tip: "highpass", f0: 5200, f1: 4200, cand: 0.12, atac: 0.10 }); },
    /** Se încolăcește: corpul lui frecat de el însuși și de pământ. */
    incolacit() { S.ton(110, 0.11, 0.26, { f1: 58, atac: 0.003 }); S.fosnet(0.40, 0.17, { f0: 1500, f1: 520, q: 0.7, atac: 0.05 }); S.fosnet(0.30, 0.08, { f0: 2300, f1: 1100, q: 0.8, cand: 0.16, atac: 0.06 }); },
    /** Recordul: o treaptă caldă, pe corzi ciupite moale, cu un strop de aer. */
    record(cand = 0) { [[261.63, 0], [329.63, 0.13], [392, 0.26], [523.25, 0.42]].forEach(([f, t]) => S.coarda(f, 0.17, { cand: cand + t, moale: 0.85, dur: 1.5, sala: 0.6 })); S.coarda(130.81, 0.14, { cand, moale: 0.95, dur: 1.8, sala: 0.5 }); },
    /** Rar, o pasăre de departe: două-trei triluri scurte, abia auzite, trecute prin ecoul grădinii. */
    pasare() { const f = intre(2300, 3000), n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const c = i * intre(0.13, 0.17); S.ton(f * intre(0.97, 1.04), 0.09, 0.0065, { cand: c, f1: f * 1.22, atac: 0.03, sala: 1.1 }); S.fosnet(0.08, 0.004, { f0: f, f1: f * 1.2, q: 9, cand: c, atac: 0.03, sala: 0.8 }); } },
  };
}
