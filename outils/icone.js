// Génère les icônes du jeu (PNG) : montagne enneigée, soleil et planche.
// Usage : node outils/icone.js   → icones/icone-192.png, icone-512.png, icone-maskable-512.png
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const OUT=path.join(__dirname,'..','icones');fs.mkdirSync(OUT,{recursive:true});
const crcT=new Int32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c;});
const crc=b=>{let c=-1;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (c^-1)>>>0;};
function png(W,H,rgba){const ch=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
  const raw=Buffer.alloc((W*4+1)*H);for(let y=0;y<H;y++){raw[y*(W*4+1)]=0;rgba.copy(raw,y*(W*4+1)+1,y*W*4,(y+1)*W*4);}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw,{level:9})),ch('IEND',Buffer.alloc(0))]);}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=cl(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy));return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function star4(px,py,cx,cy,r){const x=Math.abs(px-cx)/r,y=Math.abs(py-cy)/r;return Math.pow(x,.5)+Math.pow(y,.5)<1?1-(Math.pow(x,.5)+Math.pow(y,.5)):0;}
function colorAt(u,v,k){const x=.5+(u-.5)/k,y=.5+(v-.5)/k,aa=.004/k;let c=mix([255,176,110],[44,96,176],cl(1-v*1.35));
  c=mix(c,[255,236,190],sm(aa,-aa,Math.hypot(x-.74,y-.27)-.085));
  const pic=(px,py,p)=>py+Math.abs(x-px)*p+Math.sin(x*41)*.008,m=Math.min(pic(.34,.2,1.02),pic(.68,.38,.95));
  const M=sm(-aa,aa,y-m);const om=x<(m===pic(.34,.2,1.02)?.34:.68)+Math.sin(y*30)*.02;c=mix(c,om?[122,152,196]:[240,247,255],M);
  const pente=.62+(x-.5)*.34+Math.sin(x*5)*.02;c=mix(c,mix([255,255,255],[206,222,242],cl((y-pente)*2.4)),sm(-aa,aa,y-pente));
  // trace, puis planche
  c=mix(c,[150,178,216],sm(aa,-aa,segD(x,y,-.2,.48,.42,.715)-.016)*sm(-aa,aa,y-pente));
  const ax=.36,ay=.665,bx=.8,by=.83,d=segD(x,y,ax,ay,bx,by);c=mix(c,[16,23,34],sm(aa,-aa,d-.068));c=mix(c,[255,82,38],sm(aa,-aa,d-.05));
  const t=((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2);if(Math.abs(t-.3)<.045||Math.abs(t-.7)<.045)c=mix(c,[255,208,71],sm(aa,-aa,d-.05));
  return c;}
function render(N,k,file,dir=OUT){const S=3,buf=Buffer.alloc(N*N*4);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){let r=0,g=0,b=0;for(let sy=0;sy<S;sy++)for(let sx=0;sx<S;sx++){const c=colorAt((i+(sx+.5)/S)/N,(j+(sy+.5)/S)/N,k);r+=c[0];g+=c[1];b+=c[2];}
    const o=(j*N+i)*4;buf[o]=r/(S*S);buf[o+1]=g/(S*S);buf[o+2]=b/(S*S);buf[o+3]=255;}
  fs.writeFileSync(path.join(dir,file),png(N,N,buf));console.log(file);}
if(process.argv[2]==='app'){ // icônes de l'application Android
  const A=path.join(__dirname,'..','app-android','assets');
  render(1024,.92,'icon.png',A);render(1024,.64,'android-icon-foreground.png',A);render(512,.92,'splash-icon.png',A);
}else{render(192,.92,'icone-192.png');render(512,.92,'icone-512.png');render(512,.74,'icone-maskable-512.png');}
