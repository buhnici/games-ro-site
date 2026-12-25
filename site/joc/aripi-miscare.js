// Aripi: ce se vede între doi pași. Regulile dau unde e barza la fiecare 1/60 s; aici se fac zborul aripilor, înclinarea, peisajul care curge, căderea și penele. Fără DOM și fără placă grafică.
import { BARZA, xLa, susLa } from "./aripi.js?v=1";
import { P, clamp, trepte, orar, bataia, drumul, odihna, STALPI } from "./aripi-cadru.js?v=1";

const LOC = 270, AVANT = 84, PRIMUL_PUNCT = 126, PLEACA = 14, NP = 14, OPRIRE = 0.075, GREU = 0.5, FRANA = 0.034, B = P.barza.bate_pasi;
/** Cum stă barza jos, pe drum: întinsă, cu aripa dinspre noi lăsată pe pământ și capul pe drum. Ponderile pozițiilor din aripi-cadru.js, apoi înclinarea, gâtul lăsat, picioarele și răsucirea. */
export const ODIHNA = { N: [0, 0, 0, 0, 0, 0.35, 0.65, 0, 0], unghi: 0, gat: 0.38, picioare: 0, ruliu: 0.28 };
const spre = (x, t, dt, cat) => x + (t - x) * (1 - Math.exp(-dt / cat));

/**
 * `F` e tot ce trebuie desenat acum și se rescrie pe loc la fiecare cadru, ca să nu se facă obiecte noi în timpul jocului:
 *   ore [ora, ora următoare sau null, cât s-a trecut], mers (cât a curs pământul de sub barză), fund (la fel, pentru sat și câmp; cu mișcare redusă stă),
 *   stalpi[0..n) { x, v, i, al }, barza (x, y, unghi, gat, picioare, ruliu, N = ponderile pozițiilor), pene[14] cu `cuPene`, timp (ceasul vântului, al fumului și al licuricilor),
 *   faza = cât din bătaie a trecut (peste 1 planează, -1 cade, -2 stă jos), viu = fals când nu se mai așază nimic.
 */
export function creeazaMiscare({ redus = () => false, hazard = Math.random } = {}) {
  const F = { ore: ["zori", null, 0], mers: 3, fund: 3, timp: 0, n: 0, stalpi: Array.from({ length: STALPI }, () => ({ x: 0, v: 0, i: 0, al: 1 })), deodata: false, x: BARZA.x, y: BARZA.y, unghi: 0, gat: 0, picioare: 0, ruliu: 0, N: new Float32Array(9), faza: 9, jos: 0, cuPene: false, pene: Array.from({ length: NP }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, rx: 0, ry: 0, rz: 0, w: 0, faza: 0, jos: false })), viu: true };
  let V = { x0: 0, w: 400 }, faza = "start", bat = 99, loc = 0, avant = 0, nr = 0, dinY = 0, dinX = 0, cat = 14, t = 0, urmatoarea = 3, caderea = null, dinOra = null, goana = 0;
  const N0 = new Float32Array(9), N1 = new Float32Array(9), vechi = [], loculStart = { x: BARZA.x, y: BARZA.y }; let capul = 0, talpa = 0, xs = BARZA.x, ys = BARZA.y, nou = true;

  /** Peisajul merge cu avânt la pornire: obstacolele vin din dreapta ecranului, oricât ar fi de lat, și ajung la locul lor adevărat înainte ca primul să intre în lume. */
  const ramas = (t) => avant * (1 - trepte(0, AVANT, t));
  const pune = (x, v, i, al) => { if (F.n < STALPI) { const s = F.stalpi[F.n++]; s.x = x; s.v = v; s.i = i; s.al = al; } };
  function stalpii(J, hazardul) {
    F.n = 0; const D = ramas(t), st = V.x0 - 140, dr = V.x0 + V.w + 300;
    if (vechi.length && t < PLEACA) { const d = goana * Math.pow(t / PLEACA, 1.7) + F.mers; for (const q of vechi) if (q.xl - d > st) pune(q.xl - d, q.v, q.i, 1); }   // copacii partidei vechi rămân întregi și ies în goană prin stânga; nu se fac străvezii
    const apare = redus() ? clamp((t + 1) / 20, 0, 1) : 1; for (let i = Math.max(0, Math.ceil((st - D - xLa(0, t)) / LOC)); ; i++) { const x = xLa(i, t) + D; if (x > dr) break; pune(x, susLa(J, i, hazardul), i + nr, apare); }
  }
  function aripile(dt) {
    bat += dt * 60; F.faza = bat / B; bataia(N1, F.faza); const p = Math.min(1, (bat + 1) / 3.2); for (let i = 0; i < 9; i++) F.N[i] = N0[i] + (N1[i] - N0[i]) * p;
    if (bat > B) { const f = 0.07 * Math.sin(F.timp * 2.3) + 0.05 * Math.sin(F.timp * 5.1), i = f > 0 ? 7 : 4; F.N[i] += Math.abs(f) * clamp((bat - B) / 12, 0, 1); }   // în planare, vârfurile aripilor caută vântul
  }
  /** Trupul se înclină lin; capul și picioarele ajung cu o clipă mai târziu. */
  function inclina(tinta, dt, cat = 0.055) { F.unghi = spre(F.unghi, tinta, dt, cat); capul = spre(capul, F.unghi, dt, 0.09); talpa = spre(talpa, F.unghi, dt, 0.14); F.gat = clamp(capul - F.unghi, -0.45, 0.45); F.picioare = clamp(talpa - F.unghi, -0.5, 0.5); }

  /** Poza de odihnă, exact. */
  const jos = () => { F.N.set(ODIHNA.N); for (const k of ["unghi", "gat", "picioare", "ruliu"]) F[k] = ODIHNA[k]; };
  function cade(dt) {
    const c = caderea, Y = odihna(V), YP = drumul(V) - 6; c.t += dt; if (c.t < OPRIRE) return; const s = Math.min(dt, 0.05) * 60; let mai = false; if (c.jos) F.y = Y;
    if (!c.gata) {
      if (!c.jos) {
        c.vy += (GREU - FRANA * c.vy) * s; F.y += c.vy * s; c.vx *= 1 - 0.03 * s; F.x = Math.max(F.x + c.vx * s, V.x0 + 46); c.w = Math.min(1, c.w + s / 9); inclina(clamp(0.1 + 0.075 * c.vy, -0.4, 0.95) + 0.12 * Math.sin(c.t * 7), dt, 0.12); F.ruliu = spre(F.ruliu, 0.25 * Math.sin(c.t * 5), dt, 0.1);
        for (let i = 0; i < 9; i++) F.N[i] = N0[i] * (1 - c.w) + (i === 8 ? c.w : 0);
        if (F.y >= Y) { F.y = Y; if (!c.auzit) { c.auzit = true; O.laPamant?.(); } if (c.vy > 3.5 && !c.sarit) { c.sarit = true; c.vy *= -0.2; } else c.jos = true; }
      } else {
        c.a = Math.min(1, c.a + s / 26); const p = trepte(0, 1, c.a); inclina(ODIHNA.unghi, dt, 0.09); F.gat += (ODIHNA.gat - F.gat) * p; F.picioare += (ODIHNA.picioare - F.picioare) * p; F.ruliu = spre(F.ruliu, ODIHNA.ruliu, dt, 0.12); for (let i = 0; i < 9; i++) F.N[i] = (i === 8 ? 1 - p : 0) + ODIHNA.N[i] * p; F.x = spre(F.x, F.x - 3, dt, 0.4);
        if (c.a >= 1 && Math.abs(F.unghi - ODIHNA.unghi) < 0.01 && Math.abs(F.ruliu - ODIHNA.ruliu) < 0.02) { c.gata = true; jos(); }
      }
      F.jos = c.a; F.faza = c.a > 0.4 ? -2 : -1; mai = true;
    }
    for (const q of F.pene) {
      if (q.jos) { if (q.w > 0) { q.w = Math.max(0, q.w - s / 14); const p = 0.2 * s; q.rx += (1.15 - q.rx) * p; q.ry += -q.ry * p; q.rz += (Math.round(q.rz / Math.PI) * Math.PI + 0.12 * Math.sin(q.faza) - q.rz) * p; mai = true; } continue; }
      mai = true; q.vy += (0.13 - 0.058 * q.vy) * s; q.vx *= 1 - 0.035 * s; const l = Math.sin(c.t * 3.1 + q.faza); q.x += (q.vx + l * 0.55) * s; q.y += q.vy * s; q.rz += (q.w + l * 0.02) * s; q.rx += q.w * 0.7 * s; q.ry = l * 0.6; if (q.y > YP + q.z) { q.y = YP + q.z; q.jos = true; q.w = 1; q.rx %= Math.PI; }
    }
    // lumina se oprește la o oră întreagă, ca o partidă nouă să plece de la ea
    if (F.ore[1]) { const la = F.ore[2] < 0.5 ? 0 : 1; F.ore[2] = la ? Math.min(1, F.ore[2] + dt * 0.3) : Math.max(0, F.ore[2] - dt * 0.3); if (F.ore[2] === la) { F.ore[0] = F.ore[la]; F.ore[1] = null; F.ore[2] = 0; } mai = true; }
    F.viu = mai;
  }

  const O = {
    F, laPamant: null, vedere(v) { V = v; }, get faza() { return faza; },
    /** Unde planează barza pe ecranul de start: pagina o ține departe de text, de butoane și de banner. */
    loculDeStart(x, y) { loculStart.x = x; loculStart.y = y; },
    /** În câte secunde de la lovitură trece barza sub înălțimea `y`: aceeași cădere ca în `cade`. */
    panaLa(y) { let h = F.y, v = caderea.vy, t = OPRIRE; const jos = Math.min(y, odihna(V)); while (h < jos && t < 3) { v += GREU - FRANA * v; h += v; t += 1 / 60; } return t; },
    /** Clipa atingerii: aripile pleacă de unde sunt și se văd mișcate din primul cadru. */
    bate() { N0.set(F.N); bat = 0; },
    porneste(J) {
      const inainte = faza; vechi.length = 0; dinY = F.y - BARZA.y; dinX = F.x - BARZA.x; cat = inainte === "final" ? 18 : 34;
      if (redus()) { loc = 0; avant = 0; } else { const nevoie = Math.max(0, V.x0 + V.w - 618), acum = F.mers - 3; loc = Math.ceil((acum + nevoie) / LOC) * LOC; avant = loc - acum; if (inainte === "final") for (let j = 0; j < F.n; j++) { const s = F.stalpi[j]; if (s.x < V.x0 + V.w) vechi.push({ xl: s.x + F.mers, v: s.v, i: s.i }); } }
      goana = vechi.reduce((m, q) => Math.max(m, q.xl - F.mers), 0) + 140 - V.x0;
      nr = loc / LOC; t = 0; const [a, b, c] = F.ore, ora = b && c >= 0.5 ? b : a; dinOra = ora === "zori" ? null : ora; faza = "joc"; caderea = null; F.cuPene = false; F.jos = 0; F.ruliu = 0; F.viu = true; J.y = J.yv; this.bate();
    },
    lovit(J) {
      faza = "final"; N0.set(F.N); F.y = J.y; caderea = { t: 0, vy: J.cauza === "tavan" ? 0.5 : J.cauza === "pamant" ? -2.4 : -3.6, vx: J.cauza === "pamant" ? -0.4 : -1.1, w: 0, a: 0, jos: false, sarit: false, gata: false }; F.cuPene = true;
      F.pene.forEach((q, i) => { const p = P_LOC[i], u = hazard() * 6.283; q.x = F.x + p[0] * 22; q.y = F.y - p[1] * 22; q.z = -4 + 13 * hazard(); q.vx = p[0] * 1.7 + (hazard() - 0.5) * 1.2 - 0.3; q.vy = -p[1] * 1.6 - 1.1 - hazard() * 1.4; q.rx = u; q.ry = 0; q.rz = u * 2; q.w = (hazard() - 0.5) * 0.16; q.faza = u; q.jos = false; });
    },
    /** `a` = cât din pasul următor a trecut, `dt` = secunde; 0 înseamnă pauză: totul rămâne cum e. */
    cadru(J, a, dt, hazardul) {
      if (dt <= 0) { if (faza === "joc") stalpii(J, hazardul); return F; } const stau = redus(); if (!stau) F.timp += dt;
      if (faza === "start") {
        const dela = nou ? 1e9 : dt; nou = false; xs = spre(xs, loculStart.x, dela, 0.35); ys = spre(ys, loculStart.y, dela, 0.35);
        if (stau) { F.viu = false; F.n = 0; F.x = xs; F.y = ys; return F; } F.mers += dt * 60 * 0.4; F.fund = F.mers; const u = F.timp, y = ys + 5 * Math.sin(u * 1.1) + 2.5 * Math.sin(u * 0.47 + 1), vy = (5.5 * Math.cos(u * 1.1) + 1.2 * Math.cos(u * 0.47 + 1)) / 60; F.y = y; F.x = xs; F.ruliu = 0.07 * Math.sin(u * 0.62); if ((urmatoarea -= dt) < 0) { this.bate(); urmatoarea = 4 + 3 * hazard(); } aripile(dt); inclina(clamp(vy * 1.4, -0.2, 0.2) - 0.08, dt, 0.25); return F;
      }
      if (faza === "final") { cade(dt); return F; }
      t = Math.max(0, J.pasi - 1 + a); F.mers = loc + 3 * t - ramas(t) + 3; F.fund = stau ? 3 : F.mers; const s = Math.max(0, (t - PRIMUL_PUNCT) / 90);
      if (dinOra && t < 60) { F.ore[0] = dinOra; F.ore[1] = "zori"; F.ore[2] = t / 60; } else { dinOra = null; orar(s, F.ore); }
      F.y = J.yv + (J.y - J.yv) * a + dinY * (1 - trepte(0, cat, t)); F.x = BARZA.x + dinX * (1 - trepte(0, cat * 1.7, t)); const vy = J.vyv + (J.vy - J.vyv) * (J.vy < J.vyv ? 1 : a); aripile(dt); inclina(clamp(0.06 * vy, -0.5, 1.2), dt); stalpii(J, hazardul); return F;
    },
    /** Pentru probe: o clipă anume, fără să se fi jucat până la ea. */
    asaza(st) { Object.assign(F, { deodata: true, ore: st.ore || orar(st.scor || 0), mers: st.mers, fund: st.mers, x: st.xb ?? 80, y: st.y, unghi: st.unghi || 0, gat: 0, picioare: 0, ruliu: 0, cuPene: !!st.pene, n: 0 }); if (st.jos) jos(); else if (st.cade) { F.N.fill(0); F.N[8] = 1; } else bataia(F.N, st.faza ?? 1); for (const [x, v, i] of st.stalpi || []) pune(x, v, i, 1); if (st.pene) F.pene.forEach((q, i) => { q.x = F.x + P_LOC[i][0] * 50; q.y = (st.y_lovit ?? st.y) - P_LOC[i][1] * 50; q.rx = q.ry = q.rz = 0; }); return F; },
  };
  return O;
}
/** Unde se rup penele, față de barză (la dreapta, în sus), în metri. */
const P_LOC = [[0.17, 0.266], [-0.637, 0.215], [0.167, -0.278], [-0.055, 0.666], [-0.76, -0.269], [0.689, 0.074], [-0.803, 0.665], [-0.139, -0.696], [0.555, 0.779], [-1.31, 0.019], [0.83, -0.468], [-0.413, 1.151], [-0.87, -0.827], [1.219, 0.445]];
