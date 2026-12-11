// ==== Hora — logica pură (v1, 10.12.2026) ====
// Un joc de ritm cu un deget: rozetele vin pe marginea horei spre poartă, bați pasul când ajung acolo.
// Aici: partitura zilei (fraze, note, melodie, acorduri), arbitrajul atingerilor pe ceasul cântecului,
// reductorul stării horei (cine intră, cine iese, punctele), texte. Fără DOM, fără Web Audio —
// testat în Node (games/teste/hora.test.mjs). Pagina (hora.html) face desenul, sunetul și inputul.
//
// Toate timpurile sunt în secunde de cântec (t = 0 la pornire). Unghiurile: radiani, cu y în jos
// (ca pe canvas): π/2 e jos, la poartă.

export const HORA_START = 4;          // tu + încă trei
export const HORA_MAX = 24;           // locuri pe cerc; la 24 hora se închide
export const PERFECT = 0.075;         // ± fereastra pentru „Perfect”
export const BINE = 0.15;             // ± fereastra pentru „Bine”
export const MIN_GAP = 0.19;          // cea mai mică distanță dintre două note
export const DEBOUNCE = 0.08;         // o atingere prea aproape de cea judecată se ignoră
export const LEAD_IN = 3.0;           // prima notă (doba numără înainte)
export const RELUARE = 2.0;           // la reluarea din pauză ceasul se dă înapoi atât (doar vizual)
export const BPM_START = 96;
export const BPM_MAX = 150;
export const FRAZA_BATAI = 8;         // bătăi într-o frază obișnuită
export const POARTA = Math.PI / 2;    // poarta e jos
export const OMEGA = 2.2;             // rad/s: viteza rozetelor pe margine, aceeași la orice tempo
export const ARC_VIZIBIL = (5 * Math.PI) / 3;
export const ANTICIPARE = ARC_VIZIBIL / OMEGA;   // cât timp e vizibilă o rozetă înainte de poartă
export const RIM_MAX = 12;            // cel mult atâtea rozete pe margine deodată
export const R_RIM = 236;             // raza marginii (unități de lume) — pentru testul de spațiere

/** Pragurile instrumentelor din taraf, după mărimea horei. */
export const PRAG_INSTRUMENTE = [
  ["doba", 1], ["cobza", 5], ["tambal", 9], ["fluier", 14], ["contra", 19], ["palme", 24],
];

/** Moduri (semitonuri față de tonică) — doar în cod, fără nume în texte. */
export const MODURI = {
  hora: [0, 2, 4, 5, 7, 9, 10],
  lina: [0, 2, 3, 6, 7, 9, 10],
  sarba: [0, 1, 4, 5, 7, 8, 10],
};

/** Deblocări pe indexul frazei. */
export const DEBLOCARI = { contratimp: 3, dublu: 6, tinut: 10, aur: 14, gruparePara: 28 };

/* ─── Numere pseudo-aleatoare deterministe ─── */
export function mulberry32(a) {
  let t = a >>> 0;
  return function () {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash2(a, b) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15; h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}
const alege = (rnd, v) => v[Math.floor(rnd() * v.length)];
function alegePonderat(rnd, perechi) {
  let s = 0;
  for (const [, w] of perechi) s += w;
  let x = rnd() * s;
  for (const [v, w] of perechi) { if ((x -= w) < 0) return v; }
  return perechi[perechi.length - 1][0];
}

/* ─── Tempo ─── */

/** Tempo și felul frazei p: cicluri de șase fraze — hora, apoi sârba care iuțește, apoi o horă lină. */
export function tempo(p) {
  const c = Math.floor(p / 6), j = p % 6, baza = BPM_START + 5 * c;
  const bpmJ = (jj) => Math.min(BPM_MAX, baza + 2 * jj + (jj >= 3 ? 3 : 0));
  if (j <= 4) return { bpm: bpmJ(j), fel: j <= 2 ? "hora" : "sarba" };
  return { bpm: Math.max(BPM_START, Math.round(0.8 * bpmJ(4))), fel: "lina" };
}
export const dificultate = (p) => Math.min(1, p / 60);

/* ─── Celulele partiturii (în optimi, într-o celulă de patru optimi = două bătăi) ─── */
// fiecare notă a celulei: [optime, tip, durataInOptimi]
const CELULE = {
  pas1: [[0, "pas", 0]],
  pas2: [[0, "pas", 0], [2, "pas", 0]],
  contra1: [[1, "pas", 0], [3, "pas", 0]],
  contra2: [[0, "pas", 0], [3, "pas", 0]],
  batuta: [[0, "dublu", 0], [1, "dublu", 0], [2, "pas", 0]],
  invartita: [[0, "tinut", 2]],
  pauza: [],
};
const INCEP_PE_UNU = ["pas1", "pas2", "contra2", "batuta", "invartita"];

function poolCelule(p, fel) {
  const d = dificultate(p);
  if (fel === "lina") return [["pas1", 3], ["pas2", 2], ["pauza", 1]];
  if (p < DEBLOCARI.contratimp) return [["pas1", 2], ["pas2", 3]];
  const pool = [["pas1", 2], ["pas2", 3 - d], ["contra1", 1 + d], ["contra2", 1 + d]];
  if (p >= DEBLOCARI.dublu) pool.push(["batuta", 1 + 2 * d]);
  if (p >= DEBLOCARI.tinut) pool.push(["invartita", 0.8 + d]);
  return pool;
}

/** Grupările inegale ale unei măsuri (în optimi). */
const GRUPARI = [[2, 2, 3], [3, 2, 2], [2, 3, 2, 2], [2, 2, 2, 3]];

/* ─── Melodia și acordurile ─── */

/** Treaptă (index în mod, poate trece de octavă) → semitonuri față de tonică. */
export function semiton(mod, grad) {
  const o = Math.floor(grad / 7), r = ((grad % 7) + 7) % 7;
  return mod[r] + 12 * o;
}

/**
 * Melodia unei fraze: întrebare (prima jumătate) și răspuns (a doua), cu notele pe pozițiile date
 * (toate notele partiturii cad pe note ale melodiei, ca pașii tăi să lovească accentele). Mers
 * aproape treptat, ambitus de cel mult o octavă și o cvartă, salturi de cel mult o cvintă, final pe tonică.
 * Întoarce [{o, grad, dur}] cu o și dur în optimi.
 */
export function melodieFraza(rnd, mod, optimi, pozitii) {
  const poz = [...new Set(pozitii.filter((o) => o >= 0 && o < optimi))].sort((a, b) => a - b);
  if (!poz.length || poz[0] !== 0) poz.unshift(0);
  const jum = Math.floor(optimi / 2);
  if (!poz.includes(jum)) { poz.push(jum); poz.sort((a, b) => a - b); }
  const LO = -1, HI = 8;                                   // ambitus: cel mult o octavă și o cvartă în orice mod
  const n = poz.length, kR = poz.indexOf(jum);
  const grade = [];
  let g = alege(rnd, [0, 2, 4]);
  for (let k = 0; k < n; k++) {
    if (k === kR) g = grade[0];                            // răspunsul începe ca întrebarea
    else if (k === kR + 1) g = grade[1];
    else if (k > 0) g = Math.max(LO, Math.min(HI, g + alegePonderat(rnd, [[-2, 1], [-1, 3], [1, 3], [2, 1], [0, 1]])));
    grade.push(g);
  }
  // finalul pe tonică (0 sau 7, cea mai apropiată de nota dinainte)
  const pen = grade[n - 2] ?? 0;
  grade[n - 1] = Math.abs(semiton(mod, pen) - 12) < Math.abs(semiton(mod, pen)) ? 7 : 0;
  // salturi mai mari de o cvintă: mutăm o notă neprotejată spre vecina ei, până dispar
  const protejate = new Set([0, 1, kR, kR + 1, n - 1]);
  for (let trecere = 0; trecere < 24; trecere++) {
    let schimbat = false;
    for (let k = 1; k < n; k++) {
      const a = semiton(mod, grade[k - 1]), b2 = semiton(mod, grade[k]);
      if (Math.abs(b2 - a) <= 7) continue;
      if (!protejate.has(k - 1)) grade[k - 1] += Math.sign(grade[k] - grade[k - 1]);
      else if (!protejate.has(k)) grade[k] += Math.sign(grade[k - 1] - grade[k]);
      else continue;
      schimbat = true;
    }
    if (!schimbat) break;
  }
  return poz.map((o, k) => ({ o, grad: grade[k], dur: (k + 1 < n ? poz[k + 1] : optimi) - o }));
}

/** Acordurile frazei (trepte), câte unul pe fiecare din cele patru sferturi. */
export function acorduriFraza(rnd) {
  return alege(rnd, [[0, 0, 4, 0], [0, 6, 4, 0], [0, 3, 4, 0]]).slice();
}

/* ─── Frazele și notele ─── */

/** O frază de la timpul t0 (secunde). Independentă: același (seed, p) dă aceeași frază. */
export function generareFraza(seed, p, t0) {
  const rnd = mulberry32(hash2(seed, p));
  const { bpm, fel } = tempo(p);
  const optime = 30 / bpm;
  const c = Math.floor(p / 6);
  const modNume = fel === "lina" ? "lina" : alegePonderat(mulberry32(hash2(seed, 1000 + c)), [["hora", 2], ["sarba", 1]]);
  const mod = MODURI[modNume];
  let celule = [], grupare = null, local = [];          // local: [optime, tip, durOptimi]
  let optimi;
  const inegala = fel !== "lina" && p >= DEBLOCARI.gruparePara && rnd() < 0.25 + 0.25 * dificultate(p);
  if (inegala) {
    grupare = alege(rnd, GRUPARI).slice();
    const masura = grupare.reduce((a, b) => a + b, 0);
    optimi = 2 * masura;
    for (let m = 0; m < 2; m++) {
      let o = m * masura;
      for (const gr of grupare) { local.push([o, "pas", 0]); o += gr; }
    }
    celule = ["inegala", "inegala"];
  } else {
    optimi = 2 * FRAZA_BATAI;
    const pool = poolCelule(p, fel);
    const c0 = alegePonderat(rnd, pool.filter(([n]) => INCEP_PE_UNU.includes(n)));
    const c1 = alegePonderat(rnd, pool);
    let c3 = alegePonderat(rnd, pool);
    if (pool.length > 1) for (let k = 0; k < 4 && c3 === c1; k++) c3 = alegePonderat(rnd, pool);
    celule = [c0, c1, c0, c3];                          // întrebare (0,1) și răspuns (0, variat)
    celule.forEach((nume, k) => { for (const [o, tip, d] of CELULE[nume]) local.push([4 * k + o, tip, d]); });
  }
  // nota aurie: ultima notă a frazei, dacă e un pas simplu
  if (p >= DEBLOCARI.aur && fel !== "lina" && local.length && rnd() < 0.5) {
    const ult = local[local.length - 1];
    if (ult[1] === "pas") ult[1] = "aur";
  }
  const pozMelodie = [...local.map((x) => x[0])];
  for (let o = 0; o < optimi; o += 2) pozMelodie.push(o);
  const melodie = melodieFraza(rnd, mod, optimi, pozMelodie);
  const acorduri = acorduriFraza(rnd);
  const note = local.map(([o, tip, d]) => ({ t: t0 + o * optime, tip, dur: d * optime, o }));
  return { p, t0, bpm, fel, mod: modNume, grupare, optimi, celule, melodie, acorduri, note, durata: optimi * optime };
}

/** Partitura zilei: se lungește leneș, frază cu frază. */
export function construiesteHora(seed) {
  return { seed: seed >>> 0, fraze: [], note: [] };
}
export function extindeHora(h, tMax) {
  while (!h.note.length || h.note[h.note.length - 1].t < tMax + ANTICIPARE) {
    const p = h.fraze.length;
    const t0 = p ? h.fraze[p - 1].t0 + h.fraze[p - 1].durata : LEAD_IN;
    const f = generareFraza(h.seed, p, t0);
    h.fraze.push(f);
    let primaDubla = -1;
    for (const n of f.note) {
      const i = h.note.length;
      const nota = { i, t: n.t, tip: n.tip, dur: n.dur, pereche: -1, fraza: p };
      if (n.tip === "dublu") {
        if (primaDubla < 0) primaDubla = i;
        else { nota.pereche = primaDubla; h.note[primaDubla].pereche = i; primaDubla = -1; }
      }
      h.note.push(nota);
    }
  }
  return h;
}

/* ─── Arbitrajul ─── */
const EPS = 1e-9;                     // margini exacte, fără erori de virgulă mobilă

/** Fereastra efectivă a notei i: ±BINE, tăiată la jumătatea distanței față de vecini (nu se suprapun). */
export function fereastra(note, i) {
  const t = note[i].t;
  let a = t - BINE, b = t + BINE;
  if (i > 0) a = Math.max(a, (note[i - 1].t + t) / 2);
  if (i + 1 < note.length) b = Math.min(b, (t + note[i + 1].t) / 2);
  return [a, b];
}

/** Notele de la cursor încolo a căror fereastră s-a încheiat (ratate). */
export function expirate(note, cursor, tSec) {
  const out = [];
  for (let i = cursor; i < note.length; i++) {
    if (fereastra(note, i)[1] + EPS < tSec) out.push(i);
    else break;
  }
  return out;
}

/** O atingere la tSec: nota de la cursor, dacă atingerea e în fereastra ei; altfel pas în gol (i = -1). */
export function judeca(note, cursor, tSec) {
  if (cursor >= note.length) return { i: -1 };
  const [a, b] = fereastra(note, cursor);
  if (tSec < a - EPS || tSec > b + EPS) return { i: -1 };
  const dt = tSec - note[cursor].t;
  return { i: cursor, calitate: Math.abs(dt) <= PERFECT + EPS ? "perfect" : "bine", dt };
}

/** Eliberarea unei note ținute la tSec: coada reușită sau scăpată prea devreme. */
export function eliberare(nota, tSec) {
  return tSec >= nota.t + nota.dur - BINE - EPS ? "coada" : "scapat";
}

/* ─── Hora: starea și reductorul ─── */

export const pasiPentruIntrare = (m, lina) => Math.max(2, Math.min(8, 2 + Math.ceil(m / 4)) - (lina ? 1 : 0));
export const multiplicator = (m) => 1 + Math.floor(m / 5);
export function instrumenteActive(m) {
  return PRAG_INSTRUMENTE.filter(([, prag]) => m >= prag).map(([n]) => n);
}

export function stareInitiala() {
  return {
    marime: HORA_START, maxHora: HORA_START, seria: 0, combo: 0, comboMax: 0, scor: 0, mult: multiplicator(HORA_START),
    perfecte: 0, bine: 0, ratate: 0, lina: false, gata: false, inchisa: false, efecte: [],
    batute: 0, invartite: 0, aurii: 0, sarba: false, frazaCurata: true, faraGreseala: false,
  };
}

function schimbaMarimea(s, noua, efecte) {
  const inainte = new Set(instrumenteActive(s.marime)), dupa = new Set(instrumenteActive(noua));
  for (const [n] of PRAG_INSTRUMENTE) {
    if (dupa.has(n) && !inainte.has(n)) efecte.push({ instrument: n, on: true });
    if (!dupa.has(n) && inainte.has(n)) efecte.push({ instrument: n, on: false });
  }
  s.marime = noua;
  s.maxHora = Math.max(s.maxHora, noua);
  s.mult = multiplicator(noua);
}

/** Reductorul: o stare nouă pentru fiecare eveniment. După „gata”, nimic nu se mai schimbă. */
export function pasHora(stare, ev) {
  if (stare.gata) return { ...stare, efecte: [] };
  const s = { ...stare, efecte: [] };
  const e = s.efecte;
  const rup = () => { s.seria = 0; s.combo = 0; s.frazaCurata = false; };
  if (ev.tip === "lovit") {
    s.combo++; s.comboMax = Math.max(s.comboMax, s.combo); s.seria++;
    const baza = ev.calitate === "perfect" ? 100 : 60;
    if (ev.calitate === "perfect") s.perfecte++; else { s.bine++; s.frazaCurata = false; }
    const aur = ev.notaTip === "aur";
    if (aur) { s.aurii++; e.push("hop"); }
    if (ev.notaTip === "dublu") s.batute++;
    if (ev.notaTip === "tinut") s.invartite++;
    s.scor += baza * (aur ? 2 : 1) * s.mult;
    if (s.seria >= pasiPentruIntrare(s.marime, s.lina)) {
      s.seria = 0;
      if (s.marime < HORA_MAX) {
        schimbaMarimea(s, s.marime + 1, e);
        e.push("intra");
        if (s.marime === HORA_MAX && !s.inchisa) { s.inchisa = true; e.push("inchisa"); }
      } else {
        s.scor += 500 * s.mult;
        e.push("plina");
      }
    }
  } else if (ev.tip === "ratat") {
    rup();
    s.ratate++;
    // prima frază e încălzirea: ratările rup seria, dar nu scot pe nimeni din horă
    const costa = ev.fraza !== 0 && ev.notaTip !== "aur" && !(ev.notaTip === "dublu" && ev.perecheRatata);
    if (costa) {
      schimbaMarimea(s, s.marime - 1, e);
      e.push("iese");
      if (s.marime <= 1) { s.marime = 1; s.gata = true; e.push("gata"); }
    }
  } else if (ev.tip === "gol") {
    rup();
  } else if (ev.tip === "coada") {
    if (ev.ok) { if (!ev.faraBonus) s.scor += 50 * s.mult; e.push("rotire"); }
    else { rup(); e.push("scapat"); }
  } else if (ev.tip === "fraza") {
    if (stare.frazaCurata && ev.notePrecedente > 0) s.faraGreseala = true;
    s.frazaCurata = true;
    s.lina = ev.fel === "lina";
    if (ev.fel === "sarba") s.sarba = true;
  }
  return s;
}

/* ─── Unghiuri ─── */

/** Unghiul rozetei unei note la timpul tAcum: la poartă exact pe notă, înainte (în urmă pe cerc) mai devreme. */
export const unghiMarker = (tNota, tAcum) => POARTA + OMEGA * (tNota - tAcum);
const DELTA_LOC = (2 * Math.PI) / HORA_MAX;
/** Locul k din lanț: 0 = tu (jos), apoi alternativ de o parte și de alta, ultimul sus (închide hora). */
export function unghiLoc(k) {
  const off = k === 0 ? 0 : k % 2 ? (k + 1) / 2 : -(k / 2);
  return POARTA + off * DELTA_LOC;
}

/* ─── Palete, insigne, sincronizare ─── */

export const PALETE = [
  { id: "rosu", nume: "Roșu și negru", prag: 0 },
  { id: "albastru", nume: "Albastru și alb", prag: 8 },
  { id: "ocru", nume: "Ocru și verde", prag: 12 },
  { id: "visiniu", nume: "Vișiniu și auriu", prag: 16 },
  { id: "plina", nume: "Hora plină", prag: 24 },
];
export function paletaPentru(maxHoraRecord) {
  return PALETE.filter((p) => (maxHoraRecord || 0) >= p.prag).map((p) => p.id);
}
export const INSIGNE = [
  { id: "batuta", nume: "Prima bătută", ok: (r) => r.batute > 0 },
  { id: "invartita", nume: "Prima învârtită", ok: (r) => r.invartite > 0 },
  { id: "hop", nume: "Hop!", ok: (r) => r.aurii > 0 },
  { id: "sarba", nume: "Sârba", ok: (r) => !!r.sarba },
  { id: "inchisa", nume: "Hora s-a închis", ok: (r) => !!r.inchisa },
  { id: "faraGreseala", nume: "O frază fără greșeală", ok: (r) => !!r.faraGreseala },
];
export function insigneNoi(rezultat, vechi) {
  const are = new Set(vechi || []);
  return INSIGNE.filter((x) => !are.has(x.id) && x.ok(rezultat)).map((x) => x.id);
}
/** Dacă bați constant decalat (mediana erorilor, ms), îți propune o corecție; altfel 0. */
export function sugestieDecalaj(eroriMs) {
  if (!eroriMs || eroriMs.length < 16) return 0;
  const v = [...eroriMs].sort((a, b) => a - b), m = v.length;
  const med = m % 2 ? v[(m - 1) / 2] : (v[m / 2 - 1] + v[m / 2]) / 2;
  if (Math.abs(med) <= 25) return 0;
  return Math.max(-150, Math.min(150, Math.round(med / 10) * 10));
}

/* ─── Texte ─── */
export const formatNumar = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export function plural(n, unu, multe) {
  if (n === 1) return `1 ${unu}`;
  const de = (n % 100 === 0 && n > 0) || n % 100 >= 20 ? "de " : "";
  return `${n} ${de}${multe}`;
}
const cuNumar = (n, unu, multe) => plural(n, unu, multe).replace(/^\d+/, formatNumar(n));
export function textScor(scor, maxHora) {
  return `Hora zilei: ${cuNumar(scor, "punct", "puncte")} · cerc de ${cuNumar(maxHora, "dansator", "dansatori")}`;
}
/** Cărămizile grilei de share, după mărimea horei. */
export function caramida(m) {
  if (m >= 24) return "🌟";
  if (m >= 19) return "🟩";
  if (m >= 14) return "🟨";
  if (m >= 9) return "🟧";
  if (m >= 5) return "🟫";
  return "⬛";
}
export function grilaShare({ maxHora, fraze, perfecte, istoric }) {
  const ist = istoric && istoric.length ? istoric : [maxHora];
  const linie = Array.from({ length: 10 }, (_, k) => caramida(ist[Math.min(ist.length - 1, Math.floor((k * ist.length) / 10))])).join("");
  return `💃 ×${maxHora} · 🔥 ${fraze} · ✨ ${perfecte}\n${linie}`;
}

export const TEXTE = {
  intra: "Intră în horă",
  atinge: "Atinge pe ritm",
  perfect: "Perfect",
  bine: "Bine",
  ratat: "Ratat",
  incalzire: "Încălzire, nu-i nimic",
  gol: "Pas în gol",
  scapat: "Scăpat",
  hop: "Hop!",
  aIntrat: "S-a prins în horă!",
  aIesit: "A ieșit din horă",
  gata: "Ai rămas singur — gata hora",
  lina: "Hora lină",
  sarba: "Sârba!",
  inchisa: "Hora s-a închis!",
  plina: "Hora plină!",
  pauza: "Pauză",
  continua: "Continuă",
  sunet: "Sunet",
  dinNou: "Mai joacă o horă",
  record: "Record nou!",
  celMaiMare: "Cel mai mare cerc",
  deblocat: "Ce ai deblocat",
  trimite: "Trimite rezultatul",
  sincronizare: "Sincronizare",
  devreme: "Lovesc prea devreme",
  tarziu: "Lovesc prea târziu",
  sugestie: "Pari să bați constant puțin decalat față de ritm. Ajustez sincronizarea?",
};
