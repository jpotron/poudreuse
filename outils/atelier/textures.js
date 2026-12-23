// Textures fabriquées par le calcul. usage : node textures.js neige|piste|branche|bouffee|ecorce
const {clamp,lerp,smooth,hash,bruit,fbm,alea,png,TMP}=require('./commun.js');const quoi=process.argv[2],t0=Date.now();
// relief (mètres) répétable -> pentes
function pentes(H,w,h,lx,ly,f){const px=lx/w,py=ly/h;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=H[y*w+(x+1)%w]-H[y*w+(x+w-1)%w],b=H[((y+1)%h)*w+x]-H[((y+h-1)%h)*w+x];f(y*w+x,a/(2*px),b/(2*py));}}
if(quoi==='neige'){ // 6 m x 6 m : poudreuse travaillée par le vent
  const n=1024,L=6,H=new Float32Array(n*n);const P=(x,y,f,o,s)=>fbm(x*f,y*f,o,s,f);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n;const w1=P(u,v,4,3,1)-.5,w2=P(u,v,4,3,40)-.5;
    // vaguelettes de vent, plus nettes par endroits
    const r=Math.sin((v*17+w1*2.6+u*2)*6.2832)*.5+.5,zone=smooth(.46,.70,P(u+w2*.05,v,3,3,90));const ride=Math.pow(r,1.6)*zone*.022;
    const bosse=P(u,v,5,4,7)*.075,mot=Math.pow(P(u,v,22,3,20),3)*.045,gr=P(u,v,170,2,60)*.0032;H[y*n+x]=ride+bosse+mot+gr;}
  const o=new Uint8Array(n*n*3);let mi=9,ma=-9;for(const h of H){mi=Math.min(mi,h);ma=Math.max(ma,h);}pentes(H,n,n,L,L,(i,a,b)=>{const x=i%n,y=i/n|0;o[i*3]=clamp(.5-a*.9)*255;o[i*3+1]=clamp(.5-b*.9)*255;o[i*3+2]=(H[i]-mi)/(ma-mi)*255;});png(TMP+'neige.png',n,n,3,o);}
if(quoi==='piste'){ // 32 m de large x 64 m de long : damage et anciennes traces
  const w=1024,h=2048,LX=32,LY=64,H=new Float32Array(w*h),M=new Float32Array(w*h),R=alea(21);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w*LX,v=y/h*LY,k=smooth(.30,.55,fbm(x/w*8,y/h*16,3,5,8)+.12);H[y*w+x]=Math.pow(Math.abs(Math.sin(u/.25*Math.PI)),1.4)*.026*k+fbm(x/w*32,y/h*64,3,9,32)*.045;M[y*w+x]=0;}
  for(let s=0;s<15;s++){const surf=R()<.55,c=(R()-.5)*22+16,n=1+(R()*4|0),am=lerp(3.4,.7,n/5)*(.6+R()*.7),ph=R()*6.28,n2=1+(R()*3|0),a2=R()*1.2,p2=R()*6.28,pr=.035+R()*.03;
    for(let y=0;y<h;y++){const v=y/h*6.28318,X=c+am*Math.sin(v*n+ph)+a2*Math.sin(v*n2+p2),dX=(am*n*Math.cos(v*n+ph)+a2*n2*Math.cos(v*n2+p2))*6.28318/LY,q=Math.sqrt(1+dX*dX),vir=Math.abs(Math.sin(v*n+ph));
      const voies=surf?[[0,.10+.16*(1-vir)]]:[[-.14,.055],[.14,.055]];for(const[d,l]of voies){const b=(l*2.4+.1)*q,x0=Math.floor((X+d*q-b)/LX*w),x1=Math.ceil((X+d*q+b)/LX*w);for(let x=x0;x<=x1;x++){const e=Math.abs(x/w*LX-X-d*q)/q,i=y*w+((x%w)+w)%w,k=1-smooth(l*.75,l*1.15,e);const bord=Math.exp(-(((e-l*1.35)/.055)**2))*.022*(.4+vir);
        H[i]=lerp(H[i],.022-pr*(.5+.5*vir),k)+bord*(1-k);M[i]=Math.max(M[i],k);}}}}
  const o=new Uint8Array(w*h*3);pentes(H,w,h,LX,LY,(i,a,b)=>{o[i*3]=clamp(.5-a*.7)*255;o[i*3+1]=clamp(.5-b*.7)*255;o[i*3+2]=clamp(H[i]*6+.25)*255;});png(TMP+'piste.png',w,h,3,o);}
if(quoi==='branche'){ // deux branches vues de dessus, 1,1 m x 2,2 m chacune
  const F=2,w=1024*F,h=1024*F,E=1024*F/2.2,Z=new Float32Array(w*h).fill(-9),C=new Float32Array(w*h*3),Nn=new Float32Array(w*h*2),S=new Float32Array(w*h).fill(-9),R=alea(11);
  const trait=(ax,ay,az,bx,by,bz,ra,rb,c)=>{const x0=Math.max(0,Math.floor((Math.min(ax,bx)-ra)*E)),x1=Math.min(w-1,Math.ceil((Math.max(ax,bx)+ra)*E)),y0=Math.max(0,Math.floor((Math.min(ay,by)-ra)*E)),y1=Math.min(h-1,Math.ceil((Math.max(ay,by)+ra)*E)),dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy+1e-9;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const X=(x+.5)/E,Y=(y+.5)/E,t=clamp(((X-ax)*dx+(Y-ay)*dy)/l2),r=lerp(ra,rb,t),ex=X-ax-dx*t,ey=Y-ay-dy*t,d=Math.hypot(ex,ey);if(d>r)continue;const z=lerp(az,bz,t)+Math.sqrt(r*r-d*d),i=y*w+x;if(z>Z[i]){Z[i]=z;const k=lerp(.8,1.15,t);C[i*3]=c[0]*k;C[i*3+1]=c[1]*k;C[i*3+2]=c[2]*k;Nn[i*2]=ex/r*.8+dx/Math.sqrt(l2)*.25;Nn[i*2+1]=ey/r*.8+dy/Math.sqrt(l2)*.25;}}};
  const coussin=(x,y,z,r,a,al)=>{const q=r*1.5,x0=Math.max(0,((x-q)*E)|0),x1=Math.min(w-1,((x+q)*E)|0),y0=Math.max(0,((y-q)*E)|0),y1=Math.min(h-1,((y+q)*E)|0),c=Math.cos(a),s=Math.sin(a);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const X=(i+.5)/E-x,Y=(j+.5)/E-y,u=(X*c+Y*s)/al,v=-X*s+Y*c,b=1+.42*(fbm((i/E)*34+z*9,(j/E)*34,2,77)-.5),d=(u*u+v*v)/(r*r)*b;if(d<1){const k=j*w+i;S[k]=Math.max(S[k],z+r*.8*Math.sqrt(1-d));}}};
  const brin=(x,y,z,a,l,niv,ox)=>{const n=Math.max(2,Math.ceil(l/.05)),co=(R()-.5)*.35;let px=x,py=y,pz=z,an=a;for(let i=0;i<n;i++){const t=i/n,s=l/n,X=px+Math.cos(an)*s,Y=py+Math.sin(an)*s,Zz=pz-.012*niv*R();const r=lerp([.011,.0055,.003][niv],.0018,t);trait(px,py,pz,X,Y,Zz,r,r*.9,[.085,.055,.035]);
      const m=Math.ceil(s/.0042);for(let k=0;k<m;k++)for(const cote of[-1,1]){if(niv===0&&t<.12)continue;const q=(k+R())/m,ex=lerp(px,X,q),ey=lerp(py,Y,q),va=an+cote*(.62+R()*.55),le=(.012+R()*.008)*(1-.3*t),v=.55+R()*.75,ge=R()<.10?1.9:1;const zz=pz+(R()-.35)*.012;trait(ex,ey,zz,ex+Math.cos(va)*le,ey+Math.sin(va)*le,zz+(R()-.4)*.006,.00125,.0007,[.020*v*ge,.052*v*ge,.026*v*ge]);}
      // neige posée sur le rameau
      const pn=niv===0?.80:niv===1?.52:.20;if(R()<pn&&!(niv===0&&t<.08)){const r=[.040,.027,.016][niv]*(.65+R()*.7)*(1-.45*t);coussin(px+(R()-.5)*.02,py+(R()-.5)*.02,pz+.008,r,an,1.15+R()*.75);}
      if(niv<2){const pas=niv?.05:.066,nb=Math.round(s/pas)||1;for(let k=0;k<nb;k++)for(const cote of[-1,1]){if(niv===0&&t<.10)continue;const q=(k+.3+R()*.4)/nb,L=niv===0?(.50*Math.pow(1-t,.75)*smooth(-.12,.22,t)+.07)*(.8+R()*.35):(.145*(1-t)+.03)*(.7+R()*.6);brin(lerp(px,X,q),lerp(py,Y,q),pz-.004,an+cote*(niv?.75:1.02-.25*t+(R()-.5)*.2),L,niv+1);}}
      px=X;py=Y;pz=Zz;an+=co*s/l+(R()-.5)*.09-(niv===1?Math.sign(Math.cos(an))*-.0:0);}};
  brin(.55,.015,0,Math.PI/2,2.12,0);console.log('A',(Date.now()-t0)/1000);brin(1.65,.015,0,Math.PI/2,2.05,0);console.log('B',(Date.now()-t0)/1000);
  // neige adoucie : deux flous qui ignorent le vide
  for(let p=0;p<3;p++)for(const o of[1,w]){const T=Float32Array.from(S);for(let i=o*3;i<w*h-o*3;i++){if(S[i]<-8)continue;let s=0,n=0;for(let k=-3;k<=3;k++){const v=S[i+k*o];if(v>-8){s+=v;n++;}else{s+=S[i]-.004*Math.abs(k);n++;}}T[i]=s/n;}S.set(T);}
  const A=new Uint8Array(w*h),Q=new Float32Array(w*h*3),NN=new Float32Array(w*h*3);let cn=0,ca=0;for(let i=0;i<w*h;i++){if(S[i]>Z[i]&&S[i]>-8){A[i]=1;cn++;ca++;const g=(o)=>{const a=S[i+o]>-8?S[i+o]:S[i]-.006,b=S[i-o]>-8?S[i-o]:S[i]-.006;return(a-b)*E/2;};const gx=g(1),gy=g(w),l=1/Math.hypot(gx,gy,1);NN[i*3]=-gx*l;NN[i*3+1]=-gy*l;NN[i*3+2]=1;Q[i*3]=.86;Q[i*3+1]=.89;Q[i*3+2]=.94;}
    else if(Z[i]>-8){A[i]=1;ca++;NN[i*3]=Nn[i*2];NN[i*3+1]=Nn[i*2+1];const om=S[Math.max(0,i-w*6-6)]>Z[i]?.6:1,gi=.10*R();Q[i*3]=C[i*3]*om+gi*.10;Q[i*3+1]=C[i*3+1]*om+gi*.11;Q[i*3+2]=C[i*3+2]*om+gi*.12;}}
  console.log('neige',(cn/ca).toFixed(2),'plein',(ca/w/h).toFixed(2));
  const n=1024,a=new Float32Array(n*n*8);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const o=(y*n+x)*8;for(let j=0;j<F;j++)for(let i=0;i<F;i++){const q=(y*F+j)*w+x*F+i;if(!A[q])continue;for(let k=0;k<3;k++){a[o+k]+=Q[q*3+k];a[o+4+k]+=NN[q*3+k];}a[o+3]++;}if(a[o+3])for(const k of[0,1,2,4,5,6])a[o+k]/=a[o+3];a[o+7]=a[o+3]?1:0;a[o+3]/=F*F;}
  // couleur prolongée hors des contours (évite les liserés)
  for(let p=0;p<24;p++){const l=[];for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){const o=(y*n+x)*8;if(a[o+7])continue;let s=[0,0,0,0,0,0],c=0;for(const d of[-8,8,-n*8,n*8])if(a[o+d+7]){c++;for(let k=0;k<3;k++){s[k]+=a[o+d+k];s[k+3]+=a[o+d+4+k];}}if(c)l.push([o,s.map(v=>v/c)]);}for(const[o,s]of l){for(let k=0;k<3;k++){a[o+k]=s[k];a[o+4+k]=s[k+3];}a[o+7]=1;}}
  const o1=new Uint8Array(n*n*4),o2=new Uint8Array(n*n*3),sr=v=>Math.pow(clamp(v),1/2.2)*255;for(let i=0;i<n*n;i++){const v=a[i*8+7];for(let k=0;k<3;k++)o1[i*4+k]=sr(v?a[i*8+k]:.3);o1[i*4+3]=a[i*8+3]*255;o2[i*3]=clamp(.5+a[i*8+4]*.5)*255;o2[i*3+1]=clamp(.5+a[i*8+5]*.5)*255;o2[i*3+2]=(v?a[i*8+6]:.5)*255;}
  png(TMP+'branche.png',n,n,4,o1);png(TMP+'branche-n.png',n,n,3,o2);}
if(quoi==='bouffee'){ // quatre nuages de poudre : pente (rg), creux (b), densité (a)
  const n=256,o=new Uint8Array(n*2*n*2*4);const b3=(x,y,z,s)=>{const k=Math.floor(z),t=z-k,u=t*t*(3-2*t);return lerp(bruit(x,y,s+k*31),bruit(x,y,s+(k+1)*31),u);};
  for(let q=0;q<4;q++){const f=(x,y,z)=>{const r=Math.hypot(x,y,z);if(r>1)return 0;let e=0,a=.5,k=2.3;for(let i=0;i<5;i++){e+=a*Math.abs(2*b3(x*k+9,y*k+q*7,z*k+5,q*400+i*50)-1);a*=.52;k*=2.05;}return clamp((.80-r+(.42-e)*.95)*3.2);};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=(x+.5)/n*2-1,Y=1-(y+.5)/n*2;let T=1,gx=0,gy=0,w=0,pr=0;const m=26;for(let i=0;i<m;i++){const z=1-(i+.5)/m*2;if(X*X+Y*Y+z*z>1)continue;const d=f(X,Y,z);if(d<.01)continue;const a=1-Math.exp(-d*.42),k=T*a;if(k>.004){const e=.07;gx+=(f(X-e,Y,z)-f(X+e,Y,z))*k;gy+=(f(X,Y-e,z)-f(X,Y+e,z))*k;}pr+=k*z;w+=k;T*=1-a;if(T<.02)break;}
      const i=(((q>>1)*n+y)*n*2+(q&1)*n+x)*4,al=1-T;const nx=w?gx/w:0,ny=w?gy/w:0;o[i]=clamp(.5+nx*.55+X*.18)*255;o[i+1]=clamp(.5+ny*.55+Y*.18)*255;o[i+2]=clamp(w?.55+pr/w*.6:.5)*255;o[i+3]=al*smooth(1,.8,Math.hypot(X,Y))*255;}}
  png(TMP+'bouffee.png',n*2,n*2,4,o);}
if(quoi==='ecorce'){const n=512,H=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,w=(fbm(u*4,v*4,3,1,4)-.5)*.5;const r=Math.abs(2*fbm(u*12+w*2,v*3,4,12,0)-1),k=Math.abs(2*bruit((u+w*.1)*14,v*5+w*3,30,0)-1);H[y*n+x]=(smooth(0,.35,k)*.6+r*.6)*smooth(0,.06,Math.min(u,1-u))+fbm(u*60,v*30,2,44)*.12;}
  const a=new Uint8Array(n*n*3),b=new Uint8Array(n*n*3);pentes(H,n,n,14,14,(i,p,q)=>{const h=clamp(H[i]);for(let k=0;k<3;k++)a[i*3+k]=Math.pow(lerp([.030,.022,.017][k],[.17,.125,.095][k],h),1/2.2)*255;b[i*3]=clamp(.5-p*.6)*255;b[i*3+1]=clamp(.5+q*.6)*255;b[i*3+2]=225;});png(TMP+'ecorce.png',n,n,3,a);png(TMP+'ecorce-n.png',n,n,3,b);}
console.log(quoi,(Date.now()-t0)/1000,'s');
