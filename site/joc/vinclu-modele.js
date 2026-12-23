// ==== Vinclu — modelele: jucători articulați, copaci, case, litere (v1, 23.12.2026) ====
// Doar geometrie făcută din cod, fără fișiere externe. Convenție: un jucător cu h = 0 privește spre −z, talpa e la y = 0.
import * as THREE from "../lib/three-r188.js";
import { mulberry32, clamp, lerp, treapta } from "./vinclu.js?v=1";

const V3 = THREE.Vector3;
export const C = (h) => new THREE.Color(h);
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz));

/** Piese topite într-un singur mesh: [geometrie, culoare jos sau null dacă o are pe vârfuri, matrice, culoare sus]. */
export function topeste(piese) {
  let total = 0; const gs = piese.map(([g]) => { const q = g.index ? g.toNonIndexed() : g.clone(); total += q.attributes.position.count; return q; });
  const p = new Float32Array(total * 3), n = new Float32Array(total * 3), c = new Float32Array(total * 3), t = new THREE.Color(); let o = 0;
  piese.forEach(([, cul, m, cul2], j) => {
    const g = gs[j], A = g.attributes.position, K = g.attributes.color, a = C(cul || "#ffffff"), b = cul2 ? C(cul2) : a; g.computeBoundingBox(); const bb = g.boundingBox;
    for (let i = 0; i < A.count; i++) { if (K && !cul) t.setRGB(K.getX(i), K.getY(i), K.getZ(i)); else { t.copy(a); if (cul2) t.lerp(b, (A.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y)); } c.set([t.r, t.g, t.b], (o + i) * 3); }
    if (m) g.applyMatrix4(m); p.set(A.array.subarray(0, A.count * 3), o * 3); n.set(g.attributes.normal.array.subarray(0, A.count * 3), o * 3); o += A.count;
  });
  const r = new THREE.BufferGeometry(); r.setAttribute("position", new THREE.BufferAttribute(p, 3)); r.setAttribute("normal", new THREE.BufferAttribute(n, 3)); r.setAttribute("color", new THREE.BufferAttribute(c, 3)); return r;
}
/** Tub cu secțiuni eliptice: [y, rx, rz, deplasare z]. `cul(u, y)` dă culoarea fiecărui vârf (u = 0 în față). */
export function tub(inele, cul, seg = 14) {
  const p = [], c = [], ix = [], t = typeof cul === "function" ? null : C(cul), n = inele.length;
  inele.forEach(([y, rx, rz, oz = 0], i) => { for (let j = 0; j < seg; j++) { const u = (j / seg) * Math.PI * 2; p.push(Math.sin(u) * rx, y, oz - Math.cos(u) * rz); const k = t || cul(u, y); c.push(k.r, k.g, k.b); if (i < n - 1) { const a = i * seg + j, b = i * seg + ((j + 1) % seg), d = a + seg, e = b + seg; ix.push(a, b, d, b, e, d); } } });
  for (const [i, sus] of [[0, 0], [n - 1, 1]]) { const [y, , , oz = 0] = inele[i], v = p.length / 3, k = t || cul(0, y); p.push(0, y, oz); c.push(k.r, k.g, k.b); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); if (sus) ix.push(a, b, v); else ix.push(b, a, v); } }
  if (inele[0][0] < inele[n - 1][0]) for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const cub = new THREE.BoxGeometry(1, 1, 1), bila = new THREE.SphereGeometry(1, 12, 9), cil = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);

/* ─── Jucătorii ─── */
const PIELE = ["#e8b48c", "#d99a6c", "#c98458", "#f0c4a0", "#a8683f"], PAR = ["#2a1a12", "#4b2e1a", "#7a4a22", "#1a1a1e", "#a8763a"];
/** Semne ale echipelor din basme: scară, piele, păr, barbă, coarne, urechi, tichie. */
const NEAM = {
  "PIT": { s: 0.93, barba: "#e9e2d2", tichie: "#c0392b" }, "IEP": { urechi: "#f2efe6", lungi: 1 }, "MOȘ": { barba: "#f1eee6", par: "#e8e4da" }, "CĂP": { s: 1.05, piele: "#a9b36a", par: "#3a3f1a" }, "VÂR": { urechi: "#5a4a3c", barba: "#4a3a2e" }, "IEL": { par: "#e6d9a8", coada: 1 },
  "SPÂ": { chel: 1 }, "STR": { piele: "#c3ccd0", par: "#15161a" }, "SCO": { par: "#5b2a86", coada: 1 }, "COR": { banda: "#e8794a", barba: "#3a2618" }, "SOL": { barba: "#d9dcea", par: "#d9dcea" }, "PEȘ": { piele: "#8fc7b8", chel: 1 },
  "URI": { s: 1.06, barba: "#7a3f1e", par: "#7a3f1e" }, "PRI": { urechi: "#3c3a30", par: "#3c3a30" }, "BAL": { piele: "#8fbf7a", coarne: "#e9dfb8", chel: 1 }, "MUM": { par: "#3f5a2c", coada: 1 }, "CRI": { piele: "#cfe2ee", par: "#f4fbff" }, "LUP": { urechi: "#e6ebf0", par: "#e6ebf0" },
  "GER": { barba: "#f4fbff", par: "#cfe8f6", banda: "#d2453c" }, "BAB": { par: "#f0f2f6", coada: 1 }, "ZOR": { piele: "#e2a06a", coarne: "#5a1f17" }, "AMU": { piele: "#b98aa6", coarne: "#2c0f24" }, "NOP": { piele: "#8e9ad0", coarne: "#d8def8" }, "BȘC": { piele: "#7aa05a", coarne: "#f7c23c", chel: 1, s: 1.05 },
};
const amestec = (a, b, f) => a.clone().lerp(b, f);
/** Desenul tricoului, pe vârfuri: 0 = uni cu umeri, 1 = mâneci și piept brodat, 2 = dungi, 3 = romburi de scoarță. */
function desen(k) {
  const [a, , d] = k.c.map(C), alb = amestec(a, C("#ffffff"), 0.12), jos = amestec(a, C("#000000"), 0.12);
  return (u, y) => { const f = clamp((y - 0.02) / 0.52, 0, 1), x = Math.sin(u), baza = amestec(jos, alb, f);
    if (k.model === 1) return Math.abs(x) < 0.30 && Math.cos(u) > 0 && y > 0.12 ? d : baza; if (k.model === 2) return Math.floor((u / (Math.PI * 2)) * 12 + 0.5) % 2 ? d : baza;
    if (k.model === 3) return Math.abs(((y * 7) % 1) - 0.5) * 2 + Math.abs((((u / (Math.PI * 2)) * 8 + 8) % 1) - 0.5) * 2 < 0.62 ? d : baza; return y > 0.44 ? d : baza; };
}
const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abfgcd" };
function numar(n, culoare) {
  const l = [], t = 0.026, w = 0.085, h = 0.085, s = String(n);
  [...s].forEach((ch, i) => { const x = (i - (s.length - 1) / 2) * 0.135, b = (cx, cy, sx, sy) => l.push([cub, culoare, M(x + cx, 0.30 + cy, 0.132, 0, 0, 0, sx, sy, 0.02)]); for (const q of SEG[ch]) ({ a: () => b(0, h, w + t, t), g: () => b(0, 0, w + t, t), d: () => b(0, -h, w + t, t), f: () => b(-w / 2, h / 2, t, h + t), b: () => b(w / 2, h / 2, t, h + t), e: () => b(-w / 2, -h / 2, t, h + t), c: () => b(w / 2, -h / 2, t, h + t) })[q](); });
  return l;
}
const tine = new Map(); const pastreaza = (k, f) => { if (!tine.has(k)) tine.set(k, f()); return tine.get(k); };

/** kit: {cheie, c: [tricou, șort, detaliu], model, neam, portar}. `v` schimbă fața și numărul. */
function parti(kit, v) {
  return pastreaza(`${kit.cheie}|${v}`, () => {
    const r = mulberry32(v * 91 + kit.cheie.length * 7 + 3), N = NEAM[kit.neam] || {}, piele = N.piele || PIELE[Math.floor(r() * PIELE.length)], par = N.par || PAR[Math.floor(r() * PAR.length)], [tri, sort, det] = kit.c, dz = desen(kit), alb = "#f4f2ea", ghete = ["#1a1a1f", "#f4f4f4", "#e8452f", "#29b6c9"][Math.floor(r() * 4)], pc = C(piele), tc = C(tri);
    // trunchiul: de la talie la gât
    const tors = [[tub([[0, 0.135, 0.098], [0.06, 0.150, 0.104], [0.20, 0.160, 0.112], [0.34, 0.186, 0.122], [0.44, 0.192, 0.116], [0.50, 0.168, 0.100], [0.535, 0.090, 0.072], [0.55, 0.066, 0.062]], dz, 24), null], [tub([[0.53, 0.054, 0.056], [0.60, 0.050, 0.054], [0.64, 0.05, 0.054]], pc), null], [new THREE.TorusGeometry(0.064, 0.013, 6, 16), det, M(0, 0.545, 0, Math.PI / 2, 0, 0)], ...numar(kit.nr?.[v] ?? 2 + ((v * 3) % 21), det === tri ? "#ffffff" : det)];
    const bazin = topeste([[tub([[0.05, 0.148, 0.106], [-0.02, 0.166, 0.118], [-0.10, 0.176, 0.128], [-0.17, 0.165, 0.122], [-0.20, 0.12, 0.09]], C(sort), 18), null], [tub([[0.052, 0.150, 0.107], [0.028, 0.156, 0.111]], C(det), 18), null]]);
    // capul, cu față, păr și semnele neamului
    const cap = [[tub([[0.0, 0.040, 0.045, -0.012], [0.025, 0.062, 0.070, -0.016], [0.07, 0.077, 0.088, -0.010], [0.13, 0.083, 0.096, 0], [0.18, 0.079, 0.094, 0.004], [0.225, 0.058, 0.070, 0.008], [0.245, 0.024, 0.030, 0.010]], pc, 18), null],
      [bila, piele, M(0, 0.098, -0.098, 0, 0, 0, 0.013, 0.021, 0.018)], ...[-1, 1].flatMap((s) => [[bila, piele, M(s * 0.084, 0.11, 0.004, 0, 0, 0, 0.012, 0.026, 0.017)], [bila, "#ffffff", M(s * 0.031, 0.124, -0.083, 0, 0, 0, 0.0135, 0.0095, 0.009)], [bila, "#1c130e", M(s * 0.031, 0.124, -0.0905, 0, 0, 0, 0.0065, 0.0075, 0.004)], [cub, N.chel ? "#3a2618" : par, M(s * 0.031, 0.146, -0.090, 0, 0, s * -0.12, 0.036, 0.008, 0.012)]]), [cub, "#8a4038", M(0, 0.058, -0.089, 0, 0, 0, 0.036, 0.007, 0.01)]];
    if (!N.chel) { const h = 0.008 + r() * 0.02, sp = r() < 0.5; cap.push([tub([[0.10, 0.066, 0.050, 0.050], [0.135, 0.090, 0.072, 0.034], [0.175, 0.092, 0.099, 0.011], [0.215, 0.076 + h, 0.090, 0.008], [0.250 + h, 0.046, 0.054, sp ? -0.012 : 0.008], [0.262 + h, 0.016, 0.02, sp ? -0.018 : 0.01]], C(par), 18), null]); }
    if (N.coada) cap.push([tub([[0.17, 0.03, 0.03, 0.10], [0.10, 0.034, 0.03, 0.135], [-0.02, 0.028, 0.024, 0.140], [-0.10, 0.008, 0.008, 0.130]], C(par), 10), null]);
    if (N.barba || (!N.piele && r() < 0.22)) cap.push([tub([[0.088, 0.080, 0.062, -0.030], [0.050, 0.074, 0.070, -0.036], [0.012, 0.050, 0.052, -0.046], [N.barba && v % 2 ? -0.06 : -0.018, 0.014, 0.016, -0.052]], C(N.barba || par), 14), null], [cub, N.barba || par, M(0, 0.077, -0.097, 0, 0, 0, 0.062, 0.014, 0.014)]);
    if (N.coarne) for (const s of [-1, 1]) cap.push([new THREE.ConeGeometry(0.018, 0.10, 8), N.coarne, M(s * 0.055, 0.262, -0.01, -0.25, 0, -s * 0.45)]);
    if (N.urechi) for (const s of [-1, 1]) cap.push([new THREE.ConeGeometry(0.030, N.lungi ? 0.20 : 0.085, 8), N.urechi, M(s * 0.05, N.lungi ? 0.32 : 0.262, 0.01, 0, 0, -s * 0.22, 1, 1, 0.55)]);
    if (N.tichie) cap.push([tub([[0.178, 0.095, 0.105, 0.004], [0.21, 0.086, 0.096, 0.004], [0.30, 0.046, 0.052, 0.02], [0.37, 0.008, 0.008, 0.055]], C(N.tichie), 14), null]);
    if (N.banda || kit.banda) cap.push([tub([[0.158, 0.0985, 0.108, 0.006], [0.172, 0.101, 0.1115, 0.007], [0.190, 0.100, 0.110, 0.008]], C(N.banda || kit.banda), 18), null]);
    const man = kit.model === 1 ? C(det) : amestec(tc, C("#ffffff"), 0.06), lung = kit.portar, manusa = kit.manusi || "#f4f4f0";
    const brat = tub([[0.045, 0.030, 0.036], [0.025, 0.060, 0.062], [-0.05, 0.062, 0.062], [-0.15, 0.056, 0.057], [-0.175, 0.055, 0.056], [-0.18, 0.040, 0.041], [-0.30, 0.036, 0.037]], (u, y) => (lung || y > -0.177 ? (y < -0.15 && !lung ? C(det) : man) : pc), 12);
    const ante = topeste([[tub([[0.02, 0.036, 0.037], [-0.06, 0.040, 0.041], [-0.20, 0.028, 0.030], [-0.255, 0.024, 0.026]], lung ? man : pc, 10), null], lung ? [bila, manusa, M(0, -0.325, -0.006, 0, 0, 0, 0.062, 0.088, 0.040)] : [bila, piele, M(0, -0.30, -0.004, 0, 0, 0, 0.034, 0.055, 0.024)], ...(lung ? [[bila, manusa, M(0, -0.30, -0.045, 0, 0, 0, 0.024, 0.045, 0.026)], [cil(0.034, 0.036, 0.05), det, M(0, -0.245, 0)]] : [[bila, piele, M(0, -0.285, -0.026, 0, 0, 0, 0.011, 0.028, 0.012)]])]);
    const coapsa = tub([[0.05, 0.085, 0.092], [-0.05, 0.098, 0.104], [-0.17, 0.100, 0.106], [-0.235, 0.099, 0.105], [-0.24, 0.072, 0.078], [-0.34, 0.060, 0.066], [-0.44, 0.052, 0.058]], (u, y) => (y > -0.237 ? (y < -0.20 ? C(det) : C(sort)) : pc), 14);
    const jamb = C(tri === "#f4efe4" ? det : tri), gamba = topeste([[tub([[0.03, 0.052, 0.056, 0], [-0.03, 0.054, 0.056, 0.002], [-0.06, 0.055, 0.060, 0.006], [-0.075, 0.057, 0.064, 0.008], [-0.15, 0.056, 0.068, 0.014], [-0.28, 0.041, 0.047, 0.006], [-0.38, 0.034, 0.038, 0], [-0.42, 0.036, 0.042, 0]], (u, y) => (y > -0.045 ? pc : y > -0.10 ? C(det) : jamb), 14), null], [bila, ghete, M(0, -0.455, -0.060, 0, 0, 0, 0.044, 0.040, 0.128)], [cub, ghete, M(0, -0.475, 0.035, 0, 0, 0, 0.066, 0.05, 0.07)], [cub, alb, M(0, -0.490, -0.055, 0, 0, 0, 0.074, 0.014, 0.225)]]);
    return { tors: topeste(tors), bazin, cap: topeste(cap), brat, ante, coapsa, gamba, s: N.s || 1 };
  });
}

const L = { coapsa: 0.44, gamba: 0.49, umar: 0.205, brat: 0.29, ante: 0.33 };
export class Jucator {
  constructor(kit, v, material) {
    const P = parti(kit, v), g = (geo, x = 0, y = 0, z = 0, pe) => { const o = new THREE.Group(); o.position.set(x, y, z); if (geo) { const m = new THREE.Mesh(geo, material); m.castShadow = true; m.receiveShadow = true; o.add(m); } if (pe) pe.add(o); return o; };
    this.kit = kit.cheie; this.v = v; this.s = P.s; this.afara = new THREE.Group(); this.rad = g(null, 0, 0, 0, this.afara); this.rad.scale.setScalar(P.s);
    this.baz = g(P.bazin, 0, 0.94, 0, this.rad); this.tors = g(P.tors, 0, 0.03, 0, this.baz); this.cap = g(P.cap, 0, 0.60, 0, this.tors); this.cap.rotation.order = "YXZ";
    this.br = [-1, 1].map((s) => g(P.brat, s * L.umar, 0.455, 0, this.tors)); this.an = this.br.map((b) => g(P.ante, 0, -L.brat, 0, b));
    this.co = [-1, 1].map((s) => g(P.coapsa, s * 0.088, -0.05, 0, this.baz)); this.ga = this.co.map((b) => g(P.gamba, 0, -L.coapsa, 0, b));
    this.t = Math.random() * 9; this.aer = 0;
  }
  /** Unghiuri: b = [umăr înainte, umăr lateral, cot], c = [șold înainte, șold lateral, genunchi]; primul e stânga. */
  pune({ b, c, tors = [0, 0, 0], cap = [0, 0], jos = 0, rad = [0, 0, 0] }, f = 1, sol = true) {
    const q = (o, a, v) => { o.rotation[a] = lerp(o.rotation[a], v, f); };
    for (const i of [0, 1]) { const s = i ? 1 : -1; q(this.br[i], "x", b[i][0]); q(this.br[i], "z", s * b[i][1]); q(this.br[i], "y", 0); q(this.an[i], "x", b[i][2]); q(this.an[i], "z", 0); q(this.co[i], "x", c[i][0]); q(this.co[i], "z", s * c[i][1]); q(this.ga[i], "x", -c[i][2]); }
    q(this.tors, "x", tors[0]); q(this.tors, "y", tors[1]); q(this.tors, "z", tors[2]); q(this.cap, "x", cap[0]); q(this.cap, "y", cap[1]); let y = 0.94 - jos; // talpa mai joasă atinge mereu pământul, oricât s-ar îndoi genunchii
    if (sol) y = Math.max(...[0, 1].map((i) => { const h = this.co[i].rotation.x; return Math.cos(this.co[i].rotation.z) * (0.05 + L.coapsa * Math.cos(h) + 0.497 * Math.cos(h + this.ga[i].rotation.x)); }));
    this.baz.position.y = sol ? y : lerp(this.baz.position.y, y, f); q(this.rad, "x", rad[0]);
  }
  /** Mâna i merge spre punctul din lume `tinta`: două oase, cotul îndoit cât trebuie. */
  mana(i, tinta) {
    const b = this.br[i], t = this.tors; t.updateWorldMatrix(true, false); const p = t.worldToLocal(Jucator.v1.copy(tinta)).sub(b.position), d = clamp(p.length(), 0.12, L.brat + L.ante - 0.01), A = L.brat, B = L.ante, cot = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1)), umar = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1));
    p.normalize(); b.quaternion.setFromUnitVectors(Jucator.jos, p); b.quaternion.multiply(Jucator.q1.setFromAxisAngle(Jucator.ax, -umar)); this.an[i].rotation.set(cot, 0, 0);
  }
}
Jucator.v1 = new V3(); Jucator.jos = new V3(0, -1, 0); Jucator.ax = new V3(1, 0, 0); Jucator.q1 = new THREE.Quaternion();

const alearga = (f, v) => { const A = clamp(v / 5.2, 0, 1.1), s = Math.sin(f), c = Math.cos(f), g = (x) => (0.18 + 1.25 * Math.max(0, x)) * A + 0.05; return { b: [[-0.75 * s * A, 0.12, 0.35 + 1.0 * A], [0.75 * s * A, 0.12, 0.35 + 1.0 * A]], c: [[0.85 * s * A + 0.12 * A, 0.02, g(c)], [-0.85 * s * A + 0.12 * A, 0.02, g(-c)]], tors: [-0.24 * A, 0.18 * s * A, 0], cap: [0.16 * A, -0.12 * s * A], jos: 0.035 * A + 0.025 * A * Math.cos(2 * f) }; };
const stai = (t) => ({ b: [[0.06 + 0.03 * Math.sin(t * 1.7), 0.10, 0.22], [0.02 + 0.03 * Math.sin(t * 1.5 + 1), 0.10, 0.26]], c: [[0.03, 0.05, 0.06], [-0.03, 0.05, 0.05]], tors: [-0.03 + 0.012 * Math.sin(t * 1.9), 0, 0], cap: [0.02, 0.12 * Math.sin(t * 0.6)], jos: 0.004 });
const mixP = (a, b, f) => { const m = (x, y) => (Array.isArray(x) ? x.map((q, i) => m(q, y[i])) : lerp(x, y, f)); return { b: m(a.b, b.b), c: m(a.c, b.c), tors: m(a.tors, b.tors), cap: m(a.cap, b.cap), jos: m(a.jos || 0, b.jos || 0) }; };

/** Așază un jucător după starea lui din simulare. `final`: 1 bucurie, −1 supărare, 0 nimic. */
export function animeaza(F, a, dt, final = 0, tF = 0) {
  F.t += dt; F.afara.position.set(a.x, a.y, a.z); F.afara.rotation.set(0, 0, 0); F.rad.rotation.y = -a.h; let P, f = Math.min(1, dt * 16);
  const semn = a.semn || 0;
  if (final > 0 && (a.rol === "erou" || a.rol === "coleg")) {
    const t = Math.max(0, tF - 0.25 - (F.v % 3) * 0.12), s = Math.abs(Math.sin(t * 5.2)); F.afara.position.y = a.y + s * 0.34 * treapta(0, 0.3, t);
    P = { b: [[2.7 + 0.25 * Math.sin(t * 9), 0.35, 0.35], [2.7 + 0.25 * Math.cos(t * 9), 0.35, 0.35]], c: [[0.25 * s, 0.10, 0.6 * s], [0.1 * s, 0.10, 0.75 * s]], tors: [0.10, 0, 0], cap: [0.25, 0], jos: 0.03 };
  } else if (final < 0 && (a.rol === "erou" || a.rol === "coleg") && tF > 0.35) P = { b: [[2.35, 0.55, 2.15], [2.35, 0.55, 2.15]], c: [[0.05, 0.08, 0.1], [0, 0.08, 0.08]], tors: [-0.12, 0, 0], cap: [-0.25, 0], jos: 0.01 };
  else if (final > 0 && a.rol === "tragator" && tF > 0.3) { P = alearga(tF * 9, 4); P.b = [[2.6, 0.5, 0.2], [2.6, 0.5, 0.2]]; F.rad.rotation.y = -a.h + treapta(0.3, 0.8, tF) * 2.6; }
  else if (a.poza === "zid") P = { b: [[0.42, -0.30, 0.62], [0.42, -0.30, 0.62]], c: [[0.06, 0.03, 0.12], [0.06, 0.03, 0.12]], tors: [-0.10, 0, 0], cap: [-0.05, 0], jos: 0.02 };
  else if (a.poza === "sare") { P = { b: [[0.42, -0.30, 0.62], [0.42, -0.30, 0.62]], c: [[0.10, 0.03, 0.55], [0.02, 0.03, 0.65]], tors: [0.02, 0, 0], cap: [0.08, 0], jos: -0.02 }; }
  else if (a.poza === "fuge" || (a.poza === "elan" && a.v > 0.5)) {
    P = alearga(a.faza * 2.5, a.v); const k = a.poza === "elan" ? treapta(0.55, 1, a.elanF ?? 0) : 0;
    if (k) P = mixP(P, { b: [[-0.2, 1.15, 0.3], [0.5, 0.35, 0.8]], c: [[0.15, 0.04, 0.35], [-0.95, 0.06, 1.55]], tors: [-0.05, 0.35, 0.1], cap: [-0.25, -0.2], jos: 0.05 }, k);
    if (semn) { P.tors = [P.tors[0], P.tors[1] + semn * -0.55, P.tors[2] - semn * 0.22]; P.cap = [P.cap[0], semn * -0.6]; }
  } else if (a.poza === "sut") {
    const t = a.tp, k = treapta(0, 0.10, t), j = treapta(0.28, 0.75, t); f = Math.min(1, dt * 30);
    P = mixP(mixP({ b: [[-0.2, 1.15, 0.3], [0.5, 0.35, 0.8]], c: [[0.15, 0.04, 0.35], [-0.6, 0.06, 1.2]], tors: [-0.05, 0.35, 0.1], cap: [-0.25, -0.2], jos: 0.05 }, { b: [[0.9, 0.7, 0.4], [-0.8, 0.6, 0.4]], c: [[-0.12, 0.04, 0.25], [1.25, -0.05, 0.22]], tors: [0.12, -0.35, 0], cap: [-0.05, 0.1], jos: 0.03 }, k), stai(F.t), j);
  } else if (a.poza === "cap") { const t = a.tp, k = treapta(0, 0.12, t); P = mixP({ b: [[0.9, 0.9, 0.7], [0.9, 0.9, 0.7]], c: [[-0.35, 0.08, 0.9], [-0.15, 0.08, 0.7]], tors: [0.30, 0, 0], cap: [0.35, 0], jos: 0 }, { b: [[-0.5, 0.8, 0.6], [-0.5, 0.8, 0.6]], c: [[0.25, 0.08, 0.4], [0.15, 0.08, 0.3]], tors: [-0.45, 0, 0], cap: [-0.45, 0], jos: 0 }, k); f = Math.min(1, dt * 26); }
  else if (a.poza === "tackle") P = { b: [[0.6, 1.2, 0.3], [-0.9, 0.8, 0.3]], c: [[1.35, 0.1, 0.1], [0.55, 0.3, 1.3]], tors: [0.45, 0.2, 0], cap: [-0.4, 0], jos: 0.62 };
  else { P = a.v > 0.7 ? alearga(a.faza * 2.5, a.v) : stai(F.t); if (a.rol === "coleg" && a.v <= 0.7) P.b[1] = [2.75, 0.25, 0.15]; }
  F.pune(P, f, a.poza !== "tackle");
}
/** Portarul: `P` din simulare are mâinile (x, y) și picioarele (fx, fy); corpul se întinde între ele. */
export function animeazaPortar(F, P, dt, { gol = 0, prins = false} = {}) {
  F.t += dt; const dx = P.x - P.fx, dy = P.y - P.fy, incl = Math.atan2(dx, Math.max(0.05, dy + 0.35)), s = treapta(0.30, 0.95, Math.abs(incl)), l = Math.hypot(dx, dy) || 1, mers = clamp(Math.abs(P.vx || 0) * (1 - s), 0, 3);
  const L0 = 2.02 * F.s, rx = lerp(P.fx + dx * 0.35, P.x - (dx / l) * L0, s), ry = lerp(P.fy, P.y - (dy / l) * L0, s), a = lerp(incl * 0.30, Math.atan2(dx, dy), s);
  F.afara.position.set(rx, Math.max(s * 0.12, ry), P.z); F.afara.rotation.set(0, 0, -a); F.rad.rotation.y = Math.PI;
  const lat = Math.sign(dx) || 1, g = { b: [[0.9, 0.5, 0.7], [0.9, 0.5, 0.7]], c: [[0.55, 0.16, 0.95], [0.55, 0.16, 0.95]], tors: [-0.32, 0, 0], cap: [0.25, 0], jos: 0.13 };
  if (mers > 0.3) { const w = Math.sin(F.t * 13); g.c = [[0.45 + 0.25 * w, 0.22, 0.85], [0.45 - 0.25 * w, 0.22, 0.85]]; }
  const z = { b: [[2.9, 0.1, 0.1], [2.9, 0.1, 0.1]], c: lat > 0 ? [[0.55, 0.05, 0.9], [-0.12, 0.10, 0.15]] : [[-0.12, 0.10, 0.15], [0.55, 0.05, 0.9]], tors: [0.05, 0, 0], cap: [0.15, 0], jos: 0 }; let q = mixP(g, z, s);
  if (gol > 0.7) q = mixP(q, { b: [[0.5, 0.2, 0.3], [0.5, 0.2, 0.3]], c: [[0.9, 0.1, 1.5], [0.9, 0.1, 1.5]], tors: [-0.5, 0, 0], cap: [-0.6, 0], jos: 0.3 * (1 - s) }, treapta(0.7, 1.3, gol)); F.pune(q, Math.min(1, dt * 18), s < 0.25);
  if (gol < 0.7) { const d = prins ? 0.09 : 0.13; for (const i of [0, 1]) { const w = (i ? -1 : 1); F.mana(i, Jucator.v2.set(P.x + w * d * Math.cos(a), P.y - (prins ? 0.02 : 0) + w * d * -Math.sin(a) * 1, P.z + (prins ? 0.12 : 0.22))); } }
}
Jucator.v2 = new V3();

/* ─── Spectatorii: un corp mic, instanțiat de mii de ori ─── */
export function spectator() {
  const g = topeste([[tub([[0, 0.17, 0.12], [0.25, 0.20, 0.13], [0.48, 0.20, 0.12], [0.56, 0.07, 0.06]], C("#ffffff"), 7), null], [new THREE.IcosahedronGeometry(0.115, 1), "#d9a17a", M(0, 0.68, 0)], ...[-1, 1].map((s) => [cil(0.045, 0.05, 0.42, 5), "#ffffff", M(s * 0.23, 0.40, -0.05, 0.35, 0, s * 0.25)])]);
  const n = g.attributes.position.count, p = new Float32Array(n); for (let i = 0; i < n; i++) p[i] = g.attributes.color.getY(i) < 0.9 ? 1 : 0; g.setAttribute("piele", new THREE.BufferAttribute(p, 1)); return g;
}

/* ─── Decor ─── */
const umfla = (det, amp, seed) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + amp * (Math.sin(x * 4.1 + seed) * Math.cos(z * 3.7 - seed) + 0.6 * Math.sin(y * 7.3 + x * 5 + seed * 2)); p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return g; };
export const foios = (cul = ["#4f7a2c", "#86a83c"], seed = 1) => { const r = mulberry32(seed), l = [[cil(0.16, 0.24, 2.4, 7), "#6b4a30", M(0, 1.2, 0)]]; for (let i = 0; i < 7; i++) { const u = r() * 6.3, d = i ? 0.95 : 0; l.push([umfla(2, 0.10, i + seed), cul[0], M(Math.cos(u) * d, 3.2 + r() * 1.5 + (i ? 0 : 0.7), Math.sin(u) * d, 0, r() * 6, 0, 1.05 + r() * 0.5, 0.95 + r() * 0.4), cul[1]]); } return topeste(l); };
export const mar = () => { const r = mulberry32(5), l = [[cil(0.13, 0.22, 1.6, 7), "#5f4530", M(0, 0.8, 0)]]; for (let i = 0; i < 6; i++) { const u = i * 1.05, d = i ? 0.8 : 0; l.push([umfla(2, 0.10, i), "#3f6a26", M(Math.cos(u) * d, 2.1 + r() * 0.7 + (i ? 0 : 0.5), Math.sin(u) * d, 0, r() * 6, 0, 0.95 + r() * 0.35, 0.8 + r() * 0.3), "#7da038"]); } for (let i = 0; i < 26; i++) { const u = r() * 6.3, v = r() * 1.6 - 0.5, d = 1.72 * Math.cos(v * 0.8); l.push([new THREE.IcosahedronGeometry(1, 1), r() < 0.4 ? "#ffc62e" : "#d9322b", M(Math.cos(u) * d, 2.35 + v, Math.sin(u) * d, 0, 0, 0, 0.09)]); } return topeste(l); };
export const plop = () => topeste([[cil(0.12, 0.2, 1.6, 6), "#6b5238", M(0, 0.8, 0)], [umfla(3, 0.08, 4), "#3f6b2a", M(0, 5.2, 0, 0, 0, 0, 0.95, 4.4), "#8fa644"], [umfla(2, 0.12, 9), "#4b7a30", M(0.25, 3.8, 0.1, 0, 1, 0, 0.8, 2.8), "#9aae4c"]]);
export const brad = (zap = false) => { const l = [[cil(0.10, 0.18, 1.2, 6), "#4d3626", M(0, 0.5, 0)]]; for (let i = 0; i < 6; i++) { const f = i / 5, y = 1.0 + f * 4.6; l.push([new THREE.ConeGeometry(lerp(1.5, 0.38, f), lerp(1.75, 1.1, f), 9), zap ? "#3f6a5a" : "#1d4a34", M(0, y + 0.5, 0, 0.03 * (i % 2 ? 1 : -1), i, 0.03), zap ? "#f4f9ff" : "#4a8054"]); } return topeste(l); };
export const casa = (per = "#f3ead6", acop = "#a5472c", brau = "#2f7fae", zap = false) => { const a = zap ? "#f2f7fc" : acop, s = new THREE.Shape(); s.moveTo(-2.7, 0); s.lineTo(0, 2.0); s.lineTo(2.7, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 6.8, bevelEnabled: false }); g.translate(0, 0, -3.4); const l = [[cub, per, M(0, 1.25, 0, 0, 0, 0, 4.4, 2.5, 6)], [cub, brau, M(0, 0.25, 0, 0, 0, 0, 4.5, 0.5, 6.1)], [g, a, M(0, 2.45, 0)], [cub, "#8a5a3a", M(1.1, 3.9, -1.2, 0, 0, 0, 0.5, 1.5, 0.5)], [cub, "#5a3420", M(0, 1.0, 3.02, 0, 0, 0, 0.9, 2.0, 0.08)]]; for (const [x, z, r] of [[-1.35, 3.02, 0], [1.35, 3.02, 0], [2.22, -1.5, 1], [2.22, 1.5, 1], [-2.22, -1.5, 1], [-2.22, 1.5, 1]]) l.push([cub, brau, M(x, 1.45, z, 0, 0, 0, r ? 0.08 : 0.95, 1.15, r ? 0.95 : 0.08)], [cub, "#ffdc8a", M(x * 1.005, 1.45, z * 1.006, 0, 0, 0, r ? 0.1 : 0.7, 0.9, r ? 0.7 : 0.1)]); return topeste(l); };
export const biserica = (zap = false) => { const t = zap ? "#eef4fa" : "#5d4636"; return topeste([[cub, "#7d5a3c", M(0, 1.8, 0, 0, 0, 0, 4.2, 3.6, 8)], [new THREE.ConeGeometry(4.6, 3.4, 4), t, M(0, 5.2, 0, 0, Math.PI / 4, 0, 0.9, 1, 1.45)], [cub, "#6d4d33", M(0, 6.2, -2.4, 0, 0, 0, 1.9, 4.2, 1.9)], [cub, "#8a6644", M(0, 8.6, -2.4, 0, 0, 0, 2.5, 0.9, 2.5)], [new THREE.ConeGeometry(1.75, 6.6, 8), t, M(0, 12.2, -2.4)], [cub, "#e8c25a", M(0, 16.2, -2.4, 0, 0, 0, 0.1, 1.5, 0.1)], [cub, "#e8c25a", M(0, 16.4, -2.4, 0, 0, 0, 0.7, 0.1, 0.1)]]); };
export const capita = () => topeste([[tub([[-0.3, 1.25, 1.25], [0.5, 1.42, 1.42], [1.3, 1.25, 1.25], [2.1, 0.8, 0.8], [2.8, 0.3, 0.3], [3.05, 0.06, 0.06]], (u, y) => amestec(C("#a87c30"), C("#ecca70"), clamp(y / 3 + 0.08 * Math.sin(u * 7), 0, 1)), 12), null], [cil(0.05, 0.05, 3.6, 5), "#6b4a30", M(0, 1.8, 0)]]);
export const far = () => { const l = []; for (let i = 0; i < 6; i++) l.push([cil(lerp(2.0, 1.45, (i + 1) / 6), lerp(2.0, 1.45, i / 6), 3, 20), i % 2 ? "#c8332b" : "#f6f1e6", M(0, 1.5 + i * 3, 0)]); l.push([cil(2.1, 2.1, 0.35, 20), "#2b3442", M(0, 18.2, 0)], [cil(1.1, 1.1, 2.0, 16), "#ffe9a8", M(0, 19.3, 0)], [new THREE.ConeGeometry(1.5, 1.5, 20), "#c8332b", M(0, 21.1, 0)], [cil(3.6, 5.2, 1.6, 9), "#8c8678", M(0, -0.4, 0)]); return topeste(l); };
export const turn = (h = 34) => { const l = [[cil(4.0, 4.8, h, 18), "#5b5470", M(0, h / 2, 0), "#8d83a6"], [cil(5.0, 4.1, 2.2, 18), "#6e6588", M(0, h + 1, 0)], [new THREE.ConeGeometry(5.4, 11, 18), "#6e2030", M(0, h + 7.4, 0), "#b8474a"], [bila, "#ffd45c", M(0, h + 13.4, 0, 0, 0, 0, 0.7)]]; for (let i = 0; i < 12; i++) l.push([cub, "#7d7396", M(Math.cos(i * 0.5236) * 4.7, h + 2.5, Math.sin(i * 0.5236) * 4.7, 0, -i * 0.5236, 0, 0.8, 1, 1.1)]); return topeste(l); };
export const corabie = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(2.2, 2.4, 0.2, 5.4); s.lineTo(0, 0); const v = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); return topeste([[tub([[0, 0.5, 2.0], [0.5, 0.95, 2.9], [0.9, 1.05, 3.3]], C("#7a4a2c"), 14), null], [cil(0.07, 0.09, 6.4, 6), "#5b3a24", M(0, 3.6, 0)], [v, "#fbf3df", M(0, 1.2, 0.1, 0, Math.PI / 2, 0)], [v, "#e8794a", M(0, 1.3, -0.1, 0, -Math.PI / 2, 0, 0.8)]]); };

/* ─── Litere din pătrate, pentru panourile de pe margine: 5 × 7 ─── */
const LITERE = { A: "0E11111F111111", C: "0F10101010100F", D: "1E11111111111E", E: "1F10101E10101F", G: "0F10101311110F", I: "0E04040404040E", L: "1010101010101F", M: "111B1515111111", N: "11191513111111", O: "0E11111111110E", P: "1E11111E101010", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404", U: "1111111111110E", V: "11111111110A04", ".": "0000000000000C", " ": "00000000000000" };
export function scris(text) { const l = []; [...text].forEach((c, i) => { const g = LITERE[c] || LITERE[" "]; for (let r = 0; r < 7; r++) { const b = parseInt(g.slice(r * 2, r * 2 + 2), 16); for (let k = 0; k < 5; k++) if (b & (16 >> k)) l.push([i * 6 + k, 6 - r]); } }); return { puncte: l, lat: text.length * 6 - 1 }; }
