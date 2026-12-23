// Pilote automatique de test (utilisé seulement depuis la console : import('./outils/essai.js'))
const j=window.__jeu,{J,W,L}=j;window.__essai=true;
export function pilote(o={}){const k=Math.floor((J.d+8)/W.L),cand=[];for(const n of[k,k+1]){const c=W.troncons.get(n);if(!c)continue;for(const q of c.objets)if(q.d0>J.d-2&&!(q.type==='chalet'&&!q.rampe))cand.push(q);}
  const cur=W.troncons.get(Math.floor(J.d/W.L));const sur=J.o;let cx=0;cand.sort((a,b)=>a.d0-b.d0);const c=o.cible?cand.find(q=>q.type===o.cible)||cand[0]:cand[0];const al=W.capAxe(J.d);
  let but=al;if(sur)but=sur.al;else if(c&&c.d0-J.d<90){const dep=c.type==='chalet'?15:0;const dd=Math.max(6,c.d0-dep-J.d);const lat=c.x0-c.sa*dep-J.x;but=Math.atan2(lat,dd);if(dd<18)but=(but+c.al)/2;}
  // évite les sapins
  if(!sur)for(const n of[k,k+1]){const t=W.troncons.get(n);if(t)for(const a of t.arbres){const dd=a.d-J.d;if(dd>0&&dd<28){const lat=a.x-(J.x+Math.tan(J.th)*dd);if(Math.abs(lat)<a.r+1.4)but-=Math.sign(lat||1)*.35;}}}
  cx=Math.max(-1,Math.min(1,(but-J.th)*4));const c0={x:cx,y:0};
  if(J.mode==='air'){c0.x=0;const t=J.tl;if((o.fig||o.grab)&&J.tl0>1.1){const r=J.air/J.tl0;if(o.fig==='spin'&&t>.55)c0.x=1;if(o.fig==='flip'&&r<.55&&t>.6)c0.y=-1;if(o.fig==='cork'&&t>.7){c0.x=1;c0.y=J.air<.7?-1:0;}if(t>.3&&r>.15)c0.grab=o.grab||'indy';}}
  return c0;}
export function avancer(s,o={},stop){const n=Math.round(s*60);for(let i=0;i<n;i++){window.__cmd=pilote(o);j.simuler(1/60);if(stop&&stop(J))break;}j.dessiner();const c=W.troncons.get(Math.floor(J.d/W.L));return{mode:J.mode,d:+J.d.toFixed(0),v:+(J.v*3.6).toFixed(0),score:J.score,type:J.d>0?W.plan(Math.floor(J.d/W.L)).type:'',st:{...J.stats},tl0:J.tl0&&+J.tl0.toFixed(2),nFig:J.nFig,best:J.meilleureN,et:j.etat()};}
window.__t={pilote,avancer};
