// Planches de contrôle : toujours les mêmes vues de la montagne, pour comparer deux versions du rendu.
//   const p=await import('/outils/planche.js'); await p.planche({temps:['soleil','nuit'],vues:['descente','rider']})
// La montagne est tirée avec un hasard fixe : même graine, même descente. La planche remplace la page (à photographier avec le banc).
const v=await import('./vue.js'),j=window.__jeu;
const graine=s=>{let a=s;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
const VUES={
  descente:()=>{j.K.init=j.K.lInit=false;j.dessiner();},
  rider:()=>{v.tour(.75,1.25,2.5,42,.8);},
  dos:()=>{v.tour(-2.4,1.0,3.0,42,.85);},
  chalet:()=>{v.voir('chalet',.7,3.2,17,3,58);},
  sapin:()=>{v.voir('sapin',.9,2.2,9,4,60);},
  foret:()=>{const J=j.J,c=j.cam;c.position.set(J.x+30,j.W.hauteur(J.x+30,J.d)+3,-J.d);c.up.set(0,1,0);c.lookAt(J.x-30,J.y+3,-J.d-60);c.fov=62;c.updateProjectionMatrix();j.dessiner();},
  soleil:()=>{const J=j.J,c=j.cam,s=j.mo.lum.sol;c.position.set(J.x,J.y+2.2,-J.d);c.up.set(0,1,0);c.lookAt(J.x+s.x*50,J.y+2+s.y*32,-J.d+s.z*50);c.fov=66;c.updateProjectionMatrix();j.dessiner();},
  loup:()=>{const J=j.J,l=j.loup;l.g.visible=true;l.g.position.set(J.x+3,j.W.hauteur(J.x+3,J.d+1),-J.d-1);l.galoper(.3,8);const c=j.cam;c.position.set(J.x+1.2,j.W.hauteur(J.x+1.2,J.d-1.6)+1.0,-J.d+1.6);c.up.set(0,1,0);c.lookAt(J.x+3,J.y+.6,-J.d-1);c.fov=48;c.updateProjectionMatrix();j.dessiner();return()=>{l.g.visible=false;};},
  avalanche:()=>{const J=j.J;j.av.on=true;j.av.d=J.d-26;for(let i=0;i<20;i++)j.simuler(1/60);const c=j.cam;c.position.set(J.x+3,J.y+2.2,-J.d-7);c.up.set(0,1,0);c.lookAt(J.x,J.y+3,-J.d+20);c.fov=62;c.updateProjectionMatrix();j.dessiner();return()=>{j.av.on=false;};}};
export async function planche({temps=['soleil','couchant','nuit','tempete'],vues=['descente','rider','chalet','sapin'],l=640,cote=4,s=7}={}){
  if(cote===1)l=innerWidth;const cv=j.mo.cv,h=Math.round(l*innerHeight/innerWidth),n=temps.length*vues.length,C=document.createElement('canvas');C.width=l*cote;C.height=h*Math.ceil(n/cote);const x=C.getContext('2d');let i=0;const T={};
  if(j.mo.reste)await j.mo.reste;graine(s);j.reg.mode='libre';j.reg.temps='soleil';j.montagne();v.aller(14);
  // une fois en descente, tout est figé : seules la lumière et la caméra changent
  for(const u of vues){for(const t of temps){j.reg.temps=t;j.ciel.choisir(t,true);if(j.mo.fixeP)j.mo.fixeP.x=1e9;else j.mo.refait=j.mo.saut=true;const fin=VUES[u]();
      for(let k=0;k<4;k++)j.dessiner();const p=temps.indexOf(t)*vues.length+vues.indexOf(u),q=vues.length===cote?p:i;x.drawImage(cv,(q%cote)*l,Math.floor(q/cote)*h,l,h);i++;fin?.();}}
  for(const e of[...document.body.children])e.style.display='none';document.body.style.cssText='margin:0;background:#000;overflow:hidden';C.style.cssText='position:static;width:100vw;height:auto;display:block';document.body.append(C);
  return{gl:j.mo.gl.getError(),image:[j.mo.im?.w||j.mo.e?.W,j.mo.im?.h||j.mo.e?.H],d:Math.round(j.J.d),stats:j.mo.stats};}
