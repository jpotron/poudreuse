// Permet d'installer Poudreuse et d'y jouer sans Internet après une première visite.
// La page et le code : réseau d'abord (mises à jour). Images et bibliothèque : copie locale d'abord.
// Changer VERSION quand assets/ ou lib/ changent. Ne touche qu'à ses propres caches (Envol partage le même site).
const VERSION='poudreuse-v2';
const FICHIERS=["./","index.html","manifest.webmanifest","icones/icone-192.png","js/ciel.js","js/corps.js","js/jeu.js","js/monde.js","js/moteur.js","js/outils.js","js/shaders.js","js/sons.js","assets/bouffee.webp","assets/branche-n.webp","assets/branche.webp","assets/chalet-loin.bin","assets/chalet.bin","assets/loup.bin","assets/m0.webp","assets/m0n.webp","assets/m1.webp","assets/m1n.webp","assets/m2.webp","assets/m2n.webp","assets/m3.webp","assets/m3n.webp","assets/neige.webp","assets/nuit-m.webp","assets/pano-couchant.webp","assets/pano-nuit.webp","assets/pano-soleil.webp","assets/pano-tempete.webp","assets/piste.webp","assets/rider-m.webp","assets/rider-n.webp","assets/rider.bin","assets/rider.json","lib/three/build/three.module.js","lib/three/examples/jsm/utils/BufferGeometryUtils.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FICHIERS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('poudreuse-')&&n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  const reseau=o=>fetch(r,o).then(p=>{if(p.ok){const q=p.clone();caches.open(VERSION).then(c=>c.put(r,q));}return p;}),local=()=>caches.open(VERSION).then(c=>c.match(r,{ignoreSearch:true}));
  if(/\/(lib|assets|icones)\//.test(u.pathname))e.respondWith(local().then(h=>h||reseau()));
  else e.respondWith(reseau(r.mode==='navigate'?undefined:{cache:'no-cache'}).catch(()=>local().then(h=>h||caches.open(VERSION).then(c=>c.match('index.html')))));});
