// ==== Snake — varianta fără WebGL (v1, 24.12.2026) ====
// Aceeași fotografie, același șarpe și aceleași fructe ca în ./snake-scena.js, dar desenate cu procesorul: formele se umplu triunghi cu triunghi într-o imagine mică, din aceleași texturi, cu aceeași lumină și aceeași curbă de ton, apoi se pun peste fotografie.
// Are aceeași interfață ca scena 3D. Pachetul 3D nu se cere niciodată de aici.
import { N, sezon } from "./snake.js?v=1";
import { Sarpe, locLovitura, umbrit } from "./snake-sarpe.js?v=1";
import { OCHI, ZEAMA, izbit, treapta, laX, laY, pePamant } from "./snake-miscare.js?v=1";
import { PLACI, ROSU, STRAT, UMBRA, forme, imagine, fundal, margini, alege, semne } from "./snake-resurse.js?v=1";

/* ─── Cât îi trebuie clasei `Sarpe` din three.js: niște cutii pentru numere ─── */
class Atribut { constructor(a, c) { this.array = a; this.itemSize = c; } setUsage() { return this; } clearUpdateRanges() {} addUpdateRange() {} }
class Forma {
  constructor() { this.attributes = {}; this.index = null; this.drawRange = { start: 0, count: Infinity }; }
  setAttribute(n, a) { this.attributes[n] = a; return this; } setIndex(i) { this.index = i.array || i; return this; } setDrawRange(start, count) { this.drawRange = { start, count }; }
  computeVertexNormals() {
    const P = this.attributes.position.array, I = this.index, V = new Float32Array(P.length);
    for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of [a, b, c]) { V[o] += x; V[o + 1] += y; V[o + 2] += z; } }
    for (let o = 0; o < V.length; o += 3) { const l = Math.hypot(V[o], V[o + 1], V[o + 2]) || 1; V[o] /= l; V[o + 1] /= l; V[o + 2] /= l; } this.setAttribute("normal", new Atribut(V, 3));
  }
}
export const MINI = { BufferAttribute: Atribut, BufferGeometry: Forma, Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; } }, MeshBasicMaterial: class {}, DynamicDrawUsage: 0, DoubleSide: 2 };

/* ─── Lumina: soarele din scenă și cerul, adunat din lumina.bin pe cele trei direcții ─── */
const SOARE = [-0.4454, -0.4633, 0.7661], CUL = [1.464, 1.325, 1.105], CER = [[0.346, 0.290, 0.290], [0.362, 0.304, 0.298], [0.231, 0.273, 0.404]];   // [spre margini pe x, pe y, în sus]
const LINIAR = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** Curba de ton pentru griuri, ca tabel: de la lumină la 0–255. Culorile ies puțin mai pline decât în scena 3D, așa că se sting o idee spre gri. */
function tabelTon(ton) {
  const n = ton.length - 1, t = new Uint8ClampedArray(2048); for (let i = 0; i < 2048; i++) { const v = (i / 2047) * 4, l = Math.min(1, Math.max(0, (Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.5)) * n, k = Math.min(n - 1, Math.floor(l)), o = Math.max(0, ton[k] + (ton[k + 1] - ton[k]) * (l - k)) ** 2.2; t[i] = 255 * (o <= 0.0031308 ? o * 12.92 : 1.055 * o ** (1 / 2.4) - 0.055); } return t;
}

/** Umbra se pune din patru treceri înmulțite, puțin mutate: fiecare lasă a patra rădăcină din lumină. */
const PATRIME = UMBRA.map((v) => Math.round(255 * v ** 0.25)), CUL_UMBRA = ((255 << 24) | (PATRIME[2] << 16) | (PATRIME[1] << 8) | PATRIME[0]) >>> 0;
/** Un petic de ecran în care se umplu triunghiuri. */
class Petic {
  constructor(ton) { this.ton = ton; this.w = this.h = 0; this.panza = document.createElement("canvas"); this.g = this.panza.getContext("2d"); this.umbra = document.createElement("canvas"); this.gu = this.umbra.getContext("2d"); this.S = new Float32Array(9 * 9000); }
  /** Pregătește dreptunghiul x0, y0, x1, y1 (pixeli CSS), cu `q` pixeli de petic pe pixel CSS. */
  incepe(x0, y0, x1, y1, q, F) {
    const w = Math.max(1, Math.ceil((x1 - x0) * q)), h = Math.max(1, Math.ceil((y1 - y0) * q)); Object.assign(this, { x0, y0, q, F });
    if (w > this.w || h > this.h) { this.w = Math.max(w, this.w); this.h = Math.max(h, this.h); for (const c of [this.panza, this.umbra]) { c.width = this.w; c.height = this.h; } this.img = this.g.createImageData(this.w, this.h); this.um = this.gu.createImageData(this.w, this.h); this.um32 = new Uint32Array(this.um.data.buffer); this.z = new Float32Array(this.w * this.h); }
    this.lw = w; this.lh = h; const d = this.img.data, u = this.um.data; for (let y = 0; y < h; y++) { const a = y * this.w, b = a + w; d.fill(0, a * 4, b * 4); u.fill(0, a * 4, b * 4); this.z.fill(-1, a, b); }
  }
  /** o = { P, V, I, n, U, C, c4: culoarea are patru numere, T: textura, alb: culoarea de bază, luciu, lac, doua: se vede pe ambele fețe, loc: [x, y, z, unghi, scară], musc: { x, y, r, dx, dy }: gura care a intrat în fruct, miez: culoarea lui pe dinăuntru, liniară } */
  pune(o) {
    const { P, V, I, U, C, T, alb = [1, 1, 1], luciu = 0.1, putere = 24, margine = 0, loc, piele, musc, rosu } = o, n = o.n ?? I.length, nv = P.length / 3, pas = o.c4 ? 4 : 3; if (this.S.length < nv * 10) this.S = new Float32Array(nv * 12); const S = this.S, { x0, y0, q, F, w: LW } = this, K = OCHI[2], tw = T?.w || 1, th = T?.h || 1;
    const [lx, ly, lz, u, s] = loc || [0, 0, 0, 0, 1], cu = Math.cos(u) * s, su = Math.sin(u) * s; let maxv = o.nv || nv;
    for (let i = 0; i < maxv; i++) {
      const a = i * 3, k = i * 10, X = P[a] * cu - P[a + 1] * su + lx, Y = P[a] * su + P[a + 1] * cu + ly, Z = P[a + 2] * s + lz, p = K / (K - Z), nx = (V[a] * cu - V[a + 1] * su) / s, ny = (V[a] * su + V[a + 1] * cu) / s; let nz = V[a + 2]; const f = o.doua && nz < 0 ? -1 : 1; nz *= f;
      S[k] = ((X * p - F.x0) * F.s - x0) * q; S[k + 1] = ((F.y1 - (OCHI[1] + (Y - OCHI[1]) * p)) * F.s - y0) * q; S[k + 2] = Z;
      const dl = Math.max(0, (nx * SOARE[0] + ny * SOARE[1]) * f + nz * SOARE[2]), h = Math.max(0, ((nx * SOARE[0] + ny * SOARE[1]) * f + nz * (SOARE[2] + 1)) / 1.8796) ** putere * luciu;
      const lg = Math.max(0, Math.min(X, Y) + 0.5275), lh = Math.max(0, 0.5275 - Math.max(X, Y)), t = Math.min(1, Math.max(0, (Z - 0.012) / 0.038)), gard = 1 - (0.56 * Math.exp(-lg / 0.017) + 0.20 * Math.exp(-lh / 0.012)) * (1 - t * t * (3 - 2 * t)), mg = margine ? 1 - margine * (1 - Math.min(1, Math.max(0, (nz - 0.05) / 0.57))) : 1, ax = nx * nx, ay = ny * ny, az = nz * nz, ce = C ? i * pas : -1;
      for (let e = 0; e < 3; e++) { S[k + 3 + e] = (dl * CUL[e] + ax * CER[0][e] + ay * CER[1][e] + az * CER[2][e]) * alb[e] * gard * mg * (ce < 0 ? 1 : C[ce + e]); } S[k + 6] = h * gard; if (U) { S[k + 7] = U[i * 2] * tw; S[k + 8] = (1 - U[i * 2 + 1] * (o.ry || 1)) * th; } S[k + 9] = piele ? 1 - C[ce + 3] : 0;
    }
    const mu = musc?.r > 0, mp = K / (K - 0.025), mx = mu && ((musc.x * mp - F.x0) * F.s - x0) * q, my = mu && ((F.y1 - (OCHI[1] + (musc.y - OCHI[1]) * mp)) * F.s - y0) * q, m2 = mu && (musc.r * F.s * q) ** 2, m3 = mu && ((musc.r + 0.0022) * F.s * q) ** 2;
    const D = this.img.data, zb = this.z, ton = this.ton, td = T?.d, W1 = this.lw - 1, H1 = this.lh - 1;
    for (let k = o.start || 0; k < n; k += 3) {
      const a = I[k] * 10, b = I[k + 1] * 10, c = I[k + 2] * 10, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], cx = S[c], cy = S[c + 1], ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (ar > -1e-4 && (!o.doua || ar < 1e-4)) continue;   // y în jos: fața spre cameră are aria negativă
      const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), X1 = Math.min(W1, Math.floor(Math.max(ax, bx, cx) - 0.5 + 0.999)), Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), Y1 = Math.min(H1, Math.floor(Math.max(ay, by, cy) - 0.5 + 0.999)), r = 1 / ar, dw0 = -(cy - by) * r, dw1 = -(ay - cy) * r;
      for (let y = Y0; y <= Y1; y++) {
        const py = y + 0.5; let px = X0 + 0.5, w0 = ((cx - bx) * (py - by) - (cy - by) * (px - bx)) * r, w1 = ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) * r;
        for (let x = X0; x <= X1; x++, w0 += dw0, w1 += dw1) {
          const w2 = 1 - w0 - w1; if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue; const j = y * LW + x, z = S[a + 2] * w0 + S[b + 2] * w1 + S[c + 2] * w2; if (z <= zb[j]) continue; let miez = false; if (mu) { const e = px + x - X0 - mx, f = py - my, l = e * e + f * f; if (l < m2 || e * musc.dx - f * musc.dy < 0) continue; miez = l < m3; }
          let R = 1, G = 1, B = 1; if (td) { let u = Math.floor(S[a + 7] * w0 + S[b + 7] * w1 + S[c + 7] * w2) % tw, v = Math.floor(S[a + 8] * w0 + S[b + 8] * w1 + S[c + 8] * w2) % th; if (u < 0) u += tw; if (v < 0) v += th; const t = (v * tw + u) * 4; if (td[t + 3] < 128) continue; R = LINIAR[td[t]]; G = LINIAR[td[t + 1]]; B = LINIAR[td[t + 2]]; }
          if (miez) [R, G, B] = o.miez;
          if (piele) { const m = (S[a + 9] * w0 + S[b + 9] * w1 + S[c + 9] * w2) * 0.17; R += (piele[0] - R) * m; G += (piele[1] - G) * m; B += (piele[2] - B) * m; }
          const h = S[a + 6] * w0 + S[b + 6] * w1 + S[c + 6] * w2; R = R * (S[a + 3] * w0 + S[b + 3] * w1 + S[c + 3] * w2) + h; G = G * (S[a + 4] * w0 + S[b + 4] * w1 + S[c + 4] * w2) + h * 0.93; B = B * (S[a + 5] * w0 + S[b + 5] * w1 + S[c + 5] * w2) + h * 0.8; const gri = (R * 0.3 + G * 0.6 + B * 0.1) * 0.14, o4 = j * 4;
          zb[j] = z; D[o4] = ton[Math.min(2047, (R * 0.86 + gri) * 511.75) | 0]; D[o4 + 1] = ton[Math.min(2047, (G * 0.86 + gri) * 511.75) | 0]; D[o4 + 2] = ton[Math.min(2047, (B * 0.86 + gri) * 511.75) | 0]; D[o4 + 3] = 255;
          if (rosu) { const r = D[o4], k = Math.min(1, Math.max(0, 2.2 * (r - Math.max(D[o4 + 1], D[o4 + 2])) / Math.max(r, 3) - 0.5)); for (let e = 0; e < 3; e++) D[o4 + e] *= 1 + (rosu[e] - 1) * k; }
        }
      }
    }
    this.umbreste(o, maxv, n, loc);
  }
  /** Umbra pe pământ: aceleași triunghiuri, împinse de soare după cât sunt de sus. */
  umbreste({ P, I, start = 0 }, nv, n, loc) {
    const [lx, ly, lz, u, s] = loc || [0, 0, 0, 0, 1], cu = Math.cos(u) * s, su = Math.sin(u) * s, S = this.S, { x0, y0, q, F, w: LW } = this, D = this.um32, W1 = this.lw - 1, H1 = this.lh - 1;
    for (let i = 0; i < nv; i++) { const a = i * 3, Z = P[a + 2] * s + lz; S[i * 10] = ((P[a] * cu - P[a + 1] * su + lx + Z * 0.5814 - F.x0) * F.s - x0) * q; S[i * 10 + 1] = ((F.y1 - (P[a] * su + P[a + 1] * cu + ly + Z * 0.6047)) * F.s - y0) * q; }
    for (let k = start; k < n; k += 3) {
      const a = I[k] * 10, b = I[k + 1] * 10, c = I[k + 2] * 10, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], cx = S[c], cy = S[c + 1], ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ar) < 1e-4) continue;
      const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), X1 = Math.min(W1, Math.floor(Math.max(ax, bx, cx) + 0.499)), Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), Y1 = Math.min(H1, Math.floor(Math.max(ay, by, cy) + 0.499)), r = 1 / ar;
      for (let y = Y0; y <= Y1; y++) { const py = y + 0.5; for (let x = X0; x <= X1; x++) { const px = x + 0.5, w0 = ((cx - bx) * (py - by) - (cy - by) * (px - bx)) * r, w1 = ((ax - cx) * (py - cy) - (ay - cy) * (px - cx)) * r; if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) D[y * LW + x] = CUL_UMBRA; } }
    }
  }
  /** Întâi umbra, puțin înmuiată, înmulțită peste pământ, apoi piesele. `tarie` = cât de plină e umbra; `soare` = unde bate soarele în fotografie (pânza și scara ei): ce e deja în umbra gardului nu se mai întunecă o dată. */
  gata(c, tarie = 1, soare = null) {
    this.gu.putImageData(this.um, 0, 0, 0, 0, this.lw, this.lh); if (soare) { const [m, k] = soare; this.gu.globalCompositeOperation = "destination-in"; this.gu.drawImage(m, this.x0 * k, this.y0 * k, (this.lw / this.q) * k, (this.lh / this.q) * k, 0, 0, this.lw, this.lh); this.gu.globalCompositeOperation = "source-over"; } this.g.putImageData(this.img, 0, 0, 0, 0, this.lw, this.lh); const w = this.lw / this.q, h = this.lh / this.q, r = 0.0022 * this.F.s;
    c.globalAlpha = tarie; c.globalCompositeOperation = "multiply"; for (const [x, y] of [[-r, 0], [r, 0], [0, -r], [0, r]]) c.drawImage(this.umbra, 0, 0, this.lw, this.lh, this.x0 + x, this.y0 + y, w, h); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(this.panza, 0, 0, this.lw, this.lh, this.x0, this.y0, w, h);
  }
}

export async function creeazaPlan(canvas, { redus = false, luna = 9, cadru, miscare }) {
  const c = canvas.getContext("2d", { alpha: false }); if (!c) throw new Error("fără canvas 2D");
  const feluri = sezon(luna), [D, micL, micI, cCorp, cCap, ...cFr] = await Promise.all([forme(), fundal("lat-mic"), fundal("inalt-mic"), imagine("corp_c"), imagine("cap_c"), ...feluri.map((f) => imagine(`${f}_c`))]);
  const frunze = [...new Set(feluri.flatMap((f) => Object.keys(D.fructe[f]).filter((k) => k.startsWith("frunza"))))], cFrunza = await Promise.all(frunze.map((k) => imagine(`${k}_c`)));
  let W = 2, H = 2, F = cadru(390, 844), dpr = 1, nou = true, murdar = true, viu = true, ultim = null, contor = 0, fond = null, soare = null; const mari = {}, cerute = new Set();
  /** Textura, micșorată din jumătate în jumătate până la cât se vede: altfel, fără mipmap, solzii ar scânteia la fiecare mișcare. */
  const pix = (img, w) => { let k = img, l = img.width, h = img.height; const f = l / h; while (l / 2 >= w) { const n = document.createElement("canvas"); n.width = Math.max(1, l >> 1); n.height = Math.max(1, h >> 1); n.getContext("2d").drawImage(k, 0, 0, n.width, n.height); k = n; l = n.width; h = n.height; } const n = document.createElement("canvas"); n.width = Math.round(w); n.height = Math.max(1, Math.round(w / f)); const g = n.getContext("2d", { willReadFrequently: true }); g.drawImage(k, 0, 0, n.width, n.height); return { d: g.getImageData(0, 0, n.width, n.height).data, w: n.width, h: n.height }; };
  let TX = {}, latime = 0;
  function texturile() { const U = 0.05 * F.s * dpr, k = U > 46 ? 256 : U > 24 ? 128 : 64; if (k === latime) return; latime = k; TX = { corp: pix(cCorp, k), cap: pix(cCap, k * 2) }; feluri.forEach((f, i) => { TX[f] = pix(cFr[i], Math.max(48, k / 2)); }); frunze.forEach((f, i) => { TX[f] = pix(cFrunza[i], Math.max(32, k / 4)); }); }
  const sarpe = new Sarpe(MINI, D, {}, { maxim: 400 }), P1 = new Petic(tabelTon(D.ton)), P2 = new Petic(P1.ton), semn = semne();
  /* fructele: normalele și umbra de jos, o singură dată */
  const SUB = { caisa: 0.6, piersica: 0.6, para: 0.55, cirese: 0.15 }, LUCIU = { cirese: [0.9, 60], capsuna: [0.25, 24], mar: [0.18, 30] }, MARGINE = { caisa: 0.5, piersica: 0.5, para: 0.46 }, fr = {};
  for (const fel of feluri) { const d = D.fructe[fel]; fr[fel] = Object.keys(d).filter((k) => k !== "tri").map((k) => { const e = d[k], P = new Float32Array(e.p), f = new Forma(); f.setAttribute("position", new Atribut(P, 3)); f.setIndex(e.i); f.computeVertexNormals(); const o = { P, V: f.attributes.normal.array, I: e.i, U: e.uv, tx: k === fel || k.startsWith("frunza") ? k : null, doua: k !== fel };
    if (k === fel) { const n = P.length / 3; let z1 = 0; for (let j = 0; j < n; j++) z1 = Math.max(z1, P[j * 3 + 2]); o.C = new Float32Array(n * 3); for (let j = 0; j < n; j++) o.C.fill(umbrit(P[j * 3 + 2] / z1), j * 3, j * 3 + 3); o.rosu = ROSU[fel]; o.miez = ZEAMA[fel][1].map((v) => LINIAR[v]); [o.luciu, o.putere] = LUCIU[fel] || [0.05, 14]; o.alb = [1.28, 1.28, 1.28]; o.margine = MARGINE[fel] || 0.1; } else if (k === "codita") o.alb = [0.105, 0.068, 0.023]; return o; }); }
  let rupt = null; const bucati = (l) => { const [u, X, Y] = locLovitura(D, l); return ["tarana", "nuia"].map((k) => { const e = D.lovitura[k], P = new Float32Array(e.p), f = new Forma(); f.setAttribute("position", new Atribut(P, 3)); f.setIndex(e.i); f.computeVertexNormals(); return { P, V: f.attributes.normal.array, I: e.i, C: e.c, doua: true, luciu: 0.02, loc: [X, Y, 0, u, 1] }; }); };

  const peEcran = (x, y, z = 0) => { const [X, Y] = pePamant(x, y, z); return [(X - F.x0) * F.s, (F.y1 - Y) * F.s]; };
  function deseneazaFond() {
    fond ??= document.createElement("canvas"); fond.width = canvas.width; fond.height = canvas.height; const g = fond.getContext("2d"), p = F.placa, img = mari[p]?.img || (p === "lat" ? micL : micI); g.fillStyle = "#6b5138"; g.fillRect(0, 0, fond.width, fond.height); g.scale(dpr, dpr); g.imageSmoothingQuality = "high";
    const pune = (img, [x0, x1, y0, y1]) => g.drawImage(img, (x0 - F.x0) * F.s, (F.y1 - y1) * F.s, (x1 - x0) * F.s, (y1 - y0) * F.s);
    pune(img, PLACI[p]); if (F.margini) for (const l of laturi || []) pune(l.img, PLACI[l.nume]); murdar = true;
    const k = 0.25, m = soare?.[0] || document.createElement("canvas"); m.width = Math.ceil(W * k); m.height = Math.ceil(H * k); const s = m.getContext("2d", { willReadFrequently: true }); s.imageSmoothingQuality = "high"; s.drawImage(fond, 0, 0, W * k, H * k); const q = s.getImageData(0, 0, m.width, m.height), d = q.data;
    for (let i = 0; i < d.length; i += 4) d[i + 3] = 255 * treapta(0.27, 0.46, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255); s.putImageData(q, 0, 0); soare = [m, k];
  }
  let laturi = null; async function cereMargini() { if (!F.margini || laturi) return; laturi = []; try { laturi = await margini(); if (viu) nou = true; } catch { laturi = null; setTimeout(() => { if (viu) cereMargini(); }, 6000); } }
  async function cereMare() { cereMargini(); const p = F.placa, nume = await alege(p, F.s * dpr, 4096, [...cerute]); if (!viu || cerute.has(nume) || mari[p]?.nume === p) return; cerute.add(nume); try { const img = await fundal(nume); if (!viu) return; mari[p] = { img, nume }; nou = true; } catch { cerute.delete(nume); setTimeout(() => { if (viu && F.placa === p) cereMare(); }, 6000); } }
  const pata = (img, x, y, l, h, u, al, plin) => { if (al <= 0.004) return; const [X, Y] = peEcran(x, y); c.save(); c.translate(X, Y); c.rotate(-u); c.globalAlpha = al; if (!plin) c.globalCompositeOperation = "multiply"; c.drawImage(img, (-l / 2) * F.s, (-h / 2) * F.s, l * F.s, h * F.s); c.restore(); };
  function fructul(f) {
    const [x, y] = peEcran(f.x, f.y, f.z), r = 0.062 * F.s, d = f.z * 0.9 * F.s, m = f.musc, l = (0.072 + f.z * 0.4) * f.s; pata(semn.pata, f.x + 0.005 + f.z * 0.58, f.y + 0.005 + f.z * 0.6, l, l, 0, (SUB[f.fel] || 0.4) * f.um * f.s);
    P2.incepe(x - r, y - r - d, x + r + d, y + r, Math.min(3, Math.max(dpr, 44 / (0.05 * F.s))), F); for (const o of fr[f.fel]) if (!m || o.miez) P2.pune({ ...o, musc: m, T: o.tx ? TX[o.tx] : null, loc: [f.x, f.y, f.z + 0.0005, f.rot, f.s] }); P2.gata(c, f.um, soare);
  }
  return {
    marime(l, h) { if (l === W && h === H) return; W = l; H = h; dpr = Math.min(2, devicePixelRatio || 1); F = cadru(W, H); nou = true; cereMare(); },
    gata() {}, pierdut() { viu = false; }, fixeaza() { murdar = true; }, cost: () => 0,
    info: () => ({ treapta: "plan", placa: "canvas 2D", dpr, fundal: mari[F.placa]?.nume || `${F.placa}-mic`, desenate: contor }),
    varf: () => { const q = ultim?.sarpe[0] || { x: 10, y: 10 }; return peEcran(laX(q.x), laY(q.y), 0.015); }, colturi: () => [[0, 0], [N, 0], [0, N], [N, N]].map(([x, y]) => peEcran(laX(x - 0.5), laY(y - 0.5))),
    eveniment(ce, J) { ultim = J; miscare.eveniment(ce, J); murdar = true; },
    cadru(J, a, dt, o) {
      ultim = J; if (nou) { nou = false; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); texturile(); deseneazaFond(); }   // canvasul se schimbă abia aici: altfel ar rămâne o clipă gol
      const V = miscare.cadru(J, a, dt, { ...o, win: [F.x0, F.x1, F.y0, F.y1] }); if (!V.misca && !murdar) return true; murdar = false; contor++;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(fond, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (V.lovitura !== rupt?.c || (rupt && rupt.F !== F)) rupt = V.lovitura ? { c: V.lovitura, F, o: bucati(V.lovitura), r: rascolit(V.lovitura) } : null;
      if (rupt && rupt.c.t > 0.045) {
        const [X, Y, , u] = rupt.o[0].loc, k = izbit(rupt.c.t), { x: lx, y: ly, dx, dy } = rupt.c; impinge(rupt.c, 0.0075 * k); { const [x, y] = peEcran(laX(lx) + dx * 0.008, laY(ly) - dy * 0.008), l = 0.17 * F.s; c.globalAlpha = Math.min(1, rupt.c.t / 0.12); c.drawImage(rupt.r, x - l / 2, y - l / 2, l, l); c.globalAlpha = 1; } rupt.o[1].loc = [X + dx * 0.0055 * k, Y - dy * 0.0055 * k, 0, u, 1];
        const [x, y] = peEcran(X + 0.54 * Math.cos(u), Y + 0.54 * Math.sin(u)), r = 0.16 * F.s; P2.incepe(x - r, y - r, x + r, y + r, Math.min(3, Math.max(dpr, 1.5)), F); for (const b of rupt.o) P2.pune(b); P2.gata(c, 1, soare);
      }
      for (const b of V.boabe) if (jos(b)) punct(b); if (V.fruct && V.fruct.s > 0.02) fructul(V.fruct); if (V.muscat && V.muscat.s > 0.02) fructul(V.muscat);
      /* șarpele: numai dreptunghiul în care stă */
      sarpe.pune(V.sarpe); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of [...V.sarpe.corp, V.sarpe.urma[0]]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const [A, B] = peEcran(laX(x0 - 1.5), laY(y0 - 1.6)), [Cx, Cy] = peEcran(laX(x1 + 1.6), laY(y1 + 1.5)), U = 0.05 * F.s;
      P1.incepe(A, B, Cx, Cy, Math.min(dpr * 1.5, Math.max(0.9, (V.sarpe.n > 150 ? 28 : V.sarpe.n > 60 ? 44 : 70) / U)), F); const g = sarpe.g, nv = g.drawRange.count / 6 / (sarpe.m - 1) + 1;
      P1.pune({ P: sarpe.P, V: sarpe.V, U: sarpe.U, C: sarpe.C, c4: true, I: g.index, n: g.drawRange.count, nv: nv * sarpe.m, T: TX.corp, luciu: 0.10, putere: 18, piele: D.PIELE });
      for (const e of sarpe.parti) { const q = e.q.attributes; P1.pune({ P: e.P, V: e.V, U: q.uv.array, C: q.color.array, c4: true, I: e.q.index, T: e.k === "cap" ? TX.cap : null, doua: e.k === "limba", luciu: e.k === "ochi" ? 0.9 : 0.09, putere: e.k === "ochi" ? 80 : 18 }); } P1.gata(c, 1, soare);
      for (const b of V.boabe) if (!jos(b)) punct(b);
      if (V.umbra) { const u = V.umbra, m = u.fel === "pasare" ? 0.42 : 0.17; pata(semn[u.fel], u.x, u.y, m, m * u.s, u.rot, u.al); }
      if (V.albina) { const b = V.albina; pata(semn.pata, b.x + b.z * 0.58, b.y + b.z * 0.6, 0.022, 0.022, 0, 0.6); pata(semn.albina, b.x, b.y, 0.026, 0.026, b.rot, 1, true); }
      c.globalAlpha = 1; return true;
    },
  };
  /** Ce zboară mai jos decât spinarea șarpelui stă sub el și sub fructe, ca în 3D: praful căderii nu trece peste fruct. Scamele plutesc în aer, deasupra tuturor. */
  function jos(b) { return b.fel === "pata" || (b.fel !== "scama" && b.z < 0.026); }
  /** Gardul din fotografie, împins în afară lângă locul lovit: fâșii înguste, mutate cu atât mai mult cu cât sunt mai aproape. */
  function impinge({ x, y, dx, dy }, cat) {
    const X = laX(x), Y = laY(y), pas = Math.max(1.5 / F.s, 0.004), px = (a, l) => (dx ? [(dx * (0.522 + a) - F.x0) * F.s, (F.y1 - Y - l) * F.s] : [(X + l - F.x0) * F.s, (F.y1 + dy * (0.522 + a)) * F.s]);
    for (let l = -0.1; l < 0.1; l += pas) { const g = cat * Math.exp((-l * l) / 0.0026); if (g * F.s < 0.25) continue; for (const [a0, a1, b0, b1] of [[-0.034, -0.010, -0.034, -0.010 + g], [-0.010, 0.024, -0.010 + g, 0.024 + g], [0.024, 0.085, 0.024 + g, 0.085]]) {
      const [p, q, r, s] = [px(a0, l), px(a1, l + pas), px(b0, l), px(b1, l + pas)], x0 = Math.min(p[0], q[0]), y0 = Math.min(p[1], q[1]); c.drawImage(fond, x0 * dpr, y0 * dpr, Math.abs(p[0] - q[0]) * dpr, Math.abs(p[1] - q[1]) * dpr, Math.min(r[0], s[0]), Math.min(r[1], s[1]), Math.abs(r[0] - s[0]) + 0.2, Math.abs(r[1] - s[1]) + 0.2); } }
  }
  /** Pământul răscolit: un petic cu marginea ruptă din straturile grădinii, din aceeași fotografie. */
  function rascolit({ x, y, dx, dy }) {
    const n = Math.min(320, Math.max(32, Math.round(0.17 * F.s * dpr))), k = document.createElement("canvas"); k.width = k.height = n; const g = k.getContext("2d", { willReadFrequently: true }), p = F.placa, img = mari[p]?.img || (p === "lat" ? micL : micI), [x0, x1, y0, y1] = PLACI[p], [sx, sy] = STRAT[p], u = img.width / (x1 - x0), v = img.height / (y1 - y0);
    g.drawImage(img, (sx - 0.085 - x0) * u, (y1 - sy - 0.085) * v, 0.17 * u, 0.17 * v, 0, 0, n, n); const q = g.getImageData(0, 0, n, n), d = q.data, X = laX(x), Y = laY(y), gard = X * dx - Y * dy + 0.008, zar = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
    const zg = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = treapta(0, 1, a - i), h = treapta(0, 1, b - j), m = (s, t, w) => s + (t - s) * w; return m(m(zar(i, j), zar(i + 1, j), f), m(zar(i, j + 1), zar(i + 1, j + 1), f), h); };
    const gs = document.createElement("canvas"); gs.width = gs.height = n; const gg = gs.getContext("2d", { willReadFrequently: true }), [ex, ey] = peEcran(X + dx * 0.008, Y - dy * 0.008), l = 0.17 * F.s, [m, mk] = soare; gg.drawImage(m, (ex - l / 2) * mk, (ey - l / 2) * mk, l * mk, l * mk, 0, 0, n, n); const lum = gg.getImageData(0, 0, n, n).data;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 4, a = ((i + 0.5) / n - 0.5) * 0.17, b = (0.5 - (j + 0.5) / n) * 0.17, af = a * dx - b * dy, la = a * dy + b * dx, r = Math.hypot((af - 0.02) / 0.048, la / 0.066), z = 0.62 * zg(a * 170 + X * 31, b * 170 + Y * 31) + 0.38 * zg(a * 430, b * 430), t = (1 - treapta(0.66, 1.1, r + 0.95 * (z - 0.5))) * (1 - treapta(0.512, 0.520, af + gard)), e = (28 + 0.78 * (d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11)) * (0.4 + 0.65 * lum[o + 3] / 255);
      d[o] = e * 1.2; d[o + 1] = e * 0.955; d[o + 2] = e * 0.7; d[o + 3] = 242 * t;
    }
    g.putImageData(q, 0, 0); return k;
  }
  function punct(b) { const q = b.t / b.T, [x, y] = peEcran(b.x, b.y, b.z), r = Math.max(0.6, (b.r0 + (b.r1 - b.r0) * Math.sqrt(q)) * F.s), al = b.al * (b.fel === "praf" ? (1 - q) * (1 - q) : b.fel === "scama" ? Math.sin(q * Math.PI) * 0.8 : Math.min(1, (1 - q) * 3)), k = `${b.cul[0] | 0},${b.cul[1] | 0},${b.cul[2] | 0}`; c.globalAlpha = al; if (b.fel === "praf") { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${k},1)`); g.addColorStop(0.5, `rgba(${k},.55)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; } else c.fillStyle = `rgb(${k})`; c.beginPath(); if (b.fel === "praf" || b.fel === "scama") c.arc(x, y, r, 0, 7); else for (let i = 0; i < 9; i++) { const u = i * 0.698, e = r * (0.86 + 0.20 * Math.sin(2 * u + b.zar) + 0.16 * Math.sin(3 * u + b.zar * 2.7)); c.lineTo(x + Math.cos(u) * e, y + Math.sin(u) * e); } c.fill(); c.globalAlpha = 1; }
}
