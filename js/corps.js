// Personnages : le snowboardeur (corps, vêtements et plis fabriqués dans Blender, voir outils/atelier) et le loup (fabriqué par le calcul).
import * as THREE from 'three';
import {clamp,lerp,smooth,V,amorti,fbm,bruit,hash} from './outils.js';
import {fondre,versModele} from './monde.js';

// ---------- fabrique ----------
const v3=a=>V(a[0],a[1],a[2]);
const _X=V(),_Y=V(),_Z=V(),qI=new THREE.Quaternion(),qD=new THREE.Quaternion(),eT=new THREE.Euler();
function repere(out,a,b,pole){_Y.subVectors(b,a).normalize();_Z.copy(pole).addScaledVector(_Y,-pole.dot(_Y));if(_Z.lengthSq()<1e-6)_Z.set(0,0,1).addScaledVector(_Y,-_Y.z);_Z.normalize();_X.crossVectors(_Y,_Z);return out.makeBasis(_X,_Y,_Z).setPosition(a);}
// squelette « à plat » : chaque os est posé directement entre deux points, puis envoyé au moteur en 3 lignes de matrice
const mW=new THREE.Matrix4(),mG=new THREE.Matrix4(),mQ=new THREE.Quaternion();
class Os{constructor(liste){this.m=liste.map(([a,b,p])=>repere(new THREE.Matrix4(),v3(a),v3(b),v3(p)));this.inv=this.m.map(m=>m.clone().invert());this.u=new Float32Array(liste.length*12);}
  poser(i,a,b,p){repere(this.m[i],a,b,p);}
  monde(g,O){return mG.compose(V().copy(g.position).sub(O),g.quaternion,g.scale);}
  ecrire(g,O){this.monde(g,O);for(let i=0;i<this.m.length;i++){const e=mW.multiplyMatrices(mG,this.m[i]).multiply(this.inv[i]).elements,o=i*12;for(let l=0;l<3;l++)for(let c=0;c<4;c++)this.u[o+l*4+c]=e[c*4+l];}return this.u;}
  attache(i,g,O,out){return out.multiplyMatrices(this.monde(g,O),this.m[i]).multiply(this.inv[i]);}}
function genou(a,c,l1,l2,pole,out){const d=V().subVectors(c,a),L=clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.002);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  out.copy(a).addScaledVector(d,x).addScaledVector(p,h);c.copy(a).addScaledVector(d,L);return out;}

// ================== SNOWBOARDEUR ==================
export const TENUES=[{nom:'Freeride',puce:0xa92a1e,veste:0x6b1512,bande:0x57110e,pant:0x17191c,casque:0x14161a,botte:0x181a1d,verre:0xc4d2e0,sac:0x121416,mat:1,camo:1,planche:['#0e1013','#7d1a10','#b32a18']},{nom:'Feu',veste:0xc42a12,bande:0xe0911a,pant:0x1d232d,casque:0xe9e9e4,botte:0x2a2c31,verre:0xff7a22,planche:['#101722','#ff5a1f','#ffd23c']},{nom:'Glacier',veste:0x1277b8,bande:0xdfeaf2,pant:0x171e29,casque:0x12161c,botte:0x3a3f48,verre:0x3aa8ff,planche:['#f3f7fb','#1b8fd1','#0d2b45']},{nom:'Citron',veste:0xb4c614,bande:0x20252c,pant:0x4d545e,casque:0x1b1f26,botte:0x22252a,verre:0x5fe08a,planche:['#1b1f26','#c9dc1e','#ffffff']},{nom:'Prune',veste:0x662379,bande:0xf07fa6,pant:0xb9b1a2,casque:0xf07fa6,botte:0x352b38,verre:0xd86bff,planche:['#3a1450','#ff8fb5','#ffe3c2']}];
export const LONG=1.6;
// planche noire, taches rouges qui se perdent vers le talon (la spatule est en bas de l'image pour le dessus, en haut pour la semelle)
function camouflage(g,des){const im=g.getImageData(des*256,0,256,1024),d=im.data;for(let y=0;y<1024;y++)for(let x=0;x<256;x++){const av=des?1-y/1024:y/1024,u=x/256*2.1,v=y/256*2.1,w=fbm(u*1.5+9,v*1.5+des*40,3),n=fbm(u*1.9+w*2.2,v*1.15+des*7,4),m=fbm(u*2.6-w*1.4+30,v*1.7+des*17,4),k=clamp((av-.42+(n-.5)*1.1)*3.2,0,1),gr=(hash(x,y)-.5)*5;
    let c=[17,19,22];if(m>.56)c=[25,27,31];if(k>.5){c=n>.53?[176,44,26]:[124,27,17];if(m>.57)c=[34,14,13];else if(m<.40)c=[196,62,40];}const o=(y*256+x)*4;for(let i=0;i<3;i++)d[o+i]=c[i]+gr;}g.putImageData(im,des*256,0);
  g.save();g.translate(128,des?700:330);g.rotate(des?-Math.PI/2:Math.PI/2);g.font='italic 700 '+(des?86:40)+'px "Arial Narrow",Arial';g.textAlign='center';g.fillStyle='#c9ced6';g.globalAlpha=des?.92:.75;g.fillText('POUDREUSE',0,des?30:14);g.restore();}
// dessus et semelle de la planche, côte à côte dans une seule image
function dessinPlanche(t){const c=document.createElement('canvas');c.width=512;c.height=1024;const g=c.getContext('2d');for(const des of[0,1]){g.save();g.beginPath();g.rect(des*256,0,256,1024);g.clip();g.translate(des*256,0);g.fillStyle=t.planche[des?1:0];g.fillRect(0,0,256,1024);
    if(t.camo){camouflage(g,des);}else{g.save();g.translate(128,512);g.rotate(-.5);for(let i=-9;i<10;i++){g.fillStyle=t.planche[i&1?1:2];g.globalAlpha=des?.9:1;if(Math.abs(i)>2||des)g.fillRect(-400,i*74+(i>0?20:-20),800,i%3?22:46);}g.restore();
    g.fillStyle=t.planche[2];g.font='italic 900 96px "Arial Narrow",Arial';g.textAlign='center';g.save();g.translate(128,512);g.rotate(Math.PI/2);g.fillText('POUDREUSE',0,34);g.restore();}
    // rayures et usure
    for(let i=0;i<70;i++){g.globalAlpha=.05+Math.random()*.10;g.strokeStyle=Math.random()<.6?'#fff':'#000';g.lineWidth=.5+Math.random();g.beginPath();const x=Math.random()*256,y=Math.random()*1024;g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*30,y+(Math.random()-.5)*160);g.stroke();}g.restore();}return c;}
function geoPlanche(mo){const I=new THREE.Matrix4(),g=new THREE.BoxGeometry(1,.022,LONG,10,1,56),p=g.attributes.position,l=LONG/2,m=(c,t,r)=>({c,t,r,n:0,e:0});
  for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),a=Math.abs(z)/l;const w=.128+.022*Math.min(1,(a/.8)**2);let k=1;if(a>.8)k=Math.sqrt(Math.max(0,1-((a-.8)/.2)**2));p.setX(i,x*2*w*Math.max(k,.02));p.setY(i,p.getY(i)*(1-.35*a)+.012+(a>.72?((a-.72)/.28)**2*.105:0));}
  g.computeVertexNormals();g.groups.forEach((q,n)=>{const h=new THREE.BufferGeometry();for(const k of['position','normal','uv'])h.setAttribute(k,g.attributes[k].clone());h.setIndex(Array.from(g.index.array.slice(q.start,q.start+q.count)));if(n===2||n===3){const u=h.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,(1-u.getX(i))*.5+(n===3?.5:0));fondre(h,I,m(7,[1,1,1],.2));}else fondre(h,I,m(8,[.10,.11,.12],.35));});
  // fixations : embase, talonnière, spoiler, deux sangles et leurs boucles
  const noir=m(4,[.028,.030,.034],.55),gris=m(4,[.075,.08,.09],.42),alu=m(8,[.62,.64,.68],.3);
  for(const z of[-.27,.27]){const G=new THREE.Matrix4().makeRotationY(z<0?.26:-.12).setPosition(0,.024,z),aj=(q,mt,x,y,zz,e)=>{const o=new THREE.Object3D();o.position.set(x,y,zz);if(e?.r)o.rotation.set(...e.r);if(e?.s)o.scale.set(...e.s);o.updateMatrix();fondre(q,new THREE.Matrix4().multiplyMatrices(G,o.matrix),mt);};
    aj(new THREE.BoxGeometry(.30,.016,.125),noir,0,.008,0);aj(new THREE.CylinderGeometry(.052,.058,.012,20),gris,0,.021,0);for(const s of[-1,1])aj(new THREE.BoxGeometry(.23,.045,.010),noir,-.01,.032,s*.066);
    const dos=new THREE.CylinderGeometry(.078,.094,.19,18,6,true,Math.PI*1.5-1.15,2.3);aj(dos,noir,-.055,.115,0,{r:[0,0,.10]});aj(new THREE.CylinderGeometry(.071,.087,.172,18,4,true,Math.PI*1.5-1.05,2.1),gris,-.052,.115,0,{r:[0,0,.10]});
    for(const[x,y,rx,la]of[[.078,.052,.066,.050],[-.004,.112,.074,.056]]){const q=new THREE.CylinderGeometry(rx,rx,la,18,1,true,-Math.PI/2,Math.PI);q.rotateX(Math.PI/2);q.rotateY(Math.PI/2);q.rotateX(Math.PI);aj(q,noir,x,y-.030,0,{s:[1,1.05,1.04]});for(const s of[-1,1])aj(new THREE.BoxGeometry(.034,.026,.012),alu,x,y-.022,s*(rx*1.05));}}
  return versModele(mo);}
export function creerRider(tenue,mo,modele){// modele : un rider déjà fait, dont on reprend la forme de la planche
  const j=mo.rider.j,q=n=>j.os[n],D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),EX=q('upperarm_l')[0],HX=q('thigh_l')[0],hz=q('thigh_l')[1],EY=q('upperarm_l')[1]-hz-.17,B1=D(q('upperarm_l'),q('lowerarm_l')),B2=D(q('lowerarm_l'),q('hand_l')),MAIN=.085,C1=D(q('thigh_l'),q('calf_l')),C2=D(q('calf_l'),q('foot_l')),yC=.034+j.cheville,PO=(B1+B2+MAIN)*.93;
  const Zp=[0,0,1],BA=[],NV=[],B=[[[0,hz,0],[0,hz+.17,0],Zp],[[0,hz+.17,0],[0,hz+.51,0],Zp],[[0,hz+.555,0],[0,hz+.80,0],Zp]],bras=[],av=[],cu=[],ti=[],pi=[],delt=[],vri=[],mn=[];
  for(const c of['l','r']){const e=q('upperarm_'+c),o=q('lowerarm_'+c),m=q('hand_'+c),ea=v3(o).sub(v3(e)).normalize(),ed=v3(m).sub(v3(o)).normalize(),N=ea.clone().cross(ed).normalize().toArray(),pa=[c==='l'?-.48:.48,-.843,-.243],ge=q('calf_'+c),an=q('foot_'+c),ba=q('ball_'+c),dx=ba[0]-an[0],dz=ba[2]-an[2],n=Math.hypot(dx,dz),t=[dx/n,dz/n];bras.push([e,o,N]);av.push([o,m,N]);delt.push([e,o,Zp]);vri.push([o,m,pa]);mn.push([m,ed.multiplyScalar(.1).add(v3(m)).toArray(),pa]);BA.push(v3(o).sub(v3(e)).normalize());NV.push(v3(N));cu.push([q('thigh_'+c),ge,Zp]);ti.push([ge,an,Zp]);pi.push([[an[0]-t[0]*.02,an[1],an[2]-t[1]*.02],[an[0]+t[0]*.15,an[1]-.06,an[2]+t[1]*.15],[0,1,0]]);}
  const SG=j.segment,liens=j.ancres.map(a=>({a:v3(a),p:[0,1,2,3].map(i=>V(a[0],a[1]-SG*i,a[2])),q:[0,1,2,3].map(()=>V()),neuf:true}));
  const sq=new Os([...B,...bras,...av,...cu,...ti,...pi,...j.ancres.flatMap(a=>[0,1,2].map(i=>[[a[0],a[1]-SG*i,a[2]],[a[0],a[1]-SG*(i+1),a[2]],Zp])),...delt,...vri,...mn]),g=new THREE.Object3D(),planche=modele?modele.planche:geoPlanche(mo),mP=new THREE.Matrix4(),col=new Float32Array(33),C=new THREE.Color();let tex=null;
  // Un bras se plie comme un vrai : l'épaule accompagne le geste, le coude tombe vers le bas et l'extérieur, sa charnière plie toujours du même côté, la paume tourne avec l'avant-bras, et la main s'oriente au poignet.
  // S : épaule ; M : point visé par la paume ; t : contact voulu (n : direction de la paume, d : direction des doigts, w : poids) ; haut, face, gauche : repère du buste
  const qP=new THREE.Quaternion(),qB=new THREE.Quaternion(),qS=new THREE.Quaternion(),mB=new THREE.Matrix4();
  // b devient a tourné d'une fraction t du chemin vers b (jamais plus de 80 degrés)
  const vT=V(),penche=[new THREE.Quaternion(),new THREE.Quaternion()],tourne=(a,b,t,k)=>{const an=Math.min(a.angleTo(b),1.4)*t;vT.crossVectors(a,b);qP.identity();if(vT.lengthSq()>1e-8)qP.setFromAxisAngle(vT.normalize(),an);penche[k].slerp(qP,api.dt>0?1-Math.exp(-16*api.dt):1);return b.copy(a).applyQuaternion(penche[k]);};
  function poserBras(i,S,M,t,haut,face,gauche,hip,cou,R){const s=i?-1:1,ext=gauche.clone().multiplyScalar(s),w=t.w,lib=1-w,B=(k,a,b,c)=>V().addScaledVector(haut,a).addScaledVector(ext,b).addScaledVector(face,c).multiplyScalar(k);
    // une main libre ne traverse jamais le buste
    const ax=V().subVectors(cou,hip),z=clamp(V().subVectors(M,hip).dot(ax)/ax.lengthSq(),0,1),e=V().copy(M).addScaledVector(ax,-z).sub(hip),el=e.length();if(el<.27&&el>1e-4)M.addScaledVector(e,(.27-el)/el*lib);
    const v=V().subVectors(M,S).normalize(),lev=v.dot(haut),av=v.dot(face);S.addScaledVector(haut,.040*smooth(-.25,.85,lev)).addScaledVector(ext,-.022*smooth(.1,.9,lev)).addScaledVector(face,.030*clamp(av,-.6,1)).addScaledVector(v,.02*w);
    const g0=R(api.pesanteur.clone()),pole=B(1,-.42,.42,-.30).addScaledVector(g0,.62),T=B(1,-.4,-.22,0).addScaledVector(g0,.5).normalize(),et=api.poignet[i],co=V(),W=V(),fd=V().subVectors(M,S).normalize(),hd=V(),N=V(),f=V(),pn=V(),pm=V(),L=V(),H=V();
    const neuf=et.p===undefined,ka=neuf||!(api.dt>0)?1:1-Math.exp(-7.5*api.dt),e0={p:et.p??.5,f:et.f??-.1,l:et.l??0};let c={};
    qB.setFromRotationMatrix(mB.multiplyMatrices(sq.m[1],sq.inv[1]));const qR=qB.clone().invert(),u=V(),nd=V();
    for(let n=0;n<6;n++){const vis=n===0?fd:hd;W.copy(M).addScaledVector(vis,-MAIN);const d=V().subVectors(W,S),lo=(B1+B2)*lerp(.962,.996,w);if(d.length()>lo)W.copy(S).addScaledVector(d,lo/d.length());else if(d.length()<.20)W.copy(S).addScaledVector(d,.20/d.length());
      genou(S,W,B1,B2,pole,co);d.subVectors(W,S).normalize();
      // le bras ne vrille pas plus que l'épaule ne le permet : sinon le coude tourne autour de la ligne épaule-main
      u.subVectors(co,S).normalize();qS.setFromUnitVectors(BA[i],u.clone().applyQuaternion(qR));const P=V().copy(co).sub(S);P.addScaledVector(d,-P.dot(d)).normalize();N.crossVectors(P,d).normalize();nd.copy(NV[i]).applyQuaternion(qS).applyQuaternion(qB);let vr=Math.atan2(e.crossVectors(nd,N).dot(u),nd.dot(N))*-s;const trop=vr-clamp(vr,-.45,1.15);if(n<5&&Math.abs(trop)>.01){pole.copy(P).applyAxisAngle(d,trop*s*.9);}fd.subVectors(W,co).normalize();f.crossVectors(N,fd);
      // paume : tournée vers ce qu'elle touche, sinon vers le bas et le corps
      pn.copy(T).addScaledVector(fd,-T.dot(fd));let a=.45;const force=smooth(.12,.5,pn.length()),angle=q=>Math.atan2(-q.dot(f),s*q.dot(N));if(force>0){a=lerp(.45,clamp(angle(pn),-1.0,1.3),force);}
      let fl=lerp(-.10,.30,smooth(.15,.85,-fd.dot(g0))),la=0;if(w>.01){L.crossVectors(t.d,t.n);L.addScaledVector(fd,-L.dot(fd));if(L.lengthSq()>1e-4){pn.crossVectors(L.normalize(),fd);let b=angle(pn);b=b>2.2?1.35:b<-2.2?-1.2:clamp(b,-1.2,1.35);a=lerp(a,b,w);}}
      c.p=lerp(e0.p,a,ka);pm.copy(N).multiplyScalar(s*Math.cos(c.p)).addScaledVector(f,-Math.sin(c.p));
      if(w>.01){H.copy(t.d);fl=lerp(fl,clamp(Math.atan2(H.dot(pm),H.dot(fd)),-1.15,.95),w);}c.f=lerp(e0.f,fl,ka);hd.copy(fd).multiplyScalar(Math.cos(c.f)).addScaledVector(pm,Math.sin(c.f));pn.copy(pm).multiplyScalar(Math.cos(c.f)).addScaledVector(fd,-Math.sin(c.f));
      L.crossVectors(pn,hd);if(w>.01)la=clamp(Math.atan2(t.d.dot(L),t.d.dot(hd)),-.42,.42)*w;c.l=lerp(e0.l,la,ka);hd.multiplyScalar(Math.cos(c.l)).addScaledVector(L,Math.sin(c.l)).normalize();}
    Object.assign(et,c);
    // deltoïde : il suit le bras par le plus court chemin depuis le buste, sans vriller
    const zD=V(0,0,1).applyQuaternion(qS).applyQuaternion(qB);
    sq.poser(3+i,S,co,N);sq.poser(5+i,co,W,N);sq.poser(19+i,S,co,zD);sq.poser(21+i,co,W,pm);sq.poser(23+i,W,V().copy(W).addScaledVector(hd,.1),pn);
    if(api.mesure){(api.points??=[])[i]=[co.clone().sub(S),W.clone().sub(S),V().copy(hd),N.clone(),haut.clone(),face.clone()];const X=V().subVectors(W,S),g=x=>Math.round(x*100);api.mesure[i]={coude:Math.round(Math.acos(clamp(u.dot(fd),-1,1))*57.3),vrille:Math.round(Math.atan2(V().crossVectors(nd,N).dot(u),nd.dot(N))*-57.3*s),ep:[g(S.x),g(S.y),g(S.z)],m:[g(M.x),g(M.y),g(M.z)],buste:[g(X.dot(haut)),g(X.dot(ext)),g(X.dot(face))],paume:Math.round(c.p*57.3),poignet:Math.round(c.f*57.3),leve:Math.round(Math.asin(clamp(u.dot(haut),-1,1))*57.3),ecart:+V().copy(W).addScaledVector(hd,MAIN).distanceTo(M).toFixed(3)};}}
  const mA=new THREE.Matrix4(),d3=V(),e3=V();const api={g,planche,givre:.2,mat:0,habiller(t){const f=(i,h,k=1)=>{C.setHex(h);col.set([C.r*k,C.g*k,C.b*k],i*3);};f(0,t.veste);f(1,t.bande);f(2,t.pant);f(3,0x14161a);f(4,t.casque);f(5,0x1d2026);f(6,t.botte);f(7,0x0a0a0c);f(8,t.verre);f(9,0xc58a68);f(10,t.sac??0x191c21);api.mat=t.mat||0;if(tex)mo.gl.deleteTexture(tex);tex=mo.tex(dessinPlanche(t),{aniso:1});},
    // ce que le moteur doit dessiner
    rendu(){mP.copy(sq.monde(g,mo.O));return{os:sq.ecrire(g,mo.O),col,objets:[[planche,mP]],tex,givre:api.givre,mat:api.mat,centre:V(0,.72,0).applyQuaternion(g.quaternion).add(g.position)};},
    // état de pose (tout est amorti dans le temps). l0, l1 : place des mains libres, comptée depuis l'épaule (vers le haut du buste, vers l'extérieur, vers l'avant) ; m0, m1 : point tenu ou touché. rx, ry, rz : la planche pivote sous le corps ; p0, p1 : la main tient la planche
    p:{acc:.35,tw:.35,pen:0,av:0,regard:1,l0:V(-.14,.27,.42),l1:V(-.26,.42,.12),m0:V(.2,.9,-.6),m1:V(.2,.9,.6),cambre:0,rx:0,ry:0,rz:0,p0:0,p1:0,tete:0,bas:0,n0:V(0,-1,0),n1:V(0,-1,0),d0:V(0,0,-1),d1:V(0,0,1)},poignet:[{},{}],dt:0,pesanteur:V(0,-1,0),qT:new THREE.Quaternion(),
    viser(c,k,dt){const p=api.p;for(const n of['acc','tw','pen','av','regard','cambre','rx','ry','rz','p0','p1','tete','bas'])p[n]=amorti(p[n],c[n]??0,n==='p0'||n==='p1'?k*.75:k,dt);p.l0.lerp(c.l0,1-Math.exp(-k*dt));p.l1.lerp(c.l1,1-Math.exp(-k*dt));for(const n of['m0','m1'])if(c[n])p[n].lerp(c[n],p[n==='m0'?'p0':'p1']<.06?1:1-Math.exp(-k*1.6*dt));for(const n of['n0','n1','d0','d1'])if(c[n])p[n].lerp(c[n],1-Math.exp(-14*dt));api.dt=dt;},
    // bouts de sangle : de petites chaînes accrochées au buste, que l'air retient quand le rider avance
    sangles(dt,air=6){sq.monde(g,e3.set(0,0,0));mA.copy(mG).multiply(sq.m[1]).multiply(sq.inv[1]);const n=Math.max(1,Math.ceil(dt*120)),h=dt/n,buste=V().setFromMatrixPosition(mW.multiplyMatrices(mG,sq.m[1])),haut=V(0,.36,0).applyMatrix4(mW);liens.forEach((l,k)=>{const a=d3.copy(l.a).applyMatrix4(mA).clone();if(l.neuf||l.q[0].distanceToSquared(a)>4){for(let i=0;i<4;i++){l.q[i].copy(a);l.q[i].y-=SG*i;l.q[i].v=V();}l.neuf=false;}
        const a0=l.q[0].clone();for(let s=1;s<=n;s++){l.q[0].lerpVectors(a0,a,s/n);for(let i=1;i<4;i++){const q=l.q[i],v=q.v,t=api.temps*(17+k*4)+i*1.9+k;v.y-=9.8*h;const f=Math.exp(-air*h);v.multiplyScalar(f);const vv=api.vite||0;v.x+=Math.sin(t)*vv*h*3.2;v.y+=Math.cos(t*1.31)*vv*h*3.6;v.z+=Math.sin(t*.83+2)*vv*h*2.6;q.old=q.old||V();q.old.copy(q);q.addScaledVector(v,h);}
          for(let r=0;r<4;r++)for(let i=1;i<4;i++){const p=l.q[i-1],q=l.q[i];e3.subVectors(q,p);const L=e3.length()||1e-6,c=(L-SG)/L;if(i===1)q.addScaledVector(e3,-c);else{q.addScaledVector(e3,-c*.5);p.addScaledVector(e3,c*.5);}
            const u=haut.clone().sub(buste),w=q.clone().sub(buste),z=clamp(w.dot(u)/u.lengthSq(),0,1);e3.copy(buste).addScaledVector(u,z);w.copy(q).sub(e3);const D=w.length(),R=.185;if(D<R&&D>1e-5)q.addScaledVector(w,(R-D)/D);}
          for(let i=1;i<4;i++)l.q[i].v.subVectors(l.q[i],l.q[i].old).divideScalar(h).clampLength(0,40);}
        mA.copy(mG).invert();for(let i=0;i<4;i++)l.p[i].copy(l.q[i]).applyMatrix4(mA);mA.copy(mG).multiply(sq.m[1]).multiply(sq.inv[1]);const f=e3.set(0,0,1).transformDirection(sq.m[1]).clone();for(let i=0;i<3;i++)sq.poser(13+k*3+i,l.p[i],l.p[i+1],f);});},
    temps:0,vite:0,
    poser(){const p=api.p;api.qT.setFromEuler(eT.set(p.rx,p.ry,p.rz,'YXZ'));qI.copy(api.qT).invert();qD.identity().slerp(qI,.5);const R=v=>v.applyQuaternion(qI);
      const hh=lerp(.9,.47,p.acc),h0=V(-.05-.13*p.acc+p.pen*.05,hh,p.av*.17),pied=V(0,yC,0),hip=h0.clone().sub(pied).applyQuaternion(qD).add(pied);
      const dir=R(V(.16+.5*p.acc-p.cambre*.7,1,-.1+p.av*.55).normalize()),fa=a=>R(V(Math.cos(a),0,-Math.sin(a))),ax=a=>R(V(-Math.sin(a),0,-Math.cos(a)));
      const f0=fa(p.tw*.45),f1=fa(p.tw),a0=ax(p.tw*.45),a1=ax(p.tw),d2=dir.clone().add(R(V(.1*p.acc-.35*p.cambre,0,-.03))).normalize(),taille=V(),cou=V(),eps=[V(),V()];
      const mains=[p.m0,p.m1];
      // le buste se penche jusqu'à ce que la main atteigne vraiment la planche
      const dir0=dir.clone(),d20=d2.clone(),fo=V(),ga=V(),place=()=>{taille.copy(hip).addScaledVector(dir,.17);cou.copy(taille).addScaledVector(d2,.34);qP.setFromUnitVectors(d20,d2);fo.copy(f1).addScaledVector(d20,-f1.dot(d20)).normalize().applyQuaternion(qP);ga.crossVectors(d2,fo);for(const i of[0,1])eps[i].copy(taille).addScaledVector(d2,EY).addScaledVector(ga,i?-EX:EX).addScaledVector(fo,.02);},tient=Math.max(p.p0,p.p1);
      if(tient>.002)for(let n=0;n<6;n++){place();const i=p.p1>p.p0?1:0,v=mains[i].clone().sub(eps[i]),l=v.length();if(l<=PO)break;const f=(l-PO)*2.1;v.divideScalar(l);dir.addScaledVector(v,f*.8).normalize();d2.addScaledVector(v,f).normalize();}
      const pl=smooth(0,.92,tient);tourne(dir0,dir,pl,0);tourne(d20,d2,pl,1);place();// il se penche et se redresse sans à-coup
      sq.poser(0,hip,taille,f0);sq.poser(1,taille,cou,fo);// buste : d2 vers le haut, fo vers l'avant, ga vers la gauche ; quand il se penche, il bascule sans pivoter sur lui-même
      const haut=R(V(0,.75,0)),th=cou.clone().addScaledVector(d2,.045),up=d2.clone().multiplyScalar(.4).add(haut).normalize(),t=p.tete,vx=.35,vz=-1.05*p.regard,vis=R(V(vx*Math.cos(t)+vz*Math.sin(t),-.12-p.bas,vz*Math.cos(t)-vx*Math.sin(t)));sq.poser(2,th,th.clone().addScaledVector(up,.25),vis);
      for(const i of[0,1]){const s=i?-1:1,z=i?.27:-.27,o=i?-.12:.26;
        const orteil=V(Math.cos(o),0,-Math.sin(o)),che=V(-.045,yC,z),h=hip.clone().addScaledVector(a0,s*HX),ge=V();genou(h,che,C1,C2,V(1,.15,i?.32:-.42),ge);
        sq.poser(7+i,h,ge,V(1,.3,0));sq.poser(9+i,ge,che,V(1,.2,0));sq.poser(11+i,che.clone().addScaledVector(orteil,-.02),che.clone().addScaledVector(orteil,.15).add(V(0,-.06,0)),V(0,1,0));
        poserBras(i,eps[i],eps[i].clone().addScaledVector(d2,(i?p.l1:p.l0).x).addScaledVector(ga,(i?p.l1:p.l0).y*s).addScaledVector(fo,(i?p.l1:p.l0).z).lerp(mains[i],i?p.p1:p.p0),{n:p[i?'n1':'n0'],d:p[i?'d1':'d0'],w:i?p.p1:p.p0},d2,fo,ga,hip,cou,R);}}};
  api.habiller(tenue);api.poser();return api;}
// cibles des mains pour les grabs (planche : avant = -z, orteils = +x)
// rx > 0 : spatule vers le haut ; rz > 0 : carre des orteils vers le haut ; ry : planche tournée sous le corps
export const GRABS={
  indy:{nom:'Indy',l0:V(.14,.50,.04),m1:V(.175,.075,.05),n1:V(-1,-.1,0),d1:V(-.12,-1,0),p1:1,acc:.98,tw:.35,rz:.42,ry:-.3,rx:.12,tete:.1,bas:.2},
  methode:{nom:'Méthode',m0:V(-.172,.075,-.1),n0:V(1,-.1,0),d0:V(.12,-1,0),l1:V(.14,.48,.08),p0:1,acc:.9,tw:1.1,cambre:1.2,rz:-.8,ry:.5,rx:.1,tete:.25},
  nose:{nom:'Nose grab',m0:V(.03,.175,-.79),n0:V(0,-.62,.78),d0:V(0,-.78,-.62),l1:V(.18,.48,.0),p0:1,acc:.95,tw:.2,av:-.35,rx:.55,rz:.08,bas:.25},
  tail:{nom:'Tail grab',l0:V(.14,.48,.14),m1:V(.03,.175,.79),n1:V(0,-.62,-.78),d1:V(0,-.78,.62),p1:1,acc:.95,tw:.05,av:.35,rx:-.55,rz:.08,bas:.1}};

// ================== LOUP ==================
export function creerLoup(mo){
  const g=new THREE.Object3D(),h=[0,0,1],u=[0,1,0],os=[[[0,.75,-.42],[0,.77,-.12],u],[[0,.77,-.12],[0,.76,.18],u],[[0,.76,.18],[0,.77,.36],u],[[0,.8,.34],[0,.98,.56],u],[[0,.99,.58],[0,.95,.88],u],[[0,.77,-.48],[0,.6,-.7],u],[[0,.6,-.7],[0,.36,-.8],u]];
  for(const s of[1,-1])os.push([[s*.09,.7,.29],[s*.1,.45,.22],h],[[s*.1,.45,.22],[s*.1,.17,.27],h],[[s*.1,.17,.27],[s*.1,.045,.3],h]);// 7-12
  for(const s of[1,-1])os.push([[s*.09,.71,-.37],[s*.11,.46,-.27],h],[[s*.11,.46,-.27],[s*.1,.24,-.48],h],[[s*.1,.24,-.48],[s*.1,.045,-.43],h]);// 13-18
  const sq=new Os(os);
  for(const s of[1,-1]){const I=new THREE.Matrix4();fondre(new THREE.SphereGeometry(.0128,12,8).translate(s*.05,1.012,.715),I,{c:4,t:[.62,.30,.04],r:.1,n:0,e:.5});fondre(new THREE.SphereGeometry(.0062,8,6).translate(s*.0545,1.013,.7245),I,{c:4,t:[.004,.004,.004],r:.1,n:0,e:0});}
  const oeil=versModele(mo),mO=new THREE.Matrix4();
  const jambe=(o0,h,pied,arr,recule)=>{const po=pied.clone().add(V(0,.125,arr?-.05-recule*.06:-.03-recule*.07)),k=V();genou(h,po,arr?.272:.262,arr?.305:.286,V(0,arr?.1:0,arr?1:-1),k);sq.poser(o0,h,k,V(0,0,1));sq.poser(o0+1,k,po,V(0,0,1));sq.poser(o0+2,po,pied,V(0,0,1));};
  g.scale.setScalar(1.12);
  return{g,phase:0,rendu(){return{os:sq.ecrire(g,mo.O),g:mo.loup,objets:[[oeil,sq.attache(4,g,mo.O,mO)]],centre:V(0,.62,0).add(g.position)};},
    galoper(dt,v){this.phase+=dt*(2.1+v*.095)*Math.PI*2*.55;const f=this.phase,am=clamp(v/12,.35,1),fl=Math.sin(f)*.07*am,bob=Math.sin(f+.9)*.055*am;
      const by=.02+bob,bas=V(0,.75+by-fl*.9,-.42+fl*.5),b1=V(0,.8+by+fl*.7,-.12),b2=V(0,.78+by+fl*.4,.18),b3=V(0,.775+by-fl*.5,.36-fl*.5);sq.poser(0,bas,b1,V(0,1,0));sq.poser(1,b1,b2,V(0,1,0));sq.poser(2,b2,b3,V(0,1,0));
      const n0=b3.clone().add(V(0,.025,-.02)),n1=n0.clone().add(V(0,.11-bob*.6,.26));sq.poser(3,n0,n1,V(0,1,0));sq.poser(4,n1.clone().add(V(0,.01,.02)),n1.clone().add(V(0,-.055-fl*.3,.33)),V(0,1,0));
      const q0=bas.clone().add(V(0,.02,-.06)),q1=q0.clone().add(V(Math.sin(f*.5)*.04,.0-fl*1.4,-.29)),q2=q1.clone().add(V(Math.sin(f*.5-.6)*.05,-.05-fl,-.25));sq.poser(5,q0,q1,V(0,1,0));sq.poser(6,q1,q2,V(0,1,0));
      [[7,1,0,3.4],[10,-1,0,2.75],[13,1,1,.35],[16,-1,1,-.3]].forEach(([o,s,arr,dec])=>{const a=f+dec,cx=Math.cos(a),sn=Math.sin(a),pied=V(s*.095,.045+Math.max(0,sn)*.27*am,(arr?-.38:.33)-cx*.36*am),h=arr?V(s*.09,bas.y-.03,bas.z+.05):V(s*.09,b3.y-.07,b3.z-.07);jambe(o,h,pied,arr,Math.max(0,sn));});},
    hurler(t){const r=Math.sin(t*1.7)*.02,b=V(0,.3,-.26),b1=V(0,.44,-.07),b2=V(0,.6,.1),b3=V(0,.75,.2);sq.poser(0,b,b1,V(0,.6,-.8));sq.poser(1,b1,b2,V(0,.6,-.8));sq.poser(2,b2,b3,V(0,.6,-.8));const n1=V(0,1.0+r,.27);sq.poser(3,b3,n1,V(0,.3,-1));sq.poser(4,n1.clone().add(V(0,.02,0)),V(0,1.3+r,.42),V(0,.4,-1));
      sq.poser(5,V(0,.24,-.36),V(.05,.07,-.58),V(0,1,0));sq.poser(6,V(.05,.07,-.58),V(.16,.05,-.82),V(0,1,0));
      for(const[o,s]of[[7,1],[10,-1]])jambe(o,V(s*.09,.62,.17),V(s*.085,.045,.22),0,0);for(const[o,s]of[[13,1],[16,-1]])jambe(o,V(s*.11,.3,-.24),V(s*.15,.045,-.02),1,0);}};
}
