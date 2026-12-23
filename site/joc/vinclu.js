// ==== Vinclu — mingea, poarta, camera și comenzile (v1, 23.12.2026) ====
// Fără DOM și fără three.js: totul se testează în Node (games/teste/vinclu.test.mjs).
// Fazele de joc: ./vinclu-faze.js. Meciurile și progresul: ./vinclu-meciuri.js.
// Convenții: metri și secunde; linia porții e la z = 0, terenul se întinde spre +z, y în sus, x spre dreapta șutorului.

export const PAS = 1 / 120;            // pasul simulării: același în pagină și în teste
export const SUB = 4;                  // subpași pentru minge: la 33 m/s înaintează 7 cm, deci nu trece prin bară
export const R = 0.11;                 // raza mingii
export const POARTA = { sl: 3.66, h: 2.44, ad: 2.1, adSus: 0.95, rb: 0.06 };   // semilățime, înălțime, adâncime jos și sus, raza barei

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
/** Abatere normală, din două numere uniforme. */
export const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());

/* ─── Zborul mingii ─── */
const K = (0.5 * 1.2 * Math.PI * R * R) / 0.43;        // ½·ρ·A / m, pentru o minge de 430 g
export const VREME = {
  senin: { salt: 0.62, frec: 0.80, rul: 1.4 },
  ploaie: { salt: 0.50, frec: 0.90, rul: 0.9 },
  zapada: { salt: 0.36, frec: 0.66, rul: 3.6 },
};
export const mingeNoua = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, plasa: false });

/** Rezistența aerului și efectul Magnus: a = K·(−Cd·|v|·v + Cl·|v|²·(ω̂ × v̂)). */
function accelereaza(b, dt, vantX, vantZ) {
  const x = b.vx - vantX, y = b.vy, z = b.vz - vantZ, v = Math.hypot(x, y, z);
  let ax = 0, ay = -9.81, az = 0;
  if (v > 0.05) {
    const cd = lerp(0.45, 0.21, treapta(9, 18, v)) * K * v; ax -= cd * x; ay -= cd * y; az -= cd * z;
    const w = Math.hypot(b.wx, b.wy, b.wz);
    if (w > 0.5) { const cl = 1 / (2 + v / (R * w)), m = (K * cl * v) / w; ax += m * (b.wy * z - b.wz * y); ay += m * (b.wz * x - b.wx * z); az += m * (b.wx * y - b.wy * x); }
  }
  b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const f = 1 - dt * 0.18; b.wx *= f; b.wy *= f; b.wz *= f;
}

/** Împinge mingea afară dintr-o capsulă și îi reflectă viteza. Întoarce viteza de impact sau 0. */
export function lovesteCapsula(b, ax, ay, az, bx, by, bz, raza, e, vx = 0, vy = 0, vz = 0) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, L = ux * ux + uy * uy + uz * uz;
  const t = L ? clamp(((b.x - ax) * ux + (b.y - ay) * uy + (b.z - az) * uz) / L, 0, 1) : 0;
  let nx = b.x - ax - ux * t, ny = b.y - ay - uy * t, nz = b.z - az - uz * t; const d = Math.hypot(nx, ny, nz), D = raza + R;
  if (d >= D || d < 1e-6) return 0;
  nx /= d; ny /= d; nz /= d; b.x += nx * (D - d); b.y += ny * (D - d); b.z += nz * (D - d);
  const vn = (b.vx - vx) * nx + (b.vy - vy) * ny + (b.vz - vz) * nz; if (vn >= 0) return 0;
  const j = -(1 + e) * vn; b.vx += j * nx; b.vy += j * ny; b.vz += j * nz; b.wx *= 0.4; b.wy *= 0.4; b.wz *= 0.4;
  return -vn;
}
/** Cât de adânc e fundul plasei la înălțimea y. */
export const fundPlasa = (y) => lerp(POARTA.ad, POARTA.adSus, clamp(y / POARTA.h, 0, 1));

/** Un pas al mingii cu solul, cadrul porții și plasa. `ev` primește ce s-a întâmplat. */
export function pasMinge(b, dt, med, ev) {
  const h = dt / SUB, S = VREME[med.vreme] || VREME.senin, { sl, h: H, rb } = POARTA;
  for (let i = 0; i < SUB; i++) {
    const x0 = b.x, y0 = b.y, z0 = b.z;
    accelereaza(b, h, med.vantX || 0, med.vantZ || 0);
    if (b.y < R) {
      b.y = R;
      if (b.vy < -0.7) { ev.push({ tip: "sol", forta: -b.vy, x: b.x, z: b.z }); b.vy *= -S.salt; b.vx *= S.frec; b.vz *= S.frec; b.wx *= 0.5; b.wy *= 0.6; b.wz *= 0.5; }
      else { b.vy = 0; const v = Math.hypot(b.vx, b.vz), q = v > 0 ? Math.max(0, v - S.rul * h) / v : 0; b.vx *= q; b.vz *= q; b.wx = b.vz / R; b.wz = -b.vx / R; }
    }
    if (b.z < 1 && b.z > -3 && Math.abs(b.x) < 5 && b.y < 3.4) {
      const s = Math.sign(b.x) || 1, c = s * (sl + rb), lov = lovesteCapsula(b, c, 0, 0, c, H + rb, 0, rb, 0.58) || lovesteCapsula(b, -sl - rb, H + rb, 0, sl + rb, H + rb, 0, rb, 0.58);
      if (lov > 0.8) ev.push({ tip: "bara", forta: lov, x: b.x, y: b.y });
      if (!b.plasa && z0 >= -R && b.z < -R && Math.abs(b.x) < sl && b.y < H) { b.plasa = true; ev.push({ tip: "linie", x: b.x, y: b.y, v: Math.hypot(b.vx, b.vy, b.vz) }); }
      if (b.plasa) {
        const f = -fundPlasa(b.y) + R; let atins = 0;
        if (b.z < f) { atins = -b.vz; b.z = f; b.vz *= -0.10; b.vx *= 0.5; b.vy *= 0.55; }
        if (Math.abs(b.x) > sl - R && b.z < -R) { atins = Math.max(atins, Math.abs(b.vx)); b.x = Math.sign(b.x) * (sl - R); b.vx *= -0.10; b.vz *= 0.6; }
        if (b.y > H - R && b.z < -R) { atins = Math.max(atins, b.vy); b.y = H - R; b.vy *= -0.1; }
        if (b.z > -R * 0.6 && b.vz > 0) b.vz *= -0.1;
        if (atins > 1.2) ev.push({ tip: "plasa", forta: atins, x: b.x, y: b.y, z: b.z });
      } else if (b.z < -R && b.z > -fundPlasa(b.y) - R) {      // plasa văzută din afară: lateral sau pe acoperiș
        if (Math.abs(x0) >= sl + R && Math.abs(b.x) < sl + R && b.y < H) { const f = Math.abs(b.vx); b.x = Math.sign(x0) * (sl + R); b.vx *= -0.12; b.vz *= 0.35; b.vy *= 0.6; if (f > 1) ev.push({ tip: "lateral", forta: f, x: b.x, y: b.y, z: b.z }); }
        else if (y0 >= H + R && b.y < H + R && Math.abs(b.x) < sl) { b.y = H + R; const f = -b.vy; b.vy *= -0.15; b.vz *= 0.6; if (f > 1) ev.push({ tip: "lateral", forta: f, x: b.x, y: b.y, z: b.z }); }
      }
    }
  }
}

/** Zborul liber, eșantionat: folosit de rezolvitor, de coechipieri la centrări și de teste. */
export function traiectorie(b0, med, durata = 3, dt = 1 / 60) {
  const b = { ...b0 }, l = [];
  for (let t = 0; t <= durata; t += dt) { l.push({ t, x: b.x, y: b.y, z: b.z }); accelereaza(b, dt / 2, med.vantX || 0, med.vantZ || 0); accelereaza(b, dt / 2, med.vantX || 0, med.vantZ || 0); if (b.y < R && b.vy < 0) break; }
  return l;
}

/** Unde ar trece mingea prin planul z = zP, dacă privitorul vede doar partea `citire` din efect. */
export function prezice(b0, med, zP, citire) {
  const b = { ...b0, wx: b0.wx * citire, wy: b0.wy * citire, wz: b0.wz * citire }, h = 1 / 60; let t = 0;
  while (b.z > zP && t < 2.5) { accelereaza(b, h, med.vantX || 0, med.vantZ || 0); if (b.y < R && b.vy < 0) { b.y = R; b.vy *= -0.55; } if (b.vz > -1) break; t += h; }
  return { x: b.x, y: b.y, t };
}

/**
 * Găsește lovitura care trece prin țintă cu viteza și efectul cerute.
 * `efect` în [−1, 1]: pozitiv = mingea se curbează spre dreapta. Mingea primește și puțin „topspin”, ca loviturile adevărate peste zid.
 */
export function rezolva(b0, tinta, viteza, efect, med, { rot = 60, top = 16 } = {}) {
  const dx = tinta.x - b0.x, dz = tinta.z - b0.z, D = Math.max(0.5, Math.hypot(dx, dz)), ux = dx / D, uz = dz / D, rx = -uz, rz = ux;
  const b = { ...b0, plasa: false }; let az = 0, el = clamp(Math.atan2(tinta.y - b0.y, D) + (4.9 * D) / (viteza * viteza), 0.01, 0.85);
  const pune = (o) => {
    const c = Math.cos(el) * viteza, l = Math.sin(az), f = Math.cos(az);
    o.vx = c * (ux * f + rx * l); o.vz = c * (uz * f + rz * l); o.vy = Math.sin(el) * viteza;
    o.wx = -top * rx; o.wz = -top * rz; o.wy = -efect * rot; return o;
  };
  for (let i = 0; i < 12; i++) {
    const q = pune({ ...b0 }), h = 1 / 120; let av = 0, a0 = 0, l0 = 0, y0 = q.y, lat = 0;
    for (let t = 0; t < 4; t += h) { a0 = av; l0 = lat; y0 = q.y; accelereaza(q, h, med.vantX || 0, med.vantZ || 0); const X = q.x - b0.x, Z = q.z - b0.z; av = X * ux + Z * uz; lat = X * rx + Z * rz; if (av >= D || q.y < -8) break; }
    const f = av > a0 ? clamp((D - a0) / (av - a0), 0, 1) : 1, eL = lerp(l0, lat, f), eY = lerp(y0, q.y, f) - tinta.y;
    if (Math.abs(eL) < 0.01 && Math.abs(eY) < 0.01) break;
    az -= clamp((eL / D) * 0.95, -0.4, 0.4); el = clamp(el - clamp((eY / D) * 0.85, -0.25, 0.25), 0.004, 0.85);
  }
  return pune(b);
}

/* ─── Camera: aceeași în scenă, în teste și la citirea gestului ─── */
const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
/** Camera ca obiect simplu: p = poziția, f/r/u = axele, tv = tangenta semiunghiului vertical, w/h = pixelii pânzei. */
export function camera(p, spre, tv, w, h) {
  const f = nrm(spre.x - p.x, spre.y - p.y, spre.z - p.z), r = nrm(-f[2], 0, f[0]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { p: { ...p }, f, r, u, tv, w, h };
}
export function proiecteaza(c, q) {
  const x = q.x - c.p.x, y = q.y - c.p.y, z = q.z - c.p.z, ad = x * c.f[0] + y * c.f[1] + z * c.f[2], a = c.w / c.h;
  const sx = (x * c.r[0] + y * c.r[1] + z * c.r[2]) / (ad * c.tv * a), sy = (x * c.u[0] + y * c.u[1] + z * c.u[2]) / (ad * c.tv);
  return { x: (sx + 1) * 0.5 * c.w, y: (1 - sy) * 0.5 * c.h, ad };
}
/** Unde taie raza prin pixelul (px, py) planul vertical {x, z, rx, rz}: `lat` pe orizontala planului, `y` înălțimea. */
export function peplan(c, px, py, pl) {
  const a = c.w / c.h, sx = ((px / c.w) * 2 - 1) * c.tv * a, sy = (1 - (py / c.h) * 2) * c.tv;
  const d = [0, 1, 2].map((i) => c.f[i] + c.r[i] * sx + c.u[i] * sy), nx = -pl.rz, nz = pl.rx, q = d[0] * nx + d[2] * nz;
  if (Math.abs(q) < 1e-5) return null; const t = ((pl.x - c.p.x) * nx + (pl.z - c.p.z) * nz) / q; if (t <= 0) return null;
  const x = c.p.x + d[0] * t, y = c.p.y + d[1] * t, z = c.p.z + d[2] * t;
  return { lat: (x - pl.x) * pl.rx + (z - pl.z) * pl.rz, y };
}

/* ─── Gestul: tragi de la minge până unde vrei să ajungă ─── */
export const GEST = { rapid: 0.16, lent: 0.80, curba: 0.20, mort: 0.028 };
/** puncte: [{x, y, t}] în pixelii pânzei și secunde. Întoarce {lat, y, efect, forta} sau null dacă nu e șut. */
export function citesteGest(puncte, cam, plan) {
  if (puncte.length < 2) return null;
  let n = puncte.length - 1; const u = puncte[n];                         // degetul oprit înainte de ridicare nu înseamnă șut slab
  while (n > 1 && Math.hypot(puncte[n - 1].x - u.x, puncte[n - 1].y - u.y) < 2.5) n--;
  let i0 = 0; while (i0 < n - 1 && Math.hypot(puncte[i0 + 1].x - puncte[0].x, puncte[i0 + 1].y - puncte[0].y) < 4) i0++;
  const a = puncte[i0], b = puncte[n], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  if (L < Math.min(cam.w, cam.h) * 0.10 || dy > -L * 0.25) return null;
  let ab = 0; for (let i = i0; i <= n; i++) { const c = (dx * (puncte[i].y - a.y) - dy * (puncte[i].x - a.x)) / (L * L); if (Math.abs(c) > Math.abs(ab)) ab = c; }
  const e = Math.max(0, Math.abs(ab) - GEST.mort) / (GEST.curba - GEST.mort), p = peplan(cam, b.x, b.y, plan); if (!p) return null;
  return { lat: p.lat, y: p.y, efect: -Math.sign(ab) * Math.min(1, e), forta: clamp((GEST.lent - (b.t - a.t)) / (GEST.lent - GEST.rapid), 0, 1) };
}

/* ─── Tastatura: săgețile mută ținta, A și D dau efect, Space ține forța ─── */
export const tinteTaste = (lat = 0, y = 1.2) => ({ lat, y, efect: 0, forta: 0, incarca: false, t: 0 });
/** `ap(cod)` spune dacă tasta e apăsată. Întoarce intenția de șut la eliberarea tastei Space, altfel null. */
export function pasTaste(T, ap, dt, { latMax = 4.4, yMax = 3.2 } = {}) {
  T.t += dt; const v = 3.6 * dt, ax = (ap("ArrowRight") ? 1 : 0) - (ap("ArrowLeft") ? 1 : 0), ay = (ap("ArrowUp") ? 1 : 0) - (ap("ArrowDown") ? 1 : 0), ae = (ap("KeyD") ? 1 : 0) - (ap("KeyA") ? 1 : 0);
  T.lat = clamp(T.lat + ax * v, -latMax, latMax); T.y = clamp(T.y + ay * v * 0.75, 0.1, yMax); T.efect = clamp(T.efect + ae * dt * 1.7, -1, 1);
  if (ap("Space")) { if (!T.incarca) { T.incarca = true; T.forta = 0; T.sus = 1; } T.forta += T.sus * dt * 1.05; if (T.forta >= 1) { T.forta = 1; T.sus = -1; } if (T.forta <= 0) { T.forta = 0; T.sus = 1; } return null; }
  if (T.incarca) { T.incarca = false; return { lat: T.lat, y: T.y, efect: T.efect, forta: T.forta }; }
  return null;
}

export const kmh = (v) => Math.round(v * 3.6);
export const formatNumar = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
