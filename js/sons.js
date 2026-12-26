// Tous les sons sont fabriqués en direct : vent, carre, barre, avalanche, loup, musique.
let C,G,GM,b0,br,V1,V2,CA,BA,AV,muet=false,musique=true,pas=0,tProch=0,intens=0,minut=null;
const cl=(v,a,b)=>v<a?a:v>b?b:v;
function tampon(s,brun){const b=new AudioBuffer({numberOfChannels:1,length:44100*s,sampleRate:44100}),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=brun?(l+.02*w)/1.02:l*.5+w*.5;d[i]=brun?l*3.5:l;}return b;}
function boucle(buf,type,f,q){const s=C.createBufferSource();s.buffer=buf;s.loop=true;const F=C.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(F).connect(g).connect(G);s.start();return{g:g.gain,f:F.frequency};}
const vers=(p,v,k=.08)=>p.setTargetAtTime(v,C.currentTime,k);
function note(f0,f1,d,vol,type='sine',t=C.currentTime,dest=G,att=.008){const o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(dest);o.start(t);o.stop(t+d+.03);}
function souffle(type,f0,f1,d,vol,q=.8,t=C.currentTime,dest=G){const s=C.createBufferSource(),F=C.createBiquadFilter(),g=C.createGain();s.buffer=b0;F.type=type;F.Q.value=q;F.frequency.setValueAtTime(f0,t);F.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(F).connect(g).connect(dest);s.start(t,Math.random()*2);s.stop(t+d+.02);}
// petite boucle électro : basse, batterie, arpège ; s'épaissit avec la vitesse
const GR=[[45,[57,60,64,69]],[41,[57,60,65,69]],[48,[55,60,64,67]],[43,[55,59,62,67]]],hz=m=>440*2**((m-69)/12);
function planifier(){if(!C||C.state!=='running')return;const D=60/116/4;if(tProch<C.currentTime)tProch=C.currentTime+.05;while(tProch<C.currentTime+.2){const t=tProch,s=pas%16,[ba,ac]=GR[(pas>>4)%4];
    if(musique){if(s%8===0||(intens>.5&&s===10))note(130,42,.22,.55,'sine',t,GM);if(s%8===4&&intens>.2)souffle('highpass',1400,900,.16,.2,.7,t,GM);if(intens>.35&&s%2===0)souffle('highpass',7500,7000,.04,s%4===2?.13:.06,.7,t,GM);
      if([0,3,6,8,11,14].includes(s))note(hz(ba-12),hz(ba-12),.24,.2,'triangle',t,GM);
      const n=ac[(pas*3+(pas>>3))%4]+(s%4===2?12:0);if(intens>.08||s%4===0)note(hz(n),hz(n),.3,.035+.03*intens,'triangle',t,GM);
      if(s===0)for(const n of ac)note(hz(n-12),hz(n-12),D*17,.022,'sawtooth',t,GM,.4);}
    pas++;tProch+=D;}}
export const sons={
  preparer(){try{b0=tampon(3);br=tampon(4,true);}catch(e){}},// bruits fabriqués pendant le chargement, pour un départ sans accroc
  init(){try{if(C){C.resume();return;}C=new(window.AudioContext||window.webkitAudioContext)();G=C.createGain();G.gain.value=muet?0:.8;const k=C.createDynamicsCompressor();G.connect(k).connect(C.destination);
      const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;GM=C.createGain();GM.gain.value=.55;GM.connect(lp).connect(G);
      if(!b0)sons.preparer();V1=boucle(b0,'bandpass',300,.5);V2=boucle(b0,'bandpass',1400,1);CA=boucle(b0,'highpass',2200,.6);BA=boucle(b0,'bandpass',3100,9);AV=boucle(br,'lowpass',160,.5);minut=setInterval(planifier,60);}catch(e){C=null;}},
  maj(v,etat,carre,aval,ral){if(!C)return;const k=cl(v/34,0,1.2);intens=k;vers(V1.g,.03+k*k*.5+(etat==='air'?.12*k:0));vers(V1.f,(200+k*520)*ral);vers(V2.g,k*k*k*.16);vers(V2.f,(900+k*1500)*ral);
    vers(CA.g,etat==='sol'?.02+k*.045+carre*k*.32:0,.04);vers(CA.f,1500+carre*1800);vers(BA.g,etat==='rail'?.55:0,.02);vers(BA.f,(2300+k*1400)*ral);vers(AV.g,aval*2.6,.2);vers(AV.f,90+aval*260,.2);},
  silence(){if(!C)return;for(const x of[V1,V2,CA,BA,AV])vers(x.g,0,.2);intens=0;},
  saut(p){if(C){souffle('bandpass',500,1500+p*900,.22,.45);note(180,320,.12,.12,'triangle');}},
  reception(f){if(C){note(95,38,.22,.35+f*.6);souffle('lowpass',1800,300,.28,.4+f*.6);}},
  barre(){if(C){for(const f of[1860,2790,4310])note(f,f*.98,.35,.07,'triangle');souffle('highpass',3000,2500,.08,.4);}},
  chute(){if(C){note(110,28,.5,.9);souffle('lowpass',1400,140,.8,1.2);}},
  figure(n){if(C)[0,4,7,12,16].slice(0,3+Math.min(2,n)).forEach((k,i)=>note(hz(72+k+Math.min(n,5)),hz(72+k+Math.min(n,5)),.42,.11,'triangle',C.currentTime+i*.065));},
  bip(d){if(C){note(d?1040:520,d?1040:520,d?.55:.16,.16,'square');if(d)note(1560,1560,.5,.05,'triangle');}},
  porte(){if(C){note(1320,1760,.10,.07,'triangle');}},
  double(){if(C)[0,7].forEach((k,i)=>note(hz(76+k),hz(76+k),.22,.07,'triangle',C.currentTime+i*.07));},
  arrivee(p){if(!C)return;const n=p===1?[0,4,7,12,7,12,16]:p<4?[0,4,7,12]:[0,3,7];n.forEach((k,i)=>{note(hz(67+k),hz(67+k),.5,.13,'triangle',C.currentTime+i*.12);note(hz(55+k),hz(55+k),.5,.07,'sawtooth',C.currentTime+i*.12);});souffle('bandpass',900,1500,2.2,.5,.4);},
  rase(){if(C)souffle('bandpass',2600,500,.28,.7,1.4);},
  loup(){if(!C)return;const t=C.currentTime,g=C.createGain(),F=C.createBiquadFilter();F.type='bandpass';F.frequency.value=620;F.Q.value=1.1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.42,t+.5);g.gain.setValueAtTime(.42,t+1.7);g.gain.exponentialRampToValueAtTime(.001,t+3.1);F.connect(g).connect(G);
    const d=C.createDelay(1),r=C.createGain();d.delayTime.value=.37;r.gain.value=.38;g.connect(d).connect(r).connect(d);r.connect(G);setTimeout(()=>{try{r.disconnect();d.disconnect();}catch(e){}},8000);
    const vib=C.createOscillator(),vg=C.createGain();vib.frequency.value=5.2;vg.gain.value=5;vib.connect(vg);vib.start(t);vib.stop(t+3.2);
    for(const[m,a]of[[1,.6],[2,.28],[3,.12]]){const o=C.createOscillator(),q=C.createGain();q.gain.value=a;o.type=m===1?'triangle':'sine';o.frequency.setValueAtTime(260*m,t);o.frequency.exponentialRampToValueAtTime(470*m,t+.55);o.frequency.setValueAtTime(470*m,t+1.3);o.frequency.exponentialRampToValueAtTime(430*m,t+2);o.frequency.exponentialRampToValueAtTime(250*m,t+3.1);vg.connect(o.frequency);o.connect(q).connect(F);o.start(t);o.stop(t+3.2);}},
  alarme(){if(C){note(70,40,1.6,.9,'sawtooth');souffle('lowpass',120,500,2.4,1.6);}},
  basculerMusique(){musique=!musique;return musique;},
  muet(m){muet=m;if(C)G.gain.setTargetAtTime(m?0:.8,C.currentTime,.05);},
  pause(p){if(C)p?C.suspend():C.resume();}
};
