// ==== 2048 — regulile (v1, 24.12.2026) ====
// Fără DOM și fără three.js: totul se testează în Node (games/teste/2048.test.mjs). Desenul: ./2048-scena.js sau, fără WebGL, ./2048-plan.js.
// Regulile sunt cele din jocul vechi, inclusiv ordinea hazardului: întâi locul, apoi valoarea. În plus, fiecare placă are un număr al ei (`id`),
// iar `muta` spune ce a alunecat și ce s-a unit, ca scena să nu ghicească din două table.

export const N = 4;                     // tava are 4 × 4 locuri
export const CHEIE = "2048-best";       // recordul, un număr scris ca text
export const TINTA = 2048;
export const SANSA_2 = 0.9;             // 90% plăci de 2, 10% de 4
/** Locurile se numără pe rânduri, din stânga-sus: loc = rând × 4 + coloană. */
export const DIR = { UP: -N, DOWN: N, LEFT: -1, RIGHT: 1 };
const TASTE = { ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT", KeyW: "UP", KeyS: "DOWN", KeyA: "LEFT", KeyD: "RIGHT" };

/** Direcția unei taste: săgeți sau WASD după poziția pe tastatură (merge și cu Caps Lock, și pe alte așezări). `nume` = ce spune tasta (`e.key`): cu Num Lock stins, săgețile de pe blocul numeric se cunosc numai după el. */
export const dinTasta = (cod, nume) => TASTE[cod] || (/^Arrow/.test(nume) && TASTE[nume]) || null;
/** Recordul scris de jocul vechi sau de acesta; orice altceva înseamnă zero. */
export const citesteRecord = (text) => { const n = parseInt(text, 10); return Number.isFinite(n) && n > 0 ? n : 0; };

/** Recordul se poate schimba și din altă filă: rămâne mereu cel mai mare. Întoarce adevărat dacă cel al partidei trebuie scris. */
export function impaca(J, text) { const v = citesteRecord(text); if (v > J.best) { J.best = v; J.record = false; } return J.best > v; }

/** Cele patru linii ale unei direcții, fiecare începând de la marginea spre care se merge. */
const LINII = Object.fromEntries(Object.entries(DIR).map(([d, pas]) => [d, [0, 1, 2, 3].map((k) => { const cap = d === "LEFT" ? k * N : d === "RIGHT" ? k * N + N - 1 : d === "UP" ? k : k + N * (N - 1); return [0, 1, 2, 3].map((i) => cap - i * pas); })]));

/** `tabla`: 16 locuri, fiecare gol (null) sau { id, v }. */
export const stareInitiala = (best = 0) => ({ tabla: Array(N * N).fill(null), scor: 0, best, mutari: 0, record: false, castigat: false, pierdut: false, urm: 1 });

/** O placă nouă pe un loc liber. Întoarce { id, v, la } sau null când tava e plină. */
export function pune(J, rnd = Math.random) {
  const libere = []; for (let i = 0; i < N * N; i++) if (!J.tabla[i]) libere.push(i);
  if (!libere.length) return null;
  const la = libere[Math.floor(rnd() * libere.length)], v = rnd() < SANSA_2 ? 2 : 4, id = J.urm++; J.tabla[la] = { id, v }; return { id, v, la };
}
/** Partidă nouă: tava goală și două plăci. Recordul rămâne. */
export function porneste(J, rnd = Math.random) { Object.assign(J, stareInitiala(J.best), { urm: J.urm }); return [pune(J, rnd), pune(J, rnd)]; }

/** Mai există o mutare? Un loc gol sau două plăci egale alăturate. */
export function sePoate(J) {
  const t = J.tabla; for (let i = 0; i < N * N; i++) if (!t[i] || (i % N < N - 1 && t[i].v === t[i + 1]?.v) || (i < N * (N - 1) && t[i].v === t[i + N]?.v)) return true;
  return false;
}
export const ceaMaiMare = (J) => J.tabla.reduce((m, p) => Math.max(m, p?.v || 0), 0);

/**
 * O mutare. Întoarce null când nu se clintește nimic (atunci nu vine nici placă nouă), altfel:
 * { dir, alunecari: [{ id, de, la }], uniri: [{ a, b, id, v, la }], noua: { id, v, la }, puncte, castig }.
 * La o unire, `a` e placa dinspre margine, `b` cea care vine peste ea, `id` placa ieșită din foc. `castig` e adevărat o singură dată, la primul 2048.
 */
export function muta(J, dir, rnd = Math.random) {
  if (J.pierdut || !LINII[dir]) return null;
  const t = J.tabla, nou = Array(N * N).fill(null), r = { dir, alunecari: [], uniri: [], noua: null, puncte: 0, castig: false };
  for (const linie of LINII[dir]) {
    let k = 0, liber = null;            // `liber`: ultima placă așezată, dacă mai poate primi o unire
    for (const loc of linie) {
      const p = t[loc]; if (!p) continue;
      if (liber && liber.v === p.v) {   // o placă ieșită dintr-o unire nu se mai unește în aceeași mutare
        const la = linie[k - 1], c = { id: J.urm++, v: p.v * 2 }; nou[la] = c; r.uniri.push({ a: liber.id, b: p.id, id: c.id, v: c.v, la }); r.alunecari.push({ id: p.id, de: loc, la }); r.puncte += c.v; liber = null;
      } else { const la = linie[k++]; nou[la] = liber = p; if (la !== loc) r.alunecari.push({ id: p.id, de: loc, la }); }
    }
  }
  if (!r.alunecari.length) return null;
  J.tabla = nou; J.mutari++; J.scor += r.puncte; if (J.scor > J.best) { J.best = J.scor; J.record = true; }
  r.noua = pune(J, rnd); if (!J.castigat && J.tabla.some((p) => p?.v === TINTA)) J.castigat = r.castig = true;
  J.pierdut = !sePoate(J); return r;
}

/** Scorul pe înțelesul tuturor: 12 345. Spațiul nu se rupe. */
export const cifre = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
/** Un loc de pe tavă, în cuvinte. */
export const locul = (i) => `rândul ${(i >> 2) + 1}, coloana ${(i & 3) + 1}`;
/** Ce s-a întâmplat la o mutare, în cuvinte, pentru cititoarele de ecran. */
export function povestea(J, m) {
  const u = m.uniri.map((q) => q.v).sort((a, b) => b - a);
  return `${u.length ? `${u.length > 1 ? "Uniri" : "Unire"}: ${u.join(", ")}. ` : ""}${m.noua ? `Placă nouă: ${m.noua.v}, ${locul(m.noua.la)}. ` : ""}Scor ${J.scor}.`;
}
/** Tava ca text cu emoji, pentru „Trimite”: fiecare valoare are semnul ei, pe cât se poate de culoarea glazurii. */
export function tavaText(J) {
  const e = { 2: "⬜", 4: "⚪", 8: "🔵", 16: "🟨", 32: "🟦", 64: "🟥", 128: "🟪", 256: "🟩", 512: "🟫", 1024: "🔷", 2048: "⭐", 4096: "🌟", 8192: "💎", 16384: "🔮", 32768: "👑", 65536: "🏆", 131072: "🚀" };
  return [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => { const p = J.tabla[r * N + c]; return p ? e[p.v] || "🚀" : "⬛"; }).join("")).join("\n");
}
