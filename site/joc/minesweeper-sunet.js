// ==== Minesweeper — sunetele (v1, 24.12.2026) ====
// O salină: târnăcop în sare, cioburi pe pietriș, toarta felinarului, gazul care se aprinde înfundat, câte o picătură de apă. Totul e sintetizat pe loc.
// Fără bipuri și fără explozie de desen animat: orice ton e doar un mod dintr-o lovitură, sub zgomotul ei.
const intre = (a, b) => a + Math.random() * (b - a), TARIE = 2.4;

/** `S` = sunetul din codul comun (creeazaSunet). */
export function creeazaSunete(S) {
  // Ca `_iese` din codul comun, cu tăria pietrei (TARIE) și cu un capăt care nu ajunge înaintea atacului la sunetele foarte scurte.
  S._iese = (nod, vol, dur, cand, atac, sala) => {
    const ac = S.ac, t = ac.currentTime + Math.max(0, cand), g = ac.createGain(); g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * TARIE), t + atac); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, atac + 0.004)); nod.connect(g); g.connect(S.iesire);
    if (sala) { const w = ac.createGain(); w.gain.value = sala; g.connect(w); w.connect(S.sala); } return t;
  };
  let picura = 4, foc = 0;
  /** Vârful de oțel intră în cristal: o pocnitură uscată, inelul scurt al fierului și lovitura surdă din zid. */
  const lovitura = (v, cand = 0) => {
    S.fosnet(0.014, 0.55 * v, { f0: intre(4600, 5400), f1: 1900, q: 0.6, cand, atac: 0.0008, sala: 0.30 }); S.fosnet(0.05, 0.34 * v, { f0: intre(1500, 1900), f1: 420, q: 0.8, cand: cand + 0.002, atac: 0.001, sala: 0.25 });
    const f = intre(1710, 1860); for (const [r, a, d] of [[1, 0.050, 0.10], [1.61, 0.034, 0.07], [2.73, 0.026, 0.045], [4.18, 0.014, 0.03]]) S.ton(f * r, d, a * v, { cand, atac: 0.001, sala: 0.4 }); S.ton(intre(118, 132), 0.09, 0.30 * v, { cand, f1: 58, atac: 0.002, sala: 0.15 });
  };
  /** Un ciob de sare care atinge pietrișul: sec, sticlos, foarte scurt. */
  const ciob = (v, cand) => { const f = intre(2300, 4700); S.fosnet(intre(0.010, 0.022), 0.30 * v, { f0: f, f1: f * 0.55, q: 1.6, cand, atac: 0.0008, sala: 0.35 }); S.ton(f * 0.93, 0.022, 0.018 * v, { cand, atac: 0.0008, sala: 0.35 }); S.ton(f * 1.57, 0.014, 0.010 * v, { cand, atac: 0.0008, sala: 0.3 }); };
  const pietris = (n, v, de, cat) => { for (let i = 0; i < n; i++) ciob(v * intre(0.45, 1) * (1 - 0.45 * (i / n)), de + cat * Math.sqrt(Math.random())); S.fosnet(cat, 0.055 * v, { f0: 2600, f1: 1500, q: 0.6, cand: de, atac: 0.03, sala: 0.25 }); };
  /** Fier subțire pe fier: toarta felinarului. */
  const toarta = (v, cand = 0) => { const f = intre(1180, 1260); for (const [r, a, d] of [[1, 0.030, 0.09], [2.32, 0.036, 0.075], [3.87, 0.024, 0.05], [5.61, 0.012, 0.03]]) S.ton(f * r, d, a * v, { cand, atac: 0.001, sala: 0.35 }); S.fosnet(0.012, 0.16 * v, { f0: 5200, f1: 2600, q: 0.7, cand, atac: 0.0008, sala: 0.2 }); };
  return {
    /** Un bloc sau o zonă întreagă. `cate` = câte s-au spart, `val` = cât ține valul. */
    sparge(cate = 1, val = 0) {
      lovitura(cate > 8 ? 1.12 : 1); S.fosnet(0.035, 0.22, { f0: 3100, f1: 900, q: 0.7, cand: 0.055, atac: 0.001, sala: 0.2 });
      if (cate > 1) for (let i = 1; i < Math.min(7, cate); i++) { const c = 0.04 + (val * i) / Math.min(7, cate); S.fosnet(0.03, 0.20 * intre(0.6, 1), { f0: intre(1900, 3300), f1: 600, q: 0.8, cand: c, atac: 0.001, sala: 0.25 }); }
      pietris(Math.min(18, 5 + Math.round(Math.sqrt(cate) * 2.2)), Math.min(1.15, 0.72 + cate * 0.012), 0.24, 0.26 + val * 0.8 + Math.min(0.25, cate * 0.01));
    },
    /** Felinarul se agață în cui, se leagănă, apoi se aprinde: un pufnet mic. */
    agata() { S.ton(168, 0.05, 0.14, { f1: 104, atac: 0.002 }); toarta(1, 0.04); toarta(0.4, 0.30); S.fosnet(0.05, 0.075, { f0: 2600, f1: 5200, q: 0.7, cand: 0.20, atac: 0.006 }); S.fosnet(0.17, 0.10, { tip: "lowpass", f0: 320, f1: 900, q: 0.6, cand: 0.27, atac: 0.03, sala: 0.15 }); },
    ia() { S.fosnet(0.06, 0.07, { tip: "lowpass", f0: 900, f1: 260, q: 0.6, atac: 0.004 }); toarta(0.6, 0.05); },
    /** Apăsare fără urmare: vârful târnăcopului atinge, nu lovește. */
    atinge() { S.fosnet(0.016, 0.18, { f0: 2100, f1: 900, q: 0.9, atac: 0.001 }); S.ton(150, 0.035, 0.09, { f1: 96, atac: 0.002 }); },
    buton() { S.fosnet(0.022, 0.22, { f0: 1500, f1: 600, q: 0.9, atac: 0.001 }); S.ton(182, 0.04, 0.12, { f1: 120, atac: 0.002 }); },
    /** Punga de gaz: șuierul, clipa de gol, apoi aprinderea înfundată, care împinge aerul din galerie. `rand` = când se dezvelesc celelalte pungi, în secunde. */
    gaz(rand = []) {
      S.fosnet(0.10, 0.14, { tip: "highpass", f0: 5200, f1: 3400, q: 0.5, atac: 0.02 }); S.ton(82, 0.55, 0.36, { cand: 0.06, f1: 31, atac: 0.018, sala: 0.35 }); S.ton(57, 0.80, 0.23, { cand: 0.07, f1: 27, atac: 0.03, sala: 0.3 });
      S.fosnet(0.62, 0.36, { tip: "lowpass", f0: 760, f1: 90, q: 0.5, cand: 0.05, atac: 0.025, sala: 0.55 }); S.fosnet(1.7, 0.17, { tip: "lowpass", f0: 420, f1: 210, q: 0.6, cand: 0.3, atac: 0.25, sala: 0.3 }); S.fosnet(1.3, 0.035, { f0: 2300, f1: 1700, q: 0.7, cand: 0.2, atac: 0.2 });
      rand.slice(0, 14).forEach((t, i) => { S.fosnet(0.030, 0.17 * intre(0.6, 1), { f0: intre(1700, 2600), f1: 520, q: 0.8, cand: t, atac: 0.001, sala: 0.35 }); S.ton(intre(92, 106), 0.10, 0.13, { cand: t + 0.01, f1: 52, atac: 0.004, sala: 0.3 }); if (i % 2 === 0) ciob(0.6, t + 0.2); }); foc = 6;
    },
    /** Felinarul pus greșit cade într-o parte. */
    rastoarna(cand = 1) { toarta(0.7, cand); toarta(0.45, cand + 0.16); S.ton(132, 0.07, 0.16, { cand: cand + 0.14, f1: 80, atac: 0.002, sala: 0.2 }); },
    /** Câștig: flăcările cresc toate deodată, iar sarea răsună, ca un pahar mare atins cu palma. */
    castig() {
      S.fosnet(1.0, 0.15, { tip: "lowpass", f0: 260, f1: 1300, q: 0.5, atac: 0.35, sala: 0.4 }); const f = 146.8; [[1, 0.10], [1.5, 0.075], [2.004, 0.06], [2.52, 0.045], [3.01, 0.036], [4.03, 0.018]].forEach(([r, a], i) => { for (const d of [0.9985, 1.0015]) S.ton(f * r * d, 3.0 - i * 0.25, a * 0.62, { cand: 0.22 + i * 0.10, atac: 0.42, sala: 0.9 }); }); for (let i = 0; i < 9; i++) ciob(0.32, 0.4 + i * 0.11 + intre(0, 0.05));
    },
    /** Fundalul, chemat la fiecare cadru de joc: o picătură rară, departe, și focul de după pierdere. */
    galerie(dt, arde) {
      if (!S.ac || !S.pornit) return; picura -= dt; if (picura <= 0) { picura = intre(5.5, 13); const f = intre(620, 980), v = intre(0.35, 1), r = 0.9; S.ton(f, 0.055, 0.045 * v, { f1: f * 1.75, atac: 0.004, sala: r }); S.ton(f * 2.4, 0.03, 0.014 * v, { f1: f * 3.1, atac: 0.002, sala: r }); S.fosnet(0.012, 0.035 * v, { f0: 3200, f1: 1800, q: 1, atac: 0.001, sala: r }); if (Math.random() < 0.3) S.ton(f * 1.12, 0.045, 0.02 * v, { cand: intre(0.16, 0.24), f1: f * 1.9, atac: 0.004, sala: r }); }
      if (arde) { foc -= dt; if (foc <= 0) { foc = intre(0.5, 0.9); S.fosnet(1.1, 0.05, { tip: "lowpass", f0: 330, f1: 240, q: 0.7, atac: 0.4, sala: 0.2 }); } }
    },
  };
}
