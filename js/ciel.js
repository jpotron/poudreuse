// Ciel et lumière : quatre ambiances, chacune avec son panorama, et le passage en douceur de l'une à l'autre
import * as THREE from 'three';
import {V,lerp} from './outils.js';
const v=(...a)=>V(...a);
// mêmes lumières que outils/atelier/panorama.js : sol = soleil, ciel = lumière du ciel, hz et lu = couleur de la brume (loin et côté soleil)
export const AMBIANCES={
  soleil:{nom:'Grand soleil',dir:v(.62,.5,-.62).normalize(),sol:v(1.27,1.19,1.05),ciel:v(.25,.37,.60),hz:v(.40,.54,.76),lu:v(.26,.24,.18),brume:.00056,etoiles:0,aurore:0,neige:0,disque:1,rayons:.30,fen:.02,expo:.93,voile:0},
  couchant:{nom:'Soleil couchant',dir:v(-.5,.2,-.84).normalize(),sol:v(1.70,.80,.36),ciel:v(.25,.24,.42),hz:v(.44,.32,.42),lu:v(1.25,.62,.22),brume:.00085,etoiles:.12,aurore:0,neige:.10,disque:.8,rayons:.32,fen:1.3,expo:.74,voile:0},
  tempete:{nom:'Tempête de neige',dir:v(.4,.75,-.5).normalize(),sol:v(.10,.11,.12),ciel:v(.44,.50,.57),hz:v(.56,.615,.665),lu:v(.05,.05,.04),brume:.0068,etoiles:0,aurore:0,neige:1,disque:0,rayons:0,fen:1.8,expo:.98,voile:.9},
  nuit:{nom:'Nuit polaire',dir:v(.45,.6,-.66).normalize(),sol:v(.17,.23,.38),ciel:v(.030,.050,.105),hz:v(.028,.052,.100),lu:v(.030,.042,.065),brume:.0008,etoiles:1,aurore:1,neige:.12,disque:.25,rayons:0,fen:1.5,expo:1.75,voile:0}};
export const ORDRE=['soleil','couchant','nuit','tempete'];
export function creerCiel(moteur){const A=AMBIANCES.soleil,e={},l=moteur.lum;for(const k in A)if(k!=='nom')e[k]=A[k].clone?A[k].clone():A[k];let cible=A,nom='soleil',de='soleil',mel=1;const dep={};// lumière de départ du changement en cours
  const copie=()=>{for(const n in e)dep[n]=e[n].clone?e[n].clone():e[n];};copie();const t={value:0},vent=V(),camAv=V(),dec=V();
  return{etat:e,U:{t},get nom(){return nom;},
    choisir(k,net){if(k!==nom){if(mel<.5&&k===de){de=nom;mel=1-mel;}else{de=mel<.5?de:nom;mel=0;}copie();nom=k;cible=AMBIANCES[k];}if(net){mel=1;de=k;this.maj(0,null,true);}},
    maj(dt,cam,net){t.value+=dt;moteur.temps=t.value;
      // le ciel et la lumière changent ensemble, en une dizaine de secondes, dès que le panorama est chargé
      if(net&&moteur.panos[nom])mel=1;else if(moteur.panos[nom])mel=Math.min(1,mel+dt*.1);const m=mel*mel*(3-2*mel);if(m>=1&&moteur.panos[nom]){moteur.pA=moteur.pB=nom;moteur.pM=0;}else{moteur.pA=de;moteur.pB=moteur.panos[nom]?nom:de;moteur.pM=m;}
      for(const n in e){if(e[n].isVector3){e[n].lerpVectors(dep[n],cible[n],m);if(n==='dir')e[n].normalize();}else e[n]=lerp(dep[n],cible[n],m);}
      l.sol.copy(e.dir);l.solC.copy(e.sol);l.ciel.copy(e.ciel);l.hz.copy(e.hz);l.lu.copy(e.lu);l.brume=e.brume;l.expo=e.expo;l.nuit=e.aurore;l.neige=e.neige;l.disque=e.disque;l.rayons=e.rayons;l.fen=e.fen;l.voile=e.voile;
      // les flocons restent fixes dans le monde pendant que la caméra avance, plus le vent
      if(cam){dec.sub(cam.position).add(camAv);camAv.copy(cam.position);vent.set(2.5+e.neige*9*Math.sin(t.value*.3+1),-2.2-e.neige*4,1.5);dec.addScaledVector(vent,dt);dec.set(((dec.x%4600)+4600)%4600,((dec.y%4600)+4600)%4600,((dec.z%4600)+4600)%4600);moteur.decF.copy(dec);}}};}
