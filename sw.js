// Permet d'installer Poudreuse et d'y jouer sans Internet après une première visite.
// La page et le code : réseau d'abord (mises à jour). Images et bibliothèque : copie locale d'abord.
// Changer VERSION quand assets/ ou lib/ changent. Ne touche qu'à ses propres caches (Envol partage le même site).
const VERSION='poudreuse-v1';
const FICHIERS=["./","index.html","manifest.webmanifest","icones/icone-192.png","js/ciel.js","js/corps.js","js/jeu.js","js/monde.js","js/outils.js","js/sons.js","assets/bois.jpg","assets/neige-n.jpg","assets/roche-n.jpg","assets/roche.jpg","lib/three/build/three.module.js","lib/three/examples/jsm/postprocessing/EffectComposer.js","lib/three/examples/jsm/postprocessing/MaskPass.js","lib/three/examples/jsm/postprocessing/OutputPass.js","lib/three/examples/jsm/postprocessing/Pass.js","lib/three/examples/jsm/postprocessing/RenderPass.js","lib/three/examples/jsm/postprocessing/ShaderPass.js","lib/three/examples/jsm/postprocessing/UnrealBloomPass.js","lib/three/examples/jsm/shaders/CopyShader.js","lib/three/examples/jsm/shaders/LuminosityHighPassShader.js","lib/three/examples/jsm/shaders/OutputShader.js","lib/three/examples/jsm/utils/BufferGeometryUtils.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FICHIERS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('poudreuse-')&&n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  const reseau=o=>fetch(r,o).then(p=>{if(p.ok){const q=p.clone();caches.open(VERSION).then(c=>c.put(r,q));}return p;}),local=()=>caches.open(VERSION).then(c=>c.match(r,{ignoreSearch:true}));
  if(/\/(lib|assets|icones)\//.test(u.pathname))e.respondWith(local().then(h=>h||reseau()));
  else e.respondWith(reseau(r.mode==='navigate'?undefined:{cache:'no-cache'}).catch(()=>local().then(h=>h||caches.open(VERSION).then(c=>c.match('index.html')))));});
