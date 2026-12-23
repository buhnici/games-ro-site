// ==== Vinclu — competițiile, meciurile, echipamentul și progresul (v1, 23.12.2026) ====
// Date și reguli pure, fără DOM. Echipele sunt din basme: niciun club, jucător, stadion sau echipament real.
import { mulberry32, clamp, lerp, VREME } from "./vinclu.js?v=1";
import { fazaNoua, eAparare } from "./vinclu-faze.js?v=1";

export const ECHIPA = { nume: "Merele de Aur", scurt: "MER" };
export const EROU = "Prâslea";
export const LOT = ["Zvârlugă", "Pintenel", "Țurțure", "Ghidușu", "Scatiu", "Burete"];

/* ─── Competițiile: loc, vreme, stadion. `g` = greutatea primului și a ultimului meci, 0…1. ─── */
export const CUPE = [
  { id: "sat", nume: "Cupa Livezilor", loc: "Poiana Merelor", spune: "Iarbă înaltă, garduri de lemn și tot satul pe margine.", prag: 0, g: [0, 0.16], vreme: "senin", decor: "sat", cer: "zi", trofeu: "Ulciorul de Lut" },
  { id: "campie", nume: "Liga Câmpiei", loc: "Stadionul Bărăganca", spune: "Apus lung, tribună de beton și primul zid care sare.", prag: 5, g: [0.18, 0.32], vreme: "senin", decor: "oras", cer: "apus", trofeu: "Spicul de Aramă" },
  { id: "mare", nume: "Cupa Valurilor", loc: "Arena Pescărușilor", spune: "Vântul bate dintr-o parte. Țintește unde nu e poarta.", prag: 13, g: [0.32, 0.48], vreme: "senin", decor: "mare", cer: "mare", vant: [2.5, 4.5], trofeu: "Scoica de Argint" },
  { id: "munte", nume: "Liga Munților", loc: "Căldarea Zimților", spune: "Ploaie deasă, minge grea și portari care nu glumesc.", prag: 22, g: [0.46, 0.64], vreme: "ploaie", decor: "munte", cer: "ploaie", vant: [0.5, 1.5], trofeu: "Buciumul de Fier" },
  { id: "iarna", nume: "Cupa Omătului", loc: "Poarta Gerului", spune: "Zăpadă, reflectoare și mingi care se opresc pe loc.", prag: 32, g: [0.62, 0.80], vreme: "zapada", decor: "iarna", cer: "ger", vant: [0, 1.2], trofeu: "Clopotul de Gheață" },
  { id: "imparat", nume: "Cupa Balaurului", loc: "Arena Celor Trei Turnuri", spune: "Noapte de finală, cu toată împărăția în tribune.", prag: 43, g: [0.80, 1], vreme: "senin", decor: "arena", cer: "noapte", trofeu: "Mărul de Aur" },
];

/** [nume, scurt, tricou, șort, detaliu, ce știu să facă] */
export const ADVERSARI = [
  ["Piticii din Ciubăr", "PIT", "#3f7f5c", "#3a2a1c", "#e8d8a8", "Mici, dar aleargă. Zidul lor e cât un gard."],
  ["Iepurii Șchiopi", "IEP", "#f2efe6", "#7d8794", "#c96f86", "Se sperie de mingile trase tare."],
  ["Moșnegii Isteți", "MOȘ", "#8d6b4f", "#efe3c8", "#4e3524", "Portarul stă pe loc și ghicește. De obicei prost."],
  ["Căpcăunii", "CĂP", "#7a9a2e", "#2c3412", "#e4d36a", "Mari și înceți. Finala satelor trece prin ei."],
  ["Vârcolacii Câmpului", "VÂR", "#5a6072", "#23252e", "#d8b24a", "Vânează contraatacul. Trage înainte să te ajungă."],
  ["Ielele", "IEL", "#e9e4f7", "#8c79c9", "#5c43a8", "Îți fură ochii: zidul lor sare."],
  ["Spânii", "SPÂ", "#c8452f", "#f3e6d2", "#2b1a16", "Trag la poartă exact unde nu te uiți."],
  ["Strigoii Morii", "STR", "#2f3640", "#c9ced6", "#b7392d", "Se trezesc abia pe final."],
  ["Scorpiile", "SCO", "#5b2a86", "#1c1026", "#e7b93e", "Șuturi cu efect, pe amândouă părțile."],
  ["Corăbierii Pierduți", "COR", "#1f6f8b", "#f4f1e4", "#e8794a", "Joacă bine numai cu vântul în spate."],
  ["Solomonarii", "SOL", "#3f4f9e", "#cfd6ee", "#f0c64f", "Ei aduc vântul. Tu te descurci cu el."],
  ["Peștele Uriaș", "PEȘ", "#2aa198", "#0e3d46", "#f6e7b0", "Portarul are mâini cât vâslele."],
  ["Uriașii", "URI", "#8a4b2a", "#e2c79a", "#33200f", "Zidul lor ajunge aproape de bară."],
  ["Pricolicii", "PRI", "#4a4f3a", "#a8b07a", "#d95d39", "Fundași care mușcă din orice minge."],
  ["Balaurii de Ploaie", "BAL", "#2e7d4f", "#0f2e20", "#f2c14e", "Trei fundași în careu, la fiecare corner."],
  ["Muma Pădurii", "MUM", "#33502c", "#8a6a3c", "#d6e08a", "Portăreasa nu a primit gol de la distanță de o lună."],
  ["Crivățul", "CRI", "#cfe4f2", "#4d7ea8", "#1f3f66", "Lovesc mingea atât de tare că îngheață plasa."],
  ["Lupii Albi", "LUP", "#eef1f4", "#2b3442", "#7fa6c9", "Contraatacuri scurte și fundași iuți."],
  ["Gerilă și Frații", "GER", "#6fb7d8", "#f7fbff", "#d2453c", "Portarul citește efectul mai bine decât toți de până acum."],
  ["Baba Iarna", "BAB", "#8e9bb0", "#38425a", "#f0f4fa", "Finala iernii. Zid de cinci și mingi ude."],
  ["Zmeii Zorilor", "ZOR", "#e8743b", "#5a1f17", "#ffd98a", "Atacă din primul minut."],
  ["Zmeii Amurgului", "AMU", "#8c2f5e", "#2c0f24", "#f2a65a", "Penalty-uri trase fără să clipească."],
  ["Zmeii Nopții", "NOP", "#20264f", "#0b0e22", "#8fa8ff", "Nu greșesc de două ori la fel."],
  ["Balaurul cu Șapte Capete", "BȘC", "#a01f2d", "#160709", "#f7c23c", "Ultimul meci. Șapte capete, un singur portar."],
];

/* ─── Fazele fiecărui meci. Litere: L liberă, P penalty, C contraatac, K corner; l, p, s = aperi liberă, penalty, șut. ─── */
const PLAN = ["LsCL", "CLsKL", "LPsCK", "LsKClL", "CsLlCP", "KLsCsL", "LpCsKL", "CLsLsKC", "LsCLlK", "KCsLsP", "LlCKsL", "CLsKlLC", "LsKLlC", "CCsLsKL", "KsLKlCL", "LsLClLP", "CsLslKL", "CsCLsCK", "LlKLsLC", "KLslCLP", "CsLlKsLC", "PsLpCsKL", "LsCLlKsL", "LsCKlLpCL"];
const FEL = { L: "libera", P: "penalty", C: "contra", K: "corner", l: "aparaLibera", p: "aparaPenalty", s: "aparaSut" };

/* Obiective: [tip, valoare]. Prima stea e mereu victoria. */
export const OBIECTIVE = {
  curat: () => "Nu primi gol", goluri: (n) => `Dă ${n} goluri`, vinclu: (n) => (n > 1 ? `${n} goluri la vinclu` : "Un gol la vinclu"), efect: () => "Un gol cu efect de peste un metru", cap: () => "Un gol cu capul",
  departe: (n) => `Un gol de la peste ${n} m`, tare: (n) => `Un gol cu peste ${n} km/h`, parade: (n) => (n > 1 ? `${n} parade` : "O paradă"), dif: (n) => `Câștigă la ${n} goluri diferență`, precis: (n) => `Cel mult ${n === 1 ? "o ratare" : `${n} ratări`}`,
};
const STELE = [
  [["goluri", 2], ["parade", 1]], [["goluri", 3], ["vinclu", 1]], [["cap", 1], ["dif", 2]], [["curat", 0], ["goluri", 3]],
  [["tare", 95], ["dif", 2]], [["goluri", 3], ["efect", 1]], [["parade", 2], ["vinclu", 1]], [["cap", 1], ["goluri", 4]],
  [["dif", 2], ["efect", 1]], [["departe", 22], ["goluri", 3]], [["precis", 2], ["vinclu", 1]], [["cap", 1], ["curat", 0]],
  [["departe", 23], ["goluri", 3]], [["dif", 2], ["tare", 100]], [["cap", 1], ["goluri", 4]], [["precis", 2], ["vinclu", 2]],
  [["parade", 2], ["tare", 100]], [["goluri", 3], ["efect", 1]], [["dif", 2], ["vinclu", 1]], [["cap", 1], ["precis", 2]],
  [["goluri", 3], ["parade", 3]], [["departe", 24], ["dif", 2]], [["curat", 0], ["vinclu", 2]], [["goluri", 4], ["efect", 1]],
];
export const MECIURI = ADVERSARI.map((a, i) => { const cupa = Math.floor(i / 4), C = CUPE[cupa], k = i % 4; return { id: `${C.id}-${k + 1}`, i, cupa, k, adv: { nume: a[0], scurt: a[1], tricou: a[2], sort: a[3], detaliu: a[4], spune: a[5] }, g: lerp(C.g[0], C.g[1], k / 3), plan: PLAN[i], finala: k === 3, stele: [["victorie", 0], ...STELE[i]], seed: 1000 + i * 37 }; });

/** Toate cifrele greutății, dintr-un singur număr g în [0, 1]. */
export function greutate(g) {
  return {
    portar: { reactie: lerp(0.48, 0.24, g), viteza: lerp(2.0, 3.9, g), citire: lerp(0.05, 0.50, g), ghici: lerp(0.32, 0.62, g), iese: lerp(1.0, 0.35, g) },
    zid: Math.round(lerp(1.2, 5.2, g)), sare: g < 0.17 ? 0 : lerp(0.24, 0.48, g), fundasi: g < 0.1 ? 1 : g < 0.6 ? 2 : 3, vf: lerp(3.5, 4.6, g),
    corner: { fundasi: Math.round(lerp(1, 4, g)), vf: lerp(2.6, 4.9, g), tR: lerp(0.8, 0.22, g), vc: lerp(5.4, 4.0, g), duel: lerp(0, 0.45, g) },
    sut: { viteza: lerp(18.5, 25.5, g), efect: lerp(0.1, 1, g), colt: lerp(0.3, 0.86, g), raza: lerp(0.44, 0.34, g), semnal: lerp(0.02, 0.06, g) }, penalty: { viteza: lerp(15.5, 18, g), colt: lerp(0.35, 0.8, g), sincer: lerp(1, 0.82, g), raza: lerp(0.46, 0.36, g), semnal: 0 },
    dist: [lerp(17, 20.5, g), lerp(19, 26.5, g)],
  };
}
/** Construiește o fază concretă: unde e mingea, cine apără, cât de tare se trage. */
export function facereFaza(litera, g, r) {
  const G = greutate(clamp(g + (r() - 0.5) * 0.06, 0, 1)), tip = FEL[litera], semn = r() < 0.5 ? -1 : 1;
  if (tip === "libera") { const D = lerp(...G.dist, r()), x = semn * (1 + r() * lerp(4, 9, g)); return { tip, x, z: Math.sqrt(D * D - x * x), zid: G.zid, sare: G.sare, portar: G.portar }; }
  if (tip === "penalty") return { tip, x: 0, z: 11, portar: G.portar };
  if (tip === "contra") return { tip, x: semn * (1 + r() * 7), z: 31 + r() * 3, fundasi: G.fundasi, vf: G.vf, portar: G.portar };
  if (tip === "corner") return { tip, x: 0, z: 0, parte: semn, ...G.corner, portar: G.portar };
  if (tip === "aparaPenalty") return { tip, x: 0, z: 11, ...G.penalty };
  const lib = tip === "aparaLibera", D = lib ? 20 + r() * 5 : 17 + r() * 4, x = semn * r() * (lib ? 7 : 6); return { tip, x, z: Math.sqrt(D * D - x * x), ...G.sut, viteza: G.sut.viteza * (lib ? lerp(1.12, 1.05, g) : 1), efect: lib ? G.sut.efect : G.sut.efect * 0.6, colt: G.sut.colt + (lib ? lerp(-0.05, 0.14, g) : 0) };
}

/* ─── Meciul ─── */
export const mediu = (cupa, r) => { const C = CUPE[cupa]; if (!C.vant) return { vreme: C.vreme, vantX: 0, vantZ: 0 }; const v = lerp(...C.vant, r()), s = r() < 0.5 ? -1 : 1; return { vreme: C.vreme, vantX: Math.round(s * v * 10) / 10, vantZ: Math.round((r() - 0.5) * v * 6) / 10 }; };
export function meciNou(m, incercare = 0) {
  const r = mulberry32(m.seed + incercare * 7919), med = mediu(m.cupa, r), n = m.plan.length; let min = 2 + Math.floor(r() * 6);
  const faze = [...m.plan].map((l, i) => { const f = { litera: l, spec: facereFaza(l, m.g, r), minut: min, seed: Math.floor(r() * 1e9) }; min = Math.min(90, min + Math.floor((86 / n) * (0.75 + r() * 0.45))); if (i === n - 2) min = Math.max(min, 84); return f; });
  return { m, med, faze, i: 0, noi: 0, ei: 0, jurnal: [], stat: statNoua(), lovituri: null, gata: false, r };
}
const statNoua = () => ({ goluri: 0, primite: 0, vinclu: 0, efect: 0, cap: 0, departe: 0, tare: 0, parade: 0, ratari: 0, suturi: 0, lob: 0, puncte: 0 });
export const fazaCurenta = (M) => (M.lovituri ? M.lovituri.faza : M.faze[M.i]);
export const pornesteFaza = (M, abil) => fazaNoua(fazaCurenta(M).spec, { seed: fazaCurenta(M).seed, abil, med: M.med });

/** Puncte de stil pentru un gol: [text, puncte]. */
export function stil(g) {
  const l = [["Gol", 100]]; if (g.vinclu) l.push(["La vinclu", 100]); if (g.efect >= 1) l.push(["Cu efect", 60]); if (g.cap) l.push(["Cu capul", 50]); if (g.kmh >= 100) l.push(["Ghiulea", 40]); if (g.dist >= 23 && !g.cap) l.push(["De departe", 40]); if (g.bara) l.push(["Bară și gol", 50]); if (g.lob) l.push(["Peste portar", 70]);
  return l;
}
/** Trece rezultatul unei faze în meci. Întoarce {gol, contra, paradă, puncte}. */
export function incheieFaza(M, J) {
  const S = M.stat, F = fazaCurenta(M), ap = eAparare(J.tip), gol = J.rezultat === "gol", o = { gol: gol && !ap, primit: gol && ap, parada: ap && J.rezultat === "parat", puncte: 0, stil: [] };
  if (M.lovituri) { const L = M.lovituri; (ap ? L.ei : L.noi).push(gol); if (o.gol) o.puncte = 40; if (o.parada) o.puncte = 40; S.puncte += o.puncte; M.jurnal.push({ minut: "11m", ap, rez: J.rezultat }); urmatoareaLovitura(M); return o; }
  if (o.gol) { M.noi++; const g = J.gol; S.goluri++; S.vinclu += g.vinclu ? 1 : 0; S.cap += g.cap ? 1 : 0; S.efect = Math.max(S.efect, g.cap ? 0 : g.efect); S.departe = Math.max(S.departe, g.cap ? 0 : g.dist); S.tare = Math.max(S.tare, g.cap ? 0 : g.kmh); S.lob += g.lob ? 1 : 0; o.stil = stil(g); o.puncte = o.stil.reduce((a, x) => a + x[1], 0); }
  else if (o.primit) { M.ei++; S.primite++; } else if (o.parada) { S.parade++; o.puncte = 60; }
  if (!ap) { S.suturi++; if (!gol) S.ratari++; }
  S.puncte += o.puncte; M.jurnal.push({ minut: F.minut, ap, rez: J.rezultat, gol: J.gol, cap: J.cap }); M.i++;
  if (M.i >= M.faze.length) { if (M.noi === M.ei && M.m.finala) { M.lovituri = { noi: [], ei: [], faza: null }; urmatoareaLovitura(M); } else M.gata = true; }
  return o;
}
/** Lovituri de departajare: trei serii, apoi moarte subită. */
function urmatoareaLovitura(M) {
  const L = M.lovituri, a = L.noi.filter(Boolean).length, b = L.ei.filter(Boolean).length, na = L.noi.length, nb = L.ei.length, ra = Math.max(0, 3 - na), rb = Math.max(0, 3 - nb);
  if ((na >= 3 && nb >= 3 && na === nb && a !== b) || (na <= 3 && nb <= 3 && (a > b + rb || b > a + ra))) { M.gata = true; return; }
  const apar = na > nb; L.faza = { litera: apar ? "p" : "P", minut: "11m", seed: Math.floor(M.r() * 1e9), spec: facereFaza(apar ? "p" : "P", M.m.g, M.r) };
}
export function castigat(M) { if (M.noi !== M.ei) return M.noi > M.ei ? 1 : -1; if (!M.lovituri) return 0; const L = M.lovituri; return Math.sign(L.noi.filter(Boolean).length - L.ei.filter(Boolean).length); }
export function indeplinit([tip, n], M) {
  const S = M.stat;
  switch (tip) { case "victorie": return castigat(M) > 0; case "curat": return S.primite === 0; case "goluri": return S.goluri >= n; case "vinclu": return S.vinclu >= n; case "efect": return S.efect >= 1; case "cap": return S.cap >= n; case "departe": return S.departe >= n; case "tare": return S.tare >= n; case "parade": return S.parade >= n; case "dif": return M.noi - M.ei >= n; case "precis": return S.ratari <= n; }
  return false;
}
export const descrie = ([tip, n]) => (tip === "victorie" ? "Câștigă meciul" : OBIECTIVE[tip](n));

/* ─── Provocarea zilei: opt lovituri, aceleași pentru toată lumea ─── */
export function provocareaZilei(zi) {
  const r = mulberry32(zi * 31 + 7), cupa = zi % CUPE.length, med = mediu(cupa, r), fel = [..."LCLPKLCL"], g0 = 0.22;
  return { zi, cupa, med, faze: fel.map((l, i) => ({ litera: l, minut: i + 1, seed: Math.floor(r() * 1e9), spec: facereFaza(l, g0 + i * 0.075, r) })), i: 0, serie: 0, puncte: 0, goluri: 0, jurnal: [], gata: false };
}
export function incheieZi(D, J) {
  const o = { gol: J.rezultat === "gol", puncte: 0, stil: [], mult: 1 };
  if (o.gol) { D.serie++; D.goluri++; o.stil = stil(J.gol); o.mult = 1 + Math.min(4, D.serie - 1) * 0.25; o.puncte = Math.round(o.stil.reduce((a, x) => a + x[1], 0) * o.mult); D.puncte += o.puncte; } else D.serie = 0;
  D.jurnal.push({ gol: o.gol, vinclu: !!J.gol?.vinclu }); D.i++; D.gata = D.i >= D.faze.length; return o;
}
export const MEDALII = [["Aur", 1400], ["Argint", 900], ["Bronz", 450]];
export const medalie = (p) => (MEDALII.find((m) => p >= m[1]) || [""])[0];

/* ─── Vestiarul: se cumpără numai cu aplauze strânse în joc ─── */
export const TRICOURI = [
  { id: "aur", nume: "Merele de Aur", pret: 0, c: ["#f2b51d", "#7c1622", "#7c1622"], model: 0 }, { id: "ie", nume: "Ia bunicii", pret: 400, c: ["#f4efe4", "#1d1d24", "#b3202c"], model: 1 },
  { id: "marama", nume: "Dungi de maramă", pret: 700, c: ["#c4283a", "#f4efe4", "#f4efe4"], model: 2 }, { id: "oltean", nume: "Scoarță oltenească", pret: 1100, c: ["#17536b", "#efe0bd", "#e8a22a"], model: 3 },
  { id: "brad", nume: "Brad și omăt", pret: 1600, c: ["#1c5a40", "#f3f6f4", "#d9e6dc"], model: 1 }, { id: "noapte", nume: "Noapte de Sânziene", pret: 2400, c: ["#232a5e", "#0f1330", "#ffd45c"], model: 3 },
];
export const MINGI = [
  { id: "clasic", nume: "Clasică", pret: 0, c: ["#f7f7f4", "#1b1c22"] }, { id: "mar", nume: "Mărul roșu", pret: 300, c: ["#e33b35", "#ffe08a"] }, { id: "aur", nume: "Mărul de Aur", pret: 900, c: ["#ffc62e", "#a35708"] },
  { id: "cer", nume: "Cer senin", pret: 600, c: ["#e9f4ff", "#2375c9"] }, { id: "lava", nume: "Jar", pret: 1800, c: ["#24140f", "#ff6a1f"] },
];
export const ABILITATI = [["forta", "Forță", "Șuturi mai rapide"], ["efect", "Efect", "Mingea se curbează mai mult"], ["precizie", "Precizie", "Mai puțină abatere la șuturile tari"], ["reflex", "Reflexe", "Mâini mai iuți în poartă"]];
export const MAX_ABIL = 5;

/* ─── Insigne ─── */
export const INSIGNE = [
  ["gol1", "Primul gol", "Dă un gol"], ["vinclu1", "Pânza de păianjen", "Dă un gol la vinclu"], ["vinclu10", "Curăță vinclurile", "Zece goluri la vinclu"], ["banana", "Potcoava", "Gol cu efect de peste 1,6 m"], ["ghiulea", "Ghiuleaua", "Gol cu peste 110 km/h"],
  ["lob", "Peste mustață", "Gol peste portarul ieșit"], ["bara", "Bară și gol", "Gol cu ajutorul barei"], ["zid", "Zidul Voinicilor", "25 de parade"], ["11m", "Sânge rece", "Câștigă la penalty-uri"], ["curat5", "Lacătul", "Cinci meciuri fără gol primit"], ["cupe3", "Vitrina", "Câștigă trei cupe"], ["cupe6", "Mărul de Aur", "Câștigă toate cupele"], ["gol100", "Suta", "O sută de goluri"],
];

/* ─── Progresul ─── */
export const progresNou = () => ({ v: 1, stele: {}, scor: {}, jucate: 0, aplauze: 0, tricou: "aur", minge: "clasic", are: ["aur", "m:clasic"], abil: { forta: 0, efect: 0, precizie: 0, reflex: 0 }, insigne: [], goluri: 0, vinclu: 0, parade: 0, curate: 0 });
const nr = (x, a = 0, b = 1e9) => (Number.isFinite(x) ? clamp(Math.floor(x), a, b) : a);
/** Citește progresul salvat; orice nu are sens e ignorat, nu strică jocul. */
export function citesteProgres(txt) {
  const p = progresNou(); let v; try { v = JSON.parse(txt); } catch { return p; } if (!v || typeof v !== "object" || Array.isArray(v)) return p;
  for (const m of MECIURI) { const s = v.stele?.[m.id]; if (Array.isArray(s)) p.stele[m.id] = [0, 1, 2].map((i) => s[i] === true); const c = v.scor?.[m.id]; if (Array.isArray(c) && c.length === 2) p.scor[m.id] = [nr(c[0], 0, 99), nr(c[1], 0, 99)]; }
  for (const k of ["jucate", "aplauze", "goluri", "vinclu", "parade", "curate"]) p[k] = nr(v[k]);
  const bune = new Set([...TRICOURI.map((t) => t.id), ...MINGI.map((t) => `m:${t.id}`)]); if (Array.isArray(v.are)) p.are = [...new Set([...p.are, ...v.are.filter((x) => bune.has(x))])];
  if (p.are.includes(v.tricou)) p.tricou = v.tricou; if (p.are.includes(`m:${v.minge}`)) p.minge = v.minge;
  if (Array.isArray(v.insigne)) p.insigne = INSIGNE.map((i) => i[0]).filter((i) => v.insigne.includes(i));
  for (const [k] of ABILITATI) p.abil[k] = nr(v.abil?.[k], 0, MAX_ABIL); if (puncteLibere(p) < 0) for (const k in p.abil) p.abil[k] = 0;
  return p;
}
export const numarStele = (p) => Object.values(p.stele).reduce((a, s) => a + s.filter(Boolean).length, 0);
export const TOTAL_STELE = MECIURI.length * 3;
/** Un punct de antrenament la fiecare trei stele. */
export const puncteLibere = (p) => Math.floor(numarStele(p) / 3) - Object.values(p.abil).reduce((a, b) => a + b, 0);
export function antreneaza(p, k, d) { const n = p.abil[k] + d; if (n < 0 || n > MAX_ABIL || (d > 0 && puncteLibere(p) < d)) return false; p.abil[k] = n; return true; }
export const cupaDeschisa = (p, i) => numarStele(p) >= CUPE[i].prag;
export const deschis = (p, m) => cupaDeschisa(p, m.cupa) && (m.k === 0 || !!p.stele[MECIURI[m.i - 1].id]?.[0]);
export const cupaCastigata = (p, i) => !!p.stele[`${CUPE[i].id}-4`]?.[0];
export function cumpara(p, cheie) { const o = cheie.startsWith("m:") ? MINGI.find((x) => `m:${x.id}` === cheie) : TRICOURI.find((x) => x.id === cheie); if (!o || p.are.includes(cheie) || p.aplauze < o.pret) return false; p.aplauze -= o.pret; p.are.push(cheie); return true; }
export const RANGURI = [[0, "Rezervă la sat"], [6, "Titular"], [16, "Decarul echipei"], [28, "Spaima portarilor"], [42, "Căpitan"], [56, "Legendă"], [72, "Voinicul fără pereche"]];
export const rang = (n) => RANGURI.filter((x) => n >= x[0]).at(-1)[1];

function insigne(p, extra) {
  const cupe = CUPE.filter((_, i) => cupaCastigata(p, i)).length, da = { gol1: p.goluri > 0, vinclu1: p.vinclu > 0, vinclu10: p.vinclu >= 10, gol100: p.goluri >= 100, zid: p.parade >= 25, curat5: p.curate >= 5, cupe3: cupe >= 3, cupe6: cupe >= 6, ...extra }, noi = [];
  for (const [id] of INSIGNE) if (da[id] && !p.insigne.includes(id)) { p.insigne.push(id); noi.push(id); } return noi;
}
const dinGoluri = (l) => ({ banana: l.some((g) => !g.cap && g.efect >= 1.6), ghiulea: l.some((g) => !g.cap && g.kmh >= 110), lob: l.some((g) => g.lob), bara: l.some((g) => g.bara) });
/** Închide meciul: stele, aplauze, insigne, ce s-a deschis. Schimbă progresul pe loc. */
export function incheieMeci(p, M) {
  const m = M.m, S = M.stat, w = castigat(M), inainte = CUPE.map((_, i) => cupaDeschisa(p, i)), cupaAv = cupaCastigata(p, m.cupa), pct0 = puncteLibere(p), vechi = p.stele[m.id] || [false, false, false];
  const acum = m.stele.map((o, i) => (i === 0 || w > 0) && !!indeplinit(o, M)), noi = acum.map((x, i) => x && !vechi[i]); p.stele[m.id] = acum.map((x, i) => x || !!vechi[i]);
  const bonus = (w > 0 ? 100 : w === 0 ? 40 : 15) + noi.filter(Boolean).length * 50; p.aplauze += S.puncte + bonus; p.jucate++; p.goluri += S.goluri; p.vinclu += S.vinclu; p.parade += S.parade; if (S.primite === 0) p.curate++;
  const c = p.scor[m.id], d = M.noi - M.ei; if (!c || d > c[0] - c[1] || (d === c[0] - c[1] && M.noi > c[0])) p.scor[m.id] = [M.noi, M.ei];
  const goluri = M.jurnal.filter((j) => j.gol && !j.ap).map((j) => j.gol);
  return { w, acum, noi, bonus, castig: S.puncte + bonus, cupa: !cupaAv && cupaCastigata(p, m.cupa) ? CUPE[m.cupa] : null, deschise: CUPE.filter((_, i) => !inainte[i] && cupaDeschisa(p, i)), puncte: puncteLibere(p) - pct0, insigne: insigne(p, { ...dinGoluri(goluri), "11m": !!M.lovituri && w > 0 }) };
}
export function incheieProvocare(p, D, goluri) { p.goluri += D.goluri; p.vinclu += goluri.filter((g) => g.vinclu).length; const castig = Math.round(D.puncte / 4); p.aplauze += castig; return { castig, insigne: insigne(p, dinGoluri(goluri)) }; }
/** Primul meci deschis și necâștigat, altfel primul fără toate stelele. */
export const meciulUrmator = (p) => MECIURI.find((m) => deschis(p, m) && !p.stele[m.id]?.[0]) || MECIURI.find((m) => deschis(p, m) && (p.stele[m.id] || []).filter(Boolean).length < 3) || MECIURI.at(-1);
export { VREME };
