// ==== 2048 — scena 3D (v1, 24.12.2026) ====
// Decorul e o fotografie calculată în Blender; plăcile sunt adevărate, luminate ca acolo, și se mișcă deasupra ei.
// Mișcarea: ./2048-miscare.js. Materialul și focul: ./2048-smalt.js.
import * as T from "../lib/three-grafica-1.js";
import { clamp, creeazaRandator } from "./grafica-comun.js?v=1";
import { PAS, FUND, INTERIOR, CAMERA, RES, decupaj, iese, pePagina, subPunct, proiectie, loc } from "./2048-cadru.js?v=1";
import { creeazaMiscare } from "./2048-miscare.js?v=1";
import { creeazaSmalt, plase, mediu, textura, fotografie, lumina, GLSL_FINIS, GLSL_UNDA } from "./2048-smalt.js?v=1";

const DST = 208, PESTE = 6;             // DstColorFactor și GreaterDepth: pachetul nu le dă numele
export async function creeazaScena(canvas, { redus = false } = {}) {
  canvas.width = canvas.height = 1;     // după o placă grafică pierdută canvasul are deja mărimea bună, iar randatorul comun ar crede că nu are nimic de potrivit și ar compune la 2 × 2 pixeli
  const R = creeazaRandator(T, canvas, { bloom: 0.08, raza: 0.35, prag: 0.86, laTreapta: () => { murdar = true; } }), renderer = R.renderer; let murdar = true;
  /* aici totul e deja culoare de ecran: tabelul de culoare e în material, deci rendererul nu mai schimbă nimic la ieșire */
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 10); camera.up.set(0, 0, 1); camera.position.set(...CAMERA); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  let W = canvas.clientWidth || 390, H = canvas.clientHeight || 844, dec = decupaj(W, H);   // mărimea adevărată de la început: altfel telefonul ar cere și fundalul lat

  /* granulația filmului: 256 × 256, puțin legată de la un punct la altul */
  const gr = new Uint8Array(65536 * 4); { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), z = Float32Array.from({ length: 65536 }, () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r())); for (let i = 0; i < 65536; i++) gr[i * 4] = clamp(((z[i] + z[(i + 65280) & 65535] + z[(i & ~255) | ((i + 255) & 255)]) / 1.73 + 4) * 32, 0, 255); }
  const gran = new T.DataTexture(gr, 256, 256); gran.needsUpdate = true;
  const U = { uEcran: { value: new T.Vector2(2, 2) }, uGran: { value: gran }, uSeara: { value: new T.Vector4(1, 1, 1, 0) }, uUnde: { value: [0, 1, 2].map(() => new T.Vector4()) }, uAsp: { value: new T.Vector2(1, 0.05) }, uFocuri: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uNrF: { value: 0 } };

  /* decorul */
  const fond = {}, uF = { ...U, t: { value: null }, uDec: { value: new T.Vector4(0, 0, 1, 1) }, uStrain: { value: 0 } };
  const decor = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: uF, depthTest: false, depthWrite: false, vertexShader: "varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,1.,1.); }", fragmentShader: `uniform sampler2D t; uniform vec4 uDec; uniform float uStrain; varying vec2 u;${GLSL_FINIS}${GLSL_UNDA}\nvoid main(){ vec2 p=(u-unda(u))*.5+.5, q=uDec.xy+p*uDec.zw, e=max(vec2(0.),max(-q,q-1.)); gl_FragColor=vec4(finis(texture2D(t,q,-.4).rgb*(1.-.95*uStrain*smoothstep(0.,.04,max(e.x,e.y))),0.),1.); }` }));
  decor.frustumCulled = false; decor.renderOrder = -4; scene.add(decor);
  const alb = () => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
  const cereFond = (d) => (fond[d.nume] ||= fotografie(d.im).then((t) => { t.anisotropy = 1; renderer.initTexture(t); fond[d.nume].t = t; murdar = true; return t; }).catch((e) => { delete fond[d.nume]; throw e; }));
  let aratat = dec.nume, inchis = false; await cereFond(dec);

  const [smalt, geo, env, umbraT] = await Promise.all([creeazaSmalt(renderer, U), plase(), mediu(renderer), textura(RES + "umbra.webp").catch(() => alb())]);   // fără umbre se poate juca
  scene.environment = env; scene.environmentRotation.set(Math.PI / 2, 0, 0);

  /* umbrele: o singură desenare pentru toate. Umbra unei plăci ridicate se lărgește, se înmoaie, slăbește și fuge de fereastră */
  const instante = (n, comp, mat, ordine) => { const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.attributes.position); g.setAttribute("uv", q.attributes.uv); const a = {}; for (const [k, m] of Object.entries(comp)) { a[k] = new T.InstancedBufferAttribute(new Float32Array(n * m), m); a[k].setUsage(T.DynamicDrawUsage); g.setAttribute(k, a[k]); } g.instanceCount = 0; const o = new T.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = ordine; o.visible = false; scene.add(o); return { o, g, a, n: 0, max: n, pune(...v) { if (this.n >= n) return; let i = 0; for (const [k, m] of Object.entries(comp)) for (let j = 0; j < m; j++) a[k].array[this.n * m + j] = v[i++]; this.n++; }, gata() { g.instanceCount = this.n; o.visible = this.n > 0; for (const k in a) a[k].needsUpdate = true; this.n = 0; } }; };
  const PLAN = `attribute vec4 aL; attribute vec2 aP; varying vec2 u; varying vec2 vP;${GLSL_UNDA}\nvoid main(){ u=uv; vP=aP; gl_Position=projectionMatrix*viewMatrix*vec4(aL.xy+position.xy*aL.w,aL.z,1.); gl_Position.xy+=unda(gl_Position.xy/gl_Position.w)*gl_Position.w; }`;
  const umbra = (n, ordine, o) => instante(n, { aL: 4, aP: 2 }, new T.ShaderMaterial({ uniforms: { ...U, t: { value: umbraT } }, vertexShader: PLAN, fragmentShader: "uniform sampler2D t; varying vec2 u; varying vec2 vP; void main(){ gl_FragColor=vec4(mix(vec3(1.),texture2D(t,u,vP.y).rgb,vP.x),1.); }", blending: T.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, ...o }), ordine);
  const umbre = umbra(40, -3, { depthTest: false });
  /* umbra plăcilor din aer pe cele de sub ele: se desenează după acestea (deci tot printre cele transparente), în adâncul lor, și trece numai unde ceva e mai aproape de cameră, adică pe plăci, nu și pe lemn */
  const pePlaci = umbra(24, 10, { depthFunc: PESTE, transparent: true }), ADANC = FUND + 0.005, GROS = 0.0112;
  /* lumina focului pe lemn: înmulțește ce e dedesubt, deci lemnul se luminează cu desenul lui */
  const jar = instante(8, { aL: 4, aP: 2 }, new T.ShaderMaterial({ uniforms: U, vertexShader: PLAN, fragmentShader: "varying vec2 u; varying vec2 vP; void main(){ float d=length(u-.5)*2.; float k=max(0.,1.-d); k=k*k*(1.+1.5*k); gl_FragColor=vec4(vec3(1.,.40,.10)*k*vP.x,1.); }", blending: T.CustomBlending, blendSrc: DST, blendDst: T.OneFactor, depthWrite: false, depthTest: false }), -2);
  /* scânteile: dungi scurte, întinse după viteză */
  const MAXS = 220, scantei = instante(MAXS, { aA: 3, aB: 3, aC: 2 }, new T.ShaderMaterial({ uniforms: { ...U, uPx: { value: 0.001 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: "attribute vec3 aA,aB; attribute vec2 aC; uniform vec2 uAsp; varying vec2 u; varying float c; void main(){ u=uv*2.-1.; c=aC.x; vec4 a=projectionMatrix*viewMatrix*vec4(aA,1.),b=projectionMatrix*viewMatrix*vec4(aB,1.); vec2 p=a.xy/a.w,q=b.xy/b.w,d=(p-q)*vec2(uAsp.x,1.); float l=length(d); vec2 e=l>1e-5?d/l:vec2(1.,0.),n=vec2(-e.y,e.x); float r=aC.y/a.w; vec2 o=(e*u.x+n*u.y)*r; gl_Position=vec4((u.x>0.?p:q)+o/vec2(uAsp.x,1.),(u.x>0.?a.z/a.w:b.z/b.w)-.0005,1.); }",
    fragmentShader: "varying vec2 u; varying float c; void main(){ float k=exp(-u.y*u.y*5.)*(.25+.75*smoothstep(-1.,.8,u.x))*smoothstep(1.,.5,abs(u.x)); vec3 e=mix(vec3(.9,.16,.02),vec3(1.5,1.05,.55),c*c); gl_FragColor=vec4(e*k*min(1.,c*2.2),1.); }" }), 40);

  /* plăcile: obiectele trec de la o placă la alta, cu materialul lor cu tot */
  const libere = [], uFoc = (p) => p.o.material.userData.u.uFoc.value;
  /** Când sosește o textură, tava se mai desenează o dată, chiar dacă nu se mișcă nimic: altfel placa ar rămâne cu fața provizorie până la mutarea următoare. */
  const cere = (v, k) => { const g = smalt.cere(v, k); g.then(() => { murdar = true; }); return g; };
  const M = creeazaMiscare({ redus, maxScantei: MAXS, cere,
    noua(p) { if (!masoara) cere(p.v, p.fel.varianta); const o = (p.o = libere.pop() || new T.Mesh(geo[0], smalt.material())); if (!o.parent) scene.add(o); o.frustumCulled = false; o.geometry = geo[p.fel.plasa]; smalt.imbraca(o.material, p.v, p.fel.varianta); o.material.color.setRGB(...p.fel.nuanta); o.material.userData.u.uFel.value.x = (p.id % 97) * 1.37; },
    pleaca(p) { if (!p.o) return; p.o.visible = false; libere.push(p.o); p.o = null; } });

  function incadreaza() {
    const bun = decupaj(W, H); if (fond[bun.nume]?.t) { dec = bun; aratat = bun.nume; } else { dec = decupaj(W, H, aratat); if (!inchis) cereFond(bun).then(() => { if (!inchis) incadreaza(); }, () => setTimeout(() => { if (!inchis) incadreaza(); }, 8000)); }   // până vine cealaltă fotografie, plăcile stau pe cea veche: se schimbă deodată
    proiectie(dec, W, H, camera.projectionMatrix.elements); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const im = dec.im, w = W / dec.s / im.w, h = H / dec.s / im.h; uF.uDec.value.set(dec.x / im.w, 1 - dec.y / im.h - h, w, h); U.uAsp.value.set(W / H, (PAS * 0.55 * pePagina(dec, 0, 0)[2]) / H * 2);
    uF.t.value = fond[aratat].t; uF.uStrain.value = iese(dec, W, H) ? 1 : 0; murdar = true;   // până vine fotografia potrivită, cea veche nu acoperă ecranul: în afara ei masa se pierde în întuneric
  }

  /** Din numerele mișcării în obiectele scenei. */
  function potriveste() {
    U.uSeara.value.set(...lumina(M.seara, M.stins)); const erou = M.moment?.p;
    for (const p of [...M.placi.values(), ...M.plecate]) {
      const o = p.o; if (!o) continue; const [x, y, z, rx, ry, rz] = M.poza(p), m = o.material, h = Math.max(0, z - FUND - p.fel.sta), fata = p === erou || p.sus; o.visible = p.vazuta; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, "ZYX"); o.scale.setScalar(p.mult); o.renderOrder = fata ? 30 : h > 0.004 ? 20 : 0;
      m.opacity = p.alfa; uFoc(p).set(p.front, p.cald, p.rol, (p.tinta || p).id % 97); m.userData.u.uAles.value = p === erou ? Math.min(1, M.moment.k * 1.8) : p.sus ? 1 : 0; smalt.improspateaza(m);
      if (!p.vazuta || p.umbra <= 0) continue;
      if (fata) { const k = 0.5 * p.umbra * (p === erou ? clamp(M.moment.k * 1.3, 0, 1) : 1); const [a, b] = subPunct(x, y, z); for (const s of [umbre, pePlaci]) s.pune(a + 0.022, b - 0.030, s === umbre ? FUND : ADANC, 0.46, k, 4); }   // placa ridicată spre cameră: o umbră mare și moale dedesubt
      umbre.pune(x + h * 0.55, y - h * 0.40, FUND, 0.184 * p.mult * (1 + Math.min(h, 0.3) * 5), p.umbra / (1 + h * 26), Math.min(4, h * 90));
      const g = h - GROS;   // placa aprinsă luminează ea ce e dedesubt, deci umbra ei pe cealaltă se stinge
      if (h > 0.003 && !fata) pePlaci.pune(x + Math.max(0, g) * 0.55, y - Math.max(0, g) * 0.40 + 0.0028, ADANC, 0.184 * p.mult * (1 + Math.max(0, g) * 5), p.umbra * (1 - 0.9 * clamp(p.cald * 1.6, 0, 1)) * clamp((h - 0.003) / 0.009, 0, 1) / (1 + Math.max(0, g) * 26), Math.min(4, Math.max(0, g) * 90));
    }
    umbre.gata(); pePlaci.gata();
    const F = [...M.focuri].sort((a, b) => b.k - a.k), putere = (q) => { const e = q.t / q.T; return q.k * (e < 0.25 ? e / 0.25 : (1 - (e - 0.25) / 0.75) ** 1.5); };
    for (let i = 0; i < 4; i++) { const q = F[i], u = U.uFocuri.value[i]; if (q) u.set(q.p.x, q.p.y, FUND + 0.016, 0.0052 * putere(q)); else u.set(0, 0, 9, 0); } U.uNrF.value = Math.min(4, F.length); for (const q of F) jar.pune(q.p.x, q.p.y, FUND, 0.30 + 0.09 * q.k, Math.min(1.25, 0.85 * putere(q)), 0); jar.gata();
    for (let i = 0; i < 3; i++) { const q = M.valuri[i], u = U.uUnde.value[i]; if (!q) { u.set(0, 0, 0, 0); continue; } const e = q.t / q.T, [a, b] = pePagina(dec, q.x, q.y, FUND + 0.01), pas = U.uAsp.value.y / 0.55; u.set((a / W) * 2 - 1, 1 - (b / H) * 2, pas * (0.35 + 1.5 * e * (2 - e)), pas * 0.028 * (0.6 + 0.5 * q.k) * (1 - e) * clamp(e * 6, 0, 1)); }
    for (const q of M.scantei) { const l = 0.016; scantei.pune(q.x, q.y, q.z, q.x - q.vx * l, q.y - q.vy * l, q.z - q.vz * l, Math.sqrt(1 - q.t / q.d), q.g * 0.0051); } scantei.gata();
  }

  function deseneaza() { U.uEcran.value.set(W, H).multiplyScalar(Math.min(window.devicePixelRatio || 1, R.setari.dpr)).floor(); potriveste(); return R.deseneaza(scene, camera); }

  await Promise.all([smalt.cere(2), smalt.cere(4)]); incadreaza();
  const Z = {
    /** Se cheamă din ResizeObserver, înainte ca browserul să picteze: desenăm pe loc, ca nicio mărime intermediară să nu apară întinsă sau goală. */
    marime(l, h) { W = l; H = h; R.marime(l, h); incadreaza(); if (vazut && !masoara && deseneaza()) murdar = false; },
    /** Măsurătoarea se face cu tava plină, înainte ca pagina să arate canvasul; apoi tava se golește. Peste 40 ms pe cadru, o unire ar avea 5 imagini: varianta plană arată mai bine. */
    async gata() { masoara = true; const proba = Array.from({ length: 16 }, (_, i) => M.placa(1e6 + i, i % 3 ? 2 : 4, ...loc(i))); try { deseneaza(); return await R.calibreaza(scene, camera, 11, 40); } finally { proba.forEach(M.scoate); masoara = false; murdar = true; } },
    pierdut() { inchis = true; R.pierdut = true; R.elibereaza(); }, fixeaza(t) { R.fixeaza(t); murdar = true; }, info: () => ({ ...R.info(), placi: M.placi.size, vie: !odihna }), cost: () => { potriveste(); return R.cost(scene, camera, 6); },
    colturi: () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => pePagina(dec, a * INTERIOR, b * INTERIOR, FUND).slice(0, 2)), loc: (i) => pePagina(dec, ...loc(i), FUND + 0.011),
    /** Texturile care urmează se cer din timp, ca placa nouă să fie gata când iese din foc. */
    pregateste: (v, k = 0) => cere(v, k),
    aseaza(J) { vazut = true; M.dinStare(J); }, eveniment: (ce, J, m) => M.eveniment(ce, J, m),
    cadru(J, a, dt, { mod, stat }) {
      if (masoara) return false;
      if (!vazut) { vazut = true; if (J.tabla.some(Boolean)) M.dinStare(J); else M.vitrina(); }   // scena refăcută după o placă pierdută reia tava de unde era
      const viu = stat && !M.nou ? false : M.pas(stat ? 0 : dt), liniste = mod !== "joc"; if (!viu && !murdar && odihna) { if (liniste) R.urmareste(dt, scene, camera, { liniste }); return true; }   // nimic nou: ultimul cadru rămâne pe ecran, iar placa grafică se odihnește
      odihna = !viu; murdar = false; if (!deseneaza()) { murdar = true; return false; } R.urmareste(dt, scene, camera, { liniste }); return true;
    },
  };
  let odihna = false, vazut = false, masoara = false; await R.pregateste(scene, camera); return Z;
}
