// ==== Șah — calculatorul, văzut din pagină (v1, 24.12.2026) ====
// Dă o mutare pentru o partidă din ./chess.js, gândită într-un Worker (./chess-lucrator.js). Dacă Worker-ul nu pornește sau moare,
// gândește în felii scurte pe firul paginii. Drumul nu schimbă mutarea: aceeași cerere și aceeași sămânță dau același răspuns.
//
//   const calculator = creeazaCalculator();                       // o dată, la încărcare: Worker-ul se pregătește din timp
//   const Q = P, m = await calculator.cere(Q, "mediu");           // "usor" | "mediu" | "greu"
//   if (m && Q === P) executa(P, m);                              // null = cererea nu mai e de actualitate; P poate fi între timp altă partidă
//   calculator.anuleaza();                                        // la resetare, la schimbarea modului sau a nivelului
import { inFen, mutariLegale, pentruMinte } from "./chess.js?v=1";
import { porneste, generator } from "./chess-minte.js?v=1";

const FELIE_MS = 6;                     // cât ține ocupat firul paginii o dată, când nu există Worker
const TACERE_MS = 2400;                 // după atâta tăcere, Worker-ul e socotit mort; dă semn după fiecare felie

/** Opțiunile sunt pentru teste: altă clasă de Worker, alt hazard, altă răbdare. */
export function creeazaCalculator({ Lucrator = globalThis.Worker, adresa = new URL("./chess-lucrator.js?v=1", import.meta.url), hazard = Math.random, tacere = TACERE_MS } = {}) {
  let w = null, treaz = false, porniri = 0, lent = false, semn = 0, paznic = 0, numar = 0, curenta = null;

  function ridica() {
    if (w || porniri >= 2 || typeof Lucrator !== "function") return;
    porniri++; treaz = false;
    try {
      const x = w = new Lucrator(adresa, { type: "module" });
      x.onmessage = ({ data }) => {
        if (x !== w) return;
        semn++; if (data.fel === "treaz") { treaz = true; lent = false; }
        else if (data.fel === "gata" && curenta && data.nr === curenta.nr) raspunde(curenta, data.mutare);
      };
      x.onerror = x.onmessageerror = (e) => { e.preventDefault?.(); if (x === w) cade(); };
    } catch { w = null; porniri = 2; }
  }
  /** Worker-ul nu mai răspunde: cererea în curs se duce pe firul paginii. Unul care a mers se mai încearcă o dată; unul care n-a pornit, nu. */
  function cade() {
    const x = w; w = null; if (!treaz) porniri = 2;
    if (x) { x.onmessage = x.onerror = x.onmessageerror = null; try { x.terminate(); } catch { /* era deja oprit */ } }
    if (curenta) inFelii(curenta);
  }
  /** Două verificări la rând fără niciun semn: o singură dată poate însemna doar că pagina a fost ea ocupată. */
  function vegheaza(c) {
    let ultim = semn, banuit = false; clearTimeout(paznic);
    const vezi = () => {
      if (c !== curenta || c.felii) return;
      if (semn !== ultim) { ultim = semn; banuit = false; }
      else if (!banuit) banuit = true;
      else if (treaz) return cade();
      else { lent = true; return inFelii(c); }                   // încă se descarcă: îl lăsăm, va fi bun la mutarea următoare
      paznic = setTimeout(vezi, tacere / 2);
    };
    paznic = setTimeout(vezi, tacere / 2);
  }
  function inFelii(c) {
    if (c.felii) return; c.felii = true; let gand = null;
    const felie = () => {
      if (c !== curenta) return;
      const t = performance.now();
      try {
        gand ||= porneste(c.date, generator(c.samanta));
        do if (gand.continua(200)) return raspunde(c, gand.rezultat()); while (performance.now() - t < FELIE_MS);
      } catch (e) { return raspunde(c, null, e); }
      setTimeout(felie, 0);
    };
    setTimeout(felie, 0);
  }
  function raspunde(c, r) {
    if (c !== curenta) return;
    if (inFen(c.P) !== c.date.fen) return incheie(null);          // partida s-a schimbat între timp
    const legale = mutariLegale(c.P), m = r && legale.find((x) => x.deLa === r.deLa && x.la === r.la);
    if (!m && !c.felii) return cade();                            // răspuns fără noimă de la Worker: se gândește din nou aici
    incheie(m || legale[Math.floor(generator(c.samanta)() * legale.length)] || null);      // jocul nu rămâne niciodată fără mutare
  }
  function incheie(m) { const c = curenta; curenta = null; clearTimeout(paznic); c?.rezolva(m); }

  function anuleaza() {
    if (!curenta) return;
    const nr = curenta.nr; incheie(null);
    try { w?.postMessage({ fel: "lasa", nr }); } catch { /* moare și el odată cu cererea */ }
  }
  ridica();
  return {
    /** Mutarea pentru cel la rând, ca obiect legal din `mutariLegale`; null dacă a fost anulată, înlocuită de altă cerere sau partida s-a schimbat. */
    cere(P, nivel = "mediu") {
      anuleaza(); if (P.final) return Promise.resolve(null);
      const c = { nr: ++numar, P, date: { ...pentruMinte(P), nivel }, samanta: Math.floor(hazard() * 4294967296), felii: false, rezolva: null };
      const promisiune = new Promise((r) => { c.rezolva = r; }); curenta = c; ridica();
      if (w && !lent) { try { w.postMessage({ fel: "gandeste", nr: c.nr, cerere: c.date, samanta: c.samanta }); vegheaza(c); } catch { cade(); } } else inFelii(c);
      return promisiune;
    },
    anuleaza,
    /** Oprește Worker-ul; obiectul nu se mai folosește după aceea. */
    inchide() { anuleaza(); porniri = 2; const x = w; w = null; x?.terminate(); },
    /** Se gândește acum? */
    get gandeste() { return curenta !== null; },
    /** Pe unde ar merge acum o cerere: "lucrator" sau "felii". */
    get drum() { return w && !lent ? "lucrator" : "felii"; },
  };
}
