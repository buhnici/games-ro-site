// ==== Șah — mintea calculatorului (v1, 24.12.2026) ====
// Căutarea și evaluarea, fără DOM: rulează la fel în Worker, pe firul paginii și în Node. Tot ce e aici e scris pentru games.ro.
//
// Cum gândește: alpha-beta cu adâncire iterativă; la capătul fiecărei linii se joacă toate capturile până se liniștește poziția.
// Bugetul e în noduri (poziții privite), deci puterea e aceeași pe orice dispozitiv; ceasul e doar un plafon. Aceeași poziție, același
// nivel și aceeași sămânță dau aceeași mutare. Căutarea ține stiva în tablouri, nu în apeluri de funcții, ca să se poată opri după
// câte noduri vrei și relua de unde a rămas: așa gândește și pe firul principal fără să înghețe pagina.
// Modulul ține o singură gândire odată; `porneste` o înlocuiește pe cea dinainte.

/**
 * Nivelurile. `adancime` = câte jumătăți de mutare vede înainte (capturile le urmărește oricum până la capăt), `adancimeFinal` = la fel,
 * când au rămas puține piese; `marja` = cu cât poate fi mai slabă, în sutimi de pion, o mutare aleasă în locul celei mai bune;
 * `ponderi` = cât de des ia prima, a doua, a treia; `scapari` = cât de des nu se uită la răspunsul adversarului, iar atunci poate
 * pierde cel mult `scapareMax`; `marjaDeschidere` = cât de larg alege în primele mutări, ca partidele să nu semene între ele;
 * `cautaRemiza` = când stă prost, se salvează repetând poziția. La Ușor nu: un copil care câștigă trebuie lăsat să câștige.
 * Când scapă, greșește în mai multe feluri: `daruri` = cât de des are voie să ia cu o piesă ceva mai ieftin și apărat, `gafe` = cât de des
 * lasă o piesă în bătaie fără să vadă atacatorul; în rest joacă ce arată bine pe tablă.
 */
export const NIVELURI = {
  usor: { adancime: 1, adancimeFinal: 2, noduri: 8000, plafonMs: 1500, marja: 130, ponderi: [40, 33, 27], scapari: 0.7, scapareMax: 520, daruri: 0.25, gafe: 0.45, marjaDeschidere: 60, cautaRemiza: false },
  mediu: { adancime: 2, adancimeFinal: 4, noduri: 60000, plafonMs: 3000, marja: 40, ponderi: [68, 20, 12], scapari: 0.08, scapareMax: 230, daruri: 0.25, gafe: 0, marjaDeschidere: 40, cautaRemiza: true },
  greu: { adancime: 40, adancimeFinal: 40, noduri: 600000, plafonMs: 6000, marja: 0, ponderi: [1], scapari: 0, scapareMax: 0, daruri: 0, gafe: 0, marjaDeschidere: 20, cautaRemiza: true },
};
const DESCHIDERE = 10;                  // până la a câta jumătate de mutare se alege larg

/** Generator de hazard cu sămânță: aceeași sămânță, același șir. */
export function generator(samanta) { let a = samanta | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- tabla ----------
// 16 coloane pe rând, cu margine de jur împrejur: caseta = (rând + 2) * 16 + coloană + 4, rândul 0 fiind rândul 1 al tablei (al albului).
// Piesa = culoarea (8 alb, 16 negru) + felul (1 pion, 2 cal, 3 nebun, 4 turn, 5 regină, 6 rege). Marginea are ambii biți de culoare:
// așa, „piesă de-a mea sau margine” e o singură probă de bit.
const ALB = 8, NEGRU = 16, AMBELE = 24, MARGINE = 31;
const PION = 1, CAL = 2, NEBUN = 3, TURN = 4, REGINA = 5, REGE = 6;
const DUBLU = 1, TRECERE = 2, ROCADA_MICA = 3, ROCADA_MARE = 4, IN_REGINA = 5;      // felul mutării; 5–8 = regină, turn, nebun, cal
const TRANSFORMA = [REGINA, TURN, NEBUN, CAL];
const A1 = 36, E1 = 40, E8 = 152, D2 = 55, D7 = 135;       // colțuri de reper
const SARITURI = new Int8Array([33, 31, 18, 14, -14, -18, -31, -33]), RAZE = new Int8Array([1, -1, 16, -16, 17, 15, -15, -17]);
const tabla = new Uint8Array(192).fill(MARGINE);
const slotPe = new Uint8Array(192);     // pe caseta asta stă piesa cu numărul...
const loc = new Uint8Array(48), piesa = new Uint8Array(48);      // ...și invers. Albul are locurile 8–23, negrul 24–39; regele e primul; loc 0 = luată
const nr = new Uint8Array(32);          // câte piese de fiecare fel
const capat = new Uint8Array(32);       // până unde merg locurile ocupate ale unei culori
const PRIM = new Uint8Array(32); PRIM[ALB] = 8; PRIM[NEGRU] = 24;
const c16 = (c) => (9 - (c >> 3)) * 16 + (c & 7) + 4, c64 = (s) => (9 - (s >> 4)) * 8 + (s & 15) - 4;

// Ce piesă ajunge de la o casetă la alta, după diferența dintre ele (+128): 1 pion alb, 2 pion negru, 4 cal, 8 oblic, 16 drept, 32 rege.
const AJUNGE = new Uint8Array(256), PASUL = new Int8Array(256), DIST = new Uint8Array(256);
const POATE = new Uint8Array(32);
for (const [f, a, n] of [[PION, 1, 2], [CAL, 4, 4], [NEBUN, 8, 8], [TURN, 16, 16], [REGINA, 24, 24], [REGE, 32, 32]]) { POATE[ALB | f] = a; POATE[NEGRU | f] = n; }
for (let r = -7; r <= 7; r++) for (let k = -7; k <= 7; k++) {
  const d = r * 16 + k + 128, ar = Math.abs(r), ak = Math.abs(k), m = Math.max(ar, ak); DIST[d] = m; if (!m) continue;
  if (ar === ak || !ar || !ak) { AJUNGE[d] = (ar === ak ? 8 : 16) | (m === 1 ? 32 : 0); PASUL[d] = Math.sign(r) * 16 + Math.sign(k); }
  if (ar + ak === 3 && m === 2) AJUNGE[d] = 4;
  if (r === 1 && ak === 1) AJUNGE[d] |= 1;
  if (r === -1 && ak === 1) AJUNGE[d] |= 2;
}
const ROC = new Uint8Array(192).fill(15);   // drepturi de rocadă care rămân: 1, 2 = alb mică, mare; 4, 8 = negru
ROC[E1] = 12; ROC[E1 + 3] = 14; ROC[A1] = 13; ROC[E8] = 3; ROC[E8 + 3] = 11; ROC[E8 - 4] = 7;

// ---------- valorile pieselor și ale locurilor ----------
// Două note: în mijlocul jocului (M) și în final (F); poziția le amestecă după câte piese au rămas. Locurile bune ies din câteva
// reguli simple (centru, înaintare, adăpostul regelui), nu dintr-un tabel.
const VAL = new Int32Array(32), VAL_M = [0, 92, 330, 342, 490, 985, 0], VAL_F = [0, 116, 312, 332, 535, 990, 0], FAZA = new Int32Array(32);
const NOTA_M = new Int16Array(8192), NOTA_F = new Int16Array(8192);
const REGE_ACASA = [16, 28, 12, -8, -2, -6, 30, 20];
function locM(f, r, k) {
  const ck = Math.min(k, 7 - k), cr = Math.min(r, 7 - r), a = r - 1;
  if (f === PION) return a * (ck === 3 ? 9 : ck === 2 ? 5 : k > 4 ? -2 : 1) + (a === 0 && ck === 3 ? -14 : 0) + (a === 2 && ck === 3 ? 8 : 0);
  if (f === CAL) return -30 + 9 * ck + 7 * cr + (r >= 3 && r <= 5 ? 8 : 0) - (r === 0 ? 8 : 0);
  if (f === NEBUN) return -8 + 3 * ck + 3 * cr - (r === 0 ? 12 : 0) + (r === k || r + k === 7 ? 5 : 0);
  if (f === TURN) return (ck === 3 ? 6 : ck === 2 ? 3 : 0) + (r === 6 ? 18 : 0);
  if (f === REGINA) return r === 0 ? 0 : -6 + ck + cr;
  return r === 0 ? REGE_ACASA[k] : r === 1 ? -26 : -44 - 12 * (r - 2);
}
function locF(f, r, k) {
  const ck = Math.min(k, 7 - k), cr = Math.min(r, 7 - r);
  if (f === PION) return (r - 1) * 6;
  if (f === CAL) return -24 + 8 * ck + 7 * cr;
  if (f === NEBUN) return -9 + 3 * (ck + cr);
  if (f === TURN) return r === 6 ? 14 : r === 7 ? 6 : 0;
  if (f === REGINA) return -14 + 5 * (ck + cr);
  return -34 + 12 * ck + 11 * cr;
}
const Z1 = new Int32Array(8192), Z2 = new Int32Array(8192), ZR1 = new Int32Array(16), ZR2 = new Int32Array(16), ZT1 = new Int32Array(16), ZT2 = new Int32Array(16);
const zar = generator(20261224), cuvant = () => (zar() * 4294967296) | 0, ZN1 = cuvant(), ZN2 = cuvant();      // amprentele pozițiilor
for (let f = PION; f <= REGE; f++) for (const cul of [ALB, NEGRU]) {
  VAL[cul | f] = f === REGE ? 20000 : VAL_M[f]; FAZA[cul | f] = [0, 0, 1, 1, 2, 4, 0][f];
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    const i = ((cul | f) << 8) | ((r + 2) * 16 + k + 4), al = cul === ALB ? r : 7 - r, s = cul === ALB ? 1 : -1;
    NOTA_M[i] = s * (VAL_M[f] + locM(f, al, k)); NOTA_F[i] = s * (VAL_F[f] + locF(f, al, k)); Z1[i] = cuvant(); Z2[i] = cuvant();
  }
}
for (let i = 0; i < 16; i++) { ZR1[i] = cuvant(); ZR2[i] = cuvant(); ZT1[i] = cuvant(); ZT2[i] = cuvant(); }

// ---------- starea poziției ----------
// S ține numerele mari (amprente și note), restul sunt variabile mici. U e stiva de desfăcut: 13 numere pentru fiecare mutare făcută.
const S = new Int32Array(8), H1 = 0, H2 = 1, K1 = 2, K2 = 3, M = 4, F = 5;
const PAS_U = 13, U = new Int32Array(PAS_U * 400);
let up = 0, rand = ALB, rocade = 0, trecere = 0, ceas = 0, faza = 0;

function pune(p, s, slot) {
  const i = (p << 8) | s; tabla[s] = p; slotPe[s] = slot; loc[slot] = s; piesa[slot] = p; nr[p]++; faza += FAZA[p];
  S[H1] ^= Z1[i]; S[H2] ^= Z2[i]; S[M] += NOTA_M[i]; S[F] += NOTA_F[i];
  if ((p & 7) === PION) { S[K1] ^= Z1[i]; S[K2] ^= Z2[i]; }
}
function incarca(fen) {
  const [asezare, cine, roc = "-", ep = "-", jum = "0"] = fen.split(" ");
  tabla.fill(MARGINE); for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) tabla[(r + 2) * 16 + k + 4] = 0;
  loc.fill(0); piesa.fill(0); nr.fill(0); S.fill(0); up = 0; faza = 0; capat[ALB] = 9; capat[NEGRU] = 25;
  let c = 0;
  for (const s of asezare) {
    if (s === "/") continue;
    if (s >= "1" && s <= "8") { c += +s; continue; }
    const cul = s < "a" ? ALB : NEGRU, f = " PNBRQK".indexOf(s.toUpperCase());
    if (f === REGE) pune(cul | f, c16(c), PRIM[cul]); else if (capat[cul] < PRIM[cul] + 16) pune(cul | f, c16(c), capat[cul]++); else throw new Error("Prea multe piese: " + fen);
    c++;
  }
  rand = cine === "b" ? NEGRU : ALB; if (rand === NEGRU) { S[H1] ^= ZN1; S[H2] ^= ZN2; }
  rocade = (roc.includes("K") ? 1 : 0) | (roc.includes("Q") ? 2 : 0) | (roc.includes("k") ? 4 : 0) | (roc.includes("q") ? 8 : 0); S[H1] ^= ZR1[rocade]; S[H2] ^= ZR2[rocade];
  trecere = ep === "-" ? 0 : c16((8 - ep[1]) * 8 + "abcdefgh".indexOf(ep[0])); if (trecere) { S[H1] ^= ZT1[trecere & 15]; S[H2] ^= ZT2[trecere & 15]; }
  ceas = +jum || 0;
}

/** E caseta s atacată de culoarea dată? */
function atacat(s, cul) {
  const baza = 128 - s;
  for (let i = PRIM[cul], n = capat[cul]; i < n; i++) {
    const l = loc[i]; if (l === 0) continue;
    const a = AJUNGE[l + baza]; if (a === 0) continue;      // diferența e atacator − casetă, deci pionii se citesc invers
    const p = piesa[i], f = p & 7;
    if (f === PION) { if (a & (cul === ALB ? 2 : 1)) return true; continue; }
    if ((a & POATE[p]) === 0) continue;
    if (f === CAL || f === REGE) return true;
    const d = PASUL[l + baza]; let t = s + d; while (tabla[t] === 0) t += d;
    if (t === l) return true;
  }
  return false;
}

/** Poate lua pe s un pion de culoarea dată sau, cu `toate`, orice piesă aflată la cel mult două casete? Pe acestea le vede și un om neatent. */
function atacatDeAproape(s, cul, toate) {
  for (let i = PRIM[cul]; i < capat[cul]; i++) {
    const l = loc[i], d = l - s + 128; if (l === 0 || DIST[d] > 2 || !AJUNGE[d]) continue;
    const f = piesa[i] & 7; if (f === PION ? AJUNGE[d] & (cul === ALB ? 2 : 1) : toate && AJUNGE[d] & POATE[piesa[i]] && (f === CAL || DIST[d] === 1 || tabla[s + PASUL[d]] === 0)) return true;
  }
  return false;
}

/** Are culoarea dată o figură atacată de un pion? */
function subPion(cul) {
  for (let i = PRIM[cul] + 1; i < capat[cul]; i++) if (loc[i] !== 0 && (piesa[i] & 7) !== PION && atacatDeAproape(loc[i], cul ^ AMBELE, false)) return true;
  return false;
}

/** Face o mutare pe loc; `desfa` o întoarce. Nu verifică dacă regele rămâne în șah. */
function fa(m) {
  const de = m & 255, la = (m >> 8) & 255, fel = m >> 16, p = tabla[de], slot = slotPe[de], ei = rand ^ AMBELE, u = up++ * PAS_U;
  U[u] = m; U[u + 1] = 0; U[u + 3] = rocade; U[u + 4] = trecere; U[u + 5] = ceas; U[u + 6] = S[H1]; U[u + 7] = S[H2]; U[u + 8] = S[K1]; U[u + 9] = S[K2]; U[u + 10] = S[M]; U[u + 11] = S[F]; U[u + 12] = faza;
  let h1 = S[H1] ^ ZN1 ^ ZR1[rocade], h2 = S[H2] ^ ZN2 ^ ZR2[rocade];
  if (trecere) { h1 ^= ZT1[trecere & 15]; h2 ^= ZT2[trecere & 15]; trecere = 0; }
  ceas++;
  const sc = fel === TRECERE ? (rand === ALB ? la - 16 : la + 16) : la, q = tabla[sc];
  if (q !== 0) {
    const i = (q << 8) | sc, sq = slotPe[sc]; U[u + 1] = q; U[u + 2] = sq; loc[sq] = 0; tabla[sc] = 0; nr[q]--; faza -= FAZA[q]; ceas = 0;
    h1 ^= Z1[i]; h2 ^= Z2[i]; S[M] -= NOTA_M[i]; S[F] -= NOTA_F[i]; if ((q & 7) === PION) { S[K1] ^= Z1[i]; S[K2] ^= Z2[i]; }
  }
  const a = (p << 8) | de; let nou = p;
  if (fel >= IN_REGINA) { nou = rand | TRANSFORMA[fel - IN_REGINA]; nr[p]--; nr[nou]++; faza += FAZA[nou]; piesa[slot] = nou; }
  const b = (nou << 8) | la;
  tabla[de] = 0; tabla[la] = nou; slotPe[la] = slot; loc[slot] = la;
  h1 ^= Z1[a] ^ Z1[b]; h2 ^= Z2[a] ^ Z2[b]; S[M] += NOTA_M[b] - NOTA_M[a]; S[F] += NOTA_F[b] - NOTA_F[a];
  if ((p & 7) === PION) {
    ceas = 0; S[K1] ^= Z1[a]; S[K2] ^= Z2[a]; if (nou === p) { S[K1] ^= Z1[b]; S[K2] ^= Z2[b]; }
    // dacă pionul care ar lua en passant e legat de rege, dreptul intră degeaba în amprentă; se întâmplă prea rar ca să conteze
    if (fel === DUBLU && (tabla[la - 1] === (ei | PION) || tabla[la + 1] === (ei | PION))) { trecere = (de + la) >> 1; h1 ^= ZT1[trecere & 15]; h2 ^= ZT2[trecere & 15]; }
  } else if (fel === ROCADA_MICA || fel === ROCADA_MARE) {
    const td = fel === ROCADA_MICA ? la + 1 : la - 2, tl = fel === ROCADA_MICA ? la - 1 : la + 1, t = tabla[td], st = slotPe[td], x = (t << 8) | td, y = (t << 8) | tl;
    tabla[td] = 0; tabla[tl] = t; slotPe[tl] = st; loc[st] = tl; h1 ^= Z1[x] ^ Z1[y]; h2 ^= Z2[x] ^ Z2[y]; S[M] += NOTA_M[y] - NOTA_M[x]; S[F] += NOTA_F[y] - NOTA_F[x];
  }
  rocade &= ROC[de] & ROC[la]; S[H1] = h1 ^ ZR1[rocade]; S[H2] = h2 ^ ZR2[rocade]; rand = ei;
}
function desfa() {
  const u = --up * PAS_U, m = U[u], de = m & 255, la = (m >> 8) & 255, fel = m >> 16, q = U[u + 1]; rand ^= AMBELE;
  rocade = U[u + 3]; trecere = U[u + 4]; ceas = U[u + 5]; S[H1] = U[u + 6]; S[H2] = U[u + 7]; S[K1] = U[u + 8]; S[K2] = U[u + 9]; S[M] = U[u + 10]; S[F] = U[u + 11]; faza = U[u + 12];
  if (m === 0) return;                  // mutarea nulă
  const slot = slotPe[la]; let p = tabla[la];
  if (fel >= IN_REGINA) { nr[p]--; p = rand | PION; nr[p]++; piesa[slot] = p; }
  tabla[la] = 0; tabla[de] = p; slotPe[de] = slot; loc[slot] = de;
  if (q !== 0) { const sc = fel === TRECERE ? (rand === ALB ? la - 16 : la + 16) : la, sq = U[u + 2]; tabla[sc] = q; slotPe[sc] = sq; loc[sq] = sc; nr[q]++; }
  if (fel === ROCADA_MICA || fel === ROCADA_MARE) { const td = fel === ROCADA_MICA ? la + 1 : la - 2, tl = fel === ROCADA_MICA ? la - 1 : la + 1, t = tabla[tl], st = slotPe[tl]; tabla[tl] = 0; tabla[td] = t; slotPe[td] = st; loc[st] = td; }
}
/** Se sare rândul: dacă nici așa adversarul nu iese la liman, poziția e destul de bună. */
function faNula() {
  const u = up++ * PAS_U; U[u] = 0; U[u + 1] = 0; U[u + 3] = rocade; U[u + 4] = trecere; U[u + 5] = ceas; U[u + 6] = S[H1]; U[u + 7] = S[H2]; U[u + 8] = S[K1]; U[u + 9] = S[K2]; U[u + 10] = S[M]; U[u + 11] = S[F]; U[u + 12] = faza;
  if (trecere) { S[H1] ^= ZT1[trecere & 15]; S[H2] ^= ZT2[trecere & 15]; trecere = 0; }
  S[H1] ^= ZN1; S[H2] ^= ZN2; ceas = 0; rand ^= AMBELE;
}

// ---------- mutările ----------
const PLY = 96, mutari = new Int32Array(PLY * 256), ordine = new Int32Array(PLY * 256);
/** Scrie mutările de la poziția n încolo și întoarce capătul. `capturi` = doar capturile și transformările. `tot` = și în turn, nebun, cal. */
function genereaza(n, capturi, tot) {
  const noi = rand, ei = rand ^ AMBELE, sus = noi === ALB ? 16 : -16, start = noi === ALB ? 3 : 8, final = noi === ALB ? 9 : 2;
  for (let i = PRIM[noi], sf = capat[noi]; i < sf; i++) {
    const de = loc[i]; if (de === 0) continue;
    const f = piesa[i] & 7;
    if (f === PION) {
      let t = de + sus; const ultim = t >> 4 === final;
      if (tabla[t] === 0) {
        if (ultim) for (let k = 0; k < (tot ? 4 : 1); k++) mutari[n++] = de | (t << 8) | ((IN_REGINA + k) << 16);
        else if (!capturi) { mutari[n++] = de | (t << 8); if (de >> 4 === start && tabla[t + sus] === 0) mutari[n++] = de | ((t + sus) << 8) | (DUBLU << 16); }
      }
      for (let d = -1; d <= 1; d += 2) {
        t = de + sus + d; const q = tabla[t];
        if ((q & AMBELE) === ei) { if (ultim) for (let k = 0; k < (tot ? 4 : 1); k++) mutari[n++] = de | (t << 8) | ((IN_REGINA + k) << 16); else mutari[n++] = de | (t << 8); }
        else if (t === trecere && q === 0) mutari[n++] = de | (t << 8) | (TRECERE << 16);
      }
    } else if (f === CAL || f === REGE) {
      for (let k = 0; k < 8; k++) {
        const t = de + (f === CAL ? SARITURI[k] : RAZE[k]), q = tabla[t];
        if (q === 0) { if (!capturi) mutari[n++] = de | (t << 8); } else if ((q & noi) === 0) mutari[n++] = de | (t << 8);
      }
      if (f === REGE && !capturi && rocade & (noi === ALB ? 3 : 12)) {
        const mica = noi === ALB ? 1 : 4;
        if (rocade & mica && tabla[de + 1] === 0 && tabla[de + 2] === 0 && !atacat(de, ei) && !atacat(de + 1, ei) && !atacat(de + 2, ei)) mutari[n++] = de | ((de + 2) << 8) | (ROCADA_MICA << 16);
        if (rocade & (mica << 1) && tabla[de - 1] === 0 && tabla[de - 2] === 0 && tabla[de - 3] === 0 && !atacat(de, ei) && !atacat(de - 1, ei) && !atacat(de - 2, ei)) mutari[n++] = de | ((de - 2) << 8) | (ROCADA_MARE << 16);
      }
    } else for (let k = f === NEBUN ? 4 : 0, sk = f === TURN ? 4 : 8; k < sk; k++) {
      const d = RAZE[k]; let t = de + d;
      while (tabla[t] === 0) { if (!capturi) mutari[n++] = de | (t << 8); t += d; }
      if ((tabla[t] & noi) === 0) mutari[n++] = de | (t << 8);
    }
  }
  return n;
}
/** După `fa(m)`: și-a lăsat cel care a mutat regele în șah? `eraSah` = era în șah înainte. */
function ilegala(m, eraSah) {
  const eu = rand ^ AMBELE, k = loc[PRIM[eu]];
  if (!eraSah && (m >> 8 & 255) !== k && m >> 16 !== TRECERE && (AJUNGE[(m & 255) - k + 128] & 24) === 0) return false;
  return atacat(k, rand);
}
/** După `fa(m)`: e în șah cel care urmează? */
function daSah(m) {
  const k = loc[PRIM[rand]], la = (m >> 8) & 255, i = la - k + 128, a = AJUNGE[i], p = tabla[la], f = p & 7;
  if (m >> 16 >= TRECERE || AJUNGE[(m & 255) - k + 128] & 24) return atacat(k, rand ^ AMBELE);
  if (f === PION) return (a & (p & ALB ? 2 : 1)) !== 0;
  if ((a & POATE[p]) === 0) return false;
  if (f === CAL || f === REGE) return f === CAL;
  const d = PASUL[i]; let t = k + d; while (tabla[t] === 0) t += d;
  return t === la;
}
/** Ce iese din șirul de capturi pe caseta țintă, dacă fiecare ia mereu cu piesa cea mai ieftină. */
const castig = new Int32Array(40), scoase = new Int32Array(40);
function schimb(m) {
  const de = m & 255, la = (m >> 8) & 255, baza = 128 - la; let cul = rand, n = 0, stau = VAL[tabla[de]], ns = 0;
  castig[0] = m >> 16 === TRECERE ? VAL[ALB | PION] : VAL[tabla[la]]; scoase[ns++] = de; const p0 = tabla[de]; tabla[de] = 0;
  for (;;) {
    cul ^= AMBELE; let bun = 0, val = 99999;
    for (let i = PRIM[cul], sf = capat[cul]; i < sf; i++) {
      const l = loc[i]; if (l === 0 || tabla[l] === 0) continue;
      const p = piesa[i], v = VAL[p]; if (v >= val) continue;
      const a = AJUNGE[l + baza], f = p & 7;
      if (f === PION) { if ((a & (cul === ALB ? 2 : 1)) === 0) continue; }
      else {
        if ((a & POATE[p]) === 0) continue;
        if (f !== CAL && f !== REGE) { const d = PASUL[l + baza]; let t = la + d; while (tabla[t] === 0) t += d; if (t !== l) continue; }
      }
      bun = l; val = v;
    }
    if (bun === 0) break;
    n++; castig[n] = stau - castig[n - 1]; stau = val; scoase[ns++] = bun; tabla[bun] = 0;
    if (Math.max(-castig[n - 1], castig[n]) < 0) break;
  }
  for (let i = 1; i < ns; i++) { const l = scoase[i]; tabla[l] = piesa[slotPe[l]]; }
  tabla[de] = p0;
  while (n > 0) { castig[n - 1] = -Math.max(-castig[n - 1], castig[n]); n--; }
  return castig[0];
}

// ---------- evaluarea ----------
// Structura pionilor se schimbă rar, deci se ține minte: notele, coloanele cu pioni și cel mai avansat pion liber de pe fiecare coloană.
const PT = 1 << 13, pionK = new Int32Array(PT), pionN = new Int32Array(PT * 5);
const RIND_LIBER_M = [0, 3, 6, 13, 25, 42, 60], RIND_LIBER_F = [0, 8, 15, 32, 58, 94, 138];
const josA = new Int8Array(20), susA = new Int8Array(20), josN = new Int8Array(20), susN = new Int8Array(20);      // rândul minim și maxim al pionilor de pe fiecare coloană, albi și negri
function pionii() {
  const i = (S[K1] & (PT - 1)) * 5, cheie = S[K2] | 1; if (pionK[i / 5] === cheie) return i;
  let m = 0, f = 0, coloaneA = 0, coloaneN = 0, liberiA = 0, liberiN = 0;
  josA.fill(9); susA.fill(-1); josN.fill(9); susN.fill(-1);
  for (let s = 8; s < capat[ALB]; s++) if (loc[s] && piesa[s] === (ALB | PION)) { const k = loc[s] & 15, r = (loc[s] >> 4) - 2; if (r < josA[k]) josA[k] = r; if (r > susA[k]) susA[k] = r; coloaneA |= 1 << (k - 4); }
  for (let s = 24; s < capat[NEGRU]; s++) if (loc[s] && piesa[s] === (NEGRU | PION)) { const k = loc[s] & 15, r = (loc[s] >> 4) - 2; if (r < josN[k]) josN[k] = r; if (r > susN[k]) susN[k] = r; coloaneN |= 1 << (k - 4); }
  for (let cul = ALB; cul <= NEGRU; cul += 8) {
    const eu = cul | PION, alb = cul === ALB, semn = alb ? 1 : -1, in_ = alb ? 16 : -16;
    for (let s = PRIM[cul]; s < capat[cul]; s++) {
      if (loc[s] === 0 || piesa[s] !== eu) continue;
      const l = loc[s], k = l & 15, r = (l >> 4) - 2, a = alb ? r : 7 - r; let pm = 0, pf = 0;
      const vecini = alb ? (susA[k - 1] >= 0 || susA[k + 1] >= 0) : (susN[k - 1] >= 0 || susN[k + 1] >= 0);
      const aparat = tabla[l - in_ - 1] === eu || tabla[l - in_ + 1] === eu, alaturi = tabla[l - 1] === eu || tabla[l + 1] === eu;
      const inFata = alb ? susA[k] > r : josN[k] < r;             // alt pion de-al meu mai în față, pe aceeași coloană
      if (inFata) { pm -= 9; pf -= 18; }
      if (!vecini) { pm -= 12; pf -= 13; }
      else if (!aparat && !alaturi && (alb ? josA[k - 1] > r && josA[k + 1] > r : susN[k - 1] < r && susN[k + 1] < r)) { pm -= 7; pf -= 8; }      // rămas în urmă
      if (aparat) { pm += 4 + a; pf += 4 + a; } else if (alaturi) { pm += 3; pf += 3; }
      const liber = !inFata && (alb ? susN[k] < r && susN[k - 1] <= r && susN[k + 1] <= r : josA[k] > r && josA[k - 1] >= r && josA[k + 1] >= r);
      if (liber) { pm += RIND_LIBER_M[a]; pf += RIND_LIBER_F[a] + (aparat ? 4 * a : 0); if (alb) liberiA |= a << (3 * (k - 4)); else liberiN |= a << (3 * (k - 4)); }
      m += semn * pm; f += semn * pf;
    }
  }
  pionK[i / 5] = cheie; pionN[i] = m; pionN[i + 1] = f; pionN[i + 2] = coloaneA | (coloaneN << 8); pionN[i + 3] = liberiA; pionN[i + 4] = liberiN; return i;
}
const MOB_M = [0, 0, 4, 4, 2, 1], MOB_F = [0, 0, 4, 5, 4, 2], MOB_0 = [0, 0, 4, 6, 6, 12], ATAC = [0, 0, 2, 2, 3, 5];
let em = 0, ef = 0;                     // notele strânse de o evaluare
/** Mobilitatea, coloanele turnurilor și presiunea asupra regelui advers, pentru o culoare. */
function piesele(cul, coloaneNoi, coloaneEi) {
  const ei = cul ^ AMBELE, rege = loc[PRIM[ei]], pionEi = ei | PION, inaintea = cul === ALB ? 16 : -16; let m = 0, f = 0, atacanti = 0, presiune = 0;
  for (let i = PRIM[cul] + 1, sf = capat[cul]; i < sf; i++) {
    const l = loc[i]; if (l === 0) continue;
    const fel = piesa[i] & 7; if (fel === PION) continue;
    let n = 0, z = 0;
    if (fel === CAL) for (let k = 0; k < 8; k++) {
      const t = l + SARITURI[k]; if (tabla[t] & cul) continue;
      if (DIST[t - rege + 128] <= 1) z++;
      if (tabla[t + inaintea - 1] !== pionEi && tabla[t + inaintea + 1] !== pionEi) n++;
    } else {
      for (let k = fel === NEBUN ? 4 : 0, sk = fel === TURN ? 4 : 8; k < sk; k++) {
        const d = RAZE[k]; let t = l + d;
        while (tabla[t] === 0) { n++; if (DIST[t - rege + 128] <= 1) z++; t += d; }
        if ((tabla[t] & cul) === 0) { n++; if (DIST[t - rege + 128] <= 1) z++; }
      }
      if (fel === TURN) { const b = 1 << ((l & 15) - 4); if (!(coloaneNoi & b)) { if (coloaneEi & b) { m += 9; f += 6; } else { m += 22; f += 11; } } }
    }
    m += (n - MOB_0[fel]) * MOB_M[fel]; f += (n - MOB_0[fel]) * MOB_F[fel];
    if (z) { atacanti++; presiune += ATAC[fel] + z; }
  }
  if (nr[cul | NEBUN] >= 2) { m += 26; f += 44; }
  if (atacanti >= 2) m += Math.min(420, nr[cul | REGINA] ? (presiune * presiune * 5) >> 3 : (presiune * presiune) >> 2);
  // adăpostul propriului rege: pionii din fața lui
  const eu = loc[PRIM[cul]], kr = eu & 15; let ad = 0;
  for (let k = Math.max(4, kr - 1), s = Math.min(11, kr + 1); k <= s; k++) {
    const t = (eu & 240) | k, p = cul | PION;
    if (tabla[t + inaintea] !== p) ad += tabla[t + 2 * inaintea] === p ? 9 : 23;
    if (!(coloaneEi & (1 << (k - 4)))) ad += 10;
  }
  if (nr[ei | REGINA]) m -= ad; else m -= ad >> 1;
  em += cul === ALB ? m : -m; ef += cul === ALB ? f : -f;
}
/** Pionii liberi în final: cât de aproape sunt regii, dacă drumul e liber, dacă nu mai pot fi prinși. */
function liberi(cul, biti) {
  if (!biti) return 0;
  const ei = cul ^ AMBELE, alb = cul === ALB, eu = loc[PRIM[cul]], el = loc[PRIM[ei]], singur = nr[ei | CAL] + nr[ei | NEBUN] + nr[ei | TURN] + nr[ei | REGINA] === 0; let s = 0;
  for (let k = 0; k < 8; k++) {
    const a = (biti >> (3 * k)) & 7; if (a < 2) continue;
    const r = alb ? a : 7 - a, fata = ((alb ? r + 1 : r - 1) + 2) * 16 + k + 4, capatul = ((alb ? 7 : 0) + 2) * 16 + k + 4;
    s += (DIST[el - fata + 128] * 5 - DIST[eu - fata + 128] * 3) * (a - 1);
    if (tabla[fata] !== 0) s -= 9 * a;
    else if (singur && DIST[el - capatul + 128] > 7 - a + (rand === cul ? 0 : 1)) s += 260 + 40 * a;
  }
  return s;
}
const PEV = 1 << 15, evK = new Int32Array(PEV), evN = new Int32Array(PEV);
/** Nota poziției pentru cel la rând, în sutimi de pion. */
function evalueaza() {
  const ie = S[H1] & (PEV - 1), ke = S[H2]; if (evK[ie] === ke) return evN[ie];
  const n = noteaza(); evK[ie] = ke; evN[ie] = n; return n;
}
function noteaza() {
  const p = pionii(), col = pionN[p + 2], fz = faza > 24 ? 24 : faza;
  em = S[M] + pionN[p]; ef = S[F] + pionN[p + 1];
  piesele(ALB, col & 255, col >> 8); piesele(NEGRU, col >> 8, col & 255);
  ef += liberi(ALB, pionN[p + 3]) - liberi(NEGRU, pionN[p + 4]);
  // piesă pusă în fața pionului din d sau e nemutat: îi închide pe ceilalți înăuntru
  for (let c = 0; c < 2; c++) { if (tabla[D2 + c] === (ALB | PION) && tabla[D2 + 16 + c] !== 0) em -= 16; if (tabla[D7 + c] === (NEGRU | PION) && tabla[D7 - 16 + c] !== 0) em += 16; }
  let s = ((em * fz + ef * (24 - fz)) / 24) | 0;
  // finaluri fără pioni la cel care stă mai bine: ori împinge regele spre margine, ori n-are cu ce câștiga
  const tare = s > 0 ? ALB : NEGRU, slab = tare ^ AMBELE;
  const greuT = nr[tare | CAL] * 3 + nr[tare | NEBUN] * 3 + nr[tare | TURN] * 5 + nr[tare | REGINA] * 9, greuS = nr[slab | CAL] * 3 + nr[slab | NEBUN] * 3 + nr[slab | TURN] * 5 + nr[slab | REGINA] * 9;
  if (nr[tare | PION] === 0 && greuT - greuS < 4) s = (s / 8) | 0;
  else if (nr[tare | PION] === 0 && greuT === 6 && nr[tare | CAL] === 2 && greuS === 0) s = (s / 8) | 0;      // doi cai nu pot forța matul
  else if (greuS === 0 && greuT >= 5 && (nr[slab | PION] === 0 || greuT >= 9)) {
    const el = loc[PRIM[slab]], eu = loc[PRIM[tare]], r = (el >> 4) - 2, k = (el & 15) - 4, semn = tare === ALB ? 1 : -1; let margine = 6 - 2 * Math.min(r, 7 - r, k, 7 - k) + (Math.abs(2 * r - 7) + Math.abs(2 * k - 7)) / 2;
    if (greuT === 6 && nr[tare | NEBUN] === 1) {                 // nebun și cal: matul se dă doar în colțul de culoarea nebunului
      let nb = 0; for (let i = PRIM[tare]; i < capat[tare]; i++) if (loc[i] && (piesa[i] & 7) === NEBUN) nb = loc[i];
      const inchis = ((nb >> 4) + nb) & 1, c1 = inchis === ((2 + 4) & 1) ? Math.min(r + k, 14 - r - k) : Math.min(r + 7 - k, 7 - r + k); margine = 14 - 2 * c1;
    }
    s += semn * ((margine * 9 + (7 - DIST[el - eu + 128]) * 8) | 0);
  }
  if (ceas > 30) s = (s * (130 - ceas) / 100) | 0;              // se apropie remiza de 50 de mutări: mai bine schimbă ceva
  return (rand === ALB ? s : -s) + 8;
}

// ---------- căutarea ----------
const MAT = 30000, MAT_SIGUR = 29000, INF = 31000;
const PTT = 1 << 18, ttK = new Int32Array(PTT), ttM = new Int32Array(PTT), ttI = new Int32Array(PTT);     // poziții deja judecate: mutare, notă, adâncime
const EXACT = 1, CEL_PUTIN = 2, CEL_MULT = 3;
const ucigase = new Int32Array(PLY * 2), istorie = new Int32Array(8192);      // mutări liniștite care au tăiat ramuri
const RED = new Uint8Array(64 * 64); for (let a = 1; a < 64; a++) for (let n = 1; n < 64; n++) RED[a * 64 + n] = Math.max(0, Math.floor(0.35 + Math.log(a) * Math.log(n) / 1.7));
// stiva: câte un loc pentru fiecare nivel de adâncime
const tabel = () => new Int32Array(PLY + 2), fAlfa = tabel(), fBeta = tabel(), fAlfa0 = tabel(), fAd = tabel(), fPv = tabel(), fNul = tabel(), fSah = tabel(), fNota = tabel(), fCea = tabel(), fMut = tabel(), fIdx = tabel(), fInceput = tabel(), fCapat = tabel(), fFacute = tabel(), fFaza = tabel(), fCurenta = tabel(), fRed = tabel();
const INTRA = 0, URMEAZA = 1, IESE = 2;            // ce are de făcut mașina
const PLIN = 1, INGUST = 2, NULA = 3;              // ce așteaptă un nivel de la copilul lui
let mod = INTRA, ply = 0, valoare = 0, noduri = 0, adRad = 1, vedeRepetarea = true;

function repetata() {
  const h1 = S[H1], h2 = S[H2];
  for (let i = up - 4, j = Math.max(0, up - ceas); i >= j; i -= 2) if (U[i * PAS_U + 6] === h1 && U[i * PAS_U + 7] === h2) return true;
  return false;
}
function faraMat() {
  if (nr[ALB | PION] + nr[NEGRU | PION] + nr[ALB | TURN] + nr[NEGRU | TURN] + nr[ALB | REGINA] + nr[NEGRU | REGINA] > 0) return false;
  return nr[ALB | CAL] + nr[ALB | NEBUN] + nr[NEGRU | CAL] + nr[NEGRU | NEBUN] <= 1;
}
function areMutare(n) {
  const sf = genereaza(n, false, false), sah = atacat(loc[PRIM[rand]], rand ^ AMBELE);
  for (let i = n; i < sf; i++) { fa(mutari[i]); const rau = ilegala(mutari[i], sah); desfa(); if (!rau) return true; }
  return false;
}
/** Dă fiecărei mutări o notă de ordine: întâi cele care au șanse să taie ramura. */
function ordoneaza(n, sf, mTT, p) {
  const u1 = p >= 0 ? ucigase[p * 2] : 0, u2 = p >= 0 ? ucigase[p * 2 + 1] : 0;
  for (let i = n; i < sf; i++) {
    const m = mutari[i], q = tabla[(m >> 8) & 255], fel = m >> 16, a = tabla[m & 255]; let s;
    if (m === mTT) s = 1 << 30;
    else if (q !== 0 || fel === TRECERE || fel >= IN_REGINA) {
      const v = fel === TRECERE ? VAL[ALB | PION] : VAL[q]; s = v * 16 - (a & 7) + (fel === IN_REGINA ? 14000 : 0);
      s += fel < IN_REGINA && VAL[a] > v && schimb(m) < 0 ? -(1 << 24) : 1 << 24;
    } else if (m === u1) s = 1 << 22; else if (m === u2) s = (1 << 22) - 1; else s = istorie[(a << 8) | ((m >> 8) & 255)];
    ordine[i] = s;
  }
}
function urmatoarea(i, sf) {
  let b = i, s = ordine[i]; for (let j = i + 1; j < sf; j++) if (ordine[j] > s) { s = ordine[j]; b = j; }
  const m = mutari[b]; if (b !== i) { mutari[b] = mutari[i]; ordine[b] = ordine[i]; mutari[i] = m; ordine[i] = s; }
  return m;
}
/** Capătul liniei: numai capturi, până nu mai e nimic de luat; din șah se caută toate ieșirile. */
function linisteste(alfa, beta, p, q, n) {
  noduri++;
  if (p >= PLY - 1) return evalueaza();
  const sah = fSah[p] !== 0 && q < 5; let cea = -MAT + p, facute = 0, nota = 0;
  if (!sah) { if (faraMat()) return 0; nota = cea = evalueaza(); if (cea >= beta) return cea; if (cea > alfa) alfa = cea; }
  const sf = genereaza(n, !sah, false); ordoneaza(n, sf, 0, -1);
  for (let i = n; i < sf; i++) {
    const m = urmatoarea(i, sf);
    if (!sah) { if (ordine[i] < 0) break; if (m >> 16 < IN_REGINA && nota + VAL[tabla[(m >> 8) & 255] || ALB | PION] + 160 <= alfa) continue; }
    fa(m); if (ilegala(m, fSah[p] !== 0)) { desfa(); continue; }
    facute++; fSah[p + 1] = daSah(m) ? 1 : 0; const v = -linisteste(-beta, -alfa, p + 1, q + 1, sf); desfa();
    if (v > cea) { cea = v; if (v > alfa) { alfa = v; if (v >= beta) return v; } }
  }
  return cea;
}
function tine(m, nota, ad, fel) {
  const i = S[H1] & (PTT - 1), v = nota > MAT_SIGUR ? nota + ply : nota < -MAT_SIGUR ? nota - ply : nota;       // matul se scrie față de poziția asta, nu față de rădăcină
  if (ttK[i] === S[H2] && m === 0) m = ttM[i];
  ttK[i] = S[H2]; ttM[i] = m; ttI[i] = ((v + 32768) << 10) | (Math.min(ad, 127) << 2) | fel;
}
function copil(alfa, beta, ad, pv, nul, sah) { ply++; fAlfa[ply] = alfa; fBeta[ply] = beta; fAd[ply] = ad; fPv[ply] = pv; fNul[ply] = nul; fSah[ply] = sah; mod = INTRA; }

/** Merge mai departe cu căutarea de sub primul nivel. Întoarce true când nota e gata (în `valoare`), false când s-au terminat nodurile date. */
function ruleaza(pana) {
  for (;;) {
    if (mod === INTRA) {
      if (noduri >= pana) return false;
      noduri++;
      let alfa = fAlfa[ply], beta = fBeta[ply], ad = fAd[ply]; const sah = fSah[ply] !== 0, pv = fPv[ply] !== 0, n = ply === 1 ? 256 : fCapat[ply - 1];
      if ((ceas >= 100 && !(sah && !areMutare(n))) || (vedeRepetarea && ceas >= 4 && repetata()) || faraMat()) { valoare = 0; mod = IESE; continue; }
      if (alfa < ply - MAT) alfa = ply - MAT;
      if (beta > MAT - ply - 1) beta = MAT - ply - 1;
      if (alfa >= beta) { valoare = alfa; mod = IESE; continue; }
      if (sah && ply < 2 * adRad + 6) ad++;
      if (ad <= 0 || ply >= PLY - 24) { valoare = linisteste(alfa, beta, ply, 0, n); mod = IESE; continue; }
      const i = S[H1] & (PTT - 1); let mTT = 0;
      if (ttK[i] === S[H2]) {
        mTT = ttM[i]; const x = ttI[i], fel = x & 3; let v = (x >> 10) - 32768; if (v > MAT_SIGUR) v -= ply; else if (v < -MAT_SIGUR) v += ply;
        if (!pv && ((x >> 2) & 127) >= ad && (fel === EXACT || (fel === CEL_PUTIN ? v >= beta : v <= alfa))) { valoare = v; mod = IESE; continue; }
      }
      fAlfa[ply] = fAlfa0[ply] = alfa; fBeta[ply] = beta; fAd[ply] = ad; fMut[ply] = mTT; fInceput[ply] = n; fCapat[ply] = n; fIdx[ply] = -1; fCea[ply] = -INF; fFacute[ply] = 0;
      const nota = sah ? -INF : evalueaza(); fNota[ply] = nota; mod = URMEAZA;
      if (!pv && !sah && beta < MAT_SIGUR && beta > -MAT_SIGUR) {
        if (ad <= 4 && nota - 85 * ad >= beta) { valoare = nota; mod = IESE; continue; }
        if (ad >= 2 && nota >= beta && fNul[ply] && nr[rand | CAL] + nr[rand | NEBUN] + nr[rand | TURN] + nr[rand | REGINA] > 0) {
          faNula(); fFaza[ply] = NULA; copil(-beta, -beta + 1, ad - 3 - ((ad / 5) | 0) - (nota - beta > 180 ? 1 : 0), 0, 0, 0); continue;
        }
      }
    } else if (mod === URMEAZA) {
      const ad = fAd[ply], sah = fSah[ply] !== 0, pv = fPv[ply] !== 0, alfa = fAlfa[ply], beta = fBeta[ply];
      if (fIdx[ply] < 0) { const n = fInceput[ply], sf = genereaza(n, false, false); ordoneaza(n, sf, fMut[ply], ply); fIdx[ply] = n; fCapat[ply] = sf; fMut[ply] = 0; }
      const i = fIdx[ply], sf = fCapat[ply], facute = fFacute[ply];
      if (i >= sf) {
        if (facute === 0) valoare = sah ? ply - MAT : 0;
        else { valoare = fCea[ply]; tine(fMut[ply], valoare, ad, alfa > fAlfa0[ply] ? EXACT : CEL_MULT); }
        mod = IESE; continue;
      }
      const m = urmatoarea(i, sf); fIdx[ply] = i + 1;
      const linistita = tabla[(m >> 8) & 255] === 0 && m >> 16 !== TRECERE && m >> 16 < IN_REGINA, slaba = ordine[i] < -(1 << 23);
      const taie = !pv && !sah && facute > 0 && fCea[ply] > -MAT_SIGUR && (linistita ? (ad <= 3 && facute > 4 + 3 * ad * ad) || (ad <= 3 && fNota[ply] + 70 + 95 * ad <= alfa) : ad <= 2 && slaba);
      fa(m); if (ilegala(m, sah)) { desfa(); continue; }
      const da = daSah(m) ? 1 : 0;
      if (taie && !da) { desfa(); if (linistita && fNota[ply] > fCea[ply] && fCea[ply] > -MAT_SIGUR) fCea[ply] = Math.max(fCea[ply], Math.min(alfa, fNota[ply])); continue; }
      fFacute[ply] = facute + 1; fCurenta[ply] = m;
      if (facute === 0) { fFaza[ply] = PLIN; fRed[ply] = 0; copil(-beta, -alfa, ad - 1, fPv[ply], 1, da); continue; }
      let red = 0;
      if (ad >= 3 && facute >= 3 && !sah && !da && (linistita || slaba)) {
        red = RED[Math.min(ad, 63) * 64 + Math.min(facute, 63)]; if (pv && red > 0) red--;
        if (linistita && ordine[i] >= (1 << 22) - 1 && red > 0) red--;
        if (red > ad - 2) red = ad - 2;
      }
      fFaza[ply] = INGUST; fRed[ply] = red; copil(-alfa - 1, -alfa, ad - 1 - red, 0, 1, da);
    } else {
      if (ply === 1) return true;
      ply--; const v = -valoare, faz = fFaza[ply], alfa = fAlfa[ply], beta = fBeta[ply], ad = fAd[ply];
      if (faz === NULA) { desfa(); if (v >= beta) { valoare = v > MAT_SIGUR ? beta : v; mod = IESE; } else mod = URMEAZA; continue; }
      if (faz === INGUST && v > alfa) {
        if (fRed[ply] > 0) { fRed[ply] = 0; copil(-alfa - 1, -alfa, ad - 1, 0, 1, fSah[ply + 1]); continue; }
        if (fPv[ply] && v < beta) { fFaza[ply] = PLIN; copil(-beta, -alfa, ad - 1, 1, 1, fSah[ply + 1]); continue; }
      }
      desfa(); mod = URMEAZA;
      if (v > fCea[ply]) {
        fCea[ply] = v;
        if (v > alfa) {
          const m = fCurenta[ply]; fMut[ply] = m; fAlfa[ply] = v;
          if (v >= beta) {
            tine(m, v, ad, CEL_PUTIN);
            if (tabla[(m >> 8) & 255] === 0 && m >> 16 !== TRECERE && m >> 16 < IN_REGINA) {
              if (ucigase[ply * 2] !== m) { ucigase[ply * 2 + 1] = ucigase[ply * 2]; ucigase[ply * 2] = m; }
              // cea care a tăiat urcă în ordine, cele încercate degeaba înaintea ei coboară
              for (let j = fInceput[ply]; j < fIdx[ply]; j++) { const x = mutari[j]; if (tabla[(x >> 8) & 255] === 0) { const h = (tabla[x & 255] << 8) | ((x >> 8) & 255), b = Math.min(400, ad * ad * 4); istorie[h] += x === m ? b - ((istorie[h] * b) >> 14) : -b - ((istorie[h] * b) >> 14); } }
            }
            valoare = v; mod = IESE;
          }
        }
      }
    }
  }
}

// ---------- rădăcina și alegerea ----------
let gata = true, rezultat = null, mers = null, numar = 0;
/** Caută pe rând fiecare mutare posibilă, tot mai adânc. Cedează (yield) când s-au terminat nodurile primite. */
function* conduce(N, limita, adCeruta, hazard, jumatateaDeMutare) {
  let adMax = adCeruta ?? (faza <= 6 ? N.adancimeFinal : N.adancime);
  const acum = N.gafe ? evalueaza() : 0; vedeRepetarea = N.cautaRemiza || evalueaza() > 50;           // cine stă mai bine trebuie s-o vadă oricum, ca s-o ocolească
  const sah0 = atacat(loc[PRIM[rand]], rand ^ AMBELE), sf = genereaza(0, false, false), rad = [];
  for (let i = 0; i < sf; i++) {
    const m = mutari[i], q = tabla[(m >> 8) & 255], dar = q !== 0 && VAL[tabla[m & 255]] > VAL[q] && schimb(m) < 0; fa(m);
    if (!ilegala(m, sah0)) {
      const da = daSah(m) ? 1 : 0, captura = U[(up - 1) * PAS_U + 1] !== 0;
      // vaz = cum arată poziția imediat după mutare; langa = piesa mutată (numai ea) ajunge sub nasul unui atacator; dar = ia ceva mai ieftin și apărat;
      // lasata = o figură de-a lui, oricare, rămâne atacată de un pion; contează doar la gafe, așa că prin celelalte scăpări o mai poate lăsa acolo
      rad.push({ m, da, nota: -INF, exact: false, dar, vaz: -evalueaza(), langa: atacatDeAproape((m >> 8) & 255, rand, !captura), lasata: subPion(rand ^ AMBELE), pat: !da && !areMutare(256), repeta: ceas >= 4 && repetata(), linistita: !captura && m >> 16 < IN_REGINA });
    }
    desfa();
  }
  if (!rad.length) return null;
  if (rad.length === 1) return { ...rad[0], nota: 0, adancime: 0 };
  const deschidere = jumatateaDeMutare < DESCHIDERE, ei = rand ^ AMBELE;
  const singurRege = nr[ei | PION] + nr[ei | CAL] + nr[ei | NEBUN] + nr[ei | TURN] + nr[ei | REGINA] === 0;
  const scapa = N.scapari > 0 && !singurRege && hazard() < N.scapari, marja = singurRege ? 0 : scapa ? N.scapareMax : Math.max(N.marja, deschidere ? N.marjaDeschidere : 0);
  if (singurRege) adMax = Math.max(adMax, 5);                 // împotriva unui rege singur vede toată lumea ceva mai departe
  rad.sort((a, b) => b.vaz - a.vaz);
  let bune = null, adancime = 0;
  for (let ad = 1; ad <= adMax; ad++) {
    if (ad === 2) { limita.prima = false; limita.pana = Math.min(limita.pana, limita.tot); }      // prima adâncime trece peste bugetul de noduri, altfel pe o tablă aglomerată s-ar rata și matul într-o mutare; o oprește doar plafonul de timp
    let cea = -INF, prima = null, oprit = false; adRad = ad; for (const x of rad) x.exact = false;
    for (let i = 0; i < rad.length && !oprit; i++) {
      // prima mutare se judecă exact; celelalte întâi doar „trece de prag?”, iar cele care trec primesc și ele nota exactă
      const x = rad[i], prag = Math.max(-INF, cea - marja); let v = 0, ingust = i > 0, red = i > 3 && ad >= 4 && marja === 0 && x.linistita && !x.da && !sah0 ? RED[Math.min(ad, 63) * 64 + Math.min(i, 63)] >> 1 : 0;
      if (x.pat) v = 0;
      else {
        fa(x.m);
        for (;;) {
          ply = 0; fCapat[0] = 256; if (ingust) copil(-prag - 1, -prag, ad - 1 - red, 0, 1, x.da); else copil(-INF, prag === -INF ? INF : -prag, ad - 1, 1, 1, x.da);
          while (!ruleaza(limita.pana)) { if ((ad > 1 && noduri >= limita.tot) || limita.gata) { oprit = true; break; } yield; }
          if (oprit) { while (ply > 0) { ply--; desfa(); } break; }      // se întoarce la poziția de start
          v = -valoare; if (!ingust || v <= prag) break;
          if (red > 0) red = 0; else ingust = false;
        }
        if (oprit) break;
        desfa();
      }
      if (v > prag) { x.nota = v; x.exact = true; if (v > cea) { cea = v; prima = x; } } else x.nota = v - 1;
    }
    if (!oprit) {
      rad.sort((a, b) => (b.exact - a.exact) || b.nota - a.nota); adancime = ad;
      const toate = rad.filter((x) => x.exact && x.nota >= cea - marja), nerepetate = toate.filter((x) => !(x.repeta && (cea > 50 || !N.cautaRemiza)));      // cine stă mai bine nu repetă, oricât de larg ar alege
      bune = (nerepetate.length ? nerepetate : toate).map((x) => ({ ...x }));
    } else if (prima && marja === 0) { bune = [{ ...prima }]; rad.sort((a, b) => (b === prima) - (a === prima)); }
    if (oprit || Math.abs(cea) >= MAT - ad || noduri > limita.tot * 0.6) break;      // matul găsit nu se mai schimbă, iar o adâncire nouă nu mai încape
    for (let i = 0; i < 8192; i++) istorie[i] >>= 1;
  }
  if (!bune) return { ...rad[0], adancime };
  return { ...alege(N, bune, scapa, deschidere, acum, hazard), adancime };
}
/** Din mutările destul de bune, una: de obicei prima, uneori a doua sau a treia. Matul găsit nu se lasă niciodată. */
function alege(N, bune, scapa, deschidere, acum, hazard) {
  const cea = bune[0].nota; if (cea > MAT_SIGUR) return bune[0];
  if (cea > 200) bune = bune.filter((x) => !x.pat && (faza > 6 || cea - x.nota <= N.marja));      // cine are partida câștigată nu dă pat, iar în final nu mai scapă nimic: ar da ultima piesă
  if (bune.length === 1) return bune[0];
  if (scapa) {                          // se ia după ce vede pe tablă acum, fără răspunsul adversarului; o piesă gratis sau un atacator de alături tot îi sar în ochi
    const pierde = (x) => cea - x.nota > 90, frumoase = (l) => { l.sort((a, b) => b.vaz - a.vaz); return l.filter((x) => x.vaz >= l[0].vaz - 70).slice(0, 3); };
    let v = bune.filter((x) => x.nota > -MAT_SIGUR && !(x.langa && pierde(x)));
    if (hazard() >= N.daruri) v = v.filter((x) => !(x.dar && pierde(x)));
    if (hazard() < N.gafe && cea < acum + 150) { const g = v.filter((x) => !x.dar && !x.lasata && cea - x.nota > 200); if (g.length) v = g; }      // gafa e o piesă de-a lui lăsată în bătaia uneia de departe, nu una gratis pe care n-o ia
    const aproape = frumoase(v); return aproape[Math.floor(hazard() * aproape.length)] || bune[0];
  }
  const ponderi = deschidere ? [1, 1, 1, 1] : N.ponderi, n = Math.min(bune.length, ponderi.length); let t = 0; for (let i = 0; i < n; i++) t += ponderi[i];
  let r = hazard() * t; for (let i = 0; i < n; i++) { r -= ponderi[i]; if (r < 0) return bune[i]; }
  return bune[0];
}

/**
 * Începe o gândire. `cerere`: { fen, istoric: poziții de dinainte (FEN), nivel: "usor" | "mediu" | "greu" }, iar pentru probe și
 * { noduri, adancime, plafonMs }, care le înlocuiesc pe ale nivelului. `hazard`: funcție care dă numere între 0 și 1.
 * Întoarce { continua(noduri) → true când a terminat, rezultat() → { deLa, la, nota, adancime, noduri } sau null dacă nu există mutare }.
 */
export function porneste(cerere, hazard, acum = () => performance.now()) {
  const N = NIVELURI[cerere.nivel] || NIVELURI.mediu, eu = ++numar, t0 = acum(), plafon = cerere.plafonMs ?? N.plafonMs;
  // pozițiile de dinainte se pun la baza stivei, ca repetarea să se vadă
  const vechi = (cerere.istoric || []).slice(-100).map((f) => { incarca(f); return [S[H1], S[H2]]; });
  incarca(cerere.fen); for (const [a, b] of vechi) { U[up * PAS_U + 6] = a; U[up * PAS_U + 7] = b; up++; }
  if (ceas < vechi.length) ceas = vechi.length;
  ttK.fill(0); ttI.fill(0); ttM.fill(0); istorie.fill(0); ucigase.fill(0); evK.fill(0); noduri = 0;
  const nrMutare = +(cerere.fen.split(" ")[5] || 1), limita = { tot: cerere.noduri ?? N.noduri, pana: 0, prima: true, gata: false };
  mers = conduce(N, limita, cerere.adancime, hazard, (nrMutare - 1) * 2 + (rand === NEGRU ? 1 : 0)); gata = false; rezultat = null;
  return {
    continua(cate = 4000) {
      if (eu !== numar || gata) return true;
      limita.pana = limita.prima ? noduri + cate : Math.min(limita.tot, noduri + cate); limita.gata = acum() - t0 > plafon;
      const r = mers.next(); if (!r.done) return false;
      gata = true; if (r.value) rezultat = { deLa: c64(r.value.m & 255), la: c64((r.value.m >> 8) & 255), nota: r.value.nota, adancime: r.value.adancime, noduri };
      return true;
    },
    rezultat: () => (eu === numar ? rezultat : null),
  };
}
/** Gândește până la capăt, dintr-o bucată. */
export function gandeste(cerere, hazard) { const g = porneste(cerere, hazard); while (!g.continua(20000)); return g.rezultat(); }

/** Pentru teste: nota unei poziții, fără căutare, din partea celui la rând. */
export function notaPozitiei(fen) { numar++; incarca(fen); return noteaza(); }
/** Pentru teste: numărătoarea de control și lista mutărilor legale, cu generatorul propriu al căutării. */
export function numara(fen, n, toateTransformarile = true) { numar++; incarca(fen); return perft(n, 0, toateTransformarile); }
function perft(n, i0, tot) {
  const sah = atacat(loc[PRIM[rand]], rand ^ AMBELE), sf = genereaza(i0, false, tot); let s = 0;
  for (let i = i0; i < sf; i++) { fa(mutari[i]); if (!ilegala(mutari[i], sah)) s += n === 1 ? 1 : perft(n - 1, sf, tot); desfa(); }
  return s;
}
