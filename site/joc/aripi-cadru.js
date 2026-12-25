// Aripi: ce se vede din lume, orele și pozițiile berzei. Numai socoteli, fără DOM și fără placă grafică; le folosesc și scena 3D, și varianta plană.
import P from "./aripi-pachet.js?v=1";

export { P };
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
/** Între a și b, neted, în orice sens. */
export const trepte = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const grade = Math.PI / 180;

/** Ce parte din lume se vede într-o fereastră de L × H: `k` = pixeli pe unitate, colțul (x0, y0) și mărimea (w, h) în unități. Lumea de 400 × 600 încape întreagă; pe ecran lat barza stă la 26% din lățime și se văd obstacolele care vin. */
export function vedere(L, H) {
  const r = L / H, jos = trepte(1.65, 1.95, r); let sus = 14 + 31 * (1 - trepte(1, 1.5, r)); sus = sus * (1 - jos) + 2 * jos;
  const tot = 640 - 14 * jos, k = Math.min(L / 400, H / (tot + sus)), w = L / k, h = H / k, y0 = -Math.min(sus + (h - tot - sus) * 0.4, 126); const x0 = Math.max(80 - w * 0.26, 400 - w, -250);
  return { k, x0, y0, w, h, pas: 1 + 0.2 * jos, poala: 13 * trepte(45, 12, -y0) };
}

/** Câte obstacole se pot desena deodată: ajung și pentru o fereastră de patru ori mai lată decât înaltă. */
export const STALPI = 14;
/** Linia pe care cade umbra berzei pe drum și înălțimea la care se odihnește trupul ei, imediat deasupra. Pe ecranul lat se vede mai puțin din drum, deci linia e mai sus. */
export const drumul = (V) => P.lume.drum_y - 11 * ((V.pas - 1) / 0.2), odihna = (V) => drumul(V) - 5 * V.pas;

/* ─── Orele ─── */
/** (ora, ora următoare sau null, cât s-a trecut) pentru un scor, care poate fi și între două numere întregi. Scrie în `r`. */
export function orar(s, r = []) { s %= P.tur; let i = 0; for (let j = 0; j < P.orar.length; j++) if (P.orar[j][1] <= s) i = j; const a = P.orar[i], b = P.orar[i + 1], da = b && s > a[2]; r[0] = a[0]; r[1] = da ? b[0] : null; r[2] = da ? (s - a[2]) / (b[1] - a[2]) : 0; return r; }
const CHEI = Object.keys(P.ore.zi);
/** Luminile de acum, scrise în `o` (numere și tablouri de trei), ca să nu se facă obiecte noi la fiecare cadru. */
export function lumini(o, a, b, t) { const A = P.ore[a], B = P.ore[b || a]; for (const k of CHEI) { const x = A[k], y = B[k]; if (typeof x === "number") o[k] = x + (y - x) * t; else { const v = (o[k] ??= [0, 0, 0]); for (let i = 0; i < 3; i++) v[i] = x[i] + (y[i] - x[i]) * t; } } return o; }
export const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
/** Direcția către soare, în lumea în care y crește în sus; azimutul se măsoară dinspre privitor, + din stânga. */
export const spreSoare = (n) => { const [a, e] = P.soare[n].map((x) => x * grade); return [-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
/** Cât fuge umbra unui copac pe pământ, în funcție de soare: (cât urcă, cât se duce într-o parte) pe unitatea de adâncime. */
export const fugaUmbrei = (n) => { const [a, e] = P.soare[n].map((x) => x * grade); return [Math.tan(e) / Math.cos(a), Math.tan(a)]; };

/** Ora care urmează după fiecare. */
export const URMATORUL = { zori: "zi", zi: "apus", apus: "noapte", noapte: "zori" };
/**
 * Ora care se vede. Partida cere o oră, dar cerul ei e o imagine care poate întârzia sau lipsi: până nu e în placă, rămân pe loc și cerul vechi, și lumina lui; când vine, trecerea se face lin, nu dintr-un salt.
 *   ore = [ora, ora următoare sau null, cât s-a trecut]: numai ore al căror cer e în placă. nevoie = cerul care mai trebuie adus (sau ținut) pe lângă cel de pe ecran; împreună sunt cel mult două.
 */
export function creeazaOre(ora = "zori") {
  const C = { ore: [ora, null, 0], nevoie: null,
    /** `cere` = orele din partidă, `are(ora)` = cerul e în placă, `dupa` = ora de adus din timp când nu lipsește nimic, `dt` = secunde; la 0 nu se mișcă nimic. */
    pas(cere, are, dt, dupa) {
      const D = C.ore, [A, B, t] = cere, aproape = B && t > 0.5 ? B : A;
      if (!D[1]) { const spre = D[0] === A ? B : D[0] === B ? null : aproape; C.nevoie = spre || (dupa === D[0] ? null : dupa); if (spre && are(spre)) { D[1] = spre; D[2] = 0; } }
      if (!D[1]) return C; C.nevoie = D[1];
      const tinta = D[0] === A ? (D[1] === B ? t : 0) : D[0] === B && D[1] === A ? 1 - t : 1, pasul = dt * 1.4; D[2] += clamp(tinta - D[2], -pasul, pasul);
      if (tinta === 1 && D[2] >= 1) { D[0] = D[1]; D[1] = null; D[2] = 0; } else if (tinta === 0 && D[2] <= 0 && D[1] !== B) { D[1] = null; D[2] = 0; } return C;
    } };
  return C;
}

/* ─── Obstacolele ─── */
const O = P.obstacole;
/** Ce imagine se pune la un obstacol de înălțimea `h` și cât se întinde; `i` e numărul locului lui în peisaj. Scrie în `r`: n (imaginea), og (întoarsă în oglindă), y0, y1 (față de marginea trecerii). */
export function imaginea(r, fel, h, i) {
  const c = clamp(Math.floor(Math.log(Math.max(h, 60) / 60) / Math.log(O.raport)), 0, 5), p = +(fel === "plop"), f = h / O.trepte[c]; r.n = c * 2 + ((i * 5 + Math.floor(i / 3) + p) % 2); const Y = O[fel][r.n]; r.og = (Math.floor(i / 2) + p) % 2; r.y0 = Y[0] * f; r.y1 = Y[1] * f; return r;
}

/* ─── Barza ─── */
export const POZITII = ["b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "cade"];
/** Cât cântărește fiecare poziție, la faza `f` a bătăii (0 = clipa atingerii, 1 = s-a terminat). Fără nicio pondere, barza planează. */
export function bataia(N, f) {
  N.fill(0); if (!(f >= 0 && f < 1)) return N; f *= P.barza.pas_bataie; const i = Math.floor(f);
  if (i >= 8) N[7] = 1 - Math.min(1, (f - 8) / 0.6); else if (f < 0.5) N[0] = 0.5 + f; else if (i < 7) { N[i] = 1 - f + i; N[i + 1] = f - i; } else N[7] = 1 - (f - 7) * 0.6; return N;
}
