/**
 * Cartonașul de recomandare de pe ecranul final (GB.ro sau WinWin.fit), comun celor zece jocuri refăcute.
 *
 *   import { leagaRecomandare } from "./recomandare.js?v=1";
 *   leagaRecomandare(P, { slug: SLUG, rezultat: () => ({ arata: J.scor >= 5 }) });   // după ce pagina și-a pus propriul P.arata
 *
 * Reguli: scrie „Reclamă”, se poate închide (și rămâne închis până a doua zi, în toate jocurile), nu cere nimic din rețea, nu are preț
 * (cele scrise de mână au îmbătrânit pe site-ul vechi), nu ia atingeri în prima secundă și nu are voie să scoată „Din nou” din ecran: întâi se strânge, apoi dispare.
 * Codul de reducere e în magazinul GB.ro: 10%, o dată de client, fără Lexar, fără dată de sfârșit, nu se adună cu alte reduceri. Linkul îl pune singur în coș. Dacă e oprit sau schimbat acolo, se schimbă și aici.
 */
const COD = "GAMES10", WW = "https://winwin.fit/collections/", CHEIE = "gro:recomandare:inchis", LINISTE = 900;

const PRODUSE = {
  incarcator: { magazin: "GB.ro", titlu: "Încărcător GB 100W GaN", text: `10% reducere cu codul ${COD}, pus din link.`, url: "/products/incarcator-rețea-100w-gan-2x-usb-c-usb-a-power-delivery-fast-charge-multiport-pentru-laptop-telefon-și-tableta" },
  castiUnele: { magazin: "GB.ro", titlu: "Căști „Unele Doape de urechi”", text: `10% reducere cu codul ${COD}, pus din link.`, url: "/products/unele-doape-de-urechi-doape-de-urechi-caști-wireless" },
  castiAcele: { magazin: "GB.ro", titlu: "Căști „Acele Doape de urechi”", text: `10% reducere cu codul ${COD}, pus din link.`, url: "/products/acele-doape-de-urechi-caști-wireless-sport-bluetooth-5-4-afișaj-digital-led-autonomie-45-ore" },
  haine: { magazin: "WinWin.fit", titlu: "Haine de sport de la WinWin", text: "Colanți, bustiere și hanorace.", url: WW + "activewear" },
  accesorii: { magazin: "WinWin.fit", titlu: "Accesorii de la WinWin", text: "Șosete, șepci și shakere.", url: WW + "accesorii" },
};

/** Ce arată fiecare joc, după regulile site-ului vechi. `r` = ce întoarce `rezultat()`. */
const ALEGERI = {
  "2048": () => (Math.random() < 0.5 ? "castiUnele" : "castiAcele"),
  aripi: () => "incarcator", blocuri: () => "incarcator", "geo-ro": () => "incarcator", minesweeper: () => "incarcator",
  snake: () => "castiUnele", chess: () => "castiAcele",
  "stack-tower": () => (Math.random() < 0.5 ? "haine" : "accesorii"), sudoku: () => "haine",
  "iq-test": (r) => (r.iq >= 120 ? "castiAcele" : r.iq > 0 && r.iq < 110 ? "accesorii" : ""),
};

const STIL = `.reco{position:relative;display:flex;align-items:stretch;margin-top:12px;border:1px solid var(--reco-linie,rgba(255,255,255,.32));border-radius:var(--reco-colt,10px);background:var(--reco-fond,rgba(255,255,255,.07));color:var(--reco-text,inherit);text-align:left}
.reco[hidden]{display:none}
.reco-leg{flex:1 1 auto;min-width:0;min-height:44px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:1px;padding:7px 4px 8px 12px;color:inherit;text-decoration:none;border-radius:inherit}
.reco-et{font-size:.75rem;line-height:1.25;letter-spacing:.02em;opacity:.86}
.reco-titlu{font-size:1rem;font-weight:700;line-height:1.25;text-wrap:balance}
.reco-text{font-size:.875rem;line-height:1.3}
.reco-x{flex:none;width:44px;min-height:44px;padding:0;border:0;background:none;color:inherit;font:400 1.35rem/1 system-ui,sans-serif;cursor:pointer;border-radius:inherit}
.reco-leg:focus-visible,.reco-x:focus-visible{outline:2px solid currentColor;outline-offset:-3px}
.reco.crud{pointer-events:none}
.reco.mic{margin-top:7px}.reco-cod{display:none}.reco.mic .reco-cod{display:inline}.reco.mic .reco-text{display:none}.reco.mic .reco-leg{padding-block:3px}.reco.mic .reco-titlu{font-size:.9375rem}
@media (hover:hover){.reco-leg:hover .reco-titlu{text-decoration:underline;text-underline-offset:3px}}`;

const azi = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const inchisAzi = () => { try { return localStorage.getItem(CHEIE) === azi(); } catch { return false; } };

/** Alege recomandarea pentru un joc și un rezultat; `null` = nimic de arătat. */
export function alege(slug, r = {}) {
  if (r.arata === false) return null; const p = PRODUSE[ALEGERI[slug]?.(r)]; if (!p) return null;
  const url = `${p.url}?utm_source=games.ro&utm_medium=gro-ads&utm_campaign=end-${slug}`, gb = p.magazin === "GB.ro";
  return { ...p, cod: gb ? COD : "", url: gb ? `https://gb.ro/discount/${COD}?redirect=${encodeURIComponent(url)}` : url };   // adresele cu diacritice se codează o singură dată, altfel magazinul dă 404
}

/** Butoanele de final și cartonașul stau întregi în scenă și în fereastră, deasupra bannerului de consimțământ? Bannerul se ia de unde e cu adevărat (`--loc-jos` îl numără și când stă sub scenă); pe tot ecranul, scena e peste el. */
export function incapeImplicit(P, el) {
  const s = P.scena.getBoundingClientRect(), b = P.scena.classList.contains("mare") ? null : document.getElementById("gro-consimtamant"), jos = Math.min(s.bottom, innerHeight, b ? b.getBoundingClientRect().top : Infinity), e = document.getElementById("ecran-final");
  if (e.scrollHeight > e.clientHeight + 1) return false;
  return [el, ...e.querySelectorAll(".panou-btn button")].every((x) => { if (!x.offsetParent) return true; const r = x.getBoundingClientRect(); return r.top >= s.top - 0.5 && r.bottom <= jos + 0.5 && r.left >= s.left - 0.5 && r.right <= s.right + 0.5; });
}

/**
 * Leagă cartonașul de `P.arata`: e umplut înainte ca ecranul final să apară, deci pagina își face măsurătorile cu el cu tot.
 * `gazda` = selectorul din ecranul final în care stă (ultimul copil); `rezultat()` = { arata, iq }; `incape(P, el)` = verificarea proprie a paginii, cu panoul la locul lui de odihnă dacă urcă animat;
 * `dupa(P, el)` vine la final de câte ori cartonașul și-a găsit forma, a fost închis sau lipsește: acolo pagina își reface ce a măsurat (încadrarea, clasele).
 */
export function leagaRecomandare(P, { slug, gazda = ".panou", rezultat = () => ({}), incape = incapeImplicit, dupa = () => {} }) {
  const final = document.getElementById("ecran-final"), loc = final?.querySelector(gazda); if (!loc) return null;
  document.head.append(Object.assign(document.createElement("style"), { textContent: STIL }));
  const el = Object.assign(document.createElement("aside"), { className: "reco", id: "reco", hidden: true }), leg = Object.assign(document.createElement("a"), { className: "reco-leg", target: "_blank", rel: "sponsored noopener" });
  const x = Object.assign(document.createElement("button"), { className: "reco-x", type: "button", textContent: "×" }), [et, titlu, text] = ["et", "titlu", "text"].map((n) => Object.assign(document.createElement("span"), { className: `reco-${n}` }));
  el.setAttribute("aria-label", "Reclamă"); x.setAttribute("aria-label", "Închide reclama"); leg.append(et, titlu, text); el.append(leg, x); loc.append(el);
  let ales = null, crud = 0, cadru = 0, inchis = -1e9;
  const potriveste = () => {
    if (final.hidden) return; el.hidden = !ales; el.classList.remove("mic");
    if (ales && !incape(P, el)) { el.classList.add("mic"); if (!incape(P, el)) el.hidden = true; } dupa(P, el);
  };
  const maiTarziu = () => { if (!ales || final.hidden) return; cancelAnimationFrame(cadru); cadru = requestAnimationFrame(potriveste); };   // în timpul partidei nu are nimic de făcut
  x.addEventListener("click", () => { try { localStorage.setItem(CHEIE, azi()); } catch { /* fără stocare: se închide numai acum */ } ales = null; inchis = performance.now(); potriveste(); document.getElementById("din-nou")?.focus({ preventScroll: true }); dispatchEvent(new Event("resize")); });
  final.addEventListener("click", (e) => { if (performance.now() - inchis < 600) { e.preventDefault(); e.stopPropagation(); } }, true);   // după × panoul se strânge și un buton poate ajunge chiar sub deget: a doua atingere a unei apăsări duble nu e pentru el
  addEventListener("resize", maiTarziu); new MutationObserver(maiTarziu).observe(P.scena, { attributes: true, attributeFilter: ["class", "style"] });
  const { arata } = P;
  P.arata = (nume) => {
    if (nume === "final") {
      if (final.hidden) { ales = inchisAzi() ? null : alege(slug, rezultat() || {}); if (ales) { leg.href = ales.url; et.textContent = `Reclamă: ${ales.magazin}`; if (ales.cod) et.append(Object.assign(document.createElement("span"), { className: "reco-cod", textContent: `, −10% cu ${ales.cod}` })); titlu.textContent = ales.titlu; text.textContent = ales.text; clearTimeout(crud); el.classList.add("crud"); crud = setTimeout(() => el.classList.remove("crud"), LINISTE); } }
      el.hidden = !ales; el.classList.remove("mic");
    }
    arata(nume); if (nume === "final") potriveste();
  };
  return { el, potriveste };
}
