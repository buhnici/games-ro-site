// ==== 2048 — varianta plană, pentru browserele fără WebGL (v1, 24.12.2026) ====
// Aceeași fotografie și aceleași plăci, dar gata calculate: fiecare valoare e o imagine făcută din materialul scenei 3D (plan_2.webp … plan_131072.webp).
// Mișcarea e aceeași (./2048-miscare.js), desenul e canvas 2D. Are aceeași interfață ca ./2048-scena.js și nu cere nici three.js, nici texturile plăcilor.
import { clamp, lerp } from "./grafica-comun.js?v=1";
import { FUND, INTERIOR, RES, MAXIM, decupaj, iese, lipeste, pePagina, subPunct, loc } from "./2048-cadru.js?v=1";
import { creeazaMiscare } from "./2048-miscare.js?v=1";

const LAT = 0.1, SUS = 0.011;           // imaginea unei plăci cuprinde 10 × 10 cm, cu mijlocul la 11 mm deasupra fundului
/** Lumina ferestrei scade spre dreapta-față: față de mijlocul tăvii, cu cât se închide o placă, pe rânduri și pe coloane. */
const UMBRIT = (x, y) => clamp(0.028 + x * 0.42 + y * 0.11, 0, 0.12);
const imagine = async (nume) => { const i = new Image(); i.src = RES + nume; await i.decode(); return i; };
const fotografie = async (im) => (im.margini ? lipeste(im, ...(await Promise.all([imagine(im.fisier), imagine(im.margini).catch(() => null)]))) : imagine(im.fisier));

export async function creeazaPlan(canvas, { redus = false } = {}) {
  const c = canvas.getContext("2d"); if (!c) throw new Error("fără canvas 2D");
  let W = 2, H = 2, dpr = 1, dec = decupaj(canvas.clientWidth || 390, canvas.clientHeight || 844), fondGata = null, nou = true, murdar = true, odihna = false, vazut = false, aratat = dec.nume; const fond = {}, placi = new Map();
  const cereFond = (d) => (fond[d.nume] ||= fotografie(d.im).then((i) => { fond[d.nume].i = i; nou = murdar = true; return i; }).catch((e) => { delete fond[d.nume]; throw e; }));
  const umbraP = imagine("umbra.webp").catch(() => null); await cereFond(dec); const umbra = await umbraP;
  /** O placă și conturul ei plin, negru și portocaliu, pentru umbrire și pentru foc. */
  function cere(v) {
    const n = Math.min(v, MAXIM); let e = placi.get(n); if (e) return e.gata; e = { i: null }; placi.set(n, e);
    e.gata = imagine(`plan_${n}.webp`).then((i) => { const plin = (col) => { const k = document.createElement("canvas"), g = k.getContext("2d"); k.width = k.height = 128; g.drawImage(i, 0, 0, 128, 128); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, 128, 128); return k; }; Object.assign(e, { i, negru: plin("#05070c"), jar: plin("#ff7a1e") }); murdar = true; return true; })
      .catch((x) => { console.warn(`Placa ${n} nu s-a încărcat: ${x.message}`); setTimeout(() => placi.delete(n), 4000); return false; });
    return e.gata;
  }
  const M = creeazaMiscare({ redus, noua(p) { cere(p.v); }, pleaca() {}, cere, maxScantei: 90 });
  await Promise.all([cere(2), cere(4)]);

  /** Fotografia și plăcile se schimbă deodată: până vine cealaltă, plăcile stau pe cea care se vede. */
  function incadreaza() { const bun = decupaj(W, H); nou = murdar = true; if (fond[bun.nume]?.i) { dec = bun; aratat = bun.nume; } else { dec = decupaj(W, H, aratat); cereFond(bun).then(incadreaza, () => setTimeout(incadreaza, 8000)); } }
  /** Decorul la mărimea ecranului, cu marginile închise ale obiectivului. */
  function deseneazaFond() {
    const i = fond[aratat].i; fondGata ||= document.createElement("canvas"); fondGata.width = canvas.width; fondGata.height = canvas.height; const g = fondGata.getContext("2d"); g.imageSmoothingQuality = "high"; g.scale(dpr, dpr);
    const w = dec.im.w * dec.s, h = dec.im.h * dec.s, x0 = -dec.x * dec.s, y0 = -dec.y * dec.s;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = x0 + a * w, y = y0 + b * h; if (x >= W || y >= H || x + w <= 0 || y + h <= 0) continue; g.save(); g.translate(a ? x + w : x, b ? y + h : y); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(i, 0, 0, w, h); g.restore(); }
    if (iese(dec, W, H)) for (const [x, y, dx, dy] of [[x0, 0, -1, 0], [x0 + w, 0, 1, 0], [0, y0, 0, -1], [0, y0 + h, 0, 1]]) {   // până vine fotografia potrivită, cea veche nu acoperă ecranul: în afara ei masa se pierde în întuneric, ca în 3D
      const v = g.createLinearGradient(x, y, x + dx * w * 0.04, y + dy * h * 0.04); v.addColorStop(0, "rgba(8,5,3,0)"); v.addColorStop(0.5, "rgba(8,5,3,.48)"); v.addColorStop(1, "rgba(8,5,3,.95)"); g.fillStyle = v; g.fillRect(dx > 0 ? x : 0, dy > 0 ? y : 0, dx < 0 ? x : W, dy < 0 ? y : H);
    }
    g.save(); g.translate(W / 2, H / 2); g.scale(W / 2, H / 2); const v = g.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2); for (let k = 0; k <= 8; k++) v.addColorStop(k / 8, `rgba(0,0,0,${(0.17 * (k / 8) ** 3).toFixed(4)})`); g.fillStyle = v; g.fillRect(-1, -1, 2, 2); g.restore();
  }
  function deseneazaPlaca(p, erou = false) {
    const e = placi.get(Math.min(p.v, MAXIM)); if (!p.vazuta) return; const [x, y, z, , , rz] = M.poza(p), [px, py, s] = pePagina(dec, x, y, z + SUS), l = LAT * s * p.mult, ton = clamp((1.045 - p.fel.nuanta[1]) * 0.9, 0, 0.08); let alfa = p.alfa; if (p.rol) alfa *= p.rol === 1 ? 1 - p.front : clamp(p.front * 1.6, 0, 1);
    c.save(); c.translate(px, py); c.rotate(-rz); c.globalAlpha = alfa;
    if (e?.i) c.drawImage(e.i, -l / 2, -l / 2, l, l); else { c.fillStyle = "#cfd3d6"; c.fillRect(-l * 0.41, -l * 0.38, l * 0.82, l * 0.78); c.fillStyle = "#1c2836"; c.font = `700 ${l * [0, 0.5, 0.44, 0.34, 0.27, 0.22, 0.18][String(p.v).length]}px Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(p.v, 0, 0); }
    if (e?.i && !erou) { c.globalAlpha = alfa * (UMBRIT(x, -y) + ton); if (c.globalAlpha > 0.01) c.drawImage(e.negru, -l / 2, -l / 2, l, l); if (p.cald > 0.02 && p.rol) { c.globalCompositeOperation = "lighter"; c.globalAlpha = alfa * Math.min(0.85, p.cald * 0.8); c.drawImage(e.jar, -l / 2, -l / 2, l, l); } }
    c.restore();
  }
  function deseneaza() {
    if (nou) { nou = false; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); deseneazaFond(); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(fondGata, 0, 0); c.scale(dpr, dpr); const toate = [...M.placi.values(), ...M.plecate], erou = M.moment?.p;
    /* umbra unei plăci din aer cade întâi pe lemn, apoi, pe măsură ce placa trece de grosimea celorlalte, peste ele: a doua oară se desenează după plăcile de jos */
    const inalta = (p) => Math.max(0, M.poza(p)[2] - FUND - p.fel.sta), fata = (p) => p === erou || p.sus, sus = (p) => !fata(p) && inalta(p) > 0.004, umbreste = (peste) => {
      if (!umbra) return; c.globalCompositeOperation = "multiply"; const pune = (x, y, z, m, k) => { const [px, py, s] = pePagina(dec, x, y, z), l = m * s; c.globalAlpha = clamp(k, 0, 1); if (c.globalAlpha > 0.01) c.drawImage(umbra, px - l / 2, py - l * 0.457, l, l * 0.914); };
      for (const p of toate) { if (!p.vazuta || p.umbra <= 0) continue; const [x, y] = M.poza(p), h = inalta(p), t = clamp((h - 0.003) / 0.009, 0, 1), k = (p.umbra / (1 + h * 26)) * (peste ? t * (1 - 0.9 * clamp(p.cald * 1.6, 0, 1)) : 1 - t); if (fata(p)) { const [a, b] = subPunct(x, y, M.poza(p)[2]); if (peste) pune(a + 0.022, b - 0.030, FUND, 0.46, 0.5 * p.umbra * (p === erou ? M.moment.k * 1.3 : 1)); } else pune(x + h * 0.55, y - h * 0.4, FUND + 0.011 * t, 0.184 * p.mult * (1 + Math.min(h, 0.3) * 5), k); }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    };
    umbreste(false);
    c.globalCompositeOperation = "lighter";
    for (const q of M.focuri) { const e = q.t / q.T, k = Math.min(1, q.k * 0.45 * (e < 0.25 ? e / 0.25 : (1 - (e - 0.25) / 0.75) ** 1.5)), [px, py, s] = pePagina(dec, q.p.x, q.p.y), r = (0.13 + 0.04 * q.k) * s, g = c.createRadialGradient(px, py, r * 0.2, px, py, r); g.addColorStop(0, `rgba(255,110,30,${k})`); g.addColorStop(0.5, `rgba(200,70,14,${k * 0.4})`); g.addColorStop(1, "rgba(120,30,0,0)"); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(px - r, py - r, 2 * r, 2 * r); }
    c.globalCompositeOperation = "source-over"; for (const p of toate) if (!sus(p) && !fata(p)) deseneazaPlaca(p); umbreste(true); for (const p of toate) if (sus(p)) deseneazaPlaca(p);
    if (M.seara > 0.002 || M.stins > 0.002) {   // aceeași lumină ca în 3D (`lumina` din 2048-smalt.js): seara la primul 2048, o lumină caldă, mai slabă spre margini, la final
      const k = M.seara, f = M.stins, u = [[0.34, 0.80], [0.36, 0.755], [0.42, 0.70]].map(([a, b]) => lerp(1, a, k) * lerp(1, b, f)), g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2);
      for (let i = 0; i <= 6; i++) { const v = (i / 6) ** 2, q = clamp(v / 0.75, 0, 1), m = 1 - 0.46 * f * (1 - k) * q * q * (3 - 2 * q); g.addColorStop(i / 6, `rgb(${u.map((x) => Math.round(255 * x * m)).join()})`); } c.globalCompositeOperation = "multiply"; c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over";
    }
    for (const p of toate) if (fata(p)) deseneazaPlaca(p, true);
    c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (const q of M.scantei) { const l = 0.016, [a, b, s] = pePagina(dec, q.x, q.y, q.z), [d, f] = pePagina(dec, q.x - q.vx * l, q.y - q.vy * l, q.z - q.vz * l), k = 1 - q.t / q.d; c.globalAlpha = Math.min(1, k * 1.6); c.strokeStyle = k > 0.5 ? "#ffd58a" : "#ff8a34"; c.lineWidth = Math.max(0.8, 0.0022 * s * q.g); c.beginPath(); c.moveTo(a, b); c.lineTo(d, f); c.stroke(); }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  return {
    marime(l, h) { W = l; H = h; dpr = Math.min(2, window.devicePixelRatio || 1); incadreaza(); },   // canvasul se schimbă abia la desen: orice atribuire a lățimii îl golește
    gata() {}, pierdut() {}, fixeaza() {}, info: () => ({ treapta: "plan", placa: "canvas 2D", dpr, placi: M.placi.size, vie: !odihna }), cost: () => 0,
    colturi: () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => pePagina(dec, a * INTERIOR, b * INTERIOR, FUND).slice(0, 2)), loc: (i) => pePagina(dec, ...loc(i), FUND + SUS),
    pregateste: (v) => cere(v), aseaza(J) { vazut = true; M.dinStare(J); }, eveniment: (ce, J, m) => M.eveniment(ce, J, m),
    cadru(J, a, dt, { stat }) {
      if (!vazut) { vazut = true; if (J.tabla.some(Boolean)) M.dinStare(J); else M.vitrina(); }
      const viu = stat && !M.nou ? false : M.pas(stat ? 0 : dt); if (!viu && !murdar && odihna) return true; odihna = !viu; murdar = false; deseneaza(); return true;
    },
  };
}
