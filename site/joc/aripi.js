// Aripi: regulile, fără DOM. Lumea are 400 × 600, cu y în jos; un pas ține 1/60 dintr-o secundă. Comparate pas cu pas cu jocul vechi în games/teste/aripi.test.mjs.

export const LUME = { l: 400, h: 600 }, BARZA = { x: 80, raza: 16, y: 300 }, TRECERE = 160, LATIME = 60, DES = 90, MERS = 3, CADERE = 0.5, BATAIE = -9;
/** Ce s-a întâmplat într-un pas; se adună, ca să nu se facă un obiect nou la fiecare. */
export const NOU = 1, PUNCT = 2, GATA = 4;

export const stareInitiala = (best = 0) => ({ stare: "start", y: BARZA.y, yv: BARZA.y, vy: 0, vyv: 0, pasi: 0, scor: 0, best, record: false, sus: [], primul: 0, trecute: 0, cauza: null });

/** Recordul din jocul vechi: un număr scris ca text, citit cu parseInt. Ce nu e număr înseamnă fără record. */
export function citesteRecord(text) { const n = parseInt(text, 10); return Number.isFinite(n) && n > 0 ? n : 0; }

/** Unde e obstacolul `i` după `t` pași. Apare la pasul 90 · (i + 1), la x = 400, și se mută chiar în pasul acela; înainte de asta, aceeași linie spune de unde vine. */
export const xLa = (i, t) => LUME.l + DES * MERS * (i + 1) - MERS * (t + 1);
/** Marginea de sus a trecerii `i`. Se trage la sorți o singură dată pentru fiecare, în ordine, deci același șir aleator dă aceleași treceri ca înainte, chiar dacă imaginea întreabă mai devreme. */
export function susLa(J, i, hazard = Math.random) { while (J.sus.length <= i) J.sus.push(60 + 320 * hazard()); return J.sus[i]; }

/** Prima atingere: partidă nouă, iar atingerea e deja o bătaie. */
export function porneste(J) { J.stare = "joc"; J.y = J.yv = BARZA.y; J.vy = J.vyv = BATAIE; J.pasi = J.scor = J.primul = J.trecute = 0; J.sus = []; J.record = false; J.cauza = null; return J; }
export function bate(J) { if (J.stare !== "joc") return false; J.vy = BATAIE; return true; }

/** Obstacolele aflate acum în joc, cum le ținea codul vechi: { x, sus, trecut }. Pentru teste și pentru robot. */
export function obstacole(J) { const o = []; for (let i = J.primul; i < Math.floor(J.pasi / DES); i++) o.push({ x: xLa(i, J.pasi), sus: J.sus[i], trecut: i < J.trecute }); return o; }

/** Un pas. Ordinea e cea veche: viteză, poziție, obstacol nou, mutare și punctaj, curățare, lovire. */
export function pas(J, hazard = Math.random) {
  if (J.stare !== "joc") return 0; let ce = 0; const r = BARZA.raza;
  J.yv = J.y; J.vyv = J.vy; J.vy += CADERE; J.y += J.vy; J.pasi++;
  const cate = Math.floor(J.pasi / DES); if (J.pasi % DES === 0) { susLa(J, cate - 1, hazard); ce |= NOU; }
  while (J.trecute < cate && xLa(J.trecute, J.pasi) + LATIME < BARZA.x) { J.trecute++; J.scor++; ce |= PUNCT; }
  while (J.primul < cate && xLa(J.primul, J.pasi) <= -LATIME) J.primul++;
  if (J.y - r < 0) J.cauza = "tavan"; else if (J.y + r > LUME.h) J.cauza = "pamant";
  for (let i = J.primul; i < cate; i++) { const x = xLa(i, J.pasi); if (BARZA.x + r <= x || BARZA.x - r >= x + LATIME) continue; if (J.y - r < J.sus[i]) J.cauza ??= "salcie"; else if (J.y + r > J.sus[i] + TRECERE) J.cauza ??= "plop"; if (J.cauza) J.lovit = i; }
  if (J.cauza) { J.stare = "final"; if (J.scor > J.best) { J.best = J.scor; J.record = true; } ce |= GATA; }
  return ce;
}
