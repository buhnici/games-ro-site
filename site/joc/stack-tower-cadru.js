// ==== Stack Tower — încadrarea și urcarea (v1, 24.12.2026) ====
// Fără DOM: din mărimea scenei iese cadrul, din nivel iese unde e fiecare strat. Le folosesc la fel scena 3D, varianta plană și testul Node.
// Metri: x spre dreapta (0 = mijlocul turnului), z în sus (0 = butucul), la planul feței turnului. O unitate din reguli = 1 cm.

/** Seturile de straturi: câți metri la planul feței acoperă în lățime. Niciun cadru nu trece de ei, deci decorul nu se repetă și nu lasă margini goale. */
export const SETURI = { telefon: 3.9, calculator: 14 };
/** Fiecare strat: de la ce înălțime la ce înălțime. */
export const STRATURI = { curte: [-1, 3.5], livada: [0.9, 5.5], dealuri: [2.5, 6.1], plafon: [4.9, 10.2], nori: [-1.35, 4.5], fuior: [-1.2, 2.6], cer: [-1.2, 9.6], "cer-nori": [-1.2, 9.6], umbra: [-1, 3.5] };
/** Aparatul: paralel cu fața turnului, puțin la dreapta, ca să se vadă capetele din dreapta. Urcă odată cu turnul. */
export const APARAT = { x: 1.5, fata: 11, z: 5.2 };
export const NIVEL = 0.3, INALT = 0.298, ADANC = 0.8, GOL = 0.05;   // GOL = cât plutește bucata din cârlig deasupra turnului
/** Cât loc cer sus uneltele: bucata, cârligul și scripetele. */
export const UNELTE = 0.835;
/** Iarba e cu o palmă mai jos decât butucul: turnul stă pe trei pietre. */
export const PAMANT = -0.085;
/** Până unde ajunge cerul. */
export const CER_SUS = 9.55;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const treapta = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Interpolare pe un tabel [x, y, y2...] crescător, ținută la capete. */
const pe = (tabel, x, k = 1) => { if (x <= tabel[0][0]) return tabel[0][k]; for (let i = 1; i < tabel.length; i++) if (x <= tabel[i][0]) return lerp(tabel[i - 1][k], tabel[i][k], (x - tabel[i - 1][0]) / (tabel[i][0] - tabel[i - 1][0])); return tabel.at(-1)[k]; };

/** xM = metrii regulilor: 180 e mijlocul lumii vechi. */
export const xM = (x) => (x - 180) / 100;

/** De la ce nivel urcă aparatul: până acolo încap sub butoane și turnul, și uneltele. */
const nivelUrcare = (set, inalt, susM, placi, m) => clamp(Math.floor((susM - Math.max((set === "telefon" ? 0.255 : 0.188) * inalt, (placi + 6) * m) - UNELTE) / NIVEL + 0.02), 2, 13);
/** Cât coboară livada și dealurile când cadrul e scund, ca linia zării să rămână în el. */
const coborari = (set, susM) => ({ dd: pe([[3.75, -1.85], [4.56, -1.05], [5.415, -0.25], [5.99, 0]], susM), dl: set === "telefon" ? 0 : pe([[3.75, -0.85], [4.56, -0.45], [5.99, 0]], susM) });

/**
 * Cadrul pentru o scenă de l × h pixeli. Al treilea argument = pixeli luați de altceva pe margini (panoul de la final): turnul se așază în ce rămâne.
 * Întoarce setul de straturi, metrii pe pixel `m`, marginile la planul feței, nivelul `n0` de la care urcă aparatul și cât coboară livada (`dl`) și dealurile (`dd`).
 */
export function incadrare(l, h, { stanga = 0, dreapta = 0, sus = 0, jos = 0, placi = 60 } = {}) {
  l = Math.max(2, l); h = Math.max(2, h); const set = l / h <= 0.8 ? "telefon" : "calculator", plin = SETURI[set], L = Math.max(60, l - stanga - dreapta), H = Math.max(60, h - sus - jos), r = L / H;
  let lat = set === "telefon" ? (Math.min(l, h) >= 600 ? 3.86 : 3.6) : Math.max(4.1, pe([[300, 4.2], [378, 4.3], [576, 5.227], [800, 6.625], [1080, 6.9]], H) * r);
  if (set === "telefon" && lat / r < 4.1) lat = Math.min(3.86, 4.1 * r);
  let m = lat / L; m = Math.min(m, (plin - 0.04) / l); lat = m * L; const inalt = m * H;
  const josM = set === "telefon" ? pe([[4.1, -0.6], [5.2, -0.68], [6.17, -0.755], [7.79, -0.895]], inalt) : pe([[4.2, -0.54], [4.3, -0.55], [5.227, -0.663], [6.625, -0.632]], inalt), susM = josM + inalt;
  const n0 = nivelUrcare(set, inalt, susM, placi, m), { dl, dd } = coborari(set, susM);
  // marginile scenei întregi, cu tot cu ce e sub panou; niciodată mai late decât straturile
  const plus = plin / 2 - 0.02, xs = clamp(-lat / 2 - stanga * m, -plus, plus - l * m);
  return { set, l, h, m, n0, dl, dd, stanga: xs, dreapta: xs + l * m, jos: josM - jos * m, sus: susM + sus * m, mij: josM + inalt / 2 + 0.16 * inalt, lat: l * m, inalt: h * m };
}

/* ─── Sfârșitul ─── */
/** De la ce nivel în jos se vede livada întreagă, fără nori: abia de acolo se îndepărtează aparatul. */
export const LIVADA = 14;
/**
 * Cadrul în care se oprește aparatul la sfârșit: turnul întreg, de la iarbă până la puțin cer deasupra lui, în locul lăsat liber de panou.
 * `jos` sau `dreapta` = pixelii panoului; `nivele` = câte grinzi are turnul; `larg` = pe un telefon au sosit și straturile late.
 * `incape` e fals când turnul e mai înalt decât tot decorul: atunci se văd cât mai multe nivele, iar restul s-a văzut la coborâre.
 */
export function incadrareFinal(l, h, { jos = 0, dreapta = 0, placi = 60 }, nivele, larg = false) {
  const P = incadrare(l, h, { jos, dreapta, placi }), H = Math.max(60, h - jos), josP = Math.max(-0.95, P.jos + jos * P.m), plin = larg ? SETURI.calculator : SETURI[P.set], plus = plin / 2 - 0.02, cer = Math.max(14, 0.05 * H), T = nivele * NIVEL, josLa = (m) => Math.max(-0.95, (josP * m) / P.m);
  // cât de departe se poate duce: straturile au o lățime și o înălțime, iar turnul rămâne în stânga panoului de pe lat
  const plafon = Math.max(P.m, Math.min((plin - 0.04) / l, (CER_SUS + 0.95) / H, dreapta ? (plus - 1.2) / (dreapta + 8) : Infinity));
  let m = P.m; for (let i = 0; i < 6; i++) m = Math.max(P.m, (T - josLa(m)) / (H - cer)); const incape = m <= plafon + 1e-9; m = Math.min(m, plafon); const josL = josLa(m), susM = josL + H * m;
  return { l, h, jos, dreapta, plin, larg: !!larg, incape, panou: { m: P.m, josL: josP, cx: -P.stanga / P.m, n0: P.n0, dl: P.dl, dd: P.dd }, m, josL, cx: clamp(-P.stanga / P.m, l - plus / m, plus / m), n0: (susM - cer * m) / NIVEL, ...coborari(P.set, susM) };
}
/** Pe telefon: se apropie turnul de cât încape la sfârșit în straturile înguste? Atunci merită aduse și cele late. */
export const cereLarg = (l, h, nivele) => nivele > 3 && !incadrareFinal(l, h, { jos: 176 }, nivele + 3).incape;
/**
 * Cadrul dintr-o clipă a sfârșitului. `q` = cât din panou se vede (0…1), `z` = cât s-a îndepărtat aparatul (0…1). Scena coboară sub iarbă numai cât acoperă panoul în clipa asta:
 * de aceea între iarbă și panou nu poate apărea o bandă goală, oricât de încet ar merge pagina.
 */
export function cadruSpreFinal(a, F, q, z) {
  const A = { m: a.m, josL: a.jos, cx: -a.stanga / a.m, n0: a.n0, dl: a.dl, dd: a.dd }, k = (n) => lerp(lerp(A[n], F.panou[n], q), F[n], z), { l, h } = a, larg = F.larg && z > 0, p = (larg ? F.plin : SETURI[a.set]) / 2 - 0.02, m = Math.min(k("m"), (2 * p) / l), josL = k("josL"), ip = F.jos * q, xs = clamp(-k("cx") * m, -p, p - l * m), jos = josL - ip * m;
  return { ...a, m, n0: k("n0"), dl: k("dl"), dd: k("dd"), stanga: xs, dreapta: xs + l * m, jos, sus: jos + h * m, mij: josL + 0.66 * (h - ip) * m, lat: l * m, inalt: h * m, larg };
}
/** La pornire, cu pagina nederulată, josul scenei poate fi sub marginea ferestrei: cadrul se ridică cu `r` metri, cât să se vadă butucul întreg, dar niciodată sub marginea curții. */
export const ridicaCadrul = (a, r) => { const d = Math.min(r, Math.max(0, a.jos + 0.985)); return d > 0 ? { ...a, jos: a.jos - d, sus: a.sus - d } : a; };
/** Cadrul de acum, același pentru scena 3D și pentru varianta plană. `loc` = ce spune pagina (`placi` și, la sfârșit, `final`: cadrul de oprire); `f` = unde a ajuns sfârșitul; `r` = cât e ridicat la pornire. */
export function cadruAcum(l, h, loc, f, r = 0) { const a = ridicaCadrul(incadrare(l, h, { placi: loc.placi }), r), F = loc.final; return f && F && F.l === l && F.h === h && (f.q || f.z) ? cadruSpreFinal(a, F, f.q, f.z) : a; }
/** Pixelii unui punct (x, z) de pe fața turnului; `s` = cât a urcat aparatul. */
export const pePixeli = (C, x, z, s = 0) => [(x - C.stanga) / C.m, (C.sus + s - z) / C.m];

/**
 * Unde e fiecare strat și ce e pe scenă când aparatul e la nivelul `n` (poate fi și fracție). Formula e urca() din fabrica/grafica/blender/stack-tower_fasie.py, neschimbată:
 * testul Node o compară cu originalul. Un strat: [cât urcă, de câte ori se mărește, cât se vede].
 */
export function urca(n, { n0, dl = 0, dd = 0, mij = 4.25 }) {
  const s = 0.3 * Math.max(0, n - n0), zare = 5.2 + dd + (mij - 5.2 - dd) * treapta(15, 25, n), k = 1.05 * (1 - treapta(14.5, 24.5, n)) + 0.38, cat = 0.12 + 0.88 * treapta(24.2, 28, n);
  return {
    s, curte: [-s, 1, 1], livada: [dl - 0.72 * s - 4.6 * treapta(15, 23.5, n), 1, 1], dealuri: [dd - 0.45 * s - 4.9 * treapta(15, 22.5, n), 1, 1 - treapta(23, 24.5, n)],
    scame: treapta(17.5, 21, n) * (1 - treapta(25, 27, n)), cer: [zare - 5.2, 1, 1 - treapta(23, 25, n)], cerNori: [1.2 * (1 - treapta(24, 28, n)) - 0.035 * Math.max(0, n - 28), 1, 1],
    plafon: [zare, k, treapta(14, 17.5, n) * (1 - treapta(22, 23.6, n))], nori: [3.05 + 0.5 * (1 - cat), cat, treapta(25, 26.2, n)], val: 0.95 * treapta(20.5, 23.8, n) * (1 - treapta(25, 27.7, n)),
    fuior: [-3 * (1 - treapta(18.5, 25, n)), 1, treapta(18, 21, n)], noapte: 0.62 * treapta(28, 37, n), sus: treapta(15, 28, n),
  };
}
export const CEATA = [0.7, 0.665, 0.725], NOAPTE = [0.86, 0.78, 0.55], NOAPTE_FUIOR = [0.7, 0.62, 0.42], UMBRA = [0.6, 0.56, 0.47], PLIN_DE_NOR = [0.485, 0.47, 0.535];
