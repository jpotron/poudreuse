// Ciel, lumière, montagnes lointaines, neige qui tombe : tout ce qui fait l'ambiance
import * as THREE from 'three';
import {V,lerp,amorti,fbm,MOBILE,LEGER,texBruit} from './outils.js';

const C=h=>new THREE.Color(h);
export const AMBIANCES={
  soleil:{nom:'Grand soleil',haut:C(0x1c5cb4),milieu:C(0x69a6e2),bas:C(0xc4dbf0),dir:V(.62,.5,-.62).normalize(),cs:C(0xfff0d6),is:3.3,hs:C(0xa9ccff),hb:C(0xd5e4f5),ih:1.3,nuages:.42,etoiles:0,aurore:0,neige:0,fog:.00150,expo:.98},
  couchant:{nom:'Soleil couchant',haut:C(0x2c3f86),milieu:C(0xc9789a),bas:C(0xf5b083),dir:V(-.5,.2,-.84).normalize(),cs:C(0xffa763),is:3.4,hs:C(0x8f93d8),hb:C(0xe0a9a8),ih:.95,nuages:.55,etoiles:.12,aurore:0,neige:.12,fog:.00165,expo:1},
  tempete:{nom:'Tempête de neige',haut:C(0x76879a),milieu:C(0x9aa9b8),bas:C(0xb6c2cd),dir:V(.4,.75,-.5).normalize(),cs:C(0xdfe8f2),is:.95,hs:C(0xb4c4d6),hb:C(0xc6d0da),ih:1.75,nuages:1,etoiles:0,aurore:0,neige:1,fog:.0052,expo:.9},
  nuit:{nom:'Nuit polaire',haut:C(0x030716),milieu:C(0x0b1a3a),bas:C(0x1c3558),dir:V(.45,.6,-.66).normalize(),cs:C(0xa9c4ff),is:1.35,hs:C(0x4b74b8),hb:C(0x33507a),ih:.95,nuages:.1,etoiles:1,aurore:1,neige:.15,fog:.00185,expo:1.15},
};
export const ORDRE=['soleil','couchant','nuit','tempete'];

export function creerCiel(scene,renderer){
  const A=AMBIANCES.soleil,e={};// état courant, mélangé vers la cible
  for(const k in A)if(k!=='nom')e[k]=A[k].clone?A[k].clone():A[k];
  let cible=A;
  const U={t:{value:0},haut:{value:e.haut},milieu:{value:e.milieu},bas:{value:e.bas},dir:{value:e.dir},cs:{value:e.cs},nuages:{value:0},etoiles:{value:0},aurore:{value:0}};
  const ciel=new THREE.Mesh(new THREE.SphereGeometry(4200,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,
    vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float t,nuages,etoiles,aurore;uniform vec3 haut,milieu,bas,dir,cs;varying vec3 vD;
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
      vec3 c=mix(bas,milieu,smoothstep(0.,.22,y));c=mix(c,haut,smoothstep(.12,.75,y));
      float s=max(dot(d,dir),0.);
      if(etoiles>.01&&d.y>0.){vec3 q=d*170.;vec3 ip=floor(q);float r=h2(ip.xy+ip.z*17.3);vec3 f=fract(q)-.5;
        float st=step(.985,r)*smoothstep(.28,.0,length(f))*(.6+.4*sin(t*2.+r*900.));c+=st*etoiles*vec3(1.3,1.4,1.7)*smoothstep(0.,.25,y);}
      if(aurore>.01&&d.y>.03){vec2 p=d.xz/(d.y+.35);float a=0.;vec3 ac=vec3(0.);
        for(int i=0;i<${LEGER?9:16};i++){float f=float(i)/${LEGER?9:16}.;vec2 q=p*(1.+f*.55);float n=fb(q*.9+vec2(t*.012,t*.02));float b=pow(1.-abs(2.*n-1.),18.);
          b*=.55+.45*sin(q.x*9.+n*22.+t*.7);ac+=b*exp(-f*2.4)*mix(vec3(.08,1.,.45),vec3(.55,.2,1.),f);}
        c+=ac*aurore*${LEGER?'.27':'.16'}*smoothstep(.03,.3,d.y);}
      c+=cs*(pow(s,900.)*14.+pow(s,60.)*.35+pow(s,8.)*.16)*(1.-nuages*.75);
      if(d.y>.01){vec2 p=d.xz/(d.y+.12)*.9+vec2(t*.006,0.);float n=fb(p*1.6);float k=smoothstep(.62-nuages*.42,.95-nuages*.3,n);
        vec3 cc=mix(bas,cs,.35+.4*fb(p*3.+3.))*(.75+.5*s);c=mix(c,cc,k*smoothstep(.01,.2,d.y)*.85*step(.02,nuages));}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  ciel.renderOrder=2;ciel.frustumCulled=false;scene.add(ciel);// dessiné en dernier : seulement là où rien ne le cache
  // qualité rapide : le ciel est calculé en petit, puis étiré sur le fond
  let petitCiel=null;if(LEGER){const sc=new THREE.Scene();scene.remove(ciel);sc.add(ciel);const rt=new THREE.WebGLRenderTarget(320,200,{type:THREE.HalfFloatType,depthBuffer:false}),c2=new THREE.PerspectiveCamera();
    const fond=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthWrite:false,fog:false,uniforms:{m:{value:rt.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,.99999,1.);}',fragmentShader:`uniform sampler2D m;varying vec2 u;void main(){gl_FragColor=texture2D(m,u);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));fond.renderOrder=2;fond.frustumCulled=false;scene.add(fond);petitCiel=cam=>{c2.copy(cam);ciel.position.copy(cam.position);const a=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.render(sc,c2);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=a;};}

  // --- chaîne de montagnes à l'horizon, les pieds dans une mer de nuages
  const NA=LEGER?480:900,NR=LEGER?36:64,pos=[],roc=[],idx=[];
  const haut=(a,r)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;let k=0,am=1,f=.0012,pr=1;for(let i=0;i<7;i++){let q=1-Math.abs(2*fbm(x*f+40+i*7,z*f-20,1)-1);q*=q;k+=am*q*pr;pr=Math.min(1,q*1.6);am*=.5;f*=2.05;}
    const env=Math.sin(Math.PI*Math.min(1,(r-1500)/2300));return -430+(k/1.7)*980*env*(.45+.9*fbm(Math.cos(a)*2.4+5,Math.sin(a)*2.4+5,2));};
  for(let j=0;j<=NR;j++)for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2,r=1500+j/NR*2300;pos.push(Math.cos(a)*r,haut(a%(Math.PI*2),r),Math.sin(a)*r);
    if(i<NA&&j<NR){const p=j*(NA+1)+i;idx.push(p,p+1,p+NA+1,p+1,p+NA+2,p+NA+1);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const monts=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:false,uniforms:{...U,bruitT:{value:LEGER?texBruit():null},brume:{value:0},force:{value:1}},
    vertexShader:`varying vec3 vN,vP;void main(){vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 bas,milieu,haut,dir,cs;uniform float brume,force;varying vec3 vN,vP;
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    ${LEGER?'uniform sampler2D bruitT;float n2(vec2 p){return texture2D(bruitT,p*.06).r;}':'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}'}
    void main(){vec3 n=normalize(vN);if(n.y<0.)n=-n;float b=n2(vP.xz*.02)*.5+n2(vP.xz*.06+vP.y*.02)*.5;
      n=normalize(n+vec3(b-.5,0.,n2(vP.zx*.03)-.5)*.5);
      float r=smoothstep(.66,.46,n.y+b*.3-.12);vec3 alb=mix(vec3(.9,.94,1.),vec3(.2,.2,.23),r);
      float l=max(dot(n,dir),0.);vec3 c=alb*(cs*l*force*.36+mix(milieu,haut,.35)*.55);
      float k=1.-exp(-length(vP.xz)*.00016);k=max(k,smoothstep(110.,-260.,vP.y));k=max(k,brume);
      c=mix(c,bas,k);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  monts.renderOrder=1;monts.frustumCulled=false;scene.add(monts);

  // --- lumières
  const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,3);scene.add(sun,sun.target);
  sun.castShadow=true;const sm=LEGER?1024:2048;sun.shadow.mapSize.set(sm,sm);
  const D=LEGER?42:75;Object.assign(sun.shadow.camera,{left:-D,right:D,top:D,bottom:-D,near:10,far:520});sun.shadow.bias=-.0005;sun.shadow.normalBias=.35;sun.shadow.radius=2.5;
  scene.fog=new THREE.FogExp2(0xffffff,.0015);

  // --- flocons : une boîte qui suit la caméra
  const N=LEGER?1800:5200,B=46,fp=new Float32Array(N*3),fr=new Float32Array(N);
  for(let i=0;i<N;i++){fp[i*3]=Math.random()*B;fp[i*3+1]=Math.random()*B;fp[i*3+2]=Math.random()*B;fr[i]=Math.random();}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(fp,3));fg.setAttribute('r',new THREE.BufferAttribute(fr,1));
  const FU={dec:{value:V()},q:{value:0},pr:{value:1},col:{value:C(0xffffff)}};
  const flocons=new THREE.Points(fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:FU,
    vertexShader:`attribute float r;uniform vec3 dec;uniform float q,pr;varying float a;void main(){vec3 p=mod(position+dec,${B}.)-${B/2}.;
      a=step(r,q)*smoothstep(${B/2}.,12.,length(p));vec4 m=viewMatrix*vec4(cameraPosition+p,1.);gl_Position=projectionMatrix*m;gl_PointSize=a<=0.?0.:clamp(pr*(16.+22.*r)/max(-m.z,.6),1.,13.*pr);}`,
    fragmentShader:`uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,smoothstep(.5,.1,d)*a*.85);
      #include <colorspace_fragment>
    }`}));flocons.frustumCulled=false;flocons.renderOrder=20;scene.add(flocons);
  const vent=V(),dec=V(),camAv=V();

  return{etat:e,sun,U,petitCiel,
    choisir(k,net){cible=AMBIANCES[k];if(net)this.maj(0,null,null,true);},
    maj(dt,cam,cibleOmbre,net){const k=net?1:1-Math.exp(-dt*.45);
      for(const n in e){if(e[n].isColor)e[n].lerp(cible[n],k);else if(e[n].isVector3)e[n].lerp(cible[n],k).normalize();else e[n]=lerp(e[n],cible[n],k);}
      U.t.value+=dt;U.nuages.value=e.nuages;U.etoiles.value=e.etoiles;U.aurore.value=e.aurore;
      monts.material.uniforms.brume.value=Math.min(1,Math.max(0,(e.fog-.0022)/.0022));monts.material.uniforms.force.value=e.is;
      hemi.color.copy(e.hs);hemi.groundColor.copy(e.hb);hemi.intensity=e.ih;sun.color.copy(e.cs);sun.intensity=e.is;
      scene.fog.color.copy(e.bas);scene.fog.density=e.fog;renderer.toneMappingExposure=e.expo;
      FU.q.value=e.neige;FU.pr.value=renderer.getPixelRatio();FU.col.value.copy(e.hb).lerp(C(0xffffff),.5);
      if(cam){ciel.position.copy(cam.position);monts.position.set(cam.position.x,cam.position.y,cam.position.z);
        // les flocons restent fixes dans le monde pendant que la caméra avance, plus le vent
        dec.sub(cam.position).add(camAv);camAv.copy(cam.position);vent.set(2.5+e.neige*9*Math.sin(U.t.value*.3+1),-2.2-e.neige*4,1.5);dec.addScaledVector(vent,dt);
        dec.set(((dec.x%4600)+4600)%4600,((dec.y%4600)+4600)%4600,((dec.z%4600)+4600)%4600);FU.dec.value.copy(dec);}
      if(cibleOmbre){const p=D*2/sm*8;const c=cibleOmbre;const cx=Math.round(c.x/p)*p,cy=Math.round(c.y/p)*p,cz=Math.round(c.z/p)*p;
        sun.target.position.set(cx,cy,cz);sun.position.set(cx,cy,cz).addScaledVector(e.dir,260);}
    }};
}
