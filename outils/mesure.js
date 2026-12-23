// Mesure du temps de rendu, partie par partie (console) : (await import('./outils/mesure.js')).default()
const v=await import('./vue.js');const j=window.__jeu,m=j.mo;
// temps de la carte graphique, hors attente de l'écran : plusieurs images d'affilée, puis on attend la fin
export default function(n=10){if(j.etat()!=='jeu'||j.J.d<100)v.aller(12,{},J=>J.d>300);const r={},M=(k,f)=>{r[k]=v.mesure(n,f);},gl=m.gl;M('chauffe');M('complet');
  const sans=(k,o,p,q)=>{const s=o[p];o[p]=q;M(k,()=>j.dessiner());o[p]=s;};sans('sans_ombres',m,'ombres',()=>{});sans('sans_scene',m,'scene',()=>{});
  const pr=m.communs,de=gl.drawElements,dei=gl.drawElementsInstanced,da=gl.drawArrays,dai=gl.drawArraysInstanced;let p=null;m.communs=function(x){p=x;return pr.call(m,x);};
  for(const[k,l]of[['sans_terrain',['terrain']],['sans_decor',['decor']],['sans_sapins',['sapin','photo']],['sans_ciel',['ciel']],['sans_rider',['corps']],['sans_bouffees',['part']]]){const c=new Set(l.map(x=>m.P[x])),f=q=>function(...a){if(!c.has(p))q.apply(gl,a);};gl.drawElements=f(de);gl.drawElementsInstanced=f(dei);gl.drawArrays=f(da);gl.drawArraysInstanced=f(dai);M(k);}
  for(const k of['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced'])delete gl[k];m.communs=pr;delete m.communs;
  const e=m.ech;m.ech=.6;m.cadre();M('image_60');m.ech=e;m.cadre();const t=performance.now();for(let i=0;i<8;i++)j.dessiner();r.processeur=+((performance.now()-t)/8).toFixed(1);r.stats=m.stats;r.image=[m.im.w,m.im.h];return r;}
