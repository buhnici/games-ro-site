// ==== Serpentine — fizica mașinii (v2, 22.12.2026) ====
// Corp rigid în plan, cu patru roți: alunecare de pneu, cerc de frecare, transfer de sarcină, motor cu cutie de viteze,
// frâne care se încălzesc, pantă, aer, vânt și coliziuni prin impuls. Unități SI. Fără DOM: testat în Node.
// Reperul mașinii: înainte f = (sin h, −cos h), dreapta r = (cos h, sin h); rotația pozitivă e la dreapta.
import { clamp, lerp, treapta, SEMI_DRUM } from "./serpentine.js?v=2";

const G = 9.81, AER = 1.12;
/** grija = cât din viteza sigură ține asistența când cari ceva fragil; franaBlanda = cât apasă tastele și pedala atunci. */
/** Reglajele volanului: ajut = cât din curbura drumului urmează singur; dir = cât se îndreaptă singură pe drum; esp = amortizarea rotației. */
export const REGLAJ = { ajut: 0.45, dir: 0.4, dirB: 1, esp: 0.15, contra: 0.7, pB: 0.5, pG: 1.6, pE: 0.2, pL: 0.5, grija: 0.87, franaBlanda: 0.45 };
/** Mașina de referință; garajul schimbă doar ce diferă. f = cât din tracțiune merge pe puntea față. */
export const MASINA = { masa: 980, ampat: 2.44, cgFata: 1.12, cg: 0.52, ecart: 1.36, lung: 4.1, lat: 1.68, putere: 62000, cuplu: 128, f: 0, pneu: 1.0, frana: 1.0, discuri: 15000, cxa: 0.82, lateral: 3.6 };
const TREPTE = [3.75, 2.3, 1.55, 1.12, 0.86], FINAL = 4.1, ROATA = 0.3, RAL = 850, TAIE = 6000;

/** Forța laterală normalizată a pneului după unghiul de alunecare: crește, atinge maximul pe la 8°, apoi scade. */
const pneu = (a) => Math.sin(1.5 * Math.atan(10.5 * a));

export function stareNoua(T, M = MASINA, opt = {}) {
  const p = T.punct(T.start), a = M.cgFata, b = M.ampat - a;
  const J = {
    M, a, b, I: M.masa * a * b * 1.05, asist: opt.asist !== false, fragil: opt.fragil || 0, limita: opt.limita || 1e9, vant: opt.vant || 0,
    x: p.x, z: p.z, h: p.h, vx: 0, vz: 0, om: 0, s: T.start, d: 0, v: 0, u: 0, w: 0, t: 0, volan: 0, delta: 0, frana: 0, gaz: 0, mana: 0,
    ax: 0, ay: 0, tr: 0, tur: RAL, schimb: 0, tFrane: 60, tFraneMax: 60, beta: 0, drift: 0, patina: 0, abs: 0, sup: "asfalt",
    bujori: 0, lant: 0, lantMax: 0, oi: 0, lovituri: 0, stil: 0, driftAcum: 0, driftTimp: 0, driftMax: 0, razant: 0, stare: 100, marfa: 100, gMax: 0, vMax: 0, gG: 0,
    blocat: 0, reluari: 0, penal: 0, soc: 0, claxon: 0, gata: false, esec: "", lovite: new Set(), ev: [], mob: [], rafala: 0, plecat: false, vrea: 1e9,
  };
  J.mob = T.obiecte.map((o) => ({ s: o.s, d: o.dela ?? o.d, v: 0, vd: 0, h: 0, activ: false, t: 0, lovit: false, trecut: false }));
  return J;
}

/** Impuls într-un punct al mașinii (ox, oy în metri, reperul mașinii), pe direcția (nx, nz) din lume. */
function impuls(J, rx, rz, jx, jz) { const m = J.M.masa; J.vx += jx / m; J.vz += jz / m; J.om += (rx * jz - rz * jx) / J.I; }

/** Rezolvă contactul mașinii cu ceva: normala n iese din obstacol spre mașină. Întoarce saltul de viteză resimțit (m/s). */
function contact(J, rx, rz, nx, nz, ovx, ovz, masa2, e, mu) {
  const vx = J.vx - J.om * rz - ovx, vz = J.vz + J.om * rx - ovz, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
  const rn = rx * nz - rz * nx, inv2 = masa2 ? 1 / masa2 : 0, jn = (-(1 + e) * vn) / (1 / J.M.masa + (rn * rn) / J.I + inv2);
  const tx = -nz, tz = nx, vt = vx * tx + vz * tz, rt = rx * tz - rz * tx, jt = clamp(-vt / (1 / J.M.masa + (rt * rt) / J.I + inv2), -mu * jn, mu * jn);
  impuls(J, rx, rz, nx * jn + tx * jt, nz * jn + tz * jt); return jn / J.M.masa;
}
function lovitura(J, dv, e) {
  J.gG = Math.max(J.gG, dv);
  if (dv < 0.9) return false;
  J.stare = Math.max(0, J.stare - Math.pow(dv - 0.7, 1.15) * 2.7); if (J.fragil) J.marfa = Math.max(0, J.marfa - dv * 4);
  J.lant = 0; J.driftAcum = 0; J.driftTimp = 0;
  if (J.soc <= 0) { J.lovituri++; J.ev.push({ ...e, forta: dv }); }
  J.soc = 0.6; return true;
}

/** c = { volan ∈ [−1, 1], frana ∈ [0, 1], mana: bool, claxon: bool }. Gazul e automat: șoferul accelerează cât nu frânezi. */
export function pas(J, T, c, dt) {
  J.ev.length = 0; const M = J.M, m = M.masa;
  if (!J.gata) J.t += dt;
  const p = T.punct(J.s), psi0 = J.h - p.h;
  J.soc = Math.max(0, J.soc - dt); J.schimb = Math.max(0, J.schimb - dt); J.claxon = Math.max(0, J.claxon - dt);
  if (c.claxon && J.claxon < 0.6 && !J.gata) { J.claxon = 1; J.ev.push({ tip: "claxon" }); }

  /* Șoferul: volan, gaz, frână */
  const sh = Math.sin(J.h), ch = Math.cos(J.h); let u = J.vx * sh - J.vz * ch, w = J.vx * ch + J.vz * sh; const au = Math.abs(u);
  J.volan += (clamp(J.gata ? 0 : c.volan, -1, 1) - J.volan) * Math.min(1, dt * 12);
  const muB = T.F.mu * M.pneu, beta = au > 3 ? Math.atan2(w, au) : 0;
  const plaja = Math.min(0.58, (M.ampat * muB * G * 1.1) / Math.max(20, u * u) + (J.asist ? 0.045 : 0.07));
  const kDrum = T.punct(J.s + 2 + au * 0.16).k, ajut = J.gata ? 1 : J.asist ? REGLAJ.ajut : 0.16;
  let tinta = J.volan * plaja + ajut * Math.atan(M.ampat * kDrum) + (J.asist ? REGLAJ.contra : 0.45) * beta - (J.asist ? REGLAJ.dir * (1 - Math.abs(J.volan)) * clamp(psi0 + REGLAJ.dirB * beta, -0.35, 0.35) + REGLAJ.esp * (J.om - p.k * u) : 0);   // unghiul de fugă al roții întoarce singur volanul în derapaj
  if (J.gata) tinta = clamp(-psi0 * 0.8 - J.d * 0.03, -0.3, 0.3);
  J.delta += clamp(clamp(tinta, -0.62, 0.62) - J.delta, -7 * dt, 7 * dt);
  const vSig = T.vSigura(J.s + au * 0.12) * Math.sqrt(M.pneu) * (J.asist ? (J.fragil ? REGLAJ.grija * Math.sqrt(J.fragil / 0.6) : 0.94) : 1); J.vrea = vSig;
  let frana = clamp(c.frana || 0, 0, 1); if (J.asist && !J.gata) frana = Math.max(frana, clamp((u - vSig) * 0.45, 0, 1)); if (J.gata) frana = 0.55;
  let gaz = J.gata ? 0 : frana > 0.02 ? 0 : J.asist ? clamp((vSig + 0.8 - u) * 1.2, 0, 1) : 1; if (c.mana) gaz *= 0.4;
  J.frana += (frana - J.frana) * Math.min(1, dt * 14); J.gaz += (gaz - J.gaz) * Math.min(1, dt * 9); J.mana = c.mana && !J.gata ? 1 : 0;

  /* Motorul și cutia */
  const raport = TREPTE[J.tr] * FINAL; J.tur = Math.max(RAL, (au / ROATA) * raport * 9.549);
  if (J.schimb <= 0) { if (J.tur > 5600 && J.tr < 4) { J.tr++; J.schimb = 0.22; } else if (J.tr > 0 && (au / ROATA) * TREPTE[J.tr - 1] * FINAL * 9.549 < (J.frana > 0.1 || gaz < 0.1 ? 4900 : 3900)) { J.tr--; J.schimb = 0.18; } }
  const x = (J.tur - 3600) / 3600, plin = J.tur > TAIE ? 0 : Math.min(M.cuplu * (1 - 0.32 * x * x), M.putere / (J.tur / 9.549)), trage = -M.cuplu * (0.10 + 0.12 * (J.tur / 6000));
  const fMotor = J.schimb > 0 ? 0 : ((lerp(trage * (u > 1 ? 1 : 0), plin, J.gaz) * raport) / ROATA) * 0.9;

  /* Frânele se încălzesc cu energia pe care o iau mașinii și se răcesc în aer */
  const slabite = 1 - 0.68 * treapta(330, 620, J.tFrane), fFrana = J.frana * m * G * 1.05 * M.frana * slabite;

  /* Sarcina pe fiecare roată */
  const L = M.ampat, fz0 = (m * G) / L, dX = (m * J.ax * M.cg) / L, dY = (m * J.ay * M.cg) / M.ecart;
  let Fx = 0, Fy = 0, Mz = 0, pFrana = 0, alunecare = 0, margine = 0, rez = 0; J.patina = 0; J.abs = 0; J.sup = "asfalt";
  const cp = Math.cos(psi0), sp = Math.sin(psi0);
  for (let i = 0; i < 4; i++) {
    const fata = i < 2, lx = fata ? J.a : -J.b, ly = i % 2 ? M.ecart / 2 : -M.ecart / 2;
    const fz = Math.max(0, (fata ? fz0 * J.b - dX : fz0 * J.a + dX) / 2 - (ly > 0 ? 1 : -1) * dY * 0.5); if (!fz) continue;  // în viraj la dreapta se încarcă stânga
    const su = T.aderenta(J.s + lx * cp, J.d + lx * sp + ly * cp, au), nom = fz0 * L * 0.25, D = su.mu * M.pneu * fz * (1 - 0.13 * (fz / nom - 1));
    if (su.tip !== "asfalt") { J.sup = su.tip; if (su.tip === "margine") margine++; } rez += su.rez * fz;
    const de = fata ? J.delta : 0, cd = Math.cos(de), sd = Math.sin(de);
    const vL = u - J.om * ly, vT = w + J.om * lx, rl = vL * cd + vT * sd, rt = -vL * sd + vT * cd;   // viteza în reperul roții
    let fl, ft;
    if (!fata && J.mana) { const vm = Math.hypot(rl, rt); const k = (D * 0.82) / Math.max(1.2, vm); fl = -rl * k; ft = -rt * k; pFrana += Math.abs(fl * rl) * 0.4; alunecare = Math.max(alunecare, vm > 3 ? 0.9 : 0); }
    else {
      const tractiune = fMotor * (fata ? M.f : 1 - M.f) * 0.5, br = Math.min((fFrana * (fata ? 0.34 : 0.16)), (m * au) / (4 * dt));
      fl = tractiune - Math.sign(u) * br;
      if (fl > D * 0.72 && tractiune > 0) { J.patina = 1; fl = D * 0.72; }   // controlul tracțiunii lasă rezervă pentru virat
      if (Math.abs(fl) > D * 0.9) { J.abs = 1; fl = Math.sign(fl) * D * 0.9; }   // ABS
      const al = Math.atan2(rt, Math.max(Math.abs(rl), 2.6)); ft = -D * pneu(al) * Math.sqrt(1 - (fl / D) * (fl / D)); alunecare = Math.max(alunecare, Math.abs(rl) > 4 ? treapta(0.11, 0.26, Math.abs(al)) : 0);
      if (br && u > 0) pFrana += Math.min(br, D * 0.9) * Math.max(0, rl);
    }
    const X = fl * cd - ft * sd, Y = fl * sd + ft * cd; Fx += X; Fy += Y; Mz += lx * Y - ly * X;
  }
  J.margine = margine; J.alunecare = alunecare;
  J.tFrane += (pFrana / M.discuri - (J.tFrane - 25) * (0.011 + 0.0011 * au)) * dt; J.tFraneMax = Math.max(J.tFraneMax, J.tFrane);

  /* Panta, aerul, rularea, vântul */
  const gs = -p.panta * G / Math.sqrt(1 + p.panta * p.panta);
  Fx += m * gs * cp - 0.5 * AER * M.cxa * u * au - Math.sign(u) * Math.min(m * G * 0.013 + rez, (m * au) / dt); Fy -= m * gs * sp;
  if (J.vant) { const r = Math.max(0, Math.sin(J.t * 0.9) + 0.6 * Math.sin(J.t * 2.3 + 1)) * (Math.sin(J.t * 0.23) > 0 ? 1 : -1); J.rafala = r * J.vant; const vr = J.rafala * Math.cos(p.h); Fy += 0.5 * AER * M.lateral * vr * Math.abs(vr) * ch; Fx += 0.5 * AER * M.lateral * vr * Math.abs(vr) * sh * 0.3; }
  const ax = Fx / m, ay = Fy / m; J.ax += (ax - J.ax) * Math.min(1, dt * 18); J.ay += (ay - J.ay) * Math.min(1, dt * 18);
  J.vx += (sh * ax + ch * ay) * dt; J.vz += (-ch * ax + sh * ay) * dt; J.om += (Mz / J.I) * dt; J.om *= 1 - 0.35 * dt;
  if (J.gata && Math.hypot(J.vx, J.vz) < 0.5) { J.vx = J.vz = J.om = 0; }
  J.h += J.om * dt; J.x += J.vx * dt; J.z += J.vz * dt;

  /* Proiecția pe drum: s și d */
  for (let i = 0; i < 2; i++) { const q = T.punct(J.s, Q1), ex = J.x - q.x, ez = J.z - q.z, tx = Math.sin(q.h), tz = -Math.cos(q.h); J.d = ex * Math.cos(q.h) + ez * Math.sin(q.h); J.s = clamp(J.s + (ex * tx + ez * tz) / Math.max(0.5, 1 - q.k * J.d), 2, T.lungime - 8); }

  /* Marginile drumului */
  {
    const q = T.punct(J.s, Q1), ps = J.h - q.h, c1 = Math.cos(ps), s1 = Math.sin(ps), nx = Math.cos(q.h), nz = Math.sin(q.h), sh2 = Math.sin(J.h), ch2 = Math.cos(J.h);
    for (const semn of [-1, 1]) {
      const lim = T.limita(J.s, semn); let ad = 0, rx = 0, rz = 0;
      for (const lx of [M.lung / 2, -M.lung / 2]) for (const ly of [-M.lat / 2, M.lat / 2]) { const e = (J.d + lx * s1 + ly * c1) * semn - lim; if (e > ad) { ad = e; rx = sh2 * lx + ch2 * ly; rz = -ch2 * lx + sh2 * ly; } }
      if (ad > 0) {
        J.x -= nx * semn * ad; J.z -= nz * semn * ad; J.d -= semn * ad; const mal = lim > 5.3;
        const dv = contact(J, rx, rz, -nx * semn, -nz * semn, 0, 0, 0, mal ? 0.05 : 0.18, mal ? 0.5 : 0.28); lovitura(J, dv * (mal ? 0.7 : 1), { tip: "parapet", parte: semn, mal }); J.freaca = 0.12; J.stare = Math.max(0, J.stare - (J.v / 20) * 12 * dt); J.frecat = (J.frecat || 0) + dt; if (J.frecat > 0.35 && J.soc <= 0) { J.frecat = 0; J.lovituri++; J.lant = 0; J.soc = 1.2; J.ev.push({ tip: "parapet", parte: semn, mal, forta: 1 }); }
      }
    }
    J.freaca = Math.max(0, (J.freaca || 0) - dt); if (!J.freaca) J.frecat = 0;
  }
  obiecteleSeMisca(J, T, dt);

  /* Ce citesc bordul, sunetul și punctajul */
  const s3 = Math.sin(J.h), c3 = Math.cos(J.h); u = J.vx * s3 - J.vz * c3; w = J.vx * c3 + J.vz * s3; J.u = u; J.w = w; J.v = Math.hypot(u, w); J.vMax = Math.max(J.vMax, J.v);
  J.beta = J.v > 3 ? Math.atan2(w, Math.max(0.1, Math.abs(u))) : 0; J.drift += (clamp(-J.beta / 0.45, -1, 1) - J.drift) * Math.min(1, dt * 9);
  const g = Math.hypot(J.ax, J.ay) / G; J.gMax = Math.max(J.gMax, g); J.gG += (g - J.gG) * Math.min(1, dt * 6);
  if (J.gata) return J;
  if (J.fragil && J.gG > J.fragil && J.soc <= 0) { J.marfa = Math.max(0, J.marfa - (Math.min(J.gG, 1.2) - J.fragil) * 34 * (M.marfa || 1) * dt); }
  const der = Math.abs(J.beta) > 0.14 && J.v > 7 && Math.abs(J.d) < 5;
  if (der) { J.driftTimp += dt; J.driftAcum += Math.abs(J.beta) * J.v * dt * 26; }
  else if (J.driftAcum > 0 && (J.driftPauza = (J.driftPauza || 0) + dt) > 0.35) { if (J.driftAcum > 25) { J.stil += J.driftAcum; J.driftMax = Math.max(J.driftMax, J.driftAcum); J.ev.push({ tip: "derapaj", puncte: Math.round(J.driftAcum) }); } J.driftAcum = J.driftTimp = J.driftPauza = 0; }
  if (der) J.driftPauza = 0;
  if (J.v > 2) J.plecat = true;
  J.blocat = J.plecat && u < 1.1 ? J.blocat + dt : 0;
  if (J.blocat > 1.6 || Math.abs(J.h - T.punct(J.s, Q1).h) > 2.0) repune(J, T);
  if (J.s >= T.finis) { if (J.driftAcum > 25) J.stil += J.driftAcum; J.gata = true; J.ev.push({ tip: "finis" }); }
  else if (J.stare <= 0) { J.gata = true; J.esec = "masina"; J.ev.push({ tip: "esec" }); }
  else if (J.fragil && J.marfa <= 0) { J.gata = true; J.esec = "marfa"; J.ev.push({ tip: "esec" }); }
  else if (J.t + J.penal > J.limita) { J.gata = true; J.esec = "timp"; J.ev.push({ tip: "esec" }); }
  return J;
}
const Q1 = {}, Q2 = {};
/** Mașina înțepenită sau întoarsă e pusă înapoi pe drum, cu trei secunde penalizare. */
function repune(J, T) {
  let s = J.s; for (let i = 0; i < 30; i++) { if (!T.obiecte.some((o) => o.raza && !J.mob[o.id].lovit && Math.abs(J.mob[o.id].s - s) < 5 && Math.abs(J.mob[o.id].d) < 3)) break; s += 1.5; }
  const q = T.lume(s, 0, Q1); J.x = q.x; J.z = q.z; J.h = q.h; J.s = s; J.d = 0; J.vx = Math.sin(q.h) * 3; J.vz = -Math.cos(q.h) * 3; J.om = J.delta = J.blocat = 0; J.reluari++; J.penal += 3; J.lant = 0; J.driftAcum = 0; J.soc = 0.6; J.ev.push({ tip: "reluat" });
}

/** Oile trec, pietrele cad, mașinile merg pe banda lor și ocolesc ce găsesc. */
function obiecteleSeMisca(J, T, dt) {
  const M = J.M, sh = Math.sin(J.h), ch = Math.cos(J.h);
  for (const o of T.obiecte) {
    if (o.tip === "semn") continue; const b = J.mob[o.id], ds = b.s - J.s; if (ds > 175 || ds < -45) { b.activ = b.activ && ds > 0; continue; }
    if (o.tip === "bujor") { if (b.lovit || Math.abs(ds) > 3) continue; const e = J.d - o.d; if (Math.abs(ds) < 2 && Math.abs(e) < 1.5 && !J.gata) { b.lovit = true; J.lovite.add(o.id); J.bujori++; J.lant++; J.lantMax = Math.max(J.lantMax, J.lant); J.ev.push({ tip: "bujor", o, lant: J.lant }); } continue; }
    const sosire = ds / Math.max(6, J.v);
    if (b.lovit && !o.lung) { b.t += dt; b.vd *= 1 - 2.2 * dt; b.v *= 1 - 2.2 * dt; b.s += b.v * dt; b.d = clamp(b.d + b.vd * dt, -7.5, 7.5); continue; }
    if (o.tip === "oaie") { if (!b.activ && sosire < 4.2) b.activ = true; if (b.activ) { const gr = J.claxon > 0 && ds < 60 ? 2.6 : 1; b.vd = o.pas * gr; b.d += b.vd * dt; if (Math.abs(b.d) > 7 && Math.sign(b.d) === Math.sign(o.pas)) { b.vd = 0; b.d = Math.sign(b.d) * 7; } } }
    else if (o.tip === "urs") { if (J.claxon > 0 && ds < 40) b.activ = true; if (b.activ) { b.vd = Math.sign(o.d) * 2.2; b.d = clamp(b.d + b.vd * dt, -7.5, 7.5); } }
    else if (o.cade !== undefined) { if (!b.activ && sosire < 3.1) { b.activ = true; J.ev.push({ tip: "cade", o }); } if (b.activ) { b.t += dt; const f = clamp((b.t - o.cade) / 1.1, 0, 1), d0 = b.d; b.d = lerp(o.dela, o.d, 1 - (1 - f) * (1 - f)); b.vd = (b.d - d0) / dt; } }
    else if (o.lung) {
      if (!b.activ && (o.sens > 0 ? ds < 95 : ds < 170)) { b.activ = true; b.v = o.v * o.sens; }
      if (b.activ) {
        const k = Math.abs(T.punct(b.s + o.sens * 10, Q2).k), vt = Math.min(o.v, Math.sqrt(3.2 / Math.max(0.004, k))) * o.sens; b.v += clamp(vt - b.v, -4 * dt, 4 * dt);
        let banda = o.d; for (const q of T.obiecte) { if (!q.raza || q.lung || q.tip === "oaie") continue; const bq = J.mob[q.id], f = (bq.s - b.s) * o.sens; if (f > -3 && f < 20 && Math.abs(bq.d - o.d) < q.raza + 1.3) banda = o.d - Math.sign(o.d) * (q.raza + 1.5 - Math.abs(bq.d - o.d)); }
        const inFata = o.sens > 0 && J.s > b.s && J.s - b.s < 14 && Math.abs(J.d - b.d) < 1.9 && J.v < b.v; if (inFata) b.v = Math.max(0, b.v - 9 * dt);   // te-ai oprit în fața lui: frânează și el
        const vd = clamp((banda - b.d) * 1.6, -1.8, 1.8); b.d += vd * dt; b.vd = vd; b.s = clamp(b.s + (b.v * dt) / Math.max(0.6, 1 - T.punct(b.s, Q2).k * b.d), 4, T.lungime - 8);
        if (o.sens < 0 && ds > 0 && ds < 48 && !b.claxon && Math.abs(J.d - b.d) < 1.8) { b.claxon = true; J.ev.push({ tip: "claxonat", o }); }
      }
    }
    // coliziuni: cercurile obstacolului contra dreptunghiului mașinii
    if (Math.abs(b.s - J.s) > 9 || J.gata) { if (!b.trecut && b.s < J.s - 3) b.trecut = true; continue; }
    let minim = 9;
    for (const lx of o.lung || [0]) {
      const q = T.lume(b.s + lx, b.d, Q2), ex = q.x - J.x, ez = q.z - J.z, fx = ex * sh - ez * ch, fy = ex * ch + ez * sh;
      const px = clamp(fx, -M.lung / 2, M.lung / 2), py = clamp(fy, -M.lat / 2, M.lat / 2), dx = fx - px, dy = fy - py; let dist = Math.hypot(dx, dy); minim = Math.min(minim, dist - o.raza);
      if (dist >= o.raza) continue;
      let nx, nz; if (dist > 1e-3) { const a = -dx / dist, c = -dy / dist; nx = a * sh + c * ch; nz = -a * ch + c * sh; } else { nx = -Math.sign(fx) * sh || -sh; nz = Math.sign(fx) * ch || ch; }
      const cat = o.raza - dist, rx = px * sh + py * ch, rz = -px * ch + py * sh, tx = Math.sin(q.h), tz = -Math.cos(q.h), dx2 = Math.cos(q.h), dz2 = Math.sin(q.h), ovx = tx * b.v + dx2 * b.vd, ovz = tz * b.v + dz2 * b.vd;
      const usor = o.masa < 100; if (!usor) { J.x += nx * cat; J.z += nz * cat; }
      const dv = contact(J, rx, rz, nx, nz, ovx, ovz, o.masa, 0.15, 0.3), a2 = (dv * M.masa) / o.masa;
      if (o.lung) b.v = clamp(b.v - (nx * tx + nz * tz) * a2, -14, 22); else { b.lovit = true; b.t = 0; b.v = clamp(-(nx * tx + nz * tz) * a2, -8, 12); b.vd = clamp(-(nx * dx2 + nz * dz2) * a2, -6, 6) + Math.sign(b.d || 1) * 2.5; J.lovite.add(o.id); }
      if (dv > 0.02) lovitura(J, Math.max(dv, usor ? 1.6 : 1), { tip: "lovitura", o }); if (!b.atins && o.tip === "oaie") J.oi++; b.atins = true; break;
    }
    if (!b.trecut && b.s < J.s) { b.trecut = true; }
    b.minim = Math.min(b.minim ?? 9, minim);
    if (b.trecut && !b.numarat && Math.abs(b.s - J.s) > 3) { b.numarat = true; if (!b.atins && b.minim < 0.75 && J.v > 9) { J.razant++; J.stil += 60; J.ev.push({ tip: "razant", o }); } }
  }
}

/* ─── Șoferul automat: pentru teste, pentru fundalul meniului și ca reper de dificultate ─── */
/** k: cât de aproape de limită merge (1 = viteza sigură). Întoarce comenzile. */
export function pilot(J, T, k = 1, dorit = null) {
  let baza = dorit ?? clamp(T.punct(J.s + 10).k * 45, -1, 1) * 1.6, frana = 0;
  const blocat = []; let tMin = 1e9; const vad = [];
  for (const o of T.obiecte) {
    if (!o.raza) continue; const b = J.mob[o.id]; if (b.lovit && !o.lung) continue;
    const ds = b.s - J.s, vr = J.v - b.v, lung = o.lung ? 3.5 : 0; if (ds < -4 - lung || ds > 150) continue;
    if (o.sens > 0 && vr < 0.5 && ds > 0) continue;
    const t = Math.max(0, ds - 4 - lung) / Math.max(3, vr); if (t > 3.6) continue; vad.push({ o, b, ds, t }); if (t < tMin) tMin = t;
  }
  for (const { o, b, ds, t } of vad) {
    if (t > tMin + 1.0) continue;
    const dv = o.tip === "oaie" ? b.d + (b.activ ? o.pas * (J.claxon > 0 ? 2 : 1) * (t + 0.4) : 0) : o.cade !== undefined ? o.d : b.d, r = o.raza + 1.05 + (o.tip === "oaie" ? 0.3 : 0);
    if (Math.abs(dv) < 6) blocat.push([dv - r, dv + r]);
  }
  let claxon = vad.some((q) => (q.o.tip === "oaie" || q.o.tip === "urs") && q.ds < 55 && q.ds > 0);
  if (blocat.length) {
    let bun = null; for (let d = -3.85; d <= 3.85; d += 0.35) if (!blocat.some(([a, b]) => d > a && d < b)) { const loc = Math.min(1, ...blocat.map(([a, b]) => Math.min(Math.abs(d - a), Math.abs(d - b)))), c = Math.abs(d - J.d) + 0.4 * Math.abs(d - baza) + 3.2 * (1 - loc) + 0.8 * Math.max(0, Math.abs(d) - 3); if (!bun || c < bun.c) bun = { d, c }; }
    if (bun) { baza = bun.d; if (Math.abs(baza - J.d) > 1.2 && tMin < 1.1) frana = 0.6; } else { const f = vad.reduce((a, q) => (q.t < a.t ? q : a)); frana = clamp((J.v - Math.max(0, f.b.v)) * 0.25, 0, 1); }
  }
  const tinta = clamp(baza, -3.85, 3.85), Ld = 4.5 + J.v * REGLAJ.pL, q = T.lume(J.s + Ld, tinta, Q1), ex = q.x - J.x, ez = q.z - J.z, dir = J.h + REGLAJ.pB * J.beta, fx = ex * Math.sin(dir) - ez * Math.cos(dir), fy = ex * Math.cos(dir) + ez * Math.sin(dir);   // privește în direcția de mers, nu în direcția botului
  const dn = Math.atan((2 * J.M.ampat * fy) / Math.max(4, fx * fx + fy * fy)), u = Math.max(1, J.u), plaja = Math.min(0.58, (J.M.ampat * T.F.mu * J.M.pneu * G * 1.1) / Math.max(20, u * u) + (J.asist ? 0.045 : 0.07));
  const volan = clamp((dn * REGLAJ.pG + clamp(tinta - J.d, -2, 2) * (J.asist ? 0.016 : 0.008) - REGLAJ.pE * (J.om - T.punct(J.s).k * J.u) - (J.asist ? REGLAJ.ajut : 0.16) * Math.atan(J.M.ampat * T.punct(J.s + 2 + u * 0.16).k)) / plaja, -1, 1), v0 = T.vSigura(J.s + u * 0.15) * Math.sqrt(J.M.pneu) * k;
  return { volan, frana: Math.max(frana, clamp((u - v0) * 0.5, 0, 1)), mana: false, claxon };
}
/** Pilotul de derapaj: frână de mână scurtă la intrarea în ac, apoi volan contra. Dovedește că stelele de stil se pot lua. */
export function pilotDerapaj(J, T) { const c = pilot(J, T, 1.02), k = T.punct(J.s + 3 + J.v * 0.25).k; if (Math.abs(k) > 0.03 && J.v > 9.5 && Math.abs(J.beta) < 0.3 && k * J.om >= 0) { c.mana = true; c.volan = Math.sign(k); } return c; }
/** Tastele nu au cursă: volanul se rotește treptat spre poziția cerută și revine mai repede. */
export const rampa = (v, tinta, dt) => { const r = (tinta === 0 || tinta * v < 0 ? 7 : 3.6) * dt; return v + clamp(tinta - v, -r, r); };
/** Un om obișnuit: reacționează cu întârziere, are doar trei poziții de volan și frânează doar când vede un obstacol. */
export function om(T, k = 9, intarziere = 0.17) {
  const n = Math.round(intarziere * 120), coada = []; let v = 0, tine = 0;
  return (J, dt) => { const c = pilot(J, T, k); coada.push(c); const q = coada.length > n ? coada.shift() : { volan: 0, frana: 0 }; if (Math.abs(q.volan - v) > 0.22) tine = Math.abs(q.volan) < 0.12 && Math.abs(v) < 0.4 ? 0 : Math.sign(q.volan - v); else tine = null; v = tine === null ? v : rampa(v, tine, dt); return { volan: v, frana: q.frana > 0.3 ? 1 : 0, mana: false, claxon: q.claxon }; };
}
export { SEMI_DRUM };
