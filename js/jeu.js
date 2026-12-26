// Poudreuse : la partie — glisse, sauts, figures, barres, avalanche, loup, caméra, affichage
import * as THREE from 'three';
import {clamp,lerp,smooth,amorti,V,MOBILE,LEGER,QUALITE,CHOIX,NIV} from './outils.js';
import {Moteur} from './moteur.js';
import {Cadence} from '../moteur/cadence.js';
import {majour} from '../moteur/majour.js';
import {creerCiel,AMBIANCES,ORDRE} from './ciel.js';
import * as W from './monde.js';
import {creerRider,creerLoup,TENUES,GRABS} from './corps.js';
import {sons} from './sons.js';

const $=i=>document.getElementById(i),PI=Math.PI,TAU=PI*2;if(MOBILE)document.body.classList.add('mobile');
// ---------- rendu ----------
const toile=document.createElement('canvas');document.body.prepend(toile);
const mo=new Moteur(toile,QUALITE),cam=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.22,1500),camR=new THREE.PerspectiveCamera(52,2.6,.5,1500);
function taille(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();mo.taille(innerWidth,innerHeight);
  const w=Math.min(330,innerWidth*.36)|0,h=(w/2.6)|0;Object.assign($('retro').style,{width:w+6+'px',height:h+6+'px',marginLeft:-(w/2+3)+'px'});}
addEventListener('resize',taille);
toile.addEventListener('webglcontextlost',e=>{e.preventDefault();try{pause(true);}catch(x){}setTimeout(()=>{if(Date.now()-(+sessionStorage.perdu||0)>6e4){sessionStorage.perdu=Date.now();location.reload();}},1500);});

// ---------- réglages ----------
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('poudreuse_'+k))??d;}catch(e){return d;}},ecrire=(k,v)=>{try{localStorage.setItem('poudreuse_'+k,JSON.stringify(v));}catch(e){}};
const reg={mode:'avalanche',temps:'variable',tenue:0,...lire('reglages',{})};
const hexa=c=>'#'+c.toString(16).padStart(6,'0');let pret=false;groupe('oMode',[['avalanche','Fuir l\u2019avalanche'],['libre','Balade libre']],'mode');groupe('oTemps',[['variable','Changeant'],['soleil','Soleil'],['couchant','Couchant'],['nuit','Nuit polaire'],['tempete','Tempête']],'temps');groupe('oTenue',TENUES.map((t,i)=>[i,t.nom,`linear-gradient(135deg,${hexa(t.puce??t.veste)} 58%,${hexa(t.camo?t.pant:t.bande)} 60%)`]),'tenue',true);
$('oImage').replaceChildren(...[['auto','Auto'],['leger','Légère'],['moyen','Moyenne'],['beau','Belle'],['ultra','Ultra']].map(([v,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',v===CHOIX);if(v===QUALITE&&CHOIX==='auto')b.title='Choisi automatiquement';b.onclick=()=>{if(v===CHOIX)return;ecrire('qualite',v);ecrire('plafond',null);location.reload();};return b;}));
try{await mo.charger(p=>{$('go').textContent=`La neige tombe… ${Math.round(p*100)} %`;},reg.temps==='variable'?ORDRE[0]:reg.temps);}catch(e){$('go').textContent='Chargement impossible';throw e;}
W.preparer(mo);const ciel=creerCiel(mo);
pret=true;ciel.choisir(reg.temps==='variable'?ORDRE[0]:reg.temps);
const rider=creerRider(TENUES[reg.tenue]||TENUES[0],mo);
const loup=creerLoup(mo);loup.g.visible=false;

// ---------- particules de neige ----------
const NP=LEGER?900:1500,part=Array.from({length:NP},(_,i)=>({v:0,r:i*2.4,im:i&3}));let ip=0;
function grain(x,y,z,vx,vy,vz,t,vie,op,g=9,gonfle=1,fum=0,gb=0){const p=part[ip=(ip+1)%NP];Object.assign(p,{x,y,z,vx,vy,vz,t:t*.62,vie,v:vie,op,g,gonfle,fum,gb});}
// mottes : la neige lourde, qui vole en cloche et retombe
const NM=LEGER?800:1300,mot=Array.from({length:NM},()=>({v:0,h:Math.random()}));let im=0;
function motte(x,y,z,vx,vy,vz,t,vie){const p=mot[im=(im+1)%NM];Object.assign(p,{x,y,z,vx,vy,vz,t,v:vie});}
function majMottes(dt){const ox=J.x,oy=J.y,oz=-J.d,n=J.n,cx=J.vx,cy=J.vy*.6,cz=-J.vd,f=Math.exp(-dt*.55);mo.nMot=0;for(let i=0;i<NM;i++){const p=mot[i];if(p.v<=0)continue;p.v-=dt;p.vx*=f;p.vz*=f;p.vy=p.vy*f-9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const a=p.x-ox,b=p.y-oy,c=p.z-oz;if(a*n.x+b*n.y+c*n.z<-.35&&a*a+c*c<60){p.v=0;continue;}mo.motte(a,b,c,p.t*Math.min(1,p.v*7),p.vx-cx,p.vy-cy,p.vz-cz,p.h);}}
function gerbe(n,x,y,z,f,dx=0,dz=0){for(let i=0;i<n*1.6;i++){const a=Math.random()*TAU,s=(.3+Math.random())*f*1.1;motte(x+Math.cos(a)*.3,y+.08,z+Math.sin(a)*.3,Math.cos(a)*s+dx,(.3+Math.random())*f*.95,Math.sin(a)*s+dz,.004+.026*Math.random()**5,.5+Math.random()*.8);}for(let i=0;i<n*.5;i++){const a=Math.random()*TAU,s=Math.random()*f;grain(x+Math.cos(a)*.3,y+.1,z+Math.sin(a)*.3,Math.cos(a)*s+dx,Math.random()*f*.8,Math.sin(a)*s+dz,.4+Math.random()*.7,.5+Math.random()*.6,.9,6,1.5,0,1);}n*=.6;for(let i=0;i<n;i++){const a=Math.random()*TAU,s=Math.random()*f;grain(x+Math.cos(a)*.4,y+.1,z+Math.sin(a)*.4,Math.cos(a)*s+dx,Math.random()*f*.9,Math.sin(a)*s+dz,.12+Math.random()*.5,.5+Math.random()*.9,.75,8,2);}}
function majPart(dt){const O=J.y,ox=J.x,oz=-J.d;for(let i=0;i<NP;i++){const p=part[i];if(p.v<=0)continue;p.v-=dt;const f=Math.exp(-dt*1.6);p.vx*=f;p.vz*=f;p.vy=p.vy*f-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=Math.max(0,p.v/p.vie);if(p.gb)mo.bouffee(p.x-ox,p.y-O,p.z-oz,p.t*(1+(1-k)*p.gonfle),p.r+p.v*(p.im-1.5)*.5,p.im+4+Math.min(.98,1-k),p.op*Math.min(1,k*3.2)*Math.min(1,(1-k)*10+.6),p.fum);else mo.bouffee(p.x-ox,p.y-O,p.z-oz,p.t*(1+(1-k)*p.gonfle),p.r+p.v*(p.im-1.5)*.6,p.im,p.op*k*Math.min(1,(1-k)*12+.3),p.fum);}}

// ---------- trace dans la neige ----------
const NT=420,tr=[];
function majTrace(){const der=tr[tr.length-1];const auSol=J.mode==='sol';if(!der||Math.hypot(der.x-J.x,der.d-J.d)>.45){const w=.17+Math.abs(Math.sin(J.spin))*.55+Math.abs(J.virage)*.13;tr.push({x:J.x,d:J.d,y:J.y+.045,cx:Math.cos(J.th),cz:Math.sin(J.th),w,o:auSol?1:0});if(tr.length>NT)tr.shift();}
  mo.decT.set(J.x,J.y,-J.d);if(auSol)mo.norT.copy(J.n);mo.nT=tr.length;for(let i=0;i<tr.length;i++){const p=tr[i],o=p.o*Math.min(1,i/60),f=i*14;for(const s of[0,1]){const k=s?1:-1,q=f+s*7;mo.dT[q]=p.x+k*p.cx*p.w-J.x;mo.dT[q+1]=p.y-J.y;mo.dT[q+2]=-p.d+k*p.cz*p.w+J.d;mo.dT[q+3]=k;mo.dT[q+4]=p.cx;mo.dT[q+5]=p.cz;mo.dT[q+6]=o;}}}

// ---------- avalanche ----------
const NA=LEGER?110:200;
const bouf=Array.from({length:NA},()=>({w:(Math.random()*2-1),b:Math.random(),p:Math.random(),s:Math.random(),r:Math.random()*TAU}));
const av={on:false,d:-200,v:0};
function majAvalanche(dt){if(!av.on)return;const x0=J.x,y0=J.y,z0=-J.d;
  bouf.sort((a,b)=>(a.dz||0)-(b.dz||0));const der=J.regardDer>.5||J.fini;
  bouf.forEach((b,i)=>{b.p+=dt*(.35+.3*b.s);if(b.p>1){b.p-=1;b.w=Math.random()*2-1;b.b=Math.random();}
    const w=b.w*62,front=av.d+5*Math.sin(b.w*9+ciel.U.t.value*.7)-Math.abs(b.w)*16,d=front-b.p*42*(.4+.6*b.b)+(b.p<.12?b.p*20:0),x=W.axe(d)+w,y=W.hauteur(x,d)+1.5+Math.sin(b.p*PI*.62)*(9+15*b.b)*(1-Math.abs(b.w)*.35),t=(6+13*b.s)*(.65+b.p*1.1);b.dz=der?d:-d;
    mo.bouffee(x-x0,y-y0,-d-z0,t*.5,b.r+b.p*(b.s-.5)*3,i&3,Math.min(1,b.p*9)*Math.min(1,(1-b.p)*2.4)*.95,0);});}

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
const J={mode:'sol',x:0,d:0,y:0,v:0,th:0,vy:0,vx:0,vd:0,virage:0,spin:0,base:0,flip:0,vs:0,vf:0,tour:0,salto:0,air:0,charge:0,n:V(0,1,0),q:new THREE.Quaternion(),o:null,rail:null,rs:0,grab:null,grabs:{},adr:.3,score:0,mult:1,tMult:0,chaine:[],meilleure:0,meilleureN:'',nFig:0,tChute:0,tl:9,compress:0,carve:0,tCarve:0,cote:0,lies:0,tLies:0,tHors:0,givre:.25,main:null,vmax:0,inv:0,regardDer:0,fini:false,railT:0,pen:0};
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
function chuter(raison){if(J.inv>0||J.mode==='chute')return;J.mode='chute';J.tChute=1.5;J.chaine=[];J.mult=1;J.tMult=0;J.tour=J.salto=0;J.grab=null;J.v=Math.min(J.v,16)*.75;J.vx=Math.sin(J.th)*J.v;J.vd=Math.cos(J.th)*J.v;J.vf=-7-Math.random()*4;J.vs=(Math.random()-.5)*9;sons.chute();secousse=1;gerbe(NIV<1?40:130,J.x,J.y,-J.d,7,J.vx*.5,-J.vd*.5);figure(raison,'',true);J.stats.chutes++;$('fPts').classList.remove('on');}
function atterrir(S){const g=W.pente(S.o,J.x,J.d,Math.sin(J.th),Math.cos(J.th)),vg=J.v;const hv=Math.hypot(J.vx,J.vd),choc=clamp((hv*g-J.vy)/16,0,1.6);
  const eS=J.spin-Math.round(J.spin/PI)*PI,eF=J.flip-Math.round(J.flip/TAU)*TAU;J.y=S.y;J.o=S.o;
  if(Math.abs(eF)>1.2||Math.abs(eS)>1.18){chuter(Math.abs(eF)>1.2?'Réception sur la tête':'Réception de travers');return;}
  const c=1/Math.sqrt(1+g*g);J.v=Math.max(4,(hv+J.vy*g)*c);J.mode='sol';J.base=Math.round(J.spin/PI)*PI;J.flip=0;J.compress=Math.min(1,.35+choc*.6);
  if(J.air>.3){sons.reception(Math.min(1,choc));gerbe((NIV<1?12:34)*(.4+choc)|0,J.x,J.y,-J.d,2+choc*4,J.vx*.45,-J.vd*.45);secousse=Math.max(secousse,choc*.45);}
  if(Math.abs(eS)>.75){J.v*=.85;petit('Limite !');}
  if(S.o?.type==='chalet'&&!S.o.pose&&S.o.s>0){S.o.pose=true;bonus('Sur le toit !',300,'toits');}
  if(J.air>.35)finAir();valider();}

function accrocher(x,d,y,ry,force){const c=W.troncons.get(Math.floor(d/W.L));if(!c||J.railT>0)return false;for(const o of c.rails){W.locale(o,x,d);if(o.s<-1.4||o.s>o.Lo-1.5||Math.abs(o.w)>1.25)continue;const h=y-o.y(clamp(o.s,0,o.Lo));if(h<-.55||h>.55||ry>o.pv0+3.5)continue;
    const da=Math.atan2(Math.sin(J.th-o.al),Math.cos(J.th-o.al));if(Math.abs(da)>.8)continue;const eF=J.flip-Math.round(J.flip/TAU)*TAU;if(Math.abs(eF)>1.3)continue;
    if(J.mode==='air'&&J.air>.35)finAir();else{J.tour=J.salto=0;}J.flip=0;J.mode='rail';J.rail=o;J.rs=Math.max(0,o.s);J.v=Math.max(8,Math.hypot(J.vx,J.vd)||J.v);J.railW=o.w;J.railM=0;J.glisse=Math.round(J.spin/(PI/2))*PI/2;J.railN={};sons.barre();secousse=Math.max(secousse,.15);return true;}return false;}

// ---------- un pas de simulation ----------
function pas(dt){J.inv-=dt;J.railT-=dt;J.tMult-=dt;if(J.tMult<=0&&J.mode==='sol')J.mult=1;J.compress=Math.max(0,J.compress-dt*1.9);
  if(J.mode!=='sol')relacheVirage(dt);if(J.mode==='sol')pasSol(dt);else if(J.mode==='air')pasAir(dt);else if(J.mode==='rail')pasRail(dt);else pasChute(dt);
  if(J.mode!=='chute')obstacles();J.vmax=Math.max(J.vmax,J.v);}
// grand virage : à fond sur la carre et assez vite, le rider se couche et sa main frôle la neige. On y perd peu de vitesse, et enchaîner droite et gauche rapporte de plus en plus
function grandVirage(dt,frein){const s=Math.sign(J.virage),ok=Math.abs(C.x)>.72&&Math.abs(J.virage)>.66&&J.v>10.5&&!frein&&!C.saut&&!J.o;if(ok&&J.cote&&s!==J.cote)finVirage();J.carve=amorti(J.carve,ok?1:0,ok?5.5:6.5,dt);
  if(ok){J.cote=s;J.tCarve+=dt;J.tHors=0;}else if(J.cote&&(J.tHors+=dt)>.22)finVirage();J.tLies-=dt;if(J.tLies<0)J.lies=0;}
function finVirage(){const t=J.tCarve;J.tCarve=0;J.cote=0;J.tHors=0;if(t<.55)return;J.lies=J.tLies>0?Math.min(8,J.lies+1):1;J.tLies=2.2;if(!J.stats.virages++)ecrire('virage',1);const p=Math.round((40+Math.min(t,2.2)*55)*(1+.35*(J.lies-1))/10)*10;bonus(J.lies>1?`Grands virages ×${J.lies}`:'Main dans la neige',p);}
function relacheVirage(dt){J.carve=amorti(J.carve,0,9,dt);if(J.cote)finVirage();}
function pasSol(dt){if(K.tr>0&&J.th-W.capAxe(J.d)>.22)C.x=-1;J.virage=amorti(J.virage,C.x,7,dt);const frein=C.y<-.3,tuck=C.y>.3,al=W.capAxe(J.d);grandVirage(dt,frein);
  J.th+=J.virage*(frein?2.3:1.95)/(1+J.v*.034)*dt;const lat=W.pente(J.o,J.x,J.d,Math.cos(J.th),-Math.sin(J.th));J.th-=lat*G*.42/Math.max(J.v,7)*dt;if(Math.abs(C.x)<.1)J.th+=clamp(al-J.th,-1,1)*.55*dt;J.th=clamp(J.th,al-1.35,al+1.35);
  const sx=Math.sin(J.th),cd=Math.cos(J.th),g=W.pente(J.o,J.x,J.d,sx,cd),c=1/Math.sqrt(1+g*g);let a=-G*g*c-(tuck?.0027:.0042)*J.v*J.v-.55-Math.abs(J.virage)*J.v*lerp(.055,.034,J.carve);if(J.v<7)a+=2.5;if(frein)a-=J.v>3?9:0;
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
  if(L.mode==='hurle')loup.hurler(L.t);else loup.galoper(dt,L.v);
  if(L.v>5&&Math.random()<dt*28)grain(L.x+(Math.random()-.5)*.4,L.y+.1,-L.d,(Math.random()-.5)*2,1+Math.random()*1.6,L.v*.1,.14+Math.random()*.2,.5,.6,7,2);
  if(!L.vu&&dist<3.6&&etat==='jeu'){L.vu=true;bonus('Frôlé le loup !',250,'loups');}
  if(L.d<J.d-30||L.d>J.d+260||Math.abs(L.x-W.axe(L.d))>58){L.on=false;loup.g.visible=false;}}

// ---------- pose et orientation du rider ----------
const mX=V(),mY=V(),mZ=V(),mm=new THREE.Matrix4(),qb=new THREE.Quaternion(),q1=new THREE.Quaternion(),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1),nor=V();
// l0, l1 : place de chaque main libre depuis son épaule, dans le repère du buste (haut, extérieur, avant)
const POS={ride:{acc:.36,tw:.45,l0:V(-.14,.27,.42),l1:V(-.26,.42,.12)},tuck:{acc:.82,tw:.75,l0:V(-.05,-.04,.43),l1:V(-.13,-.03,.38)},charge:{acc:.98,tw:.3,l0:V(-.22,.26,.30),l1:V(-.24,.42,-.02)},rail:{acc:.55,tw:.25,l0:V(-.06,.47,.23),l1:V(.06,.50,.08)},chute:{acc:.75,tw:0,l0:V(.12,.42,.16),l1:V(.05,.44,.08)}};
const CONTACT=['m0','m1','n0','n1','d0','d1'],cib={l0:V(),l1:V()};
// positions en l'air : on se déplie à l'impulsion, le corps mène la rotation, puis les jambes se tendent pour la réception
const air={l0:V(),l1:V()},melange=(o,c,k)=>{if(k<=0)return;for(const n of['acc','tw','av','cambre','rx','ry','rz','p0','p1','tete','bas'])o[n]=lerp(o[n]||0,c[n]||0,k);for(const n of['l0','l1'])if(c[n])o[n].lerp(c[n],k);};
const PA={pop:{acc:.04,tw:.3,cambre:.22,l0:V(.12,.38,.30),l1:V(.04,.47,.12),bas:-.1},vol:{acc:.17,tw:.3,rx:.1,l0:V(-.04,.45,.25),l1:V(-.10,.48,.10),bas:.25},
  vrille:{acc:.42,tw:.2,l0:V(-.15,.05,.37),l1:V(-.18,.07,.33)},boule:{acc:1.02,tw:.1,l0:V(-.18,.12,.36),l1:V(-.18,.12,.36),bas:.5},recep:{acc:.2,tw:.4,rx:-.12,l0:V(-.10,.43,.27),l1:V(-.12,.48,.12),bas:.75}};
function poseAir(){const a=J.air,v=clamp(J.vs/7.4,-1,1),f=clamp(Math.abs(J.vf)/6.3,0,1);Object.assign(air,{acc:0,tw:0,av:0,cambre:0,rx:0,ry:0,rz:0,p0:0,p1:0,tete:0,bas:0});melange(air,J.tl0<.7?PA.recep:PA.vol,1);
  // petit « shifty » de style quand on vole droit
  const calme=(1-Math.abs(v))*(1-f)*smooth(.5,1,J.tl0);air.ry+=Math.sin(a*2.6)*.38*calme;air.tw-=Math.sin(a*2.6)*.3*calme;
  melange(air,PA.vrille,Math.abs(v));air.tw+=v*.75;air.tete=v*.85;air.ry-=v*.22;air.l0.y+=v*.13;air.l1.y-=v*.13;// le bras du côté de la rotation s'ouvre, l'autre se ramène
  melange(air,PA.boule,f*smooth(.1,.38,a));if(J.vf>1)air.cambre+=.5*f*(1-smooth(.15,.45,a));
  if(J.grab){const h=J.grabs[J.grab]||0,g=GRABS[J.grab],st=lerp(.55,1.08,smooth(.05,.6,h));melange(air,g,1);air.rx*=st;air.ry*=st;air.rz*=st;air.tw+=v*.2;}for(const n of CONTACT)air[n]=GRABS[J.grab]?.[n];
  melange(air,PA.pop,(1-smooth(.1,.3,a))*(J.grab?.4:1)*(J.tl0>.7?1:.5));if(!J.grab)melange(air,PA.recep,smooth(.42,.12,J.tl)*(1-f*.5));return air;}
// couché dans le virage : très bas sur les jambes, buste ouvert vers l'avant, une main au ras de la neige, l'autre haute derrière pour l'équilibre
const PV={pointes:{acc:.88,tw:.42,av:-.10,libre:V(.10,.47,-.14),x:.70,z:-.50},talons:{acc:.93,tw:.92,av:-.12,libre:V(.02,.53,.10),x:.57,z:-.74}},vS=V(),qS=new THREE.Quaternion(),vP=V(),vN=V(),vD=V();
function poseVirage(){const k=J.carve,cs=Math.cos(J.spin)>=0?1:-1,s=Math.sign(J.pen)||1,c=s*cs>0?PV.pointes:PV.talons,g=rider.g,ax=Math.cos(J.th),az=Math.sin(J.th);
  cib.acc=lerp(cib.acc,c.acc,k);cib.tw=lerp(cib.tw,c.tw*cs,k);cib.av=lerp(cib.av,c.av*cs,k);cib.pen=lerp(cib.pen,cib.pen*.35,k);cib.tete=lerp(cib.tete||0,s*cs>0?.15:-.1,k);cib.bas=lerp(cib.bas||0,.15,k);
  // point de la neige visé par la main avant, ramené dans le repère du rider
  const lx=c.x*s*(.55+.45*Math.min(1,Math.abs(J.pen))),lz=-c.z,x=J.x+ax*lx+az*lz,d=J.d-az*lx+ax*lz,y=W.hauteur(x,d)+.05+.02*Math.sin(ciel.U.t.value*23);vS.set(x,y,-d).sub(g.position).applyQuaternion(qS.copy(g.quaternion).invert());
  const b=cs>0?cib.l1:cib.l0;cib[cs>0?'m0':'m1']=vS;const p=smooth(.45,.95,k);if(cs>0)cib.p0=p;else cib.p1=p;const q=qS.copy(g.quaternion).invert(),i=cs>0?0:1;cib['n'+i]=vN.copy(J.n).negate().applyQuaternion(q);cib['d'+i]=vD.set(ax*s*.8-az*.5,0,az*s*.8+ax*.5).applyQuaternion(q);b.lerp(c.libre,k);J.main=p>.5?V(x,y,-d):null;}
function placer(dt){const sx=Math.sin(J.th),cz=-Math.cos(J.th);
  if(J.mode==='sol'||J.mode==='chute'){const a=W.pente(J.o,J.x,J.d,1,0,.5),b=W.pente(J.o,J.x,J.d,0,1,.5);nor.set(-a,1,b).normalize();}else if(J.mode==='rail'){const p=J.vy/J.v;nor.set(-p*sx,1,-p*cz).normalize();}else{const p=clamp(J.vy/Math.max(6,Math.hypot(J.vx,J.vd)),-.75,.35)*.75;nor.set(-p*sx,1,-p*cz).normalize();}
  J.n.lerp(nor,1-Math.exp(-dt*(J.mode==='air'?4:16))).normalize();mZ.set(-sx,0,-cz);mZ.addScaledVector(J.n,-mZ.dot(J.n)).normalize();mX.crossVectors(J.n,mZ);qb.setFromRotationMatrix(mm.makeBasis(mX,J.n,mZ));
  J.pen=amorti(J.pen,J.mode==='sol'?J.virage*(clamp(J.v/26,.15,1)*.66+J.carve*.42):J.mode==='air'?-J.vs*.035:0,9,dt);
  const p=rider.p,hc=lerp(.86,.55,p.acc);J.q.copy(qb).multiply(q1.setFromAxisAngle(AZ,-J.pen)).multiply(q1.setFromAxisAngle(AX,J.flip)).multiply(q1.setFromAxisAngle(AY,J.spin)).multiply(rider.qT);
  const g=rider.g;g.quaternion.copy(J.q);const piv=J.mode==='air'||J.mode==='chute'?1:0;J.piv=amorti(J.piv||0,piv,10,dt);mY.set(0,hc,0).applyQuaternion(J.q);g.position.set(J.x,J.y,-J.d).addScaledVector(J.n,hc*J.piv+.02+(1-J.piv)*Math.abs(Math.sin(J.pen))*.105).addScaledVector(mY,-J.piv);// en l'air, ce sont les genoux qui remontent la planche vers le corps
  if(J.mode==='air')J.leve=amorti(J.leve||0,1,8,dt);else J.leve=amorti(J.leve||0,0,14,dt);g.position.y+=(.86-lerp(.9,.47,p.acc))*.85*J.leve;
  if(J.mode==='chute')g.position.y+=.25;
  let c;if(J.mode==='chute')c=POS.chute;else if(J.mode==='air')c=poseAir();else if(J.mode==='rail')c=C.saut?POS.charge:POS.rail;else c=C.saut?POS.charge:C.y>.3||J.turbo?POS.tuck:POS.ride;
  const k=J.mode==='sol'?Math.abs(J.virage):0;cib.acc=clamp(c.acc+k*.22+J.compress*.55,0,1.02);cib.tw=c.tw+(J.mode==='sol'&&C.saut?C.x*.55:0);for(const n of['rx','ry','rz','p0','p1','tete','bas'])cib[n]=c[n]||0;cib.cambre=c.cambre||0;cib.av=(c.av||0)+(J.mode==='rail'?(C.y>.3?-1.2:C.y<-.3?1.2:0):0);cib.pen=J.virage*Math.cos(J.spin)*(J.mode==='sol'?1.6:0);cib.regard=J.mode==='sol'||J.mode==='rail'?(Math.cos(J.spin)>=-.05?1:-1):1;const sw=cib.regard<0;cib.l0.copy(sw?c.l1:c.l0);cib.l1.copy(sw?c.l0:c.l1);if(sw)cib.tw-=2*c.tw;for(const n of CONTACT)cib[n]=c[n];
  if(J.carve>.02&&J.mode==='sol')poseVirage();
  const t=ciel.U.t.value,o=.03+J.v*.0008;for(const[l,a]of[[cib.l0,t*3.1],[cib.l1,t*2.7+1]]){l.x+=Math.sin(a)*o*.7+k*.09*(1-J.carve);l.y+=Math.cos(a*.6)*o*.4+k*.05*(1-J.carve);}if(J.mode==='chute'){cib.l0.x+=Math.sin(t*13)*.30;cib.l1.x+=Math.cos(t*11)*.30;}
  rider.viser(cib,J.mode==='air'?(J.air<.2?15:J.grab?11:8.5):9,dt);rider.pesanteur.lerp(J.mode==='sol'?vP.set(0,-1,0).applyQuaternion(qS.copy(g.quaternion).invert()):vP.set(0,-1,0),1-Math.exp(-10*dt));rider.poser();rider.temps=t;rider.vite=J.v;rider.sangles(Math.min(dt,.05));
  // neige soulevée
  souleve(dt);
  if(J.turbo&&Math.random()<.7)grain(J.x+(Math.random()-.5)*.6,J.y+.2,-J.d+.8,J.vx*.4,1.5+Math.random()*2,-J.vd*.4,.5,.8,.5,2,3);}

// neige arrachée par la carre : la poudre s'ouvre en éventail du côté extérieur, les mottes filent plus loin, et la main trace son petit sillage
function souleve(dt){if(J.mode!=='sol'){J.pg=J.pm=0;J.givre=Math.max(.12,J.givre-dt*.05);rider.givre=J.givre;return;}
  const c=J.carve,vir=Math.abs(J.virage)*clamp(J.v/20,0,1.3),fr=C.y<-.3&&J.v>4?1.1:0,f=vir*(.55+.75*c)+fr,cote=Math.sign(J.virage)||1,cr=Math.cos(J.th),sr=Math.sin(J.th),nb=etat==='menu'||NIV>1?1:NIV?.75:.5;
  J.givre=clamp(J.givre+dt*(f*.30-.035),.14,.95);rider.givre=J.givre;
  J.pg=(J.pg||0)+dt*(J.v*1.0+f*150)*nb;J.pm=(J.pm||0)+dt*f*(520+380*c)*nb;const ex=-cote*cr,ez=-cote*sr;
  while(J.pg>1){J.pg--;const r=Math.random(),l=lerp(.45,.0,c)-r*lerp(1.25,.95,c),e=f*(.35+.9*Math.random()),x=J.x+sr*l+ex*.10,z=-(J.d+cr*l)+ez*.10,suit=.30+.32*Math.random();if(f<.12){grain(x,J.y+.04,z,J.vx*.4,.5,-J.vd*.4,.07+Math.random()*.1,.35+Math.random()*.3,.32,7,2.2);continue;}
    const fin=Math.random()<.74;grain(x,J.y+.05,z,J.vx*suit+ex*(.6+e*3.6),.5+e*(2.9+1.5*c)*(.35+Math.random()),-J.vd*suit+ez*(.6+e*3.6),fin?(.24+Math.random()*(.22+f*.42))*Math.min(1,.45+f*.8):.12+Math.random()*(.15+f*.35),fin?.40+Math.random()*(.30+f*.30):.45+Math.random()*(.3+f*.35),(fin?etat==='menu'?.44:.54:.18+f*.08)*Math.min(1,.35+f),fin?6.5:4.5,fin?1.5:2.4,0,fin?1:0);}
  while(J.pm>1){J.pm--;const l=lerp(.50,.12,c)-Math.random()*lerp(1.3,1.05,c),e=f*(.2+Math.random()),suit=.42+.45*Math.random(),h=Math.random();motte(J.x+sr*l+ex*.12,J.y+.04,-(J.d+cr*l)+ez*.12,J.vx*suit+ex*(.4+e*5.2)+(Math.random()-.5)*1.4,.5+e*(4.3+1.3*c)*(.25+Math.random()*.9),-J.vd*suit+ez*(.4+e*5.2)+(Math.random()-.5)*1.4,.0022+.0085*h*h+.024*h**11,.35+Math.random()*(.45+f*.35));}
  if(J.main&&c>.6){const m=J.main;for(let n=dt*240*nb;n>Math.random();n--)motte(m.x+(Math.random()-.5)*.10,m.y,m.z+(Math.random()-.5)*.10,J.vx*(.35+Math.random()*.4)+(Math.random()-.5)*1.6,.6+Math.random()*2.6,-J.vd*(.35+Math.random()*.4)+(Math.random()-.5)*1.6,.003+.014*Math.random()**4,.25+Math.random()*.4);if(Math.random()<dt*34*nb)grain(m.x,m.y,m.z,J.vx*.45,1+Math.random(),-J.vd*.45,.16+Math.random()*.16,.35+Math.random()*.2,.7,6,1.6,0,1);}else if(c<.3)J.main=null;}

// ---------- caméra ----------
const K={tr:0,th:0,p:V(),l:V(),init:false,fov:66,dist:6};
function camera(dt){const cible=J.mode==='rail'?J.rail.al:J.th;K.th+=(cible-K.th)*(1-Math.exp(-dt*(J.mode==='air'?2:3.6)));J.regardDer=amorti(J.regardDer,C.der||J.fini?1:0,9,dt);
  const air=J.mode==='air'?1:0;K.gros=amorti(K.gros||0,air&&J.tl0>1.1&&J.tl>.4?1:0,2.8,dt);K.dist=amorti(K.dist,(MOBILE?3.75:3.3)+J.v*.031+air*.75-J.carve*.35,3,dt);const ht=1.62+air*.72-K.gros*.4-(K.bas=amorti(K.bas||0,J.carve,3,dt))*.42,a=K.th+(K.cote=amorti(K.cote||0,J.mode==='sol'&&J.carve>.3?-Math.sign(J.pen)*.20:J.mode==='rail'?-.4:J.mode==='air'&&J.tl0>1.1&&J.tl>.45?-.62:0,2.6,dt))+J.regardDer*PI,sx=Math.sin(a),cd=Math.cos(a);
  const dc=K.dist-K.gros*1.25,x=J.x-sx*dc,d=J.d-cd*dc;const pente=W.pente(null,J.x,J.d,Math.sin(K.th),Math.cos(K.th),6);let y=J.y+ht-pente*K.dist*(J.regardDer>.5?-.5:.72);const s=W.sol(x,d,y+3).y;y=Math.max(y,s+1);
  // un toit ou un tremplin ne doit jamais cacher le personnage : la caméra passe au-dessus
  let leve=0;for(let i=0;i<7;i++){const f=i*.13,o=W.sol(lerp(x,J.x,f),lerp(d,J.d,f),1e9);if(o.o)leve=Math.max(leve,(o.y+.45-(J.y+1.1)*f)/(1-f)-y);}K.leve=amorti(K.leve||0,Math.min(leve,8),leve>(K.leve||0)?16:3.5,dt);y+=K.leve;
  if(J.regardDer>.5)y=Math.max(y,J.y+1.2);
  const p=V(x,y,-d);if(!K.init){K.p.copy(p);K.init=true;}K.p.x=p.x;K.p.z=p.z;K.p.y=amorti(K.p.y,p.y,air?7:11,dt);if(Math.abs(K.p.y-p.y)>5)K.p.y=p.y+Math.sign(K.p.y-p.y)*5;K.p.y=Math.max(K.p.y,s+.7);
  secousse=Math.max(0,secousse-dt*1.6);const se=secousse*.28+Math.max(0,J.v-24)*.0011+(av.on?smooth(70,8,J.d-av.d)*.09:0),t=ciel.U.t.value*31;cam.position.copy(K.p).add(V(Math.sin(t)*se,Math.sin(t*1.31+1)*se,Math.sin(t*.83+2)*se));
  const va=J.regardDer>.5?-3:lerp(7,1.1,K.gros),l=V(J.x+Math.sin(K.th)*va,J.y+1.0+(J.regardDer>.5?.4:va*pente*.55),-(J.d+Math.cos(K.th)*va));if(!K.lInit){K.l.copy(l);K.lInit=true;}K.l.x=l.x;K.l.z=l.z;K.l.y=amorti(K.l.y,l.y,air?9:13,dt);if(Math.abs(K.l.y-l.y)>4)K.l.y=l.y+Math.sign(K.l.y-l.y)*4;
  cam.up.set(Math.sin(-J.pen*(.12+.07*J.carve))*-Math.cos(K.th),1,0);cam.lookAt(K.l);K.fov=amorti(K.fov,(innerWidth<innerHeight?76:59)+clamp(J.v-8,0,34)*.5+(J.turbo?7:0),3,dt);cam.fov=K.fov;cam.updateProjectionMatrix();}
// accueil : le rider couché dans son virage, filmé d'en bas, presque arrêté dans le temps. L'instant repart à vitesse réelle quand on s'élance
const AC={th:1.52,v:17.5,t:0,a:.44,r:2.3,h:.30,roulis:.19};
function avancerAccueil(ds){C.x=-1;C.y=0;C.saut=C.turbo=false;J.mode='sol';J.v=AC.v;J.th=AC.th;J.virage=-1;J.carve=1;J.compress=0;J.vx=Math.sin(J.th)*J.v;J.vd=Math.cos(J.th)*J.v;J.x+=J.vx*ds;J.d+=J.vd*ds;J.y=W.hauteur(J.x,J.d);J.givre=.62;placer(ds);majPart(ds);majMottes(ds);majTrace();}
// une place au soleil, dégagée : ni relief ni sapin entre le rider et la lumière, ni sapin devant la caméra
function auSoleil(x,d){const s=ciel.etat.dir,y=W.hauteur(x,d)+.5,h=Math.hypot(s.x,s.z);for(let t=4;t<260;t*=1.16)if(W.hauteur(x+s.x*t/h,d-s.z*t/h)>y+s.y*t/h)return false;for(const c of W.troncons.values())for(const a of c.arbres){const dx=a.x-x,dd=a.d-d,q=(dx*s.x-dd*s.z)/h,e=Math.abs(dx*-s.z-dd*s.x)/h;if(Math.hypot(dx,dd)<7||q>0&&e<2.6*a.h/8+.8&&a.y+a.h*1.12>y+s.y*q/h)return false;}return true;}
function poserAccueil(){depart();const l=1.5,sx=Math.sin(AC.th),cd=Math.cos(AC.th);let X=-13,D=9,mieux=-1;const vx=-Math.sin(AC.a),vd=Math.cos(AC.a),vide=(x,d)=>{for(const c of W.troncons.values())for(const a of c.arbres){const dx=a.x-x,dd=a.d-d,q=dx*vx+dd*vd;if(q>1&&q<55&&Math.abs(dx*vd-dd*vx)<3+q*.42)return false;}return true;};for(let i=0;i<130&&mieux<6;i++){const u=-21+((i*7.3)%30),d=8+((i*4.7)%46);let n=0;for(;n<5&&auSoleil(W.axe(d)+u+sx*n*2.2,d+cd*n*2.2);n++);if(n===5&&vide(W.axe(d)+u,d))n=6;if(n>mieux){mieux=n;X=u;D=d;}}J.d=D-cd*AC.v*l;J.x=W.axe(D)+X-sx*AC.v*l;AC.t=0;J.pen=-.95;for(let i=0;i<l*90;i++)avancerAccueil(1/90);K.tr=0;return mieux;}
function accueil(dt){AC.t+=dt;if(J.x-W.axe(J.d)>24)poserAccueil();avancerAccueil(dt*(.010+.034*Math.exp(-AC.t/22)));}
// placement par rapport au rider : angle, distance, hauteur, décalage de l'image pour laisser la place au menu
function vueAccueil(){const etroit=innerWidth<innerHeight,t=temps*.09,a=AC.a+Math.sin(t)*.10,r=(etroit?4.1:AC.r*Math.max(1,1.95/(innerWidth/innerHeight)))+Math.sin(t*.7)*.12;return{a,r,h:AC.h+Math.sin(t*.53)*.05,cote:etroit?0:-.66*Math.min(1,innerWidth/innerHeight/2.1),haut:etroit?1.15:.44,fov:etroit?50:42};}
function cameraMenu(dt){const u=vueAccueil(),x=J.x+Math.sin(u.a)*u.r,d=J.d-Math.cos(u.a)*u.r;K.init=K.lInit=false;cam.position.set(x,Math.max(J.y+u.h,W.hauteur(x,d)+.24),-d);const l=V(J.x,J.y+u.haut,-J.d),cote=V().subVectors(l,cam.position).normalize().cross(AY).normalize();cam.up.set(0,1,0).addScaledVector(cote,-AC.roulis);cam.lookAt(l.addScaledVector(cote,u.cote));cam.fov=u.fov;cam.updateProjectionMatrix();}
// du plan de l'accueil à la caméra de jeu : elle tourne autour du rider sans jamais couper
const eM=new THREE.Euler(),qA=new THREE.Quaternion();
function envol(dt){if(!(K.tr>0))return;K.tr=Math.max(0,K.tr-dt/1.5);const e=smooth(0,1,1-K.tr),u=vueAccueil(),dx=cam.position.x-J.x,dz=cam.position.z+J.d,a1=Math.atan2(dx,dz),r1=Math.hypot(dx,dz),h1=cam.position.y-J.y,f1=cam.fov;qA.copy(cam.quaternion);let da=a1-u.a;da=Math.atan2(Math.sin(da),Math.cos(da));const a=u.a+da*e,r=lerp(u.r,r1,e)+Math.sin(e*PI)*.9,x=J.x+Math.sin(a)*r,d=J.d-Math.cos(a)*r;
  cam.position.set(x,Math.max(J.y+lerp(u.h,h1,e),W.hauteur(x,d)+.3),-d);const l=V(J.x,J.y+lerp(u.haut,.9,e),-J.d),cote=V().subVectors(l,cam.position).normalize().cross(AY).normalize();cam.up.set(0,1,0).addScaledVector(cote,-AC.roulis*(1-e));cam.lookAt(l.addScaledVector(cote,u.cote*(1-e)));cam.quaternion.slerp(qA,smooth(.35,1,e));cam.fov=lerp(u.fov,f1,e);cam.updateProjectionMatrix();}

// ---------- partie ----------
function depart(){J.stats={chutes:0,virages:0,toits:0,loups:0,rails:0,vus:0};Object.assign(J,{mode:'sol',conseil:false,d:6,v:0,vy:0,vx:0,vd:0,virage:0,spin:0,base:0,flip:0,vs:0,vf:0,tour:0,salto:0,charge:0,o:null,grab:null,grabs:{},adr:.35,score:0,mult:1,tMult:0,chaine:[],meilleure:0,meilleureN:'',nFig:0,compress:0,carve:0,tCarve:0,cote:0,lies:0,tLies:0,tHors:0,givre:.25,main:null,vmax:0,inv:0,fini:false,railT:0,turbo:false,air:0});J.x=W.axe(6);J.th=W.capAxe(6);K.th=J.th;J.y=W.hauteur(J.x,J.d);tr.length=0;for(const p of part)p.v=0;for(const p of mot)p.v=0;L.on=false;loup.g.visible=false;prochLoup=420+Math.random()*250;prochTemps=1400;marque=1000;Object.assign(av,{on:false,d:-60,v:0});ralenti=1;mo.saut=true;secousse=0;hS=0;}
function montagne(){W.nouvelleMontagne((Math.random()*1e6)|0);depart();W.majMonde(J.d,true);if(reg.temps==='variable')iTemps=0;ciel.choisir(reg.temps==='variable'?ORDRE[0]:reg.temps,true);}
const ecran=(...n)=>{for(const e of['menu','hud','pause','fin','tactile']){$(e).classList.toggle('on',n.includes(e));$(e).classList.toggle('actif',n.includes(e)&&e!=='hud');}};
function lancer(){sons.init();document.activeElement?.blur();const deAccueil=etat==='menu';if(!deAccueil)montagne();etat='jeu';if(deAccueil){J.v=14;K.tr=1;ralenti=.05;J.adr=.35;}else{J.v=6;K.tr=0;}K.init=K.lInit=false;ecran('hud','tactile');sons.pause(false);info(MOBILE?'Maintiens « Saut », puis relâche au bord du tremplin':'Maintiens Espace, puis relâche au bord du tremplin',4);
  if(MOBILE&&!window.ReactNativeWebView&&!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}
function pause(p){if(p&&etat==='jeu'){etat='pause';ecran('hud','pause');sons.pause(true);$('reprendre').focus();}else if(!p&&etat==='pause'){etat='jeu';ecran('hud','tactile');sons.pause(false);document.activeElement?.blur();}}
const nb=n=>Math.round(n).toLocaleString('fr-FR');
function terminer(titre,texte){etat='fin';sons.pause(false);sons.silence();const cle='rec_'+reg.mode,r=lire(cle,{score:0,dist:0}),neuf=J.score>r.score;ecrire(cle,{score:Math.max(r.score,J.score),dist:Math.max(r.dist,J.d)});$('finT').textContent=titre;$('finP').textContent=neuf&&J.score>0?'Nouveau record !':texte;
  $('bilan').replaceChildren(...[['Score',nb(J.score)],['Distance',nb(J.d)+' m'],['Vitesse maximale',nb(J.vmax*3.6)+' km/h'],['Figures réussies',nb(J.nFig)],['Toits franchis',nb(J.stats.toits)],['Glissé sur les barres',nb(J.stats.rails)+' m']].map(([a,b])=>{const d=document.createElement('div'),t=document.createElement('dt'),v=document.createElement('dd');t.textContent=a;v.textContent=b;d.append(t,v);return d;}));ecran('fin');$('rejouer').focus();}
function menu(){for(let i=0;i<4;i++){montagne();if(poserAccueil()>=(i<3?6:4))break;}etat='menu';ecran('menu');afficherRecord();}
function emporte(){J.fini=true;J.mode='chute';J.tChute=9;J.vf=-6;sons.chute();secousse=1.2;gerbe(120,J.x,J.y,-J.d,9);setTimeout(()=>{if(J.fini&&etat==='jeu')terminer('Emporté !',J.meilleureN?`Ta plus belle figure : ${J.meilleureN}`:'L\u2019avalanche t\u2019a rattrapé.');},2300);}

function groupe(id,liste,cle,past){$(id).replaceChildren(...liste.map(([v,n,c])=>{const b=document.createElement('button');b.type='button';if(past){b.className='past';b.style.background=c;b.setAttribute('aria-label',n);b.title=n;}else b.textContent=n;b.setAttribute('aria-pressed',reg[cle]===v);b.onclick=()=>{reg[cle]=v;ecrire('reglages',reg);for(const q of $(id).children)q.setAttribute('aria-pressed',q===b);if(!pret)return;if(cle==='tenue')rider.habiller(TENUES[v]);if(cle==='temps')ciel.choisir(v==='variable'?ORDRE[0]:v);afficherRecord();};return b;}));}
function afficherRecord(){const r=lire('rec_'+reg.mode,null);$('record').textContent=r&&r.score?`Record : ${nb(r.score)} points, ${nb(r.dist)} m`:'';}
$('go').onclick=lancer;$('reprendre').onclick=()=>pause(false);$('recommencer').onclick=$('rejouer').onclick=lancer;$('versMenu').onclick=()=>terminer('Belle descente',J.meilleureN?`Ta plus belle figure : ${J.meilleureN}`:'À la prochaine !');$('finMenu').onclick=menu;

// ---------- boucle ----------
let acc=0,tFumee=0;
function simuler(dt){temps+=dt;commandes();
  if(etat!=='pause')mo.nPart=0;if(etat==='jeu'){
    let cible=1;if(J.mode==='air'&&!MOBILE){const c=W.troncons.get(Math.floor(J.d/W.L));if(c)for(const o of c.objets)if(o.type==='chalet'){W.locale(o,J.x,J.d);if(o.s>-5&&o.s<o.Lr+2&&Math.abs(o.w)<8)cible=.5;}if(J.tl0>2.3&&Math.abs(J.vy)<2.6)cible=Math.min(cible,.62);}ralenti=amorti(ralenti,cible,K.tr>0?2.6:7,dt);
    const ds=dt*ralenti;/* pas égaux qui tombent pile sur l'image : aucun à-coup */const nPas=Math.max(1,Math.ceil(ds*120-.02));for(let i=0;i<nPas;i++)if(!J.fini||J.mode==='chute')pas(ds/nPas);
    if(J.mode==='air'){J.tl=tempsVol();const{t,p}=nomAir();if(t.length)figure([...J.chaine.map(c=>c.n),t.join(' ')].join(' + '),nb(p));}else if(J.mode==='rail'){const k=Object.keys(J.railN).pop();if(k)figure([...J.chaine.map(c=>c.n),k].join(' + '),nb(J.railM)+' m');}
    if(reg.mode==='avalanche'&&!J.fini){if(!av.on&&J.d>230){av.on=true;av.d=J.d-150;av.v=20;info('Avalanche !',3);sons.alarme();secousse=.8;}
      if(av.on){av.v=clamp(22+J.d*.0017,22,31);av.d=Math.max(av.d+av.v*ds,J.d-165);if(J.d-av.d<2.5)emporte();}}
    else if(J.fini)av.d+=22*ds;
    if(reg.temps==='variable'&&J.d>prochTemps){prochTemps+=1400;iTemps=(iTemps+1)%ORDRE.length;ciel.choisir(ORDRE[iTemps]);}
    if(!J.conseil&&J.d>62){J.conseil=true;if(!J.stats.virages&&!lire('virage',0))info('Tourne à fond : il se couche, main dans la neige',4);}
    if(J.d>marque){petit(`${marque/1000} km`);marque+=1000;}
    W.majMonde(J.d);placer(ds);majLoup(ds);sons.maj(J.v,J.mode,Math.min(1,Math.abs(J.virage)+(C.y<-.3?.8:0))+J.carve*.35,av.on?smooth(165,5,J.d-av.d):0,ralenti);camera(dt);envol(dt);mo.decP.set(J.x,J.y,-J.d);majAvalanche(ds);majPart(ds);majMottes(ds);majTrace();
    for(const c of W.troncons.values())for(const f of c.fumees)if(Math.abs(f.d-J.d)<220&&Math.random()<dt*5)grain(f.x,f.y,-f.d,1+Math.random()*.5,1.6+Math.random(),(Math.random()-.5)*.5,.55+Math.random()*.4,3.4,.34,-1.4,3.5,.55);
  }else if(etat==='menu'){W.majMonde(J.d);mo.nPart=0;accueil(dt);cameraMenu(dt);mo.decP.set(J.x,J.y,-J.d);}
  if(etat!=='pause')ciel.maj(etat==='menu'?dt*2:dt,cam);}
function affichage(){hS=lerp(hS,J.score,.2);if(Math.abs(hS-J.score)<2)hS=J.score;$('score').textContent=nb(hS);$('serie').textContent=J.mult>1?`points, série ×${J.mult}`:'points';$('dist').textContent=nb(Math.max(0,J.d-6));$('vit').textContent=nb(J.v*3.6);$('jB').style.transform=`scaleX(${J.adr})`;
  const e=J.d-av.d;$('gA').style.display=reg.mode==='avalanche'?'':'none';$('jA').style.transform=`scaleX(${av.on?clamp(1-e/165,.02,1):0})`;$('gA').classList.toggle('danger',av.on&&e<50);$('gAt').textContent=av.on?`Avalanche à ${nb(Math.max(0,e))} m`:'Avalanche';const r=av.on&&e<115&&!J.fini&&J.regardDer<.3;$('retro').classList.toggle('on',r);return r;}
function dessiner(){const retro=etat==='jeu'?affichage():chauffe;const z=mo.origine(J.d);if(z!==null)mo.O.set(0,Math.round(J.y),z);
  const sc={troncons:[...W.troncons.values()],nbT:W.nbT,rider:rider.rendu(),loup:loup.g.visible?loup.rendu():null,centre:V(J.x+Math.sin(K.th)*62,J.y-22,-(J.d+Math.cos(K.th)*62)),oeil:cam.position.z},e={flou:etat==='jeu'?smooth(19,44,J.v)*.062+(J.turbo?.035:0):0,rouge:av.on?smooth(35,3,J.d-av.d)*.75:0,net:etat==='menu'||K.tr>.02?[Math.hypot(cam.position.x-J.x,cam.position.y-J.y-.6,cam.position.z+J.d)+.12,1.15,1.25*(etat==='menu'?1:K.tr),.0085]:null,retro:null};mo.pose=etat==='menu'?1/1400:1/150;mo.pres=etat==='menu'?[.25,1.2]:[1.7,4.7];
  if(retro){const w=Math.min(330,innerWidth*.36)|0,h=(w/2.6)|0,faire=nRetro++%(LEGER?4:2)===0;if(faire){camR.position.set(J.x,J.y+2.3,-J.d);const d=J.d-30,ax=W.axe(d);camR.lookAt(ax,W.hauteur(ax,d)+7,-d);}e.retro={cam:camR,x:(innerWidth-w)/2|0,y:innerHeight-17-h,l:w,h,faire};}
  mo.rendre(cam,sc,e);}
let nRetro=0,chauffe=false;
// passage caché avant le départ : chaque sorte d'objet est dessinée une fois, pour que la carte graphique soit prête
function prechauffer(){simuler(1/60);const l=mo.lum,{neige,nuit}=l,p=loup.g.position.clone();loup.g.visible=chauffe=true;loup.g.position.set(J.x+2,J.y,-J.d-3);loup.galoper(.1,8);l.neige=l.nuit=.5;for(let i=0;i<4;i++)mo.bouffee(i,1,-3,.5,0,i,.5,0);dessiner();mo.gl.getError();l.neige=neige;l.nuit=nuit;loup.g.visible=chauffe=false;loup.g.position.copy(p);nRetro=0;dessiner();mo.gl.getError();}
// finesse réglée toute seule pour rester fluide ; si même la plus basse peine, le niveau du dessous sera pris au prochain lancement
const cad=new Cadence({min:.55,trop:()=>{if(CHOIX==='auto'&&NIV>0)ecrire('plafond',NIV-1);}});
function boucle(t){requestAnimationFrame(boucle);const brut=cad.tic(t);if(!brut||window.__essai)return;const dt=clamp(brut,.001,.05);simuler(dt);dessiner();
  if(etat==='jeu'&&!document.hidden){const e=cad.image(brut*1000,mo.ech);if(e){mo.ech=e;mo.cadre();}}}
for(let i=0;i<4;i++){montagne();if(poserAccueil()>=(i<3?6:4))break;}
taille();sons.init();prechauffer();await mo.pret();$('go').disabled=false;$('go').textContent='S\u2019élancer';afficherRecord();requestAnimationFrame(boucle);
majour({ou:document.querySelector('#menu .col'),libre:()=>etat==='menu'});
window.__jeu={AC,poserAccueil,auSoleil,menu,J,L,av,C,W,cam,K,ciel,mo,rider,loup,reg,lancer,montagne,apparaitre,simuler,dessiner,terminer,placer,etat:()=>etat};
