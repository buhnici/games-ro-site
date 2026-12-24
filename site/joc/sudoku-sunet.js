// ==== Sudoku — sunetele (v1, 24.12.2026) ====
// Ac, fir, pânză, foarfecă și nasturi. Aproape numai zgomot filtrat, foarte încet: jocul se joacă în liniște, iar sunetele doar însoțesc mâna.
const TARIE = 2.3, intre = (a, b) => a + Math.random() * (b - a);
/** `S` = sunetul din codul comun (creeazaSunet). */
export function creeazaSunete(S) {
  // La fel ca `_iese` din codul comun, dar volumul e jos din prima clipă. Acolo e 1 până la `t`, iar un sunet programat între două eșantioane scapă unul la volum plin: un pocnet.
  S._iese = (nod, vol, dur, cand, atac, sala) => {
    const ac = S.ac, t = ac.currentTime + Math.max(0, cand), g = ac.createGain(); g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * TARIE, t + atac); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); nod.connect(g); g.connect(S.iesire);
    if (sala) { const w = ac.createGain(); w.gain.value = sala; g.connect(w); w.connect(S.sala); } return t;
  };
  /** Acul trece prin pânză: o împunsătură mată, cu un vârf subțire. */
  const impunge = (v, cand = 0) => { S.fosnet(0.022, 0.16 * v, { f0: intre(1500, 1900), f1: 700, q: 1.1, cand, atac: 0.001 }); S.fosnet(0.009, 0.06 * v, { tip: "highpass", f0: 5200, f1: 4200, q: 0.5, cand, atac: 0.001 }); };
  /** Firul tras prin țesătură. */
  const trage = (v, dur, cand = 0, sus = true) => S.fosnet(dur, 0.075 * v, { f0: sus ? 1500 : 2900, f1: sus ? 3000 : 1300, q: 1.5, cand, atac: dur * 0.35 });
  /** Un fir întins, ciupit: singurul lucru cu înălțime, jos și moale. */
  const fir = (f, v, cand = 0) => S.coarda(f, v, { cand, dur: 1.1, moale: 0.95, sala: 0.5 });
  return {
    /** Nasturele îmbrăcat în pânză, apăsat pe masă: moale, cu destul din mijloc cât să se audă și din difuzorul telefonului. */
    nasture() { S.fosnet(0.05, 0.2, { tip: "lowpass", f0: 1300, f1: 320, q: 0.6, atac: 0.002 }); S.ton(intre(300, 325), 0.05, 0.06, { f1: 205, atac: 0.002 }); S.ton(148, 0.08, 0.09, { f1: 92, atac: 0.002 }); },
    alege() { S.fosnet(0.05, 0.035, { f0: 900, f1: 1400, q: 0.7, atac: 0.015 }); },
    coase() { [0, 0.075, 0.15, 0.215].forEach((t, i) => { impunge(0.75 + 0.1 * i, 0.03 + t + intre(0, 0.012)); }); trage(1, 0.2, 0.05); trage(0.7, 0.13, 0.2); },
    /** Se bate cu alta: firul se agață. Două împunsături grele și o smucitură scurtă, fără semnal de eroare. */
    seBate() { impunge(1, 0.24); S.fosnet(0.09, 0.16, { tip: "lowpass", f0: 420, f1: 140, q: 0.9, cand: 0.25, atac: 0.004 }); S.fosnet(0.07, 0.08, { f0: 2300, f1: 900, q: 2, cand: 0.3, atac: 0.004 }); },
    /** Foarfeca: două lame care se ating, apoi firul tras afară. */
    taie() { for (const [t, v] of [[0, 0.7], [0.055, 1]]) { S.fosnet(0.028, 0.075 * v, { tip: "highpass", f0: 3600, f1: 6200, q: 0.7, cand: t, atac: 0.004 }); S.ton(intre(3300, 3500), 0.05, 0.007 * v, { cand: t + 0.012, atac: 0.001 }); S.ton(intre(5100, 5300), 0.035, 0.005 * v, { cand: t + 0.012, atac: 0.001 }); } trage(0.9, 0.17, 0.09, false); },
    creion() { S.fosnet(0.055, 0.06, { f0: intre(2500, 3000), f1: 3600, q: 1.8, atac: 0.008 }); S.fosnet(0.07, 0.05, { f0: 3300, f1: 2300, q: 1.8, cand: 0.065, atac: 0.01 }); },
    radiera() { S.fosnet(0.09, 0.05, { f0: 1300, f1: 1900, q: 0.8, atac: 0.02 }); S.fosnet(0.08, 0.045, { f0: 1700, f1: 1100, q: 0.8, cand: 0.09, atac: 0.02 }); },
    /** Un rând, o coloană sau o casetă: chenarul se închide din câteva împunsături, apoi firul se întinde. */
    inchide(cate) { for (let i = 0; i < 6; i++) impunge(0.6, 0.16 + i * 0.065); trage(0.9, 0.34, 0.2); [98, 146.8, 196].slice(0, 1 + Math.min(2, cate)).forEach((f, i) => fir(f, 0.09, 0.5 + i * 0.09)); },
    gata() { for (let i = 0; i < 16; i++) impunge(0.6 - i * 0.018, 0.2 + i * 0.068); trage(1, 0.9, 0.25); S.fosnet(1.1, 0.07, { f0: 380, f1: 900, q: 0.5, cand: 1.15, atac: 0.4, sala: 0.3 }); [98, 146.8, 196, 246.9, 293.7, 392].forEach((f, i) => fir(f, 0.12 - i * 0.008, 1.2 + i * 0.13)); },
  };
}
