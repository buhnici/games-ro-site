// ==== Blocuri — regulile (v1, 24.12.2026) ====
// Fără DOM și fără three.js: totul se testează în Node (games/teste/blocuri.test.mjs). Desenul: ./blocuri-scena.js sau, fără WebGL, ./blocuri-plan.js.
// Regulile sunt cele din jocul vechi, cu tot cu ordinea hazardului: puțul 10 × 20, rotirea care ține colțul din stânga-sus, căderea care nu lipește piesa
// (se lipește abia la pasul următor, deci mai poate aluneca), 0/100/300/500/800 × nivel și un pas la max(80, 600 − 50 × nivel) milisecunde.
// O singură adăugire: când rotirea nu încape numai din cauza peretelui, piesa se trage spre stânga cât trebuie.

export const COL = 10, RAND = 20;
export const CHEIE = "gro:blocuri:record";
export const PUNCTE = [0, 100, 300, 500, 800];
/** În ordinea în care le trage hazardul. `sir` e scris de sus în jos; materialul fiecărei forme e același peste tot. */
export const FORME = [
  { nume: "I", material: "arama", spus: "bara de aramă", sir: [[1, 1, 1, 1]] },
  { nume: "O", material: "smalt", spus: "pătratul de smalț", sir: [[1, 1], [1, 1]] },
  { nume: "T", material: "lut", spus: "piesa de lut", sir: [[0, 1, 0], [1, 1, 1]] },
  { nume: "S", material: "stejar", spus: "piesa de stejar", sir: [[0, 1, 1], [1, 1, 0]] },
  { nume: "Z", material: "os", spus: "piesa de os", sir: [[1, 1, 0], [0, 1, 1]] },
  { nume: "J", material: "piatra", spus: "piesa de piatră", sir: [[1, 0, 0], [1, 1, 1]] },
  { nume: "L", material: "sticla", spus: "piesa de sticlă", sir: [[0, 0, 1], [1, 1, 1]] },
];
const roata = (r) => Array.from({ length: r[0].length }, (_, t) => Array.from({ length: r.length }, (_, i) => r[r.length - 1 - i][t]));   // un sfert de tură, ca acul ceasului
/** Pozițiile distincte ale fiecărei forme: I, S și Z au două, O una, T, J și L patru. */
export const ROTIRI = FORME.map(({ sir }) => { const l = [sir]; for (let q = roata(sir); JSON.stringify(q) !== JSON.stringify(sir); q = roata(q)) l.push(q); return l; });
/** Căsuțele unei forme ca perechi [coloană, rând], cu rândul numărat de sus. */
const CASUTE = ROTIRI.map((l) => l.map((m) => m.flatMap((r, y) => r.flatMap((v, x) => (v ? [[x, y]] : [])))));

/** Milisecunde între doi pași ai piesei. */
export const interval = (nivel) => Math.max(80, 600 - 50 * nivel);
export const nivelul = (linii) => Math.floor(linii / 10) + 1;
/** Recordul scris de joc; orice altceva înseamnă zero. */
export const citesteRecord = (text) => { const n = parseInt(text, 10); return Number.isFinite(n) && n > 0 ? n : 0; };

const goala = () => Array.from({ length: RAND }, () => Array(COL).fill(null));
export const stareInitiala = (best = 0) => ({ tabla: goala(), crt: null, urm: null, scor: 0, linii: 0, nivel: 1, best, record: false, gata: false, pasi: 0, ceas: 0, piese: 0, facute: FORME.map(() => 0), randNou: 0 });

/** Căsuțele piesei pe tablă: [x, y, rândul din piesă numărat de jos]. */
export const casute = (p, x = p.x, y = p.y, k = p.k) => { const h = ROTIRI[p.f][k].length; return CASUTE[p.f][k].map(([a, b]) => [x + a, y + b, h - 1 - b, a]); };
export const latime = (p) => ROTIRI[p.f][p.k][0].length;
export const inaltime = (p) => ROTIRI[p.f][p.k].length;

/** Încape piesa mutată cu (dx, dy), eventual în altă poziție? */
export function incape(J, p, dx = 0, dy = 0, k = p.k) {
  for (const [a, b] of CASUTE[p.f][k]) { const x = p.x + a + dx, y = p.y + b + dy; if (x < 0 || x >= COL || y >= RAND || (y >= 0 && J.tabla[y][x])) return false; }
  return true;
}

/** O piesă nouă, din hazard. `v` = care din cele două înfățișări ale ei, pe rând, ca două la fel să nu stea alături. */
function trage(J, rnd) { const f = Math.floor(rnd() * FORME.length); return { id: ++J.piese, f, k: 0, x: 4, y: 0, v: J.facute[f]++ % 2 }; }
/** Partidă nouă. Recordul rămâne, iar numerotarea pieselor continuă, ca scena să nu încurce o piesă nouă cu una veche. */
export function porneste(J, rnd = Math.random) { const { best, piese } = J; Object.assign(J, stareInitiala(best), { piese }); J.crt = trage(J, rnd); J.urm = trage(J, rnd); J.ceas = interval(1); return J; }

/** Un pas la stânga sau la dreapta. */
export function muta(J, dx) { if (J.gata || !J.crt || !incape(J, J.crt, dx, 0)) return false; J.crt.x += dx; return true; }
/** Un rând în jos, la cererea jucătorului. Nu lipește piesa și nu schimbă ritmul. */
export function coboara(J) { if (J.gata || !J.crt || !incape(J, J.crt, 0, 1)) return false; J.crt.y++; return true; }
/** Sfert de tură. Întoarce null dacă nu se poate, altfel { impins } = câte căsuțe a fost trasă de lângă perete. */
export function roteste(J, { perete = true } = {}) {
  const p = J.crt; if (J.gata || !p) return null;
  const n = ROTIRI[p.f].length, k = (p.k + 1) % n; if (n === 1) return null;
  if (incape(J, p, 0, 0, k)) { p.k = k; return { impins: 0 }; }
  const dx = Math.min(0, COL - (p.x + ROTIRI[p.f][k][0].length)); if (!perete || !dx || !incape(J, p, dx, 0, k)) return null;
  p.x += dx; p.k = k; return { impins: dx };
}
/** Câte rânduri mai are piesa până jos. */
export function pana(J, p = J.crt) { let d = 0; while (incape(J, p, 0, d + 1)) d++; return d; }
/** Cădere: piesa ajunge jos, dar se lipește abia la pasul următor. Întoarce câte rânduri a căzut. */
export function cade(J) { if (J.gata || !J.crt) return 0; const d = pana(J); J.crt.y += d; return d; }

/**
 * Un pas al jocului. Întoarce ce s-a întâmplat, ca scena și sunetul să nu ghicească:
 * { tip: "pas" } sau { tip: "asezare", piesa, celule, linii: [rândurile pline, de sus în jos], randuri: [conținutul lor], inainte: tabla cu piesa așezată, puncte, nivelNou, gata }.
 */
export function pas(J, rnd = Math.random) {
  if (J.gata || !J.crt) return null; J.pasi++;
  if (incape(J, J.crt, 0, 1)) { J.crt.y++; return { tip: "pas" }; }
  const p = J.crt, piesa = { id: p.id, f: p.f, k: p.k, v: p.v }, t = J.tabla.map((r) => [...r]), celule = [];
  for (const [x, y, r, a] of casute(p)) { celule.push([x, y]); if (y >= 0) t[y][x] = { p: piesa, r, a }; }
  const linii = []; t.forEach((r, y) => { if (r.every(Boolean)) linii.push(y); });
  const n = linii.length, puncte = PUNCTE[n] * J.nivel, nivel = J.nivel;
  J.tabla = n ? [...Array.from({ length: n }, () => Array(COL).fill(null)), ...t.filter((_, y) => !linii.includes(y))] : t;
  J.linii += n; J.scor += puncte; J.nivel = nivelul(J.linii); if (J.scor > J.best) { J.best = J.scor; J.record = true; }
  J.crt = J.urm; J.urm = trage(J, rnd); J.gata = !incape(J, J.crt);
  return { tip: "asezare", piesa: { ...piesa, x: p.x, y: p.y }, celule, linii, randuri: linii.map((y) => t[y]), inainte: t, puncte, nivelNou: J.nivel > nivel ? J.nivel : 0, gata: J.gata };
}
/** Trece timpul: `ms` milisecunde de joc. Întoarce evenimentele, în ordine. Ca în jocul vechi, tastele nu mută ceasul, iar ritmul se socotește după fiecare pas, cu nivelul de atunci. */
export function trece(J, ms, rnd = Math.random) {
  const e = []; if (J.gata || !J.crt) return e; J.ceas -= ms;
  while (J.ceas <= 1e-6 && !J.gata) { e.push(pas(J, rnd)); J.ceas += interval(J.nivel); }
  return e;
}

/**
 * Bucățile de pe tablă: [{ p, r0, r1, x, y }]. O linie făcută taie piesele, deci un rest e un șir de rânduri vecine dintr-o piesă întreagă.
 * (x, y) = căsuța în care ar sta colțul din stânga-jos al piesei întregi, cu y numărat de sus.
 */
export function bucati(tabla) {
  const l = [], deschise = new Map();
  for (let y = RAND - 1; y >= 0; y--) for (let x = 0; x < COL; x++) {
    const c = tabla[y][x]; if (!c) continue; const k = `${c.p.id}:${y + c.r}`, b = deschise.get(k);   // y + r e același pentru toată bucata; după o tăietură se schimbă
    if (!b) { const n = { p: c.p, r0: c.r, r1: c.r, x: x - c.a, y: y + c.r }; deschise.set(k, n); l.push(n); } else if (c.r > b.r1) b.r1 = c.r;
  }
  return l;
}
/** Cât de sus a ajuns grămada, în rânduri. */
export const inaltimea = (J) => { const y = J.tabla.findIndex((r) => r.some(Boolean)); return y < 0 ? 0 : RAND - y; };
/** Cât de aproape e sfârșitul: 0 cât grămada e sub 13 rânduri, 1 de la 18. Se simte din lumină și din sunet. */
export const pericolul = (J) => { const h = inaltimea(J); return Math.max(0, Math.min(1, (h - 13) / 5)); };

/* ─── Tasta ținută apăsat: repetarea o face jocul, nu sistemul ─── */
export const REPETARE = { lateral: [170, 50], jos: [120, 45] };   // [până la prima repetare, între repetări], în milisecunde
/** `fa(comanda)` = "stanga", "dreapta" sau "jos". O apăsare face mereu un pas pe loc; repetarea merge cu timpul jocului, deci se oprește odată cu el. */
export function creeazaTinute(fa) {
  const jos = new Map();                   // comanda → milisecunde până la următoarea repetare; ultima apăsată câștigă între stânga și dreapta
  return {
    apasa(c, sursa = c) { if (jos.has(sursa)) return; jos.set(sursa, { c, t: REPETARE[c === "jos" ? "jos" : "lateral"][0] }); fa(c); },
    ridica(sursa) { jos.delete(sursa); },
    lasa() { jos.clear(); },
    trece(ms) {
      let lat = null; for (const s of jos.values()) if (s.c !== "jos") lat = s;
      for (const s of jos.values()) { if (s.c !== "jos" && s !== lat) { s.t = REPETARE.lateral[0]; continue; } s.t -= ms; const p = REPETARE[s.c === "jos" ? "jos" : "lateral"][1]; let n = 0; while (s.t <= 0 && n++ < 8) { s.t += p; fa(s.c); } }
    },
    get tine() { return jos.size > 0; },
  };
}
const TASTE = { ArrowLeft: "stanga", KeyA: "stanga", ArrowRight: "dreapta", KeyD: "dreapta", ArrowDown: "jos", KeyS: "jos", ArrowUp: "roteste", KeyW: "roteste", Space: "cade" };
/** Comanda unei taste: săgeți sau A/D/S/W după poziția pe tastatură. `nume` = `e.key`, pentru săgețile de pe blocul numeric. */
export const dinTasta = (cod, nume) => TASTE[cod] || (/^Arrow/.test(nume || "") && TASTE[nume]) || (nume === " " ? "cade" : null);

/** Scorul pe înțelesul tuturor: 12 345. Spațiul nu se rupe. */
export const cifre = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
/** „1 linie”, „4 linii”, „20 de linii”. */
export const liniiText = (n) => (n === 1 ? "1 linie" : `${cifre(n)} ${n % 100 >= 20 || (n && n % 100 === 0) ? "de " : ""}linii`);
/** Puțul în cuvinte, pentru cititorul de ecran. */
export function putText(J) {
  if (!J.crt) return "Puțul e gol."; const h = inaltimea(J), i = J.tabla[0].map((_, x) => { const y = J.tabla.findIndex((r) => r[x]); return y < 0 ? 0 : RAND - y; });
  return `Cade ${FORME[J.crt.f].spus}, la coloana ${J.crt.x + 1}. Urmează ${FORME[J.urm.f].spus}. ${h ? `Grămada are ${h === 1 ? "un rând" : `${h} ${h >= 20 ? "de " : ""}rânduri`}; pe coloane: ${i.join(", ")}.` : "Puțul e gol."}`;
}

/* ─── Starea din fotografie: tabla de pe ecranul de start, aceeași ca în imaginea aprobată ─── */
// formă, poziție, primul și ultimul rând păstrat, înfățișare, coloana și rândul (de jos) ale colțului; ordinea și numele dau hazardul mărunt din fotografie
const POZA = [["Z", 1, 0, 0, 0, 0, 0], ["Z", 1, 2, 2, 0, 0, -1], ["T", 1, 0, 2, 0, 0, 1], ["S", 1, 0, 2, 0, 0, 3], ["J", 0, 0, 1, 0, 1, 5], ["S", 0, 1, 1, 0, 1, -1], ["L", 0, 0, 0, 0, 2, 1], ["Z", 1, 0, 2, 0, 2, 2], ["S", 0, 0, 1, 0, 2, 6], ["I", 0, 0, 0, 0, 3, 2], ["O", 0, 0, 1, 0, 3, 8], ["O", 0, 0, 1, 1, 4, 3], ["T", 2, 0, 1, 1, 4, 5], ["I", 0, 0, 0, 1, 5, 0], ["J", 1, 0, 0, 0, 5, 1], ["Z", 1, 0, 2, 1, 6, 4], ["L", 0, 0, 1, 1, 6, 7], ["O", 0, 0, 1, 0, 7, 1], ["L", 0, 0, 1, 0, 7, 3], ["J", 3, 0, 2, 0, 7, 4], ["T", 1, 2, 2, 0, 9, -2], ["T", 2, 0, 0, 0, 8, 1], ["I", 1, 0, 3, 0, 9, 5]];
export function starePoza(best = 0) {
  const J = stareInitiala(best), f = (n) => FORME.findIndex((q) => q.nume === n);
  for (const [n, k, r0, r1, v, c, r] of POZA) { const p = { id: ++J.piese, f: f(n), k, v, poza: true }; for (const [x, y, i, a] of casute(p, c, RAND - r - ROTIRI[p.f][k].length, k)) if (i >= r0 && i <= r1) J.tabla[y][x] = { p, r: i, a }; }
  J.crt = { id: ++J.piese, f: f("L"), k: 2, x: 0, y: RAND - 13 - 2, v: 1 }; J.urm = { id: ++J.piese, f: f("T"), k: 0, x: 4, y: 0, v: 0 }; return J;
}
