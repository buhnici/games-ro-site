// ==== GeoRo — boldurile, firul și eticheta, în 3D (v1, 25.12.2026) ====
// Desenate peste fotografia mesei, cu aceeași cameră, aceeași lumină și aceleași tonuri ca în etapa de imagine (foto-tinta/v2/geo-ro/straturi/scena.js, de unde vin formulele).
// Relieful nu se vede: primește umbrele și ascunde vârfurile înfipte. Unde cade umbra se arată aceeași fotografie, luminată numai de cer (umbra_*.webp).
import * as T from "/lib/three-grafica-1.js";
import * as R from "./geo-ro-proiectie.js?v=1";
import { FEL, ETICHETA, mm } from "./geo-ro-miscare.js?v=1";
import { TREPTE } from "./grafica-comun.js?v=1";
const G = Math.PI / 180, SANT = 0.0063, LUNG = R.LUNG / 1000, RF = 0.00092, PAS = 0.0058, FATA = 0.244346, RAMA = [0.009, 0.015], SOARE = { az: 291, el: 31, w: 110, cul: [1, 0.9, 0.77], d: 2.2 }, NX = 241, NY = 171, MX = 121, MY = 86;
const LL = R.LATI / 1000, LI = R.INAL / 1000, v3 = (...a) => new T.Vector3(...a), PERIE = '"Iowan Old Style",Charter,Cambria,"Noto Serif",Georgia,serif';

export async function creeazaScena(canvas, { baza, placa, robot = false }) {
  const cere = async (n) => { const r = await fetch(`${baza}${n}?v=1`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r; };
  const tex = async (n, f) => { const b = await createImageBitmap(await (await cere(n)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new T.Texture(b); t.needsUpdate = true; t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; f?.(t); return t; };
  const [lut, cif, hdr, glb, plasa, umbra0] = await Promise.all([tex("lut.png"), tex("cifre.png", (t) => { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; }), new T.HDRLoader().loadAsync(`${baza}mediu.hdr?v=1`), new T.GLTFLoader().loadAsync(`${baza}piese_joc.glb?v=1`), cere("harta.bin").then((r) => r.arrayBuffer()), tex(`umbra_${placa}.webp`)]);
  const varf = new Uint16Array(plasa, 0, NX * NY), mijloc = new Uint16Array(plasa, NX * NY * 2, MX * MY), umbre = { [placa]: umbra0 };
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); r.setClearColor(0, 0); r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.debug.checkShaderErrors = robot;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(), gl = r.getContext(), px = new Uint8Array(4); cam.position.set(0, -R.DIST * R.SI, R.Z0 + R.DIST * R.CO); cam.up.set(0, 0, 1); cam.lookAt(0, 0, R.Z0); cam.updateMatrixWorld();
  hdr.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(r); sc.environment = pm.fromEquirectangular(hdr).texture; sc.environmentRotation.set(Math.PI / 2, 0, 0); hdr.dispose(); pm.dispose();
  const sun = new T.SpotLight(new T.Color().setRGB(...SOARE.cul, T.LinearSRGBColorSpace), SOARE.w / Math.PI, 0, 0.19, 0, 2), az = SOARE.az * G, el = SOARE.el * G; sun.position.set(Math.sin(az) * Math.cos(el) * SOARE.d, Math.cos(az) * Math.cos(el) * SOARE.d, Math.sin(el) * SOARE.d + 0.01); sun.target.position.set(0, 0, 0.01); sc.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 1.6; sun.shadow.camera.far = 2.8; sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.0002; sun.shadow.radius = 1.4;
  // tonurile din Blender, dintr-un tabel; aceleași pentru toate piesele
  const ton = (m) => { m.onBeforeCompile = (s) => { s.uniforms.lut = { value: lut }; s.fragmentShader = "uniform sampler2D lut;\nvec3 privire(vec3 c){vec3 q=clamp((log2(max(c,vec3(1e-9)))+10.)/16.5,0.,1.)*31.;float b=min(floor(q.b),30.),v=(q.g+.5)/32.;return mix(texture2D(lut,vec2((b*32.+q.r+.5)/1024.,v)).rgb,texture2D(lut,vec2(((b+1.)*32.+q.r+.5)/1024.,v)).rgb,q.b-b);}\n" + s.fragmentShader.replace("#include <tonemapping_fragment>", "gl_FragColor.rgb=privire(gl_FragColor.rgb);").replace("#include <colorspace_fragment>", ""); }; return m; };
  const P = {}, srgb = (c) => new T.Color(...c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)));
  glb.scene.traverse((o) => { if (!o.isMesh) return; P[o.name] = o.geometry; if (o.material.map) { P[`m_${o.name}`] = ton(o.material); o.material.transparent = !/fir/.test(o.name); for (const k of ["map", "normalMap", "roughnessMap"]) if (o.material[k]) o.material[k].anisotropy = 8; } });
  P.m_rondela = P.m_ac.clone(); P.m_rondela.onBeforeCompile = P.m_ac.onBeforeCompile; P.m_rondela.color.setRGB(1.5, 1.42, 1.28);
  const cifre = {}; for (const [n, c] of [["inchis", [44, 26, 12]], ["deschis", [238, 226, 200]]]) cifre[n] = [0, 1, 2, 3, 4].map((i) => { const t = cif.clone(); t.offset.x = i / 5; t.needsUpdate = true; return ton(new T.MeshStandardMaterial({ color: srgb(c), roughness: 0.55, alphaMap: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); });
  const ata = ton(new T.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.9, transparent: true })), alama = ton(new T.MeshStandardMaterial({ transparent: true, color: new T.Color(0.7, 0.48, 0.22), roughness: 0.34, metalness: 1 })), scris = ton(new T.MeshStandardMaterial({ color: 0x1d140c, roughness: 0.8, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  // relieful și rama: primesc umbrele, cu marginea moale din 12 locuri, și ascund vârful înfipt al acelor
  const g = new T.PlaneGeometry(LL, LI, MX - 1, MY - 1), gp = g.attributes.position; for (let i = 0; i < gp.count; i++) gp.setZ(i, mijloc[i] / 1e5 - 0.0002); g.computeVertexNormals();
  const uS = { umbra: { value: umbra0 }, loc: { value: new T.Vector4() }, baze: { value: Array.from({ length: 9 }, () => new T.Vector2(9, 9)) } }, mu = new T.ShadowMaterial(); mu.transparent = true;
  mu.onBeforeCompile = (s) => { Object.assign(s.uniforms, uS); s.vertexShader = "varying vec2 vLoc;\n" + s.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvLoc=worldPosition.xy;"); s.fragmentShader = "uniform sampler2D umbra;uniform vec4 loc;uniform vec2 baze[9];varying vec2 vLoc;\n" + s.fragmentShader.replace("void main() {", "float umbrit(){SpotLightShadow l=spotLightShadows[0];float s=0.,k=1.;for(int i=0;i<9;i++)k=min(k,distance(vLoc,baze[i])/.035);k=.8+1.6*k;for(int i=0;i<12;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/12.)*k*l.shadowMapSize.x/2048.;vec4 c=vSpotLightCoord[0];c.xy+=vec2(cos(a),sin(a))*r/l.shadowMapSize*c.w;s+=getShadow(spotShadowMap[0],l.shadowMapSize,1.,l.shadowBias,1.,c);}return 1.-s/12.;}\nvoid main() {").replace("#include <tonemapping_fragment>", "gl_FragColor=vec4(texture2D(umbra,vec2(loc.x+gl_FragCoord.x*loc.z,loc.y+gl_FragCoord.y*loc.w)).rgb,umbrit());").replace("#include <colorspace_fragment>", ""); };
  const rel = new T.Mesh(g, mu); rel.receiveShadow = true; rel.renderOrder = -1; sc.add(rel);
  { const [rl, rz] = RAMA, jl = LL / 2, ji = LI / 2; for (const [x, y, a, b] of [[jl + rl / 2 - 0.0005, 0, rl + 0.001, ji * 2 + rl * 2], [-jl - rl / 2, 0, rl, ji * 2 + rl * 2], [0, ji + rl / 2, jl * 2, rl], [0, -ji - rl / 2 + 0.0005, jl * 2, rl + 0.001]]) { const o = new T.Mesh(new T.PlaneGeometry(a, b), mu); o.position.set(x, y, rz); o.receiveShadow = true; o.renderOrder = -1; sc.add(o); } }
  /** Cea mai mare înălțime a reliefului din ochiul plasei, pentru fir și etichetă. */
  const sol = (x, y) => { const a = Math.min(Math.max((x / LL + 0.5) * (NX - 1), 0), NX - 1.001), b = Math.min(Math.max((0.5 - y / LI) * (NY - 1), 0), NY - 1.001), i = Math.floor(a), k = Math.floor(b) * NX + i; return Math.max(varf[k], varf[k + 1], varf[k + NX], varf[k + NX + 1]) / 1e5; };

  // ─── boldurile: câte un rând de piese pentru fiecare cheie din tablou, mutate prin matrice
  const M4 = () => new T.Matrix4(), rot = M4(), r1 = M4(), r2 = M4(), fata = M4().makeRotationX(FATA), saiba = M4().makeRotationX(5 * G), scara = M4(), rand = new Map(), clone = new Map();
  const piesa = (geo, mat, umbra = true) => { const o = new T.Mesh(geo, mat); o.matrixAutoUpdate = false; o.castShadow = umbra; o.receiveShadow = true; o.visible = false; sc.add(o); return o; };
  /** Mută o piesă; cât se stinge sau se ivește, primește o copie a materialului ei, ca să nu pălească și celelalte bolduri. */
  const muta = (o, m, alfa = 1) => {
    o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; o.visible = alfa > 0; o.castShadow = !o.cifra && alfa > 0.5; const b = (o.baza ||= o.material); if (alfa >= 1) { o.material = b; return; }
    let c = clone.get(o); if (!c) { c = b.clone(); c.onBeforeCompile = b.onBeforeCompile; clone.set(o, c); } c.opacity = alfa; o.material = c;
  };
  function bold(p) {
    let b = rand.get(p.cheie); if (!b) rand.set(p.cheie, (b = { ac: piesa(P.ac, P.m_ac), rondela: piesa(P.rondela, P.m_rondela), cap: new Map(), A: M4(), sant: v3(), axa: v3() })); b.viu = true;
    const [x, y] = R.pe_harta(p.loc.lat, p.loc.lng), a = p.ap[0] * G; rot.makeRotationZ(-a).multiply(r1.makeRotationX(-p.ap[1] * G)).multiply(r2.makeRotationZ(a)); b.axa.set(0, 0, 1).transformDirection(rot);
    const d = p.sus / 1000, X = x + b.axa.x * d, Y = y + b.axa.y * d, Z = p.loc.z + b.axa.z * d; b.A.makeTranslation(X, Y, Z).multiply(rot); muta(b.ac, b.A, p.alfa); if (nBaze < 9) uS.baze.value[nBaze++].set(x, y); b.sant.set(0, 0, SANT).applyMatrix4(b.A);
    const k = p.capete[0][0] === "raspuns" ? 0.72 : 1; muta(b.rondela, r1.makeTranslation(x, y, p.loc.z).multiply(saiba).multiply(scara.makeScale(k, k, k)), p.saiba);   // rondela stă pe hartă: nici nu cade, nici nu zboară cu boldul
    for (const e of b.cap.values()) e.viu = false;
    for (const [fel, nr, sus, alfa, intors] of p.capete) { const cheie = fel + (nr || ""); let e = b.cap.get(cheie); if (!e) b.cap.set(cheie, (e = { cap: piesa(P[`cap_${fel}`], P[`m_cap_${fel}`]), cifra: nr ? piesa(P[`cifra_${fel}`], cifre[fel === "galben" ? "inchis" : "deschis"][nr - 1], false) : null })); if (e.cifra) { e.cifra.cifra = true; e.cifra.renderOrder = 1; } e.viu = true; const c = v3(0, 0, LUNG + sus / 1000).applyMatrix4(b.A), v = p.alfa * alfa; r1.makeTranslation(c.x, c.y, c.z).multiply(fata).multiply(r2.makeRotationY(intors * G)); muta(e.cap, r1, v); if (e.cifra) muta(e.cifra, r1, v); }
    for (const e of b.cap.values()) if (!e.viu) { e.cap.visible = false; if (e.cifra) e.cifra.visible = false; } return b;
  }

  // ─── firul: un tub cu șase fețe pe un drum de puncte, refăcut în aceleași tablouri cât timp se întinde
  const NMAX = 112, LAT = 6, fg = new T.BufferGeometry(), fp = new Float32Array(NMAX * (LAT + 1) * 3), fn = new Float32Array(fp.length), fu = new Float32Array(NMAX * (LAT + 1) * 2);
  { const I = []; for (let i = 1; i < NMAX; i++) for (let j = 1; j <= LAT; j++) { const k = i * (LAT + 1) + j; I.push(k - LAT - 2, k - LAT - 1, k, k - LAT - 2, k, k - 1); } fg.setIndex(I); for (const [n, a, d] of [["position", fp, 3], ["normal", fn, 3], ["uv", fu, 2]]) fg.setAttribute(n, new T.BufferAttribute(a, d).setUsage(T.DynamicDrawUsage)); }
  const fir = new T.Mesh(fg, P.m_fir); fir.castShadow = fir.receiveShadow = true; fir.frustumCulled = false; fir.visible = false; sc.add(fir);
  function tub(p, raza, lat, V, N, U) {
    const n = p.length, e = v3(), t = v3(), b = v3(); let s = 0;
    for (let i = 0, k = 0; i < n; i++) { t.copy(p[Math.min(i + 1, n - 1)]).sub(p[Math.max(i - 1, 0)]).normalize(); if (i) e.addScaledVector(t, -e.dot(t)).normalize(); else e.copy(t).cross(Math.abs(t.z) < 0.9 ? v3(0, 0, 1) : v3(1, 0, 0)).normalize(); b.copy(t).cross(e); if (i) s += p[i].distanceTo(p[i - 1]); for (let j = 0; j <= lat; j++, k++) { const f = (j / lat) * 2 * Math.PI, c = Math.cos(f), q = Math.sin(f), x = e.x * c + b.x * q, y = e.y * c + b.y * q, z = e.z * c + b.z * q; V[k * 3] = p[i].x + x * raza; V[k * 3 + 1] = p[i].y + y * raza; V[k * 3 + 2] = p[i].z + z * raza; N[k * 3] = x; N[k * 3 + 1] = y; N[k * 3 + 2] = z; if (U) { U[k * 2] = s / PAS; U[k * 2 + 1] = j / lat; } } }
  }
  /** Drumul firului de la boldul `a` la boldul `b`: o buclă și jumătate în jurul fiecărui ac, iar între ele întins, sprijinit pe creste. */
  function drum(a, b, unda = 0) {
    const d = b.sant.clone().sub(a.sant).normalize(), spira = (c, w, spre, sens, sf) => { const e = w.clone().cross(spre).normalize(), h = e.clone().cross(w), l = []; for (let i = 0; i <= 14; i++) { const f = (i / 14) * 1.6 * 2 * Math.PI; l.push(c.clone().addScaledVector(e, 0.0021 * Math.cos(f) * sens).addScaledVector(h, -0.0021 * Math.sin(f)).addScaledVector(w, ((sf * f) / (2 * Math.PI)) * RF * 1.9)); } return l; };
    const A = spira(a.sant, a.axa, d, 1, -1).reverse(), B = spira(b.sant, b.axa, d.clone().negate(), -1, -1), p = A[A.length - 1], q = B[0], h = []; for (let i = 0; i < 65; i++) { let m = 0; for (let k = -4; k <= 4; k++) { const t = Math.min(Math.max((i + k / 8) / 64, 0), 1); m = Math.max(m, sol(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t)); } h.push(m); }
    const c = R.coarda(p.toArray(), q.toArray(), h, RF + 0.00035).map((x) => v3(...x)), mj = c.slice(1, -1).filter((x, i) => unda || i % 9 === 4 || c[i].clone().add(c[i + 2]).multiplyScalar(0.5).distanceTo(x) > 2e-6);
    if (unda) { const n = Math.hypot(q.x - p.x, q.y - p.y) || 1, u = Math.min(unda, unda * n * 14), ox = -(q.y - p.y) / n, oy = (q.x - p.x) / n; mj.forEach((x, i) => { const s = Math.sin((Math.PI * (i + 1)) / (mj.length + 1)) * u / 1000; x.x += ox * s; x.y += oy * s; x.z += Math.abs(s) * 0.5; }); }
    return { tot: [...A, ...mj, ...B], mijloc: c };
  }
  function intinde(f) {
    const a = rand.get(f.de), b = rand.get(f.la); if (!a || !b) return void (fir.visible = false); const { tot, mijloc: m } = drum(a, b, f.unda); let p = tot;
    if (f.cat < 1) { const L = [0]; for (let i = 1; i < tot.length; i++) L.push(L[i - 1] + tot[i].distanceTo(tot[i - 1])); const l = L[L.length - 1] * f.cat; let i = 1; while (i < tot.length - 1 && L[i] < l) i++; p = tot.slice(0, i); p.push(tot[i - 1].clone().lerp(tot[i], Math.max(0.02, (l - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1])))); if (p.length < 2) return void (fir.visible = false); }
    tub(p, RF * 0.97, LAT, fp, fn, fu); for (const n of ["position", "normal", "uv"]) fg.attributes[n].needsUpdate = true; fg.setDrawRange(0, (p.length - 1) * LAT * 6); fir.visible = true; return m;
  }

  // ─── eticheta de carton, legată de fir: numai pe ecrane mari
  const et = new T.Group(), etP = v3(); et.visible = false; et.matrixAutoUpdate = false; sc.add(et); let etText = null; const etPanza = document.createElement("canvas"); etPanza.width = 512; etPanza.height = 200; const etTex = new T.CanvasTexture(etPanza); etTex.anisotropy = 8; scris.alphaMap = etTex;
  function faEticheta(tab, linie) {
    for (const o of et.children) if (o.userData.liber) o.geometry.dispose(); et.clear(); const q = tab.asezare, a = mm(tab.loc), b = mm(tab.rasp), f = FEL[tab.semn], cap = (m, dx, ap) => R.cap(m, dx, ap[0], ap[1], R.LUNG), e = R.eticheta(a, b, [...cap(a, f.dx || 0, q.ap[0]), f.R], [...cap(b, 0, q.ap[1]), FEL.raspuns.R], ...ETICHETA); if (!e.length) return false;
    const [L, I] = ETICHETA.map((v) => v / 2000), [x, y, cx] = [e[0] / 1000, e[1] / 1000, -e[2]]; let z = 0; for (let i = -7; i <= 7; i++) for (let j = -4; j <= 4; j++) z = Math.max(z, sol(x + (L * i) / 7, y + (I * j) / 4)); z += 0.0022;
    const pune = (geo, mat, m, umbra, liber) => { const o = new T.Mesh(geo, mat); o.matrixAutoUpdate = false; o.matrix.copy(m); o.castShadow = umbra; o.receiveShadow = true; o.renderOrder = +(mat === scris); o.userData.liber = liber; et.add(o); };
    const Q = M4().makeTranslation(x, y, z).multiply(M4().makeRotationX(5 * G)).multiply(M4().makeRotationZ(-2.5 * cx * G)); pune(P.eticheta, P.m_eticheta, cx > 0 ? Q : Q.clone().multiply(M4().makeRotationZ(Math.PI)), true);
    const c = etPanza.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, 512, 200); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 104px ${PERIE}`; c.fillText(tab.text, 246, 104, 440); etTex.needsUpdate = true;
    pune(new T.PlaneGeometry(2 * L - 0.0072, I * 1.7), scris, Q.clone().multiply(M4().makeTranslation(0.0024 * cx, 0, 0.0009)), false, true);
    const oc = v3((-L + 0.003) * cx, 0, 0.0012).applyMatrix4(Q), n = linie.reduce((m, p) => (Math.hypot(p.x - oc.x, p.y - oc.y) < Math.hypot(m.x - oc.x, m.y - oc.y) ? p : m)), d = n.clone().sub(oc), w = v3(-d.y, d.x, 0).normalize(); etP.copy(n);
    for (const s of [-1, 1]) {
      const p0 = oc.clone().addScaledVector(w, s * 0.0003), p1 = p0.clone().addScaledVector(d, 0.3).addScaledVector(w, s * 0.0014), p2 = p0.clone().addScaledVector(d, 0.72).addScaledVector(w, s * 0.001), p3 = n.clone().addScaledVector(w, s * 0.0004); p1.z += 0.0018; p2.z += 0.0016; p3.z += RF * 1.25; const l = []; for (let i = 0; i <= 6; i++) { const t = i / 6, m = 1 - t; l.push(p0.clone().multiplyScalar(m ** 3).addScaledVector(p1, 3 * t * m * m).addScaledVector(p2, 3 * t * t * m).addScaledVector(p3, t ** 3)); }
      const q = new T.BufferGeometry(), V = new Float32Array(7 * 4 * 3), N = new Float32Array(V.length), J = []; tub(l, 0.00024, 3, V, N); for (let i = 1; i < 7; i++) for (let j = 1; j <= 3; j++) { const k = i * 4 + j; J.push(k - 5, k - 4, k, k - 5, k, k - 1); } q.setIndex(J); q.setAttribute("position", new T.BufferAttribute(V, 3)); q.setAttribute("normal", new T.BufferAttribute(N, 3)); pune(q, ata, M4(), true, true);
    }
    pune(new T.TorusGeometry(0.00125, 0.00042, 4, 10), alama, M4().makeTranslation(oc.x, oc.y, oc.z), true, true); return true;
  }

  // ─── desenul
  let q = null, nBaze = 0, dprMax = TREPTE[2].dpr, treapta = 2, pierdut = false, tab = null, clipa = 0, cuEticheta = false, desene = 0;
  function pune() {
    for (const b of rand.values()) b.viu = false; nBaze = 0; for (const b of uS.baze.value) b.set(9, 9); const x = tab ? tab.la(clipa) : { bolduri: [], fir: null, eticheta: null }, E = cuEticheta && x.eticheta; for (const p of x.bolduri) bold(p);
    for (const b of rand.values()) if (!b.viu) { b.ac.visible = b.rondela.visible = false; for (const e of b.cap.values()) { e.cap.visible = false; if (e.cifra) e.cifra.visible = false; } }
    let linie = null; if (x.fir) linie = intinde(x.fir); else fir.visible = false;
    if (E && etText !== E.tab && linie) { etText = E.tab; etText.areEticheta = faEticheta(etText, linie); } et.visible = !!E && etText === E.tab && etText.areEticheta;
    if (et.visible) { et.matrix.makeTranslation(etP.x, etP.y, etP.z + E.sus / 1000).multiply(r2.makeRotationZ(E.rot * G)).multiply(r1.makeTranslation(-etP.x, -etP.y, -etP.z)); et.matrixWorldNeedsUpdate = true; for (const o of et.children) { o.material.opacity = E.alfa; if (o.material !== scris) o.castShadow = E.alfa > 0.5; } }   // cade pe hartă la mărimea ei și se leagănă de fir
  }
  const picteaza = () => { if (pierdut || !q) return false; r.shadowMap.needsUpdate = true; r.render(sc, cam); desene++; return true; };
  const ecran = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, dprMax), W = Math.max(2, Math.round(q.vis)), H = Math.max(2, Math.round(q.hc)), v = r.getSize(new T.Vector2()); if (v.x !== W || v.y !== H || r.getPixelRatio() !== dpr) { r.setPixelRatio(dpr); r.setSize(W, H, false); }
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; const n = 0.5, k = R.M * n; cam.projectionMatrix.makePerspective(q.u0 * k, (q.u0 + W / q.s) * k, q.v0 * k, (q.v0 - H / q.s) * k, n, 4); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const f = R.PLACI[q.placa], lu = f[1] - f[0], lv = f[3] - f[2], b = 1 / (q.s * r.getPixelRatio()); uS.loc.value.set((q.u0 - f[0]) / lu, (f[3] - q.v0 + H / q.s) / lv, b / lu, -b / lv);
    if (umbre[q.placa]) uS.umbra.value = umbre[q.placa]; else { const p = q.placa; tex(`umbra_${p}.webp`).then((t) => { umbre[p] = t; if (q?.placa === p && !pierdut) { uS.umbra.value = t; Z.murdar = true; } }).catch(() => {}); }
  };
  /* Treapta: aceleași praguri ca `creeazaRandator` din codul comun. Aici se desenează numai când se mișcă ceva, deci se numără numai cadrele desenate la rând. */
  const BUGET = 11, MAXIM = 60, asteapta = (ms) => new Promise((ok) => setTimeout(ok, ms)), cazute = [0, 0, 0]; let fixa = false, ocupat = false, sarite = 12, nr = 0, lente = 0, rele = 0, bune = 0, liniste = 0, rabda = 0, rabdare = 8, desenat = false;
  const iarta = () => { sarite = 12; nr = lente = 0; liniste = 0; };
  function urmareste(dt, cat) {
    if (fixa || ocupat || !treapta) return; if (sarite > 0) { sarite--; return; } nr++; if (dt > 1 / 45 || cat > BUGET) lente++; if (nr < 40) return;
    const rau = lente > 16; nr = lente = 0; if (!rau || Z.cost() <= BUGET + 2) rele = 0; else if (++rele >= 2) { rele = 0; cazute[treapta]++; Z.puneTreapta(treapta - 1); }
  }
  /** Pe ecranele liniștite treapta urcă la loc dacă placa s-a eliberat; după o încercare nereușită așteaptă tot mai mult, ca un telefon slab să nu lucreze degeaba. */
  async function urca(dt) {
    if (fixa || ocupat || treapta > 1 || cazute[treapta + 1] > 1) return; rabda -= dt; liniste += dt; if (rabda > 0 || liniste < 1.5) return; liniste = 0;
    const lasa = () => { rabda = rabdare; rabdare = Math.min(rabdare * 2, 120); bune = 0; }; if (Z.cost() > BUGET * 0.65) return lasa(); if (++bune < 2) return; bune = 0; const t = treapta; ocupat = true;
    try { Z.puneTreapta(t + 1); await asteapta(500); if (!pierdut && !fixa && Z.cost() > BUGET) { Z.puneTreapta(t); lasa(); } } finally { ocupat = false; iarta(); }
  }
  const Z = {
    murdar: false, get desene() { return desene; }, get treapta() { return treapta; },
    /** Așezarea nouă se desenează pe loc, ca harta și boldurile să se mute în același cadru. */
    aseaza(n) { q = n; cuEticheta = !q.tel && q.s > 600; ecran(); pune(); picteaza(); },
    /** Arată tabloul `n` în clipa `t`. */
    arata(n, t) { tab = n; clipa = t; pune(); Z.murdar = true; },
    /** Un cadru: desenează numai dacă s-a schimbat ceva. `linistit` = nu se joacă și nu se mișcă nimic. */
    cadru(dt = 0, linistit = false) { if (pierdut) return; if (!Z.murdar) { desenat = false; if (linistit) urca(dt); return; } Z.murdar = false; const t = performance.now(); picteaza(); if (desenat && !linistit) urmareste(dt, performance.now() - t); desenat = true; },
    /** Alege treapta: coboară până când un cadru costă sub `BUGET` milisecunde. Fals = placa nu poate duce scena, iar pagina trece la varianta plană. */
    async calibreaza() {
      ocupat = true; let c = 0;
      try { for (;;) { if (fixa || pierdut) return true; c = Z.cost(); if (c > BUGET) { await asteapta(150); if (fixa || pierdut) return true; c = Math.min(c, Z.cost()); } if (c <= BUGET || !treapta) break; Z.puneTreapta(c > BUGET * 8 ? 0 : treapta - 1); await asteapta(0); } } finally { ocupat = false; iarta(); }
      return c <= MAXIM;
    },
    fixeaza(t) { fixa = true; Z.puneTreapta(t); },
    /** Compilează toate materialele și urcă toate texturile din timp, ca primul bold să nu cadă sacadat. */
    async pregateste() {
      const toate = ["intrebare", "raspuns", "verde", "galben", "rosu"].map((f, i) => ({ cheie: `x${i}`, loc: { lat: 46, lng: 22 + i, z: 0.015 }, ap: [34, 24], sus: 0, alfa: 1, saiba: 1, capete: [[f, i > 1 ? i : 0, 0, 1, 0]] })); for (const p of toate) bold(p); fir.visible = true; tub([v3(0, 0, 0.02), v3(0.01, 0, 0.02)], RF, LAT, fp, fn, fu); fg.setDrawRange(0, 36);
      const mat = new Set([ata, alama, scris, P.m_eticheta, ...cifre.inchis, ...cifre.deschis]), gr = new T.Group(), mic = new T.PlaneGeometry(0.001, 0.001); for (const m of mat) { const o = new T.Mesh(mic, m); o.position.set(0, 0, 0.01); o.receiveShadow = true; gr.add(o); } sc.add(gr);
      try { await r.compileAsync(sc, cam); if (pierdut) return; for (const m of [...mat, P.m_ac, P.m_fir, ...["intrebare", "raspuns", "verde", "galben", "rosu"].map((f) => P[`m_cap_${f}`])]) for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "alphaMap"]) if (m[k]) r.initTexture(m[k]); picteaza(); } finally { sc.remove(gr); mic.dispose(); for (const [k, b] of rand) if (k[0] === "x") { for (const o of [b.ac, b.rondela, ...[...b.cap.values()].flatMap((e) => [e.cap, e.cifra])]) if (o) sc.remove(o); rand.delete(k); } }
      pune(); picteaza();
    },
    /** Milisecundele unui cadru cu tot cu placa grafică; mediana a trei. */
    cost() { if (pierdut || !q) return 0; const c = []; for (let i = 0; i < 4; i++) { const t = performance.now(); picteaza(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) c.push(performance.now() - t); if (i && c[0] > 300) return c[0]; } return c.sort((a, b) => a - b)[c.length >> 1]; },
    puneTreapta(t) { iarta(); treapta = Math.max(0, Math.min(2, t)); dprMax = TREPTE[treapta].dpr; const m = treapta ? 2048 : 1024; if (sun.shadow.mapSize.x !== m) { sun.shadow.mapSize.set(m, m); sun.shadow.map?.dispose(); sun.shadow.map = null; } if (q) { ecran(); picteaza(); } },
    info() { const d = gl.getExtension("WEBGL_debug_renderer_info"), i = r.info; return { treapta, placa: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", dpr: r.getPixelRatio(), texturi: i.memory.textures, geometrii: i.memory.geometries, triunghiuri: i.render.triangles, desene: i.render.calls }; },
    pierdut() { pierdut = true; }, piese: rand,
  };
  return Z;
}
