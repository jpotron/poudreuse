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
import {CARTES,profil,arc,PA as BORD,PU,PH} from './cartes.js';
import {RIVAUX,decider} from './rivaux.js';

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
const hexa=c=>'#'+c.toString(16).padStart(6,'0');let pret=false;groupe('oMode',[['avalanche','Avalanche'],['libre','Balade'],['glacier','Course Glacier'],['foret','Course Forêt'],['pipe','Half-pipe']],'mode');groupe('oTemps',[['variable','Changeant'],['soleil','Soleil'],['couchant','Couchant'],['nuit','Nuit polaire'],['tempete','Tempête']],'temps');groupe('oTenue',TENUES.map((t,i)=>[i,t.nom,`linear-gradient(135deg,${hexa(t.puce??t.veste)} 58%,${hexa(t.camo?t.pant:t.bande)} 60%)`]),'tenue',true);
$('oImage').replaceChildren(...[['auto','Auto'],['leger','Légère'],['moyen','Moyenne'],['beau','Belle'],['ultra','Ultra']].map(([v,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',v===CHOIX);if(v===QUALITE&&CHOIX==='auto')b.title='Choisi automatiquement';b.onclick=()=>{if(v===CHOIX)return;ecrire('qualite',v);ecrire('plafond',null);location.reload();};return b;}));
try{await mo.charger(p=>{$('go').textContent=`La neige tombe… ${Math.round(p*100)} %`;},reg.temps==='variable'?ORDRE[0]:reg.temps);}catch(e){$('go').textContent='Chargement impossible';throw e;}
W.preparer(mo);const ciel=creerCiel(mo);
pret=true;ciel.choisir(reg.temps==='variable'?ORDRE[0]:reg.temps);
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
function majTrace(){const der=tr[tr.length-1];const auSol=J.mode==='sol';if(!der||Math.hypot(der.x-J.x,der.y-J.y,der.d-J.d)>.45){const w=.17+Math.abs(Math.sin(J.spin))*.55+Math.abs(J.virage)*.13,n=J.pipe?J.pn:J.n,f=J.pf;tr.push({x:J.x+n.x*.045,d:J.d-n.z*.045,y:J.y+.045,cx:J.pipe?f.y*n.z-f.z*n.y:Math.cos(J.th),cy:J.pipe?f.z*n.x-f.x*n.z:0,cz:J.pipe?f.x*n.y-f.y*n.x:Math.sin(J.th),w,o:auSol?1:0,nx:n.x,ny:n.y,nz:n.z});if(tr.length>NT)tr.shift();}
  mo.decT.set(J.x,J.y,-J.d);if(auSol)mo.norT.copy(J.n);mo.nT=tr.length;for(let i=0;i<tr.length;i++){const p=tr[i],o=p.o*Math.min(1,i/60)*(J.carve>.2&&i>tr.length-8?lerp(1,smooth(.5,1.5,Math.hypot(p.x-J.x,p.d-J.d)),J.carve):1),f=i*20;for(const s of[0,1]){const k=s?1:-1,q=f+s*10;mo.dT[q]=p.x+k*p.cx*p.w-J.x;mo.dT[q+1]=p.y+k*p.cy*p.w-J.y;mo.dT[q+2]=-p.d+k*p.cz*p.w+J.d;mo.dT[q+3]=k;mo.dT[q+4]=p.cx;mo.dT[q+5]=p.cz;mo.dT[q+6]=o;mo.dT[q+7]=p.nx;mo.dT[q+8]=p.ny;mo.dT[q+9]=p.nz;}}}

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
const T={},C0={x:0,y:0,saut:false,turbo:false,grab:null,der:false},tact={x:0,y:0,saut:false,turbo:false,grab:false};let yBloque=false;
const TG={KeyE:'indy',KeyR:'methode',KeyF:'nose',KeyG:'tail'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(etat==='jeu'&&(/^Arrow/.test(e.code)||e.code==='Space'))e.preventDefault();if(e.repeat)return;T[e.code]=true;
  if(e.code==='KeyP'||e.code==='Escape'){if(etat==='jeu')pause(true);else if(etat==='pause')pause(false);}if(e.code==='KeyM'&&etat!=='menu')info(sons.basculerMusique()?'Musique':'Musique coupée',1);
  if(e.code==='Enter'&&etat==='fin'&&document.activeElement?.tagName!=='BUTTON')lancer();});
addEventListener('keyup',e=>{T[e.code]=false;});addEventListener('blur',()=>{for(const k in T)T[k]=false;if(etat==='jeu'&&!window.__essai)pause(true);});
// téléphone en veille ou application en arrière-plan : pause et silence, puis le son revient avec l'écran
addEventListener('visibilitychange',()=>{if(document.hidden){if(etat==='jeu'&&!window.__essai)pause(true);sons.pause(true);}else if(etat!=='pause')sons.pause(false);});
function commandes(){const C=C0,s=window.__cmd;if(s){Object.assign(C,{x:0,y:0,saut:false,turbo:false,grab:null,der:false},s);return;}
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
const etatNeuf=()=>({mode:'sol',x:0,d:0,y:0,v:0,th:0,vy:0,vx:0,vd:0,virage:0,spin:0,base:0,flip:0,vs:0,vf:0,tour:0,salto:0,air:0,charge:0,n:V(0,1,0),q:new THREE.Quaternion(),o:null,rail:null,rs:0,grab:null,grabs:{},adr:.3,score:0,mult:1,tMult:0,chaine:[],meilleure:0,meilleureN:'',nFig:0,tChute:0,tl:9,compress:0,carve:0,tCarve:0,cote:0,lies:0,tLies:0,tHors:0,givre:.25,main:null,vmax:0,inv:0,regardDer:0,fini:false,railT:0,pen:0,aide:0,arret:false,porte:null,portes:0,hors:0,leve:0,piv:0,pipe:null,mur:0,a:0,va:0,vl:0,elan:0,pn:V(0,1,0),pf:V(0,0,-1),stats:{}});
// J, rider et C désignent le personnage dont on s'occupe : le joueur, ou un concurrent le temps de son tour (voir avec)
const MOI=etatNeuf(),RMOI=creerRider(TENUES[reg.tenue]||TENUES[0],mo),CMOI=C0;let J=MOI,rider=RMOI,C=CMOI;
const avec=(q,f)=>{const a=[J,rider,C];J=q.J;rider=q.corps;C=q.C;try{f();}finally{[J,rider,C]=a;}};
// sons, secousses et messages ne concernent que le joueur
const son=(n,...a)=>{if(J===MOI)sons[n](...a);},secoue=(v,net)=>{if(J===MOI)secousse=net?v:Math.max(secousse,v);};
let pipe=null,course=null,hS=0,etat='menu',ralenti=1,secousse=0,prochLoup=500,temps=0,prochTemps=1500,iTemps=0,marque=1000;
const L={on:false,x:0,d:0,th:0,v:0,mode:'',t:0,y:0,p:0};

// ---------- textes ----------
let tInfo;function info(t,s=2.4){if(J!==MOI)return;const e=$('info');e.textContent=t;e.classList.add('on');clearTimeout(tInfo);tInfo=setTimeout(()=>e.classList.remove('on'),s*1000);}
function petit(t){if(J!==MOI)return;const e=document.createElement('div');e.textContent=t;$('petits').append(e);setTimeout(()=>e.remove(),1700);while($('petits').children.length>4)$('petits').firstChild.remove();}
let tFig;function figure(nom,pts,fixe){if(J!==MOI)return;const a=$('fNom'),b=$('fPts');a.textContent=nom;b.textContent=pts;a.classList.add('on');b.classList.toggle('on',!!pts);if(fixe){a.classList.remove('pris');void a.offsetWidth;a.classList.add('pris');}clearTimeout(tFig);tFig=setTimeout(()=>{a.classList.remove('on');b.classList.remove('on');},fixe?1700:400);}
function bonus(nom,pts,cle){if(J!==MOI){J.adr=Math.min(1,J.adr+pts/3500);return;}if(course){J.adr=Math.min(1,J.adr+pts/2200);petit(nom);if(cle)J.stats[cle]=(J.stats[cle]||0)+1;return;}J.score+=pts*J.mult;J.adr=Math.min(1,J.adr+pts/3500);petit(`${nom}  +${pts*J.mult}`);if(cle)J.stats[cle]=(J.stats[cle]||0)+1;}

// ---------- figures ----------
function nomAir(){const s=Math.round(Math.abs(J.tour)/PI)*180,f=Math.round(Math.abs(J.salto)/TAU),sens=J.salto<0?'Frontflip':'Backflip',n=['','','Double ','Triple ','Quadruple '][Math.min(f,4)];const t=[];let p=0;
  if(f&&s>=360){t.push(`${n}${J.salto<0?'Rodéo':'Cork'} ${s}`);p+=450*f**1.35+s/180*110*(1+s/1300);}else if(f){t.push(n+sens);p+=450*f**1.35;if(s)p+=100;}else if(s){t.push(`${J.tour>0?'Frontside':'Backside'} ${s}`);p+=s/180*100*(1+s/1100);}
  for(const g in J.grabs)if(J.grabs[g]>.18){t.push(GRABS[g].nom);p+=120+J.grabs[g]*220;}return{t,p:Math.round(p/10)*10};}
function valider(){if(!J.chaine.length)return;if(J!==MOI){J.adr=Math.min(1,J.adr+.35);J.chaine=[];return;}const pts=J.chaine.reduce((s,c)=>s+c.p,0),noms=J.chaine.map(c=>c.n).join(' + '),nb=J.chaine.length;J.mult=Math.min(10,J.mult+(J.tMult>0?1:0));if(J.tMult<=0)J.mult=1;J.tMult=7;const tot=Math.round(pts*(1+.25*(nb-1))/10)*10*J.mult;
  J.adr=Math.min(1,J.adr+pts/(course?1100:2600));J.nFig++;if(tot>J.meilleure){J.meilleure=tot;J.meilleureN=noms;}if(course){figure(noms,'Turbo',true);son('figure',1);J.chaine=[];return;}J.score+=tot;figure(noms,`+${tot}${J.mult>1?`  (série ×${J.mult})`:''}`,true);son('figure',J.mult);J.chaine=[];}
function finAir(){const{t,p}=nomAir();if(t.length)J.chaine.push({n:t.join(' '),p});else if(J.air>1.5)J.chaine.push({n:'Gros saut',p:Math.round(J.air*8)*10});J.tour=J.salto=0;J.grabs={};J.grab=null;}

// ---------- décollage, réception, chute ----------
function decoller(vy,saute){J.mode='air';J.vy=vy;J.air=0;J.tour=0;J.salto=0;J.vs=0;J.vf=0;J.grabs={};J.yB=!saute&&Math.abs(C.y)>.3;J.hMax=J.y;J.tl=tempsVol();J.tl0=J.tl;}
function tempsVol(){let x=J.x,d=J.d,y=J.y,vy=J.vy,t=0;const dt=.07;while(t<5){vy-=GA*dt;x+=J.vx*dt;d+=J.vd*dt;y+=vy*dt;t+=dt;if(vy<6&&W.sol(x,d,y+1).y>=y)return t;}return t;}
function vitesses(g){const c=1/Math.sqrt(1+g*g);J.vx=Math.sin(J.th)*J.v*c;J.vd=Math.cos(J.th)*J.v*c;J.vy=J.v*c*g;}
function chuter(raison){if(J.inv>0||J.mode==='chute')return;J.mode='chute';J.tChute=1.5;J.chaine=[];J.mult=1;J.tMult=0;J.tour=J.salto=0;J.grab=null;J.v=Math.min(J.v,16)*.75;J.vx=Math.sin(J.th)*J.v;J.vd=Math.cos(J.th)*J.v;J.vf=-7-Math.random()*4;J.vs=(Math.random()-.5)*9;son('chute');secoue(1,true);gerbe(J!==MOI?20:NIV<1?40:130,J.x,J.y,-J.d,7,J.vx*.5,-J.vd*.5);figure(raison,'',true);J.stats.chutes++;if(J===MOI)$('fPts').classList.remove('on');}
function atterrir(S){const g=W.pente(S.o,J.x,J.d,Math.sin(J.th),Math.cos(J.th)),vg=J.v;const hv=Math.hypot(J.vx,J.vd),choc=clamp((hv*g-J.vy)/16,0,1.6);
  const eS=J.spin-Math.round(J.spin/PI)*PI,eF=J.flip-Math.round(J.flip/TAU)*TAU;J.y=S.y;J.o=S.o;
  if(Math.abs(eF)>1.2||Math.abs(eS)>1.18){chuter(Math.abs(eF)>1.2?'Réception sur la tête':'Réception de travers');return;}
  const c=1/Math.sqrt(1+g*g);J.v=Math.max(4,(hv+J.vy*g)*c);J.mode='sol';J.base=Math.round(J.spin/PI)*PI;J.flip=0;J.compress=Math.min(1,.35+choc*.6);
  if(J.air>.3){son('reception',Math.min(1,choc));gerbe((J!==MOI?6:NIV<1?12:34)*(.4+choc)|0,J.x,J.y,-J.d,2+choc*4,J.vx*.45,-J.vd*.45);secoue(choc*.45);}
  if(Math.abs(eS)>.75){J.v*=.85;petit('Limite !');}
  if(J===MOI&&S.o?.type==='chalet'&&!S.o.pose&&S.o.s>0){S.o.pose=true;bonus('Sur le toit !',300,'toits');}
  if(J.air>.35)finAir();valider();}

function accrocher(x,d,y,ry,force){if(J!==MOI)return false;const c=W.troncons.get(Math.floor(d/W.L));if(!c||J.railT>0)return false;for(const o of c.rails){W.locale(o,x,d);if(o.s<-1.4||o.s>o.Lo-1.5||Math.abs(o.w)>1.25)continue;const h=y-o.y(clamp(o.s,0,o.Lo));if(h<-.55||h>.55||ry>o.pv0+3.5)continue;
    const da=Math.atan2(Math.sin(J.th-o.al),Math.cos(J.th-o.al));if(Math.abs(da)>.8)continue;const eF=J.flip-Math.round(J.flip/TAU)*TAU;if(Math.abs(eF)>1.3)continue;
    if(J.mode==='air'&&J.air>.35)finAir();else{J.tour=J.salto=0;}J.flip=0;J.mode='rail';J.rail=o;J.rs=Math.max(0,o.s);J.v=Math.max(8,Math.hypot(J.vx,J.vd)||J.v);J.railW=o.w;J.railM=0;J.glisse=Math.round(J.spin/(PI/2))*PI/2;J.railN={};sons.barre();secousse=Math.max(secousse,.15);return true;}return false;}

// ---------- un pas de simulation ----------
function pas(dt){J.inv-=dt;J.railT-=dt;J.tMult-=dt;if(J.tMult<=0&&J.mode==='sol')J.mult=1;J.compress=Math.max(0,J.compress-dt*1.9);
  if(J.pipe){pasPipe(dt);J.vmax=Math.max(J.vmax,J.v);return;}
  if(J.mode!=='sol')relacheVirage(dt);if(J.mode==='sol')pasSol(dt);else if(J.mode==='air')pasAir(dt);else if(J.mode==='rail')pasRail(dt);else pasChute(dt);
  if(J.mode!=='chute')obstacles();J.vmax=Math.max(J.vmax,J.v);}
// grand virage : à fond sur la carre et assez vite, le rider se couche et sa main frôle la neige. On y perd peu de vitesse, et enchaîner droite et gauche rapporte de plus en plus
function grandVirage(dt,frein){const s=Math.sign(J.virage),ok=Math.abs(C.x)>.72&&Math.abs(J.virage)>.66&&J.v>10.5&&!frein&&!C.saut&&!J.o;if(ok&&J.cote&&s!==J.cote)finVirage();J.carve=amorti(J.carve,ok?1:0,ok?5.5:6.5,dt);
  if(ok){J.cote=s;J.tCarve+=dt;J.tHors=0;}else if(J.cote&&(J.tHors+=dt)>.22)finVirage();J.tLies-=dt;if(J.tLies<0)J.lies=0;}
function finVirage(){if(J!==MOI){J.tCarve=J.cote=J.tHors=0;return;}const t=J.tCarve;J.tCarve=0;J.cote=0;J.tHors=0;if(t<.55)return;J.lies=J.tLies>0?Math.min(8,J.lies+1):1;J.tLies=2.2;if(!J.stats.virages++)ecrire('virage',1);const p=Math.round((40+Math.min(t,2.2)*55)*(1+.35*(J.lies-1))/10)*10;bonus(J.lies>1?`Grands virages ×${J.lies}`:'Main dans la neige',p);}
function relacheVirage(dt){J.carve=amorti(J.carve,0,9,dt);if(J.cote)finVirage();}
// le joueur fonce tout seul dès qu'il ne freine pas : « avant » ne sert plus qu'au salto, en l'air. Pas sur l'accueil, ni dans la rampe, qui a sa propre glisse
const fonce=()=>C.y>.3||J===MOI&&etat==='jeu'&&!J.pipe&&course?.phase!=='grille'&&!J.arret&&C.y>=-.3;
function pasSol(dt){if(J===MOI&&K.tr>0&&J.th-W.capAxe(J.d)>.22)C.x=-1;J.virage=amorti(J.virage,C.x,7,dt);const frein=C.y<-.3,tuck=fonce(),al=W.capAxe(J.d);grandVirage(dt,frein);
  J.th+=J.virage*(frein?2.3:1.95)/(1+J.v*.034)*dt;const lat=W.pente(J.o,J.x,J.d,Math.cos(J.th),-Math.sin(J.th));J.th-=lat*G*.42/Math.max(J.v,7)*dt;if(Math.abs(C.x)<.1)J.th+=clamp(al-J.th,-1,1)*.55*dt;J.th=clamp(J.th,al-1.35,al+1.35);
  const sx=Math.sin(J.th),cd=Math.cos(J.th),g=W.pente(J.o,J.x,J.d,sx,cd),c=1/Math.sqrt(1+g*g);let a=-G*g*c-(tuck?.0027:.0042)*(W.carte?1.75:1)*J.v*J.v-.55-Math.abs(J.virage)*J.v*lerp(.055,.034,J.carve);if(J.v<7&&!J.arret)a+=2.5;if(frein)a-=J.v>3||J.arret?9:0;a+=J.aide;
  // hors de la piste de course, la poudre profonde freine fort
  if(W.carte?.large){const h=smooth(W.carte.large+.6,W.carte.large+5,Math.abs(J.x-W.axe(J.d)));a-=h*(2.5+.36*J.v);J.hors=h;}
  if(C.turbo&&J.adr>0){a+=10*(1-J.v/46);J.adr=Math.max(0,J.adr-dt*.28);J.turbo=true;}else J.turbo=false;J.v=clamp(J.v+a*dt,J.arret?0:1.5,46);
  const hv=J.v*c;J.vx=sx*hv;J.vd=cd*hv;const nx=J.x+J.vx*dt,nd=J.d+J.vd*dt,vy=hv*g;
  // saut : on se détend au relâchement
  if(C.saut)J.charge=Math.min(1,J.charge+dt*1.9);else if(J.charge>0){const p=J.charge;J.charge=0;J.x=nx;J.d=nd;J.y+=vy*dt+.04;decoller(vy+3.4+p*3.4,true);J.railT=0;son('saut',p);gerbe(8,J.x,J.y,-J.d,2);return;}
  const S=W.sol(nx,nd,J.y+Math.max(0,vy*dt)),vs=(S.y-J.y)/dt;J.x=nx;J.d=nd;
  if((vy-vs)/dt>G*2.4&&vy-vs>.35&&J.v>4){const o=J.o;J.y+=vy*dt;decoller(vy,J.charge>0);J.charge=0;if(o?.rail){J.y=Math.max(J.y,o.rail.y(0)+.05);J.vy=Math.min(J.vy,o.rail.pv0+.6);}return;}
  J.y=S.y;J.o=S.o;if(J===MOI&&S.o?.type==='chalet'&&S.o.s>0&&!S.o.pose){S.o.pose=true;bonus('Sur le toit !',300,'toits');}if(S.o?.rail)J.th=amorti(J.th,S.o.al-clamp(S.o.w*.12,-.2,.2),6,dt);
  J.spin=amorti(J.spin,J.base+(frein?Math.sign(J.virage||1)*1.15:J.virage*.2),frein?6:9,dt);J.flip=amorti(J.flip,0,9,dt);}
function pasAir(dt){J.air+=dt;J.vy-=GA*dt;J.th+=C.x*.12*dt;const h=Math.hypot(J.vx,J.vd);J.vx=Math.sin(J.th)*h;J.vd=Math.cos(J.th)*h;J.x+=J.vx*dt;J.d+=J.vd*dt;J.y+=J.vy*dt;J.tl-=dt;J.v=Math.hypot(h,J.vy);
  if(J.yB&&Math.abs(C.y)<.3)J.yB=false;const cy=J.yB?0:C.y,cx=J.air>.12?C.x:0;
  // vrilles : libres tant qu'on appuie, puis l'assistance remet la planche dans l'axe
  if(Math.abs(cx)>.15)J.vs=amorti(J.vs,-cx*7.4,6,dt);else{const v=Math.round((J.spin+J.vs*.16)/PI)*PI;J.vs=amorti(J.vs,clamp((v-J.spin)*7,-7,7),9,dt);}
  if(Math.abs(cy)>.3)J.vf=amorti(J.vf,-cy*6.3,6,dt);else{const v=Math.round((J.flip+J.vf*.2)/TAU)*TAU;J.vf=amorti(J.vf,clamp((v-J.flip)*6,-6.3,6.3),9,dt);}
  J.spin+=J.vs*dt;J.flip+=J.vf*dt;J.tour-=J.vs*dt;J.salto+=J.vf*dt;J.grab=J.air>.1&&J.tl>.24?C.grab:null;if(J.grab)J.grabs[J.grab]=(J.grabs[J.grab]||0)+dt;
  const c=W.troncons.get(Math.floor(J.d/W.L));if(c)for(const o of c.objets)if(J===MOI&&o.type==='chalet'&&!o.vole&&J.air>.2){W.locale(o,J.x,J.d);if(o.s>1&&o.s<o.Lr&&Math.abs(o.w)<o.La/2&&J.y>o.haut-1.2){o.vole=true;if(!o.pose)bonus('Par-dessus le toit !',600,'toits');}}
  if(L.on&&J===MOI&&!L.saute&&Math.hypot(L.x-J.x,L.d-J.d)<2.4&&J.y-L.y>1){L.saute=true;bonus('Par-dessus le loup !',800,'loups');}
  if(accrocher(J.x,J.d,J.y,J.vy))return;const S=W.sol(J.x,J.d,J.y+Math.max(0,-J.vy*dt));if(J.y<=S.y&&J.air>.03)atterrir(S);}
function pasRail(dt){const o=J.rail,p=(o.y(Math.min(o.Lo,J.rs+.3))-o.y(Math.max(0,J.rs-.1)))/.4;J.v=clamp(J.v+(-G*p*.9-.0035*J.v*J.v-.25)*dt,6,42);J.rs+=J.v*dt;J.railM+=J.v*dt;J.railW=amorti(J.railW,0,14,dt);J.th=o.al;
  if(Math.abs(C.x)>.3)J.glisse=J.railBase(C.x);else if(C.y>.3||C.y<-.3)J.glisse=Math.round(J.glisse/PI)*PI;J.spin=amorti(J.spin,J.glisse,11,dt);
  const trav=Math.abs(Math.sin(J.spin))>.7,nom=trav?'Boardslide':C.y>.3?'Nose press':C.y<-.3?'Tail press':'50-50';J.railN[nom]=(J.railN[nom]||0)+J.v*dt;
  const q=W.monde2(o,J.rs,J.railW);J.x=q.x;J.d=q.d;J.y=o.y(Math.min(J.rs,o.Lo));J.vx=Math.sin(J.th)*J.v;J.vd=Math.cos(J.th)*J.v;J.vy=J.v*p;
  if(C.saut)J.charge=Math.min(1,J.charge+dt*2.2);const saute=!C.saut&&J.charge>0;
  if(saute||J.rs>=o.Lo){const noms=Object.keys(J.railN).filter(k=>J.railN[k]>2);let pt=0;for(const k in J.railN)pt+=J.railN[k]*({'50-50':12,Boardslide:22}[k]||18);if(J.railM>2.5)J.chaine.push({n:(noms.length?noms.join(' → '):'50-50')+(o.genre==='tronc'?' sur tronc':''),p:Math.round(pt/10)*10});J.stats.rails+=J.railM;const ch=J.charge;J.charge=0;J.y+=.05;const vy=J.vy+(saute?3.2+ch*3.4:1.4);decoller(vy,saute);J.railT=.35;if(saute)son('saut',ch);}}
J.railBase=s=>{const b=Math.round(J.base/PI)*PI;return b-s*PI/2;};
function pasChute(dt){J.tChute-=dt;const f=Math.exp(-dt*1.1);J.vx*=f;J.vd*=f;J.x+=J.vx*dt;J.d+=J.vd*dt;const S=W.sol(J.x,J.d,J.y+.3);J.vy-=GA*dt;J.y+=J.vy*dt;const k=Math.exp(-dt*1.4);if(J.y<=S.y){J.y=S.y;J.vy=Math.max(J.vy,-1.5);J.o=S.o;if(Math.random()<dt*50)gerbe(3,J.x,J.y,-J.d,2.4,J.vx*.4,-J.vd*.4);}J.vf*=k;J.vs*=k;J.flip+=J.vf*dt;J.spin+=J.vs*dt;J.v=Math.hypot(J.vx,J.vd);
  if(J.tChute<=0){J.mode='sol';J.v=Math.max(8,J.v);J.flip=0;J.spin=J.base=0;J.th=W.capAxe(J.d);J.inv=1.6;J.vf=J.vs=0;J.compress=1;J.y=W.sol(J.x,J.d,J.y+.5).y;}}
function obstacles(){const c=W.troncons.get(Math.floor(J.d/W.L));if(!c)return;
  if(J.mode!=='rail')for(const o of c.objets){W.locale(o,J.x,J.d);const a=Math.abs(o.w);if(o.type==='porte'){if(o.s>0&&o.s<2.2&&a<o.La/2&&J.y<W.hauteur(J.x,J.d)+3.4&&J.porte!==o){J.porte=o;J.adr=Math.min(1,J.adr+.17);if(J===MOI){J.portes=(J.portes||0)+1;petit('Porte : turbo');sons.porte();}}}
    else if(o.type==='travers'){if(Math.abs(o.s)<.55&&a<o.La/2+.15&&J.inv<=0){if(J.y<o.haut-.16){chuter('Tronc !');J.d+=1.1*o.ca;J.x+=1.1*o.sa;J.inv=2.4;}else if(J.mode==='air'&&J===MOI&&!o.vu){o.vu=true;bonus('Tronc sauté',220);}}}
    else if(o.type==='chalet'){if(o.s>.5&&o.s<o.Lr-.6&&a<5.9){const h=o.y0+2.6+2.5*(1-Math.abs(2*o.s/o.Lr-1));if(J.y<h-1){const sg=Math.sign(o.w)||1,q=W.monde2(o,o.s,sg*(a>4.4?6.1:8));if(a>4.4){J.x=q.x;J.d=q.d;J.v*=.985;J.th=amorti(J.th,o.al+sg*.12,8,.016);}else{const r=W.monde2(o,-.6,o.w);J.x=r.x;J.d=r.d;chuter('Dans le chalet !');J.x=q.x;J.d=q.d;J.vx=Math.sin(o.al)*7;J.vd=Math.cos(o.al)*7;J.y=W.hauteur(J.x,J.d)+.2;}}}}
    else if(o.s>.5&&o.s<o.Lo&&a<o.La/2&&J.y<o.libre(o.s,o.w,J.x,J.d)-.9){const q=W.monde2(o,o.s,(Math.sign(o.w)||1)*(o.La/2+.1));J.x=q.x;J.d=q.d;J.v*=.97;}}
  for(const a of c.arbres){const dx=J.x-a.x,dd=J.d-a.d,q=dx*dx+dd*dd;if(q>9)continue;const r=Math.sqrt(q);if(J.y>a.y+a.h*.85)continue;if(r<a.r+.28){if(J.inv>0)continue;chuter(a.nom||(a.roc?'Rocher !':'Sapin !'));const s=dx>=0?1:-1;J.x=a.x+s*(a.r+1);J.vx+=s*3;return;}
    if(J===MOI&&!a.vu&&dd>0&&r<a.r+1.35&&J.v>15&&J.mode!=='rail'){a.vu=true;if(J===MOI){bonus('Frôlé',60);sons.rase();}}}}

// ---------- half-pipe ----------
// Le rider glisse sur la surface de la rampe : J.a est sa place sur la courbe du U, J.va sa vitesse vers le haut du mur, J.vl sa vitesse le long de la rampe.
const PO={},pTa=V(),pTd=V(),TOP=BORD-3.6;
function surPipe(){const c=W.carte,p=profil(J.a,PO),s=c.pente(J.d),cb=1/Math.sqrt(1+s*s),cf=Math.cos(p.f),sf=Math.sin(p.f);J.x=p.u;J.y=c.fond(J.d)+p.y;J.o=null;pTa.set(cf,sf,0);pTd.set(0,-s*cb,-cb);J.pn.set(-sf,cf,0);J.pn.addScaledVector(pTd,-J.pn.dot(pTd)).normalize();
  if(Math.abs(J.va)+Math.abs(J.vl)>.2)J.pf.copy(pTa).multiplyScalar(J.va).addScaledVector(pTd,Math.max(J.vl,.2)).normalize();J.vx=J.va*cf;J.vy=J.va*sf-J.vl*s*cb;J.vd=J.vl*cb;J.v=Math.hypot(J.va,J.vl);J.th=Math.atan2(J.vx,Math.max(.5,J.vd));return p;}
function pasPipe(dt){const c=W.carte;if(J.mode==='air')return pasAirPipe(dt);const p=profil(J.a,PO),s=c.pente(J.d),sb=s/Math.sqrt(1+s*s),fin=J.arret;J.carve=0;
  J.vl+=G*sb*dt;J.va-=G*Math.sin(p.f)*dt;let v=Math.hypot(J.va,J.vl),psi=Math.atan2(J.va,J.vl);const frein=C.y<-.3||fin;
  if(J.mode==='chute'){const k=Math.exp(-1.5*dt);J.va*=k;J.vl=Math.max(3,J.vl*k);J.a=clamp(J.a+J.va*dt,-BORD+.3,BORD-.3);J.d+=J.vl*dt/Math.sqrt(1+s*s);surPipe();const f=Math.exp(-dt*1.6);J.vf*=f;J.vs*=f;J.flip+=J.vf*dt;J.spin+=J.vs*dt;J.tChute-=dt;if(Math.random()<dt*50)gerbe(3,J.x,J.y,-J.d,2.2,J.vx*.4,-J.vd*.4);
    if(J.tChute<=0){J.mode='sol';J.flip=J.spin=J.base=J.vf=J.vs=0;J.vl=Math.max(8,J.vl);J.va=(Math.sign(J.va)||J.cp||1)*5;J.compress=1;J.inv=1;}return;}
  J.virage=amorti(J.virage,fin?0:C.x,7,dt);const plat=Math.abs(p.f)<.62;let om=J.virage*2.3/(1+v*.03);
  // sans toucher à rien, il file de mur en mur ; en appuyant, on choisit son angle
  if(Math.abs(J.va)>.6)J.cp=Math.sign(J.va);if(plat){const but=fin?0:(J.cp||1)*(1.10+(C.y>.3?.10:0));if(Math.abs(C.x)<.15||fin)psi+=(but-psi)*(1-Math.exp(-(fin?4:2.2)*dt));}psi+=om*dt;if(plat)psi=clamp(psi,-1.38,1.38);
  let a=-(C.y>.3?.0030:.0042)*v*v-.4;const vise=C.y>.3?15.0:14.3;if(!fin&&Math.abs(p.f)<1)a+=v<vise?(vise-v)*.62+1.2:(vise-v)*1.7;if(frein)a-=v>.3?9.5:0;if(C.turbo&&J.adr>0&&!fin){a+=9*(1-v/24);J.adr=Math.max(0,J.adr-dt*.3);J.turbo=true;}else J.turbo=false;v=Math.max(0,v+a*dt);if(fin&&v<.25)v=0;J.vl=Math.max(0,Math.cos(psi)*v);J.va=Math.sin(psi)*v;
  const cote=Math.sign(J.a)||1,monte=J.va*cote>1.5;
  if(C.saut&&!fin)J.charge=Math.min(1,J.charge+dt*1.9);else if(J.charge>0){const q=J.charge;J.charge=0;if(Math.abs(J.a)>TOP&&monte){J.elan=.8+q*2.2;J.bienLache=true;}else if(!fin){hop(q,p);return;}}
  J.a+=J.va*dt;J.d+=J.vl*dt/Math.sqrt(1+s*s);
  if(Math.abs(J.a)>=BORD){const up=Math.abs(J.va)+(J.elan||(C.saut?J.charge*1.2:0));J.a=cote*BORD;if(monte&&up>1.6){surPipe();envoler(cote,up);return;}J.a=cote*(BORD-.02);J.va=-cote*.5;}
  if(!monte)J.elan=0;surPipe();J.spin=amorti(J.spin,J.base+(frein&&!fin?Math.sign(J.virage||1)*.9:J.virage*.2)+(fin?1.35*smooth(9,3,v):0),8,dt);J.flip=amorti(J.flip,0,9,dt);}
function initAir(){J.mode='air';J.air=0;J.tour=J.salto=J.vs=J.vf=0;J.grabs={};J.grab=null;J.yB=Math.abs(C.y)>.3;J.hMax=0;J.charge=0;J.compress=0;}
// au-dessus du mur : il monte droit, avance avec la rampe et retombe dedans
function envoler(cote,up){const s=W.carte.pente(J.d);initAir();J.mur=cote;J.vy=up;J.y=W.carte.fond(J.d)+PH;const b=up+s*J.vd;J.tl=J.tl0=2*b/GA;J.elan=0;son('saut',Math.min(1,up/11));gerbe(10,J.x-cote*.2,J.y,-J.d,2.4,-cote*1.5,-J.vd*.4);}
// petit saut pris ailleurs qu'en haut du mur
function hop(q,p){const pop=2.6+q*2.6,cf=Math.cos(p.f),sf=Math.sin(p.f);initAir();J.mur=0;J.hr=p.y+.05;J.ux=J.va*cf-sf*pop;J.vr=J.va*sf+cf*pop;let t=0,h=J.hr,x=J.x,vr=J.vr;while(t<4){vr-=GA*.05;h+=vr*.05;x=clamp(x+J.ux*.05,-PU+.3,PU-.3);t+=.05;if(vr<0&&h<=profil(arc(x),PO).y)break;}J.tl=J.tl0=t;son('saut',q);gerbe(6,J.x,J.y,-J.d,2);}
function pasAirPipe(dt){const c=W.carte,s=c.pente(J.d);J.air+=dt;J.tl-=dt;J.d+=J.vd*dt;
  // mêmes gestes que sur la montagne : vrilles, saltos, grabs, et l'assistance remet la planche dans l'axe
  if(J.yB&&Math.abs(C.y)<.3)J.yB=false;const cy=J.yB?0:C.y,cx=J.air>.10?C.x:0;if(Math.abs(cx)>.15)J.vs=amorti(J.vs,-cx*7.4,6,dt);else{const v=Math.round((J.spin+J.vs*.16)/PI)*PI;J.vs=amorti(J.vs,clamp((v-J.spin)*7,-7,7),9,dt);}
  if(Math.abs(cy)>.3)J.vf=amorti(J.vf,-cy*6.3,6,dt);else{const v=Math.round((J.flip+J.vf*.2)/TAU)*TAU;J.vf=amorti(J.vf,clamp((v-J.flip)*6,-6.3,6.3),9,dt);}
  J.spin+=J.vs*dt;J.flip+=J.vf*dt;J.tour-=J.vs*dt;J.salto+=J.vf*dt;J.grab=J.air>.1&&J.tl>.24?C.grab:null;if(J.grab)J.grabs[J.grab]=(J.grabs[J.grab]||0)+dt;
  if(J.mur){J.vy-=GA*dt;J.y+=J.vy*dt;const yl=c.fond(J.d)+PH,h=J.y-yl,k=smooth(0,.3,J.air),m=J.mur;J.hMax=Math.max(J.hMax,h);J.x=m*(PU-.30*k);J.vx=0;const t=J.air/J.tl0,p=.34*Math.sin(PI*clamp(t,0,1));J.pn.set(-m*Math.cos(p),Math.sin(p),0).normalize();J.pf.set(0,J.vy+s*J.vd*.5,-Math.max(3,J.vd));J.pf.addScaledVector(J.pn,-J.pf.dot(J.pn)).normalize();J.v=Math.hypot(J.vy,J.vd);J.th=0;
    if(J.vy<0&&h<-.12){const vi=Math.abs(J.vy+s*J.vd);J.a=m*(BORD-.2);J.va=-m*vi*.97;J.mode='sol';J.cp=-m;surPipe();recevoir(vi*.02);}}
  else{J.vr-=GA*dt;J.hr+=J.vr*dt;J.x=clamp(J.x+J.ux*dt,-PU+.3,PU-.3);J.y=c.fond(J.d)+J.hr;const a=arc(J.x),q=profil(a,PO);J.pn.set(-Math.sin(q.f)*.6,1,0).normalize();J.pf.set(J.ux,J.vr*.3-s*J.vd,-Math.max(2,J.vd));J.pf.addScaledVector(J.pn,-J.pf.dot(J.pn)).normalize();J.th=Math.atan2(J.ux,Math.max(2,J.vd));
    if(J.vr<0&&J.hr<=q.y){J.a=a;J.va=J.ux*Math.cos(q.f)+J.vr*Math.sin(q.f);J.mode='sol';surPipe();recevoir(Math.abs(J.vr*Math.cos(q.f))*.07);}}}
function nomPipe(){const s=Math.round(Math.abs(J.tour)/PI)*180,f=Math.round(Math.abs(J.salto)/TAU),n=['','','Double ','Triple ','Quadruple '][Math.min(f,4)],total=J.mur?s+180:s,t=[];let p=0;
  if(f){t.push(n+(J.salto<0?'Rodéo':'McTwist')+(s?` ${total}`:''));p+=430*f**1.35+s/180*120*(1+s/1100);}else if(s){t.push(`${J.tour>0?'Frontside':'Backside'} ${total}`);p+=s/180*125*(1+s/1000);}else if(J.mur){t.push(J.mur>0?'Air côté droit':'Air côté gauche');p+=60;}
  for(const g in J.grabs)if(J.grabs[g]>.18){t.push(GRABS[g].nom);p+=130+J.grabs[g]*230;}const h=J.mur?J.hMax:0;p+=48*Math.max(0,h)**1.5;return{t,h,p:Math.round(p/10)*10};}
const metres=h=>h.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' m';
function recevoir(choc){const eS=J.spin-Math.round(J.spin/PI)*PI,eF=J.flip-Math.round(J.flip/TAU)*TAU,{t,p,h}=nomPipe();if(Math.abs(eF)>1.15||Math.abs(eS)>1.15){pipe.suite=0;chuter(Math.abs(eF)>1.15?'Réception sur la tête':'Réception de travers');J.vl=Math.max(5,J.vl*.6);J.va*=.5;return;}
  J.base=Math.round(J.spin/PI)*PI;J.flip=0;J.compress=Math.min(1,.4+choc);son('reception',Math.min(1,.3+choc));secoue(.12+choc*.4);gerbe(NIV<1?12:30,J.x,J.y,-J.d,2.6,J.vx*.3,-J.vd*.4);
  if(!t.length||J.air<.35)return;const nom=t.join(' '),fois=pipe.faits[nom]=(pipe.faits[nom]||0)+1,net=Math.abs(eS)<.24&&Math.abs(eF)<.3;pipe.suite=Math.min(10,pipe.suite+1);const tot=Math.round(p*(1+.1*(pipe.suite-1))*(net?1.1:1)/(1+(fois-1)*.55)/10)*10;
  J.score+=tot;J.nFig++;if(J.mur){pipe.sauts++;pipe.haut=Math.max(pipe.haut,h);}J.adr=Math.min(1,J.adr+p/3000);if(tot>J.meilleure){J.meilleure=tot;J.meilleureN=nom;}figure(nom,`+${nb(tot)}`,true);son('figure',Math.min(5,1+(tot/700|0)));if(J.mur)petit(`${metres(h)} au-dessus du bord`);if(net&&tot>250)petit('Réception parfaite');if(fois>1&&tot>80)petit('Déjà vu : varie tes figures');}

// ---------- course ----------
let RV=null;// les concurrents, fabriqués à la première course
function concurrents(){if(!RV)RV=RIVAUX.map((q,i)=>{const J=etatNeuf(),corps=creerRider(q.tenue,mo,RMOI);corps.givre=.2;return{...q,i,J,corps,C:{x:0,y:0,saut:false,turbo:false,grab:null,der:false},t:0,tVoie:0,envie:q.voie,ligne:0,figure:0,prise:['indy','nose','tail','methode','indy'][i]};});return RV;}
const nomPlace=n=>n===1?'1re':n+'e',duree=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')},${Math.floor(t*10%10)}`;
function grille(c){// six riders côte à côte, le joueur au milieu ; les plus rapides partent sur les bords
  const L=concurrents(),places=[-4.4,4.5,-2.6,2.7,-.85];course={carte:c,phase:'grille',t:-3.6,bip:4,riv:L,place:6,ordre:[],fin:0,temps:0};
  for(const r of L){const j=r.J;Object.assign(j,etatNeuf(),{d:c.depart-(r.i&1)*.25,v:0,adr:.3+r.audace*.2});j.x=W.axe(j.d)+places[r.i];j.y=W.hauteur(j.x,j.d);j.th=0;j.n.set(0,1,0);let g=(W.graine0()*31+r.i*977)>>>0;r.des=()=>{g=(Math.imul(g,1664525)+1013904223)>>>0;return g/4294967296;};Object.assign(r,{t:0,tVoie:1.5+r.des(),envie:r.voie*.5,ligne:places[r.i],figure:0,temps:0,retard:.04+r.des()*.28,forme:(r.des()-.5)*.35,parti:false});avec(r,()=>{for(let i=0;i<40;i++)placer(1/30);});}
  J.d=c.depart;J.x=W.axe(J.d)+.95;J.y=W.hauteur(J.x,J.d);J.th=0;J.adr=.3;classer();}
function classer(){const l=[{moi:true,nom:'Toi',J:MOI,temps:course.temps},...course.riv];l.sort((a,b)=>a.temps&&b.temps?a.temps-b.temps:a.temps?-1:b.temps?1:b.J.d-a.J.d);course.ordre=l;const p=l.findIndex(q=>q.moi)+1;if(p!==course.place&&course.phase==='course'&&course.t>2.5){if(course.t-(course.tDit||0)>1.1){course.tDit=course.t;petit(p<course.place?`${nomPlace(p)} place !`:`${nomPlace(p)} place`);if(p<course.place)sons.double();}}course.place=p;}
function pasRivaux(dt,seul){const c=course.carte,tous=[MOI,...course.riv.map(r=>r.J)];
  for(const r of course.riv){const j=r.J;if(!r.parti){r.retard-=dt;if(r.retard>0)continue;r.parti=true;j.v=5.5;}
    // la course reste serrée : ils forcent un peu quand le joueur est loin devant, et se relâchent quand il est loin derrière
    const e=MOI.d-j.d;j.aide=j.arret?0:seul?.3:r.force+r.forme+clamp(e*.024,-1.7,1.3)-(j.d<140?.35:0);
    avec(r,()=>{if(j.arret){r.t+=dt;C.x=clamp((W.capAxe(j.d)+clamp((W.axe(j.d+8)+r.ligne-j.x)*.08,-.5,.5)-j.th)*3,-1,1);C.y=-1;C.saut=C.turbo=false;}else decider(r,W,c,tous,dt);const n=dt>.02?2:1;for(let i=0;i<n;i++)pas(dt/n);if(!seul&&Math.abs(j.d-MOI.d)<170)placer(dt);});
    if(!r.temps&&j.d>=c.arrivee){r.temps=course.t;j.arret=true;r.ligne=(r.i-2)*2.6;}}}
// coude à coude : on se pousse de côté, sans jamais se traverser
function contacts(){const l=[MOI,...course.riv.map(r=>r.J)];for(let i=0;i<l.length;i++)for(let k=i+1;k<l.length;k++){const a=l[i],b=l[k];if(a.mode==='chute'||b.mode==='chute'||Math.abs(a.y-b.y)>1.3)continue;const dx=b.x-a.x,dd=b.d-a.d,e=Math.hypot(dx,dd*.75);if(e>1.0||e<1e-3)continue;const m=(1.0-e)*.5,s=Math.abs(dx)>.05?Math.sign(dx):k&1?1:-1;a.x-=s*m;b.x+=s*m;if(a.mode==='sol'&&b.mode==='sol'){const v=(a.v+b.v)/2,av2=a.d>b.d?a:b,ar=av2===a?b:a;ar.v=Math.min(ar.v,lerp(ar.v,v,.25));a.th-=s*.022;b.th+=s*.022;}
    if((a===MOI)&&course.t-(course.tChoc||0)>.8){course.tChoc=course.t;sons.reception(.25);secousse=Math.max(secousse,.22);gerbe(5,(a.x+b.x)/2,a.y+.3,-(a.d+b.d)/2,2,a.vx*.6,-a.vd*.6);}}}
function majCourse(ds){const c=course,m=c.carte;c.t+=ds;
  if(c.phase==='grille'){const n=Math.ceil(-c.t);if(n<c.bip&&n>0){c.bip=n;figure(String(n),'',true);sons.bip(false);}K.intro=smooth(-.4,-3.4,c.t);for(const r of c.riv)avec(r,()=>{C.saut=c.t>-2.2;C.x=C.y=0;placer(ds);});if(c.t>=0){c.phase='course';c.t=0;J.v=6;K.intro=0;figure('Partez !','',true);sons.bip(true);gerbe(26,J.x,J.y,-J.d,3);}classer();return;}
  pasRivaux(ds);contacts();if(!c.temps&&J.d>=m.arrivee){c.temps=c.t;J.arret=true;c.phase='arrivee';c.tFin=c.t;classer();figure(c.place===1?'Victoire !':`${nomPlace(c.place)} place`,duree(c.temps),true);sons.arrivee(c.place);for(const s of[-1,1]){const d=m.arrivee+2,x=W.axe(d)+s*(m.large-1);gerbe(NIV<1?22:55,x,W.hauteur(x,d)+.4,-d,8);}}
  classer();if(c.phase==='arrivee'&&c.t-c.tFin>3.4){finCourse();}}
function finCourse(){const c=course;if(c.fini)return;c.fini=true;// ceux qui glissent encore finissent leur course en accéléré
  for(let i=0;i<2400&&c.riv.some(r=>!r.temps);i++){c.t+=1/30;pasRivaux(1/30,true);}for(const r of c.riv)if(!r.temps)r.temps=c.t+(c.carte.arrivee-r.J.d)/15;classer();const cle='temps_'+c.carte.cle,av0=lire(cle,null),neuf=av0===null||c.temps<av0;if(neuf)ecrire(cle,Math.round(c.temps*100)/100);const vic='place_'+c.carte.cle;ecrire(vic,Math.min(lire(vic,9),c.place));
  resultat(c.place===1?'Victoire !':`${nomPlace(c.place)} place`,neuf?(av0===null?'Premier temps enregistré sur cette piste.':`Nouveau record ! ${duree(av0)} avant.`):`Ton record sur cette piste : ${duree(av0)}`,c.ordre.map((q,i)=>[`${i+1}. ${q.nom}`,duree(q.temps),q.moi]),'Refaire la course');}
// ---------- épreuve du half-pipe ----------
const MEDAILLES=[[18000,'Médaille d\u2019or'],[10000,'Médaille d\u2019argent'],[4000,'Médaille de bronze']];
function entrerPipe(c){pipe={carte:c,phase:'depart',t:-2.6,bip:3,faits:{},suite:0,haut:0,sauts:0};J.pipe=true;J.d=c.depart;J.a=0;J.va=0;J.vl=0;J.cp=1;J.adr=.35;surPipe();}
function majPipe(ds){const p=pipe;p.t+=ds;if(p.phase==='depart'){const n=Math.ceil(-p.t);if(n<p.bip&&n>0){p.bip=n;sons.bip(false);}K.intro=smooth(-.2,-2.5,p.t);if(p.t>=0){p.phase='run';K.intro=0;J.vl=8;J.va=4;sons.bip(true);figure('À toi !','',true);}return;}
  if(p.phase==='run'&&J.d>=p.carte.arrivee&&J.mode==='sol'){p.phase='fin';p.tFin=p.t;J.arret=true;sons.arrivee(J.score>=MEDAILLES[1][0]?1:3);}if(p.phase==='fin'&&p.t-p.tFin>2.6&&!p.fini){p.fini=true;finPipe();}}
function finPipe(){const p=pipe,av0=lire('pipe',0),neuf=J.score>av0;if(neuf)ecrire('pipe',J.score);const m=MEDAILLES.find(q=>J.score>=q[0]),suivant=[...MEDAILLES].reverse().find(q=>J.score<q[0]);
  resultat(m?m[1]:'Fin de la rampe',(neuf&&J.score>0?'Nouveau record ! ':av0?`Ton record : ${nb(av0)} points. `:'')+(suivant?`${suivant[1]} à ${nb(suivant[0])} points.`:''),[['Score',nb(J.score)],['Sauts réussis',nb(p.sauts)],['Plus haut saut',metres(p.haut)],['Chutes',nb(J.stats.chutes)],['Meilleure figure',J.meilleureN||'Aucune'],['Sa valeur',nb(J.meilleure)]],'Refaire la rampe');}

// ---------- loup ----------
function apparaitre(mode){const m=mode||['croise','suit','hurle','suit'][Math.random()*4|0],s=Math.random()<.5?-1:1;Object.assign(L,{on:true,mode:m,s,t:0,vu:false,saute:false,p:0});
  if(m==='croise'){L.d=J.d+Math.max(75,J.v*3);L.x=W.axe(L.d)+s*30;L.v=9;}else if(m==='suit'){L.d=J.d+34;L.x=W.axe(L.d)+s*27;L.v=Math.max(12,J.v*.8);}else{L.d=J.d+115;L.x=W.axe(L.d)+s*13;L.v=0;}
  L.th=W.capAxe(L.d);L.y=W.hauteur(L.x,L.d);loup.g.visible=true;setTimeout(()=>L.on&&sons.loup(),m==='hurle'?700:100);info(m==='hurle'?'Un loup hurle sur la piste':m==='suit'?'Un loup court à tes côtés':'Un loup traverse !',2.6);J.stats.vus++;}
function majLoup(dt){if(!L.on){if(etat==='jeu'&&!W.carte&&J.d>prochLoup){prochLoup=J.d+550+Math.random()*700;apparaitre();}return;}L.t+=dt;const al=W.capAxe(L.d),dist=Math.hypot(L.x-J.x,L.d-J.d);let cap=al,v=L.v;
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
const POS={ride:{acc:.36,tw:.45,l0:V(-.14,.27,.42),l1:V(-.26,.42,.12)},tuck:{acc:.82,tw:.75,l0:V(-.05,-.04,.43),l1:V(-.13,-.03,.38)},charge:{acc:.98,tw:.3,l0:V(-.22,.26,.30),l1:V(-.24,.42,-.02)},rail:{acc:.55,tw:.25,l0:V(-.06,.47,.23),l1:V(.06,.50,.08)},repos:{acc:.16,tw:.55,l0:V(-.44,.20,.14),l1:V(-.45,.22,.10)},chute:{acc:.75,tw:0,l0:V(.12,.42,.16),l1:V(.05,.44,.08)}};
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
  if(J.pipe)nor.copy(J.pn);J.n.lerp(nor,1-Math.exp(-dt*(J.pipe?J.mode==='air'?9:24:J.mode==='air'?4:16))).normalize();if(J.pipe)mZ.copy(J.pf).negate();else mZ.set(-sx,0,-cz);mZ.addScaledVector(J.n,-mZ.dot(J.n)).normalize();mX.crossVectors(J.n,mZ);qb.setFromRotationMatrix(mm.makeBasis(mX,J.n,mZ));
  J.pen=amorti(J.pen,J.mode==='sol'?J.virage*(clamp(J.v/26,.15,1)*.66+J.carve*.42):J.mode==='air'?-J.vs*.035:0,9,dt);
  const p=rider.p,hc=lerp(.86,.55,p.acc);J.q.copy(qb).multiply(q1.setFromAxisAngle(AZ,-J.pen)).multiply(q1.setFromAxisAngle(AX,J.flip)).multiply(q1.setFromAxisAngle(AY,J.spin)).multiply(rider.qT);
  const g=rider.g;g.quaternion.copy(J.q);const piv=J.mode==='air'||J.mode==='chute'?1:0;J.piv=amorti(J.piv||0,piv,10,dt);mY.set(0,hc,0).applyQuaternion(J.q);g.position.set(J.x,J.y,-J.d).addScaledVector(J.n,hc*J.piv+.02+(1-J.piv)*Math.abs(Math.sin(J.pen))*.105).addScaledVector(mY,-J.piv);// en l'air, ce sont les genoux qui remontent la planche vers le corps
  if(J.mode==='air')J.leve=amorti(J.leve||0,1,8,dt);else J.leve=amorti(J.leve||0,0,14,dt);const le=(.86-lerp(.9,.47,p.acc))*.85*J.leve;if(J.pipe)g.position.addScaledVector(J.n,le);else g.position.y+=le;
  if(J.mode==='chute')g.position.addScaledVector(J.pipe?J.n:AY,.25);
  let c;if(J.mode==='chute')c=POS.chute;else if(J.mode==='air')c=poseAir();else if(J.mode==='rail')c=C.saut?POS.charge:POS.rail;else c=C.saut?POS.charge:J.arret&&J.v<3?POS.repos:fonce()||J.turbo?POS.tuck:POS.ride;
  const k=J.mode==='sol'?Math.abs(J.virage):0;cib.acc=clamp(c.acc+k*.22+J.compress*.55,0,1.02);cib.tw=c.tw+(J.mode==='sol'&&C.saut?C.x*.55:0);for(const n of['rx','ry','rz','p0','p1','tete','bas'])cib[n]=c[n]||0;cib.cambre=c.cambre||0;cib.av=(c.av||0)+(J.mode==='rail'?(C.y>.3?-1.2:C.y<-.3?1.2:0):0);cib.pen=J.virage*Math.cos(J.spin)*(J.mode==='sol'?1.6:0);cib.regard=J.mode==='sol'||J.mode==='rail'?(Math.cos(J.spin)>=-.05?1:-1):1;const sw=cib.regard<0;cib.l0.copy(sw?c.l1:c.l0);cib.l1.copy(sw?c.l0:c.l1);if(sw)cib.tw-=2*c.tw;for(const n of CONTACT)cib[n]=c[n];
  if(J.carve>.02&&J.mode==='sol')poseVirage();
  const t=ciel.U.t.value,o=.03+J.v*.0008;for(const[l,a]of[[cib.l0,t*3.1],[cib.l1,t*2.7+1]]){l.x+=Math.sin(a)*o*.7+k*.09*(1-J.carve);l.y+=Math.cos(a*.6)*o*.4+k*.05*(1-J.carve);}if(J.mode==='chute'){cib.l0.x+=Math.sin(t*13)*.30;cib.l1.x+=Math.cos(t*11)*.30;}
  rider.viser(cib,J.mode==='air'?(J.air<.2?15:J.grab?11:8.5):9,dt);rider.pesanteur.lerp(J.mode==='sol'?vP.set(0,-1,0).applyQuaternion(qS.copy(g.quaternion).invert()):vP.set(0,-1,0),1-Math.exp(-10*dt));rider.poser();rider.temps=t;rider.vite=J.v;rider.sangles(Math.min(dt,.05));
  // neige soulevée
  souleve(dt);
  if(J.turbo&&Math.random()<(J===MOI?.7:.25))grain(J.x+(Math.random()-.5)*.6,J.y+.2,-J.d+.8,J.vx*.4,1.5+Math.random()*2,-J.vd*.4,.5,.8,.5,2,3);}

// neige arrachée par la carre : la poudre s'ouvre en éventail du côté extérieur, les mottes filent plus loin, et la main trace son petit sillage
function souleve(dt){if(J.mode!=='sol'){J.pg=J.pm=0;J.givre=Math.max(.12,J.givre-dt*.05);rider.givre=J.givre;return;}
  const c=J.carve,vir=Math.abs(J.virage)*clamp(J.v/20,0,1.3),fr=C.y<-.3&&J.v>4?1.1:0,f=vir*(.55+.75*c)+fr,cote=Math.sign(J.virage)||1,cr=Math.cos(J.th),sr=Math.sin(J.th),nb=(etat==='menu'||NIV>1?1:NIV?.75:.5)*(J===MOI?1:.22);
  J.givre=clamp(J.givre+dt*(f*.30-.035),.14,.95);rider.givre=J.givre;
  J.pg=(J.pg||0)+dt*(J.v*1.0+f*150)*nb;J.pm=(J.pm||0)+dt*f*(520+380*c)*nb;const ex=-cote*cr,ez=-cote*sr;
  while(J.pg>1){J.pg--;const r=Math.random(),l=lerp(.45,.0,c)-r*lerp(1.25,.95,c),e=f*(.35+.9*Math.random()),x=J.x+sr*l+ex*.10,z=-(J.d+cr*l)+ez*.10,suit=.30+.32*Math.random();if(f<.12){grain(x,J.y+.04,z,J.vx*.4,.5,-J.vd*.4,.07+Math.random()*.1,.35+Math.random()*.3,.32,7,2.2);continue;}
    const fin=Math.random()<.74;grain(x,J.y+.05,z,J.vx*suit+ex*(.6+e*3.6),.5+e*(2.9+1.5*c)*(.35+Math.random()),-J.vd*suit+ez*(.6+e*3.6),fin?(.24+Math.random()*(.22+f*.42))*Math.min(1,.45+f*.8):.12+Math.random()*(.15+f*.35),fin?.40+Math.random()*(.30+f*.30):.45+Math.random()*(.3+f*.35),(fin?etat==='menu'?.44:.54:.18+f*.08)*Math.min(1,.35+f),fin?6.5:4.5,fin?1.5:2.4,0,fin?1:0);}
  while(J.pm>1){J.pm--;const l=lerp(.50,.12,c)-Math.random()*lerp(1.3,1.05,c),e=f*(.2+Math.random()),suit=.42+.45*Math.random(),h=Math.random();motte(J.x+sr*l+ex*.12,J.y+.04,-(J.d+cr*l)+ez*.12,J.vx*suit+ex*(.4+e*5.2)+(Math.random()-.5)*1.4,.5+e*(4.3+1.3*c)*(.25+Math.random()*.9),-J.vd*suit+ez*(.4+e*5.2)+(Math.random()-.5)*1.4,.0022+.0085*h*h+.024*h**11,.35+Math.random()*(.45+f*.35));}
  if(J.main&&c>.6&&J===MOI){const m=J.main;for(let n=dt*240*nb;n>Math.random();n--)motte(m.x+(Math.random()-.5)*.10,m.y,m.z+(Math.random()-.5)*.10,J.vx*(.35+Math.random()*.4)+(Math.random()-.5)*1.6,.6+Math.random()*2.6,-J.vd*(.35+Math.random()*.4)+(Math.random()-.5)*1.6,.003+.014*Math.random()**4,.25+Math.random()*.4);if(Math.random()<dt*34*nb)grain(m.x,m.y,m.z,J.vx*.45,1+Math.random(),-J.vd*.45,.16+Math.random()*.16,.35+Math.random()*.2,.7,6,1.6,0,1);}else if(c<.3)J.main=null;}

// ---------- caméra ----------
const K={tr:0,th:0,p:V(),l:V(),init:false,fov:66,dist:6};
function camera(dt){if(J.pipe)return cameraPipe(dt);const cible=J.mode==='rail'?J.rail.al:J.th;K.th+=(cible-K.th)*(1-Math.exp(-dt*(J.mode==='air'?2:3.6)));J.regardDer=amorti(J.regardDer,C.der||J.fini||J.arret?1:0,J.arret?1.5:9,dt);
  const air=J.mode==='air'?1:0;K.gros=amorti(K.gros||0,air&&J.tl0>1.1&&J.tl>.4?1:0,2.8,dt);K.dist=amorti(K.dist,(MOBILE?3.75:3.3)+J.v*.031+air*.75-J.carve*.35,3,dt);const ht=1.62+air*.72-K.gros*.4-(K.bas=amorti(K.bas||0,J.carve,3,dt))*.42,a=K.th+(K.cote=amorti(K.cote||0,J.mode==='sol'&&J.carve>.3?-Math.sign(J.pen)*.20:J.mode==='rail'?-.4:J.mode==='air'&&J.tl0>1.1&&J.tl>.45?-.62:0,2.6,dt))+J.regardDer*PI+(K.intro||0)*2.5,sx=Math.sin(a),cd=Math.cos(a);
  const dc=K.dist-K.gros*1.25+(K.intro||0)*2.4,x=J.x-sx*dc,d=J.d-cd*dc;const pente=W.pente(null,J.x,J.d,Math.sin(K.th),Math.cos(K.th),6);let y=J.y+ht-pente*K.dist*(J.regardDer>.5?-.5:.72);const s=W.sol(x,d,y+3).y;y=Math.max(y,s+1);
  // un toit ou un tremplin ne doit jamais cacher le personnage : la caméra passe au-dessus
  let leve=0;for(let i=0;i<7;i++){const f=i*.13,o=W.sol(lerp(x,J.x,f),lerp(d,J.d,f),1e9);if(o.o)leve=Math.max(leve,(o.y+.45-(J.y+1.1)*f)/(1-f)-y);}K.leve=amorti(K.leve||0,Math.min(leve,8),leve>(K.leve||0)?16:3.5,dt);y+=K.leve;
  if(J.regardDer>.5)y=Math.max(y,J.y+1.2);
  const p=V(x,y,-d);if(!K.init){K.p.copy(p);K.init=true;}K.p.x=p.x;K.p.z=p.z;K.p.y=amorti(K.p.y,p.y,air?7:11,dt);if(Math.abs(K.p.y-p.y)>5)K.p.y=p.y+Math.sign(K.p.y-p.y)*5;K.p.y=Math.max(K.p.y,s+.7);
  secousse=Math.max(0,secousse-dt*1.6);const se=secousse*.28+Math.max(0,J.v-24)*.0011+(av.on?smooth(70,8,J.d-av.d)*.09:0),t=ciel.U.t.value*31;cam.position.copy(K.p).add(V(Math.sin(t)*se,Math.sin(t*1.31+1)*se,Math.sin(t*.83+2)*se));
  const va=J.regardDer>.5?-3:lerp(7,1.1,K.gros)*(1-Math.min(1,(K.intro||0)*1.6)),l=V(J.x+Math.sin(K.th)*va,J.y+1.0+(J.regardDer>.5?.4:va*pente*.55),-(J.d+Math.cos(K.th)*va));if(!K.lInit){K.l.copy(l);K.lInit=true;}K.l.x=l.x;K.l.z=l.z;K.l.y=amorti(K.l.y,l.y,air?9:13,dt);if(Math.abs(K.l.y-l.y)>4)K.l.y=l.y+Math.sign(K.l.y-l.y)*4;
  cam.up.set(Math.sin(-J.pen*(.12+.07*J.carve))*-Math.cos(K.th),1,0);cam.lookAt(K.l);K.fov=amorti(K.fov,(innerWidth<innerHeight?76:59)+clamp(J.v-8,0,34)*.5+(J.turbo?7:0),3,dt);cam.fov=K.fov;cam.updateProjectionMatrix();}
// half-pipe : la caméra descend au milieu de la rampe et suit le rider des yeux d'un mur à l'autre
function cameraPipe(dt){const f=W.carte.fond(J.d),h=J.y-f,air=J.mode==='air'&&J.mur?1:0;K.gros=amorti(K.gros||0,air,2.4,dt);K.px=amorti(K.px||0,J.x*(.36+.10*K.gros),4.5,dt);K.ph=amorti(K.ph??h,h,4.5,dt);K.dist=amorti(K.dist,(innerWidth<innerHeight?10.5:8.3)+Math.max(0,K.ph-6)*.42-(J.arret?1.5:0),2.5,dt);const i=K.intro||0,av=J.arret?1:0;K.dev=amorti(K.dev||0,av,1.3,dt);const a=i*2.4+K.dev*2.6,r=K.dist+i*2,x=K.px+Math.sin(a)*r*.75,d=J.d-Math.cos(a)*r,y=Math.max(W.hauteur(x,d)+.8,W.carte.fond(d)+1.75+K.ph*.42+Math.max(0,K.ph-5)*.50+K.gros*.6);
  if(!K.init){K.p.set(x,y,-d);K.init=true;}K.p.set(x,amorti(K.p.y,y,9,dt),-d);secousse=Math.max(0,secousse-dt*1.6);const se=secousse*.25,t=ciel.U.t.value*31;cam.position.copy(K.p).add(V(Math.sin(t)*se,Math.sin(t*1.31+1)*se,Math.sin(t*.83+2)*se));const l=V(lerp(J.x,K.px,.10),J.y+.55-K.gros*.9,-(J.d+1.1*(1-K.dev)));if(!K.lInit){K.l.copy(l);K.lInit=true;}K.l.lerp(l,1-Math.exp(-16*dt));K.l.z=l.z;K.th=0;cam.up.set(-K.px*.012,1,0);cam.lookAt(K.l);K.fov=amorti(K.fov,innerWidth<innerHeight?74:60,3,dt);cam.fov=K.fov;cam.updateProjectionMatrix();}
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
function depart(){course=pipe=null;Object.assign(J,{pipe:null,arret:false,mur:0,elan:0,aide:0,portes:0,porte:null});K.intro=0;K.dev=0;K.px=0;$('ligne').classList.remove('on');J.stats={chutes:0,virages:0,toits:0,loups:0,rails:0,vus:0};Object.assign(J,{mode:'sol',conseil:false,d:6,v:0,vy:0,vx:0,vd:0,virage:0,spin:0,base:0,flip:0,vs:0,vf:0,tour:0,salto:0,charge:0,o:null,grab:null,grabs:{},adr:.35,score:0,mult:1,tMult:0,chaine:[],meilleure:0,meilleureN:'',nFig:0,compress:0,carve:0,tCarve:0,cote:0,lies:0,tLies:0,tHors:0,givre:.25,main:null,vmax:0,inv:0,fini:false,railT:0,turbo:false,air:0});J.x=W.axe(6);J.th=W.capAxe(6);K.th=J.th;J.y=W.hauteur(J.x,J.d);tr.length=0;for(const p of part)p.v=0;for(const p of mot)p.v=0;L.on=false;loup.g.visible=false;prochLoup=420+Math.random()*250;prochTemps=1400;marque=1000;Object.assign(av,{on:false,d:-60,v:0});ralenti=1;mo.saut=true;secousse=0;hS=0;}
function montagne(c=null){W.nouvelleMontagne((Math.random()*1e6)|0,c);depart();W.majMonde(J.d,true);if(reg.temps==='variable')iTemps=0;ciel.choisir(reg.temps==='variable'?c?.ciel||ORDRE[0]:reg.temps,true);if(c?.course)grille(c);if(c?.pipe)entrerPipe(c);if(c)for(let i=0;i<30;i++)placer(1/30);}
const ecran=(...n)=>{for(const e of['menu','hud','pause','fin','tactile']){$(e).classList.toggle('on',n.includes(e));$(e).classList.toggle('actif',n.includes(e)&&e!=='hud');}};
function lancer(){sons.init();document.activeElement?.blur();const carte=CARTES[reg.mode]||null,deAccueil=etat==='menu'&&!carte;if(!deAccueil)montagne(carte);etat='jeu';if(deAccueil){J.v=14;K.tr=1;ralenti=.05;J.adr=.35;}else{J.v=carte?0:6;K.tr=0;}K.init=K.lInit=false;K.leve=0;ecran('hud','tactile');sons.pause(false);const saut=MOBILE?'Saut':'Espace';info(carte?.pipe?`Maintiens « ${saut} » en montant, relâche juste sous le bord, puis enchaîne vrilles, saltos et grabs`:carte?'Passe entre les portes et réussis des figures : elles donnent du turbo':`Maintiens « ${saut} », puis relâche au bord du tremplin`,carte?5.5:4);cadre();
  if(MOBILE&&!window.ReactNativeWebView&&!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}
function pause(p){if(p&&etat==='jeu'){etat='pause';ecran('hud','pause');sons.pause(true);$('reprendre').focus();}else if(!p&&etat==='pause'){etat='jeu';ecran('hud','tactile');sons.pause(false);document.activeElement?.blur();}}
const nb=n=>Math.round(n).toLocaleString('fr-FR');
// panneau de fin : titre, phrase, lignes [nom, valeur, moi]
function resultat(titre,texte,lignes,refaire){etat='fin';sons.pause(false);sons.silence();$('finT').textContent=titre;$('finP').textContent=texte;$('rejouer').textContent=refaire;$('bilan').classList.toggle('classement',!!lignes[0][2]||lignes.some(l=>l[2]));$('bilan').replaceChildren(...lignes.map(([a,b,moi])=>{const d=document.createElement('div'),t=document.createElement('dt'),v=document.createElement('dd');if(moi)d.className='moi';if(String(b).length>12)v.className='long';t.textContent=a;v.textContent=b;d.append(t,v);return d;}));ecran('fin');$('rejouer').focus();}
// ce que l'affichage montre selon l'épreuve
function cadre(){const c=!!course,p=!!pipe;$('hud').classList.toggle('rampe',p);$('hud').classList.toggle('carte',c||p);$('ligne').classList.toggle('on',c);$('hD').querySelector('small').textContent=c?'temps':p?'mètres restants':'mètres';if(c)$('ligne').replaceChildren(...[...course.riv,{moi:true,puce:'#fff'}].map(r=>{const i=document.createElement('i');i.style.background=r.puce;if(r.moi)i.className='moi';r.point=i;if(r.moi)course.point=i;return i;}));}
function terminer(titre,texte){if(course){finAbandon();return;}if(pipe){finPipe();return;}etat='fin';$('rejouer').textContent='Repartir du sommet';$('bilan').classList.remove('classement');sons.pause(false);sons.silence();const cle='rec_'+reg.mode,r=lire(cle,{score:0,dist:0}),neuf=J.score>r.score;ecrire(cle,{score:Math.max(r.score,J.score),dist:Math.max(r.dist,J.d)});$('finT').textContent=titre;$('finP').textContent=neuf&&J.score>0?'Nouveau record !':texte;
  $('bilan').replaceChildren(...[['Score',nb(J.score)],['Distance',nb(J.d)+' m'],['Vitesse maximale',nb(J.vmax*3.6)+' km/h'],['Figures réussies',nb(J.nFig)],['Toits franchis',nb(J.stats.toits)],['Glissé sur les barres',nb(J.stats.rails)+' m']].map(([a,b])=>{const d=document.createElement('div'),t=document.createElement('dt'),v=document.createElement('dd');t.textContent=a;v.textContent=b;d.append(t,v);return d;}));ecran('fin');$('rejouer').focus();}
function menu(){sons.silence();for(let i=0;i<4;i++){montagne();if(poserAccueil()>=(i<3?6:4))break;}etat='menu';ecran('menu');afficherRecord();}
function finAbandon(){resultat('Course arrêtée',`Tu étais ${nomPlace(course.place)}, à ${nb(Math.max(0,course.carte.arrivee-J.d))} m de l\u2019arrivée.`,[['Vitesse maximale',nb(J.vmax*3.6)+' km/h'],['Portes passées',nb(J.portes||0)]],'Refaire la course');}
function emporte(){J.fini=true;J.mode='chute';J.tChute=9;J.vf=-6;sons.chute();secousse=1.2;gerbe(120,J.x,J.y,-J.d,9);setTimeout(()=>{if(J.fini&&etat==='jeu')terminer('Emporté !',J.meilleureN?`Ta plus belle figure : ${J.meilleureN}`:'L\u2019avalanche t\u2019a rattrapé.');},2300);}

function groupe(id,liste,cle,past){$(id).replaceChildren(...liste.map(([v,n,c])=>{const b=document.createElement('button');b.type='button';if(past){b.className='past';b.style.background=c;b.setAttribute('aria-label',n);b.title=n;}else b.textContent=n;b.setAttribute('aria-pressed',reg[cle]===v);b.onclick=()=>{reg[cle]=v;ecrire('reglages',reg);for(const q of $(id).children)q.setAttribute('aria-pressed',q===b);if(!pret)return;if(cle==='tenue')rider.habiller(TENUES[v]);if(cle==='temps')ciel.choisir(v==='variable'?ORDRE[0]:v);afficherRecord();};return b;}));}
const TEXTES={avalanche:'Descente sans fin. Elle part derrière toi au bout de 230 m et ne s\u2019arrête plus.',libre:'Descente sans fin, sans danger derrière toi.',glacier:'1 800 m contre cinq riders : virages relevés, grands tremplins, blocs de glace.',foret:'1 700 m entre les sapins contre cinq riders : troncs à sauter, falaises, chalets.',pipe:'Une rampe en U de 430 m. Le plus de points possible, saut après saut.'};
function afficherRecord(){const m=reg.mode,r=lire('rec_'+m,null),t=lire('temps_'+m,null),p=lire('place_'+m,null),s=lire('pipe',0);$('record').textContent=TEXTES[m]+' '+(CARTES[m]?.course?t?`Ton record : ${duree(t)}, meilleure place : ${nomPlace(p)}.`:'':m==='pipe'?s?`Ton record : ${nb(s)} points.`:'':r&&r.score?`Record : ${nb(r.score)} points, ${nb(r.dist)} m.`:'');}
$('go').onclick=lancer;$('reprendre').onclick=()=>pause(false);$('recommencer').onclick=$('rejouer').onclick=lancer;$('versMenu').onclick=()=>terminer('Belle descente',J.meilleureN?`Ta plus belle figure : ${J.meilleureN}`:'À la prochaine !');$('finMenu').onclick=menu;

// ---------- boucle ----------
let acc=0,tFumee=0;
function simuler(dt){temps+=dt;commandes();
  if(etat!=='pause')mo.nPart=0;if(etat==='jeu'){
    let cible=1;if(J.mode==='air'&&!MOBILE){const c=W.troncons.get(Math.floor(J.d/W.L));if(c)for(const o of c.objets)if(o.type==='chalet'){W.locale(o,J.x,J.d);if(o.s>-5&&o.s<o.Lr+2&&Math.abs(o.w)<8)cible=.5;}if(J.tl0>2.3&&Math.abs(J.vy)<2.6)cible=Math.min(cible,.62);}ralenti=amorti(ralenti,cible,K.tr>0?2.6:7,dt);
    const ds=dt*ralenti;/* pas égaux qui tombent pile sur l'image : aucun à-coup */const nPas=Math.max(1,Math.ceil(ds*120-.02)),attend=course?.phase==='grille'||pipe?.phase==='depart';if(attend){C.x=C.y=0;C.turbo=false;C.grab=null;C.saut=(course||pipe).t>-2.2;}else if(J.arret&&course){C.x=clamp((W.capAxe(J.d)+clamp((W.axe(J.d+8)-J.x)*.08,-.5,.5)-J.th)*3,-1,1);C.y=-1;C.saut=C.turbo=false;C.grab=null;}if(!attend)for(let i=0;i<nPas;i++)if(!J.fini||J.mode==='chute')pas(ds/nPas);if(course)majCourse(ds);if(pipe)majPipe(ds);if(etat!=='jeu'){dernierPas(ds);return;}
    if(J.mode==='air'&&J.pipe){const{t,p}=nomPipe();if(t.length&&J.air>.35)figure(t.join(' '),J.mur?metres(Math.max(0,J.hMax)):nb(p));}else if(J.mode==='air'){J.tl=tempsVol();const{t,p}=nomAir();if(t.length)figure([...J.chaine.map(c=>c.n),t.join(' ')].join(' + '),nb(p));}else if(J.mode==='rail'){const k=Object.keys(J.railN).pop();if(k)figure([...J.chaine.map(c=>c.n),k].join(' + '),nb(J.railM)+' m');}
    if(reg.mode==='avalanche'&&!J.fini){if(!av.on&&J.d>230){av.on=true;av.d=J.d-150;av.v=20;info('Avalanche !',3);sons.alarme();secousse=.8;}
      if(av.on){av.v=clamp(22+J.d*.0017,22,31);av.d=Math.max(av.d+av.v*ds,J.d-165);if(J.d-av.d<2.5)emporte();}}
    else if(J.fini)av.d+=22*ds;
    if(reg.temps==='variable'&&!W.carte&&J.d>prochTemps){prochTemps+=1400;iTemps=(iTemps+1)%ORDRE.length;ciel.choisir(ORDRE[iTemps]);}
    if(!J.conseil&&!W.carte&&J.d>62){J.conseil=true;if(!J.stats.virages&&!lire('virage',0))info('Tourne à fond : il se couche, main dans la neige',4);}
    if(J.d>marque&&!W.carte){petit(`${marque/1000} km`);marque+=1000;}
    W.majMonde(J.d);placer(ds);majLoup(ds);sons.maj(J.v,J.mode,Math.min(1,Math.abs(J.virage)+(C.y<-.3?.8:0))+J.carve*.35,av.on?smooth(165,5,J.d-av.d):0,ralenti);camera(dt);envol(dt);mo.decP.set(J.x,J.y,-J.d);majAvalanche(ds);majPart(ds);majMottes(ds);majTrace();
    for(const c of W.troncons.values())for(const f of c.fumees)if(Math.abs(f.d-J.d)<220&&Math.random()<dt*5)grain(f.x,f.y,-f.d,1+Math.random()*.5,1.6+Math.random(),(Math.random()-.5)*.5,.55+Math.random()*.4,3.4,.34,-1.4,3.5,.55);
  }else if(etat==='fin'&&W.carte)dernierPas(dt);else if(etat==='menu'){W.majMonde(J.d);mo.nPart=0;accueil(dt);cameraMenu(dt);mo.decP.set(J.x,J.y,-J.d);}
  if(etat!=='pause')ciel.maj(etat==='menu'?dt*2:dt,cam);}
// derrière le panneau de fin, la scène continue de vivre
function dernierPas(dt){mo.nPart=0;C.x=0;C.y=-1;C.saut=C.turbo=false;C.grab=null;if(J.arret){if(J.pipe)pasPipe(dt);else pas(dt);}placer(dt);if(course)for(const r of course.riv)if(Math.abs(r.J.d-J.d)<120)avec(r,()=>{C.y=-1;C.x=0;C.saut=false;if(r.J.arret)pas(dt);placer(dt);});camera(dt);mo.decP.set(J.x,J.y,-J.d);majPart(dt);majMottes(dt);majTrace();}
function affichage(){if(course){const c=course;$('score').textContent=nomPlace(c.place);$('serie').textContent='sur 6';$('dist').textContent=duree(Math.max(0,c.temps||c.t));$('vit').textContent=nb(J.v*3.6);$('jB').style.transform=`scaleX(${J.adr})`;$('gA').style.display='none';$('retro').classList.remove('on');const p=d=>clamp((d-c.carte.depart)/(c.carte.arrivee-c.carte.depart),0,1)*100;for(const r of c.riv)r.point.style.left=p(r.J.d)+'%';c.point.style.left=p(J.d)+'%';return false;}hS=lerp(hS,J.score,.2);if(Math.abs(hS-J.score)<2)hS=J.score;$('score').textContent=nb(hS);$('serie').textContent=J.mult>1?`points, série ×${J.mult}`:'points';$('dist').textContent=nb(pipe?Math.max(0,pipe.carte.arrivee-J.d):Math.max(0,J.d-6));if(pipe)$('serie').textContent=pipe.suite>1?`points, série de ${pipe.suite}`:'points';$('vit').textContent=nb(J.v*3.6);$('jB').style.transform=`scaleX(${J.adr})`;
  const e=J.d-av.d;$('gA').style.display=reg.mode==='avalanche'?'':'none';$('jA').style.transform=`scaleX(${av.on?clamp(1-e/165,.02,1):0})`;$('gA').classList.toggle('danger',av.on&&e<50);$('gAt').textContent=av.on?`Avalanche à ${nb(Math.max(0,e))} m`:'Avalanche';const r=av.on&&e<115&&!J.fini&&J.regardDer<.3;$('retro').classList.toggle('on',r);return r;}
// boîte de lumière qui contient les concurrents proches, pour leurs ombres
function groupe3(l){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(const a of l){x0=Math.min(x0,a.centre.x);x1=Math.max(x1,a.centre.x);y0=Math.min(y0,a.centre.y);y1=Math.max(y1,a.centre.y);z0=Math.min(z0,a.centre.z);z1=Math.max(z1,a.centre.z);}return{c:V((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),r:Math.max(3,Math.hypot(x1-x0,y1-y0,z1-z0)/2+1.6)};}
function dessiner(){const retro=etat==='jeu'?affichage():chauffe;const z=mo.origine(J.d);if(z!==null)mo.O.set(0,Math.round(J.y),z);
  let autres=null,ombres3=null;if(course&&etat!=='menu'){autres=course.riv.filter(r=>Math.abs(r.J.d-J.d)<165).map(r=>r.corps.rendu());ombres3=autres.filter(a=>a.centre.distanceTo(RMOI.g.position)<34);if(!ombres3.length)ombres3=null;}
  const sc={troncons:[...W.troncons.values()],nbT:W.nbT,rider:rider.rendu(),loup:loup.g.visible?loup.rendu():null,autres,ombres3,groupe:ombres3&&groupe3(ombres3),centre:V(J.x+Math.sin(K.th)*62,J.y-22,-(J.d+Math.cos(K.th)*62)),oeil:cam.position.z},e={flou:etat==='jeu'?smooth(19,44,J.v)*.062+(J.turbo?.035:0):0,rouge:av.on?smooth(35,3,J.d-av.d)*.75:0,net:etat==='menu'||K.tr>.02?[Math.hypot(cam.position.x-J.x,cam.position.y-J.y-.6,cam.position.z+J.d)+.12,1.15,1.25*(etat==='menu'?1:K.tr),.0085]:null,retro:null};mo.pose=etat==='menu'?1/1400:1/150;mo.recul=etat==='menu'?.62:0;mo.pres=etat==='menu'?[.25,1.2]:[1.7,4.7];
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
window.__jeu={avec,CARTES,concurrents,surPipe,get course(){return course;},get pipe(){return pipe;},AC,poserAccueil,auSoleil,menu,J,L,av,C,W,cam,K,ciel,mo,rider,loup,reg,lancer,montagne,apparaitre,simuler,dessiner,terminer,placer,etat:()=>etat};
