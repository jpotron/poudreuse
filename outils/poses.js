// Planche-contact des figures : (await import('./outils/poses.js')).default(liste) ; puis .fermer() pour revenir au jeu
await import('./vue.js');const j=window.__jeu,{J,mo}=j;
export default function(l,vue=.95){if(j.etat()!=='jeu')j.lancer();window.__essai=true;const n=Math.ceil(Math.sqrt(l.length*1.3)),m=Math.ceil(l.length/n),W=innerWidth,H=innerHeight,w=W/n,h=H/m;let t2=document.getElementById('poses');if(!t2){t2=document.createElement('canvas');t2.id='poses';t2.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99';document.body.append(t2);}t2.width=W;t2.height=H;const g=t2.getContext('2d'),r0=j.rider.g;
  j.montagne();const y0=j.W.hauteur(j.W.axe(6),6)+26,c=j.cam;l.forEach((o,i)=>{r0.position.y=y0;Object.assign(J,{mode:'air',x:j.W.axe(6),d:6,y:y0,vx:0,vd:20,vy:o.vy??0,air:0,tl0:3,tl:o.tl??1.5,th:0,grabs:{},spin:0,flip:0});const T=o.t??.9;
    for(let t=0;t<T;t+=1/60){J.air=t;J.vs=o.vs||0;J.vf=o.vf||0;if(o.tourne!==false){J.spin+=J.vs/60;J.flip+=J.vf/60;}J.grab=o.grab&&t>.1?o.grab:null;if(J.grab)J.grabs[J.grab]=t-.1;j.placer(1/60);}
    if(o.fige){J.spin=J.flip=0;j.placer(1e-6);}const a=o.vue??vue,y=J.y+1;c.position.set(J.x+Math.sin(a)*4.6,y+(o.haut??.5),-J.d-Math.cos(a)*4.6);c.up.set(0,1,0);c.lookAt(J.x,y,-J.d);c.fov=34;c.updateProjectionMatrix();mo.nPart=0;j.dessiner();
    const k=mo.cv.height/h,sw=w*k;g.drawImage(mo.cv,(mo.cv.width-sw)/2,0,sw,mo.cv.height,(i%n)*w,Math.floor(i/n)*h,w,h);});return l.length;}
export const fermer=()=>document.getElementById('poses')?.remove();
