// Poudreuse : la partie — glisse, sauts, figures, barres, avalanche, loup, caméra, affichage
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {clamp,lerp,smooth,amorti,V,toile,MOBILE,LEGER,QUALITE} from './outils.js';
import {creerCiel,AMBIANCES,ORDRE} from './ciel.js';
import * as W from './monde.js';
import {creerRider,creerLoup,TENUES,GRABS} from './corps.js';
import {sons} from './sons.js';

const $=i=>document.getElementById(i),PI=Math.PI,TAU=PI*2;if(MOBILE)document.body.classList.add('mobile');
// ---------- rendu ----------
const renderer=new THREE.WebGLRenderer({antialias:LEGER,powerPreference:'high-performance'});let ratio=Math.min(devicePixelRatio,MOBILE?1.2:LEGER?1:1.6);
renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=LEGER?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.3,5200),camR=new THREE.PerspectiveCamera(52,2.6,.5,3000);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth*ratio,innerHeight*ratio,{type:THREE.HalfFloatType,samples:LEGER?0:4}));
composer.addPass(new RenderPass(scene,cam));const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.22,.5,1);composer.addPass(bloom);composer.addPass(new OutputPass());
const film=new ShaderPass({uniforms:{tDiffuse:{value:null},flou:{value:0},vig:{value:.3},rouge:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float flou,vig,rouge;varying vec2 u;void main(){vec2 d=u-vec2(.5,.52);float r=smoothstep(.2,.75,length(d));vec3 c=vec3(0.);
    float j=fract(sin(dot(u,vec2(12.9,78.2)))*43758.5)*.12;for(int i=0;i<8;i++)c+=texture2D(tDiffuse,u-d*flou*r*(float(i)/8.+j)).rgb;c/=8.;
    c=mix(c,c*c*(3.-2.*c),.22);c*=1.-vig*dot(d,d)*1.7;c=mix(c,vec3(.95,.97,1.),rouge*smoothstep(.15,.75,length(d)));gl_FragColor=vec4(c,1.);}`});composer.addPass(film);
let effets=!LEGER;
function taille(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);if(effets){composer.setPixelRatio(ratio);composer.setSize(innerWidth,innerHeight);}
  const w=Math.min(330,innerWidth*.36)|0,h=(w/2.6)|0;Object.assign($('retro').style,{width:w+6+'px',height:h+6+'px',marginLeft:-(w/2+3)+'px'});}
addEventListener('resize',taille);
const ciel=creerCiel(scene,renderer);W.photographierSapin(renderer);
// petit décor pour les reflets (masque, planche, barres)
{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 c=p.y>0.?mix(vec3(.75,.86,1.),vec3(.16,.36,.75),pow(p.y,.6)):vec3(.82,.88,.96);c+=vec3(9.,8.,6.)*pow(max(dot(p,normalize(vec3(.6,.5,-.6))),0.),180.);gl_FragColor=vec4(c,1.);}'})));
  const g=new THREE.PMREMGenerator(renderer);scene.environment=g.fromScene(s,.01).texture;scene.environmentIntensity=.22;}

// ---------- réglages ----------
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('poudreuse_'+k))??d;}catch(e){return d;}},ecrire=(k,v)=>{try{localStorage.setItem('poudreuse_'+k,JSON.stringify(v));}catch(e){}};
const reg={mode:'avalanche',temps:'variable',tenue:0,...lire('reglages',{})};
const rider=creerRider(TENUES[reg.tenue]||TENUES[0]);scene.add(rider.g);
const loup=creerLoup();loup.g.visible=false;scene.add(loup.g);

// ---------- particules de neige ----------
const NP=LEGER?600:1500,pp=new Float32Array(NP*3),pa=new Float32Array(NP*2),part=Array.from({length:NP},()=>({v:0}));let ip=0;
const geoP=new THREE.BufferGeometry();geoP.setAttribute('position',new THREE.BufferAttribute(pp,3));geoP.setAttribute('a',new THREE.BufferAttribute(pa,2));
const matP=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{col:{value:new THREE.Color()},h:{value:700}},vertexShader:'attribute vec2 a;uniform float h;varying float o;void main(){o=a.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=a.y<=0.?0.:min(a.x*h/max(-m.z,.4),h*.35);}',fragmentShader:`uniform vec3 col;varying float o;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col*(1.06-gl_PointCoord.y*.22),smoothstep(.5,.05,d)*o);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});const nuage=new THREE.Points(geoP,matP);nuage.frustumCulled=false;nuage.renderOrder=5;scene.add(nuage);
function grain(x,y,z,vx,vy,vz,t,vie,op,g=9,gonfle=1){const p=part[ip=(ip+1)%NP];Object.assign(p,{x,y,z,vx,vy,vz,t,vie,v:vie,op,g,gonfle});}
function gerbe(n,x,y,z,f,dx=0,dz=0){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=Math.random()*f;grain(x+Math.cos(a)*.4,y+.1,z+Math.sin(a)*.4,Math.cos(a)*s+dx,Math.random()*f*.9,Math.sin(a)*s+dz,.12+Math.random()*.5,.5+Math.random()*.9,.75,8,2);}}
function majPart(dt){const O=J.y,ox=J.x,oz=-J.d;nuage.position.set(ox,O,oz);for(let i=0;i<NP;i++){const p=part[i];if(p.v<=0){pa[i*2+1]=0;continue;}p.v-=dt;const f=Math.exp(-dt*1.6);p.vx*=f;p.vz*=f;p.vy=p.vy*f-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=Math.max(0,p.v/p.vie);pp[i*3]=p.x-ox;pp[i*3+1]=p.y-O;pp[i*3+2]=p.z-oz;pa[i*2]=p.t*(1+(1-k)*p.gonfle);pa[i*2+1]=p.op*k*Math.min(1,(1-k)*12+.3);}
  geoP.attributes.position.needsUpdate=geoP.attributes.a.needsUpdate=true;matP.uniforms.h.value=renderer.domElement.height*.75;matP.uniforms.col.value.copy(ciel.etat.cs).multiplyScalar(ciel.etat.is*.2).add(_c.copy(ciel.etat.hs).multiplyScalar(ciel.etat.ih*.42));}
const _c=new THREE.Color();

// ---------- trace dans la neige ----------
const NT=420,tr=[],geoT=new THREE.BufferGeometry(),tp=new Float32Array(NT*6),tc=new Float32Array(NT*8);geoT.setAttribute('position',new THREE.BufferAttribute(tp,3));geoT.setAttribute('color',new THREE.BufferAttribute(tc,4));
{const ix=[];for(let i=0;i<NT-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}geoT.setIndex(ix);}
const trace=new THREE.Mesh(geoT,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));trace.frustumCulled=false;trace.renderOrder=1;scene.add(trace);
function majTrace(){const der=tr[tr.length-1];const auSol=J.mode==='sol';if(!der||Math.hypot(der.x-J.x,der.d-J.d)>.55){const cap=J.th+J.spin,w=.13+Math.abs(Math.sin(J.spin))*.55+Math.abs(J.virage)*.12;tr.push({x:J.x,d:J.d,y:J.y+.045,cx:Math.cos(J.th)*w,cz:Math.sin(J.th)*w,o:auSol?.3:0});if(tr.length>NT)tr.shift();}
  const c=_c.copy(ciel.etat.hs).multiplyScalar(.36*ciel.etat.ih);trace.position.set(J.x,J.y,-J.d);for(let i=0;i<NT;i++){const p=tr[i]||tr[tr.length-1],o=i<tr.length?p.o*Math.min(1,i/60):0;tp.set([p.x-p.cx-J.x,p.y-J.y,-p.d-p.cz+J.d,p.x+p.cx-J.x,p.y-J.y,-p.d+p.cz+J.d],i*6);tc.set([c.r,c.g,c.b,o,c.r,c.g,c.b,o],i*8);}
  geoT.attributes.position.needsUpdate=geoT.attributes.color.needsUpdate=true;}

// ---------- avalanche ----------
const NA=LEGER?80:190,texBouffee=toile(256,256,(g,w,h)=>{for(let i=0;i<150;i++){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*82,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r,q=14+Math.random()*32;const l=190+(-(y-128)/82)*50+Math.random()*16|0;const gr=g.createRadialGradient(x,y,0,x,y,q);gr.addColorStop(0,`rgba(${l},${l+3},${Math.min(255,l+9)},.55)`);gr.addColorStop(1,`rgba(${l},${l+3},${Math.min(255,l+9)},0)`);g.fillStyle=gr;g.fillRect(x-q,y-q,q*2,q*2);}});
const geoA=new THREE.InstancedBufferGeometry();{const q=new THREE.PlaneGeometry(1,1);geoA.index=q.index;geoA.setAttribute('position',q.attributes.position);geoA.setAttribute('uv',q.attributes.uv);}
const cA=new THREE.InstancedBufferAttribute(new Float32Array(NA*4),4),oA=new THREE.InstancedBufferAttribute(new Float32Array(NA*2),2);geoA.setAttribute('c',cA);geoA.setAttribute('o',oA);geoA.instanceCount=NA;
const matA=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{m:{value:texBouffee},col:{value:new THREE.Color()},bas:{value:new THREE.Color()}},vertexShader:'attribute vec4 c;attribute vec2 o;varying vec2 u;varying float a;void main(){u=uv;a=o.y;float s=sin(o.x),k=cos(o.x);vec2 p=mat2(k,s,-s,k)*position.xy*c.w;vec4 m=modelViewMatrix*vec4(c.xyz,1.);m.xy+=p;a*=smoothstep(1.,7.,-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:`uniform sampler2D m;uniform vec3 col,bas;varying vec2 u;varying float a;void main(){vec4 t=texture2D(m,u);gl_FragColor=vec4(mix(bas,col,t.r*t.r),t.a*a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`});
const mur=new THREE.Mesh(geoA,matA);mur.frustumCulled=false;mur.renderOrder=6;mur.visible=false;scene.add(mur);
const bouf=Array.from({length:NA},()=>({w:(Math.random()*2-1),b:Math.random(),p:Math.random(),s:Math.random(),r:Math.random()*TAU}));
const av={on:false,d:-200,v:0};
function majAvalanche(dt){mur.visible=av.on;if(!av.on)return;const ax=W.axe(av.d),x0=ax,y0=J.y,z0=-J.d;mur.position.set(x0,y0,z0);
  bouf.sort((a,b)=>(a.dz||0)-(b.dz||0));const der=J.regardDer>.5||J.fini;
  bouf.forEach((b,i)=>{b.p+=dt*(.35+.3*b.s);if(b.p>1){b.p-=1;b.w=Math.random()*2-1;b.b=Math.random();}
    const w=b.w*62,front=av.d+5*Math.sin(b.w*9+ciel.U.t.value*.7)-Math.abs(b.w)*16,d=front-b.p*42*(.4+.6*b.b)+(b.p<.12?b.p*20:0),x=W.axe(d)+w,y=W.hauteur(x,d)+1.5+Math.sin(b.p*PI*.62)*(9+15*b.b)*(1-Math.abs(b.w)*.35),t=(6+13*b.s)*(.65+b.p*1.1);b.dz=der?d:-d;
    cA.setXYZW(i,x-x0,y-y0,-d-z0,t);oA.setXY(i,b.r+b.p*(b.s-.5)*3,Math.min(1,b.p*9)*Math.min(1,(1-b.p)*2.4)*.95);});cA.needsUpdate=oA.needsUpdate=true;
  matA.uniforms.col.value.copy(ciel.etat.cs).multiplyScalar(ciel.etat.is*.24).add(_c.copy(ciel.etat.hs).multiplyScalar(ciel.etat.ih*.4));matA.uniforms.bas.value.copy(ciel.etat.hs).multiplyScalar(ciel.etat.ih*.32);}

// ---------- commandes ----------
const T={},C={x:0,y:0,saut:false,turbo:false,grab:null,der:false},tact={x:0,y:0,saut:false,turbo:false,grab:false};let yBloque=false;
const TG={KeyE:'indy',KeyR:'methode',KeyF:'nose',KeyG:'tail'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(etat==='jeu'&&(/^Arrow/.test(e.code)||e.code==='Space'))e.preventDefault();if(e.repeat)return;T[e.code]=true;
  if(e.code==='KeyP'||e.code==='Escape'){if(etat==='jeu')pause(true);else if(etat==='pause')pause(false);}if(e.code==='KeyM'&&etat!=='menu')info(sons.basculerMusique()?'Musique':'Musique coupée',1);
  if(e.code==='Enter'&&etat==='fin'&&document.activeElement?.tagName!=='BUTTON')lancer();});
addEventListener('keyup',e=>{T[e.code]=false;});addEventListener('blur',()=>{for(const k in T)T[k]=false;if(etat==='jeu'&&!window.__essai)pause(true);});
// téléphone en veille ou application en arrière-plan : pause et silence, puis le son revient avec l'écran
addEventListener('visibilitychange',()=>{if(document.hidden){if(etat==='jeu'&&!window.__essai)pause(true);sons.pause(true);}else if(etat!=='pause')sons.pause(false);});
function commandes(){const s=window.__cmd;if(s){Object.assign(C,{x:0,y:0,saut:false,turbo:false,grab:null,der:false},s);return;}
  C.x=clamp((T.ArrowRight||T.KeyD?1:0)-(T.ArrowLeft||T.KeyA?1:0)+tact.x,-1,1);C.y=clamp((T.ArrowUp||T.KeyW?1:0)-(T.ArrowDown||T.KeyS?1:0)+tact.y,-1,1);C.saut=!!T.Space||tact.saut;C.turbo=!!(T.ShiftLeft||T.ShiftRight)||tact.turbo;C.der=!!T.KeyV;
  C.grab=null;for(const k in TG)if(T[k])C.grab=TG[k];if(tact.grab)C.grab=Math.abs(tact.x)>Math.abs(tact.y)?(tact.x>.3?'indy':tact.x<-.3?'methode':'indy'):tact.y>.3?'nose':tact.y<-.3?'tail':'indy';}
{const z=$('tactile'),joy=$('joy'),k=joy.firstElementChild;let id=null,x0,y0;
  z.addEventListener('pointerdown',e=>{if(e.target!==z||id!==null||e.clientX>innerWidth*.55)return;id=e.pointerId;x0=e.clientX;y0=e.clientY;joy.style.cssText=`display:block;left:${x0}px;top:${y0}px`;z.setPointerCapture(id);});
  z.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=clamp((e.clientX-x0)/52,-1,1),dy=clamp((e.clientY-y0)/52,-1,1);k.style.transform=`translate(${dx*46}px,${dy*46}px)`;const m=v=>Math.abs(v)<.18?0:v;tact.x=m(dx);tact.y=Math.abs(dy)<.45?0:-dy;});
  const f=e=>{if(e.pointerId===id){id=null;tact.x=tact.y=0;joy.style.display='none';k.style.transform='';}};z.addEventListener('pointerup',f);z.addEventListener('pointercancel',f);
  for(const[b,n]of[['tSaut','saut'],['tGrab','grab'],['tBoost','turbo']]){const q=$(b);q.addEventListener('pointerdown',e=>{e.preventDefault();q.setPointerCapture(e.pointerId);tact[n]=true;q.classList.add('on');});for(const v of['pointerup','pointercancel'])q.addEventListener(v,()=>{tact[n]=false;q.classList.remove('on');});}
  $('tPause').addEventListener('click',()=>pause(true));}

// ---------- état du rider ----------
const G=12,GA=11.2;
const J={mode:'sol',x:0,d:0,y:0,v:0,th:0,vy:0,vx:0,vd:0,virage:0,spin:0,base:0,flip:0,vs:0,vf:0,tour:0,salto:0,air:0,charge:0,n:V(0,1,0),q:new THREE.Quaternion(),o:null,rail:null,rs:0,grab:null,grabs:{},adr:.3,score:0,mult:1,tMult:0,chaine:[],meilleure:0,meilleureN:'',nFig:0,tChute:0,tl:9,compress:0,vmax:0,inv:0,regardDer:0,fini:false,railT:0,pen:0};
let hS=0,etat='menu',ralenti=1,secousse=0,prochLoup=500,temps=0,prochTemps=1500,iTemps=0,marque=1000;
const L={on:false,x:0,d:0,th:0,v:0,mode:'',t:0,y:0,p:0};

// ---------- textes ----------
let tInfo;function info(t,s=2.4){const e=$('info');e.textContent=t;e.classList.add('on');clearTimeout(tInfo);tInfo=setTimeout(()=>e.classList.remove('on'),s*1000);}
function petit(t){const e=document.createElement('div');e.textContent=t;$('petits').append(e);setTimeout(()=>e.remove(),1700);while($('petits').children.length>4)$('petits').firstChild.remove();}
let tFig;function figure(nom,pts,fixe){const a=$('fNom'),b=$('fPts');a.textContent=nom;b.textContent=pts;a.classList.add('on');b.classList.toggle('on',!!pts);if(fixe){a.classList.remove('pris');void a.offsetWidth;a.classList.add('pris');}clearTimeout(tFig);tFig=setTimeout(()=>{a.classList.remove('on');b.classList.remove('on');},fixe?1700:400);}
function bonus(nom,pts,cle){J.score+=pts*J.mult;J.adr=Math.min(1,J.adr+pts/3500);petit(`${nom}  +${pts*J.mult}`);if(cle)J.stats[cle]=(J.stats[cle]||0)+1;}

// ---------- figures ----------
function nomAir(){const s=Math.round(Math.abs(J.tour)/PI)*180,f=Math.round(Math.abs(J.salto)/TAU),sens=J.salto<0?'Frontflip':'Backflip',n=['','','Double ','Triple ','Quadruple '][Math.min(f,4)];const t=[];let p=0;
  if(f&&s>=360){t.push(`${n}${J.salto<0?'Rodéo':'Cork'} ${s}`);p+=450*f**1.35+s/180*110*(1+s/1300);}else if(f){t.push(n+sens);p+=450*f**1.35;if(s)p+=100;}else if(s){t.push(`${J.tour>0?'Frontside':'Backside'} ${s}`);p+=s/180*100*(1+s/1100);}
  for(const g in J.grabs)if(J.grabs[g]>.18){t.push(GRABS[g].nom);p+=120+J.grabs[g]*220;}return{t,p:Math.round(p/10)*10};}
function valider(){if(!J.chaine.length)return;const pts=J.chaine.reduce((s,c)=>s+c.p,0),noms=J.chaine.map(c=>c.n).join(' + '),nb=J.chaine.length;J.mult=Math.min(10,J.mult+(J.tMult>0?1:0));if(J.tMult<=0)J.mult=1;J.tMult=7;const tot=Math.round(pts*(1+.25*(nb-1))/10)*10*J.mult;
  J.score+=tot;J.adr=Math.min(1,J.adr+pts/2600);J.nFig++;if(tot>J.meilleure){J.meilleure=tot;J.meilleureN=noms;}figure(noms,`+${tot}${J.mult>1?`  (série ×${J.mult})`:''}`,true);sons.figure(J.mult);J.chaine=[];}
function finAir(){const{t,p}=nomAir();if(t.length)J.chaine.push({n:t.join(' '),p});else if(J.air>1.5)J.chaine.push({n:'Gros saut',p:Math.round(J.air*8)*10});J.tour=J.salto=0;J.grabs={};J.grab=null;}

// ---------- décollage, réception, chute ----------
function decoller(vy,saute){J.mode='air';J.vy=vy;J.air=0;J.tour=0;J.salto=0;J.vs=0;J.vf=0;J.grabs={};J.yB=!saute&&Math.abs(C.y)>.3;J.hMax=J.y;J.tl=tempsVol();J.tl0=J.tl;}
function tempsVol(){let x=J.x,d=J.d,y=J.y,vy=J.vy,t=0;const dt=.07;while(t<5){vy-=GA*dt;x+=J.vx*dt;d+=J.vd*dt;y+=vy*dt;t+=dt;if(vy<6&&W.sol(x,d,y+1).y>=y)return t;}return t;}
function vitesses(g){const c=1/Math.sqrt(1+g*g);J.vx=Math.sin(J.th)*J.v*c;J.vd=Math.cos(J.th)*J.v*c;J.vy=J.v*c*g;}
function chuter(raison){if(J.inv>0||J.mode==='chute')return;J.mode='chute';J.tChute=1.5;J.chaine=[];J.mult=1;J.tMult=0;J.tour=J.salto=0;J.grab=null;J.v=Math.min(J.v,16)*.75;J.vx=Math.sin(J.th)*J.v;J.vd=Math.cos(J.th)*J.v;J.vf=-7-Math.random()*4;J.vs=(Math.random()-.5)*9;sons.chute();secousse=1;gerbe(MOBILE?40:130,J.x,J.y,-J.d,7,J.vx*.5,-J.vd*.5);figure(raison,'',true);J.stats.chutes++;$('fPts').classList.remove('on');}
function atterrir(S){const g=W.pente(S.o,J.x,J.d,Math.sin(J.th),Math.cos(J.th)),vg=J.v;const hv=Math.hypot(J.vx,J.vd),choc=clamp((hv*g-J.vy)/16,0,1.6);
  const eS=J.spin-Math.round(J.spin/PI)*PI,eF=J.flip-Math.round(J.flip/TAU)*TAU;J.y=S.y;J.o=S.o;
  if(Math.abs(eF)>1.2||Math.abs(eS)>1.18){chuter(Math.abs(eF)>1.2?'Réception sur la tête':'Réception de travers');return;}
  const c=1/Math.sqrt(1+g*g);J.v=Math.max(4,(hv+J.vy*g)*c);J.mode='sol';J.base=Math.round(J.spin/PI)*PI;J.flip=0;J.compress=Math.min(1,.35+choc*.6);
  if(J.air>.3){sons.reception(Math.min(1,choc));gerbe((MOBILE?12:34)*(.4+choc)|0,J.x,J.y,-J.d,2+choc*4,J.vx*.45,-J.vd*.45);secousse=Math.max(secousse,choc*.45);}
  if(Math.abs(eS)>.75){J.v*=.85;petit('Limite !');}
  if(S.o?.type==='chalet'&&!S.o.pose&&S.o.s>0){S.o.pose=true;bonus('Sur le toit !',300,'toits');}
  if(J.air>.35)finAir();valider();}

function accrocher(x,d,y,ry,force){const c=W.troncons.get(Math.floor(d/W.L));if(!c||J.railT>0)return false;for(const o of c.rails){W.locale(o,x,d);if(o.s<-1.4||o.s>o.Lo-1.5||Math.abs(o.w)>1.25)continue;const h=y-o.y(clamp(o.s,0,o.Lo));if(h<-.55||h>.55||ry>o.pv0+3.5)continue;
    const da=Math.atan2(Math.sin(J.th-o.al),Math.cos(J.th-o.al));if(Math.abs(da)>.8)continue;const eF=J.flip-Math.round(J.flip/TAU)*TAU;if(Math.abs(eF)>1.3)continue;
    if(J.mode==='air'&&J.air>.35)finAir();else{J.tour=J.salto=0;}J.flip=0;J.mode='rail';J.rail=o;J.rs=Math.max(0,o.s);J.v=Math.max(8,Math.hypot(J.vx,J.vd)||J.v);J.railW=o.w;J.railM=0;J.glisse=Math.round(J.spin/(PI/2))*PI/2;J.railN={};sons.barre();secousse=Math.max(secousse,.15);return true;}return false;}

// ---------- un pas de simulation ----------
function pas(dt){J.inv-=dt;J.railT-=dt;J.tMult-=dt;if(J.tMult<=0&&J.mode==='sol')J.mult=1;J.compress=Math.max(0,J.compress-dt*1.9);
  if(J.mode==='sol')pasSol(dt);else if(J.mode==='air')pasAir(dt);else if(J.mode==='rail')pasRail(dt);else pasChute(dt);
  if(J.mode!=='chute')obstacles();J.vmax=Math.max(J.vmax,J.v);}
function pasSol(dt){J.virage=amorti(J.virage,C.x,7,dt);const frein=C.y<-.3,tuck=C.y>.3,al=W.capAxe(J.d);
  J.th+=J.virage*(frein?2.3:1.95)/(1+J.v*.034)*dt;const lat=W.pente(J.o,J.x,J.d,Math.cos(J.th),-Math.sin(J.th));J.th-=lat*G*.42/Math.max(J.v,7)*dt;if(Math.abs(C.x)<.1)J.th+=clamp(al-J.th,-1,1)*.55*dt;J.th=clamp(J.th,al-1.35,al+1.35);
  const sx=Math.sin(J.th),cd=Math.cos(J.th),g=W.pente(J.o,J.x,J.d,sx,cd),c=1/Math.sqrt(1+g*g);let a=-G*g*c-(tuck?.0027:.0042)*J.v*J.v-.55-Math.abs(J.virage)*J.v*.055;if(J.v<7)a+=2.5;if(frein)a-=J.v>3?9:0;
  if(C.turbo&&J.adr>0){a+=10*(1-J.v/46);J.adr=Math.max(0,J.adr-dt*.28);J.turbo=true;}else J.turbo=false;J.v=clamp(J.v+a*dt,1.5,46);
  const hv=J.v*c;J.vx=sx*hv;J.vd=cd*hv;const nx=J.x+J.vx*dt,nd=J.d+J.vd*dt,vy=hv*g;
  // saut : on se détend au relâchement
  if(C.saut)J.charge=Math.min(1,J.charge+dt*1.9);else if(J.charge>0){const p=J.charge;J.charge=0;J.x=nx;J.d=nd;J.y+=vy*dt+.04;decoller(vy+3.4+p*3.4,true);J.railT=0;sons.saut(p);gerbe(8,J.x,J.y,-J.d,2);return;}
  const S=W.sol(nx,nd,J.y+Math.max(0,vy*dt)),vs=(S.y-J.y)/dt;J.x=nx;J.d=nd;
  if((vy-vs)/dt>G*2.4&&vy-vs>.35&&J.v>4){const o=J.o;J.y+=vy*dt;decoller(vy,J.charge>0);J.charge=0;if(o?.rail){J.y=Math.max(J.y,o.rail.y(0)+.05);J.vy=Math.min(J.vy,o.rail.pv0+.6);}return;}
  J.y=S.y;J.o=S.o;if(S.o?.type==='chalet'&&S.o.s>0&&!S.o.pose){S.o.pose=true;bonus('Sur le toit !',300,'toits');}if(S.o?.rail)J.th=amorti(J.th,S.o.al-clamp(S.o.w*.12,-.2,.2),6,dt);
  J.spin=amorti(J.spin,J.base+(frein?Math.sign(J.virage||1)*1.15:J.virage*.2),frein?6:9,dt);J.flip=amorti(J.flip,0,9,dt);}
function pasAir(dt){J.air+=dt;J.vy-=GA*dt;J.th+=C.x*.12*dt;const h=Math.hypot(J.vx,J.vd);J.vx=Math.sin(J.th)*h;J.vd=Math.cos(J.th)*h;J.x+=J.vx*dt;J.d+=J.vd*dt;J.y+=J.vy*dt;J.tl-=dt;J.v=Math.hypot(h,J.vy);
  if(J.yB&&Math.abs(C.y)<.3)J.yB=false;const cy=J.yB?0:C.y,cx=J.air>.12?C.x:0;
  // vrilles : libres tant qu'on appuie, puis l'assistance remet la planche dans l'axe
  if(Math.abs(cx)>.15)J.vs=amorti(J.vs,-cx*7.4,6,dt);else{const v=Math.round((J.spin+J.vs*.16)/PI)*PI;J.vs=amorti(J.vs,clamp((v-J.spin)*7,-7,7),9,dt);}
  if(Math.abs(cy)>.3)J.vf=amorti(J.vf,-cy*6.3,6,dt);else{const v=Math.round((J.flip+J.vf*.2)/TAU)*TAU;J.vf=amorti(J.vf,clamp((v-J.flip)*6,-6.3,6.3),9,dt);}
  J.spin+=J.vs*dt;J.flip+=J.vf*dt;J.tour-=J.vs*dt;J.salto+=J.vf*dt;J.grab=J.air>.1&&J.tl>.24?C.grab:null;if(J.grab)J.grabs[J.grab]=(J.grabs[J.grab]||0)+dt;
  const c=W.troncons.get(Math.floor(J.d/W.L));if(c)for(const o of c.objets)if(o.type==='chalet'&&!o.vole&&J.air>.2){W.locale(o,J.x,J.d);if(o.s>1&&o.s<o.Lr&&Math.abs(o.w)<o.La/2&&J.y>o.haut-1.2){o.vole=true;if(!o.pose)bonus('Par-dessus le toit !',600,'toits');}}
  if(L.on&&!L.saute&&Math.hypot(L.x-J.x,L.d-J.d)<2.4&&J.y-L.y>1){L.saute=true;bonus('Par-dessus le loup !',800,'loups');}
  if(accrocher(J.x,J.d,J.y,J.vy))return;const S=W.sol(J.x,J.d,J.y+Math.max(0,-J.vy*dt));if(J.y<=S.y&&J.air>.03)atterrir(S);}
function pasRail(dt){const o=J.rail,p=(o.y(Math.min(o.Lo,J.rs+.3))-o.y(Math.max(0,J.rs-.1)))/.4;J.v=clamp(J.v+(-G*p*.9-.0035*J.v*J.v-.25)*dt,6,42);J.rs+=J.v*dt;J.railM+=J.v*dt;J.railW=amorti(J.railW,0,14,dt);J.th=o.al;
  if(Math.abs(C.x)>.3)J.glisse=J.railBase(C.x);else if(C.y>.3||C.y<-.3)J.glisse=Math.round(J.glisse/PI)*PI;J.spin=amorti(J.spin,J.glisse,11,dt);
  const trav=Math.abs(Math.sin(J.spin))>.7,nom=trav?'Boardslide':C.y>.3?'Nose press':C.y<-.3?'Tail press':'50-50';J.railN[nom]=(J.railN[nom]||0)+J.v*dt;
  const q=W.monde2(o,J.rs,J.railW);J.x=q.x;J.d=q.d;J.y=o.y(Math.min(J.rs,o.Lo));J.vx=Math.sin(J.th)*J.v;J.vd=Math.cos(J.th)*J.v;J.vy=J.v*p;
  if(C.saut)J.charge=Math.min(1,J.charge+dt*2.2);const saute=!C.saut&&J.charge>0;
  if(saute||J.rs>=o.Lo){const noms=Object.keys(J.railN).filter(k=>J.railN[k]>2);let pt=0;for(const k in J.railN)pt+=J.railN[k]*({'50-50':12,Boardslide:22}[k]||18);if(J.railM>2.5)J.chaine.push({n:(noms.length?noms.join(' → '):'50-50')+(o.genre==='tronc'?' sur tronc':''),p:Math.round(pt/10)*10});J.stats.rails+=J.railM;const ch=J.charge;J.charge=0;J.y+=.05;const vy=J.vy+(saute?3.2+ch*3.4:1.4);decoller(vy,saute);J.railT=.35;if(saute)sons.saut(ch);}}
J.railBase=s=>{const b=Math.round(J.base/PI)*PI;return b-s*PI/2;};
function pasChute(dt){J.tChute-=dt;const f=Math.exp(-dt*1.1);J.vx*=f;J.vd*=f;J.x+=J.vx*dt;J.d+=J.vd*dt;const S=W.sol(J.x,J.d,J.y+.3);J.vy-=GA*dt;J.y+=J.vy*dt;const k=Math.exp(-dt*1.4);if(J.y<=S.y){J.y=S.y;J.vy=Math.max(J.vy,-1.5);J.o=S.o;if(Math.random()<dt*50)gerbe(3,J.x,J.y,-J.d,2.4,J.vx*.4,-J.vd*.4);}J.vf*=k;J.vs*=k;J.flip+=J.vf*dt;J.spin+=J.vs*dt;J.v=Math.hypot(J.vx,J.vd);
  if(J.tChute<=0){J.mode='sol';J.v=Math.max(8,J.v);J.flip=0;J.spin=J.base=0;J.th=W.capAxe(J.d);J.inv=1.6;J.vf=J.vs=0;J.compress=1;J.y=W.sol(J.x,J.d,J.y+.5).y;}}
function obstacles(){const c=W.troncons.get(Math.floor(J.d/W.L));if(!c)return;
  if(J.mode!=='rail')for(const o of c.objets){W.locale(o,J.x,J.d);const a=Math.abs(o.w);if(o.type==='chalet'){if(o.s>.5&&o.s<o.Lr-.6&&a<5.9){const h=o.y0+2.6+2.5*(1-Math.abs(2*o.s/o.Lr-1));if(J.y<h-1){const sg=Math.sign(o.w)||1,q=W.monde2(o,o.s,sg*(a>4.4?6.1:8));if(a>4.4){J.x=q.x;J.d=q.d;J.v*=.985;J.th=amorti(J.th,o.al+sg*.12,8,.016);}else{const r=W.monde2(o,-.6,o.w);J.x=r.x;J.d=r.d;chuter('Dans le chalet !');J.x=q.x;J.d=q.d;J.vx=Math.sin(o.al)*7;J.vd=Math.cos(o.al)*7;J.y=W.hauteur(J.x,J.d)+.2;}}}}
    else if(o.s>.5&&o.s<o.Lo&&a<o.La/2&&J.y<o.libre(o.s,o.w,J.x,J.d)-.9){const q=W.monde2(o,o.s,(Math.sign(o.w)||1)*(o.La/2+.1));J.x=q.x;J.d=q.d;J.v*=.97;}}
  for(const a of c.arbres){const dx=J.x-a.x,dd=J.d-a.d,q=dx*dx+dd*dd;if(q>9)continue;const r=Math.sqrt(q);if(J.y>a.y+a.h*.85)continue;if(r<a.r+.28){if(J.inv>0)continue;chuter(a.roc?'Rocher !':'Sapin !');const s=dx>=0?1:-1;J.x=a.x+s*(a.r+1);J.vx+=s*3;return;}
    if(!a.vu&&dd>0&&r<a.r+1.35&&J.v>15&&J.mode!=='rail'){a.vu=true;bonus('Frôlé',60);sons.rase();}}}

// ---------- loup ----------
function apparaitre(mode){const m=mode||['croise','suit','hurle','suit'][Math.random()*4|0],s=Math.random()<.5?-1:1;Object.assign(L,{on:true,mode:m,s,t:0,vu:false,saute:false,p:0});
  if(m==='croise'){L.d=J.d+Math.max(75,J.v*3);L.x=W.axe(L.d)+s*30;L.v=9;}else if(m==='suit'){L.d=J.d+34;L.x=W.axe(L.d)+s*27;L.v=Math.max(12,J.v*.8);}else{L.d=J.d+115;L.x=W.axe(L.d)+s*13;L.v=0;}
  L.th=W.capAxe(L.d);L.y=W.hauteur(L.x,L.d);loup.g.visible=true;setTimeout(()=>L.on&&sons.loup(),m==='hurle'?700:100);info(m==='hurle'?'Un loup hurle sur la piste':m==='suit'?'Un loup court à tes côtés':'Un loup traverse !',2.6);J.stats.vus++;}
function majLoup(dt){if(!L.on){if(etat==='jeu'&&J.d>prochLoup){prochLoup=J.d+550+Math.random()*700;apparaitre();}return;}L.t+=dt;const al=W.capAxe(L.d),dist=Math.hypot(L.x-J.x,L.d-J.d);let cap=al,v=L.v;
  if(L.mode==='croise'){cap=al-L.s*1.15;v=11;}else if(L.mode==='suit'){const ecart=J.d+3.5-L.d;const cible=W.axe(L.d)+(J.x-W.axe(J.d))+L.s*(3.4+1.2*Math.sin(L.t*.7));if(L.t<11){v=clamp(J.v+ecart*.9,6,42);cap=al+clamp((cible-L.x)*.16,-.9,.9);}else{cap=al+L.s*.95;v=15;}}else{v=0;cap=Math.atan2(J.x-L.x,-(J.d-L.d))+0;cap=Math.atan2(J.x-L.x,J.d-L.d);}
  L.v=amorti(L.v,v,3,dt);L.th+=Math.atan2(Math.sin(cap-L.th),Math.cos(cap-L.th))*(1-Math.exp(-5*dt));L.x+=Math.sin(L.th)*L.v*dt;L.d+=Math.cos(L.th)*L.v*dt;
  // le loup esquive toujours : jamais de choc
  if(dist<1.5&&J.y-L.y<1.2&&L.mode!=='hurle')L.x+=Math.sign(L.x-J.x||1)*dt*9;
  const S=W.sol(L.x,L.d,L.y+2);L.y=S.y;const p=W.pente(S.o,L.x,L.d,Math.sin(L.th),Math.cos(L.th),.9);L.p=amorti(L.p,Math.atan(p),10,dt);
  loup.g.position.set(L.x,L.y,-L.d);loup.g.rotation.set(0,0,0);loup.g.rotation.order='YXZ';loup.g.rotation.y=PI-L.th;loup.g.rotation.x=-L.p;
  if(L.mode==='hurle')loup.hurler(L.t);else loup.galoper(dt,L.v);loup.oeil.emissiveIntensity=lerp(.25,3,ciel.etat.etoiles);
  if(L.v>5&&Math.random()<dt*28)grain(L.x+(Math.random()-.5)*.4,L.y+.1,-L.d,(Math.random()-.5)*2,1+Math.random()*1.6,L.v*.1,.14+Math.random()*.2,.5,.6,7,2);
  if(!L.vu&&dist<3.6&&etat==='jeu'){L.vu=true;bonus('Frôlé le loup !',250,'loups');}
  if(L.d<J.d-30||L.d>J.d+260||Math.abs(L.x-W.axe(L.d))>58){L.on=false;loup.g.visible=false;}}

// ---------- pose et orientation du rider ----------
const mX=V(),mY=V(),mZ=V(),mm=new THREE.Matrix4(),qb=new THREE.Quaternion(),q1=new THREE.Quaternion(),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1),nor=V();
const POS={ride:{acc:.36,tw:.45,m0:V(.3,1.0,-.62),m1:V(.12,1.02,.6)},tuck:{acc:.82,tw:.75,m0:V(.42,.74,-.42),m1:V(.38,.74,.0)},charge:{acc:.98,tw:.3,m0:V(.35,.62,-.6),m1:V(-.1,.72,.66)},air:{acc:.6,tw:.35,m0:V(.12,1.2,-.78),m1:V(.02,1.18,.78)},rail:{acc:.55,tw:.25,m0:V(.12,1.12,-.8),m1:V(.02,1.15,.8)},chute:{acc:.75,tw:0,m0:V(.2,1.25,-.7),m1:V(.3,1.1,.72)}};
const cib={m0:V(),m1:V()};
// positions en l'air : on se déplie à l'impulsion, le corps mène la rotation, puis les jambes se tendent pour la réception
const air={m0:V(),m1:V()},melange=(o,c,k)=>{if(k<=0)return;for(const n of['acc','tw','av','cambre','rx','ry','rz','p0','p1','tete','bas'])o[n]=lerp(o[n]||0,c[n]||0,k);o.m0.lerp(c.m0,k);o.m1.lerp(c.m1,k);};
const PA={pop:{acc:.04,tw:.3,cambre:.22,m0:V(.12,1.52,-.5),m1:V(.02,1.45,.5),bas:-.1},vol:{acc:.17,tw:.3,rx:.1,m0:V(.1,1.34,-.74),m1:V(.0,1.22,.74),bas:.25},
  vrille:{acc:.42,tw:.2,m0:V(.36,1.12,-.3),m1:V(.32,1.1,.26)},boule:{acc:1.02,tw:.1,m0:V(.33,.62,-.36),m1:V(.33,.62,.36),bas:.5},recep:{acc:.2,tw:.4,rx:-.12,m0:V(.2,1.14,-.74),m1:V(.08,1.16,.74),bas:.75}};
function poseAir(){const a=J.air,v=clamp(J.vs/7.4,-1,1),f=clamp(Math.abs(J.vf)/6.3,0,1);Object.assign(air,{acc:0,tw:0,av:0,cambre:0,rx:0,ry:0,rz:0,p0:0,p1:0,tete:0,bas:0});melange(air,J.tl0<.7?PA.recep:PA.vol,1);
  // petit « shifty » de style quand on vole droit
  const calme=(1-Math.abs(v))*(1-f)*smooth(.5,1,J.tl0);air.ry+=Math.sin(a*2.6)*.38*calme;air.tw-=Math.sin(a*2.6)*.3*calme;
  melange(air,PA.vrille,Math.abs(v));air.tw+=v*.75;air.tete=v*.85;air.ry-=v*.22;const c=Math.cos(v*.5),s=Math.sin(v*.5);for(const m of[air.m0,air.m1])m.set(m.x*c+m.z*s,m.y,m.z*c-m.x*s);
  melange(air,PA.boule,f*smooth(.1,.38,a));if(J.vf>1)air.cambre+=.5*f*(1-smooth(.15,.45,a));
  if(J.grab){const h=J.grabs[J.grab]||0,g=GRABS[J.grab],st=lerp(.55,1.08,smooth(.05,.6,h));melange(air,g,1);air.rx*=st;air.ry*=st;air.rz*=st;air.tw+=v*.2;}
  melange(air,PA.pop,(1-smooth(.1,.3,a))*(J.grab?.4:1)*(J.tl0>.7?1:.5));if(!J.grab)melange(air,PA.recep,smooth(.42,.12,J.tl)*(1-f*.5));return air;}
function placer(dt){const sx=Math.sin(J.th),cz=-Math.cos(J.th);
  if(J.mode==='sol'||J.mode==='chute'){const a=W.pente(J.o,J.x,J.d,1,0,.5),b=W.pente(J.o,J.x,J.d,0,1,.5);nor.set(-a,1,b).normalize();}else if(J.mode==='rail'){const p=J.vy/J.v;nor.set(-p*sx,1,-p*cz).normalize();}else{const p=clamp(J.vy/Math.max(6,Math.hypot(J.vx,J.vd)),-.75,.35)*.75;nor.set(-p*sx,1,-p*cz).normalize();}
  J.n.lerp(nor,1-Math.exp(-dt*(J.mode==='air'?4:16))).normalize();mZ.set(-sx,0,-cz);mZ.addScaledVector(J.n,-mZ.dot(J.n)).normalize();mX.crossVectors(J.n,mZ);qb.setFromRotationMatrix(mm.makeBasis(mX,J.n,mZ));
  J.pen=amorti(J.pen,J.mode==='sol'?J.virage*clamp(J.v/26,.15,1)*.72:J.mode==='air'?-J.vs*.035:0,9,dt);
  const p=rider.p,hc=lerp(.86,.55,p.acc);J.q.copy(qb).multiply(q1.setFromAxisAngle(AZ,-J.pen)).multiply(q1.setFromAxisAngle(AX,J.flip)).multiply(q1.setFromAxisAngle(AY,J.spin)).multiply(rider.qT);
  const g=rider.g;g.quaternion.copy(J.q);const piv=J.mode==='air'||J.mode==='chute'?1:0;J.piv=amorti(J.piv||0,piv,10,dt);mY.set(0,hc,0).applyQuaternion(J.q);g.position.set(J.x,J.y,-J.d).addScaledVector(J.n,hc*J.piv+.02).addScaledVector(mY,-J.piv);// en l'air, ce sont les genoux qui remontent la planche vers le corps
  if(J.mode==='air')J.leve=amorti(J.leve||0,1,8,dt);else J.leve=amorti(J.leve||0,0,14,dt);g.position.y+=(.86-lerp(.9,.47,p.acc))*.85*J.leve;
  if(J.mode==='chute')g.position.y+=.25;
  let c;if(J.mode==='chute')c=POS.chute;else if(J.mode==='air')c=poseAir();else if(J.mode==='rail')c=C.saut?POS.charge:POS.rail;else c=C.saut?POS.charge:C.y>.3||J.turbo?POS.tuck:POS.ride;
  const k=J.mode==='sol'?Math.abs(J.virage):0;cib.acc=clamp(c.acc+k*.22+J.compress*.55,0,1.02);cib.tw=c.tw+(J.mode==='sol'&&C.saut?C.x*.55:0);for(const n of['rx','ry','rz','p0','p1','tete','bas'])cib[n]=c[n]||0;cib.cambre=c.cambre||0;cib.av=(c.av||0)+(J.mode==='rail'?(C.y>.3?-1.2:C.y<-.3?1.2:0):0);cib.pen=J.virage*Math.cos(J.spin)*(J.mode==='sol'?1.6:0);cib.regard=J.mode==='sol'||J.mode==='rail'?(Math.cos(J.spin)>=-.05?1:-1):1;cib.m0.copy(c.m0);cib.m1.copy(c.m1);
  const t=ciel.U.t.value,o=.03+J.v*.0008;cib.m0.y+=Math.sin(t*3.1)*o+k*.12;cib.m1.y+=Math.sin(t*2.7+1)*o+k*.2;if(J.mode==='chute'){cib.m0.y+=Math.sin(t*13)*.35;cib.m1.y+=Math.cos(t*11)*.35;}
  rider.viser(cib,J.mode==='air'?(J.air<.2?15:J.grab?11:8.5):9,dt);rider.poser();
  // neige soulevée
  if(J.mode==='sol'&&etat!=='menu'){const f=Math.abs(J.virage)*clamp(J.v/20,0,1.4)+(C.y<-.3&&J.v>4?1.3:0);J.pg=(J.pg||0)+dt*(J.v*1.2+f*(LEGER?80:210));const cote=Math.sign(J.virage)||1;while(J.pg>1){J.pg--;const r=Math.random(),l=(r-.5)*1.4;const cr=Math.cos(J.th),sr=Math.sin(J.th);grain(J.x+Math.sin(J.th)*l-cote*cr*.12,J.y+.04,-(J.d+Math.cos(J.th)*l)-cote*sr*.12,J.vx*.5-cote*cr*(1+f*4.5)*Math.random(),.6+f*3.4*Math.random(),-J.vd*.5-cote*sr*(1+f*4.5)*Math.random(),.07+Math.random()*(.1+f*.32),.35+Math.random()*(.3+f*.45),.35+f*.4,7,2.2);}}
  if(J.turbo&&Math.random()<.7)grain(J.x+(Math.random()-.5)*.6,J.y+.2,-J.d+.8,J.vx*.4,1.5+Math.random()*2,-J.vd*.4,.5,.8,.5,2,3);}

// ---------- caméra ----------
const K={th:0,p:V(),l:V(),init:false,fov:66,dist:6};
function camera(dt){const cible=J.mode==='rail'?J.rail.al:J.th;K.th+=(cible-K.th)*(1-Math.exp(-dt*(J.mode==='air'?2:3.6)));J.regardDer=amorti(J.regardDer,C.der||J.fini?1:0,9,dt);
  const air=J.mode==='air'?1:0;K.gros=amorti(K.gros||0,air&&J.tl0>1.1&&J.tl>.4?1:0,2.8,dt);K.dist=amorti(K.dist,(MOBILE?5.2:4.5)+J.v*.038+air*.35,3,dt);const ht=1.85+air*.6-K.gros*.5,a=K.th+(K.cote=amorti(K.cote||0,J.mode==='rail'?-.4:J.mode==='air'&&J.tl0>1.1&&J.tl>.45?-.62:0,2.6,dt))+J.regardDer*PI,sx=Math.sin(a),cd=Math.cos(a);
  const dc=K.dist-K.gros*1.25,x=J.x-sx*dc,d=J.d-cd*dc;const pente=W.pente(null,J.x,J.d,Math.sin(K.th),Math.cos(K.th),6);let y=J.y+ht-pente*K.dist*(J.regardDer>.5?-.5:.72);const s=W.sol(x,d,y+3).y;y=Math.max(y,s+1);if(J.regardDer>.5)y=Math.max(y,J.y+1.2);
  const p=V(x,y,-d);if(!K.init){K.p.copy(p);K.init=true;}K.p.x=p.x;K.p.z=p.z;K.p.y=amorti(K.p.y,p.y,air?7:11,dt);if(Math.abs(K.p.y-p.y)>5)K.p.y=p.y+Math.sign(K.p.y-p.y)*5;K.p.y=Math.max(K.p.y,s+.7);
  secousse=Math.max(0,secousse-dt*1.6);const se=secousse*.28+Math.max(0,J.v-24)*.0011+(av.on?smooth(70,8,J.d-av.d)*.09:0),t=ciel.U.t.value*31;cam.position.copy(K.p).add(V(Math.sin(t)*se,Math.sin(t*1.31+1)*se,Math.sin(t*.83+2)*se));
  const va=J.regardDer>.5?-3:lerp(7,1.1,K.gros),l=V(J.x+Math.sin(K.th)*va,J.y+1.0+(J.regardDer>.5?.4:va*pente*.55),-(J.d+Math.cos(K.th)*va));if(!K.lInit){K.l.copy(l);K.lInit=true;}K.l.x=l.x;K.l.z=l.z;K.l.y=amorti(K.l.y,l.y,air?9:13,dt);if(Math.abs(K.l.y-l.y)>4)K.l.y=l.y+Math.sign(K.l.y-l.y)*4;
  cam.up.set(Math.sin(-J.pen*.12)*-Math.cos(K.th),1,0);cam.lookAt(K.l);K.fov=amorti(K.fov,(innerWidth<innerHeight?78:62)+clamp(J.v-8,0,34)*.5+(J.turbo?7:0),3,dt);cam.fov=K.fov;cam.updateProjectionMatrix();}
function cameraMenu(dt){const t=temps*.07;K.init=K.lInit=false;const a=2.55+Math.sin(t)*.35,r=innerWidth<700?5.6:4.3;const x=J.x+Math.sin(a)*r,d=J.d-Math.cos(a)*r;cam.position.set(x,Math.max(J.y+1.35,W.hauteur(x,d)+.8),-d);const dr=V().set(J.x,J.y+.95,-J.d).sub(cam.position).normalize(),cote=dr.clone().cross(AY).normalize();cam.up.set(0,1,0);cam.lookAt(V(J.x,J.y+.95,-J.d).addScaledVector(cote,innerWidth<700?0:-1.25));cam.fov=44;cam.updateProjectionMatrix();}

// ---------- partie ----------
function depart(){J.stats={chutes:0,toits:0,loups:0,rails:0,vus:0};Object.assign(J,{mode:'sol',d:6,v:0,vy:0,vx:0,vd:0,virage:0,spin:0,base:0,flip:0,vs:0,vf:0,tour:0,salto:0,charge:0,o:null,grab:null,grabs:{},adr:.35,score:0,mult:1,tMult:0,chaine:[],meilleure:0,meilleureN:'',nFig:0,compress:0,vmax:0,inv:0,fini:false,railT:0,turbo:false,air:0});J.x=W.axe(6);J.th=W.capAxe(6);K.th=J.th;J.y=W.hauteur(J.x,J.d);tr.length=0;for(const p of part)p.v=0;L.on=false;loup.g.visible=false;prochLoup=420+Math.random()*250;prochTemps=1400;marque=1000;Object.assign(av,{on:false,d:-60,v:0});ralenti=1;secousse=0;hS=0;}
function montagne(){W.nouvelleMontagne(scene,(Math.random()*1e6)|0);depart();W.majMonde(J.d,true);if(reg.temps==='variable')iTemps=0;ciel.choisir(reg.temps==='variable'?ORDRE[0]:reg.temps,true);}
const ecran=(...n)=>{for(const e of['menu','hud','pause','fin','tactile']){$(e).classList.toggle('on',n.includes(e));$(e).classList.toggle('actif',n.includes(e)&&e!=='hud');}};
function lancer(){sons.init();document.activeElement?.blur();if(etat==='fin'||etat==='pause')montagne();etat='jeu';J.v=6;K.init=K.lInit=false;ecran('hud','tactile');sons.pause(false);info(MOBILE?'Maintiens « Saut », puis relâche au bord du tremplin':'Maintiens Espace, puis relâche au bord du tremplin',4);
  if(MOBILE&&!window.ReactNativeWebView&&!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}
function pause(p){if(p&&etat==='jeu'){etat='pause';ecran('hud','pause');sons.pause(true);$('reprendre').focus();}else if(!p&&etat==='pause'){etat='jeu';ecran('hud','tactile');sons.pause(false);document.activeElement?.blur();}}
const nb=n=>Math.round(n).toLocaleString('fr-FR');
function terminer(titre,texte){etat='fin';sons.pause(false);sons.silence();const cle='rec_'+reg.mode,r=lire(cle,{score:0,dist:0}),neuf=J.score>r.score;ecrire(cle,{score:Math.max(r.score,J.score),dist:Math.max(r.dist,J.d)});$('finT').textContent=titre;$('finP').textContent=neuf&&J.score>0?'Nouveau record !':texte;
  $('bilan').replaceChildren(...[['Score',nb(J.score)],['Distance',nb(J.d)+' m'],['Vitesse maximale',nb(J.vmax*3.6)+' km/h'],['Figures réussies',nb(J.nFig)],['Toits franchis',nb(J.stats.toits)],['Glissé sur les barres',nb(J.stats.rails)+' m']].map(([a,b])=>{const d=document.createElement('div'),t=document.createElement('dt'),v=document.createElement('dd');t.textContent=a;v.textContent=b;d.append(t,v);return d;}));ecran('fin');$('rejouer').focus();}
function menu(){montagne();etat='menu';ecran('menu');afficherRecord();}
function emporte(){J.fini=true;J.mode='chute';J.tChute=9;J.vf=-6;sons.chute();secousse=1.2;gerbe(120,J.x,J.y,-J.d,9);setTimeout(()=>{if(J.fini&&etat==='jeu')terminer('Emporté !',J.meilleureN?`Ta plus belle figure : ${J.meilleureN}`:'L\u2019avalanche t\u2019a rattrapé.');},2300);}

function groupe(id,liste,cle,past){$(id).replaceChildren(...liste.map(([v,n,c])=>{const b=document.createElement('button');b.type='button';if(past){b.className='past';b.style.background=c;b.setAttribute('aria-label',n);b.title=n;}else b.textContent=n;b.setAttribute('aria-pressed',reg[cle]===v);b.onclick=()=>{reg[cle]=v;ecrire('reglages',reg);for(const q of $(id).children)q.setAttribute('aria-pressed',q===b);if(cle==='tenue')rider.habiller(TENUES[v]);if(cle==='temps')ciel.choisir(v==='variable'?ORDRE[0]:v);afficherRecord();};return b;}));}
groupe('oMode',[['avalanche','Fuir l\u2019avalanche'],['libre','Balade libre']],'mode');groupe('oTemps',[['variable','Changeant'],['soleil','Soleil'],['couchant','Couchant'],['nuit','Nuit polaire'],['tempete','Tempête']],'temps');groupe('oTenue',TENUES.map((t,i)=>[i,t.nom,'#'+t.veste.toString(16).padStart(6,'0')]),'tenue',true);
reg.image=QUALITE;$('oImage').replaceChildren(...[['rapide','Rapide'],['belle','Belle (PC puissant)']].map(([v,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',v===QUALITE);b.onclick=()=>{if(v===QUALITE)return;ecrire('qualite',v);location.reload();};return b;}));
function afficherRecord(){const r=lire('rec_'+reg.mode,null);$('record').textContent=r&&r.score?`Record : ${nb(r.score)} points, ${nb(r.dist)} m`:'';}
$('go').onclick=lancer;$('reprendre').onclick=()=>pause(false);$('recommencer').onclick=$('rejouer').onclick=lancer;$('versMenu').onclick=()=>terminer('Belle descente',J.meilleureN?`Ta plus belle figure : ${J.meilleureN}`:'À la prochaine !');$('finMenu').onclick=menu;

// ---------- boucle ----------
let acc=0,dernier=performance.now(),lent=0,nIm=0,tFumee=0;
function simuler(dt){temps+=dt;commandes();
  if(etat==='jeu'){
    let cible=1;if(J.mode==='air'&&!MOBILE){const c=W.troncons.get(Math.floor(J.d/W.L));if(c)for(const o of c.objets)if(o.type==='chalet'){W.locale(o,J.x,J.d);if(o.s>-5&&o.s<o.Lr+2&&Math.abs(o.w)<8)cible=.5;}if(J.tl0>2.3&&Math.abs(J.vy)<2.6)cible=Math.min(cible,.62);}ralenti=amorti(ralenti,cible,7,dt);
    const ds=dt*ralenti;acc+=ds;const h=1/120;while(acc>=h){acc-=h;if(!J.fini||J.mode==='chute')pas(h);}
    if(J.mode==='air'){J.tl=tempsVol();const{t,p}=nomAir();if(t.length)figure([...J.chaine.map(c=>c.n),t.join(' ')].join(' + '),nb(p));}else if(J.mode==='rail'){const k=Object.keys(J.railN).pop();if(k)figure([...J.chaine.map(c=>c.n),k].join(' + '),nb(J.railM)+' m');}
    if(reg.mode==='avalanche'&&!J.fini){if(!av.on&&J.d>230){av.on=true;av.d=J.d-150;av.v=20;info('Avalanche !',3);sons.alarme();secousse=.8;}
      if(av.on){av.v=clamp(22+J.d*.0017,22,31);av.d=Math.max(av.d+av.v*ds,J.d-165);if(J.d-av.d<2.5)emporte();}}
    else if(J.fini)av.d+=22*ds;
    if(reg.temps==='variable'&&J.d>prochTemps){prochTemps+=1400;iTemps=(iTemps+1)%ORDRE.length;ciel.choisir(ORDRE[iTemps]);}
    if(J.d>marque){petit(`${marque/1000} km`);marque+=1000;}
    W.majMonde(J.d,false,ciel);placer(ds);majLoup(ds);sons.maj(J.v,J.mode,Math.min(1,Math.abs(J.virage)+(C.y<-.3?.8:0)),av.on?smooth(165,5,J.d-av.d):0,ralenti);camera(dt);majAvalanche(ds);majPart(ds);majTrace();
    for(const c of W.troncons.values())for(const f of c.fumees)if(Math.abs(f.d-J.d)<220&&Math.random()<dt*5)grain(f.x,f.y,-f.d,1+Math.random()*.5,1.6+Math.random(),(Math.random()-.5)*.5,.55+Math.random()*.4,3.4,.3,-1.4,3.5);
  }else if(etat==='menu'){W.majMonde(J.d,false,ciel);J.v=0;J.mode='sol';C.x=C.y=0;C.saut=false;C.turbo=false;placer(dt);cameraMenu(dt);majPart(dt);mur.visible=false;if(tr.length===0)majTrace();}
  if(etat!=='pause')ciel.maj(etat==='menu'?dt*2:dt,cam,rider.g.position.clone().add(V(Math.sin(K.th)*24,-6,-Math.cos(K.th)*24)));}
function affichage(){hS=lerp(hS,J.score,.2);if(Math.abs(hS-J.score)<2)hS=J.score;$('score').textContent=nb(hS);$('serie').textContent=J.mult>1?`points, série ×${J.mult}`:'points';$('dist').textContent=nb(Math.max(0,J.d-6));$('vit').textContent=nb(J.v*3.6);$('jB').style.transform=`scaleX(${J.adr})`;
  const e=J.d-av.d;$('gA').style.display=reg.mode==='avalanche'?'':'none';$('jA').style.transform=`scaleX(${av.on?clamp(1-e/165,.02,1):0})`;$('gA').classList.toggle('danger',av.on&&e<50);$('gAt').textContent=av.on?`Avalanche à ${nb(Math.max(0,e))} m`:'Avalanche';const r=av.on&&e<115&&!J.fini&&J.regardDer<.3;$('retro').classList.toggle('on',r);return r;}
function dessiner(){const retro=etat==='jeu'?affichage():false;film.uniforms.flou.value=etat==='jeu'?smooth(17,42,J.v)*.13+(J.turbo?.05:0):0;film.uniforms.rouge.value=av.on?smooth(35,3,J.d-av.d)*.75:0;
  ciel.petitCiel?.(cam);if(effets)composer.render();else renderer.render(scene,cam);
  if(retro){const w=Math.min(330,innerWidth*.36)|0,h=(w/2.6)|0,x=(innerWidth-w)/2|0,y=innerHeight-17-h;
    if(nRetro++%(LEGER?4:2)===0){camR.position.set(J.x,J.y+2.3,-J.d);const d=J.d-30,ax=W.axe(d);camR.lookAt(ax,W.hauteur(ax,d)+7,-d);renderer.shadowMap.autoUpdate=false;ciel.petitCiel?.(camR);renderer.setRenderTarget(rtRetro);renderer.render(scene,camR);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;}
    renderer.autoClear=false;renderer.setScissorTest(true);renderer.setScissor(x,y,w,h);renderer.setViewport(x,y,w,h);renderer.render(scR,camO);renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.autoClear=true;}}
let nRetro=0;const rtRetro=new THREE.WebGLRenderTarget(LEGER?256:416,LEGER?98:160,{type:THREE.HalfFloatType}),scR=new THREE.Scene(),camO=new THREE.OrthographicCamera(-1,1,1,-1,0,2);{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:rtRetro.texture,depthTest:false,depthWrite:false}));m.position.z=-1;m.scale.x=-1;m.material.side=THREE.DoubleSide;scR.add(m);}
function boucle(t){requestAnimationFrame(boucle);const brut=(t-dernier)/1000;dernier=t;if(window.__essai)return;const dt=clamp(brut,.001,.05);simuler(dt);dessiner();
  // si la machine peine, on allège l'image
  if(etat==='jeu'&&brut<.3&&!document.hidden){lent+=brut;if(++nIm>=100){const m=lent/nIm;lent=nIm=0;if(m>.024&&ratio>.7){ratio=Math.max(.7,ratio*.85);taille();}else if(m>.03&&effets){effets=false;renderer.setPixelRatio(ratio);}}}}
montagne();
taille();placer(.5);$('go').disabled=false;$('go').textContent='S\u2019élancer';afficherRecord();requestAnimationFrame(boucle);
window.__jeu={J,L,av,C,W,cam,K,ciel,renderer,scene,rider,loup,reg,lancer,montagne,apparaitre,simuler,dessiner,terminer,placer,etat:()=>etat};
