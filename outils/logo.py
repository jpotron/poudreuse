# Icônes du jeu et de l'application à partir des trois photos prises par outils/logo.js (serrée, moyenne, large), en PNG carrés de 1024 px.
# usage : python3 outils/logo.py serree.png moyenne.png large.png
import sys, os, cv2, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'app-android', 'assets'); I = os.path.join(R, 'icones')
def eclat(im):   # un peu plus de lumière et de couleur : l'icône est petite et doit se lire de loin
    f = im.astype(np.float32) / 255; f = np.clip((f - .035) * 1.13, 0, 1); f = f ** .90; g = f.mean(2, keepdims=True); f = np.clip(g + (f - g) * 1.22, 0, 1); s = f * f * (3 - 2 * f); return np.clip((f * .62 + s * .38) * 255, 0, 255).astype(np.uint8)
def taille(im, n):   # réduction propre, puis netteté
    p = cv2.resize(im, (n, n), interpolation=cv2.INTER_AREA); b = cv2.GaussianBlur(p, (0, 0), .8); return cv2.addWeighted(p, 1.45, b, -.45, 0)
def arrondi(im, r):
    n = im.shape[0]; m = np.zeros((n * 4, n * 4), np.uint8); k = int(r * n * 4); cv2.rectangle(m, (k, 0), (n * 4 - k, n * 4), 255, -1); cv2.rectangle(m, (0, k), (n * 4, n * 4 - k), 255, -1)
    for x in (k, n * 4 - k):
        for y in (k, n * 4 - k): cv2.circle(m, (x, y), k, 255, -1)
    return np.dstack([im, cv2.resize(m, (n, n), interpolation=cv2.INTER_AREA)])
s, m, l = (eclat(cv2.imread(f)) for f in sys.argv[1:4]); w = lambda d, n, im: cv2.imwrite(os.path.join(d, n), im, [cv2.IMWRITE_PNG_COMPRESSION, 9])
w(I, 'icone-192.png', taille(s, 192)); w(I, 'icone-512.png', taille(s, 512)); w(I, 'icone-maskable-512.png', taille(m, 512)); w(A, 'icon.png', s); w(A, 'android-icon-foreground.png', l); w(A, 'splash-icon.png', arrondi(taille(s, 512), .22)); print('icônes faites')
