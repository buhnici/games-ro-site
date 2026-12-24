// ==== ȘAH — fotografia și locurile din ea (v1, 24.12.2026) ====
// Masa e o imagine calculată în Blender dintr-o cameră fixă; aici se alege ce bucată din ea se vede pe fiecare ecran, unde cade pe ecran un punct
// din lume și ce a atins jucătorul. Fără three.js și fără DOM: îl folosesc scena 3D, varianta plană și testul.
// Lumea e cea din Blender, în metri: x dreapta, y spre negru, z în sus; mijlocul tablei e în (0, 0, 0). Numerele vin din chess_plan.py.

export const RES = new URL("./grafica/chess/", import.meta.url).href;
export const CASETA = 0.05, LAT = 0.218, MASA = -0.024;
const U = (64 * Math.PI) / 180, C = Math.cos(U), S = Math.sin(U), DIST = 1.6;
export const CAMERA = [0, -DIST * C, DIST * S];
export const IMAGINI = {
  inalt: { w: 1170, h: 2660, tw: 0.302, cy: -0.042 + (0.302 * 2532) / 1170 / 2 - (0.302 * 2660) / 1170 / 2 },
  lat: { w: 2400, h: 1062, tw: 0.78, cy: 0.004 },
};
/** Piesele: raza tălpii și înălțimea, în metri; `gros` = raza bustului, `cap` = raza vârfului. */
export const PIESE = {
  p: { r: 0.0144, h: 0.0455, gros: 0.0062, cap: 0.0076 }, r: { r: 0.0166, h: 0.05, gros: 0.0095, cap: 0.0125 }, n: { r: 0.0172, h: 0.061, gros: 0.012, cap: 0.012 },
  b: { r: 0.0166, h: 0.069, gros: 0.008, cap: 0.0095 }, q: { r: 0.0182, h: 0.072, gros: 0.0085, cap: 0.0125 }, k: { r: 0.0186, h: 0.079, gros: 0.0095, cap: 0.0125 },
};
/** Mijlocul casetei c (0 = a8 … 63 = h1). */
export const loc = (c) => [((c & 7) - 3.5) * CASETA, (3.5 - (c >> 3)) * CASETA];
/** Caseta de sub un punct de pe tablă, sau −1. Marginea de lângă ramă ține tot de casetă. */
export function casetaLa(x, y, toleranta = 0) { const i = Math.floor(x / CASETA + 4), j = Math.floor(4 - y / CASETA), m = 4 * CASETA + toleranta; return Math.abs(x) > m || Math.abs(y) > m ? -1 : Math.min(7, Math.max(0, j)) * 8 + Math.min(7, Math.max(0, i)); }

/* ─── Decupajul ─── */
/**
 * Pragurile lățime / înălțime ale scenei, aceleași ca în chess.html (`@container`). Sub 0,92 tabla ia toată lățimea fotografiei înalte; de acolo în sus fotografia aceea
 * nu mai ajunge până la marginile scenei, așa că masa vine din cea lată, la toată înălțimea ei. De la 9/8 încap piesele luate în dreapta tablei, de la 13/10 și ecranele în stânga ei.
 */
export const PRAG = { aproape: 0.8, lata: 0.92, dreapta: 9 / 8, lat: 1.3 };
/**
 * Bucata de imagine pentru o scenă de L × H pixeli: { nume, im, s, x, y, lat, luate, gol } — punctul (px, py) din imagine cade în ((px − x)·s, (py − y)·s).
 * `lat`: așezarea pe lat, cu tabla la mijloc. `luate`: unde stau piesele luate, în dreapta tablei, în spatele ei sau, unde e loc puțin, aproape de ea; `coloane`: câte încap pe un rând, la dreapta.
 * `gol` = [pe lățime, pe înălțime]: scena e mai lungă decât fotografia, iar masa se pierde acolo în umbră. Se întâmplă numai pe ecrane mai lungi de 21:9 în picioare și de 26:9 pe lat; altfel fotografia acoperă toată scena.
 * `numai` = numele singurei imagini venite până acum. Dacă nu e cea potrivită ecranului (telefonul tocmai s-a rotit), tabla se arată întreagă din ea, cu
 * margini goale (`provizoriu`): piesele, semnele și atingerea rămân pe casetele lor până vine cealaltă.
 */
export function decupaj(L, H, numai = null) {
  const a = L / H, potrivita = a >= PRAG.lata ? "lat" : "inalt", nume = numai || potrivita, im = IMAGINI[nume]; let s, x, y;
  if (nume !== potrivita) {
    const [x0, y0, w, h] = nume === "lat" ? [688, 60, 1024, 930] : [0, 538, 1170, 1130]; s = Math.min(L / w, H / h); x = x0 + w / 2 - L / s / 2; y = y0 + h / 2 - (H / s) * (nume === "lat" ? 0.42 : 0.5);
    return { nume, im, s, x, y, L, H, lat: false, luate: nume === "lat" ? "dreapta" : "spate", coloane: 4, gol: [true, true], provizoriu: true };
  }
  const luate = nume === "lat" ? (a >= PRAG.dreapta ? "dreapta" : "aproape") : a >= PRAG.aproape ? "aproape" : "spate";
  if (nume === "lat") {
    s = Math.min(Math.max(H / im.h, L / im.w), H / 810); const w = L / s; x = (im.w - w) / 2; y = (im.h - H / s) / 2;     // toată înălțimea; pe ecrane foarte late, toată lățimea, dar tabla rămâne întreagă (810 cu piesele de pe rândul 8)
    const jos = 975 - H / s, sus = 165; if (H / s < im.h) y = Math.min(sus, Math.max(jos, y));
    if (a < PRAG.lat) x = Math.max(700, luate === "dreapta" ? 1940 - w : 1211 - w / 2);                                   // aproape pătrat: tabla cu piesele luate, sau numai tabla; la 700 se termină foaia de hârtie și umbra ceasului
  } else {
    const w = Math.min(im.w, Math.max(1140, im.h * a)); s = L / w; x = (im.w - w) / 2; const vad = H / s;                // toată lățimea; pe telefoane foarte lungi, atât cât să ajungă și înălțimea, fără să se taie tabla și piesele luate (1140)
    /* sus, loc pentru scor deasupra pieselor luate; jos, literele tablei (până la 1600) rămân deasupra butoanelor, care iau 54 de pixeli de ecran, iar pe tablete și linia sistemului */
    const alb = luate === "aproape" ? 433 : 378; y = Math.max(93, Math.min(1600 + 84 / s - vad, alb - 60 / s), 1600 + 60 / s - vad); y = vad < im.h ? Math.min(y, im.h - vad) : (im.h - vad) / 2;
  }
  return { nume, im, s, x, y, L, H, lat: a >= PRAG.lat, luate, coloane: a >= 1.62 ? 4 : 3, gol: [L / s > im.w + 0.5, H / s > im.h + 0.5] };
}
/** Un punct din lume, în pixelii scenei: [x, y, pixeli pe metru]. */
export function pePagina(d, x, y, z = 0) {
  const vy = y - CAMERA[1], vz = z - CAMERA[2], k = vy * C - vz * S, u = (vy * S + vz * C) / k, im = d.im, p = im.w / im.tw;
  return [((x / k) * p + im.w / 2 - d.x) * d.s, (im.h / 2 - (u - im.cy) * p - d.y) * d.s, (p * d.s) / k];
}
/** Punctul de pe planul z = `z` aflat sub pixelul (px, py) al scenei. */
export function dinPagina(d, px, py, z = 0) {
  const im = d.im, p = im.w / im.tw, a = (px / d.s + d.x - im.w / 2) / p, b = (im.h / 2 - (py / d.s + d.y)) / p + im.cy, ry = C + b * S, rz = -S + b * C, t = (z - CAMERA[2]) / rz;
  return [a * t, CAMERA[1] + ry * t];
}
/** Matricea lume → ecran (pe coloane), pentru decupajul dat; `aproape`/`departe` în metri. */
export function matrice(d, aproape = 1, departe = 2.4) {
  const im = d.im, p = im.w / im.tw, L = d.L / d.s, H = d.H / d.s, mx = (2 * p) / L, my = (2 * p) / H, cx = (2 * (im.w / 2 - d.x)) / L - 1, cy = 1 - (2 * (im.h / 2 + im.cy * p - d.y)) / H, [, Y, Z] = CAMERA, dk = -(Y * C - Z * S), du = -(Y * S + Z * C), A = (departe + aproape) / (departe - aproape), B = (-2 * departe * aproape) / (departe - aproape);
  // k = y·C − z·S + dk (adâncimea), u = y·S + z·C + du
  return [mx, 0, 0, 0, cx * C, my * S + cy * C, A * C, C, -cx * S, my * C - cy * S, -A * S, -S, cx * dk, my * du + cy * dk, A * dk + B, dk];
}

/* ─── Piesele luate ─── */
const zar = (n) => { let t = (n * 1831565813 + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export { zar };
/**
 * Locurile pieselor luate, în ordinea în care au ieșit: [{ x, y, z, jos }]. `feluri` = literele lor mici; `alb` = culoarea lor.
 * Cât sunt puține, ultima stă culcată. În dreapta: două pâlcuri. În spate: două rânduri; încap și toate cele 15. Aproape: aceleași rânduri, strânse, ca să intre și pe scenele aproape pătrate.
 */
export function locuriLuate(d, feluri, alb) {
  const n = feluri.length, r = [], h = (i, k) => zar(i * 31 + k + (alb ? 500 : 0)) * 2 - 1;
  if (d.luate === "dreapta") {
    const col = d.coloane, pas = col === 4 ? 0.039 : 0.0378;
    feluri.forEach((f, i) => { const jos = i === n - 1 && n < 12; r.push({ x: 0.267 + pas * (i % col) + h(i, 1) * 0.0012 - (jos ? 0.003 : 0), y: (alb ? 0.182 : -0.01) - (col === 4 ? 0.04 : 0.038) * Math.floor(i / col) + h(i, 2) * 0.0014, z: MASA, jos: jos ? -14 + h(i, 3) * 14 : null }); });
  } else {
    /* pe rând, cu loc între ele; când sunt atât de multe încât s-ar atinge, stau în zigzag */
    let suma = 0; for (const f of feluri) suma += 2 * PIESE[f].r; const aproape = d.luate === "aproape", rand = aproape ? (alb ? 0.302 : 0.246) : alb ? 0.331 : 0.261, gol = Math.min(0.011, (0.476 - suma) / Math.max(1, n - 1)), sarit = Math.min(1, Math.max(0, (0.004 - gol) / 0.003)) * (aproape ? 0.007 : 0.009); let x = -0.236 + (alb ? 0 : 0.012);
    feluri.forEach((f, i) => { const q = PIESE[f].r, jos = i === n - 1 && n < 10; x += q; r.push({ x: x + h(i, 1) * 0.0012 + (jos ? 0.02 : 0), y: rand + h(i, 2) * (aproape ? 0.002 : 0.003) + (i % 2 ? sarit : -sarit), z: MASA, jos: jos ? 8 + h(i, 3) * 8 : null }); x += q + gol; });
  }
  return r;
}

/* ─── Ce se vede și ce s-a atins ─── */
/** Conturul unei piese pe ecran: cercuri de la talpă la vârf, [x, y, raza] în pixeli. */
export function contur(d, fel, x, y, z = 0) {
  const q = PIESE[fel], r = [], ia = (h, raza) => { const [a, b, k] = pePagina(d, x, y, z + h); r.push([a, b, raza * k]); };
  ia(0.004, q.r); ia(0.012, q.r * 0.9); for (let i = 0; i < 4; i++) ia(0.02 + ((q.h - q.cap - 0.02) * i) / 4, q.gros); ia(q.h - q.cap, q.cap); return r;
}
const inContur = (c, px, py, m = 0) => c.some(([x, y, r]) => (px - x) ** 2 + (py - y) ** 2 <= (r + m) ** 2);
/**
 * Ce vede jucătorul la pixelul (px, py): { caseta: cea de sub deget, piesa: caseta piesei al cărei corp acoperă punctul }, −1 unde nu e nimic.
 * `piese` = [{ fel, caseta }]. Când corpurile se acoperă, câștigă piesa din față.
 */
export function atinse(d, piese, px, py, margine = 0) {
  const [x, y] = dinPagina(d, px, py); let piesa = -1, fata = -9;
  for (const q of piese) { const [a, b] = loc(q.caseta); if (-b > fata && inContur(contur(d, q.fel, a, b), px, py)) { fata = -b; piesa = q.caseta; } }
  return { caseta: casetaLa(x, y, margine), piesa };
}
/**
 * Caseta pe care a vrut-o jucătorul. `poate(c)` = se poate muta acolo piesa aleasă; `alMeu(c)` = pe c stă o piesă pe care o pot alege; `semn(c)` = unde se vede semnul casetei, în lume.
 * Vârful unei piese înalte trece peste caseta din spatele ei: acolo decide ce e mai aproape de deget, semnul sau capul piesei.
 */
export function alege(d, piese, px, py, { poate = () => false, alMeu = () => false, semn = loc } = {}) {
  const { caseta: c, piesa: q } = atinse(d, piese, px, py, 0.009); if (q < 0 || q === c) return c; if (c < 0) return q;
  const pc = poate(c), pq = poate(q), mc = alMeu(c), mq = alMeu(q);
  const [sx, sy, k] = pePagina(d, ...semn(c)), laSemn = Math.hypot(px - sx, py - sy) / k, fel = piese.find((p) => p.caseta === q).fel, [cx, cy] = pePagina(d, ...loc(q), PIESE[fel].h * 0.85), laCap = Math.hypot(px - cx, py - cy) / k;
  if (pc && !pq) return mq && laCap < laSemn * 0.8 ? q : c;
  if (pq && !pc) return q;
  if (pc && pq) return laSemn < laCap ? c : q;
  if (mq !== mc) return mq ? q : c;
  return laSemn < laCap * 0.9 ? c : q;
}
/**
 * Tragerea. `apucat` = locul în care a fost apucată piesa, `px, py` = unde e degetul acum. Talpa ei pornește de unde stă și, până la patru zecimi de casetă de drum,
 * ajunge chiar sub deget, oricât de sus ar fi fost apucată. Punctul întors e și locul unde se desenează talpa, și cel după care se alege caseta: ce se vede e ce se joacă.
 */
export function talpaTrasa(d, deLa, apucat, px, py) {
  const [bx, by, k] = pePagina(d, ...loc(deLa)), t = Math.min(1, Math.hypot(px - apucat[0], py - apucat[1]) / (k * CASETA * 0.4)); return [px + (bx - apucat[0]) * (1 - t), py + (by - apucat[1]) * (1 - t)];
}
/** De la câți pixeli o atingere devine tragere: jumătate de casetă la deget, ca o mână care tremură să aleagă piesa, nu să o mute. */
export function pragTras(d, deget) { if (!deget) return 5; const [, a, k] = pePagina(d, 0, 0), [, b] = pePagina(d, 0, -CASETA); return Math.min(24, Math.max(15, Math.min(b - a, k * CASETA) * 0.5)); }
/**
 * Caseta pe care ajunge piesa lăsată cu talpa în (px, py), sau −1 dacă se întoarce. Lângă caseta de plecare câștigă plecarea; cine o lasă puțin peste marginea unei
 * casete permise, pe una nepermisă, o nimerește pe cea permisă.
 */
export function tintaTrasa(d, piese, deLa, px, py, poate, semn = loc) {
  const [x, y] = dinPagina(d, px, py), afara = (c) => { const [a, b] = loc(c); return Math.max(Math.abs(x - a), Math.abs(y - b)) / CASETA - 0.5; };       // în laturi de casetă: 0 = pe margine
  const c = alege(d, piese.filter((q) => q.caseta !== deLa), px, py, { poate, semn }); if (c >= 0 && c !== deLa && poate(c)) return afara(deLa) < 0.12 && casetaLa(x, y, 0.009) === c ? -1 : c;
  if (afara(deLa) < 0.12) return -1; let bun = -1, cat = 0.2; for (let i = 0; i < 64; i++) if (i !== deLa && poate(i) && afara(i) < cat) { cat = afara(i); bun = i; } return bun;
}
/** Cât din semnul de rază `r` pus în (x, y) rămâne la vedere, 0–1. */
export function vizibil(d, acopera, x, y, r) { let n = 0; for (let i = 0; i < 9; i++) { const t = (i * Math.PI) / 4, q = i === 8 ? 0 : r * 0.85, [a, b] = pePagina(d, x + q * Math.cos(t), y + q * Math.sin(t), 0.001); if (!acopera.some((c) => inContur(c, a, b))) n++; } return n / 9; }
/**
 * Unde stă cuiul de alamă pe caseta c: în mijloc dacă se vede, altfel împins spre marginea casetei unde nu îl ascunde vârful piesei din față.
 */
export function locSemn(d, piese, c, r = 0.0056) {
  const [x, y] = loc(c), acopera = []; for (const q of piese) { const [a, b] = loc(q.caseta); if (b < y + 0.01 && b > y - 0.13 && Math.abs(a - x) < 0.07) acopera.push(contur(d, q.fel, a, b)); }
  if (!acopera.length) return [x, y]; let bun = [x, y], nota = -9;
  const m = CASETA / 2 - r - 0.0015;
  for (let i = -4; i <= 4; i++) for (let j = 4; j >= -4; j--) { const a = (i / 4) * m, b = (j / 4) * m, v = vizibil(d, acopera, x + a, y + b, r + 0.001), n = Math.min(v, 1) * 3 - Math.hypot(a, b) / CASETA; if (n > nota + 1e-6) { nota = n; bun = [x + a, y + b]; } }
  return bun;
}
