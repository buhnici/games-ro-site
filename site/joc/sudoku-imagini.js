// ==== Sudoku — imaginile (v1, 24.12.2026) ====
// Fiecare imagine se cere o singură dată, și de scenă (./sudoku-scena.js), și de varianta plană (./sudoku-plan.js). Una care nu vine se cere din nou, tot mai rar: după 2, 5, 15, apoi din 60 în 60 de secunde,
// și imediat ce revine internetul. Jocul nu se oprește din cauza ei și se îndreaptă singur când sosește.
import { RES } from "./sudoku-cadru.js?v=1";

const PAUZE = [2, 5, 15, 60], toate = new Map();
function incearca(e) {
  clearTimeout(e.ceas); e.cere = true; const i = new Image(); i.decoding = "async"; i.src = `${RES}${e.nume}`;
  e.gata = i.decode().then(() => { e.i = i; e.cere = false; for (const f of e.vor.splice(0)) f(i); return i; }, (x) => { e.cere = false; e.ceas = setTimeout(incearca, PAUZE[Math.min(e.cade++, PAUZE.length - 1)] * 1000, e); throw x; }); e.gata.catch(() => {});
}
globalThis.addEventListener?.("online", () => { for (const e of toate.values()) if (!e.i && !e.cere) { e.cade = 0; incearca(e); } });
/** Cere imaginea; `cand(imagine)` e chemată o dată, când vine, oricâte încercări trebuie. Promisiunea întoarsă spune cum s-a terminat încercarea de acum. */
export function cereImagine(nume, cand, acum = false) {
  let e = toate.get(nume); if (!e) { e = { nume, i: null, cade: 0, vor: [], cere: false, ceas: 0, gata: null }; toate.set(nume, e); incearca(e); } else if (acum && !e.i && !e.cere) incearca(e);
  if (cand) { if (e.i) cand(e.i); else e.vor.push(cand); } return e.gata;
}
