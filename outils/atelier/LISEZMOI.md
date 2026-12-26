# Atelier : fabrication des images et des modèles de Poudreuse
Le jeu n'utilise pas ce dossier : il lit seulement les fichiers déjà prêts dans `assets/`. Les résultats intermédiaires vont dans `sortie/` (non versionné).

| Pour refaire | Commande | Durée |
|---|---|---|
| Panoramas (soleil, couchant, nuit, tempete) | `node panorama.js relief`, puis `node panorama.js soleil`… | environ 3 min 30 chacun |
| Relief plus fin (ciel de soleil) | après `relief` : compiler `affine.c`, puis `./affine sortie/relief.bin sortie/relief2.bin` | une seconde |
| Gerbe de neige | compiler `gerbe.c`, sortie brute 1024x1024 RVBA à convertir en WebP | une seconde |
| Neige, piste, branche, bouffées | `node textures.js <nom>` | moins d'une minute |
| Conversion en WebP et matériaux | Blender, `images.py` | quelques secondes |
| Chalet proche, puis lointain | `node chalet.mjs`, puis `node chalet.mjs loin` | quelques secondes |
| Loup | `node loup.mjs` | quelques secondes |
| Snowboardeur | Blender, `rider1.py`, `rider2.py`, `rider3.py` dans cet ordre, puis effacer `rider-base.bin` | environ 2 min |
| Sac, bretelles, capuche, pantalon ample | `python3 sac.py` (sans Blender ; part de `rider-base.bin`) | quelques secondes |
| Articulations des bras (épaule, avant-bras, main) | `python3 bras.py`, toujours après `sac.py` (sans Blender ; peut être relancé) | une seconde |

Blender se lance ainsi : `blender -b --python rider2.py -- <dossier de sortie>`.
Panoramas : couleur codée en racine(c/9), 4096x1024, hauteur de -24 à 90 degrés.

À retenir : après un changement dans `assets/` ou `lib/`, augmenter `VERSION` dans `sw.js`. Ne jamais utiliser `textureLod` sur une carte d'ombre : cela fait planter le pilote des puces Intel HD 4000.
Mesures : `node outils/banc.mjs` (voir l'en-tête du fichier).
Contrôle des bras : `(await import('./outils/bras.js')).default(['ride','carveG'])` dans la console affiche le rider de près dans chaque posture. Les places des mains sont dans `POS` et `PA` (`js/jeu.js`) et `GRABS` (`js/corps.js`), comptées depuis l'épaule.
