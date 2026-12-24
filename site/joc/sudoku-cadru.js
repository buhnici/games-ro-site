// ==== Sudoku — geometria imaginii (v1, 24.12.2026) ====
// Pânza se măsoară în milimetri: x spre dreapta, y în sus, originea în mijlocul grilei. Mărimile și camera vin din scena Blender (fabrica/grafica/blender/sudoku_semne.py, sudoku.py).
// Toate fotografiile sunt făcute de aceeași cameră, cu decupaje diferite, deci orice bucată se pune la locul ei în planul imaginii (u, v), pe orice ecran.
export const CAS = 22, JGH = 4.5, TABLA = 216, LATURA = 3 * CAS + JGH, SUS_PANZA = 1.45;
const DIST = 1100, INCL = (13 * Math.PI) / 180, SN = Math.sin(INCL), CS = Math.cos(INCL);
export const CAMERA = { DIST, SN, CS };
export const RES = "/joc/grafica/sudoku/";
export const poz = (i) => -TABLA / 2 + JGH + (i + 0.5) * CAS + Math.floor(i / 3) * JGH;
export const centru = (i) => [poz(i % 9), -poz(Math.floor(i / 9))];
/** Axa celor patru linii de casetă. */
export const jgheab = (k) => -TABLA / 2 + JGH / 2 + k * LATURA;

/* ─── Camera ─── */
export function proiectie(x, y, z = 0) { const dy = y + DIST * SN, dz = z - DIST * CS, d = dy * SN - dz * CS; return [x / d, (dy * CS + dz * SN) / d]; }
/** Mijlocul și lățimea unui cadru, în planul imaginii. */
const fereastra = (cx, cy, lat) => { const [u, v] = proiectie(cx, cy); return { u, v, tw: proiectie(cx + lat / 2, cy)[0] - proiectie(cx - lat / 2, cy)[0] }; };

/* ─── Fotografiile: [stânga, sus, dreapta, jos] în planul imaginii ─── */
const CADRE = { inalt: [0, -45, 227, 1170, 2532], lat: [20, 0, 640, 3840, 1800], mediu: [0, -8.5, 520, 2340, 1800] };
const inUV = (cadru, [x0, y0, x1, y1]) => { const [cx, cy, lat, W, H] = CADRE[cadru], f = fereastra(cx, cy, lat), k = f.tw / W; return [f.u + (x0 - W / 2) * k, f.v - (y0 - H / 2) * k, f.u + (x1 - W / 2) * k, f.v - (y1 - H / 2) * k]; };
export const FUNDAL = Object.fromEntries(Object.entries(CADRE).map(([n, c]) => [n, { uv: inUV(n, [0, 0, c[3], c[4]]), raport: c[3] / c[4] }]));
/** Peticele sunt fotografii ale acelorași locuri, cu nasturii și uneltele pe masă. Fiecare e atât de mare încât umbrele să se stingă înăuntru: unde se termină peticul, masa e deja aceeași ca în fotografia de dedesubt. Numai `nasturi_inalt` și `nasturi_pagina_tel` se opresc cu umbra neterminată, la marginea din dreapta a fotografiei lor, adică la marginea ecranului. */
export const PETICE = {
  nasturi_inalt: inUV("inalt", [34, 1678, 1170, 2176]), nasturi_pagina_tel: inUV("inalt", [35, 1653, 1170, 2119]), nasturi_tableta: inUV("mediu", [686.667, 1401.667, 1794.167, 1800]), nasturi_lat: inUV("lat", [2607, 405, 3511, 1310]),
  ac: inUV("lat", [667, 1005, 1054, 1644]), foarfece: inUV("lat", [2664, 1333, 3502, 1687]), mosor: inUV("lat", [2954, 93, 3840, 401]),
};
/** Nasturii: 0–8 sunt cifrele, 9 e ștersul (foarfeca). Pe telefon și pe tableta în picioare stau câte cinci sub pânză, pe ecranele late 3 × 3 în dreapta ei. */
export const NASTURI = {
  inalt: Array.from({ length: 10 }, (_, i) => [((i % 5) - 2) * 42.5, -151 - 41 * Math.floor(i / 5)]), pagina_tel: Array.from({ length: 10 }, (_, i) => [((i % 5) - 2) * 42.5, -146.2 - 35.4 * Math.floor(i / 5)]),
  lat: [...Array.from({ length: 9 }, (_, i) => [155 + 39 * (i % 3), 66 - 39 * Math.floor(i / 3)]), [194, -51]],
};
NASTURI.tableta = NASTURI.pagina_tel;        // aceleași locuri, dar altă fotografie: pe tabletă masa continuă și în dreapta nasturilor, cu umbra lor cu tot
export const RAZA_NASTURE = 16.4;
/** Lemn gol din fiecare fotografie, [x, y, lățime, înălțime] din ea: cu el se umple masa cât timp fotografia potrivită ecranului e pe drum. */
export const LEMN = { inalt: [0.02, 0.695, 0.96, 0.15], lat: [0.02, 0.3, 0.2, 0.5], mediu: [0.02, 0.3, 0.2, 0.5] };
/** Acul cu ață albastră din fotografia pentru telefon: vârful, urechea și cel mai de sus loc al aței, în planul imaginii. Butoanele din josul ecranului îl ocolesc. */
export const ACUL = [[748, 2172], [652, 2402], [300, 2306]].map(([x, y]) => inUV("inalt", [x, y, x, y]).slice(0, 2));
/** Un punct din planul imaginii → puncte pe ecran. */
export const peEcran = (V, [u, v]) => [((u - V.u) / V.tw) * V.L + V.L / 2, V.H / 2 - ((v - V.v) / V.tw) * V.L];

/* ─── Ce se vede pe un ecran de L × H puncte ─── */
const UNITATE = 1 / DIST, SUS_POZA = FUNDAL.mediu.uv[1] / UNITATE, DR_POZA = FUNDAL.mediu.uv[2] / UNITATE;   // un milimetru de pe masă, pe linia din mijlocul grilei, în planul imaginii; marginile de sus și din dreapta ale fotografiei `mediu`
/** Coloana etichetei și a butoanelor rotunde, în puncte: pe ecranele înguste sunt unele sub altele. */
export const COLOANA = { ingusta: 72, lata: 128 }, RAND_SUS = 97;              // RAND_SUS: în picioare, deasupra pânzei încap două rânduri de butoane de 44
/** Pânza cu franjuri cu tot, în milimetri: [stânga, sus, dreapta, jos]; și marginea din dreapta a nasturilor 3, 6 și 9, cu eticheta lor. */
export const PANZA = [-131.5, 122.5, 127.5, -129], NASTURI_DR = 252.5;
const [P0, P1, P2, P3] = PANZA, MIJLOC_V = (P1 + P3) / 2;
/** Aproape pătrat: un rând de 44 de butoane sus, 12 puncte pe laturi, 8 jos. În lat, cu butoanele pe o coloană de 44 în stânga: 8 puncte de jur împrejur. JOS_PATRAT: cât loc rămâne sub ultimul rând de nasturi în ferestrele scunde de cel puțin 560 de puncte, cât ajunge lemnul din fotografie (7,8 mm), ca sub etichetele lor să fie 8; sub 560, al doilea rând de butoane de sus nu lasă pânza să urce. */
const RAND = 48, JOS_PATRAT = 12, LAT_MIJLOC = (P0 + NASTURI_DR) / 2;
/**
 * Fotografia, nasturii și decupajul. `fel`: "telefon" (în picioare), "tableta" (aproape pătrat, nasturii sub pânză), "patrat" (aproape pătrat, nasturii în dreapta, butoanele într-un rând sus), "coloana" (mai lat, butoanele într-o coloană),
 * "mijloc" (tableta culcată, 4:3), "lat" (nasturii în dreapta), "culcat" (telefon culcat), "ingust" (telefon culcat mic: hotărăște lățimea).
 * Grila, nasturii și locul butoanelor se văd mereu întregi; restul e masa de lemn. Aceleași formule sunt scrise și în CSS, la `.decor` din sudoku.html: masa se vede înaintea oricărui script, la același loc.
 */
export function alege(L, H) {
  L = Math.max(2, L); H = Math.max(2, H); const a = H / L, gata = (fel, fundal, nasturi, u, v, tw) => ({ L, H, fel, fundal, nasturi, unelte: fel === "lat", u, v, tw });
  if (a >= 1.7) {
    const F = FUNDAL.inalt.uv, r = (F[1] - F[3]) / (F[2] - F[0]), plin = F[2] - F[0];
    if (a > r) { const tw = plin * Math.max(r / a, 0.975); return gata("telefon", "inalt", "inalt", 0, F[3] + (tw * a) / 2, tw); }      // mai lung decât fotografia: pierde câțiva milimetri de pânză pe laturi, cât grila să rămână întreagă; ce lipsește sus e lemn răsfrânt
    const d = 1.7139 * L - H, jos = a >= 2 ? Math.max(0, r * L - H) * 0.45 : Math.max(0, 0.0695 * L + Math.max(d, 0.38 * d));      // `jos` = câte puncte din fotografie rămân deasupra ecranului
    return gata("telefon", "inalt", a >= 2 ? "inalt" : "pagina_tel", 0, F[1] - (jos / L) * plin - (plin * a) / 2, plin);
  }
  const asa = (fel, fundal, nasturi, s, u, v = 0) => gata(fel, fundal, nasturi, u * UNITATE, v * UNITATE, (L / s) * UNITATE);       // s = puncte pe milimetru
  if (a >= 0.9) { const s = Math.min(H / 392.66, (0.9902 * H - RAND_SUS) / 316.8); return asa("tableta", "mediu", "tableta", s, 0, (0.5 * H - Math.max(0.0098 * H, L >= 560 && a <= 1 / 0.95 ? Math.min(JOS_PATRAT, 7.7 * s) : 0)) / s - 200.8); }
  if (L < 760 ? a >= 0.7 && H >= 400 : L < 1024 && a >= 0.62) { const s = Math.min((L - 24) / (NASTURI_DR - P0), (H - RAND - 16) / (P1 - P3)); return asa("patrat", "mediu", "lat", s, Math.min(LAT_MIJLOC, DR_POZA - L / 2 / s), Math.min(MIJLOC_V + RAND / 2 / s, SUS_POZA - H / 2 / s)); }
  if (L < 760 && H >= 430) { const s = Math.min((H - 16) / (P1 - P3), (L - 66) / 381); return asa("coloana", "lat", "lat", s, 62 - 25 / s, Math.max(MIJLOC_V, H / 2 / s - 150)); }      // 150 = jumătate din înălțimea fotografiei `lat`
  if (L < 760 || (H < 460 && L <= 2 * H)) { const s = Math.min(H / 233, (L - COLOANA.ingusta) / 363); return asa("ingust", a >= 0.66 ? "mediu" : "lat", "lat", s, 70.5 - COLOANA.ingusta / 2 / s); }
  if (a >= 0.66) return asa("mijloc", "mediu", "lat", L / 440, 38, Math.min(proiectie(0, 12)[1] / UNITATE, SUS_POZA - 220 * a));
  if (H < 460) { const s = H / 233; return asa("culcat", "lat", "lat", s, Math.min(274, 185.6 + (0.17 * L) / s) - L / s / 2); }
  const s = Math.min(0.0006174 * L + 0.0026485 * H, H / 233, (L - COLOANA.lata) / 363); return asa("lat", "lat", "lat", s, 93 - (0.125 * L) / s);
}
/** Cadrele imaginilor Cycles, pentru comparat: mijlocul și lățimea pe masă, în milimetri. */
export const cadruFix = (L, H, cx, cy, lat, { fundal, nasturi, unelte = false }) => ({ L, H, fel: "fix", fundal, nasturi, unelte, ...fereastra(cx, cy, lat) });
/** Milimetri → puncte pe ecran, de sus în jos. */
export function pixel(V, x, y, z = SUS_PANZA) { return peEcran(V, proiectie(x, y, z)); }
/** Dreptunghiul unei căsuțe pe ecran: [stânga, sus, lățime, înălțime]; căsuțele se ating, ca nicio atingere să nu cadă între ele. */
export function dreptunghi(V, i) {
  const m = (k, s) => { const t = k + s; return t < 0 || t > 8 ? poz(k) + s * (CAS / 2 + JGH / 2) : (poz(k) + poz(t)) / 2; }, r = Math.floor(i / 9), c = i % 9;
  const p = [[m(c, -1), -m(r, -1)], [m(c, 1), -m(r, -1)], [m(c, -1), -m(r, 1)], [m(c, 1), -m(r, 1)]].map(([x, y]) => pixel(V, x, y)), X = p.map((q) => q[0]), Y = p.map((q) => q[1]), x0 = (X[0] + X[2]) / 2, y0 = (Y[0] + Y[1]) / 2; return [x0, y0, (X[1] + X[3]) / 2 - x0, (Y[2] + Y[3]) / 2 - y0];
}

/* ─── Plăcuțele din atlase, în milimetri: [foaia, stânga, sus, [margine stânga, dreapta, jos, sus] față de axa piesei] ─── */
export const FOI = { atlas: [208, 208], semne: [120, 97], note: [9, 3] };
const SEMNE = { chenar_o: [[0, 0]], stea: [[95, 0]], chenar_v: [[0, 11]], snur: [[11, 11]], egal: [[44, 11], [70.5, 11]], contur_v: [[97, 11], [103.5, 11]], contur_o: [[59, 38], [59, 43]] };
const MARGINI = { chenar_o: [-36, 37, -4.5, 4.5], chenar_v: [-4, 6, -36, 36], stea: [-5, 7, -5, 5], snur: [-13, 19, -13, 13], egal: [-12, 13.5, -12, 12], hasura: [-10, 11.5, -10, 10], contur_o: [-11.5, 13, -2, 2], contur_v: [-2, 3.5, -11.5, 11.5] };
/** Firul roșu e cel albastru, recolorat după luminozitate: [înmulțitor, putere, adaos] pentru fiecare culoare, potrivite pe cifrele roșii din aceeași randare. Așa are și el trei variante. */
export const ROSU = [[1.4291, 0.4, -0.2009], [1.2458, 1.48, -0.0039], [1.5404, 2, -0.0022]];
/** Laturile rândurilor și coloanelor încheiate sunt aceleași împunsături ca ale conturului, cu fir verde. */
const FRATI = { verde_o: "contur_o", verde_v: "contur_v" };
export const NOTA = 6;                                   // o însemnare e o plăcuță de 6 × 6 mm
export function tigla(fel, v = 0, k = 0) {
  if (fel === "nota") return ["note", v - 1, k, [-NOTA / 2, NOTA / 2, -NOTA / 2, NOTA / 2], 1 / NOTA];
  if (FRATI[fel]) { const [a, x, y, m] = tigla(FRATI[fel], 0, k); return [a, x, y, m, 1, fel === "verde_o" ? [1, 1.5] : [1.5, 1]]; }      // puțin mai gros decât conturul maro
  const i = { date: v - 1 + 9 * k, jucator: 27 + v - 1 + 9 * k, gresit: 27 + v - 1 + 9 * k }[fel]; if (i !== undefined) return ["atlas", (i % 8) * 26, Math.floor(i / 8) * 26, [-13, 13, -13.75, 12.25], 1];   // în atlas cifra stă cu 0,75 mm mai sus în plăcuță
  if (fel === "hasura") return ["semne", 11 + ((v - 1) % 5) * 21.7, 56 + Math.floor((v - 1) / 5) * 20.2, MARGINI.hasura, 1]; return ["semne", ...SEMNE[fel][k], MARGINI[fel], 1];
}

/* ─── Vopseaua: rândul, coloana și caseta căsuței alese ─── */
export const VOPSEA = [0.88535, 0.74872, 0.55999], PASUL_FIRULUI = [0.74, 0.77];
const octeti = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
/** Cât urcă vopseaua pe fiecare fir, dincolo de linia trasă: 2 × 512 valori, din 1,4 mm. Aceleași ca în imaginea Cycles. */
export const MERS = octeti("yYZOINqnXjwvc35ldn5FXIp7jIxPb8lDMiRjf5jGiYomZB6LjDM+vYWsVm5tU0lCkaBmvczpV5lsJLDTLZR8SD2kxDs5WZOxRb1ZmFF0ml1CeKFhVng4YndXtoqPHSdsgW2LPyhenECSNc9uiFhsNChejDte55mauJ2UkVRsx1Kvun1GkS91fY985Zo6vyPbQpxrbURa1oArdbRPRzuAhnE5TFcfS2pqhE2Amr6klH04UDo/ppdOazoyKVdYq45FmzeRIlyqLyo3STOUvNC5jW+OLotgjEMmSsMnc6c6gmeGxHhXbCVAZaR0YnVXSYpuX1zZJ0hLMMFVM09sU2uAiJW4X7iaUVs6sIlUuoBIgIdEQJ69lXSPNG+mRo87MrhMNpE7SC/oh4ZQaqJQW4GMNlJPi1qUHt5ptUG2SSyOdUxYumKBYnnYWaIvgChfs71leDY1cG5Bs657bao/m1KhOWS4iM5Jfjhaho9+YuFoeI1HqXaNWVhtXyLAOlJ6UmBObVyXjpehX5RfnW5PdH1UQ1Kuc00vV6BzTKdUSiJnQzopirhzioAm2kKzPJQ0iS6EWG5ukoZgT3tQdTuicouxf7GGnU5PIngoe8OsznQxd4ySMD8fRnqKOYYiKK5LUjA4SoFBp3R3iYBCiqA7HkyvXHayNqYxnkhmgrhdylE1nGNLoUfKNKfUjHKYWX2+NExldqyaVktuK2c4kmqXRVBDYFCxOWxSapxtajZuMJ5TKZSxSqeIKXuETYhEiHCyQVhWYDm3LB1ZUC00L3R3gFhsa5KiU35udISwOrhjXXBIKda6Qjy5hYSeJZk605c9oqWLPTs/H1qlPzRa6VlbUpc8nVaFclBOljsxWT2QQ1c0KYtUMq8ju3KJLnuvumFArDctd+ZOjOYzYJlIdSlrZmlMR55Ql8hAV4Mrn90zUVOlP4+5bXd3fj9BlWGAnp4wijJdgzWaS2ZRLJMzN5mIsoWyLowkLIVuMDJjsTxzU42gUkB+bXxCc3dYRFmIlKdYXEt8Pl9ZomQqW0zCVWxOJ4FKJYFDLUhSXGE9oMFYYoJCI5UgZUogZU5Ks1eUL2hQdYkgo76UMV1sONPHO3+hIiptWm9YoVJAaIdssSw6NnpYPkiRkY1uJEV/gpdubOQsulye5i22im9idFYzdzltYY4xg1ONTnuHW3dlUt9QhlBbKyN4mYFcNFKddCCrLoRfcC1nrzdm5klLrSSMeDygVUBXukOeL02bvHdqZa3HnlF4V1mDhDiPfimAPEEzWUJzrIbZtKmHTpaqdIJsrp/KyoxTNkMruVLBSEl1O1nNkXdrWYzBLos1t6SNt1ZFXJmcPtpAhS5/bNWulYghWkdZJ0xdLQ==");
/** Marginile unui grup de căsuțe; la marginea casetei vopseaua ajunge până în axa lănțișorului. */
const grup = (r0, c0, r1, c1) => { const e = CAS / 2, j = JGH / 2; return [poz(c0) - e - (c0 % 3 ? 0 : j), poz(c1) + e + (c1 % 3 === 2 ? j : 0), -poz(r1) - e - (r1 % 3 === 2 ? j : 0), -poz(r0) + e + (r0 % 3 ? 0 : j)]; };
export function zoneVopsite(i) { const r = Math.floor(i / 9), c = i % 9, a = r - (r % 3), b = c - (c % 3); return [grup(r, 0, r, 8), grup(0, c, 8, c), grup(a, b, a + 2, b + 2)]; }

/* ─── Ce se vede pe pânză ─── */
// abaterea mică a fiecărei cifre de la mijlocul căsuței (mm, mm, radiani), aceeași ca în imaginea aprobată
const LOC = octeti("hXN1Pa2fd5OIcZh3d2yNfY5vg2qXhYiLZJS5U1VXl4OelIWIe5ZhdIaya2Vxm3qkTZycWYShgpnBiHlrknt7fZBjVkOhgqaAbIx+Xmqxiop4bZZ9a31nhZxpp2+EaXqBdG5taVl5i5eSxIhzs2abZolKmXxlrpOBbH97lJRucXNbcH6TpGyPdLR/jmlqhnaKVZFnr3meWotoc4F3h5OSfl5qe0uVeXqakoZkiYlonY1Kg2CflmRog3qqlHmQSIiYe26QtoVhqFGOcJdppIhRSnikg4J6lImIZZ6lXLqUc1CSj3FPn3FzzrWac5BBg21dVI2C"), abatere = (i) => [(LOC[i * 3] - 128) * 0.008, (LOC[i * 3 + 1] - 128) * 0.008, (LOC[i * 3 + 2] - 128) * 0.0008];
/** Nuanța firului, puțin alta de la o căsuță la alta. */
const nuanta = (i) => 1 + (((i * 73 + 29) % 17) / 16 - 0.5) * 0.09;
export const STRATURI = ["contur", "verde", "semn", "nota", "cifra", "snur"];
/**
 * Toate piesele de pe pânză pentru o stare: { val, date (cifre 0–9 pe căsuță), note, conflicte (Set), aleasa (−1 = niciuna), inchise (Set de zone 0–26) }.
 * Fiecare are o cheie care nu se schimbă cât timp piesa rămâne la locul ei; după chei știe scena ce se coase și ce se descoase.
 */
export function asezari({ val, date, note, conflicte, aleasa = -1, inchise = new Set(), egale }) {
  const out = [], pune = (cheie, strat, fel, v, k, x, y, rot = 0, i = -1) => out.push({ cheie, strat, fel, v, k, x, y, rot, i, ton: strat === 4 ? nuanta(i) : 1 }), h = CAS / 2 - 0.45, ar = (i) => Math.floor(i / 9), ac = (i) => i % 9;
  const verzi = laturiVerzi(inchise);
  if (aleasa >= 0) {
    const R = ar(aleasa), C = ac(aleasa), in_ = (r, c) => r >= 0 && r < 9 && c >= 0 && c < 9 && (r === R || c === C || (Math.floor(r / 3) === Math.floor(R / 3) && Math.floor(c / 3) === Math.floor(C / 3)));
    for (let i = 0; i < 81; i++) { const r = ar(i), c = ac(i); if (!in_(r, c)) continue; const [x, y] = centru(i), k = (r + c) % 2; for (const [fel, dr, dc, dx, dy] of [["contur_o", -1, 0, 0, h], ["contur_o", 1, 0, 0, -h], ["contur_v", 0, -1, -h, 0], ["contur_v", 0, 1, h, 0]]) if (!in_(r + dr, c + dc) && !verzi.has(cheieLatura(r, c, dr, dc))) pune(`z${i}${dr}${dc}`, 0, fel, 0, k, x + dx, y + dy, 0, i); }
  }
  for (const [cheie, l] of verzi) pune(cheie, 1, l.fel, 0, l.k, l.x, l.y);
  const ales = aleasa >= 0 ? val[aleasa] : 0;
  for (let i = 0; i < 81; i++) {
    const v = val[i], [x, y] = centru(i), [dx, dy, rot] = abatere(i), r = ar(i), c = ac(i);
    if (!v) { if (note?.[i]) for (let n = 1; n < 10; n++) if (note[i] & (1 << (n - 1))) pune(`n${i}:${n}`, 3, "nota", n, (i + n) % 3, x + (((n - 1) % 3) - 1) * (i === aleasa ? 5.6 : 6.1) + dx * 0.8 + (i === aleasa ? 0.45 : 0), y + (1 - Math.floor((n - 1) / 3)) * (i === aleasa ? 5.6 : 5.9) - 0.1 + dy * 0.8, rot * 2 + abatere((i * 7 + n * 11) % 81)[2] * 2.2, i); continue; }   // în căsuța aleasă se strâng puțin, ca să nu atingă șnurul
    const bate = conflicte.has(i), fel = date[i] ? "date" : bate ? "gresit" : "jucator";
    pune(`c${i}:${v}`, 4, fel, v, (Math.floor(r / 3) + Math.floor(c / 3)) % 3, x + dx, y + 0.75 + dy, rot, i);   // casetele lipite pe o latură nu primesc niciodată aceeași variantă
    if (bate) pune(`h${i}:${v}`, 2, "hasura", v, 0, x + dx * 0.5 + rot * 14, y + dy * 0.5 - rot * 9, rot * 1.6, i); if (egale ? egale.has(i) : v === ales && i !== aleasa && !bate) pune(`e${i}`, 2, "egal", 0, (r + c) % 2, x, y + 0.15, 0, i);
  }
  if (aleasa >= 0) pune(`s${aleasa}`, 5, "snur", 0, 0, ...centru(aleasa), 0, aleasa);
  return out;
}

/* ─── Chenarele verzi ─── */
// Pe liniile dintre casete se coase chenarul bogat, cu romburi, când o casetă de lângă ele e încheiată; pe liniile subțiri, împunsături verzi, pentru rânduri și coloane. O latură comună se coase o singură dată.
const cheieLatura = (r, c, dr, dc) => (dr ? `vo${r + (dr > 0)}:${c}` : `vv${c + (dc > 0)}:${r}`);
export function laturiVerzi(inchise) {
  const m = new Map(), linie = (k) => (k % 3 === 0 ? jgheab(k / 3) : (poz(k) + poz(k - 1)) / 2);
  for (let b = 0; b < 9; b++) if (inchise.has(18 + b)) {
    const a = Math.floor(b / 3), c = b % 3;
    for (const k of [a, a + 1]) m.set(`Co${k}:${c}`, { fel: "chenar_o", k: 0, x: (jgheab(c) + jgheab(c + 1)) / 2, y: -jgheab(k) }); for (const k of [c, c + 1]) m.set(`Cv${k}:${a}`, { fel: "chenar_v", k: 0, x: jgheab(k), y: -(jgheab(a) + jgheab(a + 1)) / 2 });
    for (const k of [a, a + 1]) for (const q of [c, c + 1]) m.set(`S${k}:${q}`, { fel: "stea", k: 0, x: jgheab(q), y: -jgheab(k) });
  }
  const oriz = (l, c, spre) => { if (l % 3 === 0 && m.has(`Co${l / 3}:${Math.floor(c / 3)}`)) return; m.set(`vo${l}:${c}`, { fel: "verde_o", k: (l + c) % 2, x: poz(c), y: -linie(l) - (l % 3 === 0 ? spre * 2.1 : 0) }); };
  const vert = (l, r, spre) => { if (l % 3 === 0 && m.has(`Cv${l / 3}:${Math.floor(r / 3)}`)) return; m.set(`vv${l}:${r}`, { fel: "verde_v", k: (l + r) % 2, x: linie(l) + (l % 3 === 0 ? spre * 2.1 : 0), y: -poz(r) }); };
  for (let z = 0; z < 9; z++) { if (inchise.has(z)) { for (let c = 0; c < 9; c++) { oriz(z, c, 1); oriz(z + 1, c, -1); } vert(0, z, 1); vert(9, z, -1); } if (inchise.has(9 + z)) { for (let r = 0; r < 9; r++) { vert(z, r, 1); vert(z + 1, r, -1); } oriz(0, z, 1); oriz(9, z, -1); } }
  return m;
}
