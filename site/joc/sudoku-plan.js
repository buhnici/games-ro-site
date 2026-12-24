// ==== Sudoku — varianta fără WebGL (v1, 24.12.2026) ====
// Aceleași fotografii și aceleași piese ca în ./sudoku-scena.js, compuse pe un canvas 2D. Masa și pânza se pun o singură dată, pe un canvas ascuns; la fiecare schimbare se pun la loc piesele.
// Față de scena WebGL lipsesc: tresărirea pânzei sub ac, plimbarea luminii și țesătura întărită sub vopsea (aici vopseaua numai înmulțește). Firul apare tot în ordinea împunsăturilor.
import { CAS, FOI, FUNDAL, LEMN, NASTURI, PETICE, RAZA_NASTURE, ROSU, VOPSEA, alege, centru, pixel, tigla, zoneVopsite } from "./sudoku-cadru.js?v=1";
import { foaieNote } from "./sudoku-creion.js?v=1";
import { cereImagine } from "./sudoku-imagini.js?v=1";
import { CUSUTE } from "./sudoku-miscare.js?v=1";

const panza = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, w), height: Math.max(1, h) });
/** Conturul din jurul unui nasture apăsat, în milimetri: umbra lui se stinge înăuntru, iar nasturele de pe diagonală rămâne afară. */
const FEREASTRA = [[-19.5, 19], [46, 19], [46, -18], [26, -18], [21, -22], [-19.5, -22]];

export async function creeazaPlan(canvas, M, { mobil = false } = {}) {
  const g = canvas.getContext("2d", { alpha: false }); if (!g) throw new Error("fără canvas 2D"); canvas.style.opacity = "0";
  const I = {}; let V = null, fund = null, murdar = true, foi = null, restul = false, dpr = 1, lum = null;
  /** Imaginea, dacă a venit; altfel null, iar când vine se desenează din nou. */
  const cere = (nume) => { if (!(nume in I)) { I[nume] = null; cereImagine(nume, (i) => { I[nume] = i; fund = null; murdar = true; }); } return I[nume]; };
  const deLumina = () => `lumina_${V.fundal === "lat" ? "lat" : "inalt"}.png`, deNasturi = (n = V.nasturi) => `nasturi_${n}.webp`;

  /** Atlasele, pregătite o dată: firul, umbra gata înmulțită (1,35) și ordinea împunsăturilor. */
  function pregateste() {
    if (foi) return foi; const f = {};
    for (const n of ["atlas", "semne"]) {
      const [fir, umbra, ordine] = ["fir", "umbra", "ordine"].map((q) => cere(`${n}_${q}.webp`)); if (!fir || !umbra || !ordine) return null;
      const w = fir.naturalWidth, h = fir.naturalHeight, c = panza(w, h), x = c.getContext("2d", { willReadFrequently: true }), u = panza(w, h), y = u.getContext("2d", { willReadFrequently: true }); x.drawImage(fir, 0, 0); y.drawImage(umbra, 0, 0, w, h);
      // umbra devine negru cu transparență: peste pânză dă exact pânză × umbră
      const d = y.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const m = Math.min(255, d.data[i] * 1.35); d.data[i] = d.data[i + 1] = d.data[i + 2] = 0; d.data[i + 3] = 255 - m; } y.putImageData(d, 0, 0);
      const o = panza(w, h).getContext("2d", { willReadFrequently: true }); o.drawImage(ordine, 0, 0, w, h); f[n] = { k: w / FOI[n][0], kh: h / FOI[n][1], fir: c, umbra: u, x, y, ordine: o, verde: null };
    }
    const v = panza(f.semne.fir.width, f.semne.fir.height), q = v.getContext("2d"); q.drawImage(f.semne.fir, 0, 0); q.globalCompositeOperation = "source-atop"; q.fillStyle = "rgba(38,112,72,.72)"; q.fillRect(0, 0, v.width, v.height); f.semne.verde = v;
    // foaia roșie: împunsăturile albastre, recolorate după luminozitate, cu aceeași curbă ca în scenă
    const A = f.atlas, z = A.x.getImageData(0, 0, A.fir.width, A.fir.height), T = ROSU.map(([m, p, a]) => Uint8ClampedArray.from({ length: 256 }, (_, y) => 255 * (m * (y / 255) ** p + a))); for (let i = 0; i < z.data.length; i += 4) if (z.data[i + 3]) { const y = Math.round(z.data[i] * 0.3 + z.data[i + 1] * 0.59 + z.data[i + 2] * 0.11); for (let c = 0; c < 3; c++) z.data[i + c] = T[c][y]; } A.rosu = panza(A.fir.width, A.fir.height); A.xr = A.rosu.getContext("2d", { willReadFrequently: true }); A.xr.putImageData(z, 0, 0);
    const n = foaieNote(), t = n.getContext("2d"); t.globalCompositeOperation = "source-in"; t.globalAlpha = 1; t.fillStyle = "rgba(42,39,42,.92)"; t.fillRect(0, 0, n.width, n.height); f.note = { k: n.width / 9, kh: n.height / 3, fir: n };
    return (foi = f);
  }
  /** Lumina locului, pentru fire: cât de tare bate acolo față de mijloc. */
  function lumina(x, y) { const i = cere(deLumina()); if (!i) return 1; if (!lum || lum.i !== i) { const c = panza(i.naturalWidth, i.naturalHeight).getContext("2d", { willReadFrequently: true }); c.drawImage(i, 0, 0); lum = { i, w: i.naturalWidth, d: c.getImageData(0, 0, i.naturalWidth, i.naturalHeight).data }; } const p = (t) => Math.max(0, Math.min(lum.w - 1, Math.round(((t + 116) / 232) * lum.w - 0.5))); return Math.max(0.55, Math.min(1.4, (lum.d[(p(-y) * lum.w + p(x)) * 4] / 255) * 1.5)); }
  const loc = (r) => { const k = V.L / V.tw, a = V.H / 2; return [(r[0] - V.u) * k + V.L / 2, a - (r[1] - V.v) * k, (r[2] - r[0]) * k, (r[1] - r[3]) * k]; };
  /** Masa, pânza goală, uneltele și nasturii neapăsați, gata compuse. */
  function masa() {
    if (fund) return fund; let i = cere(`fundal_${V.fundal}.webp`), nf = V.fundal; if (!i) { nf = Object.keys(FUNDAL).find((n) => I[`fundal_${n}.webp`]); if (!nf) return null; i = I[`fundal_${nf}.webp`]; }     // ecranul tocmai s-a rotit: până vine fotografia lui, cealaltă stă la locul ei adevărat
    const c = panza(canvas.width, canvas.height), x = c.getContext("2d"); x.scale(dpr, dpr); x.imageSmoothingQuality = "high"; const [a, b, w, h] = loc(FUNDAL[nf].uv), al = nf === V.fundal;
    if (al) { for (const [sx, sy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { x.save(); x.translate(a + w / 2 + sx * w, b + h / 2 + sy * h); x.scale(sx ? -1 : 1, sy ? -1 : 1); x.drawImage(i, -w / 2, -h / 2, w, h); x.restore(); } }
    else { const [lx, ly, lw, lh] = LEMN[nf], W = lw * w, H = lh * h; for (let r = 0; r * H < V.H; r++) for (let q = 0; q * W < V.L; q++) { x.save(); x.translate((q + (q & 1)) * W, (r + (r & 1)) * H); x.scale(q & 1 ? -1 : 1, r & 1 ? -1 : 1); x.drawImage(i, lx * i.naturalWidth, ly * i.naturalHeight, lw * i.naturalWidth, lh * i.naturalHeight, 0, 0, W + 0.5, H + 0.5); x.restore(); } }
    x.drawImage(i, a, b, w, h);
    let tot = true; for (const n of [...(V.unelte ? ["ac", "foarfece", "mosor"] : []), `nasturi_${V.nasturi}`]) { const p = cere(`${n}.webp`); if (p) x.drawImage(p, ...loc(PETICE[n])); else tot = false; } if (tot && al) fund = c; return c;
  }
  /** Căile vopselei: rândul, coloana și caseta, fără căsuța aleasă. */
  function vopseste(v) {
    const cale = (r) => { const p = new Path2D(); r.forEach((q, i) => p[i ? "lineTo" : "moveTo"](...pixel(V, ...q))); p.closePath(); return p; }, dr = (a, b, c, d) => [[a, d], [b, d], [b, c], [a, c]], zone = new Path2D(), afara = new Path2D(), [x, y] = centru(v.i), e = CAS / 2 - 0.6;
    for (const [a, b, c, d] of zoneVopsite(v.i)) zone.addPath(cale(dr(a + 0.45, b - 0.45, c + 0.45, d - 0.45))); afara.rect(0, 0, V.L, V.H); afara.addPath(cale(dr(x - e, x + e, y - e, y + e)));
    g.save(); g.clip(afara, "evenodd"); g.globalCompositeOperation = "multiply"; g.globalAlpha = v.k; g.fillStyle = `rgb(${VOPSEA.map((q) => Math.round(q * 255)).join()})`; g.fill(zone); g.restore();
  }
  /** O bucată din atlas cu firul cusut numai până la `p`. */
  function cusuta(F, x, y, w, h, p, rosu) { const f = (rosu ? F.xr : F.x).getImageData(x, y, w, h), u = F.y.getImageData(x, y, w, h), o = F.ordine.getImageData(x, y, w, h).data, t = p * 1.04 * 255; for (let i = 0; i < o.length; i += 4) { const k = Math.max(0, Math.min(1, (t + 5 - o[i]) / 10)); f.data[i + 3] *= k; u.data[i + 3] *= k; } const a = panza(w, h), b = panza(w, h); a.getContext("2d").putImageData(f, 0, 0); b.getContext("2d").putImageData(u, 0, 0); return [a, b]; }

  function picteaza() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); const w = Math.max(1, Math.round(V.L * dpr)), h = Math.max(1, Math.round(V.H * dpr)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; fund = null; }
    const m = masa(); g.setTransform(1, 0, 0, 1, 0, 0); if (!m) { g.fillStyle = "#3a2716"; g.fillRect(0, 0, w, h); return; } g.drawImage(m, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); canvas.style.opacity = "";
    /* nasturii: apăsați, atinși de mouse sau terminați */
    const mm = Math.abs(pixel(V, 1, 0)[0] - pixel(V, 0, 0)[0]), P = PETICE[`nasturi_${V.nasturi}`], L = loc(P);
    NASTURI[V.nasturi].forEach(([x, y], i) => {
      const b = M.apas[i], [px, py] = pixel(V, x, y, 5), a = b.k > 0 && restul && cere(`nasturi_${V.nasturi}_apasat_${i & 1}.webp`); if (a) { g.save(); g.beginPath(); for (const [a, b] of FEREASTRA) g.lineTo(px + a * mm, py - b * mm); g.clip(); g.globalAlpha = b.k; g.drawImage(a, ...L); g.restore(); }
      const k = b.stins ? `rgba(58,56,60,${0.62 * b.stins})` : b.viu > 0 && b.k < 1 ? `rgba(255,255,255,${0.1 * b.viu * (1 - b.k)})` : null; if (k) { g.fillStyle = k; g.beginPath(); g.arc(px, py, RAZA_NASTURE * mm, 0, 7); g.fill(); }
    });
    M.vopsele.forEach(vopseste);
    const F = pregateste(); if (!F) return; g.imageSmoothingQuality = "high";
    for (const p of M.lista) {
      if (p.asteapta > 0 && p.p === 0) continue; const [f, tx, ty, [a, b, c, d], k, gros] = tigla(p.fel, p.v, p.k), Q = F[f], q = Q.k, { x, y } = p, cs = Math.cos(p.rot), sn = Math.sin(p.rot), gx = gros?.[0] || 1, gy = gros?.[1] || 1;
      const pe = (X, Y) => pixel(V, x + X * gx * cs - Y * gy * sn, y + X * gx * sn + Y * gy * cs), [ox, oy] = pe(a, d), [ux, uy] = pe(b, d), [vx, vy] = pe(a, c), sx = tx * q, sy = ty * Q.kh, sw = (b - a) * k * q, sh = (d - c) * k * Q.kh;
      g.save(); g.transform((ux - ox) / sw, (uy - oy) / sw, (vx - ox) / sh, (vy - oy) / sh, ox, oy); g.globalAlpha = p.alfa;
      if (f === "note") g.drawImage(Q.fir, sx, sy, sw, sh, 0, 0, sw, sh);
      else {
        const verde = p.fel === "verde_o" || p.fel === "verde_v", rosu = p.fel === "gresit"; let fir = verde ? Q.verde : rosu ? Q.rosu : Q.fir, umbra = Q.umbra, X = sx, Y = sy; if (CUSUTE.has(p.fel) && p.p < 1) { [fir, umbra] = cusuta(Q, Math.round(sx), Math.round(sy), Math.ceil(sw), Math.ceil(sh), p.p, rosu); X = Y = 0; }
        g.drawImage(umbra, X, Y, sw, sh, 0, 0, sw, sh); const l = lumina(x, y) * p.ton; if (Math.abs(l - 1) > 0.02 && "filter" in g) g.filter = `brightness(${l.toFixed(2)})`; g.drawImage(fir, X, Y, sw, sh, 0, 0, sw, sh);
      }
      g.restore();
    }
    const [z, t] = M.banda; if (t > 0) { const [x0, y0] = pixel(V, z - 60, -60), [x1, y1] = pixel(V, z + 60, 60), r = g.createLinearGradient(x0, y0, x1, y1); r.addColorStop(0, "rgba(255,214,150,0)"); r.addColorStop(0.5, `rgba(255,214,150,${0.5 * t})`); r.addColorStop(1, "rgba(255,214,150,0)"); g.save(); g.globalCompositeOperation = "soft-light"; g.fillStyle = r; g.fillRect(0, 0, V.L, V.H); g.restore(); }
  }
  return {
    treapta: "plan", marime(v) { V = v; fund = null; murdar = true; },
    async gata() { const n = [`fundal_${V.fundal}.webp`, deNasturi(), "lumina_inalt.png", "lumina_lat.png", ...["atlas", "semne"].flatMap((n) => ["fir", "umbra", "ordine"].map((q) => `${n}_${q}.webp`))]; n.forEach(cere); await Promise.all(n.map((q) => cereImagine(q, null, true))); fund = null; murdar = true; return true; },
    restul() { if (!V) return; if (mobil && !restul) setTimeout(() => cere(deNasturi(alege(V.H, V.L).nasturi)), 2500); restul = true; for (const k of [0, 1]) cere(`nasturi_${V.nasturi}_apasat_${k}.webp`); },
    get nasturi() { return !V || !!cere(deNasturi()); },
    get intreg() { return this.nasturi && !!cere(deLumina()) && Object.keys(FUNDAL).some((n) => I[`fundal_${n}.webp`]); },
    cadru(dt, viu) { if (!V) return false; const are = this.intreg; if (viu || murdar) { murdar = false; picteaza(); } return are; },
    pierdut() {}, murdareste() { murdar = true; }, cost: () => 0, fixeaza() {}, info: () => ({ treapta: "plan", placa: "canvas 2D", piese: M.piese.size, fel: V?.fel }),
  };
}
