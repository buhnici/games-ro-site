// ==== Stack Tower — scena 3D (v1, 24.12.2026) ====
// Livada, dealurile, norii și cerul sunt straturi calculate în Blender și deja developate: un singur shader le pune unul peste altul după formula urcării (stack-tower-cadru.js).
// Turnul, funia și ce cade sunt vii, luminate de același soare (stack-tower-grinda.js). În față trec fuiorul de nori și picăturile.
import * as T from "../lib/three-grafica-1.js";
import * as G from "./grafica-comun.js?v=1";
import * as C from "./stack-tower-cadru.js?v=1";
import * as B from "./stack-tower-grinda.js?v=1";
import { ESENTE, PRIMELE, TREAPTA, URMATOARELE } from "./stack-tower.js?v=1";
import { CAPAT, cuTermen, imagine, LEMN, lutDeRezerva, staruie, STRATURI_LARGI, STRATURI_START, STRATURI_SUS } from "./stack-tower-imagini.js?v=1";

const v3 = (a) => new T.Vector3(...a), f = (x) => x.toFixed(4), ZERO = [0, 0, 0, 0], INCLINATE = [0.1, -0.16];   // cât e de strâmb bătută scoaba

/* ─── Decorul ─── */
const DECOR = /* glsl */ `
precision highp float; varying vec2 vQ; uniform float uLf, uTimp, uNoapte, uVal, uScame, uN, uPx, uTreapta;
uniform sampler2D tCer, tCerNori, tDealuri, tLivada, tCurte, tPlafon, tNori, tFuior, tUmbra;
uniform vec3 uCer, uCerNori, uPlafon, uDealuri, uNori, uLivada, uCurte, uFuior; uniform float uTurn, uFulg, uMij; uniform vec4 uAp; uniform vec3 uSoare;   /* uAp: cât se vede din straturile sosite târziu (cer-nori, livada, curte, nori) */
const vec3 CEATA = vec3(${C.CEATA.map(f)});
float has(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* un strat: x și z la planul feței, limitele lui pe înălțime; „jos” = se întinde în jos cu ultimul rând */
vec4 strat(sampler2D t, vec2 p, float z0, float z1, float jos){ float v = (p.y - z0) / (z1 - z0), ok = step(v, 1.) * max(jos, step(0., v)); return texture2D(t, vec2(p.x / uLf + .5, clamp(v, .001, .999))) * ok; }
vec3 peste(vec3 b, vec4 s, float a){ return b * (1. - s.a * a) + s.rgb * a; }
`;
const z = (k) => `${f(C.STRATURI[k][0])}, ${f(C.STRATURI[k][1])}`;
const SPATE = DECOR + B.CAZUTE + /* glsl */ `
void main(){
  vec2 p = vQ; float Z = p.y; vec3 b = vec3(.6);
  if (uAp.x < 1.) b = mix(mix(vec3(.53, .50, .55), vec3(.22, .26, .34), smoothstep(5., 9., Z - uCerNori.x)), mix(vec3(.69, .65, .67), vec3(.70, .69, .76), smoothstep(3., 8., Z)), uCer.y);   /* cerul, cât nu a sosit */
  if (uAp.x > 0.) b = mix(b, strat(tCerNori, vec2(p.x, clamp(Z - uCerNori.x, ${f(C.STRATURI["cer-nori"][0])}, ${f(C.STRATURI["cer-nori"][1])})), ${z("cer-nori")}, 1.).rgb, uAp.x);
  if (uCer.z > 0.) b = peste(b, strat(tCer, vec2(p.x, min(Z - uCer.x, ${f(C.STRATURI.cer[1])})), ${z("cer")}, 1.), uCer.z);
  if (uPlafon.z > 0.) { float zi = 5.2 + (Z - uPlafon.x) / uPlafon.y; vec4 q = strat(tPlafon, vec2(p.x, zi), ${z("plafon")}, 0.); q = mix(q, vec4(${C.PLIN_DE_NOR.map(f)}, 1.), smoothstep(8., 9.9, zi)); b = peste(b, q, uPlafon.z); }
  if (uDealuri.z > 0.) b = peste(b, strat(tDealuri, vec2(p.x, Z - uDealuri.x), ${z("dealuri")}, 1.), uDealuri.z);
  if (uVal > 0. || uScame > 0.) {
    vec2 q0 = vec2(p.x / 2.2, -.65 + (Z - .2 * (24. - uN)) / 2.2); vec3 q = mix(vec3(.62), strat(tNori, q0, ${z("nori")}, 1.).rgb, uAp.w); float t = clamp((dot(q, vec3(1. / 3.)) - .56) / .22, -1., 1.);
    float w = .80 * uScame * smoothstep(-.55, .75, t), v = clamp(uVal * (.86 + .22 * t), 0., 1.); v += (1. - v) * w; vec3 c = CEATA + vec3(.085, .060, .040) * t;
    /* fine: aceeași pâclă, mai aproape și neîntinsă, ca să aibă și fire, nu numai pete moi */
    if (uTreapta > .5) { vec2 d0 = vec2(mod(p.x * .92 + uTimp * .035 + 1.7, uLf) - uLf * .5, mod(Z * .9 + uN * .19 + 1.1, 3.3) - .6); float d = dot(strat(tNori, d0, ${z("nori")}, 1.).rgb, vec3(1. / 3.)); float marg = smoothstep(0., .25, uLf * .5 - abs(d0.x)) * smoothstep(-.6, -.2, d0.y) * smoothstep(2.7, 2.3, d0.y); c += (d - .62) * .34 * marg * uFulg * uAp.w; }
    b = b * (1. - v) + (c * (.55 + .45 * uVal) + q * .45 * (1. - uVal)) * v;
  }
  if (uNori.z > 0.) b = peste(b, strat(tNori, vec2(p.x, 3.05 + (Z - uNori.x) / uNori.y), ${z("nori")}, 1.), uNori.z * (1. - .75 * uVal));
  float jos = 1. - .85 * uVal, zc = Z - uCurte.x; b = peste(b, strat(tLivada, vec2(p.x, Z - uLivada.x), ${z("livada")}, 0.), jos * uAp.y); vec4 cu = strat(tCurte, vec2(p.x, zc), ${z("curte")}, 0.);
  if (uAp.z < 1.) b = mix(b, vec3(.41, .34, .15) * (.92 + .16 * has(floor(vec2(p.x, zc) * 60.))), smoothstep(2.3, 2.15, zc) * jos * (1. - uAp.z)); b = peste(b, cu, jos * uAp.z);
  if (cu.a > 0.) {
    vec4 u = strat(tUmbra, vec2(p.x, Z - uCurte.x), ${z("umbra")}, 0.); float niv = u.r / max(u.a, .001) * 41., k = u.a * clamp(uTurn - niv + 1., 0., 1.), cer = 1., inalt = ${f(C.APARAT.z)} - uCurte.x;
    if (uNrJos > 0 && zc < 1.4) { float t = (inalt - ${f(C.PAMANT)}) / (inalt - zc); vec2 pe = vec2(${f(C.APARAT.x)} + (p.x - ${f(C.APARAT.x)}) * t, ${f(C.APARAT.fata)} * (t - 1.)); k = max(k, .96 * (1. - soareJos(vec3(pe, ${f(C.PAMANT)}), uSoare, -1))); cer = cerJos(pe, ${f(C.PAMANT)}); }   /* punctul de iarbă care se vede prin pixelul ăsta */
    b *= (1. - k * cu.a * jos * vec3(${C.UMBRA.map(f)})) * mix(1., cer, cu.a * jos);
  }
  if (uNoapte > .02) {   /* stele rare, numai unde cerul s-a întunecat cu adevărat; urcă odată cu cerul */
    float L = dot(b, vec3(.3, .6, .1)); b *= 1. - uNoapte * vec3(${C.NOAPTE.map(f)}); vec2 g = vec2(p.x, Z - uCerNori.x) / .30, i = floor(g); float h = has(i); if (h > .72 && uCer.z < .01) { vec2 c = i + .2 + .6 * vec2(has(i + 7.), has(i + 13.)); float m = fract(h * 91.7), d = length((g - c) * .30) / uPx, r = .75 + 1.15 * m * m * m + .35 * fract(h * 37.3), cl = .84 + .16 * sin(uTimp * (1.2 + 2. * fract(h * 57.)) + h * 80.), k = smoothstep(r + .8, r - .5, d) + .22 * m * m * exp(-d * d / (r * r * 7.));
      b += mix(vec3(.80, .87, 1.), vec3(1., .93, .82), fract(h * 13.7)) * k * (.45 + .55 * m) * cl * smoothstep(.60, .40, L) * smoothstep(.10, .36, uNoapte) * smoothstep(-.4, .9, Z - uMij); }   /* numai pe jumătatea de sus a cerului */
  }
  gl_FragColor = vec4(b + (has(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
const FATA = DECOR + /* glsl */ `
/* picături fine și fire de pâclă care trec prin fața turnului: numai în nor */
float picaturi(vec2 p, float cel, float r, float sem){ vec2 g = p / cel, i = floor(g); float h = has(i + sem); if (h < .70) return 0.; vec2 c = i + .3 + .4 * vec2(has(i + sem + 3.), has(i + sem + 9.)); vec2 d = (g - c) * cel; d.y *= .55; return smoothstep(r, r * .25, length(d)) * (.35 + .65 * fract(h * 71.7)); }
void main(){
  vec2 p = vQ; float Z = p.y; vec4 s = vec4(0.);
  if (uFuior.z > 0.) { s = strat(tFuior, vec2(p.x, Z - uFuior.x), ${z("fuior")}, 1.) * uFuior.z; s.rgb *= 1. - uNoapte * vec3(${C.NOAPTE_FUIOR.map(f)}); }
  if (uFulg > 0.) {
    vec2 q0 = vec2(mod(p.x * .62 + uTimp * .10 + uN * .13, uLf) - uLf * .5, mod(Z * .55 + uN * .30, 3.4) - .7); float d = dot(strat(tNori, q0, ${z("nori")}, 1.).rgb, vec3(1. / 3.)), marg = smoothstep(0., .3, uLf * .5 - abs(q0.x)) * smoothstep(-.7, -.2, q0.y) * smoothstep(2.7, 2.1, q0.y), a = smoothstep(.70, .90, d) * marg * .26 * uFulg * uAp.w;
    s = vec4(CEATA + .07, 1.) * a + s * (1. - a);
    vec2 v = vec2(uTimp * .16, -uTimp * .26 - uN * .33); float k = picaturi(p + v, .21, .0085, 1.) + picaturi(p * 1.0 + v * 1.7 + 3.7, .34, .0135, 5.) * .7; if (uTreapta > .5) k += picaturi(p + v * .6 + 9.1, .13, .0055, 11.) * .8; k = min(k * .5 * uFulg, .7); s = vec4(1., .955, .90, 1.) * k + s * (1. - k);
  }
  float h = .16 * uVal; s = vec4(CEATA * h, h) + s * (1. - h); gl_FragColor = s;
}`;
const QUAD = "varying vec2 vQ; uniform vec4 uCadru; void main(){ vQ = mix(uCadru.xy, uCadru.zw, uv); gl_Position = vec4(position.xy * 2., 0., 1.); }";

/* ─── Praful și așchiile ─── */
const MAXP = 60, MAXA = 60;
function particule(U) {
  const pg = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); pg.setAttribute("position", q.attributes.position); pg.setAttribute("uv", q.attributes.uv); pg.setIndex(q.index); const loc = new T.InstancedBufferAttribute(new Float32Array(MAXP * 4), 4).setUsage(T.DynamicDrawUsage), alfa = new T.InstancedBufferAttribute(new Float32Array(MAXP * 2), 2).setUsage(T.DynamicDrawUsage); pg.setAttribute("loc", loc); pg.setAttribute("alfa", alfa); pg.instanceCount = 0;
  const praf = new T.Mesh(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U }, vertexShader: "attribute vec4 loc; attribute vec2 alfa; uniform mat4 uPV; varying vec2 vU; varying vec2 vA; void main(){ vU = uv - .5; vA = alfa; gl_Position = uPV * vec4(loc.x + position.x * loc.w * 1.35, loc.y, loc.z + position.y * loc.w * .74, 1.); }",
    fragmentShader: `precision highp float; uniform float uNoapte; varying vec2 vU, vA; float has(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float zg(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(has(i), has(i + vec2(1, 0)), f.x), mix(has(i + vec2(0, 1)), has(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float r = length(vU) * 2., n = zg(vU * 5. + vA.y * 40.) * .6 + zg(vU * 11. + vA.y * 17.) * .4, a = vA.x * smoothstep(1., .1, r + (n - .46) * 1.15) * (.6 + .9 * n); gl_FragColor = vec4(vec3(.90, .80, .66) * (1. - uNoapte * vec3(.7, .6, .4)), a); }` }));
  const ag = new T.InstancedBufferGeometry(), c = new T.BoxGeometry(1, 0.42, 0.12); for (const k of ["position", "normal"]) ag.setAttribute(k, c.attributes[k]); ag.setIndex(c.index); const al = new T.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4).setUsage(T.DynamicDrawUsage), au = new T.InstancedBufferAttribute(new Float32Array(MAXA * 4), 4).setUsage(T.DynamicDrawUsage); ag.setAttribute("loc", al); ag.setAttribute("rot", au); ag.instanceCount = 0;
  const aschii = new T.Mesh(ag, new T.ShaderMaterial({ uniforms: { ...U }, vertexShader: `attribute vec4 loc, rot; uniform mat4 uPV; varying vec3 vN, vP; varying vec2 vR; void main(){ vec3 k = normalize(vec3(cos(rot.y), .6, sin(rot.y))); float c = cos(rot.x), s = sin(rot.x); vec3 p = position * loc.w; p = p * c + cross(k, p) * s + k * dot(k, p) * (1. - c); vN = normal * c + cross(k, normal) * s + k * dot(k, normal) * (1. - c); vP = loc.xyz + p; vR = rot.zw; gl_Position = uPV * vec4(vP, 1.); }`,
    fragmentShader: B.LUMINA + "varying vec3 vN, vP; varying vec2 vR; void main(){ vec3 a = (vR.y < .5 ? vec3(.40, .25, .13) : vR.y < 1.5 ? vec3(.52, .33, .19) : vec3(.70, .53, .33)) * vR.x; gl_FragColor = vec4(spreEcran(lumineaza(a, normalize(vN), normalize(uOchi - vP), .8, .026, 1., 1.)), 1.); }" }));
  for (const m of [praf, aschii]) m.frustumCulled = false; praf.renderOrder = 8; aschii.renderOrder = 3; q.dispose(); c.dispose();
  return { praf, aschii, pune(M) {
    let i = 0; for (const x of M.praf) { const u = x.t / x.dur; loc.setXYZW(i, ...x.p, x.m + x.creste * Math.sqrt(u)); alfa.setXY(i++, x.a * Math.min(1, u * 9) * (1 - u) ** 1.4, x.dur); } pg.instanceCount = i; praf.visible = i > 0; loc.needsUpdate = alfa.needsUpdate = true;
    i = 0; for (const x of M.aschii) { al.setXYZW(i, ...x.p, x.m * Math.min(1, (x.dur - x.t) * 6)); au.setXYZW(i++, x.u, x.ax, x.ton, x.e); } ag.instanceCount = i; aschii.visible = i > 0; al.needsUpdate = au.needsUpdate = true;
  } };
}

export async function creeazaScena(canvas, { redus = false, miscare: M, laPanou = () => ({}) }) {
  canvas.width = canvas.height = 1;                             // după un context pierdut: mărimea se pune la loc odată cu primul desen
  const sosite = []; let l = 2, h = 2, K = null, activ = true, ultimulU = null, set = null, cerute = null, cald = false, vazut = "", rand = false, rest = false, ver = 0, nrT = 0;
  const gol = new T.DataTexture(new Uint8Array(4), 1, 1); gol.needsUpdate = true; const lutT = new T.Texture(); lutT.generateMipmaps = false; lutT.minFilter = lutT.magFilter = T.LinearFilter; lutT.flipY = true;
  const U = B.lumini(T, lutT), scene = new T.Scene(), cam = new T.OrthographicCamera(), R = G.creeazaRandator(T, canvas, { culoare: false, bloom: 0 }); R.renderer.shadowMap.enabled = false; R.renderer.setClearColor(0x6f5c40, 1);
  const textura = (img, { mip = false, premult = false } = {}) => { const t = new T.Texture(img); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = premult; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = mip ? 4 : 1; t.needsUpdate = true; return t; };
  /* decorul: spate și față, cu aceleași uniforme */
  const D = { uCadru: { value: new T.Vector4() }, uLf: { value: 3.9 }, uTimp: { value: 0 }, uNoapte: U.uNoapte, uVal: { value: 0 }, uScame: { value: 0 }, uFulg: { value: 0 }, uN: { value: 0 }, uPx: { value: 0.004 }, uTreapta: { value: 2 }, uTurn: { value: 1 }, uMij: { value: 0 }, uSoare: U.uSoare, uNrJos: U.uNrJos, uJosA: U.uJosA, uJosB: U.uJosB, uAp: { value: new T.Vector4() } };
  for (const k of ["Cer", "CerNori", "Plafon", "Dealuri", "Nori", "Livada", "Curte", "Fuior"]) D[`u${k}`] = { value: new T.Vector3(0, 1, 0) };
  const NUME = { cer: "tCer", "cer-nori": "tCerNori", dealuri: "tDealuri", livada: "tLivada", curte: "tCurte", plafon: "tPlafon", nori: "tNori", fuior: "tFuior", umbra: "tUmbra" }; for (const k of Object.values(NUME)) D[k] = { value: gol };
  const plan = new T.PlaneGeometry(1, 1), spate = new T.Mesh(plan, new T.ShaderMaterial({ uniforms: D, vertexShader: QUAD, fragmentShader: SPATE, depthTest: false, depthWrite: false })), fata = new T.Mesh(plan, new T.ShaderMaterial({ uniforms: D, vertexShader: QUAD, fragmentShader: FATA, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }));
  spate.renderOrder = -10; fata.renderOrder = 10; for (const m of [spate, fata]) m.frustumCulled = false; scene.add(spate, fata);
  const P = particule(U); scene.add(P.praf, P.aschii);
  const matU = [0, 1].map(() => B.materialUnelte(T, U)), scr = B.scripete(T), unelte = matU.map((m) => { const g = new T.Group(), s = new T.Mesh(scr, m); s.frustumCulled = false; g.add(s); g.visible = false; g.scripete = s; g.chinga = null; g.lat = 0; scene.add(g); return g; }), scoabe = INCLINATE.map((u) => B.scoaba(T, u)), matScoaba = B.materialUnelte(T, U);
  /* lemnul: esențele sosite */
  const lemne = new Map(), meshuri = new Map();
  /** În partidă, texturile urcă pe placă una câte una, câte una pe cadru. */
  const urcaTextura = async (t) => { while (cald && rand) await new Promise((r) => setTimeout(r, 40)); rand = true; requestAnimationFrame(() => { rand = false; }); if (activ) R.renderer.initTexture(t); };
  async function aduLemn(e) {
    if (lemne.has(e)) return; const crestat = e === "crestat", nume = LEMN.map((k) => (crestat && k.startsWith("capete") ? `lemn-cires-${k}` : `lemn-${e}-${k}`)), im = await Promise.all(nume.map((n) => imagine(n))); if (!activ || lemne.has(e)) return;
    const [culoare, normale, date, capete, capeteN] = im.map((i) => textura(i, { mip: true })); for (const t of [culoare, normale, date, capete, capeteN]) await urcaTextura(t); if (!activ || lemne.has(e)) return;
    lemne.set(e, { culoare, normale, date, capete, capeteN, deschis: TREAPTA[e] === 2 }); if (!sosite.includes(e)) sosite.push(e);
  }
  /* straturile: `ecran` = setul care se vede; cel cerut de altă formă a scenei îi ia locul numai întreg. Ce sosește mai târziu apare lin, din 0 în 1 (`ap`). */
  const TOATE = [...STRATURI_START, ...STRATURI_SUS], ap = Object.fromEntries(TOATE.map((k) => [k, 0])); let ecran = { s: "telefon", tex: {} }, larg = null, latim = false;
  const stratNou = async (nume, k, viu) => { const i = await imagine(nume); if (!viu()) return null; const t = textura(i, { premult: true, mip: k === "curte" || k === "livada" }); await urcaTextura(t); if (viu()) return t; t.dispose(); return null; };
  const goleste = (tex) => { for (const t of Object.values(tex)) t.dispose(); };
  function leaga() { const tex = latim ? larg : ecran.tex; for (const k of TOATE) D[NUME[k]].value = tex[k] || gol; D.uLf.value = latim ? C.SETURI.calculator : C.SETURI[ecran.s]; ver++; }
  function cereSet(s) {
    if (set === s) return cerute; set = s; if (s !== "telefon" && larg) { latim = false; goleste(larg); larg = null; nrT = 0; leaga(); }
    const viu = () => activ && set === s, n = ecran.s === s ? ecran : { s, tex: {} }, pune = async (k) => { if (n.tex[k]) return; const t = await stratNou(`${k}-${s}`, k, viu); if (!t) return; if (n.tex[k]) return t.dispose(); n.tex[k] = t; if (n === ecran) { ap[k] = redus || !cald ? 1 : 0; leaga(); } };
    n.cere = () => staruie((rest ? TOATE : STRATURI_START).filter((k) => !n.tex[k]), pune, viu); if (n === ecran && cald) { n.cere(); return (cerute = Promise.resolve()); }
    cerute = Promise.allSettled((rest ? TOATE : STRATURI_START).map(pune)).then(() => { if (!viu()) { if (n !== ecran) goleste(n.tex); return; } const vechi = ecran; if (n !== vechi) { for (const k of TOATE) ap[k] = n.tex[k] ? 1 : 0; ecran = n; leaga(); goleste(vechi.tex); } n.cere(); }); return cerute;
  }
  /** Pe telefon, când turnul se apropie de cât încape în cadrul de la sfârșit, vin și straturile late: aparatul se poate îndepărta până se vede tot. */
  function cereLarg() {
    const tex = {}, viu = () => activ && set === "telefon"; staruie(Object.keys(STRATURI_LARGI), async (k) => { if (tex[k]) return; const t = await stratNou(STRATURI_LARGI[k], k, viu); if (t) tex[k] = t; }, viu).then(() => { if (viu() && Object.keys(STRATURI_LARGI).every((k) => tex[k])) larg = tex; else goleste(tex); });
  }
  /** Cadrul de acum: cel de joc sau, la sfârșit, cel care îi face loc panoului și se îndepărtează până se vede tot turnul. */
  const cadrul = () => C.cadruAcum(l, h, laPanou() || {}, M.final, M.ridica);
  function aparat(c, s) {
    const n = 2, d = 60, k = n / C.APARAT.fata, x0 = (c.stanga - C.APARAT.x) * k, x1 = (c.dreapta - C.APARAT.x) * k, y0 = (c.jos - C.APARAT.z) * k, y1 = (c.sus - C.APARAT.z) * k;
    // privirea merge spre +y, cu z în sus: x → x, z → y, −y → z
    const cz = C.APARAT.z + s, P4 = [(2 * n) / (x1 - x0), (2 * n) / (y1 - y0), (x1 + x0) / (x1 - x0), (y1 + y0) / (y1 - y0), -(d + n) / (d - n), (-2 * d * n) / (d - n)];
    // PV = P · V, scris pe rânduri: V = [1 0 0 −cx; 0 0 1 −cz; 0 −1 0 −fata]
    U.uPV.value.set(P4[0], -P4[2], 0, -P4[0] * C.APARAT.x - P4[2] * C.APARAT.fata, 0, -P4[3], P4[1], -P4[1] * cz - P4[3] * C.APARAT.fata, 0, -P4[4], 0, -P4[4] * C.APARAT.fata + P4[5], 0, 1, 0, C.APARAT.fata);
  }
  const lemnul = (g) => lemne.get(g.crestat ? "crestat" : g.esenta) || lemne.values().next().value;
  function faMesh(g, x0 = g.x0, x1 = g.x1) {
    const e = lemnul(g), geo = B.geometrie(T, { m0: g.m0, m1: g.m1, x0, x1, u0: g.fel.u, oglinda: g.fel.oglinda, fata: g.crestat ? 0 : g.fel.fata, proaspat: g.proaspat, samanta: g.fel.samanta, tocit: g.w === undefined ? 0 : 0.0085 }), cr = g.n > 1 && g.n % 7 === 0 && x1 - x0 > 0.6 ? B.creion(g.n, (x1 - x0) * 0.16) : [];
    const m = new T.Mesh(geo, B.material(T, U, e, { lat: x1 - x0, oglinda: g.fel.oglinda, capat: g.fel.capat, proaspat: g.proaspat, samanta: g.fel.samanta, creion: cr, capatInchis: CAPAT[g.crestat ? "crestat" : g.esenta][0] })); m.frustumCulled = false; m.esenta = e; m.matrixAutoUpdate = true; scene.add(m); return m;
  }
  const scapa = (id) => { const m = meshuri.get(id); if (!m) return; scene.remove(m); m.geometry.dispose(); m.material.dispose(); meshuri.delete(id); };
  const mesh = (g, x0, x1) => { let m = meshuri.get(g.id); if (!m) { m = faMesh(g, x0, x1); meshuri.set(g.id, m); } return m; };
  const cutie = (v, g) => (g ? v.set(g.x0 + g.dx, g.x1 + g.dx, g.fel.muta, g.n * C.NIVEL + g.dz) : v.set(...ZERO));

  function aseaza() {
    const c = (K = cadrul()), n = M.aparat, u = (ultimulU = C.urca(n, c)), s = u.s; aparat(c, s); B.lumineaza(U, u, s); if (latim !== !!(c.larg && larg)) { latim = !latim; leaga(); }
    D.uCadru.value.set(c.stanga, c.jos, c.dreapta, c.sus); D.uPx.value = c.m / R.renderer.getPixelRatio(); D.uTreapta.value = R.treapta; const L = D.uLf.value; if (L < c.lat) D.uCadru.value.multiplyScalar(L / c.lat);   // cât stau pe ecran straturile celuilalt set: mărite la fel pe lat și pe înalt
    D.uAp.value.set(ap["cer-nori"] * (1 - u.cer[2] * (1 - ap.cer)), ap.livada, ap.curte, ap.nori); if (latim) D.uAp.value.set(1, 1, 1, ap.nori); u.cer[1] = u.cer[2]; if (!latim) { u.cer[2] *= ap.cer; u.dealuri[2] *= ap.dealuri; } u.plafon[2] *= ap.plafon; u.nori[2] *= ap.nori; u.fuior[2] *= ap.fuior;
    D.uCer.value.set(...u.cer); D.uCerNori.value.set(...u.cerNori); D.uPlafon.value.set(...u.plafon); D.uDealuri.value.set(...u.dealuri); D.uNori.value.set(...u.nori); D.uLivada.value.set(...u.livada); D.uCurte.value.set(...u.curte); D.uFuior.value.set(...u.fuior); D.uVal.value = u.val; D.uScame.value = u.scame; D.uFulg.value = C.treapta(17.5, 20.5, n) * (1 - C.treapta(25.5, 28, n)); D.uN.value = n; D.uTimp.value = redus ? 0 : M.timp % 600; D.uTurn.value = M.grinzi.length; D.uMij.value = (c.jos + c.sus) / 2;
    const jos = M.jos(), cade = M.cad.findLast((x) => !x.sta && x.t < 3); B.umbre(U, jos, cade);
    /* turnul */
    const de = (c.jos + s) / C.NIVEL - 2, la = (c.sus + s) / C.NIVEL + 1, vii = new Set(), g = M.grinzi, a = M.activa;
    for (let i = 0; i < g.length; i++) {
      const b = g[i]; if (b.n < de || b.n > la) { const m = meshuri.get(b.id); if (m) m.visible = false; if (m && Math.abs(b.n - n) > 40) scapa(b.id); vii.add(b.id); continue; }
      const m = mesh(b); vii.add(b.id); m.visible = true; const tr = M.tresare(b.n); m.position.set((b.x0 + b.x1) / 2 + b.dx, b.fel.muta, b.n * C.NIVEL + b.dz + tr); const q = m.material.uniforms, sus = g[i + 1], varf = i === g.length - 1;
      cutie(q.uSub.value, g[i - 1]); cutie(q.uCutii.value[0], sus || null); cutie(q.uCutii.value[1], g[i + 2]); q.uGol.value = sus && sus.dz > 0.004 ? 1 : 0; q.uCrapa.value = b.crapa; const k = varf ? 0 : i === g.length - 2 ? 1 : 2;
      for (let j = 2; j < 4; j++) q.uCutii.value[j].set(...ZERO); q.uSemne.value.set(...ZERO);
      if (a && k < 2) { const ax = [a.xc - a.l, a.xc + a.l], az = a.n * C.NIVEL + C.GOL + a.dz; if (varf) { const p = 1 - Math.min(1, a.dz / 0.9); q.uCutii.value[0].set(ax[0], ax[1], 0.012, az); q.uGol.value = 1; const x0 = Math.max(b.x0, ax[0]), x1 = Math.min(b.x1, ax[1]); if (x1 > x0 && p > 0) q.uSemne.value.set(x0, x1, p, 1); } else q.uCutii.value[2].set(ax[0], ax[1], 0.012, az); }
    }
    /* bucata din cârlig și sculele ei: ea rămâne dreaptă, numai funia se apleacă */
    unelte.forEach((x) => { x.visible = false; }); const u0 = unelte[0], u1 = unelte[1];
    if (a) { const m = mesh(a, -a.l, a.l); vii.add(a.id); m.visible = true; m.position.set(a.xc, 0.004, a.n * C.NIVEL + C.GOL + a.dz); uneltele(u0, a.id, a.l, a.dx, a.xc, m.position.z + C.INALT, M.lean); }
    if (M.pleaca) uneltele(u1, M.pleaca.id, M.pleaca.l, M.pleaca.dx, M.pleaca.x, M.pleaca.z, M.lean * 0.4);
    /* ce cade */
    for (const b of M.cad) {
      const m = mesh(b); vii.add(b.id); m.visible = b.p[2] - s > c.jos - 3 && b.p[2] - s < c.sus + 2; if (!m.mutat) { m.mutat = true; m.geometry.translate(0, -C.ADANC / 2, -C.INALT / 2); m.material.uniforms.uRupt.value = 1; }
      m.position.set(b.p[0], b.p[1] + C.ADANC / 2, b.p[2]); m.rotation.set(b.u[0], -b.u[1], b.u[2], "ZYX"); m.material.uniforms.uEu.value = jos.findIndex((x) => x.c === b);
    }
    for (const [id] of meshuri) if (typeof id === "number" && !vii.has(id)) scapa(id);
    /* scoabele, rare, ca niște petice pe fața grinzii; umbra lor o face shaderul grinzii */
    for (const b of g) {
      const id = `s${b.n}`, o = b.n >= de && b.n <= la && b.x1 - b.x0 > 0.7 ? M.scoaba(b.n) : null; let m = meshuri.get(id); if (!o) { if (m) { scene.remove(m); meshuri.delete(id); } continue; }
      if (!m) { m = new T.Mesh(scoabe[o.fel], matScoaba); m.frustumCulled = false; scene.add(m); meshuri.set(id, m); } m.geometry = scoabe[o.fel]; const x = (b.x0 + b.x1) / 2 + o.x * (b.x1 - b.x0) + b.dx; m.position.set(x, b.fel.muta, b.n * C.NIVEL + o.z + b.dz + M.tresare(b.n)); meshuri.get(b.id)?.material.uniforms.uScoaba.value.set(x, o.z, INCLINATE[o.fel], 1);
    }
    P.pune(M);
  }
  function uneltele(x, id, l_, dx, xc, zs, lean) { x.visible = true; if (x.id_ !== id) { x.id_ = id; if (x.lat !== l_ || x.dx !== dx) { x.lat = l_; x.dx = dx; if (x.chinga) { x.remove(x.chinga); x.chinga.geometry.dispose(); } x.chinga = new T.Mesh(B.chinga(T, l_, dx), x.scripete.material); x.chinga.frustumCulled = false; x.add(x.chinga); } } x.position.set(xc, 0.004, zs); x.scripete.position.set(dx, C.ADANC / 2, 0.295); x.scripete.material.uniforms.uApleaca.value.set(lean, 0.05); }

  const pune = (lut) => { lutT.image = lut; lutT.needsUpdate = true; ver++; }, pregatit = imagine("lut").then(pune, () => { pune(lutDeRezerva()); staruie(["lut"], (n) => imagine(n).then((i) => activ && pune(i)), () => activ); });
  const Z = {
    sosite, get K() { return K || cadrul(); }, get U() { return ultimulU; }, redus,
    marime(L, H) { if (L === l && H === h) return; l = L; h = H; vazut = ""; R.marime(L, H); cereSet(C.incadrare(L, H).set); if (cald && !R.pierdut) { aseaza(); R.deseneaza(scene, cam); } },   // pe loc, ca în pauză să nu treacă pe ecran imaginea veche întinsă
    async gata() {
      const cer = new Set([...PRIMELE, ...[...M.grinzi, ...M.cad, M.activa].filter(Boolean).flatMap((b) => (b.crestat ? [b.esenta, "crestat"] : [b.esenta]))]);   // după o placă pierdută: exact lemnul din turnul de acum
      // de neînlocuit e numai lemnul, măcar o esență: fără un strat din spate sau fără curbă se joacă, iar ele vin când pot
      cereSet(C.incadrare(l, h).set); const lemn = [...cer].map(aduLemn); await Promise.any(lemn).catch(() => { throw new Error("Nu a sosit nicio esență de lemn."); }); await cuTermen(Promise.allSettled([pregatit, cerute, ...lemn]), 15000).catch(() => {}); if (!activ) return true; for (let i = 0; i < 3 && set !== C.incadrare(l, h).set; i++) await cerute;
      staruie([...cer].filter((e) => !lemne.has(e)), aduLemn, () => activ);
      aseaza(); await R.pregateste(scene, cam); if (R.pierdut) return true; const bun = await R.calibreaza(scene, cam); cald = true; return bun;
    },
    /** Odată cu partida, nu înaintea ei: straturile de sus și celelalte esențe, pe rând, în ordinea în care e nevoie de ele. */
    aduRestul() { ecran.cere?.(); staruie([...URMATOARELE.slice(0, 2), "crestat", ...URMATOARELE.slice(2)].filter((e) => !lemne.has(e)), aduLemn, () => activ); },
    get larg() { return set === "telefon" && !!larg; },
    /** Desenează. În pauză și la final, când nu se mai mișcă nimic, păstrează ultimul cadru. */
    cadru({ dt, mod, stat }) {
      if (R.pierdut || !cald) return false; if (mod !== "start" && !rest) { rest = true; Z.aduRestul(); } for (const k of TOATE) if (ecran.tex[k] && ap[k] < 1) { ap[k] = Math.min(1, ap[k] + dt / 0.9); ver++; }
      if (nrT >= 0 && nrT !== M.grinzi.length && set === "telefon" && mod === "joc") { nrT = M.grinzi.length; if (C.cereLarg(l, h, nrT)) { nrT = -1; cereLarg(); } }
      const semn = `${l}×${h}×${R.treapta}×${M.aparat}×${M.ridica}×${M.final?.q}×${M.final?.z}×${M.grinzi.length}×${sosite.length}×${ver}`, liniste = mod !== "joc"; if (stat && semn === vazut) { if (liniste) R.urmareste(dt, scene, cam, { liniste }); return true; }   // nimic nou: rămâne ultimul cadru, iar placa grafică se odihnește
      aseaza(); const da = R.deseneaza(scene, cam); if (da) { vazut = semn; R.urmareste(dt, scene, cam, { liniste }); } return da;
    },
    pierdut() { R.pierdut = true; activ = false; try { R.elibereaza(); } catch { /* placa e deja pierdută */ } }, info: () => ({ ...R.info(), set, esente: sosite.length }), fixeaza(t) { R.fixeaza(t); vazut = ""; }, cost: () => { aseaza(); return R.cost(scene, cam); },
    elibereaza() { activ = false; R.elibereaza(); },
  };
  return Z;
}
export { ESENTE };
