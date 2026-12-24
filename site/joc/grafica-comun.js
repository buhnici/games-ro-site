// ==== GAMES.ro — codul comun al jocurilor cu grafică nouă (v1, 24.12.2026) ====
// Fără dependențe: funcțiile care desenează primesc biblioteca 3D ca prim argument (T), ca pagina să pornească înaintea ei și ca un joc 2D
// să nu o ceară deloc. Se importă peste tot cu exact același nume, "./grafica-comun.js?v=1"; altfel browserul încarcă două copii.
// Cum se folosește, cu exemple și capcane: fabrica/grafica/GHID.md.

/* ─── Mărunțișuri ─── */
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const treaptaLina = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Apropiere lină de o țintă, aceeași la orice număr de cadre pe secundă; `k` = cât de repede (1/s). */
export const spre = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
/** Hazard cu seed, același la fiecare încărcare: decorul nu se schimbă de la o vizită la alta. */
export function mulberry32(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ─── Stocare: localStorage poate lipsi, poate fi plin sau poate arunca la simpla citire ─── */
export const depozit = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); return true; } catch { return false; } },
};

/* ─── Bucla: pas fix pentru reguli, desen la fiecare cadru ─── */
/**
 * `pas` în secunde. `logica()` se cheamă o dată la fiecare pas, doar cât `activ()` e adevărat.
 * `cadru(a, dt, timp)`: a = fracția din pasul curent (0–1), pentru interpolare; dt = timpul real de la cadrul trecut, în secunde.
 * Dacă `cadru` întoarce `false`, nu s-a desenat nimic, iar regulile așteaptă: nimeni nu pierde o partidă pe care nu o vede. Întoarce ce dă `R.deseneaza`.
 * Nu desenează cât timp scena are lățime zero sau fila e ascunsă. `reia()` pune ceasul pasului la zero: se cheamă la start.
 * După `reia()`, timpul pierdut înainte de primul cadru nu se numără: pornirea sunetului ține pagina pe loc vreo 200 ms la primul Start.
 * `maxPasi: 1` pentru jocurile pe casete: după o sacadare lungă se face un singur pas, ca jucătorul să poată vira. La jocurile cu fizică rămâne nelimitat.
 */
export function creeazaBucla({ scena, pas, activ, logica, cadru, maxPasi = Infinity }) {
  let ultim = 0, rest = 0, timp = 0, gata = false, desenat = true;
  const B = { reia() { rest = 0; ultim = performance.now(); }, opreste() { gata = true; } };
  const tic = (acum) => {
    if (gata) return; requestAnimationFrame(tic);               // programat întâi: o eroare într-un cadru nu oprește jocul
    const dt = Math.min(0.25, Math.max(0, (acum - ultim) / 1000)); ultim = Math.max(ultim, acum);   // după un blocaj, primul cadru vine cu o oră de dinaintea lui
    if (document.hidden || !scena.clientWidth || !scena.clientHeight) return;
    timp += dt;
    if (!desenat) rest = 0;
    else if (activ()) { let n = 0; rest += dt; while (rest >= pas - 1e-9 && n < maxPasi && activ()) { rest -= pas; n++; logica(); } if (!activ() || (n === maxPasi && dt > pas)) rest = 0; }
    desenat = false; desenat = cadru(clamp(rest / pas, 0, 1), dt, timp) !== false;
  };
  requestAnimationFrame((t) => { ultim = t; tic(t); }); return B;
}

/* ─── Pagina: ecranele, pauza, sunetul, tot ecranul, ceasul ─── */
/** Adevărat când tasta e scrisă într-un câmp de text: atunci nu e o comandă a jocului. */
export const scrieText = (e) => !!e.target?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable='false'])");
/**
 * Leagă elementele cu id-urile din cadrul paginii (vezi snake.html): scena, c, porneste, b-reia, pauza, mare, sunet, ecran-start, ecran-final,
 * din-nou, start-loc, start-titlu, start-nota, anunt, streak, clock-time, clock-date. Cele care lipsesc sunt sărite.
 * `laStart()` pornește o partidă nouă; `laMarime(l, h)` vine la fiecare schimbare de mărime, niciodată cu zero.
 * `laTexte()`, opțional, vine de câte ori pagina a scris textele ecranului de pauză, și după o placă grafică pierdută și revenită: jocul care are atunci alt ecran („2048!”) și le pune la loc pe ale lui.
 * Starea are trei părți: `P.stare` ("incarca", "start", "joc", "final"), `P.pauza` și `P.imagine` (fals cât placa grafică e pierdută).
 */
export function creeazaPagina({ slug, sunet, streak, laStart, laPauza, laMarime, laTexte }) {
  const $ = (id) => document.getElementById(id), scena = $("scena"), asculta = (id, f) => $(id)?.addEventListener("click", f);
  const vechi = new Map();                                      // textele din pagină, cât timp peste ele stă altceva
  const scrie = (id, text) => { const e = $(id); if (!e) return; if (text !== null) { if (!vechi.has(id)) vechi.set(id, e.textContent); e.textContent = text; } else if (vechi.has(id)) { e.textContent = vechi.get(id); vechi.delete(id); } };
  let tFinal = 0, tImagine = 0, mesaj = "", reincarca = false, iesit = false;
  scena.dataset.pagina = "1"; $("paznic")?.remove(); $("porneste").hidden = false;   // de aici încolo mesajele le dă codul acesta, nu paznicul din pagină
  /** Textele și butoanele ecranului de start, după stare. Singurul loc care le schimbă. */
  function potriveste() {
    const p = P.pauza && !mesaj, b = $("porneste");
    scrie("start-titlu", p ? "Pauză" : null); scrie("start-nota", mesaj || (p ? "Jocul te așteaptă exact unde l-ai lăsat." : null)); scrie("porneste", mesaj ? "Reîncarcă pagina" : p ? "Continuă" : null);
    if ($("start-loc")) $("start-loc").hidden = p; b.hidden = !!mesaj && !reincarca; b.disabled = !mesaj && (P.stare === "incarca" || !P.imagine);
    if ($("b-reia")) { $("b-reia").hidden = !p; $("b-reia").disabled = !P.imagine; } if ($("din-nou")) $("din-nou").disabled = !P.imagine; if (p) laTexte?.();
  }
  /** Aduce scena la vedere, numai dacă nu e deja: după tot ecranul, pagina e derulată unde era înainte. */
  const inVedere = () => { if (!scena.classList.contains("mare")) scena.scrollIntoView({ block: "nearest" }); };
  const P = {
    $, scena, canvas: $("c"), stare: "incarca", pauza: false, imagine: true,
    redus: matchMedia("(prefers-reduced-motion: reduce)").matches,
    mobil: matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 600,
    activ: () => P.stare === "joc" && !P.pauza && P.imagine,
    anunta(t) { if ($("anunt")) $("anunt").textContent = t; },
    /** Arată un singur ecran ("start", "final" sau "" pentru niciunul); bordul din scenă se vede doar în joc. Clasa `in-joc` oprește derularea cu degetul. */
    arata(nume) { for (const e of ["start", "final"]) if ($(`ecran-${e}`)) $(`ecran-${e}`).hidden = e !== nume; for (const id of ["hud", "pauza"]) if ($(id)) $(id).hidden = nume !== ""; scena.classList.toggle("in-joc", nume === ""); },
    gata() { P.stare = "start"; mesaj = ""; vechi.delete("porneste"); $("porneste").textContent = "Pornește"; scena.dataset.gata = "1"; potriveste(); P.arata("start"); },
    porneste() {
      if (P.stare === "incarca" || !P.imagine) return; sunet?.init(); document.activeElement?.blur?.();
      if (P.pauza) { P.pauza = false; potriveste(); P.arata(""); return; }
      if (P.mobil && !iesit) P.mare(true); inVedere();   // pe o fereastră scundă se vede tot terenul
      P.stare = "joc"; potriveste(); P.arata(""); laStart();
    },
    opreste() {
      if (!P.activ()) return; P.pauza = true; potriveste(); P.arata("start"); $("porneste").focus({ preventScroll: true }); laPauza?.();
    },
    /**
     * Sfârșitul partidei: ecranul de final apare după `dupa` secunde, dar Enter reia oricând. `loc` = [x, y] în pixeli față de scenă, locul în care s-a terminat:
     * panoul se așază în partea opusă, prin clasele la-stanga / la-dreapta (pe lat) și la-sus / la-jos (pe înalt). Fără `loc` stă la mijloc.
     */
    incheie(dupa = 0, loc = null) { P.stare = "final"; $("pauza").hidden = true; const l = scena.clientWidth / 2, h = scena.clientHeight / 2, k = { stanga: loc && loc[0] >= l, dreapta: loc && loc[0] < l, sus: loc && loc[1] >= h, jos: loc && loc[1] < h }; for (const x in k) $("ecran-final")?.classList.toggle(`la-${x}`, !!k[x]); clearTimeout(tFinal); tFinal = setTimeout(() => { if (P.stare === "final" && !mesaj) { P.arata("final"); $("din-nou")?.focus({ preventScroll: true }); } }, dupa * 1000); },
    /** Mesaj când grafica nu poate porni deloc; `cuReincarcare` pune butonul de reîncărcare. Un `gata()` de mai târziu îl șterge. */
    faraGrafica(text, cuReincarcare) { P.stare = "incarca"; P.pauza = false; mesaj = text; reincarca = !!cuReincarcare; scena.dataset.gata = "1"; potriveste(); P.arata("start"); },
    /** Placa grafică s-a pierdut pe parcurs. Partida intră în pauză și nimic nu o mai poate porni; după `dupa` secunde apare sfatul de reîncărcare. */
    faraImagine(text = "Grafica 3D s-a oprit. Reîncarcă pagina ca să continui.", dupa = 6) {
      P.opreste(); P.imagine = false; sunet?.adoarme(); potriveste(); clearTimeout(tImagine);
      tImagine = setTimeout(() => { mesaj = text; reincarca = true; potriveste(); P.arata("start"); }, dupa * 1000);
    },
    /** Placa a revenit și scena e refăcută: jocul se întoarce exact unde era, oricât a durat. */
    cuImagine() { clearTimeout(tImagine); const cuMesaj = !!mesaj; P.imagine = true; mesaj = ""; potriveste(); if (cuMesaj) P.arata(P.stare === "final" ? "final" : "start"); sunet?.trezeste(); },
    /** Un canvas nou în locul celui vechi: cel care a avut un context WebGL nu mai poate da unul 2D. */
    canvasNou() { const v = P.canvas, n = v.cloneNode(false); try { const gl = v.getContext("webgl2"); if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* nu avea context */ } v.replaceWith(n); P.canvas = n; return n; },
    mare(da) {
      scena.classList.toggle("mare", da); document.documentElement.style.overflow = da ? "hidden" : "";
      $("mare").setAttribute("aria-pressed", String(da)); $("mare").setAttribute("aria-label", da ? "Ieși din tot ecranul" : "Pe tot ecranul");
      $("mare-da").toggleAttribute("hidden", da); $("mare-nu").toggleAttribute("hidden", !da); P.masoara(); if (!da) inVedere();
    },
    masoara() { const l = scena.clientWidth, h = scena.clientHeight; if (l && h) laMarime?.(l, h); },
  };
  asculta("porneste", () => { if (mesaj) location.reload(); else P.porneste(); }); asculta("din-nou", () => P.porneste()); asculta("pauza", () => P.opreste());
  asculta("b-reia", () => { if (!P.imagine) return; P.pauza = false; P.porneste(); });
  asculta("mare", (e) => {
    const da = !scena.classList.contains("mare"); iesit = !da; P.mare(da); e.currentTarget.blur();   // pe telefon, cine a ieșit din tot ecranul rămâne așa și la partida următoare
    try { const r = da ? !P.mobil && scena.requestFullscreen?.() : document.fullscreenElement && document.exitFullscreen(); r?.catch?.(() => {}); } catch { /* rămâne varianta din CSS */ }
  });
  // în tot ecranul adevărat, tasta Escape o ia browserul: ieșirea care nu vine din buton pune pauză, cum spun regulile
  document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement) return; if (!P.mobil && scena.classList.contains("mare")) { P.mare(false); P.opreste(); } requestAnimationFrame(inVedere); });   // fereastra își ia mărimea la loc abia acum
  const afisSunet = () => { const da = sunet.pornit; $("sunet").setAttribute("aria-pressed", String(da)); $("sunet").setAttribute("aria-label", da ? "Sunet pornit" : "Sunet oprit"); $("sunet-unde").toggleAttribute("hidden", !da); $("sunet-mut").toggleAttribute("hidden", da); };
  if (sunet && $("sunet")) { afisSunet(); asculta("sunet", (e) => { sunet.init(); sunet.comuta(); afisSunet(); e.currentTarget.blur(); }); }
  if (sunet) {   // pornirea sunetului ține pagina pe loc vreo 250 ms: se face la primul gest de pe pagină, ca să nu cadă în prima secundă de joc
    const gesturi = ["pointerdown", "pointerup", "keydown"], prima = () => { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; for (const g of gesturi) document.removeEventListener(g, prima, true); sunet.init(); };
    for (const g of gesturi) document.addEventListener(g, prima, true);
  }
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const camp = scrieText(e), t = e.target instanceof Element ? e.target : document.body, buton = t.closest("button, a, summary");
    // cât e o partidă deschisă, săgețile și Space sunt ale jocului: fără asta pagina se derulează la pierdere și în pauză
    if (!camp && (P.stare === "joc" || P.stare === "final") && (t === document.body || scena.contains(t)) && (/^Arrow/.test(e.code) || /^Arrow/.test(e.key) || (e.code === "Space" && !buton))) e.preventDefault();   // `key`: săgețile de pe tastatura numerică, cu Num Lock stins
    if (e.repeat) return;
    if (e.code === "Escape") { if (P.activ()) P.opreste(); else if (scena.classList.contains("mare")) P.mare(false); }
    if (camp) return;
    if (e.code === "KeyP") { if (P.activ()) P.opreste(); else if (P.pauza) P.porneste(); }
    if (e.code === "Enter" && !buton && !P.activ()) P.porneste();
  });
  scena.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("visibilitychange", () => { if (document.hidden) { P.opreste(); sunet?.adoarme(); } else if (P.imagine) sunet?.trezeste(); });
  new ResizeObserver(() => P.masoara()).observe(scena);
  // bannerul de consimțământ stă peste josul ferestrei: cât e deschis, ecranele lasă loc sub ele (`--loc-jos` în CSS), ca „Pornește” să rămână la vedere
  const loc = () => { const b = $("gro-consimtamant"); scena.style.setProperty("--loc-jos", b ? `${Math.ceil(innerHeight - b.getBoundingClientRect().top)}px` : "0px"); };
  new MutationObserver(loc).observe(document.body, { childList: true }); addEventListener("resize", loc); loc();
  const ceas = () => { const d = new Date(); if ($("clock-time")) $("clock-time").textContent = d.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" }); if ($("clock-date")) $("clock-date").textContent = d.toLocaleDateString("ro-RO"); };
  ceas(); setInterval(ceas, 15000); if ($("streak") && streak) $("streak").textContent = streak();
  return P;
}
/**
 * Glisarea cu degetul sau cu mouse-ul. `laDirectie("UP" | "DOWN" | "LEFT" | "RIGHT")` vine din mișcare, după `prag` pixeli, nu la ridicarea degetului.
 * O a doua direcție din același gest cere `iar` pixeli și o axă de 2,5 ori mai lungă decât cealaltă: un cârlig la capătul gestului sau un arc de până la
 * un sfert de cerc, oricât de mare, nu mai virează singure. `iar: Infinity` = o singură direcție pe gest (2048).
 * Comanda e a degetului care se mișcă primul: unul care doar stă pe ecran (telefonul ținut cu două mâini) nu blochează glisările celuilalt.
 * Când se așază un deget nou, celelalte se măsoară de unde sunt atunci, ca alunecările mici ale unui deget odihnit să nu se adune într-o glisare.
 */
export function creeazaGlisare(scena, { activ, laDirectie, prag = 10, iar = 30 }) {
  const jos = new Map(); let deget = null, x0 = 0, y0 = 0, mers = null;   // `jos`: degetele de pe scenă, fiecare cu locul de unde pleacă și locul de acum; `deget`: cel care are comanda
  const V = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] }, dir = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "RIGHT" : "LEFT") : dy > 0 ? "DOWN" : "UP");
  const cere = (d, e) => { mers = d; x0 = e.clientX; y0 = e.clientY; laDirectie(d); }, ia = (id, q) => { deget = id; [x0, y0] = q; mers = null; };
  scena.addEventListener("pointerdown", (e) => { if (deget === e.pointerId || !activ() || e.target.closest("button, a, input")) return; e.preventDefault(); for (const [id, q] of jos) if (id !== deget) [q[0], q[1]] = [q[2], q[3]]; jos.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY]); });
  scena.addEventListener("pointermove", (e) => {
    const q = jos.get(e.pointerId); if (!q || !activ()) return; q[2] = e.clientX; q[3] = e.clientY; if (deget === null && Math.max(Math.abs(e.clientX - q[0]), Math.abs(e.clientY - q[1])) >= prag) ia(e.pointerId, q);
    if (e.pointerId !== deget) { if (deget !== null && Math.max(Math.abs(e.clientX - q[0]), Math.abs(e.clientY - q[1])) >= prag) jos.delete(e.pointerId); return; }   // s-a mișcat cât comanda era la altul: nu mai contează până nu e ridicat, altfel un gest cu două degete ar da două mutări
    const dx = e.clientX - x0, dy = e.clientY - y0, m = Math.max(Math.abs(dx), Math.abs(dy)), n = Math.min(Math.abs(dx), Math.abs(dy));
    if (!mers) { if (m >= prag && (m >= n * 1.4 || m >= prag * 2)) cere(dir(dx, dy), e); return; }   // pe diagonală mai așteaptă puțin, să se vadă încotro merge
    const [a, b] = V[mers], inainte = dx * a + dy * b;
    if (inainte > 0 && inainte >= n && inainte >= m - 1e-9) { x0 = e.clientX; y0 = e.clientY; } else if (m >= iar && m >= n * 2.5) cere(dir(dx, dy), e);   // cât merge tot înainte, măsurarea se ia de la capăt
  });
  const gata = (e) => { const q = jos.get(e.pointerId); if (!q) return; jos.delete(e.pointerId); if (deget === null) ia(e.pointerId, q); if (e.pointerId !== deget) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (!mers && e.type === "pointerup" && activ() && Math.max(Math.abs(dx), Math.abs(dy)) >= prag) cere(dir(dx, dy), e); deget = null; };
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, gata);
}
/** Obiectul citit de fabrica/grafica/robot.mjs. Există doar cu ?robot=1 și nu poate juca în locul comenzilor: doar arată starea și fixează calitatea. */
export function expuneRobot(obiect) { if (new URLSearchParams(location.search).get("robot") === "1") window.__robot = obiect; }

/* ─── Sunetul: tot ce se aude e sintetizat aici ─── */
/** Contextul audio se face abia la primul gest (`init`). Alegerea pornit/oprit ține minte la `gro:<slug>:sunet`. */
export function creeazaSunet(slug, { volum = 0.6, ecou = 1.8 } = {}) {
  const corzi = new Map(); let alb = null, urm = 0, k = 0;
  const S = {
    ac: null, pornit: depozit.get(`gro:${slug}:sunet`) !== "0",
    init() {
      if (S.ac) { S.trezeste(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { S.ac = new AC(); } catch { return; }
      const ac = S.ac, n = ac.sampleRate * 2; S.iesire = ac.createGain(); S.iesire.gain.value = S.pornit ? volum : 0;
      const cp = ac.createDynamicsCompressor(); S.iesire.connect(cp); cp.connect(ac.destination);
      alb = ac.createBuffer(1, n, ac.sampleRate); const d = alb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const L = Math.floor(ac.sampleRate * ecou), ir = ac.createBuffer(2, L, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let z = 0; for (let i = 0; i < L; i++) { z += (Math.random() * 2 - 1 - z) * 0.45; x[i] = z * Math.pow(1 - i / L, 3.2); } }
      const cv = ac.createConvolver(); cv.buffer = ir; S.sala = ac.createGain(); S.sala.gain.value = 0.35; S.sala.connect(cv); cv.connect(S.iesire); urm = ac.currentTime + 0.2;
    },
    adoarme() { S.ac?.suspend(); }, trezeste() { if (S.ac?.state === "suspended") S.ac.resume(); },
    comuta() { S.pornit = !S.pornit; depozit.set(`gro:${slug}:sunet`, S.pornit ? "1" : "0"); S.ac && S.iesire.gain.setTargetAtTime(S.pornit ? volum : 0, S.ac.currentTime, 0.03); },
    /** Volumul e jos din prima clipă, nu abia de la `t`: din rotunjire, primul eșantion poate cădea înaintea lui `t` și ar ieși la volum plin, ca un pocnet. */
    _iese(nod, vol, dur, cand, atac, sala) { const ac = S.ac, t = ac.currentTime + Math.max(0, cand), g = ac.createGain(); g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atac); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); nod.connect(g); g.connect(S.iesire); if (sala) { const w = ac.createGain(); w.gain.value = sala; g.connect(w); w.connect(S.sala); } return t; },
    /** Un ton: frecvența `f` (poate aluneca spre `f1`), durata, volumul. */
    ton(f, dur, vol, { tip = "sine", cand = 0, atac = 0.008, f1 = f, sala = 0 } = {}) { if (!S.ac) return; const o = S.ac.createOscillator(); o.type = tip; const t = S._iese(o, vol, dur, cand, atac, sala); o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.start(t); o.stop(t + dur + 0.05); },
    /** O coardă ciupită (Karplus–Strong); `moale` 0–1 înmoaie atacul. */
    coarda(f, vol, { cand = 0, dur = 1.6, moale = 0.5, sala = 0.5 } = {}) {
      if (!S.ac) return; const ac = S.ac, sr = ac.sampleRate, cheie = `${f.toFixed(1)}|${moale}`; let b = corzi.get(cheie);
      if (!b) { const p = Math.max(2, Math.round(sr / f)), n = Math.floor(sr * 1.8), x = new Float32Array(n), a = 0.5; b = ac.createBuffer(1, n, sr); let z = 0; for (let i = 0; i < p; i++) { z += (Math.random() * 2 - 1 - z) * (1 - moale * 0.8); x[i] = z; } for (let i = p; i < n; i++) x[i] = (x[i - p] * a + x[i - p + (i > p ? -1 : 0)] * (1 - a)) * 0.9965; b.copyToChannel(x, 0); corzi.set(cheie, b); }
      const s = ac.createBufferSource(); s.buffer = b; const t = S._iese(s, vol, dur, cand, 0.003, sala); s.start(t); s.stop(t + dur + 0.05);
    },
    /** Zgomot filtrat care alunecă de la `f0` la `f1`: foșnet, praf, lovitură. */
    fosnet(dur, vol, { tip = "bandpass", f0 = 1200, f1 = 400, q = 0.8, cand = 0, atac = 0.01, sala = 0 } = {}) { if (!S.ac) return; const s = S.ac.createBufferSource(), f = S.ac.createBiquadFilter(); s.buffer = alb; f.type = tip; f.Q.value = q; s.connect(f); const t = S._iese(f, vol, dur, cand, atac, sala); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); s.start(t, Math.random()); s.stop(t + dur + 0.05); },
    /** Muzica: `nota(k, cand)` se cheamă pentru fiecare pas de `pas` secunde, puțin în avans. Se cheamă la fiecare cadru. */
    muzica(pas, nota) { if (!S.ac || S.ac.state !== "running") return; const t = S.ac.currentTime; if (urm < t - 0.4) urm = t + 0.06; while (urm < t + 0.2) { nota(k++, urm - t); urm += pas; } },
  };
  return S;
}

/* ─── 3D: rendererul cu trepte de calitate ─── */
/** Treptele: 0 = mică (fără compunere, umbre mici), 1 = medie, 2 = mare. Scena citește de aici cât decor pune și cât de mari sunt umbrele. */
export const TREPTE = [{ nume: "mică", dpr: 1.25, umbre: 1024, esantioane: 0 }, { nume: "medie", dpr: 1.6, umbre: 2048, esantioane: 2 }, { nume: "mare", dpr: 2, umbre: 4096, esantioane: 4 }];
/** Adevărat dacă există o placă grafică. Fără ea, browserul desenează 3D cu procesorul: merge, dar un cadru ține secunde. `software: true` o acceptă și pe aceea (jocurile fără variantă plană). */
export const areWebGL = ({ software = false } = {}) => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: !software }); if (!gl) return false;
    const d = gl.getExtension("WEBGL_debug_renderer_info"), placa = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension("WEBGL_lose_context")?.loseContext();
    return software || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(placa);   // după unele setări, browserul desenează din procesor fără să o spună
  } catch { return false; }
};
/**
 * R.deseneaza(scene, camera) alege singur drumul: direct pe treapta 0, prin compunere cu bloom pe celelalte.
 * Treapta se alege la încărcare cu `calibreaza`, din costul real al unui cadru. În joc coboară singură dacă desenul rămâne în urmă, iar pe ecranele de start și
 * de final urcă la loc dacă placa s-a eliberat (`urmareste` la fiecare cadru). O urcare ratată se reîncearcă după 8, 16, 32… secunde de liniște; după două căderi în joc de pe o treaptă nu o mai încearcă.
 * `laTreapta(t)` lasă scena să își rărească decorul: primește și treptele de urcare, deci eliberează cu `elibereaza(grup)` ce înlocuiește.
 * Bloomul ia doar ce trece de alb (`prag`), deci nu încețoșează jocul; cu `bloom: 0` trecerea lui nu se mai face deloc.
 * `culoare: false` = ce scriu shaderele jocului ajunge neschimbat pe ecran, fără curba ACES și fără trecerea în sRGB: pentru jocurile cu tabelă de culoare proprie.
 * `inainte(scene, camera)` se cheamă înaintea fiecărui desen, și în cadru, și la măsurarea costului: aici își face jocul trecerile proprii (umbre, măști). Ținta de desen se pune singură la loc.
 */
export function creeazaRandator(T, canvas, { expunere = 1, bloom = 0.3, raza = 0.5, prag = 1, culoare = true, inainte, laTreapta } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = culoare ? T.ACESFilmicToneMapping : T.NoToneMapping; if (!culoare) renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.toneMappingExposure = expunere; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const gl = renderer.getContext(), px = new Uint8Array(4); let comp = null, compus = "", trecere = null, halou = null, l = 2, h = 2, fixa = false, sarite = 0, lente = 0, nr = 0, rele = 0, linistit = 0, bune = 0, rabda = 0, rabdare = 8, ocupat = false; const cazute = [0, 0, 0], asteapta = (ms) => new Promise((r) => setTimeout(r, ms));
  renderer.info.autoReset = false; renderer.debug.checkShaderErrors = new URLSearchParams(location.search).get("robot") === "1";   // verificarea erorilor ține pagina pe loc la fiecare shader; o face robotul
  /** Pregătește compunerea pentru treapta curentă; fals pe treapta 0, unde se desenează direct pe ecran. */
  const compune = (scene, camera) => {
    const n = R.setari.esantioane; if (!n) return false;
    if (!comp) {
      comp = new T.EffectComposer(renderer, new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, samples: n })); comp.renderTarget1.samples = 0;
      trecere = new T.RenderPass(scene, camera); comp.addPass(trecere); halou = bloom ? new T.UnrealBloomPass(new T.Vector2(256, 256), bloom, raza, prag) : null; if (halou) comp.addPass(halou); const iesire = new T.OutputPass(); iesire.needsSwap = false; comp.addPass(iesire); compus = "";   // ultima trecere desenează pe ecran: fără schimb, scena cade mereu în ținta cu MSAA
    }
    const d = renderer.getPixelRatio(), m = `${l}×${h}×${d}`; if (m !== compus) { compus = m; comp.setPixelRatio(d); comp.setSize(l, h); }   // compunerea își ține mărimea ei: după o placă pierdută și revenită, canvasul o are deja pe cea bună
    trecere.scene = scene; trecere.camera = camera; return true;
  };
  /** Schimbarea mărimii golește canvasul, deci se face abia aici, lipită de desen: altfel fiecare redimensionare lasă un cadru gol pe ecran. */
  const aseaza = () => {
    const d = Math.min(window.devicePixelRatio || 1, R.setari.dpr), v = renderer.getSize(new T.Vector2()); if (v.x === l && v.y === h && renderer.getPixelRatio() === d) return;
    renderer.setPixelRatio(d); renderer.setSize(l, h, false);
  };
  const picteaza = (scene, camera) => {
    aseaza(); coaceAcum(renderer); const i = renderer.info; i.reset(); if (inainte) { inainte(scene, camera); renderer.setRenderTarget(null); } if (compune(scene, camera)) comp.render(); else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
    R.triunghiuri = i.render.triangles; R.desene = i.render.calls;
  };
  /** Încearcă treapta de deasupra. Compilarea merge pe firele browserului; până e gata rămâne pe ecran ultimul cadru, iar jocul nu pornește în gol (`deseneaza` întoarce fals). */
  const urca = async (scene, camera, buget) => {
    const t = R.treapta; ocupat = true;
    try {
      R.puneTreapta(t + 1); await R.pregateste(scene, camera); await asteapta(60); if (R.pierdut || fixa) return;   // câteva cadre de răgaz: fără bloom compilarea se termină pe loc, iar o aglomerare abia pornită ar scăpa nemăsurată
      if (R.cost(scene, camera) > buget) { rabda = rabdare; rabdare *= 2; R.puneTreapta(t); await R.pregateste(scene, camera); }
    } finally { ocupat = false; R.iarta(); }
  };
  const R = {
    renderer, treapta: 2, pierdut: false, get setari() { return TREPTE[R.treapta]; },
    marime(L, H) { L = Math.max(2, L); H = Math.max(2, H); if (L === l && H === h) return; l = L; h = H; R.iarta(); },
    puneTreapta(t) { R.treapta = clamp(t, 0, 2); comp?.dispose(); comp?.passes.forEach((p) => p.dispose?.()); comp = null; R.iarta(); laTreapta?.(R.treapta); },
    /** Robotul fixează treapta, ca două capturi să fie făcute la fel. */
    fixeaza(t) { fixa = true; R.puneTreapta(t); },
    /** Desenează un cadru. Întoarce fals când nu a desenat nimic; `cadru` din buclă trebuie să dea mai departe acest răspuns. */
    deseneaza(scene, camera) { if (R.pierdut || ocupat) return false; picteaza(scene, camera); return true; },
    /** Compilează toate materialele deodată, pe firele browserului, fără să țină pagina pe loc. De chemat o dată, cu scena gata: la prima vizită scurtează pornirea de trei ori. */
    async pregateste(scene, camera) {
      if (R.pierdut) return; const cu = compune(scene, camera), rt = cu ? comp.renderTarget2 : null; let gata; peTinta(renderer, rt, () => { gata = renderer.compileAsync(scene, camera); });
      if (cu && halou) { const b = halou, l = [b.materialHighPassFilter, ...b.separableBlurMaterials, b.compositeMaterial].filter(Boolean), s = new T.Scene(), g = new T.PlaneGeometry(2, 2); for (const m of l) s.add(new T.Mesh(g, m)); peTinta(renderer, rt, () => renderer.compile(s, new T.OrthographicCamera())); await candTotul(renderer, l); g.dispose(); }
      await coaceTot(renderer); await gata;
    },
    /** Milisecundele reale ale unui cadru, cu tot cu placa grafică: citirea unui pixel așteaptă până e gata desenul. Mediana a `n` cadre, ca o sughițare a calculatorului să nu conteze; peste 300 ms ajunge unul singur. */
    cost(scene, camera, n = 5) { const c = []; for (let i = 0; i <= n; i++) { const t = performance.now(); picteaza(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const x = performance.now() - t; if (i) c.push(x); if (i && x > 300) return x; } return c.sort((x, y) => x - y)[n >> 1]; },
    /**
     * Coboară treapta până când un cadru costă sub `buget` milisecunde. Se cheamă o dată (`await`), după ce scena e gata și mărimea e cunoscută.
     * Întoarce fals dacă și pe treapta 0 un cadru trece de `maxim`: placa nu poate duce scena, iar pagina trece la varianta plană.
     */
    async calibreaza(scene, camera, buget = 11, maxim = 60) {
      if (fixa) return true; let c; ocupat = true;   // cât se măsoară nu mai desenează nimeni: pe ecran rămâne primul cadru, iar `urmareste` nu schimbă treapta peste el
      try { for (;;) {
        c = R.cost(scene, camera); if (c > buget) { await asteapta(150); if (R.pierdut || fixa) return true; c = Math.min(c, R.cost(scene, camera)); }   // a doua măsurătoare, după o pauză: nu pedepsim placa pentru altă treabă a calculatorului
        if (c <= buget || R.treapta === 0) break; R.puneTreapta(c > buget * 8 ? 0 : R.treapta - 1); await R.pregateste(scene, camera); if (R.pierdut || fixa) return true;
      } } finally { ocupat = false; R.iarta(); }
      return c <= maxim;
    },
    /** Primele cadre după o schimbare compilează shadere: nu se numără. */
    iarta() { sarite = 40; lente = nr = rele = linistit = bune = 0; },
    /**
     * Se cheamă la fiecare cadru desenat. În joc: două ferestre lente de câte 60 de cadre, cu un desen care chiar costă, coboară treapta; un telefon în economie de energie
     * stă la 30 de cadre și cu scena goală, deci ritmul singur nu ajunge. `liniste: true` (ecranul de start sau de final): după câteva secunde ușoare urcă o treaptă.
     */
    urmareste(dt, scene, camera, { liniste = false, buget = 11 } = {}) {
      if (fixa || ocupat || R.pierdut) return; if (sarite > 0) { sarite--; return; } if (dt > 0.2) { linistit = 0; return; }
      if (liniste && R.treapta < 2 && cazute[R.treapta + 1] < 2 && (rabda -= dt) <= 0) {
        linistit = dt > 1 / 40 ? 0 : linistit + dt; if (linistit < 2) return; linistit = 0;
        if (R.cost(scene, camera, 3) > buget * 0.65) { bune = 0; linistit = -8; } else if (++bune >= 2) { bune = 0; urca(scene, camera, buget); } return;
      }
      if (R.treapta === 0) return; nr++; if (dt > 1 / 48) lente++; if (nr < 60) return; const rau = lente > 24; nr = lente = 0;
      if (!rau || R.cost(scene, camera) <= buget + 2) { rele = 0; if (rau) sarite = 300; } else if (++rele >= 2) { cazute[R.treapta]++; R.puneTreapta(R.treapta - 1); }
    },
    info() { const d = gl.getExtension("WEBGL_debug_renderer_info"), i = renderer.info; return { treapta: R.treapta, placa: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", dpr: renderer.getPixelRatio(), texturi: i.memory.textures, geometrii: i.memory.geometries, triunghiuri: R.triunghiuri, desene: R.desene }; },
    elibereaza() { comp?.dispose(); renderer.dispose(); },
  };
  return R;
}
/** Eliberează de pe placa grafică un grup scos din scenă: geometrii, materiale, instanțe și texturile lor, inclusiv cele coapte. Texturile cu `userData.comuna = true` rămân (le mai folosește altcineva). */
export function elibereaza(obiect) {
  const vazute = new Set(), textura = (t) => { if (!t?.isTexture || vazute.has(t) || t.userData?.comuna) return; vazute.add(t); if (t.userData?.tinta) t.userData.tinta.dispose(); else t.dispose(); };
  const material = (m) => { if (!m || vazute.has(m)) return; vazute.add(m); for (const v of Object.values(m)) textura(v); for (const u of Object.values(m.uniforms || {})) textura(u?.value); m.dispose(); };
  obiect.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !vazute.has(o.geometry)) { vazute.add(o.geometry); o.geometry.dispose(); } for (const m of [o.material, o.customDepthMaterial].flat()) material(m); });
}
/** Context WebGL pierdut: `laPierdere()` imediat, `laRevenire()` când browserul îl dă înapoi. Texturile coapte pe placă se pierd: scena se reface de la zero. */
export function pazesteContextul(canvas, laPierdere, laRevenire) {
  canvas.addEventListener("webglcontextlost", (e) => { if (!canvas.isConnected) return; e.preventDefault(); laPierdere(); }); canvas.addEventListener("webglcontextrestored", () => laRevenire());   // un canvas înlocuit nu mai contează
}
/**
 * Pornește imaginea jocului și o ține în viață, la fel în toate jocurile: 3D dacă placa poate, altfel varianta plană, altfel un mesaj cu buton de reîncărcare.
 * `scena(canvas)` și `plan(canvas)` întorc obiectul de desen (marime, gata, cadru, pierdut…; vezi GHID.md); `plan` poate lipsi. `pune(Z)` îl primește, sau null cât nu se poate desena.
 * `pachet` se cere din timp, dar numai dacă există placă grafică: varianta plană nu îl descarcă degeaba. Trece la plan: fără placă grafică, la o eroare a scenei 3D și când `Z.gata()` întoarce fals (prea lent; un joc fără variantă plană merge mai departe, încet). Contextul pierdut și revenit reface scena, iar partida continuă.
 */
export async function pornesteImaginea(P, { scena, plan, pune, software = !plan, pachet = "/lib/three-grafica-1.js", mesaj = "Grafica nu s-a putut desena. Reîncarcă pagina sau încearcă din alt browser." }) {
  let rand = 0, Z = null; const da = (z) => { Z = z; pune(z); };
  const greu = setTimeout(() => { if (P.stare === "incarca") P.faraGrafica("Se încarcă greu. Mai așteaptă puțin sau reîncarcă pagina.", true); }, 20000);
  /** Adevărat când obiectul nou e gata; fals dacă între timp a început altă pornire. */
  const fa = async (creeaza) => {
    const al = ++rand; await new Promise((r) => { const vezi = () => (P.scena.clientWidth && P.scena.clientHeight ? r() : setTimeout(vezi, 120)); vezi(); });   // scena poate avea lățime zero la încărcare
    const z = await creeaza(P.canvas); if (al !== rand) return false; da(z); P.masoara(); const bun = await z.gata?.(); if (al !== rand) return false;
    if (bun === false && plan) throw Object.assign(new Error("Placa grafică e prea lentă pentru scena 3D: se joacă în varianta plană."), { lenta: true });
    clearTimeout(greu); if (P.stare === "incarca") P.gata(); if (!P.imagine) P.cuImagine(); return true;
  };
  const renunta = () => { clearTimeout(greu); da(null); P.faraGrafica(mesaj, true); };
  const inPlan = async () => { try { await fa(plan); } catch (e) { console.error(e); renunta(); } };
  const in3D = async () => {
    const canvas = P.canvas;
    try { await fa(scena); } catch (e) {
      if (canvas.getContext("webgl2")?.isContextLost()) return;   // s-a pierdut placa în timpul pornirii: o reluăm când revine
      (e.lenta ? console.warn : console.error)(e); rand++; Z?.pierdut?.(); da(null); if (plan) { P.canvasNou(); await inPlan(); } else renunta();
    }
  };
  if (!areWebGL({ software })) { if (plan) await inPlan(); else renunta(); return; }
  if (pachet) document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", href: pachet }));
  pazesteContextul(P.canvas, () => { rand++; Z?.pierdut?.(); da(null); P.faraImagine(); }, in3D); await in3D();
}

/* ─── 3D: camera care cuprinde terenul pe orice ecran ─── */
/**
 * Cea mai apropiată poziție din care toate punctele `puncte` ([x,y,z]) intră în ecran, cu marginile date ca fracții din lățime/înălțime.
 * `inaltare` = unghiul față de orizont, `rotire` = în jurul verticalei (0: sus pe ecran = −z). Scrie în `o` pozitie și tinta (Vector3).
 */
export function cuprinde(T, camera, puncte, { inaltare, rotire = 0, sus = 0, jos = 0, stanga = 0, dreapta = 0 }, o = {}) {
  const ce = Math.cos(inaltare), se = Math.sin(inaltare), cr = Math.cos(rotire), sr = Math.sin(rotire), d = [sr * ce, se, cr * ce], r = [cr, 0, -sr], u = [-sr * se, ce, -cr * se];
  const c = [0, 1, 2].map((i) => puncte.reduce((s, p) => s + p[i], 0) / puncte.length), dot = (p, v) => (p[0] - c[0]) * v[0] + (p[1] - c[1]) * v[1] + (p[2] - c[2]) * v[2];
  const Q = puncte.map((p) => [dot(p, r), dot(p, u), dot(p, d)]), tv = Math.tan((camera.fov * Math.PI) / 360), th = tv * camera.aspect;
  const interval = (D, i, t, mic, mare) => { let a = -Infinity, b = Infinity; for (const q of Q) { const w = (D - q[2]) * t; a = Math.max(a, q[i] - (1 - 2 * mare) * w); b = Math.min(b, q[i] + (1 - 2 * mic) * w); } return [a, b]; };
  let A = Math.max(...Q.map((q) => q[2])) + 0.1, B = A + 4000;
  for (let i = 0; i < 44; i++) { const D = (A + B) / 2, [a, b] = interval(D, 0, th, stanga, dreapta), [e, f] = interval(D, 1, tv, jos, sus); if (a <= b && e <= f) B = D; else A = D; }
  const [a, b] = interval(B, 0, th, stanga, dreapta), [e, f] = interval(B, 1, tv, jos, sus), x = (a + b) / 2, y = (e + f) / 2;
  o.tinta = (o.tinta || new T.Vector3()).set(c[0] + r[0] * x + u[0] * y, c[1] + r[1] * x + u[1] * y, c[2] + r[2] * x + u[2] * y); o.pozitie = (o.pozitie || new T.Vector3()).set(d[0], d[1], d[2]).multiplyScalar(B).add(o.tinta); return o;
}

/* ─── 3D: lumina din mediu, generată în cod ─── */
/** Un cer mic, redat o singură dată și filtrat pentru materiale fizice. Culorile sunt liniare: [r,g,b], pot trece de 1. `soare` = direcția spre soare. */
export function creeazaMediu(T, renderer, { zenit, orizont, sol, soare, culoareSoare = [1, 1, 1], putereSoare = 20, latime = 0.12 }) {
  const s = new T.Scene(), v = (a) => new T.Vector3(...a);
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uZ: { value: v(zenit) }, uO: { value: v(orizont) }, uG: { value: v(sol) }, uS: { value: v(soare).normalize() }, uC: { value: v(culoareSoare).multiplyScalar(putereSoare) }, uL: { value: latime } },
    vertexShader: "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "varying vec3 d; uniform vec3 uZ,uO,uG,uS,uC; uniform float uL; void main(){ vec3 n=normalize(d); vec3 c=n.y>0.?mix(uO,uZ,pow(n.y,.55)):mix(uO*.6,uG,smoothstep(0.,-.18,n.y)); float s=max(dot(n,uS),0.); c+=uC*(smoothstep(1.-uL*uL,1.-uL*uL*.25,s)+pow(s,14.)*.035); gl_FragColor=vec4(c,1.); }" });
  const g = new T.SphereGeometry(10, 32, 20), mesh = new T.Mesh(g, m); s.add(mesh); const p = new T.PMREMGenerator(renderer), rt = p.fromScene(s, 0, 0.1, 50); p.dispose(); g.dispose(); m.dispose(); return rt.texture;
}

/* ─── 3D: texturi procedurale, coapte pe placa grafică ─── */
/** Zgomot care se repetă fără cusătură: `per` e perioada în celule. hs = hazard, zg = zgomot neted, fb = mai multe octave, vo = Voronoi (distanță, distanță până la margine, hazardul celulei). */
export const GLSL_ZGOMOT = `
float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
vec2 hs2(vec2 p){ return vec2(hs(p),hs(p+vec2(57.3,113.7))); }
float zg(vec2 p, vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hs(mod(i,per)),hs(mod(i+vec2(1,0),per)),f.x),mix(hs(mod(i+vec2(0,1),per)),hs(mod(i+vec2(1,1),per)),f.x),f.y); }
float fb(vec2 p, vec2 per){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*zg(p,per); p*=2.; per*=2.; a*=.5; } return s; }
vec3 vo(vec2 p, vec2 per){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=mod(i+g,per),o=hs2(c); vec2 r=g+o-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=hs(c+7.7); } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b)-sqrt(a),id); }`;
const coada = new WeakMap(), peTinta = (renderer, rt, f) => { const vechi = renderer.getRenderTarget(); renderer.setRenderTarget(rt); f(); renderer.setRenderTarget(vechi); };
const compilat = (renderer, m) => { const p = renderer.properties.get(m).currentProgram; return !p || p.isReady(); }, candTotul = async (renderer, l) => { while (!l.every((m) => compilat(renderer, m))) await new Promise((r) => setTimeout(r, 8)); };
/** Desenează pe loc texturile rămase la rând, în ordinea în care au fost cerute. */
export function coaceAcum(renderer) {
  const citite = new Set(); for (const { rt, m, q, s, reliefuri } of coada.get(renderer) || []) { peTinta(renderer, rt, () => renderer.render(s, s.userData.camera)); q.geometry.dispose(); m.dispose(); for (const t of reliefuri) citite.add(t); }
  coada.delete(renderer); for (const t of citite) { t.userData.tinta.dispose(); t.userData.eliberat = true; }   // un relief de 2048 ține 43 MB pe placă și nu mai folosește nimănui
}
/** Așteaptă compilarea lor în paralel, apoi le desenează. */
export async function coaceTot(renderer) { await candTotul(renderer, (coada.get(renderer) || []).map((x) => x.m)); coaceAcum(renderer); }
/**
 * Coace o textură dintr-o funcție GLSL `vec4 pixel(vec2 uv)`. `culoare: true` = iese în sRGB (scrie culori liniare); altfel rămân numere, pentru relief sau asprime.
 * Întoarce imediat o textură obișnuită, cu mipmap-uri; conținutul ei se desenează la `await coaceTot(renderer)`, după ce toate rețetele s-au compilat
 * deodată, sau, dacă nu l-ai chemat, chiar înainte de primul cadru.
 * `fin: true` = precizie mai mare, pentru reliefuri. Un relief citit de alte texturi (`coaceNormale`, `uniforme`) se șterge singur de pe placă după ce s-au copt ele, deci
 * cere-le pe toate înainte de următorul `await`; dacă îl folosește și un material, sau îl citești mai târziu, pune `pastreaza: true`.
 */
export function coaceTextura(T, renderer, { latime = 1024, inaltime = latime, glsl, uniforme = {}, culoare = false, repeta = true, fin = false, pastreaza = false }) {
  const citeste = Object.values(uniforme).map((u) => u?.value).filter((t) => t?.userData?.tinta); if (citeste.some((t) => t.userData.eliberat)) throw new Error("Relieful a fost deja eliberat: coace-l cu `pastreaza: true`.");
  const rt = new T.WebGLRenderTarget(latime, inaltime, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: repeta ? T.RepeatWrapping : T.ClampToEdgeWrapping, wrapT: repeta ? T.RepeatWrapping : T.ClampToEdgeWrapping, colorSpace: culoare ? T.SRGBColorSpace : T.NoColorSpace, type: fin ? T.HalfFloatType : T.UnsignedByteType, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending, uniforms: { uPas: { value: new T.Vector2(1 / latime, 1 / inaltime) }, ...uniforme }, vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: `precision highp float; varying vec2 vUv; uniform vec2 uPas;\n${GLSL_ZGOMOT}\n${glsl}\nvoid main(){ gl_FragColor=pixel(vUv); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), s = new T.Scene(); q.frustumCulled = false; s.add(q); s.userData.camera = new T.OrthographicCamera(); peTinta(renderer, rt, () => renderer.compile(s, s.userData.camera));
  if (!coada.has(renderer)) coada.set(renderer, []); coada.get(renderer).push({ rt, m, q, s, reliefuri: citeste.filter((t) => t.userData.relief) }); rt.texture.userData.tinta = rt; rt.texture.userData.relief = fin && !pastreaza; return rt.texture;
}
/** Harta de normale a unui relief copt cu `fin: true`; înălțimea stă în canalul `canal`. `putere` = înălțimea maximă împărțită la lățimea texturii în lume. */
export function coaceNormale(T, renderer, relief, { putere = 0.02, canal = "r", repeta = true } = {}) {
  const { width: latime, height: inaltime } = relief.userData.tinta;
  return coaceTextura(T, renderer, { latime, inaltime, repeta, uniforme: { uH: { value: relief }, uK: { value: putere } }, glsl: `uniform sampler2D uH; uniform float uK; float h(vec2 p){ return textureLod(uH,p,0.).${canal}; }
vec4 pixel(vec2 p){ float x=(h(p+vec2(uPas.x,0.))-h(p-vec2(uPas.x,0.)))*uK/(2.*uPas.x), y=(h(p+vec2(0.,uPas.y))-h(p-vec2(0.,uPas.y)))*uK/(2.*uPas.y); return vec4(normalize(vec3(-x,-y,1.))*.5+.5,1.); }` });
}

/* ─── 3D: instanțe și particule ─── */
/** Pune aceeași geometrie în multe locuri. `lista`: { x, y, z, rot, scara (număr sau [x,y,z]), aplecat, spre, culoare (Color) }. */
export function semanata(T, geometrie, material, lista, { umbra = true, primeste = true } = {}) {
  const m = new T.InstancedMesh(geometrie, material, lista.length), o = new T.Object3D(), alb = new T.Color(1, 1, 1), cul = lista.some((p) => p.culoare); o.rotation.order = "YXZ";
  lista.forEach((p, i) => { o.position.set(p.x, p.y || 0, p.z); o.rotation.set(p.aplecat || 0, p.rot || 0, p.spre || 0); Array.isArray(p.scara) ? o.scale.set(...p.scara) : o.scale.setScalar(p.scara ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (cul) m.setColorAt(i, p.culoare || alb); });
  m.castShadow = umbra; m.receiveShadow = primeste; m.computeBoundingSphere(); return m;
}
/** Un rezervor de particule rotunde și moi. `lanseaza` pornește una; cele mai vechi se refolosesc. `aditiv` pentru scântei, altfel praf. `sus` = axa care urcă ("x", "y" sau "z"), `podea` = înălțimea la care sar înapoi (`-Infinity`: nu e podea). */
export function creeazaParticule(T, { max = 240, aditiv = false, sus = "y", podea = 0.03 } = {}) {
  const viteza = `v${sus}`;
  const poz = new Float32Array(max * 3), cul = new Float32Array(max * 4), mar = new Float32Array(max), P = Array.from({ length: max }, () => ({ t: 1, d: 1 })), g = new T.BufferGeometry(); let i = 0, vii = 0;
  g.setAttribute("position", new T.BufferAttribute(poz, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("culoare", new T.BufferAttribute(cul, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute("marime", new T.BufferAttribute(mar, 1).setUsage(T.DynamicDrawUsage));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: aditiv ? T.AdditiveBlending : T.NormalBlending, uniforms: { uH: { value: 800 } },
    vertexShader: "attribute vec4 culoare; attribute float marime; varying vec4 vC; uniform float uH; void main(){ vC=culoare; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=marime*uH*projectionMatrix[1][1]*.5/-p.z; }",
    fragmentShader: "varying vec4 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=vC.a*(1.-smoothstep(.35,1.,r)); if(a<.003) discard; gl_FragColor=vec4(vC.rgb,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  const obiect = new T.Points(g, m); obiect.frustumCulled = false; obiect.visible = false;
  return { obiect, get vii() { return vii; },
    /** `p`, `v` = [x,y,z]; culoare liniară; `greu` = accelerația în jos; `frana` = cât pierde din viteză pe secundă. */
    lanseaza({ p, v = [0, 0, 0], culoare = [1, 1, 1], alfa = 1, marime = 0.2, creste = 0, dur = 1, greu = 0, frana = 0 }) { Object.assign(P[i], { x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], c: culoare, a: alfa, m: marime, cr: creste, d: dur, t: 0, g: greu, f: frana }); i = (i + 1) % max; },
    pas(dt, inaltimePx) {
      vii = 0; m.uniforms.uH.value = inaltimePx;
      P.forEach((q, k) => { if (q.t >= q.d) { mar[k] = 0; cul[k * 4 + 3] = 0; return; } vii++; q.t += dt; const e = Math.exp(-q.f * dt); q.vx *= e; q.vy *= e; q.vz *= e; q[viteza] -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q[sus] < podea) { q[sus] = podea; q[viteza] *= -0.3; }
        const u = clamp(q.t / q.d, 0, 1); poz.set([q.x, q.y, q.z], k * 3); cul.set([q.c[0], q.c[1], q.c[2], q.a * Math.min(1, u * 12) * (1 - u) * (1 - u * 0.3)], k * 4); mar[k] = q.m + q.cr * q.t; });
      obiect.visible = vii > 0; for (const a of ["position", "culoare", "marime"]) g.attributes[a].needsUpdate = true;
    } };
}
