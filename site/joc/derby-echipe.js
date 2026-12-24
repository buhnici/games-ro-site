// ==== Derby — cluburi, loturi, competiții și progres (v1, 24.12.2026) ====
// Toate cluburile, localitățile, jucătorii și competițiile sunt inventate. Fără DOM: progresul e un obiect simplu.
import { mulberry32, clamp } from "./derby.js?v=1";
import { FORMATII } from "./derby-sim.js?v=1";

const K = (tri, tri2, sort, jamb, det, des = 0) => ({ tri, tri2, sort, jamb, det, des });
// des: 0 simplu, 1 dungi verticale, 2 dungi orizontale, 3 jumătăți, 4 bandă în diagonală, 5 bandă pe mijloc, 6 degrade
const c = (id, nume, sc, div, rat, k1, k2, formatie, ment, marime, scaun, cer) => ({ id, nume, sc, div, rat, k1, k2, formatie, ment, stadion: { marime, scaun, led: k1.det } , cer });
export const CLUBURI = [
  c("lup", "FC Cetatea Lupului", "LUP", 0, 86, K("#15181f", "#c9a227", "#15181f", "#15181f", "#c9a227", 5), K("#f2f2ee", "#15181f", "#f2f2ee", "#f2f2ee", "#15181f"), "4-3-3", .4, 2, "#23262f", "noapte"),
  c("prt", "Racing Portul Nou", "PRT", 0, 83, K("#0e2f6e", "#58b7e8", "#ffffff", "#0e2f6e", "#ffffff", 1), K("#ff7a2f", "#ff7a2f", "#14233f", "#ff7a2f", "#14233f"), "4-2-3-1", .1, 2, "#14408f", "noapte"),
  c("vad", "Atletic Vadulmare", "VAD", 0, 81, K("#b3122b", "#7a0c1e", "#b3122b", "#b3122b", "#ffffff", 6), K("#ffffff", "#ffffff", "#ffffff", "#ffffff", "#b3122b"), "4-4-2", .2, 2, "#8f1024", "apus"),
  c("alb", "Sporting Câmpia Albă", "ALB", 0, 79, K("#f5f5f2", "#1f7a4d", "#f5f5f2", "#f5f5f2", "#1f7a4d", 4), K("#1f7a4d", "#155536", "#1f7a4d", "#1f7a4d", "#f5f5f2", 6), "4-3-3", 0, 2, "#1f7a4d", "zi"),
  c("pia", "Viforul Piatra Rară", "PIA", 0, 77, K("#5b2a86", "#3c1a5b", "#ffffff", "#5b2a86", "#ffffff", 2), K("#f1c232", "#f1c232", "#2b1440", "#f1c232", "#2b1440"), "3-5-2", .2, 1, "#4a226d", "noapte"),
  c("ste", "CS Dealul Stelei", "DST", 0, 75, K("#f0b51d", "#161616", "#161616", "#f0b51d", "#161616", 1), K("#e9edf2", "#e9edf2", "#56606e", "#e9edf2", "#161616"), "5-3-2", -.3, 1, "#3a3a3a", "apus"),
  c("cre", "Cuprul Valea Cremenii", "CRE", 0, 73, K("#c65a1e", "#c65a1e", "#26201c", "#c65a1e", "#f4e6d4"), K("#d8f0ec", "#d8f0ec", "#0f6b62", "#d8f0ec", "#0f6b62"), "4-4-2", 0, 1, "#7d3a15", "zi"),
  c("tur", "Regal Turnul Vechi", "TUR", 0, 72, K("#8c1c3a", "#8fc3ea", "#ffffff", "#8c1c3a", "#ffffff", 3), K("#101a2e", "#101a2e", "#101a2e", "#101a2e", "#8fc3ea"), "4-2-3-1", -.1, 1, "#5e1427", "noapte"),
  c("pod", "Atletic Podul Înalt", "POD", 1, 70, K("#0b7a75", "#0b7a75", "#f5f5f5", "#0b7a75", "#f5f5f5"), K("#fbe9a9", "#fbe9a9", "#0b3f3d", "#fbe9a9", "#0b3f3d"), "4-4-2", .2, 1, "#0b5e5a", "noapte"),
  c("zav", "FC Gura Zăvoiului", "ZAV", 1, 68, K("#2f8f3a", "#f5f5f5", "#2f8f3a", "#2f8f3a", "#f5f5f5", 1), K("#1c1c22", "#1c1c22", "#1c1c22", "#1c1c22", "#9be27a"), "4-3-3", .1, 1, "#25702d", "zi"),
  c("stj", "Sporting Stejarul Mare", "STJ", 1, 66, K("#5a3a1e", "#e8c98f", "#e8c98f", "#5a3a1e", "#ffffff", 5), K("#ffffff", "#ffffff", "#5a3a1e", "#ffffff", "#5a3a1e"), "4-4-2", -.2, 1, "#6a4726", "apus"),
  c("rau", "Furtuna Râul Repede", "RAU", 1, 65, K("#1d56c9", "#0f3480", "#1d56c9", "#1d56c9", "#ffd83d", 6), K("#ffd83d", "#ffd83d", "#1d56c9", "#ffd83d", "#12306f"), "3-5-2", .4, 1, "#17459f", "noapte"),
  c("neg", "CS Pădurea Neagră", "NEG", 1, 63, K("#1a3527", "#0f2018", "#0f2018", "#1a3527", "#d6e84a", 2), K("#d6e84a", "#d6e84a", "#1a3527", "#d6e84a", "#1a3527"), "5-3-2", -.3, 1, "#1e4431", "noapte"),
  c("izv", "Racing Izvorul Rece", "IZV", 1, 62, K("#9fd4f2", "#ffffff", "#ffffff", "#9fd4f2", "#17365c", 1), K("#17365c", "#17365c", "#17365c", "#17365c", "#9fd4f2"), "4-2-3-1", 0, 0, "#7fb6d6", "zi"),
  c("poi", "Vântul Poiana Lungă", "POI", 1, 60, K("#e2476a", "#e2476a", "#2b2f55", "#e2476a", "#ffffff"), K("#e8ecf5", "#e8ecf5", "#2b2f55", "#e8ecf5", "#e2476a"), "4-3-3", .1, 0, "#b23853", "apus"),
  c("ost", "Olimpic Ostrovul Mic", "OST", 1, 59, K("#ffffff", "#d3222a", "#d3222a", "#ffffff", "#d3222a", 5), K("#23365e", "#23365e", "#23365e", "#23365e", "#ffffff"), "4-4-2", 0, 0, "#a51b22", "zi"),
  c("lun", "CS Lunca Mică", "LUN", 2, 57, K("#6cab2c", "#6cab2c", "#ffffff", "#6cab2c", "#1b2b10"), K("#f7f7f7", "#f7f7f7", "#6cab2c", "#f7f7f7", "#1b2b10"), "4-4-2", .1, 0, "#557f27", "zi"),
  c("liv", "FC Livada Nouă", "LIV", 2, 56, K("#d43a2a", "#f3f3f3", "#f3f3f3", "#d43a2a", "#1b1b1b", 2), K("#2d4d3a", "#2d4d3a", "#2d4d3a", "#2d4d3a", "#ffffff"), "4-3-3", .2, 0, "#a83124", "apus"),
  c("bal", "Atletic Balta Verde", "BAL", 2, 55, K("#13806a", "#e9f26b", "#13806a", "#13806a", "#e9f26b", 3), K("#f2f2f2", "#f2f2f2", "#333842", "#f2f2f2", "#13806a"), "4-2-3-1", -.1, 0, "#0f6553", "zi"),
  c("moa", "Sporting Moara Veche", "MOA", 2, 53, K("#7a4b9c", "#7a4b9c", "#f5f0e6", "#7a4b9c", "#f5f0e6"), K("#f5f0e6", "#f5f0e6", "#7a4b9c", "#f5f0e6", "#4a2b63"), "4-4-2", 0, 0, "#5f3b7a", "noapte"),
  c("mor", "Racing Dealul Morii", "MOR", 2, 52, K("#f28a1e", "#1f1f24", "#1f1f24", "#f28a1e", "#ffffff", 4), K("#e4f1fb", "#e4f1fb", "#3b6fa3", "#e4f1fb", "#1f1f24"), "3-5-2", .2, 0, "#bf6d18", "apus"),
  c("car", "Torentul Cariera Veche", "CAR", 2, 50, K("#7d8794", "#3b424d", "#3b424d", "#7d8794", "#ffffff", 6), K("#f3d64e", "#f3d64e", "#3b424d", "#f3d64e", "#3b424d"), "5-3-2", -.3, 0, "#5b6470", "zi"),
  c("uli", "FC Ulița Mare", "ULI", 2, 48, K("#233a7d", "#e34a4a", "#233a7d", "#233a7d", "#ffffff", 3), K("#ffffff", "#ffffff", "#233a7d", "#ffffff", "#e34a4a"), "4-4-2", 0, 0, "#2c437f", "zi"),
];
export const DIVIZII = [{ nume: "Liga de Aur", sc: "Aur" }, { nume: "Liga de Argint", sc: "Argint" }, { nume: "Liga de Bronz", sc: "Bronz" }];
export const CUPA = "Cupa Ulciorului"; export const RUNDE_CUPA = ["Optimi", "Sferturi", "Semifinală", "Finală"];
const PORTAR = [K("#f2c40f", "#f2c40f", "#1b1b1b", "#f2c40f", "#1b1b1b"), K("#19b37b", "#19b37b", "#0f5f43", "#19b37b", "#ffffff"), K("#ff6fae", "#ff6fae", "#3a1430", "#ff6fae", "#ffffff"), K("#b8c0cc", "#b8c0cc", "#49515e", "#b8c0cc", "#15181f")];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const departe = (a, b) => { const p = rgb(a), q = rgb(b); return Math.sqrt(2 * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + 3 * (p[2] - q[2]) ** 2) / 3; };
const mediu = (k) => { if (!k.des || k.des === 6) return k.tri; const a = rgb(k.tri), b = rgb(k.tri2), f = k.des === 4 || k.des === 5 ? .25 : .5; return "#" + a.map((x, i) => Math.round(x * (1 - f) + b[i] * f).toString(16).padStart(2, "0")).join(""); };
/** Echipamentele celor două echipe, alese să se deosebească între ele și de iarbă. */
export function echipamente(A, B) {
  const v = "#3f7a34", iarba = (k) => departe(mediu(k), v) < 38, scor = (x, y) => Math.min(departe(mediu(x), mediu(y)), departe(x.tri, y.tri)); let a = iarba(A.k1) ? A.k2 : A.k1, b = [B.k1, B.k2, K("#f5f5f5", "#f5f5f5", "#f5f5f5", "#f5f5f5", "#15181f"), K("#17181d", "#17181d", "#17181d", "#17181d", "#f5f5f5"), K("#ffd42e", "#ffd42e", "#17181d", "#ffd42e", "#17181d")].reduce((m, k, i) => { const q = iarba(k) ? 0 : Math.min(scor(a, k), 100) - i * .01; return q > m[0] ? [q, k] : m; }, [-1, B.k1])[1];
  const p = PORTAR.slice().sort((x, y) => Math.min(departe(y.tri, a.tri), departe(y.tri, b.tri)) - Math.min(departe(x.tri, a.tri), departe(x.tri, b.tri))); return [{ ...a, portar: p[0] }, { ...b, portar: p[1] }];
}

/* ─── Loturile ─── */
const NUME = "Vădraru Cremenaș Stânjenel Bărbuleanu Corbeșteanu Trăscăian Ghindaru Zăvoianu Prundaru Sălcianu Măgurici Cosașu Făgețan Hățișan Undrea Lăstăruș Vârtejan Brăduleț Cetățuie Fluieraș Ghimpău Izlăzean Jgheaburu Lespezeanu Mohorâtu Negurici Ocoleanu Pârleazu Răchițan Sihlean Tăpșanu Urcușan Văioagă Zapisciu Amnaru Bulboană Căpițan Dogărel Fântânaș Găitănaru Hârtopan Iezureanu Jărăgai Lutaru Mesteacănu Nămețan Oieșanu Plăieșel Ropotan Scoarță Șindrilaru Troscoțel Țarcă Ulcelaru Văleanț Zimțaru Arinișan Bujorel Cărăuș Dumbrăvici Fierăstrău Grindeanț Horbotă Iarbănouă Lunganu-Pop Mărăcinel Năvodaru Opincaru Poteraș Roibanu Strungaru-Dan Tihărău Urzicanț Viscolaș Zurgălău".split(" ");
const INI = "A B C D E F G H I L M N O P R S T V".split(" ");
const sam = (s) => { let h = 2166136261; for (const x of s) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return h >>> 0; };
const PROFIL = { P: { por: 14, vit: -14, sut: -30, dri: -20, apa: -10 }, FC: { apa: 9, fiz: 8, vit: -5, sut: -16, dri: -8 }, FS: { vit: 6, apa: 4, sut: -12, pas: 1 }, FD: { vit: 6, apa: 4, sut: -12, pas: 1 }, MC: { pas: 7, dri: 3, apa: -2, sut: -2 }, MD1: { apa: 7, fiz: 6, pas: 3, sut: -8, vit: -3 }, MS: { vit: 7, dri: 5, apa: -8 }, MD: { vit: 7, dri: 5, apa: -8 }, MO: { pas: 8, dri: 8, sut: 4, apa: -16, fiz: -5 }, ES: { vit: 9, dri: 8, sut: 2, apa: -18, fiz: -6 }, ED: { vit: 9, dri: 8, sut: 2, apa: -18, fiz: -6 }, A: { sut: 10, fiz: 3, vit: 3, apa: -22, pas: -4 } };
const NR = { P: [1], FC: [4, 5, 6], FS: [3], FD: [2], MC: [8, 6, 14], MD1: [6, 16], MS: [11], MD: [7], MO: [10], ES: [11], ED: [7], A: [9, 19] };
export const ATR = [["vit", "Viteză"], ["sut", "Șut"], ["pas", "Pase"], ["dri", "Dribling"], ["apa", "Apărare"], ["fiz", "Fizic"], ["por", "Portar"]];
/** Echipa gata de meci: 11 jucători cu nume, numere și însușiri. `plus` = {vit, sut…} puncte adăugate la antrenament. */
export function lot(club, { formatie = club.formatie, ment = club.ment, plus = {} } = {}) {
  const r = mulberry32(sam(club.id)), nume = NUME.slice(), luate = new Set(); for (let i = nume.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [nume[i], nume[j]] = [nume[j], nume[i]]; }
  const stea = 6 + Math.floor(r() * 5); return { nume: club.nume, sc: club.sc, formatie, ment, sam: sam(club.id) % 5000, juc: FORMATII[formatie].map(([rol], i) => {
    let nr = (NR[rol] || []).find((n) => !luate.has(n)); if (!nr) { nr = 12 + i; while (luate.has(nr)) nr++; } luate.add(nr); const a = {}; for (const [k] of ATR) a[k] = Math.round(clamp(club.rat + (k === "por" && rol !== "P" ? -45 : PROFIL[rol][k] ?? 0) + (r() - .5) * 9 + (i === stea ? 6 : 0) + (plus[k] ?? 0), 15, 97)); return { nume: `${INI[Math.floor(r() * INI.length)]}. ${nume[i]}`, nr, rol, a }; }) };
}

/* ─── Progresul ─── */
export const CULORI = ["#c8102e", "#1d4ed8", "#0f172a", "#f5f5f2", "#0c6b4a", "#f2b705", "#6d28d9", "#ea580c", "#0ea5b7", "#7a1f3d"];
export const DESENE = ["Simplu", "Dungi", "Benzi", "Jumătăți", "Diagonală", "Mijloc", "Degrade"];
export const nou = () => ({ v: 1, club: { nume: "Clubul meu", sc: "MEU", c1: 0, c2: 3, des: 1 }, formatie: "4-3-3", ment: 0, nivel: "semipro", minute: 5, puncte: 0, total: 0, plus: {}, div: 2, sezon: null, nrSezon: 0, cupa: null, trofee: [], provocari: {}, zi: null, serieZi: 0, stat: { m: 0, v: 0, e: 0, gd: 0, gp: 0 }, golgheteri: {}, vazut: false, sunet: true });
const nr = (x, a, b, d) => (typeof x === "number" && isFinite(x) ? clamp(x, a, b) : d), ob = (x) => x && typeof x === "object" && !Array.isArray(x);
/** Citește un progres salvat și repară orice nu se potrivește, ca un fișier stricat să nu oprească jocul. */
export function repara(s) {
  const d = nou(); if (!ob(s)) return d; const o = { ...d }; if (ob(s.club)) o.club = { nume: curataNume(s.club.nume) || d.club.nume, sc: curataSc(s.club.sc) || d.club.sc, c1: Math.round(nr(s.club.c1, 0, 9, 0)), c2: Math.round(nr(s.club.c2, 0, 9, 3)), des: Math.round(nr(s.club.des, 0, 6, 1)) };
  if (FORMATII[s.formatie]) o.formatie = s.formatie; o.ment = nr(s.ment, -1, 1, 0); if (["amator", "semipro", "pro", "legenda"].includes(s.nivel)) o.nivel = s.nivel; if ([3, 5, 8].includes(s.minute)) o.minute = s.minute; o.puncte = Math.floor(nr(s.puncte, 0, 1e6, 0)); o.total = Math.floor(nr(s.total, 0, 1e7, 0)); if (ob(s.plus)) for (const [k] of ATR) o.plus[k] = Math.floor(nr(s.plus[k], 0, PLUS_MAX, 0)); o.div = Math.round(nr(s.div, 0, 2, 2)); o.nrSezon = Math.floor(nr(s.nrSezon, 0, 9999, 0));
  if (ob(s.sezon) && Array.isArray(s.sezon.ech) && s.sezon.ech.length === 8 && s.sezon.ech.every((i) => i === "eu" || dupaId(i)) && Array.isArray(s.sezon.rez) && s.sezon.rez.every((e) => Array.isArray(e) && e.every((m) => Array.isArray(m) && m.length === 4 && m.every((x) => Number.isInteger(x) && x >= 0 && x < 100) && m[0] < 8 && m[1] < 8))) o.sezon = { ech: s.sezon.ech.slice(), rez: s.sezon.rez.slice(0, 7), sam: Math.floor(nr(s.sezon.sam, 0, 1e9, 1)), gata: !!s.sezon.gata };
  if (ob(s.cupa) && Number.isInteger(s.cupa.runda) && s.cupa.runda >= 0 && s.cupa.runda < 4 && Array.isArray(s.cupa.adv) && s.cupa.adv.length === 4 && s.cupa.adv.every(dupaId)) o.cupa = { runda: s.cupa.runda, adv: s.cupa.adv.slice() };
  if (Array.isArray(s.trofee)) o.trofee = s.trofee.filter((t) => ob(t) && typeof t.nume === "string").slice(-60).map((t) => ({ nume: t.nume.slice(0, 40), sezon: Math.floor(nr(t.sezon, 0, 9999, 0)) })); if (ob(s.provocari)) for (const p of PROVOCARI) if (s.provocari[p.id]) o.provocari[p.id] = Math.round(nr(s.provocari[p.id], 1, 3, 1));
  if (typeof s.zi === "string") o.zi = s.zi.slice(0, 10); o.serieZi = Math.floor(nr(s.serieZi, 0, 9999, 0)); if (ob(s.stat)) for (const k in o.stat) o.stat[k] = Math.floor(nr(s.stat[k], 0, 1e6, 0)); if (ob(s.golgheteri)) for (const [k, v] of Object.entries(s.golgheteri).slice(0, 40)) if (typeof v === "number") o.golgheteri[k.slice(0, 30)] = Math.floor(nr(v, 0, 1e5, 0)); o.vazut = !!s.vazut; o.sunet = s.sunet !== false; return o;
}
export const curataNume = (s) => (typeof s === "string" ? s.replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 22) : "");
export const curataSc = (s) => (typeof s === "string" ? s.toLocaleUpperCase("ro").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 3) : "");
export const dupaId = (id) => CLUBURI.find((x) => x.id === id);
export const PLUS_MAX = 14; export const pretPlus = (n) => 40 + n * 25;
export const RAT0 = 54;
export function clubulMeu(P) { const a = CULORI[P.club.c1], b = CULORI[P.club.c2] === a ? "#f5f5f2" : CULORI[P.club.c2], inch = (h) => { const [r, g, u] = rgb(h); return r * .3 + g * .59 + u * .11 < 120; }; return { id: "eu", nume: P.club.nume, sc: P.club.sc, div: P.div, rat: RAT0, k1: K(a, b, P.club.des ? b : a, a, inch(a) === inch(b) ? (inch(a) ? "#ffffff" : "#111418") : b, P.club.des), k2: K(b, b, a === b ? "#111418" : a, b, inch(b) ? "#ffffff" : "#111418"), formatie: P.formatie, ment: P.ment, stadion: { marime: [2, 1, 0][P.div], scaun: inch(a) ? a : b === "#f5f5f2" ? "#38507a" : b, led: b }, cer: ["noapte", "apus", "zi"][P.div] }; }
export const lotulMeu = (P) => lot(clubulMeu(P), { formatie: P.formatie, ment: P.ment, plus: P.plus });
export const forta = (L) => { const v = L.juc.map((p) => { const a = p.a; return p.rol === "P" ? a.por : p.rol[0] === "F" ? a.apa * .5 + a.fiz * .2 + a.vit * .15 + a.pas * .15 : p.rol === "A" || p.rol[0] === "E" ? a.sut * .4 + a.vit * .25 + a.dri * .25 + a.pas * .1 : a.pas * .4 + a.dri * .25 + a.apa * .15 + a.vit * .2; }); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };

/* ─── Campionatul: 8 echipe, 7 etape ─── */
const CERC = [0, 1, 2, 3, 4, 5, 6].map((e) => { const l = [0]; for (let i = 0; i < 7; i++) l.push(((i + e) % 7) + 1); return [0, 1, 2, 3].map((i) => (e % 2 ? [l[7 - i], l[i]] : [l[i], l[7 - i]])); });
export function incepeSezon(P, sam0) { const ad = CLUBURI.filter((x) => x.div === P.div).map((x) => x.id), sm = sam0 >>> 0; if (ad.length === 8) ad.splice(Math.floor(mulberry32(sm)() * 8), 1); while (ad.length > 7) ad.pop(); P.sezon = { ech: ["eu", ...ad], rez: [], sam: sm % 1e9, gata: false }; P.nrSezon++; return P.sezon; }
export const etapaMea = (Z) => { const e = Z.rez.length; if (e >= 7) return null; const m = CERC[e].find((x) => x.includes(0)); return { etapa: e, acasa: m[0] === 0, adv: Z.ech[m[0] === 0 ? m[1] : m[0]] }; };
const pois = (r, l) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return Math.min(k - 1, 7); };
/** Adaugă o etapă: rezultatul tău și celelalte trei meciuri, simulate după forța echipelor. */
export function joacaEtapa(P, gEu, gAdv) {
  const Z = P.sezon, e = Z.rez.length, r = mulberry32(Z.sam + e * 101 + 7), rat = (i) => (i ? dupaId(Z.ech[i]).rat : 60); Z.rez.push(CERC[e].map(([a, b]) => (a === 0 ? [a, b, gEu, gAdv] : b === 0 ? [a, b, gAdv, gEu] : [a, b, pois(r, 1.45 * Math.exp((rat(a) - rat(b)) * .035)), pois(r, 1.15 * Math.exp((rat(b) - rat(a)) * .035))]))); if (Z.rez.length === 7) Z.gata = true; return Z.rez[e];
}
export function clasament(Z) {
  const T = Z.ech.map((id, i) => ({ i, id, j: 0, v: 0, e: 0, p: 0, gd: 0, gp: 0, pct: 0 })); for (const et of Z.rez) for (const [a, b, x, y] of et) { const A = T[a], B = T[b]; A.j++; B.j++; A.gd += x; A.gp += y; B.gd += y; B.gp += x; if (x > y) { A.v++; B.p++; A.pct += 3; } else if (x < y) { B.v++; A.p++; B.pct += 3; } else { A.e++; B.e++; A.pct++; B.pct++; } } return T.sort((a, b) => b.pct - a.pct || b.gd - b.gp - (a.gd - a.gp) || b.gd - a.gd || a.i - b.i);
}
/** Sfârșit de sezon: primele două urcă, ultimele două coboară. */
export function incheieSezon(P) { const loc = clasament(P.sezon).findIndex((t) => t.id === "eu") + 1, d = P.div; let mut = 0, pr = [0, 320, 220, 140, 90, 60, 40, 20, 20][loc] * [2.2, 1.5, 1][d]; if (loc === 1) P.trofee.push({ nume: DIVIZII[d].nume, sezon: P.nrSezon }); if (loc <= 2 && d > 0) mut = -1; else if (loc >= 7 && d < 2) mut = 1; P.div += mut; P.sezon = null; pr = Math.round(pr); P.puncte += pr; P.total += pr; return { loc, mut, premiu: pr, div: P.div }; }
/** Cupa: patru tururi eliminatorii, cu adversari tot mai tari. */
export function incepeCupa(P, sm) { const r = mulberry32(sm >>> 0), al = (d, no) => { const l = CLUBURI.filter((x) => x.div === d && !no.includes(x.id)); return l[Math.floor(r() * l.length)].id; }, a = al(2, []), b = al(P.div === 0 ? 1 : 2, [a]), q = al(1, [a, b]), f = al(0, []); P.cupa = { runda: 0, adv: [a, b, q, f] }; return P.cupa; }
export function rundaCupa(P, castig) { const C = P.cupa; if (!castig) { P.cupa = null; return { afara: true, runda: C.runda }; } if (C.runda === 3) { P.cupa = null; P.trofee.push({ nume: CUPA, sezon: P.nrSezon }); P.puncte += 400; P.total += 400; return { trofeu: true, runda: 3 }; } C.runda++; return { runda: C.runda }; }

/* ─── Punctele unui meci ─── */
export const MULT = { amator: .6, semipro: 1, pro: 1.5, legenda: 2.2 };
export function puncteMeci(S, eu, nivel) {
  const st = S.stat[eu], g = S.scor[eu], p = S.scor[1 - eu], w = g > p || (g === p && S.dep && S.dep.scor[eu] > S.dep.scor[1 - eu]), l = []; const ad = (t, n) => l.push([t, n]); ad(w ? "Victorie" : g === p ? "Egal" : "Înfrângere", w ? 60 : g === p ? 30 : 12); if (g) ad(`${g} ${g === 1 ? "gol marcat" : "goluri marcate"}`, Math.min(g, 6) * 10); if (!p) ad("Fără gol primit", 20); const pr = st.pase ? st.reusite / st.pase : 0; if (st.pase >= 25 && pr >= .7) ad("Pase precise", 15); if (st.faulturi === 0) ad("Joc curat", 10); if (S.stat[eu].pos > S.stat[1 - eu].pos * 1.2) ad("Posesie", 10);
  const b = l.reduce((a, x) => a + x[1], 0); return { linii: l, mult: MULT[nivel], total: Math.round(b * MULT[nivel]), castig: w };
}

/* ─── Provocările: intri în meci cu o situație dată ─── */
const PV = (id, nume, text, adv, min, sc, nivel, tinta, ex = {}) => ({ id, nume, text, adv, min, sc, nivel, tinta, ...ex });
export const PROVOCARI = [
  PV("p1", "Zece minute de foc", "Ești condus cu 0–1 în minutul 75. Egalează sau întoarce scorul.", "lun", 75, [0, 1], "amator", "egal"),
  PV("p2", "Ține de avantaj", "Conduci cu 1–0 în minutul 70, dar joci cu un om în minus.", "moa", 70, [1, 0], "semipro", "victorie", { minus: true }),
  PV("p3", "Derby pe ploaie", "Meci întreg pe teren ud. Învinge.", "liv", 45, [0, 0], "semipro", "victorie", { vreme: "ploaie" }),
  PV("p4", "Doar tu cu portarul", "Direct la lovituri de departajare. Câștigă seria.", "zav", 0, [0, 0], "semipro", "victorie", { dep: true }),
  PV("p5", "Marea întoarcere", "0–2 în minutul 60. Ai nevoie de cel puțin un egal.", "rau", 60, [0, 2], "semipro", "egal"),
  PV("p6", "Iarna la munte", "Ninge și conduci cu 2–1. Mai sunt 25 de minute.", "neg", 65, [2, 1], "pro", "victorie", { vreme: "ninsoare" }),
  PV("p7", "Zece contra unsprezece", "Egal, minutul 55, un om în minus. Câștigă.", "ste", 55, [1, 1], "pro", "victorie", { minus: true }),
  PV("p8", "Prelungiri", "Finală, 1–1 după 90 de minute. Joacă prelungirile.", "vad", 90, [1, 1], "pro", "victorie", { prel: true }),
  PV("p9", "Trei goluri", "0–2 la pauză cu vicecampioana. Întoarce scorul.", "prt", 46, [0, 2], "pro", "victorie"),
  PV("p10", "Campioana", "Un meci întreg la nivel de legendă, pe stadionul campioanei.", "lup", 0, [0, 0], "legenda", "victorie"),
];
export const ziua = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Derby-ul zilei: aceeași situație pentru toată lumea. */
export function derbyulZilei(z) { const r = mulberry32(sam("derby" + z)), v = [["Întoarcerea", "Condus cu un gol, cu jumătate de repriză rămasă.", 68, [0, 1], "egal"], ["Lupta pentru trei puncte", "Egal, mai e o jumătate de repriză.", 66, [1, 1], "victorie"], ["Avantaj fragil", "Conduci la limită. Rezistă.", 64, [1, 0], "victorie"], ["Repriza a doua", "0–0 la pauză. Totul se joacă acum.", 46, [0, 0], "victorie"]][Math.floor(r() * 4)], adv = CLUBURI[Math.floor(r() * CLUBURI.length)], eu = CLUBURI.filter((x) => x !== adv && Math.abs(x.rat - adv.rat) < 9), w = r(); return PV("zi", v[0], v[1], adv.id, v[2], v[3], ["semipro", "pro"][Math.floor(r() * 2)], v[4], { eu: eu[Math.floor(r() * eu.length)].id, vreme: w < .2 ? "ploaie" : w < .3 ? "ninsoare" : "senin" }); }
export const stele = (S, eu, tinta) => { const g = S.scor[eu], p = S.scor[1 - eu], w = g > p || (g === p && S.dep && S.dep.scor[eu] > S.dep.scor[1 - eu]), ok = tinta === "egal" ? g >= p : w; return !ok ? 0 : 1 + (w && tinta === "egal" ? 1 : g - p >= 2 ? 1 : 0) + (S.stat[eu].faulturi === 0 ? 1 : 0); };
