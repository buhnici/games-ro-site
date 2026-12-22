// ==== Serpentine — scena 3D (v2, 22.12.2026) ====
// Totul e generat din cod: zero modele, zero texturi, zero fișiere externe. Biblioteca: three.js (MIT), găzduită local.
// Fiecare nivel își construiește lumea din tema lui (serpentine-niveluri.js) și o eliberează la plecare; rendererul rămâne.
import * as THREE from "../lib/three-r188.js";
import { mulberry32, clamp, lerp, treapta, zgomot, fbm, creste, SEMI_DRUM } from "./serpentine.js?v=2";
import { C, M, topeste, cub, bila, cil, bolov, vehicul, camion, caruta, oaie, urs, bujor, semn, brad, foios, jneapan, capita, cabana, biserica, babe, acoperis } from "./serpentine-modele.js?v=2";

const V3 = THREE.Vector3;

/* ─── Lumina: o singură sursă de adevăr pentru cer, ceață, soare și nori ─── */
const CHEI = ["zenit", "mijloc", "orizont", "soare", "ceata", "ceataS", "umbra", "sol", "nori", "noriU"];
// [moment, elevația soarelui°, culorile din CHEI, putere soare, putere cer, faruri, stele, expunere]
const ora0 = (t, e, cul, i, h, far = 0, stele = 0, ex = 0.95) => [t, e, { ...Object.fromEntries(cul.split(" ").map((c, k) => [CHEI[k], C("#" + c)])), i, h, far, stele, ex }];
const CERURI = {
  aur: [ora0(0, 21, "2f6fc0 86b9e6 ffe3b8 ffe2b0 a9c6e4 ffdca6 8fb0e0 7d7a4a fff3e0 a9b9d8", 3.3, 1.25, 0, 0, 0.92), ora0(0.45, 13, "2d5cae 93b0dc ffc98a ffc987 a7b4d8 ffc27c 8ba0dc 85693f ffe2bd 9ba4cf", 3.3, 1.15), ora0(0.78, 6.5, "2b3f8c a184bd ff9a5c ff9e58 9c8dbd ff9457 7f82cc 75493d ffb98d 8078b4", 2.9, 1.05, 0.2, 0.1, 0.98), ora0(1, 2.6, "1c2766 7a5fa5 ff7650 ff7c4c 73659f f2705a 6a6fc0 543a4c f59a8c 5c5796", 2, 1, 1, 1, 1)],
  zi: [ora0(0, 40, "1c62c4 63a8ea d5ebf8 fff0d2 a6cbea eaf0ee 9cc0f0 7d8050 ffffff b2c6e0", 3.5, 1.35, 0, 0, 0.88), ora0(1, 24, "2566bd 7fb4e6 f6e6c6 ffe6bc a9c8e6 f8e4bf 94b4e6 80784a fff6e6 aabcdc", 3.4, 1.25, 0, 0, 0.92)],
  umbra: [ora0(0, 36, "2a6ab8 86b4d8 ece2cc fff0d6 a3bccd efe2c8 93b2d6 77755c fffaf0 a9b9cc", 3.3, 1.45, 0, 0, 0.98), ora0(1, 19, "2c5fab 90aed4 ffd9a2 ffdca6 a3b3cc ffd6a0 8ea6d6 7c6c50 ffeccd 9fadcb", 3.2, 1.35, 0, 0, 1)],
  toamna: [ora0(0, 25, "3c74b8 98bcd8 ffe8c0 ffe6b4 b4c4d0 ffe2b0 98b0d4 8a6a3a fff4e0 b0b8c8", 3.3, 1.25, 0, 0, 0.92), ora0(1, 7, "33509a ad98bc ffac66 ffb068 aa9cb4 ffa866 8a8ac8 7c4c34 ffc99c 8a80ac", 3, 1.05, 0.25, 0.1, 0.98)],
  ploaie: [ora0(0, 42, "59666f 7f8b92 a3aaab b8c0c4 8b969c a5acac 9aa8b4 5a584a a9b0b4 717c84", 0.7, 1.75, 0.45, 0, 0.95), ora0(1, 36, "4a5560 6e7a84 92989c a8b0b8 7a858e 949a9e 8a98a8 504e44 98a0a6 626c76", 0.6, 1.6, 0.8, 0, 1)],
  ceata: [ora0(0, 23, "9db2c6 bccad2 e8e2d4 ffeccb c3ced3 f0e6d0 a9bccc 77785a f6f1e6 b9c4cc", 1.7, 1.55, 0.35, 0, 0.92), ora0(1, 32, "7fa3c8 aac4d8 f2e8d2 fff0d0 bccbd4 f6ead0 a4bcd4 7c7c56 fffaf0 b4c2ce", 2.7, 1.45, 0.1, 0, 0.92)],
  iarna: [ora0(0, 15, "5a86bd a3bfdc f2e2d2 ffe6c8 b6c8dc f4e0cc a6bde4 9aa6b8 f8f4f2 a4b4d0", 2.5, 1.25, 0.1, 0, 0.8), ora0(0.55, 5, "33498e 9a8fc0 f0a58c ffb48c 8f97c0 e8a08c 8c98dc 6e7090 e8bcb4 7a80b4", 2, 1.1, 0.7, 0.3, 0.9), ora0(0.85, 28, "0a1230 1a2850 33436e 9fb6ee 1f2c50 40507c 5a70b0 2a3350 6a7aa8 2a365c", 0.95, 0.8, 1, 1, 1.12), ora0(1, 30, "080f28 16224a 2c3a64 9fb6ee 1b2748 3a4a76 566cae 28304c 62729f 263056", 0.95, 0.8, 1, 1, 1.12)],
};
const AZIMUT = 0.42;
const IERBI = { munte: [[.105, .205, .030], [.33, .36, .060], [.46, .37, .105]], alpin: [[.15, .20, .045], [.38, .36, .09], [.50, .40, .16]], toamna: [[.20, .15, .035], [.40, .27, .06], [.46, .21, .05]], fanete: [[.085, .22, .028], [.27, .37, .055], [.42, .40, .12]] };

const ZGOMOT = `
float hsh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float zg(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*zg(p); p=p*2.03+vec2(17.1,-9.7); a*=.5; } return s; }`;
const GLSL_CER = `
uniform vec3 uSoare,uZenit,uMijloc,uOrizont,uCSoare,uCeata,uCeataS; uniform float uTimp;
vec3 cer(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uOrizont,uMijloc,smoothstep(0.,.20,y)); c=mix(c,uZenit,smoothstep(.12,.72,y));
  float s=max(dot(d,uSoare),0.); vec2 a=normalize(d.xz+1e-5), b=normalize(uSoare.xz); float l=.5+.5*dot(a,b);
  c=mix(mix(c,uMijloc,.62*(1.-smoothstep(0.,.4,y))),c,smoothstep(.15,.95,l));
  return c+uCSoare*(pow(s,7.)*.22+pow(s,60.)*.45); }
vec3 bruma(vec3 col, vec3 w){ vec3 v=w-cameraPosition; float d=length(v); vec3 n=v/d; float s=max(dot(n,uSoare),0.);
  float jos=smoothstep(uNori+105.,uNori-4.,w.y);
  float f=1.-exp(-pow(d*uDens,1.25)); f=max(f,jos*(1.-exp(-d*.0035)));
  vec3 h=mix(uCeata,uCeataS,clamp(pow(s,3.)*.95+jos*.18,0.,1.)); h=mix(h,cer(vec3(n.x,max(n.y,.015),n.z)),smoothstep(.72,1.,f));
  return mix(col,h,clamp(f,0.,1.)); }`;

/** `loc` e canvasul (prima oară) sau rendererul rămas de la nivelul trecut. P vine din pregateste(nivel). */
export function creeazaScena(loc, P, R, opt = {}) {
  const T = P.T, tema = P.tema, iarna = !!tema.zapada, ploua = !!tema.ploaie, ierbi = IERBI[tema.iarba] || IERBI.munte, ORE = CERURI[ploua ? "ploaie" : tema.cer] || CERURI.aur, oreT = tema.ore || [0, 1];
  const mobil = !!opt.mobil, GLSL_ZGOMOT = mobil ? ZGOMOT.replace("i<4", "i<3") : ZGOMOT;   // pe telefon, o octavă mai puțin
  const renderer = loc.isWebGLRenderer || loc.render ? loc : new THREE.WebGLRenderer({ canvas: loc, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(58, 1, 0.3, 9000);
  const rnd = mulberry32(T.seed ^ 0x5eed);
  const H = R.h;

  const U = { uSoare: { value: new V3(0, 1, 0) }, uTimp: { value: 0 }, uNori: { value: R.yNori }, uDens: { value: 0.00062 * (tema.ceata || 1) * (ploua ? 2.4 : 1) * (tema.ninge ? 1.7 : 1) },
    uI1: { value: new V3(...ierbi[0]) }, uI2: { value: new V3(...ierbi[1]) }, uI3: { value: new V3(...ierbi[2]) }, uCalcar: { value: tema.stanca === "calcar" ? 1 : 0 }, uZap: { value: iarna ? 1 : 0 }, uPeteZ: { value: tema.cer === "aur" || tema.cer === "zi" ? 1 : 0 }, uUd: { value: ploua ? 1 : 0 }, uStele: { value: 0 }, uAcop: { value: ploua ? 1 : tema.cer === "ceata" ? 0.75 : tema.ninge ? 0.35 : 0 },
    uZenit: { value: C(0) }, uMijloc: { value: C(0) }, uOrizont: { value: C(0) }, uCSoare: { value: C(0) }, uCeata: { value: C(0) }, uCeataS: { value: C(0) },
    uCNori: { value: C(0) }, uCNoriU: { value: C(0) }, uAmurg: { value: 0 }, uMasina: { value: new V3() }, uFata: { value: new V3() } };

  /** Orice material primește aceeași ceață colorată de soare; `frag`/`vert` adaugă detaliu procedural. */
  function mat(m, { vert = "", frag = "", capV = "", capF = "", normala = "", dupa = "" } = {}) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vLume; uniform float uTimp; uniform vec3 uMasina;\n${capV}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vert}`)
        .replace("#include <project_vertex>", `#include <project_vertex>
          vec4 lm=vec4(transformed,1.);
          #ifdef USE_INSTANCING
          lm=instanceMatrix*lm;
          #endif
          vLume=(modelMatrix*lm).xyz;`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vLume; uniform float uNori,uDens,uAmurg,uZap,uUd; uniform vec3 uMasina,uFata;\n${GLSL_ZGOMOT}\n${GLSL_CER}\n${capF}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${frag}`)
        .replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>\n${normala}`)
        .replace("#include <opaque_fragment>", `${dupa}
          { vec3 q=vLume-uMasina; float l=length(q); float con=smoothstep(.80,.97,dot(q/max(l,.1),uFata))*smoothstep(1.5,5.,l)*exp(-l*.035);
            outgoingLight+=diffuseColor.rgb*vec3(1.,.82,.5)*con*uAmurg*2.6; }
          #include <opaque_fragment>
          gl_FragColor.rgb=bruma(gl_FragColor.rgb,vLume);`);
    };
    m.customProgramCacheKey = () => vert + frag + capV + capF + normala + dupa;
    return m;
  }
  const lambert = (o = {}, x) => mat(new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), x);

  /* ─── Lumini ─── */
  const soare = new THREE.DirectionalLight(0xffffff, 3); soare.castShadow = true;
  const um = mobil ? 1024 : 2048; soare.shadow.mapSize.set(um, um);
  Object.assign(soare.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 420 });
  soare.shadow.bias = -0.0006; soare.shadow.normalBias = 0.35; soare.shadow.radius = 2.5;
  const cerL = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  scene.add(soare, soare.target, cerL);
  const dirLumina = new V3();
  function ora(t) {
    let i = 0; while (i < ORE.length - 2 && t > ORE[i + 1][0]) i++;
    const A = ORE[i], B = ORE[i + 1], f = clamp((t - A[0]) / (B[0] - A[0]), 0, 1), q = (o, k) => o.copy(A[2][k]).lerp(B[2][k], f);
    const e = lerp(A[1], B[1], f) * Math.PI / 180;
    U.uSoare.value.set(Math.sin(AZIMUT) * Math.cos(e), Math.sin(e), -Math.cos(AZIMUT) * Math.cos(e));
    const el = Math.max(e, 0.2); dirLumina.set(Math.sin(AZIMUT) * Math.cos(el), Math.sin(el), -Math.cos(AZIMUT) * Math.cos(el));
    q(U.uZenit.value, "zenit"); q(U.uMijloc.value, "mijloc"); q(U.uOrizont.value, "orizont"); q(U.uCSoare.value, "soare"); q(U.uCeata.value, "ceata"); q(U.uCeataS.value, "ceataS"); q(U.uCNori.value, "nori"); q(U.uCNoriU.value, "noriU");
    q(soare.color, "soare"); q(cerL.color, "umbra"); q(cerL.groundColor, "sol");
    soare.intensity = lerp(A[2].i, B[2].i, f); cerL.intensity = lerp(A[2].h, B[2].h, f);
    U.uAmurg.value = lerp(A[2].far, B[2].far, f); U.uStele.value = lerp(A[2].stele, B[2].stele, f);
    renderer.toneMappingExposure = lerp(A[2].ex, B[2].ex, f);
  }

  /* ─── Cerul ─── */
  const cerM = new THREE.Mesh(new THREE.SphereGeometry(8000, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 vD; uniform vec3 uCNori,uCNoriU; uniform float uStele,uAcop; ${GLSL_ZGOMOT} ${GLSL_CER.split("vec3 bruma")[0]}
      void main(){ vec3 d=normalize(vD); vec3 c=cer(d); float s=max(dot(d,uSoare),0.);
        c+=uCSoare*smoothstep(.99965,.99992,s)*7.*(1.-uAcop*.96);
        if(d.y>.01){ vec2 p=d.xz/(d.y+.13); float n=fb(p*vec2(.75,2.3)+vec2(uTimp*.006,0.)); float m=fb(p*3.1+7.+n*2.);
          float v=smoothstep(.50,.86,n*.72+m*.36)*smoothstep(.02,.17,d.y)*smoothstep(1.1,.35,d.y); c=mix(c,uCNori*1.06+uCSoare*pow(s,5.)*.5,v*.78);
          c=mix(c,mix(uCNoriU,uCNori,smoothstep(.3,.7,n*.6+m*.4))*.92,uAcop*smoothstep(.0,.2,d.y)*.9); }
        vec2 g=floor(d.xz/(d.y+.4)*210.); float st=step(.9975,hsh(g))*smoothstep(.12,.5,d.y)*uStele*(1.-uAcop); c+=st*.55*(.6+.4*sin(uTimp*2.+hsh(g+3.)*40.));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  cerM.frustumCulled = false; cerM.renderOrder = -10; scene.add(cerM);

  /* ─── Terenul ─── */
  const matTeren = mat(new THREE.MeshLambertMaterial(), {
    capV: "attribute float drum; varying float vDrum; varying vec3 vNL;",
    vert: "vDrum=drum; vNL=normal;",
    capF: "varying float vDrum; varying vec3 vNL; float gStanca; uniform vec3 uI1,uI2,uI3; uniform float uCalcar,uPeteZ;",
    frag: `{
      vec3 w=vLume; float ap=1.-smoothstep(60.,420.,length(w-cameraPosition));
      float n1=fb(w.xz*.035), n2=fb(w.xz*.21+9.), n3=mix(.5,zg(w.xz*1.9),ap), n4=mix(.5,zg(w.xz*6.3),ap*ap);
      float pan=1.-normalize(vNL).y;
      vec3 iarba=mix(uI1,uI2,smoothstep(.25,.72,n1)); iarba=mix(iarba,uI3,smoothstep(.52,.8,n2)*.62);
      iarba=mix(iarba,uI1*.62,smoothstep(.52,.25,n2)*.6); float n5=mix(.5,zg(w.xz*17.),ap*ap*ap); iarba*=.52+.42*n3+.36*n4+.28*n5;
      float str=zg(vec2(w.y*.55+n1*5.,dot(w.xz,vec2(.05,.03)))), fis=fb(vec2(w.x+w.z,w.y*1.8)*.13);
      vec3 st=mix(mix(vec3(.20,.185,.185),vec3(.33,.315,.29),uCalcar),mix(vec3(.45,.41,.375),vec3(.70,.665,.60),uCalcar),str*.55+fis*.55); { float dun=fb(vec2(dot(w.xz,vec2(.34,.27)),w.y*.035)); st*=1.-uCalcar*.42*smoothstep(.48,.72,dun); st=mix(st,vec3(.52,.36,.22),uCalcar*.35*smoothstep(.55,.75,fb(vec2(dot(w.xz,vec2(.12,.10))+4.,w.y*.05)))); } { vec3 nl=normalize(vNL); vec2 pr=abs(nl.x)>abs(nl.z)?w.zy:w.xy; st*=mix(.55,.76,uCalcar)+mix(.72,.40,uCalcar)*fb(pr*vec2(.32,.5)); } st=mix(st,vec3(.30,.33,.16),smoothstep(.55,.8,n2)*.4);
      gStanca=smoothstep(.17,.34,pan+(n2-.5)*.22+(n3-.5)*.07);
      vec3 c=mix(iarba,st,gStanca);
      vec3 pietris=mix(vec3(.36,.32,.26),vec3(.52,.47,.39),n4)*(.75+.4*n3); c=mix(c,pietris,(1.-smoothstep(5.2,8.6,vDrum+(n2-.5)*4.+(n3-.5)*1.6))*.92);
      float sus=smoothstep(-40.,190.,w.y); float zap=smoothstep(.60-.20*sus,.68-.20*sus,fb(w.xz*.017+31.)+(n2-.5)*.22-pan*.32)*smoothstep(-75.,30.,w.y)*smoothstep(12.,20.,vDrum)*uPeteZ;
      c=mix(c,vec3(.86,.90,.97),zap); c*=1.-.38*uUd; float zn=uZap*smoothstep(.66,.40,pan+(n2-.5)*.24+(n3-.5)*.08); c=mix(c,vec3(.74,.80,.90)*(.82+.16*n3+.12*n5),zn*.97); zap=max(zap,zn); gStanca*=1.-zap;
      diffuseColor.rgb=c; }`,
    normala: `{ float a=1.-smoothstep(30.,260.,length(vLume-cameraPosition)); vec3 nl=normalize(vNL); bool ex=abs(nl.x)>abs(nl.z); bool ab=gStanca>.5; vec2 p=ab?(ex?vLume.zy:vLume.xy)*vec2(.42,.62):vLume.xz*1.1; float e=.18; float h0=fb(p); vec2 g=vec2(fb(p+vec2(e,0.))-h0,fb(p+vec2(0.,e))-h0)/e;
      normal=normalize(normal-(viewMatrix*vec4(ab?(ex?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.)):vec3(g.x,0.,g.y),0.)).xyz*mix(.32,mix(1.15,.62,uCalcar),gStanca)*(.25+.75*a)); }`,
    dupa: `{ vec3 vd=normalize(cameraPosition-vLume); float s=pow(max(dot(-vd,uSoare),0.),3.)*(1.-gStanca)*(1.-uZap); outgoingLight+=diffuseColor.rgb*uCSoare*s*.75*(.4+.6*getShadowMask2()); }`,
  });
  // masca de umbră nu e disponibilă ușor în lambert: translucența ierbii folosește lumina directă deja calculată
  { const vechi = matTeren.onBeforeCompile; matTeren.onBeforeCompile = (s) => { vechi(s); s.fragmentShader = s.fragmentShader.replace("getShadowMask2()", "clamp(dot(reflectedLight.directDiffuse,vec3(1.4)),0.,1.)"); }; }
  {
    const xs = [], zs = [], pX = mobil ? 4 : 3, pZ = mobil ? 4.4 : 3.3;
    for (let x = -141; x <= 141; x += pX) xs.push(x);
    for (let d = pX, x = xs[xs.length - 1]; x < 1500; d *= 1.17) { x += d; xs.push(x); xs.unshift(-x); }
    for (let z = 95; z >= R.zMin; z -= pZ) zs.push(z);
    for (let d = pZ, z = zs[0]; z < 1100; d *= 1.17) { z += d; zs.unshift(z); }
    for (let d = pZ, z = zs[zs.length - 1]; z > R.zMin - 900; d *= 1.16) { z -= d; zs.push(z); }
    const nx = xs.length, nz = zs.length, Y = new Float32Array(nx * nz), D = new Float32Array(nx * nz), N = new Float32Array(nx * nz * 3);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * nx + i, d = R.dist(xs[i], zs[j]); D[a] = d; Y[a] = H(xs[i], zs[j]) - 0.34 * (1 - treapta(4.5, 8, d)); }
    const v = new V3();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * nx + i, i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(nz - 1, j + 1);
      v.set(-(Y[j * nx + i1] - Y[j * nx + i0]) / (xs[i1] - xs[i0]), 1, -(Y[j1 * nx + i] - Y[j0 * nx + i]) / (zs[j1] - zs[j0])).normalize(); N.set([v.x, v.y, v.z], a * 3);
    }
    const B = 40;
    for (let j0 = 0; j0 < nz - 1; j0 += B) {
      const j1 = Math.min(nz - 1, j0 + B), r = j1 - j0 + 1, p = new Float32Array(nx * r * 3), dr = new Float32Array(nx * r), ix = [];
      for (let j = 0; j < r; j++) for (let i = 0; i < nx; i++) { const a = (j + j0) * nx + i, b = j * nx + i; p.set([xs[i], Y[a], zs[j + j0]], b * 3); dr[b] = D[a]; if (j < r - 1 && i < nx - 1) { const q = b + nx; if ((i + j) & 1) ix.push(b, q, b + 1, b + 1, q, q + 1); else ix.push(b, q, q + 1, b, q + 1, b + 1); } }
      // rândurile merg spre −z: ordinea triunghiurilor e inversată ca fețele să privească în sus
      for (let q = 0; q < ix.length; q += 3) { const t = ix[q + 1]; ix[q + 1] = ix[q + 2]; ix[q + 2] = t; }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N.slice(j0 * nx * 3, (j1 + 1) * nx * 3), 3)); g.setAttribute("drum", new THREE.BufferAttribute(dr, 1)); g.setIndex(ix);
      const m = new THREE.Mesh(g, matTeren); m.receiveShadow = true; scene.add(m);
    }
  }

  /* ─── Creste îndepărtate, ieșind din marea de nori ─── */
  {
    const matM = mat(new THREE.MeshLambertMaterial({ color: 0x8f8a99 }), { frag: "{ float n=fb(vLume.xz*.006+vLume.y*.004); diffuseColor.rgb=mix(vec3(.20,.21,.26),vec3(.36,.34,.36),n); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.88,.96),smoothstep(.45,.62,n+uZap*.5+(vLume.y-uNori-300.)*.0011)); }" });
    for (const [dz, ad, inalt, lat, s] of [[1700, 900, 330, 5200, 1], [3000, 1100, 560, 8200, 2], [4700, 1300, 860, 12000, 3]]) {
      const g = new THREE.PlaneGeometry(lat, ad, 200, 22); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = 1 - Math.pow(Math.abs(z) / (ad / 2), 1.5), gol = s === 1 ? 0.25 + 0.75 * treapta(150, 1300, Math.abs(x - 500)) : 0.62 + 0.38 * treapta(0, 2200, Math.abs(x - 900)); p.setY(i, -80 + e * gol * inalt * (0.35 + 1.0 * creste(x * 0.0016 + s * 13, z * 0.0021 + s * 7, 5))); }
      g.computeVertexNormals(); const m = new THREE.Mesh(g, matM); m.position.set(0, R.yNori - 20, R.zMin - dz); scene.add(m);
    }
  }

  /* ─── Marea de nori ─── */
  if (!tema.ceata) for (let s = 0; s < 4; s++) {   // în ceață deasă marea de nori nu se mai vede
    const g = new THREE.PlaneGeometry(15000, 11000, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uS: { value: s } },
      vertexShader: "varying vec3 vLume; void main(){ vec4 w=modelMatrix*vec4(position,1.); vLume=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `varying vec3 vLume; uniform float uS,uNori,uDens; uniform vec3 uCNori,uCNoriU; ${GLSL_ZGOMOT} ${GLSL_CER}
        void main(){ vec2 p=vLume.xz*.0021+vec2(uTimp*.0045,uTimp*.002); float n=fb(p)+.35*fb(p*4.3+3.)-.17; vec2 q=p+uSoare.xz*.10; float n2=fb(q)+.35*fb(q*4.3+3.)-.17;
          float prag=.20+uS*.105; float a=smoothstep(prag,prag+.17,n); if(a<.01) discard;
          float lum=clamp(.52+(n-n2)*3.4+(uS-1.)*.13,0.,1.); vec3 c=mix(uCNoriU,uCNori*1.12,lum);
          vec3 v=normalize(vLume-cameraPosition); float s=max(dot(v,uSoare),0.); c+=uCSoare*pow(s,6.)*(.25+.55*(1.-a))*lum;
          float d=length(vLume-cameraPosition); c=mix(c,cer(vec3(v.x,.02,v.z)),1.-exp(-pow(d*.00024,1.6)));
          a*=smoothstep(8.,170.,d); gl_FragColor=vec4(c,a*.96);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    m.position.set(0, R.yNori + s * 7, R.zMin - 3600); m.renderOrder = 2 + s; scene.add(m);
  }

  /* ─── Drumul ─── */
  function panglica(d0, d1, y, s0 = 0, s1 = T.lungime) {
    const p = [], uv = [], ix = [], q = {}, n = Math.floor((s1 - s0) / 1.6), W = 4;
    for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n; for (let j = 0; j <= W; j++) { const d = lerp(d0, d1, j / W); T.lume(s, d, q); p.push(q.x, q.y + y - 0.012 * d * d * 0.25, q.z); uv.push(d, s); if (i < n && j < W) { const a = i * (W + 1) + j; ix.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("cale", new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const drum = new THREE.Mesh(panglica(-SEMI_DRUM, SEMI_DRUM, 0.1), mat(new THREE.MeshPhongMaterial({ shininess: 22, specular: 0x2a241e }), {
    capV: "attribute vec2 cale; varying vec2 vCale;", vert: "vCale=cale;", capF: "varying vec2 vCale;",
    frag: `{ vec2 c=vCale; float n=fb(c*vec2(.9,.22)), f=zg(c*vec2(9.,9.)), g=zg(vLume.xz*17.); vec3 a=mix(vec3(.085,.085,.095),vec3(.165,.155,.15),n); a*=.8+.28*f+.22*g;
      float urma=exp(-pow((abs(abs(c.x)-2.2)-.75)*2.6,2.)); a*=1.-.20*urma;
      float pet=step(.80,zg(floor(vec2(c.x*.36+2.,c.y*.10))+.5))*step(.4,n); a=mix(a,vec3(.062,.062,.07)*(.85+.3*g),pet*.75);
      float cr=smoothstep(.030,.0,abs(fb(c*vec2(.55,.30)+4.)-.5))*smoothstep(.45,.6,zg(c*vec2(.2,.05))); a*=1.-.26*cr;
      float uz=smoothstep(.25,.6,fb(c*vec2(2.2,1.1)+8.)+.12); float mg=smoothstep(.075,.045,abs(abs(c.x)-4.12)); float ax=smoothstep(.07,.045,abs(c.x))*step(fract(c.y/9.),.5);
      a=mix(a,vec3(.72,.70,.64),max(mg,ax)*uz*.9); a=mix(a,vec3(.40,.35,.28),smoothstep(4.2,4.6,abs(c.x)+(n-.5)*.5)*.7); a*=1.-.5*uUd;
      if(uZap>.5){ float ur=exp(-pow((abs(abs(c.x)-2.2)-.75)*1.9,2.)); float t2=fb(c*vec2(1.3,.12)+3.); vec3 za=vec3(.60,.66,.75)*(.86+.2*f+.12*g); a=mix(a,za,clamp(1.05-ur*(.35+.75*t2)+smoothstep(3.6,4.4,abs(c.x)),0.,1.)*.93); }
      diffuseColor.rgb=a; }`,
    dupa: `{ vec3 vd=normalize(vLume-cameraPosition); float fr=pow(1.-max(dot(-vd,vec3(0.,1.,0.)),0.),5.); float s=pow(max(dot(normalize(vd*vec3(1.,-1.,1.)),uSoare),0.),18.); outgoingLight+=uCSoare*s*fr*.55*(1.-uZap)*clamp(dot(reflectedLight.directDiffuse,vec3(5.)),0.,1.);
      if(uUd>.0){ float ba=smoothstep(.42,.62,fb(vCale*vec2(.5,.16)+11.)); vec2 o=vec2(zg(vLume.xz*7.+uTimp*5.)-.5,zg(vLume.xz*7.+40.-uTimp*4.)-.5)*.10; vec3 rf=normalize(vec3(vd.x+o.x,abs(vd.y),vd.z+o.y)); float fr2=.03+.97*pow(1.-abs(vd.y),4.); outgoingLight=mix(outgoingLight,cer(rf),uUd*fr2*(.35+.6*ba)); } }` }));
  drum.receiveShadow = true; scene.add(drum);

  /* ─── Instanțe pe bucăți de vale (se ascund când nu se văd) ─── */
  const tmpO = new THREE.Object3D(), tmpC = new THREE.Color();
  function instante(geo, material, lista, { umbra = false, primeste = false, felie = 130 } = {}) {
    const g = new Map(); for (const o of lista) { const k = Math.floor(o.z / felie) * 100 + Math.floor(o.x / 160); if (!g.has(k)) g.set(k, []); g.get(k).push(o); }
    for (const l of g.values()) {
      const m = new THREE.InstancedMesh(geo, material, l.length);
      l.forEach((o, i) => { tmpO.position.set(o.x, o.y, o.z); tmpO.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.ord || "XYZ"); tmpO.scale.set(o.s, o.sy || o.s, o.s); tmpO.updateMatrix(); m.setMatrixAt(i, tmpO.matrix); if (o.c !== undefined) m.setColorAt(i, tmpC.set(o.c)); });
      m.castShadow = umbra; m.receiveShadow = primeste; m.computeBoundingSphere(); scene.add(m);
    }
  }
  const panta = (x, z) => Math.hypot(H(x + 1.5, z) - H(x - 1.5, z), H(x, z + 1.5) - H(x, z - 1.5)) / 3;

  // parapet: stâlpișori de piatră pe marginea dinspre vale
  {
    const l = [], q = {};
    const g = topeste([[new THREE.BoxGeometry(0.42, 0.62, 1.9), "#cfc3ac", M(0, 0.28, 0), "#fff4dc"], [new THREE.BoxGeometry(0.5, iarna ? 0.2 : 0.1, 2.0), iarna ? "#ffffff" : "#f3ead8", M(0, iarna ? 0.68 : 0.63, 0)]]);
    for (let s = 4; s < T.finis + 40; s += 3.1) {
      T.punct(s, q); const kk = q.k; let p = -Math.sign(Math.sin(q.h)) || 1; if (Math.abs(kk) > 0.02) p = -Math.sign(kk);
      T.lume(s, p * 5.05, q); l.push({ x: q.x, y: q.y - 0.02, z: q.z, ry: -q.h, rx: 0, s: 1, c: rnd() < 0.12 ? "#d9cfc0" : "#ffffff", rz: (rnd() - 0.5) * 0.05 });
    }
    instante(g, lambert(), l, { umbra: true, primeste: true });
    // borne kilometrice, cu vârful roșu ca pe drumurile naționale
    const b = topeste([[cub, "#f4efe4", M(0, 0.4, 0, 0, 0, 0, 0.5, 0.8, 0.26)], [new THREE.CylinderGeometry(0.25, 0.25, 0.26, 14, 1, false, 0, Math.PI), "#c9302c", M(0, 0.8, 0, -Math.PI / 2, 0, 0).multiply(M(0, 0, 0, 0, -Math.PI / 2, 0))]]), lb = [];
    for (let s = 60; s < T.finis; s += 250) { T.punct(s, q); const p = Math.sign(Math.sin(q.h)) || 1; T.lume(s, p * 6.1, q); lb.push({ x: q.x, y: H(q.x, q.z) - 0.05, z: q.z, ry: -q.h, s: 1.15 }); }
    instante(b, lambert(), lb, { umbra: true });
  }

  // pădurea: brazi, fagi de toamnă sau jnepeni, după munte
  {
    const lumina = `{ vec3 vd=normalize(cameraPosition-vLume); outgoingLight+=diffuseColor.rgb*uCSoare*pow(max(dot(-vd,uSoare),0.),4.)*1.1; }`, leg = "transformed.x+=sin(uTimp*1.3+instanceMatrix[3].x*.3)*.012*position.y*position.y*.4;";
    const l = [[], []], fagi = [], jn = [], plin = tema.padure ?? 1, N = (mobil ? 26000 : 42000) * Math.max(1, Math.min(1.6, plin)), maxim = (mobil ? 2600 : 5200) * Math.min(1.5, plin), toamna = tema.copac === "toamna";
    for (let i = 0, c = 0; i < N && c < maxim; i++) {
      const x = (rnd() * 2 - 1) * 330, z = lerp(60, R.zMin - 160, rnd()), d = R.dist(x, z); if (d < (toamna ? 7.5 : 9)) continue;
      const y = H(x, z), jos = treapta(T.Y[0] - 40, R.yFinal + 30, y), des = fbm(x * 0.012, z * 0.012 + 5, 3);
      if (rnd() > treapta(0.30 - 0.62 * jos, 0.62 - 0.55 * jos, des + 0.1) * (0.12 + jos) * plin + (toamna ? 0.18 : 0)) continue; if (panta(x, z) > 1.0) continue;
      const s = (0.75 + rnd() * 0.95) * lerp(0.7, 1.25, jos), o = { x, y: y - 0.2, z, s, sy: s * (0.95 + rnd() * 0.45), ry: rnd() * 6.3 };
      if (toamna && rnd() < 0.7) { o.s = s * 1.05; o.sy = s * (1.05 + rnd() * 0.4); o.c = ["#f0932a", "#d9561f", "#f2c03a", "#b8431c", "#a9a532", "#e8a63a"][Math.floor(rnd() * 6)]; fagi.push(o); } else { o.c = ["#ffffff", "#d8e6c8", "#c6d8d6", "#fff2cf"][Math.floor(rnd() * 4)]; l[c & 1].push(o); } c++;
    }
    const cul = iarna ? ["#eaf0f8", "#3c5a4c"] : [], m = lambert({ side: THREE.DoubleSide }, { vert: leg, dupa: lumina });
    instante(brad(mobil ? 6 : 8, 1, ...cul), m, l[0], { umbra: true }); instante(brad(mobil ? 7 : 10, 2, ...cul), m, l[1], { umbra: true });
    if (fagi.length) { const mf = lambert({}, { vert: leg, dupa: lumina, frag: "{ float n=zg(vLume.xz*3.1+vLume.y*2.3), n2=zg(vLume.xz*8.3-vLume.y*7.1); diffuseColor.rgb*=.50+.55*n+.42*n2; }" }); instante(foios(3, mobil ? 3 : 4, mobil ? 1 : 2), mf, fagi.filter((_, i) => i & 1), { umbra: true }); instante(foios(8, mobil ? 2 : 3), mf, fagi.filter((_, i) => !(i & 1)), { umbra: true }); }
    if (tema.copac === "jneapan") { for (let i = 0; i < (mobil ? 5000 : 11000); i++) { const x = (rnd() * 2 - 1) * 240, z = lerp(60, R.zMin - 60, rnd()); if (R.dist(x, z) < 8.5 || fbm(x * 0.022, z * 0.022 + 9, 3) < 0.06 || panta(x, z) > 0.9) continue; const s = 0.6 + rnd() * 0.9; jn.push({ x, y: H(x, z) - 0.15, z, s, ry: rnd() * 6.3, c: ["#ffffff", "#e4f0d0", "#cfe0c8"][Math.floor(rnd() * 3)] }); } instante(jneapan(), lambert({}, { dupa: lumina, frag: "{ float n=zg(vLume.xz*4.1+vLume.y*3.3), n2=zg(vLume.xz*11.-vLume.y*9.); diffuseColor.rgb*=.45+.55*n+.5*n2; }" }), jn, { umbra: !mobil, primeste: true }); }
    if (tema.capite) { const c = []; for (let i = 0; i < 1500 && c.length < 90; i++) { const x = (rnd() * 2 - 1) * 170, z = lerp(20, R.zMin, rnd()), d = R.dist(x, z); if (d < 9.5 || panta(x, z) > 0.42) continue; c.push({ x, y: H(x, z) - 0.15, z, s: 0.8 + rnd() * 0.5, ry: rnd() * 6 }); } instante(capita(), lambert(), c, { umbra: true, primeste: true }); }
  }

  // iarbă, bujori de munte și pietre, lângă drum
  {
    const fir = (n, h, lat, jos, sus) => { const p = [], no = [], c = [], a = C(jos), b = C(sus), r = mulberry32(n * 7 + 1); for (let i = 0; i < n; i++) { const u = r() * 6.28, rr = Math.sqrt(r()) * 0.6, x = Math.cos(u) * rr, z = Math.sin(u) * rr, w = r() * 3.14, hh = h * (0.6 + r() * 0.6), ax = Math.cos(w) * lat, az = Math.sin(w) * lat, bx = (r() - 0.5) * 0.36, bz = (r() - 0.5) * 0.36; p.push(x - ax, 0, z - az, x + ax, 0, z + az, x + bx, hh, z + bz); for (let q = 0; q < 3; q++) no.push(0, 1, 0); c.push(a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(no), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(c), 3)); return g; };
    const vant = `{ float a=position.y*position.y; vec2 o=vec2(instanceMatrix[3].x,instanceMatrix[3].z); transformed.x+=a*(sin(uTimp*2.1+o.x*.35+o.y*.2)*.32+sin(uTimp*5.3+o.y)*.08); }`;
    const matI = lambert({ side: THREE.DoubleSide }, { vert: vant, normala: "normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);", dupa: `{ vec3 vd=normalize(cameraPosition-vLume); outgoingLight+=diffuseColor.rgb*uCSoare*pow(max(dot(-vd,uSoare),0.),2.5)*1.3*clamp(dot(reflectedLight.directDiffuse,vec3(1.6)),0.,1.); }` });
    const iarba = [], flori = [], tufe = [], pietre = [], q = {}, nI = (mobil ? 15000 : 46000) * (iarna ? 0.14 : tema.iarba === "toamna" ? 0.6 : 1), cuFlori = !iarna && tema.iarba !== "toamna";
    for (let i = 0; i < nI; i++) {
      const s = rnd() * T.lungime, p = rnd() < 0.5 ? -1 : 1, d = 5.5 + Math.pow(rnd(), 2.1) * 20; T.lume(s, p * d, q);
      const dd = R.dist(q.x, q.z); if (dd < 5.6) continue; const pn = panta(q.x, q.z); if (pn > 0.8) continue;
      const o = { x: q.x, y: H(q.x, q.z) - 0.06, z: q.z, ry: rnd() * 6.3, s: 0.65 + rnd() * 0.75 }, z = fbm(q.x * 0.05, q.z * 0.05, 3);
      if (cuFlori && z > 0.13 && rnd() < 0.13 && dd > 7) { o.s *= 0.95; o.c = rnd() < 0.7 ? "#ff5f9e" : "#ff8fbf"; tufe.push(o); }
      else if (rnd() < 0.07 && cuFlori) { o.c = ["#ffffff", "#ffd84a", "#8f7dff", "#ffd84a"][Math.floor(rnd() * 4)]; flori.push(o); }
      else if (rnd() < 0.02) { o.s = 0.15 + Math.pow(rnd(), 3) * 1.5; if (dd < 7 + o.s) continue; o.rx = rnd() * 3; pietre.push(o); }
      else { o.c = ["#ffffff", "#fff0b0", "#d8f0b0", "#ffe08a"][Math.floor(rnd() * 4)]; iarba.push(o); }
    }
    for (let i = 0; i < 900; i++) { const x = (rnd() * 2 - 1) * 280, z = lerp(150, R.zMin, rnd()); if (R.dist(x, z) < 14 || panta(x, z) > 0.75) continue; const s = 0.6 + Math.pow(rnd(), 4) * 3.4; pietre.push({ x, y: H(x, z) - s * 0.25, z, s, sy: s * (0.6 + rnd() * 0.5), ry: rnd() * 6, rx: rnd() * 0.5 }); }
    instante(fir(mobil ? 9 : 12, tema.iarba === "fanete" ? 0.62 : 0.5, 0.034, ...({ toamna: ["#6b5a22", "#d8a54a"], alpin: ["#6f7430", "#d9c873"], fanete: ["#4f7a22", "#c3cf58"] }[tema.iarba] || (iarna ? ["#8a7a55", "#d9caa0"] : ["#5d7426", "#cfc65c"]))), matI, iarba, { primeste: true, felie: 90 });
    const fl = topeste([[fir(5, 0.45, 0.03, "#4c6a20", "#8fa83c"), "#7f9a38"], ...[[0, .5, .1], [.22, .42, -.1], [-.2, .46, -.05], [.05, .38, -.25]].map(([x, y, z]) => [new THREE.SphereGeometry(0.06, 4, 2), "#ffffff", M(x, y, z)])]);
    for (const [cul, k] of [["#ffffff", 0], ["#ffd84a", 1], ["#8f7dff", 2]]) { const g = fl.clone(), a = g.attributes.color, c = C(cul); for (let i = 0; i < a.count; i++) if (a.getX(i) > 0.99) a.setXYZ(i, c.r, c.g, c.b); const l = flori.filter((_, i) => i % 3 === k); for (const o of l) o.c = "#ffffff"; instante(g, matI, l, { felie: 90 }); }
    const pt = [[bolov(1, 0.25, 3), "#28421d", M(0, 0.22, 0, 0, 0, 0, 0.62, 0.42, 0.62), "#5c7d2e"]], r2 = mulberry32(8);
    for (let i = 0; i < 17; i++) { const a = r2() * 6.28, e = r2() * 1.25, c = Math.cos(e); pt.push([new THREE.SphereGeometry(0.095 + r2() * 0.05, 5, 3), "#ffffff", M(Math.cos(a) * c * 0.64, 0.24 + Math.sin(e) * 0.44, Math.sin(a) * c * 0.64)]); }
    const tf = topeste(pt); // frunzele rămân verzi și când instanța e roz: culoarea instanței se aplică doar pe alb
    const matT = lambert({}, { frag: "{ vec3 v=vColor.rgb; }", dupa: `{ vec3 vd=normalize(cameraPosition-vLume); outgoingLight+=diffuseColor.rgb*uCSoare*pow(max(dot(-vd,uSoare),0.),3.)*.8; }` });
    const n = tf.attributes.position.count, cc = tf.attributes.color; for (let i = 0; i < n; i++) if (cc.getX(i) > 0.99) cc.setXYZ(i, 1, 0.16, 0.42); for (const o of tufe) o.c = rnd() < 0.5 ? "#ffffff" : "#ffe6f0";
    instante(tf, matT, tufe, { umbra: !mobil, primeste: true, felie: 90 });
    instante(bolov(mobil ? 1 : 2, 0.42, 9), lambert({ vertexColors: false, color: 0xa59c92 }, { frag: "{ float n=fb(vLume.xz*1.6+vLume.y*2.); diffuseColor.rgb*=.5+.8*n; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.23,.06),smoothstep(.5,.62,fb(vLume.xz*.9+4.))*.7); }" }), pietre, { umbra: true, primeste: true });
  }

  /* ─── Lacul, cabana, tunelul, stâna, cascada ─── */
  const L = R.LAC, matGeam = mat(new THREE.MeshLambertMaterial({ color: 0x33404c, emissive: 0xffa640, emissiveIntensity: 0 }));
  if (L) {
    const lac = new THREE.Mesh(new THREE.PlaneGeometry(130, 120, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true,
      vertexShader: "varying vec3 vLume; void main(){ vec4 w=modelMatrix*vec4(position,1.); vLume=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `varying vec3 vLume; uniform float uNori,uDens,uZap; ${GLSL_ZGOMOT} ${GLSL_CER}
        void main(){ vec3 v=normalize(vLume-cameraPosition); vec2 p=vLume.xz; vec2 g=(vec2(zg(p*.9+uTimp*.5)-.5,zg(p*.9+31.-uTimp*.4)-.5)*.10+vec2(zg(p*3.1-uTimp)-.5,zg(p*3.1+uTimp)-.5)*.05)*(1.-uZap*.9); vec3 n=normalize(vec3(g.x,1.,g.y)); vec3 r=reflect(v,n); r.y=abs(r.y);
          float f=.06+.94*pow(1.-max(dot(-v,n),0.),4.); vec3 c=mix(mix(vec3(.012,.085,.10),vec3(.30,.40,.50)*uZenit*3.+vec3(.05,.07,.1),uZap),cer(r),f*(1.-uZap*.4)); c+=uCSoare*pow(max(dot(r,uSoare),0.),260.)*6.; c=bruma(c,vLume); gl_FragColor=vec4(c,.97);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    lac.position.set(L.x, L.y, L.z); scene.add(lac);
  }
  const pune = (g, x, z, ry, s = 1, dy = 0, m) => { const o = new THREE.Mesh(g, m || lambert()); o.position.set(x, H(x, z) + dy, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const cab = (x, z, ry, w, h, l, et, s = 1) => { const c = cabana(w, h, l, et, iarna); pune(c.g, x, z, ry, s); pune(c.f, x, z, ry, s, 0, matGeam); };
  if (L) cab(24, 30, -0.5, 9, 5, 13, 2);
  /** Caută un loc cât mai neted, între distanțele date față de drum. */
  const loc_ = (dMin, dMax, z0, z1, lat = 105) => { let best = null; for (let i = 0; i < 700; i++) { const x = (rnd() * 2 - 1) * lat, z = lerp(z0, z1, rnd()), d = R.dist(x, z); if (d < dMin || d > dMax) continue; const p = panta(x, z); if (!best || p < best.p) best = { x, z, p }; } return best; };
  // portalul tunelului, din care tocmai ai ieșit
  {
    const s = new THREE.Shape(); s.moveTo(-9, 0); s.lineTo(-9, 8.5); s.lineTo(9, 8.5); s.lineTo(9, 0); s.lineTo(5.2, 0); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; s.lineTo(Math.cos(a) * 5.2, 2.3 + Math.sin(a) * 4.2); } s.lineTo(-5.2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false }); const pt = topeste([[g, "#8c8378", M(0, 0, 0), "#b5aa9a"], [cub, iarna ? "#ffffff" : "#d8cdbb", M(0, 8.7, 4.4, 0, 0, 0, 19, 0.6, 10)], [cub, "#050507", M(0, 3, 6.5, 0, 0, 0, 10.6, 7, 0.4)]]);
    const m = new THREE.Mesh(pt, lambert()); m.position.set(0, -0.2, 7); m.castShadow = m.receiveShadow = true; scene.add(m);
    const gr = new THREE.Mesh(bolov(3, 0.3, 21), lambert({ vertexColors: false, color: 0x7f8a58 }, { capF: "uniform vec3 uI1;", frag: "diffuseColor.rgb=mix(mix(uI1*1.3,vec3(.78,.84,.92),uZap),vec3(.33,.31,.29),smoothstep(.42,.62,fb(vLume.xz*.3+vLume.y*.4)));" })); gr.scale.set(24, 13, 14); gr.position.set(0, 4, 23); gr.castShadow = true; scene.add(gr);
  }
  // finiș: poartă de lemn sculptat, apoi cabana cu ferestrele aprinse deasupra norilor
  {
    const q = T.lume(T.finis, 0, {}), lemn = "#7a4a24", P = [], tor = (h) => { for (let i = 0; i < 16; i++) P.push([cub, i % 2 ? "#a4703c" : "#5d3618", M(0, h + i * 0.28, 0.0, 0, i * 0.42, 0, 0.62, 0.27, 0.62)]); };
    for (const x of [-5.9, 5.9]) { const n0 = P.length; tor(0.2); for (let i = n0; i < P.length; i++) P[i][2].premultiply(M(x, 0, 0)); P.push([cub, lemn, M(x, 2.6, 0, 0, 0, 0, 0.5, 5.4, 0.5)], [cil(0.5, 0.5, 0.1, 20), "#a4703c", M(x, 3.2, 0.36, Math.PI / 2, 0, 0)], [cil(0.3, 0.3, 0.12, 12), "#e6b35a", M(x, 3.2, 0.4, Math.PI / 2, 0, 0)]); }
    P.push([cub, lemn, M(0, 5.2, 0, 0, 0, 0, 13.2, 0.55, 0.6), "#a4703c"], [cub, "#8f5a2e", M(0, 6.0, 0, 0, 0, 0, 13.6, 0.4, 0.7)]); for (let i = 0; i < 26; i++) P.push([cub, i % 2 ? "#e6b35a" : "#b2352c", M(-6.1 + i * 0.49, 5.6, 0.1, 0, 0, Math.PI / 4, 0.24, 0.24, 0.62)]);
    P.push([acoperis(3.4, 1.7, 14.6), "#5a3a22", M(0, 6.2, 0, 0, Math.PI / 2, 0), "#8a6038"]);
    const m = new THREE.Mesh(topeste(P), lambert()); m.position.set(q.x, q.y, q.z); m.rotation.y = -q.h; m.castShadow = m.receiveShadow = true; scene.add(m);
    const e = T.lume(T.finis + 66, 17, {}); cab(e.x, e.z, -0.75, 10, 5.4, 14, 2, 1.1);
    const e2 = T.lume(T.finis + 48, -19, {}); cab(e2.x, e2.z, 0.6, 7, 2.8, 9, 1);
  }
  // reperul muntelui: stână, biserică de lemn, Babele, cruce luminată
  const fumuri = [], matAprins = mat(new THREE.MeshLambertMaterial({ color: 0xd8d2c4, emissive: 0xffe2a8, emissiveIntensity: 0 }));
  { const e = T.lume(T.finis + 66, 17, {}); fumuri.push(new V3(e.x, H(e.x, e.z) + 12, e.z)); }
  if (["aur", "zi"].includes(tema.cer)) {
    const b = loc_(17, 40, -190, R.zMin * 0.62);
    if (b) { const c = cabana(6, 2.4, 8, 1); pune(c.g, b.x, b.z, 0.9, 0.85); pune(c.f, b.x, b.z, 0.9, 0.85, 0, matGeam); fumuri.push(new V3(b.x + 1, H(b.x, b.z) + 7, b.z)); const l = []; for (let i = 0; i < 26; i++) { const x = b.x + (rnd() - 0.5) * 34, z = b.z + (rnd() - 0.5) * 30 - 9; if (R.dist(x, z) < 8) continue; l.push({ x, y: H(x, z), z, ry: rnd() * 6.3, s: 0.95 }); } instante(oaie(), lambert(), l, { umbra: true }); }
  }
  if (tema.capite || tema.copac === "toamna") { const b = loc_(14, 34, -90, R.zMin * 0.45, 70); if (b) { pune(biserica(), b.x, b.z, 0.5, 0.9, -0.3); const c = loc_(15, 36, R.zMin * 0.4, R.zMin * 0.75, 80); if (c) { cab(c.x, c.z, 0.7, 7, 2.8, 9, 1, 0.9); fumuri.push(new V3(c.x + 1, H(c.x, c.z) + 7, c.z)); } } }
  if (iarna) {
    for (const [a, b2, s] of [[-60, -150, 1], [R.zMin * 0.35, R.zMin * 0.6, 0.85]]) { const b = loc_(11, 26, a, b2, 80); if (b) pune(babe(), b.x, b.z, 0.4, s, -0.6, lambert({}, { frag: "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.95),smoothstep(.35,.75,normalize(vNormal).y+.15)*uZap);" })); }
    let v = null; for (let i = 0; i < 300; i++) { const x = (rnd() < 0.5 ? -1 : 1) * (150 + rnd() * 90), z = lerp(R.zMin * 0.55, R.zMin * 0.9, rnd()), y = H(x, z); if (!v || y > v.y) v = { x, y, z }; }
    const o = pune(topeste([[cub, "#fff", M(0, 13, 0, 0, 0, 0, 1.7, 26, 1.7)], [cub, "#fff", M(0, 18.5, 0, 0, 0, 0, 13, 1.7, 1.7)], [cub, "#fff", M(0, 1.4, 0, 0, 0, 0, 7, 3.4, 6)]]), v.x, v.z, v.x > 0 ? -0.5 : 0.5, 1, 0, matAprins); o.castShadow = false;
  }

  /* ─── Copertinele: galerii de beton peste șosea ─── */
  if (T.copertine.length) {
    const l = [], st = [], q = {}, bet = "#8f8a82", bet2 = "#b8b2a6";
    for (const c of T.copertine) for (let s = c.de + 1.5; s < c.pana; s += 3) { const p = T.parapet(s); T.lume(s, 0, q); l.push({ x: q.x, y: q.y, z: q.z, ry: -q.h + (p < 0 ? Math.PI : 0), rx: Math.atan(q.panta) * (p < 0 ? -1 : 1), ord: "YXZ", s: 1 }); }
    // modulul e gândit cu valea în dreapta (+x) și peretele în stânga
    const mod_ = topeste([[cub, bet, M(-0.4, 5.35, 0, 0, 0, 0, 13.6, 0.7, 3.04), bet2], [cub, "#6f8a3f", M(-0.6, 5.78, 0, 0, 0, 0, 12.8, 0.2, 3.04)], [cub, bet, M(-6.75, 2.2, 0, 0, 0, 0, 0.7, 6.6, 3.04), bet2], [cub, bet2, M(5.75, 2.3, 0, 0, 0, 0, 0.62, 5.6, 0.7), bet], [cub, bet, M(-0.4, 4.86, 0, 0, 0, 0, 12.4, 0.42, 0.5)], [cub, "#ffd98a", M(-6.3, 3.4, 0, 0, 0, 0, 0.12, 0.16, 1.1)]]);
    instante(mod_, lambert(), l, { umbra: true, primeste: true, felie: 400 });
  }

  /* ─── Petele de pe asfalt: apă, gheață, frunze, pietriș ─── */
  if (T.pete.length) {
    const p = [], e = [], ix = [], q = {}, NA = 9, NB = 5, TIP = { apa: 0, gheata: 1, frunze: 2, pietris: 3 };
    for (const o of T.pete) { const b0 = p.length / 3; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NB; j++) { const a = (i / NA) * 2.5 - 1.25, b = (j / NB) * 2.5 - 1.25, d = o.d + b * o.w; T.lume(o.s + a * o.l, d, q); p.push(q.x, q.y + 0.112 - 0.003 * d * d, q.z); e.push(a, b, TIP[o.tip], o.seed); if (i < NA && j < NB) { const k = b0 + i * (NB + 1) + j; ix.push(k, k + 1, k + NB + 1, k + 1, k + NB + 2, k + NB + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("pata", new THREE.BufferAttribute(new Float32Array(e), 4)); g.setIndex(ix); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { capV: "attribute vec4 pata; varying vec4 vP;", vert: "vP=pata;", capF: "varying vec4 vP; float gAp;",
      frag: `{ float rr=length(vP.xy)+(fb(vLume.xz*.9+vP.w)-.47)*.55; float a=smoothstep(1.06,.86,rr); gAp=0.; vec3 c; float n=zg(vLume.xz*7.), n2=zg(vLume.xz*19.);
        if(vP.z<.5){ c=vec3(.028,.033,.040); a*=.88; gAp=a; } else if(vP.z<1.5){ c=mix(vec3(.42,.58,.72),vec3(.72,.82,.90),fb(vLume.xz*2.3)); a*=.82; gAp=a*.75; }
        else if(vP.z<2.5){ vec2 ce=floor(vLume.xz*5.5+zg(vLume.xz*3.)*1.5); float h=hsh(ce); c=mix(mix(vec3(.50,.16,.03),vec3(.62,.36,.05),step(.4,h)),vec3(.28,.10,.03),step(.78,h))*(.6+.6*n2); a*=smoothstep(.2,.34,hsh(ce+7.)+(1.-rr)*.55); }
        else { c=mix(vec3(.26,.24,.21),vec3(.60,.56,.50),step(.45,n2))*(.6+.5*n); a*=smoothstep(.30,.42,n2+(1.-rr)*.45); }
        diffuseColor=vec4(c,a); if(a<.02) discard; }`,
      dupa: `{ vec3 vd=normalize(vLume-cameraPosition); vec2 o=vec2(zg(vLume.xz*6.+uTimp*3.)-.5,zg(vLume.xz*6.+9.-uTimp*3.)-.5)*(uUd*.10+.015); vec3 rf=normalize(vec3(vd.x+o.x,abs(vd.y),vd.z+o.y)); float fr=.05+.95*pow(1.-abs(vd.y),3.); outgoingLight=mix(outgoingLight,cer(rf)*.95,gAp*fr); outgoingLight+=uCSoare*pow(max(dot(rf,uSoare),0.),90.)*gAp*1.5; }` }));
    m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }

  /* ─── Urmele de cauciuc: un inel de dreptunghiuri lipite de asfalt ─── */
  const uCul = { value: new V3(0.012, 0.011, 0.014) }, NU = mobil ? 500 : 1200, uPoz = new THREE.BufferAttribute(new Float32Array(NU * 18), 3).setUsage(THREE.DynamicDrawUsage), uA = new THREE.BufferAttribute(new Float32Array(NU * 6), 1).setUsage(THREE.DynamicDrawUsage), ultimaU = [null, null]; let nU = 0, uNou = false;
  {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", uPoz); g.setAttribute("tarie", uA);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide, uniforms: { uCul }, vertexShader: "attribute float tarie; varying float vT; void main(){ vT=tarie; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying float vT; uniform vec3 uCul; void main(){ if(vT<.01) discard; gl_FragColor=vec4(uCul,vT);\n#include <colorspace_fragment>\n}" }));
    m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }
  const qU = {}, qU2 = {};
  function urmaCauciuc(J, tarie) {
    const M_ = J.M, sh = Math.sin(J.h), ch = Math.cos(J.h);
    for (let i = 0; i < 2; i++) {
      const ly = (i ? 1 : -1) * (M_.ecart / 2), lx = -J.b, x = J.x + sh * lx + ch * ly, z = J.z - ch * lx + sh * ly, u = ultimaU[i];
      if (tarie < 0.05) { ultimaU[i] = null; continue; } if (!u) { ultimaU[i] = { x, z, t: 0 }; continue; } const dx = x - u.x, dz = z - u.z, l = Math.hypot(dx, dz); if (l < 0.45) continue; if (l > 4) { ultimaU[i] = null; continue; }
      const nx = (-dz / l) * 0.085, nz = (dx / l) * 0.085, y1 = inaltDrum(u.x, u.z, J.s), y2 = inaltDrum(x, z, J.s), k = (nU++ % NU), v = [u.x - nx, y1, u.z - nz, x - nx, y2, z - nz, u.x + nx, y1, u.z + nz, u.x + nx, y1, u.z + nz, x - nx, y2, z - nz, x + nx, y2, z + nz];
      uPoz.array.set(v, k * 18); uA.array.set([u.t, tarie, u.t, u.t, tarie, tarie], k * 6); ultimaU[i] = { x, z, t: tarie }; uNou = true;
    }
  }
  /** Înălțimea asfaltului sub un punct aflat aproape de s0. */
  function inaltDrum(x, z, s0) { const p = T.punct(s0, qU), ds = (x - p.x) * Math.sin(p.h) - (z - p.z) * Math.cos(p.h), d = (x - p.x) * Math.cos(p.h) + (z - p.z) * Math.sin(p.h); return T.punct(s0 + ds, qU2).y + 0.115 - 0.003 * d * d; }

  /* ─── Vehiculele ─── */
  const luciu = { dupa: `{ vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz), v=normalize(vLume-cameraPosition), r=reflect(v,n); float f=.05+.55*pow(1.-max(dot(-v,n),0.),4.); outgoingLight+=cer(vec3(r.x,abs(r.y),r.z))*f*.6; }` };
  const matCaros = mat(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x8a7a68 }), luciu), matMat = lambert(), matSticla = mat(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff }), { dupa: `{ vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz), v=normalize(vLume-cameraPosition), r=reflect(v,n); outgoingLight+=cer(vec3(r.x,abs(r.y),r.z))*(.16+.6*pow(1.-max(dot(-v,n),0.),3.)); }` });
  const matFar = () => mat(new THREE.MeshLambertMaterial({ color: 0xfff6dc, emissive: 0xffe2a0, emissiveIntensity: 0.25 })), matStop = () => mat(new THREE.MeshLambertMaterial({ color: 0xc01818, emissive: 0xff0a06, emissiveIntensity: 0.35 }));
  const farTrafic = matFar(), stopTrafic = matStop(); stopTrafic.emissiveIntensity = 0.9;
  function masina(G, { mat1 = matCaros, far = farTrafic, stop = stopTrafic } = {}) {
    const g = new THREE.Group(), corpuri = [], adauga = (geo, m, u) => { if (!geo) return null; const o = new THREE.Mesh(geo, m); o.castShadow = !!u; g.add(o); return o; };
    corpuri.push(adauga(G.corp, mat1, true)); if (G.sticla) corpuri.push(adauga(G.sticla, matSticla)); adauga(G.far, far); adauga(G.stop, stop);
    const roti = G.roti.map(([x, z]) => { const p = new THREE.Group(), w = new THREE.Mesh(G.roata, matMat); w.castShadow = true; p.add(w); p.position.set(x, G.r, z); g.add(p); return { p, w, fata: z < 0 && G.roti.length === 4 }; });
    const picioare = (G.picioare || []).map(([x, z]) => { const o = new THREE.Mesh(G.picior, matMat); o.position.set(x, 1.0, z); o.castShadow = true; g.add(o); return o; });
    g.rotation.order = "YXZ"; g.userData = { roti, corpuri, picioare, r: G.r, far, stop }; scene.add(g); return g;
  }
  const farE = matFar(), stopE = matStop(); let GE, eroul;
  function schimbaMasina(tip = "berlina", cul = "#e23a1c", bagaj = "valize") { if (eroul) scene.remove(eroul); GE = vehicul(tip, cul, cul === "#e8dfc8" ? "#b9482f" : "#fbf0d8", bagaj); eroul = masina(GE, { far: farE, stop: stopE }); eroul.add(petic); }
  // umbră moale de contact, ca mașina să stea pe drum și când soarele e jos
  const matPetic = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec2 v; void main(){ float d=length(max(abs(v)-vec2(.35,.55),0.)); gl_FragColor=vec4(0.,0.,.02,.55*smoothstep(.55,.0,d)); }" });
  const petic = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.2).rotateX(-Math.PI / 2), matPetic); petic.position.y = 0.05; schimbaMasina(opt.masina, opt.culoare, opt.bagaj);
  // fantoma celei mai bune curse
  let fantoma = null, lF = null; const mFan = new THREE.MeshBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.26, depthWrite: false });
  function puneFantoma(l) { lF = l; if (l && !fantoma) { fantoma = new THREE.Mesh(vehicul("berlina", "#ffffff", "#ffffff").corp, mFan); fantoma.rotation.order = "YXZ"; fantoma.renderOrder = 8; scene.add(fantoma); } if (fantoma) fantoma.visible = !!l; }

  /* ─── Obiectele de pe drum ─── */
  const obiecte = [];
  {
    const mO = lambert(), mB = lambert({ vertexColors: false, color: tema.stanca ? 0xc2b8a6 : 0x8e857b }, { frag: "diffuseColor.rgb*=.6+.7*fb(vLume.xz*2.+vLume.y*3.);" }), mF = lambert({ emissive: 0xff2f7d, emissiveIntensity: 0.38 }), gB = bolov(2, 0.32, 14), q = {};
    const vop = [["#e8dfc8", "#e8dfc8"], ["#2f6f9f", "#e9eef2"], ["#3f7f4f", "#3f7f4f"], ["#e0a92e", "#f3e9d4"]], fel = ["berlina", "tantar", "duba", "mocan"], prelate = ["#2f6f9f", "#b2352c", "#3f7f4f", "#d08a2a"];
    for (const o of T.obiecte) {
      let m; const f = o.faza | 0;
      if (o.tip === "masina") m = masina(vehicul(fel[o.id % 4], ...vop[f])); else if (o.tip === "camion") m = masina(camion(prelate[f])); else if (o.tip === "caruta") m = masina(caruta(), { mat1: matMat });
      else { m = new THREE.Mesh(...(o.tip === "bujor" ? [bujor(), mF] : o.tip === "oaie" ? [oaie(), mO] : o.tip === "urs" ? [urs(), mO] : o.tip === "semn" ? [semn(o.ce), mO] : [gB, mB])); m.castShadow = true; m.receiveShadow = o.tip !== "bujor"; if (o.tip === "bolovan") m.scale.setScalar(o.raza * 1.08); }
      T.lume(o.s, o.d, q); let y = q.y + 0.1; if (o.tip === "semn") y = H(q.x, q.z) - 0.05; m.position.set(q.x, y, q.z);
      m.rotation.y = -q.h + (o.tip === "urs" ? Math.PI - o.d * 0.25 : o.tip === "oaie" ? -Math.sign(o.pas) * 1.45 + o.faza * 0.1 : o.tip === "bolovan" ? o.faza : 0);
      if (!m.isGroup) scene.add(m); m.visible = false; obiecte.push({ o, m, ry: m.rotation.y });
    }
  }

  /* ─── Vremea: ploaie, zăpadă sau frunze, într-o cutie care merge cu camera ─── */
  const felV = ploua ? 0 : tema.ninge ? 1 : tema.frunze ? 2 : -1; let vremea = null; const uV = { uDep: { value: new V3() }, uRel: { value: new V3(0, -1, 0) }, uTimp: U.uTimp, uFel: { value: felV }, uCat: { value: 1 }, uLum: { value: 1 } }, depV = new V3(), camV = new V3(), camAnt = new V3(), CUTIE = [[36, 18, 36], [34, 18, 34], [52, 20, 52]][felV];
  if (felV >= 0) {
    const n = [mobil ? 700 : 1700, mobil ? 800 : 2200, mobil ? 90 : 220][felV], p = new Float32Array(n * 18), k = new Float32Array(n * 18), r = mulberry32(5);
    for (let i = 0; i < n; i++) { const a = [r(), r(), r()], z = r(); [[-1, 0], [1, 0], [-1, 1], [1, 0], [1, 1], [-1, 1]].forEach(([x, y], j) => { p.set(a, (i * 6 + j) * 3); k.set([x, y, z], (i * 6 + j) * 3); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("colt", new THREE.BufferAttribute(k, 3));
    vremea = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uV,
      vertexShader: `attribute vec3 colt; varying vec3 vC; varying float vA; uniform vec3 uDep,uRel; uniform float uTimp,uFel;
        void main(){ vec3 B=vec3(${CUTIE.map((x) => x.toFixed(1)).join()}); vec3 p=position*B+uDep; if(uFel>.5) p.xz+=vec2(sin(uTimp*1.3+colt.z*40.),cos(uTimp*1.1+colt.z*70.))*(uFel>1.5?1.2:.5); p=mod(p-cameraPosition,B)-.5*B+cameraPosition; float d=length(p-cameraPosition); vA=smoothstep(.8,3.,d)*smoothstep(B.x*.5,B.x*.32,d); vC=colt;
          vec3 v=normalize(p-cameraPosition), dr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), su=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
          if(uFel<.5){ vec3 l=uRel*.030; p+=l*colt.y+normalize(cross(l,v))*.011*colt.x; }
          else if(uFel<1.5){ float m=.035+.04*colt.z; vec3 l=uRel*.012; p+=dr*colt.x*m+su*(colt.y*2.-1.)*m+l*(colt.y-.5); }
          else { float a=uTimp*(1.5+3.*colt.z)+colt.z*50.; p+=(dr*cos(a)+su*sin(a))*colt.x*.10+(su*cos(a)*cos(a*.7)-dr*sin(a)*.6)*(colt.y*2.-1.)*.075; }
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vC; varying float vA; uniform float uFel,uCat,uLum; void main(){ vec4 c; if(uFel<.5) c=vec4(vec3(.74,.80,.86),.30*(1.-abs(vC.x))); else if(uFel<1.5) c=vec4(vec3(1.),.9*smoothstep(1.,.35,length(vec2(vC.x,vC.y*2.-1.)))); else c=vec4(mix(mix(vec3(.72,.22,.03),vec3(.90,.56,.08),step(.35,vC.z)),vec3(.45,.13,.03),step(.8,vC.z)),step(abs(vC.x)+abs(vC.y*2.-1.),1.05));
          gl_FragColor=vec4(c.rgb*uLum,c.a*vA*uCat); if(gl_FragColor.a<.01) discard;
          #include <colorspace_fragment>
        }` }));
    vremea.frustumCulled = false; vremea.renderOrder = 10; scene.add(vremea);
  }

  /* ─── Particule: praf, scântei, petale, fum ─── */
  const NP = mobil ? 260 : 520, part = Array.from({ length: NP }, () => ({ v: 0 })); let urm = 0;
  const pgeo = new THREE.BufferGeometry(), pp = new THREE.BufferAttribute(new Float32Array(NP * 3), 3), pc = new THREE.BufferAttribute(new Float32Array(NP * 4), 4), ps = new THREE.BufferAttribute(new Float32Array(NP), 1);
  for (const a of [pp, pc, ps]) a.setUsage(THREE.DynamicDrawUsage); pgeo.setAttribute("position", pp); pgeo.setAttribute("cul", pc); pgeo.setAttribute("marime", ps);
  const uPix = { value: 1 };
  const puncte = new THREE.Points(pgeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPix }, vertexShader: "attribute vec4 cul; attribute float marime; uniform float uPix; varying vec4 vC; void main(){ vC=cul; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=min(260.,marime*uPix/-m.z); gl_Position=projectionMatrix*m; }", fragmentShader: "varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vC.a*smoothstep(1.,.15,d); if(a<.01) discard; gl_FragColor=vec4(vC.rgb,a);\n#include <colorspace_fragment>\n}" }));
  puncte.frustumCulled = false; puncte.renderOrder = 9; scene.add(puncte);
  function scoate(x, y, z, vx, vy, vz, viata, m0, m1, cul, a, grav = 0) { const p = part[urm = (urm + 1) % NP]; Object.assign(p, { x, y, z, vx, vy, vz, v: viata, t: viata, m0, m1, r: cul.r, g: cul.g, b: cul.b, a, grav }); }
  function miscaParticule(dt) { for (let i = 0; i < NP; i++) { const p = part[i]; if (p.v > 0) { p.v -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = Math.max(0, p.v / p.t); pp.setXYZ(i, p.x, p.y, p.z); pc.setXYZW(i, p.r, p.g, p.b, p.a * f * Math.min(1, (1 - f) * 8)); ps.setX(i, lerp(p.m1, p.m0, f)); } else ps.setX(i, 0); } pp.needsUpdate = pc.needsUpdate = ps.needsUpdate = true; }

  /* ─── Vulturi care se rotesc deasupra văii ─── */
  const pasari = []; { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, -0.5, 0, 0, 0.6, 2.4, 0.1, 0.1, 0, 0, 0.6, 0, 0, -0.5, -2.4, 0.1, 0.1, 0, 0, 0.4, 0.4, 0, 1.2, -0.4, 0, 1.2]), 3)); g.computeVertexNormals(); const m = mat(new THREE.MeshBasicMaterial({ color: 0x1c1714, side: THREE.DoubleSide })); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => "pasare"; for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(g, m); b.scale.setScalar(0.8); b.userData = { r: 30 + i * 11, f: i * 1.7, h: 66 + i * 12 }; scene.add(b); pasari.push(b); } }

  /* ─── Orbirea soarelui (peste imagine, doar când chiar se vede) ─── */
  const orb = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uP: { value: new V3() }, uA: { value: 1 }, uF: { value: 0 }, uCul: U.uCSoare },
    vertexShader: "varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: "varying vec2 v; uniform vec3 uP,uCul; uniform float uA,uF; void main(){ vec2 d=(v-uP.xy)*vec2(uA,1.); float r=length(d); float g=exp(-r*2.1)*.30+exp(-r*9.)*.42; float a=atan(d.y,d.x); g+=exp(-r*4.)*.10*(.5+.5*sin(a*9.+1.))*(.5+.5*sin(a*5.)); vec2 e=(v+uP.xy*.55)*vec2(uA,1.); g+=smoothstep(.16,.13,length(e))*.022; e=(v+uP.xy*.25)*vec2(uA,1.); g+=smoothstep(.07,.05,length(e))*.03; gl_FragColor=vec4(uCul*g*uF,1.); }" }));
  orb.frustumCulled = false; orb.renderOrder = 20; scene.add(orb);

  /* ─── Camera și cadrul ─── */
  const cPoz = new V3(), cTin = new V3(), a1 = {}, a2 = {}, a3 = {}, tmp = new V3(), dirC = new V3(); let camGata = false, orbF = 0, scut = 0, unghiRoti = 0, inclin = 0, tangaj = 0, fov0 = 58;
  const praf = C(iarna ? "#e8eef6" : "#cdb893"), stropi = C("#b9c6d2"), negru = C("#2b2a2e"), frunzaC = [C("#d9761f"), C("#e0b03a"), C("#a8431c")], fumC = C("#e9e4dc"), alb = C("#fff6e0"), roz = C("#ff5f9e"), foc = C("#ffb13c"), gri = C("#b9b4bd");
  function marime(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; fov0 = w / h < 0.8 ? 74 : w / h < 1.2 ? 66 : 56; cam.fov = fov0; cam.updateProjectionMatrix(); uPix.value = (h * dpr) / (2 * Math.tan((fov0 * Math.PI) / 360)); orb.material.uniforms.uA.value = w / h; }

  const rA = () => Math.random() - 0.5;
  function eveniment(e, J) {
    const y = T.punct(J.s, a1).y, f = { x: Math.sin(J.h), z: -Math.cos(J.h) };
    if (e.tip === "bujor") { const p = T.lume(e.o.s, e.o.d, {}); for (let i = 0; i < 9; i++) scoate(p.x, p.y + 1, p.z, rA() * 5 + f.x * J.v * 0.6, 1.5 + Math.random() * 3, rA() * 5 + f.z * J.v * 0.6, 0.7, 0.34, 0.12, roz, 0.95, 6); }
    if (e.tip === "parapet") { const q = T.punct(J.s, a2), x = J.x + Math.cos(q.h) * e.parte, z = J.z + Math.sin(q.h) * e.parte, n = Math.min(26, 5 + e.forta * 4); scut = Math.min(0.9, 0.2 + e.forta * 0.12); for (let i = 0; i < n; i++) scoate(x, y + 0.5, z, f.x * J.v * 0.7 + rA() * 6, 1 + Math.random() * 4, f.z * J.v * 0.7 + rA() * 6, e.mal ? 0.8 : 0.45, e.mal ? 0.5 : 0.16, e.mal ? 1.4 : 0.05, e.mal ? praf : foc, e.mal ? 0.5 : 1, e.mal ? 1 : 12); }
    if (e.tip === "lovitura") { scut = Math.min(1, 0.3 + e.forta * 0.1); const lana = e.o.tip === "oaie"; for (let i = 0; i < 16; i++) scoate(J.x + f.x * 2, y + 0.6, J.z + f.z * 2, rA() * 7, 1 + Math.random() * 3, rA() * 7, 0.8, 0.7, 1.9, lana ? alb : praf, 0.6, 1); if (!lana) for (let i = 0; i < 12; i++) scoate(J.x + f.x * 2, y + 0.6, J.z + f.z * 2, f.x * J.v * 0.6 + rA() * 9, 1 + Math.random() * 5, f.z * J.v * 0.6 + rA() * 9, 0.5, 0.15, 0.05, foc, 1, 12); }
    if (e.tip === "cade") { const p = T.lume(e.o.s, e.o.dela, {}); for (let i = 0; i < 22; i++) scoate(p.x + rA() * 3, p.y + 2 + Math.random() * 8, p.z + rA() * 5, rA() * 3, -1 - Math.random() * 2, rA() * 3, 1.6, 0.9, 3.4, praf, 0.5, 1); }
    if (e.tip === "esec") for (let i = 0; i < 24; i++) scoate(J.x + f.x * 1.5, y + 1, J.z + f.z * 1.5, rA() * 2, 1 + Math.random() * 2, rA() * 2, 2.6, 0.5, 2.6, J.esec === "marfa" ? alb : negru, 0.4, -0.4);
    if (e.tip === "finis") for (let i = 0; i < 90; i++) scoate(J.x + rA() * 12, y + 5 + Math.random() * 2, J.z + rA() * 3, rA() * 7 + f.x * 9, 2 + Math.random() * 5, rA() * 7 + f.z * 9, 2.6, 0.3, 0.22, [roz, foc, alb][i % 3], 1, 4);
  }

  function cadru(J, dt, mod, timp) {
    U.uTimp.value = timp; const drumF = clamp((J.s - 60) / (T.finis - 60), 0, 1); ora(lerp(oreT[0], oreT[1], drumF));
    T.punct(J.s, a1); const panta1 = a1.panta, hD = a1.h, y0 = a1.y - 0.003 * J.d * J.d, X = J.x, Z = J.z, fx = Math.sin(J.h), fz = -Math.cos(J.h), rx = Math.cos(J.h), rz = Math.sin(J.h), cr = Math.cos(J.h - hD);
    // mașina: poziția și direcția vin din fizică, caroseria se înclină după accelerațiile reale
    eroul.position.set(X, y0 + 0.1 + Math.sin(timp * 31) * 0.005 * Math.min(1, J.v / 10) + (J.sup === "margine" ? Math.sin(timp * 53) * 0.022 : 0), Z); eroul.rotation.set(Math.atan(panta1 * cr), -J.h, Math.atan(panta1 * Math.sin(J.h - hD)));
    const am = 1 - Math.exp(-dt * 8), moale = J.M.cg / 0.52; inclin += (clamp(J.ay / 9.81, -1.2, 1.2) * 0.062 * moale - inclin) * am; tangaj += (clamp(J.ax / 9.81, -1.2, 1.2) * 0.05 * moale - tangaj) * am;
    for (const c of eroul.userData.corpuri) { c.rotation.z = inclin; c.rotation.x = tangaj; }
    unghiRoti -= (J.u * dt) / GE.r; eroul.userData.roti.forEach((r, i) => { if (i < 2 || !J.mana) r.w.rotation.x = unghiRoti; if (r.fata) r.p.rotation.y = -J.delta; });
    const seara = U.uAmurg.value; if (iarna) uCul.value.set(0.17, 0.19, 0.24).multiplyScalar(lerp(1, 0.16, seara)); farE.emissiveIntensity = 0.25 + seara * 3.2; stopE.emissiveIntensity = 0.35 + (J.frana > 0.08 || J.mana ? 2.2 : 0) + seara * 0.5; farTrafic.emissiveIntensity = 0.7 + seara * 3; matAprins.emissiveIntensity = seara * 2.4;
    U.uMasina.value.set(X + fx * 1.4, y0 + 0.9, Z + fz * 1.4); U.uFata.value.set(fx, panta1 * cr - 0.03, fz).normalize();
    matGeam.emissiveIntensity = 0.15 + Math.max(seara, treapta(0.5, 0.95, drumF) * 0.6) * 2.6;
    if (dt > 0 && mod !== "poza") {
      const sp = (l, b = J.b) => [X - fx * b + rx * l, y0 + 0.18, Z - fz * b + rz * l], ec = J.M.ecart / 2, al = J.v > 3 ? Math.max(J.alunecare, J.abs && J.frana > 0.5 ? 0.6 : 0) : 0, ud = ploua && !T.copertine.some((c) => J.s > c.de && J.s < c.pana);
      urmaCauciuc(J, iarna ? 0.30 + al * 0.3 : ud ? 0 : al * 0.55);
      if (al > 0.3 && !ud) for (const l of [-ec, ec]) if (Math.random() < dt * 38 * al) scoate(...sp(l), fx * J.v * 0.25 + rA() * 2, 0.7 + Math.random(), fz * J.v * 0.25 + rA() * 2, 0.6 + Math.random() * 0.5, 0.35 + Math.random() * 0.25, 1.4 + Math.random() * 1.2, iarna ? alb : fumC, 0.14 + Math.random() * 0.16, -0.4);
      if ((ud || J.sup === "apa") && J.v > 7) for (const l of [-ec, ec]) if (Math.random() < dt * (J.sup === "apa" ? 70 : 34)) scoate(...sp(l), fx * J.v * 0.3 + rx * Math.sign(l) * 1.5 + rA() * 2, 1 + Math.random() * (J.sup === "apa" ? 3 : 1), fz * J.v * 0.3 + rz * Math.sign(l) * 1.5 + rA() * 2, 0.5, 0.3, 1.2, stropi, 0.24, 5);
      if (iarna && J.v > 7 && Math.random() < dt * 40) scoate(...sp(rA() * 2 * ec), fx * J.v * 0.3 + rA(), 0.7, fz * J.v * 0.3 + rA(), 0.7, 0.3, 1.5, alb, 0.2, 1);
      if (J.sup === "frunze" && Math.random() < dt * 50) scoate(...sp(rA() * 2 * ec), fx * J.v * 0.4 + rA() * 4, 1.5 + Math.random() * 2, fz * J.v * 0.4 + rA() * 4, 1.2, 0.16, 0.13, frunzaC[(Math.random() * 3) | 0], 1, 4);
      if (J.margine && J.v > 4 && Math.random() < dt * 40) scoate(...sp(Math.sign(J.d) * ec), fx * J.v * 0.2, 0.8, fz * J.v * 0.2, 0.8, 0.4, 2, praf, 0.42, 0);
      if (J.tFrane > 380 && Math.random() < dt * (J.tFrane - 340) * 0.12) scoate(...sp((Math.random() < 0.5 ? -1 : 1) * ec, -J.a), fx * J.v * 0.6, 0.8, fz * J.v * 0.6, 0.9, 0.25, 1.3, gri, 0.3, -0.4);
      if (J.stare < 45 && Math.random() < dt * (50 - J.stare) * 0.7) scoate(X + fx * 1.6, y0 + 1, Z + fz * 1.6, fx * J.v * 0.55, 1.4, fz * J.v * 0.55, 1.1, 0.3, 1.6, J.stare < 20 ? negru : gri, 0.34, -0.5);
    }
    if (uNou) { uPoz.needsUpdate = uA.needsUpdate = true; uNou = false; }
    for (const f of fumuri) if (dt > 0 && Math.random() < dt * 4) scoate(f.x, f.y, f.z, 0.6 + Math.random() * 0.5, 1.3 + Math.random() * 0.5, 0.2, 5.5, 0.8, 5, gri, 0.3, -0.05);
    miscaParticule(dt);
    // obiectele: starea lor e în J.mob
    const departe = mod === "poza" ? 700 : 330;
    for (const b of obiecte) {
      const o = b.o, k = J.mob[o.id], m = b.m; m.visible = k.s > J.s - 30 && k.s < J.s + departe && !(o.tip === "bujor" && k.lovit) && !(o.cade !== undefined && !k.activ); if (!m.visible) continue;
      if (o.tip === "bujor") { T.punct(o.s, a2); m.position.y = a2.y + 1.05 + Math.sin(timp * 2.4 + o.s) * 0.1; m.rotation.y = timp * 1.7 + o.s * 0.3; continue; }
      if (o.tip === "semn") continue;
      T.lume(k.s, k.d, a2); const yy = a2.y + 0.1, saltare = k.lovit ? Math.max(0, Math.sin(Math.min(1, k.t / 0.8) * Math.PI)) : 0;
      if (o.tip === "oaie") { const merge = k.activ && k.vd && !k.lovit; m.position.set(a2.x, yy + (merge ? Math.abs(Math.sin(timp * 9 + o.faza)) * 0.09 : 0) + saltare * 1.6, a2.z); m.rotation.y = b.ry + (k.lovit ? k.t * 6 * Math.max(0, 1 - k.t) : 0); m.rotation.z = merge ? Math.sin(timp * 9 + o.faza) * 0.05 : 0; }
      else if (o.tip === "urs") { m.position.set(a2.x, yy + (k.activ ? Math.abs(Math.sin(timp * 7)) * 0.16 : 0) + saltare * 0.5, a2.z); m.rotation.y = b.ry + Math.sin(timp * 0.8) * 0.15; m.rotation.z = Math.sin(timp * 1.6) * 0.03; }
      else if (o.tip === "bolovan") { let h = 0, rot = 0; if (o.cade !== undefined && !k.lovit) { const u = clamp((k.t - o.cade) / 1.1, 0, 1); h = (1 - u) * (1 - u) * 8 + Math.abs(Math.sin(u * 9)) * (1 - u) * 1.4; rot = u * 9; } m.position.set(a2.x, yy + o.raza * 0.55 + h, a2.z); m.rotation.x = rot + (k.lovit ? k.t * 2 * Math.max(0, 1.5 - k.t) : 0); }
      else {
        const u = m.userData, sens = o.sens; m.position.set(a2.x, yy, a2.z); m.rotation.set(Math.atan(a2.panta) * sens, -a2.h - Math.atan2(k.vd, Math.max(3, Math.abs(k.v))) * sens + (sens < 0 ? Math.PI : 0), 0);
        k.rot = (k.rot || 0) - (Math.abs(k.v) * dt) / u.r; for (const w of u.roti) w.w.rotation.x = k.rot; u.picioare.forEach((c, i) => { c.rotation.x = k.v ? Math.sin(timp * 7 + (i % 3 ? Math.PI : 0)) * 0.5 : 0; });
      }
    }
    // fantoma
    if (lF && fantoma) { const f = J.t * 5, i = Math.floor(f), a = lF[i], b = lF[i + 1]; fantoma.visible = mod === "joc" && !!b; if (b) { const t = f - i, s = lerp(a[0], b[0], t), d = lerp(a[1], b[1], t); T.lume(s, d, a2); fantoma.position.set(a2.x, a2.y + 0.1, a2.z); fantoma.rotation.set(Math.atan(a2.panta), -a2.h - lerp(a[2], b[2], t), 0); mFan.opacity = 0.28 * treapta(3, 9, Math.hypot(a2.x - X, a2.z - Z)); } }
    // camera: urmărește direcția de mers, așa că derapajul se vede din lateral
    let lin = 1 - Math.exp(-dt * 6.5); const ingust = cam.aspect < 0.8;
    if (mod === "poza") {
      const a = Math.sin(timp * 0.11) * 0.22, ing = ingust ? 1.25 : 1; cPoz.set(X * 0.8 - Math.sin(a) * 40 - 6, y0 + 38 * ing, Z + 56 * ing); cTin.set(X * 0.7 + Math.sin(a) * 26 + 6, y0 - 12, Z - 84); lin = 1 - Math.exp(-dt * 1.6); cam.fov = fov0 * 0.98;
    } else {
      T.punct(J.s - 3, a2); T.lume(J.s + 15, J.d * 0.45, a3); const hc = lerp(lerp(a2.h, hD, 0.45), clamp(J.h, hD - 0.9, hD + 0.9), 0.28), mareM = (J.M.lung - 4.1) * 0.8 + Math.max(0, GE.inalt - 1.6) * 0.9, dist = (ingust ? 7.9 : 7.0) + mareM, inalt = (ingust ? 3.7 : 2.95) + mareM * 0.45, tras = ingust ? 0 : 0.22, priv = ingust ? 0.36 : 0.62; // pe ecran îngust camera stă pe mașină, altfel iese din cadru la parapet
      cPoz.set(X - Math.sin(hc) * dist - Math.cos(hD) * J.d * tras, y0 + inalt - panta1 * dist * 0.55, Z + Math.cos(hc) * dist - Math.sin(hD) * J.d * tras); cTin.set(lerp(X, a3.x, priv), lerp(y0, a3.y, 0.5) + 1.25, lerp(Z, a3.z, priv));
      if (mod === "final" || mod === "garaj") { const u = mod === "garaj" ? timp * 0.35 : timp * 0.12 + 2.6, rr = mod === "garaj" ? (ingust ? 9.5 : 8) : 11; cPoz.set(X + Math.sin(u) * rr, y0 + (mod === "garaj" ? 2.6 : 3.6), Z + Math.cos(u) * rr); cTin.set(X, y0 + (mod === "garaj" ? (ingust ? -1.9 : 0.5) : 1.4), Z); if (mod === "garaj" && cam.aspect > 1.1) { cTin.x += Math.cos(u) * 2.7; cTin.z -= Math.sin(u) * 2.7; } lin = 1 - Math.exp(-dt * (mod === "garaj" ? 4 : 1.4)); }
      cam.fov += (fov0 + (mod === "joc" ? (J.v / 34) * 9 : 0) - cam.fov) * Math.min(1, dt * 4);
    }
    if (!camGata) { cam.position.copy(cPoz); dirC.copy(cTin); camGata = true; camAnt.copy(cPoz); } else { cam.position.lerp(cPoz, lin); dirC.lerp(cTin, mod === "joc" ? 1 - Math.exp(-dt * 9) : lin); }
    cam.position.y = Math.max(cam.position.y, H(cam.position.x, cam.position.z) + 1.1);
    scut = Math.max(0, scut - dt); const tremur = opt.redus ? 0 : scut + (J.sup === "margine" && J.v > 5 && mod === "joc" ? 0.25 : 0); if (tremur > 0) { cam.position.x += Math.sin(timp * 71) * tremur * 0.14; cam.position.y += Math.sin(timp * 57) * tremur * 0.12; }
    cam.lookAt(dirC); if (mod === "joc" && !opt.redus) cam.rotateZ(-clamp(J.ay / 9.81, -1, 1) * 0.028); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cerM.position.copy(cam.position);
    if (vremea) {
      const cad = [[1.5, -15, 0.5], [1.4, -1.7, 0.6], [1.1, -0.9, 0.5]][felV]; const vx = cad[0] + J.rafala * 0.5; depV.x += vx * dt; depV.y += cad[1] * dt; depV.z += cad[2] * dt; for (const [i, a] of ["x", "y", "z"].entries()) depV[a] = ((depV[a] % CUTIE[i]) + CUTIE[i]) % CUTIE[i];
      if (dt > 0) { camV.lerp(tmp.copy(cam.position).sub(camAnt).divideScalar(dt).clampLength(0, 45), Math.min(1, dt * 8)); } uV.uDep.value.copy(depV); uV.uRel.value.set(vx - camV.x, cad[1] - camV.y, cad[2] - camV.z);
      const ac = T.copertine.some((c) => J.s > c.de + 4 && J.s < c.pana + 5) ? 0 : 1; uV.uCat.value += (ac - uV.uCat.value) * Math.min(1, dt * 6); uV.uLum.value = felV === 1 ? lerp(0.95, 0.5, seara) : felV === 2 ? 0.95 : 0.8;
    }
    camAnt.copy(cam.position);
    // umbrele urmăresc mașina, aliniate la texel ca să nu tremure
    const px2 = 92 / um, cx = Math.round((X + fx * 26) / px2 / 8) * px2 * 8, cz = Math.round((Z + fz * 26) / px2 / 8) * px2 * 8; soare.target.position.set(cx, y0, cz); soare.position.copy(soare.target.position).addScaledVector(dirLumina, 210); soare.target.updateMatrixWorld();
    for (const b of pasari) { const u = b.userData, a = timp * 0.22 + u.f; b.position.set(X + Math.cos(a) * u.r, y0 + u.h * 0.6, Z - 105 + Math.sin(a) * u.r); b.rotation.set(0, -a, 0.35 + Math.sin(timp * 3 + u.f) * 0.05); }
    // soarele e acoperit de munte?
    tmp.copy(U.uSoare.value); let liber = 1; for (let i = 1; i <= 14 && liber; i++) { const d = i * i * 5; if (H(cam.position.x + tmp.x * d, cam.position.z + tmp.z * d) > cam.position.y + tmp.y * d) liber = 0; }
    tmp.multiplyScalar(4000).add(cam.position).project(cam); const inFata = tmp.z < 1 && Math.abs(tmp.x) < 1.5 && Math.abs(tmp.y) < 1.5;
    orbF += ((liber && inFata ? 1 : 0) - orbF) * Math.min(1, dt * 6 + (dt === 0 ? 1 : 0)); if (inFata) orb.material.uniforms.uP.value.copy(tmp); orb.material.uniforms.uF.value = orbF * (1 - U.uAcop.value * 0.95) * (1 - 0.75 * treapta(T.finis - 60, T.finis + 10, J.s)) * (tema.zapada && seara > 0.9 ? 0.35 : 1); orb.visible = orb.material.uniforms.uF.value > 0.01;
    renderer.render(scene, cam);
  }
  /** Eliberează tot ce ține de nivel; rendererul rămâne pentru următorul. */
  function elibereaza() { const v = new Set(); scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) v.add(o.geometry); if (o.material) v.add(o.material); }); for (const x of v) x.dispose(); soare.dispose(); scene.clear(); }
  function reseteaza() { camGata = false; scut = inclin = tangaj = 0; ultimaU[0] = ultimaU[1] = null; uA.array.fill(0); uA.needsUpdate = true; for (const p of part) p.v = 0; }
  return { cadru, marime, eveniment, renderer, reseteaza, elibereaza, puneFantoma, schimbaMasina, faraUmbre() { soare.castShadow = false; }, info: () => ({ calls: renderer.info.render.calls, tri: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, prog: renderer.info.programs?.length }) };
}
