// ==== Sudoku — mișcarea (v1, 24.12.2026) ====
// Ține ce se vede pe pânză între două stări ale jocului: ce se coase, ce se descoase, unde stă șnurul, cât e apăsat un nasture, cum bate lumina.
// Nu desenează nimic: scena WebGL (./sudoku-scena.js) și varianta plană (./sudoku-plan.js) citesc aceleași piese, deci arată la fel și continuă una de la alta.
import { asezari, centru, STRATURI } from "./sudoku-cadru.js?v=1";

/** Secunde: o cifră se coase în 0,25 s, iar jocul nu o așteaptă. */
export const TIMPI = { cifra: 0.25, descos: 0.17, schimb: 0.1, hasura: 0.22, chenar_o: 0.42, chenar_v: 0.42, stea: 0.2, verde_o: 0.13, verde_v: 0.13, umbra: 0.12, snur: 0.12, nota: 0.1, tresarire: 0.42, vopsea: 0.13, lumina: 57 };
export const CUSUTE = new Set(["date", "jucator", "gresit", "hasura", "chenar_o", "chenar_v", "stea", "verde_o", "verde_v", "snur"]);
const lin = (t) => t * t * (3 - 2 * t), spreTinta = (a, b, pas) => (a < b ? Math.min(b, a + pas) : Math.max(b, a - pas));

export function creeazaMiscare({ redus = false } = {}) {
  const piese = new Map(), trageri = [], apas = Array.from({ length: 10 }, () => ({ k: 0, jos: false, tine: 0, viu: 0, peste: false, stins: 0, stinsT: 0 }));
  let vopsele = [], lista = null, ceas = 0, timpLumina = 0, sarb = -1;
  const durata = (p) => (p.strat === 4 ? (p.tinta ? TIMPI.cifra : TIMPI.descos) : p.fel === "nota" ? TIMPI.nota : CUSUTE.has(p.fel) ? (p.tinta ? TIMPI[p.fel] || TIMPI.hasura : TIMPI.descos) : TIMPI.umbra);

  const M = {
    piese, trageri, apas, redus, get vopsele() { return vopsele; }, get ceas() { return ceas; }, get timpLumina() { return timpLumina; },
    /**
     * Pune pe pânză starea dată. Ce e nou se coase, ce nu mai e se descoase. `iute` = fără mișcare (partidă reluată, mișcare redusă).
     * `deLa` = căsuța de la care pornesc chenarele; `val` = câte secunde îi trebuie valului de cusături ca să treacă pânza; `cifre` = la fel, pentru cifre, la o partidă nouă.
     */
    aseaza(stare, { iute = false, deLa = -1, val = 0.35, cifre = 0 } = {}) {
      iute ||= redus; const vrute = new Map(asezari(stare).map((p) => [p.cheie, p])), [x0, y0] = deLa >= 0 ? centru(deLa) : [0, 0], pleaca = new Set(); lista = null;
      for (const [cheie, p] of piese) {
        const n = vrute.get(cheie); if (!n) { if (iute) piese.delete(cheie); else if (p.tinta) { p.tinta = 0; p.asteapta = 0; if (p.fel === "snur") p.stinge = true; } if (p.strat === 4 && !p.stinge && p.p > 0.2) pleaca.add(p.i); continue; }     // șnurul vechi se stinge în căsuța lui; cel nou se coase în a lui
        if (n.fel !== p.fel) {                                                                  // aceeași cifră, alt fir: roșu când se bate, albastru la loc
          if (!iute) piese.set(`${cheie}~${p.fel}`, { ...p, cheie: `${cheie}~${p.fel}`, tinta: 0, stinge: true, asteapta: 0 }); Object.assign(p, n, { alfa: iute ? 1 : 0, aparut: true });
        } else if (p.x !== n.x || p.y !== n.y) Object.assign(p, n);
        if (!p.tinta) { p.tinta = 1; p.asteapta = 0; if (p.fel === "snur") Object.assign(p, { stinge: false, alfa: 1 }); }
      }
      for (const [cheie, n] of vrute) if (!piese.has(cheie)) {
        const cus = CUSUTE.has(n.fel), dist = Math.hypot(n.x - x0, n.y - y0) / 216, asteapta = iute ? 0 : n.strat === 1 ? 0.12 + dist * val : n.strat === 4 && cifre ? 0.16 + (Math.hypot(n.x + 108, n.y - 108) / 306) * cifre : n.fel === "hasura" ? 0.14 : n.strat === 4 && pleaca.has(n.i) ? TIMPI.schimb : 0;
        piese.set(cheie, { ...n, p: iute || !cus ? 1 : 0, alfa: iute || cus ? 1 : 0, tinta: 1, asteapta });
      }
      // vopseaua: zona nouă urcă în timp ce zona veche pleacă
      const a = stare.aleasa ?? -1; for (const v of vopsele) v.tinta = v.i === a ? 1 : 0; if (a >= 0 && !vopsele.some((v) => v.i === a)) vopsele.push({ i: a, k: iute ? 1 : 0, tinta: 1 });
      if (iute) vopsele = vopsele.filter((v) => v.tinta).map((v) => ({ ...v, k: 1 })); else if (vopsele.length > 2) vopsele = vopsele.slice(-2);
    },
    /** Pânza tresare sub ac: se strânge puțin spre căsuță. */
    tresare(i, tare = 1) { if (redus) return; const [x, y] = centru(i); trageri.push({ x, y, t: 0, tare }); if (trageri.length > 4) trageri.shift(); },
    /** Nasturele `n` (0–9) e ținut apăsat sau lăsat; o atingere scurtă îl duce oricum până jos. */
    apasa(n, jos = true) { const b = apas[n]; b.jos = jos; if (jos) b.tine = 0.085; },
    peste(n) { apas.forEach((b, k) => (b.peste = k === n)); },
    /** Cifrele terminate: nasturele lor se stinge. */
    stinge(care) { apas.forEach((b, k) => (b.stinsT = care.has(k) ? 1 : 0)); if (redus) apas.forEach((b) => (b.stins = b.stinsT)); },
    /** Momentul de la final: după ce valul de cusături a trecut, o dungă de lumină caldă traversează pânza. */
    sarbatoreste() { sarb = redus ? -1 : 0; }, liniste() { sarb = -1; },
    /** [poziția dungii de lumină, în mm; tăria ei]. */
    get banda() { if (sarb < 1.05 || sarb > 2.75) return [0, 0]; const t = (sarb - 1.05) / 1.7; return [-230 + 460 * lin(t), Math.sin(Math.PI * t) ** 0.7]; },
    /** Trece timpul. Întoarce adevărat cât timp se mișcă ceva care cere cadre dese. */
    inainte(dt) {
      ceas += dt; if (!redus) timpLumina += dt; let viu = false;
      for (const [cheie, p] of piese) {
        if (p.asteapta > 0) { p.asteapta -= dt; viu = true; continue; } const pas = dt / durata(p);
        if (p.stinge) { p.alfa -= dt / TIMPI.umbra; viu = true; if (p.alfa <= 0) { piese.delete(cheie); lista = null; } continue; }
        if (p.aparut) { p.alfa = Math.min(1, p.alfa + dt / TIMPI.umbra); viu = true; if (p.alfa >= 1) p.aparut = false; }
        if (CUSUTE.has(p.fel)) { if (p.p !== p.tinta) { p.p = spreTinta(p.p, p.tinta, pas); viu = true; } if (!p.tinta && p.p <= 0) { piese.delete(cheie); lista = null; } }
        else { if (p.alfa !== p.tinta) { p.alfa = spreTinta(p.alfa, p.tinta, pas); viu = true; } if (!p.tinta && p.alfa <= 0) { piese.delete(cheie); lista = null; } }
      }
      for (const v of vopsele) if (v.k !== v.tinta) { v.k = spreTinta(v.k, v.tinta, dt / TIMPI.vopsea); viu = true; } vopsele = vopsele.filter((v) => v.k > 0 || v.tinta);
      for (let k = trageri.length - 1; k >= 0; k--) { trageri[k].t += dt; viu = true; if (trageri[k].t > TIMPI.tresarire) trageri.splice(k, 1); }
      for (const b of apas) { b.tine -= dt; const t = b.jos || b.tine > 0 ? 1 : 0; if (b.k !== t) { b.k = redus ? t : spreTinta(b.k, t, dt / (t ? 0.05 : 0.13)); viu = true; } const w = b.peste ? 1 : 0; if (b.viu !== w) { b.viu = spreTinta(b.viu, w, dt / 0.12); viu = true; } if (b.stins !== b.stinsT) { b.stins = spreTinta(b.stins, b.stinsT, dt / 0.35); viu = true; } if (b.tine > 0) viu = true; }
      if (sarb >= 0) { sarb += dt; viu = true; if (sarb > 3) sarb = -1; }
      return viu;
    },
    /** Piesele în ordinea în care se pun una peste alta. */
    get lista() { return (lista ||= [...piese.values()].sort((a, b) => a.strat - b.strat)); },
    /** Cât trage acum fiecare tresărire: [x, y, tărie], în mm. */
    trage() { return trageri.map((q) => { const t = q.t / TIMPI.tresarire; return [q.x, q.y, q.tare * 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t) * (1 + 0.45 * Math.sin(q.t * 75))]; }); },
  };
  return M;
}
export { STRATURI };
