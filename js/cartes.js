// Les trois pistes fixes : deux courses (Glacier, Forêt) et le half-pipe. monde.js s'en sert à la place de la montagne sans fin.
// Une carte donne : axe(d), hauteur(x,d), col (colonnes du relief), lisiere (où commencent les sapins), decor(c,k,O), depart, arrivee.
import * as THREE from 'three';
import {clamp,lerp,smooth,V,bruit,fbm} from './outils.js';

// ---------- tables à 1 m, relues en courbe lisse ----------
const D0=-430,lit=(t,d)=>{const x=d-D0,n=t.length;if(x<1)return t[1];if(x>n-3)return t[n-3];const i=x|0,f=x-i,a=t[i-1],b=t[i],c=t[i+1],e=t[i+2];return b+.5*f*(c-a+f*(2*a-5*b+4*c-e+f*(3*(b-c)+e-a)));};
const table=(n,f)=>{const t=new Float32Array(n);for(let i=0;i<n;i++)t[i]=f(D0+i,i);return t;};
const entre=(l,d)=>{if(d<=l[0][0])return l[0][1];for(let i=1;i<l.length;i++)if(d<l[i][0])return lerp(l[i-1][1],l[i][1],smooth(l[i-1][0],l[i][0],d));return l[l.length-1][1];};
const QUEUE=[46,51,57,64,73,85,100,120,145,175,210,250],miroir=t=>[...t.slice(1).reverse().map(v=>-v),...t];

// ---------- petites pièces de décor ----------
const coul=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b];},M=(c,t,r=.8,n=0,e=0)=>({c,t,r,n,e});
const mNoir=M(4,[.022,.024,.028],.5),mBlanc=M(4,[.86,.88,.90],.5),mRouge=M(4,coul(0xd8281c),.5),mBleu=M(4,coul(0x1b5fc4),.45),mJaune=M(4,coul(0xf2b01c),.5),mOrange=M(4,coul(0xf0561c),.6),mGris=M(4,[.16,.17,.19],.45),mAcier=M(8,[.75,.79,.84],.28),mVerre=M(6,[.05,.07,.09],.08),mGlace=M(6,[.42,.66,.86],.12),mEcorce=M(3,[1.5,1.25,1.05],.95,.8),mBois=M(0,[1.5,1.2,.85]),mNeige=M(5,[1,1,1]),mFeu=M(4,[1,.55,.18],.8,0,1);
const COUL={rouge:mRouge,bleu:mBleu,jaune:mJaune,noir:mNoir,orange:mOrange,blanc:mBlanc};
const boite=(l,h,p,x=0,y=0,z=0)=>new THREE.BoxGeometry(l,h,p).translate(x,y,z),tube=(r,h,n=8)=>new THREE.CylinderGeometry(r,r,h,n);
// un mot en relief : dessiné, puis découpé en bandes de pixels (rectangles fondus de haut en bas)
const mots={};function lettres(mot,ht){const cle=mot+ht;if(mots[cle])return mots[cle];const cv=document.createElement('canvas'),N=44,g=cv.getContext('2d',{willReadFrequently:true}),police='italic 900 '+N+'px "Arial Narrow",Arial,sans-serif';g.font=police;const W=Math.ceil(g.measureText(mot).width)+8;cv.width=W;cv.height=N+8;g.font=police;g.textBaseline='middle';g.fillStyle='#fff';g.fillText(mot,4,N/2+5);const d=g.getImageData(0,0,W,cv.height).data,k=ht/N,P=[],I=[];let ouverts=new Map();const clore=(r,y)=>{const n=P.length/3,x0=(r.a-W/2)*k,x1=(r.b-W/2)*k,y0=(cv.height/2-r.y)*k,y1=(cv.height/2-y)*k;P.push(x0,y1,0,x1,y1,0,x0,y0,0,x1,y0,0);I.push(n,n+1,n+2,n+1,n+3,n+2);};
  for(let y=0;y<=cv.height;y++){const ici=new Map();if(y<cv.height)for(let x=0;x<W;){while(x<W&&d[(y*W+x)*4+3]<128)x++;const a=x;while(x<W&&d[(y*W+x)*4+3]>=128)x++;if(x>a){const c=a+'_'+x;ici.set(c,ouverts.get(c)||{a,b:x,y});}}for(const[c,r]of ouverts)if(!ici.has(c))clore(r,y);ouverts=ici;}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();q.larg=W*k;return mots[cle]=q;}

// outils de pose, donnés par monde.js : O = {base, poser, monde2, hauteur, axe, capAxe, tremplin, rail, chalet, fanion}
const qy=a=>new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-a);
function arche(c,O,d,mot,l,mat){const x=O.axe(d),al=O.capAxe(d),y=O.hauteur(x,d),q=qy(al),P=[];for(let i=0;i<=30;i++){const t=i/30*Math.PI;P.push(V(-Math.cos(t)*l,Math.pow(Math.sin(t),.62)*7.4-.7,0));}
  const cu=new THREE.CatmullRomCurve3(P);O.poser(c,new THREE.TubeGeometry(cu,46,.62,14),mat,x,y,d,q);for(const s of[.10,.26,.74,.90]){const p=cu.getPointAt(s),t=cu.getTangentAt(s);O.poser(c,new THREE.TorusGeometry(.63,.06,6,20).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,0,1),t)).translate(p.x,p.y,p.z),mBlanc,x,y,d,q);}
  const g=lettres(mot,1.5),lp=Math.max(9,g.larg+1.6);O.poser(c,boite(lp,2.1,.16,0,5.35,.72),mNoir,x,y,d,q);O.poser(c,g.clone().translate(0,5.35,.81),mBlanc,x,y,d,q);O.poser(c,g.clone().rotateY(Math.PI).translate(0,5.35,.63),mBlanc,x,y,d,q);}
// damier posé sur la neige
function damier(c,O,d,l,rang=3){const al=O.capAxe(d),x0=O.axe(d),b=O.base('x',x0,d,al);for(const pair of[0,1]){const P=[],N=[],I=[];for(let j=0;j<rang;j++)for(let i=0;i<l*2;i++){if((i+j&1)!==pair)continue;const n=P.length/3;for(const[a,e]of[[0,0],[1,0],[0,1],[1,1]]){const q=O.monde2(b,(j+e)*.8,-l+(i+a));P.push(q.x-x0,O.hauteur(q.x,q.d)+.045-c.yr,-(q.d-d));N.push(0,1,0);}I.push(n,n+1,n+2,n+1,n+3,n+2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);O.poser(c,g,pair?mNoir:mBlanc,x0,c.yr,d);}}
// filet de sécurité : poteaux, câbles et mailles, le long du bord
function filet(c,O,d0,d1,cote,w,mat=mOrange){const P=[],I=[],bande=(a,b,h)=>{const n=P.length/3;P.push(a.x,a.y-h,a.z,b.x,b.y-h,b.z,a.x,a.y+h,a.z,b.x,b.y+h,b.z);I.push(n,n+1,n+2,n+1,n+3,n+2);},mont=(a,h,l)=>{const n=P.length/3;P.push(a.x,a.y,a.z-l,a.x,a.y,a.z+l,a.x,a.y+h,a.z-l,a.x,a.y+h,a.z+l);I.push(n,n+1,n+2,n+1,n+3,n+2);};let av=null;const xr=O.axe(d0),yr=O.hauteur(xr,d0);
  for(let d=d0;d<=d1+.01;d+=1){const x=O.axe(d)+cote*w,p=V(x-xr,O.hauteur(x,d)-yr,-(d-d0));if((d-d0)%4<.5)O.poser(c,tube(.045,2.3,6).translate(0,.95,0),mGris,x,p.y+yr,d);if(av)for(const h of[.18,.5,.82,1.14,1.46,1.78])bande(av.clone().setY(av.y+h),p.clone().setY(p.y+h),h>1.7||h<.2?.045:.022);mont(p,1.8,.018);if(av)mont(av.clone().lerp(p,.5),1.8,.012);av=p;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();O.poser(c,g,mat,xr,yr,d0);}
function panneau(c,O,d,cote,w,mot,mat){const x=O.axe(d)+cote*w,al=O.capAxe(d)-cote*.38,y=O.hauteur(x,d),q=qy(al),g=lettres(mot,.95),l=g.larg+.9;O.poser(c,boite(l,1.35,.07,0,1.12,0),mat,x,y,d,q);O.poser(c,g.clone().translate(0,1.12,.05),mBlanc,x,y,d,q);for(const s of[-1,1])O.poser(c,tube(.05,2.1,6).translate(s*(l/2-.2),.8,-.09),mGris,x,y,d,q);}
// porte de boardercross : deux fanions triangulaires tendus entre un grand et un petit piquet
function porte(c,O,d,u,l,nom){const al=O.capAxe(d),x=O.axe(d)+u,o=O.base('porte',x,d,al),mat=COUL[nom];o.La=l;o.Lo=.5;o.dessus=()=>-1e9;for(const s of[-1,1]){const q=O.monde2(o,0,s*(l/2+.5)),y=O.hauteur(q.x,q.d)-.12;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-s*.5,.32,0,s*.5,.32,0,s*.5,2.0,0,-s*.5,.95,0],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();O.poser(c,g,mat,q.x,y,q.d,qy(al));O.poser(c,tube(.03,2.35,6).translate(s*.5,1.1,0),mNoir,q.x,y,q.d,qy(al));O.poser(c,tube(.03,1.3,6).translate(-s*.5,.55,0),mNoir,q.x,y,q.d,qy(al));}
  c.objets.push(o);}
// tronc couché en travers : il faut le sauter
function travers(c,O,d,u,l){const al=O.capAxe(d),x=O.axe(d)+u,o=O.base('travers',x,d,al),r=.34;o.La=l;o.Lo=.8;o.dessus=()=>-1e9;const a=O.monde2(o,0,-l/2),b=O.monde2(o,0,l/2),pa=V(a.x-x,O.hauteur(a.x,a.d)+r*.72,-(a.d-d)),pb=V(b.x-x,O.hauteur(b.x,b.d)+r*.72,-(b.d-d)),lo=pa.distanceTo(pb),dir=pb.clone().sub(pa).normalize(),mi=pa.clone().add(pb).multiplyScalar(.5),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),dir),yr=mi.y;o.y0=yr+r;o.haut=yr+r;
  O.poser(c,new THREE.CylinderGeometry(r,r*1.12,lo,14,6),{...mEcorce,k:2,l:lo*.5},x+mi.x,yr,d-mi.z,q);for(const e of[-1,1])O.poser(c,new THREE.CircleGeometry(e<0?r*1.12:r,14).rotateX(e*-Math.PI/2).translate(0,e*(lo/2+.004),0),{...mBois,k:.7,l:.7},x+mi.x,yr,d-mi.z,q);
  O.poser(c,new THREE.CylinderGeometry(r*.8,r*.8,lo*.94,10,4,false).translate(0,0,0),mNeige,x+mi.x,yr+r*.33,d-mi.z,q);for(let i=0;i<4;i++){const s=(i+.6)/4.4-.5;O.poser(c,new THREE.CylinderGeometry(.03,.07,.55,6).translate(0,.45,0).rotateX(i&1?.7:-.9).rotateZ(Math.PI/2*(i%3-1)).translate(0,s*lo,0),mEcorce,x+mi.x,yr,d-mi.z,q);}
  c.objets.push(o);}
function bloc(c,O,d,u,r,grain=1){const x=O.axe(d)+u,y=O.hauteur(x,d),g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),e=p.getZ(i),k=.80+.34*bruit(a*2.1+grain*7+20,e*2.1+b*3+20);p.setXYZ(i,a*k*r,b*k*r*1.05,e*k*r);}g.computeVertexNormals();O.poser(c,g,mGlace,x,y+r*.42,d,qy(grain*1.7));O.poser(c,new THREE.SphereGeometry(r*.8,12,6,0,6.283,0,1.05).scale(1,.42,1).translate(0,r*.70,0),mNeige,x,y+r*.42,d);c.arbres.push({x,d,r:r*.92,h:r*1.55,y,roc:true,nom:'Bloc de glace !'});}
// dameuse à l'arrêt : chenilles, lame, cabine vitrée, gyrophare
function dameuse(c,O,d,u,tour=0){const al=O.capAxe(d)+tour,x=O.axe(d)+u,y=O.hauteur(x,d)-.05,g0=O.base('x',x,d,al),h=(s,w)=>{const q=O.monde2(g0,s,w);return O.hauteur(q.x,q.d);},tan=(h(2,0)-h(-2,0))/4,q=qy(al).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.atan(tan))),p=(g,m)=>O.poser(c,g,m,x,y,d,q),z=Math.PI/2;
  for(const s of[-1,1]){p(boite(1.15,.62,3.9,s*1.32,.55,0),mNoir);for(const e of[-1,1])p(new THREE.CylinderGeometry(.42,.42,1.15,14).rotateZ(z).translate(s*1.32,.55,e*1.95),mNoir);for(let i=-7;i<=7;i++)p(boite(1.2,.09,.07,s*1.32,.90,i*.28),mAcier);p(boite(1.22,.10,4.3,s*1.32,1.06,.05),mRouge);}
  p(boite(1.9,.75,3.6,0,1.15,.15),mRouge);p(boite(2.3,.7,1.5,0,1.6,1.15),mRouge);p(boite(2.05,.12,1.3,0,2.0,1.15),mNoir);p(boite(1.95,.42,1.7,0,1.62,-.55),mRouge);p(boite(1.90,.98,1.55,0,2.28,-.55),mVerre);p(boite(2.0,.14,1.75,0,2.82,-.55),mRouge);for(const a of[-1,1])for(const e of[-1.3,.22])p(boite(.09,1.0,.09,a*.93,2.28,e),mRouge);
  p(tube(.10,.18,10).translate(.6,2.98,-.3),M(4,[1,.45,.08],.4,0,1));for(const a of[-1,1])p(new THREE.CylinderGeometry(.12,.12,.08,12).rotateX(z).translate(a*.6,1.72,-1.44),mBlanc);
  p(boite(4.3,1.05,.10,0,.75,-3.05).rotateX(.0),mJaune);p(boite(4.3,.12,.30,0,.24,-3.12),mAcier);for(const a of[-1,1]){p(boite(.7,1.05,.10,a*2.3,.75,-3.25).rotateY(0),mJaune);p(boite(.14,.14,1.5,a*.7,.7,-2.4),mNoir);}p(boite(4.2,.45,.8,0,.38,2.75),mNoir);p(lettres('PISTES',.42).clone().rotateY(z).translate(.985,1.18,.35),mBlanc);p(lettres('PISTES',.42).clone().rotateY(-z).translate(-.985,1.18,.35),mBlanc);
  for(const s of[-2.4,-.8,.8,2.2]){const e=O.monde2(g0,s,0);c.arbres.push({x:e.x,d:e.d,r:1.95,h:3,y,roc:true,nom:'Dameuse !'});}}
function torche(c,O,d,u){const x=O.axe(d)+u,y=O.hauteur(x,d);O.poser(c,tube(.045,2.1,7).translate(0,.95,0),mBois,x,y,d);O.poser(c,new THREE.CylinderGeometry(.10,.06,.24,9).translate(0,2.0,0),mNoir,x,y,d);O.poser(c,new THREE.ConeGeometry(.115,.52,9).translate(0,2.38,0),mFeu,x,y,d);O.poser(c,new THREE.SphereGeometry(.12,9,7).translate(0,2.14,0),mFeu,x,y,d);c.feux=c.feux||[];c.feux.push({x,y:y+2.4,d});}
function drapeau(c,O,d,u,mat,h=5.2){const x=O.axe(d)+u,y=O.hauteur(x,d)-.2,g=new THREE.PlaneGeometry(.95,h*.74,4,12),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getY(i)/(h*.74)+.5),b=(p.getX(i)+.475)/.95;p.setX(i,b*(.95-.25*(1-t))+.06);p.setZ(i,Math.sin(b*3+t*5)*.10*b);p.setY(i,h*.2+t*h*.74);}g.computeVertexNormals();const q=qy(.35*Math.sign(-u||1));O.poser(c,g,mat,x,y,d,q);O.poser(c,tube(.035,h,7).translate(0,h/2,0),mGris,x,y,d,q);}

// ---------- fabrique d'une piste de course ----------
// apex : extrémités des virages [d, x] ; pentes : [d, pente] ; vagues : [d, nombre, longueur, hauteur] ; bosses : [d, longueur, hauteur] ; marches : [d, longueur, dénivelé]
function pisteCourse(o){const n=o.L+1100-D0|0,w=o.w,ax=table(n,d=>entre(o.apex,d));let cum=0;const de=table(n,d=>{const v=cum;cum+=entre(o.pentes,d+.5);return v;}),de0=lit(de,0);
  const ba=table(n,d=>clamp((lit(ax,d+11)+lit(ax,d-11)-2*lit(ax,d))/121/.021,-1.25,1.25));
  const relief=table(n,d=>{let y=0;for(const[a,m,l,h]of o.vagues||[])if(d>a&&d<a+m*l){const t=(d-a)/l;y+=h*(1-Math.cos(t*6.28319))*.5*Math.min(1,t*1.2,(m-t)*1.2);}for(const[a,l,h]of o.bosses||[])if(d>a&&d<a+l)y+=h*Math.sin((d-a)/l*Math.PI)**2;for(const[a,l,h]of o.marches||[])y-=h*smooth(a,a+l,d);return y;});
  const colA=[0,1.5,3,4.5,6,7.5,9,10.2,11.4,12.4,13.2,14,14.8,15.8,17].map(v=>v*w/12.5),colB=[19,21.5,24.5,28,32,37],T=[...colA,...colB,...QUEUE],Hb=o.releve||3.4;
  const carte={...o,course:true,large:w,lisiere:w+(o.marge||8),col:miroir(T),axe:d=>lit(ax,d),pente:d=>entre(o.pentes,d),
    hauteur(x,d){const u=x-lit(ax,d),a=Math.abs(u),b=lit(ba,d),r=lit(relief,d);let y=de0-lit(de,d)+.7*Math.min(1,a/w)**2;
      // virage relevé : la neige monte vers l'extérieur
      const e=-Math.sign(b)*u,B=Math.abs(b);if(B>.02)y+=B*(Hb*Math.pow(smooth(-w*.55,w+2.5,e),1.35)-.5*smooth(0,w,-e));
      y+=r*(1-smooth(w-.5,w+6,a));const m=(a-w-1.3)/1.05;y+=.75*Math.exp(-m*m);// bourrelet de neige au bord
      if(a>w+2){const t=a-w-2,q=Math.min(t,95);y+=o.cote*t+q*q*(o.flanc||.0050)+(t>95?(t-95)*.9:0);if(t>9)y+=(fbm(x*.013+o.g,d*.013,4)-.5)*Math.min(t-9,130)*.8;}
      const k=lerp(.16,1,smooth(w,w+12,a));return y+((bruit(x*.045+o.g,d*.045)-.5)*1.5+(bruit(x*.13+5,d*.11)-.5)*.32)*k;},
    decor(c,k,O){const L=O.L,ici=d=>Math.floor(d/L)===k;for(const e of o.pieces){const[t,d,u,...p]=e;if(!ici(d))continue;const x=O.axe(d)+(u||0),al=O.capAxe(d);
        if(t==='tremplin')O.tremplin(c,x,d,al,p[0],p[1],p[2],COUL[p[3]||'rouge']);else if(t==='rail')O.rail(c,x,d,al,p[0],p[1]);else if(t==='chalet')O.chalet(c,x,d,al+(p[1]||0),!!p[0]);else if(t==='travers')travers(c,O,d,u,p[0]);else if(t==='bloc')bloc(c,O,d,u,p[0],d%7);else if(t==='porte')porte(c,O,d,u,p[0],p[1]);else if(t==='dameuse')dameuse(c,O,d,u,p[0]);else if(t==='panneau')panneau(c,O,d,Math.sign(u),Math.abs(u),p[0],COUL[p[1]]);}
      const D=k*L;if(ici(o.depart+11))arche(c,O,o.depart+11,'DÉPART',w+1.6,COUL[o.teinte]);if(ici(o.arrivee)){arche(c,O,o.arrivee,'ARRIVÉE',w+1.6,mNoir);damier(c,O,o.arrivee,w-.5|0);}
      // filets à l'extérieur des virages, drapeaux aux lignes droites, torches la nuit
      for(let d=D+2;d<D+L-6;){const b=lit(ba,d);if(d>o.depart+20&&d<o.arrivee+70&&Math.abs(b)>.42){let f=d;while(f<D+L-3&&Math.abs(lit(ba,f))>.42)f+=4;const s=-Math.sign(b);if(f-d>=8)filet(c,O,d,Math.min(f,D+L-3),s,w+2.7);d=f+4;}else d+=4;}
      if(o.torches)for(let d=Math.ceil((D+3)/o.torches)*o.torches;d<D+L-3;d+=o.torches)if(d>4&&d<o.arrivee+60)for(const s of[-1,1])torche(c,O,d,s*(w+1.9));
      for(const f of[o.depart-3,o.depart+16,o.arrivee-24,o.arrivee-12,o.arrivee+12,o.arrivee+30])if(ici(f))for(const s of[-1,1])drapeau(c,O,f,s*(w+3.6),f%2?mRouge:COUL[o.teinte]);}};
  return carte;}

// ---------- 1. Glacier : large, rapide, en plein soleil ----------
const glacier=pisteCourse({cle:'glacier',nom:'Glacier',g:31,L:1900,w:12.5,cote:.10,marge:16,foret:46,ciel:'soleil',teinte:'bleu',depart:10,arrivee:1812,releve:3.6,
  apex:[[-430,0],[150,0],[270,62],[395,-10],[515,56],[700,56],[820,-22],[945,46],[1070,-24],[1250,-24],[1370,44],[1490,-14],[1590,20],[2000,20],[4000,20]],
  pentes:[[-430,.10],[14,.06],[24,.60],[52,.52],[78,.27],[150,.30],[500,.30],[540,.37],[690,.36],[760,.29],[1060,.30],[1100,.38],[1240,.36],[1330,.29],[1590,.32],[1800,.27],[1850,.10],[1930,-.05],[2100,.12],[4000,.25]],
  vagues:[[74,6,9,.85],[886,4,10,.9],[1402,5,9.5,.9]],bosses:[[1290,26,1.5]],marches:[[1010,9,3.2]],
  pieces:[['porte',190,-2,9,'bleu'],['porte',270,3,9,'rouge'],['porte',350,0,9,'bleu'],['porte',455,2,9,'rouge'],['bloc',318,6,1.2],['bloc',423,-6.5,1.3],['bloc',428,-3.6,.9],
    ['tremplin',548,0,13,20,2.49,'jaune'],['panneau',540,16.5,'GLACIER','bleu'],['tremplin',642,0,12,20,2.15,'rouge'],['panneau',634,-16.5,'POUDREUSE','rouge'],
    ['bloc',746,5.5,1.3],['bloc',751,8.4,1.0],['bloc',782,-4,1.2],['porte',820,-3,9,'rouge'],['bloc',868,1.2,1.1],['porte',945,3,9,'bleu'],['porte',1070,-3,9,'rouge'],
    ['tremplin',1104,-6.4,12,11,2.06,'bleu'],['tremplin',1104,6.6,11,9,3.01,'jaune'],['dameuse',1168,7.2,.35],['tremplin',1209,0,13,20,2.67,'rouge'],['panneau',1196,-16.5,'POUDREUSE','bleu'],
    ['bloc',1336,-5,1.2],['bloc',1342,-8,1.4],['porte',1370,3,9,'bleu'],['bloc',1466,5,1.2],['bloc',1470,2.2,.9],['porte',1492,-3,9,'rouge'],
    ['bloc',1552,-1,1.4],['tremplin',1622,0,14,20,2.84,'jaune'],['tremplin',1720,0,12,20,2.24,'rouge'],['panneau',1764,16.5,'DERNIÈRE LIGNE','noir']]});

// ---------- 2. Forêt : étroite, tortueuse, au soleil couchant, entre les sapins ----------
const foret=pisteCourse({cle:'foret',nom:'Forêt',g:77,L:1800,w:10.5,cote:.16,flanc:.0062,marge:4.5,foret:82,serre:.22,ciel:'couchant',teinte:'orange',torches:24,depart:10,arrivee:1712,releve:3.2,
  apex:[[-430,0],[110,0],[205,-46],[300,8],[390,-40],[480,14],[640,14],[730,64],[820,14],[905,62],[1080,62],[1170,8],[1260,58],[1345,10],[1500,10],[1590,-30],[1900,-30],[4000,-30]],
  pentes:[[-430,.10],[14,.06],[24,.58],[48,.50],[74,.28],[470,.29],[520,.35],[630,.33],[700,.28],[900,.29],[960,.36],[1070,.34],[1150,.28],[1350,.30],[1400,.35],[1500,.33],[1700,.28],[1750,.10],[1830,-.05],[2000,.12],[4000,.25]],
  vagues:[[1186,4,9,.8],[1604,6,9,.85]],bosses:[[250,22,1.2],[866,20,1.2]],marches:[[560,7,4.4],[1034,7,5.0]],
  pieces:[['travers',88,-3.2,9],['porte',150,-1,8,'orange'],['travers',226,3.6,9],['porte',300,1,8,'rouge'],['porte',392,-1,8,'orange'],
    ['travers',436,-2.6,10],['rail',496,-6.6,22,'tronc'],['tremplin',544,1,10,17,1.38,'orange'],
    ['chalet',650,-6.2,true],['porte',700,3,8,'rouge'],['travers',770,1.8,10],['porte',822,-1,8,'orange'],
    ['rail',984,6.4,22,'tronc'],['tremplin',1020,-1,9,17,1.2,'rouge'],['porte',1122,0,8,'orange'],['travers',1150,-3,9],
    ['porte',1262,1,8,'rouge'],['travers',1300,3,9],['chalet',1410,5.8,true],['tremplin',1478,-4.4,11,9,2.24,'jaune'],
    ['porte',1545,-1,8,'orange'],['travers',1570,2.4,10],['panneau',1666,13.6,'DERNIÈRE LIGNE','noir']],
  sapins:[[182,3.4,.75],[340,-3,.8],[362,4.5,.7],[610,5.5,.85],[618,-1,.7],[752,-4.6,.8],[792,5.2,.75],[930,-3.4,.85],[946,4.4,.7],[1090,2,.75],[1330,-4.6,.8],[1356,4.2,.75],[1522,5,.8],[1532,-4,.7]]});

// ---------- 3. Half-pipe ----------
// coupe en U repérée par la longueur d'arc a : fond plat, grand arc de cercle, puis quelques centimètres presque verticaux
export const PF=3.4,PR=6.5,PM=84*Math.PI/180,PB=.55,PUT=PF+PR*Math.sin(PM),PA=PF+PR*PM+PB,PU=PUT+PB*Math.cos(PM),PH=PR*(1-Math.cos(PM))+PB*Math.sin(PM);
export function profil(a,out={}){const s=a<0?-1:1,b=Math.min(Math.abs(a),PA);let u,y,f;if(b<PF){u=b;y=0;f=0;}else if(b<PF+PR*PM){f=(b-PF)/PR;u=PF+PR*Math.sin(f);y=PR*(1-Math.cos(f));}else{const t=b-PF-PR*PM;f=PM;u=PUT+t*Math.cos(PM);y=PR*(1-Math.cos(PM))+t*Math.sin(PM);}out.u=s*u;out.y=y;out.f=s*f;return out;}
export const arc=u=>{const s=u<0?-1:1,b=Math.abs(u);return s*(b<PF?b:b<PUT?PF+PR*Math.asin((b-PF)/PR):Math.min(PA,PF+PR*PM+(b-PUT)/Math.cos(PM)));};
const creuxPipe=b=>b<PF?0:b<PUT?PR-Math.sqrt(PR*PR-(b-PF)**2):b<PU?PR*(1-Math.cos(PM))+(b-PUT)*Math.tan(PM):PH;
const pipe=(()=>{const n=1700-D0|0,pt=[[-430,.10],[2,.12],[14,.33],[440,.33],[478,.10],[540,.02],[700,.10],[4000,.2]];let cum=0;const de=table(n,d=>{const v=cum;cum+=entre(pt,d+.5);return v;}),de0=lit(de,0),fond=d=>de0-lit(de,d);
  const as=[0,1.15,2.3,PF];for(let i=1;i<=15;i++)as.push(PF+PR*PM*i/15);as.push(PA);const us=[...as.map(a=>profil(a).u),PU+.03,PU+.45,PU+1.4,PU+3.2,PU+6,PU+10,PU+16,PU+26,PU+42,PU+70,PU+120,PU+190,PU+250];as.push(...us.slice(as.length).map(u=>PA+u-PU));us[us.length-1]=250;
  return{cle:'pipe',nom:'Half-pipe',pipe:true,g:53,ciel:'soleil',teinte:'rouge',depart:8,arrivee:430,L:430,lisiere:PU+17,foret:110,col:miroir(us),arcs:miroir(as),axe:()=>0,fond,pente:d=>entre(pt,d),
    hauteur(x,d){const a=Math.abs(x);let y=fond(d);if(a<PU){const k=1-smooth(478,540,d);return y+creuxPipe(a)*k;}
      y+=PH*(1-smooth(478,540,d));const t=a-PU;if(t<.6)return y+.05*Math.sin(d*.9);if(t>6){const q=Math.min(t-6,95);y+=.06*(t-6)+q*q*.0052+(t>101?(t-101)*.9:0);if(t>14)y+=(fbm(x*.013+53,d*.013,4)-.5)*Math.min(t-14,130)*.8;}
      return y+((bruit(x*.06+9,d*.06)-.5)*1.1+(bruit(x*.21,d*.2)-.5)*.22)*smooth(.6,7,t);},
    decor(c,k,O){const L=O.L,D=k*L,ici=d=>Math.floor(d/L)===k;for(let d=Math.ceil((D+2)/22)*22;d<D+L-2;d+=22)if(d>6&&d<476)for(const s of[-1,1])drapeau(c,O,d,s*(PU+2.3),(d/22&1)?mRouge:mNoir,4.2);
      for(const[d,s,m,q]of[[52,1,'POUDREUSE','rouge'],[96,-1,'SUPERPIPE','noir'],[164,1,'SUPERPIPE','bleu'],[208,-1,'POUDREUSE','rouge'],[284,1,'POUDREUSE','noir'],[330,-1,'SUPERPIPE','bleu'],[392,1,'POUDREUSE','rouge']])if(ici(d)){const x=s*(PU+1.35),y=O.hauteur(x,d),g=lettres(m,.62),r=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),-s*Math.PI/2).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),s*-Math.atan(.33)));O.poser(c,boite(g.larg+.6,.85,.06,0,.55,0),COUL[q],x,y,d,r);O.poser(c,g.clone().translate(0,.55,.04),mBlanc,x,y,d,r);}
      for(const s of[-1,1])for(let d=Math.max(8,D+2);d<Math.min(D+L-3,470);d+=60){const f=Math.min(d+56,D+L-3,470);if(f-d>6)filet(c,O,d,f,s,PU+5.2,mBleu);}
      if(ici(430)){arche(c,O,436,'ARRIVÉE',PU+1.6,mNoir);}}};})();

export const CARTES={glacier,foret,pipe};
