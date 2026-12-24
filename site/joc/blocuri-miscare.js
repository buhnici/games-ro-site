// ==== Blocuri — mișcarea (v1, 24.12.2026) ====
// Fără DOM și fără three.js: din stare și evenimente scoate locul fiecărei bucăți, ca să o deseneze la fel scena 3D și varianta fără WebGL. Testat în Node.
// Starea jocului se schimbă pe loc; aici e doar drumul scurt până acolo. O comandă nu așteaptă niciodată o animație, iar o linie făcută se încheie sub 350 ms.
import { ROTIRI, RAND, COL, bucati, casute, pana, pericolul, latime, inaltime } from "./blocuri.js?v=1";
import { S, FUND, RAFT, loc, fel } from "./blocuri-cadru.js?v=1";

export const TIMP = { linie: 0.35, crapa: 0.06, praf: 0.34, cadere: [0.05, 0.0035, 0.115], raft: 0.16, tine: 0.06 };   // tine = cât mai are voie să cadă o piesă care tocmai a făcut o linie
const G = 150;                                                          // cât de repede cade ce era deasupra unei linii, în rânduri pe secundă²
const stinge = (v, dt, t) => (Math.abs(v) < 1e-4 ? 0 : v * Math.exp(-dt / t));
const NUME = "IOTSZJL";
export const cheia = (f, k, r0, r1, v) => `${NUME[f]}${k}_${r0}${r1}_${v}`;

export function creeazaMiscare({ redus = false, maxScantei = 160 } = {}) {
  const M = {
    bucati: [], crt: null, urm: null, creta: null, spargeri: [], praf: [], scantei: [], zguduie: 0, para: 0, pericol: 0, timp: 0, nou: true,
    /** Piesa lipită de reguli cât încă se vedea căzând: { c, t, T, u0, de, atinge }. Până nu atinge, grămada de pe ecran e cea dinainte. */
    tine: null,
    /** Cât de acoperită e fiecare căsuță goală de sub grămadă (0–1), pe rânduri, de sus: scândurile de acolo se sting, ca golurile să rămână goluri și chiar lângă foc. */
    goluri: new Float32Array(COL * RAND), plin: new Uint8Array(COL * RAND),
    /** Totul dintr-odată, fără drum: la pornire, după o placă grafică revenită sau când pagina a stat ascunsă. */
    dinStare(J) { M.tine = null; M.spargeri.length = M.praf.length = 0; M.bucati = lista(J.tabla, null, null); M.crt = J.crt && !J.gata ? piesa(J.crt) : null; M.urm = J.urm ? peRaft(J.urm, 0) : null; M.zguduie = M.para = 0; M.pericol = M.tinta = pericolul(J); acopera(1); tinteste(J); M.nou = true; },
    /** Mutare, coborâre sau rotire: piesa e deja la locul ei în stare; ce se vede o ajunge din urmă în câteva zeci de milisecunde. */
    comanda(J) { tinteste(J); },
    /** Căderea: drumul până jos, tot mai repede. Întoarce secundele până atinge. */
    cade(J, randuri) { const c = M.crt; if (!c || !randuri) return 0; tinteste(J); if (redus) { c.oz = 0; return 0; } const [a, b, m] = TIMP.cadere, T = Math.min(m, a + b * randuri); c.cad = { de: c.oz, t: 0, T, randuri }; return T; },
    /**
     * Ce a întors `pas` din reguli. Întoarce peste câte secunde atinge pe ecran piesa așezată: Space apăsat chiar înaintea pasului o lipește în stare cât ea încă zboară.
     * Atunci piesa își termină drumul întreagă, iar praful, crăpatul rândului și prăbușirea așteaptă atingerea. Piesa nouă pornește oricum pe loc.
     */
    eveniment(J, e) {
      if (e.tip === "pas") { tinteste(J); return 0; }
      if (M.tine) atinge();                                             // la viteza cea mai mare poate veni altă piesă înainte ca asta să fi atins
      const c = M.crt, n = e.linii.length, tabla = J.tabla, intoarsa = !redus && c && (Math.abs(c.ox) > 0.1 * S || Math.abs(c.unghi) > 0.12), zbor = !redus && c && (c.cad || c.oz > 0.02 * S || intoarsa), q = c?.cad;
      M.tinta = pericolul(J);
      const jos = (D) => {
        M.bucati = lista(tabla, M.bucati, n ? e.linii : null, D);
        if (!c?.lovit) praf(e.celule, e.inainte, q ? 0.55 + 0.03 * q.randuri : 0.45); if (q && zbor) M.zguduie = Math.max(M.zguduie, lovitura(q.randuri));
        if (n) { M.spargeri.push({ t: 0, T: redus ? 0.18 : TIMP.linie - 0.02 - D, n, randuri: e.linii.map((y) => ({ y, celule: rupte(e.inainte, y) })), sem: (e.piesa.id * 97) % 1000 }); if (!redus) { M.zguduie = Math.max(M.zguduie, [0, 0.45, 0.65, 0.9, 1.7][n]); M.para = Math.max(M.para, [0, 0.24, 0.38, 0.56, 1.5][n]); for (const y of e.linii) { aprinde(y, n); moloz(y, n); } } }
      };
      let D = 0; if (zbor) { const rest = q ? Math.max(0, q.T - q.t) : Math.max(Math.sqrt((2 * Math.max(0, c.oz)) / S / G), intoarsa ? 0.04 : 0); D = n ? Math.min(TIMP.tine, rest) : rest; }
      if (D > 0.004) { c.z0 = c.tz; M.bucati = [...M.bucati, c]; M.tine = { c, t: 0, T: D, u0: q ? q.t / q.T : 0, de: q ? q.de : c.oz, atinge: () => jos(D) }; c.cad = null; } else jos(0);
      M.crt = J.gata ? null : piesa(J.crt); if (M.crt && !redus) { const r = M.urm?.p.id === J.crt.id ? M.urm : null, [x, z] = tinta(J.crt); if (r) { M.crt.ox = r.x - x; M.crt.oz = r.z - z; M.crt.oy = r.y; M.crt.vine = true; } }
      M.urm = J.urm ? peRaft(J.urm, redus ? 0 : TIMP.raft) : null; tinteste(J); return D;
    },
    /** Trece timpul. Întoarce adevărat cât se mai mișcă ceva din joc (focul nu se numără). */
    pas(dt) {
      M.timp += dt; let viu = M.nou; M.nou = false; const c = M.crt;
      if (c) {
        if (c.ox || c.oz || c.oy || c.unghi || c.cad) viu = true; const t = c.vine ? 0.034 : 0.026; c.ox = stinge(c.ox, dt, t); c.unghi = stinge(c.unghi, dt, 0.028); c.oy = stinge(c.oy, dt, 0.03); if (!c.ox && !c.oy) c.vine = false;
        if (c.cad) { const q = c.cad; q.t += dt; const u = Math.min(1, q.t / q.T); c.oz = q.de * (1 - u * u); if (u >= 1) { c.cad = null; c.oz = 0; c.lovit = true; M.zguduie = Math.max(M.zguduie, lovitura(q.randuri)); praf(c.celule, M.tabla, 0.55 + 0.03 * q.randuri); } } else c.oz = stinge(c.oz, dt, c.vine ? 0.034 : 0.030);
        aseaza(c);
      }
      const T = M.tine; if (T) { viu = true; T.t += dt; const a = Math.min(1, T.t / T.T), u = T.u0 + (1 - T.u0) * a, k = T.c, t = Math.min(0.026, T.T / 3); k.oz = T.de * (1 - u * u); k.ox = stinge(k.ox, dt, t); k.unghi = stinge(k.unghi, dt, t); k.oy = stinge(k.oy, dt, t); aseaza(k); if (a >= 1) atinge(); }
      const r = M.urm; if (r?.t > 0) { viu = true; r.t = Math.max(0, r.t - dt); const u = r.t / TIMP.raft; r.z = RAFT + 0.05 * u * u; r.alfa = 1; }
      for (const b of M.bucati) if (b.oz > 0 && b !== M.tine?.c) { viu = true; if (b.asteapta > 0) { b.asteapta -= dt; continue; } b.vz += b.g * dt; b.oz -= b.vz * dt; if (b.oz <= 0) { b.oz = 0; const v = b.vz; b.vz = 0; if (!redus) { M.zguduie = Math.max(M.zguduie, v * 0.012); if (b.jos) praf(b.celule, M.tabla, 0.35); } } b.z = b.z0 + b.oz * S; }
      const trai = (l) => { let n = 0; for (const q of l) { q.t += dt; if (q.t < q.T) l[n++] = q; } if (l.length) viu = true; l.length = n; }; trai(M.spargeri); trai(M.praf);
      for (const q of M.praf) { q.x += q.vx * dt; q.z += q.vz * dt; q.vx *= Math.exp(-dt * 5); q.vz *= Math.exp(-dt * 5); }
      M.zguduie = M.zguduie < 0.004 ? 0 : M.zguduie * Math.exp(-dt / 0.055); M.para = M.para < 0.004 ? 0 : M.para * Math.exp(-dt / 0.13); if (M.zguduie || M.para) viu = true;
      const dp = (M.tinta ?? 0) - M.pericol; if (Math.abs(dp) > 0.002) { M.pericol += dp * Math.min(1, dt * 2.2); viu = true; }
      if (acopera(redus ? 1 : Math.min(1, dt * 16))) viu = true;
      if (!redus) jar(dt); else M.scantei.length = 0; return viu || M.scantei.length > 0;
    },
    /** Câte secunde mai durează ce e pornit de ultima linie; pentru test. */
    get ocupat() { return !!M.tine || M.spargeri.length > 0 || M.bucati.some((b) => b.oz > 0); },
  };

  /** Golurile de sub piesele așezate: în fiecare coloană, tot ce e gol sub primul plin. `k` = cât din drum se face acum. */
  function acopera(k) {
    let miscat = false; const plin = new Uint8Array(COL * RAND); for (const b of M.bucati) if (b !== M.tine?.c) for (const [x, y] of b.celule) if (y >= 0) plin[y * COL + x] = 1;
    for (let x = 0; x < COL; x++) for (let y = 0, sub = 0; y < RAND; y++) { const i = y * COL + x; if (plin[i]) sub = 1; const t = sub && !plin[i] ? 1 : 0, d = t - M.goluri[i]; if (!d) continue; if (plin[i] || Math.abs(d) < 0.02 || k >= 1) M.goluri[i] = t; else { M.goluri[i] += d * k; miscat = true; } }
    M.plin = plin; return miscat;
  }
  const lovitura = (randuri) => 0.20 + 0.032 * Math.min(18, randuri);
  function atinge() { const q = M.tine; M.tine = null; M.bucati = M.bucati.filter((b) => b !== q.c); q.c.oz = 0; q.atinge(); }
  const tinta = (p) => { const [x, z] = loc(p.x, p.y + inaltime(p) - 1); return [x, z]; };
  const mij = (p) => [(latime(p) * S) / 2, (inaltime(p) * S) / 2];
  function piesa(p) { const c = { p: { ...p }, id: p.id, f: p.f, fel: fel(p.id), ox: 0, oz: 0, oy: 0, unghi: 0, cad: null, lovit: false }; [c.tx, c.tz] = tinta(p); c.celule = casute(p); aseaza(c); return c; }
  function aseaza(c) { const [a, b] = mij(c.p); c.x = c.tx + c.ox; c.z = c.tz + c.oz; c.y = c.oy || 0; c.cx = a; c.cz = b; c.cheie = cheia(c.f, c.p.k, 0, inaltime(c.p) - 1, c.p.v); c.celX = c.p.x; }
  function peRaft(p, t) { const l = latime(p) * S; return { p: { ...p }, id: p.id, f: p.f, fel: fel(p.id), cheie: cheia(p.f, p.k, 0, inaltime(p) - 1, p.v), x: 0.582 - l, z: RAFT + (t ? 0.05 : 0), y: FUND + 0.03, unghi: 0, cx: l / 2, cz: S, t }; }
  /** Duce piesa curentă la locul din stare, păstrând ce se vede: diferența devine drum. */
  function tinteste(J) {
    M.tabla = J.tabla; const c = M.crt; if (!c || J.gata || !J.crt || J.crt.id !== c.id) { M.creta = null; return; }
    const v = c.p, p = J.crt; if (v.x !== p.x || v.y !== p.y || v.k !== p.k) {
      const [ax, az] = mij(v), [x, z] = tinta(p), [bx, bz] = mij(p), mx = c.tx + ax + c.ox, mz = c.tz + az + c.oz; c.lovit = false;
      if (v.k !== p.k && !redus) c.unghi += Math.PI / 2;                      // piesa nouă pornește întoarsă înapoi cu un sfert de tură
      c.p = { ...p }; c.tx = x; c.tz = z; c.celule = casute(p); if (!redus) { c.ox = mx - x - bx; c.oz = mz - z - bz; } if (c.cad) { c.cad.de = c.oz / Math.max(0.05, 1 - (c.cad.t / c.cad.T) ** 2); }
    }
    const d = pana(J); M.creta = d ? { celule: casute(p, p.x, p.y + d), sem: p.id } : null; aseaza(c);
  }
  /** Bucățile de pe tablă. Ce era deasupra unei linii pornește de unde era și cade. */
  function lista(tabla, inainte, linii, D = 0) {
    const vechi = inainte ? new Map(inainte.map((b) => [`${b.id}:${b.r0}`, b])) : null, unde = [];
    if (linii) { const pastrate = []; for (let y = 0; y < RAND; y++) if (!linii.includes(y)) pastrate.push(y); for (let y = 0; y < RAND; y++) unde[y] = y < linii.length ? 0 : y - pastrate[y - linii.length]; }
    const cade = 0.27 - D; return bucati(tabla).map((b) => {
      const h = ROTIRI[b.p.f][b.p.k].length, intreg = b.r1 - b.r0 + 1 === h, [x, z] = loc(b.x, b.y), n = { poza: b.p.poza, id: b.p.id, f: b.p.f, r0: b.r0, r1: b.r1, fel: fel(b.p.id), cheie: cheia(b.p.f, b.p.k, b.r0, b.r1, intreg ? b.p.v : 0), x, z0: z, y: 0, unghi: 0, oz: 0, vz: 0, g: G, asteapta: 0, jos: false };
      n.celule = casute(b.p, b.x, b.y - h + 1, b.p.k).filter(([, , r]) => r >= b.r0 && r <= b.r1);
      let v = null; if (vechi) for (let r = b.r0; r >= 0 && !v; r--) { const q = vechi.get(`${b.p.id}:${r}`); if (q && q.r1 >= b.r0) v = q; }
      if (v) { n.oz = v.oz; n.vz = v.vz; n.asteapta = v.asteapta; }
      if (linii && !redus) { const d = unde[b.y - b.r0]; if (d) { n.oz += d; n.asteapta = Math.max(n.asteapta, TIMP.crapa); n.jos = true; } }
      if (n.oz) n.g = Math.max(G, (2 * (n.oz - n.vz * cade)) / cade ** 2);           // două linii una după alta: ce mai avea de căzut se adună, dar ajunge tot la timp
      n.z = z + n.oz * S; return n;
    });
  }
  /** Căsuțele unui rând care se rupe, fiecare cu bucata din care face parte, ca fiecare ciob să poarte desenul materialului lui. */
  function rupte(tabla, y) {
    const r = []; for (const b of bucati(tabla)) { const h = ROTIRI[b.p.f][b.p.k].length, intreg = b.r1 - b.r0 + 1 === h, [x0, z0] = loc(b.x, b.y); for (const [x, yy, rr] of casute(b.p, b.x, b.y - h + 1, b.p.k)) if (yy === y && rr >= b.r0 && rr <= b.r1) r.push({ x, f: b.p.f, id: b.p.id, cheie: cheia(b.p.f, b.p.k, b.r0, b.r1, intreg ? b.p.v : 0), lx: x * S - 5 * S - x0, lz: (19 - y) * S - z0 }); }
    return r;
  }
  /** Praful scuturat de lovitură: țâșnește în lături de sub capetele fiecărei muchii care atinge ceva, cu atât mai departe cu cât piesa a căzut de mai sus. `t` = tabla cu care se compară. */
  function praf(celule, t, cat) {
    if (redus || !t) return; const eu = new Set(celule.map(([x, y]) => `${x},${y}`)), plin = (x, y) => x < 0 || x >= COL || y >= RAND || !!t[y]?.[x], atinge = (x, y) => eu.has(`${x},${y}`) && !eu.has(`${x},${y + 1}`) && plin(x, y + 1);
    const nor = (x, z, vx, vz, r) => M.praf.push({ x, z, vx, vz, r, k: cat, t: 0, T: TIMP.praf * (0.62 + 0.38 * Math.random()) });
    for (const [x, y] of celule) {
      if (!atinge(x, y)) continue; const z = (19 - y) * S; for (const l of [-1, 1]) {
        if (atinge(x + l, y)) { nor((x - 4.5 + (Math.random() - 0.5) * 0.8) * S, z + 0.006, l * 0.10 * cat, (0.05 + 0.10 * Math.random()) * cat, 0.022 + 0.016 * Math.random()); continue; }
        const inchis = plin(x + l, y) && !eu.has(`${x + l},${y}`), cap = (x - 4.5 + 0.46 * l) * S; for (let i = 0; i < 4; i++) { const u = i / 3; nor(cap, z + 0.008 + 0.012 * u, inchis ? l * 0.06 * cat : l * (0.34 + 0.62 * u + 0.16 * Math.random()) * cat, (0.05 + 0.16 * Math.random() + (inchis ? 0.35 * u : 0)) * cat, 0.020 + 0.020 * Math.random()); }
      }
    }
    if (M.praf.length > 90) M.praf.splice(0, M.praf.length - 90);
  }
  /** Norul de praf al unui rând care se sfărâmă. */
  function moloz(y, n) { for (let x = 0; x < COL; x += n > 2 ? 1.5 : 1) M.praf.push({ x: (x - 4.5 + 0.5 * (Math.random() - 0.5)) * S, z: (19.35 - y + 0.4 * (Math.random() - 0.5)) * S, vx: (Math.random() - 0.5) * 0.9, vz: 0.05 + 0.30 * Math.random(), r: 0.036 + 0.060 * Math.random() ** 2, k: 0.40 + 0.10 * n + 0.3 * Math.random(), t: -TIMP.crapa * Math.random(), T: TIMP.praf * (0.62 + 0.2 * Math.random()) }); if (M.praf.length > 90) M.praf.splice(0, M.praf.length - 90); }
  const scanteie = (o) => { if (M.scantei.length < maxScantei) M.scantei.push(o); };
  /** Scânteile unei linii: sar din rândul care se sparge și se sting în mai puțin de o treime de secundă. */
  function aprinde(y, n) { const z = (19.5 - y) * S; for (let i = 0; i < 7 + n * 4; i++) { const u = Math.random(); scanteie({ x: (Math.random() - 0.5) * 1.16, z: z + (Math.random() - 0.5) * 0.08, vx: (Math.random() - 0.5) * 1.5, vz: 0.35 + Math.random() * (0.8 + n * 0.35), g: -4.5, t: 0, T: 0.16 + 0.15 * u, r: 0.0036 + 0.0022 * u, k: 1.1 }); } }
  /** Scânteile focului: urcă pe curentul cald, se clatină și se duc mai mult spre stânga. */
  function jar(dt) {
    let n = 0; for (const q of M.scantei) { q.t += dt; if (q.t >= q.T) continue; q.vz += (q.g || 0) * dt; if (!q.g) q.vx += (Math.sin(q.t * 5 + q.f) * 0.35 - 0.05) * dt; q.x += q.vx * dt; q.z += q.vz * dt; M.scantei[n++] = q; } M.scantei.length = n;
    const ritm = 13 + 16 * M.para + 9 * M.pericol; if (Math.random() < ritm * dt) scanteie({ x: -0.86 + (Math.random() - 0.5) * 0.2, z: 0.25 + Math.random() * 0.35, vx: (Math.random() - 0.6) * 0.22, vz: 0.45 + Math.random() * 0.6, g: 0, f: Math.random() * 6, t: 0, T: 1.4 + Math.random() * 2.2, r: 0.0032 + Math.random() * 0.0018, k: 0.75 + Math.random() * 0.5 });
  }
  return M;
}
