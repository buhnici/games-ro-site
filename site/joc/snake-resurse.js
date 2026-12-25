// ==== Snake — ce se descarcă (v1, 24.12.2026) ====
// Un singur loc care cere fotografiile, texturile și formele, pentru scena 3D și pentru varianta plană. Fundalul vine ca AVIF; unde browserul nu îl cunoaște (iPhone sub iOS 16), ca WebP.
const LOC = new URL("./grafica/snake/", import.meta.url).href, V = "?v=1";
/** Cele două fotografii ale grădinii, în metri față de mijlocul tablei: [x0, x1, y0, y1]. Marginile se cer numai pe ferestrele mai late decât fotografia lată. */
export const PLACI = { inalt: [-950 / 1440, 950 / 1440, -2162 / 1440, 1632 / 1440], lat: [-2104 / 1440, 2104 / 1440, -1130 / 1440, 1170 / 1440], "margine-st": [-2.2, -1.36, -1130 / 1440, 1170 / 1440], "margine-dr": [1.36, 2.2, -1130 / 1440, 1170 / 1440] };
/** Curba de ton scoate roșul plin mai spălăcit decât în fotografii: cât mai rămâne din fiecare culoare unde fructul e roșu. */
export const ROSU = { capsuna: [1, 0.75, 0.48], cirese: [0.98, 0.66, 0.60] };
/** Un loc cu pământ săpat din fiecare fotografie: de aici se ia pământul răscolit de lângă gard, la izbitură. */
export const STRAT = { lat: [1.06, 0.397], inalt: [0.20, -0.862] };
export const DENSITATE_TELEFON = 1054;                                   // pixeli pe metru în fotografiile pentru telefon; cele mari au 1440

/** O cerere care cade se mai încearcă de două ori: pe telefon rețeaua lipsește des câte o clipă. */
async function ia(nume, fel, incercari = 3) {
  for (let k = 1; ; k++) try { const r = await fetch(LOC + nume + V); if (!r.ok) throw new Error(`${nume}: ${r.status}`); return await r[fel](); } catch (e) { if (k >= incercari) throw e; await new Promise((g) => setTimeout(g, 400 * k)); }
}
const tinute = new Map(), oData = (cheie, f) => { if (!tinute.has(cheie)) { const p = f(); tinute.set(cheie, p); p.catch(() => tinute.delete(cheie)); } return tinute.get(cheie); };
/** Formele din snake.json vin strânse: numerele întregi, iar indicii ca diferențe unul față de altul. Aici își iau valorile la loc. */
export function desface(d) {
  const mic = (o) => { for (const k in o) { const v = o[k]; if (Array.isArray(v)) { if (k === "i") for (let j = 1; j < v.length; j++) v[j] += v[j - 1]; else if (k === "p" || k === "c") o[k] = v.map((x) => x / 1e5); else if (k === "uv") o[k] = v.map((x) => x / 1e4); } else if (v && typeof v === "object") mic(v); } };
  if (d.strans) { mic(d.piese); mic(d.fructe); delete d.strans; } d.lovitura ??= { nuia: nuia(), tarana: bulgari() }; return d;
}
const zar = (k) => { const v = Math.sin(k * 127.1) * 43758.5453; return v - Math.floor(v); };
/** Mijlocul nuielei care crapă la izbitură, în metri, pentru gardul din dreapta lovit la y = 0: [x, y, z, raza], de la capătul rupt spre locul unde intră în împletitură. */
const NUIA = [[0.5132, 0.0031, 0.0475, 0.0056], [0.5214, -0.0091, 0.0447, 0.0034], [0.5266, -0.0179, 0.0425, 0.0033], [0.5307, -0.0268, 0.0406, 0.0032], [0.5337, -0.0356, 0.0389, 0.0031], [0.5357, -0.0444, 0.0375, 0.003], [0.5368, -0.0532, 0.0365, 0.0029], [0.5371, -0.062, 0.036, 0.0028]];
/** Nuiaua ruptă: noduri, fire de scoarță și capătul sfâșiat. */
function nuia() {
  const p = [], c = [], i = [], INELE = 34, FETE = 8, nr = 1;
  const loc = (s) => { const u = Math.min(6.999, s * 7), k = Math.floor(u), f = u - k, g = [k - 1, k, k + 1, k + 2].map((j) => NUIA[Math.max(0, Math.min(7, j))]); return [0, 1, 2, 3].map((a) => 0.5 * (2 * g[1][a] + (g[2][a] - g[0][a]) * f + (2 * g[0][a] - 5 * g[1][a] + 4 * g[2][a] - g[3][a]) * f * f + (3 * g[1][a] - g[0][a] - 3 * g[2][a] + g[3][a]) * f * f * f)); };
  for (let r = 0; r < INELE; r++) {
    const s = r / (INELE - 1), [x, y, z, R] = loc(s), a = loc(Math.max(0, s - 0.03)), b = loc(Math.min(1, s + 0.03)), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = [0, 1, 2].map((k) => (b[k] - a[k]) / l), lat = Math.hypot(t[0], t[1]), n = [t[1] / lat, -t[0] / lat, 0], o = [n[1] * t[2], -n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    const umflat = [0.34, 0.78].reduce((v, k) => v + 0.42 * Math.exp(-(((s - k) / 0.022) ** 2)), 1) * (0.94 + 0.12 * zar(r + nr * 50)) * (s > 0.93 ? 1 - (s - 0.93) * 7 : r ? 1 : 0.62), stramb = 0.22 * Math.sin(s * 11 + nr * 2);
    for (let k = 0; k < FETE; k++) {
      const u = (k / FETE) * Math.PI * 2 + s * 0.9, q = R * umflat * (0.86 + 0.26 * zar(k * 3.7 + nr * 9)), e = Math.cos(u) * q + stramb * R, h = Math.sin(u) * q, rupt = r ? 0 : R * (k % 2 ? 0.1 : 0.5 + 1.9 * zar(k * 5.3 + nr * 17));
      p.push(x + n[0] * e + o[0] * h - t[0] * rupt, y + n[1] * e + o[1] * h - t[1] * rupt, z + o[2] * h - t[2] * rupt);
      const fir = 0.34 + 1.05 * zar(k * 2.9 + nr * 23), pata = 0.72 + 0.56 * zar(Math.floor(r / 2) * 7.7 + k * 1.3 + nr * 31), vechi = zar(Math.floor(r / 5) * 3.1 + nr * 5 + k) * 0.35;
      c.push(...(!r ? [0.55, 0.42, 0.26] : r === 1 ? [0.44, 0.32, 0.19] : [0, 1, 2].map((a) => ([0.25, 0.17, 0.1][a] * (1 - vechi) + [0.36, 0.31, 0.25][a] * vechi) * fir * pata)));   // lemnul proaspăt din ruptură e mai deschis decât scoarța
    }
  }
  for (let r = 0; r < INELE - 1; r++) for (let k = 0; k < FETE; k++) { const A = r * FETE + k, B = r * FETE + ((k + 1) % FETE); i.push(A, B, B + FETE, A, B + FETE, A + FETE); }
  for (const [s, r] of [[0.03, 0], [1, INELE - 1]]) { const v = p.length / 3; p.push(...loc(s).slice(0, 3)); c.push(...(r ? [0.2, 0.14, 0.09] : [0.5, 0.37, 0.22])); for (let k = 0; k < FETE; k++) { const A = r * FETE + k, B = r * FETE + ((k + 1) % FETE); i.push(...(r ? [A, B, v] : [B, A, v])); } }
  return { p, c, i };
}
/** Bulgării săriți la izbitură, tot pentru gardul din dreapta: douăzecifețe strâmbe, pe jumătate îngropate, mai mari și mai dese lângă locul lovit. Triunghiuri fără puncte comune, ca muchiile să rămână tăioase. */
function bulgari(cati = 44) {
  const p = [], c = [], i = [], F = (1 + Math.sqrt(5)) / 2, V = [[-1, F, 0], [1, F, 0], [-1, -F, 0], [1, -F, 0], [0, -1, F], [0, 1, F], [0, -1, -F], [0, 1, -F], [F, 0, -1], [F, 0, 1], [-F, 0, -1], [-F, 0, 1]], T = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let b = 0; b < cati; b++) {
    const u = zar(b * 3.1 + 1) * 6.283, d = Math.sqrt(zar(b * 5.7 + 2)), x = Math.min(0.520, 0.497 + Math.cos(u) * d * 0.036), y = Math.sin(u) * d * 0.058, r = (0.0013 + 0.0040 * zar(b * 7.3 + 3) ** 2.2) * (1.25 - 0.45 * d), ton = 0.6 + 0.6 * zar(b * 9.1 + 4), w = zar(b * 2.3) * 6.283, lung = 0.7 + 0.6 * zar(b * 4.9);
    const v = V.map((q, k) => { const e = (0.62 + 0.62 * zar(b * 13.7 + k * 3.3)) * r / 1.9, X = q[0] * e * lung, Y = q[1] * e; return [x + X * Math.cos(w) - Y * Math.sin(w), y + X * Math.sin(w) + Y * Math.cos(w), Math.max(0, r * 0.35 + q[2] * e * 0.8)]; });
    for (let k = 0; k < 60; k++) { i.push(p.length / 3); p.push(...v[T[k]]); c.push(0.150 * ton, 0.098 * ton, 0.058 * ton); }
  }
  return { p, c, i };
}
export const forme = () => oData("forme", async () => desface(await ia("snake.json", "json")));
export const lumina = () => oData("lumina", () => ia("lumina.bin", "arrayBuffer"));

/** O imagine decodată pe alt fir. `intoarsa` = cu susul în jos, cum o vor texturile. */
async function decodata(b, intoarsa) {
  try { return await createImageBitmap(b, { imageOrientation: intoarsa ? "flipY" : "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
  catch { const i = new Image(), u = URL.createObjectURL(b); try { await new Promise((da, nu) => { i.onload = da; i.onerror = () => nu(new Error("Imaginea nu se poate citi")); i.src = u; }); } finally { URL.revokeObjectURL(u); } return i; }
}
export const imagine = async (nume, intoarsa = false) => decodata(await ia(`${nume}.webp`, "blob"), intoarsa);
let areAvif = null;
/** Ce a ales browserul pentru fotografia mică din pagină spune și ce știe să citească. */
const stieAvif = () => (areAvif ??= (async () => {
  const i = document.querySelector("#decor img"); if (!i) return false;
  if (!i.complete) await new Promise((g) => { i.addEventListener("load", g, { once: true }); i.addEventListener("error", g, { once: true }); setTimeout(g, 4000); });
  return i.naturalWidth > 0 && /\.avif(\?|$)/.test(i.currentSrc);
})());
/** Fotografia grădinii: `nume` = „lat-telefon”, „inalt”… Dacă AVIF-ul nu se lasă citit, vine perechea WebP. */
export async function fundal(nume, intoarsa = false) {
  if (await stieAvif()) try { return await decodata(new Blob([await ia(`fundal-${nume}.avif`, "arrayBuffer")], { type: "image/avif" }), intoarsa); } catch { areAvif = Promise.resolve(false); }
  return imagine(`fundal-${nume}`, intoarsa);
}
/** Câți octeți are fiecare fotografie mare, ca [AVIF, WebP], și cât au voie să adune într-o vizită: restul jocului are cam doi milioane, iar tot jocul rămâne sub cinci. */
export const OCTETI = { lat: [1808429, 2295234], "lat-telefon": [1098401, 1334436], inalt: [1366527, 1730708], "inalt-telefon": [824529, 999730] }, BUGET = 2950000;
/**
 * Ce fotografie mare trebuie pentru `ppm` pixeli de ecran pe metru, pe o placă ce ține texturi de cel mult `maxim` pixeli. `duse` = cele cerute deja în vizita asta:
 * cea plină vine numai dacă încape în buget lângă ele, iar pe un ecran care se poate roti numai dacă mai rămâne loc și pentru cealaltă orientare. Cea de telefon vine oricând.
 */
export function pentru(placa, ppm, maxim = 4096, duse = [], { webp = false, rotire = false } = {}) {
  const alta = placa === "lat" ? "inalt" : "lat", nume = [...new Set([...duse, placa])]; if (ppm <= DENSITATE_TELEFON * 1.12 || maxim < (placa === "lat" ? 4208 : 3794)) return `${placa}-telefon`;
  if (rotire && !nume.some((n) => n.startsWith(alta))) nume.push(`${alta}-telefon`); return nume.reduce((s, n) => s + OCTETI[n][webp ? 1 : 0], 0) <= BUGET ? placa : `${placa}-telefon`;
}
/** Aceeași alegere, cu ce știe browserul acesta. */
export const alege = async (placa, ppm, maxim, duse) => pentru(placa, ppm, maxim, duse, { webp: !(await stieAvif()), rotire: matchMedia("(pointer: coarse)").matches });

/** Cele două fâșii care prelungesc fotografia lată: spre tablă se topesc în ea pe zece centimetri, iar în afară se sting. */
export const margini = () => oData("margini", () => Promise.all(["margine-st", "margine-dr"].map(async (nume) => {
  const i = await fundal(nume), k = Object.assign(document.createElement("canvas"), { width: i.width, height: i.height }), g = k.getContext("2d"), st = nume.endsWith("st"), d = g.createLinearGradient(st ? k.width : 0, 0, st ? 0 : k.width, 0);
  for (const [q, a] of [[0, 0], [0.03, 0.12], [0.06, 0.5], [0.09, 0.88], [0.12, 1], [0.84, 1], [1, 0]]) d.addColorStop(q, `rgba(0,0,0,${a})`); g.drawImage(i, 0, 0); i.close?.(); g.globalCompositeOperation = "destination-in"; g.fillStyle = d; g.fillRect(0, 0, k.width, k.height); return { nume, img: k };
})));

/** Hărțile unui material: culoarea, relieful, asprimea. */
export const harti = (nume) => Promise.all(["c", "n", "r"].map((k) => imagine(`${nume}_${k}`, true)));
/** Cât rămâne din lumina pământului într-o umbră, pe roșu, verde și albastru: măsurat în fotografiile din Blender. Umbrele se înmulțesc peste fotografie, deci crăpăturile și bulgării se văd și prin ele. */
export const UMBRA = [0.352, 0.338, 0.364], CU_UMBRA = `rgb(${UMBRA.map((v) => Math.round(v * 255)).join(",")})`;
/** Umbra moale, frunza, pasărea și albina se desenează o dată, în 2D; le folosesc amândouă variantele. Primele trei se pun prin înmulțire. */
export function semne() {
  const c = (l, h, f) => { const k = Object.assign(document.createElement("canvas"), { width: l, height: h }); f(k.getContext("2d")); return k; };
  const incetosat = (l, h, r, f) => {   // umbra e difuză: aceeași formă, pusă de multe ori, puțin mutată (filtrul `blur` lipsește în Safari)
    const forma = c(l, h, f); return c(l, h, (g) => { const n = 40; g.globalAlpha = 1; for (let i = 0; i < n; i++) { const u = i * 2.399963, q = r * Math.sqrt((i + 0.5) / n); g.globalAlpha = 1 / (i + 1); g.globalCompositeOperation = i ? "source-over" : "copy"; g.drawImage(forma, Math.cos(u) * q, Math.sin(u) * q); } });
  };
  return {
    pata: c(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 2, 32, 32, 32); for (const [k, a] of [[0, 1], [0.35, 0.92], [0.6, 0.55], [0.82, 0.16], [1, 0]]) d.addColorStop(k, CU_UMBRA.replace(")", `,${a})`).replace("rgb", "rgba")); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }),
    frunza: incetosat(128, 128, 2.6, (g) => { g.fillStyle = g.strokeStyle = CU_UMBRA; g.translate(66, 62); g.beginPath(); g.moveTo(-36, 7); g.bezierCurveTo(-30, -16, -2, -27, 24, -17); g.bezierCurveTo(34, -13, 44, -13, 56, -16); g.bezierCurveTo(47, -5, 38, 6, 24, 14); g.bezierCurveTo(4, 25, -24, 24, -36, 7); g.fill(); g.lineWidth = 3.4; g.lineCap = "round"; g.beginPath(); g.moveTo(-35, 7); g.quadraticCurveTo(-50, 8, -58, 19); g.stroke(); }),
    /* o rândunică: aripi de seceră, coadă despicată */
    pasare: incetosat(256, 256, 4.5, (g) => { g.fillStyle = CU_UMBRA; g.translate(132, 128); g.beginPath(); g.moveTo(50, 0); g.bezierCurveTo(42, -10, 24, -13, 4, -11); g.bezierCurveTo(-14, -9, -26, -6, -36, -5); g.lineTo(-36, 5); g.bezierCurveTo(-26, 6, -14, 9, 4, 11); g.bezierCurveTo(24, 13, 42, 10, 50, 0); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-30, 0); g.bezierCurveTo(-48, 3 * s, -66, 12 * s, -86, 25 * s); g.bezierCurveTo(-68, 7 * s, -56, 1 * s, -46, 0); g.fill(); g.beginPath(); g.moveTo(27, 8 * s); g.bezierCurveTo(37, 34 * s, 30, 62 * s, -34, 112 * s); g.bezierCurveTo(-2, 74 * s, -4, 40 * s, -10, 8 * s); g.fill(); } }),
    albina: c(64, 64, (g) => { g.translate(32, 32); g.fillStyle = "rgba(232,238,240,.42)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(2, 13 * s, 7, 12, 0.35 * s, 0, 7); g.fill(); g.beginPath(); g.ellipse(-5, 10 * s, 5, 8, 0.7 * s, 0, 7); g.fill(); } g.fillStyle = "#c98a1e"; g.beginPath(); g.ellipse(-7, 0, 14, 7.5, 0, 0, 7); g.fill(); g.fillStyle = "#2a1a0c"; for (const x of [-15, -9, -3]) g.fillRect(x, -7, 2.8, 14); g.fillStyle = "#6e4a1a"; g.beginPath(); g.arc(8, 0, 7, 0, 7); g.fill(); g.fillStyle = "#1c1108"; g.beginPath(); g.arc(16, 0, 4.6, 0, 7); g.fill(); }),
  };
}
