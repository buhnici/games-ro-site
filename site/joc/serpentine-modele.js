// ==== Serpentine — modelele: mașini, animale, case, indicatoare (v2, 22.12.2026) ====
// Doar geometrie făcută din cod, fără fișiere externe. Convenție: fața unui vehicul privește spre −z, y = 0 e solul.
import * as THREE from "../lib/three-r188.js";
import { mulberry32, lerp, zgomot } from "./serpentine.js?v=2";

const V3 = THREE.Vector3; export const C = (h) => new THREE.Color(h);
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));
/** Piese colorate, topite într-un singur mesh: [geometrie, culoare jos, matrice, culoare sus]. */
export function topeste(piese) {
  let total = 0; const gs = piese.map(([g]) => { const q = g.index ? g.toNonIndexed() : g.clone(); total += q.attributes.position.count; return q; });
  const p = new Float32Array(total * 3), n = new Float32Array(total * 3), c = new Float32Array(total * 3), t = new THREE.Color(); let o = 0;
  piese.forEach(([, cul, m, cul2], j) => {
    const g = gs[j], A = g.attributes.position, a = C(cul), b = cul2 ? C(cul2) : a; g.computeBoundingBox(); const bb = g.boundingBox;
    for (let i = 0; i < A.count; i++) { t.copy(a); if (cul2) t.lerp(b, (A.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y)); c.set([t.r, t.g, t.b], (o + i) * 3); }
    if (m) g.applyMatrix4(m); p.set(A.array.subarray(0, A.count * 3), o * 3); n.set(g.attributes.normal.array.subarray(0, A.count * 3), o * 3); o += A.count;
  });
  const r = new THREE.BufferGeometry(); r.setAttribute("position", new THREE.BufferAttribute(p, 3)); r.setAttribute("normal", new THREE.BufferAttribute(n, 3)); r.setAttribute("color", new THREE.BufferAttribute(c, 3)); return r;
}
export const cub = new THREE.BoxGeometry(1, 1, 1), bila = new THREE.SphereGeometry(1, 12, 9), cil = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const bolov = (det, amp, seed) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + amp * (zgomot(x * 1.7 + seed, z * 1.7 + y * 2.3) + 0.4 * zgomot(x * 4 + seed, y * 4 - z * 3)); p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return g; };
const forma = (pt) => { const s = new THREE.Shape(); s.moveTo(...pt[0]); for (const p of pt.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); return s; };
const placa = (pt, gros = 0.02) => new THREE.ExtrudeGeometry(forma(pt), { depth: gros, bevelEnabled: false });
const tine = new Map(); const pastreaza = (k, f) => { if (!tine.has(k)) tine.set(k, f()); return tine.get(k); };

/* ─── Mașinile: același constructor, alte profile. x în desen = spre față. ─── */
const MODELE = {
  berlina: { f: 1.98, s: 1.98, jos: 0.36, centura: 1.05, bot: 0.94, spate: 1.03, wf: 1.27, wr: 1.3, r: 0.33, lat: 1.62, cab: [-1.42, -0.98, 0.32, 0.86, 1.53, 1.42] },
  tantar: { f: 1.7, s: 1.68, jos: 0.34, centura: 0.98, bot: 0.88, spate: 0.97, wf: 1.05, wr: 1.03, r: 0.29, lat: 1.46, cab: [-1.58, -1.22, 0.24, 0.84, 1.5, 1.28] },
  duba: { f: 2.2, s: 2.2, jos: 0.38, centura: 1.22, bot: 1.12, spate: 1.22, wf: 1.36, wr: 1.25, r: 0.35, lat: 1.76, cab: [-2.13, -2.06, 0.98, 1.62, 2.12, 1.64], gs: 0.35 },
  mocan: { f: 1.95, s: 1.92, jos: 0.52, centura: 1.2, bot: 1.14, spate: 1.18, wf: 1.2, wr: 1.14, r: 0.42, lat: 1.68, cab: [-1.84, -1.78, 0.44, 0.66, 1.94, 1.54] },
  coupe: { f: 1.98, s: 1.96, jos: 0.28, centura: 0.92, bot: 0.78, spate: 0.9, wf: 1.25, wr: 1.1, r: 0.33, lat: 1.64, cab: [-1.72, -0.72, 0.04, 0.78, 1.27, 1.34] },
};
/** Întoarce geometriile unei mașini: corp, sticlă, faruri, stopuri, roată și unde stau roțile. */
export const vehicul = (tip, cul, acop, bagaj = "") => pastreaza([tip, cul, acop, bagaj].join(), () => {
  const D = MODELE[tip], { f, s, jos: j, centura: ce, bot, spate, wf, wr, r, lat } = D, [sj, ss, fs, fj, h, cl] = D.cab, A = 2 * r + 0.04, hw = lat / 2, P = [], q = "#182430", crom = "#d9dde2";
  const prof = (pt, l, bev) => { const e = new THREE.ExtrudeGeometry(forma(pt), { depth: l - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 8 }); e.translate(0, 0, -(l - 2 * bev) / 2); e.rotateY(Math.PI / 2); return e; };
  P.push([prof([[-s, j + 0.08], [-s, spate - 0.17], [-s + 0.03, spate - 0.02, -s + 0.26, spate], [Math.max(sj + 0.5, -s + 0.4), ce + 0.01], [fj - 0.24, ce], [f - 0.38, bot + 0.04], [f - 0.04, bot, f, bot - 0.22], [f, j + 0.08], [wf + 0.44, j], [wf + 0.35, A - 0.02, wf, A], [wf - 0.35, A - 0.02, wf - 0.44, j], [-wr + 0.44, j], [-wr + 0.35, A - 0.02, -wr, A], [-wr - 0.35, A - 0.02, -wr - 0.42, j]], lat, 0.09), cul]);
  P.push([prof([[sj, ce - 0.05], [ss - 0.06, h - 0.08], [ss, h, ss + 0.14, h], [fs - 0.1, h], [fs, h, fs + 0.08, h - 0.08], [fj, ce - 0.05]], cl, 0.07), acop]);
  // geamurile urmează profilul cabinei
  const S = [], y0 = ce + 0.05, y1 = h - 0.11, inc = (a, b, y) => lerp(a, b, (y - ce + 0.05) / (h - ce + 0.05)), mij = (ss + fs) / 2 + 0.05, geam = (pt, x) => { const e = placa(pt); e.rotateY(Math.PI / 2); e.translate(x, 0, 0); return e; };
  for (const x of [-cl / 2 - 0.022, cl / 2 + 0.002]) {
    if (D.gs === undefined) S.push([geam([[inc(sj, ss, y0) + 0.16, y0], [inc(sj, ss, y1) + 0.13, y1], [mij - 0.05, y1], [mij - 0.05, y0]], x), q], [geam([[mij + 0.05, y0], [mij + 0.05, y1], [inc(fj, fs, y1) - 0.1, y1], [inc(fj, fs, y0) - 0.14, y0]], x), q]);
    else S.push([geam([[D.gs, y0], [D.gs, y1], [inc(fj, fs, y1) - 0.1, y1], [inc(fj, fs, y0) - 0.14, y0]], x), q]);
  }
  for (const [a, b, sg] of [[fj, fs, 1], [sj, ss, -1]]) { const dx = (a - b) * sg, dy = h - ce + 0.05, u = Math.atan2(dx, dy), l = Math.hypot(dx, dy) * 0.76; S.push([cub, q, M(0, (h + ce - 0.05) / 2 + 0.075 * Math.sin(u), -((a + b) / 2) - sg * 0.075 * Math.cos(u), u * sg, 0, 0, cl - 0.18, l, 0.03)]); }
  // bare, grilă, număr, praguri, oglinzi
  P.push([cub, crom, M(0, j + 0.14, -f - 0.11, 0, 0, 0, lat, 0.13, 0.1)], [cub, crom, M(0, j + 0.14, s + 0.11, 0, 0, 0, lat, 0.13, 0.1)], [cub, "#1b1d22", M(0, bot - 0.18, -f - 0.082, 0, 0, 0, lat * 0.56, 0.2, 0.03)], [cub, "#f7f7f2", M(0, spate - 0.36, s + 0.1, 0, 0, 0, 0.52, 0.13, 0.02)], [cub, "#1f4fb5", M(-0.235, spate - 0.36, s + 0.105, 0, 0, 0, 0.05, 0.13, 0.02)], [cub, "#20232a", M(0, j + 0.05, 0, 0, 0, 0, lat - 0.14, 0.22, f + s - 0.5)]);
  for (const x of [-hw - 0.03, hw + 0.03]) P.push([cub, crom, M(x, (j + ce) / 2 + 0.1, 0, 0, 0, 0, 0.03, 0.035, f + s - 0.5)], [cub, crom, M(x, ce - 0.12, -0.18, 0, 0, 0, 0.05, 0.03, 0.2)], [cub, cul, M(x * 1.12, ce + 0.08, -fj + 0.24, 0, 0, 0, 0.16, 0.12, 0.08)]);
  if (tip === "mocan") P.push([cil(0.4, 0.4, 0.2, 16), "#15161a", M(0, 1.02, s + 0.24, Math.PI / 2, 0, 0)], [cil(0.2, 0.2, 0.22, 10), crom, M(0, 1.02, s + 0.25, Math.PI / 2, 0, 0)], [cub, "#23262c", M(0, 0.86, -f - 0.2, 0, 0, 0, 1.3, 0.07, 0.07)], ...[-0.5, 0.5].map((x) => [cub, "#23262c", M(x, 0.8, -f - 0.19, 0, 0, 0, 0.07, 0.5, 0.07)]));
  if (tip === "coupe") P.push([cub, cul, M(0, spate + 0.17, s - 0.12, 0.12, 0, 0, lat - 0.1, 0.04, 0.3)], ...[-0.6, 0.6].map((x) => [cub, "#20232a", M(x, spate + 0.08, s - 0.12, 0, 0, 0, 0.05, 0.18, 0.16)]), ...[-0.2, 0.2].map((x) => [cub, "#fff6e6", M(x, (ce + bot) / 2 + 0.105, -(fj + f - 0.5) / 2, -0.12, 0, 0, 0.18, 0.012, f - fj - 0.3)]));
  if (bagaj) {
    for (const z of [-0.35, 0.25, 0.8]) P.push([cub, "#8a8f98", M(0, h + 0.1, z, 0, 0, 0, cl - 0.12, 0.035, 0.04)]); for (const x of [-0.6, 0.6]) P.push([cub, "#8a8f98", M(x * (cl / 1.42), h + 0.1, 0.22, 0, 0, 0, 0.04, 0.035, 1.3)]);
    if (bagaj === "damigeana") P.push([bila, "#c79a55", M(0, h + 0.42, 0.2, 0, 0, 0, 0.42, 0.34, 0.42), "#e2bd7a"], ...[0.24, 0.36, 0.48, 0.6].map((y) => [cil(0.43 - Math.abs(y - 0.42) * 0.5, 0.43 - Math.abs(y - 0.42) * 0.5, 0.03, 16), "#8a5f2a", M(0, h + y, 0.2)]), [bila, "#2f6b45", M(0, h + 0.72, 0.2, 0, 0, 0, 0.24, 0.16, 0.24)], [cil(0.07, 0.1, 0.24, 10), "#2f6b45", M(0, h + 0.92, 0.2)], [cil(0.08, 0.08, 0.1, 10), "#b98a55", M(0, h + 1.06, 0.2)], [cub, "#b2352c", M(0, h + 0.5, 0.2, 0, 0, 0, 0.89, 0.06, 0.1)]);
    else if (bagaj === "oua") { P.push([cil(0.52, 0.4, 0.34, 16), "#a8763a", M(0, h + 0.3, 0.2), "#d8ab66"], [cil(0.55, 0.55, 0.06, 16), "#8a5f2a", M(0, h + 0.47, 0.2)]); for (let i = 0; i < 17; i++) { const a = i * 2.4, u = Math.sqrt(i / 17) * 0.44; P.push([bila, i % 3 ? "#f6ead6" : "#d9a878", M(Math.cos(a) * u, h + 0.55 + (0.44 - u) * 0.22, 0.2 + Math.sin(a) * u, 0, 0, 0, 0.085, 0.1, 0.085)]); } }
    else {
      P.push([cub, "#8a5a2e", M(-0.24, h + 0.29, -0.08, 0, 0.06, 0, 0.68, 0.32, 0.48)], [cub, "#5d3a1c", M(-0.24, h + 0.29, -0.08, 0, 0.06, 0, 0.1, 0.335, 0.495)], [cub, "#2f6f6a", M(0.36, h + 0.25, 0.02, 0, -0.1, 0, 0.42, 0.25, 0.62)], [cub, "#d8b25a", M(-0.2, h + 0.23, 0.5, 0, 0.02, 0, 0.6, 0.2, 0.4)]);
      P.push([cil(0.15, 0.15, 1.28, 12), "#b2352c", M(0, h + 0.27, 0.86, 0, 0, Math.PI / 2)]); for (let i = -2; i <= 2; i++) P.push([cil(0.155, 0.155, 0.07, 12), i % 2 ? "#f3e6c8" : "#1f2a44", M(i * 0.23, h + 0.27, 0.86, 0, 0, Math.PI / 2)]);
    }
  }
  const k = r / 0.33, roata = topeste([[cil(r, r, 0.22, 18), "#15161a", M(0, 0, 0, 0, 0, Math.PI / 2)], [cil(0.2 * k, 0.2 * k, 0.235, 12), "#cfd3d8", M(0, 0, 0, 0, 0, Math.PI / 2)], [cub, "#5d6168", M(0, 0, 0, 0, 0, 0, 0.24, 0.3 * k, 0.06)], [cub, "#5d6168", M(0, 0, 0, 0, 0, 0, 0.24, 0.06, 0.3 * k)]]);
  const rot = [cil(0.15, 0.15, 0.08, 16)], patrat = tip === "duba" || tip === "coupe";
  return { corp: topeste(P), sticla: topeste(S), roata, r, inalt: h, roti: [[-hw + 0.07, -wf], [hw - 0.07, -wf], [-hw + 0.07, wr], [hw - 0.07, wr]],
    far: topeste([-1, 1].map((x) => patrat ? [cub, "#fff", M(x * (hw - 0.22), bot - 0.17, -f - 0.07, 0, 0, 0, 0.32, 0.16, 0.06)] : [rot[0], "#fff", M(x * (hw - 0.19), bot - 0.17, -f - 0.08, Math.PI / 2, 0, 0)])),
    stop: topeste([-1, 1].map((x) => [cub, "#fff", M(x * (hw - 0.15), spate - 0.25, s + 0.09, 0, 0, 0, 0.26, 0.17, 0.05)])) };
});
export const camion = (cul) => pastreaza("camion" + cul, () => {
  const P = [[cub, "#23262c", M(0, 0.85, 0.2, 0, 0, 0, 0.9, 0.3, 8)], [cub, cul, M(0, 1.75, -3.5, 0, 0, 0, 2.1, 1.9, 1.7), cul], [cub, cul, M(0, 1.2, -4.5, 0, 0, 0, 1.9, 0.9, 0.5)], [cub, "#b9a98a", M(0, 2.35, 1, 0, 0, 0, 2.24, 2.3, 6.2), "#e6dabd"], [cub, "#6b4a2c", M(0, 1.18, 1, 0, 0, 0, 2.3, 0.4, 6.3)], [cub, "#d9dde2", M(0, 0.72, -4.75, 0, 0, 0, 2.1, 0.24, 0.16)], [cub, "#1b1d22", M(0, 1.2, -4.77, 0, 0, 0, 1.2, 0.5, 0.04)], [cub, "#e33", M(-0.9, 1.0, 4.18, 0, 0, 0, 0.3, 0.2, 0.05)], [cub, "#e33", M(0.9, 1.0, 4.18, 0, 0, 0, 0.3, 0.2, 0.05)], [cub, "#f7f7f2", M(0, 0.95, 4.18, 0, 0, 0, 0.55, 0.15, 0.04)]];
  for (let i = 0; i < 6; i++) P.push([cub, "#a4937a", M(0, 2.36, -1.8 + i * 1.12, 0, 0, 0, 2.27, 2.32, 0.05)]);
  const r = 0.5; return { corp: topeste(P), sticla: topeste([[cub, "#182430", M(0, 2.18, -4.36, 0, 0, 0, 1.8, 0.75, 0.04)], [cub, "#182430", M(0, 2.18, -3.7, 0, 0, 0, 2.13, 0.65, 0.8)]]), r, inalt: 3.5, roata: topeste([[cil(r, r, 0.34, 16), "#15161a", M(0, 0, 0, 0, 0, Math.PI / 2)], [cil(0.24, 0.24, 0.36, 10), "#a33", M(0, 0, 0, 0, 0, Math.PI / 2)]]), roti: [[-0.92, -3.4], [0.92, -3.4], [-0.92, 1.9], [0.92, 1.9], [-0.92, 3.05], [0.92, 3.05]], far: topeste([-0.8, 0.8].map((x) => [cil(0.16, 0.16, 0.08, 14), "#fff", M(x, 1.1, -4.77, Math.PI / 2, 0, 0)])), stop: null };
});
export const caruta = () => pastreaza("caruta", () => {
  const lemn = "#8a5a30", P = [[cub, lemn, M(0, 0.95, 0.9, 0, 0, 0, 1.3, 0.08, 2.9)], [cil(0.05, 0.05, 3, 6), "#5d3a1c", M(0, 0.75, -1.4, Math.PI / 2, 0, 0)]];
  for (const x of [-1, 1]) { P.push([cub, lemn, M(x * 0.74, 1.25, 0.9, 0, 0, -x * 0.25, 0.06, 0.6, 2.9), "#b07a44"], [cub, "#2f7a4a", M(x * 0.8, 1.5, 0.9, 0, 0, 0, 0.09, 0.08, 3)]); }
  P.push([bolov(2, 0.12, 3), "#b08a3a", M(0, 1.6, 1, 0, 0, 0, 0.78, 0.62, 1.4), "#e6c463"]);
  P.push([bila, "#2b3a55", M(0, 1.75, -0.45, 0, 0, 0, 0.26, 0.38, 0.22)], [bila, "#e0b08a", M(0, 2.24, -0.48, 0, 0, 0, 0.15)], [cil(0.16, 0.2, 0.2, 10), "#17130f", M(0, 2.4, -0.48)]);
  const cal = [[bila, "#6b3f22", M(0, 1.2, -2.7, 0, 0, 0, 0.34, 0.38, 0.8), "#8f5a34"], [bila, "#6b3f22", M(0, 1.62, -3.45, -0.75, 0, 0, 0.17, 0.2, 0.5)], [bila, "#7a4a2a", M(0, 1.9, -3.85, 0.7, 0, 0, 0.13, 0.15, 0.32)], [bila, "#1d120b", M(0, 1.78, -3.3, -0.75, 0, 0, 0.05, 0.3, 0.42)], [bila, "#1d120b", M(0, 1.0, -1.92, 0.3, 0, 0, 0.07, 0.45, 0.1)], [cub, "#c2243a", M(0, 1.35, -3.12, 0.4, 0, 0, 0.6, 0.5, 0.06)]];
  const picior = topeste([[cil(0.075, 0.05, 0.95, 6), "#5a341c", M(0, -0.45, 0)], [cil(0.07, 0.08, 0.1, 6), "#17130f", M(0, -0.92, 0)]]);
  const spite = [[new THREE.TorusGeometry(0.46, 0.045, 6, 20), "#3a2413", M(0, 0, 0, 0, Math.PI / 2, 0)], [cil(0.08, 0.08, 0.16, 8), "#5d3a1c", M(0, 0, 0, 0, 0, Math.PI / 2)]]; for (let i = 0; i < 5; i++) spite.push([cub, lemn, M(0, 0, 0, (i * Math.PI) / 5, 0, 0, 0.04, 0.9, 0.05)]);
  return { corp: topeste(P.concat(cal)), sticla: null, r: 0.5, inalt: 2.4, roata: topeste(spite), roti: [[-0.78, 0], [0.78, 0], [-0.78, 1.85], [0.78, 1.85]], far: null, stop: null, picior, picioare: [[-0.2, -3.2], [0.2, -3.2], [-0.2, -2.15], [0.2, -2.15]] };
});

/* ─── Animalele și bujorul ─── */
export const oaie = () => pastreaza("oaie", () => { const l = [[bolov(2, 0.12, 5), "#d8cfbe", M(0, 0.72, 0, 0, 0, 0, 0.46, 0.42, 0.66), "#fffaf0"], [bila, "#2e2622", M(0, 0.98, -0.72, 0.5, 0, 0, 0.16, 0.17, 0.26)], [bila, "#fffaf0", M(0, 1.12, -0.6, 0, 0, 0, 0.18, 0.12, 0.17)]]; for (const x of [-0.2, 0.2]) { l.push([bila, "#2e2622", M(x * 1.05, 1.05, -0.66, 0, 0, x * 3, 0.13, 0.05, 0.07)]); for (const z of [-0.36, 0.36]) l.push([cil(0.055, 0.045, 0.5, 6), "#2e2622", M(x, 0.25, z)]); } return topeste(l); });
export const urs = () => pastreaza("urs", () => { const a = "#4a3120", b = "#7a5433", U = [[bolov(2, 0.07, 2), a, M(0, 0.72, 0.1, 0, 0, 0, 0.66, 0.74, 0.62), b], [bolov(2, 0.06, 4), a, M(0, 1.52, -0.12, 0, 0, 0, 0.42, 0.39, 0.4), b], [bila, "#a98257", M(0, 1.43, -0.48, 0, 0, 0, 0.18, 0.15, 0.2)], [bila, "#17110d", M(0, 1.49, -0.67, 0, 0, 0, 0.065, 0.05, 0.05)]]; for (const x of [-1, 1]) U.push([bila, b, M(x * 0.3, 1.85, -0.05, 0, 0, 0, 0.13, 0.14, 0.08)], [bila, "#17110d", M(x * 0.16, 1.62, -0.48, 0, 0, 0, 0.045)], [bila, a, M(x * 0.55, 0.95, -0.3, 0.7, 0, x * 0.3, 0.17, 0.42, 0.19)], [bila, a, M(x * 0.42, 0.22, -0.5, 0, 0, 0, 0.24, 0.2, 0.45)], [bila, "#a98257", M(x * 0.42, 0.24, -0.93, 0, 0, 0, 0.15, 0.15, 0.04)]); return topeste(U); });
export const bujor = () => pastreaza("bujor", () => { const p = [], b = new THREE.SphereGeometry(1, 8, 6); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; p.push([b, "#ff2f7d", M(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0, 0, 0, a, 0.27, 0.2, 0.09), "#ff86b4"]); } p.push([b, "#ffd23c", M(0, 0, 0.05, 0, 0, 0, 0.13, 0.13, 0.1)], [b, "#ffd23c", M(0, 0, -0.05, 0, 0, 0, 0.13, 0.13, 0.1)]); return topeste(p); });

/* ─── Indicatoare: tabla privește spre +z, adică spre șoferul care vine ─── */
export const semn = (ce) => pastreaza("semn" + ce, () => {
  const stalp = (h) => [cil(0.045, 0.045, h, 8), "#b9bec6", M(0, h / 2, 0)], z = (g, q) => { const e = g.clone(); e.translate(0, 0, q); return e; };
  if (ce === "stanga" || ce === "dreapta") {
    const k = ce === "stanga" ? -1 : 1, v = (x) => { const p = [[-0.3, 0.42], [0.02, 0.42], [0.34, 0], [0.02, -0.42], [-0.3, -0.42], [0.02, 0]].map(([a, b]) => [a * k + x, b]); return z(placa(k < 0 ? p.reverse() : p, 0.02), 0.05); };
    return topeste([stalp(1.2), [cub, "#c81e24", M(0, 1.3, 0, 0, 0, 0, 1.9, 1.1, 0.07)], [v(-0.42), "#ffffff", M(0, 1.3, 0)], [v(0.42), "#ffffff", M(0, 1.3, 0)]]);
  }
  const tri = (r) => [0, 1, 2].map((i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / 3; return [Math.cos(a) * r, Math.sin(a) * r]; }), n = "#17171a", o = (x, y, sx, sy) => [bila, n, M(x, 2.05 + y, 0.085, 0, 0, 0, sx, sy, 0.012)];
  const S = { oi: [o(0, -0.04, 0.2, 0.12), o(0.2, 0.05, 0.08, 0.06), o(-0.12, -0.17, 0.025, 0.08), o(0.1, -0.17, 0.025, 0.08)], pietre: [o(-0.12, -0.12, 0.09, 0.08), o(0.08, 0.02, 0.07, 0.06), o(0.16, -0.16, 0.06, 0.05), o(-0.04, 0.18, 0.05, 0.05)], urs: [o(0, -0.06, 0.13, 0.17), o(0, 0.14, 0.1, 0.09), o(-0.09, 0.22, 0.035, 0.035), o(0.09, 0.22, 0.035, 0.035)] }[ce] || [];
  return topeste([stalp(2.1), [z(placa(tri(0.66), 0.04), 0), "#c81e24", M(0, 2.05, 0)], [z(placa(tri(0.5), 0.02), 0.045), "#fffdf2", M(0, 2.05, 0)], ...S]);
});

/* ─── Copaci ─── */
export const brad = (et, sd, jos = "#4d7a3a", sus = "#1c3a24") => { const r = mulberry32(sd), P = [[cil(0.1, 0.16, 1.2, 5), "#4a3526", M(0, 0.5, 0)]]; for (let i = 0; i < et; i++) { const t = i / (et - 1), raza = lerp(1.28, 0.22, Math.pow(t, 0.85)) * (0.9 + r() * 0.2), h = lerp(1.25, 1.0, t), g = new THREE.ConeGeometry(raza, h, 11, 1, true), p = g.attributes.position; for (let q = 0; q < p.count; q++) if (p.getY(q) < 0) { const zi = (q % 12) % 2 ? 1 : 0, f = 0.62 + 0.5 * zi + r() * 0.16; p.setX(q, p.getX(q) * f); p.setZ(q, p.getZ(q) * f); p.setY(q, p.getY(q) - 0.30 * zi - r() * 0.08); } g.computeVertexNormals(); P.push([g, jos, M((r() - 0.5) * 0.08, 0.95 + t * 4.5, (r() - 0.5) * 0.08, 0, i * 1.3, 0), sus]); } return topeste(P); };
/** Fag de toamnă: coroana e aproape albă, culoarea o dă fiecare copac. */
/** Coroană moale: bolovan cu normale de sferă, ca frunzișul să nu pară cioplit. */
const tufa = (det, amp, seed) => { const g = bolov(det, amp, seed), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); } return g; };
export const foios = (sd, n = 4, det = 1) => { const r = mulberry32(sd), P = [[cil(0.09, 0.17, 2.4, 6), "#6a5c50", M(0, 1.1, 0)]]; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), u = i ? 0.75 : 0; P.push([tufa(det, 0.55, sd + i * 3), "#8c8478", M(Math.cos(a) * u, 2.9 + (i ? r() * 1.3 : 1.2), Math.sin(a) * u, r() * 3, r() * 3, 0, i ? 0.95 + r() * 0.25 : 1.3), "#ffffff"]); } return topeste(P); };
export const jneapan = () => topeste([0, 1, 2].map((i) => [tufa(1, 0.55, 40 + i * 7), "#1f3d22", M(Math.cos(i * 2.1) * 0.7, 0.35, Math.sin(i * 2.1) * 0.7, 0, i, 0, 0.95, 0.62, 0.85), "#4f7a3a"]));
export const capita = () => topeste([[bila, "#a9832f", M(0, 1.1, 0, 0, 0, 0, 1.25, 1.35, 1.25), "#e3c25e"], [new THREE.ConeGeometry(1.12, 1.7, 14), "#c9a244", M(0, 2.6, 0), "#ecd07a"], [cil(0.05, 0.05, 4.3, 5), "#6b4a2c", M(0, 2.1, 0)]]);

/* ─── Case ─── */
const acoperis = (w, h, l) => { const g = placa([[-w / 2, 0], [0, h], [w / 2, 0], [w / 2 - 0.25, 0], [0, h - 0.3], [-w / 2 + 0.25, 0]].reverse(), l); g.translate(0, 0, -l / 2); return g; };
const fronton = (w, h, l) => { const g = placa([[-w / 2, 0], [w / 2, 0], [0, h]], l); g.translate(0, 0, -l / 2); return g; };
export function cabana(w, h, l, et, zapada) {
  const P = [[cub, "#8d867c", M(0, 0.1, 0, 0, 0, 0, w + 0.4, 1.8, l + 0.4)], [cub, "#5f3a1f", M(0, 1 + h / 2, 0, 0, 0, 0, w, h, l), "#8a5a30"], [fronton(w, w * 0.62, l - 0.1), "#7a4d29", M(0, 1 + h, 0)], [acoperis(w + 2, w * 0.62 + 0.75, l + 1.8), zapada ? "#dbe5f0" : "#7a2d22", M(0, 0.62 + h, 0), zapada ? "#ffffff" : "#a3402d"], [cub, "#8d867c", M(w * 0.22, h + w * 0.55 + 1, l * 0.2, 0, 0, 0, 0.8, 2.2, 0.8)]];
  for (let i = 0; i < h * 2.2; i++) P.push([cub, "#4a2c17", M(0, 1.2 + i * 0.45, 0, 0, 0, 0, w + 0.08, 0.05, l + 0.08)]);
  const fe = [];
  for (let e = 0; e < et; e++) for (let i = 0; i < 3; i++) for (const p of [-1, 1]) { const x = (i - 1) * w * 0.3, y = 2.1 + e * 2.5; P.push([cub, "#efe2c8", M(x, y, p * (l / 2 + 0.03), 0, 0, 0, 1.12, 1.36, 0.08)]); fe.push([cub, "#ffffff", M(x, y, p * (l / 2 + 0.07), 0, 0, 0, 0.86, 1.1, 0.06)]); P.push([cub, "#c2243a", M(x, y - 0.78, p * (l / 2 + 0.16), 0, 0, 0, 1.1, 0.2, 0.26)]); }
  P.push([cub, "#6b4222", M(0, 3.4, l / 2 + 0.7, 0, 0, 0, w + 0.6, 0.12, 1.4)]); for (let i = 0; i <= 14; i++) P.push([cub, "#8a5a30", M(-w / 2 + (i * w) / 14, 3.85, l / 2 + 1.35, 0, 0, 0, 0.09, 0.8, 0.07)]); P.push([cub, "#9a6838", M(0, 4.28, l / 2 + 1.35, 0, 0, 0, w + 0.5, 0.1, 0.14)]);
  return { g: topeste(P), f: topeste(fe) };
}
/** Biserică de lemn din Maramureș, cu turla ascuțită. */
export const biserica = () => pastreaza("biserica", () => { const d = "#3a281b", s = "#5a4231", P = [[cub, "#8d867c", M(0, 0.2, 0, 0, 0, 0, 6.6, 1.2, 13)], [cub, d, M(0, 2.3, 0, 0, 0, 0, 6, 3.6, 12.4), "#6b4a30"], [acoperis(9, 3.2, 14.6), s, M(0, 3.2, 0), "#7a6250"], [acoperis(6.6, 5.4, 13.6), s, M(0, 4.6, 0), "#7a6250"], [fronton(6, 4.6, 12), d, M(0, 4.1, 0)], [cub, d, M(0, 9.6, 3.6, 0, 0, 0, 2.6, 6.4, 2.6), "#6b4a30"], [cub, "#7a5a3c", M(0, 12.6, 3.6, 0, 0, 0, 3.3, 1.5, 3.3)], [new THREE.ConeGeometry(2.4, 2.4, 4), s, M(0, 14.4, 3.6, 0, Math.PI / 4, 0)], [new THREE.ConeGeometry(1.15, 13, 8), s, M(0, 20.6, 3.6), "#7a6250"], [cub, "#e6c463", M(0, 27.9, 3.6, 0, 0, 0, 0.12, 1.9, 0.12)], [cub, "#e6c463", M(0, 28.2, 3.6, 0, 0, 0, 0.9, 0.12, 0.12)], [cub, "#1b120b", M(0, 2, 6.25, 0, 0, 0, 1.3, 2.4, 0.1)]]; for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) P.push([new THREE.ConeGeometry(0.34, 2.6, 6), s, M(x, 14.6, 3.6 + z)]); return topeste(P); });
/** Babele: ciuperci de stâncă. */
export const babe = () => pastreaza("babe", () => { const a = "#7d7468", b = "#b3a893", o = (x, z, h, s) => [[bolov(2, 0.3, x + 9), a, M(x, h * 0.35, z, 0, 0, 0, 1.0 * s, h * 0.5, 0.9 * s), b], [bolov(2, 0.35, x + 3), a, M(x + 0.2, h * 0.95, z, 0, 0, 0, 2.0 * s, h * 0.24, 1.7 * s), b], [bolov(1, 0.3, x + 5), a, M(x - 0.1, h * 0.72, z, 0, 0, 0, 1.4 * s, h * 0.12, 1.2 * s), b]]; return topeste([...o(0, 0, 5.4, 1.1), ...o(4.6, 1.2, 4.2, 0.95), ...o(-3.8, 1.8, 3.4, 0.8)]); });
export { acoperis, placa, forma };
