// ==== Vinclu — fazele de joc: portar, zid, fundași, coechipieri (v1, 23.12.2026) ====
// Logică pură, fără DOM: aceeași simulare rulează în pagină și în Node.
// La gol vine evenimentul „gol”, altfel „rezultat”. O minge respinsă poate intra totuși: „gol” are ultimul cuvânt.
// O fază e un obiect J; pas(J, cmd, dt) o duce mai departe, iar J.ev strânge ce s-a întâmplat de la ultima golire.
import { PAS, SUB, R, POARTA, mulberry32, clamp, lerp, treapta, gauss, mingeNoua, pasMinge, lovesteCapsula, traiectorie, rezolva, prezice, camera, proiecteaza, peplan, citesteGest } from "./vinclu.js?v=1";

/** Limitele de viteză ale șutului, pe fiecare fel de fază (m/s). */
export const VITEZE = { libera: [17.5, 32], penalty: [15, 30], contra: [14, 31], corner: [17.5, 27] };
export const ABIL0 = { forta: 0, efect: 0, precizie: 0, reflex: 0 };
export const NUME_FAZA = { libera: "Lovitură liberă", penalty: "Penalty", contra: "Contraatac", corner: "Corner", aparaLibera: "Aperi o lovitură liberă", aparaPenalty: "Aperi un penalty", aparaSut: "Aperi un șut" };
export const eAparare = (tip) => tip.startsWith("apara");
const PORTAR0 = { reactie: 0.3, viteza: 3.4, citire: 0.3, ghici: 0.5 };
const om = (rol, x, z, extra = {}) => ({ rol, x, z, y: 0, h: 0, v: 0, poza: "stai", tp: 0, faza: 0, ...extra });
const spre = (a, x, z) => Math.atan2(x - a.x, -(z - a.z));     // direcția privirii: 0 = spre poartă (−z)

/** spec: {tip, x, z, zid, sare, portar, fundasi, vf, parte, viteza, efect}; o: {seed, abil, med} */
export function fazaNoua(spec, { seed = 1, abil = ABIL0, med = { vreme: "senin", vantX: 0, vantZ: 0 } } = {}) {
  const r = mulberry32(seed), J = { tip: spec.tip, spec, r, abil: { ...ABIL0, ...abil }, med, t: 0, tz: 0, stare: "tinteste", minge: mingeNoua(spec.x, R, spec.z), oameni: [], ev: [], rezultat: null, gol: null, sut: null, aparare: eAparare(spec.tip), tGata: 0, maxDev: 0, atinsBara: false, cap: false, lipita: null };
  J.portar = { ...PORTAR0, ...spec.portar, x0: 0, z: 0.45, fx: 0, fy: 0, x: 0, y: 1.05, vx: 0, vy: 0, tinta: null, raza: 0.21, plonjon: false, tP: 0 };
  const P = J.portar, b = J.minge;
  if (spec.tip === "libera") {
    const s = Math.abs(b.x) > 1.5 ? Math.sign(b.x) : r() < 0.5 ? -1 : 1, tx = s * 2.35, D = Math.hypot(tx - b.x, b.z), ux = (tx - b.x) / D, uz = -b.z / D;
    J.erou = om("erou", b.x - 0.75, b.z + 2.1); J.oameni.push(J.erou);
    const n = spec.zid || 0; for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 0.54, a = om("zid", b.x + ux * 9.15 - uz * q, b.z + uz * 9.15 + ux * q, { sare: spec.sare || 0, tS: 0.10 + r() * 0.06 }); a.h = spre(a, b.x, b.z); a.poza = "zid"; J.oameni.push(a); }
    P.x0 = n ? -s * 0.95 : clamp(b.x * 0.05, -0.4, 0.4);
  } else if (spec.tip === "penalty") { J.erou = om("erou", b.x - 0.9, b.z + 2.4); J.oameni.push(J.erou); P.z = 0.12; const c = r() < P.ghici; J.ghici = c; J.latura = r() < 0.5 ? -1 : 1; }
  else if (spec.tip === "contra") {
    J.erou = om("erou", b.x - 0.3, b.z + 0.7, { poza: "fuge", v: 5.6 }); J.oameni.push(J.erou);
    const n = spec.fundasi || 1; for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1, a = om("fundas", b.x + s * (4.5 + r() * 2.5) + (i > 1 ? s * 2 : 0), b.z - 7.5 - r() * 4 - i * 1.5, { poza: "fuge", vmax: (spec.vf || 4.2) * (0.94 + r() * 0.12), tR: 0.95 + r() * 0.3 }); J.oameni.push(a); }
  } else if (spec.tip === "corner") {
    const s = spec.parte || 1; b.x = s * 33.4; b.z = 0.6; J.erou = om("erou", b.x + s * 1.6, b.z - 0.5); J.oameni.push(J.erou);
    const loc = [[-2.6, 8.2], [0.4, 6.6], [3.1, 8.6]]; loc.forEach(([x, z], i) => J.oameni.push(om("coleg", x * -s + (r() - 0.5), z + 2.2 + r() * 1.4, { tx: x * -s, tz: z, id: i })));
    for (let i = 0; i < (spec.fundasi || 2); i++) { const [x, z] = [[0.9, 7.6], [-2.2, 8.6], [3.0, 9.2], [-0.4, 9.8]][i % 4]; J.oameni.push(om("fundas", x * -s + (r() - 0.5), z + (r() - 0.5), { vmax: spec.vf || 3.6, tR: spec.tR || 0.5 })); }
    P.x0 = s * 0.5;
    for (const a of J.oameni) a.h = spre(a, b.x, b.z);
  } else {
    // aperi tu: adversarul își alege de la început locul, viteza și efectul
    J.erou = om("tragator", b.x - 0.8, b.z + 3.2); J.oameni.push(J.erou);
    J.asteapta = 1.5 + r() * 0.9; P.z = spec.tip === "aparaPenalty" ? 0.15 : 0.5; P.raza = (spec.raza || 0.33) + 0.012 * J.abil.reflex; P.viteza = 5.9 + 0.5 * J.abil.reflex; P.vreau = { x: 0, y: 1.05 };
    const pe = spec.tip === "aparaPenalty", colt = clamp((spec.colt ?? 0.5) + (r() - 0.5) * 0.35, 0.1, 1), lat = r() < 0.5 ? -1 : 1;
    J.plan = { x: lat * lerp(0.6, 3.25, colt), y: 0.3 + r() * lerp(1.0, 1.8, colt), v: (spec.viteza || 22) * (0.95 + r() * 0.1), efect: clamp((spec.efect || 0) * (r() * 2 - 1) * 1.6, -1, 1) };
    J.semn = pe ? (r() < (spec.sincer ?? 0.9) ? Math.sign(J.plan.x) : -Math.sign(J.plan.x)) : 0;
  }
  P.x = P.fx = P.x0;
  if (J.erou && spec.tip !== "contra") J.erou.h = spre(J.erou, b.x, b.z);
  return J;
}

/** Planul vertical pe care se țintește: linia porții sau, la corner, careul din fața coechipierilor. */
export function planTinta(J) {
  if (J.tip !== "corner") return { x: 0, z: 0, rx: 1, rz: 0 };
  const b = J.minge, D = Math.hypot(b.x, b.z - 7.2); return { x: 0, z: 7.2, rx: -(7.2 - b.z) / D, rz: -b.x / D };
}
export const limiteTinta = (J) => (J.tip === "corner" ? { latMax: 5.5, yMax: 3.6 } : { latMax: 4.6, yMax: 3.2 });
export const tintaInitiala = (J) => (J.tip === "corner" ? [0, 2.2] : [0, 1.3]);

/** Camera de joc. În portret câmpul se deschide cât să încapă poarta. */
export function cameraFazei(J, w, h, b = J.minge) {
  const a = w / h;
  if (J.aparare) { const d = a < 0.8 ? 7.4 : 5.6, tv = Math.max(0.36, (4.35 / (d + 0.4)) / a); return camera({ x: 0, y: 1.9 + (a < 0.8 ? 0.5 : 0), z: -d }, { x: J.minge.x * 0.12, y: 1.45, z: 4 }, tv, w, h); }
  const cor = J.tip === "corner", tx = cor ? 0 : b.x * (J.tip === "contra" ? 0.25 : 0.1), tz = cor ? 7.2 : 0, D = Math.hypot(tx - b.x, tz - b.z), ux = (tx - b.x) / D, uz = (tz - b.z) / D;
  const sp = cor ? 6.5 : J.tip === "contra" ? 6.4 : 5.4, sus = cor ? 2.9 : J.tip === "contra" ? 2.35 : 1.95, p = { x: b.x - ux * sp - uz * 0.35, y: sus, z: b.z - uz * sp + ux * 0.35 };
  const jum = cor ? 7 : POARTA.sl + 1.15 + Math.abs(b.x) * 0.10, tv = clamp((jum / (D + sp)) / a, cor ? 0.30 : 0.32, 1.05);
  // înclinarea: mingea stă în partea de jos a ecranului, ca degetul să aibă loc să tragă în sus
  const jos = Math.atan2(sus - 0.1, sp) - Math.atan(tv * (a < 0.8 ? 0.52 : 0.66)), k = Math.min(jos, 0.30);
  return camera(p, { x: p.x + ux * 10, y: p.y - Math.tan(k) * 10, z: p.z + uz * 10 }, tv, w, h);
}

/** Cere șutul. `I`: {lat, y, efect, forta}. Lovitura pleacă după un elan scurt. */
export function suteaza(J, I) {
  if (J.stare !== "tinteste" || J.aparare) return false;
  J.intentie = { lat: I.lat, y: Math.max(0.12, I.y), efect: clamp(I.efect, -1, 1), forta: clamp(I.forta, 0, 1) };
  J.stare = "elan"; J.elan = J.tip === "contra" ? 0.10 : 0.30; J.elan0 = J.elan; J.erou.poza = "elan"; J.erou.tp = 0; J.erou.dx = J.erou.x; J.erou.dz = J.erou.z; return true;
}
/** Unde va trece mingea prin dreptul mănușilor, după cum zboară acum (fără efect: inelul alunecă dacă mingea se curbează). Apare cu `semnal` secunde după șut. */
export function undeVine(J) {
  const b = J.minge, pz = J.portar.z; if (!J.aparare || J.stare !== "zbor" || J.rezultat || J.tz < (J.spec.semnal || 0) || b.vz > -3) return null;
  const q = { ...b, wx: 0, wy: 0, wz: 0 }, h = 1 / 90; let t = 0; while (q.z > pz && t < 1.6) { pasMinge(q, h, J.med, []); t += h; }   // cu tot cu săritura din pământ
  return { x: clamp(q.x, -3.7, 3.7), y: clamp(q.y, R, 2.6), z: pz, t };
}
/** De la ce forță încolo mingea scapă de sub control. */
export const pragForta = (abil) => 0.80 + 0.03 * (abil.precizie || 0);
export function vitezaSut(J, forta) {
  const [a, b] = VITEZE[J.tip], sus = b + 0.9 * J.abil.forta, D = J.tip === "corner" ? 0 : Math.hypot(J.minge.x, J.minge.z);
  return lerp(Math.min(sus - 3, Math.max(a, 12 + 0.42 * D)), sus, forta);      // oricât de moale, mingea ajunge măcar până la poartă
}
function loveste(J) {
  const I = J.intentie, b = J.minge, pl = planTinta(J), r = J.r, v = vitezaSut(J, I.forta), prag = pragForta(J.abil), D = Math.hypot(pl.x + pl.rx * I.lat - b.x, pl.z + pl.rz * I.lat - b.z);
  const s = (0.10 + 0.95 * Math.max(0, (I.forta - prag) / 0.2)) * (D / 20) * (1 - 0.13 * J.abil.precizie), lat = I.lat + gauss(r) * s, y = Math.max(0.12, I.y + gauss(r) * s * 0.7);
  const c = rezolva(b, { x: pl.x + pl.rx * lat, y, z: pl.z + pl.rz * lat }, v, I.efect, J.med, { rot: 62 + 5 * J.abil.efect, top: J.tip === "corner" ? 4 : 16 });
  porneste(J, c, v, I.efect);
  if (J.tip === "corner") centrare(J);
}
function porneste(J, c, v, efect) {
  const b = J.minge; Object.assign(b, c); J.stare = "zbor"; J.tz = 0; J.sut = { v, efect, x: b.x, y: b.y, z: b.z, dist: Math.hypot(b.x, b.z), dx: b.vx, dz: b.vz };
  J.ev.push({ tip: "sut", v, x: b.x, z: b.z }); if (J.erou) { J.erou.poza = "sut"; J.erou.tp = 0; }
  const P = J.portar; P.tR = J.tip === "penalty" ? -1 : P.reactie; P.tV = 0;
  if (J.tip === "penalty") { const q = proiectie(J, P, 1), h = clamp(q.x, -3, 3), bine = Math.sign(h) || 1; P.salt = { x: (J.ghici ? bine : -bine) * (Math.abs(h) < 0.9 && J.ghici ? 0.3 : 2.4), y: J.ghici ? lerp(0.8, clamp(q.y, 0.3, 2.3), clamp(P.citire * 1.8, 0, 1)) : 0.85 }; P.viteza *= 1.55 + 0.45 * P.citire; P.tV = 0.5; }
}

/* ─── Centrarea: cine ajunge primul la minge, la înălțimea capului ─── */
function centrare(J) {
  const tr = traiectorie(J.minge, J.med, 3.2), P = J.portar; J.capete = []; let best = null;
  const prinde = (a, react, v, y0, y1, zona) => { for (const q of tr) { if (q.t < 0.35 || q.y < y0 || q.y > y1 || (zona && !zona(q))) continue; const d = Math.hypot(q.x - a.x, q.z - a.z); if (d <= Math.max(0, q.t - react) * v + 0.35) return { ...q, lux: Math.max(0, q.t - react) * v + 0.35 - d }; } return null; };
  const teren = (q) => q.z > 0.3 && Math.abs(q.x) < 12;
  for (const a of J.oameni) {
    if (a.rol === "coleg") { const q = prinde(a, 0.15, J.spec.vc || 5.2, 1.35, 2.35, (p) => teren(p) && p.z < 14); if (q) { a.la = q; if (!best || q.t < best.q.t) best = { a, q }; } }
    if (a.rol === "fundas") { const q = prinde(a, a.tR, a.vmax, 1.3, 2.4, teren); if (q) { a.la = q; if (!best || q.t < best.q.t - 0.02) best = { a, q }; } }
  }
  const q = prinde({ x: P.x0, z: P.z }, P.reactie + 0.25, P.viteza * 0.85, 0.4, 2.7, (p) => p.z > 0.2 && p.z < 4.6 && Math.abs(p.x) < 4.2); if (q && (!best || q.t < best.q.t - 0.05)) best = { a: P, q };
  if (best?.a.rol === "coleg") {                                  // duel aerian: un fundaș ajuns lângă coechipier îl poate întrece
    const rival = J.oameni.find((a) => a.rol === "fundas" && Math.hypot(best.q.x - a.x, best.q.z - a.z) - Math.max(0, best.q.t - a.tR) * a.vmax < 0.9);
    if (rival) { rival.la = { ...best.q }; if (J.r() < (J.spec.duel || 0)) best = { a: rival, q: best.q }; else best.q.lux *= 0.4; }
  }
  J.intalnire = best;
  for (const a of J.oameni) if (a.rol === "coleg" && !a.la) { const c = tr.reduce((m, p) => (Math.abs(p.y - 2) + (p.t < 0.5 ? 9 : 0) + Math.hypot(p.x - a.x, p.z - a.z) * 0.3 < Math.abs(m.y - 2) + (m.t < 0.5 ? 9 : 0) + Math.hypot(m.x - a.x, m.z - a.z) * 0.3 ? p : m)); a.la = { ...c, rateaza: true }; }
}
function lovituraDeCap(J) {
  const { a, q } = J.intalnire, b = J.minge, r = J.r; J.intalnire = null;
  if (a === J.portar) { J.ev.push({ tip: "prinsa", x: b.x, y: b.y }); Object.assign(b, { vx: 0, vy: 0, vz: 0 }); J.lipita = "portar"; J.portar.x = b.x; J.portar.y = b.y; J.portar.z = b.z; J.portar.fx = b.x; termina(J, "parat", 1.1); return; }
  a.poza = "cap"; a.tp = 0;
  if (a.rol === "fundas") { J.ev.push({ tip: "respinge", x: b.x, y: b.y }); const s = Math.sign(b.x) || 1; Object.assign(b, { vx: s * (5 + r() * 4), vy: 4, vz: 11 + r() * 4, wx: 0, wy: 0, wz: 0 }); termina(J, "respins", 1.3); return; }
  // calitatea lovirii: înălțime bună, timp să se așeze, distanță mică
  const bun = clamp(1 - Math.abs(q.y - 1.95) / 0.75, 0, 1) * 0.55 + clamp(q.lux / 1.4, 0, 1) * 0.45, D = Math.hypot(q.x, q.z), P = J.portar, parte = Math.abs(P.x) > 0.25 ? -Math.sign(P.x) : -Math.sign(q.x) || 1, s = lerp(1.8, 0.55, bun) * (D / 8) * (1 - 0.08 * J.abil.precizie);
  const tinta = { x: parte * 2.45 + gauss(r) * s, y: Math.max(0.15, 0.75 + gauss(r) * s * 0.8), z: 0 }, c = rezolva({ ...b, wx: 0, wy: 0, wz: 0 }, tinta, 12.5 + 5 * bun, 0, J.med, { top: 0 });
  J.cap = true; J.calitate = bun; Object.assign(b, c); J.sut = { v: 12.5 + 5 * bun, efect: 0, x: b.x, y: b.y, z: b.z, dist: D, dx: b.vx, dz: b.vz }; J.tz = 0; J.ev.push({ tip: "cap", x: b.x, y: b.y, bun }); P.tR = P.reactie * 0.42; P.tV = 0.3; P.viteza *= 1.25 + 1.2 * P.citire; P.citire = 1;
}

/* ─── Portarul: își duce mâinile spre locul unde crede că ajunge mingea ─── */
/** Din curbură vede doar partea `citire`: de aceea efectul îl păcălește. */
const proiectie = (J, P, citire = P.citire) => prezice(J.minge, J.med, P.z, citire);
function mutaPortar(J, dt, vreau) {
  const P = J.portar, dx = vreau.x - P.x, dy = vreau.y - P.y, d = Math.hypot(dx, dy); P.tV = Math.min(1, (P.tV || 0) + dt / (J.aparare ? 0.07 : 0.16));
  const v = d > 0.001 ? Math.min(P.viteza * P.tV, d / dt) : 0; P.vx = d > 0.001 ? (dx / d) * v : 0; P.vy = d > 0.001 ? (dy / d) * v : 0; P.x += P.vx * dt; P.y += P.vy * dt;
  // picioarele: pășesc sub mâini cât mingea e departe, apoi rămân în urmă și corpul se întinde în plonjon
  const L = 1.95; let lx = P.x - P.fx, ly = P.y - P.fy, l = Math.hypot(lx, ly);
  if (Math.abs(lx) < 0.9 && !P.plonjon) P.fx += clamp(lx, -1, 1) * Math.min(1, dt * 3.2); else if (Math.abs(lx) > 1.15) P.plonjon = true;
  lx = P.x - P.fx; ly = P.y - P.fy; l = Math.hypot(lx, ly); if (l > L) { P.fx += (lx * (l - L)) / l; P.fy = Math.max(0, P.fy + (ly * (l - L)) / l); }
  if (!P.plonjon) P.fy = Math.max(0, P.fy - dt * 4); else { P.tP += dt; if (Math.abs(P.x - P.fx) < 0.6) { P.plonjon = false; P.tP = 0; } }
}
function portar(J, dt) {
  const P = J.portar;
  if (J.lipita === "portar") { const b = J.minge; b.x = P.x; b.y = Math.max(R, P.y); b.z = P.z + 0.16; P.y = Math.max(0.35, P.y - dt * 1.2); P.x += P.vx * dt; P.vx *= 0.94; P.fx += (P.x - P.fx) * dt; return; }
  if (J.aparare) { const v = J.vreau || P.vreau, x = clamp(v.x, -3.5, 3.5), y = clamp(v.y, 0.22, 2.5); mutaPortar(J, dt, { x, y }); return; }
  if (J.stare !== "zbor" || (J.tip === "corner" && !J.cap)) {
    if (J.tip === "corner" && J.intalnire?.a === P && J.tz > P.reactie) { const q = J.intalnire.q; mutaPortar(J, dt, { x: q.x, y: Math.min(q.y, 2.35) }); P.z += clamp(q.z - P.z, -dt * 4, dt * 4); return; }
    const cx = J.tip === "contra" ? clamp(J.minge.x * 0.18, -1.5, 1.5) : P.x0; if (J.tip === "contra") { const z = clamp(lerp(5.2, 0.6, treapta(10, 26, J.minge.z)) * (P.iese ?? 1), 0.45, 5.5); P.z += clamp(z - P.z, -dt * 2.2, dt * 2.2); }
    P.x += (cx + Math.sin(J.t * 2.3) * 0.12 - P.x) * Math.min(1, dt * 4); P.fx = P.x; P.y = 1.05 + Math.sin(J.t * 4.6) * 0.03; P.fy = 0; return;
  }
  if (J.tz < P.tR) return;
  if (J.rezultat && J.rezultat !== "gol") { P.y = Math.max(0.3, P.y - dt * 2); return; }
  const b = J.minge; if (b.z < P.z - 0.3 || b.plasa) { P.y = Math.max(0.28, P.y - dt * 2.4); P.fy = Math.max(0, P.fy - dt * 2); return; }
  if (!(J.tick > J.tz)) { J.tick = J.tz + 0.07; const p = proiectie(J, P); P.tinta = Math.abs(p.x) > 4.5 || p.y > 3.0 ? { x: clamp(p.x, -1.2, 1.2), y: 1.3, lasa: true } : { x: clamp(p.x, -3.45, 3.45), y: clamp(p.y, 0.2, 2.48) }; }
  let t = P.tinta; if (P.salt && J.tz < 0.16) t = P.salt; else if (P.salt && !J.ghici) t = { x: lerp(P.salt.x, t.x, 0.25), y: t.y };
  mutaPortar(J, dt, t);
}

/* ─── Contactele mingii cu oamenii ─── */
function contacte(J) {
  const b = J.minge, P = J.portar;
  if (!J.lipita && !b.plasa && Math.abs(b.z - P.z) < 0.9) {
    const v0 = Math.hypot(b.vx, b.vy, b.vz), d = Math.hypot(b.x - P.x, b.y - P.y);
    const m = lovesteCapsula(b, P.x, P.y, P.z + 0.12, P.x, P.y, P.z + 0.1, P.raza, 0.22, P.vx * 0.5, P.vy * 0.5, 0);
    if (m) {
      const prinde = v0 < (J.aparare ? 21 : 19) && d < P.raza * 0.85 + 0.03 + (J.aparare ? clamp((21 - v0) / 6, 0, 1) * 0.22 : 0);   // o minge moale atinsă de mănușile tale e prinsă, nu scapă în poartă
      if (prinde) { J.lipita = "portar"; J.ev.push({ tip: "prinsa", x: b.x, y: b.y }); Object.assign(b, { vx: 0, vy: 0, vz: 0 }); }
      else { b.vx += (Math.sign(b.x - P.fx) || 1) * (2 + m * 0.10); b.vy += 1.2; if (d < P.raza * 0.95 + 0.05) b.vz = Math.abs(b.vz) * 0.5 + 1.5; J.ev.push({ tip: "respinsa", x: b.x, y: b.y, forta: m }); }
      if (!J.rezultat) termina(J, "parat", 1.2); return;
    }
    // corpul, de la picioare la umeri
    const ux = lerp(P.fx, P.x, 0.8), uy = Math.max(0.2, lerp(P.fy, P.y, 0.8) + (P.plonjon ? 0 : 0.3)), k = lovesteCapsula(b, P.fx, P.fy + 0.12, P.z, ux, uy, P.z, 0.16, 0.25);
    if (k) { b.vz = Math.abs(b.vz) * 0.4 + 1; J.ev.push({ tip: "respinsa", x: b.x, y: b.y, forta: k }); if (!J.rezultat) termina(J, "parat", 1.2); return; }
  }
  if (J.tz > 0.05) for (const a of J.oameni) {
    if (a === J.erou || a.rol === "coleg" || (J.tip === "corner")) continue; if (Math.abs(a.z - b.z) > 0.8 || Math.abs(a.x - b.x) > 0.8) continue;
    const k = lovesteCapsula(b, a.x, a.y + 0.15, a.z, a.x, a.y + 1.66, a.z, 0.23, 0.3); if (k > 0.5) { J.ev.push({ tip: "zid", x: b.x, y: b.y, z: b.z, forta: k }); a.lovit = 1; if (!J.rezultat) termina(J, "zid", 1.2); }
  }
}
function termina(J, rez, dupa) { J.rezultat = rez; J.tGata = J.t + dupa; J.ev.push({ tip: "rezultat", rez }); }

/* ─── Oamenii care aleargă ─── */
function alearga(a, x, z, v, dt) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), p = Math.min(d, v * dt); if (d > 1e-4) { a.x += (dx / d) * p; a.z += (dz / d) * p; } const vr = p / dt; a.v = lerp(a.v, vr, Math.min(1, dt * 10)); a.faza += vr * dt; if (d > 0.05) { let q = Math.atan2(dx, -dz) - a.h; q = Math.atan2(Math.sin(q), Math.cos(q)); a.h += q * Math.min(1, dt * 9); } return d; }
function oameni(J, dt) {
  const b = J.minge;
  for (const a of J.oameni) {
    a.tp += dt;
    if (a.rol === "zid") { if (J.stare === "zbor" && a.sare) { const t = J.tz - a.tS, T = 0.62; a.y = t > 0 && t < T ? a.sare * 4 * (t / T) * (1 - t / T) : 0; a.poza = t > 0 && t < T ? "sare" : "zid"; } }
    else if (a.rol === "fundas" && J.tip === "contra") {
      if (J.t > a.tR && !J.rezultat) { if (J.stare === "zbor") { a.v *= 1 - dt * 2; a.x += Math.sin(a.h) * a.v * dt; a.z -= Math.cos(a.h) * a.v * dt; } else { alearga(a, b.x + (J.portar.x - b.x) * 0.06, b.z - 1.4, a.vmax, dt); if (J.stare === "tinteste" && Math.hypot(a.x - b.x, a.z - b.z) < 0.95) { J.stare = "zbor"; J.tz = 0; b.vx = (r2(J) - 0.5) * 8; b.vz = 8; b.vy = 1; a.poza = "tackle"; a.tp = 0; J.ev.push({ tip: "deposedat", x: b.x, z: b.z }); termina(J, "pierdut", 1.1); } } } else a.v *= 0.95;
    } else if (J.tip === "corner" && (a.rol === "coleg" || a.rol === "fundas")) {
      if (J.stare === "zbor" && a.la && a.poza !== "cap") { if (J.tz > (a.rol === "coleg" ? 0.12 : a.tR)) { alearga(a, a.la.x, a.la.z, a.rol === "coleg" ? J.spec.vc || 5.2 : a.vmax, dt); a.poza = a.v > 0.8 ? "fuge" : "stai"; const rest = a.la.t - J.tz; if (rest < 0.22 && rest > -0.35 && a.la.y > 1.85 && !J.cap) { a.y = Math.max(0, (a.la.y - 1.85) * (1 - Math.pow((rest) / 0.3, 2))); } else a.y = Math.max(0, a.y - dt * 3); } }
      else if (J.stare !== "zbor") { a.poza = "stai"; a.x += Math.sin(J.t * 1.7 + a.z * 3) * 0.12 * dt; } else if (a.poza === "cap") a.y = Math.max(0, a.y - dt * 2.2);
    } else if (a === J.erou && a.poza === "sut") { a.x += Math.sin(a.h) * 1.4 * Math.exp(-a.tp * 4) * dt; a.z -= Math.cos(a.h) * 1.4 * Math.exp(-a.tp * 4) * dt; }
  }
}
const r2 = (J) => J.r();

/** Înaintează faza cu dt. cmd: {sut, maini}. */
export function pas(J, cmd = {}, dt = PAS) {
  if (J.stare === "gata") return J; J.t += dt; const b = J.minge, E = J.erou;
  if (cmd.maini) J.vreau = cmd.maini;
  if (cmd.sut) suteaza(J, cmd.sut);
  if (J.tip === "contra" && (J.stare === "tinteste" || J.stare === "elan")) {   // conduce mingea spre poartă
    const v = J.spec.fuga || 5.4, tx = clamp(b.x * 0.5, -3, 3), d = Math.hypot(tx - b.x, b.z - 3); b.vx = ((tx - b.x) / d) * v; b.vz = (-(b.z - 3) / d) * v; b.x += b.vx * dt; b.z += b.vz * dt; b.wx = b.vz / R; b.wz = -b.vx / R;
    E.x = b.x - 0.28 - (b.vx / v) * 0.6; E.z = b.z + 0.62; E.h = Math.atan2(b.vx, -b.vz); E.v = v; E.faza += v * dt;
    if (J.stare === "tinteste" && b.z < 7.2) { J.ev.push({ tip: "prinsa", x: b.x, y: b.y }); J.stare = "zbor"; J.portar.x = b.x; J.portar.z = b.z - 0.4; J.portar.y = 0.35; J.lipita = "portar"; E.poza = "stai"; termina(J, "pierdut", 1.1); }
  }
  if (J.stare === "elan") {
    J.elan -= dt; if (J.tip !== "contra") { const f = 1 - Math.max(0, J.elan) / J.elan0, k = f * f * 0.35 + f * 0.65, l = J.tip === "corner" ? 0.35 : 0.42, ux = Math.sin(E.h), uz = -Math.cos(E.h); E.x = lerp(E.dx, b.x - ux * l - 0.2 * Math.cos(E.h), k); E.z = lerp(E.dz, b.z - uz * l - 0.2 * Math.sin(E.h), k); E.v = 5; E.faza += 5 * dt; }
    if (J.elan <= 0) loveste(J);
  } else if (J.aparare && J.stare === "tinteste") {
    const rest = J.asteapta - J.t; if (rest < 0.75) { if (E.poza !== "elan") { E.poza = "elan"; E.tp = 0; E.dx = E.x; E.dz = E.z; } const f = 1 - Math.max(0, rest) / 0.75, h = E.h; E.x = lerp(E.dx, b.x - Math.sin(h) * 0.42, f); E.z = lerp(E.dz, b.z + Math.cos(h) * 0.42, f); E.v = 4.4; E.faza += 4.4 * dt; E.semn = J.semn * treapta(0, 0.4, f); }
    if (rest <= 0) { const p = J.plan, c = rezolva(b, { x: p.x, y: p.y, z: 0 }, p.v, p.efect, J.med, { rot: 70 }); porneste(J, c, p.v, p.efect); J.tinta = { x: p.x, y: p.y }; }
  }
  oameni(J, dt); portar(J, dt);
  if (J.stare === "zbor") {
    J.tz += dt;
    if (J.intalnire && J.tz >= J.intalnire.q.t) lovituraDeCap(J);
    if (!J.lipita) {
      const x0 = b.x, ev0 = J.ev.length; pasMinge(b, dt, J.med, J.ev); if (!b.plasa) contacte(J);
      if (J.sut && !b.plasa && !J.rezultat) { const s = J.sut, l = Math.hypot(s.dx, s.dz) || 1, dev = ((b.x - s.x) * -s.dz + (b.z - s.z) * s.dx) / l; if (Math.abs(dev) > Math.abs(J.maxDev)) J.maxDev = dev; }
      for (let i = ev0; i < J.ev.length; i++) {
        const e = J.ev[i]; if (e.tip === "bara") J.atinsBara = true;
        if (e.tip === "linie" && J.rezultat !== "gol") {
          const s = J.sut || { v: 0, x: x0, z: 0, dist: 0 }; J.rezultat = "gol"; J.tGata = J.t + 1.5;
          J.gol = { x: e.x, y: e.y, kmh: Math.round(s.v * 3.6), dist: s.dist, efect: Math.abs(J.maxDev), vinclu: e.y > 1.72 && Math.abs(e.x) > 2.75, cap: J.cap, bara: J.atinsBara, lob: !J.cap && s.v < 19 && J.portar.z > 1.5, tip: J.tip };
          J.ev.push({ ...J.gol, tip: "gol" });
        }
      }
    }
    if (!J.rezultat && (b.z < -0.6 || Math.abs(b.x) > 45 || (J.tz > 0.5 && Math.hypot(b.vx, b.vy, b.vz) < 1.2 && b.y < 0.2) || J.tz > 5 || (b.vz > 1 && !J.intalnire && J.tz > 0.3 && !(J.tip === "corner" && !J.cap)))) termina(J, J.atinsBara ? "bara" : "afara", 0.9);
  }
  if (J.rezultat && J.t >= J.tGata) { J.stare = "gata"; J.ev.push({ tip: "gata" }); }
  return J;
}

/* ─── Jucătorul simulat: imperfect, trage printr-un gest desenat pe ecran, ca un om ─── */
/** Construiește punctele unui gest de la minge la (lat, y), cu burtă laterală și durată date. */
export function gestSpre(J, cam, { lat, y, efect = 0, durata = 0.35 }, zg = () => 0) {
  const pl = planTinta(J), a = proiecteaza(cam, J.minge), b = proiecteaza(cam, { x: pl.x + pl.rx * lat, y, z: pl.z + pl.rz * lat }), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy), n = Math.max(6, Math.round(durata * 60)), l = [];
  const c = -efect * (0.028 + 0.172 * Math.min(1, Math.abs(efect))) * (Math.abs(efect) > 0.02 ? 1 : 0), p = c * L;
  for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * t * (1 - t) * p; l.push({ x: a.x + dx * t - (dy / L) * s + zg() * 1.2, y: a.y + dy * t + (dx / L) * s + zg() * 1.2, t: t * durata }); }
  return l;
}
/** Un om: țintește lângă bară, dar mâna îi tremură, durata variază, iar ca portar reacționează cu întârziere. */
export function jucator(J, r, { tremur = 1, intarziere = 0.30, plan = null } = {}, w = 390, h = 700) {
  let cat = J.tip === "contra" ? 0.9 + r() * 0.9 : 0.4, trimis = false, vazut = [], maini = { x: 0, y: 1.05 };
  return () => {
    if (J.aparare) {
      const b = J.minge; vazut.push({ t: J.t, x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, zbor: J.stare === "zbor" && J.tz >= (J.spec.semnal || 0), semn: J.erou.semn || 0 });
      while (vazut.length > 1 && vazut[1].t <= J.t - intarziere) vazut.shift(); const v = vazut[0];
      if (v.t <= J.t - intarziere + 0.02) { if (v.zbor) { const t = Math.max(0, (v.z - J.portar.z) / -Math.min(-3, v.vz)); if (!J.eroare) J.eroare = [gauss(r) * 0.22 * tremur, gauss(r) * 0.18 * tremur]; maini = { x: v.x + v.vx * t + J.eroare[0], y: v.y + v.vy * t - 4.9 * t * t + J.eroare[1] }; } else if (Math.abs(v.semn) > 0.5) maini = { x: v.semn * 1.5, y: 0.8 }; }
      return { maini };
    }
    if (J.stare === "tinteste" && !trimis && J.t > cat) {
      trimis = true; const cam = cameraFazei(J, w, h), p = plan ? plan(J, r) : planOm(J, r);
      const g = gestSpre(J, cam, { ...p, lat: p.lat + gauss(r) * 0.22 * tremur, y: Math.max(0.15, p.y + gauss(r) * 0.18 * tremur), durata: clamp(p.durata * (1 + gauss(r) * 0.16 * tremur), 0.12, 0.9) }, () => gauss(r) * tremur), I = citesteGest(g, cam, planTinta(J));
      if (I) return { sut: I }; trimis = false; cat = J.t + 0.2;
    }
    return {};
  };
}
export function planOm(J, r) {
  if (J.tip === "corner") return { lat: (r() - 0.5) * 3, y: 2.1, efect: (r() - 0.5) * 0.4, durata: 0.42 };
  const s = r() < 0.65 ? -Math.sign(J.portar.x0) || (r() < 0.5 ? -1 : 1) : r() < 0.5 ? -1 : 1;
  if (J.tip === "libera" && J.spec.zid && s === -Math.sign(J.portar.x0)) return { lat: s * 2.7, y: 2.0, efect: s * r() * 0.5, durata: 0.52 };   // peste zid: mai încet și mai sus
  if (J.tip === "libera") return { lat: s * 2.75, y: 1.7 + r() * 0.35, efect: s * (0.2 + r() * 0.6), durata: 0.42 };
  return { lat: s * 2.7, y: 0.5 + r() * 1.3, efect: 0, durata: 0.34 };
}
export function joaca(spec, seed, o = {}) { const J = fazaNoua(spec, { seed, ...o }), c = jucator(J, mulberry32(seed * 7 + 3), o.om); while (J.stare !== "gata" && J.t < 14) pas(J, c()); return J; }
