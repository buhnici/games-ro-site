// ==== ȘAH — piesele ca obiecte: cine e fiecare, unde stă și cum se mișcă (v1, 24.12.2026) ====
// Fără three.js și fără DOM: aceleași numere le desenează scena 3D și varianta plană. Regulile spun doar ce s-a mutat; aici fiecare piesă rămâne
// ea însăși toată partida (turnul ciobit e mereu turnul de pe a1) și ajunge cu greutate la locul ei.
import { CASETA, MASA, PIESE, dinPagina, loc, locuriLuate, locSemn, pePagina, zar } from "./chess-cadru.js?v=1";

const RAD = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lin = (a, b, t) => a + (b - a) * t, neted = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const RANG = "RNBQKBNR", ROT = { k: -90, q: 0, r: 0, b: -90, p: 0 };
/** Duratele, în secunde. O mutare, cu tot cu captură sau rocadă, stă sub 0,45 s și nu oprește atingerea următoare; transformarea și matul au o coadă în plus. */
export const TIMP = { scurt: 0.27, lung: 0.4, luat: 0.42, regina: 0.78, rege: 0.85, semn: 0.13, ales: 0.11, lemn: 0.22 };
const SUS_REGINA = 0.086;                                      // dama adusă din afară trece peste cel mai înalt vârf (regele are 7,9 cm)
/** Unghiul la care se sprijină o piesă culcată pe masă, în radiani (Blender îl scoate din plasa fină; `date.json` îl aduce exact). */
export const CULCAT = { k: 0.077, q: 0.082, b: 0.12, n: 0.11, r: 0.06, p: 0.13 };

/* ─── Cine sunt piesele ─── */
/** Piesa de pornire: `id` = caseta de la început; `forma` = plasa ei (R1 e turnul cu un crenel ciobit, B1 nebunul cu bobocul ros). */
const piesa = (id, fel, alb, caseta) => ({ id, fel, alb, caseta, forma: id === 56 ? "R1" : id === 2 ? "B1" : fel.toUpperCase(), luata: false });
export function pieseleDeInceput() {
  const r = []; for (let i = 0; i < 8; i++) { const f = RANG[i].toLowerCase(); r.push(piesa(i, f, false, i), piesa(8 + i, "p", false, 8 + i), piesa(48 + i, "p", true, 48 + i), piesa(56 + i, f, true, 56 + i)); }
  return { toate: new Map(r.map((p) => [p.id, p])), luate: { alb: [], negru: [] }, noi: 0 };
}
/** Din literele unei table (doar la probe, când nu există mutările de dinainte). `luate` în ordinea valorii. */
export function pieseDinTabla(tabla) {
  const S = { toate: new Map(), luate: { alb: [], negru: [] }, noi: 0 }; tabla.forEach((l, c) => { if (l) { const alb = l === l.toUpperCase(), q = piesa(c, l.toLowerCase(), alb, c); q.forma = l === "R" && c === 56 ? "R1" : l === "b" && c === 38 ? "B1" : l.toUpperCase(); S.toate.set(c, q); } });
  for (const alb of [true, false]) { const lipsa = [..."qrrbbnnpppppppp"]; for (const q of S.toate.values()) if (q.alb === alb && q.fel !== "k") { const i = lipsa.indexOf(q.fel); if (i >= 0) lipsa.splice(i, 1); } lipsa.forEach((f, i) => { const id = (alb ? 200 : 300) + i, q = piesa(id, f, alb, null); q.luata = true; S.toate.set(id, q); S.luate[alb ? "alb" : "negru"].push(id); }); }
  return S;
}
const pe = (S, c) => { for (const q of S.toate.values()) if (q.caseta === c) return q; return null; };
/** Aplică o mutare a regulilor (obiectul întors de `executa`) și spune ce s-a întâmplat cu fiecare piesă. */
export function aplica(S, m) {
  const q = pe(S, m.deLa), r = { muta: q.id, deLa: m.deLa, la: m.la, cal: q.fel === "n", luata: null, turn: null, regina: null, pion: null };
  if (m.captura) { const v = pe(S, m.captura.caseta); v.caseta = null; v.luata = true; S.luate[v.alb ? "alb" : "negru"].push(v.id); r.luata = v.id; }
  q.caseta = m.la;
  if (m.rocada) { const t = pe(S, m.rocada.deLa); t.caseta = m.rocada.la; r.turn = t.id; }
  if (m.transformare) {                                      // pionul iese de pe tablă, iar în locul lui vine regina: cea luată mai devreme, dacă există, altfel una din cutie
    const L = S.luate[q.alb ? "alb" : "negru"], i = L.findIndex((id) => S.toate.get(id).fel === "q"); let n;
    if (i >= 0) { n = S.toate.get(L[i]); L[i] = q.id; } else { n = piesa(100 + S.noi++, "q", q.alb, null); S.toate.set(n.id, n); L.push(q.id); }
    q.caseta = null; q.luata = true; n.caseta = m.la; n.luata = false; r.regina = n.id; r.pion = q.id;
  }
  return r;
}
export function dinMutari(mutari) { const S = pieseleDeInceput(); for (const m of mutari) aplica(S, m); return S; }

/* ─── Cum stau ─── */
/** Fiecare piesă are nuanța ei; de fiecare dată când e pusă jos, stă puțin altfel. */
export const nuanta = (id) => ({ ton: 0.91 + 0.17 * zar(id * 3 + 1), sat: 0.94 + 0.13 * zar(id * 5 + 2) });
function asezata(q, c) {
  const [x, y] = loc(c), h = (k) => zar(q.id * 97 + c * 13 + k) * 2 - 1, rot = q.forma === "R1" ? 0 : q.fel === "n" ? (q.alb ? 166 : -14) + h(3) * 9 : ROT[q.fel] + h(3) * 9 + ("pq".includes(q.fel) ? zar(q.id * 7) * 360 : 0);
  return { x: x + h(1) * 0.0021, y: y + h(2) * 0.0021, z: 0, rot, jos: 0, dir: 0 };
}
/** Locul de odihnă al fiecărei piese pentru decupajul dat: Map id → { x, y, z, rot, jos (0 = în picioare, 1 = culcată), dir }. */
export function locuri(S, dec) {
  const r = new Map(); for (const q of S.toate.values()) if (q.caseta !== null) r.set(q.id, asezata(q, q.caseta));
  for (const cul of ["alb", "negru"]) { const L = S.luate[cul]; locuriLuate(dec, L.map((id) => S.toate.get(id).fel), cul === "alb").forEach((l, i) => { const q = S.toate.get(L[i]), h = zar(q.id * 41) * 2 - 1; r.set(q.id, { x: l.x, y: l.y, z: l.z, rot: q.fel === "n" ? (dec.luate === "dreapta" ? (q.alb ? 150 : -20) : q.alb ? 178 : -4) + h * 11 : ROT[q.fel] + zar(q.id * 7) * 360, jos: l.jos === null ? 0 : 1, dir: l.jos ?? r.get(q.id)?.dir ?? 0 }); }); }
  return r;
}
/** Matricea unei poziții: rândurile (3 × 4) care duc piesa din locul ei în lume. `u` = cât e înclinată (radiani). */
export function matricea(p, fel, afara) {
  const R = PIESE[fel].r, th = p.jos * (Math.PI / 2 + (p.culcat ?? CULCAT[fel])) + (p.leagan || 0), a = p.dir * RAD, b = (p.rot - p.dir) * RAD, ct = Math.cos(th), st = Math.sin(th), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  // Rz(dir) · Ry(th) · Rz(rot − dir): cât stă în picioare, `dir` nu contează
  const m00 = ca * ct * cb - sa * sb, m01 = -ca * ct * sb - sa * cb, m02 = ca * st, m10 = sa * ct * cb + ca * sb, m11 = -sa * ct * sb + ca * cb, m12 = sa * st, m20 = -st * cb, m21 = st * sb, m22 = ct;
  afara[0] = m00; afara[1] = m01; afara[2] = m02; afara[3] = p.x; afara[4] = m10; afara[5] = m11; afara[6] = m12; afara[7] = p.y; afara[8] = m20; afara[9] = m21; afara[10] = m22; afara[11] = p.z + R * Math.abs(st) * 0.985; return afara;
}

/* ─── Mișcarea ─── */
/** De unde intră dama nouă: pe deasupra pieselor, de dincolo de marginea cea mai apropiată a decupajului, ca să nu apară din senin; nu din partea în care pleacă pionul (`pion`). */
function dinAfara(d, x, y, z, pion) {
  const [X, Y, k] = pePagina(d, x, y, z), [px, py] = pePagina(d, pion.x, pion.y, z), m = PIESE.q.r * k * 1.4, inalta = Y - pePagina(d, x, y, z + PIESE.q.h)[1]; let bun = null;
  for (const [a, b] of [[-m, Y], [d.L + m, Y], [X, -m], [X, d.H + inalta + m]]) { const l = Math.hypot(a - X, b - Y), n = l * (1 + 0.9 * Math.max(0, ((a - X) * (px - X) + (b - Y) * (py - Y)) / (l * Math.hypot(px - X, py - Y) || 1))); if (!bun || n < bun[0]) bun = [n, a, b]; } return dinPagina(d, bun[1], bun[2], z);
}
/** Unde cade regele învins: spre partea unde are loc; dacă e înghesuit din toate părțile, se sprijină de vecin. */
function caderea(q, altii) {
  const [x, y] = loc(q.caseta), R = PIESE.k.r; let bun = null;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), bx = x - dx * 0.014, by = y - dy * 0.014; let rau = 0;
    for (const o of altii) { const [ox, oy] = loc(o.caseta), t = clamp((ox - bx) * dx + (oy - by) * dy, 0, 0.079), d = Math.hypot(ox - bx - dx * t, oy - by - dy * t) - PIESE[o.fel].r - lin(R, 0.0105, t / 0.079); if (d < 0) rau -= d * 400; }
    const vx = bx + dx * 0.079, vy = by + dy * 0.079; if (Math.max(Math.abs(vx), Math.abs(vy)) > 0.215) rau += 1.2 + (vy < -0.215 ? 0.6 : 0); rau += 0.25 * Math.abs(dy) + (dx < 0 ? 0.05 : 0); if (!bun || rau < bun.rau) bun = { rau, a: i * 15, bx, by };
  }
  return bun.rau > 4 ? { x, y, dir: bun.a, jos: 0.17 } : { x: bun.bx, y: bun.by, dir: bun.a, jos: 1 };
}

export function creeazaMiscare({ redus = false, laSunet = () => {} } = {}) {
  let S = pieseleDeInceput(), dec = null, ales = null, tarata = null, sunete = [], cazut = null, asezat = 0; const P = new Map(), semne = new Map(), lemn = new Map(); let ceas = 0, schimbat = true;      // asezat = când ajunge jos piesa ultimei mutări: abia atunci se vede șahul; schimbat = ceva s-a pus sau s-a luat dintr-odată, fără mișcare: imaginea și umbrele trebuie refăcute o dată
  const stare = (id) => { let p = P.get(id); if (!p) P.set(id, (p = { id, x: 0, y: 0, z: 0.2, rot: 0, jos: 0, dir: 0, leagan: 0, drum: null, vazuta: true })); return p; };
  const pune = (p, l) => { p.x = l.x; p.y = l.y; p.z = l.z; p.rot = l.rot; p.jos = l.jos; p.dir = l.dir; p.leagan = 0; p.drum = null; p.vazuta = true; };
  /** Drum nou, din locul unde e piesa acum (chiar dacă încă se mișca) până la `la`. */
  function drum(p, la, { T, sus = 0.012, intarziere = 0, fel = "muta" }) {
    if (redus) { pune(p, la); return; }
    let dr = (la.rot - p.rot) % 360; if (dr > 180) dr -= 360; if (dr < -180) dr += 360; if (Math.abs(dr) > 60 && fel !== "luat") dr = 0;      // la mutare piesa nu se învârte: se așază cum a fost, cu câteva grade diferență
    p.drum = { t: -intarziere, T, sus, fel, de: { x: p.x, y: p.y, z: p.z, rot: p.rot, jos: p.jos, dir: p.jos > 0.5 ? p.dir : la.dir }, la: { ...la, rot: p.rot + dr } }; p.vazuta = true;
  }
  /** Cât trebuie să sară piesa ca să treacă peste ce e în drum. */
  function piedica(x0, y0, x1, y1, faraId, raza) { let h = 0; const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1; for (const o of S.toate.values()) { if (faraId.includes(o.id) || (o.caseta === null && !o.luata)) continue; const p = P.get(o.id); if (!p) continue; const t = ((p.x - x0) * dx + (p.y - y0) * dy) / l2; if (t < 0.04 || t > 0.96) continue; if (Math.hypot(p.x - x0 - dx * t, p.y - y0 - dy * t) < raza + PIESE[o.fel].r * 0.8) h = Math.max(h, (p.jos > 0.5 ? 0.036 : PIESE[o.fel].h) + p.z); } return h; }
  const canta = (la, ce) => { if (redus) laSunet(ce); else sunete.push({ t: ceas + la, ce }); };

  /** Un cadru dintr-un drum: ridicare, trecere, așezare cu greutate. */
  function merge(p, dt) {
    const d = p.drum; d.t += dt; if (d.t < 0) return; const t = clamp(d.t / d.T, 0, 1), a = d.de, b = d.la;
    if (d.fel === "cade") {                                   // regele: întâi se clatină, apoi cade din ce în ce mai repede și mai tresare o dată pe tablă
      const u = clamp((t - 0.16) / 0.6, 0, 1), j = u < 1 ? Math.pow(u, 2.3) : 1 - 0.035 * Math.abs(Math.sin(((t - 0.76) / 0.24) * Math.PI * 2)) * (1 - (t - 0.76) / 0.24); const q = neted(t / 0.7);
      p.jos = lin(a.jos, b.jos, t >= 1 ? 1 : j); p.dir = b.dir; p.x = lin(a.x, b.x, q); p.y = lin(a.y, b.y, q); p.z = lin(a.z, b.z, q); p.rot = b.rot; p.leagan = t < 0.16 ? -0.03 * Math.sin((t / 0.16) * Math.PI) : 0;
    } else {
      if (d.fel === "aduce") {                                // dama nouă: vine pe deasupra pieselor, încetinește deasupra casetei și se lasă pe ea
        const u = clamp(t / 0.74, 0, 1), e = 1 - Math.pow(1 - u, 2.2), v = Math.hypot(b.x - a.x, b.y - a.y); p.x = lin(a.x, b.x, e); p.y = lin(a.y, b.y, e); p.z = lin(a.z, b.z, Math.pow(clamp((t - 0.5) / 0.5, 0, 1), 1.7)); p.rot = b.rot; p.jos = 0;
        p.leagan = -0.13 * Math.sin(Math.PI * u) * Math.min(1, v / 0.1); p.dir = Math.atan2(b.y - a.y, b.x - a.x) / RAD; if (d.t >= d.T) Object.assign(p, { ...d.la, leagan: 0, drum: null }); return;
      }
      const e = neted(clamp((t - 0.1) / 0.72, 0, 1)), jos = Math.max(0, (t - 0.78) / 0.22);       // drumul se încheie înainte de așezare: piesa ajunge deasupra casetei și abia apoi coboară
      p.x = lin(a.x, b.x, e); p.y = lin(a.y, b.y, e); const urca = Math.sin(Math.PI * 0.5 * clamp(t / 0.34, 0, 1)), coboara = 1 - Math.pow(clamp((t - 0.52) / 0.48, 0, 1), 1.75);
      p.z = lin(a.z, b.z, e) + d.sus * Math.min(urca, coboara);
      p.rot = lin(a.rot, b.rot, e); p.jos = lin(a.jos, b.jos, neted((t - (b.jos > a.jos ? 0.45 : 0.05)) / 0.5)); p.dir = b.jos > 0 || a.jos > 0 ? (b.jos > 0 ? b.dir : a.dir) : b.dir;
      const v = Math.hypot(b.x - a.x, b.y - a.y); p.leagan = p.jos > 0.01 || v < 0.01 ? 0 : 0.10 * Math.sin(Math.PI * clamp((t - 0.05) / 0.8, 0, 1)) * Math.cos(Math.PI * t) * Math.min(1, v / 0.1) * (1 - jos); if (p.leagan) p.dir = (Math.atan2(b.y - a.y, b.x - a.x) / RAD);
    }
    if (d.t >= d.T) { const { x, y, z, rot, jos, dir } = d.la; Object.assign(p, { x, y, z, rot, jos, dir, leagan: 0, drum: null }); }
  }

  const M = {
    P, semne, lemn, get stare() { return S; }, get lucreaza() { return !!sunete.length || [...P.values()].some((p) => p.drum); }, get cazut() { return cazut; }, sunete: () => sunete.length,
    /** Cât mai are până se așază piesa ultimei mutări, în secunde: cât timp nu e 0, șahul nu se vede și nu se scrie. */
    get asteapta() { return Math.max(0, asezat - ceas); },
    /** Un sunet pus la rând peste `la` secunde de joc: stă pe loc în pauză și dispare la partidă nouă sau la „Înapoi”. */
    programeaza(la, ce) { sunete.push({ t: ceas + la, ce }); },
    /** Pune toate piesele la locul lor, fără mișcare. */
    aseaza(stareNoua, decupaj) { schimbat = true; S = stareNoua; dec = decupaj; ales = tarata = null; cazut = null; sunete = []; asezat = 0; P.clear(); for (const [id, l] of locuri(S, dec)) pune(stare(id), l); M.ultima(null); },
    /** Alt ecran: piesele luate se mută la locurile lui. */
    incadreaza(decupaj) { schimbat = true; const alt = dec && (dec.luate !== decupaj.luate || dec.coloane !== decupaj.coloane); dec = decupaj; if (!alt) return; for (const [id, l] of locuri(S, dec)) { const p = stare(id); if (S.toate.get(id).luata || p.drum) pune(p, l); } if (cazut) pune(stare(cazut.id), cazut.l); },
    /** O mutare făcută: `r` vine din `aplica`, iar `S` e deja în poziția nouă. */
    muta(stareNoua, r, { dusa = false } = {}) {
      S = stareNoua; const L = locuri(S, dec), q = S.toate.get(r.muta), p = stare(r.muta), tinta = r.pion !== null ? { ...asezata(q, r.la) } : L.get(r.muta), dist = Math.hypot(tinta.x - p.x, tinta.y - p.y); ales = tarata = null;
      const peste = r.cal || dusa ? piedica(p.x, p.y, tinta.x, tinta.y, [r.muta, r.luata, r.turn].filter((x) => x !== null), 0.018) : 0, T = dusa ? 0.12 : clamp(lin(TIMP.scurt, TIMP.lung, dist / 0.36) + (peste ? 0.03 : 0), TIMP.scurt, TIMP.lung), sus = dusa ? 0.004 : Math.max(r.luata !== null ? 0.02 : 0.013, peste ? peste + 0.008 : r.cal ? 0.03 : 0);
      drum(p, tinta, { T, sus }); asezat = redus ? 0 : ceas + (r.regina !== null ? TIMP.regina : r.turn !== null ? 0.43 : T); canta(T * 0.97, { fel: "pune", greu: PIESE[q.fel].h / 0.079, x: tinta.x });
      if (r.luata !== null) { const v = stare(r.luata), l = L.get(r.luata); drum(v, l, { T: TIMP.luat, sus: 0.075, fel: "luat" }); canta(TIMP.luat * 0.985, { fel: "luat", greu: PIESE[S.toate.get(r.luata).fel].h / 0.079, x: l.x }); }
      if (r.turn !== null) { const t = stare(r.turn), l = L.get(r.turn); drum(t, l, { T: 0.33, sus: PIESE.k.h + 0.012, intarziere: 0.1 }); canta(0.425, { fel: "pune", greu: 0.7, x: l.x }); }
      if (r.regina !== null) {                                  // transformarea: pionul ajunge, e luat de pe tablă, iar regina vine în locul lui (cea luată mai devreme, de pe masă; altfel, din afara cadrului) și lemnul răsună
        const n = stare(r.regina), l = L.get(r.regina), deLaMasa = n.vazuta && P.has(r.regina) && Math.abs(n.z - MASA) < 0.02; if (redus) { pune(n, l); pune(p, L.get(r.pion)); }
        else { const pion = { ...tinta }; p.dupa = { la: T + 0.02, face: () => { Object.assign(p, pion); drum(p, locuri(S, dec).get(r.pion) || L.get(r.pion), { T: 0.4, sus: 0.07, fel: "luat" }); } }; if (deLaMasa) drum(n, l, { T: TIMP.regina - 0.22, sus: 0.12, intarziere: 0.22, fel: "luat" }); else { const [x, y] = dinAfara(dec, l.x, l.y, SUS_REGINA, L.get(r.pion)), de = { ...l, x, y, z: SUS_REGINA }, tarziu = T * 0.5; pune(n, de); n.drum = { t: -tarziu, T: TIMP.regina - tarziu, sus: 0, fel: "aduce", de, la: l }; } }
        canta(T + 0.4, { fel: "luat", greu: 0.5, x: 0.3 }); canta(TIMP.regina * 0.99, { fel: "regina", greu: 1, x: l.x });
      }
      for (const [id, l] of L) { const o = stare(id); if (id === r.muta || id === r.luata || id === r.turn || id === r.regina || id === r.pion || o.dupa) continue; const spre = o.drum ? o.drum.la : o;      // și cea aflată încă pe drum: dacă între timp i s-a schimbat locul, pleacă de unde e spre cel nou
        if (Math.hypot(spre.x - l.x, spre.y - l.y) > 0.0004 || Math.abs(spre.jos - l.jos) > 0.01) drum(o, l, { T: 0.3, sus: o.jos !== l.jos ? 0.02 : 0.001, intarziere: 0.06, fel: "luat" }); }
      M.ultima([r.deLa, r.la]);
    },
    /** Înapoi: fiecare piesă se întoarce la locul ei din poziția `stareNoua`. */
    inapoi(stareNoua, ultima) { cazut = null; sunete = []; asezat = 0; for (const p of P.values()) p.dupa = null; S = stareNoua; ales = tarata = null; const L = locuri(S, dec); for (const id of [...P.keys()]) if (!L.has(id)) P.delete(id); for (const [id, l] of L) { const p = stare(id); if (Math.hypot(p.x - l.x, p.y - l.y) < 0.0004 && Math.abs(p.jos - l.jos) < 0.01 && Math.abs(p.z - l.z) < 0.0004 && !p.drum) continue; const d = Math.hypot(p.x - l.x, p.y - l.y); p.dupa = null; drum(p, l, { T: clamp(0.24 + d * 0.5, 0.24, 0.4), sus: Math.abs(p.z - l.z) > 0.01 ? 0.075 : 0.022, fel: "luat" }); } canta(0.36, { fel: "pune", greu: 0.7, x: 0 }); M.ultima(ultima); },
    /** Regele învins se culcă. `la` = după câte secunde (mutarea care dă mat trebuie să ajungă întâi). */
    cade(idRege, la = 0.5) { schimbat = true; const q = S.toate.get(idRege), p = stare(idRege), l = caderea(q, [...S.toate.values()].filter((o) => o.caseta !== null && o.id !== idRege)); cazut = { id: idRege, l: { x: l.x, y: l.y, z: 0, rot: p.rot, jos: l.jos, dir: l.dir } }; if (redus) { pune(p, cazut.l); laSunet({ fel: "cade", greu: 1, x: l.x }); return; } p.drum = { t: -la, T: TIMP.rege, sus: 0, fel: "cade", de: { x: p.x, y: p.y, z: p.z, rot: p.rot, jos: 0, dir: l.dir }, la: cazut.l }; canta(la + TIMP.rege * 0.76, { fel: "cade", greu: 1, x: l.x }); },
    /** Piesa aleasă stă ridicată puțin; `id` null = nimic ales. */
    alege(id) { if (ales === id) return; ales = id; if (id !== null) canta(0, { fel: "ridica", greu: PIESE[S.toate.get(id).fel].h / 0.079, x: P.get(id).x }); else if (!redus) canta(0.05, { fel: "lasa", greu: 0.5, x: 0 }); }, get ales() { return ales; },
    /** Piesa dusă cu degetul sau cu mouse-ul: talpa ei e deasupra punctului (x, y), la înălțimea `sus`. null = i s-a dat drumul. */
    duce(id, x, y, sus = 0.024) { const v = tarata; tarata = id === null ? null : { id, x, y, sus }; if (id === null) { const q = v && S.toate.get(v.id); if (q && q.caseta !== null) drum(stare(v.id), asezata(q, q.caseta), { T: 0.2, sus: 0.004 }); } else { const p = stare(id); if (p.drum) Object.assign(p, p.drum.la, { drum: null }); } }, get tarata() { return tarata; },
    /** Casetele ultimei mutări: lemnul lor se încălzește. */
    ultima(casete) { schimbat = true; for (const [c, k] of lemn) lemn.set(c, { ...k, la: 0 }); for (const c of casete || []) lemn.set(c, { k: redus ? 1 : lemn.get(c)?.k || 0, la: 1 }); if (redus || !casete) for (const [c, k] of lemn) if (k.la) k.k = 1; else lemn.delete(c); },
    /** Semnele de pe tablă: { ales, liber: [casete], captura: [casete], sah: casetă|null, cursor: casetă|null }. */
    arata({ liber = [], captura = [], sah = null, cursor = null } = {}) {
      schimbat = true;
      const vrea = new Map(), stau = [...S.toate.values()].filter((q) => q.caseta !== null); for (const c of liber) vrea.set(`cui${c}`, { fel: "cui", c, la: locSemn(dec, stau, c) }); for (const c of captura) vrea.set(`inel${c}`, { fel: "inel", c, la: loc(c) }); if (sah !== null) vrea.set(`postav${sah}`, { fel: "postav", c: sah, la: loc(sah) }); if (cursor !== null) vrea.set("cursor", { fel: "cursor", c: cursor, la: loc(cursor) });
      for (const [k, s] of semne) if (!vrea.has(k)) s.tinta = 0; for (const [k, v] of vrea) { const s = semne.get(k); if (s) Object.assign(s, { tinta: 1, c: v.c, x: v.la[0], y: v.la[1] }); else semne.set(k, { fel: v.fel, c: v.c, x: v.la[0], y: v.la[1], k: redus ? 1 : 0, tinta: 1, dela: v.fel === "postav" ? asezat : 0 }); } if (redus) for (const [k, s] of semne) if (!s.tinta) semne.delete(k);
    },
    /** Înaintează cu dt secunde; adevărat cât timp ceva se mișcă. */
    pas(dt) {
      let viu = schimbat; schimbat = false; ceas += dt; const e = 1 - Math.exp(-dt / (TIMP.ales * 0.35));
      for (const p of P.values()) {
        if (p.dupa) { viu = true; if ((p.dupa.la -= dt) <= 0) { const g = p.dupa.face; p.dupa = null; g(); } }
        if (p.drum) { viu = true; merge(p, dt); }
        else {
          const q = S.toate.get(p.id); if (!q) continue; const tr = tarata?.id === p.id; if (q.caseta === null && !tr) continue; if (cazut?.id === p.id) continue;
          const sah = semne.get(`postav${q.caseta}`)?.k > 0.5 ? 0.0009 : 0, z = tr ? tarata.sus : ales === p.id ? 0.009 : sah, l = tr ? tarata : null;
          if (Math.abs(p.z - z) > 1e-5) { p.z = redus ? z : Math.abs(p.z - z) < 4e-5 ? z : p.z + (z - p.z) * e; viu = true; }
          if (l) { const kx = redus ? 1 : 1 - Math.exp(-dt / 0.028), dx = l.x - p.x, dy = l.y - p.y; if (Math.hypot(dx, dy) > 1e-5) { p.x += dx * kx; p.y += dy * kx; viu = true; } const u = redus ? 0 : clamp(Math.hypot(dx, dy) * 6, 0, 0.16); p.leagan += (u - p.leagan) * 0.3; if (u > 0.01) p.dir = Math.atan2(dy, dx) / RAD; if (p.leagan < 0.002) p.leagan = 0; else viu = true; } else if (p.leagan) { p.leagan = p.leagan < 0.002 ? 0 : p.leagan * 0.7; viu = true; }
        }
      }
      for (const [k, s] of semne) { if (s.k === s.tinta) { if (!s.tinta) semne.delete(k); continue; } viu = true; if (s.tinta && s.dela > ceas) continue; s.k = clamp(s.k + (Math.sign(s.tinta - s.k) * dt) / TIMP.semn, 0, 1); if (!s.k && !s.tinta) semne.delete(k); }
      for (const [c, s] of lemn) { if (s.k === s.la) { if (!s.la) lemn.delete(c); continue; } viu = true; s.k = clamp(s.k + (Math.sign(s.la - s.k) * dt) / TIMP.lemn, 0, 1); }
      while (sunete.length && sunete.some((s) => s.t <= ceas)) { const i = sunete.findIndex((s) => s.t <= ceas); laSunet(sunete.splice(i, 1)[0].ce); }
      return viu || !!sunete.length;
    },
    /** Sare la capătul tuturor mișcărilor (la pauză lungă sau la probe). */
    gata() { for (let i = 0; i < 40; i++) M.pas(0.05); },
  };
  return M;
}
export { asezata };
