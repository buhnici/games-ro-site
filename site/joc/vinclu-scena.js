// ==== Vinclu — scena 3D: stadioane, iarbă, plasă, public, vreme (v1, 23.12.2026) ====
// Totul e generat din cod: zero modele, zero texturi, zero fișiere externe. Biblioteca: three.js (MIT), găzduită local.
// Scena citește o stare simplă (faza J sau un cadru înregistrat) și o desenează; nu schimbă nimic în simulare.
import * as THREE from "../lib/three-r188.js";
import { mulberry32, clamp, lerp, treapta, POARTA, R, fundPlasa } from "./vinclu.js?v=1";
import { C, M, topeste, cub, bila, cil, Jucator, animeaza, animeazaPortar, spectator, foios, mar, plop, brad, casa, biserica, capita, far, turn, corabie, scris } from "./vinclu-modele.js?v=1";

const V3 = THREE.Vector3;
/* ─── Lumina fiecărui loc: o singură sursă pentru cer, ceață, soare și iarbă ─── */
// zenit, mijloc, orizont, soare, ceață, umbră (cer), sol, nori · putere soare, putere cer, elevație°, azimut°, expunere, stele, acoperit, densitate ceață
const cer = (t, i, h, el, az, ex, stele = 0, acop = 0, dens = 0.0022) => { const [z, m, o, s, c, u, g, n] = t.split(" ").map((x) => C("#" + x)); return { z, m, o, s, c, u, g, n, i, h, el, az, ex, stele, acop, dens }; };
const CERURI = {
  zi: cer("1f66c8 6fb0ec d8ecf6 fff1d6 bcd6e6 a9c8f0 7d8a4a ffffff", 3.3, 1.35, 44, 38, 0.86),
  apus: cer("2f4f9a a889bb ffae66 ffb873 f0a97c 97a0d6 8a6540 ffc79a", 3.2, 1.25, 13, -52, 0.95),
  mare: cer("1766c0 58aee8 cfeef2 fff4dc b4dbe6 a4d0ee 8a9a70 ffffff", 3.4, 1.35, 38, 60, 0.86),
  ploaie: cer("5a6c78 8496a0 b6c2c6 dfe6e8 a2b0b6 c4d2dc 6d725c b4bec2", 1.5, 2.5, 50, 20, 1.12, 0, 1, 0.0030),
  ger: cer("070d26 14214a 3a4f80 dfe9ff 24345c 7f96cc 5a6a8c 5b6c98", 2.7, 1.15, 52, 24, 1.0, 1, 0.15, 0.0034),
  noapte: cer("05071a 101638 3a2f5e fff2dc 1c1d3e 7a80b8 3c4a34 3c3a64", 3.0, 1.10, 54, -26, 1.0, 1, 0, 0.0022),
};
const NOAPTE = new Set(["ger", "noapte"]);

const ZG = `
float hsh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float zg(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*zg(p); p=p*2.03+vec2(17.1,-9.7); a*=.5; } return s; }`;
const CER = `
uniform vec3 uSoare,uZ,uM,uO,uCS,uC; uniform float uTimp,uDens;
vec3 cer(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uO,uM,smoothstep(0.,.24,y)); c=mix(c,uZ,smoothstep(.14,.8,y)); float s=max(dot(d,uSoare),0.); return c+uCS*(pow(s,6.)*.16+pow(s,50.)*.35); }
vec3 bruma(vec3 col, vec3 w){ vec3 v=w-cameraPosition; float d=length(v); vec3 n=v/d; float f=1.-exp(-pow(d*uDens,1.35)); return mix(col,mix(uC,cer(vec3(n.x,max(n.y,.02),n.z)),smoothstep(.5,1.,f)),clamp(f,0.,1.)); }`;
/** Culoarea terenului: aceeași funcție pentru sol și pentru firele de iarbă, ca să nu se vadă unde se termină una și începe cealaltă. */
const GAZON = `
uniform float uFel,uUd; uniform vec3 uI1,uI2,uAfara;
float dung(float d,float w){ float a=fwidth(d); return 1.-smoothstep(w-a,w+a,abs(d)); }
float linii(vec2 p){ float x=abs(p.x), z=p.y, l=0., w=.06; float inZ=step(-.06,z)*step(z,105.06), inX=step(x,34.06);
  l=max(l,dung(z,w)*inX); l=max(l,dung(x-34.,w)*inZ); l=max(l,dung(x-20.16,w)*step(-.06,z)*step(z,16.56)); l=max(l,dung(z-16.5,w)*step(x,20.22)); l=max(l,dung(x-9.16,w)*step(-.06,z)*step(z,5.56)); l=max(l,dung(z-5.5,w)*step(x,9.22));
  l=max(l,dung(z-52.5,w)*inX); l=max(l,dung(length(p-vec2(0.,52.5))-9.15,w)); l=max(l,dung(length(p-vec2(0.,11.))-9.15,w)*step(16.5,z)); l=max(l,1.-smoothstep(.10,.13,length(p-vec2(0.,11.)))); l=max(l,dung(length(vec2(x-34.,z))-1.,w)*step(x,34.)*step(0.,z)); return l; }
vec3 gazon(vec2 p, float ap){
  float n1=fb(p*.09), n2=fb(p*.55+9.), n3=mix(.5,zg(p*7.),ap), n4=mix(.5,zg(p*vec2(31.,19.)),ap*ap);
  float d=smoothstep(-.04,.04,sin(p.y*3.14159/5.5)), teren=step(abs(p.x),36.)*step(-3.,p.y)*step(p.y,108.);
  vec3 c=mix(uI1,uI2,mix(n1,d,.62*teren*(1.-uFel*.8))); c*=.70+.30*n2+.22*n3+.20*n4;
  float uzat=smoothstep(3.4,.4,length(p*vec2(.42,1.)-vec2(0.,1.2)))+.8*smoothstep(1.1,.1,length(p-vec2(0.,11.))); uzat*=.35+.9*n2; c=mix(c,vec3(.34,.25,.15)*(.7+.5*n3),clamp(uzat*(.25+.55*uFel),0.,.85));
  if(uFel>1.5){ float z=smoothstep(.30,.55,n2+.35*n1+.15*n3-uzat*.35); c=mix(c,vec3(.80,.86,.95)*(.86+.12*n3+.10*n4),z*.93); }
  c=mix(c,uAfara*(.75+.35*n2+.2*n3),1.-smoothstep(36.4,36.9,abs(p.x)+.4*(1.-teren)*0.)*0.-step(-1e3,p.y)*(1.-smoothstep(36.4,37.,abs(p.x))));
  float l=linii(p)*(.80+.25*n3)*(1.-.35*uFel*step(uFel,1.5)*n2); c=mix(c,uFel>1.5?vec3(.85,.20,.08):vec3(.93,.94,.90),clamp(l,0.,1.)*.93);
  return c*(1.-.30*uUd); }`;

/** Pictograme de scoarță pentru panouri: romb, cruce, romb mic, pe o grilă de „cusătură”. */
const PANOU = `
float scoarta(vec2 q){ vec2 c=floor(q); vec2 g=mod(c,vec2(16.,9.))-vec2(8.,4.); float a=abs(g.x)+abs(g.y); float r=step(abs(a-4.),.1)+step(a,.1)+step(abs(a-2.),.1)*step(.5,abs(g.x))*step(.5,abs(g.y)); float s=step(abs(abs(g.x)-7.)+abs(g.y),1.1); return clamp(r+s,0.,1.); }`;

export function creeazaScena(loc, cupa, opt = {}) {
  const K = CERURI[cupa.cer], mobil = !!opt.mobil, noapte = NOAPTE.has(cupa.cer), iarna = cupa.vreme === "zapada", ploua = cupa.vreme === "ploaie", dec = cupa.decor, rnd = mulberry32(cupa.id.length * 97 + 11);
  const renderer = loc.isWebGLRenderer || loc.render ? loc : new THREE.WebGLRenderer({ canvas: loc, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = K.ex; renderer.shadowMap.enabled = opt.umbre !== false; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.12, 4000);
  const e = K.el * Math.PI / 180, az = K.az * Math.PI / 180, dirS = new V3(Math.sin(az) * Math.cos(e), Math.sin(e), (noapte ? 0.8 : 0.55) * Math.cos(az) * Math.cos(e)).normalize();
  // la apus soarele stă în fața camerei, deasupra tribunei: contre-jour
  if (cupa.cer === "apus") dirS.set(-0.62, 0.30, -0.72).normalize();
  const fel = dec === "sat" ? 1 : iarna ? 2 : 0, I = { sat: ["#3f6b1c", "#6f9a30"], oras: ["#3d6a20", "#66902f"], mare: ["#2f7030", "#56a044"], munte: ["#234f22", "#3f7434"], iarna: ["#3d5c3c", "#58764c"], arena: ["#1f5e24", "#3f8a36"] }[dec], AF = { sat: "#5f8a2c", oras: "#a34a2c", mare: "#d8c08c", munte: "#47583a", iarna: "#dbe6f2", arena: "#2b3550" }[dec];
  const U = { uSoare: { value: dirS }, uTimp: { value: 0 }, uDens: { value: K.dens }, uZ: { value: K.z }, uM: { value: K.m }, uO: { value: K.o }, uCS: { value: noapte ? K.s.clone().multiplyScalar(0.06) : K.s }, uC: { value: K.c }, uFel: { value: fel }, uUd: { value: ploua ? 1 : 0 }, uI1: { value: C(I[0]) }, uI2: { value: C(I[1]) }, uAfara: { value: C(AF) },
    uCN: { value: K.n }, uStele: { value: K.stele }, uAcop: { value: K.acop }, uBuc: { value: 0 }, uVant: { value: 0.5 }, uCentru: { value: new V3() }, uLovit: { value: new V3(0, 1, -2) }, uUmfla: { value: 0 }, uEch: { value: C("#f2b51d") }, uAdv: { value: C("#ffffff") }, uPla: { value: 1 } };
  function mat(m, { vert = "", frag = "", capV = "", capF = "", dupa = "", normala = "" } = {}) {
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vLume; uniform float uTimp,uBuc,uVant,uUmfla; uniform vec3 uCentru,uLovit;\n${capV}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${vert}`)
        .replace("#include <project_vertex>", `#include <project_vertex>\nvec4 lm=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlm=instanceMatrix*lm;\n#endif\nvLume=(modelMatrix*lm).xyz;`);
      if (capV.includes("piele")) s.vertexShader = s.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nif(piele>.5) vColor.rgb=color.rgb;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vLume;\n${ZG}\n${CER}\n${capF}`).replace("#include <color_fragment>", `#include <color_fragment>\n${frag}`).replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>\n${normala}`)
        .replace("#include <opaque_fragment>", `${dupa}\n#include <opaque_fragment>\ngl_FragColor.rgb=bruma(gl_FragColor.rgb,vLume);`); };
    m.customProgramCacheKey = () => vert + frag + capV + capF + dupa + normala; return m;
  }
  const lambert = (o = {}, x) => mat(new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), x);
  const pune = (g, m, x = 0, y = 0, z = 0, ry = 0, s = 1, umbra = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = umbra; o.receiveShadow = true; scene.add(o); return o; };

  /* ─── Lumini ─── */
  const soare = new THREE.DirectionalLight(K.s, K.i); soare.castShadow = true; const um = mobil ? 1024 : 2048; soare.shadow.mapSize.set(um, um);
  Object.assign(soare.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 160 }); soare.shadow.bias = -0.0005; soare.shadow.normalBias = 0.03; soare.shadow.radius = noapte ? 3.5 : 2.2;
  const cerL = new THREE.HemisphereLight(K.u, K.g, K.h), contra = new THREE.DirectionalLight(noapte ? 0x9fb4ff : K.u, noapte ? 1.1 : 0.45); contra.position.set(-dirS.x * 50, 30, -dirS.z * 50); scene.add(soare, soare.target, cerL, contra);

  /* ─── Cerul ─── */
  const cerM = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 vD; uniform vec3 uCN; uniform float uStele,uAcop; ${ZG} ${CER}
      void main(){ vec3 d=normalize(vD); vec3 c=cer(d); float s=max(dot(d,uSoare),0.); c+=uCS*smoothstep(.9993,.9997,s)*6.*(1.-uAcop)*(1.-uStele);
        if(d.y>.005){ vec2 p=d.xz/(d.y+.16); float n=fb(p*vec2(.9,1.7)+vec2(uTimp*.008,0.)), m=fb(p*3.3+7.+n*2.); float v=smoothstep(.46,.84,n*.72+m*.36)*smoothstep(.01,.14,d.y); c=mix(c,uCN*(.86+.25*m)+uCS*pow(s,5.)*.5,v*mix(.85,.5,uStele)); c=mix(c,mix(uCN*.62,uCN,smoothstep(.3,.7,n*.6+m*.4)),uAcop*smoothstep(0.,.2,d.y)*.9); }
        vec2 g=floor(d.xz/(d.y+.4)*170.); c+=step(.9968,hsh(g))*smoothstep(.10,.5,d.y)*uStele*(1.-uAcop)*.75*(.6+.4*sin(uTimp*2.+hsh(g+3.)*40.));
        if(uStele>.5){ vec3 l=normalize(vec3(-.42,.40,-1.)); float q=dot(d,l); c+=vec3(1.,.95,.82)*(smoothstep(.99935,.99950,q)*(.75+.25*zg(d.xy*90.))*1.3+pow(max(q,0.),260.)*.35); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); cerM.frustumCulled = false; cerM.renderOrder = -10; scene.add(cerM);

  /* ─── Terenul de joc ─── */
  { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const sol = new THREE.Mesh(g, mat(new THREE.MeshPhongMaterial({ shininess: ploua ? 60 : 6, specular: ploua ? 0x55606a : 0x0a0c08 }), { capF: GAZON, frag: "{ float d=length(vLume-cameraPosition); diffuseColor.rgb=gazon(vLume.xz,1.-smoothstep(12.,55.,d)); }",
      normala: "{ float a=1.-smoothstep(4.,30.,length(vLume-cameraPosition)); vec2 p=vLume.xz*9.; float h=zg(p); normal=normalize(normal+(viewMatrix*vec4(zg(p+vec2(.4,0.))-h,0.,zg(p+vec2(0.,.4))-h,0.)).xyz*a*1.3); }",
      dupa: ploua ? "{ vec3 v=normalize(vLume-cameraPosition); float b=smoothstep(.56,.70,fb(vLume.xz*.22+3.)); vec2 o=vec2(zg(vLume.xz*9.+uTimp*6.)-.5,zg(vLume.xz*9.-uTimp*5.)-.5)*.14; float f=.04+.96*pow(1.-abs(v.y),4.); outgoingLight=mix(outgoingLight,cer(normalize(vec3(v.x+o.x,abs(v.y),v.z+o.y))),f*(.12+.75*b)); }" : "{ vec3 v=normalize(vLume-cameraPosition); outgoingLight+=diffuseColor.rgb*uCS*pow(max(dot(v,normalize(uSoare*vec3(1.,.15,1.))),0.),4.)*.55; }" }));
    sol.scale.set(dec === "mare" ? 200 : 900, 1, dec === "mare" ? 260 : 900); sol.position.set(0, 0, dec === "mare" ? 100 : 60); sol.receiveShadow = true; scene.add(sol); }
  // fire de iarbă adevărate, numai în jurul locului de unde se trage
  const NF = Math.floor((mobil ? 5200 : 15000) * (iarna ? 0.45 : 1)); let fire;
  { const p = [], n = [], ix = [], r = mulberry32(4); for (let i = 0; i < 5; i++) { const u = r() * 6.3, d = Math.sqrt(r()) * 0.07, x = Math.cos(u) * d, z = Math.sin(u) * d, w = r() * 3.14, h = 0.032 + r() * 0.030, a = Math.cos(w) * 0.0042, b = Math.sin(w) * 0.0042, k = (r() - 0.5) * 0.03, q = (r() - 0.5) * 0.03, v = p.length / 3; p.push(x - a, 0, z - b, x + a, 0, z + b, x + k, h, z + q); for (let j = 0; j < 3; j++) n.push(0, 1, 0); ix.push(v, v + 1, v + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n), 3)); g.setIndex(ix);
    fire = new THREE.InstancedMesh(g, mat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { capV: "varying float vSus;", capF: GAZON + "varying float vSus;", vert: "vSus=position.y/.06; { vec2 o=vec2(instanceMatrix[3].x,instanceMatrix[3].z); transformed.x+=vSus*vSus*.016*(sin(uTimp*2.3+o.x*1.3+o.y)*uVant+uVant*.6); }", frag: "diffuseColor.rgb=gazon(vLume.xz,1.)*(.62+.75*vSus);", normala: "normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);" }), NF);
    fire.frustumCulled = false; fire.receiveShadow = true; scene.add(fire); }
  const tO = new THREE.Object3D(), tC = new THREE.Color();
  function planteaza(x, z, cx, cz) { const r = mulberry32(31), dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; for (let i = 0; i < NF; i++) { const a = Math.pow(r(), 0.75) * 15 + 1.0, b = (r() * 2 - 1) * (0.8 + a * 0.42); tO.position.set(cx + ux * a - uz * b, 0, cz + uz * a + ux * b); tO.rotation.set(0, r() * 6.3, 0); const lt = Math.abs(b) / (0.8 + a * 0.42), s = (1 - 0.75 * lt * lt * lt) * (0.7 + r() * 0.8) * (fel === 1 ? 1.35 : 1) * lerp(1, 0.45, a / 16); tO.scale.set(s * (1 + a * 0.05), s, s * (1 + a * 0.05)); tO.updateMatrix(); fire.setMatrixAt(i, tO.matrix); } fire.instanceMatrix.needsUpdate = true; }

  /* ─── Poarta și plasa ─── */
  const { sl, h: HP, rb, ad, adSus } = POARTA, matP = mat(new THREE.MeshPhongMaterial({ color: 0xf7f7f4, shininess: 70, specular: 0x666666 }));
  for (const s of [-1, 1]) { const b = pune(cil(rb, rb, HP + rb * 2, 16), matP, s * (sl + rb), HP / 2 + rb, 0); b.receiveShadow = false; }
  { const b = pune(cil(rb, rb, (sl + rb) * 2, 16), matP, 0, HP + rb, 0); b.rotation.z = Math.PI / 2; }
  const matS = mat(new THREE.MeshLambertMaterial({ color: 0xc9ccd0 })); for (const s of [-1, 1]) { const l = Math.hypot(ad - adSus, HP), b = pune(cil(0.02, 0.02, l, 6), matS, s * (sl + rb), HP / 2, -(ad + adSus) / 2); b.rotation.x = Math.atan2(ad - adSus, HP); const c = pune(cil(0.02, 0.02, adSus, 6), matS, s * (sl + rb), HP + 0.02, -adSus / 2); c.rotation.x = Math.PI / 2; const d = pune(cil(0.02, 0.02, ad, 6), matS, s * (sl + rb), 0.03, -ad / 2); d.rotation.x = Math.PI / 2; }
  const plasa = new THREE.Group(); scene.add(plasa); {
    const matN = mat(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, depthWrite: false }), { capV: "attribute vec2 ochi; varying vec2 vOchi; attribute vec3 afara;", capF: "varying vec2 vOchi; uniform float uPla;", vert: "{ vOchi=ochi; float d=length((position-uLovit)*vec3(1.,1.,.8)); float k=exp(-d*d*.9); transformed+=afara*(uUmfla*k*.62+.030*sin(uTimp*1.9+position.x*1.3+position.y*2.1)*uVant); transformed.y-=k*abs(uUmfla)*.08; }",
      frag: "{ vec2 g=abs(fract(vOchi)-.5); vec2 w=fwidth(vOchi); float m=max(w.x,w.y); float l=max(1.-smoothstep(.040,.040+w.x*1.2,.5-g.x),1.-smoothstep(.040,.040+w.y*1.2,.5-g.y)); float a=mix(l,.20,smoothstep(.35,1.1,m)); if(a<.02) discard; diffuseColor=vec4(vec3(.95),a*.86*uPla); }" });
    const fata = (nx, ny, f, af) => { const p = [], n = [], o = [], a = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const q = f(i / nx, j / ny); p.push(q[0], q[1], q[2]); o.push(q[3] / 0.125, q[4] / 0.125); n.push(...af); a.push(...af); if (i < nx && j < ny) { const v = j * (nx + 1) + i; ix.push(v, v + 1, v + nx + 1, v + 1, v + nx + 2, v + nx + 1); } } const g = new THREE.BufferGeometry(); for (const [k, v, s] of [["position", p, 3], ["normal", n, 3], ["ochi", o, 2], ["afara", a, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), s)); g.setIndex(ix); const m = new THREE.Mesh(g, matN); m.renderOrder = 5; plasa.add(m); };
    fata(48, 18, (u, v) => [lerp(-sl, sl, u), v * HP, -fundPlasa(v * HP) - 0.03 * Math.sin(v * 3.1) * 2, u * sl * 2, v * HP * 1.1], [0, 0.12, -0.99]); fata(48, 8, (u, v) => [lerp(-sl, sl, u), HP + rb - 0.05 * Math.sin(v * 3.1), -v * adSus, u * sl * 2, v * adSus], [0, 1, 0]);
    for (const s of [-1, 1]) fata(14, 18, (u, v) => [s * (sl + rb), v * HP, -u * fundPlasa(v * HP), u * fundPlasa(v * HP), v * HP], [s, 0, 0]);
  }

  /* ─── Tribune și public ─── */
  const spec = [], beton = [], scaune = noapte && dec === "arena" ? ["#7c1622", "#f2b51d", "#8c2232"] : dec === "mare" ? ["#1f6f9b", "#f4f1e4", "#e8794a"] : dec === "oras" ? ["#a34a2c", "#d8b56a", "#7a8a6a"] : ["#4a6a58", "#c9b48a", "#7a3b34"];
  /** Tribună cu trepte: centrul primului rând la (x, z), privind spre `ry`. */
  function tribuna(x, z, lat, randuri, ry, { y0 = 0.9, pas = 0.85, urca = 0.46, plin = 0.8, acop = false, cul = "#8f8a84" } = {}) {
    const c = Math.cos(ry), s = Math.sin(ry), la = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    for (let i = 0; i < randuri; i++) { const y = y0 + i * urca, [px, pz] = la(0, -i * pas), sc = scaune[Math.floor(i / 3) % scaune.length]; beton.push([cub, cul, M(px, y / 2, pz, 0, ry, 0, lat, y, pas)], [cub, sc, M(...((q) => [q[0], y + 0.16, q[1]])(la(0, -i * pas - 0.2)), 0, ry, 0, lat - 0.6, 0.06, 0.4)], [cub, sc, M(...((q) => [q[0], y + 0.36, q[1]])(la(0, -i * pas - 0.40)), 0, ry, 0, lat - 0.6, 0.36, 0.05)]); for (let a = -lat / 2 + 0.5; a < lat / 2 - 0.4; a += 0.56) { if (Math.abs((a + 400) % 12 - 6) < 0.5 || rnd() > plin) continue; const [qx, qz] = la(a + (rnd() - 0.5) * 0.12, -i * pas); spec.push([qx, y + 0.02, qz, ry + Math.PI + (rnd() - 0.5) * 0.5]); } }
    const y1 = y0 + randuri * urca, [bx, bz] = la(0, -randuri * pas); beton.push([cub, cul, M(bx, y1 / 2 + 0.6, bz, 0, ry, 0, lat, y1 + 1.2, 0.3)]);
    if (acop) { const [ax, azz] = la(0, -randuri * pas * 0.5 + 0.8); beton.push([cub, acop, M(ax, y1 + 3.6, azz, 0.10 * 0, ry, 0, lat + 1.5, 0.22, randuri * pas + 2.6)]); for (let a = -lat / 2; a <= lat / 2 + 0.1; a += lat / 5) { const [qx, qz] = la(a, -randuri * pas + 0.3); beton.push([cub, "#d8d4cc", M(qx, (y1 + 3.6) / 2, qz, 0, ry, 0, 0.18, y1 + 3.6, 0.18)]); } }
  }
  const instante = (geo, m, lista, umbra = false) => { if (!lista.length) return null; const o = new THREE.InstancedMesh(geo, m, lista.length); lista.forEach((q, i) => { tO.position.set(q.x, q.y || 0, q.z); tO.rotation.set(0, q.ry || 0, 0); tO.scale.set(q.s || 1, q.sy || q.s || 1, q.s || 1); tO.updateMatrix(); o.setMatrixAt(i, tO.matrix); if (q.c) o.setColorAt(i, tC.set(q.c)); }); o.castShadow = umbra; o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); return o; };
  const copac = lambert({}, { vert: "transformed.x+=sin(uTimp*1.4+instanceMatrix[3].x*.4)*.010*position.y*position.y*(.3+uVant*.4);", frag: "{ float n=zg(vLume.xz*2.7+vLume.y*2.1), k=zg(vLume.xz*8.1-vLume.y*6.3); diffuseColor.rgb*=.62+.42*n+.34*k; }" }), piatra = lambert({}, { frag: "diffuseColor.rgb*=.86+.22*fb(vLume.xz*1.3+vLume.y*1.7);" });
  /** Dealuri: o panglică de teren ondulat în jurul stadionului. */
  function dealuri(r0, r1, inalt, jos, sus, fr = 0.02, zap = 0, ascutit = false, sector = [0, Math.PI * 2]) {
    const N = 150, L = 16, p = [], c = [], ix = [], a = C(jos), b = C(sus), q = new THREE.Color(), zz = C("#eef4fb");
    const nz = (x, z) => { let s = 0, m = 0.5, X = x * fr, Z = z * fr; for (let i = 0; i < 4; i++) { const v = Math.sin(X * 1.7 + Math.sin(Z * 1.3 + i)) * Math.cos(Z * 1.9 - Math.sin(X * 0.9)); s += m * (ascutit ? 1 - Math.abs(v) * 1.6 : v * 0.5 + 0.5); X = X * 2.07 + 3.1; Z = Z * 2.07 - 1.7; m *= 0.5; } return s; };
    for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++) { const u = lerp(sector[0], sector[1], i / N), f = j / L, r = lerp(r0, r1, f), x = Math.sin(u) * r, z = -Math.cos(u) * r, y = -1 + inalt * Math.pow(Math.sin(Math.min(1, f * 1.25) * Math.PI / 2), 1.5) * (0.35 + 0.85 * nz(x, z)); p.push(x, y, z + 40); q.copy(a).lerp(b, clamp(nz(x * 2.3 + 9, z * 2.3) * 0.9 + f * 0.25, 0, 1)); if (zap) q.lerp(zz, treapta(zap - 0.12, zap + 0.10, y / inalt + (nz(x * 5, z * 5) - 0.5) * 0.3)); c.push(q.r, q.g, q.b); if (j < L && i < N) { const v = j * (N + 1) + i; ix.push(v, v + 1, v + N + 1, v + 1, v + N + 2, v + N + 1); } }
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, lambert({ side: THREE.DoubleSide }, { frag: "diffuseColor.rgb*=.78+.42*fb(vLume.xz*.11+vLume.y*.05);" })); m.receiveShadow = false; scene.add(m);
    return (x, z) => { const r = Math.hypot(x, z - 40), f = clamp((r - r0) / (r1 - r0), 0, 1); return r < r0 ? 0 : -1 + inalt * Math.pow(Math.sin(Math.min(1, f * 1.25) * Math.PI / 2), 1.5) * (0.35 + 0.85 * nz(x, z - 40)); };
  }
  const risipa = (n, r0, r1, f) => { const l = []; for (let i = 0; i < n; i++) { const u = rnd() * Math.PI * 2, r = lerp(r0, r1, Math.sqrt(rnd())), x = Math.sin(u) * r, z = 40 - Math.cos(u) * r; if (Math.abs(x) < 44 && z > -16 && z < 116) continue; const o = f(x, z, r); if (o) l.push({ x, z, ry: rnd() * 6.3, ...o }); } return l; };
  const multime = (x0, x1, z, n, ry, y = 0) => { for (let i = 0; i < n; i++) spec.push([lerp(x0, x1, rnd()), y, z - rnd() * 2.6 * Math.cos(ry), ry + Math.PI + (rnd() - 0.5) * 0.7]); };
  const F0 = mobil ? 0.55 : 1;

  if (dec === "sat") {
    const H = dealuri(95, 420, 62, "#5d8a2e", "#9dbb4c", 0.012); dealuri(420, 900, 190, "#6f9a78", "#9ab8a4", 0.006);
    // gard de lemn, căpițe, meri încărcați, casele satului și biserica
    const g = topeste([[cub, "#a8875c", M(0, 0.62, 0, 0, 0, 0, 3.0, 0.10, 0.05)], [cub, "#9a7a52", M(0, 0.98, 0, 0, 0, 0.02, 3.0, 0.10, 0.05)], [cub, "#8a6a44", M(-1.45, 0.62, 0, 0, 0, 0, 0.13, 1.35, 0.13)]]), gard = []; for (let x = -40; x <= 40; x += 3) gard.push({ x, z: -7 }); for (let z = -5.5; z < 112; z += 3) for (const s of [-1, 1]) gard.push({ x: s * 40.5, z, ry: Math.PI / 2 }); instante(g, piatra, gard, true);
    for (let i = 0; i < 230 * (mobil ? 0.7 : 1); i++) { const x = (rnd() * 2 - 1) * 26; spec.push([x, 0, -7.9 - rnd() * 3.4, Math.PI + (rnd() - 0.5) * 0.8]); } for (const s of [-1, 1]) for (let i = 0; i < 90 * F0; i++) spec.push([s * (41.4 + rnd() * 2.6), 0, rnd() * 60 - 3, s * -Math.PI / 2 + Math.PI + (rnd() - 0.5) * 0.8]);
    instante(mar(), copac, [[-22, -16], [-14.5, -18.5], [15, -17], [23, -15.5], [31, -19], [-32, -18], [-47, 4], [47, 8], [-48, 20], [48, 24], [-47, 40], [49, 44]].map(([x, z]) => ({ x, z, ry: rnd() * 6, s: 1.25 + rnd() * 0.5 })), true);
    instante(capita(), piatra, risipa(90, 62, 190, (x, z) => ({ y: H(x, z) - 0.1, s: 0.9 + rnd() * 0.5 })), false); instante(foios(["#4f7a2c", "#8fb044"], 2), copac, risipa(mobil ? 160 : 300, 58, 300, (x, z) => ({ y: H(x, z) - 0.3, s: 0.9 + rnd() * 0.9, c: ["#ffffff", "#e6f0c8", "#d6e8d0"][i3()] })));
    [["#f3ead6", "#a5472c", "#2f7fae"], ["#dfe9ec", "#8a4a30", "#3f7a4a"], ["#f6dcb4", "#a5472c", "#8a3a30"]].forEach((k, j) => instante(casa(...k), piatra, [[-38 + j * 9, -40 - j * 7], [20 + j * 13, -46 + j * 5], [-66 - j * 10, -14 + j * 16], [64 + j * 9, -10 + j * 18], [-14 + j * 14, -64 + j * 3]].map(([x, z]) => ({ x, z, y: H(x, z) - 0.2, ry: Math.sin(x) * 0.9, s: 1.25 }))));
    pune(biserica(), piatra, -9, H(-9, -58) - 0.2, -58, 0.35, 1.3);
  } else if (dec === "oras") {
    tribuna(0, -8.6, 58, 11, 0, { plin: 0.86 }); for (const s of [-1, 1]) tribuna(s * 42.5, 34, 84, 9, s * -Math.PI / 2, { plin: 0.7, acop: s < 0 ? "#b9512f" : false }); multime(-30, 30, 113, 60, Math.PI);
    const g = new THREE.PlaneGeometry(1600, 1600); g.rotateX(-Math.PI / 2); pune(g, mat(new THREE.MeshLambertMaterial({ color: 0xd2a24a }), { frag: "{ float r=length(vLume.xz-vec2(0.,40.)); if(r<78.) discard; vec2 p=vLume.xz; float s=step(.5,fract(p.x*.004+.3))*step(.5,fract(p.y*.0031+.1)); diffuseColor.rgb=mix(vec3(.62,.42,.13),vec3(.34,.38,.12),s)*(.72+.5*fb(p*.35)+.2*sin(p.x*1.1)); }" }), 0, 0.03, 0, 0, 1, false);
    const pl = []; for (let i = 0; i < 44; i++) pl.push({ x: -190 + i * 8.8 + rnd() * 2, z: -62 - Math.abs(i - 22) * 1.4 - rnd() * 4, s: 1.7 + rnd() * 0.6, ry: rnd() * 6 }); instante(plop(), copac, pl); instante(foios(["#5d6f28", "#b0a040"], 5), copac, risipa(mobil ? 70 : 130, 80, 260, () => ({ s: 1.2 + rnd(), c: "#ffe9c0" }))); dealuri(500, 1100, 60, "#8a6a70", "#b98c84", 0.004);
    for (const k of [0, 1, 2, 3, 4]) pune(casa("#f3e2c4", "#a5472c", "#7a5a40"), piatra, -70 + k * 36, 0, -44 - (k % 2) * 9, k, 1.5); pune(biserica(), piatra, 44, 0, -70, -0.4, 1.7);
  } else if (dec === "mare") {
    tribuna(-22.5, -8.6, 33, 8, 0, { plin: 0.86, cul: "#d9cdb4" }); tribuna(25.5, -8.6, 27, 8, 0, { plin: 0.86, cul: "#d9cdb4" }); for (const s of [-1, 1]) tribuna(s * 42.5, 38, 70, 7, s * -Math.PI / 2, { plin: 0.65, cul: "#d9cdb4" });
    const g = new THREE.PlaneGeometry(4200, 4200, 1, 1); g.rotateX(-Math.PI / 2); pune(g, mat(new THREE.MeshPhongMaterial({ color: 0x1f7ea6, shininess: 120, specular: 0x9fc4cc }), { normala: "{ vec2 p=vLume.xz*.22; float a=1.-smoothstep(60.,900.,length(vLume-cameraPosition)); float e=.35, h=fb(p+vec2(uTimp*.35,uTimp*.12)), hx=fb(p+vec2(e+uTimp*.35,uTimp*.12)), hz=fb(p+vec2(uTimp*.35,e+uTimp*.12)); normal=normalize((viewMatrix*vec4(normalize(vec3((h-hx)*1.6*(.3+a),1.,(h-hz)*1.6*(.3+a))),0.)).xyz); }", dupa: "{ vec3 v=normalize(vLume-cameraPosition); vec3 n=inverseTransformDirection(normal,viewMatrix); vec3 r=reflect(v,n); r.y=abs(r.y); float f=.04+.96*pow(1.-max(dot(-v,n),0.),5.); vec3 a=mix(vec3(.02,.19,.27),vec3(.05,.42,.46),smoothstep(-150.,-40.,vLume.z)); outgoingLight=mix(a,cer(r),clamp(f,0.,.9))+uCS*pow(max(dot(r,uSoare),0.),160.)*1.6; float sp=smoothstep(.62,.72,fb(vLume.xz*vec2(.05,.35)+vec2(0.,uTimp*.5)))*smoothstep(-70.,-32.,vLume.z); outgoingLight=mix(outgoingLight,vec3(.95),sp*.65); }" }), 0, -0.5, 0, 0, 1, false);
    pune(far(), piatra, 6.5, 0.4, -40, 0, 1.15); pune(topeste([[bila, "#8c8678", M(6.5, -1, -40, 0, 0, 0, 13, 2.6, 9), "#b8ad92"]]), piatra); const V = [[-60, -150, 1.6], [40, -190, 2.0], [95, -130, 1.5], [-120, -260, 2.4], [-16, -230, 2.0]]; for (const [x, z, s] of V) pune(corabie(), piatra, x, -0.6, z, rnd() * 6, s, false);
    instante(foios(["#4a7a38", "#8fae54"], 3), copac, risipa(60, 62, 95, (x, z) => (z > 0 ? { s: 0.9 + rnd() * 0.5 } : null)));
  } else if (dec === "munte") {
    const H = dealuri(80, 360, 90, "#2c4a2c", "#50663a", 0.011); dealuri(300, 1000, 430, "#5a6068", "#828890", 0.0052, 0.62, true); tribuna(0, -8.6, 50, 7, 0, { plin: 0.85, acop: "#5a3a2a", cul: "#7d7a74" }); for (const s of [-1, 1]) tribuna(s * 42.5, 30, 56, 6, s * -Math.PI / 2, { plin: 0.6, cul: "#7d7a74" });
    instante(brad(), copac, risipa(mobil ? 420 : 900, 60, 330, (x, z) => ({ y: H(x, z) - 0.3, s: 1.3 + rnd() * 1.5, c: ["#ffffff", "#dfe8d2", "#cfe0dc"][i3()] })));
  } else if (dec === "iarna") {
    const H = dealuri(85, 380, 80, "#c8d6e8", "#f2f7fd", 0.011); dealuri(330, 1000, 360, "#8fa2c4", "#dfe8f6", 0.0052, 0.35, true); tribuna(0, -8.6, 54, 9, 0, { plin: 0.88, acop: "#e9f1fa", cul: "#6d7486" }); for (const s of [-1, 1]) tribuna(s * 42.5, 32, 66, 7, s * -Math.PI / 2, { plin: 0.65, cul: "#6d7486" });
    instante(brad(true), copac, risipa(mobil ? 300 : 620, 60, 320, (x, z) => ({ y: H(x, z) - 0.3, s: 1.3 + rnd() * 1.5 }))); for (const [x, z, a] of [[-52, -46, 0.4], [-34, -58, 0.1], [36, -54, -0.3], [58, -40, -0.6], [12, -66, 0]]) pune(casa("#c9a27a", "#fff", "#7a4a30", true), piatra, x, H(x, z) - 0.2, z, a, 1.5); pune(biserica(true), piatra, -14, H(-14, -70), -70, 0.3, 1.6);
    const n = []; for (let i = 0; i < 40; i++) n.push([bila, "#f4f8fd", M((i - 20) * 2.1, 0, -5.9 - rnd() * 0.5, 0, rnd() * 3, 0, 1.4 + rnd(), 0.28 + rnd() * 0.25, 0.8)]); pune(topeste(n), lambert());
  } else {
    tribuna(0, -8.6, 64, mobil ? 10 : 12, 0, { plin: 0.96, cul: "#4d4a66" }); for (const s of [-1, 1]) { tribuna(s * 42.5, 40, 92, 12, s * -Math.PI / 2, { plin: mobil ? 0.6 : 0.85, cul: "#4d4a66" }); beton.push([cub, "#2a2748", M(s * 60, 15, 40, 0, 0, s * 0.10, 22, 0.3, 100)]); } tribuna(0, 114, 64, mobil ? 5 : 10, Math.PI, { plin: 0.8, cul: "#4d4a66" });
    for (const [x, z, h] of [[-30, -38, 21], [9, -52, 29], [33, -40, 19], [-62, -30, 24], [62, -30, 24]]) { pune(turn(h), piatra, x, 0, z); const f = []; for (let i = 0; i < 16; i++) f.push([cub, "#ffd98a", M(x + Math.sin(i * 1.9) * 4.62, 8 + i * (h - 10) / 16, z + Math.cos(i * 1.9) * 4.62, 0, i * 1.9, 0, 0.7, 1.3, 0.25)]); const m = new THREE.Mesh(topeste(f), new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(m); } dealuri(300, 900, 170, "#1d2140", "#2f3560", 0.006);
  }
  function i3() { return Math.floor(rnd() * 3); }
  if (beton.length) pune(topeste(beton), piatra);
  let matPublic, nPublic = 0; { // publicul: culorile echipei tale, un colț cu adversarii, restul amestecat
    const pastrate = spec.filter(() => rnd() < (mobil ? 0.5 : 1)); nPublic = pastrate.length;
    matPublic = lambert({}, { capV: "attribute float piele;", vert: "{ float o=hashP(instanceMatrix[3].xz); float s=abs(sin(uTimp*(5.+o*2.)+o*30.)); transformed.y+=s*uBuc*.34*step(.12,o); transformed.x+=sin(uTimp*1.1+o*20.)*.02; if(piele<.5&&abs(position.x)>.21) { transformed.y+=uBuc*(.55+.2*s)*(1.-smoothstep(.2,.62,position.y)); transformed.z*=1.-uBuc*.6; } }" });
    const v = matPublic.onBeforeCompile; matPublic.onBeforeCompile = (s) => { v(s); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nfloat hashP(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }"); };
    const pal = iarna ? ["#b3202c", "#f2b51d", "#2b3a5e", "#e9eef4", "#7a3b34", "#3d5a4a"] : ["#f2b51d", "#7c1622", "#f2b51d", "#e9e4d8", "#b3202c", "#2f5f8a", "#4a6a3a", "#f4f1e4"]; scena0(pastrate, pal);
  }
  function scena0(l, pal) { const g = spectator(), felii = new Map(); for (const q of l) { const k = `${Math.round(q[0] / 26)}|${Math.round(q[2] / 40)}`; if (!felii.has(k)) felii.set(k, []); felii.get(k).push({ x: q[0], y: q[1], z: q[2], ry: q[3], s: 0.92 + rnd() * 0.2, c: pal[Math.floor(rnd() * pal.length)] }); } for (const f of felii.values()) instante(g, matPublic, f); }

  /* ─── Panourile de pe margine, cu cusătură și litere ─── */
  { const g = new THREE.BufferGeometry(), p = [], n = [], uv = [], ix = []; const panou = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L, v = p.length / 3; for (const [x, z, y, u] of [[x0, z0, 0.04, 0], [x1, z1, 0.04, L], [x1, z1, 0.94, L], [x0, z0, 0.94, 0]]) { p.push(x, y, z); n.push(nx, 0, nz); uv.push(u, y); } ix.push(v, v + 1, v + 2, v, v + 2, v + 3); };
    panou(-37, -5.0, 37, -5.0); panou(-38, 108, -38, -4.2); panou(38, -4.2, 38, 108); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute("cale", new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix);
    if (dec !== "sat") { const m = new THREE.Mesh(g, mat(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), { capV: "attribute vec2 cale; varying vec2 vCale;", vert: "vCale=cale;", capF: `varying vec2 vCale; uniform vec3 uEch,uAdv; ${PANOU}`, frag: "{ float seg=floor(vCale.x/9.25); float alt=mod(seg,2.); vec3 f=mix(vec3(.10,.10,.14),vec3(.92,.89,.82),alt); vec3 k=mix(mix(uEch,vec3(.86,.12,.14),alt),mix(vec3(.86,.12,.14),uEch*.8,alt),step(.5,fract(vCale.x*.5405))); float s=scoarta(vec2(vCale.x,vCale.y-.09)*10.5)*step(.14,vCale.y)*step(vCale.y,.86); float mij=step(abs(fract(vCale.x/9.25)-.5),.34)*(1.-alt); s*=1.-mij; diffuseColor.rgb=mix(f,k,s); diffuseColor.rgb*=1.-.6*step(.93,vCale.y); }", dupa: noapte ? "outgoingLight+=diffuseColor.rgb*.75;" : "" })); m.castShadow = true; scene.add(m);
      const lit = []; const text = ["GAMES.RO", "VINCLU", "MERELE", "VINCLU"]; for (let i = 0, k = 0; i < 8; i += 2, k++) { const s = scris(text[k]), cx = -37 + (i + 0.5) * 9.25, u = 0.088; for (const [a, b] of s.puncte) lit.push([cx + (a - s.lat / 2) * u, 0.20 + b * u, -4.985, 0]); } const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.078, 0.078), new THREE.MeshBasicMaterial({ color: noapte ? 0xffd75a : 0xffc62e }), lit.length); lit.forEach((q, i) => { tO.position.set(q[0], q[1], q[2]); tO.rotation.set(0, 0, 0); tO.scale.setScalar(1); tO.updateMatrix(); o.setMatrixAt(i, tO.matrix); }); scene.add(o); } }
  // steagurile de la colț și stegulețele din tribună
  const steag = (lat, inalt, cul, x, y, z) => { const g = new THREE.PlaneGeometry(lat, inalt, 10, 4); g.translate(lat / 2, 0, 0); const m = new THREE.Mesh(g, mat(new THREE.MeshLambertMaterial({ color: cul, side: THREE.DoubleSide }), { vert: `{ float a=position.x/${lat.toFixed(2)}; transformed.z+=sin(uTimp*(5.+uVant*3.)-position.x*${(7 / lat).toFixed(2)})*a*${(lat * 0.16).toFixed(3)}; transformed.y-=a*a*${(lat * 0.35).toFixed(3)}*(1.-clamp(uVant,0.,1.)); }` })); m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m; }, steaguri = [];
  for (const s of [-1, 1]) { pune(cil(0.022, 0.022, 1.6, 6), matS, s * 34, 0.8, 0); steaguri.push(steag(0.42, 0.30, "#f2b51d", s * 34, 1.44, 0)); }
  { const n = dec === "arena" ? 12 : dec === "sat" ? 3 : 6, y = dec === "sat" ? 3.2 : dec === "arena" ? 9.2 : 6.2; for (let i = 0; i < n; i++) { const x = lerp(-27, 27, n === 1 ? 0.5 : i / (n - 1)) + 1.1, z = dec === "sat" ? -11.4 : dec === "mare" ? -15.6 : -13.5; if (dec === "mare" && x > -5 && x < 11) continue; pune(cil(0.035, 0.035, 4.2, 5), matS, x, y - 1.2, z, 0, 1, false); steaguri.push(steag(1.9, 1.15, ["#f2b51d", "#b3202c", "#f4efe4"][i % 3], x, y + 0.35, z)); } }
  // nocturnă
  const halouri = []; if (dec !== "sat" && dec !== "mare") for (const [x, z] of [[-39, -19], [39, -19], [-52, 60], [52, 60]]) { const h = dec === "arena" ? 30 : 21; pune(topeste([[cil(0.28, 0.42, h, 8), "#8f969e", M(0, h / 2, 0)], [cub, "#5a6068", M(0, h + 1, 0, 0.25, 0, 0, 5.4, 3, 0.35)]]), piatra, x, 0, z, Math.atan2(-x, 40 - z) , 1, false); if (noapte || cupa.cer === "ploaie" || cupa.cer === "apus") { const l = []; for (let i = 0; i < 15; i++) l.push([cub, "#fffbe8", M(-2.1 + (i % 5) * 1.05, h + 0.1 + Math.floor(i / 5) * 0.9, 0.35 + 0.08, 0.25, 0, 0, 0.8, 0.65, 0.12)]); const m = new THREE.Mesh(topeste(l), new THREE.MeshBasicMaterial({ vertexColors: true, color: noapte ? 0xffffff : 0xd8cdb0 })); m.position.set(x, 0, z); m.rotation.y = Math.atan2(-x, 40 - z); scene.add(m); halouri.push([x, h + 1, z, noapte ? 13 : 5]); } }
  const matH = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCul: { value: C(noapte ? "#dfe8ff" : "#ffe6b8") }, uP: { value: noapte ? 0.62 : 0.3 } }, vertexShader: "varying vec2 vU; void main(){ vU=position.xy*2.; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); float s=length(modelMatrix[0].xyz); gl_Position=projectionMatrix*(c+vec4(position.xy*s,1.,0.)); }", fragmentShader: "varying vec2 vU; uniform vec3 uCul; uniform float uP; void main(){ float r=length(vU); float a=pow(max(0.,1.-r),2.6)+.30*pow(max(0.,1.-abs(vU.y)*9.),2.)*pow(max(0.,1.-abs(vU.x)),2.); gl_FragColor=vec4(uCul*a*uP,a); }" }); for (const [x, y, z, s] of halouri) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matH); m.position.set(x, y, z); m.scale.setScalar(s); m.renderOrder = 8; scene.add(m); }

  /* ─── Mingea: 12 pentagoane, cusături, rotație adevărată ─── */
  const cMinge = { a: { value: C("#f7f7f4") }, b: { value: C("#1b1c22") } }; let minge, matM; {
    matM = mat(new THREE.MeshPhongMaterial({ shininess: 46, specular: 0x444444 }), { capV: "varying vec3 vObj;", vert: "vObj=normalize(position);", capF: "varying vec3 vObj; uniform vec3 uMa,uMb;", frag: `{ vec3 d=normalize(vObj); float f=1.618034; float b1=-1.,b2=-1.; vec3 v[6]; v[0]=vec3(0.,1.,f); v[1]=vec3(0.,1.,-f); v[2]=vec3(1.,f,0.); v[3]=vec3(1.,-f,0.); v[4]=vec3(f,0.,1.); v[5]=vec3(f,0.,-1.);
      for(int i=0;i<6;i++){ float q=abs(dot(d,normalize(v[i]))); if(q>b1){ b2=b1; b1=q; } else if(q>b2) b2=q; } float w=fwidth(b1)+.002; float pent=smoothstep(.930-w,.930+w,b1); float cus=1.-smoothstep(.006,.006+w*1.5,abs(b1-b2)); float cus2=1.-smoothstep(.004,.004+w,abs(b1-.930)); diffuseColor.rgb=mix(uMa,uMb,pent); diffuseColor.rgb*=1.-.45*max(cus*(1.-pent),cus2); }` });
    const v = matM.onBeforeCompile; matM.onBeforeCompile = (s) => { v(s); s.uniforms.uMa = cMinge.a; s.uniforms.uMb = cMinge.b; }; minge = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), matM); minge.castShadow = true; scene.add(minge); }
  // dâra mingii
  const ND = 46, dara = new THREE.BufferGeometry(), dP = new Float32Array(ND * 6), dA = new Float32Array(ND * 2); dara.setAttribute("position", new THREE.BufferAttribute(dP, 3)); dara.setAttribute("alfa", new THREE.BufferAttribute(dA, 1)); { const ix = []; for (let i = 0; i < ND - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); dara.setIndex(ix); }
  const cDara = { value: C("#ffe08a") }, darM = new THREE.Mesh(dara, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uCul: cDara }, vertexShader: "attribute float alfa; varying float vA; void main(){ vA=alfa; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying float vA; uniform vec3 uCul; void main(){ gl_FragColor=vec4(uCul*vA,vA); }" })); darM.frustumCulled = false; darM.renderOrder = 6; scene.add(darM); let urma = [];

  /* ─── Particule: iarbă smulsă, stropi, zăpadă ridicată, confetti ─── */
  const NP = mobil ? 320 : 700, pP = new Float32Array(NP * 3), pC = new Float32Array(NP * 3), pS = new Float32Array(NP), part = Array.from({ length: NP }, () => ({ v: 0 })); let iP = 0; const gP = new THREE.BufferGeometry(); gP.setAttribute("position", new THREE.BufferAttribute(pP, 3)); gP.setAttribute("cul", new THREE.BufferAttribute(pC, 3)); gP.setAttribute("marime", new THREE.BufferAttribute(pS, 1));
  const uPx = { value: 600 }, ptM = new THREE.Points(gP, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx }, vertexShader: "attribute vec3 cul; attribute float marime; uniform float uPx; varying vec3 vC; void main(){ vC=cul; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=marime*uPx/max(.3,-p.z); gl_Position=projectionMatrix*p; }", fragmentShader: "varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(vC,1.-smoothstep(.35,.5,r));\n#include <colorspace_fragment>\n}" })); ptM.frustumCulled = false; scene.add(ptM);
  const arunca = (n, x, y, z, vit, cul, m, viata, grav = 9.8, sus = 1) => { for (let i = 0; i < n; i++) { const o = part[iP = (iP + 1) % NP], u = Math.random() * 6.3, q = Math.random(); Object.assign(o, { x: x + Math.cos(u) * 0.06, y, z: z + Math.sin(u) * 0.06, vx: Math.cos(u) * vit * q, vy: vit * (0.5 + Math.random()) * sus, vz: Math.sin(u) * vit * q, v: viata * (0.6 + Math.random() * 0.6), g: grav, m: m * (0.6 + Math.random() * 0.8), c: C(cul[Math.floor(Math.random() * cul.length)]), f: Math.random() * 6 }); } };
  // vremea: picături sau fulgi care se învârt în jurul camerei
  let vremeM = null; if (ploua || iarna) { const n = mobil ? 900 : 2200, r = mulberry32(77), g = new THREE.PlaneGeometry(ploua ? 0.008 : 0.035, ploua ? 0.42 : 0.035); vremeM = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTimp: U.uTimp, uVx: { value: 0 } }, vertexShader: `uniform float uTimp,uVx; varying float vA; varying vec2 vU; void main(){ vU=position.xy; vec3 o=instanceMatrix[3].xyz; float v=${ploua ? "15." : "1.5"}*(.8+.4*fract(o.x*7.3)); o.y-=uTimp*v; o.x+=uTimp*uVx${ploua ? "" : "+sin(uTimp*.9+o.z*3.)*.5"}; vec3 b=vec3(${ploua ? "13.,8.,13." : "11.,7.,11."}); vec3 c=cameraPosition-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*b.z*.9; o=mod(o-c+b,b*2.)-b+c; vec4 p=viewMatrix*vec4(o,1.); vA=smoothstep(.5,2.5,-p.z)*(1.-smoothstep(b.x*1.2,b.x*1.9,-p.z))*step(0.,o.y); gl_Position=projectionMatrix*(p+vec4(position.x+position.y*uVx*${ploua ? ".06" : "0."},position.y,0.,0.)); }`, fragmentShader: ploua ? "varying float vA; void main(){ gl_FragColor=vec4(.80,.88,.95,.30*vA); }" : "varying float vA; varying vec2 vU; void main(){ float r=length(vU)/.0175; gl_FragColor=vec4(.95,.97,1.,(1.-smoothstep(.4,1.,r))*.9*vA); }" }), n); for (let i = 0; i < n; i++) { tO.position.set(r() * 40, r() * 40, r() * 40); tO.rotation.set(0, 0, 0); tO.scale.setScalar(1); tO.updateMatrix(); vremeM.setMatrixAt(i, tO.matrix); } vremeM.frustumCulled = false; vremeM.renderOrder = 9; scene.add(vremeM); }

  /* ─── Semne în lume: ținta din taste, inelele coechipierilor ─── */
  const inel = (raza, gros, cul) => { const m = new THREE.Mesh(new THREE.TorusGeometry(raza, gros, 6, 36), new THREE.MeshBasicMaterial({ color: cul, transparent: true, opacity: 0.95, depthWrite: false })); m.visible = false; m.renderOrder = 7; scene.add(m); return m; };
  const tinta = inel(0.24, 0.022, 0xffd23c), punct = inel(0.05, 0.03, 0xffffff), vine = inel(0.30, 0.030, 0xff4a3d), inele = [0, 1, 2].map(() => { const m = inel(0.52, 0.03, 0xffd23c); m.rotation.x = Math.PI / 2; return m; }), semnMinge = inel(0.30, 0.016, 0xffffff); semnMinge.rotation.x = Math.PI / 2;

  /* ─── Jucătorii ─── */
  const matJ = lambert({}, { dupa: "{ vec3 v=normalize(cameraPosition-vLume); vec3 n=inverseTransformDirection(normal,viewMatrix); float m=pow(1.-max(dot(v,n),0.),3.); outgoingLight+=uCS*m*(.10+.9*max(dot(n,uSoare),0.))*.45+cer(vec3(n.x,abs(n.y),n.z))*m*.16; }" });
  const kituri = {}, rezerva = new Map(); let figuri = [], portarF = null, stareF = null;
  function ia(kit, v) { const k = `${kit.cheie}|${v}`; const l = rezerva.get(k); let f = l && l.pop(); if (!f) { f = new Jucator(kit, v, matJ); scene.add(f.afara); } f.afara.visible = true; f.kk = k; return f; }
  const lasa = (f) => { f.afara.visible = false; if (!rezerva.has(f.kk)) rezerva.set(f.kk, []); rezerva.get(f.kk).push(f); };
  /** ale mele: {c, model, id}; adversar: {scurt, tricou, sort, detaliu} */
  function echipe(meu, adv) {
    const p1 = "#29b6c9", p2 = ["#d8d23a", "#e2603a"][adv.tricou === "#e0a526" || adv.tricou === "#e8743b" ? 1 : 0]; Object.assign(kituri, { noi: { cheie: `noi-${meu.id}`, c: meu.c, model: meu.model, nr: { 0: 10 }, banda: "#f4efe4" }, noi2: { cheie: `noi2-${meu.id}`, c: meu.c, model: meu.model }, ei: { cheie: adv.scurt, c: [adv.tricou, adv.sort, adv.detaliu], model: (adv.scurt.charCodeAt(0) + adv.scurt.charCodeAt(1)) % 4, neam: adv.scurt }, pNoi: { cheie: `pn-${meu.id}`, c: [p1, "#17323a", "#f4efe4"], model: 0, portar: true, nr: { 1: 1 }, manusi: "#ffd23c" }, pEi: { cheie: `pe-${adv.scurt}`, c: [p2, "#22232b", "#17181d"], model: 0, portar: true, neam: adv.scurt, nr: { 1: 1 }, manusi: "#f6f6f2" } }); U.uEch.value.set(meu.c[0]); U.uAdv.value.set(adv.tricou);
  }
  const mingeCul = (c) => { cMinge.a.value.set(c[0]); cMinge.b.value.set(c[1]); };
  function puneFaza(J, tar) {
    figuri.forEach(lasa); if (portarF) lasa(portarF); figuri = J.oameni.map((a, i) => ia(a.rol === "erou" ? kituri.noi : a.rol === "coleg" ? kituri.noi2 : kituri.ei, a.rol === "erou" ? 0 : i + 1)); portarF = ia(J.aparare ? kituri.pNoi : kituri.pEi, 1); stareF = J; urma = []; U.uUmfla.value = 0; umflaV = 0; q0.identity(); U.uVant.value = clamp(0.35 + Math.hypot(J.med.vantX, J.med.vantZ) * 0.22, 0.3, 1.5); for (const s of steaguri) s.rotation.y = Math.atan2(J.med.vantZ || 0.3, J.med.vantX || 1) * -1; if (vremeM) vremeM.material.uniforms.uVx.value = J.med.vantX * 0.8;
    const b = J.minge; if (!tar) planteaza(J.aparare ? 0 : b.x * 0.4, J.aparare ? 10 : 0, J.aparare ? 0 : b.x * 1.03, J.aparare ? -1 : b.z + 5.5); fire.visible = !J.aparare || !mobil; U.uPla.value = J.aparare ? 0.34 : 1;
  }

  /* ─── Desenul ─── */
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), ax = new V3(), tmp = new V3(); let umflaV = 0, lat = 1, inalt = 1, scutur = 0, bucurie = 0;
  function eveniment(e) {
    if (e.tip === "plasa" || e.tip === "lateral") { U.uLovit.value.set(e.x, e.y, e.z); umflaV += clamp(e.forta * 0.55, 0, 9) * (e.tip === "lateral" ? -0.6 : 1); }
    const cul = iarna ? ["#ffffff", "#e6eef8"] : ploua ? ["#cfdde6", "#9fb4c0", "#4f7a3a"] : ["#6f9a3a", "#4f7a2a", "#8a6a3c"]; if (e.tip === "sut") arunca(iarna || ploua ? 34 : 16, e.x, 0.04, e.z, 2.3, cul, 0.018, 0.7); if (e.tip === "sol" && e.forta > 2) arunca(iarna || ploua ? 22 : 8, e.x, 0.03, e.z, 1.6, cul, 0.015, 0.5); if (e.tip === "bara") scutur = 0.10; if (e.tip === "gol") { scutur = 0.05; }
  }
  const confetti = (cul) => { for (let i = 0; i < (mobil ? 130 : 300); i++) arunca(1, (Math.random() - 0.5) * 13, 3.6 + Math.random() * 3.5, -1.8 + Math.random() * 7, 1.4, cul, 0.032, 2.6, 1.1, 0.5); };
  /** `S` e starea de desenat, `cc` camera (obiectul din vinclu.js), dt timpul scurs, ext: {tinta, final, tF, urma, mici} */
  function deseneaza(S, cc, dt, ext = {}) {
    U.uTimp.value += dt; bucurie += ((ext.bucurie || 0) - bucurie) * Math.min(1, dt * 4); U.uBuc.value = bucurie; const b = S.minge;
    umflaV += (-U.uUmfla.value * 130 - umflaV * 7) * dt; U.uUmfla.value = clamp(U.uUmfla.value + umflaV * dt, -0.7, 1.3);
    minge.position.set(b.x, b.y, b.z); const w = Math.hypot(b.wx, b.wy, b.wz); if (w > 0.1) { q1.setFromAxisAngle(ax.set(b.wx / w, b.wy / w, b.wz / w), w * dt); q0.premultiply(q1); } minge.quaternion.copy(q0); minge.scale.setScalar(ext.mingeMare || 1);
    S.oameni.forEach((a, i) => { if (!figuri[i]) return; animeaza(figuri[i], a, dt, ext.final || 0, ext.tF || 0); }); if (portarF) animeazaPortar(portarF, S.portar, dt, { gol: ext.golLuat || 0, prins: S.lipita === "portar" });
    // dâra: doar în zbor
    if (ext.zbor && !b.plasa) { urma.unshift([b.x, b.y, b.z]); if (urma.length > ND) urma.length = ND; } else if (urma.length && (ext.zbor || !ext.pauza)) urma.length = Math.max(0, urma.length - 2);
    for (let i = 0; i < ND; i++) { const p = urma[Math.min(i, urma.length - 1)] || [b.x, b.y, b.z], n = urma[Math.min(i + 1, urma.length - 1)] || p, f = 1 - i / Math.max(1, urma.length); ax.set(p[0] - n[0], p[1] - n[1], p[2] - n[2]); tmp.set(p[0] - cc.p.x, p[1] - cc.p.y, p[2] - cc.p.z).cross(ax).normalize().multiplyScalar(0.085 * f); if (!Number.isFinite(tmp.x)) tmp.set(0, 0, 0); dP.set([p[0] + tmp.x, p[1] + tmp.y, p[2] + tmp.z, p[0] - tmp.x, p[1] - tmp.y, p[2] - tmp.z], i * 6); dA[i * 2] = dA[i * 2 + 1] = i < urma.length ? f * f * 0.34 * treapta(0, 4, i) : 0; } dara.attributes.position.needsUpdate = dara.attributes.alfa.needsUpdate = true;
    part.forEach((o, i) => { if (o.v > 0) { o.v -= dt; o.vy -= o.g * dt; const fr = 1 - dt * (o.g < 3 ? 1.6 : 0.4); o.vx *= fr; o.vz *= fr; if (o.g < 3) o.vx += Math.sin(U.uTimp.value * 4 + o.f) * dt * 2; o.x += o.vx * dt; o.y = Math.max(0.01, o.y + o.vy * dt); o.z += o.vz * dt; pP.set([o.x, o.y, o.z], i * 3); pC.set([o.c.r, o.c.g, o.c.b], i * 3); pS[i] = o.m * Math.min(1, o.v * 3); } else pS[i] = 0; }); for (const k of ["position", "cul", "marime"]) gP.attributes[k].needsUpdate = true;
    // semnele
    const t = ext.tinta; tinta.visible = punct.visible = !!t; if (t) { for (const m of [tinta, punct]) { m.position.set(t.x, t.y, t.z); m.rotation.y = Math.atan2(cc.p.x - t.x, cc.p.z - t.z); } tinta.scale.setScalar(t.s || 1); }
    const vn = ext.vine; vine.visible = !!vn; if (vn) { vine.position.set(vn.x, vn.y, vn.z); vine.rotation.y = Math.PI; vine.scale.setScalar(1 + clamp(vn.t, 0, 1) * 1.7); }
    let k = 0; if (ext.inele) for (const a of S.oameni) if (a.rol === "coleg" && k < 3) { const m = inele[k++]; m.visible = true; m.position.set(a.x, 0.04, a.z); m.scale.setScalar(1 + 0.08 * Math.sin(U.uTimp.value * 4 + k)); } for (; k < 3; k++) inele[k].visible = false;
    semnMinge.visible = !!ext.semn; if (ext.semn) { semnMinge.position.set(b.x, 0.03, b.z); semnMinge.scale.setScalar(1 + 0.12 * Math.sin(U.uTimp.value * 5)); }
    // camera și umbrele
    scutur = Math.max(0, scutur - dt * 0.25); const sc = opt.redus ? 0 : scutur * Math.sin(U.uTimp.value * 70); cam.position.set(cc.p.x + sc * 0.4, cc.p.y + sc, cc.p.z); cam.up.set(0, 1, 0); cam.lookAt(cc.p.x + cc.f[0] * 10 + sc * 0.4, cc.p.y + cc.f[1] * 10 + sc, cc.p.z + cc.f[2] * 10); const fov = Math.atan(cc.tv) * 360 / Math.PI; if (Math.abs(cam.fov - fov) > 1e-3 || Math.abs(cam.aspect - lat / inalt) > 1e-4) { cam.fov = fov; cam.aspect = lat / inalt; cam.updateProjectionMatrix(); }
    const fx = clamp(b.x * 0.5, -12, 12), fz = ext.centruUmbra ?? clamp(b.z * 0.5, 0, 13); soare.target.position.set(fx, 0, fz); soare.position.set(fx + dirS.x * 70, Math.max(14, dirS.y * 70), fz + dirS.z * 70); cerM.position.copy(cam.position); renderer.render(scene, cam);
  }
  function dimensiune(w, h, dpr) { lat = w; inalt = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); uPx.value = h * dpr * 1.2; }
  function elibereaza() { soare.shadow.map?.dispose(); soare.dispose(); const vaz = new Set(); scene.traverse((o) => { if (o.geometry && !vaz.has(o.geometry)) { vaz.add(o.geometry); o.geometry.dispose(); } if (o.material && !vaz.has(o.material)) { vaz.add(o.material); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
  return { renderer, cupa, puneFaza, deseneaza, dimensiune, echipe, mingeCul, eveniment, confetti, elibereaza, faraUmbre: () => { renderer.shadowMap.enabled = false; soare.castShadow = false; }, info: () => ({ ...renderer.info.render, public: nPublic }), plasaVizibila: (v) => { U.uPla.value = v; }, vestiar: (v) => { portarF.afara.visible = !v; figuri.forEach((f, i) => { if (i) f.afara.visible = !v; }); }, figura: () => figuri[0], stare: () => stareF };
}

