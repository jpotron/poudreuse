// La montagne : relief sans fin par tronçons de 120 m, sapins, rochers, chalets, tremplins et barres de slide. Une carte (cartes.js) peut la remplacer.
// Repère : x = largeur, d = distance descendue (z = -d), y = altitude. Cap θ : avant = (sin θ, -cos θ).
import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp,lerp,smooth,V,hash,bruit,fbm,alea,NIV,LEGER} from './outils.js';
import {OCT} from './moteur.js';

export const L=120,PISTE=38;
let graine=1,ph=[0,0,0,0],plans=[];export const graine0=()=>graine;export let carte=null;// null : montagne sans fin

// ---------- relief ----------
const axe0=d=>{const r=smooth(0,350,d);return r*(70*Math.sin(d*.0019+ph[0])+34*Math.sin(d*.0047+ph[1]));};
export const axe=d=>carte?carte.axe(d):axe0(d);
export const capAxe=d=>Math.atan((axe(d+2)-axe(d-2))/4);
const descente=d=>.345*d+9*Math.sin(d*.012+ph[2])+1.7*Math.sin(d*.031+ph[3]);
function chutes(x,d){const k=Math.floor(d/L);if(k<0)return 0;const p=plan(k);return p.cum+(p.chute?p.chute*smooth(0,1,(d-p.pos-4*Math.sin(x*.06+k))/7):0);}
export function hauteur(x,d){if(carte)return carte.hauteur(x,d);
  const u=x-axe(d),a=Math.abs(u);let y=-descente(d)-chutes(x,d);
  if(a<PISTE)y+=2.2*(a/PISTE)**2;else{const t=a-PISTE,q=Math.min(t,85);y+=2.2+.116*t+q*q*.0052+(t>85?(t-85)*.88:0);
    if(t>8)y+=(fbm(x*.013+9,d*.013,4)-.5)*Math.min(t-8,130)*.8;}
  y+=(bruit(x*.045,d*.045)-.5)*1.5+(bruit(x*.13+5,d*.11)-.5)*.32;
  return y;
}

// ---------- programme de la descente ----------
const TYPES=[['bosses',3],['rails',3],['toit',2.6],['survol',2.8],['barre',1.6],['slalom',1.5],['troncs',1.6],['hameau',2]];
const FIXE={type:'carte',cum:0,chute:0,pos:0};
export function plan(k){if(carte)return FIXE;while(plans.length<=k){const i=plans.length,r=alea(graine*7919+i*104729),av=plans[i-1],cum=av?av.cum+av.chute:0;
    let type=['rien','bosses','rails','toit','survol'][i];
    if(!type){let n=0;do{let t=r()*TYPES.reduce((s,q)=>s+q[1],0);for(const q of TYPES){t-=q[1];if(t<=0){type=q[0];break;}}type=type||'bosses';}while(type===av.type&&n++<8);}
    plans.push({i,type,cum,chute:type==='barre'?6+r()*5:0,pos:i*L+62});}
  return plans[k];}

// ---------- matières du décor : couche (voir shaders.js), teinte, rugosité, neige posée, lumière ----------
const M=(c,t,r=.8,n=0,e=0)=>({c,t,r,n,e}),coul=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b];};
const matNeige=M(5,[1,1,1]),matBois=M(0,[1.5,1.2,.85]),matSombre=M(0,[.5,.4,.33]),matEcorce=M(3,[1.5,1.25,1.05],.95,.8),matMetal=M(8,[.80,.84,.88],.2),matRouge=M(4,coul(0xe2402a),.45),matJaune=M(4,coul(0xf6b81f),.45),matBleu=M(4,coul(0x1f6fd6),.4);
// tampon où l'on fond toutes les petites pièces d'un tronçon : un seul dessin par tronçon
const T={b:new ArrayBuffer(OCT*60000),n:0,i:new Uint32Array(200000),ni:0};T.f=new Float32Array(T.b);T.o=new Int8Array(T.b);T.u=new Uint8Array(T.b);
const nm=new THREE.Matrix3(),pt=V(),no=V();
export function fondre(g,m,mt,ao=1){const p=g.attributes.position,q=g.attributes.normal,uv=g.attributes.uv,cl=g.attributes.color,n0=T.n;nm.getNormalMatrix(m);for(let i=0;i<p.count;i++){const o=T.n*8,b=T.n*OCT;pt.fromBufferAttribute(p,i).applyMatrix4(m);no.fromBufferAttribute(q,i).applyMatrix3(nm).normalize();T.f[o]=pt.x;T.f[o+1]=pt.y;T.f[o+2]=pt.z;T.o[b+12]=no.x*127;T.o[b+13]=no.y*127;T.o[b+14]=no.z*127;T.f[o+4]=uv?uv.getX(i)*(mt.k||1):0;T.f[o+5]=uv?uv.getY(i)*(mt.l||1):0;
    for(let k=0;k<3;k++)T.u[b+24+k]=Math.sqrt(clamp(mt.t[k]*(cl?cl.array[i*3+k]:1)/2,0,1))*255;T.u[b+27]=ao*255;T.u[b+28]=mt.c;T.u[b+29]=mt.r*255;T.u[b+30]=mt.n*255;T.u[b+31]=mt.e*255;T.n++;}
  if(g.index)for(let i=0;i<g.index.count;i++)T.i[T.ni++]=n0+g.index.array[i];else for(let i=0;i<p.count;i++)T.i[T.ni++]=n0+i;}
export function versModele(mo){if(!T.ni)return null;const m=mo.modele(new Uint8Array(T.b,0,T.n*OCT),T.n<65536?Uint16Array.from(T.i.subarray(0,T.ni)):T.i.slice(0,T.ni));T.n=T.ni=0;return m;}

// ---------- sapins enneigés : branches pliées en toit, texture de vraies branches ----------
function sapinGeo(sd,etages,parEtage){const r=alea(sd),P=[],N=[],TA=[],U=[],I=[];const som=(p,n,ao,t,f,u,v)=>{P.push(p.x,p.y,p.z);N.push(n.x*127,n.y*127,n.z*127,clamp(ao,.12,1)*127);TA.push(t.x*127,t.y*127,t.z*127,f*127);U.push(u,v);return P.length/3-1;};
  for(let e=0;e<etages;e++){const t=e/(etages-1),y=.85+6.55*(t*.42+(1-Math.pow(1-t,1.5))*.58),R=(Math.pow(1-t,.86)*2.25+.34)*(e<1?.86:1),n=Math.max(4,Math.round(parEtage*(1-t*.42)));
    for(let i=0;i<n;i++){const a=(i+r()*.6+e*.41)/n*6.2832,l=R*(.80+r()*.34),la=Math.min(l*.60,.95)+.10,ch=.42+(1-t)*.26+r()*.20,mo=lerp(.16,.70,t*t)+(r()-.5)*.16,D=V(Math.sin(a),0,Math.cos(a)),X=V(-Math.cos(a),0,Math.sin(a)),b=r()<.5?0:.5,NL=3;// X = dir × haut : sens de la texture
      const g=[];for(let k=0;k<=NL;k++){const s=k/NL,av=l*(s*.97+.02),h=mo*l*s*.55-ch*l*s*s*1.15+(s>.99?.05*l:0);const ligne=[];for(const x of[-1,0,1]){const w=la*.5*x*(1-.0*s),pt=V(0,y+h-Math.abs(x)*la*(.24+.16*s),0).addScaledVector(D,av).addScaledVector(X,w);const nn=V(0,1,0).addScaledVector(D,.42+.35*s).addScaledVector(X,x*.38).normalize(),ao=lerp(.30,1,Math.pow(s,.8))*lerp(.72,1,t);ligne.push(som(pt,nn,ao,D,1,b+(x*.46+.5)*.5,s));}g.push(ligne);}
      for(let k=0;k<NL;k++)for(let x=0;x<2;x++){const p=g[k][x],q=g[k][x+1],u=g[k+1][x],w=g[k+1][x+1];I.push(p,q,u,q,w,u);}
      const f=[];for(let k=0;k<=NL;k++){const s=k/NL,p=g[k][1]*3,b0=V(P[p],P[p+1],P[p+2]),nn=V(0,.55,0).addScaledVector(D,.75).normalize(),h=la*.62*(.35+.65*Math.sin(Math.min(1,s*1.25+.12)*2.6)),ao=lerp(.24,.78,s);f.push([som(b0,nn,ao*1.1,D,1,b+.25,s),som(b0.clone().add(V(0,-h,0)),nn,ao*.75,D,1,b+(i&1?.02:.48),s)]);}for(let k=0;k<NL;k++)I.push(f[k][0],f[k][1],f[k+1][0],f[k][1],f[k+1][1],f[k+1][0]);}}
  // flèche
  for(let i=0;i<4;i++){const a=i*Math.PI/4+.3,X=V(Math.cos(a),0,-Math.sin(a)),n=V(Math.sin(a)*.6,.8,Math.cos(a)*.6),D=V(0,1,0),b=i&1?.5:0,q=[];for(const[x,h]of[[-1,0],[1,0],[-1,1],[1,1]])q.push(som(V(0,6.95+h*1.25,0).addScaledVector(X,x*(h?.05:.17)),n,.95,D,1,b+(x*.46+.5)*.5,.42+h*.58));I.push(q[0],q[1],q[2],q[1],q[3],q[2]);}
  // cœur sombre : on ne voit jamais à travers
  {const n=8,b=[];for(let i=0;i<=n;i++){const a=i/n*6.2832,D=V(Math.sin(a),.25,Math.cos(a));b.push([[.62,.75],[.36,3.1],[.11,5.4],[.03,7.4]].map(([r,y],k)=>som(V(D.x*r,y,D.z*r),D,.42+y*.06,D,-1,i&1?.05:.45,k&1?.92:.08)));}for(let i=0;i<n;i++)for(let k=0;k<3;k++)I.push(b[i][k],b[i+1][k],b[i][k+1],b[i+1][k],b[i+1][k+1],b[i][k+1]);}
  {const n=7,b=[];for(let i=0;i<=n;i++){const a=i/n*6.2832,D=V(Math.sin(a),0,Math.cos(a));b.push([som(V(D.x*.21,-.8,D.z*.21),D,.75,D,0,0,0),som(V(D.x*.10,3.2,D.z*.10),D,.25,D,0,0,0)]);}for(let i=0;i<n;i++)I.push(b[i][0],b[i+1][0],b[i][1],b[i+1][0],b[i+1][1],b[i][1]);}
  return{pos:new Float32Array(P),nor:new Int8Array(N),tan:new Int8Array(TA),uv:new Float32Array(U),idx:new Uint16Array(I)};}
const rocheGeo=()=>{const g=mergeVertices((()=>{const q=new THREE.IcosahedronGeometry(1,NIV<1?3:5);q.deleteAttribute('normal');q.deleteAttribute('uv');return q;})(),1e-4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(2*fbm(x*1.3+9,z*1.3+y*1.7,3)-1),k=.70+.62*fbm(x*1.5+3,z*1.5+y*2.1,3)-.22*a,m=Math.max(Math.abs(x+.2*y),Math.abs(y),Math.abs(z-.15*x));const c=k*lerp(1,.86/m,.45);p.setXYZ(i,x*c,y*c*.82,z*c);}
  g.computeVertexNormals();const n=g.attributes.normal,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const X=Math.abs(n.getX(i)),Z=Math.abs(n.getZ(i));uv[i*2]=(X>Z?p.getZ(i):p.getX(i))*1.4;uv[i*2+1]=(p.getY(i)+.3*(X>Z?p.getX(i):p.getZ(i)))*1.4;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;};
let mo=null,indT=null;
export function preparer(moteur){mo=moteur;mo.sapins([1,2,3].map(s=>sapinGeo(s*31,LEGER?13:15,LEGER?7:9)));fondre(rocheGeo(),new THREE.Matrix4(),M(2,[1.95,1.95,2.0],.9,1));mo.roche=versModele(mo);
  const f=NR=>{const a=[],nc=TU0.length;for(const pa of[1,2]){if(pa===2)a.deb=a.length;const w=nc*pa;for(let j=0;j<NR;j+=pa)for(let i=0;i<nc-1;i++){const o=j*nc+i;a.push(o,o+1,o+w,o+1,o+w+1,o+w);}}const q=mo.indices(Uint16Array.from(a));q.n=a.deb;q.loin=[a.length-a.deb,a.deb*2];return q;};indT={48:f(48),96:f(96)};}

const CH={Lr:11,La:13,egout:2.6,faite:2.5};
const profilToit=s=>CH.egout+CH.faite*(1-Math.abs(2*s/CH.Lr-1));

// ---------- éléments posés sur la piste ----------
export const locale=(o,x,d)=>{const a=x-o.x0,b=d-o.d0;o.s=a*o.sa+b*o.ca;o.w=a*o.ca-b*o.sa;return o;};
export const monde2=(o,s,w)=>({x:o.x0+s*o.sa+w*o.ca,d:o.d0+s*o.ca-w*o.sa});
const base=(type,x0,d0,al)=>({type,x0,d0,al,ca:Math.cos(al),sa:Math.sin(al),s:0,w:0});
const TEINTE=[.30,.62,1.05];
// surface de neige sculptée : grille (s,w) avec flancs qui rejoignent le sol
function surface(c,o,s0,s1,lg,ns,lisere){const nw=LEGER?6:10,cols=[-lg-.8,-lg-.02,-lg];for(let i=1;i<nw;i++)cols.push(-lg+2*lg*i/nw);cols.push(lg,lg+.02,lg+.8);
  const rows=[];for(let i=0;i<=ns;i++)rows.push(s0+(s1-s0)*i/ns);if(lisere)rows.push(s1,s1+.35);
  const pos=[],col=[],idx=[];
  rows.forEach((s,j)=>cols.forEach((w,i)=>{const q=monde2(o,s,w),bord=i===0||i===cols.length-1,fin=j>ns+1;let y=bord||fin?hauteur(q.x,q.d)-.35:o.libre(s,w,q.x,q.d);if(!bord&&!fin)y=Math.max(y,hauteur(q.x,q.d)-.02)+.005;
    pos.push(q.x,y-c.yr,-(q.d-c.D));const b=lisere&&s>s1-.55&&!fin&&!bord&&s<=s1;col.push(...(b?TEINTE:[1,1,1]));
    if(i<cols.length-1&&j<rows.length-1){const p=j*cols.length+i;idx.push(p,p+1,p+cols.length,p+1,p+cols.length+1,p+cols.length);}}));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();fondre(g,I4,matNeige);}
const I4=new THREE.Matrix4(),mt=new THREE.Matrix4(),qt=new THREE.Quaternion(),E1=V(1,1,1);
// place une géométrie dans le tronçon : position dans le monde (x, y, d), rotation
const poser=(c,g,m,x,y,d,q)=>fondre(g,mt.compose(V(x,y-c.yr,-(d-c.D)),q||qt.identity(),E1),m);
const mâtGeo=new THREE.CylinderGeometry(.04,.05,2.6,6).translate(0,1.3,0),fanionGeo=(()=>{const g=new THREE.PlaneGeometry(.5,1.7,3,3);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getX(i)+.25)*7)*.06);g.translate(.29,1.65,0);g.computeVertexNormals();return g;})();
function fanion(c,x,d,m){const y=hauteur(x,d)-.1,q=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-.2);poser(c,mâtGeo,matSombre,x,y,d,q);poser(c,fanionGeo,m,x,y,d,q);}

function tremplin(c,x0,d0,al,Lo,La,Ha,mat=matRouge){const o=base('tremplin',x0,d0,al);Object.assign(o,{Lo,La,Ha});
  o.libre=(s,w,x,d)=>hauteur(x,d)+Ha*(Math.max(s,0)/Lo)**2;
  o.dessus=(x,d)=>{locale(o,x,d);return o.s<0||o.s>Lo||Math.abs(o.w)>La/2?-1e9:o.libre(o.s,o.w,x,d);};
  surface(c,o,0,Lo,La/2,14,true);if(mat)for(const w of[-1,1]){const q=monde2(o,Lo-.6,w*(La/2+1));fanion(c,q.x,q.d,mat);}
  c.objets.push(o);return o;}
function rampeDouce(c,x0,d0,al,Lo,La,Ha){const o=base('rampe',x0,d0,al);Object.assign(o,{Lo,La,Ha});
  o.libre=(s,w,x,d)=>hauteur(x,d)+Ha*smooth(0,Lo,s);o.dessus=(x,d)=>{locale(o,x,d);return o.s<0||o.s>Lo||Math.abs(o.w)>La/2?-1e9:o.libre(o.s,o.w,x,d);};
  surface(c,o,0,Lo,La/2,10,true);c.objets.push(o);return o;}
function chalet(c,x0,d0,al,rampe){const o=base('chalet',x0,d0,al),Lb=15,lb=5.2;o.y0=hauteur(x0,d0);o.rampe=!!rampe;o.Lr=CH.Lr;o.La=CH.La;o.haut=o.y0+CH.egout+CH.faite;
  const bosse=(s,w)=>{const q=monde2(o,-Lb,w),ya=hauteur(q.x,q.d),yb=o.y0+CH.egout+.02,t=(s+Lb)/Lb,t2=t*t,t3=t2*t;return ya*(2*t3-3*t2+1)+(-.33*Lb)*(t3-2*t2+t)+yb*(-2*t3+3*t2)+(.45*Lb)*(t3-t2);};
  o.libre=(s,w,x,d)=>s<0&&rampe?Math.max(hauteur(x,d),bosse(s,w)):o.y0+profilToit(clamp(s,-1,CH.Lr+1));
  o.dessus=(x,d)=>{locale(o,x,d);const a=Math.abs(o.w);if(o.s>=0&&o.s<=CH.Lr&&a<=CH.La/2)return o.y0+profilToit(o.s);if(rampe&&o.s<0&&o.s>=-Lb&&a<=lb)return o.libre(o.s,o.w,x,d);return -1e9;};
  c.chalets.push(new THREE.Matrix4().compose(V(x0,o.y0,-d0),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-al),E1));
  if(rampe){const so={...o,libre:(s,w,x,d)=>s>=0?o.y0+CH.egout+.02:o.libre(s,w,x,d)};surface(c,so,-Lb,0,lb,20,false);for(const w of[-1,1]){const q=monde2(o,-1.5,w*(lb+1.1));fanion(c,q.x,q.d,matBleu);}}
  const f=monde2(o,7.6,3.6);c.fumees.push({x:f.x,y:o.y0+7.0,d:f.d});c.objets.push(o);return o;}
function rail(c,x0,d0,al,Lo,genre,acces=true){const o=base('rail',x0,d0,al),hr=genre==='tronc'?.85:1.05;o.genre=genre;o.Lo=Lo;
  const h=s=>{const q=monde2(o,s,0);return hauteur(q.x,q.d);};let a=h(0)+hr,b=h(Lo)+hr;
  const forme=s=>{const t=s/Lo;if(genre==='arc')return Math.sin(Math.PI*t)*1.9;if(genre==='casse')return t<.35?0:t<.65?(t-.35)*Lo*.2:.06*Lo*(1-(t-.65)/.35);return 0;};
  let man=0;for(let s=0;s<=Lo;s+=1)man=Math.max(man,h(s)+.55-lerp(a,b,s/Lo)-forme(s));a+=man;b+=man;
  o.y=s=>lerp(a,b,s/Lo)+forme(s);o.pv0=0;
  const yr=a,pts=[];for(let i=0;i<=24;i++){const s=Lo*i/24,q=monde2(o,s,0);pts.push(V(q.x-x0,o.y(s)-yr,-(q.d-d0)));}
  const cu=new THREE.CatmullRomCurve3(pts),bois={...matBois,k:9,l:.5},aj=(g,m,dy=0,q)=>poser(c,g,m,x0,yr+dy,d0,q);
  if(genre==='tronc'){aj(new THREE.TubeGeometry(cu,20,.3,12),{...matEcorce,k:Lo*.5,l:1.9},-.3);aj(new THREE.TubeGeometry(cu,20,.2,8),matNeige,-.185);for(const e of[0,1]){const p=cu.getPointAt(e),g=new THREE.CircleGeometry(.3,16);poser(c,g,{...matBois,k:.7,l:.7},x0+p.x,yr+p.y-.3,d0-p.z,new THREE.Quaternion().setFromAxisAngle(V(0,1,0),e?Math.PI-al:-al));}}
  else if(genre==='caisse'){const mi=pts[0].clone().add(pts[24]).multiplyScalar(.5),q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),pts[24].clone().sub(pts[0]).normalize()),lo=pts[0].distanceTo(pts[24]);const p=[x0+mi.x,yr+mi.y-.19,d0-mi.z];poser(c,new THREE.BoxGeometry(.75,.30,lo),matBleu,...p,q);poser(c,new THREE.BoxGeometry(.66,.035,lo),M(4,[.93,.95,.97],.25),p[0],p[1]+.16,p[2],q);for(const w of[-.37,.37])poser(c,new THREE.CylinderGeometry(.035,.035,lo,8).rotateX(Math.PI/2).translate(w,.165,0),matMetal,...p,q);}
  else aj(new THREE.TubeGeometry(cu,30,.065,10),matMetal,-.065);
  for(let s=genre==='tronc'?1.5:1;s<Lo;s+=genre==='tronc'?Lo-3:Math.max(4,Lo/5)){const y=o.y(s),q=monde2(o,s,0),z=hauteur(q.x,q.d),l=Math.max(.3,y-z+.3);poser(c,new THREE.CylinderGeometry(genre==='tronc'?.2:.05,genre==='tronc'?.26:.05,l,9),genre==='tronc'?matEcorce:genre==='caisse'?matSombre:matJaune,q.x,y-.12-l/2-(genre==='tronc'?.3:0),q.d);}
  if(acces){const q=monde2(o,-10.2,0);const p=rampeDouce(c,q.x,q.d,al,9,2.6,a-h(-1.2)+.12);p.rail=o;}
  c.rails.push(o);return o;}

const GENRES=['tube','arc','casse','caisse'],OUTILS={L,base,poser,monde2,hauteur,axe,capAxe,tremplin,rail,chalet,fanion};
function decor(c,k){if(carte){carte.decor(c,k,OUTILS);return FIXE;}const p=plan(k),r=alea(graine*31+k*977),D=k*L,pose=(u,s)=>({x:axe(D+s)+u,d:D+s,al:capAxe(D+s)}),choix=a=>a[r()*a.length|0],cote=r()<.5?-1:1;
  const tr=(u,s,Lo,La,Ha,m)=>{const q=pose(u,s);return tremplin(c,q.x,q.d,q.al,Lo,La,Ha,m);},ra=(u,s,Lo,g)=>{const q=pose(u,s);return rail(c,q.x,q.d,q.al,Lo,g);},ch=(u,s,rp,tour=0)=>{const q=pose(u,s);return chalet(c,q.x,q.d,q.al+tour,rp);};
  switch(p.type){
    case'bosses':tr(cote*4,24,12,9,3,matRouge);tr(-cote*15,34,8,6,1.5,matBleu);if(r()<.6)tr(cote*18,46,14,8,4.4,matJaune);break;
    case'rails':ra(cote*3,30,28+r()*12,choix(GENRES));ra(-cote*9,40,24+r()*14,choix(GENRES));if(r()<.7)ra(cote*15,44,26,choix(GENRES));tr(-cote*20,30,9,6,1.8,matBleu);break;
    case'toit':ch(cote*5,46,true);tr(-cote*13,40,10,7,2.2,matRouge);if(r()<.6)ch(-cote*30,56,false,cote*.5);break;
    case'survol':tr(cote*2,20,14,10,3.7,matJaune);ch(cote*2,49,false);if(r()<.6)ch(cote*31,40,false,-cote*.6);ra(-cote*17,36,26,choix(GENRES));break;
    case'hameau':ch(cote*9,40,true);ch(-cote*9.5,66,true);ch(cote*32,64,false,-cote*.7);ch(-cote*31,34,false,cote*.6);break;
    case'troncs':ra(cote*4,26,16,'tronc');ra(-cote*6,34,18,'tronc');ra(cote*11,56,20,'tronc');tr(-cote*16,60,9,6,2,matBleu);break;
    case'barre':for(let i=-3;i<=3;i++){const x=axe(p.pos)+i*9;const d=p.pos-3+4*Math.sin(-(x*.06+k))*-1;if(i%2)fanion(c,x,d-2.5,matRouge);}break;
  }
  return p;}

// ---------- tronçons ----------
const TU0=(()=>{const t=[];for(let i=0;i<=20;i++)t.push(i*2.1);t.push(46,51,57,64,73,85,100,120,145,175,210,250);return[...t.slice(1).reverse().map(v=>-v),...t];})();
export const troncons=new Map();export let nbT=0;const bT=new ArrayBuffer(97*TU0.length*24),fT=new Float32Array(bT),sT=new Int16Array(bT);
// la création est découpée : quelques lignes de relief par image, jamais de saccade
function* creer(k){const D=k*L,c={k,D,yr:hauteur(axe(D),D),objets:[],rails:[],arbres:[],fumees:[],chalets:[],roches:[],sapins:null,gT:null,gD:null,boite:new THREE.Box3()};
  const p=k>=0?plan(k):{type:'rien',chute:0},NR=p.chute||carte?96:48,TU=carte?.col||TU0,TA=carte?.arcs||TU,nc=TU.length,pas=L/NR,yr=c.yr,H=new Float32Array((NR+3)*nc),X=new Float32Array((NR+3)*nc);
  for(let j=-1;j<=NR+1;j++){const d=D+j*pas,a=axe(d);for(let i=0;i<nc;i++){const q=(j+1)*nc+i;X[q]=a+TU[i];H[q]=hauteur(X[q],d);}if(j%3===0)yield;}
  const lis=[];if(k>=0){const n0=T.n;decor(c,k);yield;c.gD=versModele(mo);yield;}
  // sapins et rochers
  const r=alea(graine*13+k*7717+5e5),q=new THREE.Quaternion(),e=new THREE.Euler();
  const libre=(x,d,m)=>c.objets.every(o=>{locale(o,x,d);const Lo=o.type==='chalet'?o.Lr:o.Lo;return Math.abs(o.w)>(o.La||6)/2+m||o.s<-26||o.s>Lo+4;})&&c.rails.every(o=>{locale(o,x,d);return Math.abs(o.w)>m+1||o.s<-20||o.s>o.Lo+14;});
  const planter=(u,d,s,force)=>{const x=axe(d)+u,y=hauteur(x,d);const pe=Math.hypot(hauteur(x+1,d)-y,hauteur(x,d+1)-y);if(!force&&(pe>1.15||!libre(x,d,2.5)))return;r();lis.push(x,y-.25,-d,s*(.9+r()*.35),r()*6.28,.92+r()*.22,.82+r()*.34,1);if(Math.abs(u)<75)c.arbres.push({x,d,r:.34*s,h:8*s,y});};
  const NB=NIV<1?100:LEGER?130:165,bordS=carte?carte.lisiere:PISTE-4;for(const[d,u,s]of carte?.sapins||[])if(Math.floor(d/L)===k)planter(u,d,s,true);for(let i=0;i<NB;i++){const s=r()<.5?-1:1,u=s*(bordS+Math.pow(r(),1.5)*(carte?.foret||165)),d=D+r()*L;if(fbm(u*.03+k,d*.02,2)<(carte?.serre||.36))continue;planter(u,d,.75+r()*1.05);if(i%20===19)yield;}
  if(k>0&&!carte)for(let i=0;i<(p.type==='slalom'?24:4);i++){const lim=p.type==='slalom'?27:32,u=(r()*2-1)*lim;if(p.type!=='slalom'&&Math.abs(u)<20)continue;planter(u,D+10+r()*(L-20),.55+r()*.7);}
  for(let i=0;i<9;i++){const s=r()<.5?-1:1,u=s*((carte?bordS+3:PISTE-12)+r()*70),d=D+r()*L,x=axe(d)+u,y=hauteur(x,d),t=.5+r()*r()*2.4;if(k<1||!libre(x,d,3+t))continue;c.roches.push(new THREE.Matrix4().compose(V(x,y+t*.05,-d),q.setFromEuler(e.set(r()*.5,r()*6,r()*.5)).clone(),V(t*1.2,t,t)));if(Math.abs(u)<75)c.arbres.push({x,d,r:t*.75,h:t*.8,y,roc:true});}
  c.sapins=new Float32Array(lis);yield;
  // creux plus sombres au pied des arbres, des rochers et des chalets
  const O=new Float32Array((NR+1)*nc).fill(1),creux=(x,d,ray,f)=>{const j0=Math.max(0,Math.floor((d-ray-D)/pas)),j1=Math.min(NR,Math.ceil((d+ray-D)/pas));for(let j=j0;j<=j1;j++)for(let i=0;i<nc;i++){const dx=X[(j+1)*nc+i]-x;if(Math.abs(dx)>ray)continue;const t=1-Math.hypot(dx,D+j*pas-d)/ray;if(t>0)O[j*nc+i]*=1-f*t;}};
  for(let i=0;i<lis.length;i+=8)creux(lis[i],-lis[i+2],3.4*lis[i+3],.34);for(const m of c.roches)creux(m.elements[12],-m.elements[14],3.4,.25);for(const o of c.objets)if(o.type==='chalet'){const a=monde2(o,5.5,0);creux(a.x,a.d,11,.42);}yield;
  let mi=1e9,ma=-1e9,x0=1e9,x1=-1e9;for(let j=0;j<=NR;j++)for(let i=0;i<nc;i++){const q=(j+1)*nc+i,o=j*nc+i,i0=Math.max(0,i-1),i1=Math.min(nc-1,i+1),ql=q-i+i0,qr=q-i+i1,sx=(H[qr]-H[ql])/(X[qr]-X[ql]),dd=(H[q+nc]-H[q-nc]-sx*(X[q+nc]-X[q-nc]))/(2*pas),l=32767/Math.hypot(sx,1,dd),f=o*6,z=o*12;
    fT[f]=X[q];fT[f+1]=H[q]-yr;fT[f+2]=-j*pas;sT[z+6]=-sx*l;sT[z+7]=l;sT[z+8]=dd*l;sT[z+9]=O[o]*32767;fT[f+5]=TA[i];mi=Math.min(mi,H[q]);ma=Math.max(ma,H[q]);x0=Math.min(x0,X[q]);x1=Math.max(x1,X[q]);}
  c.boite.min.set(x0,mi-2,-D-L);c.boite.max.set(x1,ma+18,-D);c.genre=carte?carte.pipe?1:2:0;c.gT=mo.terrain(new Uint8Array(bT,0,(NR+1)*nc*24),indT[NR]);troncons.set(k,c);nbT++;return c;}
function retirer(c){mo.oter(c.gT);mo.oter(c.gD);troncons.delete(c.k);}

export const NAV=NIV<1?6:7;let chantier=null;
export function nouvelleMontagne(g,c=null){carte=c;graine=g;plans=[];T.n=T.ni=0;chantier=null;const r=alea(g);ph=[r()*6.28,r()*6.28,r()*6.28,r()*6.28];for(const c of[...troncons.values()])retirer(c);nbT++;}
export function majMonde(d,tout){const k=Math.floor(d/L);for(const c of[...troncons.values()])if(c.k<k-2||c.k>k+NAV+1)retirer(c);
  const t0=performance.now();for(;;){if(!chantier){let i=k-2;while(i<=k+NAV&&troncons.has(i))i++;if(i>k+NAV)break;chantier=creer(i);chantier.k=i;}
    const pres=chantier.k<=k+1;while(!chantier.next().done)if(!tout&&!pres&&performance.now()-t0>1.6)return;chantier=null;if(!tout&&performance.now()-t0>1.6)return;}}

// ---------- contact avec le sol ----------
const TOL=.9,R={y:0,o:null};
export function sol(x,d,y=1e9){R.y=hauteur(x,d);R.o=null;const c=troncons.get(Math.floor(d/L));if(c)for(const o of c.objets){const t=o.dessus(x,d);if(t>R.y&&y>=t-TOL){R.y=t;R.o=o;}}return R;}
// pente (m de dénivelé par m) le long de (dx,dd), mesurée vers l'arrière pour garder l'élan aux lèvres des tremplins
export function pente(o,x,d,dx,dd,e=.4){const h=(a,b)=>{if(!o)return hauteur(a,b);locale(o,a,b);return o.libre(o.s,o.w,a,b);};return(h(x,d)-h(x-dx*e,d-dd*e))/e;}
