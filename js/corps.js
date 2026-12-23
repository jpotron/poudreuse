// Corps organiques fabriqués par le calcul : le snowboardeur et le loup.
// Des volumes simples sont fondus ensemble (champ de distance), transformés en peau (surface nets) puis attachés à des os.
import * as THREE from 'three';
import {clamp,lerp,V,amorti,toile,MOBILE,LEGER} from './outils.js';

// ---------- fabrique ----------
const v3=a=>V(a[0],a[1],a[2]);
function distance(p,x,y,z){
  if(p.c){const a=(x-p.c[0])/p.r[0],b=(y-p.c[1])/p.r[1],c=(z-p.c[2])/p.r[2],k0=Math.sqrt(a*a+b*b+c*c),k1=Math.sqrt((a/p.r[0])**2+(b/p.r[1])**2+(c/p.r[2])**2);return k1<1e-6?-Math.min(...p.r):k0*(k0-1)/k1;}
  const[ax,ay,az]=p.a,bx=p.b[0]-ax,by=p.b[1]-ay,bz=p.b[2]-az,t=clamp(((x-ax)*bx+(y-ay)*by+(z-az)*bz)/(bx*bx+by*by+bz*bz),0,1);
  return Math.hypot(x-ax-bx*t,y-ay-by*t,z-az-bz*t)-(p.ra+(p.rb-p.ra)*t);}
const fond=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
function peau(prims,min,max,pas,k){
  const n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/pas)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz).fill(9);
  for(const p of prims){const lo=[],hi=[];for(let i=0;i<3;i++){const r=(p.c?p.r[i]:Math.max(p.ra,p.rb))+k+pas*2,a=p.c?p.c[i]:Math.min(p.a[i],p.b[i]),b=p.c?p.c[i]:Math.max(p.a[i],p.b[i]);lo[i]=clamp(Math.floor((a-r-min[i])/pas),0,n[i]-1);hi[i]=clamp(Math.ceil((b+r-min[i])/pas),0,n[i]-1);}
    const kk=p.k||k;for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const q=x+nx*(y+ny*z);F[q]=fond(F[q],distance(p,min[0]+x*pas,min[1]+y*pas,min[2]+z*pas),kk);}}
  const id=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],g=new Float32Array(8);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0;for(let c=0;c<8;c++){g[c]=F[(x+(c&1))+nx*((y+(c>>1&1))+ny*(z+(c>>2)))];if(g[c]<0)m|=1<<c;}
    if(!m||m===255)continue;let sx=0,sy=0,sz=0,e=0;for(const[a,b]of E){if((g[a]<0)===(g[b]<0))continue;const t=g[a]/(g[a]-g[b]);sx+=lerp(a&1,b&1,t);sy+=lerp(a>>1&1,b>>1&1,t);sz+=lerp(a>>2,b>>2,t);e++;}
    id[x+nx*(y+ny*z)]=pos.length/3;pos.push(min[0]+(x+sx/e)*pas,min[1]+(y+sy/e)*pas,min[2]+(z+sz/e)*pas);}
  const D=[1,nx,nx*ny];for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const q=x+nx*(y+ny*z),s=F[q]<0;for(let a=0;a<3;a++){if(s===(F[q+D[a]]<0))continue;const b=D[(a+1)%3],c=D[(a+2)%3],i0=id[q],i1=id[q-b],i2=id[q-b-c],i3=id[q-c];if(i0<0||i1<0||i2<0||i3<0)continue;s?idx.push(i0,i1,i2,i0,i2,i3):idx.push(i0,i2,i1,i0,i3,i2);}}
  const N=pos.length/3,nor=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4),dom=new Int16Array(N),ds=new Float32Array(prims.length);
  const champ=(x,y,z)=>{let f=9;for(const p of prims)f=fond(f,distance(p,x,y,z),p.k||k);return f;};
  for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],h=pas*.8,a=champ(x+h,y,z)-champ(x-h,y,z),b=champ(x,y+h,z)-champ(x,y-h,z),c=champ(x,y,z+h)-champ(x,y,z-h),l=1/(Math.hypot(a,b,c)||1);nor.set([a*l,b*l,c*l],i*3);
    let m=9;prims.forEach((p,j)=>{ds[j]=distance(p,x,y,z);if(ds[j]<m){m=ds[j];dom[i]=j;}});
    const W={};prims.forEach((p,j)=>{const w=Math.exp(-(ds[j]-m)/.026);if(w>.02)W[p.os]=Math.max(W[p.os]||0,w);});
    const t=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4),S=t.reduce((s,q)=>s+q[1],0);t.forEach((q,j)=>{si[i*4+j]=+q[0];sw[i*4+j]=q[1]/S;});}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setAttribute('normal',new THREE.BufferAttribute(nor,3));ge.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));ge.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));ge.setIndex(idx);
  return{ge,dom,pos,nor};}
const _X=V(),_Y=V(),_Z=V(),qI=new THREE.Quaternion(),qD=new THREE.Quaternion(),eT=new THREE.Euler();
function repere(out,a,b,pole){_Y.subVectors(b,a).normalize();_Z.copy(pole).addScaledVector(_Y,-pole.dot(_Y));if(_Z.lengthSq()<1e-6)_Z.set(0,0,1).addScaledVector(_Y,-_Y.z);_Z.normalize();_X.crossVectors(_Y,_Z);return out.makeBasis(_X,_Y,_Z).setPosition(a);}
// squelette « à plat » : chaque os est posé directement entre deux points
class Os{constructor(groupe,liste){this.os=liste.map(([a,b,p])=>{const o=new THREE.Bone();o.matrixAutoUpdate=false;repere(o.matrix,v3(a),v3(b),v3(p));groupe.add(o);return o;});this.sq=new THREE.Skeleton(this.os,this.os.map(o=>o.matrix.clone().invert()));}
  poser(i,a,b,p){repere(this.os[i].matrix,a,b,p);this.os[i].matrixWorldNeedsUpdate=true;}
  attache(i){const o=new THREE.Group();o.matrixAutoUpdate=false;o.matrix.copy(this.sq.boneInverses[i]);this.os[i].add(o);return o;}}
function genou(a,c,l1,l2,pole,out){const d=V().subVectors(c,a),L=clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.002);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  out.copy(a).addScaledVector(d,x).addScaledVector(p,h);c.copy(a).addScaledVector(d,L);return out;}

// ================== SNOWBOARDEUR ==================
export const TENUES=[{nom:'Feu',veste:0xe8431f,bande:0xffc53a,pant:0x20262f,casque:0xf4f4f0,planche:['#101722','#ff5a1f','#ffd23c']},{nom:'Glacier',veste:0x1b8fd1,bande:0xe9f6ff,pant:0x18202c,casque:0x10151c,planche:['#f3f7fb','#1b8fd1','#0d2b45']},{nom:'Citron',veste:0xc9dc1e,bande:0x1b1f26,pant:0x59606b,casque:0x1b1f26,planche:['#1b1f26','#c9dc1e','#ffffff']},{nom:'Prune',veste:0x7b2f8f,bande:0xff8fb5,pant:0xd9d2c4,casque:0xff8fb5,planche:['#3a1450','#ff8fb5','#ffe3c2']}];
export const LONG=1.6;
function texPlanche(t,des){return toile(256,1024,(g,w,h)=>{g.fillStyle=t.planche[0];g.fillRect(0,0,w,h);if(des){g.fillStyle=t.planche[1];g.fillRect(0,0,w,h);}
  g.save();g.translate(w/2,h/2);g.rotate(-.5);for(let i=-9;i<10;i++){g.fillStyle=t.planche[i&1?1:2];g.globalAlpha=des?.9:1;if(Math.abs(i)>2||des)g.fillRect(-400,i*74+(i>0?20:-20),800,i%3?22:46);}g.restore();
  g.fillStyle=t.planche[2];g.font='italic 900 96px "Arial Narrow",Arial';g.textAlign='center';g.save();g.translate(w/2,h/2);g.rotate(Math.PI/2);g.fillText('POUDREUSE',0,34);g.restore();});}
export function creerPlanche(t){const g=new THREE.BoxGeometry(1,.022,LONG,8,1,48),p=g.attributes.position,l=LONG/2;
  for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),a=Math.abs(z)/l;const w=.128+.022*Math.min(1,(a/.8)**2);let k=1;if(a>.8)k=Math.sqrt(Math.max(0,1-((a-.8)/.2)**2));p.setX(i,x*2*w*Math.max(k,.02));p.setY(i,p.getY(i)+.012+(a>.72?((a-.72)/.28)**2*.105:0));}
  g.computeVertexNormals();const car=new THREE.MeshStandardMaterial({color:0x111418,roughness:.4,metalness:.4}),M=des=>new THREE.MeshStandardMaterial({map:texPlanche(t,des),roughness:.24,metalness:.05});
  const gr=new THREE.Group(),b=new THREE.Mesh(g,[car,car,M(0),M(1),car,car]);b.castShadow=true;gr.add(b);
  const n=new THREE.MeshStandardMaterial({color:0x191c21,roughness:.6});for(const z of[-.27,.27]){const f=new THREE.Group();f.position.set(0,.03,z);f.rotation.y=z<0?.26:-.12;
    const s=new THREE.Mesh(new THREE.BoxGeometry(.29,.02,.13),n),d=new THREE.Mesh(new THREE.CylinderGeometry(.085,.1,.2,14,1,true,Math.PI*1.5-1.35,2.7),new THREE.MeshStandardMaterial({color:0x262b33,roughness:.5,side:THREE.DoubleSide}));d.position.set(-.06,.1,0);
    const c=new THREE.Mesh(new THREE.TorusGeometry(.078,.014,6,16,Math.PI),n);c.rotation.y=Math.PI/2;c.position.set(.07,.05,0);const c2=c.clone();c2.position.set(.0,.09,0);c2.scale.set(1.05,1,1);f.add(s,d,c,c2);f.traverse(o=>o.castShadow=true);gr.add(f);}
  gr.userData.dessus=b;return gr;}

const plis=toile(128,128,(g,w,h)=>{const id=g.createImageData(w,h),H=(x,y)=>{x=(x+w)%w/w*6.283;y=(y+h)%h/h*6.283;return Math.sin(x*2+Math.sin(y*3)*1.3)*.5+Math.sin(y*5+Math.sin(x*2)*1.6)*.35+Math.sin(x*3+y*4)*.3;};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;id.data[i]=128+(H(x-1,y)-H(x+1,y))*150;id.data[i+1]=128+(H(x,y+1)-H(x,y-1))*150;id.data[i+2]=235;id.data[i+3]=255;}g.putImageData(id,0,0);},false);

export function creerRider(tenue){
  const P=[],deux=f=>{f(1,0);f(-1,1);};// 1 = gauche (avant), 0 = index
  // os : 0 bassin 1 torse 2 tête | 3-4 bras 5-6 avant-bras | 7-8 cuisses 9-10 tibias 11-12 pieds
  P.push({c:[0,1.27,0],r:[.205,.25,.14],os:1,t:'veste'},{c:[0,1.38,.0],r:[.2,.11,.115],os:1,t:'veste'},{c:[0,1.03,0],r:[.19,.2,.148],os:0,t:'veste'},{c:[0,1.46,-.075],r:[.125,.075,.085],os:1,t:'veste'},{a:[0,1.42,0],b:[0,1.56,.0],ra:.07,rb:.066,os:2,t:'noir'});
  P.push({c:[0,1.665,.012],r:[.092,.118,.108],os:2,t:'peau',k:.01},{c:[0,1.715,-.012],r:[.128,.122,.142],os:2,t:'casque',k:.006},{c:[0,1.6,.035],r:[.078,.055,.088],os:2,t:'bande',k:.01});
  deux((s,i)=>{P.push({c:[s*.108,1.655,-.02],r:[.034,.062,.056],os:2,t:'casque',k:.01},
    {a:[s*.17,1.42,0],b:[s*.42,1.3,0],ra:.086,rb:.07,os:3+i,t:'veste'},{a:[s*.42,1.3,0],b:[s*.625,1.18,0],ra:.07,rb:.06,os:5+i,t:'veste'},{a:[s*.6,1.195,0],b:[s*.64,1.17,0],ra:.066,rb:.066,os:5+i,t:'bande',k:.01},{a:[s*.67,1.155,0],b:[s*.76,1.105,.005],ra:.054,rb:.046,os:5+i,t:'noir',k:.015},{a:[s*.68,1.15,.03],b:[s*.725,1.13,.065],ra:.024,rb:.02,os:5+i,t:'noir',k:.02},
    {a:[s*.1,.95,0],b:[s*.14,.52,.02],ra:.118,rb:.088,os:7+i,t:'pant'},{a:[s*.14,.52,.02],b:[s*.17,.2,0],ra:.088,rb:.092,os:9+i,t:'pant'},{a:[s*.17,.2,-.005],b:[s*.17,.1,-.01],ra:.078,rb:.074,os:11+i,t:'noir',k:.012},{a:[s*.17,.075,-.03],b:[s*.17,.06,.15],ra:.062,rb:.056,os:11+i,t:'noir',k:.03});});
  const{ge,dom,pos}=peau(P,[-.88,-.02,-.24],[.88,1.9,.28],LEGER?.022:.0165,.05);
  const N=pos.length/3,uv=new Float32Array(N*2);for(let i=0;i<N;i++){uv[i*2]=(pos[i*3]+pos[i*3+2])*2.6;uv[i*2+1]=pos[i*3+1]*2.6;}ge.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const col=new THREE.BufferAttribute(new Float32Array(N*3),3);ge.setAttribute('color',col);
  const g=new THREE.Group(),Zp=[0,0,1],B=[[[0,.95,0],[0,1.12,0],Zp],[[0,1.12,0],[0,1.45,0],Zp],[[0,1.5,0],[0,1.75,0],Zp]];
  const bras=[],av=[],cu=[],ti=[],pi=[];deux(s=>{bras.push([[s*.18,1.42,0],[s*.42,1.3,0],Zp]);av.push([[s*.42,1.3,0],[s*.7,1.14,0],Zp]);cu.push([[s*.1,.93,0],[s*.14,.52,.02],Zp]);ti.push([[s*.14,.52,.02],[s*.17,.13,0],Zp]);pi.push([[s*.17,.13,-.02],[s*.17,.07,.15],[0,1,0]]);});
  const sq=new Os(g,[...B,...bras,...av,...cu,...ti,...pi]);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,normalMap:plis,normalScale:new THREE.Vector2(.5,.5)});
  const m=new THREE.SkinnedMesh(ge,mat);g.add(m);m.bind(sq.sq,new THREE.Matrix4());m.castShadow=m.receiveShadow=true;m.frustumCulled=false;
  // masque
  const T=sq.attache(2),ver=new THREE.MeshStandardMaterial({color:0x2a1405,metalness:1,roughness:.08,emissive:0x7a2c05,emissiveIntensity:.35}),cad=new THREE.MeshStandardMaterial({color:0x14171c,roughness:.5});
  const l=new THREE.Mesh(new THREE.SphereGeometry(.124,28,14,Math.PI/2-1.05,2.1,Math.PI/2-.36,.72),ver);l.scale.set(.93,1,1.06);l.position.set(0,1.672,.004);const l2=new THREE.Mesh(new THREE.SphereGeometry(.12,28,14,Math.PI/2-1.15,2.3,Math.PI/2-.45,.9),cad);l2.scale.copy(l.scale);l2.position.copy(l.position);
  const sg=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.038,28,1,true,Math.PI*.35,Math.PI*1.3),cad);sg.material.side=THREE.DoubleSide;sg.scale.set(1.36,1,1.5);sg.position.set(0,1.69,-.012);T.add(l,l2,sg);T.traverse(o=>{o.castShadow=true;});
  let planche=null;
  const H={veste:0,bande:0,pant:0,casque:0,noir:0x15181d,peau:0xd9a27c},C=new THREE.Color(),C2=new THREE.Color();
  const api={g,ver,habiller(t){Object.assign(H,t);for(let i=0;i<N;i++){let k=P[dom[i]].t;const y=pos[i*3+1];if(k==='veste'&&Math.abs(pos[i*3])<.012&&pos[i*3+2]>0&&y<1.5&&y>.9)k='noir';if(k==='veste'&&y<.9)k='pant';C.setHex(H[k]);if(k==='veste'&&Math.abs(pos[i*3])<.42){const e=Math.abs(y-1.265-Math.abs(pos[i*3])*.35);C.lerp(C2.setHex(H.bande),clamp((.046-e)/.018,0,1));}const o=k==='veste'?lerp(.86,1,clamp((y-.85)*2.4,0,1)):1;col.setXYZ(i,C.r*o,C.g*o,C.b*o);}col.needsUpdate=true;
      if(planche)g.remove(planche);planche=creerPlanche(t);g.add(planche);api.planche=planche;},
    // état de pose (tout est amorti dans le temps). rx, ry, rz : la planche pivote sous le corps ; p0, p1 : la main tient la planche
    p:{acc:.35,tw:.35,pen:0,av:0,regard:1,m0:V(.28,.98,-.62),m1:V(.1,1.0,.62),cambre:0,rx:0,ry:0,rz:0,p0:0,p1:0,tete:0,bas:0},qT:new THREE.Quaternion(),
    viser(c,k,dt){const p=api.p;for(const n of['acc','tw','pen','av','regard','cambre','rx','ry','rz','p0','p1','tete','bas'])p[n]=amorti(p[n],c[n]??0,k,dt);p.m0.lerp(c.m0,1-Math.exp(-k*dt));p.m1.lerp(c.m1,1-Math.exp(-k*dt));},
    poser(){const p=api.p;api.qT.setFromEuler(eT.set(p.rx,p.ry,p.rz,'YXZ'));qI.copy(api.qT).invert();qD.identity().slerp(qI,.5);const R=v=>v.applyQuaternion(qI);
      const hh=lerp(.9,.47,p.acc),h0=V(-.05-.13*p.acc+p.pen*.05,hh,p.av*.17),pied=V(0,.14,0),hip=h0.clone().sub(pied).applyQuaternion(qD).add(pied);
      const dir=R(V(.16+.5*p.acc-p.cambre*.7,1,-.1+p.av*.55).normalize()),fa=a=>R(V(Math.cos(a),0,-Math.sin(a))),ax=a=>R(V(-Math.sin(a),0,-Math.cos(a)));
      const f0=fa(p.tw*.45),f1=fa(p.tw),a0=ax(p.tw*.45),a1=ax(p.tw),d2=dir.clone().add(R(V(.1*p.acc-.35*p.cambre,0,-.03))).normalize(),taille=V(),cou=V(),eps=[V(),V()];
      const mains=[p.m0,p.m1].map((m,i)=>R(m.clone().sub(h0)).add(hip).lerp(m,i?p.p1:p.p0));
      // le buste se penche jusqu'à ce que la main atteigne vraiment la planche
      for(let n=0;n<6;n++){taille.copy(hip).addScaledVector(dir,.17);cou.copy(taille).addScaledVector(d2,.34);let ok=true;
        for(const i of[0,1]){eps[i].copy(taille).addScaledVector(d2,.31).addScaledVector(a1,i?-.18:.18);const w=i?p.p1:p.p0,v=mains[i].clone().sub(eps[i]),l=v.length();if(w>.05&&l>.56){const f=(l-.56)*2.1*w;v.divideScalar(l);dir.addScaledVector(v,f*.8).normalize();d2.addScaledVector(v,f).normalize();ok=false;}}if(ok)break;}
      sq.poser(0,hip,taille,f0);sq.poser(1,taille,cou,f1);
      const haut=R(V(0,.75,0)),th=cou.clone().addScaledVector(d2,.045),up=d2.clone().multiplyScalar(.4).add(haut).normalize(),t=p.tete,vx=.35,vz=-1.05*p.regard,vis=R(V(vx*Math.cos(t)+vz*Math.sin(t),-.12-p.bas,vz*Math.cos(t)-vx*Math.sin(t)));sq.poser(2,th,th.clone().addScaledVector(up,.25),vis);
      for(const i of[0,1]){const s=i?-1:1,z=i?.27:-.27,o=i?-.12:.26;
        const orteil=V(Math.cos(o),0,-Math.sin(o)),che=V(-.045,.155,z),h=hip.clone().addScaledVector(a0,s*.1),ge=V();genou(h,che,.412,.4,V(1,.15,i?.32:-.42),ge);
        sq.poser(7+i,h,ge,V(1,.3,0));sq.poser(9+i,ge,che,V(1,.2,0));sq.poser(11+i,che.clone().addScaledVector(orteil,-.02),che.clone().addScaledVector(orteil,.15).add(V(0,-.06,0)),V(0,1,0));
        const ma=mains[i],co=V(),lib=1-(i?p.p1:p.p0);genou(eps[i],ma,.268,.325,R(V(-.55*lib+.25*(1-lib),-.75*lib,i?.35+.5*(1-lib):-.25-.5*(1-lib))),co);sq.poser(3+i,eps[i],co,f1);sq.poser(5+i,co,ma,f1);}}};
  api.habiller(tenue);api.poser();return api;}
// cibles des mains pour les grabs (planche : avant = -z, orteils = +x)
// rx > 0 : spatule vers le haut ; rz > 0 : carre des orteils vers le haut ; ry : planche tournée sous le corps
export const GRABS={
  indy:{nom:'Indy',m0:V(-.2,1.12,-.72),m1:V(.16,.055,.05),p1:1,acc:.98,tw:.35,rz:.42,ry:-.3,rx:.12,tete:.1,bas:.2},
  methode:{nom:'Méthode',m0:V(-.155,.05,-.1),m1:V(.1,1.3,.72),p0:1,acc:.92,tw:-.15,cambre:.55,rz:-.95,ry:.5,rx:.1,tete:.25},
  nose:{nom:'Nose grab',m0:V(.05,.13,-.7),m1:V(-.15,1.12,.72),p0:1,acc:.95,tw:.2,av:-.35,rx:.55,rz:.08,bas:.25},
  tail:{nom:'Tail grab',m0:V(.0,1.18,-.74),m1:V(.05,.13,.7),p1:1,acc:.95,tw:.05,av:.35,rx:-.55,rz:.08,bas:.1}};

// ================== LOUP ==================
export function creerLoup(){
  const P=[{a:[0,.74,-.4],b:[0,.77,-.14],ra:.125,rb:.12,os:0},{a:[0,.765,-.14],b:[0,.745,.2],ra:.122,rb:.155,os:1},{a:[0,.75,.2],b:[0,.735,.36],ra:.165,rb:.14,os:2},{a:[0,.64,.24],b:[0,.66,.4],ra:.1,rb:.085,os:2},{a:[0,.81,.34],b:[0,.975,.55],ra:.14,rb:.105,os:3},
    {c:[0,1.005,.63],r:[.092,.088,.105],os:4,k:.03},{a:[0,.975,.7],b:[0,.945,.86],ra:.052,rb:.031,os:4,k:.03,t:'mus'},{a:[0,.94,.7],b:[0,.922,.82],ra:.034,rb:.022,os:4,k:.02,t:'mus'},{c:[0,.955,.888],r:[.02,.016,.016],os:4,k:.006,t:'noir'},
    {a:[0,.77,-.48],b:[0,.6,-.7],ra:.045,rb:.075,os:5},{a:[0,.6,-.7],b:[0,.36,-.8],ra:.075,rb:.02,os:6}];
  for(const s of[1,-1]){const i=s>0?0:1,x=s*.09;P.push({a:[s*.058,1.055,.6],b:[s*.078,1.165,.585],ra:.036,rb:.007,os:4,k:.02,t:'oreille'},{c:[s*.055,.985,.69],r:[.032,.028,.04],os:4,k:.03},
    {a:[x,.7,.29],b:[s*.1,.45,.22],ra:.088,rb:.05,os:7+i*3,t:'patte'},{a:[s*.1,.45,.22],b:[s*.1,.17,.27],ra:.044,rb:.027,os:8+i*3,t:'patte'},{a:[s*.1,.17,.27],b:[s*.1,.045,.3],ra:.027,rb:.03,os:9+i*3,t:'patte'},{c:[s*.1,.03,.325],r:[.036,.026,.05],os:9+i*3,k:.02,t:'patte'},
    {a:[x,.71,-.37],b:[s*.11,.46,-.27],ra:.115,rb:.06,os:13+i*3,t:'patte'},{a:[s*.11,.46,-.27],b:[s*.1,.24,-.48],ra:.052,rb:.028,os:14+i*3,t:'patte'},{a:[s*.1,.24,-.48],b:[s*.1,.045,-.43],ra:.026,rb:.029,os:15+i*3,t:'patte'},{c:[s*.1,.03,-.4],r:[.034,.026,.048],os:15+i*3,k:.02,t:'patte'});}
  const{ge,dom,pos,nor}=peau(P,[-.26,-.02,-.92],[.26,1.22,.94],LEGER?.021:.0145,.06),N=pos.length/3,col=new Float32Array(N*3),poil=new Float32Array(N);
  const C=h=>new THREE.Color(h),gris=C(0x6d675f),fon=C(0x2b2927),clair=C(0xd9d0c0),roux=C(0x8d7256),c=C(0);
  for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],ny=nor[i*3+1],t=P[dom[i]].t;c.copy(gris);let l=.034;
    if(z<.5&&y>.5){c.lerp(fon,clamp(ny*1.1-.15,0,.8));c.lerp(clair,clamp(-ny*1.3-.05,0,.9));c.lerp(roux,.25*clamp(1-Math.abs(ny)*2,0,1));l=z>.2?.05:.036;}
    if(t==='patte'){c.copy(gris).lerp(clair,clamp((.62-y)*2.2,0,.85)).lerp(roux,.2);l=lerp(.008,.03,clamp((y-.15)*2,0,1));}
    if(z>.5&&!t){c.lerp(clair,clamp((.985-y)*14+Math.abs(x)*6-.2,0,.95));c.lerp(fon,clamp((y-1.03)*8,0,.5));l=z>.62?.012:.03;}
    if(t==='mus'){c.copy(y>.965?gris:clair).lerp(fon,y>.965?.35:0);l=.005;}if(t==='noir'){c.setHex(0x0c0b0b);l=0;}if(t==='oreille'){c.copy(gris).lerp(fon,.45);l=.009;}
    if(P[dom[i]].os===5||P[dom[i]].os===6){c.copy(gris).lerp(fon,clamp((.5-y)*4,0,.9));l=.05;}
    col.set([c.r,c.g,c.b],i*3);poil[i]=l;}
  ge.setAttribute('color',new THREE.BufferAttribute(col,3));ge.setAttribute('poil',new THREE.BufferAttribute(poil,1));
  const g=new THREE.Group(),h=[0,0,1],u=[0,1,0],os=[[[0,.75,-.42],[0,.77,-.12],u],[[0,.77,-.12],[0,.76,.18],u],[[0,.76,.18],[0,.77,.36],u],[[0,.8,.34],[0,.98,.56],u],[[0,.99,.58],[0,.95,.88],u],[[0,.77,-.48],[0,.6,-.7],u],[[0,.6,-.7],[0,.36,-.8],u]];
  for(const s of[1,-1])os.push([[s*.09,.7,.29],[s*.1,.45,.22],h],[[s*.1,.45,.22],[s*.1,.17,.27],h],[[s*.1,.17,.27],[s*.1,.045,.3],h]);// 7-12
  for(const s of[1,-1])os.push([[s*.09,.71,-.37],[s*.11,.46,-.27],h],[[s*.11,.46,-.27],[s*.1,.24,-.48],h],[[s*.1,.24,-.48],[s*.1,.045,-.43],h]);// 13-18
  const sq=new Os(g,os),NC=LEGER?7:13;
  for(let i=0;i<NC;i++){const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}),H=i/(NC-1);
    mat.onBeforeCompile=s=>{s.uniforms.uH={value:H};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float poil;uniform float uH;varying vec3 vB;varying float vL;').replace('#include <begin_vertex>','vec3 transformed=position+(normalize(normal)+vec3(0.,-.25,-.9)*uH*.8)*uH*poil;vB=position;vL=poil;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform float uH;varying vec3 vB;varying float vL;float h3(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`)
        .replace('#include <map_fragment>',`if(uH>0.){if(vL<.002)discard;float r=h3(floor(vB*230.));if(r<uH*.95+.08)discard;}
          diffuseColor.rgb*=(.5+.75*uH)*(.8+.4*h3(floor(vB*90.)));`);};mat.customProgramCacheKey=()=>'poil';
    const m=new THREE.SkinnedMesh(ge,mat);m.bind(sq.sq,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=i===0;m.receiveShadow=true;g.add(m);}
  const T=sq.attache(4),oeil=new THREE.MeshStandardMaterial({color:0xe0a020,emissive:0xffa820,emissiveIntensity:.5,roughness:.1});for(const s of[1,-1]){const o=new THREE.Mesh(new THREE.SphereGeometry(.0125,10,8),oeil);o.position.set(s*.05,1.012,.715);const q=new THREE.Mesh(new THREE.SphereGeometry(.006,8,6),new THREE.MeshBasicMaterial({color:0x050505}));q.position.set(s*.0545,1.013,.7245);T.add(o,q);}
  const jambe=(o0,h,pied,arr,recule)=>{const po=pied.clone().add(V(0,.125,arr?-.05-recule*.06:-.03-recule*.07)),k=V();genou(h,po,arr?.272:.262,arr?.305:.286,V(0,arr?.1:0,arr?1:-1),k);sq.poser(o0,h,k,V(0,0,1));sq.poser(o0+1,k,po,V(0,0,1));sq.poser(o0+2,po,pied,V(0,0,1));};
  g.scale.setScalar(1.12);
  return{g,oeil,phase:0,
    galoper(dt,v){this.phase+=dt*(2.1+v*.095)*Math.PI*2*.55;const f=this.phase,am=clamp(v/12,.35,1),fl=Math.sin(f)*.07*am,bob=Math.sin(f+.9)*.055*am;
      const by=.02+bob,bas=V(0,.75+by-fl*.9,-.42+fl*.5),b1=V(0,.8+by+fl*.7,-.12),b2=V(0,.78+by+fl*.4,.18),b3=V(0,.775+by-fl*.5,.36-fl*.5);sq.poser(0,bas,b1,V(0,1,0));sq.poser(1,b1,b2,V(0,1,0));sq.poser(2,b2,b3,V(0,1,0));
      const n0=b3.clone().add(V(0,.025,-.02)),n1=n0.clone().add(V(0,.11-bob*.6,.26));sq.poser(3,n0,n1,V(0,1,0));sq.poser(4,n1.clone().add(V(0,.01,.02)),n1.clone().add(V(0,-.055-fl*.3,.33)),V(0,1,0));
      const q0=bas.clone().add(V(0,.02,-.06)),q1=q0.clone().add(V(Math.sin(f*.5)*.04,.0-fl*1.4,-.29)),q2=q1.clone().add(V(Math.sin(f*.5-.6)*.05,-.05-fl,-.25));sq.poser(5,q0,q1,V(0,1,0));sq.poser(6,q1,q2,V(0,1,0));
      [[7,1,0,3.4],[10,-1,0,2.75],[13,1,1,.35],[16,-1,1,-.3]].forEach(([o,s,arr,dec])=>{const a=f+dec,cx=Math.cos(a),sn=Math.sin(a),pied=V(s*.095,.045+Math.max(0,sn)*.27*am,(arr?-.38:.33)-cx*.36*am),h=arr?V(s*.09,bas.y-.03,bas.z+.05):V(s*.09,b3.y-.07,b3.z-.07);jambe(o,h,pied,arr,Math.max(0,sn));});},
    hurler(t){const r=Math.sin(t*1.7)*.02,b=V(0,.3,-.26),b1=V(0,.44,-.07),b2=V(0,.6,.1),b3=V(0,.75,.2);sq.poser(0,b,b1,V(0,.6,-.8));sq.poser(1,b1,b2,V(0,.6,-.8));sq.poser(2,b2,b3,V(0,.6,-.8));const n1=V(0,1.0+r,.27);sq.poser(3,b3,n1,V(0,.3,-1));sq.poser(4,n1.clone().add(V(0,.02,0)),V(0,1.3+r,.42),V(0,.4,-1));
      sq.poser(5,V(0,.24,-.36),V(.05,.07,-.58),V(0,1,0));sq.poser(6,V(.05,.07,-.58),V(.16,.05,-.82),V(0,1,0));
      for(const[o,s]of[[7,1],[10,-1]])jambe(o,V(s*.09,.62,.17),V(s*.085,.045,.22),0,0);for(const[o,s]of[[13,1],[16,-1]])jambe(o,V(s*.11,.3,-.24),V(s*.15,.045,-.02),1,0);}};
}
