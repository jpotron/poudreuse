// Petites fonctions partagées : maths, bruit, textures dessinées
import * as THREE from 'three';
import {niveau,puceDe} from '../moteur/puce.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const amorti=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function hash(i,j){let n=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;n=Math.imul(n^(n>>>13),1274126177);n^=n>>>16;return(n>>>0)/4294967296;}
export function bruit(x,z){const xi=Math.floor(x),zi=Math.floor(z),a=x-xi,b=z-zi,u=a*a*(3-2*a),v=b*b*(3-2*b);
  const p=hash(xi,zi),q=hash(xi+1,zi),r=hash(xi,zi+1),s=hash(xi+1,zi+1);return p+(q-p)*u+(r-p)*v+(p-q-r+s)*u*v;}
export function fbm(x,z,n=4){let s=0,a=1,t=0;for(let i=0;i<n;i++){s+=a*bruit(x,z);t+=a;a*=.5;x=x*2.03+17.1;z=z*2.03-9.7;}return s/t;}
export function alea(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export const MOBILE=/[?&]mobile=1/.test(location.search)||(matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches);

// Niveau d'image : celui du menu, sinon d'après la puce graphique, sans dépasser celui où cet appareil a déjà peiné (plafond)
export const NIVEAUX=['leger','moyen','beau','ultra'];
const lu=k=>{try{return JSON.parse(localStorage.getItem('poudreuse_'+k));}catch(e){return null;}};
export const PUCE=(()=>{try{return puceDe();}catch(e){return '';}})();
export const CHOIX=(()=>{let q=new URLSearchParams(location.search).get('qualite')||lu('qualite');if(q==='belle')q='beau';return NIVEAUX.includes(q)?q:'auto';})();
export const NIV=CHOIX==='auto'?Math.min(niveau(PUCE),lu('plafond')??3):NIVEAUX.indexOf(CHOIX);
export const QUALITE=NIVEAUX[NIV],LEGER=NIV<2;
// texture de bruit répétable (4 canaux), bien moins chère que le calcul en direct
export function texBruit(){const n=256,S=new Float32Array(n*n),d=new Uint8Array(n*n*4);for(let c=0;c<4;c++){S.fill(0);let a=.5,f=8<<(c&1);
    for(let o=0;o<4;o++){const G=new Float32Array(f*f);for(let j=0;j<f;j++)for(let i=0;i<f;i++)G[j*f+i]=hash(i+c*999,j+o*77);const I=new Int32Array(n),K=new Float32Array(n);for(let x=0;x<n;x++){const u=x/n*f,p=u-Math.floor(u);I[x]=Math.floor(u);K[x]=p*p*(3-2*p);}
      for(let y=0;y<n;y++){const j0=I[y]*f,j1=(I[y]+1)%f*f,l=K[y];for(let x=0;x<n;x++){const i0=I[x],i1=(i0+1)%f,k=K[x],A=G[j0+i0],B=G[j1+i0];const h=A+(G[j0+i1]-A)*k,b=B+(G[j1+i1]-B)*k;S[y*n+x]+=a*(h+(b-h)*l);}}a*=.5;f*=2;}
    for(let q=0;q<n*n;q++)d[q*4+c]=S[q]/.9375*255;}return{data:d,width:n,height:n};}
