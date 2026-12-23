// Banc de test hors de l'application : pilote Edge en arrière-plan.
// usage : node outils/banc.mjs "<adresse>" LxH étape… ; une étape = du JavaScript à exécuter, ou photo:<fichier.jpg>, ou attendre:<ms>
// REEL=1 : cadence normale de l'écran (60 images par seconde), à utiliser pour chercher les saccades
import{spawn}from'node:child_process';import fs from'node:fs';import os from'node:os';import path from'node:path';
const[adr,ta,...et]=process.argv.slice(2),[w,h]=ta.split('x').map(Number),prof=fs.mkdtempSync(path.join(os.tmpdir(),'banc-')),port=9300+Math.floor(Math.random()*500);
const p=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${prof}`,`--window-size=${w},${h}`,'--no-first-run','--mute-audio',...(process.env.REEL?[]:['--disable-frame-rate-limit','--disable-gpu-vsync']),'--hide-scrollbars','--disable-extensions',...(process.env.PLUS||'').split(' ').filter(Boolean),'about:blank'],{stdio:'ignore'});
const dodo=ms=>new Promise(r=>setTimeout(r,ms));let code=0;const garde=setTimeout(()=>{console.log('TROP LONG');p.kill();process.exit(2);},(+process.env.MAX||80)*1000);
try{let c;for(let i=0;i<60&&!c;i++){await dodo(150);try{c=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page');}catch{}}
  const s=new WebSocket(c.webSocketDebuggerUrl);await new Promise(r=>s.onopen=r);let n=0;const att=new Map();s.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){att.get(m.id)?.(m);att.delete(m.id);}else if(m.method==='Runtime.exceptionThrown')console.log('ERREUR',(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text).slice(0,600));else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')console.log('JOURNAL',m.params.entry.text.slice(0,200),m.params.entry.url||'');};
  const env=(method,params={})=>new Promise(r=>{att.set(++n,r);s.send(JSON.stringify({id:n,method,params}));});
  await env('Runtime.enable');await env('Log.enable');await env('Page.enable');await env('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:+process.env.DPR||1,mobile:!!process.env.MOB});if(process.env.MOB)await env('Emulation.setTouchEmulationEnabled',{enabled:true});await env('Page.navigate',{url:adr});
  for(const e of et){const t=Date.now();if(e.startsWith('attendre:')){await dodo(+e.slice(9));continue;}
    if(e.startsWith('photo:')){const r=await env('Page.captureScreenshot',{format:'jpeg',quality:88});fs.writeFileSync(e.slice(6),Buffer.from(r.result.data,'base64'));console.log('PHOTO',e.slice(6));continue;}
    const r=await env('Runtime.evaluate',{expression:`(async()=>{${e.includes('return')?e:'return('+e+')'}})()`,awaitPromise:true,returnByValue:true});const x=r.result?.exceptionDetails;if(x){code=1;console.log('ÉCHEC',(x.exception?.description||x.text).slice(0,600));}else console.log(JSON.stringify(r.result.result.value),`(${Date.now()-t} ms)`);}
  s.close();}catch(e){console.log('PANNE',e.message);code=1;}
clearTimeout(garde);p.kill();await dodo(600);try{fs.rmSync(prof,{recursive:true,force:true,maxRetries:4,retryDelay:300});}catch{}process.exit(code);
