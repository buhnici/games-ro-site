// ==== 2048 — smalțul plăcilor și focul (v1, 24.12.2026) ====
// Texturile și materialul plăcilor. Culoarea trece prin tabelul de culoare al randării din Blender (AgX), chiar în shader: ce iese de aici e deja
// imagine de ecran, la fel ca decorul. De aceea scena lucrează cu `outputColorSpace` liniar și fără altă curbă de ton.
import * as T from "../lib/three-grafica-1.js";
import { FUND, INTERIOR, RES, DOUA, MAXIM, lipeste } from "./2048-cadru.js?v=1";

const f = (x, n = 4) => x.toFixed(n), STOP = [-10, 6.5], LUMINA_MAX = 1.6 * 0.997844693, PANTA = 0.7;
/** Fereastra din tavan, așa cum se oglindește în smalț: o desenează materialul, cu paralaxă, fiindcă e aproape. */
const LUMINATOR = { centru: [-0.807167172, 3.0621376, 5.09625292], s: [-0.966970146, -0.254889578, 0], t: [0.216496989, -0.821320772, 0.527789056], jum: [0.240984894, 0.345957823], putere: 1.5 };
/** Fereastra se oglindește în valurile mari ale smalțului (treapta de detaliu 2,6 a hărții), nu în toate asperitățile: altfel se rupe în petice. */
const NETED = 2.6;
/** Pe glazurile de ton mijlociu, cu cifra închisă, aceeași oglindire ar albi cifra: acolo e mai slabă. */
const GEAM = { 4: 0.6, 8: 0.45, 16: 0.2, 32: 0.7, 64: 0.3, 128: 0.5, 8192: 0.6 };

/* ─── Bucăți de shader folosite și de scenă ─── */
/** Obiectivul și filmul din imaginea Cycles: marginile cu până la 17% mai închise și granulația. `uSeara` = culoarea luminii rămase (1 = ziua plină) și cât se mai închid marginile: la momentul 2048 și la final. */
export const GLSL_FINIS = `
uniform vec2 uEcran; uniform sampler2D uGran; uniform vec4 uSeara;
vec3 finis(vec3 c, float ales){ vec2 q=gl_FragCoord.xy/uEcran*2.-1.; float v=min(dot(q,q)*.5,1.); c*=1.-.17*v*sqrt(v); c*=mix(vec3(1.),uSeara.rgb*(1.-uSeara.w*smoothstep(0.,.75,v)),1.-ales); float z=texelFetch(uGran,ivec2(gl_FragCoord.xy)&255,0).r*8.-4.; return c+z*.0075*(1.-.5*dot(c,vec3(.3333))); }`;
/** Unda de căldură: împinge imaginea spre exterior, pe un inel care crește. Decorul o citește în pixel, plăcile în vârf, deci se îndoaie împreună. */
export const GLSL_UNDA = `
uniform vec4 uUnde[3]; uniform vec2 uAsp;
vec2 unda(vec2 p){ vec2 o=vec2(0.); for(int i=0;i<3;i++){ if(uUnde[i].w==0.) continue; vec2 d=(p-uUnde[i].xy)*vec2(uAsp.x,1.); float l=length(d),k=(l-uUnde[i].z)/uAsp.y; o+=d/max(l,1e-4)*k*exp(-k*k)*uUnde[i].w; } return o/vec2(uAsp.x,1.); }`;
/** Lumina scenei: `k` = momentul 2048 (se lasă seara), `f` = finalul partidei (lumina scade, dar rămâne caldă). Întoarce [r, g, b, cât se închid marginile]. */
export const lumina = (k, f) => [...[[0.34, 0.80], [0.36, 0.755], [0.42, 0.70]].map(([a, b]) => (1 + (a - 1) * k) * (1 + (b - 1) * f)), 0.46 * f * (1 - k)];
export const GLSL_ZG = `
float hz(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float zgm(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y); }`;

const CAP = `
uniform sampler2D tLut,tLumina; uniform vec3 uLc,uLs,uLt; uniform vec2 uLj; uniform vec4 uFocuri[4]; uniform float uNrF; uniform vec4 uFoc; uniform float uAles; uniform vec2 uFel; varying vec3 vLume; vec3 gGeam=vec3(0.,0.,1.);
${GLSL_FINIS}${GLSL_ZG}
vec3 privire(vec3 c){ vec3 s=clamp((log2(max(c,vec3(1e-7)))-(${f(STOP[0], 1)}))/${f(STOP[1] - STOP[0], 1)},0.,1.)*31.; float z=floor(min(s.b,30.)); vec2 u=vec2((s.r+.5)/1024.,(s.g+.5)/32.); return mix(texture2D(tLut,u+vec2(z/32.,0)).rgb,texture2D(tLut,u+vec2((z+1.)/32.,0)).rgb,s.b-z); }
float dunga(float x,float c,float l,float m){ return (1.-smoothstep(l-m,l+m,abs(x-c)))*min(1.,l/m*1.5); }
vec3 luminator(vec3 p,vec3 r){ vec3 n=normalize(uLc); float d=max(dot(r,n),.2); vec3 h=p+r*dot(uLc-p,n)/d-uLc; vec2 u=vec2(dot(h,uLs),dot(h,uLt))/uLj*.5+.5,m=clamp(fwidth(u)*1.1,vec2(.11),vec2(1.5));
 vec2 a=smoothstep(-m,m,u)*smoothstep(-m,m,1.-u); float b=max(dunga(u.x,.5,.03,m.x),max(dunga(u.y,.34,.018,m.y),dunga(u.y,.67,.018,m.y))); return vec3(.8,.9,1.)*(.72+.42*clamp(u.y,0.,1.))*${f(LUMINATOR.putere, 2)}*a.x*a.y*(1.-.75*b); }
/* focul: uFoc = (frontul 0–1 dinspre margini spre mijloc, căldura, rolul: 1 placa veche / 2 placa nouă, sămânța) */
float gFront=0.,gCald=0.; vec2 gTopit=vec2(0.);
void arde(vec2 u){ if(uFoc.z<.5) return; vec2 q=abs(u-.5)*2.; q*=q; q*=q; float ed=1.-pow(q.x+q.y,.25), n=zgm(u*6.+uFoc.w)*.62+zgm(u*15.-uFoc.w)*.38, r=ed+(n-.5)*.42-(uFoc.x*1.46-.24);
 if(uFoc.z<1.5?r<0.:r>=0.) discard; gFront=exp(-r*r*170.); gCald=uFoc.z<1.5?exp(-r*3.6)*.66+uFoc.x*.22:exp(r*2.6)*.72; gCald=min(1.,gCald+gFront*.42)*uFoc.y; gTopit=(vec2(zgm(u*9.+uFoc.w*3.),zgm(u*9.+uFoc.w*5.+7.))-.5)*.075*(gFront+.25)*uFoc.y; }`;

/** Imagine decodată în afara firului principal; pe browserele fără opțiunile acestea, ca <img>. */
async function imagine(url, intoarsa) {
  try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return await createImageBitmap(await r.blob(), { imageOrientation: intoarsa ? "flipY" : "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
  catch (e) { const i = new Image(); i.crossOrigin = "anonymous"; i.src = url; try { await i.decode(); } catch { throw e; } return i; }
}
/** Textură din fișier. `srgb` = culoare; altfel numere. `intoarsa` = rândul de jos primul, ca UV-urile (tabelul de culoare se citește cu rândul de sus primul). */
export async function textura(url, { srgb = false, mip = true, repeta = T.ClampToEdgeWrapping, intoarsa = true } = {}) {
  return dinImagine(await imagine(url, intoarsa), { srgb, mip, repeta, intoarsa });
}
function dinImagine(i, { srgb = false, mip = true, repeta = T.ClampToEdgeWrapping, intoarsa = true } = {}) {
  const t = new T.Texture(i); t.flipY = intoarsa && !(typeof ImageBitmap !== "undefined" && i instanceof ImageBitmap); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = repeta;
  t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

/** Decorul: fotografia ca atare sau, pe ecranele foarte înalte ori foarte late, cu masa prelungită la capete. */
export async function fotografie(im) {
  const o = { repeta: T.MirroredRepeatWrapping }; if (!im.margini) return textura(RES + im.fisier, o);
  const parti = await Promise.all([imagine(RES + im.fisier, false), imagine(RES + im.margini, false).catch(() => null)]), t = dinImagine(lipeste(im, ...parti), o); for (const p of parti) p?.close?.(); return t;
}

/** Culorile plăcilor provizorii: glazura și cifra. Se văd numai dacă o textură nu a ajuns la timp sau nu mai ajunge deloc. */
const PROVIZORIU = { 2: ["#e4e6ea", "#27479a"], 4: ["#c9ddd2", "#1c4238"], 8: ["#62bcc8", "#143c5e"], 16: ["#b9832a", "#3a2412"], 32: ["#4a7bc0", "#f2efe4"], 64: ["#a8402c", "#f2ece0"], 128: ["#5d4a70", "#f0ece6"], 256: ["#23582c", "#f0f0e2"], 512: ["#5a3014", "#f2ece0"], 1024: ["#141f42", "#f0ece0"], 2048: ["#4c1216", "#f0d9a0"] };

export async function creeazaSmalt(renderer, U) {
  const [lut, lumina] = await Promise.all([textura(RES + "lut.webp", { mip: false, intoarsa: false }), textura(RES + "lumina.png", { mip: false })]);
  const V = (a) => new T.Vector3(...a), comune = { ...U, tLut: { value: lut }, tLumina: { value: lumina }, uLc: { value: V(LUMINATOR.centru) }, uLs: { value: V(LUMINATOR.s) }, uLt: { value: V(LUMINATOR.t) }, uLj: { value: new T.Vector2(...LUMINATOR.jum) } };
  const punct = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; }, plat = punct(128, 128, 255), panta0 = punct(128, 128, 128), strat0 = punct(255, 110, 0);
  const seturi = new Map(), provizorii = new Map(), cheie = (v, k) => `${Math.min(v, MAXIM)}_${DOUA.has(v) ? k : 0}`;

  function provizoriu(v) {
    if (provizorii.has(v)) return provizorii.get(v);
    const c = document.createElement("canvas"), g = c.getContext("2d"), n = 256, [fond, cifra] = PROVIZORIU[v] || ["#1c211c", "#e9cf8a"]; c.width = c.height = n; g.fillStyle = fond; g.fillRect(0, 0, n, n); g.fillStyle = cifra; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `700 ${[0, 130, 118, 92, 72, 58, 48][String(v).length]}px Georgia, "Times New Roman", serif`; g.fillText(v, n / 2, n * 0.53); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const s = { map, n: plat, s: panta0, a: strat0, provizoriu: true }; provizorii.set(v, s); return s;
  }
  /** Cere texturile unei plăci; promisiunea se încheie când sunt pe placa grafică. O cerere picată se poate relua. */
  function cere(v, k = 0) {
    const c = cheie(v, k); let e = seturi.get(c); if (e) return e.gata;
    e = { set: null }; seturi.set(c, e); const [val, vari] = c.split("_"), baza = `${RES}p_${val}${vari === "1" ? "_1" : ""}_`;
    e.gata = Promise.all([textura(baza + "c.webp", { srgb: true }), textura(baza + "n.webp"), textura(baza + "s.webp"), textura(baza + "a.webp")]).then(async ([map, n, s, a]) => {
      for (const t of [map, n, s, a]) { renderer.initTexture(t); await new Promise((r) => setTimeout(r)); } e.set = { map, n, s, a }; return true;
    }).catch((x) => { console.warn(`Placa ${val} nu s-a încărcat: ${x.message}`); setTimeout(() => seturi.delete(c), 4000); return false; });
    return e.gata;
  }
  const are = (v, k = 0) => !!seturi.get(cheie(v, k))?.set;
  /** Texturile plăcii, oricum ar fi: varianta ei, cealaltă variantă sau una provizorie desenată pe loc. */
  const setul = (v, k) => seturi.get(cheie(v, k))?.set || seturi.get(cheie(v, 1 - k))?.set || seturi.get(cheie(v, 0))?.set || provizoriu(v);
  function imbraca(m, v, k) { const s = setul(v, k); m.map = s.map; m.normalMap = s.n; m.clearcoatNormalMap = s.s; m.roughnessMap = m.metalnessMap = m.clearcoatMap = s.a; m.userData.set = s; m.userData.v = v; m.userData.k = k; m.userData.u.uFel.value.y = GEAM[v] ?? 1; return s; }
  /** Placa poartă o textură provizorie și între timp a venit cea bună? O placă întreagă nu își mai schimbă fața cât trăiește, nici când sosește varianta ei. */
  const improspateaza = (m) => { if (m.userData.set.provizoriu && setul(m.userData.v, m.userData.k) !== m.userData.set) { imbraca(m, m.userData.v, m.userData.k); return true; } return false; };

  function material() {
    const m = new T.MeshPhysicalMaterial({ map: plat, normalMap: plat, clearcoatNormalMap: panta0, roughnessMap: strat0, metalnessMap: strat0, clearcoatMap: strat0, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.055, specularIntensity: 0.1, transparent: true });
    const u = (m.userData.u = { uFoc: { value: new T.Vector4(0, 0, 0, 0) }, uAles: { value: 0 }, uFel: { value: new T.Vector2(0, 1) } });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, comune, u);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vLume;${GLSL_UNDA}`).replace("#include <fog_vertex>", "#include <fog_vertex>\nvLume=(modelMatrix*vec4(transformed,1.)).xyz; gl_Position.xy+=unda(gl_Position.xy/gl_Position.w)*gl_Position.w;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${CAP}`)
        .replace("#include <map_fragment>", "arde(vMapUv); diffuseColor*=texture2D(map,vMapUv+gTopit); diffuseColor.rgb*=1.+.17*(zgm(vMapUv*2.3+uFel.x)*.65+zgm(vMapUv*5.7-uFel.x)*.35-.5);")   // smalțul se adună altfel pe fiecare exemplar
        .replace("#include <emissivemap_fragment>", "if(uFoc.z>.5){ float t=gCald; totalEmissiveRadiance+=vec3(2.5,.40,.02)*t*t+vec3(2.0,1.05,.16)*pow(t,8.); diffuseColor.rgb*=1.-.80*min(t,1.); }")
        .replace("#include <clearcoat_normal_fragment_maps>", `vec2 pa=texture2D(clearcoatNormalMap,vClearcoatNormalMapUv).xy*2.-1.; pa=pa*abs(pa)*${f(PANTA, 2)}*(1.-.7*min(gCald,1.))+gTopit*2.4; clearcoatNormal=normalize(tbn2*vec3(-pa,1.));
        vec2 pl=textureLod(clearcoatNormalMap,vClearcoatNormalMapUv,${f(NETED, 1)}).xy*2.-1.; gGeam=normalize(tbn2*vec3(-pl*abs(pl)*${f(PANTA * 0.8, 2)}-gTopit*2.4,1.));`)
        .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        float jos=mix(.30,1.,smoothstep(0.,.0095,vLume.z-${f(FUND)})),cad=jos*${f(LUMINA_MAX)}*texture2D(tLumina,vLume.xy/${f(2 * INTERIOR, 5)}+.5).r;
        irradiance*=cad; clearcoatRadiance*=1.16*jos*jos; clearcoatRadiance+=1.16*uFel.y*luminator(vLume,inverseTransformDirection(reflect(-geometryViewDir,gGeam),viewMatrix));
        if(uNrF>.5&&uFoc.z<.5){ vec3 nl=inverseTransformDirection(geometryNormal,viewMatrix),rl=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix); for(int i=0;i<4;i++){ vec3 d=uFocuri[i].xyz-vLume; float l=dot(d,d); vec3 e=d/sqrt(l); irradiance+=vec3(1.,.36,.08)*uFocuri[i].w*max(dot(nl,e)+.12,0.)/(l+.0009); clearcoatRadiance+=vec3(1.,.42,.12)*uFocuri[i].w*pow(max(dot(rl,e),0.),40.)/(l+.004)*1.6; } }`)
        .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb=finis(privire(gl_FragColor.rgb),uAles);").replace("#include <colorspace_fragment>", "");
    };
    m.customProgramCacheKey = () => "smalt-2"; return m;
  }
  return { cere, are, imbraca, improspateaza, material, elibereaza() { for (const e of seturi.values()) if (e.set) for (const t of [e.set.map, e.set.n, e.set.s, e.set.a]) { t.dispose(); t.image?.close?.(); } for (const s of provizorii.values()) s.map.dispose(); } };
}

/** Cele trei plase ale plăcilor: margini puțin diferite, același UV. */
export async function plase() {
  const r = await fetch(RES + "placa.bin"); if (!r.ok) throw new Error(`placa.bin: ${r.status}`); const bin = await r.arrayBuffer(), n = 2280, ni = 13110;
  return [0, 49020, 98040].map((la) => {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(Float32Array.from(new Int16Array(bin, la, n * 3), (v) => v * 2e-6), 3)); g.setAttribute("uv", new T.BufferAttribute(new Uint16Array(bin, la + n * 6, n * 2), 2, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bin, la + n * 10, ni), 1)); g.computeVertexNormals(); return g;
  });
}
export async function mediu(renderer) {
  const eq = await new T.HDRLoader().loadAsync(RES + "mediu.hdr"); eq.mapping = T.EquirectangularReflectionMapping; const p = new T.PMREMGenerator(renderer), t = p.fromEquirectangular(eq).texture; p.dispose(); eq.dispose(); return t;
}
