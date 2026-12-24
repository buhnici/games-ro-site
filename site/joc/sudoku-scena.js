// ==== Sudoku — scena (v1, 24.12.2026) ====
// Un desen WebGL2 mic, fără pachetul 3D: fotografia mesei cu pânza goală, peste ea vopseaua căsuței alese și piesele cusute, din atlase coapte în aceeași lumină.
// Compunerea e cea din fabrica/grafica/blender/sudoku_coacere.py (`recompune`), în valorile de ecran: pânză × umbra piesei × (1 − firul) + firul × lumina locului.
// Se desenează numai când se schimbă ceva; altfel lumina ferestrei se reîmprospătează de câteva ori pe secundă, ca să nu consume bateria.
import { clamp } from "./grafica-comun.js?v=1";
import { CAMERA, CAS, FOI, FUNDAL, LEMN, MERS, NASTURI, PASUL_FIRULUI, PETICE, RAZA_NASTURE, ROSU, VOPSEA, alege, centru, pixel, proiectie, tigla, zoneVopsite } from "./sudoku-cadru.js?v=1";
import { foaieNote } from "./sudoku-creion.js?v=1";
import { cereImagine } from "./sudoku-imagini.js?v=1";

const TREPTE = [{ dpr: 1.1, tresar: 0 }, { dpr: 1.5, tresar: 1 }, { dpr: 2, tresar: 1 }], BUGET = 11, MAXIM = 60, MAXP = 1100;
const GL = `#version 300 es
precision highp float;precision highp int;
const float DIST=${CAMERA.DIST.toFixed(1)},SN=${CAMERA.SN},CS=${CAMERA.CS};
uniform vec4 uCam;uniform vec3 uTrag[4];uniform float uT,uFin,uCastig;uniform vec2 uBanda;
vec2 peMm(vec2 q){float d=(DIST*CS-1.45)/(CS-q.y*SN);return vec2(q.x*d,d*(q.y*CS+SN)-DIST*SN);}
vec3 inUV(vec2 m){float a=m.y+DIST*SN,b=1.45-DIST*CS;return vec3(m.x,a*CS+b*SN,a*SN-b*CS);}
vec2 trage(vec2 m){vec2 s=vec2(0.);if(uFin>0.)for(int i=0;i<4;i++){vec2 d=m-uTrag[i].xy;s-=d*uTrag[i].z*exp(-dot(d,d)/900.)*.055;}return s;}
vec3 ecran(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
vec3 lumina(vec2 m){float a=sin(m.x*.012+m.y*.004+uT*.11)*.6+sin(m.x*.021-m.y*.013-uT*.073+1.7)*.4,b=(m.x*.95+m.y*.31-uBanda.x)/44.;return vec3((1.+.032*uFin*a)*uCastig)+uBanda.y*exp(-b*b)*vec3(.30,.25,.16);}
`;
const V_PLAN = `${GL}uniform vec4 uLoc;out vec2 vQ;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);vQ=mix(uLoc.xy,uLoc.zw,p);gl_Position=vec4((vQ-uCam.xy)/uCam.zw*2.,0.,1.);}`;
// Sub vopsea pânza își arată mai tare firele, ca în fotografia țintă: contrastul țesăturii crește față de media locului, numai acolo unde e pânză (nu și pe cusăturile negre).
const F_FUNDAL = `${GL}uniform vec4 uRect,uLemn;uniform sampler2D uFundal,uMers;uniform vec4 uZone[6];uniform vec4 uAles[2];in vec2 vQ;out vec4 o;
float tr(float d,float l){float q=clamp(d/(2.*l)+.5,0.,1.);return q*q*(3.-2.*q);}
float tarie(vec2 m,int k,vec2 ax){float d=-1e3;for(int i=0;i<3;i++){vec4 z=uZone[k*3+i];vec2 e=min(m-z.xz,z.yw-m)+ax;d=max(d,min(e.x,e.y)-.55);}vec2 c=${(CAS / 2 - 0.5).toFixed(2)}-abs(m-uAles[k].xy);float b=(d-.55)/.45;return tr(d,.30)*(1.+.16*exp(-b*b))*(1.-tr(min(c.x,c.y),.35))*uAles[k].z;}
void main(){vec2 m=peMm(vQ),n=m-trage(m);vec3 q=inUV(n);vec2 st=(q.xy/q.z-uRect.xy)/(uRect.zw-uRect.xy);if(uLemn.z>0.&&(min(st.x,st.y)<0.||max(st.x,st.y)>1.))st=uLemn.xy+uLemn.zw*abs(mod(st/uLemn.zw,2.)-1.);vec3 b=ecran(texture(uFundal,st,-.25).rgb);
if(uAles[0].z+uAles[1].z>0.&&max(abs(n.x),abs(n.y))<110.){vec2 ax=vec2(texelFetch(uMers,ivec2(int(floor(n.y/${PASUL_FIRULUI[1]}))&511,0),0).r,texelFetch(uMers,ivec2(int(floor(n.x/${PASUL_FIRULUI[0]}))&511,1),0).r)*1.4;float k=0.;if(uAles[0].z>0.)k+=tarie(n,0,ax);if(uAles[1].z>0.)k+=tarie(n,1,ax);
if(k>0.){vec3 j=ecran(texture(uFundal,st,1.9).rgb),d=clamp(b/max(j,.05),.6,1.2);b*=pow(d,vec3(.75,.85,1.1)*min(k,1.)*smoothstep(.44,.62,j.g))*(1.-.03*min(k,1.));}b*=1.-min(k,1.16)*(1.-vec3(${VOPSEA.join(",")}));}
o=vec4(b*lumina(n),1.);}`;
// nasturii: fotografia cu toți liberi, plus diferența până la fotografiile în care unii sunt apăsați; vecinii unui nasture apăsat sunt liberi, deci diferențele nu se încurcă. Fereastra din jurul nasturelui se închide lin, acolo unde umbra lui s-a stins: 47 mm în dreapta, 23 jos, dar numai 20 în colțul unde începe nasturele de pe diagonală
const F_PETIC = `${GL}uniform vec4 uRect;uniform sampler2D uBaza,uA0,uA1;uniform vec4 uNast[10];uniform vec2 uStare[10];uniform float uArePresat;in vec2 vQ;out vec4 o;
void main(){vec2 st=(vQ-uRect.xy)/(uRect.zw-uRect.xy);vec3 l=texture(uBaza,st,-.25).rgb,b=ecran(l);vec2 m=peMm(vQ);
if(uArePresat>0.){float w0=0.,w1=0.;for(int i=0;i<10;i++){float a=uNast[i].z;if(a<=0.)continue;vec2 d=(vQ-uNast[i].xy)*DIST;float j=mix(-21.,-18.,smoothstep(20.,28.,d.x)),w=a*smoothstep(-20.5,-18.,d.x)*(1.-smoothstep(40.,47.,d.x))*smoothstep(j-2.,j,d.y)*(1.-smoothstep(17.5,20.,d.y));if((i&1)==0)w0=max(w0,w);else w1=max(w1,w);}
if(w0>0.)l+=(texture(uA0,st,-.25).rgb-l)*w0;if(w1>0.)l+=(texture(uA1,st,-.25).rgb-l)*w1;b=ecran(l);}
for(int i=0;i<10;i++){float r=length((vQ-uNast[i].xy)*DIST),k=1.-smoothstep(${(RAZA_NASTURE - 0.9).toFixed(1)},${(RAZA_NASTURE + 0.5).toFixed(1)},r);if(k<=0.)continue;b*=1.+k*(.16*uStare[i].x-.10*uNast[i].z*uArePresat);float g=dot(b,vec3(.3,.59,.11));b=mix(b,mix(vec3(g),b,.55)*.52+.045,k*uStare[i].y);}
vec2 e=min(st,1.-st)*(uRect.zw-uRect.xy)*vec2(1.,-1.)*DIST;o=vec4(b*lumina(m),smoothstep(0.,1.6,min(e.x,e.y)));}`;
const V_PIESA = `${GL}layout(location=0)in vec2 aLoc;layout(location=1)in vec2 aFoaie;layout(location=2)in vec4 aDate;out vec2 vF,vM;out vec4 vD;void main(){vM=aLoc;vF=aFoaie;vD=aDate;vec3 p=inUV(aLoc+trage(aLoc));float w=p.z/DIST;gl_Position=vec4((p.xy/p.z-uCam.xy)/uCam.zw*2.*w,0.,w);}`;
// aDate: x = cât s-a cusut, y = alfa, z = nuanța, w = felul (0 fir obișnuit, 1 firul verde al rândurilor, 2 firul roșu: aceleași împunsături albastre, recolorate)
const ROSU_GL = `vec3(${ROSU.map((q) => q[0].toFixed(4)).join()})*pow(vec3(y),vec3(${ROSU.map((q) => q[1].toFixed(2)).join()}))+vec3(${ROSU.map((q) => q[2].toFixed(4)).join()})`;
const F_PIESA = `${GL}uniform sampler2D uFir,uUmbra,uOrdine,uLumina;in vec2 vF,vM;in vec4 vD;out vec4 o;
void main(){vec4 c=texture(uFir,vF,-.3);c.rgb=ecran(c.rgb);if(vD.w>1.5){float y=dot(c.rgb,vec3(.3,.59,.11));c.rgb=clamp(${ROSU_GL},0.,1.);}c.rgb*=c.a;float m=min(texture(uUmbra,vF).r*1.35,1.),v=vD.y;if(vD.x<1.){float q=texture(uOrdine,vF).r,p=vD.x*1.04;v*=1.-smoothstep(p-.02,p+.02,q);if(vD.x<=0.)v=0.;}
vec2 l=(vec2(116.)+vec2(vM.x,-vM.y))/232.;float g=clamp(texture(uLumina,l).r*1.5,.55,1.4);vec3 f=c.rgb;if(vD.w>.5&&vD.w<1.5){float y=dot(f,vec3(.3,.59,.11));f=mix(vec3(y)*vec3(.46,1.30,.80),f*vec3(.38,1.20,1.0),.35);}
o=vec4(f*g*vD.z*v*lumina(vM),mix(1.,m,v)*(1.-c.a*v));}`;
// creionul prinde pe firele ridicate ale pânzei și sare peste cele joase
const F_NOTA = `${GL}uniform sampler2D uNote,uFundal,uLumina;uniform vec4 uRect;uniform vec2 uEcran;in vec2 vF,vM;in vec4 vD;out vec4 o;
void main(){vec2 q=uCam.xy+(gl_FragCoord.xy/uEcran-.5)*uCam.zw;float y=dot(ecran(texture(uFundal,(q-uRect.xy)/(uRect.zw-uRect.xy)).rgb),vec3(.3,.59,.11));vec2 l=(vec2(116.)+vec2(vM.x,-vM.y))/232.;float g=clamp(texture(uLumina,l).r*1.5,.55,1.4),r=y/(g*.759),a=texture(uNote,vF,-.3).a*mix(.34,1.,smoothstep(.74,.97,r))*vD.y;o=vec4(vec3(.165,.155,.165)*a*g,1.-a);}`;

const NEGRU = new Uint8Array([0, 0, 0, 255]);

export async function creeazaScena(canvas, M, { mobil = false } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "default" }); if (!gl) throw new Error("fără WebGL2");
  const robot = new URLSearchParams(location.search).get("robot") === "1", px = new Uint8Array(4); let treapta = 2, fixa = false, pierdut = false, V = null, murdar = true, ultima = 0, gataTot = false, desene = 0, vazut = false; canvas.style.opacity = "0";   // până la primul desen se vede fotografia pusă de CSS, din spatele canvasului
  /* programele */
  const program = (v, f) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return { p, u: {} };
  };
  const incheie = (P) => { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("shader: " + (gl.getProgramInfoLog(P.p) || gl.getAttachedShaders(P.p).map((s) => gl.getShaderInfoLog(s)).join(" | "))); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i); P.u[a.name.replace("[0]", "")] = gl.getUniformLocation(P.p, a.name); } return P; };
  const pF = program(V_PLAN, F_FUNDAL), pN = program(V_PLAN, F_PETIC), pP = program(V_PIESA, F_PIESA), pC = program(V_PIESA, F_NOTA); [pF, pN, pP, pC].forEach(incheie);
  /* texturile: fotografiile se micșorează în lumină liniară, ca la o cameră; altfel pânza, plină de fire, s-ar închide la culoare pe ecranele mici */
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE), tex = new Map(), aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const leaga = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
  function textura(sursa, { gri = false, alfa = false, mip = true, oglinda = false, L = 0, H = 0 } = {}) {
    const t = gl.createTexture(); leaga(7, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alfa); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); const f = gri ? [gl.R8, gl.RED] : alfa ? [gl.RGBA8, gl.RGBA] : [gl.SRGB8_ALPHA8, gl.RGBA];
    if (ArrayBuffer.isView(sursa)) gl.texImage2D(gl.TEXTURE_2D, 0, f[0], L, H, 0, f[1], gl.UNSIGNED_BYTE, sursa); else gl.texImage2D(gl.TEXTURE_2D, 0, f[0], f[1], gl.UNSIGNED_BYTE, sursa);
    const w = oglinda ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : gl.NEAREST); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 2); }
    return t;
  }
  // `alfa` = culoare înmulțită cu transparența (creionul); firele rămân cu culoarea întreagă, întinsă și dincolo de margine, ca să se micșoreze curat
  /** Textura unei imagini, după nume: până vine e null, oricâte încercări trebuie. `gata` = cum s-a terminat prima. */
  function cere(nume, opt) { let e = tex.get(nume); if (!e) { e = { t: null }; tex.set(nume, e); e.gata = cereImagine(nume, (i) => { if (pierdut) return; e.t = textura(i, opt); e.L = i.naturalWidth; murdar = true; }); } return e; }
  const negru = textura(NEGRU, { mip: false, L: 1, H: 1 }), mers = textura(MERS, { gri: true, mip: false, L: 512, H: 2 }); let note = null;
  /** Pe ecranele mari și dese se iau fișierele mari; pe telefon, cele mici sunt deja mai fine decât ecranul. */
  const dens = () => Math.min(window.devicePixelRatio || 1, TREPTE[2].dpr) * (V ? Math.abs(pixel(V, 1, 0)[0] - pixel(V, 0, 0)[0]) : 1.7), mare = () => !mobil && dens() > 5 && maxTex >= 4096;
  const set = (q) => ["atlas", "semne"].map((n) => ({ fir: cere(`${n}${q}_fir.webp`), umbra: cere(`${n}${q}_umbra.webp`, { gri: true }), ordine: cere(`${n}${q}_ordine.webp`, { gri: true }) })), intreg = (F) => F.every((q) => q.fir.t && q.umbra.t && q.ordine.t);
  /** Foile pieselor. Pagina pornită mică și trecută apoi pe tot ecranul le aduce pe cele mari în fundal și le schimbă abia când au venit toate. */
  let suf = null; const foi = () => { suf ??= mare() ? "_mare" : ""; if (!suf && gataTot && mare() && intreg(set("_mare"))) suf = "_mare"; return set(suf); };
  const fund = (n) => { const m = n === "lat" && gataTot && mare() && cere("fundal_lat_mare.webp", { oglinda: true }), e = cere(`fundal_${n}.webp`, { oglinda: true }); return m && m.t ? m : e; },   // fotografia mare vine după pornire, peste cea mică
    petic = (n) => cere(`${n}.webp`), lumina = (n) => cere(`lumina_${n}.png`, { gri: true }), lum = () => lumina(V.fundal === "lat" ? "lat" : "inalt");
  const apasate = () => (gataTot ? [0, 1].map((k) => petic(`nasturi_${V.nasturi}_apasat_${k}`)) : [{ t: null }, { t: null }]);
  /* geometria pieselor: patru colțuri de piesă, un singur tampon */
  const date = new Float32Array(MAXP * 4 * 8), vao = gl.createVertexArray(), tampon = gl.createBuffer(), ind = gl.createBuffer(), gol = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, date.byteLength, gl.DYNAMIC_DRAW);
  [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ind); const ix = new Uint16Array(MAXP * 6); for (let i = 0; i < MAXP; i++) ix.set([0, 1, 2, 2, 1, 3].map((q) => q + i * 4), i * 6); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);

  function scrie(lista) {
    let n = 0;
    for (const p of lista) {
      if (n >= MAXP) break; const [f, tx, ty, [a, b, c, d], k, gros] = tigla(p.fel, p.v, p.k), [lw, lh] = FOI[f], { x, y } = p, cs = Math.cos(p.rot), sn = Math.sin(p.rot);
      for (let q = 0; q < 4; q++) { const X = q & 1 ? b : a, Y = q & 2 ? c : d, o = (n * 4 + q) * 8; const gx = gros ? X * gros[0] : X, gy = gros ? Y * gros[1] : Y; date[o] = x + gx * cs - gy * sn; date[o + 1] = y + gx * sn + gy * cs; date[o + 2] = (tx + (X - a) * k) / lw; date[o + 3] = (ty + (d - Y) * k) / lh; date[o + 4] = p.p; date[o + 5] = p.alfa; date[o + 6] = p.ton; date[o + 7] = p.fel === "verde_o" || p.fel === "verde_v" ? 1 : p.fel === "gresit" ? 2 : 0; }
      n++;
    }
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferSubData(gl.ARRAY_BUFFER, 0, date, 0, n * 32); return n;
  }
  const comune = (P) => {
    gl.useProgram(P.p); const u = P.u, a = V.H / V.L, fin = TREPTE[treapta].tresar && !Z.fixLumina ? 1 : 0; gl.uniform4f(u.uCam, V.u, V.v, V.tw, V.tw * a); if (u.uFin) gl.uniform1f(u.uFin, fin); if (u.uT) gl.uniform1f(u.uT, M.timpLumina); if (u.uCastig) gl.uniform1f(u.uCastig, castig); const b = M.banda; if (u.uBanda) gl.uniform2f(u.uBanda, b[0], b[1]);
    if (u.uTrag) { const t = new Float32Array(12); M.trage().forEach((q, i) => t.set(q, i * 3)); gl.uniform3fv(u.uTrag, t); } return u;
  };
  const pe = (u, nume, unitate, t) => { leaga(unitate, t || negru); if (u[nume]) gl.uniform1i(u[nume], unitate); };

  // Micșorată de ecran, o fotografie iese cu o idee mai închisă decât aceeași scenă randată direct la mărimea mică (măsurat față de imaginile Cycles: 3%)
  let castig = 1;
  function picteaza() {
    const s = TREPTE[treapta], d = Math.min(window.devicePixelRatio || 1, s.dpr), w = Math.max(1, Math.round(V.L * d)), h = Math.max(1, Math.round(V.H * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    desene = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.bindVertexArray(gol);
    let F0 = fund(V.fundal), nf = V.fundal; if (!F0.t) { const x = [...tex].find(([n, e]) => n.startsWith("fundal_") && e.t); if (!x) { gl.clearColor(0.24, 0.16, 0.09, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; } F0 = x[1]; nf = /_(inalt|lat|mediu)/.exec(x[0])[1]; }   // ecranul tocmai s-a rotit: până vine fotografia lui, cealaltă stă la locul ei adevărat, iar în rest se vede lemn din ea
    const f = F0.t, R = FUNDAL[nf].uv, a = V.H / V.L, k0 = F0.L ? Math.log2((F0.L * V.tw) / (R[2] - R[0]) / w) : 0; castig = 1 + 0.03 * clamp(k0 / 0.45, 0, 1); if (!vazut) { vazut = true; canvas.style.opacity = ""; }
    /* masa, pânza goală și vopseaua */
    let u = comune(pF); pe(u, "uFundal", 0, f); pe(u, "uMers", 1, mers); gl.uniform4f(u.uRect, ...R); gl.uniform4f(u.uLemn, ...(nf === V.fundal ? [0, 0, 0, 0] : LEMN[nf])); gl.uniform4f(u.uLoc, V.u - V.tw / 2, V.v - (V.tw * a) / 2, V.u + V.tw / 2, V.v + (V.tw * a) / 2);
    const z = new Float32Array(24), al = new Float32Array(8); M.vopsele.slice(-2).forEach((v, k) => { zoneVopsite(v.i).forEach((q, i) => z.set(q, (k * 3 + i) * 4)); al.set([...centru(v.i), v.k, 0], k * 4); }); gl.uniform4fv(u.uZone, z); gl.uniform4fv(u.uAles, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); desene++;
    /* uneltele și nasturii */
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); u = comune(pN); const nst = new Float32Array(40), st = new Float32Array(20);
    const lipeste = (nume, a0, a1, cu) => { const t = petic(nume).t; if (!t) return; const r = PETICE[nume]; pe(u, "uBaza", 0, t); pe(u, "uA0", 1, a0); pe(u, "uA1", 2, a1); gl.uniform1f(u.uArePresat, a0 && a1 ? 1 : 0); gl.uniform4fv(u.uNast, cu ? nst : new Float32Array(40).fill(9)); gl.uniform2fv(u.uStare, cu ? st : new Float32Array(20)); gl.uniform4f(u.uRect, ...r); gl.uniform4f(u.uLoc, r[0], r[3], r[2], r[1]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); desene++; };
    NASTURI[V.nasturi].forEach(([x, y], i) => { const b = M.apas[i], q = proiectie(x, y, 5); nst.set([q[0], q[1], b.k, 0], i * 4); st.set([b.viu * (1 - b.k), b.stins], i * 2); });
    if (V.unelte) for (const n of ["ac", "foarfece", "mosor"]) lipeste(n); const ap = apasate(); lipeste(`nasturi_${V.nasturi}`, ap[0].t, ap[1].t, true);
    /* piesele cusute: fiecare cu umbra ei pe pânză, în ordinea în care stau una peste alta */
    const F = foi(), L = lum().t; if (intreg(F) && L) {
      const lista = M.lista, n = scrie(lista); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE); note ||= textura(foaieNote(), { alfa: true });
      let foaie = null; for (let i = 0; i < n; ) {
        const p = lista[i], q = p.fel === "nota" ? "note" : p.strat === 4 ? "atlas" : "semne";
        if (q !== foaie) { foaie = q; if (q === "note") { u = comune(pC); pe(u, "uNote", 0, note); pe(u, "uFundal", 1, f); pe(u, "uLumina", 3, L); gl.uniform4f(u.uRect, ...R); gl.uniform2f(u.uEcran, w, h); } else { const e = F[q === "atlas" ? 0 : 1]; u = comune(pP); pe(u, "uFir", 0, e.fir.t); pe(u, "uUmbra", 1, e.umbra.t); pe(u, "uOrdine", 2, e.ordine.t); pe(u, "uLumina", 3, L); } }
        let k = 1; if (q === "note") while (i + k < n && lista[i + k].fel === "nota") k++; if (p.asteapta > 0 && p.p === 0) { i += k; continue; }
        gl.drawElements(gl.TRIANGLES, k * 6, gl.UNSIGNED_SHORT, i * 12); desene++; i += k;
      }
    }
    gl.bindVertexArray(null);
  }

  /* treapta: aceeași purtare ca `creeazaRandator` din codul comun, care e legat de three.js */
  let ocupat = false, lente = 0, nr = 0, rele = 0, bune = 0, liniste = 0, rabda = 0, rabdare = 8, sarite = 20, proba = 0; const cazute = [0, 0, 0], asteapta = (ms) => new Promise((r) => setTimeout(r, ms)), iarta = () => { sarite = 12; lente = nr = 0; liniste = 0; };
  const cost = (n = 5) => { if (!V || pierdut) return 0; const c = []; for (let i = 0; i <= n; i++) { const t = performance.now(); picteaza(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const x = performance.now() - t; if (i) c.push(x); if (i && x > 300) return x; } return c.sort((a, b) => a - b)[n >> 1]; };
  const puneTreapta = (t) => { treapta = clamp(t, 0, 2); murdar = true; iarta(); };
  async function calibreaza() {
    ocupat = true; let c = 0;
    try { for (;;) { if (fixa) return true; c = cost(); if (c > BUGET) { await asteapta(150); if (pierdut || fixa) return true; c = Math.min(c, cost()); } if (c <= BUGET || !treapta) break; puneTreapta(c > BUGET * 8 ? 0 : treapta - 1); await asteapta(0); if (pierdut || fixa) return true; } } finally { ocupat = false; iarta(); }
    return c <= MAXIM;
  }
  /** Pe ecranele liniștite treapta urcă la loc, dacă placa s-a eliberat. După urcare se mai măsoară o dată, peste jumătate de secundă: poate a fost doar un moment liber. */
  const inapoiJos = () => { rabda = rabdare; rabdare *= 2; bune = 0; puneTreapta(treapta - 1); };
  function urca(dt) {
    if (proba > 0 && !fixa && !pierdut && !ocupat) { proba -= dt; if (proba <= 0 && treapta && cost() > BUGET) inapoiJos(); return; }
    if (fixa || pierdut || ocupat || treapta > 1 || cazute[treapta + 1] > 1 || M.lista.length < 9) return; rabda -= dt; liniste += dt; if (rabda > 0 || liniste < 1.5) return;
    liniste = 0; const t = treapta; if (cost(3) > BUGET * 0.65) { bune = 0; return; } if (++bune < 2) return; bune = 0; puneTreapta(t + 1); if (cost() > BUGET) inapoiJos(); else proba = 0.5;
  }
  function urmareste(dt, des, cat) {
    if (fixa || pierdut || ocupat) return; if (sarite > 0) { sarite--; return; } if (!treapta) return; nr++; if ((des && dt > 1 / 45) || cat > BUGET) lente++; if (nr < 40) return; const rau = lente > 16; nr = lente = 0; if (!rau || cost(3) <= BUGET + 2) { rele = 0; return; } if (++rele >= 2) { rele = 0; cazute[treapta]++; puneTreapta(treapta - 1); }
  }

  const Z = {
    fixLumina: false, get treapta() { return treapta; },
    marime(v) { V = v; murdar = true; fund(V.fundal); petic(`nasturi_${V.nasturi}`); iarta(); },
    /** Aduce restul imaginilor, după ce masa se vede, și alege treapta. Fals = placa e prea lentă. */
    async gata() {
      await Promise.all([fund(V.fundal).gata, petic(`nasturi_${V.nasturi}`).gata, lumina("inalt").gata, lumina("lat").gata, ...foi().flatMap((f) => [f.fir.gata, f.umbra.gata, f.ordine.gata])]); if (pierdut) return true; if (robot) { const e = gl.getError(); if (e && !gl.isContextLost()) throw new Error("WebGL " + e); }
      murdar = true; const bun = await calibreaza(); return bun;
    },
    /** După „Pornește”: nasturii apăsați și, pe telefon, nasturii pentru ecranul rotit. Nu țin pornirea pe loc. */
    restul() { if (V) { if (mobil && !gataTot) setTimeout(() => { if (!pierdut) petic(`nasturi_${alege(V.H, V.L).nasturi}`); }, 2500); gataTot = true; apasate(); } murdar = true; },
    /** Are ce arăta: nasturii și lumina ecranului de acum și măcar o fotografie a mesei. */
    get nasturi() { return pierdut || !V || !!petic(`nasturi_${V.nasturi}`).t; },
    get intreg() { return Z.nasturi && !!lum().t && [...tex].some(([n, e]) => n.startsWith("fundal_") && e.t); },
    /** Un cadru; întoarce fals cât timp nu are ce arăta, iar atunci cronometrul stă. */
    cadru(dt, viu, linistit = false, sta = false) {
      if (pierdut || !V || ocupat) return false; ultima += dt; if (linistit) urca(dt); const lumina = treapta > 0 && !M.redus && !sta && ultima > 0.2; const are = Z.intreg; if (!viu && !murdar && !lumina) return are;
      ultima = 0; murdar = false; const t = performance.now(); picteaza(); if (!linistit) urmareste(dt, viu, performance.now() - t); return are;
    },
    pierdut() { pierdut = true; canvas.style.opacity = "0"; }, murdareste() { murdar = true; }, cost, fixeaza(t) { fixa = true; puneTreapta(t); },
    info() { const d = gl.getExtension("WEBGL_debug_renderer_info"); return { treapta, placa: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", dpr: Math.min(window.devicePixelRatio || 1, TREPTE[treapta].dpr), texturi: tex.size, desene, piese: M.piese.size, fel: V?.fel, fundal: V?.fundal, mare: suf }; },
  };
  return Z;
}
