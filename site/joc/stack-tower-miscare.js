// ==== Stack Tower — mișcarea (v1, 24.12.2026) ====
// Fără DOM și fără 3D: din regulile jocului iese ce se vede acum. Scena 3D și varianta plană desenează după aceleași numere.
// Nimic de aici nu ține regulile pe loc: bucata următoare poate fi așezată cât încă o mai vezi pe cea dinainte căzând.
import { ADANC, GOL, INALT, LIVADA, NIVEL, PAMANT, treapta, xM } from "./stack-tower-cadru.js?v=1";
import { BAZA, TREAPTA, esenta, infatisare, INGUST, intre, POTRIVIT } from "./stack-tower.js?v=1";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), G = 8.6, lin = (t) => t * t * (3 - 2 * t), hz = (a, b) => a + Math.random() * (b - a);
/** Cât ține căderea scurtă a bucății și cât ține coborârea celei noi din cârlig, în secunde. */
export const CADE = 0.085, COBOARA = 0.42;
/** Câte bucăți căzute se țin minte. La mai multe, pământul a ieșit de mult din cadru pe orice ecran, deci cea scoasă nu se vede dispărând. */
export const CAZUTE = 16;
const JOS = PAMANT + 0.004, BUTUC = { x: -1.86, y: 0, r: 0.27 }, T0 = xM(BAZA.x), T1 = xM(BAZA.x + BAZA.w);   // iarba, butucul de tăiat lemne din decor și marginile turnului

export function creeazaMiscare({ redus = false, sosite = () => undefined } = {}) {
  let nr = 0;
  const M = {
    /** Nivelul la care e aparatul (fracție): cel al bucății din cârlig, deci scorul + 1; cu câți metri e ridicat cadrul la pornire (îl pune pagina); turnul de acum; bucata din cârlig; cele care cad; sculele care pleacă în sus; praful și așchiile. */
    aparat: 0, ridica: 0, grinzi: [], activa: null, cad: [], pleaca: null, praf: [], aschii: [], inaltime: 0, soc: 9, socNivel: 0, socTarie: 0, final: null, lean: 0, vx: 0, timp: 0, noroc: Math.random(),
    /** Turnul din stare, dintr-o dată: la pornire, după o placă pierdută și la schimbarea variantei de desen. */
    refa(J) {
      if (J.asezate.length < 2) M.noroc = Math.random(); M.grinzi = []; M.cad = []; M.praf = []; M.aschii = []; M.pleaca = null; M.activa = null; M.final = null; M.soc = 9;
      J.asezate.forEach((b, n) => { const sub = M.grinzi[n - 1], p = J.asezate[n - 1]; M.grinzi.push(faGrinda(n, xM(b.x), xM(b.x + b.w), sub?.esenta, p ? [b.x > p.x + 1e-6, b.x + b.w < p.x + p.w - 1e-6] : [false, false])); });
      if (J.activa && J.stare === "joc") nouaActiva(J, COBOARA); M.aparat = J.scor + 1; M.inaltime = J.scor + 1; if (J.stare === "gata") { M.final = { t: 99, de: J.scor + 1, panou: true, p: 1, q: 1, z: 1, gata: true }; M.aparat = 0; }
    },
    /** Ce s-a întâmplat la o apăsare (vezi `asaza` din stack-tower.js). `x` = unde era desenată bucata în clipa aceea. */
    intampla(e, J, xDesen) {
      const v = M.activa; if (!v) return; M.pleaca = { x: v.xc, z: v.n * NIVEL + INALT + GOL + v.dz, l: v.l, dx: v.dx, t: 0, id: v.id }; M.activa = null; const top = e.nivel * NIVEL;
      if (e.fel === "asezat") {
        const x0 = xM(e.x), x1 = xM(e.x + e.w), t = e.taiat, dinPas = xM(xDesen) - xM(t && t.parte < 0 ? t.x : e.x), g = { ...v, id: ++nr, x0, x1, m0: x0 - (t && t.parte < 0 ? t.w / 100 : 0), proaspat: [!!t && t.parte < 0, !!t && t.parte > 0], dz: GOL + v.dz, t: 0, dx: dinPas, crapa: 0, vreaCrapa: e.w <= INGUST ? 0.45 + 0.25 * v.fel.samanta : 0 }; g.m1 = g.m0 + v.lat; M.grinzi.push(g); M.inaltime = e.nivel + 1;
        const fix = e.abatere <= POTRIVIT; if (t && !fix) arunca(v, xM(t.x), xM(t.x + t.w), t.parte, top, g.m0, 0);   // la o potrivire aproape perfectă se duc numai praful și așchiile
        M.astept = { x0, x1, z: top, fix, taiat: t, t: 0, ingust: e.w <= INGUST, e: v.esenta }; nouaActiva(J, 0); M.activa.asteapta = 0.02;
      } else {
        const sub = M.grinzi.at(-1), xc = xM(e.x + e.w / 2), parte = xc < (sub.x0 + sub.x1) / 2 ? -1 : 1; arunca(v, xM(e.x), xM(e.x + e.w), parte, top + GOL, xM(e.x), 1); M.final = { t: 0, de: J.scor + 1, panou: false, p: 0, q: 0, z: 0, gata: false };
      }
    },
    /** Trece timpul. `fractie` = cât din pasul următor a trecut; bucata din cârlig se desenează unde o pun regulile în clipa cadrului. */
    pas(dt, J, fractie) {
      M.timp += dt; M.soc += dt; const a = M.activa;
      if (a && J.activa) {
        const x = intre(J, fractie), xc = xM(x + a.lat * 50), vx = dt > 0 ? (xc - a.xc) / dt : 0; if (Math.abs(vx) < 12) M.vx += (vx - M.vx) * (1 - Math.exp(-dt * 7)); a.xc = xc; a.t += dt; const u = clamp(a.t / COBOARA, 0, 1); a.dz = redus ? 0 : a.sus * (1 - u) ** 3; M.lean = clamp(-M.vx * 0.021, -0.16, 0.16);
      }
      for (const g of M.grinzi) if (g.t < 1) { g.t += dt; const u = clamp(g.t / CADE, 0, 1); g.dz = GOL * (1 - u * u); g.dx *= Math.exp(-dt * 60); if (u === 1) { g.dz = 0; g.dx = 0; } if (g.vreaCrapa && g.t > CADE) g.crapa = g.vreaCrapa * clamp((g.t - CADE) / 0.11, 0, 1); }
      if (M.astept && (M.astept.t += dt) >= CADE) { loveste(M.astept); M.astept = null; }
      if (M.pleaca) { const p = M.pleaca; p.t += dt; p.z += dt * (1.2 + p.t * 26); if (p.t > 0.7) M.pleaca = null; }
      for (const c of M.cad) if (!c.sta) rostogoleste(c, dt);
      for (const l of [M.praf, M.aschii]) for (const q of l) { q.t += dt; const e = Math.exp(-q.frana * dt); q.v = q.v.map((w) => w * e); q.v[2] -= q.greu * dt; q.p = q.p.map((w, i) => w + q.v[i] * dt); if (q.u !== undefined) q.u += q.w * dt; }
      M.praf = M.praf.filter((q) => q.t < q.dur); M.aschii = M.aschii.filter((q) => q.t < q.dur);
      // aparatul: urmărește turnul lin; la sfârșit coboară de-a lungul lui până în livadă
      const f = M.final;
      if (f && redus) { if (f.panou) { f.p = f.q = f.z = 1; M.aparat = 0; f.gata = true; } }   // fără coborâre: turnul întreg apare odată cu panoul, în același cadru
      else if (f) {
        // panoul urcă și scena îi face loc după același ceas: `panou` îl pune pagina când îl arată, `q` e cât se vede din el
        f.t += dt; if (f.panou) { f.p = Math.min(1, f.p + dt / 0.42); f.q = 1 - (1 - f.p) ** 3; } const lung = clamp(1.3 + f.de * 0.085, 1.6, 4.6), u = lin(clamp((f.t - 0.55) / lung, 0, 1)); M.aparat = f.de * (1 - u); f.z = 1 - treapta(0, Math.min(LIVADA, f.de), M.aparat); f.gata = u >= 1 && f.p >= 1;
      }
      else { const d = J.scor + 1 - M.aparat; M.aparat += redus ? d : d * (1 - Math.exp(-dt * 5.2)); if (Math.abs(d) < 0.002) M.aparat = J.scor + 1; }
    },
    /** Cutiile de pe iarbă și de deasupra ei, pentru umbre: mijlocul, jumătățile laturilor, întoarcerea și de unde până unde sunt pe înălțime. */
    jos() { return M.cad.filter((c) => c.p[2] < 1.7).map((c) => { const co = Math.abs(Math.cos(c.u[1])), si = Math.abs(Math.sin(c.u[1])), v = (si * c.w + co * INALT) / 2; return { c, x: c.p[0], y: c.p[1] + ADANC / 2, hx: (co * c.w + si * INALT) / 2, hy: ADANC / 2, q: c.u[2], z0: c.p[2] - v, z1: c.p[2] + v }; }); },
    /** Scoaba ruginită de pe grinda `n`, dacă are una: cel mult una la unsprezece grinzi, în alt loc la fiecare partidă. `x` = cât din lățime, față de mijloc. */
    scoaba(n) { const b = Math.floor((n - 1) / 11), r = (k) => { const s = Math.sin((b + 1) * 57.3 + k * 113.7 + M.noroc * 971.3) * 43758.5453; return s - Math.floor(s); }; return n < 1 || r(1) < 0.2 || n !== b * 11 + 1 + Math.floor(r(2) * (b ? 11 : 8)) ? null : { x: (r(3) < 0.5 ? -1 : 1) * (0.2 + 0.19 * r(4)), z: 0.09 + 0.12 * r(5), fel: r(6) < 0.5 ? 0 : 1 }; },
    /** Cât s-a lăsat grinda `n` sub greutatea celei abia căzute: o tresărire mică, tot mai slabă spre poale. */
    tresare(n) { if (redus || M.soc > 0.6) return 0; const d = M.socNivel - n; if (d < 0) return 0; const t = M.soc - d * 0.006; return t < 0 ? 0 : -M.socTarie * Math.exp(-d * 0.34) * Math.exp(-t / 0.085) * Math.sin(t * 58); },
    /** Se mai mișcă ceva? În pauză și pe ecranul de final, când totul stă, desenul se poate opri. */
    get viu() { return !!(M.activa || M.astept || M.pleaca || M.praf.length || M.aschii.length || M.cad.some((c) => !c.sta) || M.soc < 0.6 || (M.final && !M.final.gata)); },
  };
  function faGrinda(n, x0, x1, sub, proaspat = [false, false]) { const s = sosite(), e = esenta(n, sub, s), fel = infatisare(n); return { id: ++nr, n, x0, x1, m0: x0, m1: x1, esenta: e, fel, crestat: fel.crestata && e === "cires" && !!s?.includes("crestat"), proaspat, dz: 0, dx: 0, t: 9, crapa: (x1 - x0) * 100 <= INGUST ? 0.55 : 0, vreaCrapa: 0 }; }
  function nouaActiva(J, t) { const n = J.scor + 1, w = J.activa.w / 100, sub = M.grinzi.at(-1), g = faGrinda(n, -w / 2, w / 2, sub?.esenta); M.activa = Object.assign(g, { lat: w, l: w / 2, xc: xM(J.activa.x) + w / 2, t, sus: 1.7, dz: t >= COBOARA ? 0 : 1.7, dx: n % 2 ? 0.03 : -0.03, crapa: 0 }); if (redus) M.activa.dz = 0; }
  /** O bucată desprinsă: își știe de la început locul de pe iarbă. Întâi iese în fața treptelor de sub ea, apoi cade, se rostogolește și se culcă. */
  function arunca(v, x0, x1, parte, z, m0, gresita) {
    const w = x1 - x0, lata = w < INALT * 0.9, c = { id: ++nr, n: v.n, esenta: v.esenta, fel: v.fel, crestat: v.crestat, x0, x1, m0, m1: m0 + v.lat, w, lata, p: [(x0 + x1) / 2, 0.02, z + INALT / 2], v: [0, 0, gresita ? 1.1 : 0.6], u: [0, 0, 0], w3: [hz(-0.6, 0.6), -parte * hz(1.5, 2.6) * Math.min(1.6, 0.5 / Math.max(0.2, w)), 0], proaspat: gresita ? [false, false] : [parte > 0, parte < 0], parte, t: 0, loviri: 0, sta: false, gresita: !!gresita };
    const treaptaDeSub = M.grinzi.findLast((g) => g.n < v.n && g.x1 > x0 + 0.004 && g.x0 < x1 - 0.004), liber = treaptaDeSub ? Math.max(0.01, z - (treaptaDeSub.n + 1) * NIVEL) : 0;   // cât poate coborî până o atinge
    c.loc = locul(c, !!treaptaDeSub); c.iese = treaptaDeSub ? (c.v[2] + Math.sqrt(c.v[2] ** 2 + 2 * G * liber)) / G : 0.4; const fata = c.loc.y - ADANC / 2;   // `p[1]` e fața bucății, nu mijlocul ei
    c.grabaY = treaptaDeSub ? -Math.log(1 - Math.min(0.96, (ADANC + 0.045) / (0.02 - fata))) / (0.8 * c.iese) : 5; const H = c.p[2] - (c.loc.podea + (lata ? w : INALT) / 2), timp = (c.v[2] + Math.sqrt(c.v[2] ** 2 + 2 * G * Math.max(0.05, H))) / G;
    const drum = c.loc.x - c.p[0]; c.dupa = drum * parte < 0 ? c.iese : 0; c.v[0] = Math.sign(drum) * Math.max(Math.abs(drum) - 0.16, Math.abs(drum) * 0.6) / Math.max(0.12, timp - c.dupa);   // spre turn se duce numai după ce a ieșit în fața lui
    if (lata) { const cat = Math.max(0.12, timp - 0.8 * c.iese), k = Math.max(0, Math.round((Math.abs(c.w3[1]) * cat - Math.PI / 2) / (2 * Math.PI))); c.w3[1] = -parte * Math.min(7, (Math.PI / 2 + 2 * Math.PI * k) / cat); }   // o felie se răstoarnă în afară și ajunge jos cu tăietura proaspătă în sus
    c.w3[2] = c.loc.q / timp; M.cad.push(c);
    if (M.cad.length > CAZUTE) { const i = M.cad.findIndex((o) => o.sta && !M.cad.some((k) => k.loc.pe === o.id)); if (i >= 0) M.cad.splice(i, 1); }   // cea mai veche care nu ține alta
  }
  /** Locul de pe iarbă: lângă turn sau în fața lui, fără să intre în altă bucată, în turn sau în butuc. Cele mari numai pe pământ; feliile, cel mult pe două rânduri și numai pe una care le ține. */
  function locul(c, inFata) {
    const q = c.lata ? hz(-0.5, 0.5) : hz(-0.09, 0.09), a = c.lata ? INALT : c.w, cq = Math.abs(Math.cos(q)), sq = Math.abs(Math.sin(q)), hx = (a * cq + ADANC * sq) / 2, hy = (a * sq + ADANC * cq) / 2, s = c.parte;
    const vrea = c.gresita || !c.lata ? s * Math.max(Math.abs(c.p[0]) + 0.1, T1 + 0.12 + hx) : c.p[0] + s * hz(0.12, 0.5), jos = M.cad.filter((o) => !o.loc.pe); let bun = null;
    const incearca = (x, y, plus) => {
      if (bun && Math.abs(x - vrea) + plus >= bun.cost) return; if (y + hy > -0.13 && x + hx > T0 - 0.05 && x - hx < T1 + 0.05) return; if (Math.abs(x - BUTUC.x) < hx + BUTUC.r && Math.abs(y - BUTUC.y) < hy + BUTUC.r) return;
      for (const o of jos) if (Math.abs(o.loc.x - x) < o.loc.hx + hx + 0.03 && Math.abs(o.loc.y - y) < o.loc.hy + hy + 0.02) return; bun = { x, y, q, hx, hy, podea: JOS, pe: 0, cost: Math.abs(x - vrea) + plus };
    };
    const adanc = [-0.16 - hy - hz(0, 0.05), -0.5 - hz(0, 0.06), BUTUC.y - BUTUC.r - hy - 0.02, ...(inFata ? [] : [hz(-0.3, -0.05)])];
    for (let i = 0; i < 90; i++) for (const k of i ? [s, -s] : [s]) { const x = vrea + k * i * 0.05, fata = x + hx > T0 && x - hx < T1; for (const y of adanc) incearca(x, y, fata ? (c.lata ? 0.3 : 1.6) : 0); }
    if (c.lata) for (const o of jos) if (o.w >= 0.03 && !M.cad.some((k) => k.loc.pe === o.id) && o.loc.hx >= hx * 0.8 && o.loc.hy >= hy * 0.8) { const x = o.loc.x + hz(-0.03, 0.03), cost = Math.abs(x - vrea) + 0.55; if (!bun || cost < bun.cost) bun = { x, y: o.loc.y + hz(-0.03, 0.03), q: o.loc.q + hz(-0.22, 0.22), hx: o.loc.hx, hy: o.loc.hy, podea: o.loc.podea + (o.lata ? o.w : INALT), pe: o.id, cost }; }
    return bun || { x: vrea + s * 4.6, y: -0.6, q, hx, hy, podea: JOS, pe: 0, cost: 9 };
  }
  /** Cum rămâne pe iarbă: felia pe lat, cu tăietura în sus; cea groasă pe una din fețele late. */
  const culcat = (c) => { const q = c.lata ? (-c.parte * Math.PI) / 2 : 0, p = c.lata ? 2 * Math.PI : Math.PI; return Math.round((c.u[1] - q) / p) * p + q; };
  function rostogoleste(c, dt) {
    const pasi = Math.max(1, Math.ceil(dt / 0.012)), d = dt / pasi, L = c.loc, fata = L.y - ADANC / 2;
    for (let i = 0; i < pasi; i++) {
      c.t += d; c.v[2] -= G * d; c.p[2] += c.v[2] * d; const u = clamp(c.t / c.iese, 0, 1), pornit = u ** 4;   // până iese din dreptul treptelor abia se înclină
      if (!c.culca) { if (c.t > c.dupa) c.p[0] += c.v[0] * d; c.p[1] += (fata - c.p[1]) * (1 - Math.exp(-d * c.grabaY)); for (let k = 0; k < 3; k++) c.u[k] += c.w3[k] * d * pornit; }
      else { const r = 1 - Math.exp(-d * 9), t = culcat(c); c.p[0] += (L.x - c.p[0]) * r; c.p[1] += (fata - c.p[1]) * r; c.u[2] += (L.q - c.u[2]) * r; c.u[0] *= Math.exp(-d * 9); c.u[1] += (t - c.u[1]) * (1 - Math.exp(-d * 11)); }
      const inalt = L.podea + Math.abs((c.w / 2) * Math.sin(c.u[1])) + Math.abs((INALT / 2) * Math.cos(c.u[1])) + 0.12 * Math.abs(Math.sin(c.u[0]));
      if (c.p[2] < inalt && c.v[2] < 0) {                       // iarba: se aude o dată tare și apoi tot mai încet
        c.p[2] = inalt; const tare = -c.v[2]; c.v[2] *= tare > 1.2 ? -0.24 : 0; c.loviri++; if (c.loviri === 1) { M.laIarba?.(c, tare); praf(c.p[0], c.p[1] + 0.1, L.podea + 0.04, 5, 0.6); } c.culca = true;
      }
      if (c.culca && Math.abs(c.v[2]) < 0.4 && c.p[2] - inalt < 0.004 && Math.hypot(L.x - c.p[0], fata - c.p[1]) < 0.004 && Math.abs(L.q - c.u[2]) < 0.006 && Math.abs(culcat(c) - c.u[1]) < 0.004) { c.u[1] = culcat(c); c.u[0] = 0; c.u[2] = L.q; c.p[0] = L.x; c.p[1] = fata; c.p[2] = L.podea + (c.lata ? c.w : INALT) / 2; c.sta = true; break; }
    }
  }
  function praf(x, y, z, n, tare = 1, parte = 0) { if (redus) return; for (let i = 0; i < n && M.praf.length < 60; i++) M.praf.push({ p: [x + hz(-0.04, 0.04), y + hz(-0.02, 0.05), z + hz(-0.02, 0.03)], v: [(parte || hz(-1, 1)) * hz(0.12, 1.7) * tare, hz(-0.35, 0.05), hz(-0.02, 0.42) * tare], m: hz(0.03, 0.1), creste: hz(0.14, 0.46), a: hz(0.24, 0.5) * tare, dur: hz(0.4, 1.05), t: 0, frana: 3.2, greu: -0.05 }); }
  function aschii(x, y, z, n, parte, e) { if (redus) return; for (let i = 0; i < n && M.aschii.length < 60; i++) M.aschii.push({ p: [x + hz(-0.02, 0.02), y + hz(0, 0.25), z + hz(-0.06, 0.12)], v: [(parte || (Math.random() < 0.5 ? -1 : 1)) * hz(0.2, 1.5), hz(-0.9, 0.1), hz(0.2, 1.9)], u: hz(0, 6), w: hz(-16, 16), ax: hz(0, 6.28), m: hz(0.012, 0.034), ton: hz(0.75, 1.15), e: TREAPTA[e], dur: hz(0.7, 1.4), t: 0, frana: 0.9, greu: 5.6 }); }
  /** Clipa în care bucata atinge turnul: greutate, praf din rost, așchii din tăietură. */
  function loveste({ x0, x1, z, fix, taiat, ingust, e }) {
    M.soc = 0; M.socNivel = Math.round(z / NIVEL); M.socTarie = 0.010 + 0.007 * clamp((x1 - x0) / 2.2, 0, 1); for (const s of [-1, 1]) praf(s < 0 ? x0 : x1, 0, z, fix ? 9 : 5, fix ? 1.15 : 0.8, s); for (let i = 0, n = Math.round((fix ? 9 : 4) * clamp((x1 - x0) / 1.4, 0.3, 1.2)); i < n; i++) praf(hz(x0, x1), -0.02, z, 1, fix ? 0.62 : 0.45);   // și de-a lungul rostului, în față
    if (fix) for (const s of [-1, 1]) aschii(s < 0 ? x0 : x1, 0, z, taiat && taiat.parte === s ? 16 : 9, s, e);
    if (taiat && !fix) aschii(taiat.parte < 0 ? x0 : x1, 0, z + INALT / 2, 9, taiat.parte, e); if (ingust) aschii(x0, 0, z + 0.16, 8, -1, e); M.laLovitura?.({ fix, taiat, ingust, w: x1 - x0 });
  }
  return M;
}
