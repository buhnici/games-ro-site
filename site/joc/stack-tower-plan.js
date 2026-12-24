// ==== Stack Tower — varianta plană (v1, 24.12.2026) ====
// Aceleași straturi, aceleași grinzi, aceeași încadrare și aceeași mișcare ca în 3D, desenate pe un canvas 2D. Decorul de aici e și prima imagine a paginii, cât se pregătește scena 3D.
// Fețele de lemn se luminează o singură dată, la sosire, din aceleași foi (culoare și relief) și cu aceeași curbă ca shaderul din stack-tower-grinda.js.
import * as C from "./stack-tower-cadru.js?v=1";
import { ESENTE, PRIMELE, TREAPTA, URMATOARELE } from "./stack-tower.js?v=1";
import { CAPAT, cuTermen, imagine, lutDeRezerva, staruie, STRATURI_LARGI, STRATURI_START, STRATURI_SUS } from "./stack-tower-imagini.js?v=1";

const css = (c, a = 1) => `rgba(${c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)).join(",")},${a})`, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), foaie = (l, h) => Object.assign(document.createElement("canvas"), { width: l, height: h });

/* ─── Decorul ─── */
export function creeazaDecor() {
  // `ecran` = setul care se vede; cel cerut de altă formă a scenei îi ia locul numai întreg. Ce sosește mai târziu apare lin, din 0 în 1 (`ap`).
  let ecran = { s: "telefon", im: {} }, im = ecran.im, cerut = null, larg = null, latim = false, umbra = null, umbraN = -1, umbraP = null, seara = null, searaN = -1;
  const TOATE = [...STRATURI_START, ...STRATURI_SUS], ap = Object.fromEntries(TOATE.map((k) => [k, 0]));
  const leaga = () => { im = latim ? larg : ecran.im; umbra = null; umbraN = -1; D.nr++; };
  const D = {
    get set() { return ecran.s; }, get larg() { return cerut === "telefon" && !!larg; }, nr: 0, lin: false,
    /** Cere straturile formei de acum; `sus` = și cele din nori. Se împlinește când au venit toate câte pot veni; cu `viu`, cele pierdute se cer din nou până sosesc. */
    async cere(s, sus, viu) {
      cerut = s; if (s !== "telefon" && larg) { latim = false; larg = null; leaga(); } const n = ecran.s === s ? ecran : { s, im: {} }, care = [...STRATURI_START, ...(sus ? STRATURI_SUS : [])], al = () => cerut === s;
      const pune = async (k) => { if (n.im[k]) return; const i = await imagine(`${k}-${s}`); if (n.im[k]) return; n.im[k] = i; if (n === ecran) { ap[k] = D.lin ? 0 : 1; if (!latim) leaga(); } };
      await Promise.allSettled(care.map(pune)); if (!al()) return; if (n !== ecran) { ecran = n; for (const k of TOATE) ap[k] = n.im[k] ? 1 : 0; leaga(); } if (viu) staruie(care.filter((k) => !n.im[k]), pune, () => al() && viu());
    },
    /** Pe telefon, pentru cadrul îndepărtat de la sfârșit: vezi scena 3D. */
    cereLarg(viu) { const w = {}, al = () => viu() && cerut === "telefon", nume = Object.keys(STRATURI_LARGI); staruie(nume, async (k) => { w[k] = await imagine(STRATURI_LARGI[k]); }, al).then(() => { if (al() && nume.every((k) => w[k])) larg = w; }); },
    /** Trece timpul pentru straturile sosite târziu; adevărat cât mai apare vreunul. */
    pas(dt) { let da = false; for (const k of TOATE) if (ecran.im[k] && ap[k] < 1) { ap[k] = Math.min(1, ap[k] + dt / 0.9); da = true; } return da; },
    /** Straturile din spatele turnului (`fata: false`) sau din fața lui. `g` desenează în pixeli de pagină. */
    deseneaza(g, K0, u, { fata = false, turn = 1, n = 0, timp = 0 } = {}) {
      if (latim !== !!(K0.larg && larg)) { latim = !latim; leaga(); } const Lf = latim ? C.SETURI.calculator : C.SETURI[ecran.s], kL = Math.min(1, Lf / K0.lat), K = kL < 1 ? { ...K0, m: K0.m * kL, stanga: K0.stanga * kL, sus: K0.sus * kL } : K0;   // cât stau pe ecran straturile celuilalt set: mărite la fel pe lat și pe înalt
      const { m, l, h } = K, x = (-Lf / 2 - K.stanga) / m, lat = Lf / m, vad = (k) => (latim ? 1 : ap[k]);
      const strat = (k, [dz, sc = 1, a0 = 1], { jos = false, zh = 5.2, mare = 1 } = {}) => {
        const i = im[k], a = a0 * vad(k); if (!i || a <= 0.003) return; const [z0, z1] = C.STRATURI[k], la = (z) => (K.sus - (sc === 1 && mare === 1 ? z + dz : zh + dz + (z - zh) * sc)) / m, y1 = la(z1), y0 = la(z0), w = lat * mare, xx = x + (lat - w) / 2;
        g.globalAlpha = clamp(a, 0, 1); if (y0 > -2 && y1 < h + 2) g.drawImage(i, xx, y1, w, y0 - y1); if (jos && y0 < h) g.drawImage(i, 0, i.naturalHeight - 2, i.naturalWidth, 1, xx, y0 - 1, w, h - y0 + 2); g.globalAlpha = 1;
      };
      const umple = (c, a) => { if (a > 0.003) { g.fillStyle = css(c, a); g.fillRect(0, 0, l, h); } }, noapte = (c) => { if (u.noapte > 0.004) { g.globalCompositeOperation = "multiply"; umple(c.map((x) => 1 - u.noapte * x), 1); g.globalCompositeOperation = "source-over"; } };
      if (!fata) {
        const acum = vad("cer-nori") * (1 - u.cer[2] * (1 - vad("cer"))); if (acum < 1) { const gr = g.createLinearGradient(0, 0, 0, h), zi = u.cer[2] > 0.5; gr.addColorStop(0, zi ? "#b3b0c2" : "#383f55"); gr.addColorStop(1, zi ? "#b0a6ab" : "#87808c"); g.fillStyle = gr; g.fillRect(0, 0, l, h); }   // cerul, cât nu a sosit
        const i = acum > 0 && im["cer-nori"]; if (i) { g.globalAlpha = acum; const [z0, z1] = C.STRATURI["cer-nori"], y1 = (K.sus - z1 - u.cerNori[0]) / m; if (y1 > 0) g.drawImage(i, 0, 0, i.naturalWidth, 1, x, 0, lat, y1 + 1); g.globalAlpha = 1; strat("cer-nori", u.cerNori, { jos: true }); } strat("cer", u.cer, { jos: true });
        if (u.plafon[2] > 0.003 && im.plafon) { const [dz, k, a0] = u.plafon, a = a0 * vad("plafon"), y = (K.sus - (dz + (10 - 5.2) * k)) / m; g.globalAlpha = a; g.fillStyle = css(C.PLIN_DE_NOR); if (y > 0) g.fillRect(0, 0, l, y + 1); g.globalAlpha = 1; strat("plafon", [dz - 5.2, k, a0]); }
        strat("dealuri", u.dealuri, { jos: true });
        if (u.val > 0 || u.scame > 0) { const v = clamp(u.val * 0.9 + (1 - u.val * 0.9) * 0.45 * u.scame, 0, 1); umple(C.CEATA.map((x) => x + 0.02), v * 0.86); strat("nori", [0.2 * (24 - n) + 0.65 - 0.65, 2.2, v * 0.42], { jos: true, zh: -0.65, mare: 2.2 }); }
        strat("nori", [u.nori[0] - 3.05, u.nori[1], u.nori[2] * (1 - 0.75 * u.val)], { jos: true, zh: 3.05 }); const jos = 1 - 0.85 * u.val; strat("livada", [u.livada[0], 1, jos]); if (vad("curte") < 1) { const y = (K.sus - 2.2 - u.curte[0]) / m; g.globalAlpha = jos; g.fillStyle = "#685725"; if (y < h) g.fillRect(0, y, l, h - y); g.globalAlpha = 1; } strat("curte", [u.curte[0], 1, jos]);
        if (im.umbra && jos > 0.2 && u.curte[0] > -4) { const p = petUmbra(turn), [z0, z1] = C.STRATURI.umbra; if (p) { g.globalCompositeOperation = "multiply"; g.globalAlpha = jos; g.drawImage(p, x, (K.sus - z1 - u.curte[0]) / m, lat, (z1 - z0) / m); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }
        noapte(C.NOAPTE);
        if (u.noapte > 0.08) {   // stele rare, numai pe jumătatea de sus a cerului
          const q = clamp((u.noapte - 0.08) / 0.26, 0, 1); for (let i = 0; i < 54; i++) { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 37.1) * 9631.3, fx = a - Math.floor(a), fz = b - Math.floor(b), y = (K.sus - 2.9 - fz * 9 - u.cerNori[0]) / m, m3 = ((i * 29) % 17) / 17; if (y < 0 || y > h * 0.5) continue; const r = 0.7 + 0.5 * m3 + 0.9 * m3 ** 4, x = (fx - 0.5) * lat + l / 2, al = (0.45 + 0.5 * m3) * q * (1 - clamp((y / h - 0.3) / 0.2, 0, 1)); g.fillStyle = i % 4 ? `rgba(214,226,255,${al})` : `rgba(255,238,212,${al})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (m3 > 0.8) { g.globalAlpha = 0.16 * q; g.beginPath(); g.arc(x, y, r * 2.8, 0, 7); g.fill(); g.globalAlpha = 1; } }
        }
      } else {
        if (u.fuior[2] > 0.003 && im.fuior) { const zi = im.fuior; if (u.noapte > 0.01) im.fuior = innoptat(zi, u.noapte); strat("fuior", u.fuior, { jos: true }); im.fuior = zi; }
        const f = C.treapta(17.5, 20.5, n) * (1 - C.treapta(25.5, 28, n)); if (f > 0) for (let i = 0; i < 70; i++) { const a = Math.sin(i * 12.99) * 43758.5, b = Math.sin(i * 78.23) * 23421.6, fx = a - Math.floor(a), fy = b - Math.floor(b), r = 0.5 + ((i * 5) % 4) * 0.25; g.fillStyle = `rgba(255,244,230,${(0.2 + ((i * 3) % 5) * 0.09) * f})`; g.beginPath(); g.arc((((fx * l + timp * (12 + (i % 5) * 4)) % l) + l) % l, (((fy * h + timp * (20 + (i % 7) * 5) + n * 60) % h) + h) % h, r, 0, 7); g.fill(); }
        umple(C.CEATA, 0.16 * u.val);
      }
    },
  };
  /** Fuiorul de noapte: aceeași imagine, colorată o dată la câte o treaptă de întuneric. */
  function innoptat(i, k) {
    const n = Math.round(k * 40); if (n === searaN && seara?.din === i) return seara; const w = i.naturalWidth, hh = i.naturalHeight, c = foaie(w, hh), g = c.getContext("2d"); g.drawImage(i, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = css(C.NOAPTE_FUIOR.map((x) => 1 - k * x)); g.fillRect(0, 0, w, hh); g.globalCompositeOperation = "destination-in"; g.drawImage(i, 0, 0); c.naturalWidth = w; c.naturalHeight = hh; c.din = i; seara = c; searaN = n; return c;
  }
  /** Umbra turnului pe iarbă crește cu el: masca spune de la ce nivel încolo e umbrit fiecare punct. */
  function petUmbra(n) {
    if (umbraN === n) return umbraP; const i = im.umbra, w = Math.round(i.naturalWidth), hh = Math.round(i.naturalHeight); if (!umbra) { const c = foaie(w, hh), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); umbra = g.getImageData(0, 0, w, hh); umbraP = foaie(w, hh); }
    const g = umbraP.getContext("2d"), o = g.createImageData(w, hh), s = umbra.data, d = o.data, c = C.UMBRA.map((x) => (1 - x) * 255); for (let k = 0; k < s.length; k += 4) { const a = s[k + 3]; if (!a) continue; const v = clamp(n - (s[k] / 255) * 41 + 1, 0, 1); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = a * v; } g.putImageData(o, 0, 0); umbraN = n; return umbraP;
  }
  return D;
}

/* ─── Lemnul gata luminat ─── */
/** Curba din lut.webp, citită ca tabel: aceleași intrări logaritmice ca în shader. */
function curba(img) { const g = foaie(1024, 32).getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, 1024, 32).data; const t = new Float32Array(4096); for (let i = 0; i < 4096; i++) t[i] = clamp(((Math.log2(Math.max(i / 1024, 1e-6)) + 9) / 13.5) * 31, 0, 31); const f = (x) => t[Math.min(4095, (x * 1024) | 0)];
  return (r, v, b, o, k) => { const R = f(r), V = f(v), B = f(b), r0 = R | 0, v0 = V | 0, b0 = Math.min(30, B | 0), fr = R - r0, fb = B - b0, fv = V - v0, la = (x, y, z, c) => d[((31 - Math.min(31, y)) * 1024 + z * 32 + Math.min(31, x)) * 4 + c]; for (let c = 0; c < 3; c++) { const p = (z) => { const a = la(r0, v0, z, c), e = la(r0 + 1, v0, z, c), g1 = la(r0, v0 + 1, z, c), h = la(r0 + 1, v0 + 1, z, c); return (a + (e - a) * fr) * (1 - fv) + (g1 + (h - g1) * fr) * fv; }; o[k + c] = p(b0) * (1 - fb) + p(b0 + 1) * fb; } o[k + 3] = 255; };
}
/** Cât primește o suprafață de la soare și de la cer, jos în livadă și sus deasupra norilor: aceleași numere ca în stack-tower-grinda.js, pentru cele trei fețe care se văd. */
const LUMINI = [{ soare: [-0.689, -0.578, 0.438], c: [8, 5.76, 3.52], cer: { fata: [1.02, 1.03, 1.15], sus: [1.35, 1.28, 1.42], capat: [1.55, 1.3, 1.24] } }, { soare: [-0.761, -0.595, 0.259], c: [7, 4.06, 2.24], cer: { fata: [1.6, 1.74, 2.1], sus: [1.35, 1.28, 1.42], capat: [1.7, 1.6, 1.88] } }];
/** Se lucrează pe felii: în partidă numai câteva milisecunde după fiecare cadru, ca sosirea unei esențe să nu oprească bucata din cârlig. */
async function lumineaza(cul, nor, capete, lut, { capat = 1, grabit = () => true } = {}) {
  let t0 = performance.now(); const rasufla = async (tot) => { const g = grabit(); if (!tot && performance.now() - t0 < (g ? 30 : 4)) return; await new Promise((r) => (g || document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0)))); t0 = performance.now(); };
  const W = cul.naturalWidth, H = cul.naturalHeight, ia = (i, w, h) => { const g = foaie(w, h).getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }, cw = 256, ch = Math.round((256 * capete.naturalHeight) / capete.naturalWidth), p = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2)), gata = [];
  await rasufla(true); const A = ia(cul, W, H); await rasufla(true); const N = ia(nor, W, H); await rasufla(true); const E = ia(capete, cw, ch); await rasufla(true);
  for (const { soare: s, c, cer } of LUMINI) {
    const F = foaie(W, H), g = F.getContext("2d"), o = g.createImageData(W, H), q = o.data, fata = Math.round((1 - (2 * 307) / 1024) * H);        // rândurile de jos: cele două fețe; cele de sus: partea de deasupra
    for (let y = 0; y < H; y++) { if (y % 4 === 0) await rasufla(); const f = y >= fata, e = f ? cer.fata : cer.sus; for (let x = 0; x < W; x++) { const k = (y * W + x) * 4, nx = N[k] / 127.5 - 1, ny = N[k + 1] / 127.5 - 1, nz = N[k + 2] / 127.5 - 1, nl = Math.max(0, f ? s[0] * nx - s[1] * nz + s[2] * ny : s[0] * nx + s[1] * ny + s[2] * nz) / Math.PI; lut(p[A[k]] * (nl * c[0] + e[0] / Math.PI) + 0.004, p[A[k + 1]] * (nl * c[1] + e[1] / Math.PI) + 0.004, p[A[k + 2]] * (nl * c[2] + e[2] / Math.PI) + 0.004, q, k); } }
    await rasufla(true); g.putImageData(o, 0, 0); await rasufla(true); const K = foaie(cw, ch), gk = K.getContext("2d"), ok = gk.createImageData(cw, ch); for (let k = 0; k < E.length; k += 4) { if (k % (cw * 16) === 0) await rasufla(); lut(p[E[k]] * capat * cer.capat[0] / Math.PI + 0.02, p[E[k + 1]] * capat * cer.capat[1] / Math.PI + 0.02, p[E[k + 2]] * capat * cer.capat[2] / Math.PI + 0.02, ok.data, k); } gk.putImageData(ok, 0, 0); gata.push({ F, K });
  }
  return gata;
}

export function creeazaPlan(canvas, { miscare: M, laPanou = () => ({}), redus = false } = {}) {
  const g = canvas.getContext("2d"), D = creeazaDecor(), lemne = new Map(), sosite = []; let l = 2, h = 2, activ = true, vazut = "", K = null, nr = 0, nrT = 0, cald = false, noapte = 0, lut = null; const viu = () => activ;
  const adu = async (e) => { if (lemne.has(e)) return; const c = e === "crestat", [cu, no, ca] = await Promise.all([imagine(`lemn-${e}-culoare`), imagine(`lemn-${e}-normale`), imagine(`lemn-${c ? "cires" : e}-capete`)]); if (!activ || lemne.has(e)) return; const [jos, sus] = await lumineaza(cu, no, ca, lut, { capat: CAPAT[e][1], grabit: () => !cald }); if (!activ || lemne.has(e)) return; lemne.set(e, { jos, sus }); if (!sosite.includes(e)) sosite.push(e); nr++; };
  const cadrul = () => C.cadruAcum(l, h, laPanou() || {}, M.final, M.ridica);
  const lemnul = (b) => lemne.get(b.crestat ? "crestat" : b.esenta) || lemne.values().next().value;
  /** Un punct (x, y în adâncime, z) în pixeli: aceeași perspectivă ca în 3D. */
  const loc = (x, y, z, s) => { const k = C.APARAT.fata / (C.APARAT.fata + y), xx = C.APARAT.x + (x - C.APARAT.x) * k, zz = C.APARAT.z + (z - s - C.APARAT.z) * k; return [(xx - K.stanga) / K.m, (K.sus - zz) / K.m]; };
  /** Bucata x0…x1 cu fața în (x, z): fața, partea de sus și capătul din dreapta. `kk` = cât e lumina de sus. */
  function grinda(b, x0, x1, z, s, kk, { y = 0, sus = true, sub = null } = {}) {
    const e = lemnul(b), L = b.m1 - b.m0, u0 = b.fel.u * Math.max(0, 3 - L - 0.02) + (b.taie || 0), A = C.ADANC, H = C.INALT, P = (x, yy, zz) => loc(x, y + yy, zz, s), v = kk > 0.5 ? e.sus : e.jos, F = v.F, W = F.width, HH = F.height, r = (307 / 1024) * HH, w = x1 - x0;
    const [ax, ay] = P(x0, 0, z + H), [bx, by] = P(x1, 0, z), fy = HH - r * ((b.crestat ? 0 : b.fel.fata) + 1), og = b.fel.oglinda, sx = ((og ? 3 - u0 - w : u0) / 3) * W, sw = (w / 3) * W;
    const pune = (yf, hf, x, yy, ww, hh) => { if (og) { g.save(); g.translate(x + ww, yy); g.scale(-1, 1); g.drawImage(F, sx, yf, sw, hf, 0, 0, ww, hh); g.restore(); } else g.drawImage(F, sx, yf, sw, hf, x, yy, ww, hh); };
    if (sus) { const [cx, cy] = P(x0, A, z + H), [dx] = P(x1, A, z + H); if (ay - cy > 0.4) { g.save(); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, ay); g.lineTo(dx, cy); g.lineTo(cx, cy); g.closePath(); g.clip(); g.transform(1, 0, (cx - ax) / (cy - ay), 1, ax - (ay * (cx - ax)) / (cy - ay), 0); pune(2, HH * 0.4 - 4, 0, cy, bx - ax + 2, ay - cy); g.restore(); } }
    const [ex, ey] = P(x1, A, z + H), [, ez] = P(x1, A, z); if (ex > bx + 0.3) { g.save(); g.beginPath(); g.moveTo(bx - 0.4, ay); g.lineTo(ex, ey); g.lineTo(ex, ez); g.lineTo(bx - 0.4, by); g.closePath(); g.clip(); const q = v.K, nou = b.proaspat?.[1] ? 0 : 0.5; g.drawImage(q, 4, q.height * nou + 3, q.width / 2 - 8, q.height / 2 - 6, bx - 0.5, Math.min(ay, ey) - 1, ex - bx + 1, Math.max(by, ez) - Math.min(ay, ey) + 2); g.restore(); }
    pune(fy + 0.5, r - 1, ax, ay, bx - ax, by - ay + 0.4); g.fillStyle = "rgba(10,6,4,.82)"; if (sub) {   // rostul: muchia cioplită cu barda nu e dreaptă, iar vecinele nu au aceleași valuri
      const n = Math.max(2, Math.ceil(w / 0.055)), q = (i) => { const v = Math.sin((x0 * 9 + i * 0.36) * 1.9 + b.n * 2.7) * 0.6 + Math.sin(i * 1.13 + b.n * 5.1) * 0.4; return (0.002 + 0.0085 * v * v) / K.m; }; g.beginPath(); g.moveTo(ax, by + 0.0035 / K.m); for (let i = 0; i <= n; i++) g.lineTo(ax + ((bx - ax) * i) / n, by - Math.max(0.5, q(i))); g.lineTo(bx, by + 0.0035 / K.m); g.fill();
    } g.fillStyle = "rgba(255,225,180,.10)"; g.fillRect(ax, ay, bx - ax, 0.7);
    if (noapte > 0.004) { const [cx, cy] = P(x0, A, z + H); g.fillStyle = `rgba(4,6,20,${0.36 * noapte})`; g.beginPath(); g.moveTo(ax, by); g.lineTo(ax, ay); g.lineTo(cx, Math.min(ay, cy)); g.lineTo(ex, Math.min(ay, ey)); g.lineTo(ex, ez); g.lineTo(bx, by); g.fill(); } return { ax, ay, bx, by };
  }
  function funii(xc, zs, hl, dx, lean, s) {
    const P = (x, z) => loc(x, 0.4, z, s), gros = 0.025 / K.m, linie = (a, b, w = gros) => { g.lineCap = "round"; g.lineWidth = w + 0.8; g.strokeStyle = "#4a3219"; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.lineWidth = w; g.strokeStyle = "#a9834f"; g.stroke(); g.setLineDash([w * 0.9, w * 1.1]); g.lineCap = "butt"; g.lineWidth = w * 0.55; g.strokeStyle = "#d9ba86"; g.stroke(); g.setLineDash([]); };
    const c = P(xc + dx, zs + 0.29); for (const q of [-1, 1]) { const a = P(xc + q * hl * 0.6, zs + 0.03); linie(a, c); linie([a[0] + (c[0] - a[0]) * 0.12, a[1] + (c[1] - a[1]) * 0.12], [a[0] + (c[0] - a[0]) * 0.3, a[1] + (c[1] - a[1]) * 0.3], gros * 2); }
    for (const q of [-1, 1]) { const a = P(xc + dx + q * 0.035, zs + 0.66), b = P(xc + dx + q * 0.035 + lean * 7, zs + 7); linie(a, b); }
    const [px, py] = P(xc + dx, zs + 0.58), r = 0.095 / K.m; g.strokeStyle = "#2b2019"; g.lineWidth = 0.024 / K.m; g.beginPath(); g.moveTo(px, py); g.lineTo(c[0], c[1] - r * 0.6); g.stroke(); g.beginPath(); g.arc(c[0], c[1] - r * 0.15, r * 0.42, -1.2, 2.6); g.stroke(); g.fillStyle = "#3b2b1e"; g.beginPath(); g.ellipse(px, py, r * 0.62, r, 0, 0, 7); g.fill(); g.fillStyle = "#a07c55"; g.beginPath(); g.ellipse(px + r * 0.12, py, r * 0.46, r * 0.9, 0, 0, 7); g.fill(); g.fillStyle = "#33261c"; g.fillRect(px + r * 0.08, py - r, r * 0.14, r * 2); g.beginPath(); g.arc(px + r * 0.14, py, r * 0.17, 0, 7); g.fill();
  }
  /* ─── Ce cade și ce e pe iarbă ─── */
  const SOARE = LUMINI[0].soare, infasoara = (P) => { const q = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), j = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...j(q), ...j(q.reverse())]; }, drum = (P) => P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  /** O cutie întoarsă oricum: fețele care se văd, fiecare cu desenul ei, în aceeași perspectivă ca turnul. */
  function cutia(c, s, kk) {
    const e = lemnul(c), v = kk > 0.5 ? e.sus : e.jos, F = v.F, W = F.width, HH = F.height, r = (307 / 1024) * HH, og = c.fel.oglinda, u0 = c.fel.u * Math.max(0, 3 - (c.m1 - c.m0) - 0.02) + c.x0 - c.m0, sx = ((og ? 3 - u0 - c.w : u0) / 3) * W, sw = (c.w / 3) * W, X = c.w / 2, Y = C.ADANC / 2, H = C.INALT / 2, [ca, cb, cc] = [c.u[0], -c.u[1], c.u[2]].map(Math.cos), [sa, sb, sc] = [c.u[0], -c.u[1], c.u[2]].map(Math.sin);
    const rot = (x, y, z) => { const y1 = y * ca - z * sa, z1 = y * sa + z * ca, x2 = x * cb + z1 * sb, z2 = -x * sb + z1 * cb; return [x2 * cc - y1 * sc, x2 * sc + y1 * cc, z2]; }, P = [c.p[0], c.p[1] + Y, c.p[2]], lum = (n) => 0.42 + 0.95 * Math.max(0, n[0] * SOARE[0] + n[1] * SOARE[1] + n[2] * SOARE[2]);
    const k = (n) => [v.K, 4, v.K.height * (n ? 0 : 0.5) + 3, v.K.width / 2 - 8, v.K.height / 2 - 6], fy = (q) => HH - r * (q + 1) + 0.5, f = c.crestat ? 0 : c.fel.fata;
    // normala, colțul de unde începe desenul, cele două laturi, bucata din foaie, cum era luminată la sosire
    for (const [n, o, U, V, im, din] of [[[0, -1, 0], [-X, -Y, H], [2 * X, 0, 0], [0, 0, -2 * H], [F, sx, fy(f), sw, r - 1], [0, -1, 0]], [[0, 1, 0], [X, Y, H], [-2 * X, 0, 0], [0, 0, -2 * H], [F, sx, fy(1 - f), sw, r - 1], [0, -1, 0]], [[0, 0, 1], [-X, Y, H], [2 * X, 0, 0], [0, -2 * Y, 0], [F, sx, 2, sw, HH * 0.4 - 4], [0, 0, 1]], [[0, 0, -1], [-X, -Y, -H], [2 * X, 0, 0], [0, 2 * Y, 0], [F, sx, 2, sw, HH * 0.4 - 4], [0, 0, 1]], [[1, 0, 0], [X, -Y, H], [0, 2 * Y, 0], [0, 0, -2 * H], k(c.proaspat[1]), null], [[-1, 0, 0], [-X, Y, H], [0, -2 * Y, 0], [0, 0, -2 * H], k(c.proaspat[0]), null]]) {
      const N = rot(...n), m = P.map((x, i) => x + N[i] * (n[0] ? X : n[1] ? Y : H)); if (N[0] * (C.APARAT.x - m[0]) + N[1] * (-C.APARAT.fata - m[1]) + N[2] * (C.APARAT.z + s - m[2]) <= 0) continue;
      const pe = (a, b) => { const q = rot(...o.map((x, i) => x + U[i] * a + V[i] * b)); return loc(P[0] + q[0], P[1] + q[1], P[2] + q[2], s); }, A = pe(0, 0), B = pe(1, 0), D1 = pe(0, 1), E = pe(1, 1), L = lum(N) / (din ? lum(din) : 0.62), oglindit = og && im[0] === F;
      g.save(); g.beginPath(); drum([A, B, E, D1]); g.lineJoin = "round"; g.clip(); g.transform((B[0] - A[0]), (B[1] - A[1]), (D1[0] - A[0]), (D1[1] - A[1]), A[0], A[1]); if (oglindit) { g.translate(1, 0); g.scale(-1, 1); } g.drawImage(...im, -0.02, -0.02, 1.04, 1.04); g.restore();
      g.beginPath(); drum([A, B, E, D1]); g.closePath(); if (L < 0.98) { g.fillStyle = `rgba(12,7,4,${Math.min(0.72, (1 - L) * 0.85)})`; g.fill(); } else if (L > 1.02) { g.globalCompositeOperation = "soft-light"; g.fillStyle = `rgba(255,232,196,${Math.min(0.85, (L - 1) * 0.8)})`; g.fill(); g.globalCompositeOperation = "source-over"; } if (noapte > 0.004) { g.fillStyle = `rgba(4,6,20,${0.36 * noapte})`; g.fill(); }
      if (N[2] > 0.7) { g.strokeStyle = "rgba(255,234,200,.28)"; g.lineWidth = Math.max(0.7, 0.008 / K.m); g.beginPath(); drum([D1, E]); g.stroke(); }   // muchia tocită prinde lumina
    }
  }
  /** Firele de iarbă ridicate peste muchia de jos a unei bucăți așezate pe pământ. */
  function fire(b) {
    const co = Math.cos(b.q), si = Math.sin(b.q), col = (x, y) => [b.x + x * co - y * si, b.y + x * si + y * co], Q = [[-b.hx, b.hy], [-b.hx, -b.hy], [b.hx, -b.hy], [b.hx, b.hy]].map((q) => col(...q)); let k = b.c.id * 31; const hz = () => { const v = Math.sin(++k * 127.1) * 43758.5; return v - Math.floor(v); }; g.lineCap = "round";
    for (let i = 0; i < 3; i++) { const [x0, y0] = Q[i], [x1, y1] = Q[i + 1], nx = y1 - y0, ny = x0 - x1; if (nx * (C.APARAT.x - (x0 + x1) / 2) + ny * (-C.APARAT.fata - (y0 + y1) / 2) >= 0 === (i === 9)) continue; const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 0.021); for (let j = 0; j < n; j++) { const t = (j + hz()) / n, smoc = Math.max(0, Math.sin(t * L * 9 + b.c.id)) , r = hz(); if (hz() > 0.35 + 0.5 * smoc) continue; const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, H = 0.012 + 0.02 * r + 0.075 * smoc * r * r, a = loc(x, y, C.PAMANT - 0.004, 0), v = loc(x + (hz() - 0.5) * H * 1.3, y, C.PAMANT + H, 0); g.strokeStyle = hz() < 0.6 ? "#4a4319" : "#7d6a31"; g.lineWidth = Math.max(0.55, 0.005 / K.m); g.beginPath(); g.moveTo(...a); g.lineTo(...v); g.stroke(); } }
  }
  function cazutele(s, kk, de, la) {
    const J = M.jos(), jos = J.filter((b) => s < 1.2 && b.z0 < 1.5), sol = C.PAMANT, colt = (b, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * b.hx, y = j * b.hy, co = Math.cos(b.q), si = Math.sin(b.q); return [b.x + x * co - y * si, b.y + x * si + y * co, z]; });
    if (jos.length) {   // umbrele de pe iarbă: întâi cea lungă, a soarelui, toate într-un singur contur, apoi dunga îngustă și închisă de la atingere
      g.globalCompositeOperation = "multiply"; g.beginPath(); for (const b of jos) { const pe = (z) => colt(b, z).map(([x, y]) => { const t = (z - sol) / SOARE[2]; return loc(x - SOARE[0] * t, y - SOARE[1] * t, sol, s); }); drum(infasoara([...pe(b.z0), ...pe(b.z1)])); g.closePath(); } g.lineJoin = "round"; g.fillStyle = g.strokeStyle = "rgb(112,120,142)"; g.fill(); g.globalAlpha = 0.35; g.lineWidth = 0.035 / K.m; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      for (const b of jos) { const a = Math.exp(-Math.max(0, b.z0 - sol) / 0.16); if (a < 0.04) continue; const P = colt(b, sol).map((p) => loc(...p, s)); for (const [w, t] of [[0.26, 0.07], [0.15, 0.1], [0.07, 0.2], [0.03, 0.34]]) { g.strokeStyle = `rgba(14,11,4,${t * a})`; g.lineWidth = w / K.m; g.beginPath(); drum(P); g.closePath(); g.stroke(); } g.fillStyle = `rgba(10,8,3,${0.7 * a})`; g.beginPath(); drum(P); g.fill(); }
    }
    const cade = M.cad.findLast((x) => !x.sta && x.t < 3), T = M.grinzi; if (cade && cade.p[1] < -0.1) {   // umbra bucății care cade, pe fața turnului
      const b = J.find((x) => x.c === cade) || { x: cade.p[0], y: cade.p[1] + C.ADANC / 2, hx: Math.max(cade.w * Math.abs(Math.cos(cade.u[1])), C.INALT * Math.abs(Math.sin(cade.u[1]))) / 2, hy: C.ADANC / 2, q: cade.u[2], z0: cade.p[2] - C.INALT / 2, z1: cade.p[2] + C.INALT / 2 }, P = [b.z0, b.z1].flatMap((z) => colt(b, z)).map(([x, y, z]) => { const t = -Math.min(0, y) / SOARE[1]; return loc(x + SOARE[0] * t, 0, z + SOARE[2] * t, s); });
      { g.save(); g.beginPath(); for (let i = de; i <= la; i++) { const q = T[i], [x0, y0] = loc(q.x0, 0, q.n * C.NIVEL + C.INALT, s), [x1, y1] = loc(q.x1, 0, q.n * C.NIVEL, s); g.rect(x0, y0, x1 - x0, y1 - y0); } g.clip(); g.globalCompositeOperation = "multiply"; g.fillStyle = "rgb(118,116,132)"; g.beginPath(); drum(infasoara(P)); g.fill(); g.restore(); }
    }
    for (const c of [...M.cad].sort((a, b) => (a.loc.pe ? 1 : 0) - (b.loc.pe ? 1 : 0) || b.p[1] - a.p[1])) { const [, y] = loc(c.p[0], 0, c.p[2], s); if (y > h + 260 || y < -260) continue; cutia(c, s, kk); const b = c.sta && !c.loc.pe && jos.find((x) => x.c === c); if (b) fire(b); }
  }
  function deseneaza() {
    const d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(l * d), H = Math.round(h * d); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = "high"; g.fillStyle = "#6f5c40"; g.fillRect(0, 0, l, h); K = cadrul(); const n = M.aparat, u = C.urca(n, K), s = u.s, kk = u.sus; noapte = u.noapte;
    D.deseneaza(g, K, u, { turn: M.grinzi.length, n, timp: redus ? 0 : M.timp }); if (!lemne.size) return; const T = M.grinzi, a = M.activa, de = Math.max(0, Math.floor((K.jos + s) / C.NIVEL) - 2), la = Math.min(T.length - 1, Math.ceil((K.sus + s) / C.NIVEL) + 1);
    for (let i = de; i <= la; i++) {
      const b = T[i], z = b.n * C.NIVEL + b.dz + M.tresare(b.n), top = i === T.length - 1; b.taie = b.x0 - b.m0; const q = grinda(b, b.x0 + b.dx, b.x1 + b.dx, z, s, kk, { sub: i > 0 });
      if (b.crapa) { g.strokeStyle = "rgba(14,8,5,.9)"; g.lineWidth = 0.014 / K.m; g.beginPath(); g.moveTo(q.ax, q.ay + (q.by - q.ay) * 0.5); for (let k = 1; k <= 4; k++) g.lineTo(q.ax + (q.bx - q.ax) * b.crapa * (k / 4), q.ay + (q.by - q.ay) * (0.5 + (k % 2 ? -0.07 : 0.05))); g.stroke(); }
      const o = b.x1 - b.x0 > 0.7 ? M.scoaba(b.n) : null; if (o) { const x = (b.x0 + b.x1) / 2 + b.dx + o.x * (b.x1 - b.x0), u = o.fel ? -0.16 : 0.1, w = 0.075, P = (q, zz) => loc(x + q * Math.cos(u), 0, z + o.z + q * Math.sin(u) + zz, s), linie = (p, q, w1, c1) => { g.strokeStyle = c1; g.lineWidth = Math.max(0.8, w1 / K.m); g.lineCap = "round"; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }; linie(P(-w + 0.01, -0.011), P(w + 0.012, -0.012), 0.016, "rgba(20,12,6,.45)"); linie(P(-w, 0), P(w, 0), 0.0125, "#5a3a22"); linie(P(-w * 0.72, 0), P(w * 0.72, 0), 0.0115, "#2e221a"); }
      if (top && a) {   // umbra bucății din cârlig, sub ea, și liniile din dreptul capetelor
        const x0 = Math.max(b.x0, a.xc - a.l), x1 = Math.min(b.x1, a.xc + a.l), p = 1 - Math.min(1, a.dz / 0.9); if (x1 > x0 && p > 0) { const [px] = loc(x0, 0, z, s), [qx] = loc(x1, 0, z, s), [cx, cy] = loc(x0, C.ADANC, z + C.INALT, s), [dx] = loc(x1, C.ADANC, z + C.INALT, s); g.fillStyle = `rgba(8,5,3,${0.86 * p})`; g.beginPath(); g.moveTo(px, q.ay); g.lineTo(qx, q.ay); g.lineTo(dx, cy); g.lineTo(cx, cy); g.fill(); const gr = g.createLinearGradient(0, q.ay, 0, q.ay + 0.16 / K.m); gr.addColorStop(0, `rgba(8,5,3,${0.92 * p})`); gr.addColorStop(0.35, `rgba(8,5,3,${0.45 * p})`); gr.addColorStop(1, "rgba(8,5,3,0)"); g.fillStyle = gr; g.fillRect(px, q.ay, qx - px, 0.16 / K.m); g.fillStyle = TREAPTA[b.esenta] === 2 ? `rgba(40,34,32,${0.85 * p})` : `rgba(236,230,214,${0.9 * p})`; for (const x of [px, qx]) g.fillRect(x - 0.008 / K.m, q.ay + 0.01 / K.m, 0.016 / K.m, 0.14 / K.m); }
      }
    }
    if (a) { const z = a.n * C.NIVEL + C.GOL + a.dz; a.taie = 0; grinda(a, a.xc - a.l, a.xc + a.l, z, s, kk); funii(a.xc, z + C.INALT, a.l, a.dx, M.lean, s); } if (M.pleaca) funii(M.pleaca.x, M.pleaca.z, M.pleaca.l, M.pleaca.dx, M.lean * 0.4, s);
    cazutele(s, kk, de, la);
    for (const q of M.aschii) { const [x, y] = loc(...q.p, s), w = (q.m * Math.min(1, (q.dur - q.t) * 6)) / K.m; g.save(); g.translate(x, y); g.rotate(q.u); g.fillStyle = q.e === 2 ? "#d8b98a" : q.e ? "#b87f52" : "#8d6540"; g.fillRect(-w / 2, -w / 5, w, w * 0.4); g.restore(); }
    for (const q of M.praf) { const [x, y] = loc(...q.p, s), t = q.t / q.dur, r = (q.m + q.creste * Math.sqrt(t)) / K.m / 2, gr = g.createRadialGradient(x, y, 0, x, y, r), al = q.a * Math.min(1, q.t * 9) * (1 - t) ** 1.4; gr.addColorStop(0, `rgba(232,208,170,${al})`); gr.addColorStop(1, "rgba(232,208,170,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    D.deseneaza(g, K, u, { fata: true, n, timp: redus ? 0 : M.timp });
  }
  let pornit = false;   // straturile de sus și celelalte esențe vin odată cu partida
  const Z = {
    sosite, get K() { return K || cadrul(); }, get larg() { return D.larg; },
    marime(L, H) { if (L === l && H === h) return; l = L; h = H; vazut = ""; if (cald) { deseneaza(); D.cere(C.incadrare(L, H).set, pornit, viu); } },
    async gata() {
      lut = curba(await imagine("lut").catch(lutDeRezerva)); const cer = [...new Set([...PRIMELE, ...M.grinzi.map((b) => b.esenta), ...(M.grinzi.some((b) => b.crestat) ? ["cires", "crestat"] : [])])], decor = D.cere(C.incadrare(l, h).set, false, viu), lemn = cer.map(adu);
      await Promise.any(lemn).catch(() => { throw new Error("Nu a sosit nicio esență de lemn."); }); await cuTermen(Promise.allSettled([decor, ...lemn]), 15000).catch(() => {}); if (!activ) return true;
      deseneaza(); cald = true; D.lin = !redus; staruie(cer.filter((e) => !lemne.has(e)), adu, viu); const s = C.incadrare(l, h).set; if (s !== D.set) D.cere(s, pornit, viu); return true;
    },
    cadru({ dt, stat, mod }) {
      if (!cald) return false; if (mod !== "start" && !pornit) { pornit = true; D.cere(C.incadrare(l, h).set, true, viu); staruie([...URMATOARELE.slice(0, 2), "crestat", ...URMATOARELE.slice(2)].filter((e) => !lemne.has(e)), adu, viu); }
      if (nrT >= 0 && nrT !== M.grinzi.length && mod === "joc" && C.incadrare(l, h).set === "telefon") { nrT = M.grinzi.length; if (C.cereLarg(l, h, nrT)) { nrT = -1; D.cereLarg(viu); } }
      const apare = D.pas(dt), semn = `${l}×${h}×${M.aparat}×${M.ridica}×${M.final?.q}×${M.final?.z}×${M.grinzi.length}×${nr}×${D.nr}`; if (stat && !apare && semn === vazut) return true; deseneaza(); vazut = semn; return true;
    },
    pierdut() { activ = false; }, info: () => ({ treapta: "plan", esente: sosite.length, set: D.set }), fixeaza() { vazut = ""; }, cost() { const t = performance.now(); deseneaza(); return performance.now() - t; }, elibereaza() { activ = false; },
  };
  return Z;
}
export { ESENTE };
