// ==== GeoRo — decorul (v1, 25.12.2026) ====
// Fotografia mesei, obiectele și foaia de hârtie, ca imagini așezate de aceleași formule ca în etapa de imagine (geo-ro-proiectie.js). Se încarcă înaintea jocului,
// ca masa să se vadă imediat; varianta 3D și cea plană desenează boldurile într-un canvas transparent, exact deasupra.
import * as R from "./geo-ro-proiectie.js?v=1";
/** Fundalurile, de câțiva pixeli, pentru clipa de dinaintea fotografiei. */
const MIC = { inalt: "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAABQBgCdASoYACgAPrVKn0wnI6KiKrgMAOAWiWMAwcwGnXRfWdgVvxKq+Ve8t+amoncxsb9xYdCvtgACAAD9IPY4e1Fc7Ax5yL+sDyAAKQKChIP1hLgPQmMJz8TLO+z4Nkim5HnY6pCB2dBwWcmgMDIfcaRbZbdJjIedu4e81aVRjwwU/KNCbgvz1uTRmSsAdblIdpcK24Ruh4H5t0YFTW//iinmkeMcneSpC5lcAAA=", lat: "data:image/webp;base64,UklGRrIAAABXRUJQVlA4IKYAAACwBgCdASoiABgAPrFMm0mnJKIhNVQIAOAWCUAVJPMApQ4gJyiA1eONHuZXbz4Dn8Dt41OfXZBYMlfwVw/P5AD+FHBg+HGS7S87P18Cfjyz5YCefXZUvdZr67SH3d/+1sAICgmaCXqdhpVckl4dwA7FfDJu4BbWcuuuHge8iZQQjuCNeq+AC7TArnB3V36uZPZjwn28mBwbKFVrpRu1fECFwOFQAAAA" };
/** Straturile: colțul din stânga-sus în unități M, mărimea în unități M; centrul, la obiectele care se mută. Din straturi.json, livrat de etapa de imagine. */
const S = (u, v, dens, w, h, centru) => ({ u, v, w: w / dens, h: h / dens, centru });
export const STRATURI = {
  busola_inalt: S(0.26364, -0.35182, 1100, 352, 296, [0.385, -0.4798]), creion_inalt: S(-0.41909, -1.36273, 1100, 648, 222, [-0.14, -1.46]), cutiuta_inalt: S(0.17182, -1.32182, 1100, 423, 329, [0.33, -1.46]),
  bilet_inalt: S(-0.53727, -0.28, 1100, 922, 403), panou_tel: S(-0.55091, -0.27727, 1100, 1190, 922), panou_tab: S(-0.54545, -0.28, 1100, 933, 728),
  busola_lat: S(0.53214, -0.21143, 1400, 422, 348, [0.645, -0.33]), creion_lat: S(0.57357, 0.44429, 1400, 591, 172, [0.77, 0.385]), cutiuta_lat: S(0.755, -0.20571, 1400, 482, 365, [0.895, -0.33]),
  bilet_lat: S(0.50786, 0.34357, 1400, 750, 470), panou_lat: S(0.505, 0.38857, 1400, 765, 897), bilet_culcat: S(0.50357, 0.38857, 1400, 966, 396), panou_culcat: S(0.5, 0.38857, 1400, 986, 900),
};
export const BAZA = new URL("./grafica/geo-ro/", import.meta.url).href;
/** Cât relief iese în afara hărții, sub ramă, în unități M: până aici se întinde canvasul cu bolduri. */
const SUB = 0.04, SEMIRAMA = 0.5345;

/** Acoperă imaginea `placa` toată fereastra lui q? */
const acopera = (q, placa, H) => { const f = R.PLACI[placa], e = 1.5 / q.s; return q.u0 >= f[0] - e && q.u0 + q.vis / q.s <= f[1] + e && q.v0 <= f[3] + e && q.v0 - H / q.s >= f[2] - e; };
/**
 * Așezarea pentru o scenă de W × H pixeli. `stare`: "joc", "tasta" (tastatura e deschisă) sau "final". `m` = marginile, în pixeli: sus, stanga, dreapta (decupajele telefonului), jos (cât acoperă
 * bannerul de consimțământ, tastatura sau decupajul). Piesele stau între margini, fotografia umple toată scena. `placa` = fundalul deja încărcat: rămâne el, dacă ajunge până în margini.
 */
export function aseaza(W, H, stare, m = {}, placa = "") {
  const { sus = 0, stanga = 0, dreapta = 0, jos = 0 } = m, w = Math.max(240, W - stanga - dreapta), h = Math.max(120, H - sus - jos), q = R.aranjare(w, h, stare);
  q.stare = stare; q.W = W; q.H = H; q.jos = H - jos; q.stanga = stanga; q.sus = sus; q.dreapta = dreapta;
  const plin = q.vis >= w - 0.5; q.u0 -= stanga / q.s; q.v0 += sus / q.s; q.vis = plin ? W : q.vis + stanga;
  if (plin) { const f = R.PLACI[q.placa], a = f[0], b = f[1] - W / q.s; if (a <= b) q.u0 = Math.min(b, Math.max(a, q.u0)); }                 // harta se trage puțin într-o parte decât să se vadă marginea fotografiei
  for (const k of ["bilet", "camp", "lista", "panou", "buton"]) if (q[k]) { q[k][0] += stanga; q[k][1] += sus; }
  const vazut = stare === "tasta" ? H - jos : H;                                          // sub tastatură nu se vede nimic, deci nici fotografia nu trebuie să ajungă acolo
  if (placa && placa !== q.placa && acopera(q, placa, vazut)) q.placa = placa;
  q.hc = Math.min(H, Math.ceil((q.v0 + R.JOS + SUB) * q.s)); q.tava = { stanga: (-SEMIRAMA - q.u0) * q.s, dreapta: (SEMIRAMA - q.u0) * q.s, sus: (q.v0 - R.SUS) * q.s, jos: (q.v0 + R.JOS) * q.s }; q.plin = acopera(q, q.placa, vazut); return q;
}
/**
 * Ecranul de pornire. Când bannerul de consimțământ sau marginea ferestrei lasă puțin loc, harta rămâne întreagă în spate, iar biletul și butonul vin în partea care se vede: „Pornește” e mereu la îndemână.
 * `q.bilet` e null când biletul nu mai are loc.
 */
export function aseazaPornirea(W, H, m = {}, placa = "") {
  const q = aseaza(W, H, "joc", m, placa); if (q.fel !== "coloane" && q.plin) return q;
  const n = aseaza(W, H, "joc", { ...m, jos: 0 }, placa), jos = H - (m.jos || 0) - 8, st = n.stanga + 10, dr = W - n.dreapta - 10, sus = n.sus + 62; n.jos = jos + 8;
  if (n.camp[1] + n.camp[3] <= jos) return n;
  const loc = jos - sus, w = Math.min(dr - st, 460), x = (st + dr - w) / 2; n.foaie = ""; n.bilet = null; n.fel = "strans";
  if (loc >= 98) { const h = Math.min(62, loc - 60); n.camp = [x, jos - 52, w, 52]; n.bilet = [x, jos - 60 - h, w, h]; }                       // unul sub altul
  else if (loc >= 44 && dr - st >= 480) { const h = Math.min(54, loc), k = (dr - st) * 0.54; n.camp = [st + k + 8, jos - h, dr - st - k - 8, h]; n.bilet = [st, jos - h, k, h]; }   // alături
  else if (loc >= 44) n.camp = [x, jos - Math.min(52, loc), w, Math.min(52, loc)];
  else { const a = st + 96, b = dr - 152; n.camp = b - a >= 120 ? [a, n.sus + 8, b - a, 48] : [x, Math.max(n.sus + 4, jos - 48), w, 48]; }          // pe rândul butoanelor rotunde
  return n;
}
/** Marginea din dreapta a ramei, cum se vede din cameră: x sus de tot și x jos de tot, în pixeli. De sub ea iese hârtia pe ecranele late. */
export function margineaRamei(q) { const p = (y) => { const [u, v] = R.proiecteaza(R.LATI / 2000 + 0.009, y, 0.015); return [(u - q.u0) * q.s, (q.v0 - v) * q.s]; }, [a, b] = p(0.124), [c, d] = p(-0.124), k = (c - a) / (d - b); return [a - b * k, a + (q.H - b) * k]; }
/** Unde stă fiecare imagine: { nume, x, y, w, h }, în pixeli. Foaia vine ultima, cu `foaie: true`. */
export function imagini(q) {
  const f = R.PLACI[q.placa], l = [{ nume: `fundal_${q.placa}`, x: (f[0] - q.u0) * q.s, y: (q.v0 - f[3]) * q.s, w: (f[1] - f[0]) * q.s, h: (f[3] - f[2]) * q.s }];
  for (const [o, u, v, sub] of q.obiecte) { const s = STRATURI[`${o}_${q.placa}`]; l.push({ nume: `${o}_${q.placa}`, fel: o, sub: !!sub, x: (s.u + u - s.centru[0] - q.u0) * q.s, y: (q.v0 - s.v - v + s.centru[1]) * q.s, w: s.w * q.s, h: s.h * q.s }); }
  if (q.foaie) { const fin = q.stare === "final", n = `${fin ? "panou" : "bilet"}_${fin ? q.foaie : q.foaie === "tel" || q.foaie === "tab" ? "inalt" : q.foaie}`, s = STRATURI[n], F = R.FOI[n], loc = fin ? q.panou : q.bilet; l.push({ nume: n, foaie: true, x: loc[0] + (s.u - F[1]) * q.s, y: loc[1] + (F[2] - s.v) * q.s, w: s.w * q.s, h: s.h * q.s }); }
  return l;
}
/** Densitatea fotografiei: cea mare numai unde se vede diferența. Se alege o dată pentru fiecare fundal și rămâne, ca un dispozitiv să încarce un singur fișier. */
export function fisierul(placa, s, dpr) { return `fundal${s * dpr > R.PLACI[placa][4] * 1.22 ? "2x" : ""}_${placa}.webp`; }
/** În locul unei imagini care nu vine: nimic, iar în locul foii o hârtie simplă, ca scrisul de pe ea să se citească. */
const rezerva = (n) => { const s = STRATURI[n], f = R.FOI[n]; return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.w * 1e3}" height="${s.h * 1e3}" viewBox="0 0 ${s.w} ${s.h}" preserveAspectRatio="none">${f ? `<path fill="#ddd0b8" d="M${f[1] - s.u} ${s.v - f[2]}h${f[3]}v${f[4]}h${-f[3]}z"/>` : ""}</svg>`)}`; };

/** Decorul din pagină. `gazda` = elementul din spatele canvasului. */
export function creeazaDecor(gazda) {
  const ales = {}, puse = new Map(), [rama, foi, banda] = ["foi-rama", "foi", "banda"].map((c) => Object.assign(document.createElement("div"), { className: c })), negru = new Image(), cerute = []; negru.alt = ""; negru.className = "strat"; banda.append(negru); rama.append(foi, banda); const gata = Promise.withResolvers ? Promise.withResolvers() : (() => { let resolve; return { promise: new Promise((r) => (resolve = r)), resolve }; })();
  /** Fotografia hărții: dacă nu vine, se cere încă o dată, apoi în cealaltă densitate. Fără ea nu se joacă: `gata` devine fals și se cheamă `laEsec`. */
  const fotografia = async (e, placa, fisier) => {
    const nr = (e.nr = (e.nr || 0) + 1), alta = fisier.replace(/^fundal(2x)?/, (_, x) => (x ? "fundal" : "fundal2x")); e.style.opacity = 0;
    for (const [f, coada] of [[fisier, ""], [fisier, "&r=1"], [alta, ""]]) {
      e.src = `${BAZA}${f}?v=1${coada}`; await e.decode().catch(() => {}); if (e.nr !== nr) return;
      if (e.naturalWidth) { e.style.opacity = 1; gata.resolve(true); if (f !== fisier) { ales[placa] = e.dataset.f = f; D.pune(D.q); } return; }
      await new Promise((r) => setTimeout(r, 400)); if (e.nr !== nr) return;
    }
    gata.resolve(false); D.laEsec?.();
  };
  const img = (cheie, fisier, parinte) => {
    let e = puse.get(cheie); if (!e) { e = new Image(); e.alt = ""; e.decoding = "async"; e.draggable = false; e.className = `strat ${cheie}`; if (cheie === "fundal") { e.fetchPriority = "high"; e.style.opacity = 0; } puse.set(cheie, e); parinte.prepend(e); if (cheie !== "fundal" && parinte === gazda) gazda.append(e); }
    if (e.dataset.f !== fisier) {
      e.dataset.f = fisier; if (cheie === "fundal") fotografia(e, D.q.placa, fisier); else e.src = `${BAZA}${fisier}?v=1`;
      if (cheie === "foaie") { e.onload = () => { e.style.background = e.style.objectPosition = ""; }; setTimeout(() => { if (e.dataset.f === fisier && !e.complete) Object.assign(e.style, { background: `url("${rezerva(fisier.slice(0, -5))}") 0 0/100% 100%`, objectPosition: "-9999px 0" }); }, 700); }   // foaia întârziată: hârtia simplă, fără poza celei dinainte
    } return e;
  };
  gazda.after(rama);   // foaia stă în afara decorului, care se taie unde se termină fotografia
  gazda.parentNode.addEventListener("error", ({ target: e }) => { const n = /(\w+)\.webp/.exec(e.src)?.[1]; if (STRATURI[n]) e.src = rezerva(n); }, true);
 
  const D = {
    q: null, gazda, foi, rama, banda, placa: "", gata: gata.promise, laEsec: null,
    /** Cere din timp o imagine care vine mai târziu. */
    dinTimp(nume) { const e = new Image(); e.src = `${BAZA}${nume}.webp?v=1`; cerute.push(e); },
    /** Umbra ramei pe hârtia care trece pe sub ea: aceeași foaie, neagră, văzută numai pe fâșia de lângă ramă. x0, x1 = marginea ramei, sus și jos. */
    umbreste(x0, x1) {
      const e = puse.get("foaie"), { W, H, s } = D.q, m = (x0 + x1 - W) / 2, g = `linear-gradient(${90 - Math.atan2(x1 - x0, H) * 57.3}deg,#000 calc(50% + ${m + 0.035 * s}px),transparent calc(50% + ${m + 0.08 * s}px))`; if (!e) return;
      negru.src = e.src; for (const k of ["left", "top", "width", "height"]) negru.style[k] = e.style[k]; banda.style.webkitMaskImage = banda.style.maskImage = g;
    },
    /** Hârtia finalului, scurtată odată cu ce scrie pe ea, când butoanele au nevoie de loc. */
    scurteaza(k) { const e = puse.get("foaie"), q = D.q; if (!e || !q.foaie) return; const i = imagini(q).at(-1), y = q.panou[1]; e.style.top = `${y + (i.y - y) * k}px`; e.style.height = `${i.h * k}px`; },
    /** Obiectele care nu mai au loc pe masă (toate, fără cele din `raman`) sunt trase afară pe marginea cea mai apropiată, cu umbra lor, în `ms` milisecunde. */
    pleaca(raman, ms) {
      for (const [k, e] of puse) if (STRATURI[`${k}_${D.placa}`] && !e.hidden && !raman.includes(k)) {
        const [x, y, w, h] = ["left", "top", "width", "height"].map((n) => parseFloat(e.style[n])), d = [[D.q.vis - x, 1, 0], [D.q.H - y, 0, 1], [x + w, -1, 0]].sort((a, b) => a[0] - b[0])[0]; e.afara = e.animate([{ translate: "0 0" }, { translate: `${d[0] * d[1]}px ${d[0] * d[2]}px` }], { duration: ms, easing: "cubic-bezier(.45,0,.9,.55)", fill: "forwards" });
      }
    },
    strat: (cheie) => puse.get(cheie),
    pune(q, dpr = window.devicePixelRatio || 1) {
      D.q = q; D.placa = q.placa; const vazute = new Set(["fundal"]);
      if (!ales[q.placa]) { const mare = R.aranjare(Math.max(320, screen.width), Math.max(320, screen.height), "joc"); ales[q.placa] = fisierul(q.placa, Math.max(q.s, mare.placa === q.placa ? mare.s : 0), dpr); }
      for (const i of imagini(q)) {
        const cheie = i.foaie ? "foaie" : i.fel || "fundal", e = img(cheie, cheie === "fundal" ? ales[q.placa] : `${i.nume}.webp`, i.foaie ? foi : gazda); vazute.add(cheie); e.hidden = false; e.classList.toggle("sub", !!i.sub);
        Object.assign(e.style, { left: `${i.x}px`, top: `${i.y}px`, width: `${i.w}px`, height: `${i.h}px` });
        if (cheie === "fundal") Object.assign(gazda.style, { backgroundImage: `url(${MIC[q.placa]})`, backgroundPosition: `${i.x}px ${i.y}px`, backgroundSize: `${i.w}px ${i.h}px` });
      }
      const f = imagini(q)[0], ox = f.x > 0.5 ? -1 : f.x + f.w < q.vis - 0.5 ? 1 : 0, oy = f.y > 0.5 ? -1 : f.y + f.h < Math.min(q.H, q.stare === "tasta" ? q.jos : q.H) - 0.5 ? 1 : 0;
      for (const [k, a, b] of [["og1", ox, 0], ["og2", 0, oy], ["og3", ox && oy ? ox : 0, ox && oy ? oy : 0]]) if (a || b) {   // unde se termină fotografia, masa continuă cu aceeași fotografie întoarsă în oglindă
        const e = img(k, ales[q.placa], gazda); vazute.add(k); e.hidden = false; gazda.prepend(e); Object.assign(e.style, { left: `${f.x + a * f.w}px`, top: `${f.y + b * f.h}px`, width: `${f.w}px`, height: `${f.h}px`, transform: `scale(${a ? -1 : 1},${b ? -1 : 1})` });
      }
      for (const [k, e] of puse) if (!vazute.has(k)) { e.hidden = true; e.afara?.cancel(); }
      gazda.style.width = q.vis < q.W - 1 ? `${q.vis}px` : ""; return q;
    },
  };
  return D;
}

// ─── locul rămas liber în scenă ───
const LAT = ["top", "right", "bottom", "left"]; let sonda = null;
const decupaje = () => { if (!sonda) { sonda = document.createElement("i"); sonda.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;${LAT.map((l) => `padding-${l}:env(safe-area-inset-${l},0px)`).join(";")}`; document.body.append(sonda); } const c = getComputedStyle(sonda); return LAT.map((l) => parseFloat(c[`padding-${l}`]) || 0); };
/** Unde stă pagina derulată ca scena să se vadă cât mai mult, cu tot cu partea de sus. */
const loculDerularii = (y, h, linie, max) => Math.min(max, Math.max(0, Math.min(y, y + h - linie)));
/** Aduce scena la vedere, dacă o parte din ea e în afara ferestrei sau sub banner. Se cheamă numai la schimbarea ecranului: după aceea derulează omul. */
export function laVedere(scena) {
  if (scena.classList.contains("mare")) return; const r = scena.getBoundingClientRect(), b = document.getElementById("gro-consimtamant")?.getBoundingClientRect(), linie = b?.height ? b.top - 6 : innerHeight; if (r.top >= 0 && r.bottom <= linie) return;
  scrollTo({ top: loculDerularii(r.top + scrollY, r.height, linie, Math.max(0, document.documentElement.scrollHeight - innerHeight)), behavior: "instant" });
}
/**
 * Marginile din scenă, în pixeli: decupajele telefonului și cât acoperă bannerul de consimțământ sau marginea de jos a ferestrei. Un singur loc le socotește pe toate.
 * Nu depind de cât e derulată pagina în clipa asta, ca harta să nu sară la derulare: `laInceput` = pagina stă sus de tot (ecranul de start), altfel scena e adusă la vedere cât se poate.
 */
export function margini(scena, { laInceput = false, final = false } = {}) {
  const r = scena.getBoundingClientRect(), [sus, dreapta, jos, stanga] = decupaje(); if (scena.classList.contains("mare")) return { sus, dreapta, jos, stanga };
  const m = { sus: 0, stanga: Math.max(0, stanga - r.left), dreapta: Math.max(0, dreapta - (innerWidth - r.right)), jos: 0 }, b = document.getElementById("gro-consimtamant")?.getBoundingClientRect(), y = r.top + scrollY, max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const taie = (linie) => { const s = laInceput ? 0 : loculDerularii(y, r.height, linie, max); return Math.max(0, y + r.height - s - linie); };   // cât din scenă rămâne sub linia asta
  m.jos = taie(innerHeight); if (b && b.height && b.right > r.left && b.left < r.right) { const j = taie(b.top - 6), q = aseaza(scena.clientWidth, scena.clientHeight, final ? "final" : "joc", m), x0 = b.left - r.left - 6, x1 = b.right - r.left + 6, p = [[q.tava.stanga, q.tava.sus, q.tava.dreapta, q.tava.jos], final ? [q.buton[0], 0, q.buton[0] + q.buton[2], r.height] : [q.camp[0], q.camp[1], q.camp[0] + q.camp[2], q.camp[1] + q.camp[3] + 60]]; if (p.some(([a, , c, d]) => d > r.height - j && a < x1 && c > x0)) m.jos = Math.max(m.jos, j); }   // bannerul care nu ajunge peste hartă sau peste câmp nu strică nimic
  return m;
}
