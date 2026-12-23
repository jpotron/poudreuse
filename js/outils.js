// Petites fonctions partagées : maths, bruit, textures dessinées
import * as THREE from 'three';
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
export function toile(w,h,dessin,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;dessin(c.getContext('2d',{willReadFrequently:true}),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const chargeur=new THREE.TextureLoader();
export function image(f,srgb,rep=1){const t=chargeur.load('assets/'+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(rep,rep);return t;}
export const MOBILE=/[?&]mobile=1/.test(location.search)||(matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches);

// Qualité d'image : « rapide » pour les petites puces graphiques, « belle » pour les autres (réglable dans le menu)
export const PUCE=(()=>{try{const g=document.createElement('canvas').getContext('webgl'),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';}catch(e){return '';}})();
export const QUALITE=(()=>{let q=new URLSearchParams(location.search).get('qualite');try{q=q||JSON.parse(localStorage.getItem('poudreuse_qualite'));}catch(e){}return q||(MOBILE||/Intel.*(HD|UHD|Iris)|SwiftShader|Basic Render|Mali|Adreno|PowerVR|GeForce (GT|[2-7]\d\d)[ M]/i.test(PUCE)?'rapide':'belle');})();
export const LEGER=QUALITE==='rapide';
// matière standard, ou version simple en qualité rapide
export function matiere(o){if(!LEGER)return new THREE.MeshStandardMaterial(o);const p={...o};for(const k of['roughness','metalness','envMapIntensity'])delete p[k];return new THREE.MeshLambertMaterial(p);}
// texture de bruit répétable (4 canaux), bien moins chère que le calcul en direct
export function texBruit(){const n=256,d=new Uint8Array(n*n*4);for(let c=0;c<4;c++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0,a=.5,f=8<<(c&1);for(let o=0;o<4;o++){const u=x/n*f,v=y/n*f,i=Math.floor(u),j=Math.floor(v),p=u-i,q=v-j,k=p*p*(3-2*p),l=q*q*(3-2*q),h=(a,b)=>hash(((a%f)+f)%f+c*999,((b%f)+f)%f+o*77);s+=a*lerp(lerp(h(i,j),h(i+1,j),k),lerp(h(i,j+1),h(i+1,j+1),k),l);a*=.5;f*=2;}d[(y*n+x)*4+c]=s/.9375*255;}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
