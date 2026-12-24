// ==== Derby — baza: numere, mingea, traiectorii (v1, 24.12.2026) ====
// Fără DOM și fără three.js: totul se testează în Node (games/teste/derby.test.mjs).
// Metri și secunde. Originea e în centrul terenului: x = lungimea, z = lățimea, y în sus.

export const DT = 1 / 60;
export const R = 0.11;                                      // raza mingii
export const LX = 52.5, LZ = 34;                            // semilungime, semilățime
export const PO = { sl: 3.66, h: 2.44, ad: 2.2, adSus: 1.0, rb: 0.06 };
export const CAREU = { ad: 16.5, lat: 20.16 }, PUNCT = 11;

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
export const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());
export const unghi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/* ─── Mingea ─── */
const K = (0.5 * 1.2 * Math.PI * R * R) / 0.43;             // ½·ρ·A / m
export const VREME = {
  senin: { salt: 0.60, frec: 0.78, rul: 1.9 },
  ploaie: { salt: 0.48, frec: 0.90, rul: 1.35 },
  ninsoare: { salt: 0.38, frec: 0.68, rul: 2.9 },
};
export const mingeNoua = (x = 0, z = 0) => ({ x, y: R, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, plasa: 0 });

function zbor(b, dt) {
  const { vx: x, vy: y, vz: z } = b, v = Math.hypot(x, y, z); let ax = 0, ay = -9.81, az = 0;
  if (v > 0.05) {
    const cd = lerp(0.42, 0.20, treapta(9, 18, v)) * K * v; ax -= cd * x; ay -= cd * y; az -= cd * z;
    const w = Math.hypot(b.wx, b.wy, b.wz);
    if (w > 0.5) { const cl = 1 / (2 + v / (R * w)), m = (K * cl * v) / w; ax += m * (b.wy * z - b.wz * y); ay += m * (b.wz * x - b.wx * z); az += m * (b.wx * y - b.wy * x); }
  }
  b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
}
function sol(b, S, h, ev) {
  if (b.y >= R) return;
  b.y = R;
  if (b.vy < -0.9) { if (ev) ev.push({ tip: "sol", forta: -b.vy }); b.vy *= -S.salt; b.vx *= S.frec; b.vz *= S.frec; b.wx *= 0.5; b.wy *= 0.5; b.wz *= 0.5; }
  else { b.vy = 0; const v = Math.hypot(b.vx, b.vz), q = v > 0 ? Math.max(0, v - S.rul * h) / v : 0; b.vx *= q; b.vz *= q; b.wx = b.vz / R; b.wz = -b.vx / R; b.wy *= 1 - h * 2; }
}
export const fundPlasa = (y) => lerp(PO.ad, PO.adSus, clamp(y / PO.h, 0, 1));

function capsula(b, ax, ay, az, bx, by, bz, raza, e) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, l = ux * ux + uy * uy + uz * uz, t = clamp(((b.x - ax) * ux + (b.y - ay) * uy + (b.z - az) * uz) / l, 0, 1);
  let nx = b.x - ax - ux * t, ny = b.y - ay - uy * t, nz = b.z - az - uz * t; const d = Math.hypot(nx, ny, nz), D = raza + R; if (d >= D || d < 1e-6) return 0;
  nx /= d; ny /= d; nz /= d; b.x += nx * (D - d); b.y += ny * (D - d); b.z += nz * (D - d); const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return 0;
  b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; b.vz -= (1 + e) * vn * nz; return -vn;
}

/** Un pas al mingii: aer, sol, bare, plase. `ev` primește: sol, bara, plasa. `b.plasa` = ±1 după ce a intrat în poarta din capătul acela. */
export function pasMinge(b, dt, vreme, ev) {
  const N = 4, h = dt / N, S = VREME[vreme] || VREME.senin, { sl, h: H, rb } = PO;
  for (let i = 0; i < N; i++) {
    const x0 = Math.abs(b.x), y0 = b.y, z0 = b.z; zbor(b, h); sol(b, S, h, ev);
    if (Math.abs(b.x) < LX - 1 || Math.abs(b.x) > LX + 4 || Math.abs(b.z) > 5 || b.y > 3.6) continue;
    const s = Math.sign(b.x), X = s * LX, c = (Math.sign(b.z) || 1) * (sl + rb);
    const lov = capsula(b, X, 0, c, X, H + rb, c, rb, 0.55) || capsula(b, X, H + rb, -sl - rb, X, H + rb, sl + rb, rb, 0.55);
    if (lov > 1) ev?.push({ tip: "bara", forta: lov });
    const u = Math.abs(b.x) - LX, u0 = x0 - LX;
    if (!b.plasa && u0 <= R && u > R && Math.abs(b.z) < sl && b.y < H) b.plasa = s;
    if (b.plasa) {
      let f = 0; const fund = fundPlasa(b.y) - R;
      if (u > fund) { f = Math.abs(b.vx); b.x = s * (LX + fund); b.vx *= -0.08; b.vz *= 0.5; b.vy *= 0.5; }
      if (Math.abs(b.z) > sl - R) { f = Math.max(f, Math.abs(b.vz)); b.z = Math.sign(b.z) * (sl - R); b.vz *= -0.08; b.vx *= 0.6; }
      if (b.y > H - R) { f = Math.max(f, b.vy); b.y = H - R; b.vy *= -0.1; }
      if (u < R && b.vx * s < 0) b.vx *= -0.1;
      if (f > 1.5) ev?.push({ tip: "plasa", forta: f, x: b.x, y: b.y, z: b.z });
    } else if (u > R && u < fundPlasa(b.y) + R) {            // plasa din afară
      if (Math.abs(z0) >= sl + R && Math.abs(b.z) < sl + R && b.y < H) { b.z = Math.sign(z0) * (sl + R); b.vz *= -0.12; b.vx *= 0.4; ev?.push({ tip: "lateral", forta: 3 }); }
      else if (y0 >= H + R && b.y < H + R && Math.abs(b.z) < sl) { b.y = H + R; b.vy *= -0.15; b.vx *= 0.7; }
    }
  }
}

/** Drumul viitor al mingii, din 0,1 în 0,1 s: baza tuturor deciziilor („cine ajunge primul și unde”). */
export function viitor(b0, vreme, pasi = 32) {
  const b = { ...b0 }, S = VREME[vreme] || VREME.senin, l = [{ x: b.x, y: b.y, z: b.z }], h = 1 / 30;
  for (let i = 0; i < pasi; i++) { for (let j = 0; j < 3; j++) { zbor(b, h); sol(b, S, h); } l.push({ x: b.x, y: b.y, z: b.z }); }
  return l;
}

/** Viteza cu care trebuie lovită mingea pe jos ca să ajungă la `d` metri cu viteza `vf`. */
export function vitezaPasa(d, vf, vreme) { const S = VREME[vreme] || VREME.senin; let v = vf; const n = Math.max(1, Math.ceil(d / 1.5)), p = d / n; for (let i = 0; i < n; i++) v = Math.sqrt(v * v + 2 * p * (S.rul + 0.30 * K * v * v)); return v; }

/** Lovitură înaltă: găsește viteza pentru unghiul `el`, ca mingea să cadă la (x, z) la înălțimea `yf`. */
export function solutieLob(b, x, z, el, yf = 0.4) {
  const D = Math.max(3, Math.hypot(x - b.x, z - b.z)); let jos = 5, sus = 36, T = 1;
  for (let i = 0; i < 13; i++) { const v = (jos + sus) / 2, q = { x: 0, y: b.y, z: 0, vx: v * Math.cos(el), vy: v * Math.sin(el), vz: 0, wx: 0, wy: 0, wz: 0 }; let t = 0; while (t < 5 && !(q.vy < 0 && q.y < yf)) { zbor(q, 1 / 40); t += 1 / 40; } T = t; if (q.x < D) jos = v; else sus = v; }
  const v = (jos + sus) / 2, ux = (x - b.x) / D, uz = (z - b.z) / D; return { vx: ux * v * Math.cos(el), vy: v * Math.sin(el), vz: uz * v * Math.cos(el), t: T };
}

/** Șutul care trece prin țintă cu viteza și efectul cerute (efect > 0 = curbă spre dreapta celui care trage). */
export function solutieSut(b0, tinta, viteza, efect) {
  const dx = tinta.x - b0.x, dz = tinta.z - b0.z, D = Math.max(0.5, Math.hypot(dx, dz)), ux = dx / D, uz = dz / D, rx = -uz, rz = ux;
  let az = 0, el = clamp(Math.atan2(tinta.y - b0.y, D) + (4.9 * D) / (viteza * viteza), 0, 0.8);
  const pune = () => { const c = Math.cos(el) * viteza, l = Math.sin(az), f = Math.cos(az); return { vx: c * (ux * f + rx * l), vz: c * (uz * f + rz * l), vy: Math.sin(el) * viteza, wx: -12 * rx, wz: -12 * rz, wy: -efect * 55 }; };
  for (let i = 0; i < 9; i++) {
    const q = { x: b0.x, y: b0.y, z: b0.z, ...pune() }; let av = 0, a0 = 0, l0 = 0, y0 = q.y, lat = 0;
    for (let t = 0; t < 4; t += 1 / 90) { a0 = av; l0 = lat; y0 = q.y; zbor(q, 1 / 90); av = (q.x - b0.x) * ux + (q.z - b0.z) * uz; lat = (q.x - b0.x) * rx + (q.z - b0.z) * rz; if (av >= D || q.y < -8) break; }
    const f = av > a0 ? clamp((D - a0) / (av - a0), 0, 1) : 1, eL = lerp(l0, lat, f), eY = lerp(y0, q.y, f) - tinta.y; if (Math.abs(eL) < 0.02 && Math.abs(eY) < 0.02) break;
    az -= clamp((eL / D) * 0.95, -0.4, 0.4); el = clamp(el - clamp((eY / D) * 0.85, -0.25, 0.25), 0, 0.8);
  }
  return pune();
}
export const formatNumar = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
