// ==== Stack Tower — grinda, funia și lumina lor (v1, 24.12.2026) ====
// Grinda e cea din fabrica/grafica/blender/stack-tower_piese.py și _lemn.py (varianta `usor`): sub 1.500 de triunghiuri, cu relieful în textură și muchiile tocite în geometrie.
// Umbrele nu vin dintr-o hartă de umbre: turnul e o stivă de cutii drepte, deci umbra soarelui, întunericul din rosturi și umbra bucății de sus se socotesc direct în shader. Nu lipsesc pe nicio treaptă de calitate.
// Coordonatele sunt cele din Blender: x spre dreapta, y în adâncime (0 = fața turnului), z în sus, în metri. `uPV` face trecerea la ecran.
import { ADANC, INALT, APARAT, PAMANT, xM } from "./stack-tower-cadru.js?v=1";

const LUNG = 3, NF = 307, NH = 1024, NS = 410;                  // foaia de lemn: 3 m lungime; rândurile: fața A, fața B, partea de sus
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const has = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return (((h ^ (h >>> 16)) >>> 0) / 2147483648) - 1; };
/** Zgomot neted de valori, în [-1, 1]. */
function zg(x, y, z, s) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = (t) => t * t * t * (t * (t * 6 - 15) + 10), a = u(x - X), b = u(y - Y), c = u(z - Z), l = (p, q, t) => p + (q - p) * t, h = (i, j, k) => has(X + i, Y + j, Z + k, s);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), a), l(h(0, 1, 0), h(1, 1, 0), a), b), l(l(h(0, 0, 1), h(1, 0, 1), a), l(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
const fbm = (x, y, z, s) => (zg(x, y, z, s) + 0.5 * zg(x * 2, y * 2, z * 2, s + 17) + 0.25 * zg(x * 4, y * 4, z * 4, s + 34)) / 1.75;

/**
 * Geometria unei bucăți [x0, x1] (metri) tăiate din grinda [m0, m1]. Originea ei e mijlocul bucății, jos, la fața turnului.
 * `u0` = de unde din foaia de lemn începe grinda (0…1), `proaspat` = [stânga, dreapta]: capete abia tăiate, cu muchia vie.
 * Desenul rămâne lipit de grinda-mamă, deci bucata rămasă și cea retezată se continuă una pe alta.
 */
export function geometrie(T, { m0, m1, x0, x1, u0 = 0, oglinda = false, fata = 0, proaspat = [false, false], samanta = 1, tocit = 0 }) {
  const a = x0 - m0, b = x1 - m0, L = m1 - m0, A = ADANC, H = INALT, start = u0 * Math.max(0, LUNG - L - 0.02), mij = (a + b) / 2, S = Math.floor(samanta * 997) + 1;
  const n = Math.max(4, Math.ceil((b - a) / 0.085)), X = [a, a + 0.005, a + 0.014]; for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; if (x > a + 0.022 && x < b - 0.022) X.push(x); } X.push(b - 0.014, b - 0.005, b);
  const Y = [0, 0.005, 0.014, 0.25, 0.55, A - 0.014, A], Z = [0, 0.005, 0.014, 0.1, 0.2, H - 0.014, H - 0.005, H], poz = [], nor = [], uv = [], fel = [], idx = [];
  const raza = (x, y, z) => {
    let r = 0.0042 + 0.0026 * zg(x * 7, y * 9, z * 9, S) + 0.012 * sm(0.38, 0.85, fbm(x * 9 + 3, y * 13, z * 13, S + 3)) + 0.02 * sm(0.42, 0.8, fbm(x * 1.7 + 9, y * 5, z * 6, S + 7));
    if (proaspat[0]) r *= 1 - 0.78 * (1 - sm(0, 0.025, x - a)); if (proaspat[1]) r *= 1 - 0.78 * (1 - sm(0, 0.025, b - x)); return Math.min(Math.max(0.0012, r * 0.8, tocit), 0.032, (b - a) * 0.3);
  };
  /** Barda nu lasă muchii drepte: de-a lungul lor sunt scobituri late, nepotrivite cu ale vecinei. Numai înăuntru, deci grinda nu trece niciodată de lățimea ei din reguli. */
  const barda = (x, y, z) => { const v = zg(x * 5.2, z * 3 + 0.5, y * 2, S + 21), w = zg(x * 12.5, z * 3 + 0.5, y * 2, S + 22); return -0.0075 * v * v - 0.0035 * Math.max(0, w); };
  const varf = (x, y, z, f) => {                                // rotunjirea: colțul cutiei tras spre o sferă de rază r, apoi valurile feței
    const r = raza(x, y, z), qx = Math.min(b - r, Math.max(a + r, x)), qy = Math.min(A - r, Math.max(r, y)), qz = Math.min(H - r, Math.max(r, z)); let dx = x - qx, dy = y - qy, dz = z - qz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    const wx = dx * dx, wy = dy * dy, wz = dz * dz, jos = 0.0026 * zg(x * 2.3, y * 2, dz > 0 ? 1.5 : 0.5, S + 5) - 0.002 - 0.0016 * Math.abs(zg(x * 11, y * 9, dz > 0 ? 1.5 : 0.5, S + 6)), muchie = Math.min(y, A - y) < 0.02 ? 1 : 0.35, h = wz * (jos + muchie * barda(x, y > A / 2 ? 1 : 0, dz > 0 ? 1 : 0)) - 0.0022 * wy * (1 - zg(x * 1.1, z * 2, 0.5, S + 8)) + wx * (0.0035 * zg(y * 3, z * 5, dx > 0 ? 1.5 : 0.5, S + 2) - 0.004 * zg(y * 2, z * 9, dx > 0 ? 1.5 : 0.5, S + 23) ** 2);
    poz.push(qx + dx * (r + h) - mij, qy + dy * (r + h), qz + dz * (r + h)); nor.push(dx, dy, dz); fel.push(f);
    let u = start + x; if (oglinda) u = LUNG - u; const rand = (v) => Math.min(NH - 1.4, Math.max(1.4, v)) / NH, margine = (v, jo, su) => rand(Math.min(su - 1.6, Math.max(jo + 1.6, v)));   // rândurile vecine din foaie nu se amestecă la margine
    if (f === 2) uv.push(1 - y / A, z / H); else if (f === 3) uv.push(y / A, z / H);
    else uv.push(u / LUNG, f === 0 ? margine((fata + z / H) * NF, fata * NF, (fata + 1) * NF) : f === 1 ? margine((1 - fata + z / H) * NF, (1 - fata) * NF, (2 - fata) * NF) : margine(2 * NF + (f === 5 ? y / A : 1 - y / A) * NS, 2 * NF, NH));
  };
  /** O față: grila P × Q; `inv` întoarce triunghiurile spre afară. */
  const fata_ = (P, Q, f, pune, inv) => { const de = poz.length / 3, p = P.length; for (const q of Q) for (const x of P) varf(...pune(x, q), f); for (let j = 0; j + 1 < Q.length; j++) for (let i = 0; i + 1 < p; i++) { const k = de + j * p + i; if (inv) idx.push(k, k + p, k + 1, k + 1, k + p, k + p + 1); else idx.push(k, k + 1, k + p, k + 1, k + p + 1, k + p); } };
  fata_(X, Z, 0, (x, z) => [x, 0, z], false); fata_(X, Z, 1, (x, z) => [x, A, z], true); fata_(Y, Z, 2, (y, z) => [a, y, z], true); fata_(Y, Z, 3, (y, z) => [b, y, z], false); fata_(X, Y, 4, (x, y) => [x, y, 0], true); fata_(X, Y, 5, (x, y) => [x, y, H], false);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(poz, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setAttribute("fel", new T.Float32BufferAttribute(fel, 1)); g.setIndex(idx); return g;
}

/* ─── Lumina ─── */
/** Cerul fotografiat, ca armonice sferice (stack-tower_export.py, ce=lumina), în lumină liniară. */
const CER = [[4.6876, 4.2217, 4.5264], [1.8623, 1.428, 1.1281], [1.0682, 1.0767, 1.3462], [3.2101, 2.661, 2.4184], [2.4743, 1.9198, 1.5468], [0.1923, 0.1667, 0.1598], [-2.0983, -1.5644, -1.1301], [0.2537, 0.2487, 0.292], [1.058, 0.9477, 0.8895]];
const JOS = { az: 50, el: 26, putere: 8, culoare: [1, 0.72, 0.44] }, SUS = { az: 52, el: 15, putere: 7, culoare: [1, 0.58, 0.32] };
/** Uniformele comune ale tuturor lucrurilor luminate: aceleași obiecte la fiecare material, deci se schimbă o singură dată pe cadru. */
export const lumini = (T, lut) => ({ uPV: { value: new T.Matrix4() }, uOchi: { value: new T.Vector3() }, uSoare: { value: new T.Vector3() }, uSoareC: { value: new T.Vector3() }, uCer: { value: CER.map((c) => new T.Vector3(...c)) }, uRece: { value: 0 }, uNoapte: { value: 0 }, uLut: { value: lut }, uNrJos: { value: 0 }, uJosA: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, uJosB: { value: Array.from({ length: 16 }, () => new T.Vector4()) }, uCadeA: { value: new T.Vector4() }, uCadeB: { value: new T.Vector2(1, 0) } });
/** Bucățile căzute sau aproape de iarbă, pentru umbrele de pe pământ și dintre ele, și cea care cade acum prin fața turnului. */
export function umbre(U, jos, cade) {
  const n = Math.min(16, jos.length); U.uNrJos.value = n; for (let i = 0; i < n; i++) { const b = jos[i]; U.uJosA.value[i].set(b.x, b.y, b.hx, b.hy); U.uJosB.value[i].set(Math.cos(b.q), Math.sin(b.q), b.z0, b.z1); }
  if (cade) { U.uCadeA.value.set(cade.p[0], cade.p[1] + ADANC / 2, cade.p[2], cade.w / 2); U.uCadeB.value.set(Math.cos(cade.u[1]), Math.sin(cade.u[1])); } else U.uCadeA.value.set(0, 0, 0, 0);
}
/** Umbra și întunericul de sub bucățile căzute. Același cod pe iarbă (în stratul din spate) și pe bucățile vecine. */
export const CAZUTE = /* glsl */ `
uniform int uNrJos; uniform vec4 uJosA[16], uJosB[16];
/* cât soare ajunge în p; eu = numărul propriei cutii, -1 pe iarbă */
float soareJos(vec3 p, vec3 s, int eu){
  float u = 1.; for (int i = 0; i < 16; i++) { if (i >= uNrJos) break; if (i == eu) continue; vec4 a = uJosA[i], b = uJosB[i]; vec2 d = p.xy - a.xy; float rz = a.z + a.w + max(b.w - p.z, 0.) * 2.2; if (dot(d, d) > rz * rz) continue;
    vec3 q = vec3(d.x * b.x + d.y * b.y, d.y * b.x - d.x * b.y, p.z), r = vec3(s.x * b.x + s.y * b.y, s.y * b.x - s.x * b.y, s.z), t0 = (vec3(-a.z, -a.w, b.z) - q) / r, t1 = (vec3(a.z, a.w, b.w) - q) / r, m0 = min(t0, t1), m1 = max(t0, t1); float n = max(max(max(m0.x, m0.y), m0.z), 0.), f = min(min(m1.x, m1.y), m1.z);
    u = min(u, 1. - smoothstep(-.006 - .05 * n, .016 + .09 * n, f - n)); } return u;
}
/* cât cer se vede din iarbă lângă bucăți: o dungă îngustă și foarte închisă la atingere, apoi una largă și slabă */
float cerJos(vec2 p, float sol){
  float u = 1.; for (int i = 0; i < 16; i++) { if (i >= uNrJos) break; vec4 a = uJosA[i], b = uJosB[i]; vec2 d = p - a.xy; float rz = a.z + a.w + .5; if (dot(d, d) > rz * rz) continue; vec2 q = vec2(d.x * b.x + d.y * b.y, d.y * b.x - d.x * b.y); float e = length(max(abs(q) - a.zw, 0.)), h = max(0., b.z - sol); u *= 1. - (.60 * exp(-e / .024) + .26 * exp(-e / .16)) * exp(-h / .16); } return u;
}
`;
/** Lumina de la înălțimea la care e aparatul: `k` = 0 în livadă, 1 deasupra norilor. */
export function lumineaza(U, { sus: k, noapte }, s) {
  const m = (a, b) => a + (b - a) * k, az = (m(JOS.az, SUS.az) * Math.PI) / 180, el = (m(JOS.el, SUS.el) * Math.PI) / 180, p = m(JOS.putere, SUS.putere);
  U.uSoare.value.set(-Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)); U.uSoareC.value.set(...[0, 1, 2].map((i) => p * m(JOS.culoare[i], SUS.culoare[i]))); U.uRece.value = k > 0.3 ? k : 0; U.uNoapte.value = noapte; U.uOchi.value.set(APARAT.x, -APARAT.fata, APARAT.z + s);
}

export const LUMINA = /* glsl */ `
precision highp float; precision highp int;
uniform vec3 uOchi, uSoare, uSoareC, uCer[9]; uniform float uRece, uNoapte; uniform sampler2D uLut;
const float PI = 3.14159265;
float has(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float zg(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(has(i), has(i + vec2(1, 0)), f.x), mix(has(i + vec2(0, 1)), has(i + vec2(1, 1)), f.x), f.y); }
/* cât primește o suprafață cu normala n de la cer; dincolo de nori, și lumina rece întoarsă de ei de dedesubt și din dreapta */
vec3 cerul(vec3 n){
  vec3 e = .282095 * PI * uCer[0] + 2.094395 * .488603 * (uCer[1] * n.y + uCer[2] * n.z + uCer[3] * n.x) + .785398 * (1.092548 * (uCer[4] * n.x * n.y + uCer[5] * n.y * n.z + uCer[7] * n.x * n.z) + .315392 * uCer[6] * (3. * n.z * n.z - 1.) + .546274 * uCer[8] * (n.x * n.x - n.y * n.y));
  return max(e, 0.) * .42 + uRece * vec3(.60, .70, 1.) * (1.55 * (.5 - .5 * n.z) * (1. - .35 * n.y) + 1.15 * max(0., n.x));
}
/* stratul de lumină -> ecran: aceeași curbă AgX ca a straturilor, din tabel */
vec3 developeaza(vec3 c){
  vec3 q = clamp((log2(max(c, vec3(1e-6))) + 9.) / 13.5, 0., 1.) * 31.; float b = min(floor(q.b), 30.); vec2 p = vec2((q.r + .5) / 1024., (q.g + .5) / 32.);
  return mix(texture2D(uLut, p + vec2(b / 32., 0.)).rgb, texture2D(uLut, p + vec2((b + 1.) / 32., 0.)).rgb, q.b - b);
}
vec3 lumineaza(vec3 alb, vec3 n, vec3 v, float rug, float f0, float soare, float cer){
  float nl = max(dot(n, uSoare), 0.), nv = max(dot(n, v), .05), a = rug * rug, a2 = a * a; vec3 h = normalize(uSoare + v); float nh = max(dot(n, h), 0.), d = nh * nh * (a2 - 1.) + 1., k = a * .5, f = f0 + (1. - f0) * pow(1. - max(dot(v, h), 0.), 5.);
  float sp = a2 / (PI * d * d) * f * .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k)); vec4 r = rug * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a4 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y, fc = f0 * (-1.04 * a4 + r.z) + 1.04 * a4 + r.w + .11 * pow(1. - nv, 5.) * (1.2 - rug);
  return (alb / PI * (1. - fc) + sp) * uSoareC * nl * soare + (alb / PI * cerul(n) + fc / PI * cerul(reflect(-v, n))) * cer;
}
vec3 spreEcran(vec3 c){ return developeaza(c) * (1. - .35 * uNoapte); }
`;
const VARF = /* glsl */ `
attribute float fel; uniform mat4 uPV; varying vec3 vP, vL, vN, vT, vB; varying vec2 vUv; varying float vF; uniform float uOg;
void main(){
  vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vL = position; mat3 m = mat3(modelMatrix); vN = m * normal; vUv = uv; vF = fel; bool cap = fel > 1.5 && fel < 3.5;
  vT = m * (cap ? vec3(0., fel < 2.5 ? -1. : 1., 0.) : vec3(uOg, 0., 0.)); vB = m * (fel > 4.5 ? vec3(0., 1., 0.) : fel > 3.5 ? vec3(0., -1., 0.) : vec3(0., 0., 1.)); gl_Position = uPV * p;
}`;
const LEMN = LUMINA + /* glsl */ `
varying vec3 vP, vL, vN, vT, vB; varying vec2 vUv; varying float vF;
uniform sampler2D tCuloare, tNormale, tDate, tCapete, tCapeteN; uniform vec2 uCap; uniform float uLat, uInalt, uProaspat[2], uRupt; uniform vec4 uCutii[4]; uniform vec4 uSub; uniform vec4 uSemne; uniform float uDeschis, uSamanta, uCrapa, uGol; uniform int uNrCreion; uniform vec4 uCreion[8]; uniform float uCapat; uniform int uEu; uniform vec4 uScoaba, uCadeA; uniform vec2 uCadeB;
` + CAZUTE + /* glsl */ `
/* cutiile turnului: x0, x1, cât iese în față, z de jos. Umbra unei cutii pe punctul p, spre soare. */
float umbra(vec3 p, vec4 c){
  if (c.y <= c.x) return 1.; vec3 a = (vec3(c.x, c.z, c.w) - p) / uSoare, b = (vec3(c.y, c.z + ${ADANC.toFixed(2)}, c.w + ${INALT.toFixed(3)}) - p) / uSoare, q0 = min(a, b), q1 = max(a, b); float t0 = max(max(q0.x, q0.y), q0.z), t1 = min(min(q1.x, q1.y), q1.z);
  return 1. - smoothstep(0., .012 + .05 * max(t0, 0.), t1 - max(t0, 0.));
}
/* bucata care cade prin fața turnului își lasă umbra pe el; ea se rotește, deci cutia se judecă în axele ei */
float umbraCade(vec3 p){
  if (uCadeA.w <= 0.) return 1.; vec3 d = p - uCadeA.xyz; vec3 q = vec3(d.x * uCadeB.x + d.z * uCadeB.y, d.y, d.z * uCadeB.x - d.x * uCadeB.y), r = vec3(uSoare.x * uCadeB.x + uSoare.z * uCadeB.y, uSoare.y, uSoare.z * uCadeB.x - uSoare.x * uCadeB.y), h = vec3(uCadeA.w, ${(ADANC / 2).toFixed(2)}, ${(INALT / 2).toFixed(3)});
  vec3 t0 = (-h - q) / r, t1 = (h - q) / r, m0 = min(t0, t1), m1 = max(t0, t1); float n = max(max(max(m0.x, m0.y), m0.z), 0.), f = min(min(m1.x, m1.y), m1.z); return 1. - .92 * smoothstep(-.02 * n, .02 + .07 * n, f - n);
}
/* fire de iarbă ridicate peste muchia de jos: x = de-a lungul muchiei, h = înălțimea de la pământ */
vec2 fire(float x, float h){
  vec2 m = vec2(0.); float fin = (fwidth(x) + fwidth(h)) * .55, des = smoothstep(.35, .80, zg(vec2(x * 4.6, 7.)));   /* crește în smocuri, nu ca o perie */
  for (int k = 0; k < 5; k++) {
    float K = float(k), c = .010 + .0045 * K, g = (x + (zg(vec2(x * 13., K * 5.)) - .5) * h * 1.9 + (K - 2.) * .16 * h) / c + K * 7.3, i = floor(g), r = has(vec2(i, K + 3.)); if (has(vec2(i + 5., K)) > .30 + .55 * des) continue;
    float H = .010 + .020 * r + .085 * des * r * r, t = h / H, a = step(t, 1.) * smoothstep(.0030 * (1. - t * t) + fin, .0004, abs(fract(g) - .5) * c); if (a > m.x) m = vec2(a, has(vec2(i, K + 21.)));
  } return m;
}
void main(){
  bool cap = vF > 1.5 && vF < 3.5; vec3 alb, nt; float rug, cav = 1.; int parte = vF > 2.5 ? 1 : 0; float nou = cap ? uProaspat[parte] : 0.;
  if (cap) { vec2 q = clamp(vUv, vec2(.004, .01), vec2(.996, .99)); q = vec2((q.x + (parte == 0 ? uCap.x : uCap.y)) * .5, (q.y + nou) * .5); alb = texture2D(tCapete, q).rgb; nt = texture2D(tCapeteN, q).rgb * 2. - 1.; rug = mix(.82, .7, nou); }
  else { alb = texture2D(tCuloare, vUv).rgb; nt = texture2D(tNormale, vUv).rgb * 2. - 1.; vec3 d = texture2D(tDate, vUv).rgb; rug = d.g; cav = d.b; }
  alb = pow(alb, vec3(2.2)); if (cap) alb = uRupt < .5 ? alb * uCapat * mix(1., .62, nou) : mix(alb, pow(alb, vec3(.72)) * vec3(1.04, .95, .82), nou);   /* tăietura proaspătă se vede deschisă la bucata care cade, dar în turn capătul rămâne sub față */ vec3 n0 = normalize(vN), n = normalize(normalize(vT) * nt.x + normalize(vB) * nt.y + n0 * max(nt.z, .2));
  vec3 p = vP, v = normalize(uOchi - p); float cer = 1., soare = 1.; float jos = uInalt - vL.z;
  if (uRupt < .5) {
    /* rosturile: unde grinda atinge alta, lumina nu mai intră; lățimea rostului joacă de-a lungul lui */
    float zz = p.x * 1.0, val = zg(vec2(zz * 7. + uSamanta * 31., 2.)), fir = zg(vec2(zz * 46., uSamanta * 17.));
    float mg = cap ? .010 : 0., sus1 = step(uCutii[0].x - mg, p.x) * step(p.x, uCutii[0].y + mg), sub1 = step(uSub.x - mg, p.x) * step(p.x, uSub.y + mg), pz = fwidth(vL.z), ws = pz * .8 + .0035 + .010 * val * val + .004 * fir, wj = pz * .8 + .0035 + .010 * zg(vec2(zz * 7. + uSamanta * 31. - 31., 2.)) * zg(vec2(zz * 7. + uSamanta * 31. - 31., 2.)) + .004 * fir;
    if (vF < .5 || cap) { float rost = cap ? .55 : 1.; cer *= mix(1., .10 + .90 * smoothstep(.0, 1., jos / ws), rost * sus1 * step(uGol, .5)) * mix(1., .10 + .90 * smoothstep(.0, 1., vL.z / wj), rost * sub1); soare *= mix(1., smoothstep(.1, .9, jos / ws * .9), sus1 * step(uGol, .5)) * mix(1., smoothstep(.1, .8, vL.z / wj), sub1); }
    if (vF > 4.5) {   /* pragul rămas liber lângă grinda de deasupra: cerul se vede numai pe jumătate */
      float d = p.x > uCutii[0].y ? p.x - uCutii[0].y : p.x < uCutii[0].x ? uCutii[0].x - p.x : 0.; if (uCutii[0].y > uCutii[0].x) cer *= uGol > .5 ? mix(.16, 1., smoothstep(.0, .14, d)) : .5 + .5 * d / sqrt(d * d + .09) - .3 * exp(-d / .012);
    }
    if (vF > 4.5 && uGol > .5 && uSemne.w > .5) soare *= 1. - .8 * uSemne.z * smoothstep(uSemne.x - .03, uSemne.x + .02, p.x) * smoothstep(uSemne.y + .03, uSemne.y - .02, p.x);
    if (cap) { /* capătul de sub o grindă mai lungă e la umbra ei, iar cel de deasupra unui prag primește mai puțin de jos */
      float ies = vF > 2.5 ? uCutii[0].y - p.x : p.x - uCutii[0].x, pr = vF > 2.5 ? uSub.y - p.x : p.x - uSub.x; if (ies > 0. && uGol < .5) cer *= 1. - .5 * ies / sqrt(ies * ies + (jos + .004) * (jos + .004)); if (pr > 0.) cer *= 1. - .28 * pr / sqrt(pr * pr + (vL.z + .02) * (vL.z + .02));
    }
    if (vF > 3.5 && vF < 4.5) cer *= sub1 > .5 ? .06 : .55;
    vec3 q = p + n0 * .003; soare *= umbra(q, uCutii[0]) * umbra(q, uCutii[1]) * umbra(q, uCutii[2]) * umbra(q, uCutii[3]) * umbraCade(q);
  } else {
    float h = p.z - ${PAMANT.toFixed(3)}; soare *= soareJos(p + n0 * .004, uSoare, uEu); cer *= mix(.34, 1., smoothstep(-.02, .20, h)) * (n0.z < -.5 ? .3 : 1.);
  }
  if (vF < .5 && uScoaba.w > .5 && uRupt < .5) {   /* umbra scoabei: subțire, puțin mai jos și mai la dreapta decât fierul */
    vec2 q = vec2(p.x, vL.z) - uScoaba.xy - vec2(.010, -.0115); float c = cos(uScoaba.z), s = sin(uScoaba.z), fin = fwidth(p.x); q = vec2(q.x * c + q.y * s, q.y * c - q.x * s); float e = length(vec2(max(abs(q.x) - .074, 0.), q.y)); soare *= 1. - .85 * smoothstep(.0085 + fin, .003, e); cer *= 1. - .45 * smoothstep(.016 + fin, .002, e);
  }
  if (vF < .5) {
    float fin = fwidth(vL.x) + fwidth(vL.z);
    if (uNrCreion > 0) { float c = 0.; for (int i = 0; i < 8; i++) { if (i >= uNrCreion) break; vec2 a = uCreion[i].xy, b = uCreion[i].zw - a, q = vL.xz - a + .0016 * (vec2(zg(vL.zx * 90.), zg(vL.xz * 80.)) - .5); float t = clamp(dot(q, b) / dot(b, b), 0., 1.); c = max(c, smoothstep(.0014 + fin, .0010, length(q - b * t))); } alb = mix(alb, vec3(.035, .032, .032), c * .62 * smoothstep(.1, .5, zg(vL.xz * vec2(170., 110.)))); }
    if (uSemne.w > .5) {   /* umbra bucății din cârlig, drept sub ea, și cele două linii din dreptul capetelor: cretă pe lemn închis, cărbune pe lemn deschis */
      float um = smoothstep(uSemne.x - .010, uSemne.x + .014, p.x) * smoothstep(uSemne.y + .010, uSemne.y - .014, p.x) * exp(-max(jos - .012, 0.) / .070) * .965 * uSemne.z; alb = mix(alb, vec3(.010, .008, .007), um);
      float gr = zg(p.xz * 330.) * .6 + zg(p.xz * 610.) * .4, tr = (zg(p.xz * 26.) - .5) * .003; vec2 d = abs(p.xx - uSemne.xy + tr), l = smoothstep(vec2(.0085 + fin * .5), vec2(.0085 - fin * .5), d); float li = max(l.x, l.y) * smoothstep(.004, .012, jos) * smoothstep(.165, .130, jos) * uSemne.z;
      alb = mix(alb, uDeschis > .5 ? vec3(.030, .026, .026) : vec3(.78, .77, .72), li * .92 * (uDeschis > .5 ? smoothstep(.14, .36, gr) : smoothstep(.20, .44, gr)));
    }
    if (uCrapa > 0.) {   /* crăpătura: de-a lungul fibrei, cu trepte, de la capătul din stânga spre dreapta */
      float x = (vL.x / uLat + .5), zc = .158 + .020 * (floor(x * 5. + .4) * .6 - 1.) * .55 + .012 * (zg(vec2(vL.x * 60., 3.)) - .5) + .02 * (zg(vec2(vL.x * 16., 9.)) - .5), g = .0105 * (1. - x / max(uCrapa, .01)) * step(x, uCrapa); float d = abs(vL.z - zc);
      alb = mix(alb, vec3(.55, .36, .22) * .8, smoothstep(.0014 + fin * .6, .0004, abs(vL.z - zc + g + .0014)) * step(.001, g) * .7); float c = smoothstep(g + fin * .6, g * .5, d) * smoothstep(.0, .0016, g) * .92; alb = mix(alb, vec3(.010, .006, .004), c); cer *= 1. - .8 * c; soare *= 1. - .9 * c;
    }
  }
  vec3 e = spreEcran(lumineaza(alb, n, v, clamp(rug, .3, 1.), .0256, soare, cer * mix(1., cav, .35)));
  if (uRupt > .5 && p.z < ${(PAMANT + 0.15).toFixed(3)} && abs(n0.z) < .6) { vec2 f = fire(abs(n0.y) > .5 ? p.x : p.y, p.z - ${PAMANT.toFixed(3)}); e = mix(e, mix(vec3(.19, .175, .065), vec3(.50, .43, .20), f.y * f.y) * mix(.62, 1., soare * step(.0, dot(n0, uSoare))) * mix(.7, 1.1, smoothstep(0., .06, p.z - ${PAMANT.toFixed(3)})), f.x); }
  gl_FragColor = vec4(e, 1.);
}`;
const NIMIC = (T) => new T.Vector4(0, 0, 0, 0);
/** Materialul unei grinzi: shaderul e unul singur, numai valorile diferă. `esenta` = { culoare, normale, date, capete, capeteN, deschis }. */
export function material(T, U, e, { lat, oglinda = false, capat = 0, proaspat = [false, false], samanta = 0, creion = [], capatInchis = 1 }) {
  const linii = Array.from({ length: 8 }, (_, i) => new T.Vector4(...(creion[i] || [0, 0, 0, 0])));
  return new T.ShaderMaterial({ vertexShader: VARF, fragmentShader: LEMN, uniforms: { ...U, tCuloare: { value: e.culoare }, tNormale: { value: e.normale }, tDate: { value: e.date }, tCapete: { value: e.capete }, tCapeteN: { value: e.capeteN }, uCap: { value: new T.Vector2(capat, 1 - capat) }, uOg: { value: oglinda ? -1 : 1 }, uLat: { value: lat }, uInalt: { value: INALT }, uProaspat: { value: proaspat.map(Number) }, uRupt: { value: 0 },
    uCutii: { value: [NIMIC(T), NIMIC(T), NIMIC(T), NIMIC(T)] }, uSub: { value: NIMIC(T) }, uSemne: { value: NIMIC(T) }, uDeschis: { value: Number(!!e.deschis) }, uSamanta: { value: samanta }, uCrapa: { value: 0 }, uGol: { value: 0 }, uCapat: { value: capatInchis }, uEu: { value: -1 }, uScoaba: { value: NIMIC(T) }, uNrCreion: { value: Math.min(8, creion.length) }, uCreion: { value: linii } } });
}

/* ─── Funia și fierul ─── */
/** Lucrurile fără textură: funia e un cilindru simplu, iar cele trei șuvițe le desenează shaderul; fierul și obrazele de lemn ale scripetelui au culoarea pe vârfuri. */
export function materialUnelte(T, U) {
  return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, uApleaca: { value: new T.Vector2() }, uSare: { value: 0 } },
    vertexShader: /* glsl */ `attribute vec4 cul; attribute vec3 fir; uniform mat4 uPV; uniform vec2 uApleaca; varying vec3 vP, vN, vT; varying vec4 vC; varying vec3 vFir;
      void main(){ vec4 p = modelMatrix * vec4(position, 1.); if (fir.z > 1.5) p.x += uApleaca.x * (position.z + uApleaca.y * position.z * position.z); vP = p.xyz; mat3 m = mat3(modelMatrix); vN = m * normal; vC = cul; vFir = fir; vT = m * vec3(0., 0., 1.); gl_Position = uPV * p; }`,
    fragmentShader: LUMINA + /* glsl */ `varying vec3 vP, vN, vT; varying vec4 vC; varying vec3 vFir;
      void main(){ vec3 n = normalize(vN), v = normalize(uOchi - vP), alb = vC.rgb; float rug = .88, f0 = .016, cer = 1.;
        if (vFir.z > .5) { float f = fract(vFir.x * 3. + vFir.y / .0265) * 2. - 1., ad = sqrt(max(0., 1. - f * f)); float fibra = zg(vec2(f * 5. + vFir.y * 40., vFir.y * 210.)) * .5 + .5 * zg(vec2(vFir.x * 9., vFir.y * 30.)); alb = mix(vec3(.24, .165, .09), vec3(.52, .385, .225), smoothstep(.1, .8, fibra)); n = normalize(n + (normalize(vT) * .75 + cross(normalize(vT), n) * .5) * f * .55); cer = .25 + .75 * smoothstep(0., .75, ad); }
        else if (vC.a < .5) { f0 = .030; rug = .52; alb *= .7 + .7 * zg(vP.xz * 260.); cer = .82; } else { alb *= .72 + .5 * zg(vec2(vP.x * 160., vP.z * 22.)); rug = .7; f0 = .026; }
        gl_FragColor = vec4(spreEcran(lumineaza(alb, n, v, rug, f0, cer, cer)), 1.); }` });
}
/** Adună bucăți cu normale, culoare și „fir” (în jurul funiei, de-a lungul ei, 0 = nu e funie, 1 = chingă, 2 = funia lungă, care se înclină). */
class Plasa {
  poz = []; nor = []; cul = []; fir = []; idx = [];
  v(p, n, c, f = [0, 0, 0]) { this.poz.push(...p); this.nor.push(...n); this.cul.push(...c); this.fir.push(...f); return this.poz.length / 3 - 1; }
  /** Tub de-a lungul unui drum de puncte. */
  tub(P, r, c, { lat = 7, fel = 0, de = 0 } = {}) {
    const n = P.length, raze = Array.isArray(r) ? r : P.map(() => r); let L = de, a = null, start = this.poz.length / 3;
    for (let i = 0; i < n; i++) {
      const p = P[i], q = P[Math.min(n - 1, i + 1)], o = P[Math.max(0, i - 1)]; let t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; const lt = Math.hypot(...t) || 1; t = t.map((x) => x / lt);
      if (!a) a = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const s = a[0] * t[0] + a[1] * t[1] + a[2] * t[2]; a = a.map((x, k) => x - t[k] * s); const la = Math.hypot(...a) || 1; a = a.map((x) => x / la); const b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]];
      if (i) L += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]);
      const cu = Array.isArray(c[0]) ? c[i] : c; for (let j = 0; j <= lat; j++) { const u = (j / lat) * Math.PI * 2, m = [0, 1, 2].map((k) => a[k] * Math.cos(u) + b[k] * Math.sin(u)); this.v([0, 1, 2].map((k) => p[k] + m[k] * raze[i]), m, cu, [j / lat, L, fel]); }
      if (i) for (let j = 0; j < lat; j++) { const k = start + (i - 1) * (lat + 1) + j; this.idx.push(k, k + 1, k + lat + 1, k + 1, k + lat + 2, k + lat + 1); }
    }
    return this;
  }
  /** Disc gros, cu axa pe y. */
  disc(r, y0, y1, cz, c, kz = 1, n = 28) {
    const pct = (i, k = 1) => { const t = (i / n) * Math.PI * 2; return [r * k * Math.cos(t) * (1 - 0.1 * Math.sin(t) * (kz > 1 ? 1 : 0)), cz + r * k * kz * Math.sin(t)]; };
    for (const [y, s] of [[y0, -1], [y1, 1]]) { const m = this.v([0, y, cz], [0, s, 0], c), e = []; for (let i = 0; i <= n; i++) { const [x, z] = pct(i, 0.93); e.push(this.v([x, y, z], [0, s, 0], c)); } for (let i = 0; i < n; i++) this.idx.push(m, e[i + (s < 0 ? 0 : 1)], e[i + (s < 0 ? 1 : 0)]); }
    const inel = [[0.93, y0, -0.8, 0.6], [1, y0 + 0.004, -0.3, 0.95], [1, y1 - 0.004, 0.3, 0.95], [0.93, y1, 0.8, 0.6]].map(([k, y, ny, nr]) => { const e = []; for (let i = 0; i <= n; i++) { const [x, z] = pct(i, k), t = (i / n) * Math.PI * 2; e.push(this.v([x, y, z], [Math.cos(t) * nr, ny, Math.sin(t) * nr], c)); } return e; });
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) this.idx.push(inel[j][i], inel[j][i + 1], inel[j + 1][i], inel[j][i + 1], inel[j + 1][i + 1], inel[j + 1][i]); return this;
  }
  /** Întoarce în jurul axei z tot ce s-a adăugat de la vârful `de` încoace. */
  rasuceste(u, de = 0) { const c = Math.cos(u), s = Math.sin(u); for (const l of [this.poz, this.nor]) for (let i = de * 3; i < l.length; i += 3) { const x = l[i], y = l[i + 1]; l[i] = x * c - y * s; l[i + 1] = x * s + y * c; } return this; }
  muta(x, y, z, de = 0) { for (let i = de * 3; i < this.poz.length; i += 3) { this.poz[i] += x; this.poz[i + 1] += y; this.poz[i + 2] += z; } return this; }
  get varfuri() { return this.poz.length / 3; }
  geometrie(T) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.poz, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute("cul", new T.Float32BufferAttribute(this.cul, 4)); g.setAttribute("fir", new T.Float32BufferAttribute(this.fir, 3)); g.setIndex(this.idx); return g; }
}
const FIER = [0.052, 0.039, 0.029, 0], ROLA = [0.017, 0.013, 0.010, 0], FRASIN = [0.205, 0.145, 0.086, 1], SCOABA = [0.040, 0.027, 0.019, 0], RUGINA = [0.105, 0.043, 0.020, 0], CANEPA = [0.4, 0.3, 0.18, 1];
/** Macaraua: două obraze de frasin, rola, banda și cârligul de fier, plus cele două funii lungi. Originea: locul de care atârnă chinga. Aceleași mărimi ca în scripete() din stack-tower_decor.py. */
export function scripete(T) {
  const p = new Plasa(), cz = 0.285; p.disc(0.072, -0.044, -0.024, cz, FRASIN, 1.36).disc(0.072, 0.024, 0.044, cz, FRASIN.map((v, i) => (i < 3 ? v * 0.5 : v)), 1.36).disc(0.058, -0.021, 0.021, cz + 0.006, ROLA).disc(0.014, -0.053, 0.053, cz, FIER, 1, 12).disc(0.021, -0.014, 0.014, 0.168, FIER, 1, 14);
  for (const y of [-0.0465, 0.0465]) p.tub([0, 1, 2, 3].map((i) => [0, y, cz + 0.108 - i * 0.075]), 0.008, FIER, { lat: 5 });
  const R = 0.04, car = [[0, 0, 0.172], [0, 0, 0.135], [0, 0, 0.112], [0.002, 0, 0.092]], raze = [0.012, 0.012, 0.012, 0.012]; for (let i = 0; i <= 15; i++) { const t = i / 15, a = ((108 - t * 292) * Math.PI) / 180; car.push([R * Math.cos(a) + 0.004, 0, R * Math.sin(a) + 0.03]); raze.push(0.0115 + 0.0035 * Math.sin(t * Math.PI) - 0.0085 * sm(0.78, 1, t)); }
  p.tub(car, raze, FIER, { lat: 8 }).rasuceste((62 * Math.PI) / 180); const de = p.varfuri;
  for (const q of [1, -1]) p.tub([0, 0.3, 1, 2, 3.4, 6, 9].map((z) => [q * (0.027 - 0.002 * Math.min(6, z)), q * 0.051, 0.37 + z]), 0.0125, CANEPA, { lat: 7, fel: 2 }); void de; return p.geometrie(T);
}
/** Chinga: cele două scoabe bătute în bucată, nodurile și funia care trece prin cârlig. `l` = jumătate din lățimea bucății; originea e mijlocul ei, sus. `dx` = cât e cârligul într-o parte. */
export function chinga(T, l, dx = 0) {
  const p = new Plasa(), xs = l * 0.6, ym = ADANC / 2, h = 0.05, zn = 0.047, hz = 0.285, w = 0.0525, r = 0.012;
  for (const s of [-1, 1]) p.tub([[0, -w - 0.004, -0.03], [0, -w, 0], [0, -w, h - r], [0, -w + 0.3 * r, h - 0.3 * r], [0, -w + r, h], [0, w - r, h], [0, w - 0.3 * r, h - 0.3 * r], [0, w, h - r], [0, w, 0], [0, w + 0.004, -0.03]].map(([x, y, z]) => [x + s * xs, y + ym, z - 0.003]), 0.0058, FIER, { lat: 6 });
  for (const s of [-1, 1]) {
    const a = [s * xs, ym, zn], b = [dx + s * 0.02, ym, hz], L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], n = [-d[2], 0, d[0]], pe = (t, k = 0, y = 0) => [a[0] + d[0] * t + n[0] * k, ym + y, a[2] + d[2] * t + n[2] * k];
    p.tub([pe(0.055, -0.004), pe(0.012, -0.022), pe(-0.012, -0.014), pe(-0.019, 0), pe(-0.012, 0.014), pe(0.012, 0.022), pe(0.055, 0.004), pe(L * 0.5), pe(L - 0.006), [b[0], ym, hz + 0.004]], 0.0125, CANEPA, { lat: 7, fel: 1 });
    const nod = []; for (let i = 0; i <= 26; i++) { const t = i / 26, u = t * Math.PI * 6.4; nod.push(pe(0.04 + 0.08 * t, 0.0235 * Math.cos(u), 0.0235 * Math.sin(u))); } nod.unshift(pe(0.028, 0.034, 0.012), pe(0.034, 0.03, 0)); p.tub(nod, 0.0118, CANEPA, { lat: 6, fel: 1 });   // nodul: funia înfășurată de trei ori pe ea însăși
  }
  p.tub([[dx - 0.02, ym, hz + 0.003], [dx - 0.013, ym, hz + 0.019], [dx, ym, hz + 0.026], [dx + 0.013, ym, hz + 0.019], [dx + 0.02, ym, hz + 0.003]], 0.0125, CANEPA, { lat: 7, fel: 1 }); return p.geometrie(T);
}
/** Scoaba bătută pe fața unei grinzi, ca un petic, aproape orizontală: fier negru, ruginit numai la capete. Originea: mijlocul ei. */
export function scoaba(T, inclinata = 0) { const p = new Plasa(), w = 0.075, h = -0.013; p.tub([[-w - 0.003, 0.02, 0], [-w, 0, 0], [-w + 0.005, h * 0.8, 0], [-w + 0.014, h, 0], [0, h - 0.001, 0], [w - 0.014, h, 0], [w - 0.005, h * 0.8, 0], [w, 0, 0], [w + 0.003, 0.02, 0]], 0.0058, [RUGINA, RUGINA, RUGINA, SCOABA, SCOABA, SCOABA, RUGINA, RUGINA, RUGINA], { lat: 7 }); const c = Math.cos(inclinata), s = Math.sin(inclinata); for (const l of [p.poz, p.nor]) for (let i = 0; i < l.length; i += 3) { const x = l[i], z = l[i + 2]; l[i] = x * c - z * s; l[i + 2] = x * s + z * c; } return p.geometrie(T); }
/** Liniile de creion ale dulgherului: numărul grinzii, cu cifre romane, scris la măsurătoare. Segmente [x0, z0, x1, z1] față de mijlocul bucății. */
export function creion(n, x) {
  const r = [], z = 0.1, h = 0.1; let c = x, t = ""; for (const [v, s] of [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { t += s; n -= v; }
  for (const s of t.slice(0, 5)) { if (s === "I") { r.push([c, z + h, c + 0.002, z]); c += 0.026; } else if (s === "V") { r.push([c, z + h, c + 0.027, z], [c + 0.027, z, c + 0.054, z + h]); c += 0.076; } else { r.push([c, z + h, c + 0.054, z], [c, z, c + 0.054, z + h]); c += 0.076; } } return r.slice(0, 8);
}
export { xM };
