# Snowboardeur, étape 4 (sans Blender) : sac à dos, bretelles qui épousent la veste, capuche, bouts de sangle libres, pantalon plus large.
# usage : python3 sac.py     relit assets/rider.bin, enlève ce qu'une fabrication précédente aurait ajouté, puis ajoute les pièces. A besoin de numpy et scipy.
import json, os, numpy as np
from scipy.spatial import cKDTree
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', ''); BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rider-base.bin')
j = json.load(open(A + 'rider.json')); nv, ni = j.get('nv0', j['nv']), j.get('ni0', j['ni'])
if not os.path.exists(BASE): open(BASE, 'wb').write(open(A + 'rider.bin', 'rb').read())   # le corps d'origine, gardé tel quel
T = np.dtype([('p', '<f4', 3), ('n', 'i1', 4), ('t', 'i1', 4), ('uv', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)]); b = open(BASE, 'rb').read(); S = np.frombuffer(b, T, nv).copy(); I = np.frombuffer(b, '<u2', ni, nv * 32).reshape(-1, 3).copy()
K = S['n'][:, 3].copy(); P = S['p'].astype(float); N = S['n'][:, :3] / 127.; lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rng = np.random.default_rng(5)
# ---------- pantalon plus ample : cuisses et mollets gonflés, resserré à la taille et sur la botte
m = K == 2; y = P[m, 1]; amp = .024 * lis(.93, .72, y) * lis(.12, .24, y) * (.75 + .25 * np.sin(y * 24)); q = P[m]; cle = np.round(q, 4); _, inv = np.unique(cle, axis=0, return_inverse=True); inv = inv.ravel(); nm = np.zeros((inv.max() + 1, 3)); np.add.at(nm, inv, N[m]); nm /= np.linalg.norm(nm, axis=1, keepdims=True) + 1e-9
d = nm[inv]; int_ = np.clip(-np.sign(q[:, 0]) * d[:, 0], 0, 1); S['p'][m] = (q + d * (amp * (1 - .75 * int_ * lis(.55, .85, y)))[:, None]).astype('f4')   # l'entrejambe ne gonfle presque pas
# ---------- la veste comme support : lancer de rayons
tv = I[K[I[:, 0]] == 0]; poids = np.zeros((nv, 13));
for c in range(4): np.add.at(poids, (np.arange(nv), S['j'][:, c]), S['w'][:, c] / 255.)
bras = poids[:, 3:7].sum(1); G = P[tv].mean(1); ok = (bras[tv].mean(1) < .55) & ~((np.abs(G[:, 0]) > .215) & (G[:, 1] < 1.36)); tv = tv[ok]; V0, E1, E2 = P[tv[:, 0]], P[tv[:, 1]] - P[tv[:, 0]], P[tv[:, 2]] - P[tv[:, 0]]
def rayon(o, d):   # point de la veste le plus loin de l'axe dans la direction d (o : sur l'axe)
    d = d / np.linalg.norm(d); h = np.cross(d, E2); a = np.einsum('ij,ij->i', E1, h); a = np.where(np.abs(a) < 1e-12, 1e-12, a); s = o - V0; u = np.einsum('ij,ij->i', s, h) / a; q = np.cross(s, E1); v = q @ d / a; t = np.einsum('ij,ij->i', E2, q) / a; k = (u > -1e-4) & (v > -1e-4) & (u + v < 1.0002) & (t > .02); return t[k].max() if k.any() else np.nan
vm = np.unique(tv); arbre = cKDTree(P[vm])
def poids_pres(p, fixe=None):
    if fixe is not None: return np.array(list(fixe[0]) + [0] * (4 - len(fixe[0])), 'u1'), np.array(list(fixe[1]) + [0] * (4 - len(fixe[1])), 'u1')
    e, k = arbre.query(p, 6); w = (poids[vm[k]] / (e[:, None] + .004)).sum(0); o = np.argsort(-w)[:4]; w = w[o] / w[o].sum(); q = np.round(w * 255).astype(int); q[0] += 255 - q.sum(); return o.astype('u1'), q.astype('u1')
AS, AI = [], []; base = nv
def ajoute(pts, tri, mat, fixe=None):
    """pts (n,3), tri (m,3) : normales calculées ici, uv sur un coin neutre des images du corps"""
    global base; pts = np.asarray(pts, float); tri = np.asarray(tri, int)
    f = np.cross(pts[tri[:, 1]] - pts[tri[:, 0]], pts[tri[:, 2]] - pts[tri[:, 0]])
    _, iv = np.unique(np.round(pts, 5), axis=0, return_inverse=True); iv = iv.ravel(); nn = np.zeros((iv.max() + 1, 3))
    for c in range(3): np.add.at(nn, iv[tri[:, c]], f)
    n = nn[iv]
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; s = np.zeros(len(pts), T); s['p'] = pts; s['n'][:, :3] = np.round(n * 127); s['n'][:, 3] = mat; t = np.cross(n, [0, 1, .01]); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; s['t'][:, :3] = np.round(t * 127); s['t'][:, 3] = 127
    s['uv'] = np.round(np.array([1000 / 1024, 8 / 1024]) * 65535).astype(int)
    for i, p in enumerate(pts):
        f_ = fixe[i] if isinstance(fixe, list) else fixe; s['j'][i], s['w'][i] = poids_pres(p, f_)
    AS.append(s); AI.append(tri + base); base += len(pts)
NOIR, VESTE, SAC, GANT = 3, 0, 10, 5; DOS = ((1,), (255,))
# ---------- sac : plusieurs volumes arrondis, collés au dos
def coussin(c, r, e=.28, nu=26, nv_=16, forme=None):   # boîte arrondie (superellipsoïde) : centre, demi-tailles, rondeur
    u = np.linspace(-np.pi, np.pi, nu, endpoint=False); v = np.linspace(-np.pi / 2, np.pi / 2, nv_); sp = lambda a, k: np.sign(a) * np.abs(a) ** k; pts = [];
    for b_ in v:
        for a in u: pts.append([sp(np.cos(b_), e) * sp(np.cos(a), e), sp(np.sin(b_), e), sp(np.cos(b_), e) * sp(np.sin(a), e)])
    pts = np.array(pts) * r; pts = forme(pts) if forme else pts; pts = pts + c; tri = []
    for k in range(nv_ - 1):
        for i in range(nu): p, q = k * nu + i, k * nu + (i + 1) % nu; tri += [[p, p + nu, q], [q, p + nu, q + nu]]
    return pts, tri
dos = lambda y, x=0.: -rayon(np.array([x, y, .03]), np.array([0, 0, -1.])) + .03   # z du dos à cette hauteur
zd = np.array([dos(h) for h in np.linspace(1.02, 1.40, 9)]); zdos = float(np.median(zd)); print('dos', zd.round(3))
def corps_sac(p):   # plus étroit en haut, plus épais en bas, dos bombé, tissu un peu fripé
    h = (p[:, 1] / .225 + 1) / 2; p = p.copy(); p[:, 0] *= 1 - .20 * h ** 2; p[:, 2] = p[:, 2] * (1.10 - .32 * h) - .012 * np.sin(h * np.pi); p += (np.sin(p[:, [1, 2, 0]] * 46 + 1) * np.sin(p[:, [2, 0, 1]] * 38)) * .0032; return p
Z0 = zdos - .062
ajoute(*coussin([0, 1.205, Z0], [.140, .225, .066], .34, 34, 24, corps_sac), SAC, DOS)
ajoute(*coussin([0, 1.115, Z0 - .062], [.108, .100, .030], .42, 26, 14, lambda p: p + np.sin(p[:, [1, 0, 2]] * 60) * .002), SAC, DOS)                 # poche
ajoute(*coussin([0, 1.395, Z0 - .010], [.112, .036, .062], .55, 26, 12, lambda p: p + np.sin(p[:, [2, 0, 1]] * 55) * .0025), SAC, DOS)           # rabat
def ruban(ligne, normales, l, ep=.004, cotes=None):   # ruban : suite de points, normales, largeur ; bords arrondis
    L = np.asarray(ligne, float); NO = np.asarray(normales, float); D = np.gradient(L, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); NO -= D * np.einsum('ij,ij->i', NO, D)[:, None]; NO /= np.linalg.norm(NO, axis=1, keepdims=True); C = np.cross(D, NO); prof = [(-.5, -1.), (-.5, .55), (-.40, 1.), (0, 1.12), (.40, 1.), (.5, .55), (.5, -1.)]; l = np.broadcast_to(l, (len(L),)); pts = []; n = len(prof)
    for i in range(len(L)):
        for x, h in prof: pts.append(L[i] + C[i] * x * l[i] + NO[i] * h * ep)
    tri = []
    for i in range(len(L) - 1):
        for k in range(n): p, q = i * n + k, i * n + (k + 1) % n; tri += [[p, q, p + n], [q, q + n, p + n]]
    for o, s in ((0, 1), ((len(L) - 1) * n, -1)):
        for k in range(1, n - 1): tri.append([o, o + k + 1, o + k] if s > 0 else [o, o + k, o + k + 1])
    return np.array(pts), np.array(tri)
# deux sangles de serrage sur le sac, une fermeture claire, une poignée
for h in (1.26, 1.045):
    a = np.linspace(-.02, np.pi + .02, 22); w = .148 * (1 - .20 * ((h - .98) / .45) ** 2); li = np.stack([np.cos(a) * w, np.full(22, h), Z0 - np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .5 * (.074 if h > 1.2 else .096)], 1); ajoute(*ruban(li, np.stack([np.cos(a), 0 * a, -np.sin(a) * 1.3], 1), .020, .003), NOIR, DOS)
a = np.linspace(.1, np.pi - .1, 18); ajoute(*ruban(np.stack([np.cos(a) * .035, 1.432 + np.sin(a) * .030, np.full(18, zdos - .018)], 1), np.stack([np.cos(a), np.sin(a), 0 * a], 1), .016, .003), NOIR, DOS)
# ---------- bretelles : du haut du sac, par-dessus l'épaule, le long de la poitrine, puis sous le bras
def lisse(v, k=2.2):
    n = len(v); i = np.arange(n); w = np.exp(-((i[:, None] - i) / k) ** 2); return (w / w.sum(1, keepdims=True)) @ v
bas_devant = {}
for s in (1, -1):
    ori, dr = [], []
    for a in np.linspace(.18, 1, 26):    # par-dessus : angle depuis le dos (0) jusqu'à la poitrine (pi)
        f = a * np.pi * 1.02; x = s * (.088 + .024 * lis(.35, .60, a) * (1 - lis(.75, 1., a)) + .022 * lis(.70, 1., a)); ori.append([x, 1.27, .035]); dr.append([0, np.sin(f), -np.cos(f)])
    for a in np.linspace(.06, 1, 16):    # sous le bras : de la poitrine vers le côté et le dos
        t = a * 2.25; h = 1.27 - .02 - .145 * lis(0, .8, a) ; ori.append([s * .110 * (1 - lis(0, .7, a) * .75), h, .035]); dr.append([s * np.sin(t), 0, np.cos(t)])
    ori, dr = np.array(ori), np.array(dr); r = np.array([rayon(o, d) for o, d in zip(ori, dr)]); i = np.arange(len(r)); r = np.interp(i, i[~np.isnan(r)], r[~np.isnan(r)]); r = np.maximum(np.maximum(r, np.roll(r, 1)), np.roll(r, -1)); r = lisse(r, 1.6)
    li = ori + dr * (r + .010)[:, None]; li = np.stack([lisse(li[:, c], 1.5) for c in range(3)], 1); no = np.stack([lisse(dr[:, c], 1.8) for c in range(3)], 1); la = .050 - .030 * lis(.55, .74, i / len(r)); la[:3] = [.040, .044, .048]
    ajoute(*ruban(li, no, la, .0055), SAC); k = 26; bas_devant[s] = li[k + 1]; print('bretelle', s, li[0].round(3), li[12].round(3), li[26].round(3), li[-1].round(3))
    ajoute(*coussin(li[25] + no[25] * .010, [.017, .013, .005], .5, 14, 8), NOIR)          # boucle de réglage
# sangle de poitrine et sa boucle
xs = np.linspace(-.112, .112, 19); hp = 1.292; r = np.array([rayon(np.array([x, hp, .03]), np.array([0, 0, 1.])) for x in xs]); r = lisse(np.maximum(r, np.interp(xs, [-.112, 0, .112], [r[0], max(r) - .004, r[-1]])), 1.6); li = np.stack([xs, np.full(19, hp), r + .03 + .012], 1); ajoute(*ruban(li[::-1], np.stack([xs[::-1] * 1.5, 0 * xs, 0 * xs + 1], 1), .019, .003), NOIR)
ajoute(*coussin(li[9] + [0, 0, .006], [.024, .014, .006], .45, 18, 8), GANT)
# ---------- capuche repliée derrière la nuque
NU, NV = 40, 13; pts = []; cy, cz = 1.505, .020
for i in range(NU + 1):
    u = i / NU * 2 - 1; t = u * 2.62; der = lis(.98, .15, abs(u)); X, Zz = np.sin(t), -np.cos(t)          # t = 0 : derrière
    pl = 1 + .10 * np.sin(u * 17 + 1) * der + .06 * np.sin(u * 31) * der
    prof = [(.092, -.012), (.094, .022 + .020 * der), (.104, .044 + .030 * der), (.120 + .010 * der, .050 + .034 * der), (.134 + .030 * der, .040 + .026 * der), (.140 + .050 * der, .018 + .012 * der), (.139 + .056 * der, -.008 - .006 * der), (.134 + .052 * der, -.028 - .030 * der), (.126 + .036 * der, -.044 - .050 * der)]
    q = np.array(prof); q = np.stack([np.interp(np.linspace(0, len(q) - 1, NV), np.arange(len(q)), q[:, c]) for c in (0, 1)], 1); q = np.stack([lisse(q[:, c], .9) for c in (0, 1)], 1)
    fin = 1 - .86 * lis(.52, .98, abs(u))
    for k, (ra, h) in enumerate(q): h = .012 + (h - .012) * fin; ra = .092 + (ra - .092) * (pl if k > 3 else 1) * fin; av = 1 + .16 * lis(.45, 1., abs(u)); pts.append([X * ra * 1.02, cy + h + .006 * np.sin(u * 23 + k * .9) * der - .040 * lis(.55, 1., abs(u)), cz + Zz * ra * av])
tri = []
for i in range(NU):
    for k in range(NV - 1): p = i * (NV) + k; tri += [[p, p + NV, p + 1], [p + 1, p + NV, p + NV + 1]]
ajoute(pts, tri, VESTE, [((1, 2), (205, 50))] * len(pts))
# ---------- bouts de sangle libres : trois segments chacun, animés par le jeu (os 13 à 18)
LS = .078; ancres = []
for n, (an, l) in enumerate(((bas_devant[1] + [.006, -.006, .010], .019), (np.array([-.150, 1.045, Z0 - .02]), .019))):
    H = np.linspace(0, 3 * LS, 13); li = np.stack([np.full(13, an[0]), an[1] - H, np.full(13, an[2])], 1); p, t = ruban(li, np.tile([0, 0, 1.] if n == 0 else [-1., 0, 0], (13, 1)), l, .0022); fx = []
    for q in p:
        s = np.clip((an[1] - q[1]) / LS - .5, 0, 2); a = int(min(1, np.floor(s))); f = s - a; fx.append(((13 + n * 3 + a, 14 + n * 3 + a), (255 - int(round(f * 255)), int(round(f * 255)))))
    ajoute(p, t, NOIR, fx); ancres.append([round(float(v), 4) for v in an])
S2 = np.concatenate([S] + AS); I2 = np.concatenate([I] + AI).astype('<u2'); assert len(S2) < 65536
open(A + 'rider.bin', 'wb').write(S2.tobytes() + I2.tobytes()); j.update(nv0=nv, ni0=ni, nv=len(S2), ni=int(I2.size), ancres=ancres, segment=LS); json.dump(j, open(A + 'rider.json', 'w')); print('EXPORT', nv, '->', len(S2), 'sommets,', ni // 3, '->', I2.size // 3, 'triangles')
