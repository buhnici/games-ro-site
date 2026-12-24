// ==== Sudoku — regulile jocului (v1, 24.12.2026) ====
// Numai logică: fără pagină, fără desen. Căsuțele sunt numerotate 0–80, pe rânduri, de sus în jos.
// Față de jocul vechi: aceleași niveluri (35, 45, 55 de căsuțe goale) și aceleași conflicte; în plus, fiecare puzzle are o singură soluție,
// se pot face însemnări, se poate merge înapoi și înainte, iar partida și recordurile se țin minte.
// O cifră greșită față de soluție NU se arată niciodată: se marchează numai cifrele egale care se văd pe același rând, coloană sau casetă.

export const NIVELE = { usor: { goluri: 35, nume: "Ușor" }, mediu: { goluri: 45, nume: "Mediu" }, greu: { goluri: 55, nume: "Greu" } };
export const NIVEL = "usor", RECORD = "gro:sudoku:record", PARTIDA = "gro:sudoku:partida";
const TOATE = 0x1ff, rand = (i) => (i / 9) | 0, col = (i) => i % 9, cas = (i) => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);
export const RAND = rand, COL = col, CASETA = cas;

/** Cele 27 de zone: 0–8 rânduri, 9–17 coloane, 18–26 casete; fiecare e lista căsuțelor ei. */
export const ZONE = Array.from({ length: 27 }, (_, z) => Array.from({ length: 81 }, (_, i) => i).filter((i) => (z < 9 ? rand(i) === z : z < 18 ? col(i) === z - 9 : cas(i) === z - 18)));
export const zonele = (i) => [rand(i), 9 + col(i), 18 + cas(i)];
export const VECINI = Array.from({ length: 81 }, (_, i) => [...new Set(zonele(i).flatMap((z) => ZONE[z]))].filter((j) => j !== i));

/* ─── Rezolvarea: câte soluții are o tablă, cel mult `limita` ─── */
const BITI = Array.from({ length: 512 }, (_, m) => { let n = 0; for (; m; m &= m - 1) n++; return n; });
/** Caută mereu căsuța cu cele mai puține cifre posibile. `amesteca` schimbă ordinea cifrelor, ca să iasă table diferite. Tabla dată rămâne neatinsă. */
export function solutii(tabla, limita = 2, amesteca = null) {
  const r = new Uint16Array(9), c = new Uint16Array(9), b = new Uint16Array(9), t = Array.from(tabla), gol = [], gasite = [];
  for (let i = 0; i < 81; i++) { if (!t[i]) { gol.push(i); continue; } const m = 1 << (t[i] - 1); if ((r[rand(i)] | c[col(i)] | b[cas(i)]) & m) return []; r[rand(i)] |= m; c[col(i)] |= m; b[cas(i)] |= m; }
  const cauta = (n) => {
    if (!n) { gasite.push(t.slice()); return gasite.length >= limita; }
    let best = -1, liber = 0, cate = 10;
    for (let k = 0; k < n; k++) { const i = gol[k], m = TOATE & ~(r[rand(i)] | c[col(i)] | b[cas(i)]), q = BITI[m]; if (q < cate) { cate = q; best = k; liber = m; if (q < 2) break; } }
    if (!cate) return false;
    const i = gol[best], R = rand(i), C = col(i), B = cas(i); gol[best] = gol[n - 1]; gol[n - 1] = i;
    const cifre = []; for (let v = 1; v < 10; v++) if (liber & (1 << (v - 1))) cifre.push(v); if (amesteca) amestec(cifre, amesteca);
    let gata = false;
    for (const v of cifre) { const m = 1 << (v - 1); t[i] = v; r[R] |= m; c[C] |= m; b[B] |= m; gata = cauta(n - 1); t[i] = 0; r[R] &= ~m; c[C] &= ~m; b[B] &= ~m; if (gata) break; }
    gol[n - 1] = gol[best]; gol[best] = i; return gata;
  };
  cauta(gol.length); return gasite;
}
function amestec(l, rnd) { for (let i = l.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }

/**
 * Un puzzle cu o singură soluție. Golește căsuțele pe rând, la întâmplare, și o pune la loc pe cea fără de care ar apărea a doua soluție.
 * Dacă o tablă nu ajunge la câte goluri cere nivelul, încearcă alta; după `timp` milisecunde o ia pe cea mai golită (unicitatea nu se sacrifică).
 */
export function genereaza(goluri, rnd = Math.random, { timp = 120, ceas = () => performance.now() } = {}) {
  const t0 = ceas(); let best = null;
  for (let k = 0; k < 60; k++) {
    const sol = solutii(new Array(81).fill(0), 1, rnd)[0], t = sol.slice(); let n = 0;
    for (const i of amestec(Array.from({ length: 81 }, (_, i) => i), rnd)) { if (n === goluri) break; const v = t[i]; t[i] = 0; if (solutii(t).length === 1) n++; else t[i] = v; }
    if (!best || n > best.goluri) best = { date: t, sol, goluri: n, incercari: k + 1 };
    if (best.goluri === goluri || ceas() - t0 > timp) break;
  }
  return best;
}

/* ─── Partida ─── */
/** `val` ține toate cifrele de pe pânză, `date` numai pe cele date; `note` are câte un bit pentru fiecare cifră însemnată. */
const partida = (nivel, date, sol) => ({ nivel, date: Array.from(date), sol, val: Array.from(date), note: new Array(81).fill(0), secunde: 0, istoric: [], pas: 0, gata: false });
export const creeazaPartida = (nivel = NIVEL, rnd = Math.random, opt) => { const p = genereaza(NIVELE[nivel].goluri, rnd, opt); return partida(nivel, p.date, p.sol); };
export const esteData = (J, i) => J.date[i] > 0;

/** Căsuțele care se bat: orice două cifre egale de pe același rând, coloană sau casetă, amândouă, și cele date. Exact ca în jocul vechi. */
export function conflicte(val) {
  const s = new Set();
  for (const z of ZONE) for (let a = 0; a < 9; a++) if (val[z[a]]) for (let b = a + 1; b < 9; b++) if (val[z[a]] === val[z[b]]) { s.add(z[a]); s.add(z[b]); }
  return s;
}
/** Zonele încheiate: nouă cifre diferite și nimic care să se bată în ele. NU se compară cu soluția: altfel chenarul lipsă ar trăda o greșeală ascunsă. */
export function incheiate(val, conf = conflicte(val)) { const s = new Set(); ZONE.forEach((z, k) => { if (z.every((i) => val[i] && !conf.has(i))) s.add(k); }); return s; }
/** Câte bucăți mai sunt de pus din fiecare cifră (indicele 0 e cifra 1). */
export const ramase = (val) => { const n = new Array(9).fill(9); for (const v of val) if (v) n[v - 1]--; return n.map((x) => Math.max(0, x)); };
export const goale = (J) => J.val.reduce((n, v) => n + !v, 0);

/** O mutare: căsuța, cifra și însemnările dinainte și de după, plus vecinele din care se șterge însemnarea cifrei puse. */
function fa(J, m) { J.istoric.length = J.pas; J.istoric.push(m); J.pas++; aplica(J, m, 1); return m; }
function aplica(J, m, spre) {
  J.val[m.i] = spre > 0 ? m.v1 : m.v0; J.note[m.i] = spre > 0 ? m.n1 : m.n0;
  for (const j of m.sterse) J.note[j] = spre > 0 ? J.note[j] & ~m.bit : J.note[j] | m.bit;
  J.gata = !J.val.includes(0) && !conflicte(J.val).size;
}
/** Pune cifra `v` în căsuța `i`. Întoarce mutarea sau null, dacă nu se schimbă nimic (căsuță dată, aceeași cifră, partidă încheiată). */
export function pune(J, i, v) {
  if (J.gata || !(i >= 0 && i < 81) || !(v >= 1 && v <= 9) || esteData(J, i) || J.val[i] === v) return null; const bit = 1 << (v - 1);
  return fa(J, { i, v0: J.val[i], v1: v, n0: J.note[i], n1: 0, bit, sterse: VECINI[i].filter((j) => J.note[j] & bit) });
}
/** Șterge cifra; dacă nu e nicio cifră, șterge însemnările. */
export function sterge(J, i) { if (J.gata || !(i >= 0 && i < 81) || esteData(J, i) || (!J.val[i] && !J.note[i])) return null; return fa(J, { i, v0: J.val[i], v1: 0, n0: J.note[i], n1: 0, bit: 0, sterse: [] }); }
/** Pune sau scoate o însemnare; numai într-o căsuță goală. */
export function insemneaza(J, i, v) { if (J.gata || !(i >= 0 && i < 81) || !(v >= 1 && v <= 9) || J.val[i]) return null; return fa(J, { i, v0: 0, v1: 0, n0: J.note[i], n1: J.note[i] ^ (1 << (v - 1)), bit: 0, sterse: [] }); }
export function inapoi(J) { if (J.gata || !J.pas) return null; const m = J.istoric[--J.pas]; aplica(J, m, -1); return m; }
export function inainte(J) { if (J.gata || J.pas >= J.istoric.length) return null; const m = J.istoric[J.pas++]; aplica(J, m, 1); return m; }
/** Săgețile: căsuța vecină, fără să treacă de margine. */
export const muta = (i, dr, dc) => Math.min(8, Math.max(0, rand(i) + dr)) * 9 + Math.min(8, Math.max(0, col(i) + dc));
export const cifreNote = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => m & (1 << (v - 1)));

/* ─── Ce se ține minte ─── */
export const timp = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
/** Un pas al cronometrului, o zecime de secundă, rotunjit: altfel zecimile adunate ar da 59,999 și ceasul ar arăta o secundă înapoi. */
export const trece = (J) => (J.secunde = Math.round(J.secunde * 10 + 1) / 10);
/** Cel mult atâtea secunde pot trece între două cadre ca să se pună la socoteală. Peste, calculatorul a dormit sau fila a înghețat, iar timpul acela nu a fost de joc. */
export const SALT = 3;
/**
 * Cronometrul partidei: adună timpul adevărat dintre cadre, oricât de rare, și îl dă în pași de o zecime (`trece`), deci timpii și recordurile se citesc ca înainte.
 * `bate(J, acum)`, cu `acum` în milisecunde, la fiecare cadru în care se joacă; întoarce câți pași a dat. `sta()` când nu se joacă: ce trece până la bătaia următoare nu se adună.
 */
export function creeazaCeas() {
  let ultim = null, rest = 0;
  return {
    bate(J, acum) { const dt = ultim === null ? 0 : (acum - ultim) / 1000; ultim = acum; if (!(dt > 0 && dt <= SALT)) return 0; let n = 0; for (rest += dt; rest >= 0.1 - 1e-9; rest -= 0.1) { trece(J); n++; } return n; },
    sta() { ultim = null; },
  };
}
export const scrie = (J) => JSON.stringify({ v: 1, nivel: J.nivel, date: J.date.join(""), val: J.val.join(""), note: J.note, sec: Math.floor(J.secunde) });
/** Partida salvată, sau null dacă textul nu e o partidă începută și bună. Soluția se recalculează, deci o salvare stricată nu poate da o tablă fără ieșire. */
export function citeste(text) {
  try {
    const p = JSON.parse(text); if (p?.v !== 1 || !Object.hasOwn(NIVELE, p.nivel) || !/^\d{81}$/.test(p.date) || !/^\d{81}$/.test(p.val)) return null;
    const date = [...p.date].map(Number), val = [...p.val].map(Number), s = solutii(date); if (s.length !== 1 || date.some((v, i) => v && val[i] !== v)) return null;
    const J = partida(p.nivel, date, s[0]); J.val = val; J.note = Array.from({ length: 81 }, (_, i) => (val[i] ? 0 : (p.note?.[i] | 0) & TOATE)); J.secunde = Math.min(359999, Math.max(0, Number(p.sec) || 0));
    return !val.includes(0) && !conflicte(val).size ? null : J;
  } catch { return null; }
}
export function citesteRecorduri(text) { let p = null; try { p = JSON.parse(text); } catch { /* nimic salvat încă */ } const r = {}; for (const n of Object.keys(NIVELE)) if (Number.isFinite(p?.[n]) && p[n] > 0) r[n] = Math.floor(p[n]); return r; }
/** Recordurile din pagină împreună cu cele salvate (poate din altă filă): la fiecare nivel rămâne timpul mai bun. */
export function recorduriImpreuna(a, b) { const r = { ...a }; for (const n in b) r[n] = r[n] ? Math.min(r[n], b[n]) : b[n]; return r; }
/** Pune timpul între recorduri; întoarce lista nouă dacă e cel mai bun pe nivelul lui, altfel null. */
export const recordNou = (rec, nivel, sec) => { const s = Math.max(1, Math.floor(sec)); return rec[nivel] && rec[nivel] <= s ? null : { ...rec, [nivel]: s }; };
