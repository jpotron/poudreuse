# Snowboardeur, étape 5 (sans Blender) : articulations des bras. À lancer après sac.py ; peut être relancé sans risque.
# usage : python3 bras.py     relit assets/rider.bin et partage les poids des bras entre plus d'os. Aucun sommet ne bouge.
#   19, 20 : deltoïde (suit le bras sans vriller)      21, 22 : bas de l'avant-bras (tourne avec la paume)      23, 24 : main (plie au poignet)
import json, os, numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', ''); j = json.load(open(A + 'rider.json')); nv, N = j['nv'], 25
T = np.dtype([('p', '<f4', 3), ('n', 'i1', 4), ('t', 'i1', 4), ('uv', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)]); b = open(A + 'rider.bin', 'rb').read(); S = np.frombuffer(b, T, nv).copy(); reste = b[nv * 32:]
P, K = S['p'].astype(float), S['n'][:, 3]; W = np.zeros((nv, N)); lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for c in range(4): np.add.at(W, (np.arange(nv), S['j'][:, c]), S['w'][:, c] / 255.)
W0 = W.copy()
for i in (0, 1):
    e, o, m = (np.array(j['os'][n + '_' + 'lr'[i]]) for n in ('upperarm', 'lowerarm', 'hand')); bras, av, delt, vri, main = 3 + i, 5 + i, 19 + i, 21 + i, 23 + i
    W[:, bras] += W[:, delt]; W[:, av] += W[:, vri] + W[:, main]; W[:, [delt, vri, main]] = 0
    a = (o - e) / np.linalg.norm(o - e); d = (m - o) / np.linalg.norm(m - o); t = (P - e) @ a; u = ((P - o) @ d) / np.linalg.norm(m - o); s = (P - m) @ d
    f = 1 - lis(.02, .18, t); W[:, delt] = W[:, bras] * f; W[:, bras] *= 1 - f
    g = lis(-.028, .022, s) * (K == 5); v = lis(.20, .92, u) * (1 - g); q = W[:, av].copy(); W[:, main] = q * g; W[:, vri] = q * v; W[:, av] = q * (1 - g - v)
ordre = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, ordre, 1); perdu = 1 - w.sum(1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
touche = np.abs(W - W0).max(1) > 1e-6; S['j'][touche] = ordre[touche]; S['w'][touche] = q[touche]
open(A + 'rider.bin', 'wb').write(S.tobytes() + reste); j['nos'] = N; json.dump(j, open(A + 'rider.json', 'w')); print('BRAS', int(touche.sum()), 'sommets repris, poids perdu au pire', perdu.max().round(3), {n: int((W[:, n] > .01).sum()) for n in range(3, N) if n in (3, 4, 5, 6, 19, 20, 21, 22, 23, 24)})
