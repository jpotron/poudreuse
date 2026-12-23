// Mesure du temps de rendu (console) : (await import('./outils/mesure.js')).default()
export default async function(){await import('./essai.js');const j=window.__jeu,{renderer:R,scene:S,cam}=j;if(j.etat()!=='jeu')j.lancer();window.__essai=true;window.__t.avancer(9,{});
const gl=R.getContext(),px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px),mes=(f,n=8)=>{f();fin();const t=performance.now();for(let i=0;i<n;i++){f();fin();}return +((performance.now()-t)/n).toFixed(1);},d=()=>R.render(S,cam),r={};
r.complet=mes(()=>j.dessiner());r.direct=mes(d);R.render(S,cam);r.info={tri:R.info.render.triangles,appels:R.info.render.calls,ratio:R.getPixelRatio(),l:innerWidth,h:innerHeight};
const sans=(n,sel)=>{const l=[];S.traverse(o=>{if(o.visible&&sel(o)){l.push(o);o.visible=false;}});r['sans_'+n]=mes(d);l.forEach(o=>o.visible=true);};
sans('monts',o=>o.renderOrder===1&&o.material.uniforms);sans('sapins',o=>o.isInstancedMesh);sans('terrain',o=>o.geometry?.attributes?.aU);sans('flocons',o=>o.renderOrder===20);sans('rider',o=>o===j.rider.g);
R.shadowMap.autoUpdate=false;r.ombre_figee=mes(d);R.shadowMap.autoUpdate=true;const p=R.getPixelRatio();R.setPixelRatio(p*.75);r.ratio75=mes(d);R.setPixelRatio(p);return r;}
