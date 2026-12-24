// ==== Stack Tower — regulile (v1, 24.12.2026) ====
// Fără DOM, fără ceas propriu: pagina cheamă `pas` de 60 de ori pe secundă, indiferent de ecran, și `asaza` la o apăsare.
// Regulile sunt cele din jocul vechi, pas cu pas; games/teste/stack-tower.test.mjs le compară cu codul vechi copiat cuvânt cu cuvânt.

/** Lumea regulilor, în unitățile jocului vechi: 1 unitate = 1 cm în scenă. */
export const LUME = 360, BAZA = { x: 70, w: 220 }, NIVEL = 30, PAS = 1 / 60, STANGA = -220, DREAPTA = 360, VITEZA = 2.5, SPOR = 0.15, MINIM = 20;
export const CHEIE = "gro:stack-tower:record";
/** De la lățimea asta în jos grinda crapă: numai se vede și se aude, regulile nu se schimbă. */
export const INGUST = 40;
/** Până la atâtea unități pe dinafară potrivirea e „aproape perfectă”: praf, așchii și sunet plin, fără o bucată care cade. Lățimea se ia ca în jocul vechi. */
export const POTRIVIT = 4;

/** Recordul din stocare. Orice altceva decât un număr întreg pozitiv înseamnă că nu există. */
export const citesteRecord = (t) => (/^\d{1,6}$/.test(t ?? "") ? Number(t) : 0);

/** Starea dinaintea primei partide: numai butucul de jos. */
export const stareInitiala = (best = 0) => ({ stare: "start", asezate: [{ ...BAZA }], activa: null, dir: 1, viteza: VITEZA, scor: 0, pasi: 0, best, record: false });

/** Bucata nouă vine la întâmplare din stânga sau din dreapta, cu lățimea celei de dedesubt. */
const bucata = (w, hazard) => ({ x: 0.5 > hazard() ? STANGA : DREAPTA, w });

export function porneste(J, hazard = Math.random) { Object.assign(J, stareInitiala(J.best), { stare: "joc", activa: bucata(BAZA.w, hazard) }); return J; }

/** Un pas de 1/60 s: întâi mutarea, apoi cele două întoarceri, în ordinea din jocul vechi. */
export function pas(J) {
  if (J.stare !== "joc") return; const a = J.activa; J.pasi++; a.x += J.dir * J.viteza;
  if (a.x + a.w > 370) J.dir = -1; if (a.x < -10) J.dir = 1;
}
/** Unde ar fi bucata peste o fracțiune de pas. Desenul o folosește ca să meargă lin pe orice ecran. */
export const intre = (J, f) => J.activa.x + J.dir * J.viteza * f;

/**
 * O apăsare: bucata cade unde e. Întoarce ce s-a întâmplat, pentru imagine și sunet:
 *   { fel: "asezat", nivel, x, w, taiat: { x, w, parte: -1 | 1 } | null, abatere } sau { fel: "gata", x, w, nivel }.
 * `null` când nu e nimic de așezat.
 */
export function asaza(J, hazard = Math.random) {
  if (J.stare !== "joc" || !J.activa) return null;
  const t = J.asezate.at(-1), r = J.activa, x = Math.max(t.x, r.x), w = Math.min(t.x + t.w, r.x + r.w) - x, nivel = J.scor + 1;
  if (w < MINIM) { J.stare = "gata"; J.record = J.scor > J.best; if (J.record) J.best = J.scor; return { fel: "gata", x: r.x, w: r.w, nivel, langa: w <= 0 }; }
  const rest = r.w - w, parte = r.x < t.x ? -1 : 1;
  J.asezate.push({ x, w }); J.scor++; J.viteza += SPOR; J.activa = bucata(w, hazard); J.dir = J.asezate.length % 2 === 0 ? 1 : -1;
  return { fel: "asezat", nivel, x, w, taiat: rest > 0 ? { x: parte < 0 ? r.x : x + w, w: rest, parte } : null, abatere: rest };
}

/* ─── Lemnul: ce esență are fiecare grindă. Ordinea e cea din imaginea aprobată ─── */
/** Treapta de cenușiu: două grinzi vecine nu sunt niciodată din aceeași. */
export const TREAPTA = { stejar: 0, nuc: 0, cires: 1, salcam: 1, batran: 1, paltin: 2, brad: 2 };
export const ESENTE = Object.keys(TREAPTA);
const ORDINE = ["stejar", "paltin", "nuc", "brad", "cires", "stejar", "batran", "paltin", "nuc", "cires", "brad", "salcam",
  "nuc", "salcam", "stejar", "paltin", "batran", "nuc", "brad", "cires", "stejar", "batran", "nuc", "salcam", "stejar", "cires", "nuc", "paltin", "nuc", "cires",
  "brad", "salcam", "paltin", "batran", "brad", "cires", "paltin", "batran"];
/** Nivelurile din nor au numai trepte închise și medii, cele de noapte numai deschise și medii: turnul rămâne citeț. */
export const ingaduite = (n) => (n >= 21 && n <= 26 ? [0, 1] : n >= 30 ? [1, 2] : [0, 1, 2]);
/** Primele trei esențe ajung la prima imagine; restul vin în timpul partidei, în ordinea în care e nevoie de ele. */
export const PRIMELE = ["stejar", "paltin", "nuc"], URMATOARELE = ["brad", "cires", "batran", "salcam"];
/**
 * Esența grinzii de la nivelul `n`, peste una de `sub`. Se hotărăște când grinda apare și nu se mai schimbă.
 * Dacă lemnul din ordine nu a sosit încă, se ia altul dintre cele sosite, cu aceleași reguli.
 */
export function esenta(n, sub, sosite = ESENTE, dinainte = null) {
  const da = ingaduite(n), bun = (e) => sosite.includes(e) && da.includes(TREAPTA[e]) && (!sub || TREAPTA[e] !== TREAPTA[sub]), plan = n < ORDINE.length ? ORDINE[n] : ORDINE[30 + ((n - 30) % 8)];
  if (n % 10 === 9 && bun("cires")) return "cires";              // grinda crestată de dulgher: numai cireșul are foaia ei
  if (bun(plan)) return plan;
  const l = sosite.filter(bun); if (l.length) return l.find((e) => e !== dinainte) || l[0];
  return sosite.find((e) => e in TREAPTA && (!sub || TREAPTA[e] !== TREAPTA[sub])) || sosite[0];
}
/** Cum se întoarce grinda: altă față, oglindită sau nu, alt loc din foaia de lemn, așezată cu un fir mai în față. Din număr, deci aceeași la fiecare desen. */
export const infatisare = (n) => { const r = (k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }; return { fata: n % 2, oglinda: n % 3 === 1, u: r(1), muta: 0.011 * Math.sin(n * 2.4 + 1), capat: Math.floor(r(2) * 2), crestata: n % 10 === 9, samanta: r(3) }; };
