# Poudreuse — snowboard : descente sans fin, courses et half-pipe

**Jouer : https://jpotron.github.io/poudreuse/** · sur ce PC : `Jouer.bat` (http://localhost:8780)

## Comment c'est fait
- `moteur/` : moteur 3D commun à tous les jeux (lumière, ombres, rayons, halos, passage à l'écran, réglage de la fluidité). **Ne pas modifier ici** : c'est une copie de `E:\JM\Claude\Moteur commun\moteur`. Corriger là-bas, puis `node outils/partage.mjs copie poudreuse`.
- `js/moteur.js`, `js/shaders.js` : ce qui est propre à ce jeu (neige, sapins en volume de près et en photo au loin, traces, personnages, rétroviseur).
- Accueil (`accueil`, `envol` dans `js/jeu.js`) : le rider dans son grand virage, presque arrêté dans le temps, arrière-plan flou (`profondeur` dans `js/moteur.js`) ; au départ, le temps repart et la caméra passe derrière lui.
- Grand virage (`grandVirage`, `poseVirage`, `souleve`) : à fond sur la carre, plus de 38 km/h. Poudre : `assets/gerbe.webp` ; grains et mottes : programme `motte` ; ombre au sol : programme `voile`.
- `js/ciel.js` : les quatre ambiances. `rendu` règle l'image de chacune (clarté, contraste, teintes, rayons).
- `js/cartes.js` : les trois pistes fixes. Une course = un tracé (`apex`), des pentes, des vagues, des bosses, des marches et une liste de `pieces` (`['tremplin', distance, côté, longueur, largeur, hauteur, couleur]`, `bloc`, `travers`, `porte`, `chalet`, `rail`, `dameuse`, `panneau`). Une pièce ne doit pas dépasser la limite d'un tronçon (tous les 120 m).
- `js/rivaux.js` : les cinq concurrents (tenue, `force`, `audace`, `soin`, `voie`) et leur façon de choisir une ligne. Dans `js/jeu.js`, `avec(concurrent, …)` leur fait suivre exactement les mêmes lois que le joueur. Seule différence : le joueur fonce (partout sauf dans la rampe) sans appuyer sur « avant » (`fonce`), pour que cette direction ne serve qu'au salto.
- Half-pipe (`pasPipe`, `envoler`, `recevoir`, `nomPipe` dans `js/jeu.js`) : le rider glisse sur la courbe du U ; au-dessus du bord, il retombe toujours dans la rampe. Médailles : `MEDAILLES`.
- `js/monde.js` montagne et obstacles · `js/corps.js` snowboardeur et loup · `js/jeu.js` partie, commandes, affichage · `js/sons.js`.
- three.js ne sert qu'aux calculs de formes ; il ne dessine rien.
- Quatre niveaux d'image (Légère, Moyenne, Belle, Ultra), choisis d'après la puce ; la finesse s'ajuste pendant la descente. Si le plus bas peine encore, le niveau du dessous est pris au lancement suivant.

## Contrôler après un changement (chacun moins d'une minute)
Lancer `node serveur.js`, puis :
- `sh outils/planche.sh index.html ultra essai` : seize vues, toujours les mêmes, dans `captures/` ; `REG="S.ton=[1,2,1.3,.5]"` devant pour essayer un réglage.
- `sh outils/gros.sh index.html ultra essai couchant foret` : une seule vue en grand.
- `sh outils/partie.sh ultra libre spin` : descente entière au pilote automatique.
- `outils/courses.js` (console du navigateur) : `courir('glacier')`, `courir('foret')` et `rampe()` jouent une épreuve entière en accéléré et rendent classement, chutes et anomalies ; `planche('foret',[80,300,1030])` montre la piste à ces distances.
- `sh outils/vitesse.sh index.html leger` : temps de la puce graphique, avec et sans chaque partie.

## Mise en ligne
Commit puis `git push` ; le site et l'application se mettent à jour seuls. Changer `VERSION` dans `sw.js` quand `assets/` ou `lib/` changent, ou quand un fichier s'ajoute. Fabrication des images et modèles : `outils/atelier/LISEZMOI.md`. Logo : photo prise dans le jeu (`outils/logo.js`), puis `outils/logo.py`.
