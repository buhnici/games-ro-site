// ==== Blocuri — lumina, materialele și developarea (v1, 24.12.2026) ====
// Totul se socotește în lumină liniară, ca în scena din Blender: decorul are două straturi (focul și restul), piesele sunt luminate cu aceleași surse, iar curba fotografică
// (tabelul AgX) și granulația vin o singură dată, la sfârșit, peste decor și piese împreună. Umbrele nu cer hartă de adâncime: piesele sunt plăci puse pe același plan,
// deci ajunge silueta lor. Din ea se calculează, pe o hartă mică, cât foc, câtă umplere, cât felinar și cât cer ajung în fiecare loc al puțului.
import * as T from "../lib/three-grafica-1.js";
import { COL, RAND } from "./blocuri.js?v=1";
import { RES, S, FUND, CAMERA, PANZE, FLACARA, HALOU, VATRA } from "./blocuri-cadru.js?v=1";

/** Luminile din blocuri_decor.py. Puterile sunt cele din Blender, trecute în lumină pe suprafață și potrivite pe etaloanele din blocuri_etalon.py. */
export const FOC = { poz: [-0.75, -0.86, 0.4], cul: [1, 0.59, 0.28], raza: 0.15, putere: 88 / (4 * Math.PI) };
export const UMPLERE = { poz: [1.75, -2.4, 1.05], spre: [0.2, 0, 0.8], cul: [1, 0.66, 0.38], putere: 26 / Math.PI };
export const FELINAR = { poz: [1.01, -0.42, 2.36], cul: [1, 0.62, 0.3], putere: 0.42 };
export const HARTA = { x0: -0.72, z0: -0.12, w: 1.44, h: 2.64, px: 16 / S };   // cât cuprinde harta umbrelor: puțul și o căsuță în jur

const f = (n) => { const t = String(n), z = /[.e]/.test(t) ? t : t + "."; return n < 0 ? `(${z})` : z; }, v3 = (a) => `vec3(${a.map(f).join(",")})`;
export const GLSL_COD = `
vec3 desfa(vec3 e,float c,float m){ return c*(exp2(e*log2(1.+m/c))-1.); }`;
/** Umbra unui loc P față de o lumină, prin siluetele pieselor: se merge pe rază prin grosimea lor. `panta` = cât se mută (x, z) pentru un metru spre cameră; \`moale\` = cât crește penumbra. */
const GLSL_RAZA = `
uniform sampler2D uMasca; const vec2 H0=vec2(${f(HARTA.x0)},${f(HARTA.z0)}),HM=vec2(${f(HARTA.w)},${f(HARTA.h)});
float plin(vec2 p,float l){ return textureLod(uMasca,(p-H0)/HM,l).r; }
float raza(vec3 P,vec2 panta,float moale,int n){ float s=0.,y1=min(P.y-.006,.110); for(int i=0;i<8;i++){ if(i>=n) break; float d=P.y-y1*(1.-(float(i)+.5)/float(n)); s=max(s,plin(P.xz+panta*d,log2(max(1.,moale*d*${f(HARTA.px)})))); } return 1.-s; }
float rama(vec2 p){ return p.y<0.||(abs(p.x)>.6&&p.y<2.6)?1.:0.; }`;

/** Mersul unui ciob: `mic` = așchie, care se topește din mers; bucățile mari își păstrează mărimea până ies din vedere. */
const GLSL_CIOB = `
float marime(float mic,float cr){ return (1.-.028*cr)*(1.-mic*smoothstep(uSp.z*.45,uSp.z*.95,uSp.x)*.92); }
vec3 drum(vec3 v,float t){ return v*t+vec3(0.,0.,-10.5*t*t); }`;
const PLIN = "varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }";
/** Harta umbrelor: jumătatea de jos pentru scânduri, cea de sus pentru mijlocul grosimii pieselor. R = foc, G = umplere, B = cer, A = felinar. */
export const matHarta = (U) => new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: PLIN, fragmentShader: `varying vec2 u;${GLSL_RAZA}
void main(){ bool sus=u.y>.5; vec3 P=vec3(H0.x+u.x*HM.x,sus?.06:${f(FUND)},H0.y+fract(u.y*2.)*HM.y);
  vec3 F=${v3(FOC.poz)},M=${v3(UMPLERE.poz)},L=${v3(FELINAR.poz)}; vec4 o;
  o.r=raza(P,(F.xz-P.xz)/(P.y-F.y),.24,7);
  o.g=0.; for(int k=0;k<4;k++){ vec3 m=M+vec3(k<2?-.24:.24,0.,(k&1)==0?-.4:.4); o.g+=raza(P,(m.xz-P.xz)/(P.y-m.y),.22,4)*.25; }
  o.a=raza(P,(L.xz-P.xz)/(P.y-L.y),.12,7);
  float a=0.,b=0.; for(int i=0;i<21;i++){ float q=(float(i)+.5)/21.,t=sqrt(q/(1.-q)),r=float(i)*2.39996; vec2 d=vec2(cos(r),sin(r))*t; float g=1.-rama(P.xz+d*P.y); b+=g; if(g>0.) a+=raza(P,d,.55,3); }
  o.b=sus?a/21.:a/max(b,1.); gl_FragColor=o; }` });

const GLSL_DECOR = `
uniform sampler2D uDecor,uParte,uHarta,uMasca,uGol; uniform vec4 uPanza; uniform vec4 uFocul; uniform vec3 uRest; varying vec2 vP;
uniform vec4 uCreta[2]; uniform vec4 uCret; uniform sampler2D uGran;
vec4 umbre(vec2 p,float sus){ vec2 q=(p-${`vec2(${f(HARTA.x0)},${f(HARTA.z0)})`})/vec2(${f(HARTA.w)},${f(HARTA.h)}); return texture2D(uHarta,vec2(q.x,(clamp(q.y,.004,.996)+sus)*.5)); }
float plin(vec2 p,float l){ return textureLod(uMasca,(p-${`vec2(${f(HARTA.x0)},${f(HARTA.z0)})`})/vec2(${f(HARTA.w)},${f(HARTA.h)}),l).r; }
float este(vec2 c){ float s=0.; for(int i=0;i<2;i++){ vec4 a=abs(uCreta[i]-c.xyxy); s+=step(a.x+a.y,.1)+step(a.z+a.w,.1); } return min(s,1.); }`;
/** Decorul: lumina lui adevărată, cu umbrele pieselor pe scânduri și cu locul de cădere tras cu creta. */
export const matDecor = (U) => new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(position.x,0.,position.y,1.); }", fragmentShader: `${GLSL_COD}${GLSL_DECOR}
void main(){
  vec2 t=(vP-uPanza.xy)/uPanza.zw+.5; vec3 L=desfa(texture2D(uDecor,t,-.35).rgb,.01,8.),q=texture2D(uParte,t).rgb,F=L*q,R=L-F;
  const float k=${f((7 + FUND) / 7)}; vec2 p=vec2(vP.x*k,${f(CAMERA[2])}+(vP.y-${f(CAMERA[2])})*k); float in_=smoothstep(.606,.598,abs(p.x))*smoothstep(-.012,-.002,p.y)*smoothstep(2.41,2.395,p.y);
  if(in_>0.){ vec4 o=umbre(p,0.); float cer=.22+.78*o.b;
    F*=mix(1.,max(o.r,.030+.030*o.b)*mix(.80,1.,o.b),in_); R*=mix(1.,cer*(.06+.46*o.b+.34*o.g+.14*o.a),in_);
    vec2 ac=texture2D(uGol,vec2(p.x/${f(S * COL)}+.5,p.y/${f(S * RAND)})).rg; float gol=ac.r/max(ac.g,.02)*in_; F*=1.-.64*gol; R*=1.-.45*gol;   /* golurile acoperite: lângă foc lumina ar intra pieziș până la scânduri și le-ar face mai deschise decât stejarul */
    F*=1.-.62*uFocul.w*in_; R*=1.-.45*uFocul.w*in_;   /* când grămada e aproape de sus scândurile se sting mai tare decât piesele: golurile rămân goluri */
    if(uCret.x>0.){ vec2 g=vec2(vP.x/${f(S)}+5.,vP.y/${f(S)}),c=floor(g),w=g-c; if(este(c)>.5){
      float jos=(.013+${f(0.114 / 7.114)}*max(1.95-vP.y,0.))/${f(S)}-.1,d=9.; vec2 e=vec2(1.,0.);
      bool st=este(c-e.xy)<.5,dr=este(c+e.xy)<.5,js=este(c-e.yx)<.5,ss=este(c+e.yx)<.5;
      if(st) d=min(d,w.x); if(dr) d=min(d,1.-w.x); if(js) d=min(d,w.y-jos); if(ss) d=min(d,1.-w.y);
      if(!st&&!js&&este(c-e.xx)<.5) d=min(d,length(max(w-vec2(0.,jos),0.))); if(!dr&&!js&&este(c+vec2(1.,-1.))<.5) d=min(d,length(max(vec2(1.-w.x,w.y-jos),0.))); if(!st&&!ss&&este(c+vec2(-1.,1.))<.5) d=min(d,length(vec2(w.x,1.-w.y))); if(!dr&&!ss&&este(c+e.xx)<.5) d=min(d,length(1.-w));
      vec2 z=g*vec2(.42,.42)+uCret.yz; float n1=texture2D(uGran,z).r,n2=texture2D(uGran,z*.19).r,n3=texture2D(uGran,z*vec2(.9,.055)).r+texture2D(uGran,z*vec2(.055,.9)).r;
      d+=(n2-.5)*.035; float g_=.036*(1.+(n2-.5)*1.1),m=1.-smoothstep(g_*.62,g_*1.15,abs(d-.1)); m*=smoothstep(.40,.74,n1*.62+n3*.36+m*.20-.16);
      vec3 lum=desfa(texture2D(uDecor,t,4.5).rgb,.01,8.); lum=mix(lum,vec3(dot(lum,vec3(.3333))),.55)*(max(o.r,.12)*.55+.45*(.25+.75*o.b)); vec3 cr=max(lum*9.5,vec3(.115,.098,.080))*uCret.x; float a=clamp(m,0.,1.)*.74; F=mix(F,cr*.6,a); R=mix(R,cr*.4,a); } } }
  /* piesele ies cu doi centimetri în fața stâlpilor: pe cel din dreapta lasă o fâșie de umbră, iar unde se ating lumina de peste tot nu mai încape */
  float ax=abs(vP.x); if(ax>.596&&ax<.72&&vP.y>-.02&&vP.y<2.5){ const float k2=${f(7.022 / 7)}; vec2 b=vec2(vP.x*k2,${f(CAMERA[2])}+(vP.y-${f(CAMERA[2])})*k2),pn=(${v3(FOC.poz)}.xz-b)/(.022-${f(FOC.poz[1])}); float um=0.; for(int i=0;i<4;i++) um=max(um,plin(b+pn*(.0075+.0045*float(i)),1.));
    float la=ax-.602,at=plin(vec2(sign(vP.x)*.572,b.y),1.5)*exp(-max(la,0.)/.020)*smoothstep(.596,.603,ax); F*=1.-.93*um*step(0.,vP.x); R*=(1.-.45*um)*(1.-.72*at); F*=1.-.30*at; }
  /* rândul de jos stă pe piatră: o dungă subțire de umbră unde se ating */
  if(vP.y<.004&&vP.y>-.05&&ax<.605){ float ja=max(plin(vec2(vP.x,.02),1.),plin(vec2(vP.x-.012,.02),1.))*exp(-max(-.002-vP.y,0.)/.0085); F*=1.-.62*ja; R*=1.-.80*ja; }
  gl_FragColor=vec4(F*uFocul.x*mix(vec3(1.),vec3(1.,.90,.78),uFocul.w)+R*uRest,1.); }` });

/** Piesele: culoare, relief și asprime din setul copt; focul și umplerea ca surse adevărate, cerul și reflexiile din mediu. */
export const matPiese = (U, { ciob = false } = {}) => new T.ShaderMaterial({
  uniforms: U, side: ciob ? T.DoubleSide : T.FrontSide, transparent: ciob, defines: ciob ? { CIOB: "" } : {},
  vertexShader: `attribute vec4 tg; varying vec2 vUv; varying vec3 vPoz,vN,vTg,vB;${ciob ? `attribute vec4 aC,aV,aTon; attribute vec2 aAsp; varying vec4 vTon; varying vec3 vAsp; uniform vec4 uSp;
${GLSL_CIOB}
mat3 rot(vec3 x,float u){ float c=cos(u),s=sin(u); return mat3(c+x.x*x.x*(1.-c),x.x*x.y*(1.-c)+x.z*s,x.x*x.z*(1.-c)-x.y*s,x.x*x.y*(1.-c)-x.z*s,c+x.y*x.y*(1.-c),x.y*x.z*(1.-c)+x.x*s,x.x*x.z*(1.-c)+x.y*s,x.y*x.z*(1.-c)-x.x*s,c+x.z*x.z*(1.-c)); }` : ""}
void main(){ vUv=uv; ${ciob ? `float t=max(uSp.x-uSp.y-aC.w,0.),cr=min(uSp.x/uSp.y,1.),r=fract(aV.w*7.31)*2.-1.; vec3 ax=normalize(vec3(sin(aV.w*39.),cos(aV.w*17.)*.6,sin(aV.w*71.)+.01));
  mat3 m=rot(ax,(aV.w-.5)*(14.+6.*uSp.w)*t*(1.+aAsp.y)+r*.022*cr); float sc=marime(aC.z,cr); vec3 c=vec3(aC.x,.02,aC.y),l=position-c; vPoz=c+m*(l*sc)+vec3(r*.0012,-.0015*abs(r),0.)*cr+drum(aV.xyz,t); vN=m*normal; vTg=m*tg.xyz; vTon=aTon; vAsp=vec3(aAsp,1.-smoothstep(uSp.z-.060,uSp.z-.012,uSp.x));` : "vec4 p=modelMatrix*vec4(position,1.); vPoz=p.xyz; mat3 m=mat3(modelMatrix); vN=m*normal; vTg=m*tg.xyz;"} vB=cross(vN,vTg)*tg.w; gl_Position=projectionMatrix*viewMatrix*vec4(vPoz,1.); }`,
  fragmentShader: `uniform sampler2D uCul,uDat,uHarta,uMediu; ${ciob ? "" : "uniform vec4 uTon; uniform float uMetal,uAdanc;"} uniform vec4 uFocul; uniform vec3 uRest; varying vec2 vUv; varying vec3 vPoz,vN,vTg,vB;${ciob ? "varying vec4 vTon; varying vec3 vAsp;\n#define uTon vTon\n#define uMetal vAsp.y" : ""}
${GLSL_COD}
const float PI=3.14159265;${ciob ? `
/* miezul unei rupturi: grăunți mărunți, nu desenul de pe față întins pe lături */
float gr(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.,0.),vec2(12.99,78.23)),dot(i+vec2(0.,1.),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*43758.55); return mix(mix(h.x,h.y,q.x),mix(h.z,h.w,q.x),q.y); }
float boabe(vec2 p){ return .55+.55*gr(p*90.)+.35*gr(p*260.); }` : ""}
vec4 umbre(vec2 p,float sus){ vec2 q=(p-${`vec2(${f(HARTA.x0)},${f(HARTA.z0)})`})/vec2(${f(HARTA.w)},${f(HARTA.h)}); return mix(texture2D(uHarta,vec2(clamp(q.x,.004,.996),(clamp(q.y,.004,.996)+sus)*.5)),vec4(1.),smoothstep(.955,1.,q.y)); }
float ggx(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float vsm(float nl,float nv,float a){ float a2=a*a; return .5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1e-5); }
vec3 fres(vec3 f0,float c){ return f0+(1.-f0)*pow(1.-c,5.); }
vec3 placa(vec4 r,vec2 p){ return desfa(texture2D(uMediu,(r.xy+clamp(p,.5/r.z,1.-.5/r.z)*r.z)/vec2(448.,256.)).rgb,.005,16.); }
/* treptele hărții de mediu: colțul plăcii și latura ei, în pixeli, cu originea jos */
vec3 mediu(vec3 d,float asp){ vec2 p=vec2(d.x,d.z)/max(1.-d.y,.05)/${f(1.45)}*.5+.5; vec4 a,b; float k;
  if(asp<.16){ a=vec4(0.,0.,256.,0.); b=vec4(256.,128.,128.,0.); k=(asp-.06)/.10; } else if(asp<.30){ a=vec4(256.,128.,128.,0.); b=vec4(256.,0.,128.,0.); k=(asp-.16)/.14; } else if(asp<.48){ a=vec4(256.,0.,128.,0.); b=vec4(384.,192.,64.,0.); k=(asp-.30)/.18; } else { a=vec4(384.,192.,64.,0.); b=vec4(384.,128.,64.,0.); k=(asp-.48)/.27; }
  return mix(placa(a,p),placa(b,p),clamp(k,0.,1.)); }
vec3 difuz(vec3 n){ vec2 p=vec2(n.x,n.z)/max(1.-n.y,.05)/${f(1.45)}*.5+.5; return placa(vec4(384.,64.,64.,0.),p); }
void main(){
  float raft=1.; ${ciob ? "" : "if(uTon.a>.5){ float zs=1.95+(vPoz.z-1.95)*7./(7.+vPoz.y); if(zs<2.4412) discard; raft=(.25+.75*smoothstep(2.4412,2.456,zs))*(1.-.65*smoothstep(.525,.585,vPoz.x)*(1.-smoothstep(2.47,2.54,vPoz.z)))*(1.-.75*smoothstep(.45,.9,max(abs(vN.x),vN.z))); }"}   /* piesa următoare stă în spatele muchiei raftului */
  vec4 c=texture2D(uCul,vUv);${ciob ? " if(vAsp.x>.5) c.rgb=vec3(boabe(vUv));" : ""} vec3 alb=c.rgb*uTon.rgb; vec3 da=texture2D(uDat,vUv).rgb; vec2 g=da.rg*2.-1.; g=sign(g)*pow(abs(g),vec2(1./.7))*1.4; float asp=clamp(da.b,.05,1.);
  vec3 N0=normalize(vN); ${ciob ? "if(!gl_FrontFacing) N0=-N0; if(vAsp.x>.5){ g*=.0; asp=vTon.a; c.rgb=alb; }" : ""} vec3 N=normalize(N0+normalize(vTg)*g.x+normalize(vB)*g.y);
  vec3 P=vPoz,V=normalize(${v3(CAMERA)}-P); float nv=max(dot(N,V),.02); float metal=uMetal*clamp((c.r/max(c.g,.004)-.7)/1.35,0.,1.); vec3 f0=mix(vec3(.04),alb,metal),dif=alb*(1.-metal); vec3 Rf=reflect(-V,N); float a=asp*asp;
  /* câtă lumină ajunge aici: întreagă pe față, tot mai puțină pe lături, după harta umbrelor. Locul se citește puțin în afara piesei, altfel s-ar umbri singură */
  float ad=clamp((P.y${ciob ? "" : "-uAdanc"})/.06,0.,2.); vec2 loc=P.xz+N0.xz*.020; vec4 o=vec4(1.); if(ad>.02){ vec4 o1=umbre(loc,1.); o=mix(vec4(1.),o1,min(ad,1.)); if(ad>1.) o=mix(o1,umbre(loc,0.)*vec4(1.,1.,.55,1.),ad-1.); } ${ciob ? "" : "o=mix(o,vec4(1.),uTon.a);"} o.b=max(o.b,.13); o.r=max(o.r,.025);
  vec3 L=vec3(0.); float fata=0.,mij=1.;
  { vec3 l=${v3(FOC.poz)}-P; float d=length(l); vec3 n=l/d; float nl=dot(N,n); float E=${f(FOC.putere)}/d*o.r; vec3 cf=${v3(FOC.cul)}*mix(vec3(1.),vec3(1.,.86,.70),uFocul.w)*uFocul.x;
    float na=clamp((nl+.06)/1.06,0.,1.); vec3 cr=dot(l,Rf)*Rf-l,lp=normalize(l+cr*clamp(${f(FOC.raza)}/max(length(cr),1e-4),0.,1.)),h=normalize(lp+V); float ap=clamp(a+${f(FOC.raza)}/(2.*d),0.,1.),nls=max(dot(N,lp),0.),k=pow(a/ap,2.),lu=(1.-metal)*clamp((.09-a)/.07,0.,1.),af=mix(a,.09,lu); k*=mix(1.,pow(af/a,2.)*.11,lu);
    L+=cf*E*((dif+alb*metal*.05)/PI*na+min(ggx(max(dot(N,h),0.),af)*k*vsm(nls,nv,af)*nls*(1.+.42*metal),mix(40.,2.,lu))*fres(f0,max(dot(V,h),0.))*step(0.,dot(N0,n)+.2));
    /* „fata” = cât luminează focul liniștit fața de aramă, fără ciocănituri și fără muchii: normala dreaptă a feței și un luciu lărgit cu panta ciocăniturilor. „mij” = cât scade luciul din mijlocul focului spre marginea lui; în formula de mai sus tot focul e un singur punct mutat, deci ar ieși neted */
    if(metal>0.){ vec3 Nm=${ciob ? "N0" : "vec3(0.,-1.,0.)"},Rm=reflect(-V,Nm),cm=dot(l,Rm)*Rm-l,lm=normalize(l+cm*clamp(${f(FOC.raza)}/max(length(cm),1e-4),0.,1.)); float km=.115/(.115+${f(FOC.raza)}/(2.*d)),nm=max(dot(Nm,lm),0.);
      fata=.25*E*(.016*max(dot(Nm,n),0.)+1.42*km*km*nm*ggx(max(dot(Nm,normalize(lm+V)),0.),.159)*vsm(nm,max(dot(Nm,V),.02),.159)); mij=1.5/(1.+min(dot(cr,cr)/${f(FOC.raza * FOC.raza)},1.)); } }
  { vec3 l=${v3(UMPLERE.poz)}-P; float d2=dot(l,l); vec3 n=l/sqrt(d2); const vec3 ax=normalize(${v3(UMPLERE.spre)}-${v3(UMPLERE.poz)}); L+=uRest*${v3(UMPLERE.cul)}*(${f(UMPLERE.putere)}/d2*max(dot(-n,ax),0.)*max(dot(N,n)*.94+.06,0.)*o.g)*dif/PI; }
  { vec3 l=${v3(FELINAR.poz)}-P; float d2=dot(l,l); vec3 n=l/sqrt(d2); L+=uRest*${v3(FELINAR.cul)}*(${f(FELINAR.putere)}/d2*max(dot(N,n),0.)*o.a)*dif/PI; }
  vec3 dm=N; L+=difuz(dm)*dif*o.b*uRest*.87;
  { /* reflexia mediului, cu corecție de loc: harta e luată din mijlocul puțului, iar ce se vede în ea stă la vreo 2,7 m */
    vec3 O=P-vec3(0.,-.35,1.); float b=dot(O,Rf),r2=2.7*2.7; vec3 dir=normalize(O+Rf*(-b+sqrt(max(b*b-dot(O,O)+r2,0.)))); vec4 z=asp*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float w=min(z.x*z.x,exp2(-9.28*nv))*z.x+z.y; vec2 ab=vec2(-1.04,1.04)*w+z.zw;
    float oc=clamp(.55*o.b-1.15*Rf.y,0.,1.); vec3 me=mediu(dir,asp); me=mix(me,dot(me,vec3(.34,.40,.26))*vec3(.98,.78,.63)*clamp(.92+1.3*Rf.z+.7*Rf.x,.45,1.7),metal*clamp(me.b/max(me.r,1e-4)*1.6-.9,0.,1.)); L+=me*(f0*ab.x+ab.y*(1.-.6*metal))*oc*uRest*(1.+.30*metal); }   /* cerul rece, oglindit în aramă, tot aramă rămâne */
  /* Lângă foc arama se aprinde, dar rămâne arămie: developarea ar face-o albă. Strânsă pe fiecare pixel, fața ar ieși o placă netedă; de aceea, unde bate focul din plin, se strânge numai lumina medie a feței, iar ciocăniturile și luciul își păstrează diferențele */
  { float y=max(dot(L,vec3(.2126,.7152,.0722)),1e-4),k=.18,n=y>k?(k+(y-k)/(1.+(y-k)/.62))/y:1.,w=smoothstep(.75,1.6,fata)*smoothstep(.5,.85,-N0.y); if(w>0.) n=mix(n,min(.50*pow(y/fata*mij,.8)/y,1.),w); if(n<1.) L*=mix(vec3(1.),n*mix(vec3(1.,.86,.66),vec3(1.),n),metal); }
  gl_FragColor=vec4(L*raft,${ciob ? "vAsp.z" : "1."}); }` });
/** Silueta pieselor, văzută drept din față; `uCat` sub 1 = umbra unei piese care abia sosește. Cioburile își duc silueta în partea opusă focului, cu atât mai mult cu cât au sărit mai departe de scânduri. */
export const matMasca = (U = { uCat: { value: 1 } }, { ciob = false } = {}) => new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, side: T.DoubleSide, ...(ciob && { blending: T.CustomBlending, blendEquation: 104 /* MaxEquation; pachetul nostru nu îi exportă numele */, blendSrc: T.OneFactor, blendDst: T.OneFactor }),
  vertexShader: `${ciob ? `attribute vec4 aC,aV; uniform vec4 uSp;${GLSL_CIOB}` : ""}
void main(){ ${ciob ? `float t=max(uSp.x-uSp.y-aC.w,0.),cr=min(uSp.x/uSp.y,1.),u=(aV.w-.5)*20.*t; vec3 c=vec3(aC.x,0.,aC.y),l=(position-c)*marime(aC.z,cr),p=c+vec3(l.x*cos(u)-l.z*sin(u),l.y,l.x*sin(u)+l.z*cos(u))+drum(aV.xyz,t); float h=max(-p.y,0.); p.xz+=(p.xz-${v3(FOC.poz)}.xz)*min(h/max(${f(-FOC.poz[1])}-h,.25),.8);` : "vec4 p=modelMatrix*vec4(position,1.);"} gl_Position=vec4((p.x-${f(HARTA.x0)})/${f(HARTA.w)}*2.-1.,(p.z-${f(HARTA.z0)})/${f(HARTA.h)}*2.-1.,0.,1.); }`,
  fragmentShader: ciob ? "uniform vec4 uSp; void main(){ gl_FragColor=vec4(1.-smoothstep(.09,.24,uSp.x)); }" : "uniform float uCat; void main(){ gl_FragColor=vec4(uCat); }" });

/** Flacăra: 24 de cadre topite unul în altul. Cât ascunde ce e în spatele ei se scoate din cât strălucește. */
export const matFlacara = (U) => new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: "varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `uniform sampler2D uFlacara; uniform vec4 uFl; uniform vec4 uFocul; varying vec2 u;${GLSL_COD}
vec3 cadru(float n){ n=mod(n,24.); vec2 c=vec2(mod(n,6.),3.-floor(n/6.)); return desfa(texture2D(uFlacara,(c+clamp(u,.01,.99))/vec2(6.,4.)).rgb,.02,16.); }
void main(){ vec3 a=cadru(uFl.x),b=cadru(uFl.x+1.); float t=smoothstep(0.,1.,uFl.y); vec3 c=mix(a,b,t); float al=1.-exp(-.16*c.r); gl_FragColor=vec4(c*uFl.z,al*min(uFl.z,1.)); }` });

/** Developarea: haloul flăcării, voalul cald, aerul care tremură deasupra vetrei, colțurile mai închise, curba AgX și granulația. O singură dată, la sfârșit. */
export const matFinis = (U) => new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: PLIN, fragmentShader: `uniform sampler2D uLume,uLut,uHalou,uFlacara,uGran; uniform vec4 uCadru,uFl,uFocul,uAer; uniform vec2 uZg; uniform vec3 uFin; varying vec2 u;${GLSL_COD}
vec3 hal(sampler2D t,vec2 p,float n,float c,float m,float l){ n=mod(n,24.); vec2 k=vec2(mod(n,6.),3.-floor(n/6.)); return desfa(textureLod(t,(k+p)/vec2(6.,4.),l).rgb,c,m); }
vec3 felie(float b,vec2 rg){ return texture2D(uLut,vec2((b*33.+rg.x*32.+.5)/1089.,(rg.y*32.+.5)/33.)).rgb; }
vec3 agx(vec3 c){ vec3 v=clamp((log2(max(c,vec3(.0009765625)))+10.)/16.5,0.,1.); float b=v.b*32.,i=min(floor(b),31.); return mix(felie(i,v.rg),felie(i+1.,v.rg),b-i); }
void main(){
  vec2 p=uCadru.xy+(u-.5)*uCadru.zw,q=u+uZg; float dx=(p.x-${f(VATRA[0])})/.30,dz=p.y-.45,cald=exp(-dx*dx)*smoothstep(-.05,.35,dz)*exp(-max(dz,0.)*1.3)*uAer.x;
  if(cald>.01){ float t=uAer.y; q+=vec2(sin(p.y*46.-t*9.+sin(p.x*31.+t*2.3)*1.4)+.6*sin(p.y*91.-t*15.),.7*sin(p.x*58.+p.y*30.-t*8.))*cald*vec2(.00165,.0011)/uCadru.zw; }
  vec3 c=texture2D(uLume,q).rgb;
  if(uFin.z>0.){ vec2 e=1./vec2(textureSize(uLume,0)); vec3 v=texture2D(uLume,q+vec2(e.x,0.)).rgb+texture2D(uLume,q-vec2(e.x,0.)).rgb+texture2D(uLume,q+vec2(0.,e.y)).rgb+texture2D(uLume,q-vec2(0.,e.y)).rgb; const vec3 w=vec3(.25,.6,.15); c*=clamp(pow((dot(c,w)+.004)/(dot(v,w)*.25+.004),uFin.z),.70,1.45); }   /* pe ecranele mai fine decât desenul, muchiile se strâng la loc */
  vec2 h=(p-vec2(${f(HALOU.x)},${f(HALOU.z)}))/vec2(${f(HALOU.w)},${f(HALOU.h)})+.5; if(all(greaterThan(h,vec2(.01)))&&all(lessThan(h,vec2(.99)))){ vec2 e=smoothstep(0.,.12,h)*smoothstep(1.,.88,h); c+=mix(hal(uHalou,h,uFl.x,.004,.5,0.),hal(uHalou,h,uFl.x+1.,.004,.5,0.),uFl.y)*e.x*e.y*uFl.z; }
  vec2 g=(p-vec2(${f(FLACARA.x)},${f(FLACARA.z)}))/vec2(${f(FLACARA.w)},${f(FLACARA.h)})+.5; if(all(greaterThan(g,vec2(.03)))&&all(lessThan(g,vec2(.97)))){ vec3 a=mix(hal(uFlacara,g,uFl.x,.02,16.,3.),hal(uFlacara,g,uFl.x+1.,.02,16.,3.),uFl.y); float m=max(a.r,a.g); c+=min(a,14.)*clamp((m-1.6)*.5,0.,1.)*.10*vec3(1.,.80,.55)*uFl.z; }
  c+=.040*exp(-length((p-vec2(${f(VATRA[0])},${f(VATRA[1])}))*vec2(1.,.8))/.42)*vec3(1.,.42,.13)*uFocul.x;
  float r2=min((p.x/1.9)*(p.x/1.9)+((p.y-1.2)/2.1)*((p.y-1.2)/2.1),1.6); c*=1.-(.30+.34*uFin.y)*pow(r2,1.3)/1.6; 
  vec3 d=agx(c*uFin.x); float m=dot(d,vec3(.3333)),z=texelFetch(uGran,(ivec2(gl_FragCoord.xy)+ivec2(uAer.zw))&255,0).g*8.-4.; d+=z*(.004+.010*sqrt(m)*(1.-m)); gl_FragColor=vec4(d,1.); }` });

/** Scânteile și praful, ca pete mici desenate la grămadă. */
export const matScantei = (U) => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending,
  vertexShader: "attribute vec4 aA; attribute vec3 aB; varying vec2 u; varying float c; void main(){ u=uv*2.-1.; c=aB.z; vec2 d=aB.xy; float l=length(d); vec2 e=l>1e-6?d/l:vec2(0.,1.),n=vec2(-e.y,e.x); vec2 p=aA.xy+(u.y>0.?vec2(0.):-d)+(e*u.y+n*u.x)*aA.z; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,-.02,p.y,1.); }",
  fragmentShader: "varying vec2 u; varying float c; void main(){ float k=exp(-u.x*u.x*3.5)*smoothstep(-1.,.4,u.y)*smoothstep(1.,.5,u.y); gl_FragColor=vec4(mix(vec3(2.2,.42,.05),vec3(11.,4.4,1.2),c*c)*k*min(1.,c*1.6),1.); }" });
export const matPraf = (U) => new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: false,
  vertexShader: "attribute vec4 aA; attribute vec3 aB; varying vec2 u; varying float c; varying vec2 v; void main(){ u=uv*2.-1.; c=aB.z; v=aA.xy; gl_Position=projectionMatrix*viewMatrix*vec4(aA.x+u.x*aA.z,-.03,aA.y+u.y*aA.z,1.); }",
  fragmentShader: `varying vec2 u; varying float c; varying vec2 v; uniform vec4 uFocul;
float gr(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.,0.),vec2(12.99,78.23)),dot(i+vec2(0.,1.),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*43758.55); return mix(mix(h.x,h.y,q.x),mix(h.z,h.w,q.x),q.y); }
void main(){ float r=length(u); vec2 w=v*22.+u*2.4; float n=.62*gr(w)+.38*gr(w*2.7+9.); float a=smoothstep(1.,0.,r)*smoothstep(.10,.75,n+.28*(1.-r))*c; vec2 d=vec2(-.75,.40)-v; gl_FragColor=vec4(vec3(.72,.46,.27)*(.36+.60*uFocul.x/(.4+length(d))),min(a*.80,.62)); }` });

/* ─── Fișierele ─── */
async function imagine(url, { intoarsa = true } = {}) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const b = await r.blob();
  try { return await createImageBitmap(b, { imageOrientation: intoarsa ? "flipY" : "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
  catch { const i = new Image(); i.src = URL.createObjectURL(b); try { await i.decode(); } finally { URL.revokeObjectURL(i.src); } return i; }
}
export async function textura(nume, { srgb = false, mip = true, repeta = T.ClampToEdgeWrapping, intoarsa = true, aniso = 1 } = {}) {
  const i = await imagine(RES + nume, { intoarsa }), t = new T.Texture(i); t.flipY = intoarsa && !(typeof ImageBitmap !== "undefined" && i instanceof ImageBitmap); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = repeta;
  t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
/** Cele trei hărți cenușii ale unui atlas (două pante și asprimea), puse una sub alta în fișier, se unesc o singură dată pe placa grafică: o textură în loc de trei, de trei ori mai puțină memorie. */
export function uneste(renderer, t, w, h) {
  const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }), g = new T.PlaneGeometry(2, 2), m = new T.ShaderMaterial({ uniforms: { t: { value: t } }, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexShader: PLIN, fragmentShader: "uniform sampler2D t; varying vec2 u; void main(){ vec2 q=vec2(u.x,u.y/3.); gl_FragColor=vec4(texture2D(t,q+vec2(0.,2./3.)).r,texture2D(t,q+vec2(0.,1./3.)).r,texture2D(t,q).r,1.); }" });
  const s = new T.Scene(), o = new T.Mesh(g, m), inainte = renderer.getRenderTarget(); o.frustumCulled = false; s.add(o); renderer.setRenderTarget(rt); renderer.render(s, new T.OrthographicCamera()); renderer.setRenderTarget(inainte); g.dispose(); m.dispose(); t.dispose(); t.image?.close?.(); return rt;
}
/** Granulația filmului (G) și un zgomot neted, repetabil, pentru cretă și praf (R). */
export function granulatie() {
  const n = 256, d = new Uint8Array(n * n * 4), z = new Float32Array(n * n), m = new Float32Array(n * n); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n * n; i++) z[i] = Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r());
  let k = 1; for (const p of [16, 8, 4]) { const g = Float32Array.from({ length: (n / p) ** 2 }, r), w = n / p; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = Math.floor(x / p), j = Math.floor(y / p); let a = x / p - i, b = y / p - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const v = (q, h) => g[(h % w) * w + (q % w)]; m[y * n + x] += k * ((v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b); } k *= 0.62; }
  for (let i = 0; i < n * n; i++) { const y = i >> 8, x = i & 255, q = (a, b) => z[(((y + b) & 255) << 8) | ((x + a) & 255)], g = (q(0, 0) + q(-1, 0) + q(0, -1) + q(-1, -1)) / 2; d[i * 4 + 1] = Math.max(0, Math.min(255, (g + 4) * 32)); d[i * 4] = Math.max(0, Math.min(255, ((m[i] / 2.0) - 0.5) * 1.5 * 255 + 128)); d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

/** Cele 105 bucăți: poziții, UV și triunghiuri din piese.bin, plus normale și tangente socotite aici. Toate bucățile împart aceleași șiruri; fiecare își desenează porțiunea. */
export async function plase() {
  const [meta, brut] = await Promise.all([fetch(RES + "meta.json").then((r) => { if (!r.ok) throw new Error("meta.json"); return r.json(); }), fetch(RES + "piese.bin").then((r) => { if (!r.ok) throw new Error("piese.bin"); return r.arrayBuffer(); })]);
  let b = new Uint8Array(brut); if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());   // unele servere desfac singure fișierul
  const nv = meta.varfuri, nt = meta.triunghiuri; let o = 0; const plan = (n) => { const a = new Uint16Array(n); let s = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | (b[o + n + i] << 8); s += (z >>> 1) ^ -(z & 1); a[i] = s; } o += 2 * n; return a; };
  const X = plan(nv), Y = plan(nv), Z = plan(nv), U = plan(nv), V = plan(nv), A = plan(nt), B = plan(nt), C = plan(nt), poz = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(nt * 3), nor = new Float32Array(nv * 3), tan = new Float32Array(nv * 3), bit = new Float32Array(nv * 3), sm = (v) => (v << 16) >> 16, k = 1 / meta.scara;
  for (let i = 0; i < nv; i++) { poz[i * 3] = sm(X[i]) * k; poz[i * 3 + 1] = sm(Y[i]) * k; poz[i * 3 + 2] = sm(Z[i]) * k; uv[i * 2] = U[i] / 65535; uv[i * 2 + 1] = 1 - V[i] / 65535; }
  for (let t = 0; t < nt; t++) {
    const a = A[t], b_ = B[t], c = C[t]; idx[t * 3] = a; idx[t * 3 + 1] = b_; idx[t * 3 + 2] = c; const p = (i, j) => poz[i * 3 + j], ex = p(b_, 0) - p(a, 0), ey = p(b_, 1) - p(a, 1), ez = p(b_, 2) - p(a, 2), fx = p(c, 0) - p(a, 0), fy = p(c, 1) - p(a, 1), fz = p(c, 2) - p(a, 2);
    const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx, du1 = uv[b_ * 2] - uv[a * 2], dv1 = uv[b_ * 2 + 1] - uv[a * 2 + 1], du2 = uv[c * 2] - uv[a * 2], dv2 = uv[c * 2 + 1] - uv[a * 2 + 1], r = Math.sign(du1 * dv2 - du2 * dv1) || 1;
    for (const i of [a, b_, c]) { nor[i * 3] += nx; nor[i * 3 + 1] += ny; nor[i * 3 + 2] += nz; tan[i * 3] += (ex * dv2 - fx * dv1) * r; tan[i * 3 + 1] += (ey * dv2 - fy * dv1) * r; tan[i * 3 + 2] += (ez * dv2 - fz * dv1) * r; bit[i * 3] += (fx * du1 - ex * du2) * r; bit[i * 3 + 1] += (fy * du1 - ey * du2) * r; bit[i * 3 + 2] += (fz * du1 - ez * du2) * r; }
  }
  const n8 = new Int8Array(nv * 4), t8 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) {
    let x = nor[i * 3], y = nor[i * 3 + 1], z = nor[i * 3 + 2], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let a = tan[i * 3], q = tan[i * 3 + 1], c = tan[i * 3 + 2]; const d = a * x + q * y + c * z; a -= d * x; q -= d * y; c -= d * z; l = Math.hypot(a, q, c) || 1; a /= l; q /= l; c /= l;
    const cx = y * c - z * q, cy = z * a - x * c, cz = x * q - y * a, w = cx * bit[i * 3] + cy * bit[i * 3 + 1] + cz * bit[i * 3 + 2] < 0 ? -1 : 1; n8.set([x * 127, y * 127, z * 127, 0], i * 4); t8.set([a * 127, q * 127, c * 127, w * 127], i * 4);
  }
  const at = { position: new T.BufferAttribute(poz, 3), uv: new T.BufferAttribute(uv, 2), normal: new T.BufferAttribute(n8, 4, true), tg: new T.BufferAttribute(t8, 4, true) }, ix = new T.BufferAttribute(idx, 1), geo = new Map();
  for (const [cheie, [intreg, , , t0, n]] of Object.entries(meta.bucati)) { const g = new T.BufferGeometry(); for (const q in at) g.setAttribute(q, at[q]); g.setIndex(ix); g.setDrawRange(t0 * 3, n * 3); g.userData = { intreg, cheie }; geo.set(cheie, g); }
  return { geo, meta };
}
export { PANZE };
