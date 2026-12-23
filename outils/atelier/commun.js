// Outils de fabrication : bruit, images PNG, lecture des ciels HDR
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const hash=(i,j,s=0)=>{let n=(Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1442695041))|0;n=Math.imul(n^(n>>>13),1274126177);n^=n>>>16;return(n>>>0)/4294967296;};
function bruit(x,z,s=0,p=0){const xi=Math.floor(x),zi=Math.floor(z),a=x-xi,b=z-zi,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10);const m=i=>p?((i%p)+p)%p:i;
  const q=hash(m(xi),m(zi),s),r=hash(m(xi+1),m(zi),s),t=hash(m(xi),m(zi+1),s),w=hash(m(xi+1),m(zi+1),s);return q+(r-q)*u+(t-q)*v+(q-r-t+w)*u*v;}
function fbm(x,z,n=4,s=0,p=0,g=.5){let r=0,a=1,t=0;for(let i=0;i<n;i++){r+=a*bruit(x,z,s+i*17,p);t+=a;a*=g;x*=2;z*=2;p*=2;}return r/t;}
const alea=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};};
function png(f,w,h,c,d){const ch=(t,b)=>{const l=Buffer.alloc(4);l.writeUInt32BE(b.length);const td=Buffer.concat([Buffer.from(t),b]),k=Buffer.alloc(4);k.writeUInt32BE(zlib.crc32(td)>>>0);return Buffer.concat([l,td,k]);},raw=Buffer.alloc((w*c+1)*h);
  for(let y=0;y<h;y++){const o=y*(w*c+1);raw[o]=1;for(let x=0;x<w*c;x++)raw[o+1+x]=(d[y*w*c+x]-(x>=c?d[y*w*c+x-c]:0))&255;}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]={1:0,3:2,4:6}[c];fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw,{level:4})),ch('IEND',Buffer.alloc(0))]));console.log('IMAGE',path.basename(f),w+'x'+h);}
function hdr(f){const b=fs.readFileSync(f);let p=0,l='';const lig=()=>{let s='';while(b[p]!==10)s+=String.fromCharCode(b[p++]);p++;return s;};while((l=lig())!=='');const m=lig().match(/-Y (\d+) \+X (\d+)/),h=+m[1],w=+m[2],d=new Float32Array(w*h*3),s=new Uint8Array(w*4);
  for(let y=0;y<h;y++){p+=4;for(let c=0;c<4;c++){let x=0;while(x<w){let n=b[p++];if(n>128){n-=128;const v=b[p++];while(n--)s[c*w+x++]=v;}else while(n--)s[c*w+x++]=b[p++];}}
    for(let x=0;x<w;x++){const e=s[3*w+x],k=e?Math.pow(2,e-136):0;for(let c=0;c<3;c++)d[(y*w+x)*3+c]=s[c*w+x]*k;}}return{w,h,d};}
module.exports={clamp,lerp,smooth,hash,bruit,fbm,alea,png,hdr,TMP:__dirname.replace(/\\/g,'/')+'/sortie/'};
