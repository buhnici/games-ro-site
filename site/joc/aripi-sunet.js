// Aripi: sunetele, toate sintetizate cu `creeazaSunet` din grafica-comun.js. Pene și aer: aproape totul e foșnet moale, iar puținele tonuri au mereu altceva sub ele, ca să nu sune a semnal.
const intre = (a, b) => a + Math.random() * (b - a);
/** Notele punctelor: o gamă pentatonică pe Re, urcată și coborâtă ca o melodie de fluier. */
const NOTE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 493.88, 440, 369.99, 440, 329.63, 369.99];

export function creeazaSunete(S) {
  let tGreier = 0.6;
  /** O lovitură scurtă de lemn uscat: ciocul berzei. */
  const clamp = (cand, v) => { const f = intre(0.94, 1.07); S.fosnet(0.022, 0.5 * v, { f0: 2300 * f, f1: 1150 * f, q: 2.6, cand, atac: 0.0008, sala: 0.3 }); S.fosnet(0.036, 0.36 * v, { f0: 980 * f, f1: 560 * f, q: 3.4, cand, atac: 0.001, sala: 0.22 }); };
  return {
    /** O bătaie: aerul împins în jos, apoi vârfurile penelor. Încet, puțin altfel de fiecare dată. */
    bate() { const v = intre(0.8, 1.1), k = intre(0.88, 1.14); S.fosnet(0.19, 0.46 * v, { tip: "lowpass", f0: 300 * k, f1: 760 * k, q: 0.4, atac: 0.035 }); S.fosnet(0.15, 0.17 * v, { f0: 980 * k, f1: 430 * k, q: 0.6, cand: 0.03, atac: 0.03 }); S.fosnet(0.08, 0.05 * v, { f0: 3100 * k, f1: 1700 * k, q: 0.8, cand: 0.055, atac: 0.02 }); },
    /** O trecere: o notă caldă, de fluier, cu puțin aer în ea. */
    punct(n) { const f = NOTE[(n - 1) % NOTE.length]; S.ton(f, 0.62, 0.075, { atac: 0.03, sala: 0.7 }); S.ton(f * 2, 0.4, 0.016, { atac: 0.045, sala: 0.7 }); S.ton(f / 2, 0.5, 0.045, { tip: "triangle", atac: 0.03, sala: 0.4 }); S.fosnet(0.22, 0.012, { f0: f * 4, f1: f * 3, q: 2.2, atac: 0.03, sala: 0.5 }); },
    /** Barza atinge ceva: frunziș, crengi sau pământ. */
    lovitura(cauza) {
      const sec = cauza === "pamant"; if (!sec) { S.fosnet(0.42, 0.24, { f0: 3600, f1: 1200, q: 0.5, atac: 0.006, sala: 0.25 }); S.fosnet(0.6, 0.09, { f0: 5200, f1: 2300, q: 0.7, cand: 0.05, atac: 0.05, sala: 0.25 }); for (let i = 0; i < 4; i++) S.fosnet(intre(0.02, 0.045), intre(0.05, 0.11), { f0: intre(1600, 3400), f1: intre(700, 1300), q: 1.4, cand: 0.02 + i * intre(0.04, 0.08), atac: 0.002, sala: 0.2 }); }
      S.ton(sec ? 96 : 128, 0.2, sec ? 0.4 : 0.22, { f1: 52, atac: 0.004 }); S.fosnet(0.14, sec ? 0.26 : 0.16, { tip: "lowpass", f0: 700, f1: 160, atac: 0.003 });
    },
    /** Se așază pe drum: o bufnitură moale și iarba din margine. */
    jos() { S.ton(84, 0.19, 0.3, { f1: 45, atac: 0.006 }); S.fosnet(0.2, 0.17, { tip: "lowpass", f0: 520, f1: 130, atac: 0.006 }); S.fosnet(0.36, 0.045, { f0: 2900, f1: 1500, q: 0.6, cand: 0.03, atac: 0.05 }); },
    /** Record nou: barza clămpăne, cum face pe cuib; întâi rar, apoi repede, apoi iar rar. */
    record() { let t = 0.85; for (let i = 0; i < 19; i++) { const m = i / 18; clamp(t, 0.42 + 0.5 * Math.sin(Math.PI * Math.min(1, m * 1.15))); t += 0.052 + 0.075 * (1 - Math.min(1, m * 3.2)) + 0.05 * Math.max(0, m - 0.72) * 3.2 + intre(-0.006, 0.006); } },
    /** La fiecare cadru: greierii, foarte încet, numai noaptea. `noapte` = 0…1; `da` = fals în pauză și pe ecranul de start: atunci nu pornește niciun sunet. */
    fundal(dt, noapte, da) {
      if (!S.ac || !da || noapte < 0.35 || S.ac.state !== "running" || (tGreier -= dt) > 0) return; tGreier = intre(0.6, 1.9);
      const f = intre(4100, 4650), n = 2 + Math.floor(Math.random() * 3), v = 0.0062 * noapte * intre(0.6, 1); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) S.ton(f * intre(0.996, 1.004), 0.021, v, { cand: i * 0.115 + k * 0.027, atac: 0.006, sala: 0.3 });
    },
  };
}
