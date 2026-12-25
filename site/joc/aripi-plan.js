// Aripi: varianta plană, pentru calculatoarele fără placă grafică, și prima imagine a paginii. Aceleași benzi din Blender, coapte dinainte la ora zorilor, puse una peste alta într-un canvas 2D.
// Regulile, mișcarea și încadrarea sunt cele din scena mare; se joacă la fel, până la capăt, numai că soarele nu se mișcă.
import { P, clamp, vedere, imaginea, drumul } from "./aripi-cadru.js?v=1";
import { LUME, TRECERE } from "./aripi.js?v=1";
import { fisier } from "./aripi-imagini.js?v=1";

/** Scris de proba care coace imaginile: unde stă fiecare lucru în planșa lui. */
const INCEPUT = { x0: -260, x1: 1268, d: 0.85, cer: [0, 0, 820, 305, 0.5, -140], crengi: [0, 309, 1299, 136], pamant: [0, 449, 1299, 500, 262] };
const COPACI = { d: 1.3, l: 192, plop: [506, [151, 183, 228, 289, 372, 484]], salcie: [0, [169, 202, 246, 307, 390, 502]] }, BARZA = { l: 120, h: 108, d: 2, zbor: 13, plan: 13, cade: 14, jos: 15 };
const STRATURI = ["zare", "sat", "lan"], APROAPE = ["poala", "mal"];

async function poza(nume) { const u = URL.createObjectURL(new Blob([await fisier(nume)], { type: "image/webp" })); try { const i = new Image(); i.src = u; await i.decode(); return i; } finally { URL.revokeObjectURL(u); } }
const panza = (l, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(l)); c.height = Math.max(1, Math.round(h)); return c; };
/** Colțurile abia mai închise, ca în curba de film a scenei mari: fără ele, trecerea de la prima imagine la scenă s-ar vedea. */
function colturi(g, L, H) { g.save(); g.scale(L / 2, H / 2); g.translate(1, 1); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1.4142); for (let i = 0; i <= 6; i++) { const q = (i / 6) * 1.4142; r.addColorStop(i / 6, `rgba(20,10,4,${(P.film.colturi * 0.3 * Math.pow(q * q, 1.2)).toFixed(4)})`); } g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }

/** O imagine lată de `l` pusă de la `x`; dacă nu ajunge până la marginea `L` a ferestrei, continuă în oglindă de o parte și de alta. */
function inOglinda(g, L, x, l, deseneaza) { deseneaza(x); for (const y of [x, x + l]) if (y > 0 && y < L) { g.save(); g.translate(2 * y, 0); g.scale(-1, 1); deseneaza(x); g.restore(); } }

/** Prima imagine: cerul, crengile și satul, exact unde le pune scena mare la start. Întoarce funcția care o desenează într-un canvas de L × H. */
export async function creeazaInceput() {
  const im = await poza("inceput.webp"), I = INCEPUT;
  return (c, L, H) => {
    const d = Math.min(2, window.devicePixelRatio || 1), V = vedere(L, H), g = c.getContext("2d"), k = V.k * d; c.width = Math.round(L * d); c.height = Math.round(H * d); g.imageSmoothingQuality = "high"; const pune = ([sx, sy, sl, sh], x, y, l, h) => inOglinda(g, c.width, (x - V.x0) * k, l * k, (u) => g.drawImage(im, sx, sy, sl, sh, u, (y - V.y0) * k, l * k, h * k));
    pune(I.cer, P.cer.x0 + V.x0 + V.w / 2 - 200, I.cer[5], I.cer[2] / I.cer[4], I.cer[3] / I.cer[4]); pune(I.pamant, I.x0, I.pamant[4], I.x1 - I.x0, I.pamant[3] / I.d); pune(I.crengi, I.x0, P.benzi.poala.y[0] + V.poala, I.x1 - I.x0, I.crengi[3] / I.d); colturi(g, c.width, c.height);
  };
}

export async function creeazaPlan(canvas, { redus = () => false, miscare: M }) {
  const F = M.F, benzi = Object.keys(P.benzi), nume = [...benzi, "cer", "copaci", "barza"], brute = Object.fromEntries(await Promise.all(nume.map(async (n) => [n, await poza(`plan-${n}.webp`)])));
  /** Planșele stau desfăcute în canvasuri: un <img> mare poate fi desfăcut din nou chiar în mijlocul partidei. */
  const desfa = (im) => { const c = panza(im.naturalWidth, im.naturalHeight); c.getContext("2d").drawImage(im, 0, 0); return c; }, copaci = desfa(brute.copaci), pasare = desfa(brute.barza);
  const g = canvas.getContext("2d", { alpha: false }), im = {}, gata = {}; let L = 2, H = 2, D = 1, V = vedere(4, 3), k = 1, murdar = true, ultima = "", asezat = "";

  const umbra = panza(64, 64); { const u = umbra.getContext("2d"), r = u.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(36,24,14,.62)"); r.addColorStop(0.5, "rgba(36,24,14,.36)"); r.addColorStop(1, "rgba(36,24,14,0)"); u.fillStyle = r; u.fillRect(0, 0, 64, 64); }
  /** Benzile se aduc o singură dată la mărimea ferestrei; în joc se copiază pixel la pixel, iar asta o duce și un procesor singur. */
  function aseaza() {
    D = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.2e6 / (L * H))); V = vedere(L, H); M.vedere(V); k = V.k * D; const cheie = `${L}×${H}×${D}`; if (cheie === asezat) return; asezat = cheie; canvas.width = Math.round(L * D); canvas.height = Math.round(H * D);
    for (const n of benzi) { const b = P.benzi[n], y0 = Math.max(b.y[0], V.y0), c = panza(b.perioada * k, (b.y[1] - b.y[0]) * k), q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(brute[n], 0, 0, c.width, c.height); gata[n] = { c, y: Math.round((b.y[0] + (n === "poala" ? V.poala : 0) - V.y0) * k), y0 }; }
    const c = panza(canvas.width, canvas.height), q = c.getContext("2d"), l = P.cer.x1 - P.cer.x0, h = (brute.cer.naturalHeight / brute.cer.naturalWidth) * l; q.imageSmoothingQuality = "high"; inOglinda(q, c.width, (P.cer.x0 + V.w / 2 - 200) * k, l * k, (u) => q.drawImage(brute.cer, u, (-140 - V.y0) * k, l * k, h * k)); gata.cer = c;
  }
  const X = (x) => (x - V.x0) * k, Y = (y) => (y - V.y0) * k;
  function banda(n, mers) { const b = P.benzi[n], { c, y } = gata[n], per = c.width; let x = -Math.round((((V.x0 + (mers + b.deplasare) * b.viteza) * k) % per + per) % per); if (y > canvas.height || y + c.height < 0) return; for (; x < canvas.width; x += per) g.drawImage(c, x, y); }
  function copac(fel, x, y, h, i, al) {
    imaginea(im, fel, h, i); const [sy, inalt] = COPACI[fel], sh = inalt[im.n >> 1], j = P.obstacole.jumatate, x0 = X(x - j), l = 2 * j * k, y0 = Y(y + im.y0), hh = (im.y1 - im.y0) * k; g.globalAlpha = al;
    if (im.og) { g.save(); g.translate(x0 + l, 0); g.scale(-1, 1); g.drawImage(copaci, im.n * COPACI.l, sy, COPACI.l, sh, 0, y0, l, hh); g.restore(); } else g.drawImage(copaci, im.n * COPACI.l, sy, COPACI.l, sh, x0, y0, l, hh); g.globalAlpha = 1;
  }
  function pana(q, i) { g.save(); g.translate(X(q.x), Y(q.y)); g.rotate(q.rz); g.scale(k, k * (0.35 + 0.65 * Math.abs(Math.cos(q.rx)))); g.fillStyle = i % 3 === 1 ? "#2b2623" : "#f4efe6"; g.beginPath(); g.ellipse(0, 0, 6.2, 1.5, 0, 0, 6.2832); g.fill(); g.restore(); }
  function deseneaza() {
    g.drawImage(gata.cer, 0, 0); for (const n of STRATURI) banda(n, F.fund);
    for (let j = 0; j < F.n; j++) { const s = F.stalpi[j]; if (s.x > V.x0 + V.w + 60 || s.x < V.x0 - 110) continue; copac("salcie", s.x + 30, s.v, s.v, s.i, s.al); copac("plop", s.x + 30, s.v + TRECERE, LUME.h - TRECERE - s.v, s.i, s.al); }
    for (const n of APROAPE) banda(n, F.mers);
    const h = clamp((584 - F.y) / 560, 0, 1), lu = 46 + 30 * h; g.globalAlpha = 0.9 - 0.55 * h; g.drawImage(umbra, X(F.x + 16 * h - lu), Y(drumul(V) - lu * 0.2), 2 * lu * k, lu * 0.4 * k); g.globalAlpha = 1;
    if (F.cuPene) F.pene.forEach((q, i) => { if (!q.jos) pana(q, i); });
    const f = F.faza, n = f === -2 ? BARZA.jos : f === -1 ? BARZA.cade : f < 1 ? Math.min(BARZA.zbor - 1, Math.floor(f * BARZA.zbor)) : BARZA.plan, sl = BARZA.l * BARZA.d, sh = BARZA.h * BARZA.d, l = BARZA.l * V.pas * k, hh = BARZA.h * V.pas * k; g.save(); g.translate(X(F.x), Y(F.y)); g.rotate(F.unghi); g.drawImage(pasare, (n % 4) * sl, (n >> 2) * sh, sl, sh, -l / 2, -hh / 2, l, hh); g.restore();
    if (F.cuPene) F.pene.forEach((q, i) => { if (q.jos) pana(q, i); }); banda("iarba", F.mers);
  }
  return {
    F, V: () => V, plan: true, marime(l, h) { L = Math.max(2, l); H = Math.max(2, h); murdar = true; V = vedere(L, H); M.vedere(V); }, async gata() { return true; },
    cadru(J, dt) { const cheie = `${J.stare}|${J.pasi}|${F.mers}|${F.y}|${F.x}`; if (dt === 0 && !murdar && cheie === ultima) return true; aseaza(); deseneaza(); murdar = false; ultima = cheie; return true; },
    pierdut() {}, murdar() { murdar = true; }, info: () => ({ plan: true, treapta: "plan", placa: "canvas 2D", dpr: D, latime: canvas.width, inaltime: canvas.height }), fixeaza() { murdar = true; }, cost() { const t = performance.now(); for (let i = 0; i < 5; i++) deseneaza(); g.getImageData(0, 0, 1, 1); return (performance.now() - t) / 5; }, elibereaza() {},
  };
}
