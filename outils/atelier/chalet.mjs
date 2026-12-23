// Chalet détaillé avec ombres douces précalculées. usage : node chalet.mjs  ->  assets/chalet.bin
// Repère : s = vers l'aval, w = largeur, y = hauteur ; x = w, z = -s (identique à js/monde.js)
import * as T from '../../lib/three/build/three.module.js';import fs from 'fs';import {createRequire} from 'module';const {fbm,alea,clamp,smooth}=createRequire(import.meta.url)('./commun.js');
const Lr=11,EG=2.6,FA=2.5,toit=s=>EG+FA*(1-Math.abs(2*s/Lr-1)),r=alea(5),P=[],LOIN=process.argv[2]==='loin',t0=Date.now();
const BOIS=0,PIERRE=1,ROCHE=2,ECORCE=3,LISSE=4,NEIGE=5,VERRE=6;
const V=(x,y,z)=>new T.Vector3(x,y,z);
// ajoute un volume : couche, teinte, rugosité, neige posée dessus, lumière
function aj(g,c,t=[1,1,1],o={}){if(g.index)g=g.toNonIndexed();P.push({g,c,t,ro:o.r??.8,n:o.n??0,e:o.e??0,uv:o.uv||null,k:o.k??1});}
function boite(w,y,s,a,b,c,co,t,o={}){const n=q=>Math.max(1,Math.min(o.d||24,q<1.3?1:Math.round(q/1.5))),g=new T.BoxGeometry(a,b,c,n(a),n(b),n(c));if(o.rz)g.rotateZ(o.rz);if(o.rx)g.rotateX(o.rx);g.translate(w,y,-s);aj(g,co,t,o);}
const sombre=[.50,.40,.33],miel=[1.02,.92,.80],chaud=[.80,.68,.57];
// rondins des murs (façades amont et aval, puis côtés)
const rond=.155;function rondin(x0,x1,y,fixe,sensS,k){if(LOIN)return;const L=x1-x0,g=new T.CylinderGeometry(rond*k,rond*k,L,8,Math.round(L/2),false),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i)*L,u.getX(i)*.9+y);
  if(sensS){g.rotateX(Math.PI/2);g.translate(fixe,y,-(x0+x1)/2);}else{g.rotateZ(Math.PI/2);g.translate((x0+x1)/2,y,-fixe);}const v=.82+r()*.3;aj(g,BOIS,[miel[0]*v,miel[1]*v,miel[2]*v],{r:.78,uv:1});}
let h=-1.28;for(let i=0;h<EG-.12;i++,h+=.272){const k=1+(r()-.5)*.08;rondin(-5.95-r()*.08,5.95+r()*.08,h,1.0,0,k);rondin(-5.95-r()*.08,5.95+r()*.08,h,Lr-1.0,0,k);rondin(.62,Lr-.62,h+.136,-5.6,1,k);rondin(.62,Lr-.62,h+.136,5.6,1,k);}
if(LOIN){for(const s of[.95,Lr-.95])boite(0,.62,s,11.5,3.9,.2,BOIS,[.9,.8,.7],{d:2});for(const w of[-5.65,5.65])boite(w,.62,Lr/2,.2,3.9,9.2,BOIS,[.9,.8,.7],{d:2});}
// pignons en planches verticales
for(const w of[-5.6,5.6])for(let s=.95;s<Lr-.9;s+=LOIN?1.14:.235){const hh=toit(s+(LOIN?.57:.117))-.62-EG+.12;if(LOIN&&hh>.05)boite(w,EG-.1+hh/2,s+.57,.12,hh,1.14,BOIS,chaud,{d:1});else if(hh>.05){const v=.72+r()*.32;boite(w,EG-.1+hh/2,s+.117,.10+r()*.02,hh,.225,BOIS,[chaud[0]*v,chaud[1]*v,chaud[2]*v],{vert:1});}}
for(const w of[-5.72,5.72]){boite(w,EG-.02,Lr/2,.2,.24,9.4,BOIS,sombre);boite(w,EG+1.0,Lr/2,.16,1.9,.2,BOIS,sombre);}
// soubassement de pierre
boite(0,-5.2,Lr/2,11.5,7.6,9.3,PIERRE,[1,1,1],{r:.9,d:15});
// charpente : pannes, chevrons, sous-face, planches de rive
{const pente=Math.atan2(FA,Lr/2),lg=Math.hypot(FA,Lr/2)+.18;for(const cote of[0,1]){const sm=cote?Lr*.75:Lr*.25,ym=toit(sm);
  boite(0,ym-.52,sm,13.1,.09,lg,BOIS,[.62,.52,.44],{rx:cote?-pente:pente});if(!LOIN)for(let w=-6.35;w<6.4;w+=.98)boite(w,ym-.66,sm,.15,.20,lg-.05,BOIS,sombre,{rx:cote?-pente:pente});
  for(const w of[-6.56,6.56])boite(w,ym-.50,sm,.07,.30,lg+.1,BOIS,[.55,.42,.32],{rx:cote?-pente:pente});}
for(const s of[1.0,Lr/2,Lr-1.0])for(const w of[-6.05,6.05])boite(w,toit(s)-.86,s,1.0,.22,.22,BOIS,sombre);}
// manteau de neige du toit : épais, arrondi, avec des coulées
{const ns=LOIN?8:26,nw=LOIN?8:20,g=new T.BufferGeometry(),po=[],ix=[],s0=-.16,s1=Lr+.16,w0=6.68,bord=.42;const ligne=(e,i,j)=>i*(nw+1)+j;
  const hautN=(s,w)=>{const e=Math.min(s-s0,s1-s,w0-Math.abs(w)),q=clamp(e/bord),f=Math.sqrt(Math.max(0,1-(1-q)*(1-q)));const cr=smooth(.9,0,Math.abs(s-Lr/2))*.10;return toit(clamp(s,0,Lr))-cr-.40*(1-f)+(fbm(s*.9+3,w*.7+9,3,4)-.5)*.10*f;};
  for(let i=0;i<=ns;i++)for(let j=0;j<=nw;j++){const a=i/ns*2-1,b=j/nw*2-1,s=Lr/2+Math.sign(a)*Math.pow(Math.abs(a),.86)*(s1-s0)/2,w=Math.sign(b)*Math.pow(Math.abs(b),.80)*w0;po.push(w,hautN(s,w),-s);if(i<ns&&j<nw){const p=ligne(0,i,j);ix.push(p,p+1,p+nw+1,p+1,p+nw+2,p+nw+1);}}
  // tranche : du bord arrondi vers le dessous
  const tour=[];for(let j=0;j<=nw;j++)tour.push(ligne(0,0,j));for(let i=1;i<=ns;i++)tour.push(ligne(0,i,nw));for(let j=nw-1;j>=0;j--)tour.push(ligne(0,ns,j));for(let i=ns-1;i>0;i--)tour.push(ligne(0,i,0));let base=tour;
  for(const[dy,re]of[[-.10,.0],[-.17-.0,.05],[-.20,.16]]){const n=[];for(const p of base){const x=po[p*3],y=po[p*3+1],z=po[p*3+2],l=Math.hypot(x,z+Lr/2),on=(fbm(x*1.3+7,z*1.3,2,9)-.5)*.14;n.push(po.length/3);po.push(x-x/l*re,y+dy-Math.max(0,on)*(re?0:1),z-(z+Lr/2)/l*re);}for(let k=0;k<base.length;k++){const a=base[k],b=base[(k+1)%base.length],c=n[k],d=n[(k+1)%n.length];ix.push(a,c,b,b,c,d);}base=n;}
  g.setAttribute('position',new T.Float32BufferAttribute(po,3));g.setIndex(ix);g.computeVertexNormals();const nn=g.attributes.normal;if(nn.getY(ligne(0,ns/2|0,nw/2|0))<0){for(let k=0;k<ix.length;k+=3){const q=ix[k];ix[k]=ix[k+1];ix[k+1]=q;}g.setIndex(ix);g.computeVertexNormals();}
  P.push({g:g.toNonIndexed(),c:NEIGE,t:[1,1,1],ro:.8,n:1,e:0,k:1});
  // stalactites de glace
  if(!LOIN)for(const s of[-.10,Lr+.10])for(let w=-6.4;w<6.4;w+=.10+r()*.30){if(fbm(w*.8,s+3,2,31)<.42)continue;const l=.10+Math.pow(r(),2.2)*.62,q=new T.ConeGeometry(.012+l*.045,l,5,1,true);q.rotateX(Math.PI);q.translate(w,EG-.62-l/2+.06,-s+(r()-.5)*.08);aj(q,VERRE,[.80,.90,1],{r:.08,e:0});}}
// fenêtres avec croisillons, volets et tablette enneigée
const vol=[[.36,.050,.035],[.075,.20,.13]][0];
function fen(face,w,y,s,a,b,volets=true){const cote=face==='s'?1:0,sg=cote?(s>Lr/2?1:-1):Math.sign(w);const q=(du,dy,dp,l,hh,e,co,t,o={})=>cote?boite(w+du,y+dy,s+sg*dp,l,hh,e,co,t,o):boite(w+sg*dp,y+dy,s+du,e,hh,l,co,t,o);
  q(0,0,.02,a,b,.04,VERRE,[.10,.075,.05],{r:.06,e:1});if(LOIN){q(0,0,.0,a+.26,b+.26,.05,BOIS,miel);if(volets)for(const x of[-1,1])q(x*(a/2+.15+a*.23),0,.09,a*.46,b+.14,.045,LISSE,vol,{r:.55});return;}for(const x of[-1,1])q(x*(a/2+.06),0,.07,.13,b+.24,.16,BOIS,miel);for(const x of[-1,1])q(0,x*(b/2+.06),.07,a+.1,.13,.16,BOIS,miel);
  q(0,0,.05,.055,b,.05,BOIS,[.95,.88,.80]);q(0,b*.12,.05,a,.05,.05,BOIS,[.95,.88,.80]);q(0,-b/2-.15,.15,a+.42,.07,.30,BOIS,sombre);q(0,-b/2-.075,.16,a+.36,.085,.24,NEIGE,[1,1,1],{n:1});
  if(volets)for(const x of[-1,1]){const l=a*.46;q(x*(a/2+.15+l/2),0,.09,l,b+.14,.045,LISSE,vol,{r:.55});for(const yy of[-.34,.34])q(x*(a/2+.15+l/2),yy*b,.125,l,.09,.035,LISSE,vol.map(v=>v*.8),{r:.55});q(x*(a/2+.15+l/2),0,.123,.07,b*.62,.03,LISSE,vol.map(v=>v*.8),{r:.55,rz:cote?x*.0:0});}}
for(const w of[-3.6,0,3.6])fen('s',w,1.05,.86,1.05,1.0);for(const sg of[-1,1]){for(const s of[3.1,Lr-3.1])fen('w',sg*5.74,.35,s,1.05,1.2);fen('w',sg*5.68,EG+.72,Lr/2-1.05,.72,.8,false);fen('w',sg*5.68,EG+.72,Lr/2+1.05,.72,.8,false);}
for(const w of[-4.05,4.05])fen('s',w,.62,Lr-.86,1.15,1.35);for(const w of[-1.15,1.15])fen('s',w,.42,Lr-.86,1.25,1.75,false);for(const w of[-3.9,3.9])fen('s',w,-3.1,Lr-.86,1.1,1.0);
// porte du bas
boite(0,-3.35,Lr-.80,2.3,2.5,.16,BOIS,[.62,.42,.27]);if(!LOIN)for(let i=-3;i<4;i++)boite(i*.36,-3.35,Lr-.71,.30,2.3,.05,BOIS,[.72,.50,.33]);boite(0,-2.03,Lr-.70,2.7,.26,.3,BOIS,sombre);
// balcon
boite(0,-1.36,Lr-.02,11.9,.14,2.0,BOIS,chaud);if(!LOIN)for(let w=-5.6;w<5.8;w+=1.6){boite(w,-1.55,Lr-.02,.2,.24,2.0,BOIS,sombre);boite(w,-2.05,Lr-.35,.16,1.35,.16,BOIS,sombre,{rx:-.72});}
boite(0,-.28,Lr+.92,11.9,.10,.16,BOIS,chaud);boite(0,-1.10,Lr+.92,11.9,.09,.10,BOIS,chaud);if(LOIN)boite(0,-.72,Lr+.92,11.7,.8,.04,BOIS,miel,{d:1});else for(let w=-5.85;w<=5.9;w+=.26){const v=.75+r()*.35;boite(w,-.72,Lr+.92,0.205,.80,.035,BOIS,[miel[0]*v,miel[1]*v,miel[2]*v]);}for(const w of[-5.95,-2,2,5.95])boite(w,-.72,Lr+.92,.15,1.15,.15,BOIS,sombre);
for(const w of[-5.92,5.92]){boite(w,-.28,Lr+.02,.12,.10,1.8,BOIS,chaud);if(!LOIN)for(let s=Lr-.8;s<Lr+.9;s+=.26)boite(w,-.74,s,.035,.78,.15,BOIS,miel);}
if(!LOIN){const g=new T.CapsuleGeometry(.10,11.7,2,7,8);g.rotateZ(Math.PI/2);g.scale(1,.8,1);g.translate(0,-.19,-(Lr+.92));aj(g,NEIGE,[1,1,1],{n:1});const b=new T.CapsuleGeometry(.34,11.0,2,8,8);b.rotateZ(Math.PI/2);b.scale(1,.42,1);b.translate(0,-1.27,-(Lr+.45));aj(b,NEIGE,[1,1,1],{n:1});}
// cheminée
boite(3.6,4.85,7.6,.95,3.1,.95,PIERRE,[.95,.93,.9],{r:.9});boite(3.6,6.36,7.6,1.2,.16,1.2,PIERRE,[.8,.8,.8]);if(!LOIN)for(const a of[-.42,.42])for(const b of[-.42,.42])boite(3.6+a,6.6,7.6+b,.13,.36,.13,PIERRE,[.7,.7,.7]);boite(3.6,6.82,7.6,1.25,.09,1.25,PIERRE,[.75,.75,.75]);{const g=new T.SphereGeometry(.80,LOIN?8:16,LOIN?3:6,0,6.2832,0,1.5708);g.scale(1,.42,1);g.translate(3.6,6.84,-7.6);aj(g,NEIGE,[1,1,1],{n:1});}
// tas de bois sous l'avancée du toit, contre le mur
if(LOIN)boite(-6.05,-.5,5.7,.55,1.4,2.9,ECORCE,[1.8,1.5,1.2],{d:1});else for(let j=0;j<7;j++)for(let i=0;i<13;i++){const q=.105+r()*.03,L=.5+r()*.06,g=new T.CylinderGeometry(q,q*.95,L,6),u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,u.getX(k)*.7,u.getY(k)*.5);g.rotateZ(Math.PI/2);g.rotateX(r()*6);g.translate(-6.02,-1.12+j*.20,-(4.2+i*.235+(j%2)*.11));aj(g,ECORCE,[1.5,1.25,1.0],{uv:1,r:.95});const c=new T.CircleGeometry(q*.93,6);c.rotateY(-Math.PI/2);c.translate(-6.02-L/2-.004,-1.12+j*.20,-(4.2+i*.235+(j%2)*.11));const v=.8+r()*.4;aj(c,BOIS,[1.5*v,1.2*v,.85*v],{});}
{const g=new T.CapsuleGeometry(.30,2.9,3,8,10);g.rotateX(Math.PI/2);g.scale(1,.5,1);g.translate(-6.02,.34,-5.7);aj(g,NEIGE,[1,1,1],{n:1});}
// --- assemblage
let nt=0;for(const p of P)nt+=p.g.attributes.position.count;const po=new Float32Array(nt*3),no=new Float32Array(nt*3),uv=new Float32Array(nt*2),info=[];let o=0;
for(const p of P){const a=p.g.attributes,n=a.position.count;for(let i=0;i<n;i++){const x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i),X=a.normal.getX(i),Y=a.normal.getY(i),Z=a.normal.getZ(i);po.set([x,y,z],o*3);no.set([X,Y,Z],o*3);
    if(p.uv)uv.set([a.uv.getX(i),a.uv.getY(i)],o*2);else{const ax=Math.abs(X),ay=Math.abs(Y),az=Math.abs(Z);uv.set(ay>ax&&ay>az?[x,z]:ax>az?(p.g.parameters&&0?[y,z]:[z,y]):[x,y],o*2);}info.push(p);o++;}}
// --- ombres douces : rayons dans une hiérarchie de boîtes
const T3=nt/3,ce=new Float32Array(T3*3);for(let i=0;i<T3;i++)for(let k=0;k<3;k++)ce[i*3+k]=(po[i*9+k]+po[i*9+3+k]+po[i*9+6+k])/3;const id=Int32Array.from({length:T3},(_,i)=>i);
const noeud=(a,b)=>{const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=a;i<b;i++)for(let v=0;v<3;v++)for(let k=0;k<3;k++){const q=po[id[i]*9+v*3+k];mn[k]=Math.min(mn[k],q);mx[k]=Math.max(mx[k],q);}const n={mn,mx,a,b};if(b-a>6){const e=mx.map((m,k)=>m-mn[k]),k=e.indexOf(Math.max(...e)),s=id.subarray(a,b);const l=Array.from(s).sort((p,q)=>ce[p*3+k]-ce[q*3+k]);s.set(l);const m=(a+b)>>1;n.g=noeud(a,m);n.d=noeud(m,b);}return n;};const R0=noeud(0,T3);
const st=[];function touche(ox,oy,oz,dx,dy,dz,max){st.length=0;st.push(R0);const ix=1/dx,iy=1/dy,iz=1/dz;while(st.length){const n=st.pop();let a=(n.mn[0]-ox)*ix,b=(n.mx[0]-ox)*ix,t0=Math.min(a,b),t1=Math.max(a,b);a=(n.mn[1]-oy)*iy;b=(n.mx[1]-oy)*iy;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));a=(n.mn[2]-oz)*iz;b=(n.mx[2]-oz)*iz;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));if(t1<Math.max(0,t0)||t0>max)continue;if(n.g){st.push(n.g,n.d);continue;}
  for(let i=n.a;i<n.b;i++){const q=id[i]*9,x=po[q],y=po[q+1],z=po[q+2],e1x=po[q+3]-x,e1y=po[q+4]-y,e1z=po[q+5]-z,e2x=po[q+6]-x,e2y=po[q+7]-y,e2z=po[q+8]-z,px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,d=e1x*px+e1y*py+e1z*pz;if(Math.abs(d)<1e-9)continue;const f=1/d,tx=ox-x,ty=oy-y,tz=oz-z,u=(tx*px+ty*py+tz*pz)*f;if(u<0||u>1)continue;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)*f;if(v<0||u+v>1)continue;const t=(e2x*qx+e2y*qy+e2z*qz)*f;if(t>.01&&t<max)return t;}}return 0;}
const D=[];for(let i=0;i<40;i++){const y=1-(i+.5)/40*2,a=i*2.39996,q=Math.sqrt(1-y*y);D.push([Math.cos(a)*q,y,Math.sin(a)*q]);}
const memo=new Map(),ao=new Float32Array(nt);for(let i=0;i<nt;i++){const p=i*3,k=[po[p],po[p+1],po[p+2],no[p]*2,no[p+1]*2,no[p+2]*2].map(v=>Math.round(v*50)).join();let a=memo.get(k);if(a===undefined){let s=0,w=0;const ox=po[p]+no[p]*.03,oy=po[p+1]+no[p+1]*.03,oz=po[p+2]+no[p+2]*.03;for(const d of D){const c=d[0]*no[p]+d[1]*no[p+1]+d[2]*no[p+2];if(c<.05)continue;w+=c;const t=touche(ox,oy,oz,d[0],d[1],d[2],3.2);s+=c*(t?smooth(.2,3.2,t)*.8:1);}a=w?s/w:1;memo.set(k,a);}ao[i]=a;}
// faces jamais visibles de l'extérieur : retirées
const vis=new Uint8Array(T3);for(let i=0;i<T3;i++){const p=i*9,nx=no[p]+no[p+3]+no[p+6],ny=no[p+1]+no[p+4]+no[p+7],nz=no[p+2]+no[p+5]+no[p+8],l=1/Math.hypot(nx,ny,nz);let ok=0;for(const[a,b]of[[1/3,1/3],[.8,.1],[.1,.8],[.1,.1]]){const c=1-a-b,q=k=>po[p+k]*a+po[p+3+k]*b+po[p+6+k]*c;for(const d of D){if(d[0]*nx+d[1]*ny+d[2]*nz<=.02||d[1]<-.75)continue;if(!touche(q(0)+nx*l*.01,q(1)+ny*l*.01,q(2)+nz*l*.01,d[0],d[1],d[2],1e4)){ok=1;break;}}if(ok)break;}vis[i]=ok;}
// --- écriture : sommets de 32 octets, soudés
const S=[],I=[],vu=new Map();for(let i=0;i<nt;i++){if(!vis[i/3|0])continue;const p=info[i],b=Buffer.alloc(32);b.writeFloatLE(po[i*3],0);b.writeFloatLE(po[i*3+1],4);b.writeFloatLE(po[i*3+2],8);for(let k=0;k<3;k++)b.writeInt8(Math.round(clamp(no[i*3+k],-1,1)*127),12+k);b.writeFloatLE(uv[i*2],16);b.writeFloatLE(uv[i*2+1],20);for(let k=0;k<3;k++)b[24+k]=clamp(Math.sqrt(p.t[k]/2))*255;b[27]=clamp(ao[i])*255;b[28]=p.c;b[29]=p.ro*255;b[30]=p.n*255;b[31]=p.e*255;const k=b.toString('latin1');let q=vu.get(k);if(q===undefined){q=S.length;S.push(b);vu.set(k,q);}I.push(q);}
const en=Buffer.alloc(8);en.writeUInt32LE(S.length,0);en.writeUInt32LE(I.length,4);fs.writeFileSync(`../../assets/chalet${LOIN?'-loin':''}.bin`,Buffer.concat([en,...S,Buffer.from(new Uint16Array(I).buffer)]));
console.log('chalet',S.length,'sommets',I.length/3,'triangles',(S.length*32+I.length*2)>>10,'Ko',((Date.now()-t0)/1000).toFixed(1)+' s');
