// Programmes graphiques de Poudreuse. Chaque surface sort déjà convertie pour l'écran : une seule passe pleine résolution.
const T='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;\n';
export const E0=-24*Math.PI/180,K=.6;
const AVANCE=`vec4 avance(mat4 m,vec3 p,vec3 cam,float e){vec4 a=m*vec4(p,1.),b=m*vec4(p+normalize(cam-p)*e,1.);a.z=b.z/b.w*a.w;return a;}
`;
const COM=`uniform vec3 uCam,uSol,uSolC,uCiel,uHz,uLu;uniform vec4 uBr;uniform float uTemps;uniform sampler2D uPA,uPB;uniform float uPM,uVo;
vec3 dec(vec3 q){q*=q;return q/(1.004-q);}
vec2 uvP(vec3 V){float t=(asin(clamp(V.y,-.4,1.))-(${E0.toFixed(5)}))/${(Math.PI/2-E0).toFixed(5)};return vec2(atan(V.x,-V.z)*.15915494+.5,clamp(t*(1.+${K}*(1.-t)),.002,.998));}
vec3 teinteB(vec3 V){float a=dot(normalize(V.xz+1e-5),normalize(uSol.xz))*.5+.5;a=max(a,0.);a*=a*a;return uHz+uLu*a*sqrt(a);}
vec3 pano(vec3 V){vec2 u=uvP(V);vec3 c=dec(textureLod(uPA,u,0.).rgb);if(uPM>0.)c=mix(c,dec(textureLod(uPB,u,0.).rgb),uPM);if(uVo>0.)c=mix(c,teinteB(V)*(1.-.22*max(V.y,0.)),uVo*smoothstep(1.1,.15,V.y));return c;}
vec3 brume(vec3 c,vec3 V,float d){float f=d*uBr.x;f=1.-exp(-f*sqrt(f));c=mix(c,teinteB(V),f);if(d>uBr.y)c=mix(c,pano(V),smoothstep(uBr.y,uBr.z,d));return c;}
vec3 sortie(vec3 c){c*=uBr.w;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
vec3 ambi(vec3 N){return uCiel*(.55+.45*N.y)+uSolC*.075*(1.-N.y*.5);}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float eclat(vec3 N,vec3 V,vec3 L,float ro){vec3 H=normalize(L-V);float a=ro*ro+.002,n=max(dot(N,H),0.),k=n*n*(a*a-1.)+1.,l=max(dot(L,H),.1);return a*a/(3.14159*k*k)*.25/(l*l*(ro+.5));}
`;
const OMB=`uniform sampler2DShadow uOS,uOD;uniform mat4 uMS,uMD,uML;uniform float uLoup;
float fixe(vec3 p){vec3 s=(uMS*vec4(p,1.)).xyz;vec2 q=abs(s.xy-.5);float b=max(q.x,q.y);if(b>.498||s.z>1.)return 1.;const float e=1./2048.;
 float v=.25*(texture(uOS,s+vec3(.9*e,.4*e,0))+texture(uOS,s+vec3(-.4*e,.9*e,0))+texture(uOS,s+vec3(-.9*e,-.4*e,0))+texture(uOS,s+vec3(.4*e,-.9*e,0)));return mix(v,1.,smoothstep(.43,.498,b));}
float mobil1(mat4 m,vec3 p,float x){vec3 s=(m*vec4(p,1.)).xyz;if(s.x<.004||s.y<.004||s.x>.996||s.y>.996||s.z>1.)return 1.;s.x=(s.x+x)*.5;const vec2 e=vec2(1./1024.,1./512.);
 return .5*(texture(uOD,s+vec3(e.x*.6,e.y*.35,0))+texture(uOD,s+vec3(-e.x*.6,-e.y*.35,0)));}
float mobil(vec3 p){float v=mobil1(uMD,p,0.);if(uLoup>.5)v=min(v,mobil1(uML,p,1.));return v;}
`;
// neige : relief du vent, traces de la piste damée, lumière qui diffuse dans la matière, paillettes
const NEIGE=(belle)=>`uniform sampler2D uNeige,uPiste;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 eclaireNeige(vec3 alb,vec3 N,vec3 P,vec3 V,float d,float so,float ao){float nl=dot(N,uSol),w=max((nl+.14)/1.14,0.);vec3 c=alb*(uSolC*(w*so)+ambi(N)*ao);
 float c1=max(dot(V,uSol),0.);c1*=c1;c+=alb*uSolC*so*c1*c1*.16*(1.-max(-dot(N,V),0.));
 ${belle?`float nv=max(-dot(N,V),0.),f=pow(1.-nv,5.);c+=(teinteB(reflect(V,N))*.18+uSolC*so*min(eclat(N,V,uSol,.42),3.)*max(nl,0.))*f*.5;`:''}
 if(d<24.){vec2 g=P.xz*46.,i=floor(g);float r=h2(i),t=fract(r*91.7+dot(V,vec3(5.,9.,7.))*2.2);c+=uSolC*so*step(.982,r)*smoothstep(.82,1.,t)*smoothstep(.45,.12,length(fract(g)-.5))*smoothstep(24.,3.,d)*2.4;}
 return c;}
vec4 reliefNeige(vec3 P){vec4 a=texture(uNeige,P.xz*.1667),b=texture(uNeige,P.zx*.041+.31);return vec4((a.xy-.5)*.85+(b.yx-.5)*.70,a.z*.6+b.z*.4,1.);}
const vec3 BLANC=vec3(.895,.925,.965);
`;
export const TERRAIN_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in float aU;uniform mat4 uVP;uniform vec3 uDec;out vec3 vP,vN;out float vU,vA;void main(){vP=aP+uDec;vN=aN.xyz;vA=aN.w;vU=aU;gl_Position=uVP*vec4(vP,1.);}`;
export const TERRAIN_F=(o)=>T+COM+OMB+NEIGE(o.belle)+`in vec3 vP,vN;in float vU,vA;uniform sampler2DArray uAlb,uNor;uniform sampler2D uBruit;out vec4 s;
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN);vec4 r=reliefNeige(vP);vec2 n=r.xy;float dam=smoothstep(14.8,11.5,abs(vU+(r.z-.5)*3.));
 if(dam>0.){vec4 p=texture(uPiste,vec2(vU/32.+.5,vP.z/64.));n=mix(n,(p.xy-.5)*1.25+n*.25,dam);r.z=mix(r.z,p.z,dam*.6);}
 vec3 N=normalize(Ng+vec3(n.x,0.,n.y)),alb=BLANC*mix(.93,1.02,r.z);float so=fixe(vP+Ng*.12);if(d<40.)so=min(so,mobil(vP));
 float ro=0.;vec3 c;float px=length(fwidth(vP));if(Ng.y<.88){float lo=log2(px*105.);vec2 u=(abs(Ng.x)>abs(Ng.z)?vP.zy:vP.xy)*.13;vec3 g=textureLod(uNor,vec3(u*.115+.2,2.),lo-3.1).xyz-.5,m=textureLod(uNor,vec3(u,2.),lo).xyz-.5,q=textureLod(uNor,vec3(u.yx*.37,2.),lo-1.4).xyz-.5;vec3 e=abs(Ng.x)>abs(Ng.z)?vec3(0.,1.,1.):vec3(1.,1.,0.);
  vec3 Nm=normalize(Ng+e*(g.xyx*3.2+q.xyx*1.5)),Nr=normalize(Nm+e*m.xyx*1.1);float m1=textureLod(uBruit,vP.xz*.0061+vP.y*.004,0.).r;ro=smoothstep(.70,.60,Nm.y*.55+Ng.y*.45+m.y*.34+(m1-.5)*.42+(r.z-.5)*.10);
  if(ro>.01){vec3 t=textureLod(uAlb,vec3(u,2.),lo).rgb,t2=textureLod(uAlb,vec3(u.yx*.17+.3,2.),lo-2.5).rgb;t*=(.45+4.2*dot(t2,vec3(.33)))*vec3(.84,.87,.94);N=normalize(mix(N,Nr,ro));alb=mix(alb,t,ro);}else N=normalize(mix(N,Nm,.35));}
 c=eclaireNeige(alb,N,vP,V,ro>.5?99.:d,so,vA*(.86+.2*r.z));s=vec4(sortie(brume(c,V,d)),1.);}`;
// sillon laissé par la planche : bords relevés, fond lisse, éclairé comme la neige
export const TRACE_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;uniform mat4 uVP;uniform vec3 uDec;out vec3 vP;out vec4 vC;void main(){vP=aP+uDec;vC=aC;gl_Position=uVP*vec4(vP,1.);gl_Position.z-=.0012*gl_Position.w/(1.+gl_Position.w*.15);}`;
export const TRACE_F=T+COM+OMB+NEIGE(false)+`in vec3 vP;in vec4 vC;uniform vec3 uN;out vec4 s;
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;float v=vC.x,a=abs(v);vec4 r=reliefNeige(vP*3.);float e=(r.z-.5)*.16;a+=e*a;
 float p=smoothstep(.52,.60,a)*smoothstep(.76,.66,a)*1.15-smoothstep(.72,.80,a)*smoothstep(1.,.86,a)*.8;vec3 N=normalize(uN-vec3(vC.y,0.,vC.z)*sign(v)*p+vec3(r.x,0.,r.y)*.35);
 float fond=smoothstep(.70,.55,a),so=min(fixe(vP),d<40.?mobil(vP):1.);vec3 c=eclaireNeige(BLANC*mix(1.,.93,fond),N,vP,V,99.,so*mix(1.,.80,fond*step(.02,uSolC.r)),mix(1.,.80,fond));
 s=vec4(sortie(brume(c,V,d)),vC.w*smoothstep(1.,.84,a));}`;
// chalets, barres, tremplins, rochers, planche : une seule matière à tout faire
export const DECOR_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aUV;layout(location=3)in vec4 aC;layout(location=4)in vec4 aM;${AVANCE}uniform vec3 uCam;uniform float uProp;uniform mat4 uVP,uM;out vec3 vP,vN;out vec2 vUV;out vec4 vC;out vec3 vM;flat out int vL;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN.xyz;vUV=aUV;vC=vec4(aC.rgb*aC.rgb*2.,aC.a);vL=int(aM.x*255.+.5);vM=aM.yzw;gl_Position=uProp>.5?avance(uVP,p.xyz,uCam,.12):uVP*p;}`;
export const DECOR_F=(o)=>T+COM+OMB+NEIGE(o.belle)+`in vec3 vP,vN;in vec2 vUV;in vec4 vC;in vec3 vM;flat in int vL;uniform sampler2DArray uAlb,uNor;uniform sampler2D uTex;uniform float uFen,uProp;out vec4 s;
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN);if(vL==4&&dot(Ng,V)>0.)Ng=-Ng;vec3 N=Ng,alb=vC.rgb,em=vec3(0.);float ro=vM.x,ao=vC.a,so=fixe(vP+Ng*.07);if(uProp>.5||d<40.)so=min(so,mobil(vP+Ng*.012));
 if(vL==5){vec4 r=reliefNeige(vP);N=normalize(Ng+vec3(r.x,0.,r.y)*.65);s=vec4(sortie(brume(eclaireNeige(BLANC*min(alb,vec3(1.1)),N,vP,V,d,so,ao),V,d)),1.);return;}
 if(vL<4){float e=vL==0?.42:vL==1?.36:vL==2?.40:.55;vec2 u=vUV*e;vec3 t=texture(uAlb,vec3(u,float(vL))).rgb,m=texture(uNor,vec3(u,float(vL))).xyz;alb*=t;ro*=m.z;
  vec3 px=dFdx(vP),py=dFdy(vP);vec2 ux=dFdx(vUV),uy=dFdy(vUV);vec3 T1=px*uy.y-py*ux.y,B1=py*ux.x-px*uy.x;float l=inversesqrt(max(max(dot(T1,T1),dot(B1,B1)),1e-12));N=normalize(Ng+(T1*(m.x-.5)+B1*(.5-m.y))*l*1.6*sign(ux.x*uy.y-ux.y*uy.x+1e-20));}
 if(vL==7){alb=texture(uTex,vUV).rgb;alb*=alb;}
 if(vM.y>.01){vec4 r=texture(uNeige,vP.xz*.21+vP.y*.05);float k=smoothstep(.50,.72,N.y*.6+Ng.y*.4+(r.z-.5)*.7)*vM.y;alb=mix(alb,BLANC,k);ro=mix(ro,.9,k);N=normalize(mix(N,Ng+vec3(r.x-.5,0.,r.y-.5)*.6,k));}
 float nl=max(dot(N,uSol),0.),nv=max(-dot(N,V),0.);bool me=vL==8;vec3 R=reflect(V,N);
 vec3 c=alb*(me?.25:1.)*(uSolC*nl*so+ambi(N)*ao);
 if(vL==6||vL==7||me){vec3 e=R.y>-.35?pano(R):uCiel*.9+uSolC*.35*so;float f=me?.75:vL==6?.34:.04+.96*pow(1.-nv,5.)*(vL==7?.6:1.);c+=e*(me?alb:vec3(1.))*f*mix(.4,1.,ao);c+=uSolC*nl*so*min(eclat(N,V,uSol,max(ro,.12)),12.)*(me?.8:.5);}
 else{float f=pow(1.-nv,5.);c+=(ambi(R)*f*.35*ao+uSolC*nl*so*min(eclat(N,V,uSol,max(ro,.3)),4.)*.35)*(1.-ro*.6);}
 if(vM.z>.3){vec2 q=fract(vP.xy*.9+vP.z*.7);em=vec3(1.,.56,.20)*uFen*(.55+.6*smoothstep(1.,.0,length(q-.5)))*(1.-.35*pow(1.-nv,3.));c=c*mix(1.,.55,min(uFen,1.))+em;}
 s=vec4(sortie(brume(c,V,d)),1.);}`;
export const PROF_V=T+`layout(location=0)in vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1.);}`;
export const RIEN_F=T+`void main(){}`;
// personnage : 13 os, plis et coutures dans les textures, couleurs de la tenue choisies par le jeu
const OS=(n)=>`uniform vec4 uOs[${n*3}];void os(vec4 J,vec4 W,vec3 p,vec3 n,out vec3 q,out vec3 m,vec3 t,out vec3 u){vec4 a=vec4(0),b=a,c=a;for(int i=0;i<4;i++){int j=int(J[i]+.5)*3;float w=W[i];a+=uOs[j]*w;b+=uOs[j+1]*w;c+=uOs[j+2]*w;}vec4 h=vec4(p,1.);q=vec3(dot(a,h),dot(b,h),dot(c,h));m=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));u=vec3(dot(a.xyz,t),dot(b.xyz,t),dot(c.xyz,t));}`;
export const CORPS_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;${AVANCE}uniform vec3 uCam;uniform mat4 uVP;${OS(13)}out vec3 vP,vN,vR;out vec4 vT;out vec2 vUV;flat out int vK;
void main(){vec3 q,m,t;os(aJ,aW,aP,aN.xyz,q,m,aT.xyz,t);vP=q;vN=m;vT=vec4(t,aT.w);vUV=aUV;vR=aP;vK=int(floor(aN.w*127.+.5));gl_Position=avance(uVP,q,uCam,.12);}`;
export const CORPS_F=T+COM+OMB+`in vec3 vP,vN,vR;in vec4 vT;in vec2 vUV;flat in int vK;uniform sampler2D uRN,uRM;uniform vec3 uCol[10];out vec4 s;
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN),T1=normalize(vT.xyz-Ng*dot(Ng,vT.xyz)),B1=cross(Ng,T1)*sign(vT.w);vec4 a=texture(uRN,vUV),m=texture(uRM,vUV);vec2 n=a.xy*2.-1.;
 vec3 N=normalize(T1*n.x+B1*n.y+Ng*sqrt(max(.06,1.-dot(n,n))));float ao=a.z;vec3 alb=mix(mix(uCol[vK],uCol[1],m.r),uCol[3],m.g)*(m.b*2.);
 bool verre=vK==7;if(verre){N=Ng;ao=1.;}float ro=verre?.07:vK==4?.32:vK==6?.55:.72,nl=dot(N,uSol),nv=max(-dot(N,V),0.),so=min(mobil(vP+Ng*.018),fixe(vP+uSol*.6));
 vec3 am=ambi(N)*ao,c=alb*(uSolC*so*(max(nl,0.)*.82+max((nl+.35)/1.35,0.)*.18)*mix(.55,1.,ao)+am);vec3 R=reflect(V,N);
 if(verre||vK==4){vec3 e=R.y>-.4?pano(R):uCiel*.8+uSolC*.4;float f=verre?.34+.60*pow(1.-nv,4.):.04+.9*pow(1.-nv,5.);c=c*(verre?.35:1.)+e*(verre?mix(vec3(1.),uCol[8]*1.25+.03,.90*nv+.08):vec3(1.))*f*ao;c+=uSolC*so*max(nl,0.)*min(eclat(N,V,uSol,ro),20.)*.35;}
 else{float f=pow(1.-nv,3.);c+=(alb*.7+.06)*(uCiel*1.1+uSolC*so*.35*max(dot(V,uSol),0.))*f*ao*.9;c+=uSolC*so*max(nl,0.)*min(eclat(N,V,uSol,ro),3.)*(vK==2||vK==0?.16:.10);}
 s=vec4(sortie(brume(c,V,d)),1.);}`;
export const CORPS_P=T+`layout(location=0)in vec3 aP;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;uniform mat4 uVP;${OS(13)}void main(){vec3 q,m,t;os(aJ,aW,aP,aP,q,m,aP,t);gl_Position=uVP*vec4(q,1.);}`;
// loup : le pelage est fait de fines couches superposées
export const LOUP_V=T+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;${AVANCE}uniform vec3 uCam;uniform mat4 uVP;uniform float uNC;${OS(19)}out vec3 vP,vN,vR,vC;out float vH,vL;
void main(){float h=float(gl_InstanceID)/max(uNC-1.,1.);vec3 n=normalize(aN.xyz),p=aP+(n+vec3(0.,-.30,-.95)*h*.85)*h*aC.w*.07,q,m,t;os(aJ,aW,p,n,q,m,n,t);vP=q;vN=m;vR=aP;vC=aC.rgb*aC.rgb;vH=h;vL=aC.w*.07;gl_Position=avance(uVP,q,uCam,.12);}`;
export const LOUP_F=T+COM+OMB+`in vec3 vP,vN,vR,vC;in float vH,vL;uniform sampler2D uBruit;out vec4 s;float h3(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){if(vH>0.){if(vL<.002)discard;if(h3(floor(vR*215.))<vH*.93+.06)discard;}vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,N=normalize(vN);vec4 b=texture(uBruit,vR.zy*1.9+vR.x);
 vec3 alb=vC*(.42+.85*vH)*(.70+.6*b.r)*(.85+.3*h3(floor(vR*90.)));float so=min(fixe(vP+uSol*.5),mobil(vP+N*.03)),nl=dot(N,uSol),w=max((nl+.3)/1.3,0.),nv=max(-dot(N,V),0.);
 vec3 c=alb*(uSolC*so*w+ambi(N)*(.45+.55*vH));c+=vC*uSolC*so*pow(1.-nv,3.)*max(dot(V,uSol),0.)*vH*1.1;s=vec4(sortie(brume(c,V,d)),1.);}`;
export const LOUP_P=T+`layout(location=0)in vec3 aP;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;uniform mat4 uVP;${OS(19)}void main(){vec3 q,m,t;os(aJ,aW,aP,aP,q,m,aP,t);gl_Position=uVP*vec4(q,1.);}`;
// sapins proches : vraies branches chargées de neige
const INST=`layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;`;
export const SAPIN_V=(photo)=>T+(photo?'':COM+OMB)+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;${photo?'uniform mat4 uVP;':INST+'uniform mat4 uVP;'}out vec3 vP,vN,vT;out vec2 vUV;out float vA,vS,vF,vI;flat out float vB;
void main(){vN=aN.xyz;vT=aT.xyz;vA=aN.w;vUV=aUV;vB=aT.w;vF=1.;vS=1.;vI=1.;${photo?'vP=aP;':`float c=cos(iB.x),k=sin(iB.x);vec3 p=aP;float a=sin(uTemps*1.7+iB.x*9.+p.y*.7)*.012*p.y*.25*(1.+uBr.x*60.);p.x+=a*length(p.xz);p*=vec3(iB.y,1.,iB.y);p=vec3(p.x*c+p.z*k,p.y,p.z*c-p.x*k)*iA.w;vP=p+iA.xyz;vN=vec3(vN.x*c+vN.z*k,vN.y,vN.z*c-vN.x*k);vT=vec3(vT.x*c+vT.z*k,vT.y,vT.z*c-vT.x*k);vF=iB.w;vI=iB.z;vS=fixe(vP+uSol*(.9+iA.w*.5)+vec3(0.,.1,0.));`}gl_Position=uVP*vec4(vP,1.);}`;
export const SAPIN_F=(photo)=>T+(photo?'':COM)+`in vec3 vP,vN,vT;in vec2 vUV;in float vA,vS,vF,vI;flat in float vB;uniform sampler2D uBra,uBraN;${photo?'layout(location=0)out vec4 s;layout(location=1)out vec4 s1;':'out vec4 s;'}
void main(){vec3 Ng=normalize(vN),alb,N=Ng;if(vB>.5){vec3 t=texture(uBraN,vUV).rgb;if(t.b<${photo?'.45':'.40'})discard;${photo?'':'if(vF<1.&&grain(gl_FragCoord.xy)>vF)discard;'}alb=texture(uBra,vUV).rgb;alb*=alb;vec2 n=t.xy*2.-1.;vec3 Y=normalize(vT);N=normalize(Ng*.9+(cross(Y,Ng)*n.x+Y*n.y)*.9);}else{${photo?'':'if(vF<1.&&grain(gl_FragCoord.xy)>vF)discard;'}if(vB<-.5){alb=texture(uBra,vUV).rgb;alb=alb*alb*.42+vec3(.004,.010,.005);}else alb=vec3(.085,.062,.046);}
${photo?'s=vec4(sqrt(alb),1.);s1=vec4(N*.5+.5,vA);':`vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;alb*=vI;float nl=dot(N,uSol),w=max((nl+.25)/1.25,0.);vec3 c=alb*(uSolC*vS*w*mix(.5,1.,vA)+ambi(N)*vA);float t2=max(dot(V,uSol),0.);c+=alb*uSolC*vS*t2*t2*t2*.35*vA;s=vec4(sortie(brume(c,V,d)),1.);`}}`;
// sapins lointains : photos du sapin sous 8 angles, avec son relief, donc éclairées comme les vrais
export const PHOTO_V=(ombre)=>T+(ombre?'uniform vec3 uSol;':COM+OMB)+`${INST}uniform mat4 uVP;out vec2 vUV;${ombre?'':'out vec3 vP;out float vS,vF,vI;flat out vec2 vR;'}
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 v=${ombre?'uSol':'uCam-iA.xyz'};vec2 h=normalize(v.xz);float r=iB.x,a=atan(h.x,h.y)-r,f=mod(floor(a/.78539816+.5),8.),g=floor(fract(iB.x*7.13)*3.);vec3 X=vec3(h.y,0.,-h.x);
 vec3 p=iA.xyz+(X*(q.x-.5)*6.4*iB.y+vec3(0.,q.y*9.4-.3,0.))*iA.w;vUV=(vec2(f,g)+vec2(q.x,q.y)*.985+.0075)/vec2(8.,3.);${ombre?'':'vP=p;vR=vec2(cos(r),sin(r));vF=iB.w;vI=iB.z;vS=fixe(iA.xyz+uSol*(3.+iA.w*2.)+vec3(0.,q.y*7.*iA.w,0.));'}gl_Position=uVP*vec4(p,1.);}`;
export const PHOTO_F=T+COM+`in vec2 vUV;in vec3 vP;in float vS,vF,vI;flat in vec2 vR;uniform sampler2D uPh,uPhN;out vec4 s;
void main(){vec4 t=texture(uPh,vUV);vec2 g=fwidth(vUV)*vec2(2048.,1152.);if(t.a*(1.+min(max(g.x,g.y),5.)*.22)<.42)discard;if(vF<1.&&grain(gl_FragCoord.xy)<1.-vF)discard;vec4 m=texture(uPhN,vUV);vec3 n=normalize(m.xyz/max(t.a,.01)-.5),N=vec3(n.x*vR.x+n.z*vR.y,n.y,n.z*vR.x-n.x*vR.y),alb=t.rgb/max(t.a,.01);alb*=alb*vI;float ao=m.a/max(t.a,.01);
 vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;float nl=dot(N,uSol),w=max((nl+.25)/1.25,0.);vec3 c=alb*(uSolC*vS*w*mix(.5,1.,ao)+ambi(N)*ao);float t2=max(dot(V,uSol),0.);c+=alb*uSolC*vS*t2*t2*t2*.35*ao;s=vec4(sortie(brume(c,V,d)),1.);}`;
export const PHOTO_O=T+`in vec2 vUV;uniform sampler2D uPh;void main(){if(texture(uPh,vUV).a<.4)discard;}`;
// ciel et montagnes lointaines : panorama, soleil et aurore
export const CIEL_V=T+`uniform mat4 uInv;out vec3 vD;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vec4 a=uInv*vec4(p,1.,1.),b=uInv*vec4(p,-1.,1.);vD=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(p,.999999,1.);}`;
export const CIEL_F=T+COM+`in vec3 vD;uniform sampler2D uAur,uMas;uniform float uNuit,uDis;out vec4 s;
void main(){vec3 V=normalize(vD);vec2 u=uvP(V);vec3 c=pano(V);float z=max(dot(V,uSol),0.);c+=uSolC*uDis*(smoothstep(.99985,.99993,z)*9.+pow(z,1800.)*1.2+pow(z,120.)*.10);
 if(uNuit>.01){float m=texture(uMas,u).r;if(m>.02&&V.y>0.){vec2 q=V.xz/(V.y+.35);c+=texture(uAur,q*.36+.5).rgb*m*uNuit*smoothstep(.02,.28,V.y);}}s=vec4(sortie(c),1.);}`;
export const AURORE_F=T+`in vec2 vUV;uniform sampler2D uBruit;uniform float uTemps;out vec4 s;
void main(){vec2 p=(vUV-.5)/.36;vec3 a=vec3(0.);for(int i=0;i<18;i++){float f=float(i)/18.;vec2 q=p*(1.+f*.50);float n=texture(uBruit,q*.105+vec2(uTemps*.0011,uTemps*.0018)).r*.72+texture(uBruit,q*.31-uTemps*.002).g*.28,b=pow(max(1.-abs(2.*n-1.),0.),15.);b*=.55+.45*sin(q.x*8.+n*20.+uTemps*.6);a+=b*exp(-f*2.3)*mix(vec3(.07,.80,.38),vec3(.42,.14,.80),f);}s=vec4(a*.085*smoothstep(1.42,.95,length(p)),1.);}`;
// neige en l'air : bouffées éclairées et grains
export const PART_V=T+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uVP;uniform vec3 uDr,uHa,uDec;out vec2 vUV,vQ;out vec3 vP;out vec4 vK;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float c=cos(a1.x),s=sin(a1.x);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vP=a0.xyz+uDec+(uDr*r.x+uHa*r.y)*a0.w;vQ=r;float f=a1.y;vUV=(vec2(mod(f,2.),floor(f*.5))+vec2(q.x*.5+.5,.5-q.y*.5))*.5;vK=vec4(c,s,a1.z,a1.w);gl_Position=uVP*vec4(vP,1.);}`;
export const PART_F=T+COM+`in vec2 vUV,vQ;in vec3 vP;in vec4 vK;uniform sampler2D uT;uniform vec3 uDr,uHa;out vec4 s;
void main(){vec4 t=texture(uT,vUV);vec3 D=vP-uCam;float d=length(D),a=t.a*vK.z*smoothstep(.25,1.4,d);if(a<.004)discard;vec3 V=D/d;vec2 n=(t.xy-.5)*1.9;n=vec2(n.x*vK.x-n.y*vK.y,n.x*vK.y+n.y*vK.x);
 vec3 N=normalize(uDr*n.x+uHa*n.y-V*.75);float w=max((dot(N,uSol)+.45)/1.45,0.),cr=.55+.55*t.z,z=max(dot(V,uSol),0.);vec3 c=vec3(.93,.95,.98)*(uSolC*(mix(w,1.,.42)*mix(1.,cr,.55)*.95+z*z*z*(1.-a)*.8)+ambi(vec3(0.,1.,0.))*mix(1.,cr,.35));c=mix(c,vec3(.30,.30,.32)*(uSolC*w+uCiel),vK.w);s=vec4(sortie(brume(c,V,d))*a,a);}`;
export const FLOCON_V=(B)=>T+`layout(location=0)in vec4 aP;uniform mat4 uVP;uniform vec3 uCam,uDec;uniform vec3 uF;out float vA;void main(){vec3 p=mod(aP.xyz+uDec,${B}.)-${B/2}.;vA=step(aP.w,uF.x)*smoothstep(${B/2}.,12.,length(p));vec4 q=uVP*vec4(uCam+p,1.);gl_Position=vA<=0.?vec4(2.,2.,2.,1.):q;gl_PointSize=clamp(uF.y*(16.+22.*aP.w)/max(q.w,.6),1.,13.*uF.y);}`;
export const FLOCON_F=T+`in float vA;uniform vec3 uC;out vec4 s;void main(){float a=smoothstep(.5,.1,length(gl_PointCoord-.5))*vA*.85;s=vec4(uC*a,a);}`;
// après la passe : halo, rayons, flou de vitesse, netteté, étalonnage
export const PLEIN_V=T+`out vec2 vUV;void main(){vUV=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(vUV*2.-1.,0.,1.);}`;
export const SEUIL_F=T+`in vec2 vUV;uniform sampler2D uT;uniform vec2 uPx;out vec4 s;void main(){vec3 c=(textureLod(uT,vUV+uPx*vec2(1,1),0.).rgb+textureLod(uT,vUV+uPx*vec2(-1,1),0.).rgb+textureLod(uT,vUV+uPx*vec2(1,-1),0.).rgb+textureLod(uT,vUV+uPx*vec2(-1,-1),0.).rgb)*.25;s=vec4(c,1.);}`;
export const FLOU_F=(seuil)=>T+`in vec2 vUV;uniform sampler2D uT;uniform vec2 uPx;uniform float uS;out vec4 s;void main(){s=textureLod(uT,vUV,0.)*.227+(textureLod(uT,vUV+uPx*1.3846,0.)+textureLod(uT,vUV-uPx*1.3846,0.))*.316+(textureLod(uT,vUV+uPx*3.2308,0.)+textureLod(uT,vUV-uPx*3.2308,0.))*.0703;${seuil?'float l=max(s.r,max(s.g,s.b));s.rgb*=smoothstep(uS,1.,l);':''}}`;
export const RAYONS_F=T+`in vec2 vUV;uniform sampler2D uT;uniform vec3 uS;out vec4 s;void main(){vec2 d=(uS.xy-vUV)/20.,u=vUV+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);vec3 c=vec3(0);float w=1.;for(int i=0;i<20;i++){c+=textureLod(uT,u,0.).rgb*w;w*=.94;u+=d;}s=vec4(c/12.*uS.z,1.);}`;
export const FINAL_F=(o)=>T+`in vec2 vUV;uniform sampler2D uT,uB,uR;uniform vec2 uPx;uniform float uTemps,uNet,uFlou,uRouge;uniform vec3 uRay;out vec4 s;float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 v=vUV-vec2(.5,.48);float r2=dot(v,v),fl=uFlou*smoothstep(.05,.42,r2);vec3 c=textureLod(uT,vUV,0.).rgb;
 if(fl>.002){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);vec3 q=c;for(int i=1;i<${o.belle?8:5};i++)q+=textureLod(uT,vUV-v*fl*((float(i)-j)/${o.belle?8:5}.),0.).rgb;c=q/${o.belle?8:5}.;}
 else{vec3 n=textureLod(uT,vUV+vec2(0,uPx.y),0.).rgb,b=textureLod(uT,vUV-vec2(0,uPx.y),0.).rgb,e=textureLod(uT,vUV+vec2(uPx.x,0),0.).rgb,o=textureLod(uT,vUV-vec2(uPx.x,0),0.).rgb;
 ${o.fxaa?`float lc=lu(c),ln=lu(n),lb=lu(b),le=lu(e),lo=lu(o),mi=min(lc,min(min(ln,lb),min(le,lo))),ma=max(lc,max(max(ln,lb),max(le,lo)));if(ma-mi>max(.04,ma*.10)){vec2 g=vec2(lb-ln,le-lo);float r=1./(min(abs(g.x),abs(g.y))+.04);g=clamp(g*r,-5.,5.)*uPx;vec3 a=.5*(textureLod(uT,vUV-g*.1667,0.).rgb+textureLod(uT,vUV+g*.1667,0.).rgb),k=a*.5+.25*(textureLod(uT,vUV-g*.5,0.).rgb+textureLod(uT,vUV+g*.5,0.).rgb);float l=lu(k);c=(l<mi||l>ma)?a:k;}else`:''}
 {vec3 q=c*4.-n-b-e-o;c=clamp(c+q*uNet,min(c,min(min(n,b),min(e,o))),max(c,max(max(n,b),max(e,o))));}}
 c=1.-(1.-c)*(1.-textureLod(uB,vUV,0.).rgb*.30);if(uRay.x>0.)c+=textureLod(uR,vUV,0.).rgb*uRay.x*vec3(1.,.90,.74);
 float l=lu(c);c=mix(vec3(l),c,1.08);c=mix(c*vec3(.955,.99,1.035),c*vec3(1.008,1.,.988),smoothstep(.12,.80,l));c=mix(c,c*c*(3.-2.*c),.24);c*=1.-r2*.42;c=mix(c,vec3(.95,.97,1.),uRouge*smoothstep(.02,.50,r2));
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTemps)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;s=vec4(c,1.);}`;
export const COPIE_F=T+`in vec2 vUV;uniform sampler2D uT;out vec4 s;void main(){s=vec4(textureLod(uT,vec2(1.-vUV.x,vUV.y),0.).rgb,1.);}`;
