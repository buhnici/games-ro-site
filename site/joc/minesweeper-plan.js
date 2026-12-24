// ==== Minesweeper — varianta fără WebGL (v1, 24.12.2026) ====
// Aceleași imagini ca în scenă, puse una peste alta pe canvas 2D. Tabla se ține într-un canvas al ei, în care se redesenează numai căsuțele schimbate;
// un cadru înseamnă zidul, tabla și ce se mișcă deasupra. Se joacă până la capăt la toate cele trei mărimi, cu aceleași plimbări și măriri.
import { CAMERA, FELINAR_JOS, FLACARI, FUNDAL, INTUNERIC, RAMA, STINS, TABLE, areFelinarJos, centru, clamp, crapaturi, gramada, imagine, insista, jumatate, laFund, locCifra, margini, mascaFelinarului, numeDecor, pixel, plinRect, punct, rezerva, rotire, vede } from "./minesweeper-cadru.js?v=1";
import { CRAPA, GREU, VIATA, adancul, raman } from "./minesweeper-miscare.js?v=1";

const panza = (w, h = w) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext("2d"); return { c, x }; };
export async function creeazaPlan(canvas, M, { mobil = false } = {}) {
  const ecranul = canvas.getContext("2d", { alpha: false }); let x = ecranul; if (!x) throw new Error("fără canvas 2D"); canvas.style.opacity = "0";
  const im = new Map(), DPR = Math.min(window.devicePixelRatio || 1, 1.5); let V = null, murdar = true, T = null, vazut = false, ultima = 0, gataCuTot = false;
  /** O imagine: dacă nu vine, `gata` aruncă, iar ea se cere mai departe singură, tot mai rar, până ajunge. */
  const cere = (n) => { let e = im.get(n); if (e) return e; e = { i: null }; im.set(n, e); const ajunsa = (i) => { e.i = i; murdar = true; M.schimbat = true; if (n === "lumina") lumini = null; if (T) T.vechi = null; return i; }; e.gata = imagine(n).then(ajunsa); e.gata.catch(() => insista(n, () => gataCuTot).then((i) => i && ajunsa(i))); return e; };
  /** Imaginile mici: cât lipsește una, în locul ei se desenează ceva simplu, din cod. */
  const inLoc = new Map(), mica = (n) => { const e = im.get(n); if (e?.i) return e.i; if (!e?.lipsa) return null; if (!inLoc.has(n)) inLoc.set(n, rezerva(n)); return inLoc.get(n); };
  const setul = (v) => { const t = TABLE[v.marime]; return [numeDecor(v, mobil), v.scund && "decor30_scund", t.nisa, `plin${t.p}`, `izolat${t.p}`, "umbra", "lumina", "cifre", `felinar${t.felinar}`, `felinar${t.felinar}_raport`].filter(Boolean); }, ia = (n) => im.get(n)?.i;

  /* ─── Tabla: un canvas cât nișa, la mărimea ei din fotografii ─── */
  let lumini = null, rapoarte = new Map();
  function lumina(px, pz) { if (!lumini) { const i = ia("lumina"), p = panza(i.width, i.height); p.x.drawImage(i, 0, 0); const d = p.x.getImageData(0, 0, i.width, i.height).data; lumini = { d, w: i.width, h: i.height, e0: 0 }; lumini.la = (a, b) => { const c = clamp(Math.floor(((clamp(a, -0.495, 0.495) + 0.6) / 1.2) * lumini.w), 0, lumini.w - 1), r = clamp(Math.floor(((0.6 - clamp(b, -0.495, 0.495)) / 1.2) * lumini.h), 0, lumini.h - 1); return (lumini.d[(r * lumini.w + c) * 4 + 1] / 255) ** 2; }; lumini.e0 = lumini.la(0, 0); } return Math.pow(lumini.la(px, pz) / lumini.e0, 0.4); }
  /** Ce face felinarul cu blocul: raportul se desparte în partea care întunecă și cea care luminează. */
  function raport(f) { let r = rapoarte.get(f); if (r) return r; const i = ia(`felinar${f}_raport`), w = i.width, h = i.height, p = panza(w, h); p.x.drawImage(i, 0, 0); const s = p.x.getImageData(0, 0, w, h), a = panza(w, h), b = panza(w, h), A = a.x.createImageData(w, h), B = b.x.createImageData(w, h), t = w / 4; for (let k = 0; k < w * h; k++) { const u = (k % w) % t, v = ((k / w) | 0) % t, e = clamp(Math.min(u, t - 1 - u, v, t - 1 - v) / (t * 0.07), 0, 1); for (let c = 0; c < 3; c++) { const q = 1 + ((s.data[k * 4 + c] / 255) * 1.6 - 1) * e; A.data[k * 4 + c] = 255 * Math.min(1, q); B.data[k * 4 + c] = 255 * clamp((q - 1) * 0.72, 0, 1); } A.data[k * 4 + 3] = B.data[k * 4 + 3] = 255; } a.x.putImageData(A, 0, 0); b.x.putImageData(B, 0, 0); r = { a: a.c, b: b.c, t }; rapoarte.set(f, r); return r; }
  function tabla() {
    const t = TABLE[M.marime], [bx, bz] = jumatate(M.marime), mx = bx + RAMA, mz = bz + RAMA, k = Math.min(t.px, Math.max(40, t.lat * V.s * DPR * 1.02)) / t.lat;
    if (!T || T.marime !== M.marime || Math.abs(T.k - k) > 1) { T = { marime: M.marime, k, mx, mz, ...panza(2 * mx * k, 2 * mz * k), umbre: panza(2 * mx * 260, 2 * mz * 260), cel: panza(t.lat * k * 1.6), vechi: null }; const d = (i) => { const [a, b] = centru(M.marime, i); return Math.hypot(a - CAMERA[0], b - CAMERA[1]); }; T.ordine = Array.from({ length: M.n }, (_, i) => i).sort((a, b) => d(b) - d(a)); }
    return T;
  }
  const pe = (px, pz) => [(px + T.mx) * T.k, (T.mz - pz) * T.k];
  /** Bucata de tablă [x0, z0, x1, z1] din nou, de la fund până la fața blocurilor. */
  function refa(d) {
    const t = TABLE[M.marime], { lat, col, ran } = t, k = T.k, g = T.x, J = M.J, [ax, ay] = pe(d[0], d[3]), [cx, cy] = pe(d[2], d[1]), are = (c, r) => (c < 0 || r < 0 || c >= col || r >= ran ? 0 : M.bloc[r * col + c]), atins = (px, pz, m) => px + m > d[0] && px - m < d[2] && pz + m > d[1] && pz - m < d[3];
    g.save(); g.beginPath(); g.rect(Math.floor(ax), Math.floor(ay), Math.ceil(cx) - Math.floor(ax), Math.ceil(cy) - Math.floor(ay)); g.clip(); g.imageSmoothingQuality = "high";
    const foto = (n, F) => { const i = ia(n); if (!i) return; const q = i.width / (F[2] - F[0]); g.drawImage(i, (-T.mx - F[0]) * q, (F[3] - T.mz) * q, 2 * T.mx * q, 2 * T.mz * q, 0, 0, T.c.width, T.c.height); }; foto(numeDecor(V, mobil), FUNDAL[V.fundal]); if (t.nisa) foto(t.nisa, FUNDAL.nisa16);
    const cifre = (alfa) => { for (let i = 0; i < M.n; i++) { if (M.bloc[i]) continue; const [px, pz] = centru(M.marime, i); if (!atins(px, pz, lat)) continue; const [fx, fz, kf] = laFund(M.marime, px, pz), c = i % col, r = (i / col) | 0, [sx, sy] = pe(fx, fz); let foaie, u, l = lat * kf * k, un = 0;
      if (J.punga[i]) { foaie = J.gata === "pierdut" && i !== M.lovita && mica("pungi"); if (!foaie) continue; const q = foaie.width / 4; u = [((c * 3 + r) % 4) * q, 0, q, q]; l *= 1.25; } else if (J.cifra[i] > 0) { foaie = ia("cifre"); const [a, b] = locCifra(J.cifra[i], M.variante[i]); u = [a * 160, b * 160, 160, 160]; un = -rotire(c, r) * 0.6; } else continue;
      const p = T.cel, w = p.c.width, e = lumina(fx, fz) * 0.2 + 0.8; p.x.globalCompositeOperation = "source-over"; p.x.clearRect(0, 0, w, w); p.x.drawImage(foaie, ...u, 0, 0, w, w); if (e < 0.995) { p.x.globalCompositeOperation = "source-atop"; p.x.fillStyle = `rgba(0,0,0,${1 - e})`; p.x.fillRect(0, 0, w, w); } g.save(); g.globalAlpha = alfa; g.translate(sx, sy); g.rotate(un); g.drawImage(p.c, -l / 2, -l / 2, l, l); g.restore(); } };
    cifre(1); const [fx0, fz0, kf] = laFund(M.marime, -T.mx, T.mz), [ux, uy] = pe(fx0, fz0); g.globalCompositeOperation = "multiply"; g.drawImage(T.umbre.c, ux, uy, 2 * T.mx * kf * k, 2 * T.mz * kf * k); g.globalCompositeOperation = "source-over"; cifre(0.88); g.globalCompositeOperation = "lighter"; cifre(0.07); g.globalCompositeOperation = "source-over";   // cifra rămâne luminoasă și în umbra unui bloc
    if (M.lovita >= 0 && !M.bloc[M.lovita] && mica("lovita")) {   // groapa se vede întreagă de la început; funinginea din jurul ei se întinde
      const [a, b] = laFund(M.marime, ...centru(M.marime, M.lovita)), [sx, sy] = pe(a, b), l = 3 * lat * kf * k, p = panza(l), w = p.c.width, raza = (0.135 + 0.265 * M.funingine) * w, m = p.x.createRadialGradient(w / 2, w / 2, raza * 0.82, w / 2, w / 2, raza); m.addColorStop(0, "#000"); m.addColorStop(1, "rgba(0,0,0,0)"); p.x.drawImage(mica("lovita"), 0, 0, w, w); p.x.globalCompositeOperation = "destination-in"; p.x.fillStyle = m; p.x.fillRect(0, 0, w, w); g.drawImage(p.c, sx - l / 2, sy - l / 2, l, l);
    }
    const iz = ia(`izolat${t.p}`), pl = ia(`plin${t.p}`), R = plinRect(M.marime), Q = iz.width / col, l = lat * 1.5 * k; for (const i of T.ordine) { if (!M.bloc[i]) continue; const [px, pz] = centru(M.marime, i); if (!atins(px, pz, lat)) continue; const [sx, sy] = pe(px, pz); g.drawImage(iz, (i % col) * Q, ((i / col) | 0) * Q, Q, Q, sx - l / 2, sy - l / 2, l, l); }
    const q = pl.width / (R[2] - R[0]), lk = lat * k, ls = lat * q; for (const i of T.ordine) {
      if (!M.bloc[i]) continue; const [px, pz] = centru(M.marime, i); if (!atins(px, pz, lat)) continue; const [sx, sy] = pe(px, pz), c = i % col, r = (i / col) | 0, S = [(px - R[0]) * q - ls / 2, (R[3] - pz) * q - ls / 2, ls, ls], v = [are(c, r - 1), are(c, r + 1), are(c - 1, r), are(c + 1, r), are(c - 1, r - 1), are(c + 1, r - 1), are(c - 1, r + 1), are(c + 1, r + 1)];
      if (v.every(Boolean)) { g.drawImage(pl, ...S, sx - lk / 2, sy - lk / 2, lk, lk); continue; }
      const p = T.cel, w = Math.ceil(lk), y = p.x; y.globalCompositeOperation = "source-over"; y.clearRect(0, 0, p.c.width, p.c.width); y.drawImage(pl, ...S, 0, 0, w, w); y.globalCompositeOperation = "destination-out"; const a = 0.055 * w, b = 0.15 * w, stinge = (gr) => { gr.addColorStop(0, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)"); y.fillStyle = gr; y.fillRect(0, 0, w, w); };
      if (!v[0]) stinge(y.createLinearGradient(0, a, 0, b)); if (!v[1]) stinge(y.createLinearGradient(0, w - a, 0, w - b)); if (!v[2]) stinge(y.createLinearGradient(a, 0, b, 0)); if (!v[3]) stinge(y.createLinearGradient(w - a, 0, w - b, 0)); [[4, 0, 0], [5, w, 0], [6, 0, w], [7, w, w]].forEach(([n, X, Y]) => { if (!v[n]) stinge(y.createRadialGradient(X, Y, a, X, Y, b)); }); g.drawImage(p.c, 0, 0, w, w, sx - lk / 2, sy - lk / 2, lk, lk);
    }
    if (M.lovita >= 0 && M.funingine > 0) { const [px, pz] = centru(M.marime, M.lovita), [sx, sy] = pe(px, pz + lat * 0.18), f = g.createRadialGradient(sx, sy, lat * 0.4 * k, sx, sy, lat * 1.35 * k); f.addColorStop(0, `rgba(14,12,10,${0.8 * M.funingine})`); f.addColorStop(0.42, `rgba(14,12,10,${0.42 * M.funingine})`); f.addColorStop(1, "rgba(14,12,10,0)"); g.save(); g.beginPath(); for (let i = 0; i < M.n; i++) if (M.bloc[i]) { const [a, b] = centru(M.marime, i), [u, w] = pe(a, b); if (atins(a, b, lat)) g.rect(u - lk / 2, w - lk / 2, lk, lk); } g.clip(); g.fillStyle = f; g.fillRect(sx - lat * 2 * k, sy - lat * 2 * k, lat * 4 * k, lat * 4 * k); g.restore(); }
    g.restore();
  }
  function umbre() { const { lat } = TABLE[M.marime], u = T.umbre, i = ia("umbra"), q = i.width / 3, k = 260; u.x.globalCompositeOperation = "source-over"; u.x.fillStyle = "#fff"; u.x.fillRect(0, 0, u.c.width, u.c.height); u.x.globalCompositeOperation = "darken"; for (let n = 0; n < M.n; n++) { if (!M.bloc[n]) continue; const [px, pz] = centru(M.marime, n), a = clamp(Math.floor(px / 0.36 + 1.5), 0, 2), b = clamp(Math.floor(-pz / 0.36 + 1.5), 0, 2), l = 3 * lat * k; u.x.drawImage(i, a * q, b * q, q, q, (px + T.mx) * k - l / 2, (T.mz - pz) * k - l / 2, l, l); }
    // pe pragul nișei umbra slăbește spre margine, nu se taie drept
    const L = u.c.width, H = u.c.height, m = RAMA * 1.5 * k; u.x.globalCompositeOperation = "source-over"; for (const [x0, y0, x1, y1, ...d] of [[0, 0, m, 0, 0, 0, m, H], [L, 0, L - m, 0, L - m, 0, m, H], [0, 0, 0, m, 0, 0, L, m], [0, H, 0, H - m, 0, H - m, L, m]]) { const f = u.x.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, "#fff"); f.addColorStop(1, "rgba(255,255,255,0)"); u.x.fillStyle = f; u.x.fillRect(...d); } }
  /** Ce s-a schimbat de la ultimul desen: se redesenează numai căsuțele acelea și vecinii lor, sau tabla toată, dacă sunt multe. */
  function aduce() {
    tabla(); const { lat } = TABLE[M.marime], cheie = `${M.J.gata}${M.lovita}${Math.round(M.funingine * 8)}`, acum = Array.from(M.bloc, (b, i) => (b ? 1 : 2) + (M.J.cifra[i] + 2) * 4), v = T.vechi; if (v && v.cheie === cheie && !M.schimbat) return; const dif = []; if (v && v.cheie === cheie) for (let i = 0; i < M.n; i++) if (acum[i] !== v.acum[i] && (acum[i] & 3) !== (v.acum[i] & 3)) dif.push(i); if (v && v.cheie === cheie && !dif.length) return;
    umbre(); if (!v || v.cheie !== cheie || dif.length > 24) refa([-T.mx, -T.mz, T.mx, T.mz]); else for (const i of dif) { const [px, pz] = centru(M.marime, i), m = lat * 1.55; refa([px - m, pz - m, px + m, pz + m]); } T.vechi = { cheie, acum };
  }

  /* ─── Lumina de la câștig ─── */
  let sareaVie = null, aura = null;
  const zar = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, t01 = (v, a, b) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  /** Zgomot neted, între 0 și 1. */
  const zg = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = t01(a - i, 0, 1), v = t01(b - j, 0, 1); return (zar(i, j) * (1 - u) + zar(i + 1, j) * u) * (1 - v) + (zar(i, j + 1) * (1 - u) + zar(i + 1, j + 1) * u) * v; };
  /** Patru blocuri luminate din spate: mai tare la muchii și în părțile subțiri, mai slab pe vine. Se adună peste blocuri. */
  function placi() {
    if (sareaVie) return sareaVie; const n = 48;
    sareaVie = [0, 1, 2, 3].map((s) => { const p = panza(n), d = p.x.createImageData(n, n); for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = a / (n - 1), v = b / (n - 1), e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2, mu = t01(e, 0.5, 1), f = (q) => zg(u * q + s * 13.7, v * q + s * 5.1) * 0.65 + zg(u * q * 2.3 + 7, v * q * 2.3 + s) * 0.35, T = (0.24 + 0.95 * mu * mu + 0.66 * t01(f(3), 0.45, 0.7)) * (0.62 + 0.38 * t01(Math.abs(f(4.6) - 0.5), 0, 0.12)), o = (b * n + a) * 4; d.data[o] = 118 * Math.min(1, T); d.data[o + 1] = 62 * Math.min(1, T); d.data[o + 2] = 16 * Math.min(1, T); d.data[o + 3] = 255; } p.x.putImageData(d, 0, 0); return p.c; }); return sareaVie;
  }
  /** Cât se luminează piatra din jurul nișei și fundul ei în jurul blocurilor rămase, pe toată fotografia. */
  function piatra() {
    const F = FUNDAL[V.fundal], cheie = `${M.marime}${V.fundal}${M.fel.size}`; if (aura?.cheie === cheie) return aura; const w = 220, h = Math.round((w * (F[3] - F[1])) / (F[2] - F[0])), p = panza(w, h), d = p.x.createImageData(w, h), { lat } = TABLE[M.marime], pete = [...M.fel.keys()].map((i) => centru(M.marime, i)), tare = M.marime === "hard" ? 0.3 : 0.4;
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const px = F[0] + ((a + 0.5) / w) * (F[2] - F[0]), pz = F[3] - ((b + 0.5) / h) * (F[3] - F[1]), e = Math.hypot(Math.max(Math.abs(px) - T.mx, 0), Math.max(Math.abs(pz) - T.mz, 0)); let k = e > 0 ? Math.exp(-e * 8.5) * 0.52 : 0.05; if (!e) for (const [x0, z0] of pete) { const q = ((px - x0) ** 2 + (pz - z0) ** 2) / (lat * 2.1) ** 2; if (q < 1) k = 1 - (1 - k) * (1 - tare * (1 - q) ** 2); } const o = (b * w + a) * 4; d.data[o] = 255 * Math.min(0.62, k); d.data[o + 1] = 145 * Math.min(0.62, k); d.data[o + 2] = 46 * Math.min(0.62, k); d.data[o + 3] = 255; }
    p.x.putImageData(d, 0, 0); aura = { cheie, c: p.c }; return aura;
  }

  /* ─── Ce se mișcă deasupra ─── */
  const cioburi = [], forme = [[3, 6], [11, 5], [23, 6], [31, 4]].map(([s, n]) => crapaturi(s, n)); let fulgi = [], limba = null;
  /** O umbră moale, turtită după nevoie. */
  const umbrita = (q, w, a, b, k) => { if (k <= 0.01) return; x.save(); x.translate(q, w); x.scale(1, b / a); const g = x.createRadialGradient(0, 0, 0, 0, 0, a); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(0.55, `rgba(0,0,0,${k * 0.6})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(-a, -a, 2 * a, 2 * a); x.restore(); };
  const lumineaza = (q, w, a, b, cul, k) => { if (k <= 0.01) return; x.save(); x.globalCompositeOperation = "lighter"; x.translate(q, w); x.scale(1, b / a); const g = x.createRadialGradient(0, 0, 0, 0, 0, a); g.addColorStop(0, `rgba(${cul},${k})`); g.addColorStop(0.5, `rgba(${cul},${k * 0.45})`); g.addColorStop(1, `rgba(${cul},0)`); x.fillStyle = g; x.fillRect(-a, -a, 2 * a, 2 * a); x.restore(); };
  /* praful: rotocoale moi, neregulate, luminate dinspre felinar, desenate o dată și apoi puse cu transparență; `cald` = în lumina lui */
  const rotocoale = new Map(), LUMINAT = [252, 233, 206], UMBRIT = [189, 186, 182];
  function rotocol(v, dreapta, cald) {
    const cheie = `${v}${dreapta}${cald}`; let r = rotocoale.get(cheie); if (r) return r; const n = 64, p = panza(n), d = p.x.createImageData(n, n), C = cald ? LUMINAT : UMBRIT, lx = dreapta ? 0.66 : -0.66;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const X = ((a + 0.5) / n) * 2 - 1, Y = 1 - ((b + 0.5) / n) * 2, k = Math.max(0, 1 - X * X - Y * Y), z = zg(X * 1.7 + v * 9.1 + 5, Y * 1.7 + v * 4.3 + 5) * 0.62 + zg(X * 3.9 + v * 3.1 + 20, Y * 3.9 + v * 7.7 + 20) * 0.38, l = t01(X * lx - Y * 0.75 + (z - 0.5) * 0.9, -0.7, 0.6), o = (b * n + a) * 4; for (let c = 0; c < 3; c++) d.data[o + c] = C[c] * (0.55 - 0.02 * c + (0.48 + 0.02 * c) * l); d.data[o + 3] = 255 * k * Math.sqrt(k) * t01(z + k * 0.35, 0.06, 0.66); }
    p.x.putImageData(d, 0, 0); rotocoale.set(cheie, p.c); return p.c;
  }
  /** Ce cade se desenează deoparte și se decupează cu silueta felinarului mare, care stă în fața grămezii; apoi se pune peste scenă. Dacă felinarul nu se vede, se desenează direct. */
  let strat = null;
  function peStrat(v, f) {
    const R = FELINAR_JOS.r, [a, b] = pixel(v, R[0], R[3]); if (b >= v.H || a >= v.L || !areFelinarJos(V.fundal)) { f(); return; } const w = Math.ceil(v.L * DPR), h = Math.ceil(v.H * DPR); if (!strat || strat.c.width < w || strat.c.height < h) strat = panza(Math.max(w, strat?.c.width || 0), Math.max(h, strat?.c.height || 0));
    const y = strat.x; y.setTransform(DPR, 0, 0, DPR, 0, 0); y.globalCompositeOperation = "source-over"; y.globalAlpha = 1; y.imageSmoothingQuality = "high"; y.clearRect(0, 0, v.L + 1, v.H + 1); x = y; try { f(); } finally { x = ecranul; }
    y.globalCompositeOperation = "destination-out"; y.globalAlpha = 1; y.drawImage(mascaFelinarului(), a, b, (R[2] - R[0]) * v.s, (R[3] - R[1]) * v.s); x.drawImage(strat.c, 0, 0, w, h, 0, 0, w / DPR, h / DPR);
  }
  /** Flacăra, cu baza stinsă: iese din groapă, nu stă pe marginea ei. */
  const flacara = () => { const f = mica("flacara"); if (!f) return null; if (limba?.f === f) return limba.c; const p = panza(f.width, f.height), g = p.x.createLinearGradient(0, f.height, 0, f.height * 0.8); p.x.drawImage(f, 0, 0); g.addColorStop(0.1, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); p.x.fillStyle = g; p.x.fillRect(0, f.height * 0.8, f.width, f.height * 0.2); limba = { f, c: p.c }; return p.c; };
  /** Dincolo de marginea fotografiei zidul se pierde în întuneric. */
  function marginile(v) {
    const F = FUNDAL[V.fundal], m = margini(V), [a, b] = pixel(v, F[0], F[3]), [c, d] = pixel(v, F[2], F[1]), f = STINS * v.s, pune = (k, x0, y0, x1, y1, ...r) => { if (k <= 0) return; const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, INTUNERIC); g.addColorStop(1, `${INTUNERIC}00`); x.fillStyle = g; x.fillRect(...r); };
    pune(m[0], a, 0, a + f, 0, a - 1, 0, f + 1, v.H); pune(m[2], c, 0, c - f, 0, c - f, 0, f + 1, v.H); pune(m[3], 0, b, 0, b + f, 0, b - 1, v.L, f + 1); pune(m[1], 0, d, 0, d - f, 0, d - f, v.L, f + 1);
  }
  /** Aceeași cădere ca în scenă: bucata se dă peste cap; cele care rămân cad culcate, undeva pe panta grămezii, sar o dată scurt și se fac praf; restul se face praf la marginea de sus a pietrișului. */
  function bucatile(v, P, l, lat, t) {
    if (!cioburi.length) return; const pl = ia(`plin${t.p}`), R = plinRect(M.marime), q = pl.width / (R[2] - R[0]), toate = [];
    for (const c of cioburi) {
      const age = M.t - c.t0; if (age < 0) continue; const [cx, cz] = centru(M.marime, c.i), X = (cx - lat / 2 - R[0]) * q, Y = (R[3] - cz - lat / 2) * q; if (c.f < 0) { if (age < CRAPA) { const [sx, sy] = P(cx, cz); x.drawImage(pl, X, Y, lat * q, lat * q, sx - l / 2, sy - l / 2, l, l); } continue; }
      forme[c.f].forEach((g, n) => {
        const r = (z) => { const u = Math.sin(c.s * 12.9 + n * 78.2 + z * 37.7) * 43758.5; return u - Math.floor(u); }, sta = r(8) < c.raman, tt = Math.max(0, age - CRAPA - (c.gaz ? 0 : r(6) * 0.05)), vx = g.c[0] * 1.15 + (r(1) - 0.5) * (c.gaz ? 2.2 : 0.55), vz = g.c[1] * 0.55 + r(2) * 0.42 + (c.gaz ? 0.35 + r(7) * 0.8 : 0), z0 = cz + g.c[1] * lat;
        const xj = cx + g.c[0] * lat + vx * 0.5, yj = adancul(xj, r(3)), zf = sta ? gramada(M.marime, xj, yj) + 0.1 * lat : gramada(M.marime, xj, 0) + 0.095 * (1 - r(3)), tb = Math.max(0.05, (vz + Math.sqrt(vz * vz + 2 * GREU * Math.max(0, z0 - zf))) / GREU), a = Math.min(tt, tb), u = Math.max(0, tt - tb), vb = Math.min(0.62, 0.17 * (GREU * tb - vz)), y = sta ? 0.018 + ((yj - 0.018) * a) / tb : 0.018 + a * (0.14 + 0.26 * r(5));
        const k = sta ? 1 - t01(age, VIATA - 0.42, VIATA - 0.05) : 1 - t01(tt - tb, -0.02, 0.06); if (k > 0) toate.push({ g, r, tt, y, k, X, Y, zf, f: Math.min(1, tt / tb), jos: sta ? t01(tt - tb, -0.09, 0) : 0, px: cx + g.c[0] * lat + vx * a, pz: u > 0 ? zf + Math.max(0, vb * u - 0.5 * GREU * u * u) : z0 + vz * a - 0.5 * GREU * a * a });
      });
    }
    toate.sort((a, b) => a.y - b.y);
    for (const b of toate) { if (b.tt <= 0) continue; const j = b.jos, [ax, az] = P(b.px + 0.36 * b.y, b.pz - 0.42 * b.y), [bx, bz] = P(...vede(b.px, b.zf, b.y)); umbrita(ax + (bx + clamp((b.px - FELINAR_JOS.x) * 2.5, -1, 1) * 0.06 * l - ax) * j, az + (bz + 0.1 * l - az) * j, l * 0.27 * (1 + b.y * 3 * (1 - j)), l * 0.27 * (1 + b.y * 3 * (1 - j)) * (1 - 0.45 * j), (0.5 / (1 + b.y * 10 * (1 - j))) * b.k); }
    for (const b of toate) { const [sx, sy] = P(...vede(b.px, b.pz, b.y)), g = b.g, intors = b.r(4) < 0.62 ? 1.02 : 2.12, m = 1 + b.y * 0.37; x.save(); x.globalAlpha = b.k; x.translate(sx, sy); x.rotate((b.r(5) - 0.5) * 2.6 * b.f); x.scale(m, m * Math.max(0.16, Math.abs(Math.cos(intors * b.f)))); x.beginPath(); g.g.forEach((o, k) => x[k ? "lineTo" : "moveTo"]((o[0] - g.c[0]) * l * 0.96, -(o[1] - g.c[1]) * l * 0.96)); x.closePath(); x.clip(); x.drawImage(pl, b.X, b.Y, lat * q, lat * q, (-0.5 - g.c[0]) * l, (-0.5 + g.c[1]) * l, l, l); x.restore(); }
  }
  /** Praful de lângă bloc și cel ridicat jos, pe grămadă. */
  function praful(P) {
    const lampe = FLACARI[V.fundal]; for (const f of fulgi) { const e = M.t - f.t0, u = e / f.viata; if (u < 0 || u > 1) continue; const o = 1 - Math.exp(-3 * e), px = f.x + f.vx * o, pz = f.z + f.vz * o - f.greu * e * e, r = (f.m * (0.5 + 1.1 * o)) / 2, [q, w] = P(px, pz), [lx, lz] = lampe[lampe.length - 1], cald = f.jos ? Math.hypot(px - lx, pz - lz) < 0.42 : true, R = r * (P(1, 0)[0] - P(0, 0)[0]); x.globalAlpha = f.k * (1 - u) ** 1.5 * t01(u, 0, 0.08); x.drawImage(rotocol(f.v, lx > px, cald), q - R, w - R, 2 * R, 2 * R); } x.globalAlpha = 1;
  }
  function cadrul(v, lup) {
    const s = v.s, t = TABLE[M.marime], { lat } = t, P = (a, b) => pixel(v, a, b), foto = (n, F) => { const i = ia(n); if (!i) return; const [a, b] = P(F[0], F[3]); x.drawImage(i, a, b, (F[2] - F[0]) * s, (F[3] - F[1]) * s); };
    if (!lup) { x.fillStyle = INTUNERIC; x.fillRect(0, 0, v.L, v.H); } foto(numeDecor(V, mobil), FUNDAL[V.fundal]); if (V.scund) foto("decor30_scund", FUNDAL.decor30_scund); marginile(v); const [a, b] = P(-T.mx, T.mz); x.drawImage(T.c, a, b, 2 * T.mx * s, 2 * T.mz * s); const l = lat * s;
    if (M.castig > 0) {
      const F = FUNDAL[V.fundal], [fa, fb] = P(F[0], F[3]), viu = M.castig * (1 + (M.palpait - 1) * 1.6), bl = []; for (let i = 0; i < M.n; i++) if (M.bloc[i]) bl.push([i, ...P(...centru(M.marime, i))]);
      x.save(); x.beginPath(); x.rect(0, 0, v.L, v.H); for (const [, q, w] of bl) x.rect(q - l * 0.48, w - l * 0.48, l * 0.96, l * 0.96); x.clip("evenodd"); x.globalCompositeOperation = "color-dodge"; x.globalAlpha = clamp(viu, 0, 1); x.drawImage(piatra().c, fa, fb, (F[2] - F[0]) * s, (F[3] - F[1]) * s); x.restore();
      x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha = clamp(viu, 0, 1); for (const [i, q, w] of bl) x.drawImage(placi()[(i * 7 + ((i / t.col) | 0)) % 4], q - l * 0.48, w - l * 0.48, l * 0.96, l * 0.96); x.restore();
    }
    const cad = [], ap = M.apasat >= 0 ? M.apasat : -1; if (ap >= 0 && M.apasatK > 0) { const [q, w] = P(...centru(M.marime, ap)); x.save(); x.globalCompositeOperation = "lighter"; x.fillStyle = `rgba(255,238,205,${0.16 * M.apasatK})`; x.fillRect(q - l * 0.47, w - l * 0.47, l * 0.94, l * 0.94); x.restore(); }
    const fi = ia(`felinar${t.felinar}`); if (fi && M.fel.size) { const R = raport(t.felinar), F = fi.width / 4, m = 1.4 * l, piv = l * (M.marime === "easy" ? 0.425 : 0.455);
      for (const [i, f] of M.fel) {
        const cd = f.cade; if ((!M.bloc[i] && f.ts === undefined) || f.k <= 0.01) continue; const [cx, cz] = centru(M.marime, i), c = f.v, ap2 = clamp(f.aprins * M.palpait, 0, 1), corp = (q, w, un, sus, k, mare = 1) => { x.save(); x.translate(q, w - sus); x.rotate(-un); if (mare !== 1) x.scale(mare, mare); x.globalAlpha = k; x.drawImage(fi, c * F, 0, F, F, -m / 2, sus - m / 2, m, m); if (ap2 > 0.02) { x.globalAlpha = k * ap2; x.drawImage(fi, c * F, F, F, F, -m / 2, sus - m / 2, m, m); } x.restore(); };
        if (cd && cd.u > 0) { cad.push([cd, () => { const [q, w] = P(cx + cd.dx, cz + cd.dz), d = cd.departe * s, j = cd.jos; umbrita(q + 0.74 * d * (1 - j) + l * clamp((cx + cd.dx - FELINAR_JOS.x) * 2.5, -1, 1) * 0.1 * j, w + 0.8 * d * (1 - j) + l * 0.2 * j, l * (0.4 + 0.2 * j), l * (0.44 - 0.2 * j), 0.5); corp(q, w, f.unghi, 0, 1, cd.mare); }]); continue; }
        const [q, w] = P(cx, cz), jos = f.jos * l, k = f.k; x.save(); x.globalCompositeOperation = "multiply"; x.globalAlpha = k; x.drawImage(R.a, c * R.t, ap2 > 0.5 ? R.t : 0, R.t, R.t, q - l / 2, w - l / 2, l, l); if (ap2 > 0.02) { x.globalCompositeOperation = "lighter"; x.globalAlpha = k * ap2; x.drawImage(R.b, c * R.t, R.t, R.t, R.t, q - l / 2, w - l / 2, l, l); } x.restore();
        lumineaza(q, w + l * 0.2 + jos, l * 0.62, l * 0.56, "255,178,97", ap2 * k * 0.34); corp(q, w + jos, f.unghi, piv, k);
      } }
    if (cad.length || cioburi.length || fulgi.length) peStrat(v, () => { cad.sort((a, b) => a[0].departe - b[0].departe).forEach((c) => c[1]()); bucatile(v, P, l, lat, t); praful(P); });
    if (M.flacara > 0 && flacara()) { const [px, pz] = laFund(M.marime, ...centru(M.marime, M.lovita)), sc = lat / 0.12, k = M.flacara * (0.94 + 0.06 * M.palpait), h = 0.158 * sc * (0.35 + 0.65 * Math.min(1.45, k)) * s, w = 0.118 * sc * (0.7 + 0.3 * Math.min(1.5, k)) * s, [q, y] = P(px, pz - 0.012 * sc); x.save(); x.globalCompositeOperation = "lighter"; const g = x.createRadialGradient(q, y - h * 0.35, 0, q, y - h * 0.35, h * 0.9); g.addColorStop(0, "rgba(30,60,170,.13)"); g.addColorStop(1, "rgba(20,40,160,0)"); x.fillStyle = g; x.fillRect(q - h * 1.4, y - h * 1.8, h * 2.8, h * 2.8); x.globalAlpha = 0.84; x.drawImage(flacara(), q - w / 2, y - h, w, h); x.restore(); }
    const al = M.apasat >= 0 ? M.apasat : M.ales, semn = mica("cursor"); if (al >= 0) { const [q, w] = P(...centru(M.marime, al)), k = M.apasat >= 0 ? M.apasatK : M.alesK, d = l * 1.4 * (1.12 - 0.12 * k); if (semn) { x.globalAlpha = k; x.drawImage(semn, q - d / 2, w - d / 2, d, d); x.globalAlpha = 1; } }
  }
  function picteaza() {
    const w = Math.max(1, Math.round(V.L * DPR)), h = Math.max(1, Math.round(V.H * DPR)); if (!setul(V).filter((n) => n !== "decor30_scund").every(ia) || !M.J || M.marime !== V.marime) return false; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const jos = punct(V, 0, V.H)[1] < -0.66, { lat } = TABLE[M.marime];
    for (const s of M.sparte.splice(0)) {
      const [px, pz] = centru(M.marime, s.i), una = s.cate <= 8, p = raman(s.cate), r = (z) => zar(s.i * 1.7 + 3, z * 2.3 + s.t0); cioburi.push({ i: s.i, t0: s.t0, f: cioburi.length > 40 ? -1 : s.cate > 24 ? 3 : s.i % 4, s: (s.i * 0.37) % 7, gaz: s.gaz, raman: p }); if (fulgi.length > 110) continue;
      for (let k = 0; k < (una ? 6 : 1); k++) { const a = r(k) - 0.5, b = r(k + 20) - 0.5; fulgi.push({ x: px + a * lat * 0.85, z: pz + b * lat * 0.85, t0: s.t0 + 0.045, viata: 0.7 + 0.45 * r(k + 40), vx: a * lat * 4.6, vz: b * lat * 4 + 0.05, greu: una ? 0.26 : 0.1, m: lat * (una ? 0.85 + 0.75 * r(k + 60) : 0.6), k: una ? 0.85 : 0.35, v: (s.i + k) % 4 }); }
      if (jos) for (let k = 0; k < (p > 0.3 ? 3 : 1); k++) { const y = 0.01 + 0.15 * r(k + 80) ** 2, X = px + (r(k + 90) - 0.5) * lat, [vx, vz] = vede(X, gramada(M.marime, X, y) + 0.02, y); const cade = CRAPA + Math.sqrt((2 * Math.max(0, pz + 0.66)) / GREU); fulgi.push({ x: vx, z: vz, t0: s.t0 + cade, viata: Math.max(0.3, Math.min(0.5 + 0.4 * r(k + 100), VIATA - 0.06 - cade)), vx: (r(k + 110) - 0.5) * 0.12, vz: 0.03, greu: 0, m: 0.075 + 0.08 * r(k + 120), k: 0.34 + 0.16 * Math.sqrt(p), v: (s.i + k + 1) % 4, jos: true }); }
    }
    for (let k = cioburi.length; k--; ) if (M.t - cioburi[k].t0 > (cioburi[k].f < 0 ? CRAPA : VIATA)) cioburi.splice(k, 1); fulgi = fulgi.filter((f) => M.t - f.t0 < f.viata);
    aduce(); M.schimbat = false; M.umbreNoi = false; x.setTransform(DPR, 0, 0, DPR, 0, 0); x.imageSmoothingQuality = "high"; cadrul(V, false);
    if (Z.lupa) { const { x: a, y: b, raza: r, mar, i } = Z.lupa, [cx, cz] = centru(M.marime, i); x.save(); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = INTUNERIC; x.fill(); x.clip(); x.translate(a - r, b - r); cadrul({ L: 2 * r, H: 2 * r, s: V.s * mar, cx, cz }, true); x.restore(); const g = x.createLinearGradient(a - r, b - r, a + r, b + r); g.addColorStop(0, "#f3cf86"); g.addColorStop(0.5, "#a8763a"); g.addColorStop(1, "#5b3a18"); x.strokeStyle = g; x.lineWidth = Math.max(3, r * 0.08); x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }
    if (M.intuneric > 0) { x.fillStyle = `rgba(0,0,0,${0.95 * M.intuneric})`; x.fillRect(0, 0, V.L, V.H); } if (!vazut) { vazut = true; canvas.style.opacity = ""; } return true;
  }
  const Z = {
    lupa: null, treapta: "plan", arata: () => (vazut && T ? T.marime : ""), marime(v) { V = v; murdar = true; for (const n of setul(V)) cere(n).gata.catch(() => {}); }, pregateste: (v) => Promise.all(setul(v).map((n) => cere(n).gata)), async gata() { await Z.pregateste(V); murdar = true; return true; }, restul() { ["pungi", "lovita", "flacara", "cursor"].forEach((n) => { const e = cere(n), nuE = () => { if (!e.i && !gataCuTot) { e.lipsa = murdar = M.schimbat = true; if (T) T.vechi = null; } }; e.gata.catch(nuE); setTimeout(nuE, 1500); }); },
    cadru(dt, viu, linistit = false, sta = false) { if (!V) return false; ultima += dt; const arde = M.flacara > 0 && !M.redus && !sta && ultima > 0.06; if (!viu && !murdar && !arde && !Z.lupa) return true; ultima = 0; murdar = false; if (!picteaza()) { murdar = true; return vazut; } return true; },
    pierdut() { gataCuTot = true; }, murdareste() { murdar = true; }, cost: () => 0, fixeaza() {}, info: () => ({ treapta: "plan", placa: "2D", dpr: DPR, fel: V?.fel, fundal: V && numeDecor(V, mobil), marime: V?.marime }),
  };
  return Z;
}
