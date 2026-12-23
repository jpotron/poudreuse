// Loup fabriqué par le calcul : peau lisse autour des os, couleurs et longueur du pelage. usage : node loup.mjs  ->  assets/loup.bin
// fichier : u32 sommets, u32 indices, puis 28 octets par sommet (position f32x3, normale i8x4, couleur+poil u8x4, os u8x4, poids u8x4), indices u16
import * as THREE from '../../lib/three/build/three.module.js';import fs from 'fs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
function distance(p,x,y,z){
  if(p.c){const a=(x-p.c[0])/p.r[0],b=(y-p.c[1])/p.r[1],c=(z-p.c[2])/p.r[2],k0=Math.sqrt(a*a+b*b+c*c),k1=Math.sqrt((a/p.r[0])**2+(b/p.r[1])**2+(c/p.r[2])**2);return k1<1e-6?-Math.min(...p.r):k0*(k0-1)/k1;}
  const[ax,ay,az]=p.a,bx=p.b[0]-ax,by=p.b[1]-ay,bz=p.b[2]-az,t=clamp(((x-ax)*bx+(y-ay)*by+(z-az)*bz)/(bx*bx+by*by+bz*bz),0,1);
  return Math.hypot(x-ax-bx*t,y-ay-by*t,z-az-bz*t)-(p.ra+(p.rb-p.ra)*t);}
const fond=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
function peau(prims,min,max,pas,k){
  const n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/pas)+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz).fill(9);
  for(const p of prims){const lo=[],hi=[];for(let i=0;i<3;i++){const r=(p.c?p.r[i]:Math.max(p.ra,p.rb))+k+pas*2,a=p.c?p.c[i]:Math.min(p.a[i],p.b[i]),b=p.c?p.c[i]:Math.max(p.a[i],p.b[i]);lo[i]=clamp(Math.floor((a-r-min[i])/pas),0,n[i]-1);hi[i]=clamp(Math.ceil((b+r-min[i])/pas),0,n[i]-1);}
    const kk=p.k||k;for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){const q=x+nx*(y+ny*z);F[q]=fond(F[q],distance(p,min[0]+x*pas,min[1]+y*pas,min[2]+z*pas),kk);}}
  const id=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[],E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]],g=new Float32Array(8);
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let m=0;for(let c=0;c<8;c++){g[c]=F[(x+(c&1))+nx*((y+(c>>1&1))+ny*(z+(c>>2)))];if(g[c]<0)m|=1<<c;}
    if(!m||m===255)continue;let sx=0,sy=0,sz=0,e=0;for(const[a,b]of E){if((g[a]<0)===(g[b]<0))continue;const t=g[a]/(g[a]-g[b]);sx+=lerp(a&1,b&1,t);sy+=lerp(a>>1&1,b>>1&1,t);sz+=lerp(a>>2,b>>2,t);e++;}
    id[x+nx*(y+ny*z)]=pos.length/3;pos.push(min[0]+(x+sx/e)*pas,min[1]+(y+sy/e)*pas,min[2]+(z+sz/e)*pas);}
  const D=[1,nx,nx*ny];for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const q=x+nx*(y+ny*z),s=F[q]<0;for(let a=0;a<3;a++){if(s===(F[q+D[a]]<0))continue;const b=D[(a+1)%3],c=D[(a+2)%3],i0=id[q],i1=id[q-b],i2=id[q-b-c],i3=id[q-c];if(i0<0||i1<0||i2<0||i3<0)continue;s?idx.push(i0,i1,i2,i0,i2,i3):idx.push(i0,i2,i1,i0,i3,i2);}}
  const N=pos.length/3,nor=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4),dom=new Int16Array(N),ds=new Float32Array(prims.length);
  const champ=(x,y,z)=>{let f=9;for(const p of prims)f=fond(f,distance(p,x,y,z),p.k||k);return f;};
  for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],h=pas*.8,a=champ(x+h,y,z)-champ(x-h,y,z),b=champ(x,y+h,z)-champ(x,y-h,z),c=champ(x,y,z+h)-champ(x,y,z-h),l=1/(Math.hypot(a,b,c)||1);nor.set([a*l,b*l,c*l],i*3);
    let m=9;prims.forEach((p,j)=>{ds[j]=distance(p,x,y,z);if(ds[j]<m){m=ds[j];dom[i]=j;}});
    const W={};prims.forEach((p,j)=>{const w=Math.exp(-(ds[j]-m)/.026);if(w>.02)W[p.os]=Math.max(W[p.os]||0,w);});
    const t=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4),S=t.reduce((s,q)=>s+q[1],0);t.forEach((q,j)=>{si[i*4+j]=+q[0];sw[i*4+j]=q[1]/S;});}
  return{si,sw,idx,dom,pos,nor};}
  const P=[{a:[0,.74,-.4],b:[0,.77,-.14],ra:.125,rb:.12,os:0},{a:[0,.765,-.14],b:[0,.745,.2],ra:.122,rb:.155,os:1},{a:[0,.75,.2],b:[0,.735,.36],ra:.165,rb:.14,os:2},{a:[0,.64,.24],b:[0,.66,.4],ra:.1,rb:.085,os:2},{a:[0,.81,.34],b:[0,.975,.55],ra:.14,rb:.105,os:3},
    {c:[0,1.005,.63],r:[.092,.088,.105],os:4,k:.03},{a:[0,.975,.7],b:[0,.945,.86],ra:.052,rb:.031,os:4,k:.03,t:'mus'},{a:[0,.94,.7],b:[0,.922,.82],ra:.034,rb:.022,os:4,k:.02,t:'mus'},{c:[0,.955,.888],r:[.02,.016,.016],os:4,k:.006,t:'noir'},
    {a:[0,.77,-.48],b:[0,.6,-.7],ra:.045,rb:.075,os:5},{a:[0,.6,-.7],b:[0,.36,-.8],ra:.075,rb:.02,os:6}];
  for(const s of[1,-1]){const i=s>0?0:1,x=s*.09;P.push({a:[s*.058,1.055,.6],b:[s*.078,1.165,.585],ra:.036,rb:.007,os:4,k:.02,t:'oreille'},{c:[s*.055,.985,.69],r:[.032,.028,.04],os:4,k:.03},
    {a:[x,.7,.29],b:[s*.1,.45,.22],ra:.088,rb:.05,os:7+i*3,t:'patte'},{a:[s*.1,.45,.22],b:[s*.1,.17,.27],ra:.044,rb:.027,os:8+i*3,t:'patte'},{a:[s*.1,.17,.27],b:[s*.1,.045,.3],ra:.027,rb:.03,os:9+i*3,t:'patte'},{c:[s*.1,.03,.325],r:[.036,.026,.05],os:9+i*3,k:.02,t:'patte'},
    {a:[x,.71,-.37],b:[s*.11,.46,-.27],ra:.115,rb:.06,os:13+i*3,t:'patte'},{a:[s*.11,.46,-.27],b:[s*.1,.24,-.48],ra:.052,rb:.028,os:14+i*3,t:'patte'},{a:[s*.1,.24,-.48],b:[s*.1,.045,-.43],ra:.026,rb:.029,os:15+i*3,t:'patte'},{c:[s*.1,.03,-.4],r:[.034,.026,.048],os:15+i*3,k:.02,t:'patte'});}
  const{si,sw,idx,dom,pos,nor}=peau(P,[-.26,-.02,-.92],[.26,1.22,.94],.0155,.06),N=pos.length/3,col=new Float32Array(N*3),poil=new Float32Array(N);
  const C=h=>new THREE.Color(h),gris=C(0x6d675f),fon=C(0x2b2927),clair=C(0xd9d0c0),roux=C(0x8d7256),c=C(0);
  for(let i=0;i<N;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],ny=nor[i*3+1],t=P[dom[i]].t;c.copy(gris);let l=.034;
    if(z<.5&&y>.5){c.lerp(fon,clamp(ny*1.1-.15,0,.8));c.lerp(clair,clamp(-ny*1.3-.05,0,.9));c.lerp(roux,.25*clamp(1-Math.abs(ny)*2,0,1));l=z>.2?.05:.036;}
    if(t==='patte'){c.copy(gris).lerp(clair,clamp((.62-y)*2.2,0,.85)).lerp(roux,.2);l=lerp(.008,.03,clamp((y-.15)*2,0,1));}
    if(z>.5&&!t){c.lerp(clair,clamp((.985-y)*14+Math.abs(x)*6-.2,0,.95));c.lerp(fon,clamp((y-1.03)*8,0,.5));l=z>.62?.012:.03;}
    if(t==='mus'){c.copy(y>.965?gris:clair).lerp(fon,y>.965?.35:0);l=.005;}if(t==='noir'){c.setHex(0x0c0b0b);l=0;}if(t==='oreille'){c.copy(gris).lerp(fon,.45);l=.009;}
    if(P[dom[i]].os===5||P[dom[i]].os===6){c.copy(gris).lerp(fon,clamp((.5-y)*4,0,.9));l=.05;}
    col.set([c.r,c.g,c.b],i*3);poil[i]=l;}
const b=Buffer.alloc(8+N*28+idx.length*2);if(N>65535)throw Error('trop de sommets');b.writeUInt32LE(N,0);b.writeUInt32LE(idx.length,4);
for(let i=0;i<N;i++){const o=8+i*28;for(let k=0;k<3;k++){b.writeFloatLE(pos[i*3+k],o+k*4);b.writeInt8(Math.round(nor[i*3+k]*127),o+12+k);b[o+16+k]=Math.sqrt(clamp(col[i*3+k],0,1))*255;}b[o+19]=clamp(poil[i]/.07,0,1)*255;
  const w=[0,1,2,3].map(k=>Math.round(sw[i*4+k]*255));w[0]+=255-w.reduce((a,c)=>a+c,0);for(let k=0;k<4;k++){b[o+20+k]=si[i*4+k];b[o+24+k]=w[k];}}
idx.forEach((v,i)=>b.writeUInt16LE(v,8+N*28+i*2));fs.writeFileSync(new URL('../../assets/loup.bin',import.meta.url),b);console.log('loup',N,'sommets',idx.length/3,'triangles',b.length>>10,'Ko');
