// ==== Șah — regulile (v1, 24.12.2026) ====
// Fără DOM și fără desen: totul se testează în Node (games/teste/chess.test.mjs). Calculatorul care gândește: ./chess-minte.js.
// Regulile sunt cele din jocul vechi (rocadă, en passant, transformare doar în regină, șah, mat, pat), plus trei remize noi:
// aceeași poziție de trei ori, 50 de mutări fără captură sau pion, material insuficient. O partidă e un obiect simplu.
//
// Casetele sunt numere de la 0 la 63, citite ca pe ecran: 0 = a8, 7 = h8, 56 = a1, 63 = h1; rândul = c >> 3, coloana = c & 7.
// Piesele sunt literele din FEN, mari la alb și mici la negru: K rege, Q regină, R turn, B nebun, N cal, P pion.

export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const FEL = { K: "rege", Q: "regină", R: "turn", B: "nebun", N: "cal", P: "pion" };
/** Literele notației românești: rege, damă (regina), turn, nebun, cal. Pionul nu are literă. */
export const LITERE = { K: "R", Q: "D", R: "T", B: "N", N: "C", P: "" };

const DREPTE = [[-1, 0], [1, 0], [0, -1], [0, 1]], OBLICE = [[-1, -1], [-1, 1], [1, -1], [1, 1]], TOATE = [...DREPTE, ...OBLICE];
const SARITURI = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const RAZE = { B: OBLICE, R: DREPTE, Q: TOATE };
// ce drept de rocadă se pierde când se pleacă de pe o casetă sau se capturează pe ea
const PIERDE = { 0: "q", 4: "kq", 7: "k", 56: "Q", 60: "KQ", 63: "K" };

export const culoarea = (p) => (p ? (p < "a" ? "alb" : "negru") : null);
export const tipul = (p) => (p ? p.toUpperCase() : null);
export const cealalta = (c) => (c === "alb" ? "negru" : "alb");
/** 52 → "e2" */
export const numeCaseta = (c) => "abcdefgh"[c & 7] + (8 - (c >> 3));
/** "e2" → 52; −1 dacă nu e o casetă */
export const casetaDin = (nume) => (/^[a-h][1-8]$/.test(nume) ? (8 - nume[1]) * 8 + "abcdefgh".indexOf(nume[0]) : -1);
const pePagina = (r, k) => r >= 0 && r < 8 && k >= 0 && k < 8;

/** O partidă nouă, albul la mutare. */
export const partidaNoua = () => dinFen(START);

/**
 * Partida dintr-un FEN. Aruncă o eroare dacă textul nu descrie o poziție de joc: opt rânduri de câte opt casete, câte un rege, niciun pion
 * pe ultimele rânduri, caseta de en passant pe rândul ei, iar cel care tocmai a mutat nu e în șah. Ce lipsește de la coadă se completează.
 */
export function dinFen(fen) {
  const [asezare, cine = "w", rocade = "-", trecere = "-", jumatati = "0", numar = "1"] = String(fen).trim().split(/\s+/), tabla = [], rand = cine === "b" ? "negru" : "alb";
  const cere = (bun) => { if (!bun) throw new Error("FEN greșit: " + fen); }, intreg = (x, minim) => Math.max(minim, Math.trunc(+x) || 0);
  const randuri = asezare.split("/"); cere(randuri.length === 8 && /^[wb]$/.test(cine));
  randuri.forEach((r, i) => { for (const s of r) if (s >= "1" && s <= "8") for (let k = 0; k < +s; k++) tabla.push(null); else { cere(/[KQRBNPkqrbnp]/.test(s)); tabla.push(s); } cere(tabla.length === 8 * (i + 1)); });
  cere(tabla.filter((p) => p === "K").length === 1 && tabla.filter((p) => p === "k").length === 1 && !tabla.some((p, c) => tipul(p) === "P" && (c < 8 || c > 55)));
  cere(trecere === "-" || casetaDin(trecere) >> 3 === (rand === "alb" ? 2 : 5)); cere(!inSah(tabla, cealalta(rand)));
  // dreptul de rocadă rămâne doar dacă regele și turnul chiar sunt la locul lor
  const drept = [["K", 60, 63], ["Q", 60, 56], ["k", 4, 7], ["q", 4, 0]].filter(([d, r, t]) => rocade.includes(d) && tabla[r] === (d < "a" ? "K" : "k") && tabla[t] === (d < "a" ? "R" : "r")).map(([d]) => d).join("");
  const P = { tabla, rand, rocade: drept, trecere: casetaDin(trecere), jumatati: intreg(jumatati, 0), numar: intreg(numar, 1), istoric: [], mutari: [], sah: false, final: null };
  if (P.trecere >= 0 && !trecereReala(P)) P.trecere = -1;
  P.istoric.push(cheiePozitie(P)); vezi(P); return P;
}
const asezarea = (tabla) => { let s = ""; for (let r = 0; r < 8; r++) { let gol = 0; for (let k = 0; k < 8; k++) { const p = tabla[r * 8 + k]; if (!p) gol++; else { s += (gol || "") + p; gol = 0; } } s += (gol || "") + (r < 7 ? "/" : ""); } return s; };
/** Ce face două poziții „aceeași” la repetare: piesele, cine mută, rocadele și en passant, dacă se poate chiar executa. */
export const cheiePozitie = (P) => `${asezarea(P.tabla)} ${P.rand === "alb" ? "w" : "b"} ${P.rocade || "-"} ${P.trecere >= 0 ? numeCaseta(P.trecere) : "-"}`;
/** Partida ca FEN. Caseta de en passant apare doar când captura e legală. */
export const inFen = (P) => `${cheiePozitie(P)} ${P.jumatati} ${P.numar}`;
/** Ce-i trebuie calculatorului ca să gândească: poziția și pozițiile de dinainte care se mai pot repeta. */
export const pentruMinte = (P) => ({ fen: inFen(P), istoric: P.istoric.slice(0, -1) });

/** E caseta c atacată de culoarea dată? */
export function atacata(tabla, c, deCine) {
  const r = c >> 3, k = c & 7, a = (x) => (deCine === "alb" ? x : x.toLowerCase());
  const pion = r + (deCine === "alb" ? 1 : -1);      // pionul alb atacă în sus pe ecran, deci stă un rând mai jos
  for (const dk of [-1, 1]) if (pePagina(pion, k + dk) && tabla[pion * 8 + k + dk] === a("P")) return true;
  for (const [dr, dk] of SARITURI) if (pePagina(r + dr, k + dk) && tabla[(r + dr) * 8 + k + dk] === a("N")) return true;
  for (const [dr, dk] of TOATE) for (let i = 1; pePagina(r + dr * i, k + dk * i); i++) {
    const p = tabla[(r + dr * i) * 8 + k + dk * i]; if (!p) continue;
    if (p === a("Q") || p === a(dr && dk ? "B" : "R") || (i === 1 && p === a("K"))) return true;
    break;
  }
  return false;
}
/** Regele culorii date e în șah? */
export const inSah = (tabla, culoare) => atacata(tabla, tabla.indexOf(culoare === "alb" ? "K" : "k"), cealalta(culoare));

/** Tabla de după mutare; cea veche rămâne neatinsă. */
function tablaDupa(tabla, m) {
  const t = tabla.slice(); t[m.deLa] = null;
  if (m.captura) t[m.captura.caseta] = null;
  t[m.la] = m.transformare || m.piesa;
  if (m.rocada) { t[m.rocada.deLa] = null; t[m.rocada.la] = m.rocada.piesa; }
  return t;
}
/** Mutările unei piese, fără să se verifice dacă regele rămâne în șah. */
function pseudo(P, c, toateTransformarile) {
  const { tabla } = P, p = tabla[c], cul = culoarea(p), dus = cealalta(cul), r = c >> 3, k = c & 7, iesire = [];
  const pune = (la, plus) => iesire.push({ piesa: p, culoare: cul, deLa: c, la, captura: tabla[la] ? { piesa: tabla[la], caseta: la } : null, enPassant: false, rocada: null, transformare: null, ...plus });
  const incearca = (r2, k2) => { if (!pePagina(r2, k2)) return false; const q = tabla[r2 * 8 + k2]; if (culoarea(q) !== cul) pune(r2 * 8 + k2); return !q; };
  const fel = tipul(p);
  if (fel === "P") {
    const s = cul === "alb" ? -1 : 1, capat = cul === "alb" ? 0 : 7, noi = (x) => (cul === "alb" ? x : x.toLowerCase());
    const pion = (la, plus) => { if (la >> 3 !== capat) pune(la, plus); else for (const t of toateTransformarile ? "QRBN" : "Q") pune(la, { transformare: noi(t) }); };
    if (pePagina(r + s, k) && !tabla[c + 8 * s]) { pion(c + 8 * s); if (r === (cul === "alb" ? 6 : 1) && !tabla[c + 16 * s]) pion(c + 16 * s); }
    for (const dk of [-1, 1]) if (pePagina(r + s, k + dk)) {
      const la = c + 8 * s + dk;
      if (culoarea(tabla[la]) === dus) pion(la);
      else if (la === P.trecere && !tabla[la] && tabla[c + dk] === (cul === "alb" ? "p" : "P")) pion(la, { enPassant: true, captura: { piesa: tabla[c + dk], caseta: c + dk } });
    }
  } else if (fel === "N") for (const [a, b] of SARITURI) incearca(r + a, k + b);
  else if (fel === "K") {
    for (const [a, b] of TOATE) incearca(r + a, k + b);
    for (const [drept, turn, la, turnLa, libere] of cul === "alb" ? [["K", 63, 62, 61, [61, 62]], ["Q", 56, 58, 59, [57, 58, 59]]] : [["k", 7, 6, 5, [5, 6]], ["q", 0, 2, 3, [1, 2, 3]]])
      if (P.rocade.includes(drept) && libere.every((x) => !tabla[x]) && ![c, turnLa, la].some((x) => atacata(tabla, x, dus)))
        pune(la, { rocada: { fel: turn > c ? "mica" : "mare", piesa: tabla[turn], deLa: turn, la: turnLa } });
  } else for (const [a, b] of RAZE[fel]) for (let i = 1; incearca(r + a * i, k + b * i); i++);
  return iesire;
}
const legala = (P, m) => !inSah(tablaDupa(P.tabla, m), m.culoare);
const trecereReala = (P) => P.tabla.some((p, c) => p && tipul(p) === "P" && culoarea(p) === P.rand && pseudo(P, c).some((m) => m.enPassant && legala(P, m)));

/**
 * Mutările legale ale celui la rând: toate sau, cu `deLa`, doar ale piesei de pe caseta aceea (listă goală dacă nu e a lui).
 * O mutare: { piesa, culoare, deLa, la, captura: { piesa, caseta } | null, enPassant, rocada: { fel, piesa, deLa, la } | null, transformare: piesa nouă | null }.
 * `toateTransformarile` există doar pentru numărătorile de control din test; jocul transformă numai în regină.
 */
export function mutariLegale(P, deLa = null, toateTransformarile = false) {
  const iesire = [];
  if (P.final && P.final.fel !== "mat" && P.final.fel !== "pat") return iesire;
  for (let c = 0; c < 64; c++) if ((deLa === null || c === deLa) && culoarea(P.tabla[c]) === P.rand) for (const m of pseudo(P, c, toateTransformarile)) if (legala(P, m)) iesire.push(m);
  return iesire;
}

/** Niciuna dintre părți nu mai poate da mat: rege contra rege, un singur cal, sau numai nebuni pe aceeași culoare de casete. */
export function materialInsuficient(tabla) {
  const rest = []; tabla.forEach((p, c) => { if (p && tipul(p) !== "K") rest.push([tipul(p), ((c >> 3) + c) & 1]); });
  return rest.length === 0 || (rest.length === 1 && rest[0][0] === "N") || rest.every(([t, s]) => t === "B" && s === rest[0][1]);
}
/** Pune în partidă `sah` și `final`. Matul are întâietate față de remize. */
function vezi(P) {
  P.final = null; P.sah = inSah(P.tabla, P.rand);
  if (!mutariLegale(P).length) P.final = P.sah ? { fel: "mat", castigator: cealalta(P.rand) } : { fel: "pat", castigator: null };
  else if (materialInsuficient(P.tabla)) P.final = { fel: "material", castigator: null };
  else if (P.istoric.filter((x) => x === P.istoric[P.istoric.length - 1]).length >= 3) P.final = { fel: "repetare", castigator: null };
  else if (P.jumatati >= 100) P.final = { fel: "50", castigator: null };
}

/** Mutarea în notație românească, fără semnul de șah: „Cf3”, „exd5”, „Tad1”, „e8=D”, „O-O”. Se cheamă înainte de executare. */
export function notatie(P, m, litere = LITERE) {
  if (m.rocada) return m.rocada.fel === "mica" ? "O-O" : "O-O-O";
  const t = tipul(m.piesa), la = numeCaseta(m.la), de = numeCaseta(m.deLa);
  if (t === "P") return (m.captura ? de[0] + "x" : "") + la + (m.transformare ? "=" + litere[tipul(m.transformare)] : "");
  const rude = mutariLegale(P).filter((x) => x.piesa === m.piesa && x.la === m.la && x.deLa !== m.deLa);
  const care = !rude.length ? "" : rude.every((x) => (x.deLa & 7) !== (m.deLa & 7)) ? de[0] : rude.every((x) => x.deLa >> 3 !== m.deLa >> 3) ? de[1] : de;
  return litere[t] + care + (m.captura ? "x" : "") + la;
}

/**
 * Execută o mutare: orice obiect cu { deLa, la }. Schimbă partida pe loc și întoarce mutarea completă, cu tot ce-i trebuie scenei,
 * plus `notatie` (cu + sau #), `sah` și `final`; întoarce null, fără să atingă nimic, dacă mutarea nu e legală, lipsește `deLa` sau
 * partida s-a încheiat.
 */
export function executa(P, cerere) {
  if (P.final || !Number.isInteger(cerere?.deLa)) return null;      // fără casetă de plecare, lista de mai jos ar fi a tuturor pieselor
  const m = mutariLegale(P, cerere.deLa).find((x) => x.la === cerere.la);
  if (!m) return null;
  const text = notatie(P, m), pion = tipul(m.piesa) === "P";
  P.tabla = tablaDupa(P.tabla, m);
  const pierdute = (PIERDE[m.deLa] || "") + (PIERDE[m.la] || ""), rocade = [...P.rocade].filter((d) => !pierdute.includes(d)).join("");
  const faraIntoarcere = pion || m.captura || rocade !== P.rocade;      // de aici înainte nicio poziție veche nu se mai poate repeta
  P.rocade = rocade; P.jumatati = pion || m.captura ? 0 : P.jumatati + 1;
  if (P.rand === "negru") P.numar++;
  P.rand = cealalta(P.rand);
  P.trecere = pion && Math.abs(m.la - m.deLa) === 16 ? (m.la + m.deLa) / 2 : -1;
  if (P.trecere >= 0 && !trecereReala(P)) P.trecere = -1;
  if (faraIntoarcere) P.istoric = [];
  P.istoric.push(cheiePozitie(P)); vezi(P);
  Object.assign(m, { notatie: text + (P.final?.fel === "mat" ? "#" : P.sah ? "+" : ""), sah: P.sah, final: P.final });
  P.mutari.push(m); return m;
}

/** Numărul de drumuri legale de lungime n: numărătoarea de control a generatorului. */
export function perft(P, n, toateTransformarile = true) {
  if (n === 0) return 1;
  const lista = mutariLegale(P, null, toateTransformarile); if (n === 1) return lista.length;
  let s = 0;
  for (const m of lista) {
    const pion = tipul(m.piesa) === "P", pierdute = (PIERDE[m.deLa] || "") + (PIERDE[m.la] || "");
    s += perft({ tabla: tablaDupa(P.tabla, m), rand: cealalta(P.rand), rocade: [...P.rocade].filter((d) => !pierdute.includes(d)).join(""), trecere: pion && Math.abs(m.la - m.deLa) === 16 ? (m.la + m.deLa) / 2 : -1, final: null }, n - 1, toateTransformarile);
  }
  return s;
}
