// ==== Minesweeper — scena (v1, 24.12.2026) ====
// Un desen WebGL2 mic, fără pachetul 3D. Camera e fixă și perpendiculară pe zid, deci fiecare bloc, cifră și felinar e bucata lui din fotografie, pusă la locul ei:
// zidul cu nișa goală, umbrele din harta de ocupare, cifrele, blocurile singure (cu fețele laterale), apoi tabla întreagă peste ele, topită la marginea unde vecinul lipsește.
// Așa lucirea de chihlimbar rămâne numai între două blocuri întregi, iar umbra dispare odată cu blocul care o făcea. Cioburile sunt tăiate din fotografia blocului lor.
import { CAMERA, DIST, FELINAR_JOS, FLACARI, FUNDAL, RAMA, TABLE, areFelinarJos, centru, clamp, crapaturi, imagine, insista, jumatate, laFund, locCifra, margini, mascaFelinarului, numeDecor, plinRect, rezerva, rotire, STINS } from "./minesweeper-cadru.js?v=1";
import { CRAPA, GREU, VIATA, raman } from "./minesweeper-miscare.js?v=1";

const TREPTE = [{ dpr: 1.25, gran: 0, praf: 4 }, { dpr: 1.6, gran: 1, praf: 8 }, { dpr: 2, gran: 1, praf: 12 }], BUGET = 11, MAXIM = 60, MAXS = 512, f1 = (x) => x.toFixed(4);
const GL = `#version 300 es
precision highp float;precision highp int;
uniform vec4 uCam;uniform float uT;uniform vec3 uPalp;
vec4 pune(vec2 p){return vec4((p-uCam.xy)*uCam.zw,0.,1.);}
vec3 ecran(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float zg(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return zg(p)*.5+zg(p*2.1+7.)*.3+zg(p*4.3+3.)*.2;}
`;
// ce se întâmplă cu sarea: lumina care tremură, funinginea și albastrul pungii aprinse, lumina din spate de la câștig
const SARE = `uniform vec4 uGaz;uniform vec4 uGaz2;uniform float uCastig;uniform vec3 uLampi[3];uniform vec3 uCel;
float lampi(vec2 p){float s=0.;for(int i=0;i<3;i++){vec2 d=(p-uLampi[i].xy)/.42;s+=uLampi[i].z/(1.+dot(d,d));}return s;}
vec3 dinSpate(vec3 c,vec2 p){vec2 g=p/uCel.x+uCel.yz,q=abs(fract(g)-.5)*2.;float e=max(q.x,q.y),mu=smoothstep(.50,1.,e),n=fbm(g*1.7+vec2(3.,7.)),v=abs(fbm(g*2.7+11.)-.5),sub=smoothstep(.44,.66,n),vine=smoothstep(.0,.11,v),l=dot(c,vec3(.3,.59,.11));
float T=(.24+.95*mu*mu+.66*sub)*mix(.62,1.,vine);T*=1.+(uPalp.x-1.)*1.6;return c*mix(vec3(.72,.68,.64),vec3(1.03,.99,.91),(.6+.4*vine)*(.25+.75*max(sub,mu)))+vec3(1.02,.53,.15)*T*(.12+l*1.25);}
vec3 sare(vec3 c,vec2 p){float w=min(lampi(p),.66);c*=1.+(uPalp.x-1.)*w*vec3(1.,.82,.58);
if(uCastig>0.)c=mix(c,dinSpate(c,p),uCastig);
if(uGaz.w>0.){float sc=uGaz.z;vec2 d=(p-uGaz.xy)/sc;float r=length(d)+(fbm(p/sc*24.)-.5)*.065-.32*d.y,ajuns=mix(.052,.176,uGaz.w);float f=(1.-smoothstep(ajuns-.105,ajuns,r))*min(1.,uGaz.w*3.)*(.80+.35*fbm(p/sc*70.+3.));c=mix(c,c*vec3(.120,.098,.074)+vec3(.004,.0035,.003),clamp(f*1.2,0.,1.));}
if(uGaz2.x>0.){vec2 d=(p-uGaz.xy-vec2(0.,.03*uGaz.z))/uGaz.z;c+=uGaz2.x*exp(-dot(d,d)/.0060)*vec3(.007,.017,.070)*(.10+dot(c,vec3(.33)));}return c;}
`;
// de pe ecran pe fundul nișei, care e mai în spate decât fața blocurilor
const FUND = `vec2 fund(vec2 p){vec2 c=vec2(${f1(CAMERA[0])},${f1(CAMERA[1])});return c+(p-c)*uAd;}`;
// felinarul mare stă în fața a tot ce cade: ce e în spatele lui se decupează cu silueta lui
const MASCA = `uniform sampler2D uMasca;uniform float uAre;float liber(vec2 p){return 1.-uAre*texture(uMasca,vec2(p.x-${f1(FELINAR_JOS.r[0])},${f1(FELINAR_JOS.r[3])}-p.y)/vec2(${f1(FELINAR_JOS.r[2] - FELINAR_JOS.r[0])},${f1(FELINAR_JOS.r[3] - FELINAR_JOS.r[1])})).a;}`;
const V_PLAN = `${GL}uniform vec4 uLoc;out vec2 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vP=mix(uLoc.xy,uLoc.zw,q);gl_Position=pune(vP);}`;
const F_FUNDAL = `${GL}uniform vec4 uRect;uniform sampler2D uFoto,uLampa;uniform vec3 uFlac[2];uniform float uCuLampa;uniform vec4 uFoto4,uMargini;in vec2 vP;out vec4 o;
void main(){vec2 p=vP;for(int i=0;i<2;i++){if(uFlac[i].z<=0.)continue;vec2 d=(p-uFlac[i].xy)/uFlac[i].z;float w=exp(-dot(d*vec2(1.5,.8),d*vec2(1.5,.8)))*uPalp.y;p+=uFlac[i].z*w*vec2(sin(uT*7.3+d.y*2.2)*.16+sin(uT*12.1+d.y*3.4)*.09,-(uPalp.x-1.)*2.6*(d.y+.7))*smoothstep(-1.1,.5,d.y);}
vec2 st=vec2(p.x-uRect.x,uRect.w-p.y)/(uRect.zw-uRect.xy);vec4 t=texture(uFoto,st,-.3);vec3 c=ecran(t.rgb);if(uCuLampa>0.)c+=(uPalp.x-1.)*uCuLampa*texture(uLampa,st).rgb;
vec4 d=clamp(vec4(vP-uFoto4.xy,uFoto4.zw-vP)/${f1(STINS)},0.,1.),k=mix(vec4(1.),d,step(vec4(.0001),uMargini));o=vec4(mix(vec3(.051,.043,.039),c,k.x*k.y*k.z*k.w),t.a);}`;
const V_UMBRA = `${GL}layout(location=0)in vec4 aI;uniform vec2 uMar;uniform float uLat;out vec2 vU;out float vK;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=aI.xy+(q-.5)*3.*uLat;vK=aI.z;vec2 t=clamp(floor(aI.xy/.36+1.5),0.,2.);vU=(t+q)/3.;vU.y=1.-vU.y;gl_Position=vec4(p/uMar,0.,1.);}`;
const F_UMBRA = `${GL}uniform sampler2D uUmbra;in vec2 vU;in float vK;out vec4 o;void main(){float u=texture(uUmbra,vU).r;o=vec4(mix(1.,u,vK));}`;
const F_FUND = `${GL}uniform sampler2D uHarta;uniform vec2 uMar;uniform float uAd;in vec2 vP;out vec4 o;${FUND}
// pe pragul nișei, sub ultimul rând, umbra slăbește spre margine și spre capete, nu se taie drept
void main(){float u=texture(uHarta,fund(vP)/uMar*.5+.5).r;vec2 e=uMar-abs(vP);float k=smoothstep(0.,${f1(RAMA * 1.5)},e.y)*smoothstep(0.,${f1(RAMA * 1.5)},e.x);o=vec4(vec3(mix(1.,u,k)),1.);}`;
// cifrele și pungile: petice cu alfa, cu lumina locului lor și cu umbra vecinilor. aD: x = alfa, y = cât strălucește în clipa în care iese la lumină, z = rotirea
const V_PETIC = `${GL}layout(location=0)in vec4 aI;layout(location=1)in vec4 aU;layout(location=2)in vec4 aD;out vec2 vU,vP;out vec4 vD;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);float c=cos(aD.z),s=sin(aD.z);vec2 d=(q-.5)*aI.zw;vP=aI.xy+vec2(d.x*c-d.y*s,d.x*s+d.y*c);vU=aU.xy+vec2(q.x,1.-q.y)*aU.zw;vD=aD;gl_Position=pune(vP);}`;
const F_CIFRA = `${GL}uniform sampler2D uFoto,uHarta,uLumina;uniform vec2 uMar;uniform float uE0,uAd;in vec2 vU,vP;in vec4 vD;out vec4 o;${FUND}void main(){vec4 t=texture(uFoto,vU,-.4);float u=texture(uHarta,fund(vP)/uMar*.5+.5).r;vec2 lp=clamp(vP,-.495,.495);vec3 e=texture(uLumina,vec2(lp.x+.6,.6-lp.y)/1.2).rgb;e=pow(e*e/uE0,vec3(.40));vec3 c=t.rgb*vec3(1.06,1.055,1.04)*(1.+.2*(1.-dot(t.rgb,vec3(.3,.59,.11))))*max(mix(e,vec3(1.),.55)*mix(1.,u,.42),vec3(.90))*(1.+vD.y*.22)+vD.y*.05*vec3(1.,.8,.5);float a=t.a*vD.x;o=vec4(c*a,a);}`;
// blocul singur, cu fețele lui laterale
const F_IZOLAT = `${GL}${SARE}uniform sampler2D uFoto;in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec4 t=texture(uFoto,vU,-.4);vec3 c=ecran(sare(t.rgb,vP))*(1.+vD.y);o=vec4(c*t.a,t.a)*vD.x;}`;
// tabla întreagă, căsuță cu căsuță: aV = vecinii de sus, jos, stânga, dreapta; aW = cei de pe colțuri; unde lipsește unul, imaginea se topește înainte de margine
const V_PLIN = `${GL}layout(location=0)in vec4 aI;layout(location=1)in vec4 aV;layout(location=2)in vec4 aW;uniform float uLat;uniform vec4 uRect;out vec2 vU,vP,vQ;flat out vec4 vV,vW;out float vK;void main(){vQ=vec2(gl_VertexID&1,gl_VertexID>>1);vP=aI.xy+(vQ-.5)*uLat;vU=vec2(vP.x-uRect.x,uRect.w-vP.y)/(uRect.zw-uRect.xy);vV=aV;vW=aW;vK=aI.w;gl_Position=pune(vP);}`;
const F_PLIN = `${GL}${SARE}uniform sampler2D uFoto;in vec2 vU,vP,vQ;flat in vec4 vV,vW;in float vK;out vec4 o;
float m(float v,float d){return mix(smoothstep(.055,.15,d),1.,v);}
void main(){vec2 a=vQ,b=1.-vQ;float k=m(vV.x,b.y)*m(vV.y,a.y)*m(vV.z,a.x)*m(vV.w,b.x);k*=m(vW.x,length(vec2(a.x,b.y)))*m(vW.y,length(b))*m(vW.z,length(a))*m(vW.w,length(vec2(b.x,a.y)));vec3 c=ecran(sare(texture(uFoto,vU,-.4).rgb,vP))*(1.+vK);o=vec4(c*k,k);}`;
// raportul felinarului: înmulțește blocul de sub el (2·sursă·fund, deci poate și lumina)
const F_RAPORT = `${GL}uniform sampler2D uFoto;in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec2 h=vec2(.25,.5);vec3 a=texture(uFoto,vU).rgb,b=texture(uFoto,vU+vec2(0.,.5)).rgb;vec3 r=mix(a,b,clamp(vD.y,0.,1.4))*.8;vec2 q=fract(vU*vec2(4.,2.));vec2 e=min(q,1.-q);float w=smoothstep(.0,.07,min(e.x,e.y))*vD.x;o=vec4(mix(vec3(.5),r,w),1.);}`;
const F_CORP = `${GL}${MASCA}uniform sampler2D uFoto;in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec4 a=texture(uFoto,vU,-.5),b=texture(uFoto,vU+vec2(0.,.5),-.5);float k=vD.y;vec3 c=max(mix(a.rgb,b.rgb,k),0.);o=vec4(c*a.a,a.a)*vD.x*liber(vP);}`;
const F_POZA = `${GL}uniform sampler2D uFoto;in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec4 t=texture(uFoto,vU,-.4);o=vec4(t.rgb*(1.+vD.y)*t.a,t.a)*vD.x;}`;
// punga lovită: groapa se vede întreagă din clipa în care pleacă blocul; numai funinginea din jur se întinde, cu aD.y de la 0 la 1
const F_GROAPA = `${GL}uniform sampler2D uFoto;in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec4 t=texture(uFoto,vU,-.4);float r=length(vU-vec2(.5,.495))+(fbm(vU*34.)-.5)*.06,a=mix(.135,.40,vD.y),k=vD.x*(1.-smoothstep(a-.03,a,r));o=vec4(t.rgb*(1.+vD.z)*t.a,t.a)*k;}`;
const F_UMBRITA = `${GL}${MASCA}in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec2 d=vU*2.-1.;float k=max(0.,1.-dot(d,d));o=vec4(0.,0.,0.,k*k*(3.-2.*k)*vD.x*liber(vP));}`;
// la câștig, lumina felinarelor iese din nișă pe piatra din jur; înmulțește piatra, deci crăpăturile ei rămân
const F_AURA = `${GL}uniform vec2 uMar;uniform float uCastig;in vec2 vP;out vec4 o;void main(){float d=length(max(abs(vP)-uMar,0.)),k=exp(-d*8.5)*(.85+.3*zg(vP*7.));k=mix(k,.10,step(d,0.));o=vec4(vec3(1.05,.56,.17)*k*uCastig*(1.+(uPalp.x-1.)*2.2),0.);}`;
const F_HALOU = `${GL}in vec2 vU,vP;in vec4 vD;uniform vec3 uCul;out vec4 o;void main(){vec2 d=vU*2.-1.;float r=dot(d,d),k=max(0.,1.-r);o=vec4(uCul*vD.x*(k*k*.55+exp(-r*14.)*.45),0.);}`;
const F_FLACARA = `${GL}uniform sampler2D uFoto;in vec2 vU,vP;in vec4 vD;out vec4 o;void main(){vec2 u=vU;float v=1.-u.y;float baza=smoothstep(.03,.17,v),n=fbm(vec2(u.x*3.,v*2.6-uT*2.3)),m=fbm(vec2(u.x*5.+9.,v*4.-uT*3.4));u.x+=((n-.5)*.34+(m-.5)*.16)*v*uPalp.y;u.y+=(zg(vec2(uT*5.,3.))-.5)*.16*v*uPalp.y;vec3 c=texture(uFoto,u).rgb;float f=mix(1.,.72+.56*n,uPalp.y);o=vec4(c*vD.x*f*1.12*baza,0.);}`;
// cioburile: prisme tăiate din bloc, care cad din placa video; aS = căsuța, clipa, sămânța (negativă la punga aprinsă, care le aruncă), aR = ce parte din ele rămâne pe grămadă. aC = miezul bucății și numărul ei, cu grosimea după virgulă
// drumul e scris o singură dată: îl folosesc bucata, umbra ei și praful pe care îl ridică. Cele care rămân cad pe o față, undeva pe panta grămezii, cu cel mult o săritură scurtă, apoi se fac praf; restul se face praf chiar la marginea de sus a pietrișului
const CADERE = `layout(location=3)in vec4 aS;layout(location=4)in float aR;uniform float uLat,uMargine;
vec2 vede(vec2 p,float y){vec2 c=vec2(${f1(CAMERA[0])},${f1(CAMERA[1])});return c+(p-c)*(${f1(DIST)}/(${f1(DIST)}-y));}
float gramada(float x,float y){float t=clamp((abs(x+.04)-uMargine+.052)/.52,0.,1.);return -.697+.245*t*t*(3.-2.*t)-.62*y;}
vec3 h3(float s){return fract(sin(vec3(s*12.9898,s*78.233,s*37.719))*43758.5453);}
struct Zbor{vec2 p,jos;float y,t,tb,u,k,gros,var;vec3 r;bool sta;};
Zbor zbor(vec3 aC){Zbor z;float sem=abs(aS.w),gaz=step(aS.w,0.),id=floor(aC.z),age=uT-aS.z;z.gros=fract(aC.z);z.r=h3(id*7.13+sem);vec3 r2=h3(id*3.7+sem*1.9+4.),r3=h3(id*5.9+sem*2.3+9.);z.var=r2.y;z.sta=r3.x<aR;float t=max(0.,age-${f1(CRAPA)}-r2.z*.05*(1.-gaz));
vec2 cen=aS.xy+aC.xy*uLat,v=vec2(aC.x*1.15+(z.r.x-.5)*.55,aC.y*.55+z.r.y*.42)*(1.+gaz*.5)+gaz*(aC.xy*2.2+vec2((z.r.x-.5)*1.7,.35+z.r.z*.8));
float xj=cen.x+v.x*.5,yj=mix(.03,${f1(FELINAR_JOS.y)},r3.y)*mix(.5,1.,smoothstep(.08,.16,abs(xj-${f1(FELINAR_JOS.x)}))),zf=z.sta?gramada(xj,yj)+.1*uLat:gramada(xj,0.)+.095-.095*r3.y,g=${f1(GREU)},h=max(cen.y-zf,0.);
z.t=t;z.tb=(v.y+sqrt(v.y*v.y+2.*g*h))/g;z.u=max(0.,t-z.tb);float a=min(t,z.tb);z.y=z.sta?.018+(yj-.018)*a/max(z.tb,.05):.018+a*(.14+.26*z.r.z+gaz*.4);z.jos=vec2(cen.x+v.x*z.tb,zf);
z.p=cen+vec2(v.x*a,v.y*a-.5*g*a*a);if(z.u>0.){float vb=min(.62,.17*(g*z.tb-v.y))*(.6+.4*z.r.x);z.p=z.jos+vec2(v.x*.13*(1.-exp(-7.*z.u)),max(0.,vb*z.u-.5*g*z.u*z.u));}
z.k=z.sta?1.-smoothstep(${f1(VIATA - 0.42)},${f1(VIATA - 0.05)},age+(z.r.y-.5)*.1):1.-smoothstep(-.02,.06,t-z.tb);if(age<0.||age>${f1(VIATA)})z.k=0.;return z;}`;
const V_CIOB = `${GL}${CADERE}layout(location=0)in vec3 aP;layout(location=1)in vec3 aC;layout(location=2)in vec3 aN;uniform vec4 uRect;out vec2 vU,vP;out vec3 vN,vG;out vec4 vK;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void main(){Zbor z=zbor(aC);if(z.k<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}float q=clamp((uT-aS.z)/${f1(CRAPA)},0.,1.),f=min(1.,z.t/z.tb),asezat=z.u>0.?1.-.16*exp(-10.*z.u)*cos(z.u*19.):f*.84;
float tinta=z.var<.62?-1.02:2.12;mat3 R=ry((z.r.x-.5)*1.5*f)*rx(tinta*asezat)*rz((z.r.z-.5)*4.6*f);
vec3 l=aP-vec3(aC.xy,-.5*z.gros);l.xy*=1.-.045*q;l=R*(l*uLat);vec2 uv=aP.xy+aN.xy*aP.z;vP=aS.xy+uv*uLat;vU=vec2(vP.x-uRect.x,uRect.w-vP.y)/(uRect.zw-uRect.xy);vN=R*aN;vK=vec4(abs(aN.z),-aP.z,z.gros,z.var);vG=vec3(uv*13.+z.r.xy*40.,z.k);
gl_Position=pune(vede(z.p+l.xy,z.y+l.z));gl_Position.z=-(z.y+l.z)*.3-.02*z.r.y;}`;
// ciobul care se face praf se macină: dispare pe pete, nu se micșorează
const F_CIOB = `${GL}${SARE}uniform sampler2D uFoto;in vec2 vU,vP;in vec3 vN,vG;in vec4 vK;out vec4 o;void main(){float k=1.;if(vG.z<1.){float n=zg(vG.xy)*.4+zg(vG.xy*2.7+5.)*.6;k=smoothstep(n*.55,n*.55+.45,vG.z);if(k<.02)discard;}
vec3 n=normalize(vN);float l=clamp(dot(n,normalize(vec3(-.52,.55,.70))),0.,1.);bool fata=vK.x>.5;vec3 t=texture(uFoto,vU,-.3).rgb;float g=dot(t,vec3(.3,.59,.11));
if(!fata){float e=min(vK.y,vK.z-vK.y);t=mix(vec3(g),t,.72)*vec3(1.,.95,.87)*(.80+.34*zg(vP*190.+vK.w*9.))+vec3(.060,.045,.026)*exp(-e*16.)+vec3(.035,.026,.014);}
t*=.44+.92*l;o=vec4(ecran(sare(t,vP))*k,k);}`;
// cioburile se desenează deoparte, cu marginile netezite, apoi se pun peste scenă, în spatele felinarului mare
const F_STRAT = `${GL}${MASCA}uniform sampler2D uFoto;in vec2 vP;out vec4 o;void main(){o=texelFetch(uFoto,ivec2(gl_FragCoord.xy),0)*liber(vP);}`;
// umbra moale a fiecărei bucăți: pe zid cade în dreapta jos, ca umbra blocurilor, se lărgește și se stinge pe măsură ce bucata se depărtează; pe sare rămâne sub ea, de partea cealaltă de felinar
const V_UMBRAC = `${GL}${CADERE}layout(location=0)in vec3 aP;layout(location=1)in vec3 aC;out vec2 vU,vP;out float vK;void main(){Zbor z=zbor(aC);if(z.k<=0.||z.t<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}float jos=z.sta?smoothstep(-.09,0.,z.t-z.tb):0.,R=aP.z*uLat;vU=aP.xy;vK=smoothstep(0.,.05,z.t)*mix(.66/(1.+z.y*16.),.62,jos)*z.k;
vec2 c=mix(z.p+vec2(.36,-.42)*z.y,vede(z.jos+vec2(z.p.x-z.jos.x,0.),z.y)+vec2(clamp((z.p.x-${f1(FELINAR_JOS.x)})*2.5,-1.,1.)*.20,-.22)*z.gros*uLat-vec2(0.,R*.34),jos);vP=c+aP.xy*mix(vec2(R*(1.10+z.y*4.)),vec2(R*1.30,R*.72),jos);gl_Position=pune(vP);}`;
const F_UMBRAC = `${GL}${MASCA}in vec2 vU,vP;in float vK;out vec4 o;void main(){float k=max(0.,1.-dot(vU,vU));o=vec4(0.,0.,0.,k*(2.-k)*vK*liber(vP));}`;
// praful: rotocoale moi, luminate dinspre felinar, și fire care cad; de la uBaza în sus, praful pe care îl ridică bucățile când ating grămada: fiecare rotocol la altă adâncime și altă mărime
const V_PRAF = `${GL}${CADERE}uniform float uMult;uniform int uBaza;uniform vec3 uFel[2];out vec2 vU,vP;out vec4 vC;out vec3 vL;
void main(){int k=gl_VertexID/6,c=gl_VertexID%6;vec2 q=vec2(c==1||c==2||c==4?1.:0.,c==2||c==4||c==5?1.:0.);float sem=abs(aS.w),una=smoothstep(.1,.9,aR);vec3 r=h3(float(k)*5.31+sem),r2=h3(float(k)*2.17+sem*3.1+1.);vec2 p;float m,a,ad,moale=1.;
if(k>=uBaza){Zbor z=zbor(vec3((r.xy-.5)*.7,float(k-uBaza)+.25));float t=z.u/max(.3,min(.50+.40*r2.x,${f1(VIATA - 0.18)}-z.tb));if(z.u<=0.||t>1.||(k>uBaza&&aR<.3)){gl_Position=vec4(2.,2.,2.,1.);return;}float e=1.-exp(-4.*z.u);ad=.01+.15*r2.y*r2.y;p=vec2(z.jos.x+(r.x-.5)*(.05+.10*e),gramada(z.jos.x,ad)+.012+(.02+.05*r2.z)*e);m=(.055+.12*e)*(.65+.7*r.z);a=(.34+.16*sqrt(aR))*pow(1.-t,1.4)*smoothstep(0.,.14,t);}
else{float age=uT-aS.z-${f1(CRAPA * 0.6)};bool fir=(k%3)==0;float viata=fir?.55+.35*r.x:.7+.45*r.x,t=age/viata;if(age<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=vec2(r.x-.5,r.y-.5);p=aS.xy+d*uLat*.85;float e=1.-exp(-3.*age);p+=fir?vec2(d.x*1.5*age,.45*r2.y*age-2.6*age*age):vec2(d.x*mix(.42,uLat*4.6,una)*e+.025*sin(age*3.+r.z*6.),(d.y*mix(.26,uLat*4.,una)+.05)*e-(.10+.16*una)*age*age);
m=fir?uLat*(.012+.020*r2.x):uLat*mix((.26+.40*r2.x)*(.5+1.3*e),(.85+.75*r2.x)*(.5+1.1*e),una);a=(fir?.95:mix(.15+.42*exp(-age*4.5),.95,una))*pow(1.-t,1.+.7*una)*smoothstep(0.,.07,t);ad=.05+r.z*.08;if(fir)moale=0.;}
vP=vede(p,ad)+(q-.5)*m;vU=q*2.-1.;vec2 spre=vec2(0.);float lamp=0.;for(int i=0;i<2;i++){if(uFel[i].z<=0.)continue;vec2 d=uFel[i].xy-p;float w=exp(-dot(d,d)*3.5);lamp+=w;spre+=normalize(d)*w;}
vC=vec4(mix(mix(vec3(.74,.73,.715),vec3(.98,.925,.85),smoothstep(-.68,-.50,p.y)),vec3(1.,.90,.75),clamp(lamp*1.2,0.,1.)),a*uMult);vL=vec3(spre/max(length(spre),.001)*moale,sem+float(k)*3.7);gl_Position=pune(vP);}`;
const F_PRAF = `${GL}${MASCA}in vec2 vU,vP;in vec4 vC;in vec3 vL;out vec4 o;void main(){float a=max(0.,1.-dot(vU,vU));vec3 c=vC.rgb;a*=sqrt(a);if(dot(vL.xy,vL.xy)>.1){float n=zg(vU*1.7+vL.z*7.3)*.62+zg(vU*3.9+vL.z*3.1)*.38;a*=smoothstep(.06,.66,n+a*.35);c*=mix(vec3(.55,.52,.51),vec3(1.05),smoothstep(-.7,.6,dot(vU,vL.xy)+(n-.5)*.9));}a*=vC.a*liber(vP);o=vec4(c*a,a);}`;
const F_GRAN = `${GL}in vec2 vP;uniform vec2 uNoapte;out vec4 o;void main(){vec2 p=floor(gl_FragCoord.xy);float g=hash(p)+hash(p+vec2(1.,0.))+hash(p+vec2(0.,1.))+hash(p+vec2(1.))-2.;o=vec4(vec3((.5+g*.0125*uNoapte.y)*uNoapte.x),1.);}`;
const F_INEL = `${GL}in vec2 vP;uniform vec4 uDisc;out vec4 o;void main(){vec2 d=(vP-uDisc.xy)/uDisc.z;float r=length(d),w=fwidth(r)*1.2,a=smoothstep(1.+w,1.-w,r)*smoothstep(.915-w,.915+w,r);float l=.5+.5*dot(normalize(d),normalize(vec2(-.6,.8)));float u=1.-abs((r-.958)/.043);vec3 c=mix(vec3(.24,.14,.05),vec3(.98,.80,.46),l*.75*u+.12);float s=smoothstep(1.24,1.,r)*step(1.,r)*.45;o=vec4(c*a,max(a,s*(1.-a)));}`;
const F_DISC = `${GL}in vec2 vP;uniform vec4 uDisc;out vec4 o;void main(){if(distance(vP,uDisc.xy)>uDisc.z*.94)discard;o=vec4(0.);}`;

export async function creeazaScena(canvas, M, { mobil = false } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: true, stencil: true, powerPreference: "default" }); if (!gl) throw new Error("fără WebGL2");
  const robot = new URLSearchParams(location.search).get("robot") === "1", px = new Uint8Array(4); let treapta = 2, fixa = false, pierdut = false, V = null, murdar = true, ultima = 0, desene = 0, vazut = false; canvas.style.opacity = "0";   // până la primul desen se vede poza pusă de CSS
  const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return { p, u: {} }; };
  const incheie = (P) => { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("shader: " + (gl.getProgramInfoLog(P.p) || "") + gl.getAttachedShaders(P.p).map((s) => gl.getShaderInfoLog(s)).join(" | ")); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i); P.u[a.name.replace("[0]", "")] = gl.getUniformLocation(P.p, a.name); } return P; };
  const PR = { fundal: program(V_PLAN, F_FUNDAL), umbra: program(V_UMBRA, F_UMBRA), fund: program(V_PLAN, F_FUND), cifra: program(V_PETIC, F_CIFRA), izolat: program(V_PETIC, F_IZOLAT), plin: program(V_PLIN, F_PLIN), raport: program(V_PETIC, F_RAPORT), corp: program(V_PETIC, F_CORP), poza: program(V_PETIC, F_POZA), halou: program(V_PETIC, F_HALOU), groapa: program(V_PETIC, F_GROAPA), umbrita: program(V_PETIC, F_UMBRITA), aura: program(V_PLAN, F_AURA), umbraC: program(V_UMBRAC, F_UMBRAC), flacara: program(V_PETIC, F_FLACARA), ciob: program(V_CIOB, F_CIOB), praf: program(V_PRAF, F_PRAF), strat: program(V_PLAN, F_STRAT), gran: program(V_PLAN, F_GRAN), inel: program(V_PLAN, F_INEL), disc: program(V_PLAN, F_DISC) }; Object.values(PR).forEach(incheie);

  /* ─── Texturile: fotografiile se micșorează în lumină liniară, ca la o cameră ─── */
  const tex = new Map(), aniso = gl.getExtension("EXT_texture_filter_anisotropic"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const leaga = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
  function textura(sursa, { gri = false, liniar = false, L = 0, H = 0 } = {}) {
    const t = gl.createTexture(); leaga(7, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); const f = gri ? [gl.R8, gl.RED] : liniar ? [gl.RGBA8, gl.RGBA] : [gl.SRGB8_ALPHA8, gl.RGBA]; if (sursa === null || ArrayBuffer.isView(sursa)) gl.texImage2D(gl.TEXTURE_2D, 0, f[0], L, H, 0, f[1], gl.UNSIGNED_BYTE, sursa); else gl.texImage2D(gl.TEXTURE_2D, 0, f[0], f[1], gl.UNSIGNED_BYTE, sursa);
    const w = gl.CLAMP_TO_EDGE, mip = sursa && !ArrayBuffer.isView(sursa); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 2); } return t;
  }
  let tMasca = null; const masca = () => (tMasca ||= textura(mascaFelinarului(), { liniar: true }));
  const negru = textura(new Uint8Array([0, 0, 0, 255]), { liniar: true, L: 1, H: 1 });
  /** Textura unei imagini, după nume: se cere o dată; până vine, `t` e null. Dacă nu vine, `gata` aruncă, iar imaginea se cere mai departe singură, tot mai rar, până ajunge. */
  function cere(nume, opt) {
    let e = tex.get(nume); if (e) return e; e = { t: null }; tex.set(nume, e); const ajunsa = (i) => { if (pierdut || !i) return null; e.t = textura(i, opt); if (nume === "lumina") masoaraLumina(i); murdar = true; M.schimbat = M.umbreNoi = true; return e.t; };
    e.gata = imagine(nume).then(ajunsa); e.gata.catch(() => insista(nume, () => pierdut).then(ajunsa)); return e;
  }
  /** Imaginile mici, cerute după „Pornește”. Cât lipsește una, în locul ei se desenează ceva simplu, din cod: fără colțare, pungi și flacără jocul nu se înțelege. */
  const inLoc = new Map(), mica = (n) => { const e = tex.get(n); if (e?.t) return e.t; if (!e?.lipsa) return null; if (!inLoc.has(n)) inLoc.set(n, textura(rezerva(n), { liniar: true })); return inLoc.get(n); };
  /** Tot ce cere o mărime de tablă, într-o vedere. */
  function setul(v) {
    const t = TABLE[v.marime]; return { decor: cere(numeDecor(v, mobil)), lampa: cere(`${v.fundal}_lampa`, { liniar: true }), scund: v.scund ? cere("decor30_scund") : null, scundL: v.scund ? cere("decor30_scund_lampa", { liniar: true }) : null, nisa: t.nisa ? cere(t.nisa) : null, plin: cere(`plin${t.p}`), izolat: cere(`izolat${t.p}`), umbra: cere("umbra", { gri: true }), lumina: cere("lumina", { liniar: true }), cifre: cere("cifre", { liniar: true }), felinar: cere(`felinar${t.felinar}`, { liniar: true }), raport: cere(`felinar${t.felinar}_raport`, { liniar: true }) };
  }
  const asteaptaSet = (v) => Promise.all(Object.values(setul(v)).filter(Boolean).map((e) => e.gata)), tarziu = () => ["pungi", "lovita", "flacara", "cursor"].forEach((n) => { const e = cere(n, { liniar: true }), nuE = () => { if (!e.t && !pierdut) { e.lipsa = true; murdar = true; M.schimbat = true; } }; e.gata.catch(nuE); setTimeout(nuE, 1500); });

  /* ─── Tampoanele: patru vârfuri din numărul lor, restul pe instanță ─── */
  const gol = gl.createVertexArray();
  function lista(cat, max) { const vao = gl.createVertexArray(), b = gl.createBuffer(), date = new Float32Array(max * cat * 4); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, date.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < cat; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, cat * 16, i * 16); gl.vertexAttribDivisor(i, 1); } return { vao, b, date, cat, n: 0, goleste() { this.n = 0; return this; }, pune(...v) { if (this.n < max) this.date.set(v, this.n++ * cat * 4); }, trimite() { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, date, 0, this.n * cat * 4); return this; }, deseneaza() { if (!this.n) return; gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); desene++; } }; }
  const lUmbre = lista(1, 480), lCifre = lista(3, 480), lPungi = lista(3, 120), lIzolat = lista(3, 480), lPlin = lista(3, 480), lRaport = lista(3, 480), lCorp = lista(3, 480), lHal = lista(3, 480), lUna = lista(3, 4), lBalta = lista(3, 480), lUmbrite = lista(3, 480), lPete = lista(3, 120);
  /* cioburile: patru feluri de a se sparge; fiecare e o plasă, iar fiecare bloc spart e o instanță */
  const sparturi = [[3, 8], [11, 6], [23, 7], [31, 4], [47, 5]].map(([sam, cate]) => {
    const v = [], w = [], tri = (a, b, c, m, nn) => { for (const q of [a, b, c]) v.push(q[0], q[1], q[2], m.c[0], m.c[1], m.id, ...nn); };
    crapaturi(sam, cate).forEach((m, id) => { const G = m.g, k = G.length, gros = 0.2 + 0.16 * ((id * 0.37 + sam * 0.11) % 1), raza = Math.sqrt(Math.abs(G.reduce((a, p, i) => { const q = G[(i + 1) % k]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2 / Math.PI) * 1.18; m.id = id + gros; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) w.push(a, b, raza, m.c[0], m.c[1], m.id); const f = (p, z) => [p[0], p[1], z]; for (let i = 1; i < k - 1; i++) { tri(f(G[0], 0), f(G[i], 0), f(G[i + 1], 0), m, [0, 0, 1]); tri(f(G[0], -gros), f(G[i + 1], -gros), f(G[i], -gros), m, [0, 0, -1]); } for (let i = 0; i < k; i++) { const a = G[i], b = G[(i + 1) % k], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nn = [dy / l, -dx / l, 0]; tri(f(a, 0), f(a, -gros), f(b, -gros), m, nn); tri(f(a, 0), f(b, -gros), f(b, 0), m, nn); } });
    const vao = gl.createVertexArray(), b = gl.createBuffer(), inst = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, MAXS * 20, gl.DYNAMIC_DRAW);
    const peInst = () => { gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (const [a, n, la] of [[3, 4, 0], [4, 1, 16]]) { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 20, la); gl.vertexAttribDivisor(a, 1); } }; peInst(); const praf = gl.createVertexArray(); gl.bindVertexArray(praf); peInst();
    const umbra = gl.createVertexArray(); gl.bindVertexArray(umbra); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(w), gl.STATIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); } peInst(); return { vao, praf, umbra, inst, n: v.length / 9, nu: w.length / 6, cate, vii: [] };
  });
  const harta = { t: null, f: gl.createFramebuffer(), L: 0, H: 0 };

  /* ─── Listele: se rescriu numai când s-a schimbat ceva ─── */
  let ordine = [], ordineaPentru = "";
  function ordoneaza() { if (ordineaPentru === M.marime) return; ordineaPentru = M.marime; const d = (i) => { const [x, z] = centru(M.marime, i); return Math.hypot(x - CAMERA[0], z - CAMERA[1]); }; ordine = Array.from({ length: M.n }, (_, i) => i).sort((a, b) => d(b) - d(a)); }   // cele depărtate întâi: fața laterală se vede spre mijlocul camerei
  function scrieListe() {
    ordoneaza(); const J = M.J, { lat, col, ran } = TABLE[M.marime], T = lat * 1.5; lUmbre.goleste(); lCifre.goleste(); lPungi.goleste(); lIzolat.goleste(); lPlin.goleste(); const are = (c, r) => (c < 0 || r < 0 || c >= col || r >= ran ? 0 : M.bloc[r * col + c]);
    for (const i of ordine) {
      const [x, z] = centru(M.marime, i), [xf, zf, kf] = laFund(M.marime, x, z), lf = lat * kf, c = i % col, r = (i / col) | 0, sus = i === M.apasat ? M.apasatK * 0.3 : 0; if (M.umbra[i] > 0) lUmbre.pune(x, z, M.umbra[i], 0);
      if (M.bloc[i]) { lIzolat.pune(x, z, T, T, c / col, r / ran, 1 / col, 1 / ran, 1, sus, 0, 0); lPlin.pune(x, z, i, sus, are(c, r - 1), are(c, r + 1), are(c - 1, r), are(c + 1, r), are(c - 1, r - 1), are(c + 1, r - 1), are(c - 1, r + 1), are(c + 1, r + 1)); continue; }
      if (J.punga[i]) { if (J.gata === "pierdut" && i !== M.lovita) lPungi.pune(xf, zf, lf * 1.25, lf * 1.25, ((c * 3 + r) % 4) / 4, 0, 0.25, 1, 1, M.lumina[i] * 0.4, 0, 0); } else if (J.cifra[i] > 0) { const [a, b] = locCifra(J.cifra[i], M.variante[i]); lCifre.pune(xf, zf, lf, lf, a / 5, b / 4, 0.2, 0.25, M.cifra[i], M.lumina[i] + sus, rotire(c, r) * 0.6, 0); }
    }
    for (const l of [lUmbre, lCifre, lPungi, lIzolat, lPlin]) l.trimite();
  }
  function scrieFelinare() {
    const { lat } = TABLE[M.marime], pas = 1.4 * lat; for (const l of [lRaport, lCorp, lHal, lBalta, lUmbrite, lPete]) l.goleste(); const pivot = lat * (M.marime === "easy" ? 0.425 : 0.455), cad = [];
    for (const [i, f] of M.fel) {
      const [x, z] = centru(M.marime, i), v = f.v, ap = f.aprins * M.palpait, k = f.k, c = f.cade; if ((!M.bloc[i] && f.ts === undefined) || k <= 0.004) continue;
      if (c && c.u > 0) { cad.push([x, z, f, ap]); continue; }
      const co = Math.cos(f.unghi), si = Math.sin(f.unghi), jos = -f.jos * lat, dx = pivot * si, dy = pivot - pivot * co; lCorp.pune(x + dx, z + dy + jos, pas, pas, v / 4, 0, 0.25, 0.5, k, ap, f.unghi, 0); lRaport.pune(x + dx * 0.6, z + (dy + jos) * 0.6, lat, lat, v / 4, 0, 0.25, 0.5, k, Math.min(1.25, ap), f.cazut ? f.unghi * f.cazut * 0.7 : 0, 0);
      // lumina lui: o baltă caldă pe bloc, mai puternică sub flacără, apoi haloul de pe sticlă
      if (M.castig > 0) lPete.pune(x, z, lat * 4.4, lat * 4.4, 0, 0, 1, 1, M.castig * ap * k * (M.marime === "hard" ? 0.25 : 0.38), 0, 0, 0);
      if (ap * k > 0.02) { lBalta.pune(x + dx * 0.7, z - lat * 0.20 + jos, lat * 1.34, lat * 1.24, 0, 0, 1, 1, ap * k * (0.80 + 0.10 * M.castig), 0, 0, 0); lHal.pune(x + dx * 0.9, z - lat * 0.09 + jos, lat * 1.5, lat * 1.5, 0, 0, 1, 1, ap * k * (0.16 + 0.16 * M.castig), 0, 0, 0); }
    }
    // cele care cad se rotesc în jurul lor, cu umbra care se depărtează pe zid; jos rămâne umbra de sub ele. Întâi cele mai apropiate de zid
    for (const [x, z, f, ap] of cad.sort((a, b) => a[2].cade.departe - b[2].cade.departe)) { const c = f.cade, X = x + c.dx, Z0 = z + c.dz, d = c.departe, j = c.jos, m = c.mare; lUmbrite.pune(X + (0.74 * d) * (1 - j) + lat * clamp((X - FELINAR_JOS.x) * 2.5, -1, 1) * 0.10 * j, Z0 - (0.8 * d) * (1 - j) - lat * 0.20 * j, lat * (0.72 + d * 1.6) * (1 + 0.5 * j), lat * (0.86 + d * 1.6) * (1 - 0.5 * j), 0, 0, 1, 1, 0.55 * (1 - d * 1.6) + 0.2 * j, 0, 0, 0); lCorp.pune(X, Z0, pas * m, pas * m, f.v / 4, 0, 0.25, 0.5, 1, ap, f.unghi, 0); }
    for (const l of [lRaport, lCorp, lHal, lBalta, lUmbrite, lPete]) l.trimite();
  }
  function cioburiNoi() {
    if (!M.sparte.length) return; for (const s of M.sparte.splice(0)) { const [x, z] = centru(M.marime, s.i), l = sparturi[s.cate > 24 ? 3 : s.cate > 8 ? 1 + (s.i % 4) : s.i % 3]; l.vii.push([x, z, s.t0, (1 + (s.i * 1.37 + s.t0 * 3.1) % 96) * (s.gaz ? -1 : 1), raman(s.cate)]); if (l.vii.length > MAXS) l.vii.shift(); l.nou = true; }
  }
  const trimiteCioburi = () => { for (const l of sparturi) { const n = l.vii.length; l.vii = l.vii.filter((q) => M.t - q[2] < VIATA + 0.05); if (l.nou || n !== l.vii.length) { l.nou = false; gl.bindBuffer(gl.ARRAY_BUFFER, l.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(l.vii.flat())); } } };

  /* ─── Harta de ocupare: umbra fiecărui bloc întreg, coaptă, pusă peste vecinii lui; din toate rămâne cea mai adâncă ─── */
  function umbre(S) {
    const { lat } = TABLE[M.marime], [bx, bz] = jumatate(M.marime), mx = bx + RAMA, mz = bz + RAMA, L = 640, H = Math.round((L * mz) / mx); if (harta.L !== L || harta.H !== H) { if (harta.t) gl.deleteTexture(harta.t); harta.t = textura(null, { gri: true, L, H }); harta.L = L; harta.H = H; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, harta.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, harta.t, 0); gl.viewport(0, 0, L, H); gl.disable(gl.STENCIL_TEST); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); const u = foloseste(PR.umbra); pe(u, "uUmbra", 0, S.umbra.t); gl.uniform2f(u.uMar, mx, mz); gl.uniform1f(u.uLat, lat); lUmbre.deseneaza(); gl.blendEquation(gl.FUNC_ADD); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** Unde se desenează cioburile, deoparte: cu patru probe pe pixel la mărimile obișnuite, cu două pe ecranele foarte mari, fără pe treapta de jos. Fără netezire, muchiile lor ar fi în trepte. */
  const strat = { L: 0, H: 0, n: -1, in: gl.createFramebuffer(), din: gl.createFramebuffer(), cul: gl.createRenderbuffer(), ad: gl.createRenderbuffer(), t: null }, C0 = gl.COLOR_ATTACHMENT0, FB = gl.FRAMEBUFFER, RB = gl.RENDERBUFFER;
  function stratul() {
    const L = canvas.width, H = canvas.height, n = treapta ? Math.min(gl.getParameter(gl.MAX_SAMPLES), L * H <= 4e6 ? 4 : L * H <= 7e6 ? 2 : 0) : 0; if (strat.L === L && strat.H === H && strat.n === n) return; if (strat.t) gl.deleteTexture(strat.t); strat.t = textura(null, { liniar: true, L, H }); Object.assign(strat, { L, H, n });
    gl.bindFramebuffer(FB, strat.din); gl.framebufferTexture2D(FB, C0, gl.TEXTURE_2D, strat.t, 0); gl.bindFramebuffer(FB, strat.in); gl.bindRenderbuffer(RB, strat.ad); gl.renderbufferStorageMultisample(RB, n, gl.DEPTH_COMPONENT16, L, H); gl.framebufferRenderbuffer(FB, gl.DEPTH_ATTACHMENT, RB, strat.ad);
    if (n) { gl.bindRenderbuffer(RB, strat.cul); gl.renderbufferStorageMultisample(RB, n, gl.RGBA8, L, H); gl.framebufferRenderbuffer(FB, C0, RB, strat.cul); } else gl.framebufferTexture2D(FB, C0, gl.TEXTURE_2D, strat.t, 0); gl.bindFramebuffer(FB, null);
  }
  /** Desenează cu `f` pe strat, apoi pune rezultatul peste scenă. */
  function peStrat(f, ecranul) {
    stratul(); const { L, H, n } = strat; gl.bindFramebuffer(FB, strat.in); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); f(); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    if (n) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, strat.in); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, strat.din); gl.blitFramebuffer(0, 0, L, H, 0, 0, L, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [C0, gl.DEPTH_ATTACHMENT]); }
    gl.bindFramebuffer(FB, null); peste(); const u = foloseste(PR.strat); pe(u, "uFoto", 0, strat.t); dreptunghi(u, ecranul);
  }
  let vCam = [0, 0, 1, 1];
  const foloseste = (P) => { gl.useProgram(P.p); const u = P.u; if (u.uCam) gl.uniform4f(u.uCam, ...vCam); if (u.uT) gl.uniform1f(u.uT, M.t); if (u.uPalp) gl.uniform3f(u.uPalp, M.palpait, M.redus || !TREPTE[treapta].gran ? 0 : 1, 0); if (u.uMasca) { leaga(6, masca()); gl.uniform1i(u.uMasca, 6); gl.uniform1f(u.uAre, V && areFelinarJos(V.fundal) ? 1 : 0); } if (u.uMargine) gl.uniform1f(u.uMargine, jumatate(M.marime)[0] + RAMA); return u; }, pe = (u, nume, unitate, t) => { leaga(unitate, t || negru); if (u[nume]) gl.uniform1i(u[nume], unitate); };
  const lampiSare = () => { const bx = jumatate(M.marime)[0] + RAMA; return [-bx - 0.29, -0.62, 1, 0.33, -0.8, 0.9, ...(M.marime === "hard" ? (V.scund ? [-1.125, 0.305, 0.75] : [-0.8, 0.56, 0.75]) : [0, 0, 0])]; };
  function sare(u) { if (u.uCel) { const { lat, col, ran } = TABLE[M.marime]; gl.uniform3f(u.uCel, lat, (col % 2) / 2, (ran % 2) / 2); } if (u.uLampi) gl.uniform3fv(u.uLampi, lampiSare()); if (u.uCastig) gl.uniform1f(u.uCastig, M.castig); if (u.uGaz) { const g = M.lovita >= 0 ? centru(M.marime, M.lovita) : [0, 0], sc = TABLE[M.marime].lat / 0.12; gl.uniform4f(u.uGaz, g[0], g[1], sc, M.funingine); gl.uniform4f(u.uGaz2, M.flacara * (0.85 + 0.15 * M.palpait), 0, 0, 0); } return u; }
  const peste = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE), inmulteste = () => gl.blendFuncSeparate(gl.DST_COLOR, gl.SRC_COLOR, gl.ZERO, gl.ONE), aduna = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE);
  const dreptunghi = (u, r) => { gl.uniform4f(u.uLoc, ...r); gl.bindVertexArray(gol); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); desene++; };

  /** Tot ce se vede, într-o vedere: o dată pentru ecran și, sub deget, încă o dată pentru lupă. */
  function deseneazaTot(S, v) {
    vCam = [v.cx, v.cz, (2 * v.s) / v.L, (2 * v.s) / v.H]; const ecranul = [v.cx - v.L / 2 / v.s, v.cz - v.H / 2 / v.s, v.cx + v.L / 2 / v.s, v.cz + v.H / 2 / v.s], { lat } = TABLE[M.marime], [bx, bz] = jumatate(M.marime), mar = [bx + RAMA, bz + RAMA], nisa = [-mar[0], -mar[1], ...mar], kf = laFund(M.marime, 0, 0)[2], R = plinRect(M.marime);
    /* zidul, nișa goală și lumina lămpii; dincolo de fotografie e întuneric */
    const iese = margini(V); let u = foloseste(PR.fundal); const zid = (e, l, rect, loc, fl) => { pe(u, "uFoto", 0, e.t); pe(u, "uLampa", 1, l?.t); gl.uniform1f(u.uCuLampa, l?.t ? 1 : 0); gl.uniform4f(u.uRect, ...rect); gl.uniform4f(u.uFoto4, ...FUNDAL[V.fundal]); gl.uniform4f(u.uMargini, ...iese); const f = new Float32Array(6); (fl || []).slice(0, 2).forEach((q, i) => f.set(q, i * 3)); gl.uniform3fv(u.uFlac, f); dreptunghi(u, loc); };
    gl.disable(gl.BLEND); zid(S.decor, S.lampa, FUNDAL[V.fundal], ecranul, FLACARI[V.fundal]); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); if (S.scund?.t) zid(S.scund, S.scundL, FUNDAL.decor30_scund, FUNDAL.decor30_scund, FLACARI.decor30_scund); if (S.nisa?.t) zid(S.nisa, null, FUNDAL.nisa16, FUNDAL.nisa16);
    /* umbrele blocurilor pe fund, apoi cifrele și pungile */
    gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); u = foloseste(PR.fund); pe(u, "uHarta", 0, harta.t); gl.uniform2f(u.uMar, ...mar); gl.uniform1f(u.uAd, 1 / kf); dreptunghi(u, nisa); peste();
    for (const [l, e] of [[lCifre, S.cifre], [lPungi, { t: mica("pungi") }]]) { if (!l.n || !e?.t) continue; u = foloseste(PR.cifra); pe(u, "uFoto", 0, e.t); pe(u, "uHarta", 1, harta.t); pe(u, "uLumina", 2, S.lumina.t); gl.uniform2f(u.uMar, ...mar); gl.uniform1f(u.uAd, 1 / kf); gl.uniform1f(u.uE0, E0); l.deseneaza(); }
    if (M.lovita >= 0 && !M.bloc[M.lovita]) { const e = mica("lovita"); if (e) { const [x, z] = laFund(M.marime, ...centru(M.marime, M.lovita)); lUna.goleste().pune(x, z, lat * 3 * kf, lat * 3 * kf, 0, 0, 1, 1, 1, M.funingine, Math.max(-0.3, (M.flacara - 1) * 0.25), 0); u = foloseste(PR.groapa); pe(u, "uFoto", 0, e); lUna.trimite().deseneaza(); } }
    /* la câștig, lumina din nișă cade pe piatra din jur și, în pete, în jurul fiecărui bloc rămas */
    if (M.castig > 0) { gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE, gl.ZERO, gl.ONE); u = foloseste(PR.aura); gl.uniform2f(u.uMar, ...mar); gl.uniform1f(u.uCastig, M.castig); dreptunghi(u, ecranul); u = foloseste(PR.halou); gl.uniform3f(u.uCul, 1.2, 0.62, 0.20); lPete.deseneaza();  peste(); }
    /* blocurile: întâi fiecare singur, apoi tabla întreagă peste ele */
    u = sare(foloseste(PR.izolat)); pe(u, "uFoto", 0, S.izolat.t); lIzolat.deseneaza(); u = sare(foloseste(PR.plin)); pe(u, "uFoto", 0, S.plin.t); gl.uniform4f(u.uRect, ...R); gl.uniform1f(u.uLat, lat); lPlin.deseneaza();
    /* felinarele: ce fac blocului de sub ele, corpul, haloul flăcării */
    if (lCorp.n) { inmulteste(); u = foloseste(PR.raport); pe(u, "uFoto", 0, S.raport.t); lRaport.deseneaza(); aduna(); u = foloseste(PR.halou); gl.uniform3f(u.uCul, 1, 0.70, 0.38); lBalta.deseneaza(); peste(); if (lUmbrite.n) { foloseste(PR.umbrita); lUmbrite.deseneaza(); } u = foloseste(PR.corp); pe(u, "uFoto", 0, S.felinar.t); lCorp.deseneaza(); aduna(); u = foloseste(PR.halou); gl.uniform3f(u.uCul, 1, 0.56, 0.2); lHal.deseneaza(); peste(); }
    /* cioburile care cad și praful */
    const total = sparturi.reduce((a, l) => a + l.vii.length, 0); if (total) {
      const toate = (P, vao, n, f) => { const u = foloseste(P); gl.uniform1f(u.uLat, lat); f?.(u); for (const l of sparturi) if (l.vii.length) { gl.bindVertexArray(l[vao]); gl.drawArraysInstanced(gl.TRIANGLES, 0, n(l), l.vii.length); desene++; } };
      if (treapta > 0 || total < 40) toate(PR.umbraC, "umbra", (l) => l.nu); peStrat(() => toate(PR.ciob, "vao", (l) => l.n, (u) => { sare(u); pe(u, "uFoto", 0, S.plin.t); gl.uniform4f(u.uRect, ...R); }), ecranul);
      const cate = total > 60 ? 3 : TREPTE[treapta].praf, jos = ecranul[1] < -0.66 ? (total > 60 ? 1 : 3) : 0, fl = new Float32Array(6); [...FLACARI[V.fundal].slice(V.scund ? 1 : 0), ...(V.scund ? FLACARI.decor30_scund : [])].slice(0, 2).forEach((q, i) => fl.set(q, i * 3)); toate(PR.praf, "praf", () => (cate + jos) * 6, (u) => { gl.uniform3fv(u.uFel, fl); gl.uniform1f(u.uMult, total > 60 ? 1.3 : 1); gl.uniform1i(u.uBaza, cate); });
    }
    /* flacăra de gaz */
    if (M.flacara > 0) { const e = mica("flacara"), [x, z] = laFund(M.marime, ...centru(M.marime, M.lovita)), sc = lat / 0.12, k = M.flacara, inalt = 0.158 * sc * (0.35 + 0.65 * Math.min(1.45, k)), lt = 0.118 * sc * (0.7 + 0.3 * Math.min(1.5, k)); aduna(); u = foloseste(PR.halou); gl.uniform3f(u.uCul, 0.1, 0.24, 0.85); lUna.goleste().pune(x, z + 0.03 * sc, 0.5 * sc, 0.5 * sc, 0, 0, 1, 1, 0.075 * k, 0, 0, 0); lUna.trimite().deseneaza(); if (e) { u = foloseste(PR.flacara); pe(u, "uFoto", 0, e); lUna.goleste().pune(x, z - 0.012 * sc + inalt / 2, lt, inalt, 0, 0, 1, 1, Math.min(1.15, k), 0, 0, 0); lUna.trimite().deseneaza(); } peste(); }
    /* căsuța aleasă și cea de sub deget: colțarele de alamă */
    const semn = mica("cursor"), al = M.apasat >= 0 ? M.apasat : M.ales; if (semn && al >= 0) { const [x, z] = centru(M.marime, al), k = M.apasat >= 0 ? M.apasatK : M.alesK, d = lat * 1.4 * (1.12 - 0.12 * k); lUna.goleste().pune(x, z, d, d, 0, 0, 1, 1, k, M.apasat >= 0 ? 0.25 : 0, 0, 0); u = foloseste(PR.poza); pe(u, "uFoto", 0, semn); lUna.trimite().deseneaza(); }
  }
  let E0 = 1; const masoaraLumina = (img) => { try { const c = document.createElement("canvas"); c.width = c.height = 1; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 47, 47, 2, 2, 0, 0, 1, 1); const v = x.getImageData(0, 0, 1, 1).data[1] / 255; if (v > 0.05) E0 = v * v; } catch { /* rămâne 1 */ } };

  let marimeaPusa = "";
  function picteaza() {
    const s = TREPTE[treapta], d = Math.min(window.devicePixelRatio || 1, s.dpr), w = Math.max(1, Math.round(V.L * d)), h = Math.max(1, Math.round(V.H * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } desene = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const S = setul(V), gata = ["decor", "plin", "izolat", "umbra", "cifre", "lumina", "felinar", "raport"].every((k) => S[k].t) && (!S.nisa || S.nisa.t) && M.J && M.marime === V.marime; if (!gata) { if (!S.decor.t) { if (!vazut) { gl.clearColor(0.051, 0.043, 0.039, 1); gl.clear(gl.COLOR_BUFFER_BIT); } return false; } return false; }
    if (marimeaPusa !== M.marime) { marimeaPusa = M.marime; M.schimbat = M.umbreNoi = true; for (const l of sparturi) l.vii = []; }
    cioburiNoi(); trimiteCioburi(); if (M.schimbat || M.umbreNoi || M.ramas > 0 || M.apasatK > 0) scrieListe(); scrieFelinare(); if (M.umbreNoi) { umbre(S); M.umbreNoi = false; } M.schimbat = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false); deseneazaTot(S, V);
    if (Z.lupa) lupa(S, w, h); if (s.gran || M.intuneric > 0) { inmulteste(); gl.enable(gl.BLEND); vCam = [0, 0, 1, 1]; foloseste(PR.gran); const u = PR.gran.u; gl.uniform2f(u.uNoapte, 1 - 0.95 * M.intuneric, s.gran ? 1 : 0); dreptunghi(u, [-1, -1, 1, 1]); peste(); } gl.bindVertexArray(null); if (!vazut) { vazut = true; canvas.style.opacity = ""; } return true;
  }
  /** Lupa de deasupra degetului: aceeași scenă, mărită, într-un inel de alamă. */
  function lupa(S, w, h) {
    const { x, y, raza, mar } = Z.lupa, k = w / V.L, [cx, cz] = centru(M.marime, Z.lupa.i); gl.enable(gl.STENCIL_TEST); gl.clearStencil(0); gl.stencilMask(255); gl.clear(gl.STENCIL_BUFFER_BIT); gl.enable(gl.BLEND); const D = [(x / V.L) * 2 - 1, 1 - (y / V.H) * 2]; vCam = [V.L / 2, V.H / 2, 2 / V.L, 2 / V.H]; let u = foloseste(PR.disc); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.uniform4f(u.uDisc, x, V.H - y, raza, 0); dreptunghi(u, [x - raza, V.H - y - raza, x + raza, V.H - y + raza]); gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    const r = Math.ceil(raza * k); gl.viewport(Math.round(x * k) - r, Math.round(h - y * k) - r, 2 * r, 2 * r); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(x * k) - r, Math.round(h - y * k) - r, 2 * r, 2 * r); deseneazaTot(S, { L: raza * 2, H: raza * 2, s: V.s * mar, cx, cz }); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.viewport(0, 0, w, h); vCam = [V.L / 2, V.H / 2, 2 / V.L, 2 / V.H]; peste(); u = foloseste(PR.inel); gl.uniform4f(u.uDisc, x, V.H - y, raza, 0); dreptunghi(u, [x - raza * 1.25, V.H - y - raza * 1.25, x + raza * 1.25, V.H - y + raza * 1.25]); void D;
  }

  /* ─── Treapta: aceeași purtare ca `creeazaRandator` din codul comun, care e legat de three.js ─── */
  let ocupat = false, lente = 0, nr = 0, rele = 0, bune = 0, liniste = 0, rabda = 0, rabdare = 8, sarite = 20, proba = 0; const cazute = [0, 0, 0], asteapta = (ms) => new Promise((r) => setTimeout(r, ms)), iarta = () => { sarite = 12; lente = nr = 0; liniste = 0; };
  const cost = (n = 5) => { if (!V || pierdut) return 0; const c = []; for (let i = 0; i <= n; i++) { const t = performance.now(); picteaza(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const x = performance.now() - t; if (i) c.push(x); if (i && x > 300) return x; } return c.sort((a, b) => a - b)[n >> 1]; };
  const puneTreapta = (t) => { treapta = clamp(t, 0, 2); murdar = true; iarta(); };
  async function calibreaza() {
    ocupat = true; let c = 0;
    try { for (;;) { if (fixa) return true; c = cost(); if (c > BUGET) { await asteapta(150); if (pierdut || fixa) return true; c = Math.min(c, cost()); } if (c <= BUGET || !treapta) break; puneTreapta(c > BUGET * 8 ? 0 : treapta - 1); await asteapta(0); if (pierdut || fixa) return true; } } finally { ocupat = false; iarta(); }
    return c <= MAXIM;
  }
  const inapoiJos = () => { rabda = rabdare; rabdare *= 2; bune = 0; puneTreapta(treapta - 1); };
  /** Pe ecranele liniștite treapta urcă la loc, dacă placa s-a eliberat. După urcare se mai măsoară o dată: poate a fost doar un moment liber. */
  function urca(dt) {
    if (proba > 0 && !fixa && !pierdut && !ocupat) { proba -= dt; if (proba <= 0 && treapta && cost() > BUGET) inapoiJos(); return; }
    if (fixa || pierdut || ocupat || treapta > 1 || cazute[treapta + 1] > 1) return; rabda -= dt; liniste += dt; if (rabda > 0 || liniste < 1.5) return;
    liniste = 0; const t = treapta; if (cost(3) > BUGET * 0.65) { bune = 0; return; } if (++bune < 2) return; bune = 0; puneTreapta(t + 1); if (cost() > BUGET) inapoiJos(); else proba = 0.5;
  }
  function urmareste(dt, des, cat) {
    if (fixa || pierdut || ocupat) return; if (sarite > 0) { sarite--; return; } if (!treapta) return; nr++; if ((des && dt > 1 / 45) || cat > BUGET) lente++; if (nr < 40) return; const rau = lente > 16; nr = lente = 0; if (!rau || cost(3) <= BUGET + 2) { rele = 0; return; } if (++rele >= 2) { rele = 0; cazute[treapta]++; puneTreapta(treapta - 1); }
  }

  const Z = {
    lupa: null, get treapta() { return treapta; }, arata: () => (vazut ? marimeaPusa : ""),
    marime(v) { V = v; murdar = true; for (const e of Object.values(setul(V))) e?.gata.catch(() => {}); iarta(); },
    /** Aduce imaginile unei mărimi de tablă înainte să fie nevoie de ele. */
    pregateste: (v) => asteaptaSet(v),
    /** Aduce restul imaginilor și alege treapta. Fals = placa e prea lentă. */
    async gata() { await asteaptaSet(V); if (pierdut) return true; masoaraLumina(await imagine("lumina")); if (robot) { const e = gl.getError(); if (e && !gl.isContextLost()) throw new Error("WebGL " + e); } murdar = true; const bun = await calibreaza(); if (robot) { const e = gl.getError(); if (e && !gl.isContextLost()) throw new Error("WebGL " + e); } return bun; },
    /** După „Pornește”: colțarele, pungile și flăcările. Nu țin pornirea pe loc. */
    restul() { tarziu(); murdar = true; },
    /** Un cadru; întoarce fals cât timp nu are ce arăta. */
    cadru(dt, viu, linistit = false, sta = false) {
      if (pierdut || !V || ocupat) return false; ultima += dt; if (linistit) urca(dt); const palpaie = treapta > 0 && !M.redus && !sta && ultima > 0.045; if (!viu && !murdar && !palpaie && !Z.lupa) return true;
      ultima = 0; murdar = false; const t = performance.now(); if (!picteaza()) { murdar = true; return vazut; } if (!linistit) urmareste(dt, viu, performance.now() - t); return true;
    },
    pierdut() { pierdut = true; canvas.style.opacity = "0"; }, murdareste() { murdar = true; }, cost, fixeaza(t) { fixa = true; puneTreapta(t); },
    info() { const d = gl.getExtension("WEBGL_debug_renderer_info"); return { treapta, placa: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?", dpr: Math.min(window.devicePixelRatio || 1, TREPTE[treapta].dpr), texturi: tex.size, desene, fel: V?.fel, fundal: V && numeDecor(V, mobil), marime: V?.marime }; },
  };
  return Z;
}
