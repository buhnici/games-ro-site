// Aripi: scena pe placa grafică. Fotografiile din Blender stau în benzi, una în spatele alteia; fiecare are culoarea ei și, deoparte, câtă lumină prinde de la fiecare soare. Ora zilei e suma lor.
// Se desenează în lumină adevărată (numere peste 1), într-o țintă a noastră, iar la urmă trece prin curba de film. Barza e un model adevărat, desenat mai mare într-o plăcuță a ei și pus micșorat în peisaj.
import * as T0 from "/lib/three-grafica-1.js";
import * as G from "./grafica-comun.js?v=1";
import * as I from "./aripi-imagini.js?v=1";
import { P, clamp, trepte, vedere, lumini, lum, spreSoare, fugaUmbrei, imaginea, drumul, creeazaOre, URMATORUL, STALPI } from "./aripi-cadru.js?v=1";
import { LUME, LATIME, TRECERE, BARZA } from "./aripi.js?v=1";

/* Canvasul primește o singură imagine gata făcută, deci nu are nevoie de netezire și nici de adâncime. Randatorul comun nu întreabă; i se dă un three.js în care randatorul e făcut așa. */
const T = { ...T0, WebGLRenderer: class extends T0.WebGLRenderer { constructor(o) { super({ ...o, antialias: false, depth: false, stencil: false }); } } };
const TREPTE = [{ nume: "mică", dpr: 1, umbre: 256 }, { nume: "medie", dpr: 1.5, umbre: 512 }, { nume: "mare", dpr: 2, umbre: 512 }], PIXELI = 4.4e6;

const grade = Math.PI / 180, f3 = (x) => x.toFixed(6), soare = ["zori", "zi", "apus"].map((n) => `vec2(${fugaUmbrei(n).map(f3)})`), NOR = 1.95;
const VS = "uniform float ux;varying vec2 u,p;void main(){u=vec2(uv.x*ux,uv.y);vec4 w=modelMatrix*vec4(position,1.);p=vec2(w.x,-w.y);gl_Position=projectionMatrix*viewMatrix*w;}";
/** Materialul benzilor: culoare × lumini + ferestre, umbrele lungi ale plopilor, apoi aerul dintre noi și ele. `fel`: 0 zare și iarbă, 0,4 sat, 1 lan, 2 mal, 3 crengile, 4 obstacol. */
const FS = `precision highp float;varying vec2 u,p;uniform sampler2D a,b,c;uniform vec3 zori,zi,apus,cer,aerc,fer,ochi,st[${STALPI}];uniform vec2 aer,leg;uniform float dens,sat,abur,cat,og,dx,fel,cx,al,timp;uniform int ns;
float tr(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float umbra(vec2 t){float s=clamp((p.y-430.)/170.,.2,1.),dy=${P.lume.plan_barza.toFixed(1)}*(1./s-1.),h=dy*t.x,X=(p.x-cx)/s+cx-dy*t.y,m=0.;for(int j=0;j<${STALPI};j++){if(j>=ns)break;float T=440.-st[j].y+14.,q=X-st[j].x-30.,i=st[j].z,l=(27.+5.*sin(h*.045+i*1.7)+3.*sin(h*.13+i))*pow(clamp((T-h)/55.,0.,1.),.55)*(.62+.38*tr(8.,40.,h)),e=4.+.06*dy;if(h<T)m=max(m,tr(l+e,l-e,abs(q))*clamp(1.-.00035*dy,.45,1.)*tr(599.,594.,p.y));}return p.y>460.&&p.y<599.?m:0.;}
void main(){vec2 w=vec2(u.x+dx,u.y);if(leg.x>0.){float q=leg.y>.5?w.y*w.y:pow(max(1.-w.y,0.),1.4);w.x+=leg.x*q*(sin(timp*1.35+p.y*.017+p.x*.004)+.4*sin(timp*2.9+p.y*.05));}if(og>.5)w.x=1.-w.x;vec4 A=texture2D(a,w);if(A.a<.002)discard;vec3 L=texture2D(b,w).rgb,Q=texture2D(c,w).rgb;L=L*L*${P.coduri.LMAX.toFixed(2)};float C=Q.r*Q.r*${P.coduri.CMAX.toFixed(2)},F=Q.b*Q.b*${P.coduri.FMAX.toFixed(2)};if(F<.02)F=0.;if(og>.5)L=L.bgr;
if(fel>.5&&fel<2.5){vec3 z=vec3(0.);if(zori.r>.01)z.r=umbra(${soare[0]});if(zi.r>.01)z.g=umbra(${soare[1]});if(apus.r>.01)z.b=umbra(${soare[2]});L*=1.-.82*z;if(fel>1.5){float r=0.,d=p.y-598.;d/=d<0.?12.:6.;for(int j=0;j<${STALPI};j++){if(j>=ns)break;r=max(r,exp(-pow(abs(p.x-st[j].x-30.)/38.,4.)));}r*=exp(-d*d);L*=1.-.58*r;C*=1.-.58*r;}}
vec3 k=A.rgb;if(sat<.999){float M=max(k.r,max(k.g,k.b)),m=min(k.r,min(k.g,k.b)),s=sat*(1.-.82*pow(1.-m/max(M,1e-4),3.));k=k*s+dot(k,ochi)*(1.-s);}
vec3 r=(k*(L.r*zori+L.g*zi+L.b*apus+C*cer))*cat;if(fel<3.5){float f=clamp((aer.x+aer.y*Q.g+abur*(fel<.25?0.:fel<.5?1.:fel<1.5?tr(-.12,.42,Q.g):0.))*dens,0.,.97);r=(r+F*fer)*(1.-f)+aerc*f+F*fer*f*.55;}
gl_FragColor=vec4(r*A.a,A.a)*al;}`;
const CER = `precision highp float;varying vec2 u,p;uniform sampler2D a,b;uniform vec3 pa[24],pb[24];uniform float sa,sb,t,cx,nor;
void main(){vec2 w=vec2((200.+p.x-cx+nor-(${P.cer.x0.toFixed(1)}))/${(P.cer.x1 - P.cer.x0).toFixed(1)},1.-(p.y-(${P.cer.y0.toFixed(1)}))/${(P.cer.y1 - P.cer.y0).toFixed(1)});vec3 A=texture2D(a,w).rgb*sa;if(t>0.){float y=clamp((1.-w.y)*24.-.5,0.,23.);int i=int(min(y,22.));float f=y-float(i);vec3 q=mix(pb[i],pb[i+1],f)/max(mix(pa[i],pa[i+1],f),1e-4);float t1=smoothstep(0.,.62,t),t2=smoothstep(.45,1.,t);A=A*pow(q,vec3(t1))*(1.-t2);if(t2>0.)A+=texture2D(b,w).rgb*sb*pow(q,vec3(t1-1.))*t2;}gl_FragColor=vec4(A,1.);}`;
/** Curba de film: AgX din three.js, cu puțin contrast și puțină saturație; colțurile abia mai închise, o granulație fină care stă pe loc și ascunde treptele cerului de noapte. */
const FILM = `precision highp float;varying vec2 u;uniform sampler2D t;uniform float e;
const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859),O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),A=mat3(.6274,.0691,.0164,.3293,.9195,.088,.0433,.0113,.8956),Z=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
void main(){vec2 p=u*2.-1.;vec3 x=texture2D(t,u).rgb*(1.-${(P.film.colturi * 0.5).toFixed(4)}*pow(dot(p,p),1.2))*e;x=I*(A*max(x,0.));x=clamp((log2(max(x,1e-10))+12.47393)/16.500069,0.,1.);vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;float l=dot(x,vec3(.2126,.7152,.0722));x=max(l+(pow(max(x,0.),vec3(${P.film.contrast}))-l)*${P.film.saturatie},0.);x=clamp(Z*pow(max(O*x,0.),vec3(2.2)),0.,1.);x=mix(x*12.92,1.055*pow(max(x,1e-6),vec3(1./2.4))-.055,step(.0031308,x));
vec3 h=fract(gl_FragCoord.xyx*.1031);h+=dot(h,h.yzx+33.33);gl_FragColor=vec4(x+(fract((h.x+h.y)*h.z)-.5)*${(P.film.granulatie * 2).toFixed(4)},1.);}`;
const PLIN = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,0.,1.);}", LOCAL = "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
/** Umbra berzei pe drum: silueta ei văzută de sus, turtită și neclară după înălțime; se înmulțește cu ce e dedesubt. */
const UMBRA_V = "uniform sampler2D a;uniform vec2 s;varying vec2 u;varying float vf;float g(vec2 c){float r=0.,w=0.;for(int i=-3;i<4;i++)for(int j=-3;j<4;j++){vec2 d=vec2(i,j)*.8;float e=exp(-dot(d,d)*.5);r+=e*texture2D(a,c+d*s).a;w+=e;}return r/w;}void main(){u=uv*1.6-.3;vf=max(max(g(vec2(.5)),max(g(vec2(.46,.5)),g(vec2(.56,.5)))),.2);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const UMBRA_F = "precision highp float;uniform sampler2D a;uniform vec2 s;uniform vec3 parte;uniform float tare;varying vec2 u;varying float vf;void main(){float r=0.,w=0.;for(int i=-3;i<4;i++)for(int j=-3;j<4;j++){vec2 d=vec2(i,j)*.84,c=u+d*s;float e=exp(-dot(d,d)*.5);w+=e;if(c.x>0.&&c.y>0.&&c.x<1.&&c.y<1.)r+=e*texture2D(a,c).a;}gl_FragColor=vec4(1.-min(min(r/w/vf,1.)*tare,.94)*(1.-parte),1.);}";
const NORI = "float h(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float z(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}";
/** Fumul din hornuri: un val moale care urcă, se lasă pe vânt și se destramă. Vârtejurile au aceeași mărime în toate părțile, altfel fumul se rupe în fire. */
const FUM = `precision highp float;varying vec2 u;uniform float timp,sem,tare;uniform vec3 cul;${NORI}
void main(){float y=u.y,m=.17+.58*pow(y,1.3)+(.09*sin(y*3.6-timp*.3+sem)+.03*sin(y*8.-timp*.55+sem*2.))*y,l=.05+.17*pow(y,.75);vec2 c=vec2((u.x-m*.6)*3.6+sem,y*4.3-timp*.3);float n=.55*z(c)+.3*z(c*2.1+3.)+.15*z(c*4.2),q=(u.x-m+(n-.5)*.16*y)/l,d=exp(-q*q*1.25)*(.3+.7*smoothstep(.25,.8,n+.3*(1.-y)))*smoothstep(0.,.05,y)*pow(1.-y,1.5)*tare;gl_FragColor=vec4(cul*d,d);}`;
/** Păsări foarte departe, de mărimi diferite: două linii subțiri care bat rar, fiecare în ritmul ei, puțin aplecate. */
const PASARI_V = "attribute vec3 fz;uniform float px,timp;varying float b,e,m;void main(){b=sin(timp*fz.x+fz.y)*smoothstep(-.1,.6,sin(timp*(.21+.05*fz.x)+fz.y*2.));e=.3*sin(fz.y*5.+timp*.13);vec4 w=modelMatrix*vec4(position,1.);w.y+=2.5*sin(timp*.31+fz.y);gl_Position=projectionMatrix*viewMatrix*w;m=px*fz.z;gl_PointSize=m;}";
const PASARI_F = "precision highp float;varying float b,e,m;uniform vec4 cul;void main(){vec2 q=(gl_PointCoord-.5)*2.;q=vec2(q.x+e*q.y,q.y-e*q.x);float x=abs(q.x),y=-(b*.5+.14)*x*(1.7-x)+.1,g=.07*(1.-x*.75)+.05*exp(-x*x*60.),d=abs(q.y-y)-g,n=2.4/m;float a=smoothstep(n,-n*.4,d)*smoothstep(.95,.6,x);gl_FragColor=vec4(cul.rgb,1.)*a*cul.a;}";
const LICURICI_V = "attribute vec3 fz;uniform float px,timp,tare;varying float s;void main(){vec4 w=modelMatrix*vec4(position,1.);w.x+=9.*sin(timp*.5*fz.x+fz.y);w.y+=6.*sin(timp*.8*fz.x+fz.z);s=tare*pow(max(0.,sin(timp*1.1*fz.x+fz.z*3.)),3.);gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=px*15.;}";
const LICURICI_F = "precision highp float;varying float s;void main(){vec2 q=(gl_PointCoord-.5)*2.;float d=dot(q,q);gl_FragColor=vec4(vec3(1.25,1.5,.42)*(exp(-d*42.)*1.8+exp(-d*7.)*.16)*s*step(d,1.),0.);}";
const PENE_V = "varying vec2 u;varying float l;uniform vec3 dir;uniform float od,ow;void main(){u=uv;vec3 n=normalize(mat3(modelMatrix)*normal);l=.35+.65*abs(dot(n,dir));gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}";
const PENE_F = "precision highp float;varying vec2 u;varying float l;uniform sampler2D a;uniform vec3 sol,cer;void main(){vec4 A=texture2D(a,u);float q=smoothstep(.12,.6,A.a);if(q<.004)discard;gl_FragColor=vec4(A.rgb*(sol*l+cer*.8)*q,q);}";
/** O plăcuță desenată mai mare decât pe ecran, pusă micșorat: marginile ies netede. */
const MICSORAT = "precision highp float;varying vec2 u;uniform sampler2D t;uniform float px;void main(){vec4 r=vec4(0.);for(int i=0;i<3;i++)for(int j=0;j<3;j++)r+=texture2D(t,u+(vec2(i,j)-1.)*px/3.,-1.5);gl_FragColor=r/9.;}";
/** Hornurile din banda satului: unde sunt (unități din bandă, y pe lume) și cât fum scot. */
const HORNURI = [[131, 383, 0.34], [895, 401, 0.28], [1366, 386, 0.36], [1976, 393, 0.3]];

const amestec = { transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true };
const culoarea = (v) => new T.Vector3(...v), candva = () => new Promise((ok) => (document.hidden ? setTimeout(ok, 8) : requestAnimationFrame(() => ok())));

export async function creeazaScena(canvas, { redus = () => false, mic = false, miscare: M, cutii = false }) {
  const F = M.F; canvas.width = canvas.height = 1;
  const grupe = { sat: I.pachet("sat", mic), camp: I.pachet("camp", mic), copaci: I.pachet("copaci", mic) }, glb = I.fisier("barza.glb"); for (const p of [...Object.values(grupe), glb]) p.catch(() => {});
  let L = 2, H = 2, V = vedere(4, 3), D = 1, viu = true, murdar = true, ultima = "", tinte = 0;
  const film = new T.Scene(), spate = new T.Scene(), mijloc = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 0, -1, -400, 400);
  const R = G.creeazaRandator(T, canvas, { culoare: false, bloom: 0, inainte: () => picteaza(), laTreapta: () => { murdar = true; marimi(); } }), r = R.renderer;
  Object.defineProperty(R, "setari", { get: () => { const s = TREPTE[R.treapta]; return { ...s, esantioane: 0, dpr: Math.min(s.dpr, Math.sqrt(PIXELI / (L * H))) }; } });   // filmul e o singură trecere: compunerea comună ar cere degeaba trei ținte cu netezire
  r.setClearColor(0, 0); r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;

  /* texturile */
  const poze = new Set(), GOL = new T.DataTexture(new Uint8Array(4), 1, 1); GOL.needsUpdate = true;
  async function poza(blob, { srgb = false, rep = false, mip = false } = {}) {
    const { imagine, intoarsa } = await I.desface(blob), t = new T.Texture(imagine); t.flipY = !intoarsa; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = mip ? 4 : 1; t.needsUpdate = true;
    t.userData.octeti = imagine.width * imagine.height * 4 * (mip ? 4 / 3 : 1); t.onUpdate = () => { t.onUpdate = null; imagine.close?.(); }; poze.add(t); return t;
  }
  /** În placă, câte patru pe cadru, sub prima imagine: o textură urcată abia când se desenează prima dată ar opri jocul în loc. */
  const urca = async (l) => { let n = 0; for (const t of l) { if (!viu || R.pierdut) return; r.initTexture(t); if (++n % 4 === 0) await candva(); } };
  const arunca = (t) => { if (t && poze.delete(t)) t.dispose(); };

  /* luminile orei */
  const o = lumini({}, "zori", null, 0), U = { zori: { value: culoarea(o.zori) }, zi: { value: culoarea(o.zi) }, apus: { value: culoarea(o.apus) }, cer: { value: culoarea(o.cer) }, aerc: { value: culoarea(o.aer) }, fer: { value: culoarea(o.fer) }, dens: { value: 0 }, sat: { value: 1 }, abur: { value: 0 }, ochi: { value: culoarea(P.ochi_noaptea) }, st: { value: Array.from({ length: STALPI }, () => new T.Vector3()) }, ns: { value: 0 }, cx: { value: 200 }, timp: { value: 0 } };
  const patrat = new T.PlaneGeometry(1, 1), pune = (m, x0, x1, y0, y1) => { m.position.set((x0 + x1) / 2, -(y0 + y1) / 2, 0); m.scale.set(x1 - x0, y1 - y0, 1); }, plansa = (mat, ordine, scena = spate) => { const m = new T.Mesh(patrat, mat); m.renderOrder = ordine; m.frustumCulled = false; scena.add(m); return m; };
  const strat = (x) => new T.ShaderMaterial({ ...amestec, vertexShader: VS, fragmentShader: FS, uniforms: { ...U, a: { value: GOL }, b: { value: GOL }, c: { value: GOL }, aer: { value: new T.Vector2() }, leg: { value: new T.Vector2() }, cat: { value: 1 }, og: { value: 0 }, dx: { value: 0 }, fel: { value: 0 }, al: { value: 1 }, ux: { value: 1 }, ...x } });

  /* cerul: cel mult două în placă, cel de pe ecran și cel care vine. Până sosește cerul unei ore, rămân pe loc și cerul vechi, și lumina lui */
  const ceruri = new Map(), vin = new Set(), are = (k) => ceruri.has(k), ceas = creeazaOre(F.ore[0]), profil = Object.fromEntries(Object.entries(P.profil).map(([k, v]) => [k, v.map(culoarea)]));
  const cerM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: CER, uniforms: { ux: { value: 1 }, a: { value: GOL }, b: { value: GOL }, pa: { value: profil.zori }, pb: { value: profil.zori }, sa: { value: 1 }, sb: { value: 1 }, t: { value: 0 }, cx: U.cx, nor: { value: 0 } } }), cerQ = plansa(cerM, 0);
  const pozaCerului = async (ora) => { const t = await poza(await I.cerul(ora, mic), { srgb: true }); t.wrapS = T.MirroredRepeatWrapping; return t; };   // pe o fereastră foarte lată, cerul continuă în oglindă
  /** Fiecare oră se aduce singură: una care întârzie nu le ține în loc pe celelalte. */
  async function aduCer(ora) { if (vin.has(ora) || are(ora)) return; vin.add(ora); try { const t = await pozaCerului(ora); if (!viu || (ora !== ceas.nevoie && ora !== ceas.ore[0])) return arunca(t); r.initTexture(t); ceruri.set(ora, t); murdar = true; } catch (e) { console.warn(e); await new Promise((ok) => setTimeout(ok, 4000)); } finally { vin.delete(ora); } }
  /** Ora care se vede acum. Un cer se aruncă numai când nu mai e nici pe ecran, nici așteptat. */
  function cerurile(dt) {
    if (F.deodata) { const [a, b] = F.ore; if (!are(a) || (b && !are(b))) { ceas.nevoie = are(a) ? b : a; aduCer(ceas.nevoie); return ceas.ore; } ceas.ore = [...F.ore]; F.deodata = false; }   // numai pentru probe: ora se pune dintr-odată
    ceas.pas(F.ore, are, dt, M.faza === "final" ? "zori" : URMATORUL[ceas.ore[0]]); for (const [k, t] of ceruri) if (k !== ceas.ore[0] && k !== ceas.nevoie) { ceruri.delete(k); arunca(t); } if (ceas.nevoie) aduCer(ceas.nevoie); return ceas.ore;
  }

  const S = P.stele.map((s) => [s[0], s[1], s[2] * trepte(410, 180, s[1]), s[3]]).filter((s) => s[2] > 0.01), sg = new T.BufferGeometry(), trei3 = [0, -1108, 1108]; sg.setAttribute("position", new T.Float32BufferAttribute(trei3.flatMap((d) => S.flatMap((s) => [s[0] + d, -s[1], 0])), 3)); sg.setAttribute("tc", new T.Float32BufferAttribute(trei3.flatMap(() => S.flatMap((s) => [s[2], s[3]])), 2));   // încă o dată la stânga și la dreapta, pentru ferestrele late
  const stM = new T.ShaderMaterial({ ...amestec, blendDst: T.OneFactor, vertexShader: "attribute vec2 tc;uniform float ms,timp;varying vec2 v;varying float s;void main(){v=vec2(tc.x*(1.-.22*(.5+.5*sin(timp*(1.3+tc.y)+tc.x*91.))),tc.y);s=ms*(.5+.07*min(tc.x,4.));gl_PointSize=ceil(6.*s)+1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}", fragmentShader: "precision highp float;varying vec2 v;varying float s;uniform float tare;void main(){vec2 d=(gl_PointCoord-.5)*(ceil(6.*s)+1.);gl_FragColor=vec4(exp(-dot(d,d)/2./s/s)*v.x*.62*tare*vec3(1.+.16*v.y,1.,1.-.2*v.y),0.);}", uniforms: { tare: { value: 0 }, ms: { value: 1 }, timp: U.timp } });
  const stele = new T.Points(sg, stM); stele.renderOrder = 1; stele.frustumCulled = false; spate.add(stele);

  /* benzile */
  const B = {}, FEL = { zare: 0, sat: 0.4, lan: 1, mal: 2, iarba: 0, poala: 3 }, ORDINE = { zare: 2, sat: 3, lan: 4, poala: 8, mal: 9, iarba: 12 };
  for (const [n, b] of Object.entries(P.benzi)) { const m = plansa(strat({ fel: { value: FEL[n] }, aer: { value: new T.Vector2(...b.aer) } }), ORDINE[n]); m.visible = false; B[n] = m; }
  const poala2 = plansa(strat({ fel: { value: 3 } }), 7.9); poala2.visible = false;   // aceleași crengi, încă o dată, mai în spate și mai întunecate: astupă golurile dintre plete, ca barza să nu moară niciodată în aer
  const trei = async (z, n, rep, mip) => Promise.all([1, 2, 3].map((i) => poza(z.get(`${n}-${i}`), { srgb: i === 1, rep, mip: mip && (i === 1 || (i === 2 && !mic)) })));
  const imbraca = (m, t) => { const u = m.material.uniforms; [u.a.value, u.b.value, u.c.value] = t; };

  /* obstacolele: 24 de imagini, câte două plăci pentru fiecare trecere */
  const ob = { plop: [], salcie: [] }, placi = Array.from({ length: 2 * STALPI }, (_, i) => { const m = plansa(strat({ fel: { value: 4 } }), 5 + i / 100); m.visible = false; return m; }), im = {};
  function obstacol(m, fel, x, y, h, i, al) { imaginea(im, fel, h, i); const u = m.material.uniforms, t = ob[fel][im.n]; if (!t) return; u.a.value = t[0]; u.b.value = t[1]; u.c.value = t[2]; u.og.value = im.og; u.cat.value = o[fel]; u.al.value = al; u.leg.value.set(stau ? 0 : fel === "salcie" ? 0.014 : 0.0065, +(fel === "plop")); m.visible = true; pune(m, x - P.obstacole.jumatate, x + P.obstacole.jumatate, y + im.y0, y + im.y1); }

  /* viața din jur */
  const fum = HORNURI.map(([x, y, tare], i) => { const m = plansa(new T.ShaderMaterial({ ...amestec, vertexShader: LOCAL, fragmentShader: FUM, uniforms: { timp: U.timp, sem: { value: i * 7.3 }, tare: { value: tare }, cul: { value: new T.Vector3() } } }), 3.2); m.userData.loc = [x, y, tare]; m.visible = false; return m; });
  const STOL = [[0, 158, 3.1, 0.4, 9.5], [15, 151, 3.7, 2.9, 7.6], [37, 165, 2.6, 5.1, 10.4], [96, 139, 3.9, 1.7, 5.6], [107, 143, 3.4, 4.2, 6.4], [171, 172, 2.9, 3.3, 5.0]];   // x, y, cât de des bate, faza, mărimea
  const zar = G.mulberry32(7), puncte = (n, fa, atr, mat, ordine) => { const g = new T.BufferGeometry(), a = Array.from({ length: n }, fa); g.setAttribute("position", new T.Float32BufferAttribute(a.flatMap((q) => [q[0], -q[1], 0]), 3)); g.setAttribute("fz", new T.Float32BufferAttribute(a.flatMap((q) => q.slice(2)), atr)); const m = new T.Points(g, mat); m.renderOrder = ordine; m.frustumCulled = false; spate.add(m); return m; };
  const pasari = puncte(STOL.length, (_, i) => STOL[i], 3, new T.ShaderMaterial({ ...amestec, vertexShader: PASARI_V, fragmentShader: PASARI_F, uniforms: { px: { value: 1 }, timp: U.timp, cul: { value: new T.Vector4() } } }), 1.5);
  const licurici = puncte(26, () => [zar() * 1700, 505 + zar() * 92, 0.6 + zar() * 0.7, zar() * 6.3, zar() * 6.3], 3, new T.ShaderMaterial({ ...amestec, blendDst: T.OneFactor, vertexShader: LICURICI_V, fragmentShader: LICURICI_F, uniforms: { px: { value: 1 }, timp: U.timp, tare: { value: 0 } } }), 9.6);

  /* barza: o plasă, nouă poziții de amestecat; lumina și umbra pe ea sunt adevărate */
  const g1 = new T.Group(), g2 = new T.Group(), g3 = new T.Group(); g2.add(g3); g1.add(g2); mijloc.add(g1); g1.rotation.x = P.barza.privita_de_sus * grade; g2.rotation.y = -P.barza.intoarsa * grade;
  const indoaie = { uGat: { value: 0 }, uPic: { value: 0 } }, cuGat = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, indoaie); s.vertexShader = `uniform float uGat,uPic;\n${s.vertexShader}`.replace("#include <morphtarget_vertex>", "#include <morphtarget_vertex>\n{float ing=1.-smoothstep(.09,.17,abs(position.z)),cg=smoothstep(.14,.42,position.x)*ing*(position.x-.14),cp=(1.-smoothstep(-.52,-.27,position.x))*ing*(position.x+.27);transformed.y-=uGat*cg+uPic*cp;transformed.x-=.5*uGat*uGat*cg+.5*uPic*uPic*cp;}"); }; m.customProgramCacheKey = () => "gat"; return m; };
  const solL = new T.DirectionalLight(0xffffff, 1), cerL = new T.HemisphereLight(0xffffff, 0xffffff, 1), dirS = Object.fromEntries(["zori", "zi", "apus"].map((n) => [n, culoarea(spreSoare(n))])), dir = new T.Vector3(), sum = new T.Vector3(); solL.castShadow = true; solL.shadow.radius = 4.5; solL.shadow.intensity = 0.62; solL.shadow.bias = -0.0016; solL.shadow.normalBias = 0.5; Object.assign(solL.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 }); mijloc.add(solL, solL.target, cerL);
  let barza = null, silueta = null; const LU = 132, rtU = new T.WebGLRenderTarget(128, 128, { depthBuffer: false }), camU = new T.OrthographicCamera(-LU / 2, LU / 2, LU / 2, -LU / 2, 1, 400); camU.up.set(0, 0, -1);
  const umM = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: 202, uniforms: { a: { value: rtU.texture }, s: { value: new T.Vector2() }, tare: { value: 0 }, parte: { value: new T.Vector3() } }, vertexShader: UMBRA_V, fragmentShader: UMBRA_F }), um = plansa(umM, 10); um.visible = false;
  const rtB = new T.WebGLRenderTarget(64, 64, { type: T.HalfFloatType, colorSpace: T.LinearSRGBColorSpace, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), camB = new T.OrthographicCamera(-64, 64, 64, -64, 1, 600), LB = 128;
  const bM = new T.ShaderMaterial({ ...amestec, vertexShader: LOCAL, fragmentShader: MICSORAT, uniforms: { t: { value: rtB.texture }, px: { value: 0 } } }), bQ = plansa(bM, 11); bQ.visible = false;

  /* penele: vin după ce a pornit jocul. Fiecare se desenează în pătratul ei dintr-o plăcuță, mai mare decât pe ecran, apoi toate se pun deodată, micșorate: altfel marginile lor ies în trepte */
  const LP = 24, rtP = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, colorSpace: T.LinearSRGBColorSpace, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), camP = new T.OrthographicCamera(-2 * LP, 2 * LP, 2 * LP, -2 * LP, -200, 200), planse = new T.Scene(), penG = new T.BufferGeometry(), NP = F.pene.length;
  penG.setAttribute("position", new T.BufferAttribute(new Float32Array(NP * 12), 3)); penG.setAttribute("uv", new T.Float32BufferAttribute(F.pene.flatMap((_, i) => { const x = (i % 4) / 4, y = 0.75 - (i >> 2) / 4; return [x, y + 0.25, x + 0.25, y + 0.25, x, y, x + 0.25, y]; }), 2)); penG.setIndex(F.pene.flatMap((_, i) => [0, 2, 1, 2, 3, 1].map((q) => q + 4 * i)));
  const penP = new T.ShaderMaterial({ ...amestec, vertexShader: LOCAL, fragmentShader: MICSORAT, uniforms: { t: { value: rtP.texture }, px: { value: 0 } } }), penQ = new T.Mesh(penG, penP); penQ.renderOrder = 10.5; penQ.frustumCulled = false; penQ.visible = false; spate.add(penQ);
  const penM = new T.ShaderMaterial({ ...amestec, side: T.DoubleSide, vertexShader: PENE_V, fragmentShader: PENE_F, uniforms: { a: { value: GOL }, dir: { value: dir }, sol: { value: new T.Vector3() }, cer: { value: new T.Vector3() } } }), pene = [];
  async function aduPene() { try { const s = (await new T.GLTFLoader().parseAsync((await I.fisier("pene.glb")).slice(0), "")).scene; if (!viu) return; s.traverse((q) => { if (q.isMesh) { const t = q.material.map; if (!pene.length) { t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.userData.octeti = t.image.width * t.image.height * 4 * 4 / 3; poze.add(t); penM.uniforms.a.value = t; r.initTexture(t); } const m = new T.Mesh(q.geometry, penM); m.scale.setScalar(1 / P.lume.unitate_m); m.frustumCulled = false; m.position.set(((pene.length % 4) - 1.5) * LP, (1.5 - (pene.length >> 2)) * LP, 0); planse.add(m); pene.push(m); } }); } catch (e) { console.warn(e); } }

  /* filmul */
  const rt = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false, colorSpace: T.LinearSRGBColorSpace }), filmM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: PLIN, fragmentShader: FILM, uniforms: { t: { value: rt.texture }, e: { value: 1 } } }), filmQ = plansa(filmM, 0, film);
  let linii = null; if (cutii) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(3 * 2 * 4 * 20), 3)); linii = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xff3020, depthTest: false })); linii.renderOrder = 5; linii.frustumCulled = false; film.add(linii); }

  /** Mărimile care țin de fereastră și de treaptă. */
  function marimi() {
    const s = R.setari; D = Math.min(window.devicePixelRatio || 1, s.dpr); V = vedere(L, H); M.vedere(V); Object.assign(cam, { left: V.x0, right: V.x0 + V.w, top: -V.y0, bottom: -V.y0 - V.h }); cam.updateProjectionMatrix();
    rt.setSize(Math.max(2, Math.round(L * D)), Math.max(2, Math.round(H * D))); const nb = clamp(Math.ceil((LB * V.pas * V.k * D * 2.6) / 64) * 64, 192, 1024); if (rtB.width !== nb) rtB.setSize(nb, nb); const np = clamp(Math.ceil((4 * LP * V.k * D * 2.2) / 64) * 64, 192, 896); if (rtP.width !== np) rtP.setSize(np, np); penP.uniforms.px.value = 1 / (4 * LP * V.k * D); if (solL.shadow.mapSize.x !== s.umbre) { solL.shadow.mapSize.set(s.umbre, s.umbre); solL.shadow.map?.dispose(); solL.shadow.map = null; }
    tinte = rt.width * rt.height * 8 + nb * nb * (8 * 4 / 3 + 4) + np * np * 8 * 4 / 3 + 128 * 128 * 4 + s.umbre * s.umbre * 4; U.cx.value = V.x0 + V.w / 2; stele.position.x = U.cx.value; stM.uniforms.ms.value = Math.max(1, (Math.min(L, H) * D) / 780); pasari.material.uniforms.px.value = licurici.material.uniforms.px.value = V.k * D;
    pune(cerQ, V.x0, V.x0 + V.w, V.y0, V.y0 + V.h); for (const [n, m] of Object.entries(B)) { const b = P.benzi[n], dy = n === "poala" ? V.poala : 0; pune(m, V.x0, V.x0 + V.w, b.y[0] + dy, b.y[1] + dy); m.material.uniforms.ux.value = V.w / b.perioada; if (n === "poala") { pune(poala2, V.x0, V.x0 + V.w, b.y[0] + dy, b.y[1] + dy); poala2.material.uniforms.ux.value = V.w / b.perioada; } }
    g1.scale.setScalar(P.barza.unitati_pe_metru * V.pas); camB.left = camB.bottom = (-LB / 2) * V.pas; camB.right = camB.top = (LB / 2) * V.pas; camB.updateProjectionMatrix(); murdar = true;
  }

  /* un cadru */
  let stau = false, dupa = false; const scrie3 = (v, a) => v.set(a[0], a[1], a[2]);
  function pregateste(dt = 0) {
    stau = redus(); const [a, b, t] = cerurile(dt); lumini(o, a, b, t); if (!dupa && M.faza === "joc") { dupa = true; for (const k of ["zi", "apus", "noapte"]) I.cerul(k, mic).catch(() => {}); }   // odată pornită partida, cerurile zilei se descarcă din timp; în placă urcă numai când le vine rândul
    for (const n of ["zori", "zi", "apus", "cer", "fer"]) scrie3(U[n].value, o[n]); scrie3(U.aerc.value, o.aer); U.dens.value = o.dens; U.sat.value = o.sat; U.abur.value = o.abur; U.timp.value = F.timp; filmM.uniforms.e.value = o.exp; stM.uniforms.tare.value = o.stele; stele.visible = o.stele > 0.02;
    const c = cerM.uniforms, n = b || a; c.a.value = ceruri.get(a); c.b.value = ceruri.get(n); c.pa.value = profil[a]; c.pb.value = profil[n]; c.sa.value = P.coduri.cer[a]; c.sb.value = P.coduri.cer[n]; c.t.value = b ? t : 0; c.nor.value = stau ? 0 : clamp((P.cer.x1 - P.cer.x0 - V.w) / 2 - 12, 0, 180) * Math.sin(F.timp / 80);
    for (const k in B) { const q = P.benzi[k], m = B[k], aproape = q.viteza >= 1; m.material.uniforms.dx.value = ((V.x0 + ((aproape ? F.mers : F.fund) + q.deplasare) * q.viteza) / q.perioada) % 1; } B.poala.material.uniforms.cat.value = o.salcie * 1.12; poala2.material.uniforms.cat.value = o.salcie * 0.72; poala2.material.uniforms.dx.value = (B.poala.material.uniforms.dx.value - 400 / P.benzi.poala.perioada) % 1;
    for (const m of placi) m.visible = false; let ns = 0; for (let j = 0; j < F.n; j++) { const s = F.stalpi[j]; U.st.value[ns++].set(s.x, s.v, s.i); if (s.x < V.x0 + V.w + 60 && s.x > V.x0 - 110) { obstacol(placi[2 * j], "salcie", s.x + 30, s.v, s.v, s.i, s.al); obstacol(placi[2 * j + 1], "plop", s.x + 30, s.v + TRECERE, LUME.h - TRECERE - s.v, s.i, s.al); } } U.ns.value = ns;
    // soarele berzei: între două ore se mută dintr-o parte în cealaltă, ca lumina de pe peisaj
    dir.set(0, 0, 0); sum.set(0, 0, 0); let tot = 0; for (const n of ["zori", "zi", "apus"]) { const w = lum(o[n]); tot += w; dir.addScaledVector(dirS[n], w); sum.x += o[n][0]; sum.y += o[n][1]; sum.z += o[n][2]; } dir.normalize();
    const mx = Math.max(sum.x, sum.y, sum.z), pi = Math.PI * o.barza, h = clamp((584 - F.y) / 560, 0, 1), x = F.x, y = F.y; solL.color.setRGB(sum.x / mx, sum.y / mx, sum.z / mx, T.LinearSRGBColorSpace); solL.intensity = mx * pi; g1.position.set(x, -y, 0); solL.target.position.copy(g1.position); solL.position.copy(g1.position).addScaledVector(dir, 150);
    const mc = Math.max(...o.cer), gri = lum(o.cer) / mc, moale = (q) => gri + (q / mc - gri) * 0.55, dinJos = 0.2 + 0.34 * (1 - h); cerL.color.setRGB(moale(o.cer[0]), moale(o.cer[1]), moale(o.cer[2]), T.LinearSRGBColorSpace); cerL.groundColor.setRGB(gri * dinJos * 1.22, gri * dinJos, gri * dinJos * 0.74, T.LinearSRGBColorSpace); cerL.intensity = mc * pi;   // penele albe nu iau tot albastrul cerului, iar aproape de pământ burta prinde lumina caldă a drumului
    if (barza) { const N = barza.morphTargetInfluences; for (let i = 0; i < 9; i++) N[i] = F.N[i]; }
    indoaie.uGat.value = F.gat; indoaie.uPic.value = F.picioare; g3.rotation.z = -F.unghi; g2.rotation.y = -P.barza.intoarsa * grade; g1.rotation.x = P.barza.privita_de_sus * grade + F.ruliu;
    const s = P.umbra_barza, l = LU * (s.cat_de_mare[0] + s.cat_de_mare[1] * h), nc = s.neclar[0] + s.neclar[1] * h, dy = drumul(V), fx = x + ((lum(o.zori) - lum(o.apus)) / Math.max(tot, 1e-4)) * s.fuge[0] * h + (lum(o.zi) / Math.max(tot, 1e-4)) * s.fuge[1] * h; pune(um, fx - l * 0.8, fx + l * 0.8, dy - l * 0.8 * s.turtita, dy + l * 0.8 * s.turtita); umM.uniforms.s.value.set(nc / l, nc / l / s.turtita); umM.uniforms.tare.value = (s.tarie[0] - s.tarie[1] * h) * (0.62 + 0.38 * Math.min(tot / 3, 1) ** 0.5); const pr = (c, q) => (c * 0.3) / (c * 0.3 + Math.max(q, 1e-6) * 0.7); umM.uniforms.parte.value.set(pr(o.cer[0], sum.x), pr(o.cer[1], sum.y), pr(o.cer[2], sum.z));
    const lb = LB * V.pas; camB.position.set(x, -y, 300); pune(bQ, x - lb / 2, x + lb / 2, y - lb / 2, y + lb / 2); bM.uniforms.px.value = 1 / (lb * V.k * D);
    penM.uniforms.sol.value.copy(sum).multiplyScalar(o.barza * 0.62); scrie3(penM.uniforms.cer.value, o.cer).multiplyScalar(o.barza); penQ.visible = F.cuPene && pene.length > 0; if (penQ.visible) { const p = penG.attributes.position; pene.forEach((m, i) => { const q = F.pene[i], x0 = q.x - LP / 2, y0 = -q.y + LP / 2; m.rotation.set(q.rx, q.ry, q.rz); p.setXYZ(4 * i, x0, y0, 0); p.setXYZ(4 * i + 1, x0 + LP, y0, 0); p.setXYZ(4 * i + 2, x0, y0 - LP, 0); p.setXYZ(4 * i + 3, x0 + LP, y0 - LP, 0); }); p.needsUpdate = true; }
    // fumul, păsările, licuricii
    const per = P.benzi.sat.perioada; for (const m of fum) { const [hx, hy, tare] = m.userData.loc, q = ((((hx - F.fund * 0.25 - V.x0 + 60) % per) + per) % per) + V.x0 - 60; m.visible = tare > 0 && !stau && q < V.x0 + V.w + 20; if (m.visible) { pune(m, q - 14, q + 66, hy - 96, hy); m.material.uniforms.cul.value.set(o.aer[0] * 0.75 + o.cer[0] * 0.55 + sum.x * 0.05, o.aer[1] * 0.75 + o.cer[1] * 0.55 + sum.y * 0.05, o.aer[2] * 0.75 + o.cer[2] * 0.55 + sum.z * 0.05); } }
    pasari.visible = !stau && o.stele < 0.6; if (pasari.visible) { const lat = V.w + 760; pasari.position.x = V.x0 + V.w + 200 - ((F.timp * 9 + F.fund * 0.06 + 240) % lat); pasari.material.uniforms.cul.value.set(o.aer[0] * 0.42, o.aer[1] * 0.42, o.aer[2] * 0.44, 0.7 * (1 - o.stele / 0.6)); }
    licurici.visible = !stau && o.stele > 0.25; if (licurici.visible) { licurici.position.x = V.x0 - 60 - ((F.mers * 0.8) % 1700) + (((F.mers * 0.8) % 1700) > 850 ? 1700 : 0); licurici.material.uniforms.tare.value = trepte(0.25, 0.9, o.stele); }
  }
  /** Trecerile de dinaintea filmului: silueta pentru umbră, barza în plăcuța ei, apoi peisajul. */
  function picteaza() {
    if (barza) { const rx = g1.rotation.x, rz = g3.rotation.z; g1.rotation.x = 0; g3.rotation.z = 0; camU.position.set(F.x, -F.y + 200, 0); camU.lookAt(F.x, -F.y, 0); mijloc.overrideMaterial = silueta; r.shadowMap.needsUpdate = false; r.setRenderTarget(rtU); r.render(mijloc, camU); mijloc.overrideMaterial = null; g1.rotation.x = rx; g3.rotation.z = rz; r.shadowMap.needsUpdate = true; r.setRenderTarget(rtB); r.render(mijloc, camB); r.shadowMap.needsUpdate = false; }
    if (penQ.visible) { r.setRenderTarget(rtP); r.render(planse, camP); }
    r.setRenderTarget(rt); r.render(spate, cam); r.setRenderTarget(null);
  }
  function deseneazaCutii(J, a) {
    const p = linii.geometry.attributes.position; let n = 0; const seg = (x0, y0, x1, y1) => { p.setXYZ(n++, x0, -y0, 0); p.setXYZ(n++, x1, -y1, 0); }, cutie = (x0, y0, x1, y1) => { seg(x0, y0, x1, y0); seg(x1, y0, x1, y1); seg(x1, y1, x0, y1); seg(x0, y1, x0, y0); };
    const y = F.y; cutie(F.x - BARZA.raza, y - BARZA.raza, F.x + BARZA.raza, y + BARZA.raza); for (let j = 0; j < F.n; j++) { const s = F.stalpi[j]; cutie(s.x, 0, s.x + LATIME, s.v); cutie(s.x, s.v + TRECERE, s.x + LATIME, LUME.h); } seg(V.x0, 0, V.x0 + V.w, 0); seg(V.x0, LUME.h, V.x0 + V.w, LUME.h); linii.geometry.setDrawRange(0, n); p.needsUpdate = true;
  }

  /* totul se descarcă odată; „Pornește” se aprinde când sunt aici și obstacolele, și barza */
  const [satul, campul, copacii, modelul] = await Promise.all([grupe.sat, grupe.camp, grupe.copaci, glb]);
  for (const k of F.ore.slice(0, 2)) if (k) try { ceruri.set(k, await pozaCerului(k)); } catch (e) { console.warn(e); }   // la start e cerul din zori; după o placă pierdută, cel al orei la care s-a rămas
  if (are(F.ore[0]) && (!F.ore[1] || are(F.ore[1]))) ceas.ore = [...F.ore]; else { const k = F.ore.slice(0, 2).find(are) || "zori"; if (!are(k)) ceruri.set(k, await pozaCerului(k)); ceas.ore = [k, null, 0]; }   // zorii vin odată cu satul, deci un cer există mereu
  await Promise.all(Object.keys(B).map(async (n) => { const departe = n === "zare" || n === "sat"; imbraca(B[n], await trei(departe ? satul : campul, n, true, !departe)); B[n].visible = true; }));
  imbraca(poala2, ["a", "b", "c"].map((k) => B.poala.material.uniforms[k].value)); poala2.visible = true;
  await Promise.all(["plop", "salcie"].flatMap((f) => P.obstacole[f].map(async (_, i) => { ob[f][i] = await trei(copacii, `${f}${i >> 1}${i & 1}`, false, true); })));
  { const s = (await new T.GLTFLoader().parseAsync(modelul.slice(0), "")).scene; s.traverse((q) => { if (q.isMesh) barza = q; }); const tx = barza.material.map; tx.anisotropy = 8; tx.userData.octeti = tx.image.width * tx.image.height * 4 * 4 / 3; poze.add(tx); barza.material = cuGat(new T.MeshLambertMaterial({ map: tx, alphaTest: 0.5, side: T.DoubleSide })); barza.castShadow = barza.receiveShadow = true; barza.frustumCulled = false; barza.customDepthMaterial = cuGat(new T.MeshDepthMaterial({ depthPacking: 3201, map: tx, alphaTest: 0.5, side: T.DoubleSide })); silueta = new T.MeshBasicMaterial({ map: tx, alphaTest: 0.5, side: T.DoubleSide }); g3.add(s); um.visible = bQ.visible = true; }

  const Z = {
    F, R, V: () => V, piese: { r, spate, mijloc, cam, camB, rtB, B, placi, ob, U, barza, stele, bQ, um, cerQ, poala2 },   // pentru fabrică: din ele se coc imaginile variantei plane
    marime(l, h) { L = Math.max(2, l); H = Math.max(2, h); R.marime(L, H); marimi(); },
    /** Toate shaderele se compilează și toate texturile urcă în placă înainte de start, sub poza de început. */
    async gata() {
      pregateste(); await Promise.all([r.compileAsync(spate, cam), r.compileAsync(mijloc, camB), R.pregateste(film, cam)]); if (!viu || R.pierdut) return true; await urca(poze); if (!viu || R.pierdut) return true;
      placi.forEach((m) => (m.visible = true)); penQ.visible = stele.visible = licurici.visible = pasari.visible = true; picteaza(); r.render(film, cam);   // o dată cu tot, ca primul obstacol, prima stea și primul licurici să nu compileze nimic în zbor
      pregateste(); const bun = await R.calibreaza(film, cam); murdar = true; aduPene().then(async () => { if (!viu || !pene.length) return; await r.compileAsync(planse, camP); if (viu && !R.pierdut) { const t = r.getRenderTarget(); r.setRenderTarget(rtP); r.render(planse, camP); r.setRenderTarget(t); } }); return bun;
    },
    /** Întoarce fals când nu a desenat nimic. Pe pauză, dacă nu s-a schimbat nimic, imaginea de pe ecran e deja cea bună. */
    cadru(J, dt, { liniste = false } = {}) {
      if (R.pierdut) return false; const cheie = `${J.stare}|${J.pasi}|${F.mers}|${F.y}|${F.x}`; if (dt === 0 && !murdar && cheie === ultima) return true;
      pregateste(dt); if (linii) deseneazaCutii(J); const da = R.deseneaza(film, cam); if (da) { murdar = false; ultima = cheie; if (dt > 0) R.urmareste(dt, film, cam, { liniste }); } return da;
    },
    pierdut() { viu = false; R.pierdut = true; }, murdar() { murdar = true; },
    info: () => ({ ...R.info(), memorie: { texturi: +([...poze].reduce((s, t) => s + (t.userData.octeti || 0), 0) / 1048576).toFixed(1), tinte: +(tinte / 1048576).toFixed(1), ceruri: [...ceruri.keys()], ore: [...ceas.ore] }, set: mic ? "mic" : "mare" }),
    fixeaza(t) { R.fixeaza(t); murdar = true; }, cost: (n) => R.cost(film, cam, n), elibereaza() { viu = false; for (const s of [spate, mijloc, planse, film]) G.elibereaza(s); for (const t of poze) t.dispose(); for (const t of [rt, rtB, rtU, rtP]) t.dispose(); R.elibereaza(); },
  };
  return Z;
}
