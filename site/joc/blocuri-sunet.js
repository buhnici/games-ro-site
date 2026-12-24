// ==== Blocuri — sunetele (v1, 24.12.2026) ====
// Fiecare piesă sună ca materialul ei: câteva moduri care nu se potrivesc exact între ele și se sting repede, peste lovitura surdă a scândurilor din spate. Fără bipuri: niciun ton nu stă singur.
// Se sintetizează totul pe loc, cu `creeazaSunet` din grafica-comun.js; niciun fișier audio, în afara muzicii.
const intre = (a, b) => a + Math.random() * (b - a);

/**
 * În ordinea din reguli: I aramă, O smalț, T lut, S stejar, Z os, J piatră, L sticlă groasă.
 * f = tonul de bază; moduri = [raport, tărie, cât ține]; dur = secunde; pocnet = [de la, la, tărie] zgomotul atingerii; corp = [ton, tărie] lovitura din scânduri; sala = ecoul zidului.
 */
const MATERIALE = [
  { f: 486, dur: 0.42, moduri: [[1, 0.50, 1], [1.52, 0.26, 0.8], [2.74, 0.34, 0.55], [4.12, 0.17, 0.34], [5.43, 0.12, 0.22]], pocnet: [3600, 1500, 0.30], corp: [118, 0.34], sala: 0.35 },
  { f: 1130, dur: 0.17, moduri: [[1, 0.42, 1], [1.46, 0.20, 0.6], [2.31, 0.24, 0.5], [3.92, 0.10, 0.3]], pocnet: [4800, 2100, 0.42], corp: [136, 0.36], sala: 0.30 },
  { f: 318, dur: 0.10, moduri: [[1, 0.52, 1], [1.63, 0.26, 0.7], [2.87, 0.12, 0.4]], pocnet: [1300, 420, 0.62], corp: [112, 0.42], sala: 0.18 },
  { f: 214, dur: 0.13, moduri: [[1, 0.62, 1], [2.57, 0.24, 0.5], [4.61, 0.10, 0.28]], pocnet: [1700, 520, 0.50], corp: [98, 0.46], sala: 0.20 },
  { f: 742, dur: 0.075, moduri: [[1, 0.46, 1], [1.71, 0.28, 0.7], [2.66, 0.12, 0.5]], pocnet: [2900, 1100, 0.46], corp: [150, 0.30], sala: 0.22 },
  { f: 176, dur: 0.08, moduri: [[1, 0.44, 1], [2.13, 0.26, 0.6], [3.71, 0.16, 0.4], [6.9, 0.08, 0.3]], pocnet: [2300, 380, 0.85], corp: [84, 0.55], sala: 0.24 },
  { f: 1486, dur: 0.30, moduri: [[1, 0.24, 1], [1.83, 0.15, 0.7], [2.95, 0.13, 0.5], [4.4, 0.06, 0.3]], pocnet: [6200, 3000, 0.24], corp: [142, 0.40], sala: 0.40 },
];

export function creeazaSunete(S) {
  let foc = null, tJar = 0.4, tTrosnet = 3, alunecat = 0;
  /** O bucată din materialul `f`: `v` = tăria, `k` = înălțimea față de bază (bucățile mici sună mai sus), `cand` în secunde. */
  function suna(f, v, { k = 1, cand = 0, moduri = 9, scurt = 1, corp = 1 } = {}) {
    const m = MATERIALE[f], u = k * intre(0.965, 1.035);
    for (const [r, a, t] of m.moduri.slice(0, moduri)) S.ton(m.f * u * r * intre(0.995, 1.005), Math.max(0.02, m.dur * t * scurt), 0.20 * a * v, { cand, atac: 0.0015, sala: m.sala });
    const [a, b, p] = m.pocnet; S.fosnet(0.022 + 0.012 / k, 0.75 * p * v, { f0: a * u, f1: b, q: 0.8, cand, atac: 0.001, sala: 0.12 });
    if (corp) S.ton(m.corp[0] * intre(0.96, 1.04), 0.085, 0.62 * m.corp[1] * v * corp, { cand, f1: m.corp[0] * 0.55, atac: 0.002, sala: 0.1 });
  }
  return {
    /** Piesa se așază la capătul drumului ei obișnuit. */
    aseaza(f, cand = 0) { suna(f, 0.62, { cand }); },
    /** Cădere: cu cât vine de mai sus, cu atât lovește mai tare; scândurile răspund. */
    cade(f, randuri, cand = 0) { const v = 0.78 + 0.028 * Math.min(18, randuri); suna(f, v, { cand, corp: 1.25 }); if (cand > 0.03) S.fosnet(cand, 0.045 + 0.004 * randuri, { f0: 420, f1: 1500, q: 0.5, atac: cand * 0.7 }); S.ton(62, 0.12, 0.10 * v, { cand, f1: 38, atac: 0.003 }); },
    /** Alunecarea pe scânduri, o căsuță: un frecat scurt. La ținut apăsat se aude tot mai încet. */
    aluneca(f, tine = false) { const m = MATERIALE[f], t = performance.now(), des = t - alunecat < 90; alunecat = t; S.fosnet(0.045, (des || tine ? 0.085 : 0.17), { f0: Math.min(2600, m.pocnet[0] * 0.55), f1: 520, q: 0.7, atac: 0.008 }); },
    /** Sfertul de tură: frecare și un colț care atinge lemnul. */
    roteste(f) { S.fosnet(0.06, 0.16, { f0: 700, f1: Math.min(3000, MATERIALE[f].pocnet[0] * 0.7), q: 0.7, atac: 0.014 }); suna(f, 0.2, { k: 1.18, cand: 0.045, moduri: 2, scurt: 0.5, corp: 0.3 }); },
    /** Nu se poate: colțul se lovește de vecin, fără să se miște. */
    blocat() { S.ton(128, 0.05, 0.07, { f1: 92, atac: 0.002 }); S.fosnet(0.025, 0.07, { f0: 900, f1: 400, atac: 0.001 }); },
    /** O linie: rândul crapă, apoi cad bucățile fiecărui material și molozul. `randuri` = conținutul rândurilor, ca în reguli; `d` = peste câte secunde atinge piesa care le-a umplut. */
    linie(randuri, d = 0) {
      const n = randuri.length, tare = [0, 1.15, 1.3, 1.5, 1.9][n], fel = [...new Set(randuri.flat().map((c) => c.p.f))];
      S.fosnet(0.05, 0.50 * tare, { f0: 3400, f1: 700, q: 0.6, cand: d, atac: 0.001, sala: 0.35 }); S.fosnet(0.028, 0.34 * tare, { f0: 1500, f1: 500, q: 0.9, cand: d + 0.035, atac: 0.001, sala: 0.2 });
      S.fosnet(0.34 + 0.07 * n, 0.40 * tare, { tip: "lowpass", f0: 620 + 120 * n, f1: 130, q: 0.5, cand: d + 0.04, atac: 0.03, sala: 0.22 });
      const bucati = Math.min(15, 6 + 2 * n + (n === 4 ? 2 : 0)); for (let i = 0; i < bucati; i++) { const u = i / bucati, f = fel[i % fel.length]; suna(f, (0.34 - 0.18 * u) * tare * intre(0.7, 1.1), { k: intre(1.25, 2.1), cand: d + 0.05 + u * (0.24 + 0.05 * n) + intre(0, 0.025), moduri: 3, scurt: 0.55, corp: i < 4 ? 0.5 : 0 }); }
      S.ton(74, 0.22 + 0.04 * n, 0.20 * tare, { cand: d + 0.10, f1: 40, atac: 0.006, sala: 0.15 });
      if (n === 4) { S.ton(48, 0.62, 0.42, { cand: d + 0.06, f1: 29, atac: 0.008 }); S.fosnet(0.95, 0.30, { tip: "lowpass", f0: 420, f1: 70, q: 0.6, cand: d + 0.08, atac: 0.05, sala: 0.6 }); S.fosnet(0.5, 0.12, { f0: 900, f1: 2600, q: 0.5, cand: d + 0.05, atac: 0.16, sala: 0.3 }); }   // focul răsuflă odată cu zidul
    },
    /** Nivel nou: un lemn mai mare intră în foc. */
    nivel(cand = 0.32) { S.fosnet(0.7, 0.13, { tip: "lowpass", f0: 240, f1: 1100, q: 0.5, cand, atac: 0.12, sala: 0.25 }); suna(3, 0.5, { k: 0.72, cand, scurt: 1.3 }); suna(3, 0.32, { k: 0.86, cand: cand + 0.11 }); },
    /** Record: aramă și sticlă, atinse ușor, pe un acord cald. */
    record(cand = 0.3) { [293.66, 440, 587.33, 739.99].forEach((f, i) => { for (const [r, a] of [[1, 1], [2.74, 0.24], [5.4, 0.08]]) S.ton(f * r, 0.9 / r + 0.1, 0.045 * a, { cand: cand + i * 0.09, atac: 0.004, sala: 0.6 }); }); },
    /** Sfârșitul: ultima piesă nu mai încape, scândurile gem, focul se lasă. */
    gata(f, d = 0) { suna(f, 0.9, { cand: d, corp: 1.3 }); for (const [c, a, b] of [[0.16, 172, 118], [0.44, 146, 92]]) { S.ton(a, 0.36, 0.13, { tip: "triangle", cand: d + c, f1: b, atac: 0.05, sala: 0.45 }); S.fosnet(0.30, 0.13, { f0: 520, f1: 210, q: 3, cand: d + c, atac: 0.05, sala: 0.3 }); } S.fosnet(1.3, 0.20, { tip: "lowpass", f0: 520, f1: 80, q: 0.5, cand: d + 0.3, atac: 0.08, sala: 0.4 }); },
    /**
     * Focul, la fiecare cadru: un fond foarte încet și pocnete rare. `tarie` 0–1 (0 = tace); `pericol` 0–1: arde mai gros și mai neliniștit, iar scândurile puțului trosnesc sub greutate.
     */
    foc(dt, tarie, pericol = 0) {
      const ac = S.ac; if (!ac || !S.iesire || ac.state !== "running") return;
      if (!foc || foc.ac !== ac) {
        const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), m = Math.floor(ac.sampleRate * 0.3); let z = 0, w = 0; for (let i = 0; i < n; i++) { z += (Math.random() * 2 - 1 - z) * 0.09; w += (z - w) * 0.35; d[i] = w * 3.2; }
        for (let i = 0; i < m; i++) { const u = i / m; d[i] = d[i] * Math.sqrt(u) + d[n - m + i] * Math.sqrt(1 - u); }   // capetele se topesc unul în altul: bucla nu se aude
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - m) / ac.sampleRate; f.type = "lowpass"; f.frequency.value = 460; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(S.iesire); s.start(); foc = { ac, f, g };
      }
      const t = ac.currentTime; foc.g.gain.setTargetAtTime(tarie * (0.028 + 0.045 * pericol), t, 0.35); foc.f.frequency.setTargetAtTime(460 - 150 * pericol, t, 0.5); if (!tarie) return;
      if ((tJar -= dt) <= 0) { tJar = intre(0.12, 1.1) / (1 + 0.8 * pericol); const v = tarie * intre(0.018, 0.062); S.fosnet(intre(0.008, 0.02), v, { f0: intre(1800, 5200), f1: 1200, q: 1.5, atac: 0.001, sala: 0.15 }); if (Math.random() < 0.25) S.fosnet(0.014, v * 0.8, { f0: intre(1500, 3600), f1: 900, q: 1.5, cand: intre(0.03, 0.09), atac: 0.001 }); }
      if (pericol < 0.15) tTrosnet = 0.7; else if ((tTrosnet -= dt) <= 0) { tTrosnet = intre(1.5, 2.6) / (0.55 + 0.75 * pericol); const v = tarie * (0.10 + 0.16 * pericol), f = intre(96, 138); S.ton(f, 0.26, v, { tip: "triangle", f1: f * intre(0.66, 0.8), atac: 0.03, sala: 0.3 }); for (let i = 0; i < 4; i++) S.fosnet(0.02, v * 0.9, { f0: intre(500, 1100), f1: 320, q: 2, cand: i * intre(0.035, 0.06), atac: 0.001, sala: 0.2 }); }
    },
  };
}
