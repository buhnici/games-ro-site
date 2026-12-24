// ==== Minesweeper — ce se mișcă (v1, 24.12.2026) ====
// Ține minte ce se vede în fiecare căsuță și când: blocul care cade, umbra care se retrage, cifra care iese la lumină, felinarul care se leagănă, punga care arde.
// Regulile merg mai departe fără să aștepte: aici se desenează doar drumul până la starea lor. Același fișier îl citesc și scena WebGL, și varianta plană.
import { INTREAGA, MARCATA, SPARTA } from "./minesweeper.js?v=1";
import { FELINAR_JOS, TABLE, centru, gramada, variantele, vede } from "./minesweeper-cadru.js?v=1";

export const VAL = 0.45, VIATA = 1.3, CRAPA = 0.075, GREU = 9.2, ARDE = 0.15;      // cât ține cel mult valul unei zone goale; cât trăiește un ciob; cât stă blocul crăpat înainte să cadă; greutatea; când iese flacăra, după ce blocul s-a deschis
/** Ce parte din cioburile unui bloc ajunge pe grămadă, când se sparg deodată `cate` blocuri: în total cam `RAMAN`. Restul se face praf la marginea de sus a pietrișului. */
export const RAMAN = 16, raman = (cate) => clamp(RAMAN / (6 * Math.max(1, cate)));
/** Cât de departe de zid se oprește un ciob care rămâne: împrăștiat pe adâncime, iar în dreptul felinarului mai aproape de zid, deci limpede în spatele lui. `r` = 0–1. */
export const adancul = (x, r) => (0.03 + (FELINAR_JOS.y - 0.03) * r) * (0.5 + 0.5 * neted(Math.abs(x - FELINAR_JOS.x), 0.08, 0.16));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lin = (x, a, b) => clamp((x - a) / (b - a)), neted = (x, a = 0, b = 1) => { const t = lin(x, a, b); return t * t * (3 - 2 * t); };

export function creeazaMiscare({ redus = false } = {}) {
  let n = 0, J = null, marime = "", t = 0, vie = 0, coada = [], tP = null, tC = null, tN = null, nervos = 0;
  const M = {
    redus, get t() { return t; }, get n() { return n; }, get J() { return J; }, get marime() { return marime; },
    bloc: null, umbra: null, cifra: null, lumina: null, variante: null, fel: null,
    schimbat: true, umbreNoi: true, sparte: [], ales: -1, alesK: 0, apasat: -1, apasatK: 0, lovita: -1, palpait: 1, flacara: 0, funingine: 0, castig: 0, intuneric: 0, tremur: 0,

    /** Așază tabla exact cum e în partidă, fără mișcare. */
    aseaza(partida) {
      J = partida; marime = J.marime; if (n !== J.n || !M.bloc) { n = J.n; M.bloc = new Float32Array(n); M.umbra = new Float32Array(n); M.cifra = new Float32Array(n); M.lumina = new Float32Array(n); }
      M.fel = new Map(); M.sparte = []; coada = []; tP = tC = null; nervos = 0; M.lovita = -1; M.flacara = M.funingine = M.castig = M.intuneric = M.tremur = 0; M.apasat = -1; M.lumina.fill(0);
      for (let i = 0; i < n; i++) { const s = J.stare[i] !== SPARTA ? 1 : 0; M.bloc[i] = M.umbra[i] = s; M.cifra[i] = 1 - s; if (J.stare[i] === MARCATA) M.fel.set(i, { t0: t - 9, k: 1, unghi: 0, aprins: 1, cazut: 0, v: (i * 7) % 3 }); }
      if (J.gata === "pierdut") { tP = t - 9; M.lovita = J.lovite[0]; for (const i of J.gresite) { const f = M.fel.get(i); if (f) f.tc = t - 9; } }
      if (J.gata === "castigat") tC = t - 9; M.varianteNoi(); M.schimbat = M.umbreNoi = true; vie = t + 0.05; pas(0);
    },
    /** Partidă nouă: lampa se stinge o clipă, iar când se aprinde peretele e întreg. */
    noua() { tN = redus ? null : t; M.intuneric = redus ? 0 : 1; vie = Math.max(vie, t + 0.6); },
    varianteNoi() { M.variante = variantele(marime, (i) => (J.inceputa && !J.punga[i] ? J.cifra[i] : 0)); },
    /** O spargere: `deschise` = [căsuța, pasul], de la căsuța atinsă în afară. */
    sparge(deschise, prima) {
      const mare = deschise.reduce((a, [, p]) => Math.max(a, p), 0), pas0 = redus ? 0 : Math.min(0.05, VAL / Math.max(1, mare)); if (prima) M.varianteNoi();
      for (const [i, p] of deschise) cade(i, p * pas0, deschise.length);
    },
    pune(i, dupa = 0) { M.fel.set(i, { t0: t + dupa, k: redus ? 1 : 0, unghi: 0, aprins: 0, cazut: 0, v: (i * 7) % 3 }); vie = Math.max(vie, t + dupa + (redus ? 0.2 : 1.7)); M.schimbat = true; },
    ia(i) { const f = M.fel.get(i); if (f) { f.tl = t; vie = Math.max(vie, t + 0.25); M.schimbat = true; } },
    /** Partida pierdută: punga lovită arde, apoi se dezvelesc celelalte, pe rând; felinarele puse greșit se sting și cad. */
    pierde(lovite, gresite) {
      M.lovita = lovite[0]; tP = t; lovite.forEach((i) => cade(i, 0, 1)); const [x0, z0] = centru(marime, M.lovita), d = (i) => { const [x, z] = centru(marime, i); return Math.hypot(x - x0, z - z0); }, rest = []; for (let i = 0; i < n; i++) if (J.punga[i] && !lovite.includes(i)) rest.push(i);
      rest.sort((a, b) => d(a) - d(b)); const p = redus ? 0 : Math.min(0.085, 1.05 / Math.max(1, rest.length)), de = redus ? 0.1 : 0.75; rest.forEach((i, k) => { const cand = de + k * p, f = M.fel.get(i); if (f) f.ts = t + cand; cade(i, cand, rest.length > 14 ? 40 : 6); });
      gresite.forEach((i, k) => { const f = M.fel.get(i); if (f) f.tc = t + (redus ? 0.1 : 0.95 + (k % 7) * 0.07); }); vie = Math.max(vie, t + (redus ? 0.6 : Math.max(3.2, de + rest.length * p + 1.6))); M.durata = redus ? 0.8 : de + rest.length * p + 0.55;
    },
    castiga(dupa = 0) { tC = t + dupa; vie = Math.max(vie, t + dupa + (redus ? 0.5 : 2.6)); },
    alege(i) { if (i !== M.ales) { M.ales = i; M.schimbat = true; vie = Math.max(vie, t + 0.12); } },
    atinge(i) { if (i !== M.apasat) { M.apasat = i; M.schimbat = true; vie = Math.max(vie, t + 0.12); } },
    /** Cât mai ține ce se mișcă acum, în secunde. */
    get ramas() { return Math.max(0, vie - t); },
    /** Înaintează cu `dt` secunde. Întoarce adevărat dacă se mișcă ceva, deci trebuie desenat. */
    inainte(dt) { const viu = t < vie || M.schimbat; t += dt; pas(dt); return viu; },
  };
  function cade(i, dupa, cate) { coada.push([t + dupa, i, cate]); vie = Math.max(vie, t + dupa + (redus ? 0.3 : VIATA)); M.schimbat = true; }
  /**
   * Drumul unui felinar care cade: dx, dz = unde se vede față de locul lui, `departe` = cât s-a îndepărtat de zid, `mare` = de câte ori se vede mai mare, `jos` = a ajuns pe sare.
   * Se oprește undeva pe panta grămezii, mai aproape sau mai departe de zid; cel care ar nimeri pe felinarul mare cade alături de el.
   */
  function cadereaFelinarului(f, i, u) {
    const [x, z] = centru(marime, i), { lat } = TABLE[marime], r = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, semn = r(2) < 0.5 ? -1 : 1, adanc = 0.03 + (FELINAR_JOS.y - 0.03) * r(1);
    let pe = (r(3) - 0.5) * 0.10 + semn * 0.02; const d = x + pe - FELINAR_JOS.x, loc = 0.10 + 0.4 * lat; if (Math.abs(d) < loc) pe += (d < 0 ? -1 : 1) * (loc - Math.abs(d) + 0.07 * r(5));
    const h = Math.max(0.03, z - gramada(marime, x + pe, adanc) - lat * 0.17), tb = Math.sqrt((2 * h) / GREU), a = Math.min(u, tb) / tb, v = Math.max(0, u - tb), sus = Math.min(0.62, GREU * tb * 0.17), y = adanc * a;
    const [vx, vz, mare] = vede(x + pe * (0.86 * a + 0.14 * (1 - Math.exp(-6 * v))), z + (u < tb ? -0.5 * GREU * u * u : -h + Math.max(0, sus * v - 0.5 * GREU * v * v)), y); f.cade = { u, dx: vx - x, dz: vz - z, departe: 0.02 + y * 0.9, mare, jos: v > 0 ? neted(v, 0, 0.08) : 0 };
    const culcat = semn * (1.47 + 0.14 * (r(4) - 0.5)); f.unghi = u < tb ? culcat * 0.82 * a ** 1.4 : culcat * (1 - 0.18 * Math.exp(-9 * v) * Math.cos(v * 17));
  }
  /** Semnalul flăcărilor: același pentru lampa mare, pentru lumina ei de pe zid și pentru felinare. */
  function semnal() {
    if (redus) return 1; const q = Math.sin(t * 9.1) * 0.35 + Math.sin(t * 13.7 + 1.3) * 0.3 + Math.sin(t * 5.3 + 0.6) * 0.5 + Math.sin(t * 23.9) * 0.16; let k = 1 + q * 0.05;
    if (nervos > 0) k *= 1 - nervos * (0.42 + 0.4 * Math.sin(t * 41) * Math.sin(t * 17.3 + 1)); return k;
  }
  function pas(dt) {
    if (coada.length) { const gata = []; coada = coada.filter((q) => (q[0] <= t ? (gata.push(q), false) : true)); for (const [cand, i, cate] of gata) { if (!M.bloc[i]) continue; M.bloc[i] = 0; M.schimbat = true; M.lumina[i] = 1; if (!redus) M.sparte.push({ i, t0: Math.max(cand, t - 0.05), cate, gaz: i === M.lovita }); } }
    const vu = redus ? 1 : dt * 9, vc = redus ? 1 : dt * 7; let u = false;
    for (let i = 0; i < n; i++) { if (M.umbra[i] !== M.bloc[i]) { M.umbra[i] = M.bloc[i] ? 1 : Math.max(0, M.umbra[i] - vu); u = true; } if (!M.bloc[i] && M.cifra[i] < 1) M.cifra[i] = Math.min(1, M.cifra[i] + vc); if (M.lumina[i] > 0) M.lumina[i] = Math.max(0, M.lumina[i] - dt * 1.9); }
    if (u) M.umbreNoi = true; const p = tP === null ? -1 : t - tP, c = tC === null ? -1 : t - tC;
    for (const [i, f] of M.fel) {
      const v = t - f.t0; f.k = redus ? 1 : neted(v, 0, 0.11); f.jos = redus ? 0 : (1 - neted(v, 0, 0.13)) * 0.22; f.aprins = redus ? 1 : v < 0.26 ? 0 : clamp(lin(v, 0.26, 0.40) * 1.25 - 0.25 * lin(v, 0.40, 0.62)); f.unghi = redus ? 0 : 0.30 * Math.exp(-2.9 * v) * Math.cos(v * 9.2 + 0.25) * (v < 1.7 ? 1 : 0);
      if (f.tl !== undefined) { const q = lin(t - f.tl, 0, redus ? 0.01 : 0.16); f.k = 1 - q; f.aprins *= 1 - q; f.jos = q * 0.16; if (q >= 1) { M.fel.delete(i); M.schimbat = true; } }
      // felinarul bun cade odată cu blocul de care era agățat: se stinge, se dă peste cap și rămâne culcat pe sarea de jos
      if (f.ts !== undefined && t >= f.ts) { const q = t - f.ts; f.aprins *= 1 - lin(q, 0, 0.1); if (redus) M.fel.delete(i); else cadereaFelinarului(f, i, Math.max(0, q - CRAPA)); }
      // cel greșit rămâne pe perete: întâi se stinge, apoi se înclină în jurul cuiului și se leagănă până se oprește
      if (f.tc !== undefined && t >= f.tc) { const q = t - f.tc, u = Math.max(0, q - 0.13); f.aprins = 1 - lin(q, 0, 0.12); f.cazut = redus ? 1 : neted(q, 0.13, 0.4); f.unghi = 0.6 * (redus ? 1 : 1 - Math.exp(-3.6 * u) * (Math.cos(u * 11) + 0.33 * Math.sin(u * 11))); }
      if (c >= 0) f.aprins *= 1 + 0.45 * neted(c, 0, 0.7);
    }
    nervos = p < 0 || redus ? 0 : clamp(lin(p, ARDE - 0.04, ARDE + 0.05) * (1 - lin(p, 0.5, 1.9))); M.tremur = nervos;
    M.flacara = p < 0 ? 0 : redus ? 1 : p < ARDE ? 0 : (1 - Math.exp(-(p - ARDE) * 16)) * (1 + 0.55 * Math.exp(-(p - ARDE) * 4.2)); M.funingine = p < 0 ? 0 : redus ? 1 : neted(p, ARDE + 0.05, 1.45); M.castig = c < 0 ? 0 : redus ? 1 : neted(c, 0.05, 1.3); M.palpait = semnal(); M.intuneric = tN === null ? 0 : 1 - neted(t - tN, 0.06, 0.55);
    const va = redus ? 1 : dt * 14; M.alesK = M.ales >= 0 ? Math.min(1, M.alesK + va) : 0; M.apasatK = M.apasat >= 0 ? Math.min(1, M.apasatK + va * 1.6) : Math.max(0, M.apasatK - va);
  }
  return M;
}
export { INTREAGA, MARCATA, SPARTA, TABLE };
