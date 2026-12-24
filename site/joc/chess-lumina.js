// ==== ȘAH — lumina și lemnul (v1, 24.12.2026) ====
// Shaderele scenei. Totul se socotește în lumină liniară, ca în randarea din Blender: fundalul e scris logaritmic, în două variante (cu soare și
// doar cu cerul de la fereastră), iar umbra unei piese scoate soarele și lasă cerul. Abia la sfârșit trece totul prin tabelul de culoare al
// randării (AgX) și primește granulația filmului, la fel pentru lemn, pentru piese și pentru semne.
const f = (x, n = 5) => Number(x).toFixed(n), v3 = (a, n) => `vec3(${a.map((x) => f(x, n)).join(",")})`;
/** Direcția spre soare și iradianța lui, ca în chess.py. */
export const SOARE = (() => { const v = [-0.4925, -0.369, 0.788], l = Math.hypot(...v); return v.map((x) => x / l); })();
const SOARE_E = [9, 9 * 0.86, 9 * 0.68];
/** Bucata de masă pe care se socotesc umbrele: tabla și locurile pieselor luate. [x mijloc, y mijloc, jumătate] */
export const PETEC = [0.08, 0.08, 0.38];

const COMUN = (d) => `
precision highp float; precision highp int;
uniform sampler2D tLut,tGran,tUmbra; uniform vec2 uGran; uniform vec4 uLa,uLb,uLc; uniform float uProbe; uniform float uProba;
/* de câte ori e mai des ecranul decât canvasul, minus 1: pe telefoanele cu trei puncte pe pixel, mărirea ar înmuia fibra lemnului și granulația */
uniform float uClar;
/* cel puțin un punct și jumătate din harta umbrelor: marginea de lângă talpă nu face trepte */
const float TEXEL=${f(1.5 * d.umbraMetri, 6)}/HARTA;
const vec3 SOARE=${v3(d.SOARE)}, SOARE_E=${v3(SOARE_E)};
vec3 privire(vec3 c){ vec3 s=clamp((log2(max(c,vec3(1e-7)))-(${f(d.stop[0], 2)}))/${f(d.stop[1] - d.stop[0], 2)},0.,1.)*31.; float z=floor(min(s.b,30.)); vec2 u=vec2((s.r+.5)/1024.,(s.g+.5)/32.); return mix(texture2D(tLut,u+vec2(z/32.,0.)).rgb,texture2D(tLut,u+vec2((z+1.)/32.,0.)).rgb,s.b-z); }
vec3 finis(vec3 l){ vec3 c=privire(l); float g=texture2D(tGran,gl_FragCoord.xy*uGran).r*8.-4., y=dot(c,vec3(.2126,.7152,.0722)); return clamp(c+g*.012*(1.+uClar*.7)*(.55+1.8*y*(1.-y)),0.,1.); }
float adanc(vec2 u){ return dot(texture2D(tUmbra,u).rgb,vec3(1.,1./255.,1./65025.)); }
/* Soarele e un disc de 2,4 grade: umbra e tăioasă lângă talpă și se înmoaie spre vârful piesei. Întoarce cât din soare ajunge în p. */
float soarele(vec3 p,float prag){
  vec4 h=vec4(p,1.); vec3 q=vec3(dot(h,uLa),dot(h,uLb),dot(h,uLc)); if(any(lessThan(q.xy,vec2(.002)))||any(greaterThan(q,vec3(.998)))) return 1.;
  float m=length(uLa.xyz), z0=length(uLc.xyz), fi=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), n=0., s=0.; vec2 cs=vec2(cos(fi),sin(fi)); mat2 R=mat2(cs.x,cs.y,-cs.y,cs.x);
  for(int i=0;i<10;i++){ float k=float(i),r=sqrt((k+.5)/10.),t=k*2.399963; float a=adanc(q.xy+R*vec2(cos(t),sin(t))*r*.0024*m); if(a<q.z-prag*z0){ n+=1.; s+=a; } }
  if(n<.5) return 1.; float raza=clamp((q.z-s/n)/z0*.021,TEXEL,.0024)*m, l=0.;
  for(int i=0;i<UMBRE;i++){ float k=float(i),r=sqrt((k+.5)/float(UMBRE)),t=k*2.399963; l+=step(q.z-prag*z0,adanc(q.xy+R*vec2(cos(t),sin(t))*r*raza)); }
  return l/float(UMBRE); }`;

const LUMINA = (d) => `
uniform sampler2D tReflexii; uniform vec3 uCam;
vec3 cerul(vec3 n){ return max(vec3(0.), ${d.sh.map((c, i) => v3(c) + ["*.282095", "*(.488603*n.y)", "*(.488603*n.z)", "*(.488603*n.x)", "*(1.092548*n.x*n.y)", "*(1.092548*n.y*n.z)", "*(.315392*(3.*n.z*n.z-1.))", "*(1.092548*n.x*n.z)", "*(.546274*(n.x*n.x-n.y*n.y))"][i]).join("+")}); }
/* ce se oglindește: încăperea, înmuiată dinainte pentru trei rugozități (0,25 / 0,42 / 0,55), una sub alta */
vec3 oglinda(vec3 r,float k){ float u=.5+atan(r.x,r.y)/6.2831853,v=clamp(.5-asin(clamp(r.z,-1.,1.))/3.14159265,.016,.984),a=floor(min(k,1.)); return mix(texture2D(tReflexii,vec2(u,(v+a)/3.)).rgb,texture2D(tReflexii,vec2(u,(v+a+1.)/3.)).rgb,k-a); }
float ggx(float nh,float nv,float nl,float a){ float q=a*a,d=nh*nh*(q-1.)+1.; return q/(3.14159265*d*d)*.5/max(mix(2.*nl*nv,nl+nv,a),1e-4); }
vec3 lob(vec3 n,vec3 v,vec3 F0,float rug,float s,vec3 cer,float oc,float nivel){
  float nv=max(dot(n,v),.02),nl=max(dot(n,SOARE),0.),a=rug*rug; vec3 h=normalize(v+SOARE); float vh=max(dot(v,h),0.); vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
  vec4 q=rug*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 AB=vec2(-1.04,1.04)*a4+q.zw;
  return SOARE_E*F*ggx(max(dot(n,h),0.),nv,nl,a)*nl*s + oglinda(reflect(-v,n),nivel)*(F0*AB.x+AB.y)*cer*clamp(pow(nv+oc,exp2(-16.*a-1.))-1.+oc,0.,1.); }`;

/* ─── Masa ─── */
export const masaV = `varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,1.,1.); }`;
export const masaF = (d) => `${COMUN(d)}
uniform sampler2D tSoare,tCer,tContact; uniform vec4 uDec,uTan,uMarcat[4]; uniform vec2 uGol; varying vec2 vU;
const float CLAR=2.2,A=${f(d.placa[0], 2)},B=${f(d.placa[1] - d.placa[0], 2)};
void main(){
  vec2 u=uDec.xy+(vU*.5+.5)*uDec.zw; vec3 so=texture2D(tSoare,u,-.35).rgb, ce=texture2D(tCer,u,-.35).rgb;
  /* cât pierde fibra la mărire se pune la loc aici; muchiile dintre casete, mult mai tari, rămân cum sunt */
  if(uClar>0.){ so+=clamp((texture2D(tSoare,u,-1.).rgb-texture2D(tSoare,u,.9).rgb)*uClar*CLAR,-.035,.035); ce+=clamp((texture2D(tCer,u,-1.).rgb-texture2D(tCer,u,.9).rgb)*uClar*CLAR,-.035,.035); }
  so=exp2(so*B+A); ce=exp2(ce*B+A);
  vec2 t=uTan.xy+vU*uTan.zw; vec3 r=vec3(t.x,${f(d.C, 7)}+t.y*${f(d.S, 7)},${f(-d.S, 7)}+t.y*${f(d.C, 7)}), o=${v3(d.CAMERA, 7)};
  vec3 p=o+r*(-o.z/r.z); float pe=max(abs(p.x),abs(p.y)); if(pe>${f(d.LAT)}){ vec3 j=o+r*((${f(d.MASA)}-o.z)/r.z); if(max(abs(j.x),abs(j.y))>${f(d.LAT)}) p=j; else p=o+r*((-${f(d.LAT)}-o.y)/r.y); }
  float s=soarele(p,.00012), v=texture2D(tContact,(p.xy-vec2(${f(PETEC[0])},${f(PETEC[1])}))/${f(2 * PETEC[2])}+.5).r;
  /* potrivite pe randarea Cycles: lemnul lăcuit lucește și în umbra piesei, iar puțin soare ajunge acolo din ricoșeu */
  v=1.-pow(max(1.-v,0.),1.5); vec3 l=ce*v*uProbe+max(so-ce,vec3(0.))*mix(.018,1.,s);
  if(p.z>-.001){ float e=fwidth(p.x)*.75; for(int i=0;i<4;i++){ vec4 m=uMarcat[i]; if(m.z<=0.) continue; float q=max(abs(p.x-m.x),abs(p.y-m.y))-${f(d.CASETA / 2 - 0.0002)}; l*=mix(vec3(1.),m.w>.5?${v3(d.marcaj.inchis)}:${v3(d.marcaj.deschis)},m.z*(1.-smoothstep(-e,e,q))); } }
  /* scena mai lungă decât fotografia, sau fotografia celeilalte încadrări, cât se așteaptă cea potrivită: spre marginile ei descoperite masa se pierde în umbră */
  if(uGol.x+uGol.y>.5){ vec2 m=max(min(u,1.-u),1.-uGol); l=mix(${v3([0.02, 0.011, 0.006])},l,smoothstep(0.,.05,min(m.x,m.y))); }
  gl_FragColor=vec4(uProba<.5?finis(l):uProba<2.5?vec3(0.):uProba<3.5?vec3(1.):vec3(s),1.); }`;

/* ─── Piesele ─── */
const INST = `attribute vec4 iA,iB,iC; `, LUME = "vec4 q=vec4(position*.0825,1.); vec3 w=vec3(dot(iA,q),dot(iB,q),dot(iC,q));";
export const piesaV = `${INST}attribute vec4 iL,iT; uniform mat4 uVP; flat varying vec3 r0,r1,r2; flat varying vec4 vL,vT; varying vec3 vW; centroid varying vec2 vU; varying float vZ;
void main(){ ${LUME} vW=w; vU=uv; vZ=position.z*.0825; r0=iA.xyz; r1=iB.xyz; r2=iC.xyz; vL=iL; vT=iT; gl_Position=uVP*vec4(w,1.); }`;
export const piesaF = (d, alb) => `${COMUN(d)}${LUMINA(d)}
uniform sampler2D tNormala,tLemn,tAo; flat varying vec3 r0,r1,r2; flat varying vec4 vL,vT; varying vec3 vW; centroid varying vec2 vU; varying float vZ;
void main(){
  if(uProba>3.5) discard; if(uProba>.5&&uProba<1.5){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
  vec3 no=normalize(texture2D(tNormala,vU,-.5).xyz*2.-1.), n=normalize(vec3(dot(r0,no),dot(r1,no),dot(r2,no))), v=normalize(uCam-vW); n=normalize(n+v*max(0.,.03-dot(n,v)));
  vec3 a=texture2D(tLemn,vU,-.5).rgb; if(uClar>0.) a=max(a*.6,a+(texture2D(tLemn,vU,-1.).rgb-texture2D(tLemn,vU,1.).rgb)*uClar*2.); a*=vT.x; float g=dot(a,vec3(.2126,.7152,.0722)); a=max(vec3(0.),mix(vec3(g),a,vT.y));
  float oc=${alb ? "texture2D(tAo,vU).r" : "mix(.30,1.,texture2D(tAo,vU).r)"}, h=vW.z-vT.z, nl=max(dot(n,SOARE),0.), s=nl>0.?soarele(vW+n*.0005,.0007):1.;
  /* nucul e atât de închis încât ocluzia adunată cu umbra lui ar topi botul calului și pieptul într-o pată: pragul și lumina întoarsă de lemnul din jur (um) le țin vizibile, ca în fotografie */
  /* ce ascunde soarele ascunde și fereastra prin care intră: în umbra ei proprie, piesa nu mai oglindește geamul; în scobituri lumina vine și din lemnul însorit de alături */
  float gm=mix(.30,1.,s), gd=mix(${alb ? ".80" : "1.15"},1.,s), um=1.-s; s*=nl>0.?vL.w:0.;
  /* lângă tablă lumina vine numai de sus: sub burta piesei e umbra ei */
  float sol=mix(1.,mix(${alb ? ".64" : ".66"},1.,smoothstep(0.,.024,h)),clamp(.62-n.z*.62,0.,1.)); vec3 cer=vL.rgb*mix(vT.w,1.,smoothstep(0.,.06,h))*sol;
  vec3 mb=max(vec3(oc),((oc*(2.0404*a-.3324)-(4.7951*a-.6417))*oc+(2.7552*a+.6903))*oc);
  float rug=${alb ? ".42" : ".55"}+(1.-oc)*.12; vec3 F0=vec3(${alb ? ".04" : ".0176"});
  vec3 l=a*(cerul(n)*cer*mb*gd+SOARE_E*(nl*s+a*(1.-oc)*.30*vL.w${alb ? "" : "+um*.06*vL.w"})/3.14159265) + lob(n,v,F0,rug,s,cer*gm,oc,${alb ? "1." : "2."});
  ${alb ? "vec3 c=lob(n,v,vec3(.0337),.25,s,cer*gm,oc,0.); l+=c*.12;" : ""}
  gl_FragColor=vec4(finis(l),1.); }`;

/* ─── Semnele: alamă și postav ─── */
export const semnV = `attribute vec4 iP; attribute vec4 iL; attribute vec2 iF; uniform mat4 uVP; varying vec3 vW,vN,vO; flat varying vec4 vL; flat varying vec2 vF; void main(){ vec3 p=position; p.xy*=iP.w; vO=position; vW=p+iP.xyz; vN=normal; vL=iL; vF=iF; gl_Position=uVP*vec4(vW,1.); }`;
export const semnF = (d) => `${COMUN(d)}${LUMINA(d)}
varying vec3 vW,vN,vO; flat varying vec4 vL; flat varying vec2 vF;
float hz(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float zg(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(hz(i),hz(i+vec2(1,0)),k.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),k.x),k.y); }
void main(){
  if(uProba>.5&&(uProba<1.5||uProba>3.5)){ gl_FragColor=vec4(uProba<1.5?vec3(1.,vF.y,0.):vec3(0.),1.); return; }
  vec3 n=normalize(vN),v=normalize(uCam-vW); vec2 m=vW.xy*1000.; float s=soarele(vW+n*.0003,.0005)*vL.w; vec3 l;
  if(vF.x>.5){ float z=zg(m*2.6)*.55+zg(m*5.1)*.25+zg(m*.09)*.30; vec3 a=mix(vec3(.225,.031,.022),vec3(.30,.046,.034),smoothstep(.25,.8,z)); n=normalize(n+vec3(zg(m*2.6+7.)-.5,zg(m*2.6+19.)-.5,0.)*.34); l=a*(cerul(n)*vL.rgb+SOARE_E*(max(dot(n,SOARE),0.)*s/3.14159265)); l+=vec3(.012,.004,.003)*pow(1.-max(dot(n,v),0.),3.); }
  else { float z=zg(m*.45+vW.yx*90.)*.6+zg(m*1.3)*.4; vec3 a=mix(vec3(.66,.46,.20),vec3(.36,.22,.085),smoothstep(.35,.7,z)); n=normalize(n+vec3(zg(m*1.7)-.5,zg(m*1.7+31.)-.5,0.)*.10); l=lob(n,v,a,.30+.10*z,s,vL.rgb,1.,.4+.3*z)*1.12; if(vF.x>.1) l=l*.4+mix(vec3(.78,.44,.12),vec3(.02,.011,.005),smoothstep(.55,.95,abs(max(abs(vO.x),abs(vO.y))*1000.-22.85)))*(cerul(n)*vL.rgb+SOARE_E*(max(dot(n,SOARE),0.)*s/3.14159265))*.72; }
  gl_FragColor=vec4(finis(l),1.); }`;

/* ─── Harta umbrelor și umbra de contact ─── */
const IMPACHETAT = "varying float vZ; void main(){ vec3 e=fract(clamp(vZ,0.,.99999)*vec3(1.,255.,65025.)); e-=e.yzz*vec3(1./255.,1./255.,0.); gl_FragColor=vec4(e,1.); }";
const LA_SOARE = "vec4 h=vec4(w,1.); vZ=dot(h,uLc); gl_Position=vec4(dot(h,uLa)*2.-1.,dot(h,uLb)*2.-1.,vZ*2.-1.,1.);";
export const umbraF = IMPACHETAT;
export const umbraPiesaV = `${INST}uniform vec4 uLa,uLb,uLc; varying float vZ; void main(){ ${LUME} ${LA_SOARE} }`;
export const umbraSemnV = `attribute vec4 iP; uniform vec4 uLa,uLb,uLc; varying float vZ; void main(){ vec3 w=position; w.xy*=iP.w; w+=iP.xyz; ${LA_SOARE} }`;
export const contactV = `attribute vec4 iP; attribute vec4 iC; varying vec2 vU; flat varying vec3 vC; void main(){ vec2 q=position.xy; float c=cos(iC.w),s=sin(iC.w); vU=q+.5; vC=iC.xyz; vec2 w=iP.xy+mat2(c,s,-s,c)*q*iP.z; gl_Position=vec4((w-vec2(${f(PETEC[0])},${f(PETEC[1])}))/${f(PETEC[2])},0.,1.); }`;
export const contactF = `uniform sampler2D tPete; varying vec2 vU; flat varying vec3 vC; void main(){ vec2 u=clamp(vU,.02,.98); float v=texture2D(tPete,(vec2(vC.x,vC.y)+vec2(u.x,1.-u.y))/vec2(6.,2.)).r; float t=max(vC.z,0.); if(t<0.999){ vec2 e=vec2(.09)*(1.-t)/vec2(6.,2.); vec2 b=(vec2(vC.x,vC.y)+clamp(vec2(u.x,1.-u.y),.12,.88))/vec2(6.,2.); float m=(texture2D(tPete,b+e*vec2(1,1)).r+texture2D(tPete,b+e*vec2(-1,1)).r+texture2D(tPete,b+e*vec2(1,-1)).r+texture2D(tPete,b-e).r)*.25; v=mix(mix(1.,m,.35+.65*t),v,t*t); } gl_FragColor=vec4(vec3(v),1.); }`;
