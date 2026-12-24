// ==== Derby — jucătorii: un corp continuu pe 13 oase, animat din cod (v1, 24.12.2026) ====
// Un singur desen de jucător, cu oasele trimise ca uniforme. Corpul fin vine din derby-jucator.bin, modelat de noi în Blender (fabrica/derby); dacă nu se încarcă, rămâne cel construit aici.
// În spațiul modelului jucătorul privește spre +z, cu talpa la y = 0, înalt de 1,82 m.
import * as THREE from "../lib/three-r188-derby.js?v=1";
import { clamp, lerp, treapta, mulberry32 } from "./derby.js?v=1";
import { manaPortar } from "./derby-sim.js?v=1";

/* ─── Scheletul ─── */
// 0 bazin, 1 trunchi, 2 cap, 3/4 brațul stâng, 5/6 brațul drept, 7/8/9 piciorul stâng, 10/11/12 piciorul drept (stânga = +x când privește spre +z)
export const OASE = 13;
const J = [[0, .97, 0], [0, 1.08, 0], [0, 1.53, .01], [.195, 1.425, 0], [.215, 1.145, 0], [-.195, 1.425, 0], [-.215, 1.145, 0], [.092, .93, 0], [.098, .505, .005], [.098, .085, -.01], [-.092, .93, 0], [-.098, .505, .005], [-.098, .085, -.01]];
const TATA = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11];

/* ─── Corpul ─── */
// zone: 0 piele, 1 tricou, 2 mânecă, 3 șort, 4 jambieră, 5 gheată, 6 păr, 7 alb, 8 închis, 9 palmă, 10 guler, 11 manșetă de jambieră, 12 buze
let corpG = null;
export function geometrieCorp() {
  if (corpG) return corpG; const P = [], N = [], Z = [], L = [], B = [], W = [], V = [], ix = [];
  /** Tub: inele [x, y, z, rx, rz, os1, os2, pondere os2] ; ax = 'y' (vertical) sau 'z' (talpa). */
  function tub(inele, zona, { seg = 14, vari = 0, ax = "y", capete = [1, 1], forma } = {}) {
    const v0 = P.length / 3, n = inele.length, inv = ax === "y" ? inele[n - 1][1] < inele[0][1] : inele[n - 1][2] > inele[0][2], fa = (a, b, c) => (inv ? ix.push(a, c, b) : ix.push(a, b, c));
    inele.forEach(([x, y, z, rx, rz, a, b = a, w = 0], i) => { for (let j = 0; j <= seg; j++) { const u = (j / seg) * Math.PI * 2, s = Math.sin(u), c = Math.cos(u), f = forma ? forma(u, i / (n - 1), i) : 1; const q = ax === "y" ? [x + s * rx * f, y, z + c * rz * f] : [x + s * rx * f, y + c * rz * f, z]; P.push(...q); Z.push(typeof zona === "function" ? zona(u, i) : zona); L.push(u / (Math.PI * 2), y); B.push(a, b); W.push(w); V.push(vari); if (i < n - 1 && j < seg) { const k = v0 + i * (seg + 1) + j; fa(k, k + 1, k + seg + 1); fa(k + 1, k + seg + 2, k + seg + 1); } } });
    for (const [i, da] of [[0, capete[0]], [n - 1, capete[1]]]) if (da) { const [x, y, z, , , a, b = a, w = 0] = inele[i], c = P.length / 3; P.push(x, y, z); Z.push(typeof zona === "function" ? zona(0, i) : zona); L.push(0, y); B.push(a, b); W.push(w); V.push(vari); for (let j = 0; j < seg; j++) { const k = v0 + i * (seg + 1) + j; i ? fa(k, k + 1, c) : fa(k + 1, k, c); } }
  }
  // tricoul
  tub([[0, .92, 0, .160, .120, 0, 1, 0], [0, .872, 0, .197, .147, 0, 1, 0], [0, .93, 0, .188, .138, 0, 1, .05], [0, 1.0, 0, .168, .121, 0, 1, .35], [0, 1.09, 0, .154, .108, 0, 1, .75], [0, 1.2, .002, .168, .115, 1], [0, 1.30, .004, .184, .122, 1], [0, 1.38, 0, .192, .118, 1], [0, 1.43, -.004, .182, .104, 1], [0, 1.465, -.008, .138, .084, 1], [0, 1.49, -.008, .080, .066, 1]], 1, { seg: 24, capete: [0, 0], forma: (u, f, i) => (i > 4 && i < 8 ? 1 + .05 * Math.max(0, Math.cos(u)) * Math.abs(Math.sin(u * 1)) : 1) });
  tub([[0, 1.478, -.008, .084, .070, 1], [0, 1.500, -.006, .070, .062, 1]], 10, { seg: 18, capete: [0, 0] });
  for (const s of [1, -1]) {
    const u = s > 0 ? 3 : 5, f = u + 1, t = s > 0 ? 7 : 10, g = t + 1, p = t + 2, X = s;
    // mâneca, brațul, antebrațul, palma
    tub([[X * .150, 1.455, -.004, .030, .062, 1, u, .3], [X * .190, 1.448, -.003, .058, .070, 1, u, .55], [X * .212, 1.40, 0, .064, .070, 1, u, .85], [X * .216, 1.33, 0, .062, .065, u], [X * .218, 1.235, 0, .061, .063, u], [X * .218, 1.228, 0, .050, .052, u], [X * .217, 1.29, 0, .047, .050, u]], 2, { seg: 14, capete: [1, 0] });
    tub([[X * .214, 1.30, 0, .046, .050, u], [X * .216, 1.21, 0, .044, .048, u, f, .05], [X * .216, 1.165, -.002, .039, .043, u, f, .35], [X * .216, 1.12, 0, .040, .043, u, f, .75], [X * .217, 1.06, .002, .039, .041, f], [X * .218, .97, .003, .031, .032, f], [X * .218, .905, .004, .025, .028, f]], 0, { seg: 12 });
    tub([[X * .218, .915, .004, .024, .029, f], [X * .218, .875, .010, .024, .040, f], [X * .217, .83, .014, .022, .043, f], [X * .214, .785, .016, .018, .034, f], [X * .212, .755, .014, .010, .020, f]], 9, { seg: 10 });
    tub([[X * .204, .872, .040, .010, .012, f], [X * .200, .842, .056, .011, .012, f], [X * .198, .815, .060, .007, .008, f]], 9, { seg: 7 });
    // șortul și coapsa
    tub([[X * .070, .965, 0, .086, .104, 0], [X * .084, .90, 0, .098, .122, 0, t, .3], [X * .096, .82, .002, .108, .118, 0, t, .85], [X * .100, .72, .004, .106, .112, t], [X * .102, .625, .006, .108, .112, t], [X * .102, .618, .006, .094, .098, t], [X * .100, .70, .006, .082, .088, t]], 3, { seg: 16, capete: [1, 0] });
    tub([[X * .097, .74, .004, .080, .088, t], [X * .098, .64, .006, .072, .080, t], [X * .098, .56, .006, .058, .064, t, g, .12], [X * .098, .52, .010, .054, .060, t, g, .42], [X * .098, .48, .008, .052, .057, t, g, .75], [X * .098, .435, 0, .050, .054, g], [X * .098, .41, -.003, .051, .056, g]], 0, { seg: 14 });
    // jambiera, cu gamba
    tub([[X * .098, .435, -.002, .055, .060, g], [X * .098, .405, -.004, .057, .063, g]], 11, { seg: 14, capete: [0, 0] });
    tub([[X * .098, .408, -.004, .055, .061, g], [X * .098, .35, -.010, .057, .066, g], [X * .098, .28, -.010, .052, .061, g], [X * .098, .20, -.006, .042, .048, g], [X * .098, .13, -.004, .036, .041, g, p, .1], [X * .098, .085, -.004, .037, .045, g, p, .6]], 4, { seg: 14 });
    // gheata, de la călcâi la vârf
    tub([[X * .098, .058, -.080, .024, .034, p], [X * .098, .056, -.060, .036, .046, p], [X * .098, .056, -.010, .040, .050, p], [X * .099, .046, .050, .043, .040, p], [X * .101, .038, .105, .046, .031, p], [X * .101, .032, .155, .040, .024, p], [X * .099, .028, .188, .020, .014, p]], 5, { seg: 12, ax: "z" });
    tub([[X * .098, .010, -.070, .026, .010, p], [X * .099, .010, .05, .038, .010, p], [X * .100, .010, .165, .030, .009, p]], 7, { seg: 8, ax: "z" });
  }
  // gâtul și capul
  tub([[0, 1.45, -.010, .062, .060, 1], [0, 1.50, -.006, .054, .055, 1, 2, .3], [0, 1.545, .002, .051, .055, 1, 2, .7], [0, 1.575, .008, .050, .058, 2]], 0, { seg: 16, capete: [0, 0] });
  const fata = (u, f) => { const c = Math.max(0, Math.cos(u)), s = Math.abs(Math.sin(u)); return 1 + (f < .45 ? -.05 * s * c : 0) + (f > .46 && f < .60 ? -.05 * Math.max(0, c) * (1 - Math.min(1, Math.abs(s - .38) * 4)) : 0); };
  tub([[0, 1.548, .046, .026, .032, 2], [0, 1.556, .040, .046, .052, 2], [0, 1.575, .030, .058, .070, 2], [0, 1.60, .022, .066, .081, 2], [0, 1.63, .018, .071, .087, 2], [0, 1.66, .014, .075, .091, 2], [0, 1.69, .010, .077, .093, 2], [0, 1.72, .008, .077, .094, 2], [0, 1.75, .004, .074, .091, 2], [0, 1.78, .002, .064, .080, 2], [0, 1.805, 0, .044, .056, 2], [0, 1.818, 0, .018, .022, 2]], 0, { seg: 22, forma: fata });
  tub([[0, 1.692, .098, .008, .006, 2], [0, 1.67, .106, .011, .010, 2], [0, 1.648, .113, .016, .014, 2], [0, 1.638, .106, .014, .010, 2]], 0, { seg: 8 });
  for (const s of [1, -1]) {
    tub([[s * .078, 1.632, .004, .006, .010, 2], [s * .082, 1.655, 0, .010, .017, 2], [s * .084, 1.69, -.004, .010, .019, 2], [s * .080, 1.705, -.004, .005, .010, 2]], 0, { seg: 8 });
    tub([[s * .029, 1.679, .094, .008, .004, 2], [s * .029, 1.686, .0955, .0135, .007, 2], [s * .029, 1.693, .094, .008, .004, 2]], 7, { seg: 10 }); tub([[s * .029, 1.681, .100, .003, .003, 2], [s * .029, 1.686, .1015, .006, .004, 2], [s * .029, 1.691, .100, .003, .003, 2]], 8, { seg: 8 });
    tub([[s * .030, 1.706, .098, .019, .005, 2], [s * .031, 1.713, .098, .017, .005, 2]], 6, { seg: 8 });
  }
  tub([[0, 1.606, .1015, .022, .005, 2], [0, 1.613, .1035, .024, .006, 2], [0, 1.619, .1015, .018, .004, 2]], 12, { seg: 10 });
  // părul: 1 scurt, 2 bogat, 3 ras pe laterale, 4 lung; 5 = barbă; ales de uniforma uPar
  const par = (l, vari, seg = 20) => tub(l, 6, { seg, vari });
  par([[0, 1.675, -.040, .071, .062, 2], [0, 1.70, -.026, .0815, .078, 2], [0, 1.735, -.006, .0835, .094, 2], [0, 1.77, .002, .078, .093, 2], [0, 1.80, .002, .062, .076, 2], [0, 1.824, .002, .036, .046, 2], [0, 1.832, .002, .010, .012, 2]], 1);
  par([[0, 1.645, -.044, .070, .060, 2], [0, 1.69, -.030, .087, .080, 2], [0, 1.735, -.004, .092, .104, 2], [0, 1.78, .004, .090, .108, 2], [0, 1.82, .004, .074, .092, 2], [0, 1.846, .004, .046, .058, 2], [0, 1.856, .002, .012, .016, 2]], 2);
  par([[0, 1.742, -.004, .076, .092, 2], [0, 1.772, .004, .075, .094, 2], [0, 1.808, .006, .060, .080, 2], [0, 1.836, .008, .040, .058, 2], [0, 1.845, .008, .012, .018, 2]], 3);
  par([[0, 1.52, -.060, .040, .026, 2], [0, 1.57, -.052, .066, .044, 2], [0, 1.64, -.040, .084, .064, 2], [0, 1.70, -.024, .090, .084, 2], [0, 1.745, -.002, .090, .100, 2], [0, 1.79, .002, .080, .098, 2], [0, 1.825, .002, .054, .068, 2], [0, 1.840, .002, .014, .018, 2]], 4);
  tub([[0, 1.543, .046, .028, .034, 2], [0, 1.553, .041, .050, .056, 2], [0, 1.578, .032, .062, .0735, 2], [0, 1.602, .020, .070, .080, 2], [0, 1.64, -.012, .076, .066, 2]], 6, { seg: 18, vari: 5, capete: [1, 0] });
  const g = new THREE.BufferGeometry(); g.setIndex(ix); const at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); at("position", P, 3); g.computeVertexNormals();
  // cusătura tuburilor: primul și ultimul vârf al fiecărui inel au aceeași normală
  { const n = g.attributes.normal, m = new Map(); for (let i = 0; i < n.count; i++) { const k = `${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)},${P[i * 3 + 2].toFixed(4)},${Z[i]},${V[i]}`; if (m.has(k)) { const j = m.get(k), x = n.getX(i) + n.getX(j), y = n.getY(i) + n.getY(j), z = n.getZ(i) + n.getZ(j), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); n.setXYZ(j, x / l, y / l, z / l); } else m.set(k, i); } }
  at("zona", Z, 1); at("nuanta", Z.flatMap(() => [1, 0, 0]), 3); at("os", B, 2); at("pond", W, 1); at("vari", V, 1); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 2.6); return (corpG = g);
}

/** Corpul din Blender: niveluri [aproape, departe], fiecare cu poziții, normale, zone, oase și umbre coapte. */
let NIV = null;
export async function incarcaModele(url = new URL("./derby-jucator.bin?v=1", import.meta.url)) {
  const r = await fetch(url); if (!r.ok) throw new Error(`derby-jucator.bin: ${r.status}`); const b = await r.arrayBuffer(), dv = new DataView(b); if (dv.getUint32(0, true) !== 0x31425244) throw new Error("derby-jucator.bin: format necunoscut"); let o = 8; const l = [];
  for (let k = dv.getUint32(4, true); k > 0; k--) {
    const n = dv.getUint32(o, true), m = dv.getUint32(o + 4, true); o += 8; const p = new Int16Array(b, o, n * 3), P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = p[i] / 32767 * 1.05 + (i % 3 === 1 ? .95 : 0); o += n * 6; const ix = new Uint16Array(b, o, m); o += m * 2; o += -(n * 6 + m * 2) & 3; const s0 = o, ia = (T, c) => { const a = new T(b, o, n * c); o += n * c; return a; };
    const g = new THREE.BufferGeometry(), at = (nume, a, c, norm) => g.setAttribute(nume, new THREE.BufferAttribute(a, c, norm)); at("position", P, 3); at("normal", new Float32Array(ia(Int8Array, 3)).map((x) => x / 127), 3); at("zona", new Float32Array(ia(Uint8Array, 1)), 1); at("os", new Float32Array(ia(Uint8Array, 2)), 2); at("pond", new Float32Array(ia(Uint8Array, 1)).map((x) => x / 255), 1); at("vari", new Float32Array(ia(Uint8Array, 1)), 1); at("nuanta", new Float32Array(ia(Uint8Array, 3)).map((x) => x / 255), 3); o += -(o - s0) & 3;
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 2.6); l.push(g);
  } return (NIV = l);
}

/* ─── Cifrele de pe tricou: linii groase, desenate în shader ─── */
const CIF = { 0: [[0, 0, 0, 2], [0, 2, 1, 2], [1, 2, 1, 0], [1, 0, 0, 0]], 1: [[.6, 0, .6, 2], [.6, 2, .15, 1.6]], 2: [[0, 2, 1, 2], [1, 2, 1, 1.15], [1, 1.15, 0, 0], [0, 0, 1, 0]], 3: [[0, 2, 1, 2], [1, 2, 1, 0], [1, 0, 0, 0], [.25, 1, 1, 1]], 4: [[.7, 2, 0, .65], [0, .65, 1.05, .65], [.75, 1.2, .75, 0]], 5: [[1, 2, 0, 2], [0, 2, 0, 1.1], [0, 1.1, 1, 1.1], [1, 1.1, 1, 0], [1, 0, 0, 0]], 6: [[1, 2, 0, 2], [0, 2, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1.05], [1, 1.05, 0, 1.05]], 7: [[0, 2, 1, 2], [1, 2, .35, 0]], 8: [[0, 0, 0, 2], [0, 2, 1, 2], [1, 2, 1, 0], [1, 0, 0, 0], [0, 1.02, 1, 1.02]], 9: [[1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, .95], [0, .95, 1, .95], [1, 0, 0, 0]] };
function cifre(n) { const s = String(n), l = []; const lat = .072, inalt = .088, pas = .108; [...s].forEach((c, i) => { const x0 = (i - (s.length - 1) / 2) * pas - lat / 2; for (const [a, b, d, e] of CIF[c]) l.push(x0 + a * lat, 1.165 + b * inalt, x0 + d * lat, 1.165 + e * inalt); }); while (l.length < 40) l.push(9); return new Float32Array(l.slice(0, 40)); }

/* ─── Materialul ─── */
const SCHELET_V = `uniform mat4 uOs[${OASE}]; uniform float uPar,uBarba; attribute vec2 os; attribute float pond,vari;
mat4 osM(){ return uOs[int(os.x+.5)]*(1.-pond)+uOs[int(os.y+.5)]*pond; }
bool ascuns(){ return vari>.5 && !(abs(vari-uPar)<.5 || (vari>4.5 && uBarba>.5)); }`;
const CULORI = `uniform vec3 uTri,uTri2,uSort,uJamb,uDet,uPiele,uPc,uGh; uniform float uDes,uPor; uniform vec4 uCif[10]; flat varying float vZona; varying vec3 vMod,vNu;
float seg(vec2 p, vec4 s){ vec2 a=p-s.xy,b=s.zw-s.xy; return length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-5),0.,1.)); }
vec3 haina(){ float z=floor(vZona+.5); vec2 q=vMod.xy; float fata=step(0.,vMod.z);
  if(z<.5&&uPor>.5&&q.y<.925&&abs(q.x)>.17) return mix(uDet,vec3(.95),.75); if(z<.5) return mix(mix(uPiele,uPiele*vec3(.80,.50,.47),vNu.y),uPc,vNu.z*.85); if(z<2.5){ vec3 c=uTri; float w=fwidth(q.x)+1e-4;
    if(uDes>.5&&uDes<1.5) c=abs(q.x)>.156?uTri:mix(uTri,uTri2,smoothstep(-min(w,.004),min(w,.004),sin(q.x*3.14159/.052)*.0165)); else if(uDes<2.5&&uDes>1.5) c=mix(uTri,uTri2,smoothstep(-.02,.02,sin(q.y*3.14159/.075)*.024)); else if(uDes<3.5&&uDes>2.5) c=mix(uTri,uTri2,smoothstep(-w,w,q.x)); else if(uDes<4.5&&uDes>3.5) c=mix(uTri,uTri2,1.-smoothstep(.055,.055+w,abs(q.x*.8+(q.y-1.2)*.75))); else if(uDes<5.5&&uDes>4.5) c=mix(uTri,uTri2,1.-smoothstep(.058,.058+w,abs(q.x))); else if(uDes>5.5) c=mix(uTri2,uTri,smoothstep(.92,1.36,q.y));
    if(z>1.5||vNu.y>.5){ c=uDes>.5&&uDes<3.5?uTri:c; if(q.y<1.262) c=uDet; }
    else { if(q.y<.892||(q.y>1.44&&length(vec2(q.x,vMod.z+.006))<.086)) c=uDet; vec2 n=vec2(fata>.5?q.x:-q.x,q.y); vec2 m=fata>.5?vec2((n.x+.075)*2.4,(n.y-1.33)*2.4+1.25):n; float d=9.; for(int i=0;i<10;i++) d=min(d,seg(m,uCif[i])); float a=fwidth(m.y)+1e-4; if(fata>.5&&uDes>.5&&uDes<5.5) d=9.; float w2=fwidth(q.y)+.0005; vec3 baza=mix(uTri,uTri2,uDes>.5&&uDes<5.5?.5:0.); if(uDes>.5&&uDes<5.5&&fata<.5){ float lp=.135; float pn=(1.-smoothstep(lp-w2,lp+w2,abs(q.x)))*smoothstep(1.135-w2,1.135+w2,q.y)*(1.-smoothstep(1.375-w2,1.375+w2,q.y)); c=mix(c,uTri,pn); baza=uTri; } vec3 cn=uDet; if(dot(abs(cn-baza),vec3(1.))<.55) cn=dot(baza,vec3(.33))>.45?vec3(.05):vec3(.95); if(abs(vMod.x)<.15){ c=mix(c,mix(baza,vec3(dot(cn,vec3(.33))>.45?0.02:.9),.55),(1.-smoothstep(.0175-a,.0175+a,d))*.8); c=mix(c,cn,1.-smoothstep(.0125-a,.0125+a,d)); } }
    return c; }
  if(z<3.5) return q.y<.645?uDet:uSort; if(z<4.5) return q.y>.400?uDet:uJamb; if(z<5.5) return uGh; if(z<6.5) return uPc; if(z<7.5) return vec3(.92); if(z<8.5) return vec3(.03,.02,.02); if(z<9.5) return uPor>.5?mix(uDet,vec3(.95),.75):uPiele; if(z<10.5) return uDet; if(z<11.5) return uDet; return uPiele*vec3(.78,.52,.50); }`;
export function materialJucator(U) {
  const m = new THREE.MeshPhongMaterial({ shininess: 14, specular: 0x1c1c1c, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${SCHELET_V}\nattribute float zona; attribute vec3 nuanta; flat varying float vZona; varying vec3 vMod,vNu;`).replace("#include <beginnormal_vertex>", "mat4 mO=osM(); vec3 objectNormal=normalize(mat3(mO)*normal);").replace("#include <begin_vertex>", "vec3 transformed=ascuns()?vec3(0.,-9.,0.):(mO*vec4(position,1.)).xyz; vZona=zona; vNu=nuanta; vMod=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${CULORI}`).replace("#include <color_fragment>", "{ if(floor(vZona+.5)==3.&&vMod.y>.872) discard; vec3 h=haina(); diffuseColor.rgb=h; float z=floor(vZona+.5); if(z>.5&&z<3.5){ float f=sin(vMod.y*46.+sin(vMod.x*31.)*1.7+vMod.z*17.); diffuseColor.rgb*=.955+.05*f; } diffuseColor.rgb*=mix(vec3(.30,.24,.24),vec3(1.),vZona>.5&&vZona<3.5?max(vNu.x,.72):vNu.x); }")
      .replace("#include <opaque_fragment>", "{ float r=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.); outgoingLight+=diffuseColor.rgb*r*.55+vec3(.05,.06,.08)*r; }\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "derby-jucator"; return m;
}
export function materialUmbra(U) { return new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${SCHELET_V}\nvoid main(){ vec3 p=ascuns()?vec3(0.,-9.,0.):(osM()*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, fragmentShader: "#include <packing>\nvoid main(){ gl_FragColor=packDepthToRGBA(gl_FragCoord.z); }" }); }

/* ─── Pozele ─── */
const G = Math.PI / 180;
// ciclul alergării pentru un picior: [fază, șold, genunchi, gleznă]; 0 = talpa atinge iarba
const FUGA = [[0, 34, 14, 4], [.13, 14, 36, 14], [.33, -24, 14, -28], [.46, -16, 72, -22], [.62, 20, 112, -4], [.78, 56, 84, 6], [.91, 48, 28, 6]], TROT = [[0, 24, 10, 6], [.15, 8, 26, 12], [.36, -17, 14, -22], [.50, -10, 62, -14], [.65, 14, 72, 0], [.80, 33, 46, 6], [.92, 31, 16, 8]], MERS = [[0, 20, 4, 8], [.18, 8, 13, 2], [.48, -14, 8, -6], [.62, -8, 42, -16], [.76, 12, 54, 0], [.90, 23, 14, 6], [.96, 22, 5, 8]];
function ciclu(T, f, k) { f -= Math.floor(f); const n = T.length; let i = n - 1; for (let j = 0; j < n; j++) if (T[j][0] <= f) i = j; const a = T[i], b = T[(i + 1) % n], z = T[(i + n - 1) % n], c = T[(i + 2) % n]; const d = b[0] + (i + 1 >= n ? 1 : 0) - a[0], t = (f - a[0]) / d, m0 = (b[k] - z[k]) * .5, m1 = (c[k] - a[k]) * .5, t2 = t * t, t3 = t2 * t; return ((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1) * G; }
/** Poza: b = [braț stâng, drept] × [înainte, lateral, cot]; c = [picior stâng, drept] × [șold, lateral, genunchi, gleznă]; t = trunchi [aplecare, răsucire, lateral]; g = cap [sus/jos, stânga/dreapta]; r = tot corpul [aplecare, lateral]; y = ridicare. */
const P0 = () => ({ b: [[0, .1, .2], [0, .1, .2]], c: [[0, .04, .04, 0], [0, .04, .04, 0]], t: [0, 0, 0], g: [0, 0], r: [0, 0], y: 0, sol: 1 });
const mix = (a, b, f) => { if (typeof a === "number") return a + (b - a) * f; if (Array.isArray(a)) return a.map((x, i) => mix(x, b[i], f)); const o = {}; for (const k in a) o[k] = mix(a[k], b[k] ?? a[k], f); return o; };
function fuge(faza, v) {
  const a = treapta(1.2, 3.2, v), b = treapta(4.2, 7.2, v), k = Math.min(1, v / 1.0), q = (f, i) => lerp(lerp(ciclu(MERS, f, i), ciclu(TROT, f, i), a), ciclu(FUGA, f, i), b) * k, f = faza / (Math.PI * 2), s = Math.sin(faza + .5), A = lerp(.32, lerp(.62, .98, b), a) * k, cot = lerp(.35, lerp(1.35, 1.6, b), a);
  return { b: [[-s * A - .05, .10 + .06 * a, cot + s * .25 * a], [s * A - .05, .10 + .06 * a, cot - s * .25 * a]], c: [[q(f, 1), .02, q(f, 2), q(f, 3)], [q(f + .5, 1), .02, q(f + .5, 2), q(f + .5, 3)]], t: [lerp(.02, lerp(.10, .20, b), a), -s * .16 * (a + .4) * k, 0], g: [-.08 * a, s * .10 * a], r: [lerp(0, .07, b), 0], y: lerp(0, lerp(.018, .045, b), a) * Math.max(0, Math.sin(faza * 2 - 1.9)), sol: 1 };
}
const sta = (t, id) => { const P = P0(), s = Math.sin(t * 1.6 + id); P.b = [[.04 + .03 * s, .13, .32], [.02 - .03 * s, .13, .36]]; P.c = [[.06, .09, .12, .05], [-.05, .09, .10, .04]]; P.t = [.05 + .012 * s, 0, 0]; return P; };
const gata = () => ({ b: [[.35, .42, .85], [.35, .42, .85]], c: [[.55, .17, .85, .30], [.55, .17, .85, .30]], t: [.34, 0, 0], g: [-.30, 0], r: [0, 0], y: 0, sol: 1 });
const chei = (t, l) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) return mix(l[i - 1][1], l[i][1], treapta(l[i - 1][0], l[i][0], t)); return l[l.length - 1][1]; };
const SUT = [[-.30, { ...P0(), b: [[.5, .5, .5], [-.5, .3, .6]], c: [[.2, .03, .35, 0], [-.35, .04, .8, -.3]] }], [-.09, { ...P0(), b: [[.75, 1.05, .35], [-.75, .45, .5]], c: [[.38, .05, .22, .1], [-.85, .10, 1.55, -.5]], t: [-.06, -.42, -.10], g: [.20, .2], r: [-.10, .10] }], [0, { ...P0(), b: [[.1, 1.0, .4], [.1, .6, .5]], c: [[.02, .08, .30, .15], [.42, .02, .55, -.6]], t: [.12, .10, -.05], g: [.28, 0], r: [-.02, .10] }], [.10, { ...P0(), b: [[-.55, .8, .5], [.75, .5, .5]], c: [[-.22, .08, .14, -.2], [1.35, -.08, .16, -.55]], t: [.18, .45, 0], g: [.10, -.2], r: [.02, .04], y: .03 }], [.30, { ...P0(), b: [[-.3, .5, .6], [.4, .4, .6]], c: [[-.1, .05, .2, 0], [.7, 0, .6, -.2]], t: [.12, .2, 0] }]];
const PAS_ = [[-.08, { ...P0(), b: [[.35, .5, .5], [-.35, .3, .5]], c: [[.18, .05, .25, .05], [-.42, .18, .75, 0]], t: [.10, -.15, 0], g: [.25, 0] }], [0, { ...P0(), b: [[.1, .55, .5], [.05, .4, .5]], c: [[.02, .07, .24, .1], [.28, .16, .25, .2]], t: [.14, .05, 0], g: [.28, 0] }], [.12, { ...P0(), b: [[-.2, .45, .5], [.35, .35, .5]], c: [[-.10, .06, .16, 0], [.72, .10, .15, .15]], t: [.12, .18, 0], g: [.15, 0] }], [.28, { ...P0(), b: [[0, .25, .5], [.1, .25, .5]], c: [[0, .05, .15, 0], [.3, .05, .35, 0]], t: [.08, 0, 0] }]];

/* ─── Un jucător pe ecran ─── */
const M4 = THREE.Matrix4, V3 = THREE.Vector3, tQ = new THREE.Quaternion(), tE = new THREE.Euler(), tV = new V3(), tM = new M4(), UNU = new V3(1, 1, 1);
const PIELE = ["#e8b08a", "#dda27a", "#d59a70", "#c4855a", "#a56b45", "#7d4f33", "#5b3a27"], PAR = ["#17120f", "#2b1c12", "#4a3020", "#6e4a2a", "#a97b45", "#1c1c20"], GH = ["#f5f5f5", "#16181d", "#ff5a1f", "#20d3a5", "#f4e03a", "#e6245c", "#2b7bff"];
export class Fotbalist {
  /** kit: {tri, tri2, sort, jamb, det, des} culori hex; `fel`: "P" pentru portar */
  constructor(kit, nr, sam, scala = 1) {
    const r = mulberry32(sam * 7919 + 13), C = (h) => new THREE.Color(h), pi = Math.floor(Math.pow(r(), 1.35) * PIELE.length), pr = Math.floor(r() * PAR.length);
    this.os = Array.from({ length: OASE }, () => new M4()); this.U = { uOs: { value: this.os }, uPar: { value: [1, 1, 2, 3, 3, 4, 0][Math.floor(r() * 7)] }, uBarba: { value: r() < .3 ? 1 : 0 }, uTri: { value: C(kit.tri) }, uTri2: { value: C(kit.tri2 || kit.tri) }, uSort: { value: C(kit.sort) }, uJamb: { value: C(kit.jamb || kit.tri) }, uDet: { value: C(kit.det) }, uDes: { value: kit.des || 0 }, uPor: { value: kit.portar ? 1 : 0 }, uPiele: { value: C(PIELE[pi]) }, uPc: { value: C(pi > 3 ? PAR[0] : PAR[pr]) }, uGh: { value: C(GH[Math.floor(r() * GH.length)]) }, uCif: { value: cifre(nr) } };
    this.mesh = new THREE.Mesh(NIV ? NIV[1] : geometrieCorp(), materialJucator(this.U)); this.mesh.customDepthMaterial = materialUmbra(this.U); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = true; this.s = scala * (.965 + r() * .07); this.mesh.scale.setScalar(this.s); this.id = sam; this.P = P0(); this.L = Array.from({ length: OASE }, () => new M4()); this.S = [...Array(6)].map(() => new V3()); this.t = r() * 9; this.inv = J.map(([x, y, z]) => new M4().makeTranslation(-x, -y, -z)); this.aplecat = 0; this.vh = 0;
  }
  oase(P) {
    const W = this.L, rot = (i, x, y, z, ord = "YXZ") => { const t = TATA[i], a = J[i], b = t < 0 ? [0, 0, 0] : J[t]; tM.compose(tV.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]), tQ.setFromEuler(tE.set(x, y, z, ord)), UNU); if (t < 0) W[i].copy(tM); else W[i].multiplyMatrices(W[t], tM); };
    rot(0, P.r[0] + P.t[0] * .25, P.t[1] * -.3, -P.r[1]); rot(1, P.t[0] * .85, P.t[1] * 1.3, -P.t[2]); rot(2, P.g[0] - P.t[0] * .6, P.g[1] - P.t[1] * .8, 0);
    for (const [i, s, b] of [[3, 1, P.b[0]], [5, -1, P.b[1]]]) { rot(i, -b[0], 0, s * b[1], "XZY"); rot(i + 1, -b[2], 0, s * -.12, "XYZ"); }
    for (const [i, s, c] of [[7, 1, P.c[0]], [10, -1, P.c[1]]]) { rot(i, -c[0], 0, s * c[1], "XZY"); rot(i + 1, c[2], 0, 0); rot(i + 2, -c[3] + (P.sol ? 0 : .25), 0, 0); }
    // talpa cea mai joasă stă pe iarbă, oricât s-ar îndoi genunchii
    let jos = 9; if (P.sol > .01) for (const i of [9, 12]) for (const z of [-.07, .17]) { tV.set(0, -.085, z + .01).applyMatrix4(W[i]); jos = Math.min(jos, tV.y); } const dy = P.sol > .01 ? -jos * P.sol + P.y : P.y;
    for (let i = 0; i < OASE; i++) { this.os[i].multiplyMatrices(W[i], this.inv[i]); this.os[i].elements[13] += dy; }
  }
  /** Alege nivelul de detaliu după înălțimea jucătorului pe ecran, în pixeli. */
  detaliu(px) { if (!NIV) return; const k = this.mesh.geometry === NIV[0] ? 190 : 230, g = px > k ? NIV[0] : NIV[1]; if (this.mesh.geometry !== g) this.mesh.geometry = g; }
  /** a = jucătorul din simulare (sau cadrul din reluare); dt; ctx = {faza, tf, bucurie, trist, maini, privire} */
  arata(a, dt, ctx = {}) {
    this.t += dt; const v = Math.hypot(a.vx, a.vz), m = this.mesh, A = a.act; m.position.set(a.x, a.y || 0, a.z); m.rotation.set(0, Math.PI / 2 - a.h, 0); let P, f = 1 - Math.exp(-dt * 15);
    const fata = v > .3 ? Math.cos(Math.atan2(a.vz, a.vx) - a.h) : 1; P = v > .35 ? fuge(fata < -.3 ? -a.faza : a.faza, v * (Math.abs(fata) < .5 ? .7 : 1)) : ctx.portar || ctx.gata ? gata() : sta(this.t, this.id); if (ctx.portar && v < 2.5) P = mix(P, gata(), .7);
    const dh = Math.atan2(Math.sin(a.h - this.vh), Math.cos(a.h - this.vh)); this.vh = a.h; this.aplecat = lerp(this.aplecat, clamp(dh / Math.max(dt, .004) * v * .012, -.38, .38), .15); P.r[1] += this.aplecat;
    if (ctx.privire !== undefined && !A) P.g[1] = clamp(ctx.privire, -1.1, 1.1);
    if (A?.tip === "lov") { const t = A.t - A.T, T = A.fel === "pasa" || A.fel === "adanc" ? PAS_ : SUT, k = treapta(-.32, -.1, t) * (1 - treapta(.16, .32, t)); P = mix(P, chei(t, T), t < -.3 ? 0 : k); f = 1 - Math.exp(-dt * 40); }
    else if (A?.tip === "cap") { const t = A.t; P = chei(t, [[0, { ...P0(), b: [[.7, .8, .8], [.7, .8, .8]], c: [[-.3, .06, .8, -.4], [-.15, .06, .6, -.4]], t: [-.28, 0, 0], g: [-.35, 0], sol: 0, y: .0 }], [.10, { ...P0(), b: [[-.5, .7, .7], [-.5, .7, .7]], c: [[.15, .06, .4, -.4], [.05, .06, .35, -.4]], t: [.38, 0, 0], g: [.30, 0], sol: 0, y: .0 }], [.42, sta(0, 0)]]); f = 1 - Math.exp(-dt * 32); }
    else if (A?.tip === "alunec") { const t = A.t, k = treapta(0, .14, t), s = treapta(.72, 1.05, t); P = mix(P, { b: [[-.7, .9, .4], [-1.0, .7, .3]], c: [[.45, .25, 1.75, -.3], [1.45, .05, .12, -.2]], t: [.25, .2, 0], g: [.25, 0], r: [-.95, -.35], y: -.80, sol: 0 }, k * (1 - s)); f = 1 - Math.exp(-dt * 26); }
    else if (A?.tip === "depos") { const k = Math.sin(clamp(A.t / A.dur, 0, 1) * Math.PI); P = mix(P, { b: [[-.3, .8, .5], [.5, .7, .5]], c: [[-.25, .12, .8, .3], [1.05, .10, .25, 0]], t: [.28, .2, 0], g: [.2, 0], r: [0, 0], y: 0, sol: 1 }, k); f = 1 - Math.exp(-dt * 30); }
    else if (A?.tip === "aut") { const t = A.t / A.dur; P = chei(t, [[0, { ...P0(), b: [[2.75, .12, 1.3], [2.75, .12, 1.3]], t: [-.25, 0, 0] }], [.45, { ...P0(), b: [[2.6, .1, .5], [2.6, .1, .5]], c: [[.25, .03, .2, 0], [-.3, .03, .25, -.3]], t: [.05, 0, 0] }], [.7, { ...P0(), b: [[1.5, .1, .25], [1.5, .1, .25]], c: [[.25, .03, .2, 0], [-.35, .03, .3, -.4]], t: [.35, 0, 0] }], [1, sta(0, 0)]]); }
    else if (ctx.aut) P = { ...P0(), b: [[2.75, .12, 1.3], [2.75, .12, 1.3]], t: [-.08, 0, 0] };
    else if (A?.tip === "plonj") {                          // întins între picioare și mâini, pe laterală
      const M = manaPortar(A.z0 === undefined ? a : { act: A }, A), lat = Math.sign(A.tz - A.z0) || 1, sens = Math.cos(a.h) > 0 ? 1 : -1, la = lat * sens, jos = treapta(A.T, A.T + .28, A.t), ri = treapta(A.T + .45, A.dur, A.t), inc = Math.abs(A.tz - A.z0) > .7 ? 1 : .35, k = M.f * inc; const sus = clamp(A.ty - .3, 0, 1.7) * .5;
      const Z = { b: [[2.75, .10, .10], [2.75, .10, .10]], c: la > 0 ? [[-.15, .10, .2, -.4], [.55, .12, .9, -.2]] : [[.55, .12, .9, -.2], [-.15, .10, .2, -.4]], t: [.05, 0, la * .12], g: [-.1, 0], r: [0, 0], y: 0, sol: 0 }; P = mix(gata(), Z, Math.min(1, k * 1.25)); P.r = [0, la * lerp(0, lerp(1.45, 1.05, clamp(A.ty / 2.2, 0, 1)), k)]; P.r[1] = lerp(P.r[1], la * 1.5 * inc, jos); P.y = lerp(0, -.97 + .22 + sus * (1 - jos), k); P.sol = 1 - k; if (ri > 0) { const g = gata(); P = mix(P, g, ri); } f = 1 - Math.exp(-dt * 38);
    }
    else if (a.jos > 0) P = { b: [[.9, 1.0, .9], [.4, 1.2, .5]], c: [[.6, .2, 1.3, -.3], [.25, .1, .7, -.3]], t: [.3, .2, 0], g: [.2, 0], r: [1.35, .3], y: -.80, sol: 0 };
    else if (ctx.maini) { P.b = [[.72, .02, 1.35], [.72, .02, 1.35]]; }
    else if (ctx.zid) P = { ...P0(), b: [[.42, -.18, .55], [.42, -.18, .55]], c: [[.05, .03, .1, 0], [.05, .03, .1, 0]] };
    else if (ctx.bucurie) { const t = ctx.tf, k = this.id % 4; if (v < 1.2) { const s = Math.abs(Math.sin(t * 5 + this.id)); P = { b: [[2.7 + .2 * Math.sin(t * 9), .35, .35], [2.7 + .2 * Math.cos(t * 9), .35, .35]], c: [[.25 * s, .1, .6 * s, -.3], [.1 * s, .1, .7 * s, -.3]], t: [-.08, 0, 0], g: [-.25, 0], r: [0, 0], y: s * .32, sol: 1 }; } else P.b = k < 2 ? [[.2, 1.45, .15], [.2, 1.45, .15]] : [[2.8, .3, .2], [.6, .3, 1.5]]; }
    else if (ctx.trist && v < 1) P = { ...P0(), b: k_(this.id) ? [[2.3, .55, 2.2], [2.3, .55, 2.2]] : [[.05, .42, 1.0], [.05, .42, 1.0]], t: [.16, 0, 0], g: [.35, 0], c: [[.03, .08, .06, 0], [0, .08, .05, 0]] };
    this.P = mix(this.P, P, Math.min(1, f)); this.oase(this.P);
  }
}
const k_ = (i) => i % 2 === 0;
