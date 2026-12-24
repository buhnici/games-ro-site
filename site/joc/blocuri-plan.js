// ==== Blocuri — varianta fără WebGL (v1, 24.12.2026) ====
// Același decor și aceleași piese, gata calculate: cele 105 bucăți sunt fotografiate din scena 3D (plan.webp), iar un tabel spune cât de luminată e fiecare căsuță a puțului (plan.json; le face blocuri_plan.py).
// Umbrele de pe scânduri se socotesc ca în ./blocuri-lumina.js, din siluetele pieselor, pe o hartă mică. Mișcarea e aceeași (./blocuri-miscare.js), desenul e canvas 2D.
// Are aceeași interfață ca ./blocuri-scena.js și nu cere nici three.js, nici texturile scenei.
import { ROTIRI, RAND, COL } from "./blocuri.js?v=1";
import { S, FUND, RES, MIEZ, PANZE, VATRA, decupaj, pePagina } from "./blocuri-cadru.js?v=1";
import { creeazaMiscare } from "./blocuri-miscare.js?v=1";

const imagine = async (nume) => { const i = new Image(); i.src = RES + nume; await i.decode(); return i; }, panza = (w, h) => { const k = document.createElement("canvas"); k.width = w; k.height = h; return k; };
const strange = (v, a, b) => Math.max(a, Math.min(b, v)), octeti = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const trepta = (t) => { t = strange(t, 0, 1); return t * t * (3 - 2 * t); };
const N = 8, LA = 13, FOCUL = [-0.75, -0.86, 0.4], GAMA = 1 / 2.2;      // pixeli de umbră pe o căsuță; cadre de flacără pe secundă; lumina focului, din blocuri-lumina.js

export async function creeazaPlan(canvas, { redus = false } = {}) {
  const c = canvas.getContext("2d", { alpha: false }); if (!c) throw new Error("fără canvas 2D");
  let W = canvas.clientWidth || 390, H = canvas.clientHeight || 844, dpr = 1, dec = decupaj(W, H), fondGata = null, murdar = true, odihna = false, vazut = false, timp = 0, faza = 0, aratat = dec.im, foc = null, blocat = null, incet = 0;
  const fond = {}, cereFond = (n) => (fond[n] ||= imagine(`poza_${n}.webp`).then((i) => { fond[n].i = i; return i; }).catch((e) => { delete fond[n]; throw e; }));
  const [, foaie, meta] = await Promise.all([cereFond(dec.im), imagine("plan.webp"), fetch(`${RES}plan.json`).then((r) => { if (!r.ok) throw new Error(`plan.json: ${r.status}`); return r.json(); })]);
  (function cereFocul() { imagine("plan_foc.webp").then((i) => { foc = i; murdar = true; }, () => setTimeout(cereFocul, 8000)); })();     // până vine foaia, focul stă pe loc în fotografie
  const PX = meta.px, [ms, mj, md, mu] = meta.marg, [COL0, RAND0] = meta.loc, castig = octeti(meta.castig), parte = octeti(meta.parte);

  /* ─── Lumina fiecărei căsuțe ─── */
  /** Cât se închide materialul `f` în locul (x, z), în căsuțe, față de cel mai luminat loc al lui: exponenți pe culori, topiți între căsuțe. */
  function lumina(f, x, z, o) {
    x = strange(x - 0.5, 0, COL - 1); z = strange(z - 0.5, 0, RAND - 1); const a = Math.min(COL - 2, x | 0), b = Math.min(RAND - 2, z | 0), u = x - a, v = z - b, i = ((f * RAND + b) * COL + a) * 3;
    for (let k = 0; k < 3; k++) o[k] = (castig[i + k] * (1 - u) + castig[i + 3 + k] * u) * (1 - v) + (castig[i + COL * 3 + k] * (1 - u) + castig[i + COL * 3 + 3 + k] * u) * v; return o;
  }
  const brute = new Map(), lipsa = (cheie) => (meta.bucati[cheie] ? cheie : meta.bucati[cheie.replace(/_\d$/, "_0")] ? cheie.replace(/_\d$/, "_0") : `${cheie.slice(0, 2)}_0${cheie[4]}_0`);
  function brut(cheie) { let q = brute.get(cheie); if (!q) { const [x, y, w, h] = meta.bucati[cheie], k = panza(w, h), g = k.getContext("2d", { willReadFrequently: true }); g.drawImage(foaie, x, y, w, h, 0, 0, w, h); q = g.getImageData(0, 0, w, h); brute.set(cheie, q); } return q; }
  const luminate = new Map(), A = [0, 0, 0], B = [0, 0, 0];
  /** Imaginea unei bucăți, luminată pentru locul ei: (x, z) = coloana și rândul, numărat de jos, ale colțului piesei întregi. */
  function bucata(b, x, z, slab = 1) {
    const cheie = lipsa(b.cheie), ch = `${cheie}|${x}|${z}|${b.id}|${slab}`; let q = luminate.get(ch); if (q) return q; const s = brut(cheie), { width: w, height: h } = s, r0 = +cheie[3], k = panza(w, h), g = k.getContext("2d"), o = g.createImageData(w, h), D = o.data, C = s.data, P = 4, ton = b.fel.ton, m = [1, 1, 1];
    for (let j = 0; j < h; j += P) for (let i = 0; i < w; i += P) {
      const cx = (i + P / 2) / PX - ms, cz = (h - j - P / 2) / PX - mj + r0; lumina(b.f, COL0 + cx, RAND0 - r0 + cz, A); lumina(b.f, x + cx, z + cz, B); const mij = 0.42 * (A[0] - B[0]) + 0.53 * (A[1] - B[1]) + 0.05 * (A[2] - B[2]), arama = b.f === 0;
      for (let e = 0; e < 3; e++) { const d = A[e] - B[e]; m[e] = strange(2 ** (((arama ? mij + (d - mij) * 0.3 : d) / meta.trepte) * GAMA), arama ? 0.5 : 0.12, arama ? 1.5 : 3.2) * ton[e] ** GAMA * slab; }      // arama oglindește: fotografia ei are deja și focul, și cerul, așa că locul o face mai stinsă sau mai aprinsă, nu de altă culoare
      for (let y = j; y < Math.min(h, j + P); y++) for (let X = i; X < Math.min(w, i + P); X++) { const n = (y * w + X) * 4; if (!C[n + 3]) continue; D[n] = C[n] * m[0]; D[n + 1] = C[n + 1] * m[1]; D[n + 2] = C[n + 2] * m[2]; D[n + 3] = C[n + 3]; }
    }
    g.putImageData(o, 0, 0); q = { k, w, h, r0, celule: [] }; const f = ROTIRI[b.f][+cheie[1]], inalt = f.length; f.forEach((l, i) => { const r = inalt - 1 - i; if (r >= r0 && r <= +cheie[4]) l.forEach((v, a) => { if (v) q.celule.push([a, r]); }); });
    luminate.set(ch, q); if (luminate.size > 220) luminate.delete(luminate.keys().next().value); return q;
  }

  /* ─── Umbrele: cât foc și cât cer ajung pe scânduri ─── */
  const LW = COL * N, LH = RAND * N, plin = new Float32Array((LW + 2) * (LH + 2)), moale = new Float32Array(plin.length), umbra = panza(LW, LH), gu = umbra.getContext("2d"), pix = gu.createImageData(LW, LH), CER_W = LW / 2, CER_H = LH / 2, cer = new Float32Array(CER_W * CER_H); let urma = ""; const LAT = 0.05, foita = (w, h) => { const k = panza(w, h), g = k.getContext("2d"); return { k, g, p: g.createImageData(w, h) }; }, stanga = foita(12, LH), dreapta = foita(12, LH), prag = foita(LW, 8);
  const RAZE = Array.from({ length: 21 }, (_, i) => { const q = (i + 0.5) / 21, t = Math.sqrt(q / (1 - q)), r = i * 2.39996; return [Math.cos(r) * t, Math.sin(r) * t]; });
  const citeste = (x, z) => { const i = Math.round((x / S + 5) * N - 0.5) + 1, j = Math.round((z / S) * N - 0.5) + 1; return i < 1 || j < 1 || i > LW || j > LH ? 0 : moale[j * (LW + 2) + i]; };
  /** Cât din umbra ei lasă piesa care abia sosește de pe raft, și rândul care se sfărâmă. */
  const sosire = () => (M.crt?.vine ? Math.max(0, 1 - M.crt.y / 0.165) ** 1.5 : 1), ramas = (sp) => 1 - trepta((sp.t - 0.09) / 0.15);
  function umbreste() {
    plin.fill(0); const pune = (x, z, v = 1) => { const a = Math.round((x / S + 5) * N) + 1, b = Math.round((z / S) * N) + 1; for (let j = Math.max(1, b); j < Math.min(LH + 1, b + N); j++) for (let i = Math.max(1, a); i < Math.min(LW + 1, a + N); i++) { const k = j * (LW + 2) + i; if (plin[k] < v) plin[k] = v; } };
    for (const b of M.bucati) for (const [, , r, a] of b.celule) pune(b.x + a * S, b.z + r * S); if (M.crt) for (const [, , r, a] of M.crt.celule) pune(M.crt.x + a * S, M.crt.z + r * S, sosire()); for (const sp of M.spargeri) for (const { y, celule } of sp.randuri) for (const q of celule) pune((q.x - 5) * S, (19 - y) * S, ramas(sp));
    const w = LW + 2; for (let j = 1; j <= LH; j++) for (let i = 1; i <= LW; i++) { const k = j * w + i; moale[k] = (plin[k] * 4 + (plin[k - 1] + plin[k + 1] + plin[k - w] + plin[k + w]) * 2 + plin[k - w - 1] + plin[k - w + 1] + plin[k + w - 1] + plin[k + w + 1]) / 16; }
    for (let j = 0; j < CER_H; j++) for (let i = 0; i < CER_W; i++) { const x = ((i + 0.5) / CER_W - 0.5) * 1.2, z = ((j + 0.5) / CER_H) * 2.4; let a = 0, b = 0; for (const [dx, dz] of RAZE) { const ex = x + dx * FUND, ez = z + dz * FUND; if (ez < 0 || (Math.abs(ex) > 0.6 && ez < 2.6)) continue; b++; let s = 0; for (let k = 0; k < 3; k++) { const d = FUND - 0.11 * (1 - (k + 0.5) / 3); s = Math.max(s, citeste(x + dx * d, z + dz * d)); } a += 1 - s; } cer[j * CER_W + i] = a / Math.max(b, 1); }
    const D = pix.data; for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const x = ((i + 0.5) / LW - 0.5) * 1.2, z = ((j + 0.5) / LH) * 2.4, px = (FOCUL[0] - x) / (FUND - FOCUL[1]), pz = (FOCUL[2] - z) / (FUND - FOCUL[1]); let s = 0; for (let k = 0; k < 7 && s < 0.99; k++) { const d = FUND - 0.11 * (1 - (k + 0.5) / 7); s = Math.max(s, citeste(x + px * d, z + pz * d)); }
      const u = strange((i + 0.5) / 2 - 0.5, 0, CER_W - 1.001), v = strange((j + 0.5) / 2 - 0.5, 0, CER_H - 1.001), a = u | 0, b = v | 0, q = b * CER_W + a, fu = u - a, fv = v - b, ce = (cer[q] * (1 - fu) + cer[q + 1] * fu) * (1 - fv) + (cer[q + CER_W] * (1 - fu) + cer[q + CER_W + 1] * fu) * fv;
      const gu0 = strange((i + 0.5) / N - 0.5, 0, COL - 1.001), gv0 = strange((LH - 1 - j + 0.5) / N - 0.5, 0, RAND - 1.001), gi = gu0 | 0, gj = gv0 | 0; let ga = 0, gg = 0; for (let e = 0; e < 4; e++) { const o = (gj + (e >> 1)) * COL + gi + (e & 1); if (M.plin[o]) continue; const w1 = (e & 1 ? gu0 - gi : 1 - gu0 + gi) * (e >> 1 ? gv0 - gj : 1 - gv0 + gj); ga += w1 * M.goluri[o]; gg += w1; } const gol = ga / Math.max(gg, 0.02);
      const F = Math.max(1 - s, 0.03 + 0.03 * ce) * (0.8 + 0.2 * ce) * (1 - 0.64 * gol), R = (0.22 + 0.78 * ce) * (0.06 + 0.94 * ce) * (1 - 0.45 * gol), n = ((LH - 1 - j) * LW + i) * 4, p = (((LH - 1 - j) >> 2) * 20 + (i >> 2)) * 3; for (let k = 0; k < 3; k++) { const t = parte[p + k] / 255; D[n + k] = 255 * (t * F + (1 - t) * R) ** 0.62; } D[n + 3] = 255;
    }
    gu.putImageData(pix, 0, 0);
    /* aceleași socoteli ca în blocuri-lumina.js, pentru stâlpi și pentru piatra de jos */
    const scrie = (o, n, foc, rest) => { o.p.data[n] = o.p.data[n + 1] = o.p.data[n + 2] = 255 * (0.55 * foc + 0.45 * rest) ** 0.62; o.p.data[n + 3] = 255; };
    for (const o of [stanga, dreapta]) { const l = o === dreapta ? 1 : -1; for (let j = 0; j < LH; j++) for (let i = 0; i < 12; i++) {
      const la = ((i + 0.5) / 12) * LAT, x = l * (0.602 + la), z = ((j + 0.5) / LH) * 2.4, px = (FOCUL[0] - x) / (0.022 - FOCUL[1]), pz = (FOCUL[2] - z) / (0.022 - FOCUL[1]); let u = 0; if (l > 0) for (let k = 0; k < 4; k++) { const d = 0.0075 + 0.0045 * k; u = Math.max(u, citeste(Math.min(x + px * d, 0.6 + 0.4 * S / N), z + pz * d)); }
      const at = citeste(l * 0.572, z) * Math.exp(-la / 0.02); scrie(o, ((LH - 1 - j) * 12 + (l > 0 ? i : 11 - i)) * 4, (1 - 0.93 * u) * (1 - 0.3 * at), (1 - 0.45 * u) * (1 - 0.72 * at));
    } o.g.putImageData(o.p, 0, 0); }
    for (let i = 0; i < LW; i++) { const x = ((i + 0.5) / LW - 0.5) * 1.2, a = Math.max(citeste(x, 0.02), citeste(x - 0.012, 0.02)); for (let j = 0; j < 8; j++) { const e = a * Math.exp((-(j + 0.5) / 8) * 0.032 / 0.0085); scrie(prag, (j * LW + i) * 4, 1 - 0.62 * e, 1 - 0.8 * e); } } prag.g.putImageData(prag.p, 0, 0);
  }

  /* patru fuioare de praf, făcute o singură dată */
  const nori = Array.from({ length: 4 }, (_, n) => {
    const k = panza(64, 64), g = k.getContext("2d"), o = g.createImageData(64, 64), z = (x, y) => { const s = Math.sin(x * 12.99 + y * 78.23 + n * 37.7) * 43758.55; return s - Math.floor(s); }, zg = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = trepta(x - a), v = trepta(y - b); return (z(a, b) * (1 - u) + z(a + 1, b) * u) * (1 - v) + (z(a, b + 1) * (1 - u) + z(a + 1, b + 1) * u) * v; };
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const x = (i - 31.5) / 32, y = (j - 31.5) / 32, r = Math.hypot(x, y), f = 0.62 * zg(x * 2.4 + 9, y * 2.4 + 9) + 0.38 * zg(x * 6.5 + 40, y * 6.5 + 40), e = (j * 64 + i) * 4; o.data[e] = 196; o.data[e + 1] = 148; o.data[e + 2] = 104; o.data[e + 3] = 170 * trepta(1 - r) * trepta((f + 0.28 * (1 - r) - 0.1) / 0.65); } g.putImageData(o, 0, 0); return k;
  });

  const M = creeazaMiscare({ redus, maxScantei: 60 });
  function incadreaza() { const bun = decupaj(W, H); if (fond[bun.im]?.i) aratat = bun.im; else cereFond(bun.im).then(incadreaza, () => setTimeout(incadreaza, 8000)); dec = bun; fondGata = null; murdar = true; }
  /** Fotografia, la mărimea ecranului. Pe formate foarte late se oglindește, ca în 3D. */
  function deseneazaFond() {
    fondGata = panza(canvas.width, canvas.height); const g = fondGata.getContext("2d"), p = PANZE[aratat], i = fond[aratat].i, w = p.w * dec.s, h = p.h * dec.s, [x0, y0] = pePagina(dec, p.x - p.w / 2, p.z + p.h / 2); g.imageSmoothingQuality = "high"; g.scale(dpr, dpr); g.fillStyle = "#120c08"; g.fillRect(0, 0, W, H);
    for (const a of [0, -1, 1]) { const x = x0 + a * w; if (x >= W || x + w <= 0) continue; g.save(); g.translate(a ? x + w : x, y0); g.scale(a ? -1 : 1, 1); g.drawImage(i, 0, 0, w, h); g.restore(); }
  }
  /** Pune o bucată la locul ei. `fete` = numai fețele, peste laturile vecinelor: fața e mai aproape de ochi decât orice latură. */
  function pune(b, q, fete, y = 0) {
    const f = b.fel, k = 7 / (7 + y), l = S * dec.s * k, e = l / PX, [x, z] = pePagina(dec, b.x + f.dx + b.cx, b.z + f.dz + b.cz, y), u = f.rot + (b.unghi || 0), X = -b.cx * dec.s * k, Z = b.cz * dec.s * k; c.save(); c.translate(x, z); if (u) c.rotate(-u);
    if (!fete) {
      /* laturile; cea de sus a fost fotografiată de la rândul 4, iar cu cât piesa e mai aproape de înălțimea ochilor, cu atât se vede mai puțin din ea */
      const f = strange((1.95 - b.z - q.r0 * S - S) / 1.3, 0, 1), are = q.are ||= new Set(q.celule.map(([a, r]) => a * 9 + r)), felie = (x0, r0, x1, r1, k = 1) => c.drawImage(q.k, (ms + x0) * PX, q.h - (mj + r1 - q.r0) * PX, (x1 - x0) * PX, (r1 - r0) * PX, X + x0 * l, Z - (r0 + (r1 - r0) * k) * l, (x1 - x0) * l + 0.3, (r1 - r0) * k * l + 0.3);
      for (const t of [0, 1]) for (const [a, r] of q.celule) { const x0 = a - (are.has((a - 1) * 9 + r) ? 0 : ms), x1 = a + 1 + (are.has((a + 1) * 9 + r) ? 0 : md); if (t) felie(x0, r - (are.has(a * 9 + r - 1) ? 0 : mj), x1, r + 1); else if (f > 0.02 && !are.has(a * 9 + r + 1)) felie(x0, r + 1, x1, r + 1 + mu, f); }
    } else for (const [a, r] of q.celule) c.drawImage(q.k, (ms + a) * PX, q.h - (mj + r - q.r0 + 1) * PX, PX, PX, X + a * l, Z - (r + 1) * l, l + 0.3, l + 0.3);
    c.restore();
  }
  const randul = (b) => strange(Math.round(b.z / S), 0, RAND - 1), coloana = (b) => strange(Math.round(b.x / S) + 5, 0, COL - 1);

  /** Ciobul: un sfert neregulat de căsuță, dus de aceeași lege ca în 3D. */
  function cioburi(sp) {
    if (!sp.taieturi) { let s = sp.sem * 7919 + 13; const r = () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647), tare = sp.n >= 4 ? 1.9 : 1 + 0.15 * sp.n; sp.taieturi = []; for (const { y, celule } of sp.randuri) for (const q of celule) {
      const rand = 19 - y, b = { cheie: q.cheie, id: q.id, f: q.f, fel: { ton: tonuri.get(q.id) || [1, 1, 1] } }, im = bucata(b, Math.round(q.x - q.lx / S), Math.round(rand - q.lz / S)), m = [0.3 + 0.4 * r(), 0.3 + 0.4 * r()], v = [[0, 0.25 + 0.5 * r()], [0.25 + 0.5 * r(), 1], [1, 0.25 + 0.5 * r()], [0.25 + 0.5 * r(), 0]], k = [[0, 0], [0, 1], [1, 1], [1, 0]];
      for (let i = 0; i < 4; i++) { const pol = [m, v[(i + 3) % 4], k[i], v[i]], cx = pol.reduce((a, p) => a + p[0], 0) / 4, cz = pol.reduce((a, p) => a + p[1], 0) / 4, w = r(), arie = Math.abs(pol.reduce((s, p, n) => s + p[0] * pol[(n + 1) % 4][1] - pol[(n + 1) % 4][0] * p[1], 0)) / 2, miez = MIEZ[q.f], g = lumina(q.f, q.x + cx, rand + cz, B), lu = strange(2 ** ((-(g[0] + g[1] + g[2]) / 3 / meta.trepte) * GAMA) * 1.75, 0.6, 1.5), cul = (k) => `rgb(${miez.slice(0, 3).map((v, e) => Math.round(255 * Math.min(1, v ** GAMA * lu * k * [1.05, 0.94, 0.84][e])))})`;
        sp.taieturi.push({ im, pol, cx, cz, mic: arie < 0.13, gros: (miez[4] || 0.06) / S, spate: cul(1.05), lat: cul(0.72), intoarce: (r() - 0.5) * 2, a: q.lx / S, r: q.lz / S, x: (q.x - 5 + cx) * S, z: (rand + cz) * S, vx: ((cx - 0.5) * 0.9 + (r() - 0.5) * 0.9) * tare, vz: (0.05 + 0.65 * r()) * tare, w, asteapta: r() * 0.03 + 0.004 }); }
    } }
    /* așchiile se topesc din mers, bucățile mari își păstrează mărimea și se pierd abia în ultimele cadre; în zbor se răsucesc și își arată miezul */
    const cr = Math.min(1, sp.t / 0.06), l = S * dec.s, topit = trepta((sp.t / sp.T - 0.45) / 0.5), stins = 1 - trepta((sp.t - sp.T + 0.06) / 0.048);
    for (const q of sp.taieturi) {
      const t = Math.max(0, sp.t - 0.06 - q.asteapta), [x, z] = pePagina(dec, q.x + q.vx * t, q.z + q.vz * t - 10.5 * t * t), sc = (1 - 0.028 * cr) * (q.mic ? 1 - 0.92 * topit : 1), rasucit = q.intoarce * (sp.n >= 4 ? 17 : 12) * t, fata = Math.cos(rasucit), kx = Math.max(0.1, Math.abs(fata)), gr = q.gros * l * Math.sin(rasucit), drum = (dx) => { c.beginPath(); for (const [px, pz] of q.pol) c.lineTo((px - q.cx) * l * kx + dx, -(pz - q.cz) * l); c.closePath(); }; c.save(); c.globalAlpha = stins; c.translate(x, z); c.rotate((q.w - 0.5) * ((sp.n >= 4 ? 26 : 20) * t * 0.7 + 0.05 * cr)); c.scale(sc, sc); if (Math.abs(gr) > 0.5) { c.beginPath(); for (let i = 0; i < 4; i++) { const [a, b] = q.pol[i], [d, e] = q.pol[(i + 1) % 4], x0 = (a - q.cx) * l * kx, x1 = (d - q.cx) * l * kx, z0 = -(b - q.cz) * l, z1 = -(e - q.cz) * l; if ((z0 - z1) * gr > 0) c.moveTo(x0, z0), c.lineTo(x1, z1), c.lineTo(x1 + gr, z1), c.lineTo(x0 + gr, z0), c.closePath(); else c.moveTo(x0, z0), c.lineTo(x0 + gr, z0), c.lineTo(x1 + gr, z1), c.lineTo(x1, z1), c.closePath(); } c.fillStyle = q.lat; c.fill(); } drum(0);
      if (fata < 0) { c.fillStyle = q.spate; c.fill(); } else { c.save(); c.clip(); c.scale(kx, 1); c.drawImage(q.im.k, (ms + q.a) * PX, q.im.h - (mj + q.r - q.im.r0 + 1) * PX, PX, PX, -q.cx * l, -(1 - q.cz) * l, l, l); c.restore(); } c.strokeStyle = `rgba(14,8,5,${0.5 * cr})`; c.lineWidth = Math.max(0.6, l * 0.022); c.stroke(); c.restore();
    }
  }
  const tonuri = new Map();

  /** Locul de cădere, tras cu creta pe scânduri: aceeași linie întreruptă de grăunți, după marginea piesei. */
  function creta(d) {
    const are = new Set(d.celule.map(([x, y]) => `${x},${y}`)), l = S * dec.s, e = 0.1 * l; let s = d.sem * 7919 + 13; const r = () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647); c.save(); c.lineCap = "round"; c.beginPath();
    for (const [x, y] of d.celule) { const [px, pz] = pePagina(dec, (x - 5) * S, (20 - y) * S), h = (a, b) => are.has(`${x + a},${y + b}`), [st, dr, su, jo] = [h(-1, 0), h(1, 0), h(0, -1), h(0, 1)], a = px + (st ? 0 : e), b = px + l - (dr ? 0 : e), u = pz + (su ? 0 : e), v = pz + l - (jo ? 0 : e);
      if (!su) c.moveTo(a, u), c.lineTo(b, u); if (!jo) c.moveTo(a, v), c.lineTo(b, v); if (!st) c.moveTo(a, u), c.lineTo(a, v); if (!dr) c.moveTo(b, u), c.lineTo(b, v);
      if (su && dr && !h(1, -1)) c.moveTo(b - e, pz), c.lineTo(b - e, u + e), c.lineTo(b, u + e); if (su && st && !h(-1, -1)) c.moveTo(a + e, pz), c.lineTo(a + e, u + e), c.lineTo(a, u + e); if (jo && dr && !h(1, 1)) c.moveTo(b - e, v), c.lineTo(b - e, v - e), c.lineTo(b, v - e); if (jo && st && !h(-1, 1)) c.moveTo(a + e, v), c.lineTo(a + e, v - e), c.lineTo(a, v - e); }
    c.strokeStyle = "rgba(214,200,182,.42)"; c.lineWidth = l * 0.075; c.stroke(); c.strokeStyle = "rgba(226,214,198,.58)"; c.lineWidth = l * 0.05; const p = []; for (let i = 0; i < 9; i++) p.push(l * (0.10 + 0.55 * r() ** 2), l * (0.045 + 0.035 * r())); c.setLineDash(p); c.stroke(); c.restore();
  }

  function deseneaza() {
    dpr = Math.min(incet > 24 ? 1 : 2, window.devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; fondGata = null; } if (!fondGata) deseneazaFond();
    const t = blocat ?? timp, p = M.pericol, sir = redus ? 4 : (blocat ?? faza) * LA, i = Math.floor(sir) % 24, k = redus ? 0 : sir - Math.floor(sir), tremur = redus ? 0 : (0.05 * Math.sin(t * 1.7 + 1.3 * Math.sin(t * 0.61)) + 0.04 * Math.sin(t * 4.3 + 2.1 * Math.sin(t * 1.13)) + 0.03 * Math.sin(t * 11.7 + 1.7 * Math.sin(t * 3.1))) * (1 + p) + 0.42 * M.para - 0.06 * p, z = redus ? 0 : M.zguduie;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fondGata, 0, 0); c.setTransform(dpr, 0, 0, dpr, Math.sin(t * 91) * 0.0032 * z * dec.s * dpr, Math.cos(t * 113) * 0.005 * z * dec.s * dpr); c.imageSmoothingQuality = "high";
    if (foc) { const q = meta.foc, [fw, fh] = q.px, [x, y] = pePagina(dec, q.x, q.z); for (const [n, a] of [[i, 1], [(i + 1) % 24, k]]) if (a > 0.02) { c.globalAlpha = a; c.drawImage(foc, (n % 6) * fw + 0.5, Math.floor(n / 6) * fh + 0.5, fw - 1, fh - 1, x, y, q.w * dec.s, q.h * dec.s); } c.globalAlpha = 1; }

    /* umbrele se refac numai când s-a mutat ceva cât un pixel de-al lor */
    let u = ""; const vezi = (b) => { u += `${b.cheie}${Math.round((b.x / S) * N)},${Math.round((b.z / S) * N)};`; }; for (const b of M.bucati) { vezi(b); tonuri.set(b.id, b.fel.ton); } if (M.crt) { vezi(M.crt); u += Math.round(sosire() * 10); } for (const sp of M.spargeri) if (sp.t < 0.25) u += `!${Math.round(sp.t * 90)}`; let hg = 0; for (let e = 0; e < M.goluri.length; e++) hg = (hg * 31 + Math.round(M.goluri[e] * 9) + (M.plin[e] ? 17 : 0)) | 0; u += hg; if (tonuri.size > 400) for (const id of tonuri.keys()) { if (tonuri.size < 260) break; tonuri.delete(id); } if (u !== urma) { urma = u; umbreste(); }
    const [x0, y0] = pePagina(dec, -0.6, 2.4, FUND), [x1, y1] = pePagina(dec, 0.6, 0, FUND); c.globalCompositeOperation = "multiply"; c.imageSmoothingQuality = "low"; c.drawImage(umbra, x0, y0, x1 - x0, y1 - y0); { const [a, b] = pePagina(dec, -0.6, -0.002), [d] = pePagina(dec, 0.6, 0); c.drawImage(umbra, 0, LH - 1, LW, 1, a, y1, d - a, b - y1); } c.globalCompositeOperation = "source-over"; c.imageSmoothingQuality = "high";
    /* umbra lăsată pe stâlpi de piesele care îi ating și dunga de sub rândul de jos, pe piatră */
    c.globalCompositeOperation = "multiply"; for (const l of [-1, 1]) { const [a, b] = pePagina(dec, l > 0 ? 0.602 : -0.602 - LAT, 2.4, 0.022), [, d] = pePagina(dec, 0, 0, 0.022); c.drawImage(l > 0 ? dreapta.k : stanga.k, a, b, LAT * dec.s, d - b); } { const [a, b] = pePagina(dec, -0.6, -0.002), [d, e] = pePagina(dec, 0.6, -0.034); c.drawImage(prag.k, a, b, d - a, e - b); } c.globalCompositeOperation = "source-over";
    if (p > 0.005) { c.fillStyle = `rgba(6,3,2,${0.26 * p})`; c.fillRect(x0, y0, x1 - x0, y1 - y0); }                                     // lângă sfârșit scândurile se sting mai tare decât piesele: golurile rămân goluri
    if (M.creta) creta(M.creta);

    /* piesa următoare, în spatele muchiei raftului */
    if (M.urm) { const b = M.urm, y = b.y, [, jos] = pePagina(dec, 0, 2.4412); c.save(); c.beginPath(); c.rect(0, -20, W, jos + 20); c.clip(); const q = bucata({ ...b, id: `r${b.id}` }, 7, RAND - 2, 0.9); pune(b, q, false, y); pune(b, q, true, y); c.restore(); }
    /* piesele: întâi întregi, cu laturile lor, apoi toate fețele */
    /* o piesă ținută încă zboară: lumina ei e a locului unde se află */
    const toate = M.bucati.map((b) => [{ ...b, cx: b.cx ?? S, cz: b.cz ?? S }, bucata(b, coloana(b), b === M.tine?.c ? randul(b) : strange(Math.round(b.z0 / S), 0, RAND - 1))]); toate.sort((a, b) => a[0].z - b[0].z || Math.abs(b[0].x) - Math.abs(a[0].x)); if (M.crt) toate.push([M.crt, bucata(M.crt, coloana(M.crt), randul(M.crt))]);
    for (const [b, q] of toate) pune(b, q, false, b.y || 0); for (const [b, q] of toate) if (!b.unghi) pune(b, q, true, b.y || 0);
    for (const sp of M.spargeri) cioburi(sp);

    for (const q of M.praf) { const e = q.t / q.T, [x, y] = pePagina(dec, q.x, q.z), r = q.r * (0.5 + 1.3 * Math.sqrt(e)) * dec.s, a = Math.min(1, e * 9) * (1 - e) ** 1.5 * Math.min(1.3, 0.5 + q.k) * 0.85; c.globalAlpha = strange(a, 0, 1); c.drawImage(nori[(q.T * 1e4 & 3)], x - r, y - r, 2 * r, 2 * r); } c.globalAlpha = 1;
    /* focul pâlpâie peste tot deodată: mai tare lângă vatră, mai stins departe */
    const [fx, fy] = pePagina(dec, ...VATRA), raza = 1.9 * dec.s, tare = strange(Math.abs(tremur) * 0.55, 0, 0.3); if (tare > 0.004) { const g = c.createRadialGradient(fx, fy, 0, fx, fy, raza), cul = tremur > 0 ? "255,150,70" : "0,0,0"; g.addColorStop(0, `rgba(${cul},${tare})`); g.addColorStop(0.4, `rgba(${cul},${tare * 0.42})`); g.addColorStop(1, `rgba(${cul},0)`); c.globalCompositeOperation = tremur > 0 ? "soft-light" : "source-over"; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; }
    if (p > 0.005) { const [cx, cy] = pePagina(dec, -0.3, 0.7), g = c.createRadialGradient(cx, cy, 0, cx, cy, 2.1 * dec.s), v = (a, r, gg, b) => `rgb(${[r, gg, b].map((e) => Math.round(255 * (1 - (1 - e) * a * p)))})`; g.addColorStop(0, v(1, 0.97, 0.88, 0.8)); g.addColorStop(0.55, v(1, 0.84, 0.75, 0.69)); g.addColorStop(1, v(1, 0.60, 0.53, 0.50)); c.globalCompositeOperation = "multiply"; c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40); c.globalCompositeOperation = "source-over"; }
    c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (const q of M.scantei) { const e = q.t / q.T, l = q.g ? 0.026 : 0.03, [a, b] = pePagina(dec, q.x, q.z), [d, f] = pePagina(dec, q.x - q.vx * l, q.z - q.vz * l), a1 = q.k * (1 - e * e) * Math.min(1, q.t * 14); c.globalAlpha = Math.min(1, a1); c.strokeStyle = e < 0.4 ? "#ffcf9a" : "#ff8a34"; c.lineWidth = Math.max(0.9, 1.5 * q.r * dec.s); c.beginPath(); c.moveTo(a, b); c.lineTo(d, f); c.stroke(); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }

  return {
    M, get meta() { return meta; },
    marime(l, h) { W = l; H = h; incadreaza(); if (vazut) deseneaza(); },
    gata() {}, pierdut() {}, fixeaza() {}, info: () => ({ treapta: "plan", placa: "canvas 2D", dpr, bucati: M.bucati.length, vie: !odihna }), cost: () => 0, opreste(t) { blocat = t; murdar = true; },
    colturi: () => [[-0.6, 2.4], [0.6, 2.4], [-0.6, 0], [0.6, 0]].map(([x, z]) => pePagina(dec, x, z)), casuta: () => S * dec.s,
    aseaza(J) { vazut = true; M.dinStare(J); murdar = true; }, comanda(J) { M.comanda(J); }, cade: (J, n) => M.cade(J, n), eveniment: (J, e) => M.eveniment(J, e),
    cadru(J, a, dt, { stat } = {}) {
      if (!vazut) { vazut = true; M.dinStare(J); } const viu = stat ? false : M.pas(dt); if (!stat) { timp += dt; faza += dt * (1 + 0.18 * M.pericol + 0.5 * M.para); } if (!murdar && (stat || (redus && !viu))) { odihna = true; return true; }
      odihna = stat; murdar = false; const t = performance.now(); deseneaza(); incet += (performance.now() - t - incet) * 0.05; return true;                      // pe un procesor foarte slab densitatea coboară la 1
    },
  };
}
