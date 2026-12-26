// Les cinq concurrents : leur tenue, leur caractère, et la façon dont ils choisissent leur ligne.
// Ils obéissent aux mêmes lois que le joueur (mêmes glisse, sauts et chutes) : ici on décide seulement de leurs commandes.
import {clamp,lerp,amorti} from './outils.js';
const t=(veste,bande,pant,casque,verre,sac,planche)=>({veste,bande,pant,casque,botte:0x22252b,verre,sac,planche});
// force : poussée en plus ; audace : goût des figures et du turbo ; soin : marge gardée autour des obstacles ; voie : côté préféré de la piste
export const RIVAUX=[
  {nom:'Nils',puce:'#2f8cff',tenue:t(0x1464c8,0xe8eef4,0x1c222c,0xe9edf2,0x3aa8ff,0x1b2330,['#0f2f63','#2f8cff','#f2f6fa']),force:.50,audace:.35,soin:1,voie:-.35},
  {nom:'Aïko',puce:'#ff7fb4',tenue:t(0xe7e4e2,0xe05a94,0x2a2430,0xe05a94,0xd86bff,0x3a2c3a,['#f7f3f6','#ff7fb4','#5a2546']),force:.36,audace:.85,soin:1.05,voie:.3},
  {nom:'Mateo',puce:'#3ecf6b',tenue:t(0x1c7d42,0x0f3d24,0x2c2a26,0x20252a,0x5fe08a,0x14211a,['#0f2a1b','#3ecf6b','#e8f5ec']),force:.20,audace:.5,soin:.95,voie:.55},
  {nom:'Freya',puce:'#ffc53a',tenue:t(0xd99a12,0x3a3225,0x23262c,0x17191d,0xffb84a,0x2a241a,['#2a2110','#ffc53a','#ffffff']),force:.02,audace:.4,soin:1.1,voie:-.6},
  {nom:'Kofi',puce:'#a874ff',tenue:t(0x5a34a8,0xff8a3a,0x16181d,0xff8a3a,0xff9a4a,0x1c1826,['#24124a','#a874ff','#ff8a3a']),force:-.16,audace:.7,soin:.85,voie:.05}];
// commandes du concurrent r pour cet instant. tous : tous les riders en piste, W : la montagne, carte : la piste
export function decider(r,W,carte,tous,dt){const J=r.J,C=r.C,w=carte.large,v=J.v,u=J.x-W.axe(J.d);C.x=C.y=0;C.saut=C.turbo=false;C.grab=null;r.t+=dt;
  if(J.mode==='air'){// une figure quand le saut est assez long
    if(J.air<.12)r.figure=J.tl0>1.15&&r.des()<r.audace?(r.des()<.5?1:-1):0;if(r.figure&&J.tl>.62&&J.air>.1)C.x=r.figure;if(J.tl0>1&&J.air>.25&&J.tl>.45&&r.audace>.45)C.grab=r.prise;return C;}
  if(J.mode!=='sol')return C;
  // de temps en temps, il change de voie
  if(r.t>r.tVoie){r.tVoie=r.t+2+r.des()*3;r.envie=clamp(r.voie+(r.des()-.5)*1.1,-.8,.8);}
  // choix de la ligne : plusieurs couloirs sont notés, le moins cher gagne
  const obs=[];for(const k of[0,1]){const c=W.troncons.get(Math.floor(J.d/W.L)+k);if(!c)continue;for(const a of c.arbres){const e=a.d-J.d;if(e>-1&&e<46){const uo=a.x-W.axe(a.d);if(Math.abs(uo)<w+3)obs.push([uo,a.r+.75*r.soin,e,60]);}}
    for(const o of c.objets){const e=o.d0-J.d;if(o.type==='travers'&&e>-1&&e<40)obs.push([o.x0-W.axe(o.d0),o.La/2+.5,e,9,o]);else if(o.type==='chalet'&&e>-14&&e<62)obs.push([o.x0-W.axe(o.d0),7.8,Math.max(1,e),70]);else if(o.type==='porte'&&e>0&&e<34)obs.push([o.x0-W.axe(o.d0),o.La/2,e,-2.2]);}}
  for(const a of tous)if(a!==J){const e=a.d-J.d;if(e>.2&&e<9)obs.push([a.x-W.axe(a.d),1.25,e,7]);}
  let mieux=1e9,cu=u;for(let i=-6;i<=6;i++){const q=i/6*(w-1.6);let n=Math.abs(q-r.envie*w)*.32+Math.abs(q-u)*.42+Math.abs(q-r.ligne)*.25;for(const[uo,m,e,p]of obs){const g=Math.abs(q-uo);if(g<m)n+=p*(1-.35*g/m)*(p<0?1:1.25-e/60);}if(n<mieux){mieux=n;cu=q;}}
  r.ligne=amorti(r.ligne,cu,5,dt);const dd=7+v*.62,but=Math.atan2(W.axe(J.d+dd)+r.ligne-J.x,dd),ec=but-J.th;C.x=clamp(ec*3.4,-1,1);
  if(Math.abs(ec)<.22&&v>12&&r.audace>.3)C.y=1;if(Math.abs(ec)>.75&&v>17)C.y=-1;
  // un tronc devant : il s'accroupit puis saute
  for(const o of obs)if(o[4]&&Math.abs(o[0]-u)<o[1]+.4&&o[2]<v*.62){C.saut=o[2]>v*.13+.6;C.y=0;break;}
  C.turbo=J.adr>.25&&Math.abs(ec)<.3&&r.t%7<2.2*r.audace+.6&&!C.saut;return C;}
