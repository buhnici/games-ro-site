// ==== Minesweeper — regulile jocului (v1, 24.12.2026) ====
// Numai logică: fără pagină, fără desen. Căsuțele sunt numerotate pe rânduri, de sus în jos: i = rând × coloane + coloană.
// Regulile sunt cele din jocul vechi: aceleași trei mărimi, prima căsuță și vecinele ei sunt sigure, o căsuță fără pungi în jur deschide zona, felinarul oprește
// spargerea și nu e deschis de zonă, cronometrul pornește la prima spargere și se oprește la 999. În plus: `vecinii` (o cifră cu destule felinare deschide
// vecinele rămase) și cel mai bun timp pe fiecare mărime.

export const MARIMI = {
  easy: { ran: 9, col: 9, pungi: 10, nume: "Ușor" },
  medium: { ran: 16, col: 16, pungi: 40, nume: "Mediu" },
  hard: { ran: 16, col: 30, pungi: 99, nume: "Greu" },
};
export const MARIME = "easy", RECORD = "gro:minesweeper:record", ALEASA = "gro:minesweeper:marime", MAXIM = 999;
export const INTREAGA = 0, MARCATA = 1, SPARTA = 2;

/** Vecinele fiecărei căsuțe, pentru o tablă de `ran` × `col`. */
export function vecinatati(ran, col) {
  return Array.from({ length: ran * col }, (_, i) => { const r = (i / col) | 0, c = i % col, v = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && r + a >= 0 && r + a < ran && c + b >= 0 && c + b < col) v.push((r + a) * col + c + b); return v; });
}

/** O tablă nouă. Pungile nu sunt puse încă: se pun la prima spargere, departe de ea. */
export function creeazaPartida(marime = MARIME, rnd = Math.random) {
  const { ran, col, pungi } = MARIMI[marime], n = ran * col;
  return { marime, ran, col, pungi, n, rnd, vec: vecinatati(ran, col), punga: new Uint8Array(n), cifra: new Int8Array(n), stare: new Uint8Array(n), felinare: 0, ramase: n - pungi, inceputa: false, gata: "", lovite: [], secunde: 0, pasi: 0 };
}

/** Pune pungile, oriunde în afară de `i` și de vecinele ei, apoi numără. Aceeași tragere la sorți ca în jocul vechi. */
export function punePungile(J, i) {
  const r0 = (i / J.col) | 0, c0 = i % J.col;
  for (let k = 0; k < J.pungi; ) { const r = Math.floor(J.rnd() * J.ran), c = Math.floor(J.rnd() * J.col), j = r * J.col + c; if (J.punga[j] || (Math.abs(r - r0) <= 1 && Math.abs(c - c0) <= 1)) continue; J.punga[j] = 1; k++; }
  numara(J); J.inceputa = true;
}
export function numara(J) { for (let j = 0; j < J.n; j++) J.cifra[j] = J.punga[j] ? -1 : J.vec[j].reduce((s, v) => s + J.punga[v], 0); }

/** Deschide căsuțele din `de` și zonele lor goale. Întoarce [căsuța, la câți pași de atingere], în ordinea în care s-au deschis. */
function deschide(J, de) {
  const coada = de.map((i) => [i, 0]), deschise = [];
  for (let k = 0; k < coada.length; k++) { const [i, p] = coada[k]; if (J.stare[i] !== INTREAGA || J.punga[i]) continue; J.stare[i] = SPARTA; J.ramase--; deschise.push([i, p]); if (!J.cifra[i]) for (const v of J.vec[i]) if (J.stare[v] === INTREAGA) coada.push([v, p + 1]); }
  return deschise;
}

/** Sparge o listă de căsuțe întregi. Dacă sub vreuna e o pungă, partida e pierdută și se dezvelesc toate. */
function loveste(J, lista) {
  J.pasi++; const lovite = lista.filter((i) => J.punga[i]);
  if (lovite.length) { J.gata = "pierdut"; J.lovite = lovite; J.gresite = []; for (let j = 0; j < J.n; j++) { if (J.stare[j] === MARCATA && !J.punga[j]) J.gresite.push(j); if (J.punga[j]) J.stare[j] = SPARTA; } return { fel: "gaz", lovite, deschise: [], gresite: J.gresite }; }
  const deschise = deschide(J, lista); if (!J.ramase) J.gata = "castigat"; return { fel: J.gata ? "castig" : "spart", lovite, deschise };
}

/** Sparge o căsuță. Întoarce null dacă nu are ce: e marcată, e spartă deja sau partida s-a încheiat. */
export function sparge(J, i) { if (J.gata || J.stare[i] !== INTREAGA) return null; if (!J.inceputa) punePungile(J, i); return loveste(J, [i]); }

/** Pune sau ia felinarul. Merge și înainte de prima spargere. */
export function marcheaza(J, i) { if (J.gata || J.stare[i] === SPARTA) return null; const pus = J.stare[i] === INTREAGA; J.stare[i] = pus ? MARCATA : INTREAGA; J.felinare += pus ? 1 : -1; J.pasi++; return { fel: pus ? "pus" : "luat", i }; }

/** Vecinele care s-ar deschide la apăsarea pe o cifră: numai dacă are în jur exact atâtea felinare. */
export function deDeschis(J, i) { if (J.gata || J.stare[i] !== SPARTA || J.cifra[i] < 1) return []; const v = J.vec[i]; return v.filter((k) => J.stare[k] === MARCATA).length === J.cifra[i] ? v.filter((k) => J.stare[k] === INTREAGA) : []; }
export function vecinii(J, i) { const l = deDeschis(J, i); return l.length ? loveste(J, l) : null; }

/** Câte pungi au rămas nemarcate; niciodată sub zero, ca în jocul vechi. */
export const deMarcat = (J) => Math.max(0, J.pungi - J.felinare);
export const merge = (J) => J.inceputa && !J.gata;
/** Timpul: secunde întregi de la prima spargere, cel mult 999. */
export const timp = (s) => String(Math.min(MAXIM, Math.floor(s + 1e-6))).padStart(3, "0");
export const secunde = (J) => Math.min(MAXIM, Math.floor(J.secunde + 1e-6));

/** Cele mai bune timpuri, din ce era ținut minte; ce nu se înțelege se ignoră. */
export function citesteRecorduri(text) { const r = {}; try { const o = JSON.parse(text); for (const k of Object.keys(MARIMI)) if (Number.isInteger(o?.[k]) && o[k] >= 0 && o[k] <= MAXIM) r[k] = o[k]; } catch { /* nimic sau stricat */ } return r; }
/** Recordurile după un câștig, dacă timpul e mai bun; altfel null. */
export const recordNou = (r, marime, s) => (r[marime] === undefined || s < r[marime] ? { ...r, [marime]: s } : null);
