// ==== Blocuri — scena (v1, 24.12.2026) ====
// Decorul e o fotografie calculată în Blender, păstrată în lumină liniară și despărțită în foc și restul; piesele sunt adevărate, luminate cu aceleași surse, iar peste toate trece o singură developare.
// Ordinea unui cadru: silueta pieselor → harta umbrelor → scena în lumină liniară (decor, piese, cioburi, flacără, scântei) → developarea pe ecran.
// Mișcarea: ./blocuri-miscare.js. Materialele: ./blocuri-lumina.js.
import * as T from "../lib/three-grafica-1.js";
import { creeazaRandator } from "./grafica-comun.js?v=1";
import { ROTIRI, COL, RAND } from "./blocuri.js?v=1";
import { S, CAMERA, MIEZ, PANZE, FLACARA, RES, decupaj, pePagina, proiectie } from "./blocuri-cadru.js?v=1";
import { creeazaMiscare } from "./blocuri-miscare.js?v=1";
import { HARTA, matHarta, matDecor, matPiese, matMasca, matFlacara, matFinis, matScantei, matPraf, textura, granulatie, plase, uneste } from "./blocuri-lumina.js?v=1";

/** Cât strălucește flacăra în fiecare din cele 24 de cadre: din semnalul ăsta pâlpâie și lumina de pe piese, scânduri și zid. */
const PUTERE = [1.011, 0.98, 0.969, 0.939, 0.955, 0.965, 0.993, 0.978, 1.006, 1.021, 1.043, 1.037, 1.03, 1.022, 1.025, 1.012, 1.007, 1.005, 1.003, 0.998, 1.003, 0.975, 1.0, 1.024];
const RAFTUL = 0.165;                                                    // cât de în spate stă piesa pe raft: de acolo sosește
const LA = 13;                                                          // cadre de flacără pe secundă
/** Focul la momentul `t`, cu foaia ajunsă la `faza` (se adună din mers, ca ritmul să se poată schimba fără salturi): [cadrul din foaie, cât spre următorul, puterea luminii, cât a coborât spre roșu]. */
export function focul(t, faza, { redus = false, pericol = 0, para = 0 } = {}) {
  if (redus) return [4, 0, 1 + 0.012 * Math.sin(t * 0.8), pericol * 0.35];
  const n = faza * LA, i = Math.floor(n) % 24, f = n - Math.floor(n), k = f * f * (3 - 2 * f), p = PUTERE[i] * (1 - k) + PUTERE[(i + 1) % 24] * k;
  const incet = 0.035 * Math.sin(t * 1.7 + 1.3 * Math.sin(t * 0.61)) + 0.028 * Math.sin(t * 4.3 + 2.1 * Math.sin(t * 1.13)), iute = 0.022 * Math.sin(t * 11.7 + 1.7 * Math.sin(t * 3.1)) + 0.014 * Math.sin(t * 19.3), a = 1 + 1.1 * pericol;
  return [i, f, 1 + (p - 1) * 1.5 * a + (incet + iute) * a - 0.10 * pericol + 0.42 * para, pericol * 0.45];
}

export async function creeazaScena(canvas, { redus = false } = {}) {
  canvas.width = canvas.height = 1;     // după o placă grafică pierdută canvasul are deja mărimea bună, iar randatorul comun ar crede că nu are nimic de potrivit și ar compune la 2 × 2 pixeli
  const R = creeazaRandator(T, canvas, { bloom: 0, laTreapta: () => { murdar = true; } }), renderer = R.renderer; let murdar = true, W = canvas.clientWidth || 390, H = canvas.clientHeight || 844, dec = decupaj(W, H), inchis = false;
  /* Developarea noastră ține loc de compunerea comună: randatorul desenează direct, iar trecerile mici se fac dinăuntrul cadrului lui, deci costul măsurat rămâne cel adevărat */
  Object.defineProperty(R, "setari", { get: () => ({ dpr: [1.25, 1.6, 2][R.treapta], esantioane: 0 }) });
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = false;
  const lume = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 5, 9); camera.up.set(0, 0, 1); camera.position.set(...CAMERA); camera.lookAt(0, 0, CAMERA[2]); camera.updateMatrixWorld(); camera.matrixAutoUpdate = false;
  const plat = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; }, V4 = (...a) => new T.Vector4(...a), alb = plat(255, 255, 255);

  /* întâi decorul și materialele, deodată; focul are foaia lui pe fiecare formă de ecran */
  const fond = {}, cereFond = (n) => (fond[n] ||= Promise.all([textura(`decor_${n}.webp`, { repeta: T.MirroredRepeatWrapping }), textura(`decor_${n}_foc.webp`, { repeta: T.MirroredRepeatWrapping }), textura(`flacara_${n}.webp`)]).then((t) => { t.forEach((x) => renderer.initTexture(x)); fond[n].t = t; return t; }).catch((e) => { delete fond[n]; throw e; }));
  const [, pl, cI, dI, cR, dR, mediu, lut, halou] = await Promise.all([cereFond(dec.im), plase(), textura("intregi_c.webp", { srgb: true, aniso: 2 }), textura("intregi_d.webp", { mip: false }), textura("resturi_c.webp", { srgb: true, aniso: 2 }), textura("resturi_d.webp", { mip: false }), textura("mediu.webp", { mip: false }), textura("lut.webp", { mip: false, intoarsa: false }), textura("halou.webp", { mip: false })]);
  const { geo, meta } = pl, atlas = (c, d, n) => { renderer.initTexture(c); return { c, d: uneste(renderer, d, ...meta.foi[n]).texture }; }, foi = [atlas(cR, dR, "resturi"), atlas(cI, dI, "intregi")], gran = granulatie(); let aratat = dec.im;

  /* uniformele comune: focul, restul luminii, umbrele */
  const uFocul = { value: V4(1, 0, 0, 0) }, uRest = { value: new T.Vector3(1, 1, 1) }, uRestP = { value: new T.Vector3(1, 1, 1) }, uFl = { value: V4(0, 0, 1, 0) }, uGran = { value: gran }, tinta = (w, h, o) => new T.WebGLRenderTarget(w, h, { depthBuffer: false, ...o });
  const masca = tinta(192, 352, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), harta = tinta(192, 704), uHarta = { value: harta.texture }; let ecran = null;
  const camPlat = new T.OrthographicCamera(), patrat = (m) => { const s = new T.Scene(), o = new T.Mesh(new T.PlaneGeometry(2, 2), m); o.frustumCulled = false; s.add(o); return s; };
  const uMasca = { value: masca.texture }, uCat = { value: 1 }, sHarta = patrat(matHarta({ uMasca })), mMasca = matMasca({ uCat }), camMasca = new T.OrthographicCamera(), camSosire = new T.OrthographicCamera(); camMasca.layers.set(1); camSosire.layers.set(2);
  const gol = new Uint8Array(COL * RAND * 4), tGol = new T.DataTexture(gol, COL, RAND); tGol.minFilter = tGol.magFilter = T.LinearFilter; tGol.needsUpdate = true;      // R = cât de acoperit e golul, G = 1 unde e gol: topite împreună, marginile pieselor nu trag nimic în jos

  const uD = { uDecor: { value: alb }, uParte: { value: alb }, uHarta, uMasca, uGol: { value: tGol }, uPanza: { value: V4(0, 0, 1, 1) }, uFocul, uRest, uCreta: { value: [V4(), V4()] }, uCret: { value: V4() }, uGran };
  const decor = new T.Mesh(new T.PlaneGeometry(9, 6), matDecor(uD)); decor.position.set(0, 1.2, 0); decor.frustumCulled = false; decor.renderOrder = -5; { const p = decor.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 1.2); } lume.add(decor);
  const uF = { uFlacara: { value: alb }, uFl, uFocul }, flacara = new T.Mesh(new T.PlaneGeometry(FLACARA.w, FLACARA.h), matFlacara(uF)); flacara.rotation.x = Math.PI / 2; flacara.position.set(FLACARA.x, 0, FLACARA.z); flacara.frustumCulled = false; flacara.renderOrder = 20; lume.add(flacara);

  /* piesele: câte un obiect pe bucată, toate cu aceleași două materiale; nuanța se pune chiar înainte de desen */
  const matP = foi.map((q) => matPiese({ uCul: { value: q.c }, uDat: { value: q.d }, uHarta, uMediu: { value: mediu }, uTon: { value: V4(1, 1, 1, 0) }, uAdanc: { value: 0 }, uFocul, uRest: uRestP, uMetal: { value: 0 } })), obiecte = []; let folosite = 0;
  const lipsa = (cheie) => geo.get(cheie) || geo.get(cheie.replace(/_\d$/, "_0")) || geo.get(`${cheie.slice(0, 2)}_${"0"}${cheie[4]}_0`);
  function obiect() {
    let o = obiecte[folosite++]; if (o) return o; o = new T.Mesh(geo.values().next().value, matP[1]); o.frustumCulled = false; o.rotation.order = "XYZ"; o.userData = { ton: [1, 1, 1], f: 0, liber: 0, y: 0 };
    o.onBeforeRender = (r, s, c, g, m) => { if (!m.uniforms.uTon) return; m.uniforms.uTon.value.set(...o.userData.ton, o.userData.liber); m.uniforms.uMetal.value = o.userData.f === 0 ? 1 : 0; m.uniforms.uAdanc.value = o.userData.y; m.uniformsNeedUpdate = true; }; obiecte.push(o); lume.add(o); return o;
  }
  const ROT = new T.Matrix4(), T1 = new T.Matrix4();
  /**
   * Piesa de piatră are patru fotografii (câte una pe poziție), fiecare în două feluri. Fiecare piatră își alege una după numărul ei și o ține cât e întreagă, întoarsă cu totul la rotire:
   * opt pietre diferite în loc de două, iar prundișul nu se mai schimbă când piesa se rotește.
   */
  function piatra(b) { const k = +b.cheie[1], h = ROTIRI[5][k].length; if (b.cheie[3] !== "0" || +b.cheie[4] !== h - 1) return null; const n = (b.id * 2654435761) >>> 0, k2 = (n >>> 9) % 4, v = (n >>> 14) % 2; return { cheie: `J${k2}_0${ROTIRI[5][k2].length - 1}_${v}`, unghi: ((k2 - k) * Math.PI) / 2, la: [(ROTIRI[5][k2][0].length * S) / 2, (ROTIRI[5][k2].length * S) / 2], de: [(ROTIRI[5][k][0].length * S) / 2, (h * S) / 2] }; }
  /** `umbra` = cât din umbra ei lasă piesa: 1 așezată, mai puțin cât abia sosește de pe raft. */
  function pune(b, { liber = 0, ordine = 0, umbra = 1 } = {}) {
    const p = b.f === 5 && !b.poza ? piatra(b) : null, o = obiect(), g = lipsa(p ? p.cheie : b.cheie), q = b.fel; o.visible = true; o.geometry = g; o.material = matP[g.userData.intreg ? 1 : 0]; o.userData.f = b.f; o.userData.ton = q.ton; o.userData.liber = liber; o.userData.y = b.y || 0; o.renderOrder = ordine; o.layers.set(0); if (umbra) o.layers.enable(umbra < 1 ? 2 : 1);
    const u = q.rot + (b.unghi || 0) + (p ? p.unghi : 0), cx = p ? p.de[0] : b.cx ?? S, cz = p ? p.de[1] : b.cz ?? S; o.matrixAutoUpdate = false; o.matrix.makeTranslation(b.x + q.dx + cx, (b.y || 0) + q.dy, b.z + q.dz + cz).multiply(ROT.makeRotationY(-u)).multiply(T1.makeTranslation(p ? -p.la[0] : -cx, 0, p ? -p.la[1] : -cz)); o.matrixWorldNeedsUpdate = true;
  }

  /* praful și scânteile */
  const instante = (n, mat, ordine) => { const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv); const A = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); A.setUsage(T.DynamicDrawUsage); B.setUsage(T.DynamicDrawUsage); g.setAttribute("aA", A); g.setAttribute("aB", B); g.instanceCount = 0; const o = new T.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = ordine; o.visible = false; lume.add(o); let i = 0; return { pune(x, z, r, vx, vz, c) { if (i >= n) return; A.setXYZW(i, x, z, r, 0); B.setXYZ(i, vx, vz, c); i++; }, gata() { g.instanceCount = i; o.visible = i > 0; if (i) A.needsUpdate = B.needsUpdate = true; i = 0; } }; };
  const scantei = instante(170, matScantei({}), 22), praf = instante(90, matPraf({ uFocul }), 12);

  /* cioburile unei linii: fiecare căsuță se rupe după sâmburi puși la întâmplare; fețele poartă desenul bucății, iar rupturile arată miezul materialului */
  const uSp = { value: V4(1, 0.06, 0.33, 1) }, mCioburi = matMasca({ uSp }, { ciob: true }), sCioburi = new T.Scene(), sterge = (o) => { lume.remove(o); sCioburi.remove(o.userData.umbra); o.geometry.dispose(); };
  const matC = foi.map((q) => matPiese({ uCul: { value: q.c }, uDat: { value: q.d }, uHarta, uMediu: { value: mediu }, uFocul, uRest: uRestP, uSp }, { ciob: true })), cioburi = new Map();
  function sparge(sp) {
    let s = sp.sem * 7919 + 13; const r = () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647), P = [], N = [], TG = [], UV = [], C = [], V = [], TN = [], A = [], X = [[], []];
    const varf = (x, y, z, n, u, v, q) => { P.push(x, y, z); N.push(...n); TG.push(1, 0, 0, 1); UV.push(u, v); C.push(...q.c); V.push(...q.v); TN.push(...q.ton); A.push(q.taiat, q.metal); return P.length / 3 - 1; };
    const cine = new Map(); for (const { y, celule } of sp.randuri) for (const c of celule) cine.set(`${c.x},${y}`, c.id);   // în interiorul unei piese căsuțele nu au margine: crapă întreagă, nu pe pătrățele
    sp.randuri.forEach(({ y, celule }, nr) => { const z0 = (19 - y) * S; for (const c of celule) {
      const g = lipsa(c.cheie), foaie = g.userData.intreg ? 1 : 0, [fw, fh] = meta.foi[foaie ? "intregi" : "resturi"], b = meta.bucati[g.userData.cheie], x0 = (c.x - 5) * S, ton = [...pieseTon(c.id), 0], metal = c.f === 0 ? 1 : 0;
      const uv = (lx, lz) => [((b[5] + (c.lx + lx) / S) * meta.px) / fw, 1 - ((b[6] - (c.lz + lz) / S) * meta.px) / fh], tabla = c.f === 0, miez = MIEZ[c.f], n = tabla ? 2 + (r() * 2 | 0) : 4 + (r() * 3 | 0), sam = []; for (let i = 0; i < n; i++) sam.push([((i % 3) + 0.15 + 0.7 * r()) / 3, ((i / 3 | 0) + 0.15 + 0.7 * r()) / Math.ceil(n / 3)]);
      const vecin = (dx, dy) => cine.get(`${c.x + dx},${y + dy}`) === c.id, ms = vecin(-1, 0) ? 0 : 0.03, md = vecin(1, 0) ? 1 : 0.97, mj = vecin(0, 1) ? 0 : 0.03, mz = vecin(0, -1) ? 1 : 0.97;
      for (const [i, a] of sam.entries()) {
        let pol = [[ms, mj], [md, mj], [md, mz], [ms, mz]]; for (const [j, o] of sam.entries()) { if (i === j) continue; const nx = o[0] - a[0], nz = o[1] - a[1], d = nx * (a[0] + o[0]) / 2 + nz * (a[1] + o[1]) / 2, nou = []; for (let k = 0; k < pol.length; k++) { const p = pol[k], q = pol[(k + 1) % pol.length], dp = p[0] * nx + p[1] * nz - d, dq = q[0] * nx + q[1] * nz - d; if (dp <= 0) nou.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); nou.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } pol = nou; }
        if (pol.length < 3) continue; let arie = 0; for (let k = 0; k < pol.length; k++) { const p = pol[k], q = pol[(k + 1) % pol.length]; arie += (p[0] * q[1] - q[0] * p[1]) / 2; } const cx = pol.reduce((q, p) => q + p[0], 0) / pol.length, cz = pol.reduce((q, p) => q + p[1], 0) / pol.length, wx = x0 + cx * S, wz = z0 + cz * S, tare = sp.n >= 4 ? 1.9 : 1 + 0.15 * sp.n;
        const q = { c: [wx, wz, Math.abs(arie) < 0.11 ? 1 : 0, r() * 0.03 + Math.abs(c.x - 4.5) * 0.002 * (nr % 2 ? 1 : -1) + 0.004], v: [((cx - 0.5) * 0.9 + (r() - 0.5) * 0.9) * tare, -(0.25 + 0.75 * r()) * tare, (0.05 + 0.65 * r()) * tare, r()], ton, metal, taiat: 0 }, baza = varf(wx, 0.001, wz, [0, -1, 0], ...uv(cx * S, cz * S), q), ix = X[foaie];
        const f = pol.map(([px, pz]) => { const m = [px === ms && ms ? -0.5 : px === md && md < 1 ? 0.5 : 0, -1, pz === mj && mj ? -0.5 : pz === mz && mz < 1 ? 0.5 : 0], l = Math.hypot(...m); return varf(x0 + px * S, 0.004, z0 + pz * S, m.map((e) => e / l), ...uv(px * S, pz * S), q); }); const ad = 0.004 + (miez[4] || 0.045 + 0.05 * r()), stramt = tabla ? 0.97 : 0.8, qm = { ...q, taiat: 1, ton: miez.slice(0, 4) }, spate = pol.map(([px, pz]) => varf(x0 + (px * stramt + cx * (1 - stramt)) * S, ad, z0 + (pz * stramt + cz * (1 - stramt)) * S, [0, 1, 0], px * S, pz * S, qm)); for (let k = 1; k < pol.length - 1; k++) ix.push(spate[0], spate[k + 1], spate[k]);
        for (let k = 0; k < pol.length; k++) { const k2 = (k + 1) % pol.length; ix.push(baza, f[k], f[k2]); const [ax, az] = pol[k], [bx, bz] = pol[k2], nn = [bz - az, 0, ax - bx], l = Math.hypot(...nn) || 1, m = nn.map((e) => e / l), k1 = 1 - stramt, e = [[ax, az, 0.004, 0], [bx, bz, 0.004, l], [bx * stramt + cx * k1, bz * stramt + cz * k1, ad, l], [ax * stramt + cx * k1, az * stramt + cz * k1, ad, 0]].map(([ux, uz, d, u]) => varf(x0 + ux * S, d, z0 + uz * S, m, u * S + ax, d + az, qm)); ix.push(e[0], e[2], e[1], e[0], e[3], e[2]); }
      } } });
    const g = new T.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k)); at("position", P, 3); at("normal", N, 3); at("tg", TG, 4); at("uv", UV, 2); at("aC", C, 4); at("aV", V, 4); at("aTon", TN, 4); at("aAsp", A, 2);
    g.setIndex([...X[0], ...X[1]]); if (X[0].length) g.addGroup(0, X[0].length, 0); if (X[1].length) g.addGroup(X[0].length, X[1].length, 1);
    const o = new T.Mesh(g, matC); o.frustumCulled = false; o.renderOrder = 6; o.onBeforeRender = (a, b, c, d, m) => { if (!m.uniforms.uSp) return; uSp.value.set(sp.t, 0.06, sp.T, sp.n >= 4 ? 2 : 1); m.uniformsNeedUpdate = true; }; lume.add(o);
    const w = o.userData.umbra = new T.Mesh(g, mCioburi); w.frustumCulled = false; w.onBeforeRender = (a, b, c, d, m) => { uSp.value.set(sp.t, 0.06, sp.T, sp.n >= 4 ? 2 : 1); m.uniformsNeedUpdate = true; }; sCioburi.add(w); return o;
  }
  const tonuri = new Map(), pieseTon = (id) => tonuri.get(id) || [1, 1, 1];

  /* developarea: singurul lucru pe care randatorul comun îl desenează pe ecran */
  const uE = { uLume: { value: null }, uLut: { value: lut }, uHalou: { value: halou }, uFlacara: uF.uFlacara, uGran, uCadru: { value: V4() }, uFl, uFocul, uAer: { value: V4(1, 0, 0, 0) }, uZg: { value: new T.Vector2() }, uFin: { value: new T.Vector3(1, 0, 0) } }, finis = new T.Scene(), foaie = new T.Mesh(new T.PlaneGeometry(2, 2), matFinis(uE)); foaie.frustumCulled = false; finis.add(foaie);
  function tintaMare() { const w = Math.max(2, renderer.domElement.width), h = Math.max(2, renderer.domElement.height), n = [0, 2, 4][R.treapta]; if (ecran && ecran.samples !== n) { ecran.dispose(); ecran = null; } if (!ecran) ecran = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: n }); else ecran.setSize(w, h); uE.uLume.value = ecran.texture; return ecran; }
  let urma = "", urmaNoua = "0", sosire = 1; const camMasca2 = new T.OrthographicCamera();
  foaie.onBeforeRender = () => {
    const inainte = renderer.getRenderTarget(), curata = renderer.autoClear; renderer.autoClear = true;
    if (urma !== urmaNoua) {
      lume.overrideMaterial = mMasca; uCat.value = 1; renderer.setRenderTarget(masca); renderer.render(lume, camMasca); renderer.autoClear = false; if (sosire > 0 && sosire < 1) { uCat.value = sosire; mMasca.uniformsNeedUpdate = true; renderer.render(lume, camSosire); } lume.overrideMaterial = null; if (cioburi.size) renderer.render(sCioburi, camMasca2); renderer.autoClear = true; renderer.setRenderTarget(harta); renderer.render(sHarta, camPlat); urma = urmaNoua;
    }
    renderer.setRenderTarget(tintaMare()); renderer.render(lume, camera); renderer.setRenderTarget(inainte); renderer.autoClear = curata;
  };

  const M = creeazaMiscare({ redus }); let odihna = false, vazut = false, masoara = false, timp = 0, faza = 0, blocat = null, pauzaDesen = 0;
  function incadreaza() {
    const bun = decupaj(W, H); dec = bun; if (fond[bun.im]?.t) aratat = bun.im; else if (!inchis) cereFond(bun.im).then(() => { if (!inchis) incadreaza(); }, () => setTimeout(() => { if (!inchis) incadreaza(); }, 8000));   // până vine cealaltă fotografie rămâne cea veche: puțul stă la fel în amândouă
    const [a, b, c] = fond[aratat].t, p = PANZE[aratat]; uD.uDecor.value = a; uD.uParte.value = b; uF.uFlacara.value = c; uD.uPanza.value.set(p.x, p.z, p.w, p.h); proiectie(dec, camera.projectionMatrix.elements); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); uE.uCadru.value.set(dec.x, dec.z, dec.la, dec.cu); murdar = true;
  }
  /** Din numerele mișcării în obiectele scenei. */
  function potriveste() {
    folosite = 0; let h = ""; const vezi = (b) => { h += `${b.cheie}${Math.round(b.x * 2000)},${Math.round(b.z * 2000)},${Math.round((b.unghi || 0) * 300)};`; };
    for (const b of M.bucati) { pune(b); vezi(b); tonuri.set(b.id, b.fel.ton); } if (M.crt) { const c = M.crt; sosire = c.vine ? Math.max(0, 1 - c.y / RAFTUL) ** 1.5 : 1; pune(c, { ordine: 1, umbra: sosire }); vezi(c); h += sosire.toFixed(2); tonuri.set(M.crt.id, M.crt.fel.ton); if (tonuri.size > 400) for (const k of tonuri.keys()) { if (tonuri.size < 260) break; tonuri.delete(k); } } if (M.urm) pune(M.urm, { liber: 1, umbra: 0 });
    for (let i = folosite; i < obiecte.length; i++) obiecte[i].visible = false; urmaNoua = h;
    for (const [sp, o] of cioburi) if (!M.spargeri.includes(sp)) { sterge(o); cioburi.delete(sp); } for (const sp of M.spargeri) { if (!cioburi.has(sp)) cioburi.set(sp, sparge(sp)); urmaNoua += `!${sp.t.toFixed(3)}`; }
    let g = false; for (let i = 0; i < COL * RAND; i++) { const j = ((RAND - 1 - ((i / COL) | 0)) * COL + (i % COL)) * 4, l = M.plin[i] ? 0 : 255, a = l && Math.round(255 * M.goluri[i]); if (gol[j] !== a || gol[j + 1] !== l) { gol[j] = a; gol[j + 1] = l; g = true; } } if (g) tGol.needsUpdate = true;
    const u = uD.uCret.value; if (M.creta) { M.creta.celule.forEach(([x, y], i) => { const v = uD.uCreta.value[i >> 1]; if (i % 2) { v.z = x; v.w = 19 - y; } else { v.x = x; v.y = 19 - y; } }); u.set(1, (M.creta.sem * 0.37) % 1, (M.creta.sem * 0.61) % 1, 0); } else u.x = 0;
    for (const q of M.scantei) { const e = q.t / q.T, l = q.g ? 0.026 : 0.030; scantei.pune(q.x, q.z, Math.max(q.r, 0.9 / (dec.s * renderer.getPixelRatio())), q.vx * l, q.vz * l, q.k * (1 - e * e) * Math.min(1, q.t * 14)); } scantei.gata(); for (const q of M.praf) { const e = q.t / q.T; praf.pune(q.x, q.z, q.r * (0.5 + 1.3 * Math.sqrt(e)), 0, 0, Math.min(1, e * 9) * (1 - e) ** 1.5 * Math.min(1.3, 0.5 + q.k)); } praf.gata();
    const p = M.pericol, F = focul(blocat ?? timp, blocat ?? faza, { redus, pericol: p, para: M.para }); uFocul.value.set(F[2], 0, 0, F[3]); uFl.value.set(F[0], F[1], (0.55 + 0.45 * F[2]) * (1 + 0.25 * M.para), 0); const r = 1 - 0.34 * p; uRest.value.set(r, r * (1 - 0.03 * p), r * (1 - 0.06 * p)); const rp = 1 + 0.06 * p; uRestP.value.set(rp, rp * (1 - 0.02 * p), rp * (1 - 0.04 * p));
    const z = M.zguduie * (redus ? 0 : 1), t = blocat ?? timp; uE.uZg.value.set((Math.sin(t * 91) * 0.0032 * z) / dec.la, (Math.cos(t * 113) * 0.0050 * z) / dec.cu); const gr = redus || blocat != null ? 0 : Math.floor(timp * 12); uE.uAer.value.set(redus ? 0 : 1, t % 1000, (gr * 89) & 255, (gr * 151) & 255); uE.uFin.value.set(1, p, Math.max(0, Math.min(1.05, ((window.devicePixelRatio || 1) / renderer.getPixelRatio() - 1) * 1.3)));
  }
  const deseneaza = () => { potriveste(); return R.deseneaza(finis, camPlat); };
  /** Compilarea scenei dinăuntru, pe firele browserului, cu câte un obiect din fiecare fel. */
  async function compileaza() {
    if (R.pierdut) return; tintaMare(); const p = [scantei, praf]; p.forEach((q) => { q.pune(0, 9, 0, 0, 0, 0); q.gata(); }); const proba = new T.Mesh(new T.PlaneGeometry(0.001, 0.001), matC); proba.geometry.clearGroups(); proba.geometry.addGroup(0, 3, 0); proba.geometry.addGroup(3, 3, 1); proba.position.z = 50; lume.add(proba);
    const v = renderer.getRenderTarget(); renderer.setRenderTarget(ecran); const a = renderer.compileAsync(lume, camera); renderer.setRenderTarget(masca); const m = new T.Scene(); m.add(new T.Mesh(decor.geometry, mMasca), new T.Mesh(decor.geometry, mCioburi)); const b = renderer.compileAsync(m, camMasca), c = renderer.compileAsync(sHarta, camPlat); renderer.setRenderTarget(v); await Promise.all([a, b, c]); lume.remove(proba); proba.geometry.dispose();
  }

  incadreaza(); potriveste();
  const Z = {
    M, R, lume, harta, masca, get ecran() { return ecran; }, U: { uFocul, uRest, uRestP, uFl, uD, uE },
    /** Se cheamă din ResizeObserver, înainte ca browserul să picteze: desenăm pe loc, ca nicio mărime intermediară să nu apară întinsă sau goală. */
    marime(l, h) { W = l; H = h; R.marime(l, h); incadreaza(); if (vazut && !masoara && deseneaza()) murdar = false; },
    /** Peste 40 ms pe cadru, căderea unei linii ar avea câteva imagini: varianta plană arată mai bine. */
    async gata() { masoara = true; try { deseneaza(); return await R.calibreaza(finis, camPlat, 11, 40); } finally { masoara = false; murdar = true; } },
    pierdut() { inchis = true; R.pierdut = true; R.elibereaza(); }, fixeaza(t) { R.fixeaza(t); murdar = true; }, info: () => ({ ...R.info(), bucati: M.bucati.length, vie: !odihna }), cost: () => { potriveste(); return R.cost(finis, camPlat, 6); },
    colturi: () => [[-0.6, 2.4], [0.6, 2.4], [-0.6, 0], [0.6, 0]].map(([x, z]) => pePagina(dec, x, z)), casuta: () => S * dec.s, dreptunghi: (x0, z0, x1, z1, y = 0) => [...pePagina(dec, x0, z1, y), ...pePagina(dec, x1, z0, y)],
    aseaza(J) { vazut = true; M.dinStare(J); murdar = true; }, comanda(J) { M.comanda(J); }, cade: (J, n) => M.cade(J, n), eveniment: (J, e) => M.eveniment(J, e),
    /** Numai pentru probe: focul și ceasul scenei stau pe loc, ca două capturi să fie la fel. */
    opreste(t) { blocat = t; murdar = true; },
    cadru(J, a, dt, { stat, liniste = false } = {}) {
      if (masoara) return false; if (!vazut) { vazut = true; M.dinStare(J); } const viu = stat ? false : M.pas(dt); if (!stat) { timp += dt; faza += dt * (1 + 0.18 * M.pericol + 0.5 * M.para); }
      if (stat && !murdar) return true;                                 // pauză: ultimul cadru rămâne pe ecran, iar placa grafică se odihnește
      if (redus && !viu && !murdar && (pauzaDesen += dt) < 0.25) { R.urmareste(dt, finis, camPlat, { liniste }); return true; } pauzaDesen = 0;   // timpul trece și fără desen: altfel treapta ar urca de 15 ori mai încet
      odihna = stat; murdar = false; if (!deseneaza()) { murdar = true; return false; } R.urmareste(dt, finis, camPlat, { liniste }); return true;
    },
  };
  await Promise.all([R.pregateste(finis, camPlat), compileaza()]);
  /* La o schimbare de treaptă aici nu mai e nimic de compilat, deci noua treaptă s-ar măsura chiar în cadrul în care s-a eliberat placa. O măsurăm două cadre mai târziu: dacă aglomerarea revine, urcarea se retrage. */
  const gataTot = R.pregateste, cadruNou = () => new Promise((g) => { const c = setTimeout(g, 120); requestAnimationFrame(() => { clearTimeout(c); g(); }); });
  R.pregateste = async (...a) => { await gataTot(...a); await cadruNou(); await cadruNou(); };
  return Z;
}
