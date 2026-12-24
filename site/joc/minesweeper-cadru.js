// ==== Minesweeper — geometria imaginii (v1, 24.12.2026) ====
// Camera stă pe loc, perpendiculară pe zid, deci toată scena e o singură fotografie: planul (x, z), în metri, pe fața blocurilor, cu mijlocul tablei în origine și z în sus.
// O vedere e o bucată din planul ăsta: mijlocul ei și câți pixeli are un metru. Plimbarea și mărirea schimbă numai vederea.
// Aceleași numere au stat la baza imaginilor: fabrica/grafica/blender/minesweeper_export.py. Le citesc scena, varianta plană, căsuțele pentru cititorul de ecran și testul.
import { MARIMI } from "./minesweeper.js?v=1";

export const RES = "/joc/grafica/minesweeper/", VER = "?v=1";
const S9 = [-0.54, -0.54, 0.54, 0.54];
/** Pe fiecare mărime: latura căsuței în metri, câte coloane și rânduri, ce fișiere îi trebuie și câți pixeli are o căsuță în imaginea tablei întregi. */
export const TABLE = {
  easy: { p: "9", lat: 0.12, col: 9, ran: 9, px: 144, felinar: "9", nisa: null },
  medium: { p: "16", lat: 0.0675, col: 16, ran: 16, px: 84, felinar: "16", nisa: "nisa16" },
  hard: { p: "30", lat: 0.0635, col: 30, ran: 16, px: 72, felinar: "16", nisa: null },
};
export const RAMA = 0.012, CAMERA = [-0.12, 0.42], DIST = 2.69;                    // sprijinul nișei în jurul tablei; locul spre care privește camera: spre el se văd fețele laterale; cât e până la fața blocurilor
/** Bucata de zid din fiecare fotografie: [x0, z0, x1, z1]. */
export const FUNDAL = { decor_lat: [-1.4, -0.7, 1.4, 0.66], decor_inalt: [-0.57, -1.38, 0.57, 1.087], decor30: [-1.4, -1.06, 1.4, 0.8], decor30_scund: [-1.4, -0.18, -0.52, 0.8], nisa16: [-0.6, -0.6, 0.6, 0.6], umbra: S9 };
/** Flăcările din decor: unde sunt și cât de late, ca să tremure; felinarul de sus al tablei late are două locuri. */
export const FLACARI = { decor_lat: [[-0.8736, -0.545, 0.03]], decor_inalt: [[0.3716, -0.857, 0.03]], decor30: [[-0.813, 0.639, 0.02], [0.3716, -0.857, 0.03]], decor30_scund: [[-1.142, 0.383, 0.02]] };

export const nr = (marime, c, r) => r * TABLE[marime].col + c;
/** Mijlocul căsuței `i`, în metri. */
export function centru(marime, i) { const { lat, col, ran } = TABLE[marime]; return [((i % col) - (col - 1) / 2) * lat, ((ran - 1) / 2 - ((i / col) | 0)) * lat]; }
/** Fundul nișei e cu o jumătate de latură mai în spate decât fața blocurilor: tot ce stă pe el (cifre, pungi, umbre) se vede puțin tras spre locul în care privește camera. Întoarce [x, z, cât de mic se vede]. */
export function laFund(marime, x, z) { const k = DIST / (DIST + TABLE[marime].lat / 2); return [CAMERA[0] + (x - CAMERA[0]) * k, CAMERA[1] + (z - CAMERA[1]) * k, k]; }
export const jumatate = (marime) => { const { lat, col, ran } = TABLE[marime]; return [(col * lat) / 2, (ran * lat) / 2]; };

/* ─── Grămada de sare de jos și felinarul mare care stă pe ea ─── */
/** Cât de sus e grămada, în metri, la `y` metri în fața blocurilor: coboară spre privitor și urcă spre margini. Aceeași formă ca `cota_gramezii` din fabrica/grafica/blender/minesweeper_decor.py. */
export function gramada(marime, x, y) { const t = clamp((Math.abs(x + 0.04) - jumatate(marime)[0] - RAMA + 0.052) / 0.52, 0, 1); return -0.697 + 0.245 * t * t * (3 - 2 * t) - 0.62 * y; }
/** Unde se vede un punct aflat la `y` metri în fața blocurilor. Întoarce [x, z, de câte ori se vede mai mare]. */
export function vede(x, z, y) { const k = DIST / (DIST - y); return [CAMERA[0] + (x - CAMERA[0]) * k, CAMERA[1] + (z - CAMERA[1]) * k, k]; }
/** Felinarul mare: `x` = locul lui; `y` = cel mai departe de zid cade ceva, ca să rămână mereu în spatele lui; `r` = dreptunghiul măștii. */
export const FELINAR_JOS = { x: 0.3716, y: 0.18, r: [0.28, -1, 0.475, -0.61] };
/** Felinarul mare stă pe grămadă numai în unele fotografii; în cea lată e în colțul din stânga, departe de locul în care cade ceva. */
export const areFelinarJos = (fundal) => FLACARI[fundal].some(([x]) => x === FELINAR_JOS.x);
let masca = null;
/** Silueta felinarului mare, din același loc în toate fotografiile: ce cade în spatele lui se decupează cu ea. Un canvas gol, cu silueta plină. */
export function mascaFelinarului() {
  if (masca) return masca; const c = document.createElement("canvas"), x = c.getContext("2d"), [x0, z0, x1, z1] = FELINAR_JOS.r; c.width = Math.round((x1 - x0) * 1024); c.height = Math.round((z1 - z0) * 1024);
  const drum = (t) => { const v = t.split(" ").map(Number); x.beginPath(); for (let i = 0; i < v.length; i += 2) x[i ? "lineTo" : "moveTo"](v[i], v[i + 1]); }; x.lineJoin = x.lineCap = "round"; x.lineWidth = 5;
  // capacul, apoi gulerul, sticla și soclul; pe urmă toarta de sârmă și cârligul ei
  for (const t of ["75 107 78 99 88 94 103 94 118 97 127 104 129 112 128 121 142 128 156 139 164 151 164 159 158 167 143 174 128 177 111 178 88 175 69 168 51 158 40 147 36 139 38 131 46 122 58 117 74 115", "55 161 142 174 144 186 153 197 152 210 147 220 143 296 151 304 158 317 160 332 159 350 151 365 138 376 121 381 101 383 83 381 66 377 46 365 31 350 24 332 23 316 28 300 37 292 43 287 46 209 43 200 43 188 53 177"]) { drum(t); x.closePath(); x.fill(); }
  for (const t of ["44 190 24 186 25 171 27 149 32 122 39 94 49 69 62 50 78 40 98 37 116 39 131 48 145 64 157 84 166 108 171 134 174 164 174 189 174 217 152 210", "98 22 101 18 107 17 112 19 115 23", "107 38 107 33 108 30"]) { drum(t); x.stroke(); } return (masca = c);
}

/* ─── Vederea ─── */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/**
 * Vederea de bază pentru o scenă de L × H pixeli. `fel` spune unde stau semnele: „lat” = pe margini, „sus” = deasupra tablei, „inalt” = telefon în picioare.
 * `loc` = dreptunghiul liber pentru tablă, în pixeli: [x0, y0, x1, y1]. `scund` = pe zid, felinarul atârnă lângă nișă, nu deasupra ei; `lampa` = cel de deasupra se vede întreg. `sigur` = marginile telefonului (crestătura), în pixeli: [sus, dreapta, jos, stânga].
 */
export function alege(L, H, marime, sigur = [0, 0, 0, 0]) {
  const a = L / H, t = TABLE[marime], [bx, bz] = jumatate(marime), lat30 = marime === "hard", R = RAMA, scund = H < 460; let fel, s, cx = 0, cz, loc, fundal, lampa = false, peste = false, culcat = a >= 1;                     // culcat = fotografia lată; ferestrele aproape pătrate cer și ele lățimea ei
  if (!lat30) {
    if (a >= 1.3) { fel = "lat"; const cu = scund ? 1.18 : 1.29; s = H / cu; const m = (L - 2 * (bx + R + 0.007) * s) / 2; loc = [m, 0, L - m, H]; cz = scund ? 0 : -0.012; }
    else { fel = a >= 1 && L >= 730 ? "sus" : "inalt"; const sus = 62 + sigur[0], jos = (fel === "sus" ? 22 : 84) + sigur[2]; s = Math.min(L / 1.13, (H - sus - jos) / (2 * (bz + R) + 0.01)); culcat = L / s > 1.14; peste = culcat && (sigur[0] > 8 || (a >= 1 && L < 730)); if (culcat && !peste && (a >= 1 || H >= 600)) { s = Math.max(s, Math.min(L / 1.14, H / 1.36)); culcat = a > 0.839; } const lipsa = Math.max(0, 2 * (bz + R + 0.006) * s + 2 - (H - sus - jos)); loc = [0, sus - lipsa * 0.4, L, H - jos + lipsa * 0.6]; const rest = H - sus - jos - 2 * (bz + R) * s; cz = -(H / 2 - (sus + (bz + R) * s + rest * 0.36)) / s; }   // `peste` = sub crestătura telefonului și pe scenele mici aproape pătrate, unde semnele și uneltele stau pe rânduri separate, fotografia lată nu mai ajunge până sus: acolo zidul se pierde în întuneric, ca tabla să nu urce sub semne
  } else if (a >= 1.1 && (scund || L >= 730)) {
    // pe lat, semnele, uneltele și felinarul de pe zid stau pe margini, ca în fotografia aprobată; numai pe o fereastră aproape pătrată tabla ar ieși prea mică și ele trec deasupra
    const m0 = (scund ? 90 : 104) + Math.max(sigur[1], sigur[3]), s1 = Math.min(H / (scund ? 1.13 : 1.23), (L - 2 * m0) / (2 * (bx + R + 0.007)), scund ? Infinity : L / 2.41), s2 = Math.max(H / 1.86, Math.min(L / 2.02, (H - 100 - sigur[0] - sigur[2]) / (2 * (bz + R))));
    if (scund || (s1 >= 0.83 * s2 && s1 * 1.86 >= H)) { fel = "lat"; s = s1; const m = (L - 2 * (bx + R + 0.007) * s) / 2; loc = [m, 0, L - m, H]; cz = scund ? 0 : 0.035; }
    else { fel = "sus"; const sus = 78 + sigur[0], jos = 22 + sigur[2]; s = s2; loc = [0, sus, L, H - jos]; const rest = H - sus - jos - 2 * (bz + R) * s; cz = -(H / 2 - (sus + (bz + R) * s + rest * 0.5)) / s; }
  } else {
    // telefon în picioare: felinarul de deasupra nișei rămâne în cadru dacă încape întreg, iar semnele stau atunci în dreapta lui, sub butoane
    fel = "inalt"; lampa = a < 0.7 && sigur[0] < 8 && H - 192 - sigur[2] >= (33 / t.lat) * 2 * (bz + R); const sus = (lampa ? 108 : 62) + sigur[0], jos = 84 + sigur[2]; s = Math.max(H / 1.86, Math.min(33 / t.lat, (H - sus - jos) / (2 * (bz + R)))); loc = [0, sus, L, H - jos]; cx = -(bx + R) + L / 2 / s; cz = (sus - jos) / 2 / s;
  }
  fundal = lat30 ? "decor30" : culcat ? "decor_lat" : "decor_inalt"; const V = { L, H, marime, fel, s0: s, cx0: cx, cz0: cz, loc, fundal, lampa, scund: lat30 && !lampa, peste, s, cx, cz, z: 1, maxZ: 1, seplimba: false };
  V.minS = lat30 && fel === "inalt" ? Math.max(H / 1.86, L / 2.4) : s; V.maxS = Math.max(s, Math.min(1500, (fel === "inalt" || scund ? 72 : 96) / t.lat)); return aseaza(V, s, cx, cz);
}
/**
 * După final: peretele întreg, în locul rămas liber deasupra a `jos` pixeli (panoul). Pe telefonul în picioare tabla lată nu încape în fotografie: zidul se pierde în întuneric în jurul ei, ca o galerie din care se depărtează lampa.
 * `butoane` = [marginea din stânga, marginea de jos] a butoanelor rotunde din colț, în pixeli: tabla coboară sub ele, micșorată cel mult cu o cincime; dacă nici așa nu încape, `sub` spune paginii să le ascundă cât stă panoul.
 * Întoarce o vedere nouă; de aici încolo se plimbă și se mărește ca în joc.
 */
export function deLaFinal(V, jos = 0, sus = 0, butoane = null) {
  const [bx, bz] = jumatate(V.marime), e = RAMA + 0.006, W = { ...V }; if (V.fel !== "inalt" || !V.seplimba && V.z <= 1.001) { aseaza(W, V.s0, V.cx0, V.cz0); return W; }
  const y1 = V.H - jos; let s = Math.min(V.s0, (V.L - 8) / (2 * (bx + e)), (y1 - sus - 8) / (2 * (bz + e))); if (V.marime !== "hard") { aseaza(W, V.s0, V.cx0, V.cz0); return W; }
  let mij = (sus + y1) / 2; W.sub = false;
  if (butoane && V.L / 2 + (bx + e) * s > butoane[0] && mij - (bz + e) * s < butoane[1]) { const s2 = Math.min(s, (y1 - butoane[1] - 8) / (2 * (bz + e))); if (s2 >= 0.8 * s) { s = s2; mij = butoane[1] + 4 + (bz + e) * s; } else W.sub = true; }
  W.liber = true; W.loc = [0, sus, V.L, y1]; W.s0 = W.minS = s; W.cx0 = 0; W.cz0 = -(V.H / 2 - mij) / s; return aseaza(W, s, 0, W.cz0);
}
/** Cât se vede dincolo de fotografie, pe fiecare parte: [stânga, jos, dreapta, sus], 0–1. Acolo zidul se stinge în întuneric; nimic nu se oglindește. */
export function margini(V) { const F = FUNDAL[V.fundal], lx = V.L / 2 / V.s, lz = V.H / 2 / V.s, k = (d) => clamp(d / 0.04, 0, 1); return [k(F[0] - V.cx + lx), k(F[1] - V.cz + lz), k(V.cx + lx - F[2]), k(V.cz + lz - F[3])]; }
export const STINS = 0.17, INTUNERIC = "#0d0b0a";                                    // pe câți metri se pierde lumina la marginea fotografiei, și culoarea în care se pierde
/** Aceeași pierdere în întuneric, ca straturi CSS peste poza de dinaintea scenei. */
export function umbraCss(V) {
  const F = FUNDAL[V.fundal], [a, d] = pixel(V, F[0], F[3]), [c, b] = pixel(V, F[2], F[1]), f = STINS * V.s, m = margini(V), g = (dir, x0, x1, p, q) => `linear-gradient(${dir},${p > 0 ? `${INTUNERIC} ${x0.toFixed(1)}px,` : ""}transparent ${(x0 + (p > 0 ? f : 0)).toFixed(1)}px,transparent ${(x1 - (q > 0 ? f : 0)).toFixed(1)}px${q > 0 ? `,${INTUNERIC} ${x1.toFixed(1)}px` : ""})`;
  return `${g("90deg", a, c, m[0], m[2])},${g("180deg", d, b, m[3], m[1])}`;
}
/** Pune vederea la `s` pixeli pe metru, cu mijlocul în (cx, cz), fără să scape tabla din locul liber. */
export function aseaza(V, s, cx, cz) {
  s = clamp(s, V.minS, V.maxS); const [bx, bz] = jumatate(V.marime), e = RAMA + 0.006, F = FUNDAL[V.fundal], [x0, y0, x1, y1] = V.loc, acasa = Math.abs(s - V.s0) < 1e-6 * V.s0;
  // marginile tablei nu trec înăuntrul locului liber; dacă tabla încape întreagă pe o direcție, stă ca în vederea de bază
  const ax = (V.L / 2 - x0) / s, bX = (x1 - V.L / 2) / s, az = (V.H / 2 - y0) / s, bZ = (y1 - V.H / 2) / s;
  const pe = (min, max, baza, v) => (min >= max ? baza : clamp(v, min, max));
  const k = V.s0 / s; let X = pe(-(bx + e) + ax, bx + e - bX, V.cx0 * (2 * (bx + e) * s <= x1 - x0 ? k : 1), cx), Z = pe(-(bz + e) + bZ, bz + e - az, V.cz0 * k, cz);
  if (2 * (bx + e) * s <= x1 - x0 + 1 && acasa) X = V.cx0;
  const lx = V.L / 2 / s, lz = V.H / 2 / s, liber = V.liber || V.peste; if (!liber && F[2] - F[0] > 2 * lx - 1e-6) X = clamp(X, F[0] + lx, F[2] - lx); if (!liber && F[3] - F[1] > 2 * lz - 1e-6) Z = clamp(Z, F[1] + lz, F[3] - lz);
  V.s = s; V.cx = X; V.cz = Z; V.z = s / V.s0; V.seplimba = 2 * (bx + e) * s > x1 - x0 + 2 || 2 * (bz + e) * s > y1 - y0 + 2; return V;
}
/** Mărește de `f` ori în jurul punctului (px, py) de pe ecran; punctul rămâne sub deget. */
export function mareste(V, f, px, py) { const [x, z] = punct(V, px, py), s = clamp(V.s * f, V.minS, V.maxS); return aseaza(V, s, x - (px - V.L / 2) / s, z + (py - V.H / 2) / s); }
export const plimba = (V, dx, dy) => aseaza(V, V.s, V.cx - dx / V.s, V.cz + dy / V.s);
/** Aduce căsuța `i` în vedere, dacă tabla e mărită; întoarce adevărat dacă s-a mutat. */
export function arata(V, i) { const { lat } = TABLE[V.marime], [px, py] = pixel(V, ...centru(V.marime, i)), m = lat * V.s * 0.9, [x0, y0, x1, y1] = V.loc, dx = px < x0 + m ? x0 + m - px : px > x1 - m ? x1 - m - px : 0, dy = py < y0 + m ? y0 + m - py : py > y1 - m ? y1 - m - py : 0; if (!dx && !dy) return false; const a = V.cx, b = V.cz; plimba(V, dx, dy); return a !== V.cx || b !== V.cz; }

export const pixel = (V, x, z) => [V.L / 2 + (x - V.cx) * V.s, V.H / 2 - (z - V.cz) * V.s];
export const punct = (V, px, py) => [V.cx + (px - V.L / 2) / V.s, V.cz - (py - V.H / 2) / V.s];
/** Căsuța de sub un punct de pe ecran, sau −1. O margine de o optime de căsuță în jurul tablei se iartă. */
export function casuta(V, px, py) { const { lat, col, ran } = TABLE[V.marime], [x, z] = punct(V, px, py), c = x / lat + col / 2, r = ran / 2 - z / lat; if (c < -0.125 || r < -0.125 || c > col + 0.125 || r > ran + 0.125) return -1; return clamp(Math.floor(r), 0, ran - 1) * col + clamp(Math.floor(c), 0, col - 1); }
/** Dreptunghiul unei căsuțe pe ecran: [x, y, latura]. */
export function dreptunghi(V, i) { const { lat } = TABLE[V.marime], [x, y] = pixel(V, ...centru(V.marime, i)), l = lat * V.s; return [x - l / 2, y - l / 2, l]; }

/* ─── Cifrele: aceeași alegere a variantelor ca în scena din Blender ─── */
const VAR = { 1: 3, 2: 3, 3: 3 }; export const variante = (k) => VAR[k] || 2;
/** Varianta fiecărei cifre de pe tablă, fără două la fel alături. `cifra(i)` întoarce cifra căsuței sau 0. */
export function variantele(marime, cifra) {
  const { col, ran } = TABLE[marime], ales = new Uint8Array(col * ran); for (let r = 0; r < ran; r++) for (let c = 0; c < col; c++) { const i = r * col + c, k = cifra(i); if (k < 1) continue; const feri = new Set(); for (const [a, b] of [[-1, 0], [0, -1], [-1, -1], [1, -1]]) if (c + a >= 0 && c + a < col && r + b >= 0 && cifra(i + a + b * col) === k) feri.add(ales[i + a + b * col]); const lib = []; for (let v = 0; v < variante(k); v++) if (!feri.has(v)) lib.push(v); const l = lib.length ? lib : Array.from({ length: variante(k) }, (_, v) => v); ales[i] = l[(c * 5 + r * 3) % l.length]; }
  return ales;
}
/** Locul din foaia de cifre: [coloană, rând], cinci pe rând. Ordinea: 1a 1b 1c 2a 2b … 8b. */
export function locCifra(k, v) { let n = v; for (let q = 1; q < k; q++) n += variante(q); return [n % 5, (n / 5) | 0]; }
/** Cât e rotită cifra unei căsuțe; din fișier vine deja rotită puțin, cu `coapta`. */
export const rotire = (c, r) => 0.045 * Math.sin(c * 5.1 + r * 3.3);

/* ─── Imaginile ─── */
const imagini = new Map(), treziri = new Set(), asteapta = (ms) => new Promise((r) => { const f = () => { clearTimeout(t); treziri.delete(f); r(); }, t = setTimeout(f, ms); treziri.add(f); });
/** O imagine din pachetul jocului, cerută o singură dată. Dacă nu vine, întoarce eroarea; următoarea cerere o ia de la capăt. */
export function imagine(nume) { let p = imagini.get(nume); if (!p) { const i = new Image(); i.src = `${RES}${nume}.webp${VER}`; p = i.decode().then(() => i); p.catch(() => imagini.delete(nume)); imagini.set(nume, p); } return p; }
/** Aceeași imagine, după ce o dată n-a venit: se cere din nou la 1, 2, 4 și apoi la fiecare 8 secunde, până vine sau până când `ajunge()`. Nu aruncă niciodată. */
export async function insista(nume, ajunge = () => false) { for (let n = 0; ; n++) { await asteapta(1000 * 2 ** Math.min(n, 3)); if (ajunge()) return null; try { return await imagine(nume); } catch { /* mai încearcă */ } } }
/** Toate imaginile care lipsesc se cer pe loc: a revenit internetul sau a apăsat omul pe „Mai încearcă”. */
export function dinNou() { for (const f of [...treziri]) f(); }
if (typeof window !== "undefined") addEventListener("online", dinNou);
/**
 * Ce se desenează cât lipsește o imagine mică, fără de care jocul nu se înțelege: colțarele căsuței alese, pungile și cea lovită. Un canvas cu aceeași împărțire ca fișierul.
 * `cursor` = patru colțare de alamă; `pungi` = patru gropi alăturate, întunecate, cu inel; `lovita` = aceeași groapă, caldă în jur, la mijlocul a trei căsuțe; `flacara` = o limbă albastră.
 */
export function rezerva(nume) {
  const F = { cursor: [150, 150], pungi: [400, 100], lovita: [300, 300], flacara: [128, 128] }[nume]; if (!F) return null; const c = document.createElement("canvas"), x = c.getContext("2d"); [c.width, c.height] = F;
  const pata = (a, b, r, ...op) => { const g = x.createRadialGradient(a, b, 0, a, b, r); op.forEach(([k, q]) => g.addColorStop(k, q)); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }, groapa = (a, b, r) => { pata(a, b, r * 1.35, [0, "#05070c"], [0.6, "#0a1322"], [0.7, "#d8c9a2"], [0.8, "#8d8064"], [1, "rgba(40,36,30,0)"]); };
  if (nume === "cursor") { x.lineWidth = 11; x.strokeStyle = "#1a120a"; const l = () => { for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.beginPath(); x.moveTo(75 + a * 46, 75 + b * 18); x.lineTo(75 + a * 46, 75 + b * 46); x.lineTo(75 + a * 18, 75 + b * 46); x.stroke(); } }; l(); x.lineWidth = 6; x.strokeStyle = "#d9a653"; l(); }
  if (nume === "pungi") for (let i = 0; i < 4; i++) groapa(50 + i * 100, 50, 22);
  if (nume === "lovita") { pata(150, 150, 60, [0, "rgba(196,96,30,.95)"], [0.6, "rgba(150,62,18,.8)"], [1, "rgba(120,50,14,0)"]); groapa(150, 150, 22); }
  if (nume === "flacara") { x.fillStyle = "#000"; x.fillRect(0, 0, 128, 128); x.translate(64, 78); x.scale(0.42, 1); pata(0, 0, 60, [0, "#dcefff"], [0.4, "#4f8dff"], [1, "rgba(10,20,90,0)"]); }
  return c;
}

/** Blocul spart în 4–8 bucăți: poligoane convexe dintr-un pătrat, fiecare cu miezul ei. */
export function crapaturi(sam, cate) {
  const r = zar(sam), P = Array.from({ length: cate }, (_, i) => { const a = (i / cate) * 6.283 + r() * 0.9, d = i ? 0.17 + 0.24 * r() : 0.08 * r(); return [Math.cos(a) * d, Math.sin(a) * d]; });
  return P.map((p, i) => { let g = [[-0.478, -0.478], [0.478, -0.478], [0.478, 0.478], [-0.478, 0.478]]; for (let j = 0; j < cate; j++) { if (j === i) continue; const q = P[j], nx = q[0] - p[0], ny = q[1] - p[1], d = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2, f = (v) => v[0] * nx + v[1] * ny - d, o = []; for (let k = 0; k < g.length; k++) { const a = g[k], b = g[(k + 1) % g.length], fa = f(a), fb = f(b); if (fa <= 0) o.push(a); if (fa < 0 !== fb < 0 && fa !== fb) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } g = o; } return g; }).filter((g) => g.length > 2).map((g) => ({ g, c: [g.reduce((s, v) => s + v[0], 0) / g.length, g.reduce((s, v) => s + v[1], 0) / g.length] }));
}
const zar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Decorul unei vederi: pe telefon, zidul lat vine în varianta mică, afară de cazul în care se vede mărit. */
export const numeDecor = (v, mobil) => (v.fundal === "decor_inalt" || !mobil || v.fel === "inalt" ? v.fundal : `${v.fundal}_mic`);
/** Ce acoperă imaginea cu toate blocurile: tabla și încă o optime de căsuță în jur. */
export const plinRect = (m) => { const { lat } = TABLE[m], [bx, bz] = jumatate(m), e = lat * 0.125; return [-bx - e, -bz - e, bx + e, bz + e]; };

/* ─── Tabla de pe ecranul de start: o partidă la mijloc, aceeași ca în imaginea de probă. # = bloc, * = pungă, f = pungă cu felinar, . = spart; numărul spune de câte ori ─── */
const PROBE = {
  easy: "*##.6##*.f.f..#3.6##*.f.4#4.5*##*.4f#3..f..#5..#12",
  medium: "*##.9#6*.f.7*#4*#.3f.5#*#*#3.f.f.3ff.#**#3*.3f.4#6*#.8#7*.6f.#8.3f.4#8.8#5*#*.f.4f.##*#*#4.f.5#4*#3*.7#5*#3.6f*#3*#4.7*#8*##**#5*#7*#*#6",
  hard: "#4*##*.3f.3f.3f##*#6*#4*#3.6ff.4#3*#3*##*#5*#.3f..ff.4#8*#*#*#*#**.3ff.7*#3*#4*3#4*#.12#f.3##*#10f..f.8f.4#8*##*#.8f.f.6*##**#4**#*.5f.f.8f#3*#3*#5ff.4f.3f.4f#*#*#10f.14#3**#7*.ff.ff.5f.5*#*#5**##*.5f.f.3f#f.3#4**#4**#.f.9f.#.3*3#8**.8f.4##*#3*#6*#3.3f.f.5f#8*#4*#4f.6f.4#10*#",
};
/** Pune tabla de probă într-o partidă nouă, primită goală. */
export function deProba(J) {
  const t = PROBE[J.marime].replace(/(.)(\d+)/g, (_, c, n) => c.repeat(+n)); for (let i = 0; i < J.n; i++) { J.punga[i] = "*f".includes(t[i]) ? 1 : 0; J.stare[i] = t[i] === "f" ? 1 : t[i] === "." ? 2 : 0; }
  for (let i = 0; i < J.n; i++) J.cifra[i] = J.punga[i] ? -1 : J.vec[i].reduce((s, v) => s + J.punga[v], 0); J.inceputa = true; J.felinare = [...t].filter((c) => c === "f").length; return J;
}
export { MARIMI };
