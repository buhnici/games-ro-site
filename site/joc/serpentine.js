// ==== Serpentine — traseul și relieful (v2, 22.12.2026) ====
// Fără DOM și fără three.js: totul se testează în Node. Fizica: ./serpentine-fizica.js; nivelurile: ./serpentine-niveluri.js
// (games/teste/serpentine.test.mjs). Convenții: y în sus, coborârea merge spre −z;
// d = abaterea laterală față de axul drumului (pozitiv = dreapta); k = curbura (pozitiv = la dreapta).

export const DS = 2;                 // pasul de eșantionare al axului, în metri
export const SEMI_DRUM = 4.6;        // jumătate din lățimea asfaltului
export const L_PARAPET = 4.84;       // fața dinspre drum a parapetului
export const L_MAL = 5.9;            // de aici începe malul, pe partea dinspre munte
export const PAS = 1 / 120;          // pasul simulării: același în pagină și în teste

export function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const treapta = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function hash(ix, iz) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Zgomot neted în [-1, 1]. */
export function zgomot(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, z, n = 4) {
  let s = 0, a = 0.5;
  for (let i = 0; i < n; i++) { s += a * zgomot(x, z); x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= 0.5; }
  return s;
}
/** Creste ascuțite în [0, 1]. */
export function creste(x, z, n = 4) {
  let s = 0, a = 0.55;
  for (let i = 0; i < n; i++) { const r = 1 - Math.abs(zgomot(x, z)); s += a * r * r; x = x * 2.1 + 5.3; z = z * 2.1 + 11.9; a *= 0.45; }
  return s;
}

/** Forma implicită a drumului; fiecare nivel schimbă ce are el deosebit. */
export const FORMA = { leguri: 12, unghi: [1.27, 1.35], raza: [17.5, 21], lat: [62, 110], lungMin: 70, unduire: [0.10, 0.22], panta: 0.12, pantaAc: 0.075, mu: 1, umed: false, mix: { bujori: 30, oi: 16, bolovan: 16, masina: 24, urs: 8 }, rar: 1, pete: 0, copertine: 0 };

/** Axul drumului: serpentine care coboară versantul, aceleași pentru toți la același seed și aceeași formă. */
export function creeazaTraseu(seed, forma = {}) {
  const F = { ...FORMA, ...forma, mix: forma.mix || FORMA.mix };
  const r = mulberry32(seed);
  const ks = [], pante = [];
  const adauga = (lung, k, panta) => { const n = Math.max(1, Math.round(lung / DS)); for (let i = 0; i < n; i++) { ks.push(typeof k === "function" ? k((i + 0.5) / n, n * DS) : k); pante.push(panta); } };
  const ace = [];
  let x = 0, h = 0, dir = r() < 0.5 ? -1 : 1;
  const viraj = (nou, raza, panta) => { const dh = nou - h; const n = Math.max(1, Math.round((Math.abs(dh) * raza) / DS)); raza = (n * DS) / Math.abs(dh); adauga(n * DS, Math.sign(dh) / raza, panta); x += raza * (Math.cos(h) - Math.cos(nou)) * Math.sign(dh); h = nou; };
  adauga(56, 0, 0.0);
  const LEGURI = F.leguri, intre = ([a, b]) => a + r() * (b - a);
  for (let i = 0; i < LEGURI; i++) {
    const unghi = dir * intre(F.unghi);
    const raza = i === 0 ? Math.max(34, F.raza[0]) : intre(F.raza);
    const s0 = ks.length * DS;
    viraj(unghi, raza, F.pantaAc);
    if (i > 0) ace.push({ de: s0, pana: ks.length * DS, semn: dir });
    const tinta = dir * intre(F.lat);
    const lung = Math.max(F.lungMin, (tinta - x) / Math.sin(unghi));
    const unde = lung > 130 && r() < 0.6 ? 2 : 1, w = intre(F.unduire) * (r() < 0.5 ? -1 : 1);
    adauga(lung, (t, L) => (w * 2 * Math.PI * unde * Math.cos(2 * Math.PI * unde * t)) / L, F.panta);
    x += Math.max(1, Math.round(lung / DS)) * DS * Math.sin(unghi);
    dir = -dir;
  }
  viraj(0, Math.max(30, F.raza[0]), 0.06);
  adauga(90, 0, 0.02);
  const finis = ks.length * DS;
  adauga(110, 0, 0.0);
  // netezire: intrările în viraj sunt progresive, nu în treaptă
  const neted = (v, raza) => v.map((_, i) => { let s = 0; for (let j = -raza; j <= raza; j++) s += v[clamp(i + j, 0, v.length - 1)]; return s / (2 * raza + 1); });
  const K = neted(neted(ks, 3), 2), G = neted(neted(pante, 8), 6);
  const n = K.length + 1;
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), H = new Float32Array(n), C = new Float32Array(n);
  let px = 0, py = 0, pz = 0, ph = 0;
  for (let i = 0; i < n; i++) {
    X[i] = px; Y[i] = py; Z[i] = pz; H[i] = ph; C[i] = K[Math.min(i, n - 2)];
    if (i === n - 1) break;
    const m = ph + K[i] * DS / 2;
    px += Math.sin(m) * DS; pz -= Math.cos(m) * DS; py -= G[i] * DS; ph += K[i] * DS;
  }
  const lungime = (n - 1) * DS;
  const T = { seed, F, n, X, Y, Z, H, C, ace, lungime, finis, start: 24 };
  T.punct = (s, o = {}) => {
    const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f), t = f - i;
    o.x = lerp(X[i], X[i + 1], t); o.y = lerp(Y[i], Y[i + 1], t); o.z = lerp(Z[i], Z[i + 1], t);
    o.h = lerp(H[i], H[i + 1], t); o.k = lerp(C[i], C[i + 1], t); o.panta = (Y[i + 1] - Y[i]) / DS;
    return o;
  };
  /** Punctul din lume pentru (s, d). */
  T.lume = (s, d, o = {}) => { T.punct(s, o); o.x += Math.cos(o.h) * d; o.z += Math.sin(o.h) * d; return o; };
  // parapetul stă pe partea dinspre vale; pe cealaltă e malul
  const p0 = new Float32Array(n), LS = new Float32Array(n), LD = new Float32Array(n);
  for (let i = 0; i < n; i++) { p0[i] = Math.abs(C[i]) > 0.02 ? -Math.sign(C[i]) : -Math.sign(Math.sin(H[i])) || 1; }
  for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = -4; j <= 4; j++) { const q = p0[clamp(i + j, 0, n - 1)]; a += q < 0 ? L_PARAPET : L_MAL; b += q > 0 ? L_PARAPET : L_MAL; } LS[i] = p0[i] < 0 ? L_PARAPET : a / 9; LD[i] = p0[i] > 0 ? L_PARAPET : b / 9; }
  T.parapet = (s) => p0[clamp(Math.round(s / DS), 0, n - 1)];
  T.limita = (s, semn) => { const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f), A = semn < 0 ? LS : LD; return lerp(A[i], A[i + 1], f - i); };
  T.obiecte = obiecte(T, r, F);
  T.pete = pete(T, r, F);
  T.copertine = copertine(T, r, F);
  // viteza cu care un șofer atent poate trece prin fiecare punct, calculată de la vale spre munte
  const g = 9.81, V = new Float32Array(n); let vv = 45;
  for (let i = n - 1; i >= 0; i--) {
    const mu = T.aderenta(i * DS, 0, 12).mu, vMax = Math.sqrt((mu * g * 0.80) / Math.max(0.0016, Math.abs(C[i])));
    const dec = Math.max(1.2, mu * g * 0.52 + (i < n - 1 ? ((Y[i + 1] - Y[i]) / DS) * g : 0));
    vv = Math.min(vMax, Math.sqrt(vv * vv + 2 * dec * DS)); V[i] = vv;
  }
  T.vSigura = (s) => { const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f); return lerp(V[i], V[i + 1], f - i); };
  return T;
}

/** Aderența sub o roată: vremea dă valoarea de bază, petele și marginea drumului o schimbă. */
function aderenta(T) {
  const o = { mu: 1, tip: "asfalt", rez: 0 };
  return (s, d, v) => {
    const F = T.F; o.mu = F.mu; o.tip = "asfalt"; o.rez = 0;
    let acoperit = false; for (const c of T.copertine) if (s > c.de && s < c.pana) { acoperit = true; o.mu = Math.max(F.mu, 0.92); break; }
    if (Math.abs(d) > SEMI_DRUM) { o.mu = Math.min(F.mu, 1) * 0.62; o.tip = "margine"; o.rez = 0.05; return o; }
    if (acoperit) return o;
    for (const p of T.pete) {
      if (s < p.s - p.l || s > p.s + p.l) continue;
      const a = (s - p.s) / p.l, b = (d - p.d) / p.w; if (a * a + b * b > 1) continue;
      o.tip = p.tip; o.mu = p.tip === "gheata" ? 0.16 : p.tip === "frunze" ? F.mu * 0.55 : p.tip === "pietris" ? 0.55 : v > 19 ? 0.28 : 0.6; // balta: peste ~70 km/h pneul plutește
      if (p.tip === "apa") o.rez = 0.03; break;
    }
    return o;
  };
}

/** Pete pe asfalt: bălți, gheață, frunze ude, pietriș. Elipse în coordonatele drumului. */
function pete(T, r, F) {
  const l = []; T.pete = l; T.copertine = []; T.aderenta = aderenta(T); if (!F.pete) return l;
  for (let s = 150; s < T.finis - 60; s += (34 + r() * 60) / F.pete) {
    const tip = F.petePe[Math.floor(r() * F.petePe.length)], k = Math.abs(T.punct(s).k), w = 1.1 + r() * (tip === "gheata" ? 0.9 : 1.6);
    if (tip === "gheata" && k > 0.03 && r() < 0.6) continue;             // nu punem gheață în mijlocul fiecărui ac
    l.push({ tip, s, d: (r() * 2 - 1) * (SEMI_DRUM - w * 0.8), l: 3 + r() * 6, w, seed: r() * 9 });
  }
  return l;
}
/** Copertine de beton peste șosea, pe porțiunile drepte: sub ele asfaltul e uscat. */
function copertine(T, r, F) {
  const l = T.copertine; let pus = 0;
  for (let s = 220; s < T.finis - 160 && pus < F.copertine; s += 12) {
    let drept = true; for (let q = -8; q <= 62; q += 5) if (Math.abs(T.punct(s + q).k) > 0.012) { drept = false; break; }
    if (drept && r() < 0.4) { l.push({ de: s, pana: s + 54 }); pus++; s += 320; }
  }
  return l;
}

/** Ce întâlnești pe drum. Tot ce se mișcă își are starea în J (serpentine-fizica.js), nu aici. */
function obiecte(T, r, F) {
  const lista = [], chei = Object.keys(F.mix), suma = chei.reduce((a, c) => a + F.mix[c], 0);
  const alege = () => { let p = r() * suma; for (const c of chei) if ((p -= F.mix[c]) < 0) return c; return "bujori"; };
  let s = 130, ultim = "";
  while (s < T.finis - 100) {
    const k = T.punct(s + 8).k;
    if (Math.abs(k) > 0.022) {                                     // în ac: doar bujori, pe interior
      for (let i = 0; i < 4; i++) lista.push({ tip: "bujor", s: s + i * 7, d: Math.sign(k) * (1.5 + 0.5 * Math.sin((i / 3) * Math.PI)) });
      s += 58; continue;
    }
    const liber = (n) => { for (let q = 0; q <= n; q += 7) if (Math.abs(T.punct(s + q).k) > 0.018) return false; return true; };
    let tip = alege(); if (!liber(42) || (tip === ultim && tip !== "bujori")) tip = "bujori"; ultim = tip;
    const parte = r() < 0.5 ? -1 : 1, mal = -T.parapet(s + 12);
    if (tip === "bujori") {
      const a = (r() * 2 - 1) * 2.6, b = (r() * 2 - 1) * 2.6;
      for (let i = 0; i < 5; i++) lista.push({ tip: "bujor", s: s + i * 6, d: lerp(a, b, treapta(0, 4, i)) });
      s += 44;
    } else if (tip === "oi") {                                      // turma trece drumul dinspre mal
      const cate = 3 + Math.floor(r() * 3);
      for (let i = 0; i < cate; i++) lista.push({ tip: "oaie", s: s + 16 + (i % 2) * 1.7 + r(), d: mal * (4.9 + i * 1.25), pas: -mal * (0.9 + r() * 0.25), raza: 0.5, masa: 60, faza: r() * 6 });
      lista.push({ tip: "semn", ce: "oi", s: s - 34, d: 5.6 }); s += 54;
    } else if (tip === "bolovan") {
      lista.push({ tip: "bolovan", s: s + 12, d: parte * 1.9, raza: 0.85, masa: 1400, faza: r() * 6 }, { tip: "bolovan", s: s + 14.5, d: parte * 3.5, raza: 0.6, masa: 600, faza: r() * 6 });
      s += 44;
    } else if (tip === "cadere") {                                  // pietre care se desprind din perete când te apropii
      const n = 2 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) lista.push({ tip: "bolovan", cade: 0.2 + i * 0.35, s: s + 18 + i * 3.4, d: mal * (3.2 - i * 2.2 - r()), dela: mal * 9, raza: 0.55 + r() * 0.3, masa: 700, faza: r() * 6 });
      lista.push({ tip: "semn", ce: "pietre", s: s - 36, d: 5.6 }); s += 58;
    } else if (tip === "urs") {
      lista.push({ tip: "urs", s: s + 14, d: mal * 3.3, raza: 0.8, masa: 220, faza: r() * 6 }, { tip: "semn", ce: "urs", s: s - 34, d: 5.6 });
      s += 48;
    } else if (tip === "caruta" || tip === "camion") {              // merge în sensul tău, mai încet: de depășit
      lista.push({ tip, s: s + 20, d: 2.35, sens: 1, v: tip === "caruta" ? 2.6 : 8.5, raza: 1.05, lung: tip === "caruta" ? [-1.6, 0.2, 2] : [-3.4, -1.6, 0.2, 2, 3.4], masa: tip === "caruta" ? 900 : 9000, faza: Math.floor(r() * 4) });
      s += 62;
    } else {
      lista.push({ tip: "masina", s: s + 78, d: -2.35, sens: -1, v: 10 + r() * 4, raza: 0.85, lung: [-1.25, 0, 1.25], masa: 1050, faza: Math.floor(r() * 4) });
      s += 62;
    }
    s += (6 + r() * 14) * F.rar;
  }
  // panouri cu săgeți pe exteriorul acelor de păr
  for (const a of T.ace) { const m = (a.de + a.pana) / 2; for (const q of [-9, 0, 9]) lista.push({ tip: "semn", ce: a.semn < 0 ? "stanga" : "dreapta", s: m + q, d: -a.semn * 6.1 }); }
  lista.sort((a, b) => a.s - b.s);
  lista.forEach((o, i) => { o.id = i; });
  return lista;
}

/* ─── Relieful ─── */
/** Funcție h(x, z) + distanța până la drum. Lângă drum terenul îl urmează; mai departe urcă în pereți de vale glaciară. */
export function creeazaRelief(T, V = {}) {
  V = { perete: 135, inalt: 62, colt: 1.35, abrupt: 60, valuri: 11, lac: true, nori: 62, ...V };
  const P = 3, R = 63, x0 = -210, nx = 141;
  const zMin = Math.min(...T.Z) - 90, zMax = 90, nz = Math.ceil((zMax - zMin) / P) + 1;
  const W = new Float32Array(nx * nz), S = new Float32Array(nx * nz), D = new Float32Array(nx * nz).fill(R);
  // profilul de bază: media drumului pe fâșii de z, netezită
  const B = new Float32Array(nz), N = new Float32Array(nz);
  for (let i = 0; i < T.n; i++) { const j = Math.round((T.Z[i] - zMin) / P); if (j >= 0 && j < nz) { B[j] += T.Y[i]; N[j]++; } }
  const yFinal = T.Y[T.n - 1];
  for (let j = nz - 1, u = 0; j >= 0; j--) { if (N[j]) u = B[j] / N[j]; B[j] = zMin + j * P > 0 ? 0 : u; }
  for (let pas = 0; pas < 3; pas++) { const c = B.slice(); for (let j = 0; j < nz; j++) { let s = 0, m = 0; for (let q = -8; q <= 8; q++) { s += c[clamp(j + q, 0, nz - 1)]; m++; } B[j] = s / m; } }
  const raza = Math.ceil(R / P);
  for (let i = 0; i < T.n; i++) {
    const ci = Math.round((T.X[i] - x0) / P), cj = Math.round((T.Z[i] - zMin) / P);
    for (let j = Math.max(0, cj - raza); j <= Math.min(nz - 1, cj + raza); j++) {
      const dz = zMin + j * P - T.Z[i];
      for (let q = Math.max(0, ci - raza); q <= Math.min(nx - 1, ci + raza); q++) {
        const dx = x0 + q * P - T.X[i], d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        const f = 1 - d2 / (R * R), w = (f * f) / Math.max(2, d2 * d2), a = j * nx + q;
        W[a] += w; S[a] += w * T.Y[i];
        const d = Math.sqrt(d2); if (d < D[a]) D[a] = d;
      }
    }
  }
  const W0 = 5.7e-5;
  const baza = (z) => {
    if (z >= zMax) return 0;
    if (z <= zMin) return B[0] - (zMin - z) * 0.42;
    const f = (z - zMin) / P, j = Math.min(nz - 2, Math.floor(f));
    return lerp(B[j], B[j + 1], f - j);
  };
  const G = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) { const b = baza(zMin + j * P); for (let q = 0; q < nx; q++) { const a = j * nx + q; G[a] = (S[a] + W0 * b) / (W[a] + W0); } }
  const bil = (A, x, z, afara) => {
    const fx = (x - x0) / P, fz = (z - zMin) / P;
    if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return afara;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = j * nx + i;
    return (A[a] * (1 - u) + A[a + 1] * u) * (1 - v) + (A[a + nx] * (1 - u) + A[a + nx + 1] * u) * v;
  };
  const LAC = { x: 58, z: 52, r: 40, y: -1.6 };
  const dist = (x, z) => bil(D, x, z, R);
  const h = (x, z) => {
    const d = dist(x, z), dep = treapta(7, 34, d);
    let y = bil(G, x, z, baza(z));
    y += dep * (fbm(x * 0.021 + 3, z * 0.021, 4) * V.valuri + fbm(x * 0.09, z * 0.09, 2) * 1.6);
    // pereții văii
    const ax = Math.abs(x + 26 * Math.sin(z * 0.004)), p = Math.max(0, ax - V.perete);
    if (p > 0) y += Math.pow(p / 100, V.colt) * V.inalt * (0.45 + 0.95 * creste(x * 0.0043 + 7, z * 0.0043, 4)) * treapta(0, V.abrupt, p) * dep * treapta(zMin - 640, zMin + 60, z);
    // căldarea glaciară din spatele lacului
    const q = Math.max(0, z - 92);
    if (q > 0) y += Math.pow(q / 100, 1.3) * 95 * (0.4 + creste(x * 0.005 - 3, z * 0.005, 4)) * treapta(0, 50, q) * dep;
    // cuveta lacului
    const l = Math.hypot(x - LAC.x, (z - LAC.z) * 1.25) + 5 * zgomot(x * 0.06, z * 0.06);
    if (V.lac && l < LAC.r + 14) y = lerp(y, lerp(Math.min(y, LAC.y - 3), y, treapta(LAC.r - 6, LAC.r + 14, l)), treapta(6, 14, d));
    return y;
  };
  return { h, dist, LAC: V.lac ? LAC : null, zMin, zMax, yFinal, yNori: yFinal - V.nori };
}

/* ─── Texte ─── */
export function formatNumar(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
export function formatTimp(t) { t = Math.floor(t * 10 + 1e-6) / 10; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 9.95 ? "0" : ""}${s.toFixed(1).replace(".", ",")}`; }
