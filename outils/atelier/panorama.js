// Panorama lointain, un par météo : chaîne de montagnes érodée + ciel photographique, déjà éclairés et brumeux.
// usage : node panorama.js relief | node panorama.js soleil|couchant|nuit|tempete
(()=>{const {clamp,lerp,smooth,hash,bruit,fbm,alea,png,hdr,TMP}=require('./commun.js'),fs=require('fs'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
// relief2.bin (affine.c) : le même relief, deux fois plus fin
const quoi=isMainThread?process.argv[2]:workerData.quoi,FIN=quoi!=='relief'&&fs.existsSync(TMP+'relief2.bin'),N=FIN?2800:1400,DEMI=12000,PAS=2*DEMI/N,F=TMP+(FIN?'relief2.bin':'relief.bin'),t0=Date.now();
const top=n=>isMainThread&&console.log(n,((Date.now()-t0)/1000).toFixed(1)+' s');
if(quoi==='relief'){const H=new Float32Array(N*N);
  const pics=[[-2300,-4700,1750,1500],[2900,-5600,2000,1800],[700,-9300,2150,2300],[-5200,-7600,1700,1900],[5600,-2600,1500,1700],[-5400,-800,1500,1700],[3900,4300,1650,1900],[-2900,5100,1750,1900],[400,7800,1900,2400],[-8200,2600,1500,2100],[8600,-6900,1800,2200],[8200,2400,1500,2000]];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)*PAS-DEMI,z=(j+.5)*PAS-DEMI,r=Math.hypot(x,z);const wx=x+900*(fbm(x/2600+3,z/2600+8,3)-.5),wz=z+900*(fbm(x/2600+31,z/2600+18,3,9)-.5);
    let a=1,f=1/3400,k=0,pr=1;for(let o=0;o<7;o++){let q=1-Math.abs(2*bruit(wx*f+o*7.3,wz*f-o*3.1,o*5)-1);q*=q;k+=a*q*pr;pr=clamp(q*1.35);a*=.52;f*=2.07;}k/=1.75;
    let y=-1050+k*1350*smooth(1600,4200,r);
    for(const[px,pz,h,w]of pics){const dx=wx-px,dz=wz-pz,d=Math.hypot(dx,dz)/w,an=Math.atan2(dz,dx),ar=.75+.3*Math.abs(Math.sin(an*1.5+px))+.25*bruit(an*2+7,px*.01,3);const q=Math.max(0,1-d*ar);y+=h*(Math.pow(q,1.45)*.95+q*q*(k-.4)*.35);}
    H[j*N+i]=y;}
  top('formes');
  // érosion par l'eau : des gouttes creusent les couloirs et déposent plus bas
  const R=alea(7),g=(x,z)=>{const i=x|0,j=z|0,u=x-i,v=z-j,o=j*N+i,a=H[o],b=H[o+1],c=H[o+N],d=H[o+N+1];return[a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v,(b-a)*(1-v)+(d-c)*v,(c-a)*(1-u)+(d-b)*u];};
  const br=[];{let s=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const w=Math.max(0,2.4-Math.hypot(i,j));if(w){br.push([j*N+i,w]);s+=w;}}for(const b of br)b[1]/=s;}
  for(let n=0;n<330000;n++){let x=4+R()*(N-9),z=4+R()*(N-9),dx=0,dz=0,v=1,eau=1,sed=0;for(let l=0;l<56;l++){const i=x|0,j=z|0,[h,gx,gz]=g(x,z);dx=dx*.08-gx*.92;dz=dz*.08-gz*.92;const m=Math.hypot(dx,dz);if(m<1e-6)break;dx/=m;dz/=m;const X=x+dx,Z=z+dz;if(X<3||Z<3||X>N-4||Z>N-4)break;const h2=g(X,Z)[0],dh=h2-h,cap=Math.max(-dh/PAS*3.4,.02)*v*eau*13,o=j*N+i;
      if(sed>cap||dh>0){const q=dh>0?Math.min(dh,sed):(sed-cap)*.28;sed-=q;const u=x-i,w=z-j;H[o]+=q*(1-u)*(1-w);H[o+1]+=q*u*(1-w);H[o+N]+=q*(1-u)*w;H[o+N+1]+=q*u*w;}
      else{const q=Math.min((cap-sed)*.32,-dh);for(const[b,w]of br)H[o+b]-=q*w;sed+=q;}
      v=Math.sqrt(Math.max(0,v*v-dh/PAS*1.4));v=Math.min(v,5);eau*=.965;x=X;z=Z;}}
  top('érosion');fs.mkdirSync(TMP,{recursive:true});fs.writeFileSync(F,Buffer.from(H.buffer));
}else{
  const b=fs.readFileSync(F),H=new Float32Array(b.buffer,b.byteOffset,N*N);const alt=(x,z)=>{const u=clamp((x+DEMI)/PAS-.5,0,N-1.001),v=clamp((z+DEMI)/PAS-.5,0,N-1.001),i=u|0,j=v|0,a=u-i,c=v-j,o=j*N+i;return H[o]*(1-a)*(1-c)+H[o+1]*a*(1-c)+H[o+N]*(1-a)*c+H[o+N+1]*a*c;};
  const A={ // mêmes lumières que js/ciel.js (soleil, ciel au-dessus, rebond de la neige)
    soleil:{dir:[.72,.50,-.55],sol:[1.55,1.38,1.14],ciel:[.33,.47,.72],brume:2.8e-5,hz:[.34,.47,.66],lueur:[.33,.32,.27],voiles:1,mer:.35},
    couchant:{dir:[-.5,.2,-.84],sol:[1.70,.80,.36],ciel:[.25,.24,.42],brume:5.2e-5,hz:[.44,.32,.42],lueur:[1.25,.62,.22],hdr:'belfast_sunset_puresky.hdr',gain:.50,teinte:[1.08,.93,.95],mer:.6},
    nuit:{dir:[.45,.6,-.66],sol:[.17,.23,.38],ciel:[.030,.050,.105],brume:3.6e-5,hz:[.028,.052,.100],lueur:[.030,.042,.065],gain:1,mer:.5},
    tempete:{dir:[.4,.75,-.5],sol:[.10,.11,.12],ciel:[.44,.50,.57],brume:30e-5,hz:[.56,.615,.665],lueur:[.05,.05,.04],gain:1,mer:0}}[quoi];
  const L=Math.hypot(...A.dir),S=A.dir.map(v=>v/L),sAz=Math.atan2(S[0],-S[2]),sEl=Math.asin(S[1]);
  // --- ciel
  let ciel;if(A.hdr){const I=hdr('E:/JM/Claude/Jeu balai magique/assets/hdri/'+A.hdr);let m=0,mi=0;for(let i=0;i<I.w*(I.h/2|0);i++){const l=I.d[i*3]+I.d[i*3+1]+I.d[i*3+2];if(l>m){m=l;mi=i;}}const hAz=(mi%I.w+.5)/I.w*2*Math.PI,hEl=Math.PI/2-((mi/I.w|0)+.5)/I.h*Math.PI;isMainThread&&console.log('soleil HDR',(hAz*57.3).toFixed(1),(hEl*57.3).toFixed(1),'taille',I.w,I.h);
    const k=Math.log(hEl/(Math.PI/2))/Math.log(sEl/(Math.PI/2)),nb=A.hdr[0]==='k'?.55:1;
    ciel=(az,el)=>{const e=Math.pow(Math.max(el,.0005)/(Math.PI/2),lerp(1,k,1))*Math.PI/2,x=(((az-sAz+hAz)/(2*Math.PI)%1)+1)%1*I.w,y=(Math.PI/2-Math.max(e,.012))/Math.PI*I.h-.5;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,o=(a,b)=>(clamp(b,0,I.h-1)*I.w+(a%I.w+I.w)%I.w)*3,p=o(i,j),q=o(i+1,j),r=o(i,j+1),s=o(i+1,j+1);
      return[0,1,2].map(c=>Math.min(9,((I.d[p+c]*(1-u)+I.d[q+c]*u)*(1-v)+(I.d[r+c]*(1-u)+I.d[s+c]*u)*v)*A.gain*A.teinte[c]));};}
  else if(A.voiles)ciel=(az,el)=>{ // bleu d'altitude, plus clair vers l'horizon et près du soleil, et longs voiles effilés par le vent
      const e=Math.max(el,0),t=Math.pow(clamp(e/1.25),.50),b=[lerp(.300,.046,t),lerp(.470,.172,t),lerp(.720,.480,t)],D=[Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e)],m=Math.max(0,D[0]*S[0]+D[1]*S[1]+D[2]*S[2]),h=Math.pow(m,5)*.10+Math.pow(m,40)*.20+Math.pow(m,400)*.6;
      const p=1/(Math.sin(e)+.13),X=D[0]*p,Z=D[2]*p,c=Math.cos(.55),s=Math.sin(.55),u=(X*c-Z*s),v=(X*s+Z*c),w1=fbm(u*.55+3,v*.55+8,4,21)-.5,w2=fbm(u*.55+31,v*.55+18,4,22)-.5,U=u*.42+w1*1.5,V2=v*1.9+w2*2.3+w1;
      const q=fbm(U*1.15+4,V2*1.15,7,23,0,.56),f=1-Math.abs(2*fbm(U*1.9+9,V2*3.1+q*2,5,24,0,.6)-1),ou=smooth(.36,.62,fbm(u*.30+7,v*.30+2,3,25)),v1=smooth(.44,.78,q*.72+f*.28)*ou,k=clamp(v1*1.05)*smooth(.02,.12,e)*(.35+.65*smooth(1.35,.45,e));
      return[0,1,2].map(i=>lerp(b[i]+h*[1.2,1,.75][i],[.95,.98,1.03][i]*(1.02+h*1.3),k*.60));};
  else if(quoi==='nuit'){const E=[];const R=alea(3);for(let i=0;i<5200;i++){const y=R(),a=R()*6.2832,m=Math.pow(R(),7);E.push([a,Math.asin(y),.10+m*2.6,R()]);}const G=new Map(),cle=(a,e)=>((a*57.3/1.5)|0)+','+((e*57.3/1.5)|0);for(const e of E){const k=cle(e[0],e[1]);(G.get(k)||G.set(k,[]).get(k)).push(e);}
    ciel=(az,el)=>{const a=(az+6.2832)%6.2832,e=Math.max(el,0),t=smooth(0,1.1,e),c=[lerp(.030,.0045,t),lerp(.062,.0105,t),lerp(.120,.034,t)];const D=[Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e)];
      // voie lactée
      const n=[.52,.35,-.78],q=(D[0]*n[0]+D[1]*n[1]+D[2]*n[2]),b=Math.exp(-q*q*26),f=fbm(D[0]*5+9,D[2]*5+D[1]*4,5,40),w=b*smooth(.30,.75,f)*smooth(0,.35,e);const s=1-smooth(.48,.66,fbm(D[0]*7+3,D[2]*7-D[1]*5,4,60))*b*.8;c[0]+=w*.034*s;c[1]+=w*.036*s;c[2]+=w*.052*s;
      const mo=Math.max(0,D[0]*S[0]+D[1]*S[1]+D[2]*S[2]),h=Math.pow(mo,14)*.05+Math.pow(mo,300)*.10;c[0]+=h*.75;c[1]+=h*.9;c[2]+=h*1.2;
      const ki=(a*57.3/1.5)|0,kj=(e*57.3/1.5)|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)for(const z of G.get((ki+i)+','+(kj+j))||[]){const da=(a-z[0])*Math.cos(e),de=e-z[1],d=(da*da+de*de)*3.4e6;if(d<9){const l=z[2]*Math.exp(-d*1.5)*smooth(.02,.3,e);c[0]+=l*lerp(1,.7,z[3]);c[1]+=l*.88;c[2]+=l*lerp(.75,1.15,z[3]);}}return c;};}
  else ciel=(az,el)=>{const e=Math.max(el,.0),p=1/(Math.sin(e)+.16),x=Math.sin(az)*p,y=Math.cos(az)*p,n=fbm(x*1.3+5,y*1.3,6,20),m=fbm(x*3.1+n*2,y*3.1,5,30),k=smooth(.02,.5,e);const l=lerp(.60,.40+.34*n+.16*m,k);return[l*.90,l*.965,l*1.04];};
  top('ciel');
  // couleur de la brume selon l'azimut : moyenne du ciel juste au-dessus de l'horizon
  const NB=128,BR=[];for(let i=0;i<NB;i++){const g=Math.pow(Math.cos((i/NB-.5)*6.2832-sAz)*.5+.5,5);BR.push(A.hz.map((v,k)=>v+A.lueur[k]*g));}
  const lis=BR.map((_,i)=>[0,1,2].map(c=>{let s=0,w=0;for(let d=-7;d<=7;d++){const g=Math.exp(-d*d/18);s+=BR[(i+d+NB)%NB][c]*g;w+=g;}return s/w;}));const brume=az=>{const x=((az/6.2832+.5)%1+1)%1*NB,i=x|0,t=x-i,a=lis[i%NB],b=lis[(i+1)%NB];return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];};
  // ombre portée sur le relief : balayage depuis le soleil
  const O=new Float32Array(N*N).fill(-1e9),pX=S[0]/Math.max(Math.abs(S[0]),Math.abs(S[2])),pZ=S[2]/Math.max(Math.abs(S[0]),Math.abs(S[2])),des=Math.hypot(pX,pZ)*PAS*Math.tan(sEl),alX=Math.abs(pX)>=Math.abs(pZ);
  {const sens=alX?Math.sign(pX):Math.sign(pZ);for(let q=0;q<N;q++){const m=sens>0?N-1-q:q;for(let p=0;p<N;p++){const i=alX?m:p,j=alX?p:m,o=j*N+i;const fi=i+pX,fj=j+pZ;if(fi<0||fj<0||fi>N-1||fj>N-1)continue;let s,h;if(alX){const a=Math.floor(fj),t=fj-a,i2=Math.round(fi),o1=a*N+i2,o2=Math.min(N-1,a+1)*N+i2;s=lerp(O[o1],O[o2],t);h=lerp(H[o1],H[o2],t);}else{const a=Math.floor(fi),t=fi-a,j2=Math.round(fj),o1=j2*N+a,o2=j2*N+Math.min(N-1,a+1);s=lerp(O[o1],O[o2],t);h=lerp(H[o1],H[o2],t);}O[o]=Math.max(s,h)-des;}}}
  const omb=(x,z,y)=>{const u=clamp((x+DEMI)/PAS-.5,0,N-1.001),v=clamp((z+DEMI)/PAS-.5,0,N-1.001),i=u|0,j=v|0,a=u-i,c=v-j,o=j*N+i;const s=O[o]*(1-a)*(1-c)+O[o+1]*a*(1-c)+O[o+N]*(1-a)*c+O[o+N+1]*a*c;return smooth(26,-14,s-y);};
  // creux : relief lissé
  const fl=(X,r)=>{let a=Float32Array.from(X);for(let p=0;p<2;p++)for(const ax of[1,N]){const d=new Float32Array(N*N);for(let l=0;l<N;l++){let s=0;const o=k=>ax===1?l*N+clamp(k,0,N-1):clamp(k,0,N-1)*N+l;for(let k=-r;k<=r;k++)s+=a[o(k)];for(let k=0;k<N;k++){d[o(k)]=s/(2*r+1);s+=a[o(k+r+1)]-a[o(k-r)];}}a=d;}return a;};const F1=fl(H,FIN?8:5),F2=fl(H,FIN?36:18);
  const lu=(T,x,z)=>{const i=clamp((x+DEMI)/PAS|0,0,N-1),j=clamp((z+DEMI)/PAS|0,0,N-1);return T[j*N+i];};
  top('ombres');
  const NW=4,partie=isMainThread?-1:workerData.p;
  // mer de nuages : une nappe bosselée dans les vallées
  const nap=(x,z)=>-640+230*fbm(x/1500+4,z/1500+2,5,70)+60*fbm(x/260,z/260,3,80);
  const W=8192,HH=2048,w=W/2,h=HH/2,K=.6,E0=-24*Math.PI/180,E1=Math.PI/2,elev=v=>{const t=((1+K)-Math.sqrt((1+K)**2-4*K*v))/(2*K);return E0+t*(E1-E0);},rang=e=>{const t=(e-E0)/(E1-E0);return t*(1+K*(1-t));};
  const COD=c=>Math.sqrt(1.004*c/(1+c));const im=new Uint8Array(w*h*4),acc=new Float32Array(h*4),D=new Float32Array(HH),T=new Uint8Array(HH);
  const colonnes=(X0,X1)=>{
  for(let X=X0;X<X1;X++){const az=((X+.5)/W-.5)*2*Math.PI,sx=Math.sin(az),cz=-Math.cos(az);D.fill(0);let y0=0,qp=-9,rp=1500;
    for(let r=1500,pas=8;r<DEMI*1.35;r+=pas){pas=Math.max(5,r*.0011);const x=sx*r,z=cz*r;if(Math.abs(x)>DEMI-40||Math.abs(z)>DEMI-40)break;let y=alt(x,z),t=0;if(A.mer){const n=nap(x,z);if(n>y){y=n;t=1;}}
      const qf=rang(Math.atan2(y,r))*HH,q=Math.min(HH-1,Math.floor(qf));for(;y0<=q;y0++){D[y0]=qp>=y0-1.5&&qf>qp?lerp(rp,r,clamp((y0+.5-qp)/(qf-qp))):r;T[y0]=t;}qp=qf;rp=r;}
    const B=brume(az);
    for(let Y=0;Y<HH;Y++){const el=elev((Y+.5)/HH);let c,m=0;if(D[Y]>0){const r=D[Y],x=sx*r,z=cz*r,y=Math.tan(el)*r;m=1;let n,alb,ao=1,om=1;
        if(T[Y]){const e=22,gx=(nap(x+e,z)-nap(x-e,z))/(2*e),gz=(nap(x,z+e)-nap(x,z-e))/(2*e),l=1/Math.hypot(gx,1,gz);n=[-gx*l,l,-gz*l];alb=[.92,.93,.95];om=omb(x,z,y+20);const wr=clamp((n[0]*S[0]+n[1]*S[1]+n[2]*S[2]+.35)/1.35);const v=Math.pow(Math.max(0,sx*Math.cos(el)*S[0]+Math.sin(el)*S[1]+cz*Math.cos(el)*S[2]),4)*.5;c=[0,1,2].map(k=>alb[k]*(A.sol[k]*(wr*.8+v)*om*.8+A.ciel[k]*.95));}
        else{const e=PAS*(.55+r/9000),de1=5;let gx=(alt(x+e,z)-alt(x-e,z))/(2*e),gz=(alt(x,z+e)-alt(x,z-e))/(2*e);const s0=Math.hypot(gx,gz);
          const rg=(a,b)=>{const q=1-Math.abs(2*bruit(a,b,91)-1);return q*q;};const d1=14*rg(x/46+y/60,z/46-y/80)+6*rg(x/19-y/22,z/19+y/30),d2=14*rg((x+de1)/46+y/60,z/46-y/80)+6*rg((x+de1)/19-y/22,z/19+y/30),d3=14*rg(x/46+y/60,(z+de1)/46-y/80)+6*rg(x/19-y/22,(z+de1)/19+y/30);
          const f=clamp((s0-.45)*1.3,.06,1);gx+=(d2-d1)/de1*f*.75;gz+=(d3-d1)/de1*f*.75;const l=1/Math.hypot(gx,1,gz);n=[-gx*l,l,-gz*l];
          const cr=(F1[0]!==undefined?lu(F1,x,z)-y:0),c2=lu(F2,x,z)-y;ao=clamp(1-cr/90,.5,1.12)*clamp(1-c2/420,.55,1.08);om=omb(x,z,y+4);
          const b=fbm(x/85+y/70,z/85,4,50),pn=1/Math.hypot(s0,1),neige=FIN?smooth(.505,.565,pn+(b-.5)*.24+clamp(cr/90,-.12,.16)):smooth(.60,.70,pn+(b-.5)*.36+clamp(cr/110,-.10,.16));
          const st=bruit(y/38+b*5,b*3+x/160,55),ro=lerp(.085,.20,st*.55+b*.45),roc=[ro*1.06,ro*1.0,ro*.97];const fo=smooth(-150,-420,y+(b-.5)*320)*smooth(.52,.72,pn);const fv=.028+.035*bruit(x/13,z/13,66)+.22*smooth(.62,.9,bruit(x/22,z/22,67));
          alb=[0,1,2].map(k=>lerp(lerp(roc[k],[.88,.91,.95][k],neige),fv*[.8,1,.95][k],fo*.88));
          const nl=Math.max(0,n[0]*S[0]+n[1]*S[1]+n[2]*S[2]),wr=clamp((nl+.12)/1.12)*neige+nl*(1-neige);c=[0,1,2].map(k=>alb[k]*(A.sol[k]*wr*om+(A.ciel[k]*(.55+.45*n[1])+A.sol[k]*.07*(1-n[1]*.5))*ao));}
        const den=A.brume*lerp(1,2.6,smooth(300,-900,y)),tr=Math.exp(-r*den);const bl=quoi==='tempete'?1:1,sg=Math.pow(Math.max(0,sx*Math.cos(el)*S[0]+Math.sin(el)*S[1]+cz*Math.cos(el)*S[2]),6);
        c=c.map((v,k)=>v*Math.pow(tr,[.86,1,1.22][k])+B[k]*bl*(1+sg*.25)*(1-Math.pow(tr,[.86,1,1.22][k])));}
      else c=ciel(az,el);
      if(D[Y]===0&&el<.12){const t=smooth(.12,-.02,el)*.85;c=c.map((v,k)=>lerp(v,B[k],t));}
      const p=(Y>>1)*4;for(let k=0;k<3;k++)acc[p+k]+=Math.min(9,Math.max(0,c[k]));acc[p+3]+=1-m;}
    if(X&1){const x=X>>1;for(let y=0;y<h;y++){const o=((h-1-y)*w+x)*4;for(let k=0;k<3;k++)im[o+k]=clamp(COD(acc[y*4+k]/8)*255+(hash(x,y,k)-.5)*.9+.5,0,255);im[o+3]=acc[y*4+3]/8*255;}acc.fill(0);}}};
  if(!isMainThread){colonnes(W/NW*partie,W/NW*(partie+1));parentPort.postMessage(im);return;}
  Promise.all([0,1,2,3].map(p=>new Promise((ok,no)=>{const k=new Worker(__filename,{workerData:{quoi,p}});k.on('message',d=>{for(let y=0;y<h;y++)for(let x=w/NW*p*4;x<w/NW*(p+1)*4;x++)im[y*w*4+x]=d[y*w*4+x];ok();});k.on('error',no);}))).then(()=>{
  top('rendu');if(quoi==='nuit')png(TMP+'pano-nuit.png',w,h,4,im);else{const q=new Uint8Array(w*h*3);for(let i=0;i<w*h;i++){q[i*3]=im[i*4];q[i*3+1]=im[i*4+1];q[i*3+2]=im[i*4+2];}png(TMP+'pano-'+quoi+'.png',w,h,3,q);}
  // aperçu à l'œil : même courbe que le moteur
  {const pw=1600,ph=520,p=new Uint8Array(pw*ph*3);for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const o=((y*1.35+230|0)*w+((x/pw*.5+.25)*w|0))*4;for(let k=0;k<3;k++){let v=(im[o+k]/255)**2;v=v/(1.004-v);v=(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);p[(y*pw+x)*3+k]=clamp(Math.pow(clamp(v),1/2.2))*255;}}png(TMP+'apercu-'+quoi+'.png',pw,ph,3,p);}
  console.log('brume avant/soleil/arrière',[0,sAz,Math.PI].map(a=>brume(a).map(v=>v.toFixed(3)).join(' ')).join(' | '));top('fin');});}
})();
