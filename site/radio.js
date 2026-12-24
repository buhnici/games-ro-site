// ==== GAMES.ro — radioul de pe homepage (v2, 24.12.2026) ====
// Fâșia, playlisturile și lista pieselor. Sunetul îl face joc/muzica.js, iar piesele vin din joc/muzica-piese.js: aici nu e alt player și nici altă listă.
// Se montează în <div id="radio">, din rândul pus de fabrica/grafica/pune-radioul.mjs. Rândul ține locul liber (5,75rem) și îl strânge dacă fișierul ăsta lipsește sau dă eroare.
// Partea care nu atinge pagina se testează în Node: games/teste/radio.test.mjs.
import { PIESE, PLAYLISTURI } from "./joc/muzica-piese.js?v=1";

/** Radioul cântă mai departe când omul trece în altă filă sau blochează ecranul? Singurul loc de schimbat; hotărăște George. Cu `true`, pe iPhone nu mai respectă comutatorul de liniște și oprește muzica din alte programe. */
const IN_FUNDAL = false;

const piesa = (slug) => PIESE.find((p) => p.slug === slug);
const depozit = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* ține minte doar pagina asta */ } } };

/* ─── Ce se ține minte ─── */
export const CHEIE = "gro:radio";
const citeste = (text) => { try { return JSON.parse(text) ?? {}; } catch { return {}; } };
/** Playlistul ales data trecută. Orice altceva s-ar afla în stocare înseamnă primul din listă. */
export const playlistDin = (text) => PLAYLISTURI.find((l) => l.id === citeste(text).playlist) ?? PLAYLISTURI[0];
export const scriePlaylist = (l) => JSON.stringify({ playlist: l.id });
/** Volumul comun, din gro:muzica, numai ca să stea cursorul la locul lui până vine muzica.js; de scris îl scrie doar ea. */
export const volumDin = (text) => { const v = citeste(text).volum; return typeof v === "number" && v >= 0 && v <= 1 ? v : 0.5; };

/* ─── Textele ─── */
/** 158 → "2:38" */
export const minute = (s) => { const r = Math.round(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`; };
export const cuprins = (l) => `${l.piese.length} piese, ${Math.round(l.piese.reduce((s, x) => s + piesa(x).secunde, 0) / 60)} min`;

/* ─── Radioul ─── */
/** Lasă browserul sunetul să pornească acum? Un element gol primește refuzul pe loc, fără să ceară ceva de pe rețea. */
function areVoie() { const a = document.createElement("audio"), p = a.play(); a.pause(); return p ? p.then(() => true, (e) => e.name !== "NotAllowedError") : Promise.resolve(true); }

export function monteaza(loc, aduce = () => import("./joc/muzica.js?v=2")) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: STIL })); loc.innerHTML = MARCAJ;
  const r = loc.firstElementChild, $ = (x) => r.querySelector(`[data-rd=${x}]`), pune = (e, text) => { if (e.textContent !== text) e.textContent = text; };
  let L = playlistDin(depozit.get(CHEIE));
  let muzica = null, M = null, cerut = null;                     // modulul, playerul lui și cererea lor
  let vrea = false;                                              // omul a pornit radioul; nimic altceva nu îl pornește, nici la întoarcerea în pagină. Cât e pus, butonul arată pauză și oprește
  let coada = [], apasat = 0;                                    // ce a cerut până să vină muzica.js, „înainte” sau o piesă, și când a apăsat ultima dată
  let volumCerut = null, mesaj = "", ceasuri = [];

  /* Playerul: codul vine când radioul se apropie de ecran, dar nu face și nu cere nimic sonor până la un gest. */
  const fa = () => muzica.creeazaMuzica({ piese: L.piese, laSchimbare: laMuzica, inFundal: IN_FUNDAL });
  const adu = () => (cerut ??= aduce().then((m) => { muzica = m; M = fa(); if (volumCerut !== null) M.comenzi.volum(volumCerut); }).then(aVenit, () => { cerut = null; if (vrea) opreste(NU_MERGE); }));
  /** Omul a apăsat înainte să vină codul. Chrome pornește și acum; iPhone-ul cere încă o apăsare, iar atunci radioul stă oprit și o spune. */
  async function aVenit() {
    if (vrea && !(await areVoie())) { const c = coada; opreste("Mai apasă o dată."); coada = c; }
    if (vrea) porneste(null, mesaj, apasat); else arata();
  }

  /** Pornește, în gestul care a cerut-o. `ce(comenzi)` alege întâi piesa, ca să nu se descarce și cea dinainte. `ora` = când a apăsat omul, dacă playerul a venit abia după aceea: o pagină pornită între timp cântă mai departe. */
  function porneste(ce, text, ora) {
    if (!M) { vrea = true; apasat = Date.now(); if (ce) coada.push(ce); spune("Se încarcă…"); adu(); return arata(); }
    const cereri = ce ? [ce] : coada; coada = []; spune(text);   // fiecare cerere are răbdarea ei, de la capăt
    const cere = () => { for (const f of cereri) f(M.comenzi); if (!M.stare.pornita) M.comenzi.comuta(true); M.porneste(); };
    vrea = false; if (ora && M.laOra) M.laOra(ora, cere); else cere();   // cât durează comenzile, laMuzica nu are ce judeca; muzica.js v1 nu are laOra
    const s = M.stare; if (s.altundeva) return opreste(ALTUNDEVA); if (!s.canta && !s.asteapta && s.volum > 0 && !document.hidden) return opreste(NU_MERGE);   // browser fără Web Audio
    vrea = true; laMuzica(s);
  }
  /** Pauza radioului, nu a muzicii în general: setarea din gro:muzica rămâne pornită, deci jocurile cântă mai departe. */
  function opreste(de) { vrea = false; coada = []; M?.pauza(); spune(de); arata(); }
  function comuta() { if (vrea) opreste(); else porneste(); }

  /** Vine din muzica.js la orice schimbare. Dacă a tăcut fără noi (căști scoase, oprită din alt joc, muzică pornită în altă pagină), se oprește și radioul: așa nu mai pornește singur. */
  function laMuzica(s) {
    if (vrea) {
      tasteMedia();
      if (s.canta) spune(); else if (s.asteapta) { if (!ceasuri.length) ceasuri = [setTimeout(() => { mesaj = "Se încarcă…"; arata(); }, 1200), setTimeout(() => opreste(NU_MERGE), 30000)]; }
      else if (s.altundeva) return opreste(ALTUNDEVA); else if (s.volum === 0) spune("Volumul e la zero."); else return opreste();
    }
    arata();
  }
  /** Mesajul ia locul titlului. Fără text, revine titlul. */
  function spune(text = "") { ceasuri.forEach(clearTimeout); ceasuri = []; mesaj = text; }
  // muzica.js leagă tastele de setarea comună; aici opresc și pornesc numai radioul
  function tasteMedia() { for (const [ce, f] of [["play", () => porneste()], ["pause", () => opreste()], ["previoustrack", () => sari(-1)], ["nexttrack", () => sari(1)]]) try { navigator.mediaSession.setActionHandler(ce, f); } catch { /* browserul nu are tasta */ } }

  const sari = (sens) => porneste((c) => c.sari(sens));
  function alegePlaylist(l) {
    if (l === L) return; const canta = vrea; L = l; coada = []; depozit.set(CHEIE, scriePlaylist(l)); lista();
    if (M) { vrea = false; const { volum } = M.stare; M.distruge(); M = fa(); if (M.stare.volum !== volum) M.comenzi.volum(volum); tasteMedia(); }   // al doilea volum: când stocarea e blocată; tastele: distruge() le dezleagă
    if (canta) porneste(); else { spune(); arata(); }
  }

  /* Pagina */
  function lista() {
    $("piese").setAttribute("aria-label", `Piesele din „${L.titlu}”`); $("piese").style.setProperty("--randuri", L.piese.length < 6 ? L.piese.length : Math.ceil(L.piese.length / 2));   // o listă scurtă stă pe o coloană, ca ordinea să se citească de sus în jos
    $("piese").replaceChildren(...L.piese.map((s) => {
      const p = piesa(s), li = document.createElement("li"); li.innerHTML = `<button type="button" class="rd-canta" data-piesa="${s}"><span>${p.titlu}</span><small>${minute(p.secunde)}</small></button><a href="/joc/${s}" aria-label="Jocul ${p.joc}">${p.joc}</a>`;
      li.firstElementChild.addEventListener("click", () => porneste((c) => c.alege(s))); return li;
    }));
    for (const b of $("liste").children) b.setAttribute("aria-pressed", String(b.dataset.lista === L.id)); pune($("playlist"), L.titlu);
  }
  /** Piesele sărite pentru că nu au venit. muzica.js le însemnează numai în panoul ei, în ordinea listei. */
  const lipsesc = () => { const r = M?.panou.querySelectorAll(".mz-durata") ?? []; return new Set(L.piese.filter((s, k) => /nu se încarcă/.test(r[k]?.textContent))); };
  function arata() {
    const s = M?.stare, setari = depozit.get("gro:muzica"), lipsa = lipsesc(), p = piesa(s?.piesa ?? L.piese[0]), canta = vrea && !!s?.canta, v = Math.round((s?.volum ?? volumCerut ?? volumDin(setari)) * 100), amestecat = s?.amestecat ?? citeste(setari).amestecat === true;
    r.classList.toggle("rd-merge", vrea); r.classList.toggle("rd-viu", canta); $("porneste").setAttribute("aria-label", vrea ? "Oprește radioul" : "Pornește radioul");
    pune($("piesa"), p.titlu); pune($("joc"), p.joc); $("joc").href = `/joc/${p.slug}`; $("joc").setAttribute("aria-label", `Jocul ${p.joc}`);
    r.classList.toggle("rd-are-mesaj", !!mesaj); pune($("stare"), mesaj || (canta ? `Se aude „${p.titlu}”, din ${p.joc}.` : ""));
    if (Number($("volum").value) !== v) $("volum").value = v; $("volum").style.setProperty("--v", `${v}%`); $("volum").setAttribute("aria-valuetext", `${v}%`);
    for (const b of $("piese").querySelectorAll("button")) { const x = b.dataset.piesa; if (x === p.slug) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); pune(b.lastElementChild, lipsa.has(x) ? "nu se încarcă" : minute(piesa(x).secunde)); }
    if (amestecat) $("amestecat").hidden = false; $("amestecat").setAttribute("aria-pressed", String(amestecat));   // pornit dintr-un joc, schimbă ordinea și aici: se vede și se poate opri. Altfel nu apare
  }

  $("liste").append(...PLAYLISTURI.map((l) => { const b = Object.assign(document.createElement("button"), { type: "button", className: "rd-lista", innerHTML: `${l.titlu}<small>${cuprins(l)}</small>` }); b.dataset.lista = l.id; b.addEventListener("click", () => alegePlaylist(l)); return b; }));
  $("porneste").addEventListener("click", comuta); $("inapoi").addEventListener("click", () => sari(-1)); $("inainte").addEventListener("click", () => sari(1));
  $("volum").addEventListener("input", (e) => { volumCerut = Number(e.target.value) / 100; if (M) M.comenzi.volum(volumCerut); else adu(); arata(); });
  $("amestecat").addEventListener("click", () => adu().then(() => { M?.comenzi.amesteca(!M.stare.amestecat); arata(); }));
  $("deschide").addEventListener("click", () => { const da = r.classList.toggle("rd-deschis"); $("panou").hidden = !da; $("deschide").setAttribute("aria-expanded", String(da)); });
  r.addEventListener("keydown", (e) => { if (e.repeat && e.key === "Enter" && e.target.closest("button")) e.preventDefault(); });   // ținut apăsat, Enter ar tot porni și opri
  document.addEventListener("visibilitychange", () => { if (document.hidden && vrea && !IN_FUNDAL) opreste(); });
  addEventListener("pagehide", () => { if (vrea) opreste(); });

  for (const e of ["pointerenter", "pointerdown", "focusin"]) r.addEventListener(e, adu, { once: true, passive: true });
  const aproape = new IntersectionObserver((e) => { if (!e.at(-1).isIntersecting) return; aproape.disconnect(); if (window.requestIdleCallback) requestIdleCallback(adu, { timeout: 3000 }); else setTimeout(adu, 1200); }, { rootMargin: "50%" });
  // pe telefon comenzile se văd sub butonul listei; le muta și în pagină, ca Tab și cititorul de ecran să meargă în ordinea de pe ecran
  const ingust = matchMedia("(max-width:760px)"), aseaza = () => { const c = $("comenzi"), f = document.activeElement; if (ingust.matches) $("deschide").after(c); else $("deschide").before(c); if (c.contains(f)) f.focus({ preventScroll: true }); };
  ingust.addEventListener("change", aseaza); aseaza(); lista(); arata(); aproape.observe(r);
}

/* ─── Desenul ─── */
const NU_MERGE = "Muzica nu se poate asculta\u00a0acum.", ALTUNDEVA = "Ai pornit muzica în altă\u00a0pagină.";
// linia iconițelor iese pe ecran la vreo 1,75 px, ca la iconițele din carduri (1,6–1,9)
const svg = (d, m = 24) => `<svg viewBox="0 0 ${m} ${m}" fill="none" stroke="currentColor" stroke-width="${m === 48 ? 2.2 : 1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const MARCAJ = `<section class="rd" aria-labelledby="rd-titlu">
<div class="rd-fasie">
<button type="button" class="rd-porneste" data-rd="porneste">${svg('<path class="rd-pornire" d="M15 10v28l24-14z"/><path class="rd-pauza" d="M14 12h6v24h-6zM28 12h6v24h-6z"/>', 48)}</button>
<div class="rd-text"><h2 id="rd-titlu">Radio GAMES.ro</h2><p class="rd-acum"><span class="rd-piesa" data-rd="piesa"></span><span>din <a data-rd="joc"></a></span></p><p class="rd-stare" role="status" data-rd="stare"></p></div>
<div class="rd-comenzi" data-rd="comenzi"><button type="button" class="rd-mic" data-rd="inapoi" aria-label="Piesa anterioară">${svg('<path d="M18.5 6v12L9 12zM5.5 6v12"/>')}</button><button type="button" class="rd-mic" data-rd="inainte" aria-label="Piesa următoare">${svg('<path d="M5.5 6v12l9.5-6zM18.5 6v12"/>')}</button><label class="rd-volum">${svg('<path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>')}<input type="range" min="0" max="100" step="5" data-rd="volum" aria-label="Volumul muzicii"></label></div>
<button type="button" class="rd-deschide" data-rd="deschide" aria-expanded="false" aria-controls="rd-panou"><span class="rd-nume" data-rd="playlist"></span><span class="rd-ascuns">, liste și piese</span><span class="rd-scurt" aria-hidden="true">Liste</span>${svg('<path d="M6 9.5l6 6 6-6"/>')}</button>
</div>
<div class="rd-panou" id="rd-panou" data-rd="panou" hidden>
<div class="rd-liste" role="group" aria-label="Playlisturi" data-rd="liste"></div>
<ol class="rd-piese" data-rd="piese"></ol>
<div class="rd-jos"><p>Muzică originală, compusă cu Gemini</p><button type="button" class="rd-amestecat" data-rd="amestecat" aria-pressed="false" hidden>Amestecat</button></div>
</div>
</section>`;
// Măsurile sunt cele ale cardurilor de pe pagină: aceeași ramă, aceeași pătrățică la stânga, același titlu de secțiune. Fără strălucire: singurul element luminos e jocul următor.
const STIL = `
.rd{background:var(--bg-cabinet);border:1px solid rgba(0,229,255,.22);border-radius:var(--radius-cabinet);transition:border-color var(--speed-hover) ease}
.rd-viu{border-color:rgba(0,229,255,.5)}
.rd [hidden]{display:none}.rd svg{flex:none;width:24px;height:24px;display:block}
.rd button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rd-scurt{display:none}.rd-ascuns,.rd-stare{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.rd-fasie{display:grid;grid-template-columns:60px minmax(0,1fr) auto auto;grid-template-rows:minmax(calc(5.75rem - 2px),auto);align-items:center;column-gap:16px;padding:0 18px 0 16px}
.rd .rd-porneste{width:60px;height:60px;display:grid;place-items:center;border-radius:12px;background:rgba(0,229,255,.05);border:1px solid rgba(0,229,255,.16);color:var(--neon-cyan);transition:background var(--speed-hover) ease,border-color var(--speed-hover) ease}
.rd .rd-porneste svg{width:38px;height:38px}.rd-pauza,.rd-merge .rd-pornire{display:none}.rd-merge .rd-pauza{display:inline}
.rd-viu .rd-porneste{background:rgba(0,229,255,.14);border-color:var(--neon-cyan)}
.rd-text{position:relative}.rd h2{font-family:var(--font-display);font-weight:800;font-size:1.35rem;line-height:1.75rem;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.rd-acum,.rd-are-mesaj .rd-stare{display:flex;flex-wrap:wrap;column-gap:.5em;font-size:.9rem;line-height:1.25rem;color:var(--text-dim)}
.rd-piesa{color:var(--text)}.rd-are-mesaj .rd-acum{display:none}.rd-are-mesaj .rd-stare{position:static;width:auto;height:auto;clip-path:none;white-space:normal}
.rd a{color:var(--neon-cyan);text-decoration:none}
.rd-acum a{position:relative}.rd-acum a::after{content:"";position:absolute;inset:-14px -10px}
.rd-comenzi{display:flex;align-items:center;gap:4px}
.rd .rd-mic{width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:var(--radius-btn);background:transparent;color:var(--text-dim)}
.rd-volum{display:flex;align-items:center;gap:8px;margin:0 4px 0 8px;color:var(--text-dim)}
.rd-volum input{appearance:none;-webkit-appearance:none;width:112px;height:44px;border-radius:var(--radius-btn);background:transparent;cursor:pointer;touch-action:pan-y}
.rd-volum input::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:linear-gradient(90deg,var(--neon-cyan) var(--v),rgba(154,163,192,.3) var(--v))}
.rd-volum input::-moz-range-track{height:3px;border-radius:2px;background:linear-gradient(90deg,var(--neon-cyan) var(--v),rgba(154,163,192,.3) var(--v))}
.rd-volum input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-6.5px;border:0;border-radius:50%;background:var(--text)}
.rd-volum input::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:var(--text)}
.rd .rd-deschide{position:relative;width:11.2rem;height:44px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 12px 0 16px;border:1px solid rgba(0,229,255,.25);border-radius:999px;background:transparent;font-family:var(--font-mono);font-size:.75rem;white-space:nowrap}
.rd-deschide svg{color:var(--text-dim);transition:transform var(--speed-hover) ease}.rd-deschis .rd-deschide svg{transform:rotate(180deg)}
.rd-panou{display:grid;grid-template-columns:15rem minmax(0,1fr);gap:14px 32px;padding:16px 18px 14px 16px;border-top:1px solid rgba(0,229,255,.16)}
.rd-liste{display:grid;align-content:start;gap:4px}
.rd .rd-lista{min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 12px;border:1px solid transparent;border-radius:var(--radius-btn);background:transparent;font-size:.9rem;text-align:left;color:var(--text-dim)}
.rd-lista small{font-family:var(--font-mono);font-size:.68rem;color:var(--text-dim);white-space:nowrap}
.rd .rd-lista[aria-pressed=true],.rd .rd-amestecat[aria-pressed=true]{border-color:rgba(0,229,255,.28);background:rgba(0,229,255,.05);color:var(--text)}
.rd-piese{list-style:none;display:grid;grid-auto-flow:column;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(var(--randuri),auto);align-content:start;column-gap:24px}
.rd-piese li{display:flex;align-items:center;border-bottom:1px solid rgba(0,229,255,.1)}
.rd .rd-canta{flex:1;min-width:0;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;border:0;background:transparent;font-size:.9rem;line-height:1.2;text-align:left}
.rd-canta small{position:relative;top:2px;font-family:var(--font-mono);font-size:.72rem;font-weight:400;color:var(--text-dim)}
.rd-piese a{min-height:44px;width:7rem;display:flex;align-items:center;padding-left:16px;font-size:.85rem}
.rd .rd-canta[aria-current]{font-weight:700}.rd-viu .rd-canta[aria-current] span::before{content:"";display:inline-block;width:.55em;height:.7em;margin-right:.5em;background:var(--neon-cyan);clip-path:polygon(0 0,100% 50%,0 100%)}
.rd-jos{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px;font-size:.8rem;color:var(--text-dim)}
.rd .rd-amestecat{min-height:44px;padding:0 12px;border:1px solid rgba(0,229,255,.16);border-radius:var(--radius-btn);background:transparent;font-size:.85rem}
body:has(#gro-consimtamant) .rd :is(button,a,input){scroll-margin-bottom:220px}
@media (hover:hover){.rd a:hover{color:var(--amber)}.rd .rd-porneste:hover,.rd .rd-deschide:hover{border-color:var(--neon-cyan)}.rd .rd-mic:hover,.rd .rd-lista:hover{color:var(--text)}.rd .rd-canta:hover{color:var(--neon-cyan)}}
@media (max-width:1060px){
.rd-acum{display:block}.rd-acum>span{display:block;white-space:nowrap}.rd-piesa{overflow:hidden;text-overflow:ellipsis}
.rd-volum input{width:76px}.rd-panou{grid-template-columns:minmax(0,1fr)}.rd-liste{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.rd .rd-lista{min-height:52px;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;border-color:rgba(0,229,255,.16)}
}
@media (max-width:760px){
.rd-fasie{grid-template-columns:52px minmax(0,1fr) auto;column-gap:14px;padding:0 8px 0 12px}
.rd .rd-porneste{width:52px;height:52px}.rd .rd-porneste svg{width:36px;height:36px}
.rd h2{font-size:1.12rem;line-height:1.4rem;letter-spacing:.04em}.rd-acum,.rd-are-mesaj .rd-stare{font-size:.88rem;line-height:1.2rem}
.rd-comenzi{display:none}.rd-deschis .rd-comenzi{display:flex;grid-area:2/1/auto/-1;margin-top:-8px;padding:0 4px 8px 0}.rd-comenzi .rd-mic:first-child{width:52px}.rd-volum{flex:1;max-width:300px;margin:0 0 0 12px}.rd-volum input{flex:1;min-width:0}
.rd .rd-deschide{grid-area:1/3;width:auto;padding:0 2px 0 8px;gap:4px;justify-content:flex-end;border-color:transparent}.rd-scurt{display:inline;color:var(--text-dim)}.rd-nume{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.rd-panou{padding:14px 12px 12px}.rd-liste{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:640px){.rd-piese{grid-auto-flow:row;grid-template-columns:minmax(0,1fr);grid-template-rows:none}}
@media (max-width:359px){.rd-fasie{padding-right:0}.rd .rd-deschide{width:44px}.rd-scurt{display:none}.rd-deschis .rd-comenzi{padding-right:12px}}
@media (prefers-reduced-motion:reduce){.rd,.rd *{transition:none!important}}
`;

const loc = globalThis.document?.getElementById("radio");
if (loc) monteaza(loc);
