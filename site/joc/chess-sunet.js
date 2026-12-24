// ==== ȘAH — sunetele: lemn pe lemn, cu postav sub talpă (v1, 24.12.2026) ====
// Totul e sintetizat. O piesă pusă jos nu are un ton: are o bufnitură moale (postavul), corpul tablei, care e o cutie de lemn, și un clic abia simțit.
// Fiecare lovitură iese puțin altfel; piesele grele sună mai jos. Nu există semnale electronice: și șahul, și matul se aud tot în lemn.
const intre = (a, b) => a + Math.random() * (b - a);

export function creeazaSunete(S) {
  /** Corpul de lemn: câteva moduri care nu se potrivesc între ele și se sting repede. `f` = înălțimea, `v` = tăria, `d` = cât ține. */
  const corp = (f, v, d, cand, sala = 0.22) => { const u = intre(0.95, 1.05); for (const [r, a, t] of [[1, 1, 1], [1.61, 0.55, 0.7], [2.43, 0.34, 0.5], [3.77, 0.16, 0.32]]) S.ton(f * u * r * intre(0.985, 1.015), d * t, v * a, { cand, f1: f * u * r * 0.94, atac: 0.0014, sala }); };
  /** Piesa pusă pe tablă: postavul, tabla, clicul. `g` = greutatea, 0,5–1. */
  const pune = (g, v = 1, cand = 0) => {
    S.fosnet(0.05, 0.34 * v, { tip: "lowpass", f0: 950 - 300 * g, f1: 240, q: 0.6, cand, atac: 0.002 }); S.ton(142 - 34 * g, 0.11, 0.3 * v * (0.6 + 0.4 * g), { cand, f1: 78, atac: 0.002, sala: 0.12 });
    corp(330 - 70 * g, 0.105 * v, 0.085, cand + 0.001); S.fosnet(0.012, 0.13 * v, { f0: 2900, f1: 1500, q: 0.9, cand, atac: 0.0008 });
  };
  /** Două piese care se ating: lemn tare, scurt și mai sus. */
  const ciocnit = (v, cand = 0) => { corp(intre(760, 860), 0.085 * v, 0.05, cand, 0.3); S.fosnet(0.014, 0.24 * v, { f0: 3600, f1: 1800, q: 1.1, cand, atac: 0.0006 }); };
  /** Piesa luată, pusă pe masă: scândura e groasă și sună mai surd decât tabla. */
  const peMasa = (g, v = 1, cand = 0) => { S.fosnet(0.045, 0.3 * v, { tip: "lowpass", f0: 1100, f1: 260, q: 0.6, cand, atac: 0.0015 }); S.ton(118 - 26 * g, 0.12, 0.28 * v, { cand, f1: 66, atac: 0.002, sala: 0.15 }); corp(215, 0.08 * v, 0.07, cand + 0.001); S.fosnet(0.01, 0.12 * v, { f0: 2300, f1: 1300, q: 1, cand, atac: 0.0008 }); };
  /** O bară de lemn lovită moale. */
  const bara = (f, v, d, cand) => { S.ton(f, d, v, { cand, atac: 0.003, sala: 0.55 }); S.ton(f * 3.93, d * 0.28, v * 0.22, { cand, atac: 0.002, sala: 0.4 }); S.ton(f * 9.2, d * 0.1, v * 0.07, { cand, atac: 0.001 }); S.fosnet(0.02, v * 0.5, { tip: "lowpass", f0: 1400, f1: 500, cand, atac: 0.001 }); };
  return {
    /** Ce anunță mișcarea pieselor: { fel, greu }. */
    reda({ fel, greu: g = 0.7 }) {
      if (fel === "pune") pune(g); else if (fel === "luat") peMasa(g);
      else if (fel === "ridica") { S.fosnet(0.05, 0.05, { tip: "lowpass", f0: 700, f1: 1300, q: 0.5, atac: 0.02 }); S.ton(240, 0.035, 0.03, { f1: 300, atac: 0.004 }); }
      else if (fel === "lasa") pune(g * 0.6, 0.32);
      else if (fel === "regina") { pune(1, 1.1); [392, 493.88, 587.33].forEach((f, i) => bara(f, 0.075, 0.6, 0.05 + i * 0.075)); }
      else if (fel === "cade") { corp(250, 0.17, 0.12, 0, 0.4); S.fosnet(0.05, 0.4, { tip: "lowpass", f0: 1300, f1: 260, atac: 0.001, sala: 0.3 }); S.ton(96, 0.22, 0.36, { f1: 54, atac: 0.002, sala: 0.4 }); ciocnit(0.5, 0.004); corp(270, 0.06, 0.07, 0.105); corp(290, 0.028, 0.05, 0.175); }
    },
    /** La atingerea celor două piese, înainte ca aceea nouă să se așeze. */
    captura(cand) { ciocnit(0.9, cand); },
    /** Șah: două bătăi scurte cu degetul în ramă, cum anunță un jucător atent. */
    sah(cand = 0) { for (const [t, v] of [[0, 0.75], [0.115, 1]]) { corp(410, 0.062 * v, 0.075, cand + t, 0.4); S.fosnet(0.018, 0.1 * v, { tip: "lowpass", f0: 1700, f1: 600, cand: cand + t, atac: 0.001 }); S.ton(178, 0.07, 0.07 * v, { cand: cand + t, f1: 120, atac: 0.002 }); } },
    /** Mat: după ce regele a căzut, masa răsună adânc, de două ori. */
    mat(cand = 0) { for (const [t, f, v] of [[0, 65.41, 1], [0.42, 49, 0.9]]) { S.ton(f, 1.7, 0.3 * v, { cand: cand + t, f1: f * 0.97, atac: 0.012, sala: 0.6 }); S.ton(f * 2.02, 1, 0.12 * v, { cand: cand + t, atac: 0.008, sala: 0.6 }); bara(f * 4, 0.05 * v, 0.9, cand + t); S.fosnet(0.09, 0.22 * v, { tip: "lowpass", f0: 420, f1: 90, cand: cand + t, atac: 0.004, sala: 0.5 }); } },
    /** Remiză: două bare egale, moi. */
    remiza(cand = 0) { bara(196, 0.10, 0.9, cand); bara(196, 0.08, 1.1, cand + 0.3); },
    /** Partidă nouă: regele și regina așezate la locul lor. */
    start() { pune(0.9, 0.7, 0.05); pune(1, 0.8, 0.22); },
  };
}
