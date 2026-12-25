// ==== GeoRo — sunetele (v1, 25.12.2026) ====
// Un atelier cu masă de lemn: boldul intră în lemn moale, firul se întinde, hârtia foșnește. Pentru rezultat, lamele de lemn lovite încet: urcă la verde, stau la galben, coboară la roșu.
const intre = (a, b) => a + Math.random() * (b - a);
/** `S` = sunetul din codul comun (creeazaSunet). */
export function creeazaSunete(S) {
  /** Vârful trece de hartă, apoi lemnul oprește boldul: un vârf subțire, o bufnitură scurtă și tava care răspunde. */
  const infige = (v, jos) => { S.fosnet(0.016, 0.26 * v, { tip: "highpass", f0: 3800, f1: 2600, q: 0.5, atac: 0.001 }); S.fosnet(0.1, 1.05 * v, { tip: "lowpass", f0: 1500, f1: 260, q: 0.7, cand: 0.004, atac: 0.002 }); S.ton(jos * intre(1.9, 2.05), 0.12, 0.5 * v, { f1: jos, cand: 0.004, atac: 0.002 }); S.ton(jos, 0.28, 0.42 * v, { f1: jos * 0.82, cand: 0.008, atac: 0.004, sala: 0.12 }); };
  /** O lamelă de lemn lovită cu degetul: ton rotund, cu o armonică înaltă care se stinge imediat. */
  const lamela = (f, v, cand, dur = 0.85) => { S.ton(f, dur, 0.2 * v, { cand, atac: 0.004, sala: 0.3 }); S.ton(f * 3.93, dur * 0.22, 0.045 * v, { cand, atac: 0.002 }); S.fosnet(0.018, 0.07 * v, { f0: 1900, f1: 900, q: 0.8, cand, atac: 0.001 }); };
  const hartie = (v, dur, cand = 0) => { S.fosnet(dur, 0.085 * v, { f0: intre(2300, 2900), f1: 1300, q: 0.55, cand, atac: dur * 0.3 }); for (let i = 0; i < 4; i++) S.fosnet(intre(0.012, 0.03), intre(0.03, 0.07) * v, { tip: "highpass", f0: intre(3200, 5200), f1: 2600, q: 0.6, cand: cand + dur * intre(0.1, 0.85), atac: 0.002 }); };
  return {
    bold: () => infige(1, 104), boldmic: () => infige(0.72, 138), apasa: () => { S.fosnet(0.07, 0.6, { tip: "lowpass", f0: 900, f1: 240, q: 0.7, atac: 0.003 }); S.ton(150, 0.12, 0.34, { f1: 104, atac: 0.003 }); },
    /** Firul alunecă peste relief, apoi se strânge și vibrează o clipă, înfundat. */
    fir() { S.fosnet(0.24, 0.13, { f0: 1300, f1: 2700, q: 1.3, atac: 0.12 }); S.coarda(174.6, 0.2, { cand: 0.24, dur: 0.6, moale: 0.96, sala: 0.25 }); S.fosnet(0.03, 0.06, { f0: 2100, f1: 1300, q: 1.2, cand: 0.24, atac: 0.002 }); },
    verde() { lamela(392, 1, 0); lamela(587.3, 1, 0.1, 1.1); }, galben() { lamela(392, 0.9, 0); lamela(392, 0.6, 0.13, 0.7); }, rosu() { lamela(293.7, 0.95, 0); lamela(220, 0.95, 0.13, 1); },
    hartie: () => hartie(1.7, 0.26), adiere: () => hartie(0.6, 0.5), scoate: () => S.fosnet(0.08, 0.34, { f0: 700, f1: 1500, q: 1, atac: 0.012 }),
    /** Un nume pe care harta nu îl știe: două bătăi moi cu degetul în masă. */
    nustie() { for (const [t, v] of [[0, 1], [0.11, 0.75]]) { S.ton(170, 0.07, 0.16 * v, { f1: 120, cand: t, atac: 0.003 }); S.fosnet(0.03, 0.12 * v, { tip: "lowpass", f0: 800, f1: 260, q: 0.7, cand: t, atac: 0.002 }); } },
    gata() { hartie(1.7, 0.34); lamela(293.7, 0.8, 0.34); lamela(392, 0.8, 0.46); lamela(587.3, 0.9, 0.58, 1.3); },
  };
}
