// ==== GAMES.ro — muzica de fundal, comună tuturor jocurilor (v2, 24.12.2026) ====
// Fără dependențe din afară. Se importă exact ca "./muzica.js?v=2"; numărul stă în fabrica/grafica/versiuni.mjs. Cum se leagă de un joc: fabrica/grafica/GHID.md, „Muzica”.
// Lista pieselor stă numai în muzica-piese.js. Setările, ordinea și regula „cântă o singură pagină” nu ating pagina și se testează în Node: games/teste/muzica.test.mjs.
import { PIESE, adresaPiesei } from "./muzica-piese.js?v=1";

/** Secunda în care se termină sunetul, la piesele care au liniște la coadă: trecerea lină pornește de aici, nu de la sfârșitul fișierului. La o piesă refăcută se măsoară din nou. */
export const SFARSIT = { 2048: 153.8, blocuri: 177.8, aripi: 172, snake: 167.5, "stack-tower": 157.1, "iq-test": 170.4, "geo-ro": 155.6 };
const piesa = (slug) => PIESE.find((p) => p.slug === slug);
/** 169 → "2:49" */
export const minute = (s) => { const r = Math.round(s); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`; };

/* ─── Setările: aceleași în toate jocurile ─── */
export const CHEIE = "gro:muzica";
/** Volumul de la prima vizită. Cursorul e pătratic: 0,5 înseamnă un sfert din nivelul fișierului, sub efectele din joc. */
export const VOLUM = 0.5;
/** Orice s-ar afla în stocare, ies setări bune: ce e stricat ia valoarea de la prima vizită. */
export function citesteSetari(text) {
  let x = null; try { x = JSON.parse(text); } catch { /* text stricat */ }
  if (!x || typeof x !== "object" || Array.isArray(x)) x = {};
  return {
    pornita: x.pornita !== false,
    economie: x.economie === true,                               // a cerut muzică deși avea economisirea de date pornită
    volum: typeof x.volum === "number" && x.volum >= 0 && x.volum <= 1 ? x.volum : VOLUM,
    amestecat: x.amestecat === true,
  };
}

/* ─── Lista: ordinea pieselor ─── */
/**
 * Tema jocului, apoi celelalte, în ordinea din `piese` (implicit tot catalogul); după ultima se ia de la capăt. Amestecat: tot cu tema începe, apoi fiecare tur are altă ordine,
 * fără aceeași piesă de două ori la rând. Piesele care nu s-au putut lua se sar; cu toate lipsă, `urmatoarea()` dă null. `lipseste(s, cand)` ține minte ora, iar
 * `iarta(inainteDe)` le dă altă șansă celor mai vechi; fără argument, tuturor.
 */
export function creeazaLista({ slug, piese, amestecat = false, hazard = Math.random } = {}) {
  const cerute = (piese ?? []).filter((s, k, l) => piesa(s) && l.indexOf(s) === k), toate = cerute.length ? cerute : PIESE.map((p) => p.slug), ordine = toate.includes(slug) ? [slug, ...toate.filter((x) => x !== slug)] : toate, n = ordine.length, lipsa = new Map(); let coada = [], i = 0;
  const la = (a, b) => a + Math.floor(hazard() * (b - a)), schimba = (l, a, b) => { [l[a], l[b]] = [l[b], l[a]]; };
  const amesteca = (l) => { l = [...l]; for (let k = l.length - 1; k > 0; k--) schimba(l, k, la(0, k + 1)); return l; };
  /** Un tur nou, lipit după piesa `dupa` sau înaintea piesei `inainte`. */
  const tur = (dupa, inainte) => { if (!amestecat || n < 2) return [...ordine]; const l = amesteca(ordine); if (l[0] === dupa) schimba(l, 0, la(1, n)); if (l[n - 1] === inainte) schimba(l, n - 1, la(0, n - 1)); return l; };
  const dela = (s) => { coada = amestecat ? [s, ...amesteca(ordine.filter((x) => x !== s))] : [...ordine]; i = coada.indexOf(s); };
  /** Locul celei mai apropiate piese bune, înainte (1) sau înapoi (-1); -1 dacă nu e niciuna. */
  const cauta = (sens) => {
    const bune = ordine.filter((x) => !lipsa.has(x)).length; if (!bune) return -1;
    for (let j = i + sens; ; j += sens) {
      if (j >= coada.length) coada.push(...tur(coada.at(-1)));
      if (j < 0) { coada.unshift(...tur(null, coada[0])); j += n; i += n; }
      if (!lipsa.has(coada[j]) && (bune === 1 || coada[j] !== coada[i])) return j;
    }
  };
  const muta = (sens) => { const j = cauta(sens); if (j < 0) return null; i = j; return coada[i]; };
  dela(ordine[0]);
  return {
    ordine, lipsa, get curenta() { return coada[i]; }, get amestecat() { return amestecat; },
    urmatoarea: () => muta(1), anterioara: () => muta(-1), priveste: () => { const j = cauta(1); return j < 0 ? null : coada[j]; },
    alege(s) { if (!ordine.includes(s)) return false; lipsa.delete(s); dela(s); return true; },
    amesteca(da) { if (da === amestecat) return; amestecat = da; dela(coada[i]); },
    lipseste(s, cand = 0) { lipsa.set(s, cand); }, iarta(inainteDe = Infinity) { for (const [s, cand] of lipsa) if (cand < inainteDe) lipsa.delete(s); },
  };
}

/**
 * Câte secunde se așteaptă până la altă cerere, după `rateuri` piese la rând care nu s-au putut lua, dintr-o listă de `n`. Una singură poate lipsi, deci se trece pe loc
 * la alta; de la a doua, mai degrabă nu răspunde serverul: o pană scurtă nu are voie să golească lista, iar una lungă nu are voie să umple rețeaua de cereri.
 */
export const asteptare = (rateuri, n) => (rateuri < 2 ? 0 : rateuri < n ? 2 : Math.min(10 * 2 ** (rateuri - n), 480));

/* ─── Cine cântă: o singură pagină odată, dintre toate paginile games.ro deschise ─── */
/**
 * Regulile, fără sunet și fără pagină.
 *
 * Cine cântă: pagina în care omul a cerut muzică ultima dată. Fiecare gest al lui dă paginii o oră nouă (`cere`), mai mare decât toate cele văzute.
 * Când află celelalte: abia când sunetul chiar a pornit, dar cu ora gestului. Așa, o piesă care nu vine nu amuțește pe nimeni, iar două pagini pornite deodată se înțeleg.
 * Ce o oprește: o oră mai mare, din altă pagină (`aude`). Cine cântă și aude una mai mică o repetă pe a lui, pentru că pagina aceea nu l-a auzit. La egalitate trag amândouă la sorți, fără să treacă peste un gest mai nou.
 * Ce o repornește: numai un gest din pagina ei: `porneste`, `reia` după o pauză, butonul cu notă în timpul partidei, o comandă din panou, o tastă media.
 * Ce NU o repornește: `reia` la fiecare cadru, o mutare, întoarcerea în pagină, rețeaua, volumul, butonul general de sunet, setările scrise de altă pagină.
 * Un gest poate fi și mai vechi decât playerul: radioul apăsat înainte să vină muzica.js cere cu ora apăsării (`laOra`), deci nu ia muzica de la o pagină pornită între timp.
 * Nimeni nu ține un lacăt: o pagină închisă, înghețată sau stricată nu poate bloca pe alta.
 */
export function creeazaReguli({ acum = Date.now, hazard = Math.random, scrisa = () => 0, dupaClipa = queueMicrotask } = {}) {
  let ora = 0, vazuta = 0, gest = 0, tocmai = false, cuMuzica = false;
  const buna = (x) => x > 0 && x < acum() + 6e11;               // peste vreo 19 ani în viitor e gunoi din stocare. Limita merge odată cu ceasul, deci nicio pagină nu poate ajunge la o oră pe care celelalte să nu o creadă
  const R = {
    inJoc: false,                                                // între porneste()/reia() și pauza()
    proba: false,                                                // jucătorul o cere din panou: se aude și cu jocul în pauză, până închide panoul
    deschis: false,                                              // panoul
    tacut: false,                                                // butonul general de sunet
    intrerupta: false,                                           // oprită din afara paginii: căști scoase, alt program
    oprita: false,                                               // oprită de om chiar aici: altă pagină nu o poate porni la loc
    cedat: false,                                                // de la ultimul gest de aici, muzica a pornit în altă pagină
    get ora() { return ora; },
    get vrea() { return (R.inJoc || R.proba) && !R.tacut && !R.intrerupta && !R.oprita && !R.cedat; },
    /** Ar cânta, dar tace pentru că omul a pornit muzica în altă pagină. */
    get altundeva() { return R.cedat && (R.inJoc || R.proba); },
    /** Un gest: ora nouă trece de toate cele știute, și de cea scrisă în stocare, chiar dacă între timp ceasul a fost dat înapoi. */
    cere() {
      const s = scrisa(); if (buna(s)) vazuta = Math.max(vazuta, s);
      if (gest && vazuta > gest && vazuta !== ora && vazuta <= acum()) { R.cedat = true; return; }   // după gestul ăsta, omul a pornit muzica în altă pagină
      ora = vazuta = Math.max(gest || acum(), vazuta + 1) - hazard() * 0.9; R.cedat = false;
    },
    /** Rulează `f` cu ora `t`, la care a apăsat omul, nu cu cea de acum. */
    laOra(t, f) { gest = t > 0 && t < acum() ? t : 0; try { f(); } finally { gest = 0; } },
    /** Altă pagină cântă, de la ora `x`. Întoarce ce are de făcut pagina asta: "taci", "spune" (își repetă ora) sau "". */
    aude(x, seAude) {
      if (!buna(x)) return ""; vazuta = Math.max(vazuta, x); if (R.cedat) return "";
      if (x > ora) { R.cedat = true; return "taci"; }
      if (x === ora) ora = vazuta = x + hazard() * 0.5; return seAude ? "spune" : "";
    },
    /** Ultima oră scrisă în stocare, poate chiar a ei, poate de ieri. Adevărat dacă de acum trebuie să tacă. */
    verifica(x) { if (!buna(x)) return false; vazuta = Math.max(vazuta, x); if (!ora || R.cedat || x <= ora) return false; return R.cedat = true; },
    /** Ora se ia și când cântă deja: o pagină cerută înainte, dar care se încarcă greu, nu are voie să treacă peste gestul de acum. */
    porneste() { const cantaDeja = R.inJoc && !R.intrerupta && !R.cedat; R.cere(); if (cantaDeja) return false; R.inJoc = true; R.proba = R.intrerupta = cuMuzica = false; return true; },
    pauza() { if (!R.inJoc && (R.deschis || !R.proba)) return false; tocmai = R.inJoc; dupaClipa(() => { tocmai = false; }); R.inJoc = cuMuzica = false; R.proba = R.proba && R.deschis; return true; },
    /** Un joc poate pune pauză și cere muzica înapoi în aceeași clipă (2048, la prima placă de 2048): nu e un gest. Gestul e abia următorul `reia`, când omul continuă. */
    reia() { if (R.inJoc && !cuMuzica) return false; R.inJoc = true; R.proba = R.deschis; R.intrerupta = false; cuMuzica = tocmai; if (!tocmai) R.cere(); return true; },
    taci(da) { if (da === R.tacut) return false; R.tacut = da; if (!da) R.intrerupta = false; return true; },
    /** Jucătorul cere ceva. Tastele media nu trec peste pauza jocului; panoul da, ca să audă ce alege. */
    cerere(taste) { R.cere(); R.intrerupta = false; if (!taste) R.proba = R.deschis || !R.inJoc; },
    /** Butonul cu notă. Pe Android, pagina care pornește oprește ea însăși sunetul celeilalte, deci cine a cedat poate fi și întrerupt. */
    deschide() { if (R.inJoc) { if (R.cedat) R.intrerupta = false; R.cere(); } R.deschis = true; }, inchide() { R.deschis = R.proba = false; },
    /** Volumul e comun: mișcat dintr-o pagină tăcută, se aude în cea care cântă. De aceea nu ia o oră nouă, iar cu jocul în pauză îl dă de auzit, cât panoul e deschis, numai pagina în care omul a cerut muzică ultima dată. */
    volum() { R.intrerupta = false; const s = scrisa(); if (R.deschis && ora && !R.cedat && !(buna(s) && s > ora)) R.proba = true; },
  };
  return R;
}
/** Ora ultimei porniri, scrisă pentru paginile care nu primesc mesaje: înghețate, întoarse cu „înapoi” sau din browsere fără BroadcastChannel. */
export const CHEIE_ORA = "gro:canta";
/** Trece orele dintr-o pagină în alta, pe două căi deodată; fiecare e rezervă pentru cealaltă, iar o oră primită de două ori nu strică nimic. Fără niciuna, fiecare pagină e pe cont propriu. */
function creeazaSemnal(laOra, radioVechi) {
  let canal = null;
  const S = {
    // Canalul poartă numele celui din radio.js v1: un homepage rămas deschis de atunci tace și el. Radioul acela trimite numere, noi trimitem text; în pagina lui (`radioVechi`) vorbește numai el pe canal, altfel s-ar opri singur la fiecare „înainte”, iar ora noastră trece prin stocare.
    deschide() { try { canal ??= Object.assign(new BroadcastChannel("gro:radio"), { onmessage: (e) => { if (typeof e.data === "string" || !radioVechi) laOra(Number(e.data)); } }); } catch { /* lipsește sau e blocat */ } },
    primeste: (text) => laOra(Number(text)),                     // din stocare
    inchide() { canal?.close(); canal = null; },                 // un canal deschis scoate pagina din memoria de „înapoi” la primul mesaj
    ultima: () => Number(depozit.get(CHEIE_ORA)) || 0,
    spune(ora) { depozit.set(CHEIE_ORA, String(ora)); if (!radioVechi) try { canal?.postMessage(String(ora)); } catch { /* rămâne stocarea */ } },
  };
  return S;
}

/* ─── Playerul ─── */
const TRECERE = 2, DIN_TIMP = 12;                                // secunde: trecerea dintre două piese; cu cât înainte de sfârșit se cere piesa următoare
const RABDARE = 12, UITARE = 90;                                 // secunde: cât stă o piesă fără niciun octet nou până se trece la alta; după cât se mai încearcă una care nu s-a putut lua
const ceas = () => performance.now() / 1000;
const depozit = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* ține minte doar pagina asta */ } } };
/**
 * O rampă de volum pe ceasul sunetului, deci netedă și când desenul ține pagina pe loc. Poziția merge drept de la 0 la 1, iar nivelul e sinusul ei: două piese care
 * se încrucișează au împreună aceeași putere tot timpul. Poziția se calculează aici, pentru că browserele nu citesc la fel un `gain` aflat în mișcare.
 */
function rampa(ac, param) {
  let p0 = 0, p1 = 0, t0 = 0, t1 = 0; param.value = 0; const nivel = (p) => Math.sin(p * Math.PI / 2), pozitia = (t) => (t >= t1 ? p1 : p0 + (p1 - p0) * (t - t0) / (t1 - t0));
  return {
    get tinta() { return p1; }, get acum() { return pozitia(ac.currentTime); },
    spre(p, durata) {
      if (p === p1 && durata) return; const t = ac.currentTime; p0 = pozitia(t); p1 = p; t0 = t; t1 = t + durata * Math.abs(p1 - p0);
      param.cancelScheduledValues(t); param.setValueAtTime(nivel(t1 > t0 ? p0 : p1), t); if (t1 > t0) for (let k = 1; k <= 12; k++) param.linearRampToValueAtTime(nivel(p0 + (p1 - p0) * k / 12), t0 + (t1 - t0) * k / 12);
    },
  };
}

/**
 * Muzica unui joc. `radacina` = alt folder cu piese decât cel din catalog, pentru probe. `piese` = alt șir de slug-uri decât tot catalogul (un playlist).
 * `laSchimbare(stare)` vine când se schimbă ceva din `M.stare`: { canta, asteapta, pornita, volum, amestecat, piesa, titlu, panou, altundeva }.
 * `canta` = chiar se aude; `asteapta` = ar trebui să se audă, dar piesa încă nu vine; `altundeva` = tace pentru că omul a pornit muzica în altă pagină games.ro.
 * `inFundal` = merge mai departe cu fila ascunsă sau cu ecranul blocat, cât lasă telefonul. Implicit oprită: un joc ascuns tace.
 *
 * `porneste()` numai din gestul „Pornește”, pentru că ia muzica de la celelalte pagini; `pauza()`, `reia()`, `taci(da)` se pot chema oricât de des, și la fiecare cadru; `atenueaza(ms)` coboară muzica sub un efect
 * important; `distruge()` oprește tot. `M.buton` se pune în rândul de butoane al jocului, `M.panou` se așază singur în scenă la prima deschidere.
 * `M.comenzi` = ce poate face jucătorul din panou, pentru o pagină care își face alt panou: comuta(da), alege(slug), sari(1 sau -1), amesteca(da), volum(0..1).
 * `M.laOra(ora, f)` = numai pentru o pagină care aduce muzica.js abia la cerere: rulează `f` (comenzile și `porneste()`) cu ora la care a apăsat omul, `Date.now()` de atunci.
 *
 * Nimic nu se cere de pe rețea până când muzica trebuie să se audă. Orice nu merge (fișier lipsă, rețea, redare refuzată) înseamnă liniște, nu eroare.
 */
export function creeazaMuzica({ slug, radacina, piese, laSchimbare, inFundal } = {}) {
  const adresa = (s) => (radacina ? new URL(`${String(radacina).replace(/\/?$/, "/")}${adresaPiesei(s).split("/").pop()}`, document.baseURI).href : adresaPiesei(s));
  const oprire = new AbortController(), asculta = (e, f, o) => (Array.isArray(e) ? e : [e]).forEach((x) => window.addEventListener(x, f, { signal: oprire.signal, ...o }));
  let ultimText = depozit.get(CHEIE), S = citesteSetari(ultimText); const lista = creeazaLista({ slug, piese, amestecat: S.amestecat });

  /* De ce tace: muzica se aude numai când toate sunt în regulă, deci nimic nu o pornește din greșeală. */
  const R = creeazaReguli({ scrisa: () => semnal.ultima() }), ascunsa = () => plecata || (document.hidden && !inFundal);
  let plecata = false;                                           // omul a trecut la altă adresă: pagina se închide sau așteaptă în memoria de „înapoi”, unde nu are voie să cânte și nici să asculte
  let rateuri = 0, ratat = -Infinity, liber = 0, tLiber = 0, tPaza = 0;   // piese la rând care nu s-au putut lua; când a fost ultima; până când nu se mai cere nimic
  let sens = 1;                                                  // încotro se sare dacă piesa cerută nu vine
  let imposibil = false, distrus = false, spusa = 0;             // spusa = ora anunțată celorlalte pagini; zero cât nu se aude nimic aici
  const economie = () => navigator.connection?.saveData === true, pornita = () => S.pornita && !R.oprita && (!economie() || S.economie);
  const trebuie = () => R.vrea && pornita() && !ascunsa() && S.volum > 0 && !imposibil && !distrus;
  const curge = (d) => d.curge && !d.el.paused, canta = () => !!ac && ac.state === "running" && trebuie() && (curge(A) || curge(B));   // în trecere se aude cea veche până vine cea nouă
  const pastreaza = () => { ultimText = JSON.stringify(S); depozit.set(CHEIE, ultimText); };

  /** Uită tot ce nu a mers: următoarea cerere pleacă pe loc. */
  const uita = () => { lista.iarta(); rateuri = liber = 0; clearTimeout(tLiber); };
  const mergi = (s) => { sens = s; const f = () => (s > 0 ? lista.urmatoarea() : lista.anterioara()); if (!f()) { lista.iarta(); f(); } };

  /* ─── Sunetul: două elemente <audio>, fiecare cu rampa lui → poarta (pauză, liniște) → atenuarea → volumul → ieșirea ─── */
  // Volumul trece prin Web Audio peste tot, nu prin audio.volume: pe iPhone acela nu ascultă de cod.
  let ac = null, A = null, B = null, poarta = null, atenuare = null, volum = null, tPoarta = 0, josPana = 0, deblocat = false;
  const curba = (v) => v * v;
  function punte() {
    const el = new Audio(), g = ac.createGain(), d = { el, r: rampa(ac, g.gain), slug: null, ceruta: false, curge: false, intra: 0, iese: false, t: 0 };
    el.preload = "auto"; ac.createMediaElementSource(el).connect(g); g.connect(poarta.nod); el.load();   // load() fără adresă nu cere nimic, dar pe iPhone, făcut în gest, dă voie elementului să pornească mai târziu singur
    const curge = () => {
      d.curge = true; if (d === A) { sens = 1; pazeste(); }
      if (d === A && d.intra) { const s = d.intra; d.intra = 0; d.r.spre(1, s); if (B.slug && !B.iese) scoate(B, Math.max(0.1, Math.min(s, B.el.duration - B.el.currentTime - 0.05) || s)); }   // piesa veche coboară tot, chiar dacă i-a rămas mai puțin
      arata();
    };
    el.addEventListener("playing", curge);
    el.addEventListener("waiting", () => { d.curge = false; if (d === A) pazeste(true); arata(); });
    el.addEventListener("progress", () => { if (d === A && !d.curge) pazeste(true); });   // vine încet, dar vine
    el.addEventListener("canplay", () => { rateuri = 0; });   // serverul răspunde iar; o cerere deja amânată pleacă la ora ei
    el.addEventListener("timeupdate", () => { if (!d.curge && d.slug && !el.paused && el.readyState > 2) curge(); if (d === A && !el.paused) inainteDeSfarsit(d); });   // o piesă care înaintează curge, chiar dacă browserul nu a trimis „playing”
    el.addEventListener("ended", () => { if (d !== A) { goleste(d); arata(); } else if (lista.urmatoarea()) treci(TRECERE); });
    el.addEventListener("error", () => { if (d.slug) lipseste(d); });
    el.addEventListener("pause", () => { if (d !== A || !d.ceruta || !el.paused || el.ended || ascunsa()) return; d.ceruta = false; R.intrerupta = true; potriveste(); });   // nu noi am oprit-o; dacă merge iar, vestea e a unei opriri mai vechi, de la noi
    return d;
  }
  function faSunet() {
    if (ac || imposibil) return !!ac; const AC = window.AudioContext || window.webkitAudioContext;
    try {
      ac = new AC({ latencyHint: "playback" }); const nod = ac.createGain(); poarta = Object.assign(rampa(ac, nod.gain), { nod }); atenuare = ac.createGain(); volum = ac.createGain(); volum.gain.value = curba(S.volum);
      nod.connect(atenuare); atenuare.connect(volum); volum.connect(ac.destination); A = punte(); B = punte();
      // telefonul ia sunetul la un apel sau la Siri: contextul se oprește, iar piesa nu are voie să curgă mai departe pe tăcute
      ac.onstatechange = () => { if (distrus) return; if (ac.state === "running") potriveste(); else if (!ascunsa()) { taie(); if (document.hidden) R.intrerupta = true; arata(); } };   // oprită de telefon în fundal: nu pornește singură la întoarcere
      // muzica de fundal nu întrerupe ce ascultă omul din alt program și respectă comutatorul de liniște al telefonului, ca efectele de până acum; cu `inFundal` e invers, altfel iPhone-ul ar opri-o odată cu ecranul
      if (navigator.audioSession?.type === "auto") try { navigator.audioSession.type = inFundal ? "playback" : "ambient"; } catch { /* rămâne cum era */ }
      tasteMedia(); return true;
    } catch { ac?.close?.().catch(() => {}); ac = null; imposibil = true; return false; }
  }
  const trezeste = () => { if (ac && ac.state !== "running") ac.resume().catch(() => {}); };
  /** Pune o piesă pe un element; de aici începe descărcarea. */
  function pune(d, s) { clearTimeout(d.t); d.slug = s; d.iese = d.curge = false; d.r.spre(0, 0); d.el.src = adresa(s); }
  function goleste(d) { clearTimeout(d.t); d.ceruta = d.iese = d.curge = false; d.intra = 0; d.r.spre(0, 0); if (!d.slug) return; d.slug = null; d.el.pause(); d.el.removeAttribute("src"); d.el.load(); }
  function scoate(d, durata) { d.iese = true; d.r.spre(0, durata); clearTimeout(d.t); d.t = setTimeout(() => { if (d.iese) { goleste(d); arata(); } }, durata * 1000 + 60); }
  function reda(d) { if (d.el.paused && d.el.readyState < 3) d.curge = false; d.ceruta = true; trezeste(); d.el.play()?.catch((e) => { if (e.name === "NotAllowedError") d.ceruta = false; }); pazeste(true); }   // refuzată: o reia următorul gest; un fișier stricat vine prin „error”
  /**
   * Un server care primește cererea și tace nu dă nicio eroare: după RABDARE secunde fără un octet, piesa curentă se sare. Se numără de la play(), nu de la pregătirea ei,
   * pentru că unele telefoane nu descarcă nimic înainte. Cu `dinNou`, numărătoarea o ia de la capăt.
   */
  function pazeste(dinNou) {
    if (dinNou || A.curge) { clearTimeout(tPaza); tPaza = 0; } if (tPaza || A.curge || !A.slug || A.el.paused) return;
    tPaza = setTimeout(() => { tPaza = 0; if (A.slug && !A.curge && !A.el.paused && trebuie() && ac.state === "running" && navigator.onLine !== false) lipseste(A); }, RABDARE * 1000);
  }
  /** Oprește pe loc ambele elemente. Piesa curentă rămâne unde era. */
  function taie() { clearTimeout(tPoarta); clearTimeout(tPaza); tPaza = 0; if (!ac) return; poarta.spre(0, 0); if (B.iese || !B.el.paused) goleste(B); A.ceruta = false; A.el.pause(); if (A.slug && !A.intra) A.r.spre(1, 0); }

  /** Singurul loc care pornește și oprește: aduce sunetul la ce spune `trebuie()`. `s` = în câte secunde se stinge. */
  function potriveste(s = 0.3) {
    if (trebuie()) {
      if (!faSunet()) return arata(); clearTimeout(tPoarta); trezeste(); if (!A.slug && ceas() >= liber) { pune(A, lista.curenta); A.intra = B.slug ? TRECERE : 1.2; } if (A.slug && A.el.paused) reda(A); pazeste(); poarta.spre(1, 0.6);
    } else if (ac) {
      if (ascunsa()) { taie(); ac.suspend().catch(() => {}); } else if (poarta.tinta) { poarta.spre(0, s); clearTimeout(tPoarta); tPoarta = setTimeout(taie, s * 1000 + 40); }
    }
    arata();
  }
  /** Trecerea la `lista.curenta`. Cu `acum`, piesa veche începe să coboare imediat; altfel așteaptă până se aude cea nouă. */
  function treci(durata, acum) {
    const s = lista.curenta; if (!ac) return potriveste(); if (!trebuie()) { goleste(A); goleste(B); return potriveste(); }
    if (A.slug && !A.intra) { [A, B] = [B, A]; if (B.el.paused) goleste(B); else if (acum) scoate(B, durata); }
    else if (acum && B.slug && !B.iese && !B.el.paused) scoate(B, durata);   // piesa curentă nici nu a apucat să se audă: elementul ei ia piesa nouă, iar cea dinainte coboară
    if (A.slug !== s || A.iese) { goleste(A); if (ceas() < liber) return potriveste(); pune(A, s); } A.intra = durata; reda(A); potriveste();
  }
  /** Se cheamă de câteva ori pe secundă: cere din timp piesa următoare și pornește trecerea. */
  function inainteDeSfarsit(d) {
    const D = d.el.duration; if (!Number.isFinite(D)) return; const p = piesa(d.slug), rest = (p && Math.abs(D - p.secunde) < 1 ? Math.min(D, SFARSIT[d.slug] ?? D) : D) - d.el.currentTime; if (rest > DIN_TIMP) return;
    if (!B.slug) lista.iarta(ceas() - UITARE); const urm = lista.priveste(); if (!urm) return;
    if (rest <= TRECERE + 0.4) { lista.urmatoarea(); return treci(TRECERE); }   // o treime de secundă până se aude piesa nouă
    if (B.slug && !B.iese && B.slug !== urm) goleste(B); if (!B.slug && navigator.onLine !== false && ceas() >= liber) pune(B, urm);
  }
  /** Piesa nu se poate lua. Fără rețea se așteaptă revenirea ei; altfel se sare la alta, tot mai rar dacă nici acelea nu vin (vezi `asteptare`). */
  function lipseste(d) {
    const s = d.slug, veche = d === B && (d.iese || A.intra > 0); goleste(d); if (veche) return arata();
    const cuRetea = navigator.onLine !== false, t = cuRetea ? asteptare(++rateuri, lista.ordine.length) : Infinity; ratat = ceas(); liber = t ? ratat + t : 0; clearTimeout(tLiber);
    if (cuRetea) { lista.lipseste(s, ratat); if (d === A) mergi(sens); if (t) tLiber = setTimeout(() => { liber = 0; potriveste(); }, t * 1000); } potriveste();
  }
  /** Jucătorul cere ceva: se iartă tot ce oprise muzica fără voia lui, inclusiv altă pagină. */
  function cerere(taste) { if (rateuri || liber) uita(); else lista.iarta(ceas() - UITARE); R.cerere(taste); }

  /* ─── Celelalte pagini ─── */
  const LIN = 0.9;                                               // secunde: cât se stinge aici, cât timp urcă muzica din cealaltă pagină
  const semnal = creeazaSemnal((x) => { if (distrus) return; const ce = R.aude(x, canta()); if (ce === "taci") potriveste(LIN); else if (ce) { spusa = 0; arata(); } }, inFundal === undefined && !!document.getElementById("radio"));
  /** Când aici începe să se audă ceva, celelalte pagini află. Adevărat dacă între timp omul a pornit muzica în alta: atunci tace asta. */
  function anunta() { if (!canta()) { spusa = 0; return false; } if (spusa === R.ora) return false; if (R.verifica(semnal.ultima())) return true; spusa = R.ora; semnal.spune(spusa); return false; }

  /* ─── Ce poate face jucătorul ─── */
  const U = {
    comuta(da, taste) { S.pornita = da; S.economie = da && economie(); R.oprita = !da; if (da) cerere(taste); pastreaza(); potriveste(); },
    alege(s) { if (!lista.ordine.includes(s)) return; const altaPiesa = s !== lista.curenta || !A?.slug; S.pornita = true; S.economie = economie(); R.oprita = false; pastreaza(); cerere(); if (altaPiesa) { lista.alege(s); treci(0.8, true); } else potriveste(); },
    sari(s, taste) { cerere(taste); mergi(s); treci(0.8, true); },
    amesteca(da) { S.amestecat = da; lista.amesteca(da); pastreaza(); arata(); },
    volum(v) { S.volum = Math.min(1, Math.max(0, Number(v) || 0)); pastreaza(); R.volum(); if (ac) volum.gain.setTargetAtTime(curba(S.volum), ac.currentTime, 0.03); potriveste(); },
  };
  let titluMedia = "";
  function tasteMedia() { const m = navigator.mediaSession; if (!m) return; for (const [ce, f] of [["play", () => U.comuta(true, true)], ["pause", () => U.comuta(false, true)], ["previoustrack", () => U.sari(-1, true)], ["nexttrack", () => U.sari(1, true)]]) try { m.setActionHandler(ce, f); } catch { /* browserul nu are tasta */ } }
  function spuneMedia() { const m = navigator.mediaSession, t = piesa(lista.curenta).titlu; if (!m || !ac) return; if (t !== titluMedia && window.MediaMetadata) { titluMedia = t; m.metadata = new MediaMetadata({ title: t, artist: "GAMES.ro", album: "Muzica jocurilor" }); } m.playbackState = canta() ? "playing" : "paused"; }

  /* ─── Butonul și panoul ─── */
  if (!document.getElementById("mz-stil")) { const st = document.createElement("style"); st.id = "mz-stil"; st.textContent = STIL; document.head.append(st); }
  const buton = document.createElement("button"), panou = document.createElement("dialog"), $ = (x) => panou.querySelector(`[data-mz=${x}]`); let randuri = [];
  buton.type = "button"; buton.className = "rotund mz-buton"; buton.setAttribute("aria-haspopup", "dialog"); buton.innerHTML = svg('<path d="M11.5 17.6V4.4c.5 3.3 5.9 3.5 5.9 7.6 0 1-.3 1.9-.9 2.6"/><ellipse cx="8.4" cy="17.6" rx="3.1" ry="2.5" fill="currentColor"/><path class="mz-taiat" d="M4.5 4.5l15 15"/>');
  panou.className = "mz-panou"; panou.tabIndex = -1; panou.setAttribute("aria-labelledby", "mz-titlu"); panou.innerHTML = PANOU;
  randuri = lista.ordine.map((s, k) => {
    const li = document.createElement("li"), b = document.createElement("button"), p = piesa(s); b.type = "button"; b.className = "mz-piesa";
    b.innerHTML = `<span class="mz-nr" aria-hidden="true"><b>${k + 1}</b><i><u></u><u></u><u></u></i></span><span class="mz-nume">${p.titlu}${s === slug ? " <small>tema jocului</small>" : ""}</span><span class="mz-durata"></span>`;
    b.addEventListener("click", () => U.alege(s)); li.append(b); $("lista").append(li); return { s, b, durata: b.lastElementChild };
  });
  $("pornita").addEventListener("click", () => U.comuta(!pornita() || R.altundeva)); $("inchide").addEventListener("click", inchide); $("inapoi").addEventListener("click", () => U.sari(-1)); $("inainte").addEventListener("click", () => U.sari(1));
  $("amestecat").addEventListener("click", () => U.amesteca(!S.amestecat)); $("volum").addEventListener("input", (e) => U.volum(Number(e.target.value) / 100));
  buton.addEventListener("click", (e) => (R.deschis ? inchide() : deschide(e.detail === 0)));
  panou.addEventListener("click", (e) => { if (e.target === panou && e.detail < 2) inchide(); }); panou.addEventListener("close", () => { if (!panou.open) laInchis(); });   // „close” vine mai târziu: între timp panoul poate fi deschis din nou
  for (const e of ["pointerdown", "pointermove", "mousedown", "touchstart", "touchmove", "click", "contextmenu", "wheel"]) panou.addEventListener(e, (x) => x.stopPropagation(), { passive: true });   // panoul stă în scenă, dar nimic din el nu e o comandă a jocului

  function deschide(dinTastatura) {
    if (R.deschis || distrus) return; if (!panou.isConnected) (buton.closest("#scena") || document.body).append(panou);
    R.deschide(); R.proba = trebuie(); if (!dinTastatura) buton.blur();   // altfel, după închidere, Space ar deschide panoul în loc să comande jocul
    potriveste();                                                // aici jocul poate pune pauză; muzica merge mai departe cât panoul e deschis, iar dacă tăcea din cauza altei pagini, revine
    if (panou.showModal) panou.showModal(); else { panou.setAttribute("open", ""); $("pornita").focus(); }
    if (!dinTastatura) panou.focus();                            // cu mouse-ul sau cu degetul, focusul nu stă pe comutator: Space, apăsat din obișnuința jocului, ar opri muzica în toate jocurile
    const l = $("lista"), c = l.querySelector("[aria-current]"); l.scrollTop += c.getBoundingClientRect().top - l.getBoundingClientRect().top - (l.clientHeight - c.offsetHeight) / 2;   // numai lista: pe o fereastră scundă, scrollIntoView ar trage după ea toată foaia
    if (document.fullscreenElement) try { navigator.keyboard?.lock?.(["Escape"])?.catch(() => {}); } catch { /* Escape iese din tot ecranul, ca de obicei */ }
  }
  function inchide() { if (panou.close) panou.close(); else panou.removeAttribute("open"); laInchis(); }
  function laInchis() { if (!R.deschis) return; R.inchide(); try { navigator.keyboard?.unlock?.(); } catch { /* nu era ținută */ } potriveste(); }
  /** Cât panoul e deschis, tastele sunt ale lui: nu pornesc, nu opresc și nu mișcă jocul. Se prind înainte de codul jocului, oriunde ar fi focusul. */
  asculta("keydown", (e) => {
    if (e.repeat && e.key === "Enter" && (e.target === buton || panou.contains(e.target))) { e.preventDefault(); return e.stopPropagation(); }   // ținut apăsat, Enter ar deschide panoul și apoi ar tot comuta
    if (!R.deschis) return; if (e.key === " " && !e.target.closest?.("button, input")) e.preventDefault();   // altfel derulează pagina de dedesubt
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); inchide(); } else if (!e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation();
  }, { capture: true });

  const AICI = "Aici e liniște: ai pornit muzica în altă pagină.";
  const mesaj = () => (R.tacut ? "Sunetul e oprit din butonul cu difuzor." : !S.pornita || R.oprita ? "Muzica e oprită." : !pornita() ? "Economisești date, deci muzica așteaptă să o ceri. O piesă are cam 2,5 MB." : imposibil ? "Muzica nu se poate asculta acum."
    : R.altundeva ? AICI : S.volum === 0 ? "Volumul e la zero." : R.intrerupta ? "S-a oprit. Alege o piesă ca să continue." : canta() ? "Se aude acum" : rateuri > 2 || liber === Infinity ? "Muzica nu se poate asculta acum." : trebuie() ? "Se încarcă" : "Se aude odată cu jocul");
  const pune1 = (e, text) => { if (e.textContent !== text) e.textContent = text; }; let vazut = "";
  /** Aduce butonul, panoul și tastele media la zi, apoi anunță jocul, dacă s-a schimbat ceva. */
  function arata() {
    if (distrus) return; if (anunta()) return potriveste(LIN); const aiurea = pornita() && R.altundeva, da = pornita() && !aiurea, c = lista.curenta, k = canta();
    buton.setAttribute("aria-label", aiurea ? "Muzică, aici tace: ai pornit-o în altă pagină" : da ? "Muzică, pornită" : "Muzică, oprită"); if (aiurea) buton.title = AICI; else buton.removeAttribute("title"); buton.setAttribute("aria-expanded", String(R.deschis)); buton.classList.toggle("mz-oprita", !da);
    $("pornita").setAttribute("aria-checked", String(da)); pune1($("pornita-text"), da ? "Pornită" : "Oprită"); $("amestecat").setAttribute("aria-pressed", String(S.amestecat)); pune1($("stare"), mesaj()); pune1($("acum"), piesa(c).titlu); panou.classList.toggle("mz-canta", k);
    const v = Math.round(S.volum * 100), r = $("volum"); if (Number(r.value) !== v) r.value = v; r.setAttribute("aria-valuetext", `${v}%`); r.style.setProperty("--v", `${v}%`); pune1($("volum-text"), `${v}%`);
    for (const { s, b, durata } of randuri) { if (s === c) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); pune1(durata, lista.lipsa.has(s) ? "nu se încarcă" : minute(piesa(s).secunde)); }
    spuneMedia(); const nou = JSON.stringify(M.stare); if (nou !== vazut) { vazut = nou; laSchimbare?.(M.stare); }
  }

  /* ─── Pagina: fila ascunsă, rețeaua, gesturile, alte file ─── */
  /** Setările s-au schimbat în altă pagină. De acolo muzica se poate opri și aici, dar nu se poate porni: asta cere un gest din pagina asta. */
  const reciteste = () => { const x = depozit.get(CHEIE); if (x === null || x === ultimText) return; const era = pornita(); ultimText = x; S = citesteSetari(x); if (!era && pornita()) R.cedat = true; lista.amesteca(S.amestecat); if (ac) volum.gain.setTargetAtTime(curba(S.volum), ac.currentTime, 0.03); };
  const laVedere = () => { if (plecata) return; semnal.deschide(); reciteste(); R.verifica(semnal.ultima()); if (!document.hidden && !inFundal) R.intrerupta = false; potriveste(); };   // cât a stat ascunsă sau înghețată, mesajele se pot pierde
  for (const e of ["visibilitychange", "resume"]) document.addEventListener(e, laVedere, { signal: oprire.signal }); asculta("pageshow", (e) => { plecata = false; if (e.persisted) laVedere(); }); asculta("pagehide", () => { plecata = true; potriveste(); semnal.inchide(); });
  asculta("storage", (e) => { if (e.key === CHEIE) { reciteste(); potriveste(); } else if (e.key === CHEIE_ORA) semnal.primeste(e.newValue); }); asculta("online", () => { uita(); potriveste(); });
  // un gest pornește ce a refuzat browserul să pornească singur: la prima pornire, după un apel, după întoarcerea în pagină
  asculta(["pointerup", "touchend", "keydown"], () => { if (!ac) return; if (!deblocat) { deblocat = true; if (!B.slug) B.el.load(); } if (trebuie() && (A.el.paused || ac.state !== "running")) potriveste(); }, { capture: true, passive: true });

  const M = {
    buton, panou, comenzi: U,
    get stare() { const c = lista.curenta; return { canta: canta(), asteapta: trebuie() && !canta(), pornita: pornita(), volum: S.volum, amestecat: S.amestecat, piesa: c, titlu: piesa(c).titlu, panou: R.deschis, altundeva: pornita() && R.altundeva }; },
    porneste() { const altaSansa = (rateuri || liber || lista.lipsa.size) && ceas() - ratat > 3; if (altaSansa) { uita(); R.proba = false; } if (R.porneste() || altaSansa) potriveste(); },
    pauza() { if (R.pauza()) potriveste(); },
    reia() { if (R.reia()) potriveste(); },
    taci(da) { if (R.taci(!!da)) potriveste(0.1); },
    laOra: R.laOra,
    /** Coboară muzica la o treime pentru `ms` milisecunde, ca un efect important să se audă. Chemată din nou, o ține jos cât cere cea mai lungă. */
    atenueaza(ms = 400) { if (!ac || !trebuie()) return; const g = atenuare.gain, t = ac.currentTime; josPana = Math.max(josPana, t + ms / 1000); g.cancelScheduledValues(t); g.setTargetAtTime(0.33, t, 0.03); g.setTargetAtTime(1, josPana, 0.2); },
    distruge() {
      if (distrus) return; if (R.deschis) inchide(); distrus = true; oprire.abort(); semnal.inchide(); buton.remove(); panou.remove(); if (!ac) return; for (const x of [tPoarta, tPaza, tLiber]) clearTimeout(x); goleste(A); goleste(B); ac.onstatechange = null; ac.close().catch(() => {});
      const m = navigator.mediaSession; if (m) { m.metadata = null; m.playbackState = "none"; for (const ce of ["play", "pause", "previoustrack", "nexttrack"]) try { m.setActionHandler(ce, null); } catch { /* nu era pusă */ } }
    },
  };
  semnal.deschide(); vazut = JSON.stringify(M.stare); arata(); return M;
}

/* ─── Desenul panoului ─── */
// Culorile se pot potrivi cu lumea jocului prin --mz-fond, --mz-text, --mz-stins, --mz-accent, --mz-cerneala, --mz-linie și --mz-rand, puse pe scenă. Fondul rămâne opac: panoul stă peste orice.
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const PANOU = `<div class="mz-foaie">
<div class="mz-cap"><h2 id="mz-titlu">Muzică</h2><button type="button" class="mz-comutator" role="switch" data-mz="pornita" aria-labelledby="mz-titlu" autofocus><span data-mz="pornita-text" aria-hidden="true"></span><span class="mz-sina" aria-hidden="true"></span></button><button type="button" class="mz-rotund" data-mz="inchide" aria-label="Închide">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
<div class="mz-acum" role="status"><p data-mz="stare"></p><p data-mz="acum"></p></div>
<div class="mz-comenzi"><button type="button" class="mz-rotund" data-mz="inapoi" aria-label="Piesa anterioară">${svg('<path d="M18.5 6v12L9 12z" fill="currentColor"/><path d="M5.5 6v12"/>')}</button><button type="button" class="mz-rotund" data-mz="inainte" aria-label="Piesa următoare">${svg('<path d="M5.5 6v12l9.5-6z" fill="currentColor"/><path d="M18.5 6v12"/>')}</button><button type="button" class="mz-amestecat" data-mz="amestecat" aria-pressed="false">${svg('<path d="M3 7.5h3.2c5.6 0 5.6 9 11.2 9H21M3 16.5h3.2c1.8 0 3-.9 3.9-2.1M13.7 9.6c.9-1.2 2-2.1 3.7-2.1H21"/><path d="M18.4 4.7L21 7.5l-2.6 2.8M18.4 13.7l2.6 2.8-2.6 2.8"/>')}Amestecat</button></div>
<label class="mz-volum"><span>Volum</span><input type="range" min="0" max="100" step="5" data-mz="volum" aria-label="Volumul muzicii"><span data-mz="volum-text" aria-hidden="true"></span></label>
<ol class="mz-lista" data-mz="lista" aria-label="Piesele"></ol>
<p class="mz-nota">Muzică originală, compusă cu Gemini</p>
</div>`;
const STIL = `
.mz-buton svg{width:20px;height:20px}.mz-buton .mz-taiat{display:none}.mz-buton.mz-oprita .mz-taiat{display:block}
:where(.mz-buton){width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;border:1px solid rgba(255,244,220,.5);border-radius:50%;background:rgba(29,23,18,.7);color:#fff4dc;cursor:pointer}
.mz-panou{--f:var(--mz-fond,#1d1611);--t:var(--mz-text,#fff4dc);--s:var(--mz-stins,#d8c7ab);--a:var(--mz-accent,#ffd98a);--c:var(--mz-cerneala,#2b1a10);--l:var(--mz-linie,rgba(255,244,220,.42));--r:var(--mz-rand,rgba(255,244,220,.14));
position:fixed;inset:0;margin:auto;width:min(420px,calc(100vw - 20px));height:fit-content;max-width:none;max-height:min(720px,calc(100vh - 20px));max-height:min(720px,calc(100dvh - 20px));padding:0;border:1px solid var(--l);border-radius:18px;background:var(--f);color:var(--t);
box-shadow:0 18px 60px rgba(0,0,0,.55);overflow:hidden;font-family:var(--font-body,ui-sans-serif,system-ui,sans-serif);font-size:1rem;line-height:1.3;text-align:left;text-shadow:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;z-index:2147483647}
.mz-panou:focus{outline:0}.mz-panou[open]{display:flex}.mz-panou::backdrop{background:rgba(12,8,5,.5)}
.mz-panou *{box-sizing:border-box;margin:0}.mz-panou button{font:inherit;color:inherit;cursor:pointer}.mz-panou svg{width:20px;height:20px;flex:none}
.mz-panou :focus-visible{outline:3px solid var(--a);outline-offset:2px}
.mz-foaie{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;gap:8px;padding:12px 14px 10px}
.mz-cap{display:flex;align-items:center;gap:6px}.mz-cap h2{flex:1;font-family:var(--font-display,inherit);font-size:1.5rem;font-weight:700;line-height:1.1}
.mz-rotund{width:44px;height:44px;flex:none;display:flex;align-items:center;justify-content:center;padding:0;border:1px solid var(--l);border-radius:50%;background:transparent}
.mz-comutator{min-height:44px;display:flex;align-items:center;gap:10px;padding:0 8px;border:0;border-radius:22px;background:transparent;font-weight:600}
.mz-sina{position:relative;width:46px;height:26px;border:2px solid var(--t);border-radius:13px}.mz-sina::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--t);transition:transform 140ms ease-out}
[aria-checked=true]>.mz-sina{background:var(--t)}[aria-checked=true]>.mz-sina::after{background:var(--c);transform:translateX(20px)}
.mz-acum{min-height:3.3em}.mz-acum p:first-child{font-size:.9rem;color:var(--s)}.mz-acum p:last-child{font-family:var(--font-display,inherit);font-size:1.55rem;font-weight:700;line-height:1.15;color:var(--a)}
.mz-comenzi{display:flex;align-items:center;gap:8px}.mz-amestecat{min-height:44px;margin-left:auto;display:flex;align-items:center;gap:8px;padding:0 16px;border:1px solid var(--l);border-radius:22px;background:transparent;font-weight:600}
.mz-panou .mz-amestecat[aria-pressed=true]{background:var(--t);border-color:var(--t);color:var(--c)}
.mz-volum{display:grid;grid-template-columns:auto 1fr 3em;align-items:center;gap:12px;font-weight:600}.mz-volum span:last-child{text-align:right;font-variant-numeric:tabular-nums}
.mz-volum input{appearance:none;-webkit-appearance:none;width:100%;height:44px;padding:0;border:0;border-radius:10px;background:transparent;cursor:pointer;touch-action:pan-y}
.mz-volum input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--a) var(--v),var(--l) var(--v))}
.mz-volum input::-moz-range-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--a) var(--v),var(--l) var(--v))}
.mz-volum input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-9px;border:0;border-radius:50%;background:var(--t)}.mz-volum input::-moz-range-thumb{width:24px;height:24px;border:0;border-radius:50%;background:var(--t)}
.mz-lista{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:0;list-style:none;border-top:1px solid var(--l);scrollbar-width:thin;scrollbar-color:var(--l) transparent}
.mz-piesa{width:100%;min-height:44px;display:grid;grid-template-columns:26px 1fr auto;align-items:center;gap:8px;padding:4px 8px;border:0;border-radius:10px;background:transparent;text-align:left}
.mz-panou .mz-piesa:focus-visible{outline-offset:-3px}.mz-nr{display:flex;justify-content:center;color:var(--s);font-variant-numeric:tabular-nums}.mz-nr b{font-weight:400}.mz-nr i{display:none;align-items:flex-end;gap:3px;height:16px}.mz-nr u{width:4px;height:60%;border-radius:1px;background:var(--a);transform-origin:50% 100%}.mz-nr u:nth-child(2){height:100%}.mz-nr u:nth-child(3){height:40%}
.mz-nume{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:8px}.mz-nume small{font-size:.82rem;font-weight:400;color:var(--s);white-space:nowrap}.mz-durata{font-size:.92rem;color:var(--s);font-variant-numeric:tabular-nums}
.mz-piesa[aria-current]{background:var(--r);font-weight:700}.mz-piesa[aria-current] b{display:none}.mz-piesa[aria-current] i{display:flex}
.mz-canta .mz-nr u{animation:mz-bare 900ms ease-in-out infinite alternate}.mz-canta .mz-nr u:nth-child(2){animation-delay:-500ms}.mz-canta .mz-nr u:nth-child(3){animation-delay:-250ms}@keyframes mz-bare{from{transform:scaleY(.45)}to{transform:scaleY(1)}}
.mz-nota{font-size:.82rem;color:var(--s);text-align:center}
@media (hover:hover){.mz-panou .mz-rotund:hover,.mz-panou .mz-piesa:hover{background:var(--r)}.mz-panou .mz-amestecat:hover{border-color:var(--t)}}
/* telefon culcat: două coloane; ultimul rând vizibil e tăiat la jumătate, ca să se vadă că lista continuă */
@media (min-height:270px) and (max-height:520px) and (min-width:560px){.mz-panou{width:min(780px,calc(100vw - 20px));height:min(354px,calc(100vh - 20px));height:min(354px,calc(100dvh - 20px))}.mz-foaie{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-rows:auto auto auto auto 1fr;gap:6px 18px}.mz-foaie>*{grid-column:1}.mz-foaie>.mz-lista{grid-column:2;grid-row:1/-1;border-top:0;border-left:1px solid var(--l);padding-left:10px}.mz-nota{align-self:end}}
@media (min-height:270px) and (max-height:520px) and (min-width:560px) and (max-width:639.98px){.mz-foaie{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);column-gap:12px}}
/* fereastră prea mică pentru o listă care se derulează singură: se derulează toată foaia, iar capul, cu butonul de închidere, rămâne la vedere */
@media (max-height:400px) and (max-width:559.98px),(max-height:269.98px){.mz-panou[open]{display:block;overflow-y:auto;overscroll-behavior:contain;scroll-padding-top:54px}.mz-cap{position:sticky;top:0;z-index:1;background:var(--f)}.mz-lista{overflow:visible}}
@media (prefers-reduced-motion:reduce){.mz-panou *,.mz-panou *::after{animation:none!important;transition:none!important}}
`;
