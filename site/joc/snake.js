// ==== Snake — regulile (v1, 24.12.2026) ====
// Fără DOM și fără three.js: totul se testează în Node (games/teste/snake.test.mjs). Desenul: ./snake-scena.js.
// Regulile sunt cele din jocul vechi, inclusiv amănuntele: întoarcerea se verifică față de direcția aplicată, o comandă greșită se poate îndrepta
// până la pas, iar căsuța din care tocmai pleacă vârful cozii încă omoară. Nou e un singur lucru: două viraje cerute în același pas se fac pe rând, nu se pierd.

export const N = 20;                    // terenul are 20 × 20 de căsuțe
export const PAS_MS = 120;              // un pas la 120 ms, de la primul până la ultimul fruct
export const CHEIE = "snake-best";      // recordul, un număr scris ca text
export const DIR = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };
const OPUS = { UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT" };
const TASTE = { ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT", KeyW: "UP", KeyS: "DOWN", KeyA: "LEFT", KeyD: "RIGHT" };

/** Direcția unei taste: săgeți sau WASD după poziția pe tastatură (merge și cu Caps Lock, și pe alte așezări). `nume` = `e.key`: după el se recunosc săgețile de pe blocul numeric, când Num Lock e stins. */
export const dinTasta = (cod, nume) => TASTE[cod] || (/^Arrow/.test(nume) && TASTE[nume]) || null;
/** Recordul scris de jocul vechi sau de acesta; orice altceva înseamnă zero. */
export const citesteRecord = (text) => { const n = parseInt(text, 10); return Number.isFinite(n) && n > 0 ? n : 0; };

/** Un loc liber la întâmplare. Jocul vechi se bloca pe tabla plină; aici întoarce null. */
export function fructNou(sarpe, rnd = Math.random) {
  if (sarpe.length >= N * N) return null;
  const ocupat = new Set(sarpe.map((c) => c.y * N + c.x));
  for (let i = 0; i < 4000; i++) { const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N); if (!ocupat.has(y * N + x)) return { x, y }; }
  const libere = []; for (let k = 0; k < N * N; k++) if (!ocupat.has(k)) libere.push(k);
  const k = libere[Math.floor(rnd() * libere.length)]; return { x: k % N, y: Math.floor(k / N) };
}

/** Starea de dinainte de Start: șarpele în (10,10), spre dreapta, fructul în (15,10). */
export function stareInitiala(best = 0) {
  return { sarpe: [{ x: 10, y: 10 }], dir: "RIGHT", urmDir: "RIGHT", dupa: null, fruct: { x: 15, y: 10 }, scor: 0, best, merge: false, mort: false, plin: false, record: false,
    pasi: 0, crescut: false, urma: [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }] };   // `crescut` și `urma` (căsuțele părăsite de coadă) sunt doar pentru desen
}
/** Start și reluare: ca în jocul vechi, fructul se trage din nou la fiecare pornire. */
export function porneste(J, rnd = Math.random) {
  Object.assign(J, stareInitiala(J.best), { merge: true }); J.fruct = fructNou(J.sarpe, rnd); return J;
}
/**
 * Cere o direcție. Întoarcerea pe loc nu se poate. Dacă în pasul ăsta s-a cerut deja un viraj, comanda nouă fie îl îndreaptă (sus, apoi jos: rămâne jos, ca în jocul vechi),
 * fie așteaptă pasul următor (sus, apoi stânga: întâi sus, apoi stânga). Se țin minte cel mult două; întoarce fals când comanda nu schimbă nimic.
 */
export function cere(J, d) {
  if (!DIR[d]) return false; const u = J.urmDir;
  if (u === J.dir) { if (d === OPUS[J.dir]) return false; J.urmDir = d; return true; }   // niciun viraj în așteptare
  if (d === u) { J.dupa = null; return true; }
  if (d !== OPUS[u]) { J.dupa = d; return true; }
  if (J.dupa) return false;
  J.urmDir = d; return true;
}
/** Un pas de joc. Întoarce ce s-a întâmplat: "mers", "mancat", "mort", "plin" sau null dacă jocul nu merge. */
export function pas(J, rnd = Math.random) {
  if (!J.merge || J.mort) return null;
  J.dir = J.urmDir; J.urmDir = J.dupa || J.dir; J.dupa = null;
  const [dx, dy] = DIR[J.dir], x = J.sarpe[0].x + dx, y = J.sarpe[0].y + dy;
  if (x < 0 || x >= N || y < 0 || y >= N || J.sarpe.slice(1).some((c) => c.x === x && c.y === y)) return incheie(J, "mort");
  const mancat = x === J.fruct.x && y === J.fruct.y;
  J.sarpe.unshift({ x, y }); J.pasi++; J.crescut = mancat;
  if (!mancat) { J.urma.unshift(J.sarpe.pop()); J.urma.length = 3; return "mers"; }
  J.scor++; J.fruct = fructNou(J.sarpe, rnd);
  return J.fruct ? "mancat" : incheie(J, "plin");
}
function incheie(J, fel) {
  J.merge = false; J.mort = fel === "mort"; J.plin = fel === "plin"; J.record = J.scor > J.best;
  if (J.record) J.best = J.scor;
  return fel;
}

/* ─── Fructele: doar înfățișare, nu schimbă regulile ─── */
/** Numele fructelor: [unul, mai multe]. */
export const FRUCTE = { capsuna: ["o căpșună", "căpșuni"], cirese: ["o cireașă", "cireșe"], caisa: ["o caisă", "caise"], piersica: ["o piersică", "piersici"], para: ["o pară", "pere"], pruna: ["o prună", "prune"], mar: ["un măr", "mere"], strugure: ["un strugure", "struguri"], gutuie: ["o gutuie", "gutui"] };
/** Ce se coace (sau ce e în cămară) în luna dată, 1–12. */
export const sezon = (luna) => (luna >= 4 && luna <= 6 ? ["capsuna", "cirese", "caisa"] : luna === 7 || luna === 8 ? ["caisa", "pruna", "piersica", "para"] : ["mar", "strugure", "para", "pruna", "gutuie"]);
/** Al câtelea fruct e de ce fel: sezonul se repetă în aceeași ordine. */
export const felFruct = (i, luna) => { const s = sezon(luna); return s[i % s.length]; };
/** „3 mere, 2 struguri și o pară”. */
export function recolta(scor, luna) {
  const n = new Map(); for (let i = 0; i < scor; i++) { const f = felFruct(i, luna); n.set(f, (n.get(f) || 0) + 1); }
  const p = [...n].map(([f, c]) => (c === 1 ? FRUCTE[f][0] : `${c}${c % 100 === 0 || c % 100 > 19 ? " de" : ""} ${FRUCTE[f][1]}`));
  return p.length < 2 ? p.join("") : `${p.slice(0, -1).join(", ")} și ${p[p.length - 1]}`;
}
