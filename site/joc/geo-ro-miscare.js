// ==== GeoRo — mișcarea (v1, 25.12.2026) ====
// Ce se vede în fiecare clipă a unei runde, fără nimic desenat: unde e fiecare bold, cât s-a întins firul, ce semn s-a arătat. O citesc și scena 3D, și varianta plană, deci arată la fel.
// Un „tablou” are durata (secunde), sunetele cu clipa lor și `la(t)`. Locurile sunt { lat, lng, z }; lungimile în milimetri de pe hartă, unghiurile în grade.
// Nimic nu crește și nu se micșorează: `sus` = cât e ridicat, `alfa` = cât se vede, `saiba` = rondela rămasă pe hartă. Un cap e [fel, numărul scris, cât e ridicat deasupra acului, cât se vede, cât e întors].
import * as R from "./geo-ro-proiectie.js?v=1";
export const FEL = { intrebare: { R: 7.9 }, raspuns: { R: 4.8 }, verde: { R: 7 }, galben: { R: 7.8 }, rosu: { R: 9, dx: 5 } }, ETICHETA = [36, 14];
const G = Math.PI / 180, unu = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), lin = (a, b, t) => unu((t - a) / (b - a)), neted = (x) => x * x * (3 - 2 * x);
export const mm = (l) => R.pe_harta(l.lat, l.lng).map((v) => v * 1000);
const IES = [34, 24];
/** Căderea: în `d` secunde de la `sus` milimetri; apoi acul intră puțin prea adânc și boldul tremură, din ce în ce mai încet. */
const cade = (t, sus, d) => (t < d ? sus * (1 - (t / d) ** 1.7) : -1.3 * Math.exp(-15 * (t - d)));
const tremur = (t, cat, f = 12, k = 7.5) => (t <= 0 || t > 3 ? 0 : cat * Math.exp(-k * t) * Math.sin(2 * Math.PI * f * t));
/** Aplecarea între două poziții, pe drumul cel mai scurt al capului. */
const intre = (a, b, t) => { const v = (p) => [p[1] * Math.sin(p[0] * G), p[1] * Math.cos(p[0] * G)], p = v(a), q = v(b), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; return [(Math.atan2(x, y) / G + 360) % 360, Math.hypot(x, y)]; };
const plus = (ap, x) => [ap[0] + x * 0.8, ap[1] + x];

/** Harta goală. */
export const gol = () => ({ fel: "gol", durata: 0, sunete: [], la: () => ({ bolduri: [], fir: null, eticheta: null }) });
/** Tot ce era pe hartă pleacă: firul se strânge spre boldul albastru, eticheta se ridică odată cu el, iar boldurile ies din lemn tot mai repede; rondelele rămân și se sting. */
const iese = (vechi, t) => {
  if (!vechi || t >= 0.24) return { bolduri: [], fir: null, eticheta: null }; const x = vechi.la(Infinity), k = lin(0, 0.11, t);
  return { bolduri: x.bolduri.map((b) => ({ ...b, cheie: `v${b.cheie}`, sus: 270 * (t / 0.24) ** 2, alfa: 1 - lin(0.16, 0.24, t), saiba: 1 - lin(0.06, 0.2, t) })), fir: x.fir && k < 1 ? { de: "vb", la: "va", cat: 1 - neted(k), unda: 0 } : null, eticheta: x.eticheta && k < 1 ? { ...x.eticheta, alfa: 1 - k, sus: 45 * k * k } : null };
};
/** Un bold care cade de la `sus` milimetri în `d` secunde: se vede din prima clipă la mărimea lui, iar rondela apare când se înfige. */
const nou = (cheie, loc, ap, t, sus, d, clatina, cap) => ({ cheie, loc, ap: plus(ap, tremur(t - d, clatina)), sus: t === Infinity ? 0 : cade(t, sus, d), alfa: lin(0, 0.05, t), saiba: lin(d - 0.02, d + 0.03, t), capete: [[...cap, 0, 1, 0]] });

/** O întrebare nouă: boldul roșu cade și se înfige. `vechi` = tabloul dinainte, care se strânge întâi. */
export function intrebare(loc, vechi) {
  const p = vechi && vechi.fel !== "gol" ? 0.16 : 0, d = 0.34;
  return { fel: "intrebare", loc, durata: p + d + 0.6, sunete: [[p + d, "bold"]], infipt: p + d, la(t0) { const t = t0 - p, x = iese(vechi, t0); if (t > 0) x.bolduri.push(nou("a", loc, IES, t, 230, d, 7, ["intrebare", 0])); return x; } };
}
/** Răspunsul: boldul roșu se dă la o parte, cel albastru se înfige unde a scris omul, firul se întinde de la el spre loc, iar bila roșie se ridică de pe ac și semnul coboară în locul ei, răsucindu-se. Apoi cade eticheta. `nr` = numărul rundei. */
export function raspuns(loc, rasp, semn, nr, text) {
  const a = mm(loc), b = mm(rasp), f = FEL[semn], q = R.raspuns(a, b, f.R, FEL.raspuns.R, f.dx || 0), exact = q.fel === "exact", ts = exact ? 0.14 : 0.62, tj = ts + 0.17, d = 0.26, cad = 0.07, cuText = q.fel === "departe" && text;
  const capete = (t) => { const x = t - ts, y = x - 0.05; return [...(x < 0.09 ? [["intrebare", 0, x > 0 ? 45 * (x / 0.09) ** 2 : 0, 1 - lin(0.03, 0.09, x), 0]] : []), ...(y > 0 ? [[semn, nr, y < 0.12 ? 75 * (1 - (y / 0.12) ** 1.7) : 0, lin(0, 0.05, y), -75 * (1 - neted(lin(0, 0.2, y)))]] : [])]; };
  const tab = {
    fel: "raspuns", loc, rasp, semn, nr, asezare: q, text, durata: exact ? 0.85 : cuText ? 1.7 : 1.25, arata: tj, sunete: exact ? [[0.05, "apasa"], [tj, semn]] : [[cad + d, "boldmic"], [0.38, "fir"], [tj, semn]], infipt: exact ? 0.05 : cad + d,
    la(t) {
      const ap = exact ? plus(q.ap[0], tremur(t - tj, 5)) : plus(intre(IES, q.ap[0], neted(lin(0, 0.24, t))), tremur(t - tj, 5)), l = [{ cheie: "a", loc, ap, sus: exact ? -2.2 * Math.sin(Math.PI * lin(0, 0.2, t)) : 0, alfa: 1, saiba: 1, capete: capete(t) }];
      if (exact) return { bolduri: l, fir: null, eticheta: null };
      const u = t - cad; if (u > 0) l.push(nou("b", rasp, q.ap[1], u, 200, d, 7, ["raspuns", 0]));
      const cat = neted(lin(0.36, 0.64, t)); return { bolduri: l, fir: cat > 0 ? { de: "b", la: "a", cat, unda: t === Infinity ? 0 : tremur(t - 0.62, 2.6, 9, 6) + (cat < 1 ? 1.2 * Math.sin(t * 40) * (1 - cat) : 0) } : null, eticheta: cuText && t > 0.84 ? { tab, alfa: lin(0.84, 0.89, t), sus: 40 * (1 - lin(0.84, 0.99, t) ** 1.7), rot: tremur(t - 0.99, 3.4, 4, 5) } : null };
    },
  };
  return tab;
}
/** Harta de la sfârșit: cele cinci bolduri, numerotate, cad pe rând. `runde` = [{ loc, semn }]. */
export function final(runde, vechi) {
  const p = vechi && vechi.fel !== "gol" ? 0.16 : 0, d = 0.26, pas = 0.12, F = runde.map((x) => FEL[x.semn]), ap = R.evantai(runde.map((x) => mm(x.loc)), F.map((x) => x.R), F.map((x) => x.dx || 0), runde.map(() => 34));
  return { fel: "final", runde, durata: p + pas * (runde.length - 1) + d + 0.5, infipt: p + d, sunete: runde.map((_, i) => [p + i * pas + d, "boldmic"]), la(t0) { const s = iese(vechi, t0); runde.forEach((x, i) => { const t = t0 - p - i * pas; if (t > 0) s.bolduri.push(nou(`f${i}`, x.loc, ap[i], t, 210, d, 6, [x.semn, i + 1])); }); return s; } };
}
