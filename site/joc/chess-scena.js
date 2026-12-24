// ==== ȘAH — scena 3D (v1, 24.12.2026) ====
// Masa și tabla sunt o fotografie calculată în Blender; piesele sunt adevărate, luminate ca acolo, și își lasă umbra pe ea.
// Shaderele: ./chess-lumina.js. Mișcarea: ./chess-miscare.js. Decupajul: ./chess-cadru.js.
import * as T from "../lib/three-grafica-1.js";
import { clamp, creeazaRandator } from "./grafica-comun.js?v=1";
import { CAMERA, CASETA, LAT, MASA, PIESE, RES, decupaj, pePagina, matrice, loc } from "./chess-cadru.js?v=1";
import { creeazaMiscare, matricea, nuanta } from "./chess-miscare.js?v=1";
import * as G from "./chess-lumina.js?v=1";

const FORME = ["K", "Q", "B", "N", "R", "P", "R1", "B1"], PATA = { k: 0, q: 1, b: 2, n: 3, r: 4, p: 5 }, U64 = (64 * Math.PI) / 180;
const ia = async (f, fel) => { const r = await fetch(RES + f); if (!r.ok) throw new Error(`${r.status} ${f}`); return r[fel](); };
/** Imagine decodată în afara firului principal; pe browserele fără opțiunile acestea, ca <img>. */
async function imagine(f) {
  try { return await createImageBitmap(await ia(f, "blob"), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
  catch (e) { const i = new Image(); i.src = RES + f; try { await i.decode(); } catch { throw e; } return i; }
}
async function textura(f, { srgb = false, mip = true, repeta = T.ClampToEdgeWrapping, finete = 4 } = {}) {
  const t = new T.Texture(await imagine(f)); t.flipY = false; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = repeta; t.anisotropy = finete; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

/** Semnele, strunjite ca în chess.py: cuiul, inelul, postavul și rama subțire a tastaturii. */
function forme() {
  const strung = (pr, n, inchis) => { const v = [], nr = [], ix = [], m = pr.length; for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < m; j++) { const [r, z] = pr[j], p = pr[inchis ? (j + m - 1) % m : Math.max(0, j - 1)], q = pr[inchis ? (j + 1) % m : Math.min(m - 1, j + 1)]; let nx = q[1] - p[1], nz = p[0] - q[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; v.push(r * c * 1e-3, r * s * 1e-3, z * 1e-3); nr.push(nx * c, nx * s, nz); if (i < n && (inchis || j < m - 1)) { const j1 = (j + 1) % m, A = i * m + j, B = i * m + j1, C = A + m, D = B + m; ix.push(A, C, B, B, C, D); } } } return { v, nr, ix }; };
  const cutie = (r, x0, y0, x1, y1, z0, z1, t) => { const b = r.v.length / 3, P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0 + t, y0 + t, z1], [x1 - t, y0 + t, z1], [x1 - t, y1 - t, z1], [x0 + t, y1 - t, z1]]; let k = b; for (const [f, n] of [[[4, 5, 6, 7], [0, 0, 1]], [[0, 1, 5, 4], [0, -1, 0.7]], [[1, 2, 6, 5], [1, 0, 0.7]], [[2, 3, 7, 6], [0, 1, 0.7]], [[3, 0, 4, 7], [-1, 0, 0.7]]]) { const l = Math.hypot(...n); for (const i of f) { r.v.push(...P[i]); r.nr.push(n[0] / l, n[1] / l, n[2] / l); } r.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; } return r; };
  const inel = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [21.6 + 1.55 * Math.cos(a), 1 + Math.sin(a)]; }), gol = () => ({ v: [], nr: [], ix: [] }), q = CASETA / 2, r = gol(), e = q - 0.0006;
  /* rama: patru laturi îmbinate la colț, cu muchia rotunjită, ca să prindă soarele și pe caseta deschisă, și pe cea închisă */
  const pr = [[0, 0], [0.4, 0.75], [1.1, 1.25], [2, 1.25], [2.7, 0.75], [3.1, 0]]; for (let k = 0; k < 4; k++) { const cs = [1, 0, -1, 0][k], sn = [0, 1, 0, -1][k]; for (let i = 0; i < pr.length - 1; i++) { const [a, za] = pr[i], [b, zb] = pr[i + 1], A = e - a / 1000, B = e - b / 1000, n = Math.hypot(b - a, zb - za), ny = (za - zb) / n, nz = (b - a) / n, t = r.v.length / 3; for (const [x, y, z] of [[-A, -A, za], [A, -A, za], [B, -B, zb], [-B, -B, zb]]) { r.v.push(x * cs - y * sn, x * sn + y * cs, z / 1000); r.nr.push(-ny * sn, ny * cs, nz); } r.ix.push(t, t + 1, t + 2, t, t + 2, t + 3); } }
  return { cui: strung([[5.6, 0], [5.6, 0.25], [5.1, 0.95], [3.6, 1.75], [1.8, 2.15], [0, 2.25]], 28, false), inel: strung(inel, 64, true), postav: cutie(gol(), -q + 0.0012, -q + 0.0012, q - 0.0012, q - 0.0012, 0, 0.0009, 0.0003), cursor: r };
}

export async function creeazaScena(canvas, { redus = false, laSunet, laDecor } = {}) {
  let murdar = true, umbre = true;
  const R = creeazaRandator(T, canvas, { bloom: 0, raza: 0, prag: 1, laTreapta: () => { murdar = umbre = true; potrivesteTreapta(); } }), renderer = R.renderer;
  /* tabelul de culoare e în shadere: ce iese de acolo e deja imagine de ecran */
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 10); let W = Math.max(2, canvas.clientWidth || 390), H = Math.max(2, canvas.clientHeight || 844), dec = decupaj(W, H);
  const M = creeazaMiscare({ redus, laSunet });

  const cereFond = (nume) => (fond[nume] ||= Promise.all(["soare", "cer"].map((x) => textura(`masa_${nume}_${x}.webp`, { finete: 1 }))).then((t) => { for (const q of t) renderer.initTexture(q); return (fond[nume].t = t); }).catch((e) => { delete fond[nume]; throw e; })), fond = {};
  const [date, lut, reflexii, bin, normale, carpen, nuc, ao, pete] = await Promise.all([ia("date.json", "json"), textura("lut.webp", { mip: false, finete: 1 }), ia("reflexii.bin", "arrayBuffer"), ia("piese.bin", "arrayBuffer"), textura("piese_normale.webp"), textura("piese_carpen.webp", { srgb: true }), textura("piese_nuc.webp", { srgb: true }), textura("piese_ao.webp"), textura("contact.webp", { mip: false, finete: 1 }), cereFond(dec.nume)]);
  Object.assign(date, { SOARE: G.SOARE, CAMERA, CASETA, LAT, MASA, C: Math.cos(U64), S: Math.sin(U64) });

  /* granulația filmului: 256 × 256, puțin legată de la un punct la altul, ca în chess.py */
  const gr = new Uint8Array(65536 * 4); { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), z = Float32Array.from({ length: 65536 }, () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r())); for (let i = 0; i < 65536; i++) gr[i * 4] = clamp(((2 * z[i] + z[(i + 65280) & 65535] + z[(i + 256) & 65535] + z[(i & ~255) | ((i + 255) & 255)] + z[(i & ~255) | ((i + 1) & 255)]) / 2.83 + 4) * 32, 0, 255); }
  const gran = new T.DataTexture(gr, 256, 256); gran.wrapS = gran.wrapT = T.RepeatWrapping; gran.needsUpdate = true;
  const refl = new T.DataTexture(new Uint16Array(reflexii), 64, 96, T.RGBAFormat, T.HalfFloatType); refl.wrapS = T.RepeatWrapping; refl.minFilter = refl.magFilter = T.LinearFilter; refl.needsUpdate = true;

  /* planul soarelui: două axe și adâncimea, potrivite pe tablă și pe locurile pieselor luate */
  const l = G.SOARE, ax = (() => { const n = Math.hypot(l[1], l[0]); return [-l[1] / n, l[0] / n, 0]; })(), bx = [l[1] * ax[2] - l[2] * ax[1], l[2] * ax[0] - l[0] * ax[2], l[0] * ax[1] - l[1] * ax[0]];
  const cutie = [], intinde = (v) => { let a = 9, b = -9; for (const p of cutie) { const d = p[0] * v[0] + p[1] * v[1] + p[2] * v[2]; a = Math.min(a, d); b = Math.max(b, d); } return [a - 0.004, b + 0.004]; }; for (const x of [-0.27, 0.42]) for (const y of [-0.24, 0.36]) for (const z of [MASA, 0.12]) cutie.push([x, y, z]);
  const ea = intinde(ax), eb = intinde(bx), ed = (([a, b]) => [a, b + 0.07])(intinde(l)), pas = Math.max(ea[1] - ea[0], eb[1] - eb[0]), rand = (v, a, k) => new T.Vector4(v[0] / k, v[1] / k, v[2] / k, -a / k), k = ed[1] - ed[0];
  date.umbraMetri = pas;
  const LUMI = { uLa: { value: rand(ax, ea[0], pas) }, uLb: { value: rand(bx, eb[0], pas) }, uLc: { value: new T.Vector4(-l[0] / k, -l[1] / k, -l[2] / k, ed[1] / k) } };
  const tinta = (n) => { const t = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true }); return t; };
  let tUmbra = tinta(2048); const tContact = new T.WebGLRenderTarget(768, 768, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false });
  const VP = new T.Matrix4(), U = { ...LUMI, tLut: { value: lut }, tGran: { value: gran }, tUmbra: { value: tUmbra.texture }, uGran: { value: new T.Vector2(1 / 256, 1 / 256) }, uProbe: { value: 1 }, uProba: { value: 0 }, uClar: { value: 0 }, uVP: { value: VP }, uCam: { value: new T.Vector3(...CAMERA) }, tReflexii: { value: refl } };
  const shader = (v, frag, u, p = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: frag, uniforms: u, defines: { UMBRE: 16, HARTA: "2048." }, toneMapped: false, ...p });

  /* masa */
  const uM = { ...U, tSoare: { value: null }, tCer: { value: null }, tContact: { value: tContact.texture }, uDec: { value: new T.Vector4() }, uTan: { value: new T.Vector4() }, uGol: { value: new T.Vector2() }, uMarcat: { value: [0, 1, 2, 3].map(() => new T.Vector4()) } };
  const masa = new T.Mesh(new T.PlaneGeometry(2, 2), shader(G.masaV, G.masaF(date), uM, { depthTest: false, depthWrite: false })); masa.frustumCulled = false; masa.renderOrder = -5; scene.add(masa);

  /* instanțe: o geometrie, atribute pe exemplar, oglindite și în harta umbrelor */
  const sUmbra = new T.Scene(), sContact = new T.Scene(), sCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function instante(g, n, comp, material, materialUmbra, ordine = 0) {
    const a = {}, q = new T.InstancedBufferGeometry(); q.index = g.index; for (const [kk, v] of Object.entries(g.attributes)) q.setAttribute(kk, v); for (const [kk, m] of Object.entries(comp)) { a[kk] = new T.InstancedBufferAttribute(new Float32Array(n * m), m); a[kk].setUsage(T.DynamicDrawUsage); q.setAttribute(kk, a[kk]); } q.instanceCount = 0;
    const o = [], pune = (s, m) => { const x = new T.Mesh(q, m); x.frustumCulled = false; x.renderOrder = ordine; x.visible = false; s.add(x); o.push(x); }; if (material) pune(scene, material); if (materialUmbra) pune(sUmbra, materialUmbra);
    return { a, n: 0, max: n, o, adauga() { return this.n < n ? this.n++ : n - 1; }, gata() { q.instanceCount = this.n; for (const x of o) x.visible = this.n > 0; if (this.n) for (const kk in a) a[kk].needsUpdate = true; this.n = 0; } };
  }
  const grup = {}, mUmbraP = shader(G.umbraPiesaV, G.umbraF, LUMI, { side: T.DoubleSide }), mUmbraS = shader(G.umbraSemnV, G.umbraF, LUMI, { side: T.DoubleSide });
  const lemn = { alb: shader(G.piesaV, G.piesaF(date, true), { ...U, tNormala: { value: normale }, tLemn: { value: carpen }, tAo: { value: ao } }), negru: shader(G.piesaV, G.piesaF(date, false), { ...U, tNormala: { value: normale }, tLemn: { value: nuc }, tAo: { value: ao } }) }, inaltimi = {};
  for (const fm of FORME) {
    const d = date.piese[fm], g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Int16Array(bin, d.la, d.v * 3), 3, true)); g.setAttribute("uv", new T.BufferAttribute(new Uint16Array(bin, d.la + d.v * 6, d.v * 2), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, d.la + d.v * 10, d.i), 1)); inaltimi[fm] = d.culcat;
    for (const c of fm === "R1" ? ["alb"] : fm === "B1" ? ["negru"] : ["alb", "negru"]) grup[fm + c] = instante(g, fm === "P" ? 8 : 10, { iA: 4, iB: 4, iC: 4, iL: 4, iT: 4 }, lemn[c], mUmbraP);
  }
  const mSemn = shader(G.semnV, G.semnF(date), U, { side: T.DoubleSide }), semne = {}; for (const [n, q] of Object.entries(forme())) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(q.v, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(q.nr, 3)); g.setIndex(q.ix); semne[n] = instante(g, n === "cui" ? 40 : 14, { iP: 4, iL: 4, iF: 2 }, mSemn, mUmbraS, 1); }
  const petic = (() => { const q = new T.PlaneGeometry(1, 1), i = instante(q, 90, { iP: 4, iC: 4 }, null, null), m = new T.Mesh(new T.InstancedBufferGeometry(), shader(G.contactV, G.contactF, { tPete: { value: pete } }, { blending: T.MultiplyBlending, premultipliedAlpha: true, depthTest: false, depthWrite: false })); const g = m.geometry; g.index = q.index; g.setAttribute("position", q.attributes.position); for (const kk in i.a) g.setAttribute(kk, i.a[kk]); m.frustumCulled = false; sContact.add(m); return { ...i, gata() { g.instanceCount = this.n; m.visible = this.n > 0; for (const kk in i.a) i.a[kk].needsUpdate = true; this.n = 0; } }; })();

  /* lumina într-un loc: cât cer ajunge acolo și cât soare lasă cercevelele */
  const camp = date.camp, intre = (v, x) => { let i = 0; while (i < v.length - 2 && x > v[i + 1]) i++; return [i, clamp((x - v[i]) / (v[i + 1] - v[i]), -0.3, 1.3)]; };
  const cerul = (x, y) => { const [i, a] = intre(camp.x, x), [j, b] = intre(camp.y, y), n = camp.y.length, q = (ii, jj, c) => camp.v[ii * n + jj][c]; return [0, 1, 2].map((c) => (q(i, j, c) * (1 - a) + q(i + 1, j, c) * a) * (1 - b) + (q(i, j + 1, c) * (1 - a) + q(i + 1, j + 1, c) * a) * b); };
  const sm = Uint8Array.from(atob(date.soareMasa.v), (c) => c.charCodeAt(0)), ns = date.soareMasa.n; const soarele = (x, y, z) => { if (z > -0.01 && Math.max(Math.abs(x), Math.abs(y)) < LAT) return 1; const u = clamp((x / date.soareMasa.metri + 0.5) * ns, 0, ns - 1) | 0, v = clamp((y / date.soareMasa.metri + 0.5) * ns, 0, ns - 1) | 0; return sm[v * ns + u] / 255; };
  /* cât din cerul ferestrei acoperă vecinii: aceleași pete de umbră, citite în mijlocul piesei */
  const pata = (() => { const c = document.createElement("canvas"), n = 32; c.width = n * 6; c.height = n * 2; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(pete.image, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; return (i, x, y) => { const u = ((x / 0.2 + 0.5) * n) | 0, v = ((0.5 - y / 0.2) * n) | 0; return u < 0 || v < 0 || u >= n || v >= n ? 1 : d[(v * c.width + i * n + u) * 4] / 255; }; })();

  /** Din numerele mișcării în atributele de pe placa grafică. */
  const mt = new Float32Array(12);
  function potriveste() {
    const S = M.stare, vii = []; for (const p of M.P.values()) { const q = S.toate.get(p.id); if (q && p.vazuta) vii.push([p, q]); }
    for (const [p, q] of vii) {
      const g = grup[q.forma + (q.alb ? "alb" : "negru")], i = g.adauga(); p.culcat = inaltimi[q.forma]; matricea(p, q.fel, mt); g.a.iA.array.set(mt.subarray(0, 4), i * 4); g.a.iB.array.set(mt.subarray(4, 8), i * 4); g.a.iC.array.set(mt.subarray(8, 12), i * 4);
      let v = 1; for (const [o, w] of vii) if (o !== p && o.jos < 0.5 && Math.abs(o.x - p.x) < 0.1 && Math.abs(o.y - p.y) < 0.1) v *= 1 - (1 - pata(PATA[w.fel], p.x - o.x, p.y - o.y)) * 0.9; const n = q.nu || (q.nu = nuanta(q.id)), jos = p.z < -0.012 || Math.max(Math.abs(p.x), Math.abs(p.y)) > LAT ? MASA : 0, h = p.z - jos;
      const c = cerul(p.x, p.y); g.a.iL.array.set([...c, soarele(p.x, p.y, p.z)], i * 4); g.a.iT.array.set([n.ton, n.sat, jos, Math.max(0.35, v + (1 - v) * clamp(h / 0.06, 0, 1))], i * 4);
      const pc = petic.adauga(), cz = p.jos > 0.5 ? 1 : 0, t = 1 - Math.min(1, h / 0.045), rs = 0.2 * (1 + h * 3); petic.a.iP.array.set([p.x + h * 0.25, p.y - h * 0.05, rs, 0], pc * 4); petic.a.iC.array.set([PATA[q.fel], cz, h > 0.0015 ? clamp(t * 0.96, 0, 0.96) : 1, cz ? (p.dir * Math.PI) / 180 : 0], pc * 4);
    }
    for (const g of Object.values(grup)) g.gata();
    for (const s of M.semne.values()) { if (!s.k) continue; const g = semne[s.fel], i = g.adauga(), e = s.k * s.k * (3 - 2 * s.k), z = -0.0026 * (1 - e) + (s.fel === "cursor" ? 0.0004 : 0), c = cerul(s.x, s.y); g.a.iP.array.set([s.x, s.y, z, s.fel === "inel" || s.fel === "cui" ? 0.7 + 0.3 * e : 1], i * 4); g.a.iL.array.set([...c, 1], i * 4); g.a.iF.array.set([s.fel === "postav" ? 1 : s.fel === "cursor" ? 0.3 : 0, s.c / 63], i * 2); if (s.fel === "cui") { const pc = petic.adauga(); petic.a.iP.array.set([s.x, s.y, 0.078, 0], pc * 4); petic.a.iC.array.set([5, 0, 0.98 * e, 0], pc * 4); } }
    for (const g of Object.values(semne)) g.gata(); petic.gata();
    const u = uM.uMarcat.value; let i = 0; for (const [c, s] of M.lemn) { if (i > 3) break; const [x, y] = loc(c); u[i++].set(x, y, s.k * s.k * (3 - 2 * s.k), ((c & 7) + (c >> 3)) & 1 ? 1 : 0); } for (; i < 4; i++) u[i].set(0, 0, 0, 0);
  }
  /** Umbra soarelui și umbra de contact, numai când s-a mișcat ceva. Se cheamă de dinăuntrul desenului, ca măsurătoarea vitezei să le numere. */
  const alb = new T.Color(1, 1, 1), eraC = new T.Color(); let lucru = false;
  function umbreste() { const rt = renderer.getRenderTarget(); renderer.getClearColor(eraC); const eraA = renderer.getClearAlpha(); lucru = true; renderer.setClearColor(alb, 1); renderer.setRenderTarget(tUmbra); renderer.clear(); renderer.render(sUmbra, sCam); renderer.setRenderTarget(tContact); renderer.clear(); renderer.render(sContact, sCam); renderer.setRenderTarget(rt); renderer.setClearColor(eraC, eraA); lucru = false; umbre = false; }
  scene.onBeforeRender = () => { if (!lucru && (umbre || masoara)) umbreste(); };
  const clar = () => { const d = window.devicePixelRatio || 1; U.uClar.value = clamp(d / Math.min(d, R.setari.dpr) - 1, 0, 0.6); };
  function potrivesteTreapta() { clar(); const n = [1024, 2048, 3072][R.treapta], u = [8, 16, 24][R.treapta]; if (tUmbra.width !== n) { tUmbra.dispose(); tUmbra = tinta(n); U.tUmbra.value = tUmbra.texture; } for (const m of [masa.material, lemn.alb, lemn.negru, mSemn]) if (m.defines.UMBRE !== u || m.defines.HARTA !== `${n}.`) { Object.assign(m.defines, { UMBRE: u, HARTA: `${n}.` }); m.needsUpdate = true; } umbre = true; }

  /* Fotografia și decupajul ei se schimbă numai împreună. După o rotire, până vine cealaltă fotografie, tabla se vede întreagă din cea veche; dacă nu vine, se cere din nou, din ce în ce mai rar. */
  let mort = false, ceasFond = 0, rabdare = 1.5;
  const gata = (nume) => !!fond[nume]?.t;
  function adu(nume) {
    clearTimeout(ceasFond); if (mort || gata(nume)) return;
    cereFond(nume).then(() => { if (!mort && dec.nume !== nume && decupaj(W, H).nume === nume) { incadreaza(); laDecor?.(); } }, () => { if (!mort && decupaj(W, H).nume === nume) ceasFond = setTimeout(() => adu(nume), (rabdare = Math.min(30, rabdare * 2)) * 1000); });
  }
  const dinNou = () => { rabdare = 1.5; if (!mort && dec.provizoriu) adu(decupaj(W, H).nume); }; addEventListener("online", dinNou);
  function incadreaza() {
    const vrea = decupaj(W, H).nume, are = gata(vrea) ? vrea : ["inalt", "lat"].find(gata); if (are !== vrea) adu(vrea); dec = decupaj(W, H, are); M.incadreaza(dec); [uM.tSoare.value, uM.tCer.value] = fond[are].t; uM.uGol.value.set(+dec.gol[0], +dec.gol[1]); VP.fromArray(matrice(dec)); const im = dec.im, w = W / dec.s, h = H / dec.s, p = im.w / im.tw; uM.uDec.value.set(dec.x / im.w, 1 - 0, w / im.w, h / im.h); uM.uDec.value.set(dec.x / im.w, (dec.y + h) / im.h, w / im.w, -h / im.h);
    uM.uTan.value.set((dec.x + w / 2 - im.w / 2) / p, (im.h / 2 - dec.y - h / 2) / p + im.cy, w / 2 / p, h / 2 / p); murdar = umbre = true;
  }
  function deseneaza() { potriveste(); return R.deseneaza(scene, camera); }

  let odihna = false, masoara = false, vazut = false;
  /* Costul unui cadru se ia cu tot cu umbre, fiindcă în mișcare se refac la fiecare cadru. Altfel codul comun ar crede că placa duce o treaptă pe care nu o duce. */
  const cost = R.cost; R.cost = (...a) => { const era = masoara; masoara = true; try { return cost(...a); } finally { masoara = era; umbre = true; } };
  M.aseaza(M.stare, dec); potrivesteTreapta(); incadreaza();
  /* Într-o partidă de șah scena se mișcă o jumătate de secundă, apoi stă: numărătoarea codului comun, făcută pentru jocuri care curg, ar ajunge la o hotărâre abia după multe mutări.
     Aici se socotește după fiecare mișcare: dacă au scăpat cadre și un cadru chiar costă prea mult, de două ori, treapta coboară cât tabla stă pe loc.
     Costul se ia de două ori, la un sfert de secundă distanță, și se ține cel mic: placa nu e pedepsită pentru altă treabă a calculatorului. */
  let vii = 0, lente = 0, greu = 0, fixat = false, inMiscare = false, intai = 0, rabda = 0;
  function socoteste(viu, dt) {
    if (viu) { if (inMiscare && dt < 0.4) { vii++; if (dt > 1 / 55) lente++; } inMiscare = true; return; }
    inMiscare = false; if (fixat || R.treapta === 0) return;
    if (intai) {
      rabda -= dt; if (rabda > 0) return; const c = Math.min(intai, R.cost(scene, camera, 3)); intai = 0; vii = lente = 0;
      if (c < 16) greu = 0; else if (++greu >= 2 || c > 40) { greu = 0; R.puneTreapta(R.treapta - 1); murdar = umbre = true; } return;
    }
    if (vii < 14) return; const rau = lente > vii * 0.12; vii = lente = 0; if (!rau) return; const c = R.cost(scene, camera, 3); if (c < 16) greu = 0; else { intai = c; rabda = 0.25; }
  }
  const Z = {
    M, get dec() { return dec; }, plan: false,
    marime(L, h) { W = Math.max(2, L); H = Math.max(2, h); R.marime(W, H); clar(); incadreaza(); if (vazut && !masoara && deseneaza()) murdar = false; },      // schimbarea mărimii golește canvasul: se desenează pe loc, ca să nu apară un cadru gol
    async gata() { masoara = true; try { deseneaza(); return await R.calibreaza(scene, camera); } finally { masoara = false; murdar = umbre = true; } },
    pierdut() { mort = true; clearTimeout(ceasFond); removeEventListener("online", dinNou); R.pierdut = true; R.elibereaza(); },
    /** Cealaltă fotografie, adusă din timp pe telefon, ca rotirea să nu aștepte rețeaua. Dacă nu vine, nu se întâmplă nimic: se cere din nou la rotire. */
    cealalta() { if (!mort) cereFond(dec.nume === "lat" ? "inalt" : "lat").catch(() => {}); }, fixeaza(t) { fixat = true; R.fixeaza(t); murdar = umbre = true; }, info: () => ({ ...R.info(), piese: M.P.size, vie: !odihna }), cost: () => { potriveste(); return R.cost(scene, camera, 6); },
    colturi: () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => pePagina(dec, a * LAT, b * LAT).slice(0, 2)), loc: (c) => pePagina(dec, ...loc(c)), improspateaza() { murdar = umbre = true; },
    /** Numai pentru probe și pentru imaginile variantei plane: 1 = doar semnele, pe negru; 2 / 3 = piesele pe negru / pe alb; 4 = numai umbra soarelui. */
    proba(v) { U.uProba.value = v; murdar = true; }, uniforme: U,
    cadru(J, a, dt, { mod, stat }) {
      if (masoara) return false; const viu = M.pas(stat ? 0 : dt), liniste = mod !== "joc"; if (viu) umbre = true; if (!liniste && !stat) socoteste(viu, dt);
      if (!viu && !murdar && odihna) { if (liniste) R.urmareste(dt, scene, camera, { liniste }); return true; }          // nimic nou: rămâne ultimul cadru, iar placa grafică se odihnește
      odihna = !viu; murdar = false; vazut = true; if (!deseneaza()) { murdar = umbre = true; return false; } R.urmareste(dt, scene, camera, { liniste }); return true;
    },
  };
  await R.pregateste(scene, camera); return Z;
}
