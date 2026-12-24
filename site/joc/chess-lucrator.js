// ==== Șah — firul separat al calculatorului (v1, 24.12.2026) ====
// Worker de tip modul, pornit de ./chess-calculator.js. Gândește în felii, ca să poată auzi între ele că cererea nu mai e de actualitate.
// Primește { fel: "gandeste", nr, cerere, samanta } sau { fel: "lasa", nr }. Trimite „treaz” la pornire, „inca” după fiecare felie, „gata” la sfârșit.
import { porneste, generator } from "./chess-minte.js?v=1";

const FELIE = 25000;                    // noduri; sub o zecime de secundă și pe un telefon modest
let acum = 0;                           // numărul cererii la care se gândește
self.onmessage = ({ data }) => {
  if (data.fel === "lasa") { if (data.nr === acum) acum = 0; return; }
  acum = data.nr; felie(data.nr, porneste(data.cerere, generator(data.samanta)));
};
function felie(nr, gand) {
  if (nr !== acum) return;
  if (gand.continua(FELIE)) { acum = 0; self.postMessage({ fel: "gata", nr, mutare: gand.rezultat() }); return; }
  self.postMessage({ fel: "inca", nr }); setTimeout(felie, 0, nr, gand);
}
self.postMessage({ fel: "treaz" });
