// ==== Snake — scena 3D (v1, 24.12.2026) ====
// Grădina e o fotografie calculată în Blender, privită drept de sus. Peste ea stau șarpele, fructul și urmele lor, adevărate, luminate cu aceeași lumină și trecute prin aceeași curbă de ton: tot ce se mișcă pare din aceeași poză.
// Mișcarea, în numere: ./snake-miscare.js. Corpul: ./snake-sarpe.js. Ce se descarcă: ./snake-resurse.js. Unde cade fiecare lucru pe ecran: `cadru`, dat de pagină.
import * as T from "../lib/three-grafica-1.js";
import { creeazaRandator } from "./grafica-comun.js?v=1";
import { sezon } from "./snake.js?v=1";
import { Sarpe, lovitura, umbrit } from "./snake-sarpe.js?v=1";
import { OCHI, ZEAMA, izbit, laX, laY, pePamant } from "./snake-miscare.js?v=1";
import { PLACI, ROSU, STRAT, UMBRA, forme, lumina, harti, fundal, margini, alege, semne } from "./snake-resurse.js?v=1";

/** Lacul fiecărui fruct: [cât, cât de mat]. */
const LAC = { mar: [0.18, 0.22], para: [0.10, 0.30], pruna: [0.001, 0.30], cirese: [0.90, 0.05], capsuna: [0.45, 0.16], caisa: [0.001, 0.30], piersica: [0.001, 0.30], strugure: [0.10, 0.25], gutuie: [0.001, 0.30] };
/** Cât se închide marginea fructului (0–1) și cât de tare e umbra de sub el: caisa, piersica și para au aproape griul pământului și fără asta se pierd pe telefon. */
const MARGINE = { caisa: 0.50, piersica: 0.50, para: 0.46, gutuie: 0.20, mar: 0.22, capsuna: 0.20 }, SUB = { caisa: 0.90, piersica: 0.90, para: 0.88, cirese: 0.25, capsuna: 0.45, strugure: 0.55 };

const UMBRE = [1024, 2048, 2048];

/** Curba de ton a scenei din Blender: matricele AgX din three.js, cu tabelul lui de contrast. Se pune o singură dată, înainte de primul material. */
function curbaDeTon(ton) {
  const k = Object.keys(T.ShaderChunk).find((x) => T.ShaderChunk[x].includes("vec3 AgXToneMapping(")); if (T.ShaderChunk[k].includes("const float K[")) return;
  const n = ton.length; T.ShaderChunk[k] = T.ShaderChunk[k].replace("color = agxDefaultContrastApprox( color );", `{const float K[${n}]=float[${n}](${ton.map((v) => v.toFixed(5)).join(",")});vec3 q=color*${(n - 1).toFixed(1)};for(int e=0;e<3;e++){int k=min(int(q[e]),${n - 2});color[e]=mix(K[k],K[k+1],q[e]-float(k));}}`);
  if (!T.ShaderChunk[k].includes("const float K[")) throw new Error("Curba de ton nu s-a putut pune.");
}

export async function creeazaScena(canvas, { redus = false, luna = 9, cadru, miscare }) {
  canvas.width = canvas.height = 1;                                      // după o placă grafică pierdută canvasul are deja mărimea bună, iar randatorul comun ar crede că nu are nimic de potrivit
  const R = creeazaRandator(T, canvas, { bloom: 0, laTreapta: () => { aplica(); incadreaza(); clearTimeout(tMare); tMare = setTimeout(cereMare, 5000); } }), renderer = R.renderer; let W = 2, H = 2, F = cadru(390, 844), murdar = true, viu = true, tMare = 0;   // o treaptă nouă schimbă pixelii pe metru; fotografia potrivită ei se cere abia după ce treapta s-a așezat
  Object.defineProperty(R, "setari", { get: () => ({ dpr: [1.25, 1.6, 2][R.treapta], esantioane: 0 }) });   // se desenează direct pe ecran: fotografia e gata developată, iar compunerea comună i-ar schimba culorile
  renderer.toneMapping = T.AgXToneMapping; renderer.setClearColor(0x6b5138, 1);
  const lume = new T.Scene(), camera = new T.PerspectiveCamera(); camera.position.set(...OCHI); camera.up.set(0, 1, 0); camera.lookAt(0, OCHI[1], 0); camera.updateMatrixWorld(); camera.matrixAutoUpdate = false;

  const feluri = sezon(luna), [D, lum, micL, micI, hCorp, hCap, ...hFr] = await Promise.all([forme(), lumina(), fundal("lat-mic", true), fundal("inalt-mic", true), harti("corp"), harti("cap"), ...feluri.map(harti)]);
  curbaDeTon(D.ton);
  const textura = (i, { srgb = false, ry = 1, repeta = T.ClampToEdgeWrapping, aniso = 8 } = {}) => { const t = new T.Texture(i); t.flipY = !(typeof ImageBitmap !== "undefined" && i instanceof ImageBitmap); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = repeta; t.repeat.set(1, ry); t.anisotropy = aniso; t.needsUpdate = true; return t; };

  /* ─── Fotografia: întâi cea mică, apoi cea mare, topită peste ea fără să se miște nimic ─── */
  const maxim = renderer.capabilities.maxTextureSize, gol = new T.DataTexture(new Uint8Array([107, 81, 56, 255]), 1, 1); gol.needsUpdate = true;
  const uIzb = { value: new T.Vector4(0, 0, 1, 0) }, uCat = { value: 0 }, uPoza = { value: gol }, uLoc = { value: new T.Vector4(0, 1, 0, 1) };   // unde și cât e împins gardul; fotografia de acum și locul ei, pentru umbre
  const foaie = (z, ordine) => {
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: gol }, al: { value: 1 }, izb: uIzb, cat: uCat }, vertexShader: "varying vec2 u, w, m; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xy; m=vec2(1./modelMatrix[0][0],1./modelMatrix[1][1]); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      // unde a izbit șarpele, gardul din fotografie e împins puțin în afară
      fragmentShader: "uniform sampler2D t; uniform float al, cat; uniform vec4 izb; varying vec2 u, w, m; void main(){ vec2 d=w-izb.xy; float l=dot(d,vec2(-izb.w,izb.z)), a=dot(d,izb.zw), g=cat*exp(-l*l/.0026)*smoothstep(-.034,-.008,a)*(1.-smoothstep(.022,.085,a)); vec4 q=texture2D(t,u-izb.zw*g*m,-.5); gl_FragColor=vec4(q.rgb,q.a*al); }" });
    const o = new T.Mesh(new T.PlaneGeometry(1, 1), m); o.renderOrder = ordine; o.position.z = z; o.frustumCulled = false; lume.add(o);
    return { o, m, pune(t, placa) { const [x0, x1, y0, y1] = PLACI[placa]; m.uniforms.t.value = t; o.scale.set(x1 - x0, y1 - y0, 1); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.updateMatrixWorld(); } };
  };
  const mici = { lat: textura(micL), inalt: textura(micI) }, mari = {}, jos = foaie(0, -10), sus = foaie(0, -9), cerute = new Set(); let placa = "", topit = 1; sus.o.visible = false;
  function asazaFundalul() {
    const p = F.placa, m = mari[p]; if (p === placa && (!m || m.pusa)) return; const noua = p !== placa; placa = p;
    if (noua) { jos.pune(mici[p], p); sus.o.visible = false; for (const q in mari) mari[q].pusa = false; }
    if (m) { m.pusa = true; sus.pune(m.t, p); sus.o.visible = true; topit = redus || noua ? 1 : 0; } uPoza.value = m ? m.t : mici[p]; uLoc.value.set(...PLACI[p]); murdar = true;
  }
  /** Pe ferestrele mai late decât fotografia vin și fâșiile din laturi. */
  let laturi = null, ivit = 1; async function cereMargini() {
    if (!F.margini || laturi) return; laturi = [];
    try { const l = await margini(); if (!viu) return; laturi = l.map(({ nume, img }) => { const f = foaie(0, -8); f.pune(textura(img, { aniso: 1 }), nume); f.o.visible = F.margini; return f.o; }); ivit = redus ? 1 : 0; murdar = true; }
    catch { laturi = null; setTimeout(() => { if (viu) cereMargini(); }, 6000); }
  }
  /** Cere fotografia mare potrivită ecranului; dacă nu vine, încearcă mai târziu, iar jocul merge pe cea mică. */
  async function cereMare() {
    if (!viu) return; cereMargini();
    const p = F.placa, nume = await alege(p, F.s * Math.min(devicePixelRatio || 1, R.setari.dpr), maxim, [...cerute]); if (!viu || cerute.has(nume) || mari[p]?.nume === p) return; cerute.add(nume);
    try { const t = textura(await fundal(nume, true), { aniso: 1 }); if (!viu) return t.dispose(); renderer.initTexture(t); t.image?.close?.(); mari[p]?.t.dispose(); mari[p] = { t, nume, pusa: false }; asazaFundalul(); }
    catch { cerute.delete(nume); setTimeout(() => { if (viu && F.placa === p) cereMare(); }, 6000); }
  }

  /* ─── Lumina: soarele și cerul din fotografie ─── */
  { const t = new T.DataTexture(new Float32Array(lum), 128, 64, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.LinearSRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const p = new T.PMREMGenerator(renderer); lume.environment = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); }
  const soare = new T.DirectionalLight(new T.Color().setRGB(1, 0.905, 0.755, T.LinearSRGBColorSpace), 4.6); soare.position.set(-1, -1.04, 1.72); soare.castShadow = true; lume.add(soare); { const s = soare.shadow; Object.assign(s.camera, { left: -0.60, right: 0.60, top: 0.60, bottom: -0.60, near: 0.8, far: 3.2 }); s.bias = -0.0004; s.normalBias = 0.0005; }
  function aplica() { const s = soare.shadow, n = UMBRE[R.treapta]; if (s.mapSize.x !== n) { s.mapSize.set(n, n); s.map?.dispose(); s.map = null; } s.radius = R.treapta ? 1.6 : 1; murdar = true; }

  /* ─── Materialele ─── */
  /** Gardul e în fotografie, deci nu poate umbri singur piesele: lângă nuiele, jos, se pierde o parte din lumină, ca în poză. Mai mult la stânga și jos, de unde vine soarele. */
  const LANGA_GARD = "vec2 lg=vPoz.xy+.5275, lh=.5275-vPoz.xy; float cat=.56*exp(-max(min(lg.x,lg.y),0.)/.017)+.20*exp(-max(min(lh.x,lh.y),0.)/.012); diffuseColor.rgb*=1.-cat*(1.-smoothstep(.012,.050,vPoz.z));";
  function pbr([c, n, r], { ry = 1, corp = false, margine = 0, rosu = [1, 1, 1], miez = [1, 1, 1], ...o } = {}) {
    const rep = T.RepeatWrapping, rr = textura(r, { ry, repeta: rep }), m = new T.MeshPhysicalMaterial({ map: textura(c, { srgb: true, repeta: rep }), normalMap: textura(n, { ry, repeta: rep }), roughnessMap: rr, aoMap: rr, vertexColors: true, ...o }), u = { uMargine: { value: margine }, uRosu: { value: new T.Vector3(...rosu) }, uMiez: { value: new T.Color().setRGB(...miez.map((v) => v / 255), T.SRGBColorSpace) }, uMusc: { value: new T.Vector3() }, uSpre: { value: new T.Vector2(1, 0) } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPoz;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPoz=(modelMatrix*vec4(transformed,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPoz; uniform float uMargine; uniform vec3 uRosu, uMiez, uMusc; uniform vec2 uSpre;").replace("#include <map_fragment>", `#include <map_fragment>\nvec4 cav=texture2D(roughnessMap,vRoughnessMapUv); diffuseColor.rgb*=cav.r; diffuseColor.rgb*=1.-uMargine*(1.-smoothstep(.05,.62,abs(normalize(vNormal).z))); ${LANGA_GARD}
          if(uMusc.z>0.){ vec2 gu=vPoz.xy-uMusc.xy; float gl=length(gu)-uMusc.z+.0009*sin(atan(gu.y,gu.x)*23.); if(dot(gu,uSpre)<0.||gl<0.) discard; diffuseColor.rgb=mix(uMiez,diffuseColor.rgb,smoothstep(.0016,.0034,gl)); }`)   // unde a intrat gura nu mai e fruct, iar pe margine se vede miezul
        .replace("#include <dithering_fragment>", "gl_FragColor.rgb*=mix(vec3(1.),uRosu,clamp(2.2*(gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b))/max(gl_FragColor.r,.01)-.5,0.,1.));")
        .replace("#include <color_fragment>", corp ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${D.PIELE.join(",")}),(1.-vColor.a)*cav.b)*vColor.rgb;` : "#include <color_fragment>");
    };
    m.musc = u; m.customProgramCacheKey = () => `snake-${corp ? "corp" : "piesa"}`; return m;
  }
  const M = { corp: pbr(hCorp, { ry: 7, corp: true, specularIntensity: 1, normalScale: new T.Vector2(0.9, 0.9) }), cap: pbr(hCap, { specularIntensity: 1 }), ochi: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 }), limba: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, side: T.DoubleSide }) };
  const sarpe = new Sarpe(T, D, M, { maxim: 400 }); lume.add(...sarpe.obiecte);

  /* fructele lunii, toate gata de la început: un material compilat în timpul jocului l-ar face să sughițe */
  const frunze = [...new Set(feluri.flatMap((f) => Object.keys(D.fructe[f]).filter((k) => k.startsWith("frunza"))))], mFrunza = {}, mCodita = new T.MeshPhysicalMaterial({ color: 0x5b4a2a, roughness: 0.6 }); await Promise.all(frunze.map(async (k) => { const [c, n, r] = await harti(k); mFrunza[k] = new T.MeshPhysicalMaterial({ map: textura(c, { srgb: true }), normalMap: textura(n), roughnessMap: textura(r), alphaTest: 0.5, side: T.DoubleSide }); }));
  const fructe = {}; feluri.forEach((fel, i) => {
    const d = D.fructe[fel], g = new T.Group();
    for (const k in d) {
      if (k === "tri") continue; const e = d[k], q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(e.p, 3)); q.setAttribute("uv", new T.Float32BufferAttribute(e.uv, 2)); q.setIndex(e.i);
      if (k === fel) { const n = e.p.length / 3, c = []; let z1 = 0; for (let j = 0; j < n; j++) z1 = Math.max(z1, e.p[j * 3 + 2]); for (let j = 0; j < n; j++) { const v = umbrit(e.p[j * 3 + 2] / z1); c.push(v, v, v); } q.setAttribute("color", new T.Float32BufferAttribute(c, 3)); }
      q.computeVertexNormals(); const o = new T.Mesh(q, k === fel ? pbr(hFr[i], { clearcoat: LAC[fel][0], clearcoatRoughness: LAC[fel][1], margine: MARGINE[fel] || 0.1, rosu: ROSU[fel], miez: ZEAMA[fel][1] }) : k === "codita" ? mCodita : mFrunza[k]); o.castShadow = o.receiveShadow = true; g.add(o); if (k === fel) g.userData.musc = o.material.musc;
    }
    const musc = g.userData.musc; g.userData = {}; const doi = g.clone(); g.visible = doi.visible = false; lume.add(g, doi); fructe[fel] = [g, doi, musc];
  });

  /* ─── Umbrele de pe pământ și semnele moi: se înmulțesc peste fotografie ─── */
  const INMULTIT = { blending: T.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false };
  const uUmbra = { poza: uPoza, loc: uLoc, pata: { value: [new T.Vector4(), new T.Vector4()] }, pal: { value: [new T.Vector4(0, 0, 0.05, 0), new T.Vector4(0, 0, 0.05, 0)] }, dincolo: { value: 0 } }, sol = new T.Mesh(new T.PlaneGeometry(1.19, 1.19), new T.ShadowMaterial(INMULTIT));
  /* Din luminile și umbrele fotografiei se află relieful: marginea umbrei se rupe pe bulgări, crăpăturile rămân mai închise, iar ce e deja în umbra gardului nu se mai întunecă o dată. */
  sol.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uUmbra); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPam; varying vec4 vMuta;").replace("#include <shadowmap_vertex>", "#include <shadowmap_vertex>\nvPam=(modelMatrix*vec4(position,1.)).xy; vMuta=directionalShadowMatrix[0]*vec4(.5814,.6047,0.,0.);");
    const rest = s.fragmentShader.slice(0, s.fragmentShader.indexOf("void main()")); if (!rest.includes("#include <shadowmask_pars_fragment>")) throw new Error("Umbrele nu s-au putut pune.");
    s.fragmentShader = rest.replace("#include <common>", "#include <common>\nvarying vec2 vPam; varying vec4 vMuta; vec4 muta; uniform sampler2D poza; uniform vec4 loc, pata[2], pal[2]; uniform float dincolo;")
      .replace("#include <shadowmask_pars_fragment>", T.ShaderChunk.shadowmask_pars_fragment.replaceAll("vDirectionalShadowCoord[ i ]", "(vDirectionalShadowCoord[ i ]+muta)")) + `
      float lum(vec2 u, float l){ return dot(textureLod(poza,u,l).rgb,vec3(.3,.59,.11)); }
      void main(){
        vec2 u=(vPam-loc.xz)/(loc.yw-loc.xz); float d=float(textureSize(poza,0).x)/(loc.y-loc.x), mic=lum(u,max(0.,log2(d*.0012))), mare=lum(u,max(0.,log2(d*.011))), h=mic-mare, lin=lum(u,max(0.,log2(d*.0036)))-mare;
        muta=vMuta*clamp(lin*.019,-.0016,.0011); float m=1.-getShadowMask();
        for(int i=0;i<2;i++) m*=1.-pal[i].w*(1.-smoothstep(pal[i].z*.7,pal[i].z,distance(vPam,pal[i].xy)));
        vec2 t=abs(vPam-vec2(.0075)); if(max(t.x,t.y)>.5105) m*=dincolo;
        for(int i=0;i<2;i++) if(pata[i].w>0.){ float r=distance(vPam,pata[i].xy)/pata[i].z; m=max(m,pata[i].w*pow(max(0.,1.-r*r),1.5)); }
        m*=smoothstep(.27,.46,mare); vec3 f=vec3(${UMBRA.join(",")})*clamp(1.+1.5*h/max(mare,.1),.55,1.5);
        gl_FragColor=vec4(mix(vec3(1.),f,m),1.);
      }`;
  };
  sol.receiveShadow = true; sol.renderOrder = 0.5; sol.position.z = 0.0004; sol.frustumCulled = false; lume.add(sol);
  /** Pământul răscolit de lângă gard e pământ din straturile grădinii, luat din aceeași fotografie: un petic cu marginea ruptă. */
  const uRasc = { poza: uPoza, loc: uLoc, din: { value: new T.Vector2() }, unde: { value: new T.Vector2() }, spre: { value: new T.Vector2(1, 0) }, al: { value: 0 } };
  const rasc = new T.Mesh(new T.PlaneGeometry(0.17, 0.17), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uRasc, vertexShader: "varying vec2 p, w; void main(){ p=position.xy; w=(modelMatrix*vec4(position,1.)).xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `uniform sampler2D poza; uniform vec4 loc; uniform vec2 din, unde, spre; uniform float al; varying vec2 p, w;
    float z(vec2 q){ vec2 i=floor(q), f=q-i; f*=f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.9898,78.233)),dot(i+vec2(1.,0.),vec2(12.9898,78.233)),dot(i+vec2(0.,1.),vec2(12.9898,78.233)),dot(i+1.,vec2(12.9898,78.233))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
    void main(){
      vec2 m=loc.yw-loc.xz, u=(w-loc.xz)/m; float d=float(textureSize(poza,0).x)/m.x, l=dot(textureLod(poza,u,max(0.,log2(d*.011))).rgb,vec3(.3,.59,.11)), c=dot(textureLod(poza,u,max(0.,log2(d*.0015))).rgb,vec3(.3,.59,.11));
      float a=dot(p,spre), b=dot(p,vec2(-spre.y,spre.x)), r=length(vec2((a-.020)/.048,b/.066)), n=.62*z(p*170.+unde*31.)+.38*z(p*430.);
      float k=smoothstep(1.10,.66,r+.95*(n-.5)-1.1*(l-c))*(1.-smoothstep(.516,.526,dot(w,spre)))*al; vec3 q=(.11+.78*dot(texture2D(poza,(din+p-loc.xz)/m).rgb,vec3(.3,.59,.11)))*vec3(1.20,.955,.70);
      gl_FragColor=vec4(q*1.18*clamp(l/.60,.35,1.05),k*.95);
    }` })); rasc.renderOrder = 0.3; rasc.position.z = 0.0002; rasc.visible = false; lume.add(rasc);
  const S = semne(), plan = (img, al, ordine, z, inmultit) => { const o = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ ...(inmultit ? INMULTIT : { transparent: true, depthWrite: false, toneMapped: false }), map: textura(img, { srgb: true, aniso: 1 }), opacity: al, depthTest: false })); o.position.z = z; o.renderOrder = ordine; o.frustumCulled = false; o.visible = false; lume.add(o); return o; };
  const trece = { frunza: plan(S.frunza, 0.5, 8, 0.06, true), pasare: plan(S.pasare, 0.5, 8, 0.06, true) }, albina = plan(S.albina, 1, 9, 0.03), subAlbina = plan(S.pata, 0.6, 8, 0.012, true);

  /* praful, stropii, fărâmele: puncte, toate într-un singur desen */
  const MAX = 120, pg = new T.BufferGeometry(), at = (n, c) => { const a = new T.BufferAttribute(new Float32Array(MAX * c), c); a.setUsage(T.DynamicDrawUsage); pg.setAttribute(n, a); return a; }, aP = at("position", 3), aC = at("cul", 4), aD = at("date", 3);
  const mP = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ppm: { value: 1 } }, vertexShader: "attribute vec4 cul; attribute vec3 date; uniform float ppm; varying vec4 c; varying float f, z; void main(){ c=cul; f=date.y; z=date.z; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=max(1.5,2.*date.x*ppm*2.6/-p.z); }", fragmentShader: "varying vec4 c; varying float f, z; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(f>.5){ float u=atan(q.y,q.x); d*=1.22+.34*sin(2.*u+z)+.26*sin(3.*u+z*2.7)+.16*sin(5.*u+z*4.1); } if(d>1.) discard; float moale=(1.-d)*(1.-d), tare=smoothstep(1.,.62,d); float l=f>1.5?.72+.5*max(0.,dot(q,vec2(-.55,.55)))+.55*smoothstep(.16,.0,length(q-vec2(-.34,.34))):f>.5?.62+.55*max(0.,dot(q,vec2(-.6,.6)))+.18:1.; gl_FragColor=vec4(c.rgb*l,c.a*(f>.5?tare:moale)); }" });
  const puncte = new T.Points(pg, mP); puncte.frustumCulled = false; puncte.renderOrder = 5; lume.add(puncte); let rupt = null, contor = 0;

  function incadreaza() {
    F = cadru(W, H); const { x0, x1, y0, y1 } = F, n = 0.5, k = n / OCHI[2]; camera.projectionMatrix.makePerspective((x0 - OCHI[0]) * k, (x1 - OCHI[0]) * k, (y1 - OCHI[1]) * k, (y0 - OCHI[1]) * k, n, 6); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    mP.uniforms.ppm.value = F.s * Math.min(devicePixelRatio || 1, R.setari.dpr); asazaFundalul(); murdar = true;
  }
  const peEcran = (x, y, z = 0) => { const [X, Y] = pePamant(x, y, z); return [(X - F.x0) * F.s, (F.y1 - Y) * F.s]; };
  const pune = (g, f, s = f.s) => { g.visible = s > 0.02; g.position.set(f.x, f.y, f.z + 0.0005); g.rotation.z = f.rot; g.scale.setScalar(s); };
  /** Sub fruct pământul e umbrit și acolo unde bate soarele; cât fructul e în aer, umbra lui e slabă. */
  const umbraSub = (i, f, al) => { const p = uUmbra.pata.value[i], q = uUmbra.pal.value[i]; if (!f || f.s < 0.02) { p.w = q.w = 0; return; } const z = f.z; p.set(f.x + 0.005 + z * 0.58, f.y + 0.005 + z * 0.6, (0.036 + z * 0.2) * f.s, al * f.um * f.s); q.set(f.x + (z + 0.018) * 0.5814, f.y + (z + 0.018) * 0.6047, 0.056, 1 - f.um); };
  const musca = (g, m) => { const u = g[2]; u.uMusc.value.set(m?.x ?? 0, m?.y ?? 0, m?.r ?? 0); if (m) u.uSpre.value.set(m.dx, m.dy); for (const o of g[1].children) o.visible = !m || o.material.musc === u; };

  function deseneaza(J, a, dt, o) {
    const V = miscare.cadru(J, a, dt, { ...o, win: [F.x0, F.x1, F.y0, F.y1] }); if (topit < 1) { topit = Math.min(1, topit + dt / 0.45); murdar = true; } if (ivit < 1) { ivit = Math.min(1, ivit + dt / 0.45); murdar = true; } if (!V.misca && !murdar) return true;   // nimic nou: rămâne pe ecran ce era
    sus.m.uniforms.al.value = topit; for (const o of laturi || []) { o.visible = F.margini; o.material.uniforms.al.value = ivit; } jos.o.visible = !sus.o.visible || topit < 1; sarpe.pune(V.sarpe);
    for (const f of feluri) { fructe[f][0].visible = fructe[f][1].visible = false; fructe[f][2].uMusc.value.z = 0; } if (V.fruct) pune(fructe[V.fruct.fel][0], V.fruct); if (V.muscat) { pune(fructe[V.muscat.fel][1], V.muscat); musca(fructe[V.muscat.fel], V.muscat.musc); } umbraSub(0, V.fruct, SUB[V.fruct?.fel] || 0.7); umbraSub(1, V.muscat, 0.5);
    if (V.lovitura !== rupt?.c) { if (rupt) { lume.remove(rupt.g); rupt.g.traverse((x) => { x.geometry?.dispose(); }); } rupt = V.lovitura ? { c: V.lovitura, g: lovitura(T, D, V.lovitura, mRupt) } : null; if (rupt) { lume.add(rupt.g); const { x, y, dx, dy } = V.lovitura, X = laX(x), Y = laY(y); uIzb.value.set(dx ? dx * 0.522 : X, dy ? -dy * 0.522 : Y, dx, -dy); uRasc.unde.value.set(X, Y); uRasc.spre.value.set(dx, -dy); rasc.position.set(X + dx * 0.008, Y - dy * 0.008, 0.0002); } }
    rasc.visible = false; uCat.value = uUmbra.dincolo.value = 0;
    if (rupt) { const t = rupt.c.t, k = izbit(t); rupt.g.visible = rasc.visible = t > 0.045; uUmbra.dincolo.value = k > 0 ? 1 : 0; uCat.value = 0.0075 * k; uRasc.al.value = Math.min(1, t / 0.12); uRasc.din.value.set(...STRAT[placa]); const n = rupt.g.children[0]; n.position.set(0.0055 * k, 0, 0.012 * Math.exp(-t * 7) * Math.max(0, Math.cos(t * 26))); }
    for (const f of ["frunza", "pasare"]) { const u = V.umbra?.fel === f ? V.umbra : null, q = trece[f]; q.visible = !!u && u.al > 0.004; if (q.visible) { const m = f === "pasare" ? 0.42 : 0.17; q.position.set(u.x, u.y, 0.06); q.rotation.z = u.rot; q.scale.set(m, m * u.s, 1); q.material.opacity = u.al; } }
    { const b = V.albina; albina.visible = subAlbina.visible = !!b; if (b) { albina.position.set(b.x, b.y, b.z); albina.rotation.z = b.rot; albina.scale.set(0.026, 0.026 * (0.90 + 0.10 * Math.sin(o.timp * 90)), 1); subAlbina.position.set(b.x + b.z * 0.58, b.y + b.z * 0.6, 0.012); subAlbina.scale.setScalar(0.022); } }
    let n = 0; for (const b of V.boabe) { if (n >= MAX) break; const q = b.t / b.T; aP.setXYZ(n, b.x, b.y, b.z); aC.setXYZW(n, b.cul[0] / 255, b.cul[1] / 255, b.cul[2] / 255, b.al * (b.fel === "praf" ? (1 - q) * (1 - q) : b.fel === "scama" ? Math.sin(q * Math.PI) * 0.8 : Math.min(1, (1 - q) * 3))); aD.setXYZ(n, b.r0 + (b.r1 - b.r0) * Math.sqrt(q), b.fel === "strop" || b.fel === "pata" ? 2 : b.fel === "farama" ? 1 : 0, b.zar); n++; } pg.setDrawRange(0, n); puncte.visible = n > 0; if (n) aP.needsUpdate = aC.needsUpdate = aD.needsUpdate = true;
    const da = R.deseneaza(lume, camera); if (da) { murdar = topit < 1 || ivit < 1; contor++; } return da;
  }
  const mRupt = { nuia: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, side: T.DoubleSide }), tarana: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }) };

  aplica(); let ultim = null;
  const Z = {
    marime(l, h) { if (l === W && h === H) return; W = l; H = h; R.marime(l, h); incadreaza(); cereMare(); },
    /** Primul desen și măsurătoarea plăcii; fals = prea lentă, pagina trece la ./snake-plan.js. */
    async gata() { const bun = await R.calibreaza(lume, camera); incadreaza(); cereMare(); return bun; },
    pierdut() { viu = false; R.pierdut = true; R.elibereaza(); }, fixeaza(t) { R.fixeaza(t); incadreaza(); cereMare(); }, info: () => ({ ...R.info(), fundal: mari[placa]?.nume || `${placa}-mic`, desenate: contor }), cost: () => R.cost(lume, camera, 6),
    /** Colțurile terenului în pixeli față de scenă; robotul verifică prin ele că se vede tot. */
    colturi: () => [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]].map(([x, y]) => peEcran(x, y)),
    /** Unde se vede capul, în pixeli: după el se așază panoul de final. */
    varf: () => { const c = ultim?.sarpe[0] || { x: 10, y: 10 }; return peEcran(laX(c.x), laY(c.y), 0.015); },
    eveniment(ce, J) { ultim = J; miscare.eveniment(ce, J); murdar = true; },
    cadru(J, a, dt, o) { ultim = J; const da = deseneaza(J, a, dt, o); if (!o.stat) R.urmareste(dt, lume, camera, { liniste: o.mod !== "joc" }); return da; },
  };
  /* totul se compilează și urcă pe placă înainte de primul cadru: și fructele care nu se văd încă, și nuiaua ruptă */
  const proba = lovitura(T, D, { x: 19, y: 10, dx: 1, dy: 0 }, mRupt); lume.add(proba); await R.pregateste(lume, camera); lume.remove(proba); lume.traverse((x) => { const m = x.material; if (m) for (const k of ["map", "normalMap", "roughnessMap"]) if (m[k]) renderer.initTexture(m[k]); }); for (const k in mici) renderer.initTexture(mici[k]);
  return Z;
}
