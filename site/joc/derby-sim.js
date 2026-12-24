// ==== Derby — meciul: 22 de jucători, tactică, reguli (v1, 24.12.2026) ====
// Pur și determinist: aceeași sămânță și aceleași comenzi dau același meci. Fără DOM, fără three.js.
import { DT, R, LX, LZ, PO, CAREU, PUNCT, mulberry32, clamp, lerp, treapta, gauss, unghi, mingeNoua, pasMinge, viitor, vitezaPasa, solutieLob, solutieSut } from "./derby.js?v=1";

/** Formații: [rol, u, w]: u = 0 linia fundașilor … 1 atacanții, w = −1 stânga … 1 dreapta. Primul e portarul. */
export const FORMATII = {
  "4-4-2": [["P", 0, 0], ["FS", .06, -.86], ["FC", 0, -.29], ["FC", 0, .29], ["FD", .06, .86], ["MS", .52, -.88], ["MC", .42, -.26], ["MC", .42, .26], ["MD", .52, .88], ["A", 1, -.24], ["A", 1, .24]],
  "4-3-3": [["P", 0, 0], ["FS", .06, -.86], ["FC", 0, -.29], ["FC", 0, .29], ["FD", .06, .86], ["MC", .46, -.42], ["MD1", .32, 0], ["MC", .46, .42], ["ES", .92, -.84], ["A", 1, 0], ["ED", .92, .84]],
  "4-2-3-1": [["P", 0, 0], ["FS", .06, -.86], ["FC", 0, -.29], ["FC", 0, .29], ["FD", .06, .86], ["MD1", .32, -.24], ["MD1", .32, .24], ["ES", .74, -.84], ["MO", .72, 0], ["ED", .74, .84], ["A", 1, 0]],
  "3-5-2": [["P", 0, 0], ["FC", 0, -.5], ["FC", -.03, 0], ["FC", 0, .5], ["MS", .42, -.92], ["MC", .44, -.34], ["MD1", .30, 0], ["MC", .44, .34], ["MD", .42, .92], ["A", 1, -.24], ["A", 1, .24]],
  "5-3-2": [["P", 0, 0], ["FS", .10, -.92], ["FC", 0, -.42], ["FC", -.03, 0], ["FC", 0, .42], ["FD", .10, .92], ["MC", .44, -.42], ["MC", .36, 0], ["MC", .44, .42], ["A", 1, -.24], ["A", 1, .24]],
};
/** Dificultatea adversarului condus de calculator. */
export const NIVELE = {
  amator: { rz: .62, zg: .42, vit: .89, tac: 2.4, er: 2.9, por: .72, pres: .55, sut: .75 },
  semipro: { rz: .5, zg: .34, vit: .92, tac: 2.2, er: 2.5, por: .68, pres: .75, sut: .85 },
  pro: { rz: .29, zg: .17, vit: 1, tac: 1.25, er: 1.4, por: .74, pres: 1, sut: 1 },
  legenda: { rz: .22, zg: .07, vit: 1.02, tac: .95, er: 1.1, por: .9, pres: 1.15, sut: 1.05 },
};
/** Coechipierii omului joacă la fel de bine la orice nivel. */
const COLEGI = { rz: .27, zg: .15, vit: 1, tac: 1.15, er: 1, por: 1, pres: 1, sut: 1 };
const hy = Math.hypot, abs = Math.abs;

/** echipe: două obiecte {nume, formatie, ment, juc: [{nume, nr, a: {vit, sut, pas, dri, apa, fiz, por}}] (11)}. `om`: pentru fiecare echipă, true dacă o conduce un om. */
export function creeazaMeci({ echipe, seed = 1, durata = 150, vreme = "senin", nivel = "pro", om = [false, false], eliminatoriu = false }) {
  const S = { echipe, seed, r: mulberry32(seed), durata, vreme, eliminatoriu, om, niv: [0, 1].map((e) => (om[e] ? COLEGI : NIVELE[Array.isArray(nivel) ? nivel[e] : nivel])),
    sens: [1, -1], t: 0, tf: 0, tic: 0, ceas: 0, repriza: 1, scor: [0, 0], faza: "repunere", minge: mingeNoua(), juc: [], ev: [], pos: -1, echPos: -1, ultim: -1, maini: -1, tm: 0, pasa: null, kick: 0, kickT: -9, tEch: 0, traj: [], prim: [-1, -1], doi: [-1, -1], ofs: [0, 0],
    ctl: [0, 1].map(() => ({ activ: -1, inc: null, buf: null, tS: -9, prec: {}, dir: 0 })), stat: [0, 1].map(() => ({ suturi: 0, poarta: 0, pos: 0, pase: 0, reusite: 0, faulturi: 0, cornere: 0, ofsaid: 0, parade: 0, galbene: 0, rosii: 0 })), goluri: [], dep: null, prel: false };
  echipe.forEach((E, e) => { const F = FORMATII[E.formatie] || FORMATII["4-4-2"]; F.forEach(([rol, u, w], i) => { const j = E.juc[i], a = {}; for (const k of ["vit", "sut", "pas", "dri", "apa", "fiz", "por"]) a[k] = clamp((j.a[k] ?? 40) / 100, .1, .99); S.juc.push({ id: e * 11 + i, e, i, rol, u, w, nume: j.nume, nr: j.nr, a, x: 0, z: 0, y: 0, vx: 0, vz: 0, h: 0, st: 1, act: null, cd: 0, jos: 0, tx: 0, tz: 0, urg: 0, dec: 0, tac: 0, fuga: 0, tb: 9, ix: 0, iz: 0, gal: 0, ros: false, rol0: rol, roll: -1, faza: 0, goluri: 0 }); }); });
  pregateste(S, { tip: "centru", e: 0, x: 0, z: 0 }); aseaza(S); return S;
}
const activi = (S, e) => S.juc.filter((p) => p.e === e && !p.ros);
const portar = (S, e) => S.juc[e * 11];
const nv = (S, p) => S.niv[p.e];
const vmax = (S, p, sp) => { const b = sp ? 6.7 + 2.1 * p.a.vit : 5.0 + .6 * p.a.vit; return b * (sp ? lerp(.86, 1, treapta(0, .35, p.st)) : 1) * (S.om[p.e] ? 1 : nv(S, p).vit); };
const timp = (S, p, x, z) => { const dx = x - p.x, dz = z - p.z, d = hy(dx, dz); if (d < .7) return 0; const v = vmax(S, p, true), al = (p.vx * dx + p.vz * dz) / d / v; return (d - .7) / v + .30 * (1 - clamp(al, -1, 1)) + (p.act || p.jos > 0 ? .5 : 0); };
const inCareu = (x, z, s) => x * s > LX - CAREU.ad && abs(z) < CAREU.lat;        // careul din capătul s

/* ─── Valoarea unui loc de pe teren, pentru echipa care atacă spre +X ─── */
export function xG(X, Z) { const d = hy(LX - X, Z), a = Math.atan2(PO.sl * 2 * Math.max(.05, LX - X), (LX - X) ** 2 + Z * Z - PO.sl ** 2); return clamp((a < 0 ? Math.PI + a : a) * .62 * Math.exp(-Math.max(0, d - 8) / 13), 0, .85); }
const val = (X, Z) => .03 + .36 * clamp((X + LX) / 105, 0, 1) ** 1.35 + .9 * xG(X, Z) + .05 * Math.exp(-hy(LX - 12 - X, Z) / 16);
/** Șansa ca o pasă pe jos de la p la (x, z) să nu fie tăiată. */
function curat(S, p, x, z, v = 13) {
  const dx = x - p.x, dz = z - p.z, D = hy(dx, dz) || 1, ux = dx / D, uz = dz / D; let q = 1;
  for (let i = 0; i < 11; i++) { const o = S.juc[(1 - p.e) * 11 + i]; if (o.ros || o.jos > 0) continue; const X = o.x + o.vx * .15 - p.x, Z = o.z + o.vz * .15 - p.z, l = clamp(X * ux + Z * uz, 0, D), pe = abs(X * uz - Z * ux) + (l === 0 || l === D ? hy(X - l * ux, Z - l * uz) * .4 : 0); if (l < .6) continue; const m = Math.max(0, pe - .75) / 6.2 + .10 - l / v; q *= 1 / (1 + Math.exp(-(m + .12) * 9)); }
  return q;
}
const presiune = (S, p) => { let m = 9; for (let i = 0; i < 11; i++) { const o = S.juc[(1 - p.e) * 11 + i]; if (!o.ros && o.jos <= 0) m = Math.min(m, hy(o.x - p.x, o.z - p.z)); } return m; };

/* ─── Loviturile ─── */
function linieOfsaid(S, e) { const s = S.sens[e], l = []; for (let i = 0; i < 11; i++) { const o = S.juc[(1 - e) * 11 + i]; if (!o.ros) l.push(o.x * s); } l.sort((a, b) => b - a); return Math.max(l[1] ?? 0, S.minge.x * s, 0); }
function pleaca(S, p, v, info) {
  const b = S.minge; Object.assign(b, { vx: v.vx, vy: v.vy || 0, vz: v.vz, wx: v.wx || 0, wy: v.wy || 0, wz: v.wz || 0 }); if (b.y <= R + .01 && b.vy > 0) b.y = R + .02;
  S.pos = -1; S.maini = -1; S.ultim = p.id; p.cd = .38; S.kick++; S.kickT = S.t; S.tm = 0;
  const s = S.sens[p.e], lim = linieOfsaid(S, p.e) + .15, of = []; if (!info.scutit) for (const q of S.juc) if (q.e === p.e && q !== p && !q.ros && q.x * s > lim) of.push(q.id);
  S.pasa = { de: p.id, e: p.e, la: info.la ?? -1, fel: info.fel, t: S.t, of, x: info.x, z: info.z }; S.ev.push({ tip: "lovitura", fel: info.fel, de: p.id, forta: hy(b.vx, b.vy, b.vz) });
  if (info.la >= 0) { S.stat[p.e].pase++; if (S.om[p.e] && info.la % 11 !== 0) { S.ctl[p.e].activ = info.la; S.ctl[p.e].tS = S.t; } }
  if (info.fel === "sut") { S.stat[p.e].suturi++; S.sutDe = p.id; S.sutT = S.t; const l = viitor(b, S.vreme, 20); S.peP = l.some((q, i) => i && l[i - 1].x * s < LX && q.x * s >= LX && abs(q.z) < PO.sl + .1 && q.y < PO.h + .1); if (S.peP) S.stat[p.e].poarta++; }
  recalc(S);
}
const eroare = (S, p, k, pr) => gauss(S.r) * k * lerp(1.7, .45, p.id >= 0 ? k > .05 ? p.a.sut : p.a.pas : .5) * (1 + .7 * clamp((2.2 - pr) / 2.2, 0, 1)) * nv(S, p).er * (S.om[p.e] && k < .05 ? .6 : 1);
const cadre = (a, v) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };

/** Lovitura propriu-zisă, în clipa contactului. a = {fel, la, x, z, put, ef} */
function executa(S, p, a, scutit = false) {
  const b = S.minge, s = S.sens[p.e], pr = presiune(S, p), q = a.la >= 0 ? S.juc[a.la] : null;
  if (a.fel === "sut") {
    const D = hy(s * LX - b.x, b.z), put = clamp(a.put ?? .6, 0, 1), v = lerp(19, 30.5, put) * lerp(.90, 1.06, p.a.sut); const er = eroare(S, p, .085, pr) * (b.y > .5 ? 1.5 : 1), er2 = eroare(S, p, .085, pr) * (put > .85 ? 1.6 : 1);
    const T = { x: s * LX, z: a.z + er * D, y: Math.max(.15, (a.y ?? lerp(.35, 2.0, put * put)) + er2 * D * .62 + Math.max(0, put - .86) * D * .10) }; return pleaca(S, p, solutieSut(b, T, v, a.ef ?? clamp((T.z - b.z) * s * .06, -.5, .5)), { fel: "sut", scutit: true });
  }
  if (a.fel === "pasa" || a.fel === "adanc") {
    let x = a.x, z = a.z; if (q) { const d0 = hy(q.x - b.x, q.z - b.z), T = d0 / 14; x = q.x + q.vx * T * .75; z = q.z + q.vz * T * .75; if (a.fel === "adanc") { const g = clamp(5 + d0 * .28, 6, 13) * (a.put ? lerp(.75, 1.35, a.put) : 1); x = clamp(x + s * g, -LX + 3, LX - 3); if (x * s > LX - 9) x = s * Math.max(LX - 9, q.x * s); z = lerp(z, z * .93, .5); } }
    x = clamp(x, -LX + .5, LX - .5); z = clamp(z, -LZ + .5, LZ - .5); const dx = x - b.x, dz = z - b.z, d = Math.max(2, hy(dx, dz)), er = eroare(S, p, .030, pr), [ux, uz] = cadre(er, [dx / d, dz / d]);
    if (a.fel === "adanc" && (a.sus || (q && curat(S, p, x, z, 17) < .28 && d > 12))) { const l = solutieLob(b, b.x + ux * d, b.z + uz * d, .62, .3); return pleaca(S, p, { ...l, wx: uz * 25, wz: -ux * 25 }, { fel: "adanc", la: a.la, x, z, scutit }); }
    const v = Math.min(27, vitezaPasa(d, a.fel === "adanc" ? 4.2 : 6.8, S.vreme)) * (1 + gauss(S.r) * .035); return pleaca(S, p, { vx: ux * v, vz: uz * v, vy: b.y > .4 ? -1 : 0 }, { fel: a.fel, la: a.la, x, z, scutit });
  }
  // mingi înalte: centrare, pasă lungă, degajare
  let x = a.x, z = a.z, yf = a.yf ?? .5, el = a.el ?? .62; if (q && x === undefined) { const T = 1.1; x = q.x + q.vx * T * .7; z = q.z + q.vz * T * .7; }
  const d = hy(x - b.x, z - b.z), er = eroare(S, p, .042, pr), [ux, uz] = cadre(er, [(x - b.x) / d, (z - b.z) / d]), D = Math.max(6, d * (1 + gauss(S.r) * .035 * nv(S, p).er)), l = solutieLob(b, b.x + ux * D, b.z + uz * D, el, yf); pleaca(S, p, l, { fel: a.fel, la: a.la, x: b.x + ux * D, z: b.z + uz * D, scutit });
}
/** Începe gestul; mingea pleacă la contact. */
function loveste(S, p, a) { if (p.act || p.jos > 0) return; const T = a.fel === "sut" ? .17 : a.fel === "pasa" ? .08 : .13; p.act = { tip: "lov", fel: a.fel, t: 0, T, dur: T + .26, a, gata: false }; }

/** Alegerea coechipierului pentru omul care ține stickul spre (dx, dz). */
function alegeColeg(S, p, dx, dz, fel, put) {
  const l = hy(dx, dz), ux = l > .2 ? dx / l : Math.cos(p.h), uz = l > .2 ? dz / l : Math.sin(p.h), s = S.sens[p.e]; let best = null, bs = -1e9; const dv = lerp(8, 34, put ?? .3);
  for (const q of S.juc) { if (q.e !== p.e || q === p || q.ros) continue; const X = q.x + q.vx * .4 - p.x, Z = q.z + q.vz * .4 - p.z, d = hy(X, Z); if (d < 2.5 || d > 48) continue; const c = (X * ux + Z * uz) / d; if (c < .25) continue; const sc = c * 3.4 + curat(S, p, q.x, q.z) * (fel === "lung" ? .15 : 1.25) - abs(d - dv) * (put > .35 ? .035 : .018) - (q.i === 0 ? .8 : 0) + (fel === "adanc" ? .02 * (q.x - p.x) * s + (q.u > .6 ? .3 : 0) : 0); if (sc > bs) { bs = sc; best = q; } }
  return best;
}
/** Ținta șutului: unde bate stickul în linia porții, trasă puțin spre colț. */
function tintaSut(S, p, dx, dz) { const s = S.sens[p.e], D = Math.max(2, s * LX * s - S.minge.x * s); let z; if (hy(dx, dz) < .25 || dx * s < -.3) z = -Math.sign(portar(S, 1 - p.e).z || (S.r() - .5)) * 2.4; else { z = S.minge.z + (dz / Math.max(.32, dx * s)) * D; if (abs(dz) < .2) z = clamp(S.minge.z, -1.6, 1.6); } return clamp(z, -3.05, 3.05); }
function actiuneOm(S, p, but, put, c) {
  const s = S.sens[p.e], X = p.x * s;
  if (but === "sut") return { fel: "sut", z: tintaSut(S, p, c.x, c.z), put: clamp(.28 + put * .72, 0, 1) };
  if (but === "lung") { const ap = X > LX - 32 && abs(p.z) > 12; if (ap) { let bst = null, bs = -9; for (const q of S.juc) if (q.e === p.e && q !== p && !q.ros && inCareu(q.x + q.vx, q.z, s)) { const sc = -abs(abs(q.z) - 3) * .1 + (q.z * p.z < 0 ? .3 : 0) + presiune(S, q) * .1; if (sc > bs) { bs = sc; bst = q; } } return { fel: "lung", la: bst ? bst.id : -1, x: s * (LX - lerp(7, 11, put)), z: bst ? clamp(bst.z, -8, 8) : -Math.sign(p.z) * 3, yf: 1.9, el: .52 }; }
    const q = alegeColeg(S, p, c.x, c.z, "lung", Math.max(.45, put)); if (q) return { fel: "lung", la: q.id }; }
  const q = alegeColeg(S, p, c.x, c.z, but, put); if (q) return { fel: but === "lung" ? "lung" : but, la: q.id, put };
  const l = hy(c.x, c.z), ux = l > .2 ? c.x / l : Math.cos(p.h), uz = l > .2 ? c.z / l : Math.sin(p.h), d = lerp(9, 26, put); return { fel: but === "lung" ? "lung" : "pasa", la: -1, x: clamp(p.x + ux * d, -LX + 1, LX - 1), z: clamp(p.z + uz * d, -LZ + 1, LZ - 1) };
}

/* ─── Cine ajunge primul la minge ─── */
function recalc(S) {
  S.traj = viitor(S.minge, S.vreme, 34); const own = S.pos >= 0 ? S.juc[S.pos] : null;
  for (const p of S.juc) { p.tb = 99; if (p.ros) continue; if (own && own.e !== p.e) { const x = own.x + own.vx * .3, z = own.z + own.vz * .3; p.tb = timp(S, p, x, z); p.ix = x; p.iz = z; continue; } if (own) { p.tb = p === own ? 0 : 50; continue; }
    for (let k = 0; k < S.traj.length; k++) { const q = S.traj[k]; if (q.y > (p.i === 0 ? 2.5 : 1.9)) continue; if (abs(q.x) > LX + .5 || abs(q.z) > LZ + .5) break; const t = timp(S, p, q.x, q.z); if (t <= k * .1 + .02 || k === S.traj.length - 1) { p.tb = Math.max(t, k * .1); p.ix = q.x; p.iz = q.z; break; } } if (p.tb > 98) { const q = S.traj[Math.min(6, S.traj.length - 1)]; p.ix = clamp(q.x, -LX, LX); p.iz = clamp(q.z, -LZ, LZ); p.tb = 8 + timp(S, p, p.ix, p.iz); } }
  for (const e of [0, 1]) { let a = -1, b = -1; for (let i = 1; i < 11; i++) { const p = S.juc[e * 11 + i]; if (p.ros) continue; const t = p.tb - (p.id === S.prim[e] ? .12 : 0); if (a < 0 || t < S.juc[a].tb) { b = a; a = p.id; } else if (b < 0 || t < S.juc[b].tb) b = p.id; } S.prim[e] = a; S.doi[e] = b; S.ofs[e] = linieOfsaid(S, e); }
}

/* ─── Tactica: unde stă fiecare ─── */
function tactica(S, e) {
  const s = S.sens[e], b = S.minge, bX = b.x * s, bZ = b.z * s, atac = S.echPos === e, own = S.pos >= 0 ? S.juc[S.pos] : null, m = S.echipe[e].ment || 0, linie = atac ? clamp(bX - 23 + 5 * m, -35, 12) : clamp(bX - 23 + 4 * m, -45, -7), len = atac ? 48 : 37;
  const liberi = []; for (let i = 1; i < 11; i++) { const p = S.juc[e * 11 + i]; if (p.ros) continue; let X = linie + p.u * len, Z = p.w * (atac ? 29.5 : 19) + bZ * (atac ? .14 : .44); p.urg = 0;
    if (atac) {
      if (p.u >= .7) { X = Math.min(X + (bX > 0 ? 8 : 2), S.ofs[e] - .5); if (p.fuga > S.t) { X = Math.min(S.ofs[e] + 12, LX - 6); Z = Z * .75; p.urg = 1; } else if (own && own.e === e && S.t > p.fuga + 2.2 && S.r() < .12 && presiune(S, own) > 1.8) p.fuga = S.t + 1.5; }
      if (bX > LX - 30 && abs(bZ) > 13 && p.u >= .5 && abs(p.w * 30 - bZ) > 12) { const k = p.u >= .9 ? (p.w <= 0 ? [6, -Math.sign(bZ) * 1] : [9, Math.sign(bZ) * 3.5]) : p.u >= .7 || abs(p.w) > .5 ? [9, -Math.sign(bZ) * 7] : [17, Math.sign(bZ) * 3 * (p.w || 1)]; X = Math.min(LX - k[0], Math.max(S.ofs[e] - .3, bX)); Z = k[1]; p.urg = .6; }
      if (own && own.e === e && own !== p) { const dX = X - bX, dZ = Z - bZ, d = hy(dX, dZ); if (d < 9) { X = bX + dX / d * 9 || X; Z = bZ + dZ / d * 9 || Z; } }
    } else liberi.push(p);
    p.tx = clamp(X, -LX + 3, LX - 2) * s; p.tz = clamp(Z, -LZ + 1.5, LZ - 1.5) * s;
  }
  if (!atac) {                                                    // marcaj: cei mai periculoși adversari primesc câte un om, între ei și poartă
    const pr = S.juc[S.prim[e]], prinsi = new Set(pr ? [pr.id] : []), peric = S.juc.filter((o) => o.e !== e && !o.ros && o.i > 0 && o.id !== S.pos && o.x * s < 12).sort((x, y) => x.x * s + abs(x.z) * .3 - y.x * s - abs(y.z) * .3);
    for (const o of peric) { let bun = null, bd = 13; for (const p of liberi) { if (prinsi.has(p.id)) continue; const d = hy(o.x - p.tx, o.z - p.tz) + (p.u > .6 ? 7 : 0); if (d < bd) { bd = d; bun = p; } } if (!bun) continue; prinsi.add(bun.id); const gx = -s * LX - o.x, gz = -o.z, l = hy(gx, gz) || 1, k = clamp(1.15 - (o.x * s + 30) / 60, .45, .92), dm = hy(o.x - b.x, o.z - b.z) > 25 ? 3.2 : 1.5; bun.tx = lerp(bun.tx, o.x + gx / l * dm, k * .85); bun.tz = lerp(bun.tz, o.z + gz / l * dm, k); if (o.x * s < -18) bun.urg = .6; }
    const d2 = S.juc[S.doi[e]], omc = S.om[e] && S.ctl[e].activ === S.prim[e]; if (d2 && own && own.e !== e && !(omc && S.ctl[e].prec.adanc)) { const gx = -s * LX - b.x, gz = -b.z, l = hy(gx, gz) || 1; const ap = S.om[e] ? 3.4 : 5.5; d2.tx = b.x + gx / l * ap; d2.tz = b.z + gz / l * ap; d2.urg = S.om[e] ? 1 : .7; }
  }
}
function portarul(S, p) {
  const s = S.sens[p.e], b = S.minge, gx = -s * LX, dx = b.x - gx, dz = b.z, d = hy(dx, dz) || 1, own = S.pos >= 0 ? S.juc[S.pos] : null; let iese = clamp(d * .09, .7, 5.5); if (b.x * s > 0) iese = 9; p.urg = 0;
  if (own && own.e !== p.e && d < 21 && abs(b.z) < 15) { let ap = 0; for (let i = 1; i < 11; i++) { const o = S.juc[p.e * 11 + i]; if (!o.ros && hy(o.x - gx, o.z) < d - .8 && hy(o.x - b.x, o.z - b.z) < 6) ap++; } if (!ap) { iese = d * .46; p.urg = 1; } }
  p.tx = gx + dx / d * iese; p.tz = clamp(dz / d * iese, -8, 8);
  if (!own && S.pasa?.fel !== "sut" && p.tb < Math.min(S.juc[S.prim[1 - p.e]]?.tb ?? 9, S.prim[p.e] >= 0 ? S.juc[S.prim[p.e]].tb + .15 : 9) - .1 && inCareu(p.ix, p.iz, -s)) { p.tx = p.ix; p.tz = p.iz; p.urg = 1; }
}

/* ─── Calculatorul cu mingea la picior ─── */
function decide(S, p) {
  const N = nv(S, p), s = S.sens[p.e], X = p.x * s, Z = p.z * s, pr = presiune(S, p), zg = () => 1 + (S.r() - .5) * 2 * N.zg; p.dec = N.rz * (.7 + S.r() * .6);
  if (p.i === 0) { const q = colegBun(S, p, .8); return loveste(S, p, q && pr > 5 ? { fel: "pasa", la: q.id } : { fel: "lung", la: -1, x: p.x + s * 48, z: clamp(p.z + (S.r() - .5) * 34, -26, 26), el: .72 }); }
  const D = hy(LX - X, Z), v0 = val(X, Z); let best = null, bs = -9; const cand = (sc, a) => { if (sc > bs) { bs = sc; best = a; } };
  if (D < 30 && X < LX - 1) { let bl = 1; for (let i = 1; i < 11; i++) { const o = S.juc[(1 - p.e) * 11 + i]; if (o.ros) continue; const ox = o.x * s - X, oz = o.z * s - Z, l = (ox * (LX - X) - oz * Z) / D; if (l > .3 && l < Math.min(D, 9)) { const pe = abs(ox * -Z - oz * (LX - X)) / D; if (pe < .9 + l * .06) bl *= .55; } } const g = portar(S, 1 - p.e); cand((v0 * .80 * (.35 + .65 * bl) + xG(X, Z) * bl * 2.2 + (D < 12 ? .3 : D < 25 ? .2 * bl : D < 30 ? .1 * bl : 0)) * zg() * N.sut, { fel: "sut", z: (g.z > 0 ? -1 : 1) * lerp(2.2, 3.0, S.r()) * (S.r() < .8 ? 1 : -1), put: clamp(.35 + D / 45 + S.r() * .2, 0, .95) }); }
  // după câteva secunde de pase fără rost, echipa caută tot mai hotărât drumul spre poartă
  const gr = clamp((S.t - S.tEch - 6) / 10, 0, 1), risc = lerp(.10, .30, clamp((-X + 10) / 45, 0, 1)) * (1 - .6 * gr);
  for (const q of S.juc) { if (q.e !== p.e || q === p || q.ros) continue; const d = hy(q.x - p.x, q.z - p.z); if (d < 4 || d > 42) continue; const qx = q.x + q.vx * .6, qz = q.z + q.vz * .6, of = q.x * s > S.ofs[p.e] + .1; if (of && S.r() < .93) continue; const sp = presiune(S, q), sg = curat(S, p, qx, qz) * clamp(.55 + sp * .13, .55, 1) * clamp(1.25 - d / 80, .6, 1), vq = val(qx * s, qz * s) + .020 * Math.min(sp, 8) - (pr > 2.6 ? .03 : 0) - .008 * Math.max(0, 11 - d) + gr * .0045 * clamp(qx * s - X, -14, 22);
    if (q.i > 0 || pr < 3) cand((sg * vq - (1 - sg) * risc) * zg() + (pr < 2.2 ? .025 : 0) - (q.i === 0 ? .03 : 0) - (q.id === p.dela ? .09 : 0), { fel: "pasa", la: q.id });
    if (q.u > .6 && q.x * s > X - 2 && X > -30) { const tx = clamp(qx * s + 9, -50, LX - 9), tq = timp(S, q, tx * s, qz), jo = curat(S, p, tx * s, qz, 17), sa = sansaAdanc(S, q, tx * s, qz, tq) * (jo > .3 ? lerp(.7, 1, jo) : d > 14 ? .55 : .2); cand((sa * val(tx, qz * s) * 1.1 - (1 - sa) * risc) * zg(), { fel: "adanc", la: q.id }); }
    if (d > 24 && sp > 5) { const sl = .62; cand((sl * vq - (1 - sl) * risc * .7) * zg(), { fel: "lung", la: q.id }); } }
  if (X > LX - 24 && abs(Z) > 13) { const cei = S.juc.filter((q) => q.e === p.e && q !== p && !q.ros && inCareu(q.x + q.vx * .8, q.z, s)); if (cei.length) { const q = cei[Math.floor(S.r() * cei.length)]; cand((v0 * .72 + .045 * cei.length + (X > LX - 9 ? .10 : 0)) * zg(), { fel: "lung", la: q.id, x: s * (LX - 6 - S.r() * 5), z: clamp(q.z, -7, 7), yf: 1.9, el: .5 }); } }
  // conducere: opt direcții
  let db = -9, dd = null; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a), nx = X + cx * 6, nz = Z + cz * 6; if (abs(nz) > LZ - 1 || nx > LX - 1) continue; let lib = 9; for (let i = 0; i < 11; i++) { const o = S.juc[(1 - p.e) * 11 + i]; if (o.ros) continue; const ox = (o.x + o.vx * .3) * s - X, oz = (o.z + o.vz * .3) * s - Z, l = clamp(ox * cx + oz * cz, 0, 7); lib = Math.min(lib, hy(ox - cx * l, oz - cz * l) + l * .25); } const pk = clamp(.55 + lib * .14, .45, .985), al = Math.cos(a - Math.atan2(p.vz * s, p.vx * s)) * .008, sc = pk * val(nx, nz) - (1 - pk) * risc + al; if (sc > db) { db = sc; dd = { x: cx * s, z: cz * s, sp: lib > 3.4 && pr > 1.8 }; } }
  if (X < -22 && pr < 2.5) cand(v0 * .72, { fel: "lung", la: -1, x: p.x + s * 38, z: clamp(p.z * 1.2, -28, 28), el: .75 });
  if (dd) { p.con = dd; if (db * zg() + (pr > 3 ? .04 : .012) >= bs && !(S.t - p.tPos > 5)) return; }
  if (best && !(S.t - p.tPos < .28 && pr > 1.5)) loveste(S, p, best);
}
/** Cine ajunge primul la o minge trimisă în spatele apărării. */
function sansaAdanc(S, q, x, z, tq) { let m = 9; for (let i = 0; i < 11; i++) { const o = S.juc[(1 - q.e) * 11 + i]; if (!o.ros) m = Math.min(m, timp(S, o, x, z)); } return clamp(.88 / (1 + Math.exp(-(m - tq + .25) * 4)), 0, .85); }
function colegBun(S, p, min = 0) { let b = null, bs = min; for (const q of S.juc) { if (q.e !== p.e || q === p || q.ros || q.i === 0) continue; const d = hy(q.x - p.x, q.z - p.z); if (d < 7 || d > 32) continue; const c = curat(S, p, q.x, q.z) * clamp(presiune(S, q) / 5, .3, 1); if (c > bs) { bs = c; b = q; } } return b; }

/* ─── Mișcarea ─── */
function misca(S, p, dx, dz, vm) {
  const slab = p.act ? (p.act.tip === "lov" ? .55 : .25) : 1, ac = (13 + 6 * p.a.vit) * slab * (S.vreme === "senin" ? 1 : .86); let ax = dx * vm - p.vx, az = dz * vm - p.vz; const l = hy(ax, az), m = ac * DT * (hy(p.vx, p.vz) > 5.5 ? .72 : 1); if (l > m) { ax *= m / l; az *= m / l; } p.vx += ax; p.vz += az;
}
function mergi(S, p, x, z, urg) { const dx = x - p.x, dz = z - p.z, d = hy(dx, dz); if (d < .25) return misca(S, p, 0, 0, 0); const sp = urg >= 1 || (d > (urg > 0 ? 3.5 : 9) && p.st > .3), v = Math.min(vmax(S, p, sp), d * (urg >= 1 ? 4.5 : 1.7) + .3); if (sp) p.sp = true; misca(S, p, dx / d, dz / d, v); }
/** Un om cu bastonul: direcția lui, cu ajutor ușor la primirea unei pase. */
function condusOm(S, p, c) {
  const l = Math.min(1, hy(c.x, c.z)), own = S.pos === p.id, vine = !own && S.pos < 0 && (S.pasa?.la === p.id || (S.prim[p.e] === p.id && p.tb < 1.2)); let ux = l > .15 ? c.x / hy(c.x, c.z) : 0, uz = l > .15 ? c.z / hy(c.x, c.z) : 0;
  if (vine) { const dx = p.ix - p.x, dz = p.iz - p.z, d = hy(dx, dz); if (!ux && !uz) return mergi(S, p, p.ix, p.iz, 1); if (d > .5) { const cos = (dx * ux + dz * uz) / d; if (cos > -.35 || S.pasa?.la === p.id && S.t - S.kickT < 1.6) { const k = .82; ux = lerp(ux, dx / d, k); uz = lerp(uz, dz / d, k); const q = hy(ux, uz) || 1; ux /= q; uz /= q; p.sp = c.sprint || d > 3; return misca(S, p, ux, uz, vmax(S, p, p.sp)); } } }
  if (!own && c.adanc && S.pos >= 0 && S.juc[S.pos].e !== p.e) { const o = S.juc[S.pos], s = S.sens[p.e], gx = -s * LX - S.minge.x, gz = -S.minge.z, g = hy(gx, gz) || 1; return mergi(S, p, S.minge.x + gx / g * 1.5 + o.vx * .25, S.minge.z + gz / g * 1.5 + o.vz * .25, 1); }
  p.sp = c.sprint && l > .4; if (!ux && !uz) return misca(S, p, 0, 0, 0); misca(S, p, ux, uz, vmax(S, p, p.sp) * (l < .7 ? .6 : 1) * (own ? lerp(.88, .95, p.a.dri) : 1));
}
function corp(S, p) {                                            // integrarea, orientarea, oboseala
  if (p.y > 0 || p.vy) { p.vy -= 9.81 * DT; p.y = Math.max(0, p.y + p.vy * DT); if (p.y === 0) p.vy = 0; }
  p.x = clamp(p.x + p.vx * DT, -LX - 4.5, LX + 4.5); p.z = clamp(p.z + p.vz * DT, -LZ - 3, LZ + 3); const v = hy(p.vx, p.vz); p.faza += v * DT * lerp(2.5, 1.62, clamp((v - 2) / 6, 0, 1));
  const tinta = v > 1.3 && !(p.i === 0 && !p.sp) ? Math.atan2(p.vz, p.vx) : Math.atan2(S.minge.z - p.z, S.minge.x - p.x); if (!p.act || p.act.tip === "lov") p.h = unghi(p.h + clamp(unghi(tinta - p.h), -11 * DT, 11 * DT));
  p.st = clamp(p.st + (p.sp ? -(.075 - .035 * p.a.fiz) : .052) * DT, 0, 1);
}

/* ─── Mingea și oamenii ─── */
function ia(S, p, fel = "") {
  const vechi = S.echPos, pa = S.pasa;
  if (pa && pa.e === p.e && pa.of.includes(p.id) && S.faza === "joc") return fluier(S, { tip: "libera", e: 1 - p.e, x: p.x, z: p.z, ofsaid: p.id });
  if (pa && pa.e === p.e && pa.de !== p.id && pa.fel !== "sut") { if (pa.la >= 0) S.stat[p.e].reusite++; S.assist = pa.de; } else if (!pa || pa.e !== p.e) S.assist = -1;
  p.dela = pa && pa.e === p.e ? pa.de : -1; S.pos = p.id; S.ultim = p.id; S.echPos = p.e; S.pasa = null; p.tPos = S.t; p.dec = nv(S, p).rz * (.5 + S.r() * .5); S.tAt = 0; if (vechi !== p.e) S.tEch = S.t; if (vechi !== p.e) S.ev.push({ tip: "castigata", de: p.id, fel }); if (S.om[p.e] && p.i > 0) { S.ctl[p.e].activ = p.id; S.ctl[p.e].tS = S.t; } recalc(S);
  const c = S.ctl[p.e]; if (S.om[p.e] && c.buf && S.t - c.buf.t < .75 && p.i > 0) { const b = c.buf; c.buf = null; loveste(S, p, actiuneOm(S, p, b.but, b.put, c.prec)); }
}
function capul(S, p) {                                           // lovitura de cap: șut, degajare sau pasă
  const b = S.minge, s = S.sens[p.e], X = p.x * s, om = S.om[p.e] && S.ctl[p.e].activ === p.id, buf = om && S.ctl[p.e].buf && S.t - S.ctl[p.e].buf.t < .9 ? S.ctl[p.e].buf.but : null; S.ev.push({ tip: "cap", de: p.id }); p.act = { tip: "cap", t: 0, T: 0, dur: .45, gata: true }; const pa = S.pasa; if (pa && pa.e === p.e && pa.of.includes(p.id)) return ia(S, p); if (pa && pa.e === p.e && pa.la >= 0) S.stat[p.e].reusite++; S.assist = pa && pa.e === p.e ? pa.de : -1; S.echPos = p.e; if (om) S.ctl[p.e].buf = null;
  const D = hy(LX - X, p.z); if (D < 17 && (buf === "sut" || !buf)) { const z = om ? tintaSut(S, p, S.ctl[p.e].prec.x || 0, S.ctl[p.e].prec.z || 0) : (S.r() < .5 ? -1 : 1) * (1.2 + S.r() * 1.8), er = gauss(S.r) * .115 * (1.4 - p.a.fiz * .7); return pleaca(S, p, solutieSut(b, { x: s * LX, z: z + er * D, y: Math.max(.2, .9 + gauss(S.r) * .085 * D) }, 13.5 + 4 * p.a.fiz * S.r() + 1.5, 0), { fel: "sut", scutit: true }); }
  if (X < -LX + 32 && !buf) { const a = Math.atan2(clamp(p.z * s, -20, 20) * .06, 1) + (S.r() - .5) * .7; return pleaca(S, p, { vx: s * Math.cos(a) * 13.5, vz: s * Math.sin(a) * 13.5, vy: 6 }, { fel: "degajare" }); }
  const q = colegBun(S, p, .2); if (q) { const d = hy(q.x - p.x, q.z - p.z); if (d < 16) { const l = solutieLob(b, q.x, q.z, .25, .5); return pleaca(S, p, l, { fel: "pasa", la: q.id, x: q.x, z: q.z }); } } pleaca(S, p, { vx: s * 7 + p.vx * .4, vz: (S.r() - .5) * 6, vy: 2 }, { fel: "degajare" });
}
function conduce(S, p) {                                         // mingea la picior: atinsă din pas în pas, nu lipită
  const b = S.minge, v = hy(p.vx, p.vz), ux = v > .4 ? p.vx / v : Math.cos(p.h), uz = v > .4 ? p.vz / v : Math.sin(p.h); S.tAt -= DT;
  const dx = b.x - p.x, dz = b.z - p.z, d = hy(dx, dz); if (d > (v > 6 ? 2.7 : 2.0) || b.y > 1.2) { S.pos = -1; return; }
  const lat = abs(dx * uz - dz * ux), T = v > 6 ? .30 : .20; if (S.tAt <= 0 || (lat > .42 && d < 1.5) || dx * ux + dz * uz < -.05) { const av = .42 + v * (v > 6 ? .115 : .06), tx = p.x + p.vx * T + ux * av, tz = p.z + p.vz * T + uz * av; b.vx = clamp((tx - b.x) / T, -14, 14); b.vz = clamp((tz - b.z) / T, -14, 14); if (b.y > R + .05) b.vy = Math.min(b.vy, -1); b.wy = 0; if (S.tAt <= 0 && v > 2) S.ev.push({ tip: "atinge", de: p.id }); S.tAt = T; }
}
function contacte(S) {
  const b = S.minge, own = S.pos >= 0 ? S.juc[S.pos] : null, vb = hy(b.vx, b.vy, b.vz);
  if (own) return;
  let bun = null, bs = -9; const sus = b.y > 1.25;
  for (const p of S.juc) {
    if (p.ros || p.cd > 0 || p.jos > 0) continue; const d = hy(b.x - p.x, b.z - p.z); if (d > 3.2) continue; const s = S.sens[p.e];
    if (p.i === 0 && inCareu(p.x, p.z, -s) && inCareu(b.x, b.z, -s) && !(S.pasa && S.pasa.e === p.e && S.pasa.fel === "pasa")) { const r = mainile(S, p, vb); if (r) return; continue; }
    if (sus) { if (b.y < 2.55 + .25 * p.a.fiz && d < 1.0 && b.vy < 3 && !p.act) { if (p.roll === S.kick) continue; p.roll = S.kick; const sc = p.a.fiz * .8 + S.r() * .8 - d * .3 + (S.pasa?.la === p.id ? .25 : 0) + (p.e !== S.pasa?.e ? .12 : 0); if (sc > bs) { bs = sc; bun = p; } } continue; }
    if (vb > 13 && S.pasa?.la !== p.id && d < .42 && b.y < 1.75) { if (p.e === S.pasa?.e && S.pasa?.fel !== "sut") continue; const peste = S.r() < .6, k = (peste ? .32 : -.25) * (1 + S.r() * .6), a = (S.r() - .5) * 2.2; [b.vx, b.vz] = cadre(a, [b.vx * k, b.vz * k]); b.vy = peste ? 2 + S.r() * 4 : S.r() * 4; p.cd = .3; S.ultim = p.id; S.kick++; S.kickT = S.t; S.ev.push({ tip: "bloc", de: p.id }); if (S.pasa) S.pasa.la = -1; S.peP = false; recalc(S); return; }
    if (b.y < 1.25 && d < .85 && !(p.act && p.act.tip !== "lov")) { if (S.pasa && S.pasa.e !== p.e && S.pasa.la >= 0) { if (p.roll === S.kick) continue; p.roll = S.kick; if (S.r() > clamp(.30 + .42 * p.a.apa - Math.max(0, vb - 9) * .035, .10, .9)) continue; } if (S.pasa && S.pasa.e === p.e && S.pasa.la >= 0 && S.pasa.la !== p.id && vb > 9) continue; if (S.pasa?.fel === "sut" && S.pasa.e === p.e && vb > 11) continue; const sc = 2 - d + (S.pasa?.la === p.id ? .3 : 0); if (sc > bs) { bs = sc; bun = p; } }
  }
  if (!bun) return; if (sus) { bun.vy = 2.4; bun.y = .02; const lin = presiune(S, bun) > 2.6 && b.y < 2.2 && !(S.om[bun.e] && S.ctl[bun.e].buf) && !(inCareu(bun.x, bun.z, S.sens[bun.e])); return b.y > 1.45 && !lin ? capul(S, bun) : (b.vx *= .15, b.vz *= .15, b.vy = -1, ia(S, bun, "piept")); }
  const p = bun, st = p.a.dri * .6 + p.a.pas * .4, rel = hy(b.vx - p.vx, b.vz - p.vz), er = Math.max(0, rel - 6) * .035 * (1.25 - st) * S.r(), ax = b.vx / (vb || 1), az = b.vz / (vb || 1); b.vx = p.vx + ax * er * 14; b.vz = p.vz + az * er * 14; b.vy *= .2; b.wx = b.wy = b.wz = 0; ia(S, p); S.tAt = .10 + er * .3;
}
/** Portarul: mâinile, plonjonul. Întoarce true dacă a atins mingea. */
function mainile(S, p, vb) {
  const b = S.minge, A = p.act; let dist; if (A?.tip === "plonj") { const M = manaPortar(p), cx = p.x, cz = p.z, ux = M.z - cz, uy = M.y - A.yc, l = ux * ux + uy * uy || 1, t = clamp(((b.z - cz) * ux + (b.y - A.yc) * uy) / l, 0, 1); dist = hy(b.x - cx, b.y - A.yc - uy * t, b.z - cz - ux * t) - .16; } else dist = b.y < 2.45 ? hy(b.x - p.x, b.z - p.z) - (b.y > 2 ? .30 : .52) : 9;
  if (dist > .30) return false; const s = S.sens[p.e], por = p.a.por * nv(S, p).por, sut = S.pasa?.fel === "sut" && S.pasa.e !== p.e; if (sut && p.roll !== S.kick) { p.roll = S.kick; if (S.r() > clamp(1.03 - Math.max(0, vb - 17) * .030 + (por - .7) * .5, .35, .99)) { p.cd = .3; return false; } } else if (sut && p.cd > 0) return false;
  if (sut) { S.stat[p.e].parade++; S.ev.push({ tip: "parada", de: p.id, forta: vb }); }
  if (vb < 15 + 6 * por && S.r() < .55 + .45 * por) { S.pasa = null; ia(S, p); S.maini = p.id; S.tm = 0; b.vx = b.vy = b.vz = 0; S.ev.push({ tip: "prinsa", de: p.id }); return true; }
  const l = Math.sign(b.z - p.z) || 1; b.vx = abs(b.z) > 1.2 && S.r() < .74 ? -s * (3 + S.r() * 3) : s * (1.5 + S.r() * 5); b.vz = l * (4 + S.r() * 6); b.vy = 1 + S.r() * 3; p.cd = .7; S.ultim = p.id; S.kick++; S.kickT = S.t; S.pasa = null; S.peP = false; recalc(S); return true;
}
export function manaPortar(p, A = p.act) { const f = treapta(0, 1, clamp(A.t / A.T, 0, 1.0)); return { z: lerp(A.z0, A.tz, f), y: lerp(1.05, A.ty, f), f }; }
function reflex(S, p) {                                          // hotărârea de a plonja
  if (p.act || p.jos > 0 || S.pos >= 0) return; const s = S.sens[p.e], b = S.minge, gx = -s * LX, vx = b.vx * -s; if (vx < 7 || hy(b.x - gx, b.z) > 34) return; const por = clamp(p.a.por * nv(S, p).por, .2, 1.1); if (S.t - S.kickT < lerp(.30, .10, por)) return;
  const t = (abs(b.x - p.x)) / vx; if (t > .75 || (b.x - p.x) * s < 0) return; const l = S.traj, k = clamp((S.t - S.tTraj + t) * 10, 0, l.length - 1.01), i = Math.floor(k), z = lerp(l[i].z, l[i + 1].z, k - i) + gauss(S.r) * .22 * (1.15 - por), y = clamp(lerp(l[i].y, l[i + 1].y, k - i), .12, 2.5); const zg = z + (z - p.z) * .1; if (abs(zg) > PO.sl + 1.0 || y > 2.7) return;
  const dz = z - p.z, d = hy(dz * .95, (y - 1.05) * .6), reach = lerp(2.35, 3.0, por); if (abs(dz) < .38 && y < 2.0) return; const T = Math.max(.16, d / lerp(5.4, 7.6, por)); const tz = p.z + clamp(dz, -reach, reach); p.act = { tip: "plonj", t: 0, T, dur: T + .85, z0: p.z, tz, ty: y, yc: 1, gata: true }; p.roll = -1; S.ev.push({ tip: "plonjon", de: p.id });
}

/* ─── Deposedări și faulturi ─── */
function ataca(S, p, fel) { if (p.act || p.jos > 0) return; const b = S.minge, dx = b.x - p.x, dz = b.z - p.z, d = hy(dx, dz) || 1; p.h = d < 4 ? Math.atan2(dz, dx) : p.h; p.act = fel === "alunec" ? { tip: "alunec", t: 0, T: 0, dur: 1.05, gata: false } : { tip: "depos", t: 0, T: .13, dur: .42, gata: false }; const v = fel === "alunec" ? Math.max(7.4, hy(p.vx, p.vz) + 1.2) : Math.max(4.5, hy(p.vx, p.vz)); p.vx = Math.cos(p.h) * v; p.vz = Math.sin(p.h) * v; S.ev.push({ tip: fel === "alunec" ? "alunecare" : "incearca", de: p.id }); }
function rezolvaAtac(S, p) {
  const A = p.act, b = S.minge, o = S.pos >= 0 ? S.juc[S.pos] : null, al = A.tip === "alunec"; if (al ? A.t > .55 : A.t < A.T) return; if (!al) A.gata = true; const d = hy(b.x - p.x - Math.cos(p.h) * .4, b.z - p.z - Math.sin(p.h) * .4); if (S.maini >= 0) return;
  if (!o || o.e === p.e) { if (al && d < .9 && S.pos < 0 && b.y < .6) { A.gata = true; const a = p.h + (S.r() - .5); pleaca(S, p, { vx: Math.cos(a) * 9, vz: Math.sin(a) * 9, vy: 1 }, { fel: "degajare" }); } return; }
  const dO = hy(o.x - p.x, o.z - p.z), spate = Math.cos(o.h - Math.atan2(o.z - p.z, o.x - p.x)) > .45 && hy(o.vx, o.vz) > 1.5; if (d > (al ? 1.0 : 1.15) && dO > .75) return; A.gata = true;
  const c = (al ? .52 : .27) + .55 * (p.a.apa - o.a.dri) + (d < hy(b.x - o.x, b.z - o.z) ? .16 : 0) - (spate ? .22 : 0) + (hy(o.vx, o.vz) > 6.2 ? .12 : 0) + clamp((S.t - o.tPos - 2.2) * .055, 0, .26) + (S.om[p.e] ? .10 : (1.15 - nv(S, p).tac) * .10);
  if (S.r() < c && d < 1.6) { S.ev.push({ tip: "deposedare", de: p.id, la: o.id }); if (!al && S.r() < .6) { o.cd = .55; b.vx = p.vx * .7; b.vz = p.vz * .7; return ia(S, p, "deposedare"); } o.cd = .35; const a = p.h + (S.r() - .5) * 1.6, v = al ? 7 + S.r() * 4 : 4 + S.r() * 3; S.pos = -1; b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = S.r(); S.ultim = p.id; S.kick++; S.kickT = S.t; S.pasa = null; if (al && S.r() < .5) o.jos = .8; recalc(S); return; }
  const f = (al ? .36 : .07) + (spate ? (al ? .3 : .10) : 0); if (S.r() < f && dO < 1.7) { o.jos = 1.6; S.stat[p.e].faulturi++; const g = S.r(), s = S.sens[p.e], cart = al ? (g < .05 ? "rosu" : g < .42 ? "galben" : "") : g < .10 ? "galben" : ""; let cc = cart; if (cart === "galben") { p.gal++; S.stat[p.e].galbene++; if (p.gal > 1) cc = "rosu"; } if (cc === "rosu") { S.stat[p.e].rosii++; p.elim = true; } S.ev.push({ tip: "fault", de: p.id, la: o.id, cartonas: cc }); const pen = inCareu(o.x, o.z, -s); fluier(S, { tip: pen ? "penalty" : "libera", e: o.e, x: pen ? -s * (LX - PUNCT) : clamp(o.x, -LX + 1, LX - 1), z: pen ? 0 : clamp(o.z, -LZ + 1, LZ - 1) }); }
}

/* ─── Fluierul și repunerile ─── */
function pregateste(S, rep) { S.rep = { ...rep, t: 0, exec: null, om: false }; }
function fluier(S, rep) { if (S.faza !== "joc") return; S.faza = "oprit"; S.tf = 0; S.asteapta = rep.tip === "aut" ? .75 : rep.tip === "poarta" || rep.tip === "corner" ? 1.3 : 1.9; if (rep.ofsaid !== undefined) S.stat[1 - rep.e].ofsaid++; if (rep.tip === "corner") S.stat[rep.e].cornere++; pregateste(S, rep); S.ev.push({ ...rep, tip: "fluier", fel: rep.tip }); for (const c of S.ctl) { c.inc = null; c.buf = null; } }
const DIST = { centru: .55, aut: 0, corner: 1.6, poarta: 2.6, libera: 2.2, penalty: 3.2 };
/** Mută pe toți în pozițiile repunerii (imaginea face o tăietură scurtă). */
function aseaza(S) {
  const K = S.rep, e = K.e, s = S.sens[e], b = S.minge; Object.assign(b, mingeNoua(K.x, K.z)); S.pos = -1; S.maini = -1; S.pasa = null; S.echPos = e; S.tEch = S.t; S.faza = "repunere"; S.tf = 0; K.t = 0; K.exec = null; S.ultim = -1;
  for (const p of S.juc) { if (p.elim && !p.ros) { p.ros = true; p.x = 0; p.z = -LZ - 30; } if (p.ros) continue; Object.assign(p, { vx: 0, vz: 0, y: 0, vy: 0, act: null, jos: 0, cd: 0, fuga: 0, sp: false, roll: -1, st: Math.min(1, p.st + .12) }); }
  recalc(S); for (const q of [0, 1]) tactica(S, q); const at = activi(S, e).filter((p) => p.i > 0), df = activi(S, 1 - e).filter((p) => p.i > 0);
  for (const p of S.juc) if (!p.ros && p.i > 0) { p.x = p.tx + (S.r() - .5) * 2; p.z = p.tz + (S.r() - .5) * 2; }
  const dx = LX - K.x * s, D = hy(dx, K.z); let ex, bun = (f) => at.reduce((a, p) => (f(p) > f(a) ? p : a), at[0]);
  if (K.tip === "centru") { for (const p of S.juc) if (!p.ros && p.i > 0) { const q = S.sens[p.e], X = Math.min(-.8, -33 + p.u * 31), l = 9.6; let Z = p.w * 27; p.x = X * q; if (p.e !== e && hy(X, Z) < l) { p.x = -q * Math.sqrt(Math.max(1, l * l - Z * Z)); } p.z = Z * q; } ex = at.reduce((a, p) => (p.u > a.u ? p : a), at[0]); const doi = at.filter((p) => p !== ex).reduce((a, p) => (p.u > a.u ? p : a)); doi.x = -s * 5; doi.z = 5; }
  else if (K.tip === "aut") ex = at.reduce((a, p) => (hy(p.x - K.x, p.z - K.z) + p.u * 2 < hy(a.x - K.x, a.z - K.z) + a.u * 2 ? p : a), at[0]);
  else if (K.tip === "corner") { ex = bun((p) => p.a.pas - (p.u > .9 ? .5 : 0) - (p.u < .05 ? .6 : 0)); const loc = [[6, -3], [7, 2], [9, 0], [10, 5], [11, -5], [18, 4], [20, -7]]; at.filter((p) => p !== ex).sort((a, c) => c.a.fiz + (c.u > .8 ? .4 : 0) - a.a.fiz - (a.u > .8 ? .4 : 0)).forEach((p, i) => { const q = loc[i]; if (q) { p.x = s * (LX - q[0]); p.z = q[1] * -Math.sign(K.z); } else { p.x = s * (i - 8) * 14; p.z = (i % 2 ? 1 : -1) * 8; } }); df.forEach((p, i) => { const o = at.filter((x) => x !== ex)[i % 7], q = loc[i % 7]; if (i < 8) { p.x = s * (LX - q[0] + 1.1); p.z = q[1] * -Math.sign(K.z) + .5; } else { p.x = s * (12 + i); p.z = (i - 9) * 10; } }); }
  else if (K.tip === "poarta") { ex = portar(S, e); }
  else if (K.tip === "penalty") { ex = bun((p) => p.a.sut); const rest = [...at.filter((p) => p !== ex), ...df]; rest.forEach((p, i) => { p.x = s * (LX - CAREU.ad - 1.6 - (i % 3)); p.z = lerp(-18, 18, i / Math.max(1, rest.length - 1)); }); }
  else { ex = D < 32 ? bun((p) => p.a.sut * .6 + p.a.pas * .4) : at.reduce((a, p) => (hy(p.x - K.x, p.z - K.z) < hy(a.x - K.x, a.z - K.z) ? p : a), at[0]);
    if (D < 33 && dx > 3) { const n = D < 24 ? 4 : 3, ux = dx * s / D, uz = -K.z / D, zid = df.slice().sort((a, c) => hy(a.x - K.x, a.z - K.z) - hy(c.x - K.x, c.z - K.z)).slice(0, n); zid.forEach((p, i) => { const o = (i - (n - 1) / 2) * .62 + Math.sign(K.z || 1) * -.5; p.x = K.x + ux * 9.15 - uz * o; p.z = K.z + uz * 9.15 + ux * o; p.zid = true; }); K.zid = zid.map((p) => p.id); } }
  if (S.dep) { ex = S.juc[S.dep.cine[e]]; for (const p of S.juc) if (!p.ros && p !== ex) { p.x = (p.id % 11 - 5) * 1.6; p.z = (p.e ? 1 : -1) * 6 + (p.id % 3); } }
  for (const g of [portar(S, 0), portar(S, 1)]) { const q = S.sens[g.e]; g.x = -q * (LX - (K.tip === "penalty" && g.e !== e ? .1 : g.e === e ? 12 : clamp(D * .06, .6, 3))); g.z = K.tip === "penalty" ? 0 : clamp(K.z * .12, -2, 2); if (S.dep && g.e === e) { g.x = s * (LX - 8); g.z = 26; } }
  // distanța regulamentară
  if (K.tip !== "penalty" && K.tip !== "corner") for (const p of S.juc) if (!p.ros && p.e !== e && p.i > 0) { const m = K.tip === "aut" ? 3 : 9.15, X = p.x - K.x, Z = p.z - K.z, d = hy(X, Z); if (d < m) { p.x = K.x + (d ? X / d : -s) * m; p.z = K.z + (d ? Z / d : 0) * m; } }
  if (K.tip === "poarta") for (const p of S.juc) if (!p.ros && p.e !== e && inCareu(p.x, p.z, -s)) p.x = -s * (LX - CAREU.ad - 1);
  const du = DIST[K.tip], gx = K.tip === "aut" ? 0 : K.tip === "corner" ? 0 : s, a = K.tip === "corner" ? Math.atan2(-K.z, -K.x * .02) : K.tip === "aut" ? Math.atan2(-Math.sign(K.z), 0) : K.tip === "libera" || K.tip === "penalty" ? Math.atan2(-K.z, s * LX - K.x) : gx > 0 ? 0 : Math.PI; ex.x = K.x - Math.cos(a) * du - (K.tip === "libera" ? Math.sin(a) * -.7 : 0); ex.z = K.z - Math.sin(a) * du - (K.tip === "libera" ? Math.cos(a) * .7 : 0); ex.h = a; K.ex = ex.id; K.a = a; K.a0 = a;
  for (const p of S.juc) if (!p.ros && p !== ex) { p.tx = p.x; p.tz = p.z; p.h = Math.atan2(K.z - p.z, K.x - p.x); }
  if (S.om[e]) S.ctl[e].activ = ex.id; if (S.om[1 - e]) { recalc(S); S.ctl[1 - e].activ = S.prim[1 - e]; } K.ai = S.dep ? 1.3 : K.tip === "aut" ? .8 + S.r() * .6 : 1.2 + S.r() * .9; if (S.dep) S.dep.stare = "asteapta"; S.ev.push({ tip: "asezat", fel: K.tip, e });
}
/** Ce face calculatorul la o repunere. */
function repunereAI(S, ex) {
  const K = S.rep, s = S.sens[ex.e], X = K.x * s, D = hy(LX - X, K.z), r = S.r;
  if (K.tip === "penalty") return { fel: "sut", z: (r() < .5 ? -1 : 1) * (1.5 + r() * 1.55), y: .25 + r() * 1.5, put: .45 + r() * .35 };
  if (K.tip === "corner") { const c = S.juc.filter((q) => q.e === ex.e && q !== ex && !q.ros && inCareu(q.x, q.z, s)), q = c[Math.floor(r() * c.length)]; return { fel: "lung", la: q ? q.id : -1, x: s * (LX - 5 - r() * 6), z: (r() - .5) * 9, yf: 2, el: .5 }; }
  if (K.tip === "libera" && D < 29) return { fel: "sut", z: (r() < .7 ? -1 : 1) * Math.sign(K.z || r() - .5) * (1.8 + r() * 1.2), y: 1.5 + r() * .8, put: .55 + r() * .2, ef: (r() < .5 ? -1 : 1) * .8 };
  if (K.tip === "libera" && X > 12 && abs(K.z) > 12) return { fel: "lung", la: -1, x: s * (LX - 9), z: (r() - .5) * 8, yf: 1.9, el: .5 };
  if (K.tip === "poarta" && r() < .45) return { fel: "lung", la: -1, x: K.x + s * 55, z: (r() - .5) * 40, el: .7 };
  let b = null, bs = -9; for (const q of S.juc) { if (q.e !== ex.e || q === ex || q.ros) continue; const d = hy(q.x - K.x, q.z - K.z); if (d < 3.5 || d > (K.tip === "aut" ? 19 : 34)) continue; const sc = curat(S, ex, q.x, q.z) + presiune(S, q) * .05 + (q.x - K.x) * s * .008 - (q.i === 0 ? .3 : 0) + r() * .15; if (sc > bs) { bs = sc; b = q; } } return b ? { fel: "pasa", la: b.id } : { fel: "lung", la: -1, x: K.x + s * 25, z: clamp(K.z * .5, -20, 20) };
}
function trage(S, ex, a) {
  const K = S.rep, b = S.minge; S.faza = "joc"; S.tf = 0; K.gata = true; for (const p of S.juc) p.zid = false; if (K.tip === "corner" || K.tip === "poarta" || K.tip === "aut") a.scutit = true;
  if (K.tip === "aut") { const q = a.la >= 0 ? S.juc[a.la] : null; let x = q ? q.x + q.vx * .4 : a.x, z = q ? q.z + q.vz * .4 : a.z; const d = hy(x - b.x, z - b.z) || 1, m = Math.min(d, 21); x = b.x + (x - b.x) / d * m; z = b.z + (z - b.z) / d * m; b.y = 2.1; const l = solutieLob(b, x, z, .22, .35); pleaca(S, ex, l, { fel: "arunca", la: a.la, x, z, scutit: true }); return; }
  executa(S, ex, a, a.scutit); if (K.tip === "penalty" && S.dep) S.dep.stare = "zbor";
}
function repunere(S, cmd) {
  const K = S.rep, ex = S.juc[K.ex], c = S.om[K.e] ? cmd[K.e] : null, b = S.minge; K.t += DT; ex.vx = ex.vz = 0; if (K.tip === "aut") { b.x = ex.x; b.z = ex.z; b.y = 2.15; }
  if (c && hy(c.x, c.z) > .3 && K.tip !== "penalty" && !K.exec) { ex.h = unghi(ex.h + clamp(unghi(Math.atan2(c.z, c.x) - ex.h), -4 * DT, 4 * DT)); if (K.tip === "aut" && (ex.h > 0) === (K.z > 0)) ex.h = K.z > 0 ? clamp(ex.h, -Math.PI + .1, -.1) : clamp(ex.h, .1, Math.PI - .1); }
  if (!K.exec) { let a = null; const ct = S.ctl[K.e]; if (c && ct.gata) { const { but, put } = ct.gata; ct.gata = null; K.om = true; const cc = hy(c.x, c.z) > .3 ? c : { x: Math.cos(ex.h), z: Math.sin(ex.h) }; if (K.tip === "penalty") a = { fel: "sut", z: hy(c.x, c.z) < .3 ? 0 : clamp(c.z * 3.6, -3.2, 3.2), put: .3 + put * .7, y: lerp(.3, 2.35, put) }; else { a = actiuneOm(S, ex, K.tip === "aut" ? "pasa" : but, put, cc); if (K.tip === "libera" && a.fel === "sut") { a.y = lerp(1.1, 2.3, put); a.put = .45 + put * .3; a.ef = clamp((K.z > 0 ? 1 : -1) * S.sens[K.e] * .75 * (a.z * K.z > 0 ? -1 : 1), -.8, .8); } if (K.tip === "corner" && but !== "pasa") { a = { fel: "lung", la: -1, x: S.sens[K.e] * (LX - lerp(5, 13, put)), z: clamp(Math.sin(ex.h) * 9 * (abs(Math.sin(ex.h)) > .97 ? 0 : 1), -9, 9), yf: 2, el: .5 }; let m = 99; for (const q of S.juc) if (q.e === K.e && q !== ex && !q.ros) { const d = hy(q.x - a.x, q.z - a.z); if (d < m) { m = d; a.la = q.id; } } } } }
    if (!c ? K.t > K.ai : K.t > 9) a = a || repunereAI(S, ex); if (a) { K.exec = { a, t: 0, x: ex.x, z: ex.z, T: K.tip === "aut" ? .3 : K.tip === "penalty" ? .75 : K.tip === "centru" ? .12 : .5 }; ex.act = { tip: K.tip === "aut" ? "aut" : "lov", fel: a.fel, t: K.tip === "aut" ? 0 : -(K.exec.T - .17), T: K.tip === "aut" ? .3 : .17, dur: K.tip === "aut" ? .6 : .45, gata: true }; } }
  if (K.exec) { const E = K.exec; E.t += DT; const f = clamp(E.t / E.T, 0, 1); if (K.tip !== "aut") { const nx = lerp(E.x, K.x - Math.cos(K.a0) * .35, f), nz = lerp(E.z, K.z - Math.sin(K.a0) * .35, f); ex.vx = (nx - ex.x) / DT; ex.vz = (nz - ex.z) / DT; }
    const g = portar(S, 1 - K.e); if (K.tip === "penalty" && !K.ales && E.t > E.T - .06) { K.ales = true; const cg = S.om[g.e] ? cmd[g.e] : null, por = clamp(g.a.por * nv(S, g).por, .2, 1), bun = S.r() < .32 + .22 * por, z = cg && abs(cg.z) > .3 ? Math.sign(cg.z) * 2.5 : cg && S.om[g.e] ? 0 : (bun ? Math.sign(E.a.z) : -Math.sign(E.a.z)) * (1.7 + S.r() * .9), y = bun && !cg ? clamp((E.a.y ?? 1) + gauss(S.r) * .3, .2, 2.2) : .5 + S.r() * 1.1; if (z) g.act = { tip: "plonj", t: 0, T: .46, dur: 1.4, z0: g.z, tz: z, ty: y, yc: 1, gata: true }; }
    if (E.t >= E.T) trage(S, ex, E.a); }
}

/* ─── Comenzile omului ─── */
const BUT = ["pasa", "sut", "lung", "adanc"];
function comenzi(S, e, c) {
  const C = S.ctl[e], pr = C.prec; if (!c) return; C.prec = { ...c }; if (!["joc", "repunere"].includes(S.faza)) { C.inc = null; return; }
  const K = S.rep, laMine = S.faza === "repunere" && K.e === e, own = S.pos >= 0 ? S.juc[S.pos] : null, meu = laMine || own?.e === e || (S.pos < 0 && (S.pasa ? S.pasa.e === e && S.t - S.pasa.t < 2.2 : S.juc[S.prim[e]]?.tb < (S.juc[S.prim[1 - e]]?.tb ?? 9) + .1));
  for (const k of BUT) { const jos = c[k] && !pr[k], sus = !c[k] && pr[k];
    if (jos) { if (meu) C.inc = { but: k, t: S.t }; else { C.inc = null; if (k === "pasa") schimba(S, e); else if (S.faza === "joc" && C.activ >= 0) { const p = S.juc[C.activ]; if (k === "sut") ataca(S, p, "depos"); else if (k === "lung") ataca(S, p, "alunec"); } } }
    if (sus && C.inc?.but === k) { const put = clamp((S.t - C.inc.t) / .85, 0, 1); C.inc = null; if (laMine) { C.gata = { but: k, put }; continue; } if (own && own.id === C.activ && own.e === e && !own.act) loveste(S, own, actiuneOm(S, own, k, put, c)); else if (own && own.e === e && own.i === 0) loveste(S, own, actiuneOm(S, own, k, Math.max(put, .4), c)); else C.buf = { but: k, put, t: S.t }; } }
  if (C.inc && S.t - C.inc.t > 1.25) { const k = C.inc.but; C.inc = null; if (laMine) C.gata = { but: k, put: 1 }; else if (own && own.e === e && (own.id === C.activ || own.i === 0)) loveste(S, own, actiuneOm(S, own, k, 1, c)); else C.buf = { but: k, put: 1, t: S.t }; }
}
function schimba(S, e) { const C = S.ctl[e], b = S.minge; let bun = -1, bs = 1e9; for (let i = 1; i < 11; i++) { const p = S.juc[e * 11 + i]; if (p.ros || p.id === C.activ || p.jos > 0) continue; const s = S.sens[e], g = (p.x - b.x) * s < 0 ? 0 : 1.1, sc = p.tb + g; if (sc < bs) { bs = sc; bun = p.id; } } if (bun >= 0) { C.activ = bun; C.tS = S.t + .6; S.ev.push({ tip: "schimba", la: bun }); } }
function autoSchimba(S, e) { const C = S.ctl[e], a = S.juc[C.activ], pr = S.juc[S.prim[e]]; if (!pr) return; if (!a || a.ros || a.i === 0) { C.activ = pr.id; return; } if (S.pos >= 0 && S.juc[S.pos].e === e) return; if (S.pasa && S.pasa.la === C.activ && S.pasa.e === e) return; if (S.t - C.tS < .8) return; if (a.tb > pr.tb + (S.pos < 0 ? .45 : 1.1) && !a.act) { C.activ = pr.id; C.tS = S.t; } }

/* ─── Golul, ieșirile, ceasul ─── */
function gol(S) {
  const b = S.minge, e = S.sens[0] === b.plasa ? 0 : 1, u = S.juc[S.sutDe !== undefined && S.t - S.sutT < 3 && S.juc[S.sutDe].e === e ? S.sutDe : S.ultim], auto = u.e !== e; S.scor[e]++; if (!auto) { u.goluri++; } const as = !auto && S.assist >= 0 && S.assist !== u.id && S.juc[S.assist].e === e ? S.assist : -1, min = minut(S); if (S.pasa?.fel === "sut" && !S.peP) S.stat[e].poarta++; S.goluri.push({ e, de: u.id, nume: u.nume, auto, min, as }); S.faza = "gol"; S.tf = 0; S.sarb = auto ? S.prim[e] : u.id; S.colt = { x: b.plasa * (LX - 4), z: Math.sign(u.z || 1) * (LZ - 5) }; S.ev.push({ tip: "gol", e, de: u.id, auto, min, as }); for (const c of S.ctl) { c.inc = null; c.buf = null; }
}
export const minut = (S) => { const B = S.prel ? (S.repriza - 3) * 15 + 90 : (S.repriza - 1) * 45, l = S.prel ? 15 : 45, d = S.prel ? S.durata / 3 : S.durata; return Math.min(B + l, B + Math.floor((S.ceas / d) * l) + 1); };
function iesiri(S) {
  const b = S.minge, x = abs(b.x), z = abs(b.z); if (b.plasa) return S.dep ? null : gol(S); if (x <= LX + R && z <= LZ + R) return; const u = S.ultim >= 0 ? S.juc[S.ultim].e : 0;
  if (z > LZ + R && x <= LX + R) return fluier(S, { tip: "aut", e: 1 - u, x: clamp(b.x, -LX + .5, LX - .5), z: Math.sign(b.z) * LZ }); const cap = Math.sign(b.x), ap = S.sens[0] === cap ? 1 : 0; // ap = cine apără capătul acela
  if (u === ap) fluier(S, { tip: "corner", e: 1 - ap, x: cap * (LX - .3), z: Math.sign(b.z || 1) * (LZ - .3) }); else fluier(S, { tip: "poarta", e: ap, x: cap * (LX - 5.5), z: Math.sign(b.z || 1) * 5 });
}
function ceasul(S) {
  const d = S.prel ? S.durata / 3 : S.durata; if (S.ceas < d) return; const s = S.echPos >= 0 ? S.sens[S.echPos] : 0, cald = S.minge.x * s > 26 && S.ceas < d + 6 && S.echPos >= 0, zb = S.pasa?.fel === "sut" && S.t - S.kickT < 2; if (cald || zb) return; sfarsitRepriza(S);
}
function sfarsitRepriza(S) {
  const egal = S.scor[0] === S.scor[1]; S.ev.push({ tip: "fluier", fel: "repriza", repriza: S.repriza }); S.tf = 0; S.pos = -1; S.maini = -1;
  if (S.repriza === 2 && S.eliminatoriu && egal) { S.faza = "pauza"; S.prel = true; S.urm = "prelungiri"; return; } if (S.repriza === 4 && egal) { S.faza = "pauza"; S.urm = "departajare"; return; }
  if (S.repriza === 2 || S.repriza === 4) { S.faza = "final"; S.ev.push({ tip: "final" }); return; } S.faza = "pauza"; S.urm = "repriza";
}
/** După pauză: interfața cheamă asta când jucătorul e gata. */
export function continua(S) {
  if (S.faza !== "pauza") return; if (S.urm === "departajare") return incepeDep(S); S.repriza++; S.ceas = 0; S.sens = [-S.sens[0], -S.sens[1]]; for (const p of S.juc) p.st = 1; pregateste(S, { tip: "centru", e: S.repriza % 2 ? 0 : 1, x: 0, z: 0 }); aseaza(S);
}
function incepeDep(S) { S.sens = [1, -1]; const ord = [0, 1].map((e) => activi(S, e).filter((p) => p.i > 0).sort((a, b) => b.a.sut - a.a.sut).map((p) => p.id)); S.dep = { scor: [0, 0], lov: [[], []], e: 0, ord, cine: [ord[0][0], ord[1][0]], stare: "" }; loviturD(S); }
function loviturD(S) { const d = S.dep; S.sens = d.e === 0 ? [1, -1] : [-1, 1]; for (const e of [0, 1]) d.cine[e] = d.ord[e][d.lov[e].length % d.ord[e].length]; pregateste(S, { tip: "penalty", e: d.e, x: LX - PUNCT, z: 0 }); aseaza(S); }
function dep(S) {
  const d = S.dep, b = S.minge; if (d.stare === "zbor") { const g = !!b.plasa; if (g || S.tf > 2.4 || S.pos >= 0 || abs(b.x) > LX + 1.5 || (S.tf > .6 && b.vx < .5)) { d.lov[d.e].push(g); if (g) d.scor[d.e]++; d.stare = "gata"; S.tf = 0; S.ev.push({ tip: "departajare", e: d.e, gol: g }); } }
  else if (d.stare === "gata" && S.tf > 1.7) { const [a, c] = [d.lov[0].length, d.lov[1].length], ra = Math.max(0, 5 - a), rc = Math.max(0, 5 - c), gata = a >= 5 && c >= 5 ? a === c && d.scor[0] !== d.scor[1] : d.scor[0] > d.scor[1] + rc || d.scor[1] > d.scor[0] + ra; if (gata) { S.faza = "final"; S.ev.push({ tip: "final" }); return; } d.e = 1 - d.e; loviturD(S); }
}
export const castigator = (S) => (S.scor[0] !== S.scor[1] ? (S.scor[0] > S.scor[1] ? 0 : 1) : S.dep ? (S.dep.scor[0] > S.dep.scor[1] ? 0 : 1) : -1);

/* ─── Un pas al meciului ─── */
export function pas(S, cmd = [null, null]) {
  if (S.faza === "pauza" || S.faza === "final") return; S.t += DT; S.tf += DT; S.tic++; const b = S.minge;
  for (const e of [0, 1]) if (S.om[e]) comenzi(S, e, cmd[e] || { x: 0, z: 0 });
  if (S.faza === "oprit" && S.tf > S.asteapta) aseaza(S); if (S.faza === "gol" && S.tf > 5.2) { pregateste(S, { tip: "centru", e: 1 - S.goluri[S.goluri.length - 1].e, x: 0, z: 0 }); aseaza(S); }
  if (S.faza === "repunere") repunere(S, cmd); const joc = S.faza === "joc";
  if (S.tic % 6 === 0 || S.tTraj === undefined) { recalc(S); S.tTraj = S.t; if (joc && !S.dep) { tactica(S, 0); tactica(S, 1); } } if (joc && !S.dep) for (const e of [0, 1]) { const g = portar(S, e); if (S.maini !== g.id) portarul(S, g); if (S.om[e]) autoSchimba(S, e); }
  for (const p of S.juc) {
    if (p.ros) continue; p.cd -= DT; p.jos -= DT; p.sp = false; const om = S.om[p.e] && S.ctl[p.e].activ === p.id ? cmd[p.e] || { x: 0, z: 0 } : null, A = p.act;
    if (A) { A.t += DT; if (A.tip === "lov" && !A.gata && A.t >= A.T) { A.gata = true; if (hy(b.x - p.x, b.z - p.z) < 2.2 && (S.pos === p.id || S.pos < 0)) { if (S.maini === p.id) { b.x = p.x + Math.cos(p.h) * .7; b.z = p.z + Math.sin(p.h) * .7; b.y = .6; S.maini = -1; } executa(S, p, A.a); } } if ((A.tip === "depos" || A.tip === "alunec") && !A.gata) rezolvaAtac(S, p); if (A.t > A.dur) p.act = null; }
    if (S.faza === "repunere" && S.rep.ex === p.id) { corp(S, p); continue; }
    if (p.jos > 0) { p.vx *= .9; p.vz *= .9; corp(S, p); continue; }
    if (A?.tip === "alunec") { const f = A.t < .6 ? .984 : .86; p.vx *= f; p.vz *= f; corp(S, p); continue; }
    if (A?.tip === "plonj") { const M = manaPortar(p, A); p.vx *= .92; p.vz = (lerp(A.z0, A.tz, M.f * .62) - p.z) / DT; A.yc = lerp(1, lerp(.35, .95, clamp(A.ty / 2, 0, 1)), M.f); if (A.t > A.T + .1) p.vz = 0; corp(S, p); continue; }
    if (S.faza === "gol") { const e = S.goluri[S.goluri.length - 1].e; if (p.e === e && p.i > 0) { const q = S.juc[S.sarb]; if (p === q) mergi(S, p, S.colt.x, S.colt.z, S.tf < 2.4 ? 1 : .5); else mergi(S, p, q.x - Math.cos(p.id) * 1.6, q.z - Math.sin(p.id) * 1.6, S.tf > .5 ? .8 : 0); } else misca(S, p, 0, 0, 0); corp(S, p); continue; }
    if (S.faza === "oprit") { if (S.tf < .5) misca(S, p, p.vx / 9, p.vz / 9, 4); else mergi(S, p, lerp(p.x, S.rep.x, .15), lerp(p.z, S.rep.z, .1), 0); corp(S, p); continue; }
    if (S.faza === "repunere") { if (om && S.rep.e !== p.e && S.rep.tip !== "penalty") { condusOm(S, p, om); const m = S.rep.tip === "aut" ? 3 : 9.15, X = p.x - S.rep.x, Z = p.z - S.rep.z, d = hy(X, Z); if (d < m) { p.x = S.rep.x + X / d * m; p.z = S.rep.z + Z / d * m; p.vx = p.vz = 0; } } else if (!p.zid && !S.dep && S.rep.tip !== "penalty") mergi(S, p, p.tx + Math.sin(S.t * .9 + p.id) * .8, p.tz + Math.cos(S.t * .8 + p.id * 2) * .8, 0); else misca(S, p, 0, 0, 0); corp(S, p); continue; }
    if (S.dep) { misca(S, p, 0, 0, 0); if (p.i === 0) reflex(S, p); corp(S, p); continue; }
    if (S.maini === p.id) { S.tm += DT; const c = S.om[p.e], ax = p.x + S.sens[p.e] * 3; mergi(S, p, abs(ax) < LX - 14 ? p.x : ax, p.z, 0); p.h = unghi(p.h + clamp(unghi((S.sens[p.e] > 0 ? 0 : Math.PI) - p.h), -.1, .1)); if (!p.act && S.tm > (c ? 5 : 1.3)) { const q = colegBun(S, p, .75); loveste(S, p, q && S.r() < .72 ? { fel: "pasa", la: q.id } : { fel: "lung", la: -1, x: p.x + S.sens[p.e] * 52, z: (S.r() - .5) * 36, el: .72 }); } corp(S, p); continue; }
    if (om) { condusOm(S, p, om); corp(S, p); continue; }
    const own = S.pos === p.id;
    if (own) { p.dec -= DT; if (p.dec <= 0 && !p.act) decide(S, p); const c = p.con || { x: S.sens[p.e], z: 0 }; p.sp = c.sp; misca(S, p, c.x, c.z, vmax(S, p, c.sp) * lerp(.88, .95, p.a.dri)); corp(S, p); continue; }
    if (p.i === 0) { reflex(S, p); if (!p.act) mergi(S, p, p.tx, p.tz, p.urg || (hy(p.tx - p.x, p.tz - p.z) > 2 ? .6 : 0)); corp(S, p); continue; }
    if (S.pos < 0 && S.maini < 0) { if (S.pasa?.la === p.id || S.prim[p.e] === p.id || (S.doi[p.e] === p.id && p.tb < 1.5 && !S.om[p.e])) { mergi(S, p, p.ix, p.iz, 1); corp(S, p); continue; } }
    else if (S.maini < 0 && S.juc[S.pos].e !== p.e && (S.prim[p.e] === p.id || (S.doi[p.e] === p.id && S.om[p.e] && cmd[p.e]?.adanc))) {
      const o = S.juc[S.pos], s = S.sens[p.e], N = nv(S, p), gx = -s * LX - b.x, gz = -b.z, g = hy(gx, gz) || 1, d = hy(b.x - p.x, b.z - p.z); p.tac -= DT; const departe = b.x * s > 22 && N.pres < 1 ? 4 : 0, k = p.tac < .15 && d < 2.2 ? 0 : (S.om[p.e] ? 2.2 : 1.7) + departe; mergi(S, p, b.x + o.vx * .22 + gx / g * k, b.z + o.vz * .22 + gz / g * k, 1); if (d < 1.5 && p.tac <= 0) { p.tac = N.tac * (S.om[p.e] ? 2 : 1) * (.7 + S.r() * .7); const al = d > 1.1 && hy(o.vx, o.vz) > 5.5 && S.r() < .10 && !p.gal; ataca(S, p, al ? "alunec" : "depos"); } else if (p.tac < -1) p.tac = 0; corp(S, p); continue; }
    mergi(S, p, p.tx, p.tz, p.urg); corp(S, p);
  }
  // corpurile nu se suprapun
  for (let i = 0; i < 22; i++) { const p = S.juc[i]; if (p.ros) continue; for (let j = i + 1; j < 22; j++) { const q = S.juc[j]; if (q.ros) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hy(dx, dz); if (d < .62 && d > 1e-4 && S.faza !== "repunere") { const k = (.62 - d) * .5 / d; p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; } } }
  // mingea
  if (S.maini >= 0) { const p = S.juc[S.maini]; b.x = p.x + Math.cos(p.h) * .32; b.z = p.z + Math.sin(p.h) * .32; b.y = 1.12; b.vx = p.vx; b.vz = p.vz; b.vy = 0; }
  else if (S.faza !== "repunere") { if (S.pos >= 0 && joc) conduce(S, S.juc[S.pos]); pasMinge(b, DT, S.vreme, S.ev); if (joc) contacte(S); }
  if (S.faza !== "joc") return; if (S.echPos >= 0 && !S.dep) S.stat[S.echPos].pos += DT; if (S.dep) return dep(S); S.ceas += DT; iesiri(S); if (S.faza === "joc") ceasul(S);
}
/** Pornește meciul dintr-o situație dată (provocări): minut, scor, un om în minus, prelungiri sau direct departajare. */
export function situatie(S, { min = 0, sc = [0, 0], minus = false, prel = false, dep: d = false }, eu = 0) {
  S.scor = eu ? [sc[1], sc[0]] : [...sc]; if (minus) { const j = S.juc[eu * 11 + 7]; j.elim = true; S.stat[eu].rosii = 1; } if (d) { S.eliminatoriu = true; S.repriza = 4; S.prel = true; incepeDep(S); return S; } if (prel) { S.eliminatoriu = true; S.prel = true; S.repriza = 3; S.ceas = 0; }
  else if (min >= 45) { S.repriza = 2; S.sens = [-1, 1]; S.ceas = ((min - 45) / 45) * S.durata; } else S.ceas = (min / 45) * S.durata; pregateste(S, { tip: "centru", e: sc[0] < sc[1] ? eu : 1 - eu, x: 0, z: 0 }); aseaza(S); return S;
}
/** Schimbă din mers așezarea și mentalitatea unei echipe. */
export function schimbaTactica(S, e, formatie, ment) { const F = FORMATII[formatie]; if (F) { S.echipe[e] = { ...S.echipe[e], formatie, ment }; F.forEach(([rol, u, w], i) => { const p = S.juc[e * 11 + i]; p.rol = rol; p.u = u; p.w = w; }); } }
