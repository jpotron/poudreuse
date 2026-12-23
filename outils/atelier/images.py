# Convertit les images fabriquées en WebP pour le jeu. usage : blender -b --python images.py -- [noms…]
import bpy, sys, os, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); S = ICI + '/sortie/'; OUT = ICI + '/../../assets/'; ENV = 'E:/JM/Claude/Jeu balai magique/assets/textures/'; Q = sys.argv[sys.argv.index('--') + 1:]
def lit(f, w=0, h=0):
    im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'
    if im.alpha_mode != 'CHANNEL_PACKED': im.alpha_mode = 'CHANNEL_PACKED'
    if w: im.scale(w, h or w)
    w, h = im.size; p = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(p); bpy.data.images.remove(im); return p.reshape(h, w, 4)
def ecrit(n, a, q=90, alpha=False):
    h, w = a.shape[:2]; im = bpy.data.images.new(n, w, h, alpha=alpha); im.alpha_mode = 'CHANNEL_PACKED' if alpha else 'NONE'; im.colorspace_settings.name = 'Non-Color'; p = np.ones((h, w, 4), np.float32); p[..., :a.shape[2]] = np.clip(a, 0, 1)
    im.pixels.foreach_set(p.ravel()); im.file_format = 'WEBP'; im.filepath_raw = OUT + n + '.webp'; im.save(quality=q); print('IMAGE', n, w, h, os.path.getsize(im.filepath_raw) >> 10, 'Ko', flush=True)
veut = lambda n: not Q or n in Q
if veut('panos'):
    for a in ('soleil', 'couchant', 'nuit', 'tempete'): ecrit('pano-' + a, lit(S + f'pano-{a}.png')[..., :3], 97)
    ecrit('nuit-m', lit(S + 'pano-nuit.png', 1024, 256)[..., 3:4].repeat(3, 2), 80)
if veut('neige'): ecrit('neige', lit(S + 'neige.png')[..., :3], 90); ecrit('piste', lit(S + 'piste.png')[..., :3], 88)
if veut('branche'):
    a, b = lit(S + 'branche.png'), lit(S + 'branche-n.png'); ecrit('branche', a[..., :3], 88); ecrit('branche-n', np.dstack([b[..., :2], a[..., 3:4]]), 90)
if veut('bouffee'): ecrit('bouffee', lit(S + 'bouffee.png'), 90, True)
if veut('mat'):
    N = 1024
    def mat(i, col, nor, k=(1, 1, 1), sat=1, gris=None):
        c = col[..., :3].copy(); l = c.mean(2, keepdims=True); c = l + (c - l) * sat; c = c * np.array(k); ecrit(f'm{i}', c, 82); ecrit(f'm{i}n', nor[..., :3], 88)
    def arm(d, nor): r = lit(ENV + d + '/arm.jpg', N); return np.dstack([nor[..., :2], r[..., 1:2]])
    mat(0, lit(ENV + 'weathered_brown_planks/diff.jpg', N), arm('weathered_brown_planks', lit(ENV + 'weathered_brown_planks/nor.jpg', N)), (1.15, 1.08, 1.0))
    mat(1, lit(ENV + 'medieval_blocks_03/diff.jpg', N), arm('medieval_blocks_03', lit(ENV + 'medieval_blocks_03/nor.jpg', N)), sat=.55)
    rn = lit(ICI + '/roche-n.jpg', N); mat(2, lit(ICI + '/roche.jpg', N), np.dstack([rn[..., :2], np.full((N, N, 1), .85)]), (.95, .97, 1.0), sat=.25)
    mat(3, lit(S + 'ecorce.png', N), lit(S + 'ecorce-n.png', N))
