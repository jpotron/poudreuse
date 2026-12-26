// Matières de Poudreuse sur le moteur commun (dossier moteur/) : neige, chalets, sapins, personnages, ciel. Tout est en vraie lumière ; la conversion pour l'écran se fait à la fin.
// Options : BEAU (matières fines), REEL (ombres au point près sur les sapins), LISSE (bords découpés adoucis), DOUCE et CORPS_OMBRE (voir OMBRES).
import {COMMUN,OMBRES,PELLICULE,PLEIN_V} from '../moteur/nuanceurs.js';
export const E0=-24*Math.PI/180,K=.6;
const AVANCE=`vec4 avance(mat4 m,vec3 p,vec3 cam,float e){vec4 a=m*vec4(p,1.),b=m*vec4(p+normalize(cam-p)*e,1.);a.z=b.z/b.w*a.w;return a;}
`;
const COM=COMMUN+`uniform vec3 uHz,uLu;uniform vec4 uBr;uniform sampler2D uPA,uPB;uniform float uPM,uVo;
vec3 dec(vec3 q){q*=q;return min(q/(1.004-q),vec3(24.));}
vec2 uvP(vec3 V){float t=(asin(clamp(V.y,-.4,1.))-(${E0.toFixed(5)}))/${(Math.PI/2-E0).toFixed(5)};return vec2(atan(V.x,-V.z)*.15915494+.5,clamp(t*(1.+${K}*(1.-t)),.002,.998));}
vec3 teinteB(vec3 V){float a=dot(normalize(V.xz+1e-5),normalize(uSol.xz))*.5+.5;a=max(a,0.);a*=a*a;return uHz+uLu*a*sqrt(a);}
vec3 pano(vec3 V){vec2 u=uvP(V);vec3 c=dec(textureLod(uPA,u,0.).rgb);if(uPM>0.)c=mix(c,dec(textureLod(uPB,u,0.).rgb),uPM);if(uVo>0.)c=mix(c,teinteB(V)*(1.-.22*max(V.y,0.)),uVo*smoothstep(1.1,.15,V.y));return c;}
// l'air au loin : brume de l'ambiance, puis fondu dans le panorama. uBr : densité, début et fin du fondu
vec3 air(vec3 c,vec3 V,float d){float f=d*uBr.x;f=1.-exp(-f*sqrt(f));c=mix(c,teinteB(V),f);if(d>uBr.y)c=mix(c,pano(V),smoothstep(uBr.y,uBr.z,d));return c;}
vec4 sortie(vec3 c){return vec4(plie(max(c,vec3(0.))),1.);}
vec3 ambi(vec3 N){return uCielM*(.55+.45*N.y)+uSolC*.075*(1.-N.y*.5);}
`;
// ombre prise à un seul endroit (sommets des sapins, bouffées)
const OMBRE1=`float ombre1(vec3 P){vec3 s=(uOmM*vec4(P,1.)).xyz*.5+.5;vec2 b=abs(s.xy-.5);float m=max(b.x,b.y);if(m>.498||s.z>1.)return 1.;return mix(texture(uOmS,vec3(s.xy,s.z-BIAIS_FIXE)),1.,smoothstep(.43,.498,m));}
`;
// ombre des personnages seuls, sans celle du décor
const MOBILE=`float mobile(vec3 P){float r=1.;for(int i=0;i<NB_CORPS;i++){if(float(i)+.5>uOmDOn)break;vec3 q=(uOmN[i]*vec4(P,1.)).xyz*.5+.5;if(all(greaterThan(q,vec3(.002)))&&all(lessThan(q,vec3(.998)))){vec2 e=vec2(.8,.35)/float(textureSize(uOmD,0).y),k=vec2(1./float(NB_CORPS),1.);q.x=(q.x+float(i))*k.x;q.z-=BIAIS_CORPS;r=min(r,.25*(texture(uOmD,q+vec3(e*k,0.))+texture(uOmD,q+vec3(vec2(-e.y,e.x)*k,0.))+texture(uOmD,q+vec3(-e*k,0.))+texture(uOmD,q+vec3(vec2(e.y,-e.x)*k,0.))));}}return r;}
`;
// neige : relief du vent, traces de la piste damée, lumière qui diffuse dans la matière, paillettes
const NEIGE=`uniform sampler2D uNeige,uPiste;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// li : piste damée (0 à 1), plus lisse, qui luit face au soleil
vec3 eclaireNeige(vec3 alb,vec3 N,vec3 P,vec3 V,float d,float so,float ao,float li){float nl=dot(N,uSol),w=max((nl+.14)/1.14,0.);vec3 S=uSolC*so,c=alb*(S*w+ambi(N)*ao);
 c+=alb*uSolC*vec3(.008,.020,.044)*(1.-so)*ao;                          // la lumière chemine dans la neige et ressort bleutée dans les ombres
 float c1=max(dot(V,uSol),0.);c1*=c1;c+=alb*S*c1*c1*.16*(1.-max(-dot(N,V),0.));
#ifdef BEAU
 float nv=max(-dot(N,V),.02);c+=teinteB(reflect(V,N))*refletAmb(vec3(.02),.62-.14*li,nv)*.55*ao;c+=min(eclat(N,V,uSol,.52-.14*li,vec3(.025)),4.)*S*max(nl,0.);
#endif
 // paillettes : des cristaux qui s'allument selon l'angle ; leur grille grandit avec la distance
 if(d<PAILLETTES){float e=exp2(max(floor(log2(d*.25)),0.));vec2 g=P.xz*46./e,i=floor(g);float h=h2(i),t=fract(h*91.7+dot(V,vec3(5.,9.,7.))*2.2);c+=S*step(.984,h)*smoothstep(.84,1.,t)*smoothstep(.45,.10,length(fract(g)-.5))*smoothstep(PAILLETTES,PAILLETTES*.25,d)*max(nl+.2,0.)*9.;}
 return c;}
vec4 reliefNeige(vec3 P){vec4 a=texture(uNeige,P.xz*.1667),b=texture(uNeige,P.zx*.041+.31);return vec4((a.xy-.5)*.85+(b.yx-.5)*.70,a.z*.6+b.z*.4,1.);}
const vec3 BLANC=vec3(.895,.925,.965);
`;
export const TERRAIN_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in float aU;uniform mat4 uVP;uniform vec3 uDec;out vec3 vP,vN;out float vU,vA;void main(){vP=aP+uDec;vN=aN.xyz;vA=aN.w;vU=aU;gl_Position=uVP*vec4(vP,1.);}`;
export const TERRAIN_F=COM+OMBRES+NEIGE+`in vec3 vP,vN;in float vU,vA;uniform sampler2DArray uAlb,uNor;uniform sampler2D uBruit;uniform float uPi;out vec4 s;
// uPi : 1 half-pipe, la neige suit la longueur d'arc et les murs raides ne montrent jamais la roche ; 2 piste de course, pas de roche sur la piste ni ses bords
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN),Q=vP;bool mur=uPi>.5&&uPi<1.5&&abs(vU)<19.,damee=mur||uPi>1.5&&abs(vU)<25.;if(mur)Q.x=vU;vec4 r=reliefNeige(Q);vec2 n=r.xy;
#ifdef BEAU
 vec2 mi=vec2(0.);if(d<22.){vec4 q=texture(uNeige,Q.xz*.93);float k=smoothstep(22.,4.,d);mi=(q.xy-.5)*1.35*k;r.z=mix(r.z,q.z,.40*k);if(d<9.){q=texture(uNeige,Q.zx*2.9+.37);k=smoothstep(9.,2.,d);mi+=(q.yx-.5)*1.75*k;r.z=mix(r.z,q.z,.35*k);}n+=mi;}
#endif
 float dam=smoothstep(14.8,11.5,abs(vU+(r.z-.5)*3.));
 if(dam>0.){vec4 p=texture(uPiste,vec2(vU/32.+.5,vP.z/64.));n=mix(n,(p.xy-.5)*1.45+n*.42,dam);r.z=mix(r.z,p.z,dam*.6);}
 vec3 N=mur?normalize(Ng+normalize(vec3(Ng.y,-Ng.x,0.))*n.x+vec3(0.,0.,n.y)):normalize(Ng+vec3(n.x,0.,n.y)),alb=BLANC*mix(.90,1.03,r.z);float so=ombreL(vP,Ng,gl_FragCoord.xy,1.);
 float ro=0.;vec3 c;float px=length(fwidth(vP));if(!damee&&Ng.y<.88){float lo=log2(px*105.);vec2 u=(abs(Ng.x)>abs(Ng.z)?vP.zy:vP.xy)*.13;vec3 g=textureLod(uNor,vec3(u*.115+.2,2.),lo-3.1).xyz-.5,m=textureLod(uNor,vec3(u,2.),lo).xyz-.5,q=textureLod(uNor,vec3(u.yx*.37,2.),lo-1.4).xyz-.5;vec3 e=abs(Ng.x)>abs(Ng.z)?vec3(0.,1.,1.):vec3(1.,1.,0.);
  vec3 Nm=normalize(Ng+e*(g.xyx*3.2+q.xyx*1.5)),Nr=normalize(Nm+e*m.xyx*1.1);float m1=textureLod(uBruit,vP.xz*.0061+vP.y*.004,0.).r;ro=smoothstep(.70,.60,Nm.y*.55+Ng.y*.45+m.y*.34+(m1-.5)*.42+(r.z-.5)*.10);
  if(ro>.01){vec3 t=textureLod(uAlb,vec3(u,2.),lo).rgb,t2=textureLod(uAlb,vec3(u.yx*.17+.3,2.),lo-2.5).rgb;t*=(.45+4.2*dot(t2,vec3(.33)))*vec3(.72,.75,.86);N=normalize(mix(N,Nr,ro));alb=mix(alb,t,ro);}else N=normalize(mix(N,Nm,.35));}
 c=eclaireNeige(alb,N,vP,V,ro>.5?999.:d,so,vA*mix(.80+.26*r.z,.34+1.06*r.z,smoothstep(14.,2.,d)),dam);s=sortie(air(c,V,d));}`;
// sillon laissé par la planche : bords relevés, fond lisse, éclairé comme la neige
export const TRACE_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;layout(location=2)in vec3 aN;uniform mat4 uVP;uniform vec3 uDec;out vec3 vP,uN;out vec4 vC;void main(){vP=aP+uDec;vC=aC;uN=aN;gl_Position=uVP*vec4(vP,1.);gl_Position.z-=.0052*gl_Position.w/(1.+gl_Position.w*.15);}`;
export const TRACE_F=COM+OMBRES+NEIGE+`in vec3 vP,uN;in vec4 vC;out vec4 s;
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;float v=vC.x,a=abs(v);vec4 r=reliefNeige(vP*3.);float e=(r.z-.5)*.16;a+=e*a;
 float p=smoothstep(.52,.60,a)*smoothstep(.76,.66,a)*1.15-smoothstep(.72,.80,a)*smoothstep(1.,.86,a)*.8;vec3 N=normalize(uN-vec3(vC.y,0.,vC.z)*sign(v)*p+vec3(r.x,0.,r.y)*.35);
 float fond=smoothstep(.70,.55,a),so=ombreL(vP,uN,gl_FragCoord.xy,1.);vec3 c=eclaireNeige(BLANC*mix(1.,.93,fond),N,vP,V,999.,so*mix(1.,.80,fond*step(.02,uSolC.r)),mix(1.,.78,fond),fond);
 s=vec4(plie(air(c,V,d)),vC.w*smoothstep(1.,.84,a));}`;
// chalets, barres, tremplins, rochers, planche : une seule matière à tout faire
export const DECOR_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aUV;layout(location=3)in vec4 aC;layout(location=4)in vec4 aM;${AVANCE}uniform vec3 uCam;uniform float uProp;uniform mat4 uVP,uM;out vec3 vP,vN;out vec2 vUV;out vec4 vC;out vec3 vM;flat out int vL;
void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN.xyz;vUV=aUV;vC=vec4(aC.rgb*aC.rgb*2.,aC.a);vL=int(aM.x*255.+.5);vM=aM.yzw;gl_Position=uProp>.5?avance(uVP,p.xyz,uCam,.12):uVP*p;}`;
export const DECOR_F=COM+OMBRES+NEIGE+`in vec3 vP,vN;in vec2 vUV;in vec4 vC;in vec3 vM;flat in int vL;uniform sampler2DArray uAlb,uNor;uniform sampler2D uTex;uniform float uFen,uProp,uGivre;out vec4 s;
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN);if(vL==4&&dot(Ng,V)>0.)Ng=-Ng;vec3 N=Ng,alb=vC.rgb,em=vec3(0.);float ro=vM.x,ao=vC.a,so=ombreL(vP+Ng*.03,Ng,gl_FragCoord.xy,1.)*smoothstep(0.,.08,dot(Ng,uSol)+(vL==5?.12:0.));
 if(vL==5){vec4 r=reliefNeige(vP);N=normalize(Ng+vec3(r.x,0.,r.y)*.65);s=sortie(air(eclaireNeige(BLANC*min(alb,vec3(1.1)),N,vP,V,d,so,ao,.3),V,d));return;}
 if(vL<4){float e=vL==0?.42:vL==1?.36:vL==2?.40:.55;vec2 u=vUV*e;vec3 t=texture(uAlb,vec3(u,float(vL))).rgb,m=texture(uNor,vec3(u,float(vL))).xyz;alb*=t;ro*=m.z;
  vec3 px=dFdx(vP),py=dFdy(vP);vec2 ux=dFdx(vUV),uy=dFdy(vUV);vec3 T1=px*uy.y-py*ux.y,B1=py*ux.x-px*uy.x;float l=inversesqrt(max(max(dot(T1,T1),dot(B1,B1)),1e-12));N=normalize(Ng+(T1*(m.x-.5)+B1*(.5-m.y))*l*1.6*sign(ux.x*uy.y-ux.y*uy.x+1e-20));}
 if(vL==7){alb=texture(uTex,vUV).rgb;alb*=alb;}
 if(uProp>.5&&uGivre>.01&&(vL==7||vL==4)){vec2 u=vL==7?vUV*vec2(3.,8.):vUV*1.7+vP.xy*0.;vec4 r=texture(uNeige,u*.21),q=texture(uNeige,u*.73+.4);float k=smoothstep(.0,.12,r.z*.62+q.z*.38+N.y*.05-(vL==7?.80:.74)+uGivre*.42*(vL==7?.55+.45*smoothstep(.10,.30,abs(vUV.y-.5)):1.));alb=mix(alb,BLANC*(.86+.2*q.z),k);ro=mix(ro,.9,k);N=normalize(Ng+(vec3(q.x,q.z,q.y)-.5)*k*1.1);}
 if(vM.y>.01){vec4 r=texture(uNeige,vP.xz*.21+vP.y*.05);float k=smoothstep(.50,.72,N.y*.6+Ng.y*.4+(r.z-.5)*.7)*vM.y;alb=mix(alb,BLANC,k);ro=mix(ro,.9,k);N=normalize(mix(N,Ng+vec3(r.x-.5,0.,r.y-.5)*.6,k));}
 float nl=max(dot(N,uSol),0.),nv=max(-dot(N,V),0.);bool me=vL==8;vec3 R=reflect(V,N);
 vec3 c=alb*(me?.25:1.)*(uSolC*nl*so+ambi(N)*ao);
 if(vL==6||vL==7||me){vec3 e=R.y>-.35?pano(R):uCielM*.9+uSolC*.35*so;float f=me?.75:vL==6?.34:.04+.96*pow(1.-nv,5.)*(vL==7?.6:1.);c+=e*(me?alb:vec3(1.))*f*mix(.4,1.,ao);c+=uSolC*nl*so*min(eclat(N,V,uSol,max(ro,.10),me?alb*.8:vec3(.05)),vec3(30.));}
 else c+=ambi(R)*refletAmb(vec3(.04),max(ro,.3),max(nv,.02))*ao+uSolC*nl*so*min(eclat(N,V,uSol,max(ro,.28),vec3(.04)),vec3(6.));
 if(vM.z>.3){vec2 q=fract(vP.xy*.9+vP.z*.7);em=vec3(1.,.50,.16)*uFen*2.2*(.55+.6*smoothstep(1.,.0,length(q-.5)))*(1.-.35*pow(1.-nv,3.));c=c*mix(1.,.55,min(uFen,1.))+em;}
 s=sortie(air(c,V,d));}`;
export const PROF_V=`layout(location=0)in vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1.);}`;
export const RIEN_F=`void main(){}`;
// personnage : 13 os, plis et coutures dans les textures, couleurs de la tenue choisies par le jeu
const OS=(n)=>`uniform vec4 uOs[${n*3}];void os(vec4 J,vec4 W,vec3 p,vec3 n,out vec3 q,out vec3 m,vec3 t,out vec3 u){vec4 a=vec4(0),b=a,c=a;for(int i=0;i<4;i++){int j=int(J[i]+.5)*3;float w=W[i];a+=uOs[j]*w;b+=uOs[j+1]*w;c+=uOs[j+2]*w;}vec4 h=vec4(p,1.);q=vec3(dot(a,h),dot(b,h),dot(c,h));m=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));u=vec3(dot(a.xyz,t),dot(b.xyz,t),dot(c.xyz,t));}`;
export const CORPS_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;${AVANCE}uniform vec3 uCam;uniform mat4 uVP;${OS(25)}out vec3 vP,vN,vR;out vec4 vT;out vec2 vUV;flat out int vK;
void main(){vec3 q,m,t;os(aJ,aW,aP,aN.xyz,q,m,aT.xyz,t);vP=q;vN=m;vT=vec4(t,aT.w);vUV=aUV;vR=aP;vK=int(floor(aN.w*127.+.5));gl_Position=avance(uVP,q,uCam,.12);}`;
export const CORPS_F=COM+OMBRES+OMBRE1+MOBILE+`in vec3 vP,vN,vR;in vec4 vT;in vec2 vUV;flat in int vK;uniform sampler2D uRN,uRM;uniform vec3 uCol[11];uniform float uGivre,uMate,uMob;out vec4 s;
float h1(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float br(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,Ng=normalize(vN),T1=normalize(vT.xyz-Ng*dot(Ng,vT.xyz)),B1=cross(Ng,T1)*sign(vT.w);vec4 a=texture(uRN,vUV),m=texture(uRM,vUV);vec2 n=a.xy*2.-1.;
 vec3 N=normalize(T1*n.x+B1*n.y+Ng*sqrt(max(.06,1.-dot(n,n))));float ao=a.z;vec3 alb=mix(mix(uCol[vK],uCol[1],m.r*(uMate>.5&&vK>2?.0:1.)),uCol[3],m.g)*(m.b*2.);
 bool verre=vK==7;if(verre){N=Ng;ao=1.;}float ro=verre?.07:vK==4?mix(.32,.50,uMate):vK==6?.55:vK==10?.62:.72;
 // neige restée collée : paquets sur les bottes et le bas du pantalon, grains partout ailleurs
 if(!verre&&uGivre>.01){float bas=vK==6?1.:vK==2?.10+.95*smoothstep(.46,.15,vR.y):vK==5?.52:vK==10?.40:vK==9?0.:.22,g=br(vR*34.)*.62+br(vR*88.+7.)*.38+(N.y-.2)*.10,q=smoothstep(1.02-bas*uGivre*.72,1.10-bas*uGivre*.72,g);float am=smoothstep(.40,.75,br(vR*13.+3.))*uGivre;for(int k=0;k<3;k++){vec3 e=(vR+float(k)*.37)*(k==0?120.:k==1?215.:360.),i=floor(e),o=vec3(h1(i+1.),h1(i+2.),h1(i+5.));float r=h1(i+3.);q=max(q,step(1.-(.02+.11*am)*(bas+.35),r)*smoothstep(.34*o.x+.08,.20*o.x,length(fract(e)-.32-.36*o)));}alb=mix(alb,vec3(.90,.93,.97),q);ro=mix(ro,.9,q);ao=mix(ao,1.,q*.6);N=normalize(mix(N,Ng+(vec3(br(vR*120.),br(vR*120.+31.),br(vR*120.+67.))-.5)*.9,q*.8));}
 float nl=dot(N,uSol),nv=max(-dot(N,V),0.),om=ombre1(vP+uSol*.6),so=min(om,uMob>.5?mobile(vP+Ng*.014):1.)*smoothstep(-.02,.12,dot(Ng,uSol));
 vec3 am=(ambi(N)+(uSolC*.52*mix(.25,1.,om)+uCielM*.55)*(.55-.45*N.y)*.60)*ao,c=alb*(uSolC*so*(max(nl,0.)*.82+max((nl+.35)/1.35,0.)*.18)*mix(.55,1.,ao)+am);vec3 R=reflect(V,N);
 if(verre||vK==4){vec3 e=R.y>-.4?pano(R):uCielM*.8+uSolC*.4;float f=verre?mix(.34,.80,uMate)+mix(.60,.20,uMate)*pow(1.-nv,4.):(.04+.9*pow(1.-nv,5.))*(1.-.72*uMate);c=c*(verre?.35:1.)+e*(verre?mix(vec3(1.),uCol[8]*1.25+.03,.90*nv+.08):vec3(1.))*f*ao;c+=uSolC*so*max(nl,0.)*min(eclat(N,V,uSol,ro,vec3(verre?.09:.05)),vec3(40.));}
 else{float f=pow(1.-nv,3.);c+=(alb*.7+.05)*(uCielM*1.1+uSolC*(.35+.65*so)*.55*max(dot(V,uSol),0.))*f*ao*.9;c+=uSolC*so*max(nl,0.)*min(eclat(N,V,uSol,ro,vec3(.04)),vec3(4.))*(vK==2||vK==0?1.:.6)+ambi(R)*refletAmb(vec3(.035),ro,max(nv,.02))*ao*.6;}
 s=sortie(air(c,V,d));}`;
export const CORPS_P=`layout(location=0)in vec3 aP;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;uniform mat4 uVP;${OS(25)}void main(){vec3 q,m,t;os(aJ,aW,aP,aP,q,m,aP,t);gl_Position=uVP*vec4(q,1.);}`;
// loup : le pelage est fait de fines couches superposées
export const LOUP_V=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;${AVANCE}uniform vec3 uCam;uniform mat4 uVP;uniform float uNC;${OS(19)}out vec3 vP,vN,vR,vC;out float vH,vL;
void main(){float h=float(gl_InstanceID)/max(uNC-1.,1.);vec3 n=normalize(aN.xyz),p=aP+(n+vec3(0.,-.30,-.95)*h*.85)*h*aC.w*.07,q,m,t;os(aJ,aW,p,n,q,m,n,t);vP=q;vN=m;vR=aP;vC=aC.rgb*aC.rgb;vH=h;vL=aC.w*.07;gl_Position=avance(uVP,q,uCam,.12);}`;
export const LOUP_F=COM+OMBRES+OMBRE1+MOBILE+`in vec3 vP,vN,vR,vC;in float vH,vL;uniform sampler2D uBruit;out vec4 s;float h3(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){if(vH>0.){if(vL<.002)discard;if(h3(floor(vR*215.))<vH*.93+.06)discard;}vec3 D=vP-uCam;float d=length(D);vec3 V=D/d,N=normalize(vN);vec4 b=texture(uBruit,vR.zy*1.9+vR.x);
 vec3 alb=vC*(.42+.85*vH)*(.70+.6*b.r)*(.85+.3*h3(floor(vR*90.)));float so=min(ombre1(vP+uSol*.5),mobile(vP+N*.03)),nl=dot(N,uSol),w=max((nl+.3)/1.3,0.),nv=max(-dot(N,V),0.);
 vec3 c=alb*(uSolC*so*w+ambi(N)*(.45+.55*vH));c+=vC*uSolC*so*pow(1.-nv,3.)*max(dot(V,uSol),0.)*vH*1.6;s=sortie(air(c,V,d));}`;
export const LOUP_P=`layout(location=0)in vec3 aP;layout(location=4)in vec4 aJ;layout(location=5)in vec4 aW;uniform mat4 uVP;${OS(19)}void main(){vec3 q,m,t;os(aJ,aW,aP,aP,q,m,aP,t);gl_Position=uVP*vec4(q,1.);}`;
// sapins proches : vraies branches chargées de neige
const INST=`layout(location=5)in vec4 iA;layout(location=6)in vec4 iB;`;
// genre : 0 dans le jeu, 1 pour la photo, 2 pour l'ombre
export const SAPIN_V=(genre)=>(genre?'':COM+OMBRES+OMBRE1)+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aT;layout(location=3)in vec2 aUV;${genre===1?'':INST}uniform mat4 uVP;${genre===2?'uniform float uTemps;uniform vec4 uBr;':''}out vec3 vP,vN,vT;out vec2 vUV;out float vA,vS,vF,vI;flat out float vB;
void main(){vN=aN.xyz;vT=aT.xyz;vA=aN.w;vUV=aUV;vB=aT.w;vF=1.;vS=1.;vI=1.;${genre===1?'vP=aP;':`float c=cos(iB.x),k=sin(iB.x);vec3 p=aP;float a=sin(uTemps*1.7+iB.x*9.+p.y*.7)*.012*p.y*.25*(1.+uBr.x*60.);p.x+=a*length(p.xz);p*=vec3(iB.y,1.,iB.y);p=vec3(p.x*c+p.z*k,p.y,p.z*c-p.x*k)*iA.w;vP=p+iA.xyz;vN=vec3(vN.x*c+vN.z*k,vN.y,vN.z*c-vN.x*k);vT=vec3(vT.x*c+vT.z*k,vT.y,vT.z*c-vT.x*k);vF=iB.w;vI=iB.z;${genre?'':`
#ifndef REEL
 vS=ombre1(vP+uSol*(.9+iA.w*.5)+vec3(0.,.1,0.));
#endif
`}`}gl_Position=uVP*vec4(vP,1.);}`;
export const SAPIN_F=(photo)=>(photo?'':COM+OMBRES)+`in vec3 vP,vN,vT;in vec2 vUV;in float vA,vS,vF,vI;flat in float vB;uniform sampler2D uBra,uBraN;${photo?'layout(location=0)out vec4 s;layout(location=1)out vec4 s1;':'out vec4 s;'}
void main(){vec3 Ng=normalize(vN),alb,N=Ng;float co=1.;${photo?'':'if(vF<1.&&grain(gl_FragCoord.xy)>vF)discard;'}if(vB>.5){vec3 t=texture(uBraN,vUV).rgb;
#ifdef LISSE
 co=clamp((t.b-.42)/max(fwidth(t.b),.06)+.5,0.,1.);if(co<.04)discard;
#else
 if(t.b<${photo?'.45':'.40'})discard;
#endif
 alb=texture(uBra,vUV).rgb;alb*=alb;vec2 n=t.xy*2.-1.;vec3 Y=normalize(vT);N=normalize(Ng*.9+(cross(Y,Ng)*n.x+Y*n.y)*.9);}else if(vB<-.5){alb=texture(uBra,vUV).rgb;alb=alb*alb*.42+vec3(.004,.010,.005);}else alb=vec3(.085,.062,.046);
${photo?'s=vec4(sqrt(alb),1.);s1=vec4(N*.5+.5,vA);':`vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;alb*=vI;float so=vS;
#ifdef REEL
 so=ombreL(vP+uSol*.10,N,gl_FragCoord.xy,1.);                              // chaque branche porte son ombre sur celles du dessous
#endif
 float nl=dot(N,uSol),w=max((nl+.25)/1.25,0.);vec3 c=alb*(uSolC*so*w*mix(.6,1.,vA)+ambi(N)*vA);float t2=max(dot(V,uSol),0.);c+=alb*uSolC*so*t2*t2*t2*.5*vA;
#ifdef BEAU
 c+=uSolC*so*max(nl,0.)*min(eclat(N,V,uSol,.45,vec3(.03)),vec3(4.))*.6*vA;
#endif
 s=vec4(sortie(air(c,V,d)).rgb,co);`}}`;
export const SAPIN_O=`in vec2 vUV;in float vF;flat in float vB;uniform sampler2D uBraN;void main(){if(vB>.5&&texture(uBraN,vUV).b<.40)discard;}`;
// sapins lointains : photos du sapin sous 8 angles, avec son relief, donc éclairées comme les vrais
export const PHOTO_V=(ombre)=>(ombre?'uniform vec3 uSol;':COM+OMBRES+OMBRE1)+`${INST}uniform mat4 uVP;out vec2 vUV;${ombre?'':'out vec3 vP;out float vS,vF,vI;flat out vec2 vR;'}
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 v=${ombre?'uSol':'uCam-iA.xyz'};vec2 h=normalize(v.xz);float r=iB.x,a=atan(h.x,h.y)-r,f=mod(floor(a/.78539816+.5),8.),g=floor(fract(iB.x*7.13)*3.);vec3 X=vec3(h.y,0.,-h.x);
 vec3 p=iA.xyz+(X*(q.x-.5)*6.4*iB.y+vec3(0.,q.y*9.4-.3,0.))*iA.w;vUV=(vec2(f,g)+vec2(q.x,q.y)*.985+.0075)/vec2(8.,3.);${ombre?'':'vP=p;vR=vec2(cos(r),sin(r));vF=iB.w;vI=iB.z;vS=ombre1(iA.xyz+uSol*(3.+iA.w*2.)+vec3(0.,q.y*7.*iA.w,0.));'}gl_Position=uVP*vec4(p,1.);}`;
export const PHOTO_F=COM+`in vec2 vUV;in vec3 vP;in float vS,vF,vI;flat in vec2 vR;uniform sampler2D uPh,uPhN;out vec4 s;
void main(){vec4 t=texture(uPh,vUV);vec2 g=fwidth(vUV)*vec2(2048.,1152.);float co=1.,al=t.a*(1.+min(max(g.x,g.y),5.)*.22);
#ifdef LISSE
 co=clamp((al-.42)/max(fwidth(al),.06)+.5,0.,1.);if(co<.04)discard;
#else
 if(al<.42)discard;
#endif
 if(vF<1.&&grain(gl_FragCoord.xy)<1.-vF)discard;vec4 m=texture(uPhN,vUV);vec3 n=normalize(m.xyz/max(t.a,.01)-.5),N=vec3(n.x*vR.x+n.z*vR.y,n.y,n.z*vR.x-n.x*vR.y),alb=t.rgb/max(t.a,.01);alb*=alb*vI;float ao=m.a/max(t.a,.01);
 vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;float nl=dot(N,uSol),w=max((nl+.25)/1.25,0.);vec3 c=alb*(uSolC*vS*w*mix(.5,1.,ao)+ambi(N)*ao);float t2=max(dot(V,uSol),0.);c+=alb*uSolC*vS*t2*t2*t2*.5*ao;s=vec4(sortie(air(c,V,d)).rgb,co);}`;
export const PHOTO_O=`in vec2 vUV;uniform sampler2D uPh;void main(){if(texture(uPh,vUV).a<.4)discard;}`;
// ciel et montagnes lointaines : panorama, soleil et aurore
export const CIEL_V=`uniform mat4 uInv;out vec3 vD;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vec4 a=uInv*vec4(p,1.,1.),b=uInv*vec4(p,-1.,1.);vD=a.xyz/a.w-b.xyz/b.w;gl_Position=vec4(p,.999999,1.);}`;
export const CIEL_F=COM+`in vec3 vD;uniform sampler2D uAur,uMas;uniform float uNuit,uDis;out vec4 s;
void main(){vec3 V=normalize(vD);vec2 u=uvP(V);vec3 c=pano(V);float z=max(dot(V,uSol),0.);c+=uSolC*uDis*(smoothstep(.99985,.99995,z)*40.+pow(z,1800.)*2.+pow(z,120.)*.12);
 if(uNuit>.01){float m=texture(uMas,u).r;if(m>.02&&V.y>0.){vec2 q=V.xz/(V.y+.35);c+=texture(uAur,q*.36+.5).rgb*m*uNuit*1.25*smoothstep(.02,.28,V.y);}}s=sortie(c);}`;
export const AURORE_F=`in vec2 vUV;uniform sampler2D uBruit;uniform float uTemps;out vec4 s;
void main(){vec2 p=(vUV-.5)/.36;vec3 a=vec3(0.);for(int i=0;i<18;i++){float f=float(i)/18.;vec2 q=p*(1.+f*.50);float n=texture(uBruit,q*.105+vec2(uTemps*.0011,uTemps*.0018)).r*.72+texture(uBruit,q*.31-uTemps*.002).g*.28,b=pow(max(1.-abs(2.*n-1.),0.),15.);b*=.55+.45*sin(q.x*8.+n*20.+uTemps*.6);a+=b*exp(-f*2.3)*mix(vec3(.07,.80,.38),vec3(.42,.14,.80),f);}s=vec4(a*.085*smoothstep(1.42,.95,length(p)),1.);}`;
// neige en l'air : bouffées éclairées et grains
export const PART_V=COM+OMBRES+OMBRE1+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uVP;uniform vec3 uDr,uHa,uDec;uniform float uRec;out vec2 vUV,vQ;out vec3 vP;out vec4 vK;flat out vec2 vG;flat out float vO;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float c=cos(a1.x),s=sin(a1.x);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vP=a0.xyz+uDec+(uDr*r.x+uHa*r.y)*a0.w;vQ=r;float f=floor(a1.y);vG=vec2(step(3.5,f),fract(a1.y));f=mod(f,4.);vUV=(vec2(mod(f,2.),floor(f*.5))+vec2(q.x*.5+.5,.5-q.y*.5))*.5;vK=vec4(c,s,a1.z,a1.w);vec3 C=a0.xyz+uDec;vO=max(ombre1(C+uSol*.4),smoothstep(6.,24.,C.y-uCam.y));gl_Position=uVP*vec4(vP,1.);
 // uRec : à l'accueil, la poudre passe derrière la planche au lieu de la couper net
 if(uRec>0.){float k=uRec*smoothstep(2.6,1.3,length(a0.xyz));vec4 b=uVP*vec4(vP+normalize(vP-uCam)*k,1.);gl_Position.z=b.z/b.w*gl_Position.w;}}`;
export const PART_F=COM+`in vec2 vUV,vQ;in vec3 vP;in vec4 vK;flat in vec2 vG;flat in float vO;uniform sampler2D uT,uG;uniform vec3 uDr,uHa;uniform vec2 uPres;out vec4 s;
void main(){vec4 t=texture(uT,vUV);if(vG.x>.5){t=texture(uG,vUV);t.xy=mix(vec2(.5),t.xy,smoothstep(0.,.3,t.a));t.z=mix(.6,t.z,t.a);t.a=smoothstep(vG.y*.62,vG.y*.62+.42,t.a);}vec3 D=vP-uCam;float d=length(D),a=t.a*vK.z*smoothstep(uPres.x,uPres.y,d);if(a<.004)discard;vec3 V=D/d;vec2 n=(t.xy-.5)*1.9;n=vec2(n.x*vK.x-n.y*vK.y,n.x*vK.y+n.y*vK.x);
 vec3 N=normalize(uDr*n.x+uHa*n.y-V*.75);float w=max((dot(N,uSol)+.45)/1.45,0.),cr=.55+.55*t.z,z=max(dot(V,uSol),0.);vec3 S=uSolC*vO,c=vec3(.93,.95,.98)*(S*(mix(w,1.,.42)*mix(1.,cr,.55)*.95+z*z*z*(1.-a)*1.3)+ambi(vec3(0.,1.,0.))*mix(1.,cr,.35));if(vG.x>.5){float o=mix(.16,1.,smoothstep(.0,.85,w))*mix(.55,1.20,t.z)*mix(1.,.40,smoothstep(-.15,.75,dot(V,uSol))*t.a);c=vec3(.93,.95,.98)*(S*(o*.80+z*z*z*(1.-a)*1.0)+ambi(vec3(0.,1.,0.))*mix(.70,1.05,t.z));}c=mix(c,vec3(.30,.30,.32)*(S*w+uCielM),vK.w);s=vec4(plie(air(c,V,d))*a,a);}`;
// ombre de la gerbe sur la neige : chaque bouffée est projetée au sol dans la direction du soleil, sauf tout près de la planche, qui s'enfonce sous ce plan. uN, uSolP : plan de la neige sous le rider
export const VOILE_V=COM+OMBRES+OMBRE1+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uVP;uniform vec3 uDec,uN;out vec2 vUV;flat out vec2 vG;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 C=a0.xyz,X=normalize(cross(vec3(0.,0.,1.),uN)),Z=cross(uN,X);float h=dot(C,uN),t=max(dot(uSol,uN),.22);C+=-uSol*(h/t)+uN*.03;vec3 L=uSol-uN*dot(uSol,uN);float l=length(L);L=l>.01?L/l:X;vec3 P=C+uDec+(L*q.x/max(t,.45)+cross(uN,L)*q.y)*a0.w*1.1;
 float f=floor(a1.y);vG=vec2(fract(a1.y),a1.z*(1.-a1.w)*step(3.5,f)*smoothstep(3.2,.6,h)*smoothstep(-.4,0.,h)*smoothstep(.95,1.75,length(C)-a0.w*.6)*ombre1(P+uN*.3));f=mod(f,4.);vUV=(vec2(mod(f,2.),floor(f*.5))+q*.5+.5)*.5;gl_Position=uVP*vec4(P,1.);gl_Position.z-=.0040*gl_Position.w/(1.+gl_Position.w*.15);if(vG.y<.01)gl_Position=vec4(2.,2.,2.,1.);}`;
export const VOILE_F=COM+`in vec2 vUV;flat in vec2 vG;uniform sampler2D uG;uniform vec3 uN;out vec4 s;void main(){float a=smoothstep(vG.x*.6,vG.x*.6+.55,textureLod(uG,vUV,3.5).a)*vG.y*.42;if(a<.004)discard;s=vec4(plie(vec3(.90,.925,.965)*(ambi(uN)+uSolC*vec3(.05,.065,.09)))*a,a);}`;
// mottes et grains de neige qui volent : petits cailloux de neige éclairés, étirés par la vitesse. uPose : temps de pose (s), taille d'un point (par mètre)
export const MOTTE_V=COM+OMBRES+OMBRE1+`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uVP;uniform vec3 uDr,uHa,uDec;uniform vec2 uPose;out vec2 vQ;out vec3 vP;flat out vec4 vS;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 c=a0.xyz+uDec,v=a1.xyz*uPose.x;vec2 p=vec2(dot(v,uDr),dot(v,uHa));float L=min(length(p),a0.w*7.+.01),mi=length(c-uCam)*uPose.y*.75,t=max(a0.w,mi);vec2 d=L>1e-4?p/L:vec2(cos(a1.w*50.),sin(a1.w*50.));float h=t*1.3+L*.5;vec2 r=d*q.x*h+vec2(-d.y,d.x)*q.y*t*1.3;
 vP=c+uDr*r.x+uHa*r.y;vQ=vec2(q.x*h,q.y*t*1.3)/t;vS=vec4(L*.5/t,a1.w,min(1.,a0.w/mi*a0.w/mi+.15)/(1.+L*.35/t),ombre1(c+uSol*.3));gl_Position=uVP*vec4(vP,1.);}`;
export const MOTTE_F=COM+`in vec2 vQ;in vec3 vP;flat in vec4 vS;uniform vec3 uDr,uHa;out vec4 s;
void main(){vec2 e=vec2(sign(vQ.x)*max(abs(vQ.x)-vS.x,0.),vQ.y);float an=atan(e.y,e.x),k=1./(1.+vS.x*1.5),r=length(e)*(1.+k*(.17*sin(an*2.+vS.y*37.)+.10*sin(an*3.+vS.y*91.)+.05*sin(an*7.+vS.y*53.))),a=smoothstep(1.,mix(.30,.78,k),r)*vS.z;if(a<.01)discard;vec3 D=vP-uCam;float d=length(D);vec3 V=D/d;a*=smoothstep(.30,1.1,d);
 vec2 n=e*.62+.30*k*vec2(sin(e.y*7.+vS.y*20.),sin(e.x*8.+vS.y*31.));vec3 N=normalize(uDr*n.x+uHa*n.y-V*sqrt(max(.05,1.-r*r)));float w=clamp(.66+.40*dot(n,vec2(dot(uSol,uDr),dot(uSol,uHa))),.2,1.1),z=max(dot(V,uSol),0.);vec3 c=vec3(.93,.95,.98)*(uSolC*vS.w*(w+z*z*z*.20)+ambi(vec3(0.,1.,0.)));s=vec4(plie(air(c,V,d))*a,a);}`;
export const FLOCON_V=(B)=>`layout(location=0)in vec4 aP;uniform mat4 uVP;uniform vec3 uCam,uDec;uniform vec3 uF;out float vA;void main(){vec3 p=mod(aP.xyz+uDec,${B}.)-${B/2}.;vA=step(aP.w,uF.x)*smoothstep(${B/2}.,12.,length(p));vec4 q=uVP*vec4(uCam+p,1.);gl_Position=vA<=0.?vec4(2.,2.,2.,1.):q;gl_PointSize=clamp(uF.y*(16.+22.*aP.w)/max(q.w,.6),1.,13.*uF.y);}`;
export const FLOCON_F=COM+`in float vA;out vec4 s;void main(){float a=smoothstep(.5,.1,length(gl_PointCoord-.5))*vA*.85;s=vec4(plie(uCielM*.9+uSolC*.55)*a,a);}`;
// flou de l'arrière-plan, comme un appareil photo réglé sur le rider. uFl : distance nette, demi-zone nette, force, rayon (part de la hauteur)
const FLOU=`uniform sampler2D uProf;uniform vec4 uFl,uPj;float loin(vec2 u){return -uPj.x/(textureLod(uProf,u,0.).r*2.-1.+uPj.y);}float cercle(float z){return clamp(max(z-uFl.x-uFl.y,(uFl.x-uFl.y-z)*.25)/z*uFl.z,0.,1.);}
`;
export const FLOU1_F=FLOU+`in vec2 vUV;uniform sampler2D uT;uniform float uRap;out vec4 s;void main(){vec3 c=vec3(0.);float w=0.,m=0.;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
 for(int i=0;i<34;i++){float r=sqrt((float(i)+.5)/34.);vec2 u=vUV+vec2(cos(a),sin(a)*uRap)*r*uFl.w;a+=2.3999632;float k=cercle(loin(u)),p=smoothstep(r-.12,r+.12,k)*k+1e-4;c+=textureLod(uT,u,0.).rgb*p;w+=p;}s=vec4(c/w,1.);}`;
export const FLOU2_F=FLOU+`in vec2 vUV;uniform sampler2D uT;uniform vec2 uPx;out vec4 s;void main(){float k=0.;for(int i=0;i<4;i++)k+=smoothstep(.02,.22,cercle(loin(vUV+(vec2(i&1,i>>1)-.5)*uPx*.55)));k*=.25;if(k<.01)discard;vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=textureLod(uT,vUV+(vec2(i&1,i>>1)-.5)*uPx,0.).rgb;s=vec4(c*.25,k);}`;
// rétroviseur : petite image déjà dessinée, retournée et convertie pour l'écran comme la grande
export {PLEIN_V};
export const COPIE_F=PELLICULE+`in vec2 vUV;uniform sampler2D uT,uO;uniform float uPli;out vec4 s;void main(){vec3 c=textureLod(uT,vec2(1.-vUV.x,vUV.y),0.).rgb;c=c/max(1.-uPli*max(c.r,max(c.g,c.b)),.016);s=vec4(ecran(c*texelFetch(uO,ivec2(0),0).r*uTon.x),1.);}`;
