// ==== GeoRo — varianta plană (v1, 25.12.2026) ====
// Pentru calculatoarele fără placă grafică: aceeași fotografie dedesubt, aceleași locuri și aceeași mișcare, desenate în 2D. Capetele boldurilor sunt fotografiate din scena 3D (capete.webp).
import * as R from "./geo-ro-proiectie.js?v=1";
import { FEL, ETICHETA, mm } from "./geo-ro-miscare.js?v=1";
const G = Math.PI / 180, CEL = 184, PMM = 8.6, RAND = ["intrebare", "raspuns", "verde", "galben", "rosu", "rondela"], AZ = 291 * G, TAN = Math.tan(31 * G), PERIE = '"Iowan Old Style",Charter,Cambria,"Noto Serif",Georgia,serif';

export async function creeazaPlan(canvas, { baza }) {
  const c = canvas.getContext("2d"), img = new Image(); img.src = `${baza}capete.webp?v=1`; await img.decode();
  let q = null, tab = null, clipa = 0, desene = 0;
  /** Milimetri de pe hartă (x, y, înălțimea de la masă) → pixeli. */
  const p2 = (x, y, z) => { const [u, v] = R.proiecteaza(x / 1000, y / 1000, z / 1000); return [(u - q.u0) * q.s, (q.v0 - v) * q.s]; };
  const pePx = () => q.s / R.M / 1000 / R.DIST * 1.0;                                    // pixeli pe milimetru, în mijlocul hărții
  /** Unde cade, pe relieful din jurul locului, umbra unui punct. */
  const umbra = (x, y, z, jos) => { const d = Math.max(0, z - jos) / TAN; return p2(x - Math.sin(AZ) * d, y - Math.cos(AZ) * d, jos); };
  function loculBoldului(p) { const [x, y] = mm(p.loc), z = p.loc.z * 1000, a = p.ap[0] * G, i = p.ap[1] * G, ax = [Math.sin(i) * Math.sin(a), Math.sin(i) * Math.cos(a), Math.cos(i)], la = (l) => [x + ax[0] * (l + p.sus), y + ax[1] * (l + p.sus), z + ax[2] * (l + p.sus)]; return { jos: z, la, loc: [x, y, z], varf: la(0), sant: la(6.3), cap: la(R.LUNG) }; }
  const cel = (n, k) => { const m = (CEL / PMM) * k; c.drawImage(img, RAND.indexOf(n) * CEL, 0, CEL, CEL, -m / 2, -m / 2, m, m); };
  function umbraBold(p, b, k) {
    const [n, , sus] = p.capete.at(-1), f = FEL[n], C = b.la(R.LUNG + sus), h = C[2] - b.jos, e = umbra(C[0] + (f.dx || 0), C[1], C[2], b.jos), v = umbra(...b.varf, b.jos), raza = f.R * k * (n === "rosu" ? 0.72 : 1); c.save(); c.beginPath(); const t = q.tava, r = 0.02 * q.s; c.rect(t.stanga + r, t.sus + r, t.dreapta - t.stanga - 2 * r, t.jos - t.sus - 2 * r); c.clip();
    c.globalAlpha = 0.6 * p.alfa; c.strokeStyle = "#1c1509"; c.lineWidth = 1.2 * k; c.beginPath(); c.moveTo(...v); c.lineTo(v[0] + (e[0] - v[0]) * 0.2, v[1] + (e[1] - v[1]) * 0.2); c.stroke(); c.filter = `blur(${Math.min(5, 0.6 + h * 0.03 * k)}px)`; c.fillStyle = c.strokeStyle = "#1c1509"; c.lineWidth = 1.3 * k; c.beginPath(); c.moveTo(...v); c.lineTo(...e); c.stroke(); c.beginPath(); if (n === "rosu") { c.moveTo(e[0] - 12 * k, e[1] + 3 * k); c.lineTo(e[0] - k, e[1] - 6 * k); c.lineTo(e[0] + 11 * k, e[1] - 0.5 * k); } else c.ellipse(e[0], e[1], raza * 1.75, raza * 0.95, 16 * G, 0, 7); c.fill(); c.restore();
  }
  function bold(p, b, k) {
    const [n0] = p.capete[0], [x, y] = p2(...b.varf), [X, Y] = p2(...b.cap); c.save(); c.translate(...p2(...b.loc)); c.globalAlpha = p.saiba; cel("rondela", k * (n0 === "raspuns" ? 0.72 : 1)); c.restore(); c.save(); c.globalAlpha = p.alfa;
    c.lineCap = "round"; c.strokeStyle = "#7a6540"; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = "#d8c08a"; c.lineWidth = 0.55 * k; c.beginPath(); c.moveTo(x - 0.25 * k, y); c.lineTo(X - 0.25 * k, Y); c.stroke();
    c.restore();
    for (const [n, nr, sus, alfa, intors] of p.capete) {
      c.save(); c.globalAlpha = p.alfa * alfa; c.translate(...p2(...b.la(R.LUNG + sus))); c.scale(Math.cos(intors * G), 1); c.save(); if (n === "rosu") c.translate(7 * k, 0); cel(n, k); c.restore(); if (!nr) { c.restore(); continue; }
      const h = { verde: 10.6, galben: 11.4, rosu: 10 }[n] * k; c.font = `800 ${h}px "Avenir Next Condensed","Arial Narrow",sans-serif`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = n === "galben" ? "#2c1a0c" : "#eee2c8"; c.fillText(nr, n === "rosu" ? 4.9 * k : 0, h * 0.36 - (n === "galben" ? 0.6 * k : 0)); c.restore();
    }
  }
  function fir(f, B, k) {
    const a = B.get(f.de), b = B.get(f.la); if (!a || !b) return; const [x0, y0] = p2(...a.sant), [xb, yb] = p2(...b.sant), d = Math.hypot(xb - x0, yb - y0) || 1, u = f.unda * k * Math.min(1, d / (30 * k)), cx = -(yb - y0) / d, cy = (xb - x0) / d, pct = []; for (let i = 0; i <= 24; i++) { const t = (i / 24) * f.cat, s = Math.sin(Math.PI * t) * u; pct.push([x0 + (xb - x0) * t + cx * s, y0 + (yb - y0) * t + cy * s]); }
    const linie = (dx, dy) => { c.beginPath(); pct.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.stroke(); };
    c.save(); c.lineCap = "butt"; c.globalAlpha = 0.42; c.strokeStyle = "#1c1509"; c.lineWidth = 1.9 * k; c.filter = "blur(.8px)"; linie(1.6 * k, 1.5 * k); c.restore();
    c.strokeStyle = "#8f1f16"; c.lineWidth = 2 * k; linie(0, 0); c.strokeStyle = "#b8281d"; c.lineWidth = 1.5 * k; linie(0, 0); c.save(); c.setLineDash([2.6 * k, 3.2 * k]); c.strokeStyle = "#ecdfc6"; c.lineWidth = 1.7 * k; linie(0, 0); c.restore();
  }
  function eticheta({ tab: t, alfa, sus, rot }, k) {
    const o = t.asezare, a = mm(t.loc), b = mm(t.rasp), f = FEL[t.semn], cap = (m, dx, ap) => R.cap(m, dx, ap[0], ap[1], R.LUNG), e = R.eticheta(a, b, [...cap(a, f.dx || 0, o.ap[0]), f.R], [...cap(b, 0, o.ap[1]), FEL.raspuns.R], ...ETICHETA); t.areEticheta = !!e.length; if (!e.length) return;
    const [x, y] = p2(e[0], e[1], t.loc.z * 1000 + 3), L = ETICHETA[0] * k, I = ETICHETA[1] * k, cx = -e[2], ox = x - cx * (L / 2 - 3 * k), S = [1, 0].map((i) => p2(...loculBoldului({ loc: i ? t.rasp : t.loc, ap: o.ap[i], sus: 0 }).sant)), dx = S[1][0] - S[0][0], dy = S[1][1] - S[0][1], u = Math.min(1, Math.max(0, ((ox - S[0][0]) * dx + (y - S[0][1]) * dy) / (dx * dx + dy * dy))), n = [S[0][0] + dx * u, S[0][1] + dy * u], h = sus * k;
    c.save(); c.globalAlpha = alfa; c.translate(n[0], n[1] - h * 0.4); c.rotate(-rot * G); c.translate(-n[0], -n[1]); c.save(); c.shadowColor = "rgba(24,17,8,.5)"; c.shadowBlur = 5 + h * 0.3; c.shadowOffsetX = 4 + h * 1.6; c.shadowOffsetY = 2 + h * 0.5; c.fillStyle = "#ddd2ba"; c.beginPath(); c.roundRect(x - L / 2, y - I / 2, L, I, 1.6 * k); c.fill(); c.restore();
    c.strokeStyle = "#cfc4ae"; c.lineWidth = 0.7 * k; c.beginPath(); c.moveTo(ox, y); c.lineTo(...n); c.stroke(); c.fillStyle = "#8a6a34"; c.beginPath(); c.arc(ox, y, 1.5 * k, 0, 7); c.fill(); c.fillStyle = "#2a1e12"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${7.4 * k}px ${PERIE}`; c.fillText(t.text, x + cx * 2.4 * k, y + 0.3 * k, L - 8 * k); c.restore();
  }
  const Z = {
    murdar: false, plana: true, get desene() { return desene; }, treapta: "plan",
    aseaza(n) { q = n; Z.deseneaza(); }, arata(n, t) { tab = n; clipa = t; Z.murdar = true; }, cadru() { if (!Z.murdar) return; Z.murdar = false; Z.deseneaza(); },
    deseneaza() {
      if (!q) return; const d = Math.min(2, window.devicePixelRatio || 1), W = Math.max(2, Math.round(q.vis)), H = Math.max(2, Math.round(q.hc)); if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); } canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); if (!tab) return; desene++; const x = tab.la(clipa), k = pePx(), B = new Map(x.bolduri.map((p) => [p.cheie, loculBoldului(p)])), l = x.bolduri.slice().sort((a, b) => b.loc.lat - a.loc.lat);
      for (const p of l) umbraBold(p, B.get(p.cheie), k); if (x.fir) fir(x.fir, B, k); for (const p of l) bold(p, B.get(p.cheie), k); if (x.eticheta && !q.tel && q.s > 600) eticheta(x.eticheta, k);
    },
    async pregateste() {}, cost: () => 1, puneTreapta() { Z.deseneaza(); }, info: () => ({ treapta: "plan", placa: "plan", triunghiuri: 0, desene }), pierdut() {},
  };
  return Z;
}
