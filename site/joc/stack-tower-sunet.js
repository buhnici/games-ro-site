// ==== Stack Tower — sunetele (v1, 24.12.2026) ====
// Lemn pe lemn: câteva moduri care nu se potrivesc între ele și se sting în mai puțin de o zecime de secundă, peste lovitura surdă a turnului. Tonul urcă pe măsură ce bucata se îngustează.
// Funia și scripetele, trosnetul fibrelor, căzătura în iarbă, vântul de sus și greierii din livadă: totul se sintetizează cu `creeazaSunet` din grafica-comun.js. Fără bipuri: niciun ton nu stă singur.
const intre = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** [raport, tărie, cât ține]: bara de lemn lovită. */
const LEMN = [[1, 0.6, 1], [2.31, 0.32, 0.62], [3.87, 0.2, 0.42], [5.6, 0.1, 0.3]];

export function creeazaSunete(S) {
  let fundal = null, tGreier = 1.2, tScartait = 6, chemat = -9;
  /** Grinda de `w` unități (0…220) lovită cu tăria `v`. */
  function lemn(w, v, { cand = 0, k = 1, corp = 1, sala = 0.22 } = {}) {
    const f = 118 * (220 / clamp(w, 14, 220)) ** 0.52 * k * intre(0.97, 1.03), dur = 0.085 + 0.075 * clamp(w / 220, 0, 1);
    for (const [r, a, t] of LEMN) S.ton(f * r * intre(0.992, 1.008), Math.max(0.025, dur * t), 0.3 * a * v, { cand, atac: 0.0015, sala, f1: f * r * 0.97 });
    S.fosnet(0.03, 0.42 * v, { f0: 2100 * k, f1: 520, q: 0.7, cand, atac: 0.001, sala: 0.12 }); if (corp) { S.ton(74 * intre(0.96, 1.04), 0.17, 0.5 * v * corp, { cand, f1: 43, atac: 0.003, sala: 0.12 }); S.fosnet(0.12, 0.2 * v * corp, { tip: "lowpass", f0: 420, f1: 90, cand, atac: 0.002 }); }
  }
  /** Fibre care se rup: pocnete dese și neregulate, tot mai rare. */
  function trosnet(v, { cand = 0, n = 9, cat = 0.22, f = 1 } = {}) { let t = 0; for (let i = 0; i < n; i++) { S.fosnet(intre(0.006, 0.02), v * intre(0.25, 0.75) * (1 - (0.6 * i) / n), { f0: f * intre(1500, 4200), f1: f * intre(500, 1300), q: intre(0.8, 2.4), cand: cand + t, atac: 0.0008, sala: 0.16 }); t += (cat / n) * intre(0.3, 1.9) * (0.5 + i / n); } }
  function porneste() {
    const ac = S.ac; if (!ac || fundal) return; const sr = ac.sampleRate, n = Math.floor(sr * 5.3), b = ac.createBuffer(1, n, sr), x = b.getChannelData(0); let z = 0, m = 0; for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; z += (r - z) * 0.09; m += (z - m) * 0.5; x[i] = m * 3.4; } for (let i = 0; i < 2400; i++) { const t = i / 2400; x[i] = x[i] * t + x[n - 2400 + i] * (1 - t); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), a = ac.createGain(); s.buffer = b; s.loop = true; s.loopEnd = (n - 2400) / sr; f.type = "bandpass"; f.frequency.value = 340; f.Q.value = 0.55; g.gain.value = 0; l.frequency.value = 0.11; a.gain.value = 150; l.connect(a); a.connect(f.frequency); s.connect(f); f.connect(g); g.connect(S.iesire); s.start(); l.start(); fundal = { g, f, a };
  }
  return {
    /** Bucata atinge turnul, la `cand` secunde după apăsare. `fix` = aproape perfect: sună mai plin, cu lemnul de dedesubt. */
    aseaza(w, { fix = false, taiat = 0, cand = 0, ingust = false } = {}) {
      lemn(w, fix ? 1 : 0.86, { cand, corp: 0.55 + 0.45 * clamp(w / 220, 0, 1) }); if (fix) { lemn(w, 0.42, { cand: cand + 0.034, k: 1.5, corp: 0, sala: 0.5 }); S.fosnet(0.28, 0.075, { f0: 900, f1: 260, q: 0.5, cand: cand + 0.02, atac: 0.03 }); }
      if (taiat > 0 && !fix) { trosnet(0.2 + 0.24 * clamp(taiat / 60, 0, 1), { cand: cand + 0.008, n: 6 + Math.round(clamp(taiat / 12, 0, 8)), cat: 0.13 + 0.1 * clamp(taiat / 80, 0, 1) }); lemn(taiat, 0.3, { cand: cand + 0.05, k: 1.18, corp: 0 }); }
      if (ingust) { S.fosnet(0.05, 0.5, { f0: 2600, f1: 480, q: 1.4, cand: cand + 0.07, atac: 0.001, sala: 0.4 }); trosnet(0.42, { cand: cand + 0.075, n: 13, cat: 0.3, f: 0.8 }); }
    },
    /** Cârligul se deschide: un clic de fier, iar funia scapă de greutate și fuge în sus. */
    funia() { S.fosnet(0.018, 0.16, { f0: 3300, f1: 1700, q: 3.2, atac: 0.001, sala: 0.25 }); S.ton(1240 * intre(0.97, 1.03), 0.035, 0.022, { atac: 0.001, f1: 1010, sala: 0.3 }); S.fosnet(0.24, 0.085, { f0: 480, f1: 2100, q: 0.9, cand: 0.012, atac: 0.05 }); },
    /** Scripetele aduce bucata următoare: funia freacă pe rolă, iar rola scârțâie rar. */
    scripetele() { for (let i = 0; i < 4; i++) S.fosnet(0.035, 0.034 - 0.005 * i, { f0: 1000 + 130 * i, f1: 640, q: 2.6, cand: 0.13 + i * 0.068 * intre(0.9, 1.15), atac: 0.006 }); const t = S.ac?.currentTime || 0; if (t - chemat > tScartait) { chemat = t; tScartait = intre(4, 11); S.ton(intre(520, 610), 0.12, 0.011, { tip: "triangle", cand: 0.2, atac: 0.03, f1: intre(660, 760), sala: 0.5 }); S.ton(intre(1330, 1480), 0.1, 0.005, { tip: "triangle", cand: 0.21, atac: 0.03, f1: 1720, sala: 0.5 }); } },
    /** O bucată ajunge în iarbă: bufnitură moale și foșnet. `departe` 0…1 = cât de sus e aparatul. */
    iarba(w, tare = 1, departe = 0) { const v = clamp(tare / 9, 0.25, 1) * (1 - 0.86 * departe) * (0.45 + 0.55 * clamp(w / 120, 0, 1)); if (v < 0.03) return; S.ton(82, 0.2, 0.42 * v, { f1: 41, atac: 0.004 }); S.fosnet(0.2, 0.3 * v, { tip: "lowpass", f0: 620, f1: 120, atac: 0.003 }); S.fosnet(0.34, 0.085 * v, { f0: 3600, f1: 1900, q: 0.6, cand: 0.02, atac: 0.03 }); lemn(w, 0.22 * v, { k: 0.86, corp: 0 }); },
    /** Bucata greșită lovește muchia turnului și cade. */
    gresit(w) { lemn(w, 0.75, { k: 0.86 }); lemn(w, 0.4, { cand: 0.13, k: 1.1, corp: 0.3 }); trosnet(0.24, { cand: 0.02, n: 8, cat: 0.25, f: 0.8 }); S.fosnet(0.9, 0.05, { f0: 700, f1: 240, q: 0.6, cand: 0.2, atac: 0.25 }); },
    /** Record: turnul răspunde din tot lemnul, de jos în sus. */
    record() { [220, 150, 104, 72, 50].forEach((w, i) => lemn(w, 0.42 - 0.03 * i, { cand: 0.8 + i * 0.085, corp: i ? 0 : 0.6, sala: 0.6 })); },
    /** La fiecare cadru: vântul crește cu înălțimea, greierii se aud numai din livadă. `n` = nivelul aparatului; `da` = fals în pauză și pe ecranul de start. */
    fundal(dt, n, da) {
      if (!S.ac) return; if (!fundal && da) porneste(); if (!fundal) return; const sus = clamp((n - 4) / 34, 0, 1), t = S.ac.currentTime; fundal.g.gain.setTargetAtTime(da ? 0.012 + 0.15 * sus ** 0.8 : 0, t, da ? 0.6 : 0.05); fundal.f.frequency.setTargetAtTime(280 + 430 * sus, t, 0.8); fundal.a.gain.setTargetAtTime(60 + 210 * sus, t, 0.8);
      const jos = clamp(1 - (n - 6) / 13, 0, 1); if (!da || jos <= 0 || S.ac.state !== "running") return; if ((tGreier -= dt) > 0) return; tGreier = intre(0.7, 2.4); const f = intre(4150, 4600), m = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) S.ton(f * intre(0.996, 1.004), 0.021, 0.0075 * jos, { cand: i * 0.115 + k * 0.027, atac: 0.006, sala: 0.25 });
    },
  };
}
