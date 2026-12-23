# Snowboardeur, étape 3 : coutures, fermetures, poches, lacets, bandes de couleur, puis images WebP du jeu.
# usage : blender -b --python rider3.py      (après rider2.py)
import bpy, os, json, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); S = ICI + '/sortie/'; OUT = ICI + '/../../assets/'
Z = np.load(S + 'rider_cuisson.npz'); J = {k: np.array(v[0]) for k, v in json.load(open(S + 'joints.json')).items()}; N = Z['nor'].shape[0]
P = Z['pos'].astype(np.float64); X, Y, H3 = P[..., 0], P[..., 1], P[..., 2]; ID = np.rint(Z['id'][..., 0] * 16).astype(int); ao = Z['ao'][..., 0].astype(np.float64); zO = float(Z['zO']); c = Z['c']; aer = Z['aer']
lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
trait = lambda d, l: np.exp(-(d / l) ** 2)            # creux de largeur l autour de d = 0
AX = np.abs(X); av = Y < 0
def segment(a, b, sym=True):                          # position le long d'un os (0..1) et distance à l'axe, côté gauche replié sur le droit
    q = np.stack([AX if sym else X, Y, H3], -1); d = b - a; t = ((q - a) @ d) / (d @ d); r = q - a - t[..., None] * d; return t, np.linalg.norm(r, axis=-1), r
rng = np.random.default_rng(3)
def bruit(n):                                          # taches douces
    g = rng.random((n, n)); i = np.linspace(0, n - 1.001, N); k = i.astype(int); f = i - k; f = f * f * (3 - 2 * f); A = g[k] * (1 - f)[:, None] + g[k + 1] * f[:, None]; return A[:, k] * (1 - f) + A[:, k + 1] * f
R = np.zeros((N, N)); G = np.zeros((N, N)); B = .5 + (bruit(40) - .5) * .05 + (bruit(180) - .5) * .05 + (rng.random((N, N)) - .5) * .03; H = np.zeros((N, N))  # H : relief en mètres
def met(ma, w, m): ma[...] = np.where(m, np.maximum(ma, w), ma)
# --- veste
m = ID == 1; tb, db, rb = segment(J['upperarm_l'], J['lowerarm_l']); ta, da, ra = segment(J['lowerarm_l'], J['hand_l']); bras = (AX > .20) & (tb > .02) & (H3 < 1.44); bras &= np.minimum(db, da) < .13; avb = bras & (ta > 0); tronc = m & ~bras
ep = 1.300 + .05 * np.clip(AX / .2, 0, 1) - .035 * trait(X, .10) * av     # découpe d'épaule
met(R, lis(ep - .002, ep + .002, H3), tronc); met(R, 1 - lis(.40, .42, tb), m & bras & ~avb)
met(R, trait(ta - .58, .055) > .5, m & avb)
for d in (H3 - ep, H3 - ep - .009): H -= .0016 * trait(d, .0022) * tronc
H -= .0016 * trait((tb - .41) * .26, .0022) * (m & bras & ~avb)
G[...] = np.where(tronc & av, np.maximum(G, 1 - lis(.0055, .0075, AX)), G); H += .0022 * trait(X, .006) * (tronc & av); H += .0012 * np.sin(H3 * 2 * np.pi / .006) * trait(X, .003) * (tronc & av)
for w in (.021, .026): H -= .0013 * trait(AX - w, .0020) * (tronc & av)
for x0, z0, x1, z1 in ((.085, 1.085, .150, .930),):   # poches de côté, fermeture inclinée
    q = np.stack([AX - x0, H3 - z0], -1); d = np.array([x1 - x0, z1 - z0]); t = np.clip((q @ d) / (d @ d), 0, 1); e = np.linalg.norm(q - t[..., None] * d, axis=-1); met(G, 1 - lis(.0035, .0055, e), tronc & av); H -= .0018 * trait(e - .011, .0025) * (tronc & av)
e = np.hypot(X - .075, np.maximum(np.abs(H3 - 1.235) - .045, 0)); met(G, 1 - lis(.003, .005, e), tronc & av); H -= .0016 * trait(e - .010, .0024) * (tronc & av)
for z in (.800, .806): H -= .0013 * trait(H3 - z, .0020) * tronc
met(G, lis(.80, .815, ta), m & avb); H -= .002 * trait((ta - .80) * .26, .003) * (m & avb); H -= .0016 * trait((tb - .0) * .26, .0025) * (m & (AX > .15) & (H3 > 1.2))
# montagne au dos
u = X / .062; h = (H3 - 1.165) / .062; pic = np.maximum(1 - np.abs(u + .25) * 1.5, .62 - np.abs(u - .48) * 1.35); neige = pic - .42 + .10 * np.sin(u * 17); met(R, lis(0, .04, pic - h) * lis(0, .04, h) * (1 - .0 * neige), tronc & ~av & (H3 < 1.25))
met(G, lis(1.500, 1.504, H3), tronc & (AX < .13))
# --- pantalon
m = ID == 2; tc, dc, rc = segment(J['thigh_l'], J['calf_l']); tt, dt, rt = segment(J['calf_l'], J['foot_l']); haut = H3 > J['calf_l'][2]; yy = np.where(haut, rc[..., 1], rt[..., 1]); xx = np.where(haut, rc[..., 0], rt[..., 0]); ext = m & (xx > .02)
for w in (0, .006): H -= .0014 * trait(yy - w, .0020) * ext
H -= .0014 * trait(yy, .0022) * (m & (xx < -.02) & (H3 < .80))
bx = np.maximum(np.abs(yy - .008) - .058, np.abs(H3 - .665) - .068); H -= .0022 * trait(bx, .0030) * ext; H -= .0018 * trait(H3 - .700, .0028) * (ext & (bx < 0)); H += .0016 * lis(.004, -.004, bx) * ext
e = np.hypot(yy + .035, np.maximum(np.abs(H3 - .800) - .045, 0)); met(G, 1 - lis(.003, .005, e), ext)
for z in (.585, .440): H -= .0015 * trait(H3 - z - .02 * np.abs(xx) / .08, .0025) * (m & (yy < 0))
met(G, 1 - lis(.165, .17, H3), m); H -= .002 * trait(H3 - .168, .003) * m
# --- bottes
m = (ID == 3) | (ID == 4); ty, dy, ry = segment(J['foot_l'], J['ball_l']); dev = m & (Y < J['foot_l'][1] - .035); met(G, 1 - lis(.034, .037, H3), m); H -= .003 * trait(H3 - .036, .003) * m; met(G, lis(.300, .304, H3), m)
la = np.abs(AX - J['foot_l'][0] - .010); za = H3 + Y * .55; ll = dev & (la < .033) & (H3 > .055) & (H3 < .29); o = np.sin(za * 2 * np.pi / .030 + la * 40); H += .0030 * lis(.25, .9, o) * ll; B[...] = np.where(ll & (o > .45), .95, B); met(G, 1 - lis(.45, .6, o), ll & (la < .024))
for w in (.034,): H -= .002 * trait(la - w, .0025) * (dev & (H3 > .05))
H -= .0018 * trait(H3 - .15 - Y * .35, .0025) * (m & ~dev)
# --- gants
m = (ID == 5) | (ID == 6); met(R, trait(ta - .985, .035) > .5, m); H -= .0018 * trait((ta - 1.04) * .26, .0025) * m; B = np.where(m, B * (.80 + .4 * bruit(120)), B)
# --- visage : cache-cou jusque sous le nez
m = ID == 7; ln = zO - .049 + .010 * np.clip(AX / .06, 0, 1) - .02 * lis(-.06, .0, Y - c[1]); met(G, lis(.001, -.001, H3 - ln), m); H += .0016 * lis(.002, -.003, H3 - ln) * m; H += .0011 * np.sin((H3 + .15 * AX + .012 * np.sin(X * 60)) * 2 * np.pi / .016) * (m & (H3 < ln - .012)); B = np.where(m & (H3 > ln), .52 + .04 * (bruit(90) - .5) - .07 * trait(np.hypot(AX - .045, H3 - zO + .035), .02), B)
# --- casque
m = ID == 8; f = np.zeros((N, N))
for x, y, L in aer: u = np.abs(Y - y) / L; w = np.abs(X - x - (Y - y) * .12 * np.sign(x)) / .0075; f = np.maximum(f, np.clip((1.25 - np.maximum(u, w)) * 4, 0, 1))
met(G, f * (H3 > c[2] + .035), m); met(R, 1 - lis(.0085, .0100, np.abs(AX - .019)), m & (H3 > c[2] + .02)); yb = np.clip((Y - (c[1] - .11)) / .22, 0, 1); B = np.where(m, .5 + .03 * (bruit(60) - .5), B)
# --- masque et sangle
m = ID == 11; met(R, 1 - lis(.006, .0072, np.abs(H3 - zO - .010 - .004 * lis(-.05, .1, Y - c[1]))), m); H += .0005 * np.sin(H3 * 2 * np.pi / .0035) * m
# --- relief → normales, dans le repère de la texture
du = lambda a: (np.roll(a, -1, 1) - np.roll(a, 1, 1)) / 2
dv = lambda a: (np.roll(a, -1, 0) - np.roll(a, 1, 0)) / 2
tu = np.sqrt(sum(du(P[..., i]) ** 2 for i in range(3))); tv = np.sqrt(sum(dv(P[..., i]) ** 2 for i in range(3))); ok = (ID > 0) & (np.roll(ID, 1, 0) == ID) & (np.roll(ID, -1, 0) == ID) & (np.roll(ID, 1, 1) == ID) & (np.roll(ID, -1, 1) == ID) & (tu < .02) & (tv < .02)
n = Z['nor'].astype(np.float64) * 2 - 1; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); n = np.where((n[..., 2:3] < .15), np.array([0, 0, 1.]), n); gx = np.where(ok, du(H) / np.maximum(tu, 3e-4), 0); gy = np.where(ok, dv(H) / np.maximum(tv, 3e-4), 0); n[..., 0] -= np.clip(gx, -1.2, 1.2); n[..., 1] -= np.clip(gy, -1.2, 1.2); n /= np.linalg.norm(n, axis=-1, keepdims=True)
ao = np.clip(ao, 0, 1) ** .85; ao = np.where(ok, ao * np.clip(1 + (H < 0) * H * 140, .55, 1), ao)
def ecrit(nom, a, q):
    im = bpy.data.images.new(nom, N, N, alpha=False); im.alpha_mode = 'NONE'; im.colorspace_settings.name = 'Non-Color'; p = np.ones((N, N, 4), np.float32); p[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.filepath_raw = OUT + nom + '.webp'; im.save(quality=q); print('IMAGE', nom, os.path.getsize(im.filepath_raw) >> 10, 'Ko', flush=True)
print('PIECES', {int(i): int((ID == i).sum()) for i in np.unique(ID)}, 'texel', float(np.median(tu[ok])))
ecrit('rider-n', np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, ao]), 92); ecrit('rider-m', np.dstack([R, G, B]), 92)
