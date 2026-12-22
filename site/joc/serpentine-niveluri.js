// ==== Serpentine — nivelurile, garajul și progresul (v2, 22.12.2026) ====
// Date și reguli pure, fără DOM. Pragurile de timp vin din sweep-ul din games/teste/serpentine.test.mjs, nu din ochi.
import { creeazaTraseu, clamp, formatNumar, formatTimp, mulberry32, PAS } from "./serpentine.js?v=2";
import { MASINA, stareNoua, pas, pilot } from "./serpentine-fizica.js?v=2";

/* ─── Drumurile. `forma` ajunge în generatorul de traseu, `relief` în cel de teren, `tema` în scenă. ─── */
export const ZONE = [
  { id: "fagaras", nume: "Transfăgărășan", loc: "Munții Făgăraș", prag: 0, scurt: "Ace de păr strânse și turme pe drum",
    forma: {}, relief: {}, tema: { cer: "aur", ore: [0, 1], padure: 1, copac: "brad" } },
  { id: "transalpina", nume: "Transalpina", loc: "Munții Parâng", prag: 4, scurt: "Creastă deschisă, viraje largi, vânt",
    forma: { unghi: [0.82, 1.08], raza: [27, 44], lat: [48, 96], lungMin: 90, unduire: [0.12, 0.30], panta: 0.10, pantaAc: 0.08, mix: { bujori: 30, oi: 18, masina: 26, camion: 8, bolovan: 10 } },
    relief: { perete: 165, inalt: 30, colt: 1.2, valuri: 15, nori: 48 }, tema: { cer: "zi", ore: [0, 0.55], padure: 0.06, copac: "jneapan", iarba: "alpin", vant: 1 } },
  { id: "bicaz", nume: "Cheile Bicazului", loc: "Munții Hășmaș", prag: 9, scurt: "Pereți de calcar din care cad pietre",
    forma: { unghi: [0.95, 1.22], raza: [16.5, 22], lat: [24, 50], lungMin: 74, unduire: [0.08, 0.2], panta: 0.10, copertine: 2, pete: 0.35, petePe: ["apa", "pietris"], mix: { bujori: 30, cadere: 30, masina: 24, camion: 8, bolovan: 8 } },
    relief: { perete: 72, inalt: 215, colt: 0.72, abrupt: 22, valuri: 7, lac: false, nori: 70 }, tema: { cer: "umbra", ore: [0, 0.6], padure: 0.55, copac: "brad", stanca: "calcar" } },
  { id: "rarau", nume: "Transrarău", loc: "Munții Rarău", prag: 15, scurt: "Pădure de toamnă, frunze ude pe asfalt",
    forma: { unghi: [1.12, 1.32], raza: [16, 21], lat: [44, 88], panta: 0.115, mu: 0.88, pete: 1, petePe: ["frunze", "frunze", "apa"], mix: { bujori: 30, urs: 18, masina: 24, bolovan: 14, caruta: 8 } },
    relief: { perete: 150, inalt: 40, valuri: 12, lac: false, nori: 80 }, tema: { cer: "toamna", ore: [0.1, 0.8], padure: 2.2, copac: "toamna", iarba: "toamna", frunze: 1 } },
  { id: "prislop", nume: "Pasul Prislop", loc: "Maramureș", prag: 21, scurt: "Ceață de dimineață, căruțe și căpițe",
    forma: { unghi: [1.0, 1.25], raza: [19, 28], lat: [50, 98], unduire: [0.12, 0.26], panta: 0.115, mu: 0.92, pete: 0.3, petePe: ["apa"], mix: { bujori: 28, caruta: 20, oi: 18, masina: 24, bolovan: 6 } },
    relief: { perete: 175, inalt: 26, valuri: 14, lac: false, nori: 74 }, tema: { cer: "ceata", ore: [0, 0.8], padure: 0.8, copac: "brad", iarba: "fanete", capite: 1, ceata: 7 } },
  { id: "bucegi", nume: "Transbucegi", loc: "Munții Bucegi", prag: 28, scurt: "Zăpadă, polei și noapte",
    forma: { unghi: [1.15, 1.32], raza: [18, 24], lat: [48, 92], panta: 0.09, pantaAc: 0.06, mu: 0.46, pete: 0, petePe: ["gheata"], mix: { bujori: 34, masina: 20, bolovan: 12, camion: 6, urs: 6 } },
    relief: { perete: 145, inalt: 58, valuri: 12, nori: 60 }, tema: { cer: "iarna", ore: [0.25, 1], padure: 1.1, copac: "brad", zapada: 1, ninge: 1 } },
];

/* ─── Etapele: câte trei pe fiecare drum. Prima stea e mereu sosirea; celelalte două cer altceva de la tine. ─── */
const M = (o) => o;
export const NIVELURI = [
  M({ id: "fagaras-1", zona: 0, nume: "Prima serpentină", spune: "Drum scurt, ca să prinzi volanul.", seed: 11, forma: { leguri: 5, mix: { bujori: 80, bolovan: 20 } }, limita: 120, stele: [["bujori", 0.6], ["curat", 0]] }),
  M({ id: "fagaras-2", zona: 0, nume: "Turma", spune: "Oile au prioritate. Claxonul le grăbește.", seed: 22, forma: { leguri: 8, mix: { bujori: 40, oi: 60 } }, limita: 180, stele: [["oi", 0], ["timp", 0]] }),
  M({ id: "fagaras-3", zona: 0, nume: "Înainte de apus", spune: "Drumul întreg, cu tot ce trăiește pe el.", seed: 33, forma: { leguri: 11 }, limita: 240, stele: [["stare", 80], ["timp", 0]] }),
  M({ id: "transalpina-1", zona: 1, nume: "Drumul Regelui", spune: "Viraje largi, piciorul greu.", seed: 41, forma: { leguri: 7 }, limita: 190, stele: [["bujori", 0.65], ["timp", 0]] }),
  M({ id: "transalpina-2", zona: 1, nume: "Rafale", spune: "Vântul împinge mașina de pe bandă. Ține volanul contra lui.", seed: 42, forma: { leguri: 8, mix: { bujori: 40, masina: 34, bolovan: 26 } }, vant: 21, limita: 200, stele: [["curat", 1], ["timp", 0]] }),
  M({ id: "transalpina-3", zona: 1, nume: "Coloana", spune: "Camioane și căruțe înainte, mașini din față. Alege momentul.", seed: 43, forma: { leguri: 9, rar: 0.9, mix: { bujori: 22, camion: 34, caruta: 16, masina: 28 } }, limita: 240, stele: [["razant", 2], ["stare", 85]] }),
  M({ id: "bicaz-1", zona: 2, nume: "Umbra pereților", spune: "Drum îngust între stânci. Sub copertine asfaltul e uscat.", seed: 51, forma: { leguri: 8, mix: { bujori: 46, masina: 34, bolovan: 20 } }, limita: 170, stele: [["bujori", 0.65], ["timp", 0]] }),
  M({ id: "bicaz-2", zona: 2, nume: "Cad pietre", spune: "Când vezi praf pe perete, e deja târziu.", seed: 52, forma: { leguri: 9, rar: 0.85, mix: { bujori: 30, cadere: 58, masina: 12 } }, limita: 190, stele: [["curat", 1], ["timp", 0]] }),
  M({ id: "bicaz-3", zona: 2, nume: "Damigeana cu afinată", spune: "Peste 0,6 g se varsă. Frânează înainte de viraj, nu în el.", seed: 53, forma: { leguri: 8, mix: { bujori: 50, masina: 28, bolovan: 22 } }, fragil: 0.6, limita: 190, stele: [["marfa", 60], ["marfa", 85]] }),
  M({ id: "rarau-1", zona: 3, nume: "Covor de frunze", spune: "Frunzele ude alunecă aproape ca gheața.", seed: 61, forma: { leguri: 8 }, limita: 200, stele: [["bujori", 0.6], ["curat", 1]] }),
  M({ id: "rarau-2", zona: 3, nume: "Cu spatele înainte", spune: "Frâna de mână înainte de ac, volan contra după. Vrem derapaje.", seed: 62, forma: { leguri: 9, pete: 0.5, mix: { bujori: 84, bolovan: 16 } }, limita: 230, stele: [["stil", 900], ["stil", 2500]] }),
  M({ id: "rarau-3", zona: 3, nume: "Potopul", spune: "Plouă. Peste 70 km/h, prin bălți, roțile plutesc.", seed: 63, forma: { leguri: 10, mu: 0.70, umed: true, pete: 1.1, petePe: ["apa", "apa", "frunze"] }, vreme: "ploaie", limita: 260, stele: [["stare", 75], ["timp", 0]] }),
  M({ id: "prislop-1", zona: 4, nume: "Nu se vede nimic", spune: "Ceață deasă. Indicatoarele sunt prietenii tăi.", seed: 71, forma: { leguri: 9 }, ceata: 1.7, limita: 230, stele: [["bujori", 0.6], ["stare", 80]] }),
  M({ id: "prislop-2", zona: 4, nume: "La târg cu ouăle", spune: "Un coș cu ouă pe banchetă și căruțe în față.", seed: 72, forma: { leguri: 9, mix: { bujori: 34, caruta: 34, oi: 16, masina: 16 } }, fragil: 0.55, limita: 230, stele: [["marfa", 60], ["marfa", 85]] }),
  M({ id: "prislop-3", zona: 4, nume: "Frâne încinse", spune: "Coborâre lungă, frâne vechi. Când se încing, nu mai țin.", seed: 73, forma: { leguri: 13, panta: 0.155, pantaAc: 0.10, mix: { bujori: 46, masina: 28, bolovan: 14, caruta: 12 } }, discuri: 0.14, limita: 300, stele: [["frane", 450], ["timp", 0]] }),
  M({ id: "bucegi-1", zona: 5, nume: "Prima zăpadă", spune: "Totul durează de două ori mai mult: frânarea, virajul, oprirea.", seed: 81, forma: { leguri: 8 }, limita: 250, stele: [["bujori", 0.6], ["curat", 1]] }),
  M({ id: "bucegi-2", zona: 5, nume: "Polei", spune: "Petele lucioase nu iartă. Treci drept peste ele, fără frână.", seed: 82, forma: { leguri: 9, pete: 0.9 }, limita: 270, stele: [["stare", 80], ["timp", 0]] }),
  M({ id: "bucegi-3", zona: 5, nume: "Ultima cursă", spune: "Noapte, viscol, polei. Dacă ajungi, ești de-al muntelui.", seed: 83, forma: { leguri: 11, pete: 0.7, mix: { bujori: 28, masina: 26, bolovan: 18, camion: 12, urs: 10 } }, vant: 13, noapte: true, limita: 330, stele: [["stare", 70], ["timp", 0]] }),
];
/** Pragurile de timp (secunde), calibrate pe șoferii simulați. */
const TIMPI = { "fagaras-2": 104.5, "fagaras-3": 147.5, "transalpina-1": 91.5, "transalpina-2": 98, "bicaz-1": 71, "bicaz-2": 78.4, "rarau-3": 129.5, "prislop-3": 160, "bucegi-2": 157, "bucegi-3": 195 };
for (const n of NIVELURI) n.stele = n.stele.map(([t, v]) => (t === "timp" ? [t, TIMPI[n.id] || 999] : [t, v]));

/** Drumul zilei: același pentru toți; ziua alege muntele. */
export function nivelulZilei(zi) {
  const r = mulberry32(zi ^ 0x2ea1), z = Math.floor(r() * ZONE.length), ploua = z !== 5 && z !== 1 && r() < 0.25;
  return { id: `zi-${zi}`, zi, zona: z, nume: "Drumul zilei", spune: ploua ? "Azi plouă la munte. Același drum pentru toată lumea." : "Același drum pentru toată lumea, doar azi.", seed: zi, forma: { leguri: 10, ...(ploua ? { mu: 0.72, umed: true, pete: 0.7, petePe: ["apa"] } : {}) }, vreme: ploua ? "ploaie" : "", limita: 330, stele: [], vant: z === 1 ? 12 : 0 };
}

/** Tot ce-i trebuie paginii ca să pornească un nivel. */
export function pregateste(niv) {
  const zona = ZONE[niv.zona], T = creeazaTraseu(niv.seed, { ...zona.forma, ...niv.forma });
  return { niv, zona, T, bujori: T.obiecte.filter((o) => o.tip === "bujor").length, tema: { ...zona.tema, ...(niv.vreme === "ploaie" ? { ploaie: 1 } : {}), ...(niv.noapte ? { ore: [0.85, 1], noapte: 1 } : {}), ...(niv.ceata ? { ceata: (zona.tema.ceata || 1) * niv.ceata } : {}) }, relief: zona.relief };
}
export const optiuni = (niv, asist) => ({ asist, fragil: niv.fragil || 0, limita: niv.limita, vant: niv.vant || 0 });

/* ─── Garajul ─── */
export const MASINI = [
  { id: "berlina", nume: "Roșioara", spune: "Berlina de familie. Tracțiune spate, iartă multe.", pret: 0, fiz: {} },
  { id: "tantar", nume: "Țânțarul", spune: "Mică și ușoară, tracțiune față. Frânează scurt, urcă greu în viteză.", pret: 250, fiz: { masa: 690, ampat: 2.1, cgFata: 0.86, cg: 0.5, ecart: 1.24, lung: 3.4, lat: 1.5, putere: 34000, cuplu: 74, f: 1, pneu: 1.03, discuri: 10500, cxa: 0.7, lateral: 3.0 } },
  { id: "duba", nume: "Furgoneta", spune: "Grea și înaltă. Marfa stă bine legată, dar se leagănă în viraje.", pret: 500, fiz: { masa: 1480, ampat: 2.6, cgFata: 1.28, cg: 0.72, ecart: 1.46, lung: 4.4, lat: 1.8, putere: 74000, cuplu: 185, f: 0, pneu: 0.96, discuri: 21000, cxa: 1.25, lateral: 6.2 }, marfa: 0.55 },
  { id: "mocan", nume: "Mocanul", spune: "Tracțiune integrală. Mai greoi pe uscat, dar pe zăpadă și noroi e acasă.", pret: 900, fiz: { masa: 1290, ampat: 2.35, cgFata: 1.12, cg: 0.66, ecart: 1.42, lung: 3.9, lat: 1.74, putere: 72000, cuplu: 190, f: 0.5, pneu: 0.95, discuri: 18000, cxa: 1.1, lateral: 4.6 }, iarna: 1.22 },
  { id: "coupe", nume: "Rândunica", spune: "Joasă, puternică, nervoasă. Derapează dacă te uiți urât la ea.", pret: 1500, fiz: { masa: 940, ampat: 2.35, cgFata: 1.2, cg: 0.45, ecart: 1.42, lung: 3.95, lat: 1.66, putere: 98000, cuplu: 172, f: 0, pneu: 1.08, frana: 1.1, discuri: 19000, cxa: 0.6, lateral: 2.9 } },
];
export function fizicaMasinii(id, niv, T) {
  const m = MASINI.find((x) => x.id === id) || MASINI[0], f = { ...MASINA, ...m.fiz };
  if (m.iarna && T && T.F.mu < 0.75) f.pneu *= m.iarna;                       // cauciucuri de teren: ajută doar unde e puțină aderență
  if (m.marfa) f.marfa = m.marfa;
  if (niv.discuri) f.discuri *= niv.discuri;
  return f;
}
export const CULORI = [["#e23a1c", "Roșu", 0], ["#e8dfc8", "Crem", 0], ["#2f6f9f", "Albastru", 4], ["#e0a92e", "Muștar", 9], ["#3f7f4f", "Verde brad", 15], ["#ff6fa3", "Bujor", 24], ["#23262e", "Noapte", 34], ["#d9b34a", "Aur", 54]];

/* ─── Obiective, stele, punctaj ─── */
export function descrie([tip, v], total) {
  switch (tip) {
    case "sosire": return "Ajungi la capăt";
    case "timp": return `Sub ${formatTimp(v)}`;
    case "bujori": return `${Math.ceil(total * v)} bujori`;
    case "curat": return v ? `Cel mult ${v === 1 ? "o lovitură" : v + " lovituri"}` : "Nicio lovitură";
    case "oi": return "Nicio oaie atinsă";
    case "stare": return `Mașina peste ${v}%`;
    case "marfa": return `Marfa peste ${v}%`;
    case "stil": return `${formatNumar(v)} puncte de stil`;
    case "razant": return `${v} depășiri la mustață`;
    case "frane": return `Frâne sub ${v} °C`;
  }
}
export function indeplinit([tip, v], J, total) {
  if (!J.gata || J.esec) return false; const t = J.t + J.penal;
  switch (tip) {
    case "sosire": return true;
    case "timp": return t <= v;
    case "bujori": return J.bujori >= Math.ceil(total * v);
    case "curat": return J.lovituri <= v;
    case "oi": return !J.oi;
    case "stare": return J.stare >= v;
    case "marfa": return J.marfa >= v;
    case "stil": return J.stil >= v;
    case "razant": return J.razant >= v;
    case "frane": return J.tFraneMax <= v;
  }
}
export const obiective = (niv) => [["sosire"], ...niv.stele];

export function scor(J, reper) {
  const t = J.t + J.penal, timp = J.esec ? 0 : Math.max(0, Math.round(9000 + (reper - t) * 130)), bujori = J.bujori * 40, stil = Math.round(J.stil), stare = J.esec ? 0 : Math.round(J.stare * 20), pro = J.asist || J.esec ? 0 : 1000;
  return { total: timp + bujori + stil + stare + pro, timp, bujori, stil, stare, pro };
}
/** Cursa de reper a drumului zilei: o conduce pilotul automat, cu asistență, pe mașina de bază. */
export function cursaReper(P, k = 9) {
  const J = stareNoua(P.T, fizicaMasinii("berlina", P.niv, P.T), optiuni(P.niv, true)); while (!J.gata && J.t < 420) pas(J, P.T, pilot(J, P.T, k), PAS); return J;
}
/** Medaliile zilei sunt fracțiuni din punctajul reperului, deci la fel de grele în orice zi. */
export const MEDALII = [["Aur", 1.12], ["Argint", 1.0], ["Bronz", 0.8]];
export function medalie(p, reper) { const m = MEDALII.find(([, f]) => p >= reper * f); return m ? m[0] : null; }

/* ─── Progresul ─── */
export const RANGURI = [[0, "Boboc la volan"], [5, "Șofer de weekend"], [12, "Șofer de munte"], [22, "As al serpentinelor"], [36, "Maestru de creastă"], [54, "Regele munților"]];
export const rang = (s) => [...RANGURI].reverse().find(([n]) => s >= n)[1];
export const INSIGNE = [
  ["prima", "La drum", "Termină prima etapă", (c) => !c.J.esec],
  ["fara", "Fără zgârietură", "O etapă de peste 1,5 km fără nicio lovitură", (c) => !c.J.esec && c.J.lovituri === 0 && c.T.finis > 1500],
  ["ciobanul", "Prietenul ciobanului", "Treci printre oi fără să atingi vreuna, pe „Turma”", (c) => !c.J.esec && c.niv.id === "fagaras-2" && !c.J.oi],
  ["buchet", "Buchetul", "50 de bujori la rând", (c) => c.J.lantMax >= 50],
  ["lateral", "Mers în crab", "Un singur derapaj de 300 de puncte", (c) => c.J.driftMax >= 300],
  ["mustata", "La mustață", "5 depășiri razante într-o cursă", (c) => c.J.razant >= 5],
  ["suta", "O sută treizeci", "Atinge 130 km/h", (c) => c.J.vMax * 3.6 >= 130],
  ["rece", "Sânge rece", "Termină „Frâne încinse” fără să treci de 350 °C", (c) => !c.J.esec && c.niv.id === "prislop-3" && c.J.tFraneMax <= 350],
  ["paharnic", "Paharnicul", "Ajungi cu damigeana aproape plină (95%)", (c) => !c.J.esec && c.niv.id === "bicaz-3" && c.J.marfa >= 95],
  ["pilot", "Fără plasă", "Termină o etapă cu asistența oprită", (c) => !c.J.esec && !c.J.asist],
  ["iarna", "Om de zăpadă", "Termină toate etapele de pe Transbucegi", (c) => ["bucegi-1", "bucegi-2", "bucegi-3"].every((k) => c.p.stele[k]?.[0])],
  ["rege", "Regele munților", "Toate cele 54 de stele", (c) => numarStele(c.p) >= 54],
];
export const progresNou = () => ({ v: 2, stele: {}, timpi: {}, bujori: 0, masini: ["berlina"], masina: "berlina", culoare: CULORI[0][0], insigne: [], asist: true, km: 0, curse: 0 });
/** Citește progresul salvat fără să aibă încredere în el. */
export function citesteProgres(txt) {
  const p = progresNou(); let q; try { q = JSON.parse(txt); } catch { return p; } if (!q || typeof q !== "object") return p;
  for (const n of NIVELURI) { const s = q.stele?.[n.id]; if (Array.isArray(s)) p.stele[n.id] = [0, 1, 2].map((i) => !!s[i]); if (Number.isFinite(q.timpi?.[n.id])) p.timpi[n.id] = q.timpi[n.id]; }
  for (const k of ["bujori", "km", "curse"]) if (Number.isFinite(q[k]) && q[k] >= 0) p[k] = q[k];
  if (Array.isArray(q.masini)) p.masini = MASINI.filter((m) => !m.pret || q.masini.includes(m.id)).map((m) => m.id);
  if (p.masini.includes(q.masina)) p.masina = q.masina; if (CULORI.some(([c]) => c === q.culoare)) p.culoare = q.culoare;
  if (Array.isArray(q.insigne)) p.insigne = INSIGNE.filter(([id]) => q.insigne.includes(id)).map(([id]) => id);
  p.asist = q.asist !== false; return p;
}
export const numarStele = (p) => NIVELURI.reduce((a, n) => a + (p.stele[n.id] || []).filter(Boolean).length, 0);
export const zonaDeschisa = (p, z) => numarStele(p) >= ZONE[z].prag;
export function deschis(p, niv) { if (niv.zi) return true; if (!zonaDeschisa(p, niv.zona)) return false; const i = NIVELURI.indexOf(niv); return i % 3 === 0 || !!p.stele[NIVELURI[i - 1].id]?.[0]; }
/** Trece rezultatul unei curse în progres și spune ce e nou. */
export function incheie(p, c) {
  const { J, niv, bujori } = c, nou = { stele: [], insigne: [], zone: [], record: false, castig: J.bujori }, inainte = ZONE.map((_, i) => zonaDeschisa(p, i));
  p.curse++; p.km += Math.max(0, J.s - 24) / 1000; p.bujori += J.bujori;
  if (!niv.zi) {
    const v = p.stele[niv.id] || [false, false, false], a = obiective(niv).map((o) => !!indeplinit(o, J, bujori));
    nou.stele = a.map((x, i) => x && !v[i]); p.stele[niv.id] = a.map((x, i) => x || v[i]);
    const t = J.t + J.penal; if (!J.esec && !(p.timpi[niv.id] <= t)) { nou.record = true; p.timpi[niv.id] = Math.round(t * 100) / 100; }
  }
  for (const [id, , , f] of INSIGNE) if (!p.insigne.includes(id) && f({ ...c, p })) { p.insigne.push(id); nou.insigne.push(id); }
  nou.zone = ZONE.filter((_, i) => !inainte[i] && zonaDeschisa(p, i)); return nou;
}
export function cumpara(p, id) { const m = MASINI.find((x) => x.id === id); if (!m || p.masini.includes(id) || p.bujori < m.pret) return false; p.bujori -= m.pret; p.masini.push(id); p.masina = id; return true; }

/* ─── Fantoma: cursa ta cea mai bună, la 5 cadre pe secundă, în text compact ─── */
export function scrieFantoma(l) { return l.map(([s, d, b]) => `${Math.round(s * 10).toString(36)},${Math.round(d * 20 + 200).toString(36)},${Math.round(clamp(b, -1.5, 1.5) * 50 + 100).toString(36)}`).join(";"); }
export function citesteFantoma(t) { if (typeof t !== "string" || !t) return null; const l = t.split(";").map((x) => { const [s, d, b] = x.split(",").map((q) => parseInt(q, 36)); return [s / 10, (d - 200) / 20, (b - 100) / 50]; }); return l.length > 5 && l.every((x) => x.every(Number.isFinite)) ? l : null; }

export function grilaShare(r) { const p = r.medalie === "Aur" ? "🥇" : r.medalie === "Argint" ? "🥈" : r.medalie === "Bronz" ? "🥉" : "🚗"; return `${p} ⏱️ ${formatTimp(r.timp)} · 🌸 ${r.bujori}${r.lovituri === 0 ? " · ✨ fără zgârietură" : ""}`; }
