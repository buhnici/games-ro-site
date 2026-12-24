// ==== 2048 — mișcarea plăcilor (v1, 24.12.2026) ====
// Ce se vede între două stări ale tăvii: drumul pe lemn, focul, așezarea plăcii noi, scânteile, momentul 2048. Numai numere: nu știe cine desenează,
// deci scena 3D și varianta plană se mișcă la fel. Regulile nu așteaptă niciodată după ea: o mutare dată în mijlocul alteia pornește de unde se văd plăcile atunci.
import { clamp, lerp, spre } from "./grafica-comun.js?v=1";
import { FUND, CAMERA, VITRINA, TIMP, loc, felPlaca, fata, durata } from "./2048-cadru.js?v=1";

/** Frânare constantă, ca frecarea pe lemn: placa pornește din plin și se oprește singură, fără să sară înapoi. */
const drum = (t) => 1 - (1 - t) * (1 - t);
const cocoasa = (t) => Math.sin(Math.PI * clamp(t, 0, 1)), lin = (e) => e * e * (3 - 2 * e);
/** Unde se ridică placa de 2048: pe raza care trece prin mijlocul tăvii, la jumătatea drumului până la cameră, deci se vede de două ori mai mare. */
const EROU = [0, 0.012, 0].map((v, i) => lerp(CAMERA[i], v, 0.5));
/** În metri: de la ce înălțime se pune o placă nouă, cât urcă o placă pe cea cu care se unește (plăcile au 11 mm) și la ce distanță se ating două. */
const PUS = 0.022, PESTE = 0.0125, ATINS = 0.0875;
/** Plecarea plăcilor la „Din nou”: cât ține una și la cât timp pleacă următoarea. */
const DUS = 0.17, RAND = 0.010;
/** Cât de tare se simte o unire. */
export const tarie = (v) => (v >= 2048 ? 3 : v >= 1024 ? 2.4 : v >= 512 ? 1.9 : v >= 256 ? 1.25 : v >= 128 ? 1.1 : v >= 32 ? 0.9 : 0.75);
/** Mișcarea unei plăci la timpul `t`: [x, y]. */
const unde = (p, t) => { const e = p.T ? drum(clamp(t / p.T, 0, 1)) : 1; return [lerp(p.x0, p.x1, e), lerp(p.y0, p.y1, e)]; };

/**
 * `noua(p)` și `pleaca(p)` se cheamă când o placă intră în desen și când iese din el; `cere(v, varianta)` întoarce promisiunea că imaginea plăcii e gata.
 * O placă are: x, y (locul), h (înălțimea peste fund), inc (înclinarea la așezare), urc (cât își saltă muchia din față când urcă pe alta), rz, mult (mărimea), alfa, umbra (tăria umbrei),
 * vazuta, front/cald/rol (focul: 1 = placa veche, 2 = cea nouă).
 */
export function creeazaMiscare({ redus = false, noua, pleaca, cere, maxScantei = 220 }) {
  const placi = new Map(), plecate = [], focuri = [], valuri = [], scantei = []; let timp = 0, zar = 9, vitrina = 0, searaT = 0, stinsT = 0;
  const rnd = () => ((zar = (zar * 16807) % 2147483647) / 2147483647);

  function placa(id, v, x, y, fel = felPlaca(id)) {
    const p = { id, v, fel, x, y, x0: x, y0: y, x1: x, y1: y, t: 0, T: 0, rz: fel.rot[2], rz0: fel.rot[2], rz1: fel.rot[2], h: 0, inc: 0, urc: 0, mult: 1, alfa: 1, umbra: 1, vazuta: true, front: 0, cald: 0, rol: 0, pus: null, rest: null, foc: null, asteapta: null, tinta: null, peste: null, tp: 0, veche: [] };
    placi.set(id, p); noua(p); return p;
  }
  const scoate = (p) => { for (const q of p.veche) scoate(q); p.veche = []; if (placi.get(p.id) === p) placi.delete(p.id); pleaca(p); };
  const peLoc = (i, fel) => { const [x, y] = loc(i); return [x + fel.dx, y + fel.dy]; };
  const trimite = (p, x, y, T, nr) => Object.assign(p, { x0: p.x, y0: p.y, x1: x, y1: y, t: 0, T, rz0: p.rz, rz1: p.fel.rot[2] + Math.sin(p.id * 12.9 + nr * 4.7) * 0.006 });   // nu ajunge niciodată chiar la fel de drept cum a plecat
  const aseaza = (p, dupa) => { p.pus = { t: -dupa, T: TIMP.asezat }; p.vazuta = false; p.h = PUS; p.mult = 0.84; };
  const felul = (id, v, J) => ({ ...felPlaca(id), varianta: fata(id, v, J) });
  /** Tot ce era în curs pe placă se încheie acum (foc, așezare): rămâne placa ei, întreagă, de unde se vede. Drumul nu se atinge. */
  const incheie = (p) => { for (const q of p.veche) scoate(q); Object.assign(p, { veche: [], foc: null, asteapta: null, pus: null, rest: null, h: 0, inc: 0, urc: 0, mult: 1, alfa: 1, umbra: 1, rol: 0, front: 0, cald: 0, vazuta: true }); };
  /** O placă prinsă în aer de mutarea următoare nu cade dintr-odată: ce i-a mai rămas până jos coboară pe drum. */
  const ramas = (p) => (p.vazuta && (p.pus || p.rest || p.foc) ? { t: 0, h: p.h, inc: p.inc, mult: p.mult } : null);
  /** Peste câte secunde ajunge `b` la `a`, care poate fi și ea pe drum; dacă se ating deja, zero. */
  const atingere = (a, b) => { for (let t = 0; t < b.T; t += 0.004) { const [x, y] = unde(a, a.t + t), e = drum(t / b.T); if (Math.hypot(x - lerp(b.x0, x, e), y - lerp(b.y0, y, e)) < ATINS) return t; } return b.T; };
  function arunca(p, n, forta) {
    for (let i = 0; i < n && scantei.length < maxScantei; i++) { const u = rnd() * 6.2832, v = (0.12 + 0.34 * rnd()) * forta, r = 0.036 * (0.6 + 0.5 * rnd()); scantei.push({ x: p.x + Math.cos(u) * r, y: p.y + Math.sin(u) * r, z: FUND + 0.016, vx: Math.cos(u) * v, vy: Math.sin(u) * v, vz: (0.25 + 0.75 * rnd()) * 0.55 * forta, t: 0, d: (0.16 + 0.16 * rnd()) * (0.6 + 0.4 * forta), g: 0.7 + 0.6 * rnd() }); }
  }
  /** Placa ia foc: lumină pe vecini, scântei, unda de căldură. */
  function aprinde(p) {
    const k = tarie(p.v); p.asteapta = null; p.foc = { t: 0, T: p.v >= 512 ? TIMP.focMare : TIMP.foc, k }; p.vazuta = true; p.rol = 2; for (const q of p.veche) q.rol = 1; if (redus) return;
    focuri.push({ p, t: 0, T: p.foc.T + (k > 1.5 ? 0.15 : 0.05), k }); valuri.push({ x: p.x, y: p.y, t: 0, T: 0.26 + 0.10 * k, k }); if (valuri.length > 3) valuri.shift(); arunca(p, Math.round(k > 2.5 ? 70 : k > 1.5 ? 26 * k - 20 : 5 + 4 * k), 0.72 + 0.30 * k);
  }
  function curata(ridica) {
    const pleacaAcum = [];
    for (const p of [...placi.values()]) { if (placi.get(p.id) !== p) continue; if (ridica && !redus && !p.tinta && p.vazuta) { const sus = M.moment?.p === p ? M.poza(p) : null, h = p.h; incheie(p); placi.delete(p.id); pleacaAcum.push(Object.assign(p, { h, h0: h, sus })); } else if (!p.tinta || !placi.has(p.tinta.id)) scoate(p); }
    for (const p of [...placi.values()]) scoate(p); focuri.length = valuri.length = 0;
    /* se strâng pe rând, dinspre stânga-sus, ca luate cu mâna; întoarce peste câte secunde tava e goală */
    pleacaAcum.sort((a, b) => a.x - a.y - b.x + b.y).forEach((p, i) => { p.dus = -i * RAND; plecate.push(p); }); return pleacaAcum.length ? (pleacaAcum.length - 1) * RAND + DUS * 0.92 : 0.05;
  }

  const M = {
    placi, plecate, focuri, valuri, scantei, seara: 0, stins: 0, moment: null, placa, scoate, curata,
    /** Tava din fotografia de prezentare: fiecare placă se așază când îi sosește imaginea, de la cele mai mici în sus. */
    vitrina() {
      curata(false); const eu = ++vitrina; let rand = 0; for (const q of [...VITRINA].sort((a, b) => a.v - b.v)) cere(q.v, q.fel.varianta).then(() => { if (vitrina !== eu) return; const p = placa(q.id, q.v, q.x, q.y, q.fel); M.nou = true; if (redus) return; rand = Math.max(rand + 0.075, timp); aseaza(p, rand - timp); });
    },
    /** Tava exact ca în stare, fără animație. */
    dinStare(J) { vitrina++; M.moment = null; curata(false); J.tabla.forEach((q, i) => { if (q) { const f = felul(q.id, q.v, J); cere(q.v, f.varianta); placa(q.id, q.v, ...peLoc(i, f), f); } }); M.nou = true; },
    /** Întoarce clipele care se aud, în secunde de acum: la o mutare { uniri: [{ v, dupa }], asezat }, la început { asezate }. `J` e starea de după. */
    eveniment(ce, J, m) {
      M.nou = true;
      if (ce === "start") { vitrina++; searaT = stinsT = 0; const gol = curata(true); M.moment = null; return { asezate: m.map((q, i) => { const f = felul(q.id, q.v, J), p = placa(q.id, q.v, ...peLoc(q.la, f), f); if (redus) return 0; aseaza(p, gol + i * 0.09); return gol + i * 0.09 + TIMP.asezat * 0.8; }) }; }
      if (ce === "castig") { const p = [...placi.values()].find((q) => q.v === 2048 && !q.tinta); if (p) { M.moment = { p, t: 0, k: 0, jos: false }; if (!redus) searaT = 1; } }
      if (ce === "continua") { searaT = 0; if (M.moment) M.moment.jos = true; }
      if (ce === "pierdut") stinsT = 1;
      if (ce !== "mutare") return null; let ultima = 0; const nr = J.mutari, clipe = { uniri: [], asezat: 0 };
      for (const a of m.alunecari) { const p = placi.get(a.id); if (!p) continue; const T = redus ? 0.07 : durata(a.de, a.la); ultima = Math.max(ultima, T); trimite(p, ...peLoc(a.la, p.fel), T, nr); }
      for (const u of m.uniri) {
        const a = placi.get(u.a), b = placi.get(u.b); if (!a || !b) continue; const ra = ramas(a), rb = ramas(b); incheie(a); incheie(b);
        /* placa nouă ia drumul celei dinspre margine și îi ține locul; cealaltă vine după ea, oriunde ar fi trimisă între timp */
        const c = placa(u.id, u.v, a.x, a.y, { ...felul(u.id, u.v, J), rot: a.fel.rot, sta: a.fel.sta, plasa: a.fel.plasa, dx: a.fel.dx, dy: a.fel.dy }); Object.assign(c, { x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1, t: a.t, T: a.T, rz: a.rz, rz0: a.rz0, rz1: a.rz1, veche: [a, b], asteapta: atingere(a, b), rest: ra, vazuta: false }); clipe.uniri.push({ v: u.v, dupa: c.asteapta });
        const lx = c.x1 - b.x, ly = c.y1 - b.y, l = Math.hypot(lx, ly) || 1; a.t = a.T = 0; a.tinta = b.tinta = c; b.rest = rb; b.peste = [lx / l, ly / l]; b.tp = 0; for (const q of [a, b]) { placi.delete(q.id); placi.set(q.id, q); }   // după ea în rând: se potrivesc pe locul ei de acum
      }
      if (m.noua) { const f = felul(m.noua.id, m.noua.v, J), p = placa(m.noua.id, m.noua.v, ...peLoc(m.noua.la, f), f); if (!redus) aseaza(p, ultima * 0.75); else { p.pus = { t: -ultima, T: 0.001 }; p.vazuta = false; } }
      clipe.asezat = redus ? ultima : ultima * 0.75 + TIMP.asezat * 0.8; return clipe;
    },
    /** Un pas de `dt` secunde. Întoarce fals când nu se mai mișcă nimic. */
    pas(dt) {
      let viu = false; timp += dt;
      for (const p of [...placi.values()]) {
        if (placi.get(p.id) !== p) continue;
        if (p.t < p.T) { viu = true; p.t = Math.min(p.T, p.t + dt); const e = drum(p.t / p.T); p.x = lerp(p.x0, p.tinta ? p.tinta.x : p.x1, e); p.y = lerp(p.y0, p.tinta ? p.tinta.y : p.y1, e); p.rz = lerp(p.rz0, p.tinta ? p.tinta.rz : p.rz1, e); } else if (p.tinta) { p.x = p.tinta.x; p.y = p.tinta.y; p.rz = p.tinta.rz; }
        const c = p.tinta, u = p.peste ? clamp(1 - Math.hypot(p.x - c.x, p.y - c.y) / ATINS, 0, 1) : 1, g = c ? lin(clamp(Math.min(u / 0.22, p.peste ? (p.tp += dt) / 0.035 : 1), 0, 1)) : 0;   // u = cât a ajuns peste cealaltă; de acolo încolo se mișcă împreună. Dacă erau deja una peste alta, urcă în 35 ms, nu dintr-odată
        let h = c ? c.h * g : 0, inc = c ? c.inc * g : 0, mult = c ? 1 - (1 - c.mult) * g : 1;
        if (p.pus) { viu = true; p.pus.t += dt; const e = clamp(p.pus.t / p.pus.T, 0, 1), j = redus ? 0 : 1 - e, m = redus ? 0 : 1 - clamp(p.pus.t / 0.06, 0, 1); p.vazuta = p.pus.t >= 0; h = PUS * j * j * (1 + j) / 2; inc = 0.13 * j * clamp((e - 0.1) * 1.6, 0, 1); mult = 1 - 0.16 * m * m; p.umbra = redus ? 1 : clamp(p.pus.t / 0.05, 0.4, 1); if (e >= 1) incheie(p); }   // coboară tot mai încet și atinge întâi cu o muchie
        if (p.rest) { viu = true; const r = p.rest, j = 1 - clamp((r.t += dt) / 0.09, 0, 1); h += r.h * j * j; inc += r.inc * j * j; mult -= (1 - r.mult) * j * j; if (!j) p.rest = null; }
        if (p.peste) {   // placa de deasupra: își saltă muchia, urcă pe cealaltă, apoi coboară odată cu focul
          const k = redus ? 0 : 1 - lin(c.front); h += 0.0012 * clamp(p.tp / 0.035, 0, 1) + PESTE * k * g; p.urc = 0.15 * k * cocoasa(u * 1.25) * clamp(p.tp / 0.035, 0, 1);
        }
        Object.assign(p, { h, inc, mult }); if (c) { p.front = c.front; p.cald = c.cald; p.umbra = c.foc ? (p.peste ? 1 - c.front : 0) : 1; }   // la foc, umbra trece treptat de la plăcile vechi la cea nouă
        if (p.asteapta !== null) { viu = true; if ((p.asteapta -= dt) <= 0) aprinde(p); }
        else if (p.foc) {
          viu = true; p.foc.t += dt; const e = p.foc.t / p.foc.T, k = p.foc.k; p.front = clamp((e - 0.10) / 0.58, 0, 1); p.cald = Math.max(0, redus ? 0.25 : Math.min(1.08, 0.80 + 0.12 * k) * (e < 0.6 ? clamp(e / 0.14, 0.2, 1) : 1 - ((Math.min(e, 1) - 0.6) / 0.4) ** 1.7));
          if (!redus) { p.h += 0.0016 * k * k * cocoasa(e); p.mult += 0.018 * k * cocoasa(e); } if (e >= 1) incheie(p);
        }
      }
      for (let i = plecate.length - 1; i >= 0; i--) { const p = plecate[i], e = clamp((p.dus += dt) / DUS, 0, 1); viu = true; p.h = p.h0 + 0.085 * e * e; p.inc = 0.16 * e; p.alfa = p.umbra = 1 - clamp((e - 0.66) / 0.34, 0, 1) ** 1.4; if (e >= 1) { plecate.splice(i, 1); pleaca(p); } }
      for (const l of [focuri, valuri]) for (let i = l.length - 1; i >= 0; i--) { viu = true; if ((l[i].t += dt) >= l[i].T) l.splice(i, 1); }
      for (let i = scantei.length - 1; i >= 0; i--) { const s = scantei[i]; viu = true; if ((s.t += dt) >= s.d) { scantei.splice(i, 1); continue; } const f = Math.exp(-2.6 * dt); s.vx *= f; s.vy *= f; s.vz = s.vz * f - 2.9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.z < FUND + 0.001 && s.vz < 0) { s.z = FUND + 0.001; s.vz *= -0.35; } }
      const catre = (a, b) => { if (a === b) return a; viu = true; const x = redus ? b : spre(a, b, 5, dt); return Math.abs(x - b) < 0.004 ? b : x; }; M.seara = catre(M.seara, searaT); M.stins = catre(M.stins, stinsT);
      const o = M.moment;
      if (o) {
        const gata = !o.p.foc && o.p.asteapta === null, tinta = o.jos || !gata ? 0 : 1; o.t += dt; if (redus && tinta) searaT = 1;   // cu mișcarea redusă placa trece dintr-odată în față, dar numai după ce unirea s-a încheiat
        if (!redus || o.k !== tinta || !gata) viu = true; o.k = redus ? tinta : o.jos ? spre(o.k, 0, 9, dt) : o.t < TIMP.focMare ? 0 : spre(o.k, 1, 3.6, dt); if (o.jos && o.k < 0.004) M.moment = null;
        else if (!o.jos && !redus && o.t > 0.3 && rnd() < dt * 26 && scantei.length < maxScantei) { const [x, y, z] = M.poza(o.p); scantei.push({ x: x + (rnd() - 0.5) * 0.09, y: y + (rnd() - 0.5) * 0.09, z, vx: (rnd() - 0.5) * 0.10, vy: 0.04 + 0.10 * rnd(), vz: 0.75 + 0.3 * rnd(), t: 0, d: 0.7 + 0.6 * rnd(), g: 0.8 }); }
      }
      if (M.nou) { M.nou = false; viu = true; } return viu;
    },
    /** Unde și cum stă placa în lume: [x, y, z, rx, ry, rz]. Placa de 2048 pleacă de la locul ei spre cameră și se leagănă încet, ca să-i joace lumina pe aur. */
    poza(p) {
      if (p.sus) return p.sus; const [a, b] = p.fel.rot, [lx, ly] = p.peste || [0, 0], r = [p.x, p.y, FUND + p.fel.sta + p.h, a - p.inc + p.urc * ly, b - p.urc * lx, p.rz], o = M.moment; if (o?.p !== p) return r;
      const e = lin(o.k), t = redus ? 0.6 : o.t, s = [...EROU, 0.40 + Math.sin(t * 1.1) * 0.10, Math.sin(t * 0.83) * 0.17, Math.sin(t * 0.6) * 0.05]; return r.map((v, i) => lerp(v, s[i], e));
    },
  };
  return M;
}
