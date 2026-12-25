// ==== Snake — mișcarea (v1, 24.12.2026) ====
// Ce se vede în fiecare clipă, în numere: șarpele, fructul, stropii, praful, loviturile și puțina viață din grădină. Fără three.js și fără DOM: aceleași numere le desenează ./snake-scena.js și ./snake-plan.js.
// Metrii sunt cei din grădină: tabla are 1 m, o căsuță 5 cm, mijlocul tablei e originea, y crește în susul ecranului, z spre cameră.
import { N, DIR, felFruct } from "./snake.js?v=1";

export const CAS = 0.05, laX = (cx) => (cx - 9.5) * CAS, laY = (cy) => (9.5 - cy) * CAS;
/** Camera stă deasupra gardului de jos și privește drept în jos: ce e mai înalt se vede puțin împins. [x, y, z] → locul de pe pământ peste care cade. */
export const OCHI = [0, -1, 2.6], pePamant = (x, y, z) => { const k = OCHI[2] / (OCHI[2] - z); return [x * k, OCHI[1] + (y - OCHI[1]) * k]; };
export const treapta = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Cât e împins gardul la `t` secunde de la izbitură: sare, tremură și rămâne puțin strâmb. */
export const izbit = (t) => treapta(0.02, 0.08, t) * (1 + 0.55 * Math.exp(-t * 7) * Math.cos((t - 0.08) * 30));
const intre = (a, b) => a + Math.random() * (b - a);

/** Zeama și miezul fiecărui fruct, în sRGB. */
export const ZEAMA = { mar: [[236, 214, 150], [244, 232, 190]], para: [[222, 214, 142], [238, 230, 180]], pruna: [[128, 34, 74], [206, 148, 60]], cirese: [[150, 14, 30], [120, 8, 22]], capsuna: [[206, 28, 34], [236, 120, 104]], caisa: [[236, 142, 40], [244, 170, 70]], piersica: [[240, 158, 62], [246, 190, 96]], strugure: [[104, 40, 96], [150, 160, 92]], gutuie: [[232, 206, 104], [242, 226, 150]] };
const PRAF = [150, 122, 92], PAMANT = [92, 68, 46], NUIA = [150, 118, 82], UD = [84, 60, 40];
/** Florile galbene din fotografie: pe ele se așază albina. */
const FLORI = [[0.24, 0.695], [-0.25, -0.66], [-0.745, -0.13], [0.66, 0.705]];
/** Căderea fructului: cât ține și de la ce înălțime vine. */
const CADE = 0.2, DE_SUS = 0.045, PLEACA = 0.16;

/**
 * `cadru(J, a, dt, …)` întoarce mereu același obiect, rescris:
 *   sarpe = ce cere `Sarpe.pune`; fruct = { fel, x, y, z, rot, s, um: cât de tare îi e umbra (0-1) } sau null; muscat = la fel, plus musc = { x, y, r, dx, dy }: gura rotundă care intră în el, sau null cât fructul doar pleacă;
 *   lovitura = { x, y, dx, dy, t } sau null; boabe = praful, stropii și fărâmele; umbra = frunza sau pasărea care trece; albina; misca = fals când nimic nu s-a schimbat de la cadrul trecut.
 */
export function creeazaMiscare({ redus = false, luna = 9, laCadere = null } = {}) {
  let um = [], tFruct = 9, cazut = true, tMuscat = 9, stropit = true, tLovit = 0, gard = false, sufla = 0, tLimba = 9, urmLimba = 0.5, semn = "", tUmbra = 0, urmUmbra = 9, zbor = 0, urmPasare = 34, tAlbina = -4, floare = 0;
  const boabe = [], V = { sarpe: {}, fruct: null, muscat: null, lovitura: null, boabe, umbra: null, albina: null, misca: true };
  /** Întoarcerea fructului ține de locul lui, nu de noroc: aceeași partidă arată la fel și după ce placa grafică a fost pierdută. */
  const fructul = (f, i) => ({ fel: felFruct(i, luna), x: laX(f.x), y: laY(f.y), z: 0, um: 1, rot: 0.35 + 0.55 * Math.sin(f.x * 12.9 + f.y * 7.7 + i * 3.1), s: 1 });
  const arunca = (b) => { if (!redus && boabe.length < 110) boabe.push({ t: 0, zar: Math.random() * 9, x: 0, y: 0, z: 0.004, vx: 0, vy: 0, vz: 0, g: 0, frana: 0, r0: 0.004, r1: 0.004, al: 1, cul: PRAF, ...b }); };
  const praf = (x, y, n, tare = 1, raza = 1) => { for (let i = 0; i < n; i++) { const u = (i + Math.random()) / n * 6.283, v = intre(0.03, 0.10) * tare; arunca({ fel: "praf", x: x + Math.cos(u) * 0.010 * raza, y: y + Math.sin(u) * 0.010 * raza, z: 0.003, vx: Math.cos(u) * v, vy: Math.sin(u) * v, vz: 0.02 * tare, frana: 5, r0: 0.005 * raza, r1: intre(0.014, 0.024) * raza, al: intre(0.20, 0.38), T: intre(0.35, 0.65), cul: PRAF }); } };
  const farame = (x, y, n, cul, dx = 0, dy = 0, tare = 1, r = 0.0021) => { for (let i = 0; i < n; i++) { const u = Math.random() * 6.283, v = intre(0.05, 0.20) * tare; arunca({ fel: "farama", x, y, z: 0.014, vx: Math.cos(u) * v + dx * 0.10, vy: Math.sin(u) * v + dy * 0.10, vz: intre(0.16, 0.40) * tare, g: 3.2, frana: 1, r0: r * intre(0.6, 1.25), r1: r, al: 1, T: 0.95, cul: cul.map((c) => c * intre(0.85, 1.1)) }); } };
  const zeama = (x, y, fel, dx, dy) => {
    // din colțurile gurii, în lături și pe jos: niciunul nu trece peste cap
    const [z, miez] = ZEAMA[fel];
    for (let i = 0; i < 15; i++) {
      const sg = i % 2 ? 1 : -1, bucata = i > 9, l = intre(0.08, bucata ? 0.22 : 0.36) * sg, f = intre(-0.05, 0.12), o = intre(0.009, 0.015) * sg, e = intre(-0.003, 0.006);
      arunca({ fel: bucata ? "farama" : "strop", x: x + dx * e - dy * o, y: y + dy * e + dx * o, z: 0.005, vx: dx * f - dy * l, vy: dy * f + dx * l, vz: intre(0.05, 0.15), g: 3.2, frana: 0.6, r0: bucata ? intre(0.0013, 0.0026) : intre(0.0010, 0.0026), r1: 0.0019, al: 0.95, T: 0.9, cul: bucata ? miez : z });
    }
  };
  const cade = (dt) => {
    for (let i = boabe.length - 1; i >= 0; i--) {
      const b = boabe[i]; b.t += dt; if (b.t >= b.T) { boabe[i] = boabe[boabe.length - 1]; boabe.pop(); continue; }
      const f = Math.exp(-b.frana * dt); b.vx *= f; b.vy *= f; b.vz -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.g && b.z < b.r0 * 0.6) { b.z = b.r0 * 0.6; b.vx = b.vy = b.vz = 0; b.g = 0; if (b.fel === "strop") { b.fel = "pata"; b.z = 0.0008; b.r0 *= 1.5; b.r1 = b.r0 * 1.25; b.t = 0; b.T = 1.5; b.cul = b.cul.map((c, k) => c * 0.45 + UD[k] * 0.4); b.al = 0.55; } }
    }
  };
  function viata(dt, win, joc) {
    // o frunză care cade departe, sub ramura de nuc: se vede numai umbra ei; mult mai rar, o pasăre
    tUmbra += dt; if (!V.umbra) { if (tUmbra > urmUmbra) { const p = tUmbra > urmPasare; if (p) urmPasare = tUmbra + intre(40, 75); urmUmbra = tUmbra + intre(15, 28); zbor = 0; V.umbra = { fel: p ? "pasare" : "frunza", x: 0, y: 0, rot: 0, s: 1, al: 0, sg: Math.random() < 0.5 ? 1 : -1, y0: intre(-0.25, 0.45), T: p ? 1.25 : intre(4.6, 6.2) }; } }
    if (V.umbra) {
      const u = V.umbra; zbor += dt / u.T; const l = Math.max(0.75, win ? win[1] + 0.2 : 0.9);
      if (zbor >= 1) V.umbra = null;
      else if (u.fel === "pasare") { u.x = u.sg * (-l - 0.25 + (2 * l + 0.5) * zbor); u.y = u.y0 + 0.35 * (zbor - 0.5); u.rot = Math.atan2(0.35, u.sg * (2 * l + 0.5)); u.s = 0.55 + 0.45 * Math.abs(Math.cos(zbor * 17)); u.al = 0.17; }
      else { const w = zbor * 11; u.x = u.sg * (-0.42 + 0.84 * zbor) + 0.10 * Math.sin(w); u.y = u.y0 + 0.35 - 0.75 * zbor + 0.035 * Math.cos(w * 2); u.rot = w * 0.55 * u.sg; u.s = 0.75 + 0.25 * Math.cos(w * 1.7); u.al = 0.20 * treapta(0, 0.18, zbor) * (1 - treapta(0.78, 1, zbor)); }
    }
    // albina vine din afara imaginii la o floare care se vede, stă puțin și pleacă; nu trece niciodată peste tablă
    tAlbina += dt; if (tAlbina >= 0 && !V.albina) { const vad = FLORI.map((f, i) => i).filter((i) => !win || (FLORI[i][0] > win[0] + 0.03 && FLORI[i][0] < win[1] - 0.03 && FLORI[i][1] > win[2] + 0.03 && FLORI[i][1] < win[3] - 0.03)); if (!vad.length) tAlbina = -6; else { floare = vad[Math.floor(Math.random() * vad.length)]; V.albina = { x: 0, y: 0, z: 0.03, rot: 0, sta: intre(4, 9) }; } }
    if (V.albina) {
      const b = V.albina, [fx, fy] = FLORI[floare], ax = Math.abs(fx) > Math.abs(fy) ? [Math.sign(fx), 0.25] : [0.25, Math.sign(fy)], t = tAlbina, dus = 1 - treapta(0, 1.6, t), intors = treapta(1.6 + b.sta, 3 + b.sta, t), d = dus + intors, x0 = b.x, y0 = b.y;
      b.x = fx + ax[0] * d * 0.9 + 0.012 * Math.sin(t * 2.3) + 0.004 * Math.sin(t * 9.1) + d * 0.05 * Math.sin(t * 6); b.y = fy + ax[1] * d * 0.9 + 0.010 * Math.cos(t * 1.9) + 0.004 * Math.cos(t * 7.7); b.z = 0.028 + 0.010 * Math.sin(t * 3.1) + 0.10 * d;
      const vx = b.x - x0, vy = b.y - y0; if (vx * vx + vy * vy > 1e-9 && t > dt) { let r = Math.atan2(vy, vx) - b.rot; r -= 6.2832 * Math.round(r / 6.2832); b.rot += r * Math.min(1, dt * 6); }
      if (t > 3 + b.sta) { V.albina = null; tAlbina = -intre(5, 12); }
    }
    // un fir de praf luminos, abia văzut
    if (Math.random() < dt * (joc ? 0.5 : 0.9)) arunca({ fel: "scama", x: intre(-0.55, 0.55), y: intre(-0.7, 0.7), z: 0.12, vx: intre(-0.02, 0.03), vy: intre(-0.02, 0.02), r0: 0.0016, r1: 0.0016, al: 0.5, T: intre(2.6, 4.2), cul: [255, 246, 220] });
  }
  return {
    V,
    eveniment(ce, J) {
      if (ce === "start") { um = []; tFruct = 0; cazut = redus; tMuscat = 0; if (V.fruct && !redus) { V.muscat = { ...V.fruct, musc: null }; tFruct = -PLEACA; } else V.muscat = null; V.lovitura = null; tLovit = 0; boabe.length = 0; tLimba = 9; urmLimba = 0.12; semn = ""; praf(laX(J.sarpe[0].x), laY(J.sarpe[0].y), 12, 1.2, 1.3); return; }
      const c = J.sarpe[0], [dx, dy] = DIR[J.dir];
      if (ce !== "mort") um = um.map((u) => [u[0] + 1, u[1]]).filter((u) => u[0] < J.sarpe.length + 1);
      if (ce === "mancat" || ce === "plin") { um.push([-0.5, 0.36]); V.muscat = redus ? null : { ...fructul(c, J.scor - 1), pas: J.pasi, musc: { x: 0, y: 0, r: 0.5 * CAS, dx, dy: -dy } }; stropit = false; tFruct = -0.05; cazut = redus; }
      if (ce === "mort") { const x = c.x + dx, y = c.y + dy; gard = x < 0 || y < 0 || x >= N || y >= N; tLovit = 0; V.lovitura = gard ? { x: c.x, y: c.y, dx, dy, t: 0 } : null; if (gard) { const k = 0.024; praf(laX(c.x) + dx * k, laY(c.y) - dy * k, 14, 1.5, 1.2); farame(laX(c.x) + dx * k, laY(c.y) - dy * k, 9, PAMANT, -dx, dy, 1.1, 0.0026); farame(laX(c.x) + dx * 0.052, laY(c.y) - dy * 0.052, 6, NUIA, -dx * 0.6, dy * 0.6, 1.2, 0.0022); } else { praf(laX(c.x) + dx * 0.025, laY(c.y) - dy * 0.025, 9, 1.1); for (let i = 3; i < J.sarpe.length; i += 4) praf(laX(J.sarpe[i].x), laY(J.sarpe[i].y), 2, 0.7); } }
    },
    /** `win` = fereastra din grădină (x0, x1, y0, y1): de ea ține unde are loc albina. */
    cadru(J, a, dt, { mod = "joc", stat = false, timp = 0, win = null } = {}) {
      const joc = mod === "joc", vii = stat ? 0 : dt, acum = `${J.pasi}|${a}|${J.scor}|${mod}|${J.mort}|${J.fruct?.x},${J.fruct?.y}`; V.misca = !redus || acum !== semn; semn = acum;
      tFruct += dt; tMuscat += dt; if (J.mort) { tLovit += redus ? 9 : vii; }
      if (vii && !redus) { cade(vii); viata(vii, win, joc); }
      /* șarpele */
      const odihna = !joc || stat, n = J.sarpe.length, drum = J.pasi + (J.merge ? a : J.pasi ? 1 : 0); sufla += ((odihna ? 1 : 0) - sufla) * (1 - Math.exp(-3 * dt));
      tLimba += vii; if (tLimba > urmLimba + 0.62) { tLimba = 0; urmLimba = n < 3 ? intre(0.35, 0.8) : joc ? intre(1.4, 3.4) : intre(1.1, 2.2); }   // cât e mic, limba îl arată
      const tl = tLimba - urmLimba; let limba = redus ? (!J.pasi || J.pasi % 24 < 5 ? 1 : 0) : tl > 0 && tl < 0.62 ? treapta(0, 0.09, tl) * (1 - treapta(0.48, 0.62, tl)) * (0.72 + 0.28 * Math.cos(tl * 34)) : 0;
      const S = V.sarpe; S.corp = J.sarpe.map((c) => [c.x, c.y]); S.urma = J.urma.map((c) => [c.x, c.y]); S.a = a; S.n = n - (J.crescut ? 1 - a : 0); S.drum = drum; S.sufla = redus ? 0 : sufla * 0.024 * Math.sin(timp * 2.0); S.inainte = S.lovit = S.strans = 0;
      S.um = um.map(([d, k]) => { const x = d + (J.merge || J.mort ? a : 1); return [x, k * treapta(0.2, 1.4, x) * (1 - treapta(n - 2.6, n - 0.9, x))]; }).filter((u) => u[1] > 0.004);
      if (J.mort) {
        const t = tLovit; limba = 0.02;
        if (gard) { const p = Math.min(1, t / 0.075); S.inainte = 0.56 * (1 - (1 - p) ** 2) - 0.05 * Math.exp(-t * 7) * Math.sin(Math.min(t, 0.6) * 30) * p; S.lovit = 0.30 * treapta(0.03, 0.17, t) * (1 + 0.4 * Math.exp(-t * 8) * Math.sin(t * 28)); }
        else { S.inainte = 0.30 * treapta(0, 0.05, t) - 0.42 * treapta(0.07, 0.40, t); S.strans = treapta(0.05, 0.42, t); S.lovit = 0.22 * treapta(0.05, 0.30, t); }
        if (V.lovitura) V.lovitura.t = t;
      }
      S.limba = limba;
      /* fructul de pe pământ: cade, sare o dată abia văzut și se așază */
      if (J.fruct && !(mod === "final" && J.plin)) {
        const f = (V.fruct = fructul(J.fruct, J.scor)), t = redus ? 9 : tFruct;
        if (t < CADE) { const q = Math.max(0, t) / CADE; f.z = DE_SUS * (1 - q * q); f.rot += (1 - q) * 0.9; f.s = t < 0 ? 0 : Math.min(1, 0.6 + t * 8); f.um = 0.25 + 0.75 * q ** 3; }   // de sus, umbra e slabă; se face plină când fructul atinge pământul
        else { const q = t - CADE; if (!cazut) { cazut = true; laCadere?.(f.fel); praf(f.x, f.y, 11, 1, 1.25); farame(f.x, f.y, 3, PAMANT, 0, 0, 0.7, 0.0016); } if (q < 0.17) f.z = 0.007 * Math.sin((q / 0.17) * Math.PI); }
      } else V.fruct = null;
      /* fructul mușcat stă pe loc, la mărimea lui, iar gura intră în el odată cu botul: la capătul pasului nu mai e nimic. Fructul de pe ecranul de start se strânge și pleacă */
      if (V.muscat) {
        const m = V.muscat, g = m.musc;
        if (!g) { m.s = 1 - treapta(0, PLEACA, tMuscat); if (m.s < 0.03) V.muscat = null; }
        else if (J.pasi !== m.pas || !J.merge) V.muscat = null;
        else { const bot = (a - 0.5) * CAS; g.x = m.x + g.dx * (bot - 0.42 * CAS); g.y = m.y + g.dy * (bot - 0.42 * CAS); m.um = 1 - a; if (!stropit && a > 0.10) { stropit = true; zeama(m.x + g.dx * bot, m.y + g.dy * bot, m.fel, g.dx, g.dy); } }
      }
      return V;
    },
  };
}
