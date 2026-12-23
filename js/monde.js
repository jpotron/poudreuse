// La montagne : relief sans fin par tronçons de 120 m, sapins, rochers, chalets, tremplins et barres de slide.
// Repère : x = largeur, d = distance descendue (z = -d), y = altitude. Cap θ : avant = (sin θ, -cos θ).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp,lerp,smooth,V,hash,bruit,fbm,alea,toile,image,MOBILE,LEGER,matiere,texBruit} from './outils.js';

export const L=120,PISTE=38;
let graine=1,ph=[0,0,0,0],plans=[];

// ---------- relief ----------
export const axe=d=>{const r=smooth(0,350,d);return r*(70*Math.sin(d*.0019+ph[0])+34*Math.sin(d*.0047+ph[1]));};
export const capAxe=d=>Math.atan((axe(d+2)-axe(d-2))/4);
const descente=d=>.345*d+9*Math.sin(d*.012+ph[2])+1.7*Math.sin(d*.031+ph[3]);
function chutes(x,d){const k=Math.floor(d/L);if(k<0)return 0;const p=plan(k);return p.cum+(p.chute?p.chute*smooth(0,1,(d-p.pos-4*Math.sin(x*.06+k))/7):0);}
export function hauteur(x,d){
  const u=x-axe(d),a=Math.abs(u);let y=-descente(d)-chutes(x,d);
  if(a<PISTE)y+=2.2*(a/PISTE)**2;else{const t=a-PISTE,q=Math.min(t,85);y+=2.2+.116*t+q*q*.0052+(t>85?(t-85)*.88:0);
    if(t>8)y+=(fbm(x*.013+9,d*.013,4)-.5)*Math.min(t-8,130)*.8;}
  y+=(bruit(x*.045,d*.045)-.5)*1.5+(bruit(x*.13+5,d*.11)-.5)*.32;
  return y;
}

// ---------- programme de la descente ----------
const TYPES=[['bosses',3],['rails',3],['toit',2.6],['survol',2.8],['barre',1.6],['slalom',1.5],['troncs',1.6],['hameau',2]];
export function plan(k){while(plans.length<=k){const i=plans.length,r=alea(graine*7919+i*104729),av=plans[i-1],cum=av?av.cum+av.chute:0;
    let type=['rien','bosses','rails','toit','survol'][i];
    if(!type){let n=0;do{let t=r()*TYPES.reduce((s,q)=>s+q[1],0);for(const q of TYPES){t-=q[1];if(t<=0){type=q[0];break;}}type=type||'bosses';}while(type===av.type&&n++<8);}
    plans.push({i,type,cum,chute:type==='barre'?6+r()*5:0,pos:i*L+62});}
  return plans[k];}

// ---------- matières ----------
const neigeN=image('neige-n.jpg'),rocheT=image('roche.jpg',true),rocheN=image('roche-n.jpg'),boisT=image('bois.jpg',true,.4);
const U={dir:{value:V(0,1,0)},cs:{value:new THREE.Color(1,1,1)}};
const matNeige=matiere({color:0xf1f5fc,roughness:.82,normalMap:neigeN,normalScale:new THREE.Vector2(.55,.55),envMapIntensity:.0});
matNeige.onBeforeCompile=s=>{s.uniforms.rocheT={value:rocheT};if(LEGER)s.uniforms.bruitT={value:texBruit()};s.uniforms.dirS=U.dir;s.uniforms.colS=U.cs;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aU;varying float vU;varying vec3 vL,vNm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvU=aU;vL=position;vNm=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    uniform sampler2D rocheT,bruitT;uniform vec3 dirS,colS;varying float vU;varying vec3 vL,vNm;
    float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}`)
  .replace('#include <map_fragment>',LEGER?`
    float dist=length(vViewPosition);vec4 b1=texture2D(bruitT,vL.xz*.026),b2=texture2D(bruitT,vL.xz*.0083);
    float roc=smoothstep(.70,.58,vNm.y+(b1.r-.5)*.5);
    diffuseColor.rgb*=mix(vec3(.88,.94,1.),vec3(1.),b2.g);
    float dam=smoothstep(15.,11.,abs(vU))*smoothstep(45.,8.,dist);diffuseColor.rgb*=1.-dam*.085*(.5+.5*sin(vU*46.));
    if(roc>.01){vec3 rc=texture2D(rocheT,vec2(vL.x+vL.z,vL.y)*.09).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(rc,vec3(.33)))*vec3(.86,.88,.95),roc);}`:`
    float dist=length(vViewPosition);
    float tache=nn(vL.xz*.21)*.6+nn(vL.xz*.9+vL.y*.3)*.4;
    float roc=smoothstep(.70,.58,vNm.y+(tache-.5)*.28);
    vec3 rc=(texture2D(rocheT,vec2(vL.x,vL.y)*.11).rgb*abs(vNm.z)+texture2D(rocheT,vec2(vL.z,vL.y)*.11).rgb*(1.-abs(vNm.z)));rc=mix(vec3(dot(rc,vec3(.33))),rc,.12)*vec3(.86,.88,.95);
    float grand=nn(vL.xz*.035)*.6+nn(vL.xz*.13)*.4;
    diffuseColor.rgb*=mix(vec3(.90,.95,1.),vec3(1.),grand);
    float dam=smoothstep(15.,11.,abs(vU))*smoothstep(55.,8.,dist)*(1.-roc);
    diffuseColor.rgb*=1.-dam*.085*(.5+.5*sin(vU*46.));
    diffuseColor.rgb=mix(diffuseColor.rgb,rc,roc);`)
  .replace('#include <opaque_fragment>',LEGER?'#include <opaque_fragment>':`{
      vec2 cg=vL.xz*42.;vec2 id=floor(cg);float r=hh(id);vec3 vd=normalize(vViewPosition);
      float tw=fract(r*91.7+dot(vd,vec3(5.,9.,7.))*2.6);float pt=smoothstep(.42,.1,length(fract(cg)-.5));
      outgoingLight+=colS*step(.984,r)*smoothstep(.86,1.,tw)*pt*smoothstep(26.,3.,dist)*(1.-roc)*1.6;}
    #include <opaque_fragment>`);};
const M=(c,o={})=>matiere(Object.assign({color:c,roughness:.85},o));
const matRampe=M(0xffffff,{vertexColors:true,normalMap:neigeN,normalScale:new THREE.Vector2(.4,.4),side:THREE.DoubleSide});
const matToit=M(0xf4f7fd,{normalMap:neigeN,normalScale:new THREE.Vector2(.35,.35)});
const matBois=M(0xb98a62,{map:boisT}),matSombre=M(0x5b3d29,{map:boisT}),matPierre=M(0xffffff,{map:(()=>{const t=toile(256,256,(g,w,h)=>{const r=alea(8);g.fillStyle='#55524e';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const l=112+r()*62|0,a=54+r()*8;g.fillStyle=`rgb(${l},${l-3},${l-8})`;g.beginPath();g.roundRect(x*64+(y%2?32:0)+2+r()*3,y*32+2+r()*2,a,26+r()*3,7);g.fill();}});t.repeat.set(.4,.4);return t;})()});
export const matFenetre=matiere({color:0x2a1c10,emissive:0xffb45a,emissiveIntensity:1.1,roughness:.25});
const matMetal=M(0xc9d2da,{roughness:.22,metalness:.9}),matRouge=M(0xe2402a,{roughness:.45}),matJaune=M(0xf6b81f,{roughness:.5}),matBleu=M(0x1f6fd6,{roughness:.45});
const matEcorce=M(0x6a4c37,{map:boisT});

// ---------- sapins enneigés ----------
const texBranche=toile(256,256,(g,w,h)=>{const r=alea(5);g.lineCap='round';
  const aig=(x,y,a,l,c,e)=>{g.strokeStyle=c;g.lineWidth=e;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();};
  const rameau=(x,y,a,l)=>{aig(x,y,a,l,'#3a2a1c',3);for(let i=0;i<l;i+=1.6){const px=x+Math.cos(a)*i,py=y+Math.sin(a)*i,q=(1-i/l)*7+7;for(const s of[-1,1]){const v=26+r()*34|0;aig(px,py,a+s*(.75+r()*.35),q*(.7+r()*.5),`rgb(${v*.55|0},${v+18},${v*.75|0})`,1.7);}}};
  for(let i=0;i<13;i++){const y=h-8-i*18,l=(1-i/14)*112+14;for(const s of[-1,1])rameau(w/2,y,-Math.PI/2+s*(1.05-i*.03),l);}
  rameau(w/2,h,-Math.PI/2,h-12);
  // paquets de neige
  for(let i=0;i<170;i++){const t=r(),y=h-14-t*(h-34),lx=(1-t)*100+8,x=w/2+(r()*2-1)*lx,q=(5+r()*13)*(1-t*.4);if(g.getImageData(clamp(x|0,0,w-1),clamp(y|0,0,h-1),1,1).data[3]<90)continue;
    const gr=g.createRadialGradient(x,y-q*.2,0,x,y,q);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.7,'rgba(236,243,252,.96)');gr.addColorStop(1,'rgba(214,226,242,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,q*1.2,q*.8,0,0,7);g.fill();}});
function sapinGeo(sd,etages,parEtage){const r=alea(sd),gs=[],H=8;
  for(let e=0;e<etages;e++){const t=e/(etages-1),y=1.05+t*6.3,R=Math.pow(1-t,.85)*2.35+.32,n=Math.max(4,Math.round(parEtage*(1-t*.45)));
    for(let i=0;i<n;i++){const a=(i+r()*.55+e*.37)/n*Math.PI*2,l=R*(.82+r()*.36),la=l*(.74+r()*.2),dr=.32+r()*.2;
      const g=new THREE.PlaneGeometry(la,l,LEGER?1:2,LEGER?1:2),p=g.attributes.position;
      for(let k=0;k<p.count;k++){const s=p.getY(k)/l+.5,x=p.getX(k);p.setXYZ(k,x,-dr*l*s*s-Math.abs(x)*.28+.18*l*s,s*l);}
      g.rotateZ((r()-.5)*.35);g.rotateY(a);g.translate(0,y,0);
      const nn=g.attributes.normal;for(let k=0;k<p.count;k++){const v=V(p.getX(k),0,p.getZ(k)).normalize().multiplyScalar(.75);nn.setXYZ(k,v.x,.75,v.z);}
      gs.push(g);}}
  for(const a of[0,1.05,2.1]){const g=new THREE.PlaneGeometry(.62,1.5);g.translate(0,7.6,0);g.rotateY(a);gs.push(g);}
  return mergeGeometries(gs);}
const matSapin=matiere({map:texBranche,alphaTest:.42,side:THREE.DoubleSide,roughness:.9});
matSapin.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;').replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));};
const matTronc=M(0x4b3626);
const troncGeo=new THREE.CylinderGeometry(.05,.24,7.6,6).translate(0,3.6,0);
const sapins=[1,2,3].map(s=>sapinGeo(s*31,LEGER?9:11,LEGER?6:8));
// version lointaine : photo du sapin sur deux plans croisés
let matLoin=null,matOmbre=null;const loinGeo=(()=>{const a=new THREE.PlaneGeometry(6.2,9),b=a.clone().rotateY(Math.PI/2);const g=mergeGeometries([a,b]);g.translate(0,4.1,0);const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,g.attributes.position.getX(i)*.1,.85,.35);return g;})();
export function photographierSapin(renderer){const sc=new THREE.Scene(),m=new THREE.MeshBasicMaterial({map:texBranche,alphaTest:.42,side:THREE.DoubleSide});
  sc.add(new THREE.Mesh(troncGeo,new THREE.MeshBasicMaterial({color:0x4b3626})),new THREE.Mesh(sapins[0],m));
  const cam=new THREE.OrthographicCamera(-3.1,3.1,4.5,-4.5,.1,50);cam.position.set(0,4.1+3,20);cam.lookAt(0,4.1,0);
  const rt=new THREE.WebGLRenderTarget(256,384,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:4});const tm=renderer.toneMapping,cc=renderer.getClearColor(new THREE.Color()),ca=renderer.getClearAlpha();
  renderer.toneMapping=THREE.NoToneMapping;renderer.setClearColor(0x53665c,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(sc,cam);renderer.setRenderTarget(null);renderer.toneMapping=tm;renderer.setClearColor(cc,ca);
  matLoin=matiere({map:rt.texture,alphaTest:.3,side:THREE.DoubleSide,roughness:.9});matLoin.onBeforeCompile=matSapin.onBeforeCompile;matLoin.customProgramCacheKey=()=>'loin';
  matOmbre=new THREE.MeshBasicMaterial({map:rt.texture,alphaTest:.3,side:THREE.DoubleSide,colorWrite:false,depthWrite:false});}// ne sert qu'à projeter l'ombre des sapins proches

const rocherGeo=(()=>{const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.6*fbm(x*1.7+9,z*1.7+y*2.3,3);p.setXYZ(i,x*k,y*k*.8,z*k);}
  g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const s=smooth(.35,.6,n.getY(i));c.push(lerp(.36,1,s),lerp(.35,1.02,s),lerp(.36,1.08,s));}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g;})();
const matRocher=M(0xffffff,{vertexColors:true});

// ---------- chalet (origine : gouttière amont, au sol ; -z = aval) ----------
const CH={Lr:11,La:13,egout:2.6,faite:2.5};
const profilToit=s=>CH.egout+CH.faite*(1-Math.abs(2*s/CH.Lr-1));
const chaletGeo=(()=>{const {Lr}=CH,bois=[],sombre=[],pierre=[],neige=[],fen=[];
  const extr=(pts,w0,w1)=>{const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))),{depth:w1-w0,bevelEnabled:false});g.translate(0,0,w0);g.rotateY(Math.PI/2);return g.index?g.toNonIndexed():g;};// (s,y,w) → x=w, z=-s
  const boite=(w,y,s,a,b,c)=>{const g=new THREE.BoxGeometry(a,b,c),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(a,c),uv.getY(i)*b);g.translate(w,y,-s);return g.toNonIndexed();};
  const P=(s,e)=>[s,profilToit(s)-e];
  bois.push(extr([[1,-1.4],[Lr-1,-1.4],P(Lr-1,.6),P(Lr/2,.6),P(1,.6)],-5.6,5.6));
  pierre.push(extr([[.85,-9],[Lr-.85,-9],[Lr-.85,-1.4],[.85,-1.4]],-5.75,5.75));
  sombre.push(extr([P(0,.62),P(Lr/2,.62),P(Lr,.62),P(Lr,.42),P(Lr/2,.42),P(0,.42)],-6.5,6.5));
  neige.push(extr([[.0,CH.egout-.42],P(Lr/2,.42),[Lr,CH.egout-.42],[Lr+.12,CH.egout-.2],[Lr-.12,profilToit(Lr-.12)],P(Lr/2+.5,0),[Lr/2,profilToit(Lr/2)-.05],P(Lr/2-.5,0),[.12,profilToit(.12)],[-.1,CH.egout-.2]],-6.62,6.62));
  for(const s of[2,Lr-2])for(const w of[-5.62,5.62])sombre.push(boite(w,-.2,s,.16,5.4,.2));
  for(const y of[-1.4,1.5])for(const w of[-5.64,5.64])sombre.push(boite(w,y,Lr/2,.14,.2,Lr-2));
  const f=(w,y,s,a,b,face)=>{if(face==='s'){fen.push(boite(w,y,s,a,b,.1));sombre.push(boite(w,y+b/2+.07,s,a+.3,.12,.22),boite(w,y-b/2-.07,s,a+.3,.12,.26),boite(w-a/2-.07,y,s,.12,b,.2),boite(w+a/2+.07,y,s,.12,b,.2),boite(w,y,s,.05,b,.16));}
    else{fen.push(boite(w,y,s,.1,b,a));sombre.push(boite(w,y+b/2+.07,s,.22,.12,a+.3),boite(w,y-b/2-.07,s,.26,.12,a+.3),boite(w,y,s-a/2-.07,.2,b,.12),boite(w,y,s+a/2+.07,.2,b,.12),boite(w,y,s,.16,b,.05));}};
  for(const w of[-3.6,0,3.6])f(w,1.1,.98,1.3,1.1,'s');
  for(const w of[-5.62,5.62])for(const s of[3.2,Lr-3.2]){f(w,.2,s,1.2,1.3,'w');}
  for(const w of[-5.62,5.62])f(w,2.6,Lr/2,1.1,1.1,'w');
  for(const w of[-3.9,-1.3,1.3,3.9]){f(w,.5,Lr-.98,1.4,1.7,'s');f(w,-3.2,Lr-.83,1.2,1.2,'s');}
  sombre.push(boite(0,-1.35,Lr-.1,11.4,.18,1.9));for(let i=0;i<=22;i++)sombre.push(boite(-5.6+i*.51,-.8,Lr+.78,.08,.95,.05));sombre.push(boite(0,-.3,Lr+.78,11.4,.12,.12));neige.push(boite(0,-.21,Lr+.78,11.4,.08,.16));
  pierre.push(boite(3.6,4.9,7.6,.9,3,.9));neige.push(boite(3.6,6.47,7.6,1.1,.2,1.1));
  const m=a=>mergeGeometries(a.map(g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g;}));
  return[[m(bois),matBois],[m(sombre),matSombre],[m(pierre),matPierre],[m(neige),matToit],[m(fen),matFenetre]];})();

// ---------- éléments posés sur la piste ----------
export const locale=(o,x,d)=>{const a=x-o.x0,b=d-o.d0;o.s=a*o.sa+b*o.ca;o.w=a*o.ca-b*o.sa;return o;};
export const monde2=(o,s,w)=>({x:o.x0+s*o.sa+w*o.ca,d:o.d0+s*o.ca-w*o.sa});
const base=(type,x0,d0,al)=>({type,x0,d0,al,ca:Math.cos(al),sa:Math.sin(al),s:0,w:0});
const BLANC=new THREE.Color(.93,.96,1.02),TEINTE=new THREE.Color(.16,.42,.95);
// surface de neige sculptée : grille (s,w) avec flancs qui rejoignent le sol
function surface(c,o,s0,s1,lg,ns,lisere){const nw=LEGER?4:8,cols=[-lg-.8,-lg-.02,-lg];for(let i=1;i<nw;i++)cols.push(-lg+2*lg*i/nw);cols.push(lg,lg+.02,lg+.8);
  const rows=[];for(let i=0;i<=ns;i++)rows.push(s0+(s1-s0)*i/ns);if(lisere)rows.push(s1,s1+.35);
  const pos=[],col=[],uv=[],idx=[],m0=monde2(o,s0,0),yr=hauteur(m0.x,m0.d);
  rows.forEach((s,j)=>cols.forEach((w,i)=>{const q=monde2(o,s,w),bord=i===0||i===cols.length-1,fin=j>ns+1;let y=bord||fin?hauteur(q.x,q.d)-.35:o.libre(s,w,q.x,q.d);if(!bord&&!fin)y=Math.max(y,hauteur(q.x,q.d)-.02)+.005;
    pos.push(q.x-m0.x,y-yr,-(q.d-m0.d));uv.push(q.x*.25,q.d*.25);const b=lisere&&s>s1-.75&&!fin&&!bord&&s<=s1?1:0;const t=b?TEINTE:BLANC;col.push(t.r,t.g,t.b);
    if(i<cols.length-1&&j<rows.length-1){const p=j*cols.length+i;idx.push(p,p+1,p+cols.length,p+1,p+cols.length+1,p+cols.length);}}));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,matRampe);m.position.set(m0.x,yr,-m0.d);m.castShadow=m.receiveShadow=true;c.g.add(m);c.jeter.push(g);}
const mâtGeo=new THREE.CylinderGeometry(.04,.05,2.6,6).translate(0,1.3,0),fanionGeo=(()=>{const g=new THREE.PlaneGeometry(.5,1.7,3,3);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getX(i)+.25)*7)*.06);g.translate(.29,1.65,0);g.computeVertexNormals();return g;})();
function fanion(c,x,d,m){const y=hauteur(x,d)-.1;for(const[g,mt]of[[mâtGeo,matSombre],[fanionGeo,m]]){const q=new THREE.Mesh(g,mt);q.position.set(x,y,-d);q.rotation.y=-.2;q.castShadow=true;c.g.add(q);}}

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
  const g=new THREE.Group();for(const[ge,m]of chaletGeo){const q=new THREE.Mesh(ge,m);q.castShadow=q.receiveShadow=true;g.add(q);}g.position.set(x0,o.y0,-d0);g.rotation.y=-al;c.g.add(g);
  if(rampe){const so={...o,libre:(s,w,x,d)=>s>=0?o.y0+CH.egout+.02:o.libre(s,w,x,d)};surface(c,so,-Lb,0,lb,20,false);for(const w of[-1,1]){const q=monde2(o,-1.5,w*(lb+1.1));fanion(c,q.x,q.d,matBleu);}}
  const f=monde2(o,7.6,3.6);c.fumees.push({x:f.x,y:o.y0+6.7,d:f.d});c.objets.push(o);return o;}
function rail(c,x0,d0,al,Lo,genre,acces=true){const o=base('rail',x0,d0,al),hr=genre==='tronc'?.85:1.05;o.genre=genre;o.Lo=Lo;
  const h=s=>{const q=monde2(o,s,0);return hauteur(q.x,q.d);};let a=h(0)+hr,b=h(Lo)+hr;
  const forme=s=>{const t=s/Lo;if(genre==='arc')return Math.sin(Math.PI*t)*1.9;if(genre==='casse')return t<.35?0:t<.65?(t-.35)*Lo*.2:.06*Lo*(1-(t-.65)/.35);return 0;};
  let man=0;for(let s=0;s<=Lo;s+=1)man=Math.max(man,h(s)+.55-lerp(a,b,s/Lo)-forme(s));a+=man;b+=man;
  o.y=s=>lerp(a,b,s/Lo)+forme(s);o.pv0=0;
  const yr=a,pts=[];for(let i=0;i<=24;i++){const s=Lo*i/24,q=monde2(o,s,0);pts.push(V(q.x-x0,o.y(s)-yr,-(q.d-d0)));}
  const cu=new THREE.CatmullRomCurve3(pts),gr=new THREE.Group();gr.position.set(x0,yr,-d0);const aj=(g,m)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;gr.add(q);c.jeter.push(g);return q;};
  if(genre==='tronc'){const g=new THREE.TubeGeometry(cu,16,.3,9);aj(g,matEcorce).position.y=-.3;const n=aj(new THREE.TubeGeometry(cu,16,.2,7),matToit);n.scale.y=1;n.position.y=-.185;for(const e of[0,1]){const p=cu.getPointAt(e),k=aj(new THREE.CircleGeometry(.3,12),matBois);k.position.copy(p).y-=.3;k.rotation.y=e?Math.PI-al:-al;}}
  else if(genre==='caisse'){const g=new THREE.BoxGeometry(.75,.34,Lo);const m=aj(g,matBleu);m.position.copy(pts[0]).add(pts[24]).multiplyScalar(.5);m.position.y-=.19;m.lookAt(gr.position.clone().add(pts[24]).add(V(0,-.19,0)));for(const w of[-.37,.37]){const t=aj(new THREE.CylinderGeometry(.035,.035,Lo,6).rotateX(Math.PI/2).translate(w,.17,0),matMetal);t.position.copy(m.position);t.quaternion.copy(m.quaternion);}}
  else{aj(new THREE.TubeGeometry(cu,30,.065,9),matMetal).position.y=-.065;}
  for(let s=genre==='tronc'?1.5:1;s<Lo;s+=genre==='tronc'?Lo-3:Math.max(4,Lo/5)){const y=o.y(s),q=monde2(o,s,0),z=hauteur(q.x,q.d),l=Math.max(.3,y-z+.3);const p=aj(new THREE.CylinderGeometry(genre==='tronc'?.2:.05,genre==='tronc'?.26:.05,l,7),genre==='tronc'?matEcorce:genre==='caisse'?matSombre:matJaune);p.position.set(q.x-x0,y-yr-.12-l/2-(genre==='tronc'?.3:0),-(q.d-d0));}
  c.g.add(gr);
  if(acces){const q=monde2(o,-10.2,0);const p=rampeDouce(c,q.x,q.d,al,9,2.6,a-h(-1.2)+.12);p.rail=o;}
  c.rails.push(o);return o;}

const GENRES=['tube','arc','casse','caisse'];
function decor(c,k){const p=plan(k),r=alea(graine*31+k*977),D=k*L,pose=(u,s)=>({x:axe(D+s)+u,d:D+s,al:capAxe(D+s)}),choix=a=>a[r()*a.length|0],cote=r()<.5?-1:1;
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
const TU=(()=>{const t=[];for(let i=0;i<=20;i++)t.push(i*2.1);t.push(46,51,57,64,73,85,100,120,145,175,210,250);return[...t.slice(1).reverse().map(v=>-v),...t];})();
export const troncons=new Map();let scene;
function creer(k){const c={k,g:new THREE.Group(),objets:[],rails:[],arbres:[],fumees:[],jeter:[],inst:[]};
  const p=k>=0?plan(k):{type:'rien',chute:0},NR=p.chute?96:48,nc=TU.length,pas=L/NR,D=k*L,yr=hauteur(axe(D),D),W=nc,H=new Float32Array((NR+3)*nc),X=new Float32Array((NR+3)*nc);
  for(let j=-1;j<=NR+1;j++){const d=D+j*pas,a=axe(d);for(let i=0;i<nc;i++){const q=(j+1)*nc+i;X[q]=a+TU[i];H[q]=hauteur(X[q],d);}}
  const n=(NR+1)*nc,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),au=new Float32Array(n),idx=[];
  for(let j=0;j<=NR;j++)for(let i=0;i<nc;i++){const q=(j+1)*nc+i,o=j*nc+i,i0=Math.max(0,i-1),i1=Math.min(nc-1,i+1),ql=q-i+i0,qr=q-i+i1;
    pos[o*3]=X[q];pos[o*3+1]=H[q]-yr;pos[o*3+2]=-j*pas;uv[o*2]=X[q]*.2;uv[o*2+1]=j*pas*.2;au[o]=TU[i];
    const sx=(H[qr]-H[ql])/(X[qr]-X[ql]),dd=(H[q+nc]-H[q-nc]-sx*(X[q+nc]-X[q-nc]))/(2*pas),l=1/Math.hypot(sx,1,dd);nor[o*3]=-sx*l;nor[o*3+1]=l;nor[o*3+2]=dd*l;
    if(i<nc-1&&j<NR)idx.push(o,o+1,o+nc,o+1,o+nc+1,o+nc);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('aU',new THREE.BufferAttribute(au,1));g.setIndex(idx);
  const t=new THREE.Mesh(g,matNeige);t.position.set(0,yr,-D);t.receiveShadow=true;c.g.add(t);c.jeter.push(g);
  if(k>=0)decor(c,k);
  // sapins et rochers
  const r=alea(graine*13+k*7717+5e5),mats=[[],[],[]],ro=[],q=new THREE.Quaternion(),e=new THREE.Euler();
  const libre=(x,d,m)=>c.objets.every(o=>{locale(o,x,d);const Lo=o.type==='chalet'?o.Lr:o.Lo;return Math.abs(o.w)>(o.La||6)/2+m||o.s<-26||o.s>Lo+4;})&&c.rails.every(o=>{locale(o,x,d);return Math.abs(o.w)>m+1||o.s<-20||o.s>o.Lo+14;});
  const planter=(u,d,s)=>{const x=axe(d)+u,y=hauteur(x,d);const pe=Math.hypot(hauteur(x+1,d)-y,hauteur(x,d+1)-y);if(pe>1.15||!libre(x,d,2.5))return;
    mats[r()*3|0].push(new THREE.Matrix4().compose(V(x,y-yr-.25,-(d-D)),q.setFromEuler(e.set((r()-.5)*.06,r()*6.3,(r()-.5)*.06)).clone(),V(s*(.85+r()*.3),s*(.9+r()*.35),s*(.85+r()*.3))));if(Math.abs(u)<75)c.arbres.push({x,d,r:.34*s,h:8*s,y});};
  const NB=MOBILE?70:LEGER?105:135;for(let i=0;i<NB;i++){const s=r()<.5?-1:1,u=s*(PISTE-4+Math.pow(r(),1.5)*165),d=D+r()*L;if(fbm(u*.03+k,d*.02,2)<.36)continue;planter(u,d,.75+r()*1.05);}
  if(k>0)for(let i=0;i<(p.type==='slalom'?24:4);i++){const lim=p.type==='slalom'?27:32,u=(r()*2-1)*lim;if(p.type!=='slalom'&&Math.abs(u)<20)continue;planter(u,D+10+r()*(L-20),.55+r()*.7);}
  for(let i=0;i<9;i++){const s=r()<.5?-1:1,u=s*(PISTE-12+r()*70),d=D+r()*L,x=axe(d)+u,y=hauteur(x,d),t=.5+r()*r()*2.4;if(k<1||!libre(x,d,3+t))continue;ro.push(new THREE.Matrix4().compose(V(x,y-yr+t*.05,-(d-D)),q.setFromEuler(e.set(r(),r()*6,r()*.5)).clone(),V(t*1.2,t,t)));if(Math.abs(u)<75)c.arbres.push({x,d,r:t*.75,h:t*.8,y,roc:true});}
  mats.forEach((m,i)=>{if(!m.length)return;const a=new THREE.InstancedMesh(sapins[i],matSapin,m.length),b=new THREE.InstancedMesh(troncGeo,matTronc,m.length),f=new THREE.InstancedMesh(loinGeo,matLoin,m.length),o=new THREE.InstancedMesh(loinGeo,matOmbre,m.length);m.forEach((x,j)=>{a.setMatrixAt(j,x);b.setMatrixAt(j,x);f.setMatrixAt(j,x);o.setMatrixAt(j,x);});
    for(const z of[a,b,f,o]){z.position.set(0,yr,-D);z.receiveShadow=true;z.frustumCulled=true;c.g.add(z);c.inst.push(z);}o.castShadow=true;(c.pres||(c.pres=[])).push(a,b,o);(c.loin||(c.loin=[])).push(f);});
  if(ro.length){const m=new THREE.InstancedMesh(rocherGeo,matRocher,ro.length);ro.forEach((x,j)=>m.setMatrixAt(j,x));m.position.set(0,yr,-D);m.castShadow=m.receiveShadow=true;c.g.add(m);c.inst.push(m);}
  c.g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix();});scene.add(c.g);troncons.set(k,c);return c;}
function retirer(c){scene.remove(c.g);c.jeter.forEach(g=>g.dispose());c.inst.forEach(m=>m.dispose());troncons.delete(c.k);}

export const NAV=MOBILE?5:LEGER?7:8;
export function nouvelleMontagne(s,g){scene=s;graine=g;plans=[];const r=alea(g);ph=[r()*6.28,r()*6.28,r()*6.28,r()*6.28];for(const c of[...troncons.values()])retirer(c);}
export function majMonde(d,tout,ciel){const k=Math.floor(d/L);for(const c of[...troncons.values()])if(c.k<k-2||c.k>k+NAV+1)retirer(c);
  for(let i=k-2;i<=k+NAV;i++)if(!troncons.has(i)){creer(i);if(!tout)break;}
  const pr=LEGER?1:2;for(const c of troncons.values()){const p=c.k<=k+pr&&c.k>=k-1;if(c.proche!==p){c.proche=p;c.pres?.forEach(m=>m.visible=p);c.loin?.forEach(m=>m.visible=!p);}}
  if(ciel){U.dir.value.copy(ciel.etat.dir);U.cs.value.copy(ciel.etat.cs);matFenetre.emissiveIntensity=lerp(.5,3.2,clamp(ciel.etat.etoiles+ciel.etat.neige*.5,0,1));}}

// ---------- contact avec le sol ----------
const TOL=.9,R={y:0,o:null};
export function sol(x,d,y=1e9){R.y=hauteur(x,d);R.o=null;const c=troncons.get(Math.floor(d/L));if(c)for(const o of c.objets){const t=o.dessus(x,d);if(t>R.y&&y>=t-TOL){R.y=t;R.o=o;}}return R;}
// pente (m de dénivelé par m) le long de (dx,dd), mesurée vers l'arrière pour garder l'élan aux lèvres des tremplins
export function pente(o,x,d,dx,dd,e=.4){const h=(a,b)=>{if(!o)return hauteur(a,b);locale(o,a,b);return o.libre(o.s,o.w,a,b);};return(h(x,d)-h(x-dx*e,d-dd*e))/e;}
