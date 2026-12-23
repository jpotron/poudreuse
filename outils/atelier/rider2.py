# Snowboardeur, étape 2 : casque et masque, version légère, cuisson des plis, coutures et export.
# usage : blender -b --python rider2.py -- <dossier>
import bpy, bmesh, sys, os, math, time, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1]; T0 = time.time(); RES = 1024
def top(n): print('CHRONO', n, round(time.time() - T0, 1), 's', flush=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT, 'rider1.blend')); J = {k: [Vector(a) for a in v] for k, v in json.load(open(os.path.join(OUT, 'joints.json'))).items()}
D = bpy.data.objects; col = bpy.context.collection
def actif(o):
    bpy.ops.object.select_all(action='DESELECT'); o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active = o
def mod(o, t, **k):
    actif(o); m = o.modifiers.new('m', t)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
def nouveau(nom, bm):
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); o = D.new(nom, me); col.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    return o
# --- veste : ourlet remonté, plis parasites adoucis (ventre, bas du dos)
bm = bmesh.new(); bm.from_mesh(D['veste'].data); r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .775), plane_no=(0, 0, -1), clear_outer=True)
try: bmesh.ops.bridge_loops(bm, edges=[e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
except Exception as ex: print('OURLET', ex)
for z0, z1, xx, av, n in ((.99, 1.12, .075, True, 40), (.82, .95, .045, False, 40)):
    l = [v for v in bm.verts if z0 < v.co.z < z1 and abs(v.co.x) < xx and (v.co.y < 0) == av]; print('LISSE', len(l))
    for i in range(n): bmesh.ops.smooth_vert(bm, verts=l, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.to_mesh(D['veste'].data); bm.free()
corps = D['corps']; hz = J['head'][0].z; tz = max(v.co.z for v in corps.data.vertices)
# --- tête seule
tete = corps.copy(); tete.data = corps.data.copy(); tete.name = 'tete'; col.objects.link(tete); bm = bmesh.new(); bm.from_mesh(tete.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < J['neck_01'][0].z - .02 or abs(v.co.x) > .16], context='VERTS'); bm.to_mesh(tete.data); bm.free()
pts = [v.co.copy() for v in tete.data.vertices if v.co.z > hz - .02]; yF = min(p.y for p in pts); yB = max(p.y for p in pts); xM = max(p.x for p in pts); zO = tz - .118; print('TETE', yF, yB, xM, tz, 'yeux', zO)
c = Vector((0, (yF + yB) / 2 + .008, tz - .10)); b2 = bmesh.new()
for p in pts: b2.verts.new(p)
bmesh.ops.convex_hull(b2, input=b2.verts); bvh = BVHTree.FromBMesh(b2)
def rayon(d, dep=0.):
    h = bvh.ray_cast(c + d * .5, -d); return ((h[0] - c).length if h[0] else .1) + dep
# --- casque : coque autour du crâne, découpée devant le visage, avec aérations
def bas_casque(p):   # hauteur du bord selon l'avant / l'arrière
    t = (p.y - yF) / (yB - yF); return zO + .040 if t < .22 else zO + .040 - .098 * min(1, (t - .22) / .20) ** .8 if t < .62 else zO - .058 + .012 * (t - .62) / .38
bm = bmesh.new(); NU, NV = 72, 40; gr = []
for j in range(NV + 1):
    th = math.pi * .74 * j / NV; l = []
    for i in range(NU):
        a = i / NU * 2 * math.pi; d = Vector((math.sin(th) * math.sin(a), -math.sin(th) * math.cos(a), math.cos(th))); r = rayon(d, .021 + .004 * max(0, d.y)); p = c + d * r; p.x *= .97
        z0 = bas_casque(p)
        if p.z < z0: p.z = z0 + (p.z - z0) * .06
        l.append(bm.verts.new(p))
    gr.append(l)
for j in range(NV):
    for i in range(NU):
        q = [gr[j][i], gr[j + 1][i], gr[j + 1][(i + 1) % NU], gr[j][(i + 1) % NU]]
        if all(v.co.z <= bas_casque(v.co) + .0005 for v in q): continue
        try: bm.faces.new(q)
        except ValueError: pass
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); casque = nouveau('casque', bm)
mod(casque, 'SMOOTH', factor=.5, iterations=5); mod(casque, 'SOLIDIFY', thickness=.013, offset=-1); mod(casque, 'BEVEL', width=.003, segments=2, limit_method='ANGLE'); mod(casque, 'SUBSURF', levels=1)
aer = []
for s in (-1, 1):
    for y0, x0, L in ((-.045, .030, .030), (.005, .034, .032), (.055, .032, .028), (-.020, .068, .024), (.035, .070, .024)): aer.append((s * x0, c.y + y0, L))
def fente(p):   # 1 au fond d'une aération
    if p.z < c.z + .035: return 0
    m = 0
    for x, y, L in aer:
        u = abs(p.y - y) / L; w = abs(p.x - x - (p.y - y) * .12 * np.sign(x)) / .0075; m = max(m, max(0, min(1, (1.25 - max(u, w)) * 4)))
    return m
NC = [v.normal.copy() for v in casque.data.vertices]   # lues une seule fois : sinon Blender les recalcule à chaque point
for v, vn in zip(casque.data.vertices, NC):
    f = fente(v.co); v.co -= vn * .0075 * f
    v.co += vn * .0022 * math.exp(-((abs(v.co.x) - .050 - .1 * (v.co.z - c.z)) / .004) ** 2) * (v.co.z > c.z)
cq = BVHTree.FromObject(casque, bpy.context.evaluated_depsgraph_get()); top('casque')
# --- masque : écran bombé, monture, sangle
ry = (c.y - yF) + .022; rx = xM + .012
def pm(a, h, e):   # point du masque : angle, hauteur, épaisseur
    b = 1 - .5 * (h / .05) ** 2 * .10; return Vector(((rx + e) * math.sin(a) * b, c.y - (ry + e) * math.cos(a) * b, zO + h - .003))
AM = 1.13; haut = lambda a: .0385 - .010 * (a / AM) ** 4; bas = lambda a: -.0365 + .0175 * math.exp(-(a / .17) ** 2) + .012 * (a / AM) ** 4
def bande(nom, f, na, nh, ferme=False):
    bm = bmesh.new(); g = [[bm.verts.new(f(i / na, j / nh)) for j in range(nh + 1)] for i in range(na + 1)]
    for i in range(na):
        for j in range(nh): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return nouveau(nom, bm)
def ecran(u, v):
    a = (u * 2 - 1) * AM * .955; h = bas(a) + .0035 + (haut(a) - bas(a) - .007) * v; return pm(a, h, .004)
verre = bande('verre', ecran, 40, 12); n = verre.data.polygons[len(verre.data.polygons) // 2]
if n.normal.y > 0: verre.data.flip_normals()
bm = bmesh.new(); prof = [(-.004, -.024), (.0035, -.020), (.0045, .000), (.0025, .0065), (-.0045, .0055), (-.0055, .000), (-.006, -.022)]; NA = 56; an = []
for i in range(NA * 2):   # monture : un profil promené autour de l'écran
    u = i / NA; k = u % 1; a = (k * 2 - 1) * AM * (1 if u < 1 else -1); a = max(-AM, min(AM, a)); up = u < 1; h = haut(a) if up else bas(a); s = 1 if up else -1; an.append([bm.verts.new(pm(a, h + s * p[0], p[1] + .002)) for p in prof])
for i in range(len(an)):
    for j in range(len(prof)): bm.faces.new((an[i][j], an[(i + 1) % len(an)][j], an[(i + 1) % len(an)][(j + 1) % len(prof)], an[i][(j + 1) % len(prof)]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); mont = nouveau('monture', bm); mod(mont, 'SUBSURF', levels=1)
def sangle(u, v):
    a = 1.02 + (2 * math.pi - 2.04) * u; h = (v - .5) * .036 + .004 * math.sin(math.pi * u); d = Vector((math.sin(a), -math.cos(a), 0)); o = Vector((0, c.y, zO + h + .006)); r = cq.ray_cast(o + d * .4, -d); p = r[0] if r[0] else o + d * .1; k = min(1, min(u, 1 - u) * 14); q = pm(a if a < math.pi else a - 2 * math.pi, h, .0); return q.lerp(p + d * .0035, k)
sang = bande('sangle', sangle, 72, 4); mod(sang, 'SOLIDIFY', thickness=.004, offset=0)
# oreillettes
def boule(nom, ce, ra):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1)
    for v in bm.verts: v.co = Vector((v.co.x * ra[0], v.co.y * ra[1], v.co.z * ra[2])) + ce
    return nouveau(nom, bm)
ore = [boule('oreille_' + str(s), Vector((s * (xM - .004), c.y + .012, zO - .052)), (.020, .036, .044)) for s in (-1, 1)]
top('masque')
# --- pièces : (objets fins, numéro de matière, triangles visés, os)
K = dict(veste=0, pant=2, noir=3, casque=4, gants=5, bottes=6, verre=7, peau=9)
PIECES = [('veste', K['veste'], 3600, None), ('pantalon', K['pant'], 2700, None), ('botte_l', K['bottes'], 620, 11), ('botte_r', K['bottes'], 620, 12), ('gant_l', K['gants'], 760, 5), ('gant_r', K['gants'], 760, 6), ('tete', K['peau'], 900, 2), ('casque', K['casque'], 1300, 2), ('verre', K['verre'], 420, 2), ('monture', K['noir'], 560, 2), ('sangle', K['noir'], 320, 2), ('oreille_-1', K['noir'], 90, 2), ('oreille_1', K['noir'], 90, 2)]
def ntri(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
low = {}
for nom, k, but, os_ in PIECES:
    o = D[nom]; o.hide_render = False; o.modifiers.clear(); q = o.copy(); q.data = o.data.copy(); q.name = 'L_' + nom; col.objects.link(q)
    if nom in ('veste', 'pantalon'): mod(o, 'SUBSURF', levels=1)
    if nom == 'tete':   # le dessus du crâne est caché par le casque
        bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > zO + .050], context='VERTS'); bm.to_mesh(q.data); bm.free()
    n = ntri(q)
    if n > but: mod(q, 'DECIMATE', ratio=but / n, use_collapse_triangulate=True)
    mod(q, 'TRIANGULATE')
    for p in q.data.polygons: p.use_smooth = True
    while q.data.uv_layers: q.data.uv_layers.remove(q.data.uv_layers[0])
    q.data.uv_layers.new(name='UV'); low[nom] = q; print('LEGER', nom, n, '->', ntri(q))
for o in D:
    if o.type == 'MESH' and o.name not in [p[0] for p in PIECES] and not o.name.startswith('L_'): o.hide_render = True
# --- dépliage
for q in low.values(): actif(q); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT')
for q in low.values(): q.select_set(True)
bpy.context.view_layer.objects.active = low['veste']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
for n, f in (('tete', 1.3), ('verre', .8), ('casque', 1.2), ('monture', 1.2)):
    a = np.empty(len(low[n].data.loops) * 2, np.float32); u = low[n].data.uv_layers[0].data; u.foreach_get('uv', a); u.foreach_set('uv', a * f)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.0035, scale=True); bpy.ops.object.mode_set(mode='OBJECT'); top('dépliage')
# --- cuissons
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.bake.margin = 5; sc.render.bake.use_clear = False; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .22
im = {n: bpy.data.images.new(n, RES, RES, alpha=False, float_buffer=True) for n in ('nor', 'ao', 'pos', 'id')}
for n, i in im.items(): i.colorspace_settings.name = 'Non-Color'; i.generated_color = (.5, .5, 1, 1) if n == 'nor' else (1, 1, 1, 1) if n == 'ao' else (0, 0, 0, 1)
hm = bpy.data.materials.new('haut'); hm.use_nodes = True
for nom, k, but, os_ in PIECES: D[nom].data.materials.clear(); D[nom].data.materials.append(hm)
for idx, (nom, k, but, os_) in enumerate(PIECES):
    q = low[nom]; m = bpy.data.materials.new('L_' + nom); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = t; q.data.materials.clear(); q.data.materials.append(m)
    for o in low.values(): o.hide_render = o is not q
    for n, ty, sm in (('nor', 'NORMAL', 1), ('ao', 'AO', 14), ('pos', 'POSITION', 1)):
        t.image = im[n]; sc.cycles.samples = sm; bpy.ops.object.select_all(action='DESELECT'); q.hide_set(False); q.select_set(True); bpy.context.view_layer.objects.active = q
        if n == 'pos': bpy.ops.object.bake(type=ty)
        else: D[nom].select_set(True); bpy.ops.object.bake(type=ty, use_selected_to_active=True, cage_extrusion=.012, max_ray_distance=.035)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = ((idx + 1) / 16,) * 3 + (1,); nt.links.new(em.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0]); t.image = im['id']; sc.cycles.samples = 1
    bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.bake(type='EMIT')
top('cuissons')
A = {}
for n, i in im.items(): p = np.empty(RES * RES * 4, np.float32); i.pixels.foreach_get(p); A[n] = p.reshape(RES, RES, 4)
np.savez_compressed(os.path.join(OUT, 'rider_cuisson.npz'), **{n: a[..., :3].astype(np.float32) for n, a in A.items()}, zO=zO, c=np.array(c), aer=np.array(aer))
# --- jeu entre la veste et le pantalon : le pantalon est rentré sous la veste, l'ourlet s'évase un peu
q = low['pantalon']; bm = bmesh.new(); bm.from_mesh(q.data); bm.normal_update(); nn = {v: v.normal.copy() for v in bm.verts}
for v in bm.verts: v.co -= nn[v] * .016 * max(0, min(1, (v.co.z - .74) / .06))
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .965], context='VERTS'); bm.to_mesh(q.data); bm.free()
for v in low['veste'].data.vertices:
    k = max(0, min(1, (.95 - v.co.z) / .17))
    if abs(v.co.x) < .30: v.co.x *= 1 + .10 * k; v.co.y = (v.co.y - .02) * (1 + .13 * k) + .02
# --- export
BN = {'pelvis': 0, 'spine_01': 1, 'spine_02': 1, 'spine_03': 1, 'clavicle_l': 1, 'clavicle_r': 1, 'neck_01': 2, 'head': 2, 'upperarm_l': 3, 'upperarm_r': 4, 'lowerarm_l': 5, 'lowerarm_r': 6, 'thigh_l': 7, 'thigh_r': 8, 'calf_l': 9, 'calf_r': 10, 'foot_l': 11, 'foot_r': 12, 'ball_l': 11, 'ball_r': 12}
def os_de(n):
    n = n.lower()
    if n in BN: return BN[n]
    for f in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'):
        if n.startswith(f): return 5 if n.endswith('_l') else 6
    return None
CV = lambda v: (v.x, v.z, -v.y); zb = min(v.co.z for v in D['botte_l'].data.vertices); S, I = [], []; an_z = J['foot_l'][0].z
for nom, k, but, os_ in PIECES:
    q = low[nom]; me = q.data; me.calc_loop_triangles(); me.calc_tangents(uvmap='UV'); g = {x.index: os_de(x.name) for x in q.vertex_groups}; uv = me.uv_layers[0].data; W = []
    for v in me.vertices:
        if nom.startswith('botte'):
            t = max(0, min(1, (v.co.z - an_z - .03) / .10)); w = {os_: 1 - t, os_ - 2: t}
        elif os_ is not None and nom != 'tete': w = {os_: 1.}
        else:
            w = {}
            for x in v.groups:
                b = g.get(x.group)
                if b is not None and x.weight > .001: w[b] = w.get(b, 0) + x.weight
        if nom == 'veste' and v.co.z < .99 and abs(v.co.x) < .32:   # le bas de la veste suit les cuisses, surtout devant
            k = min(1, (.99 - v.co.z) / .19); k = k * k * (3 - 2 * k) * (.88 if v.co.y < 0 else .50); a = max(0, min(1, v.co.x / .13 + .5)); a = a * a * (3 - 2 * a); w = {b: x * (1 - k) for b, x in w.items() if b not in (7, 8)}; s = sum(w.values()) or 1; w = {b: x / s * (1 - k) for b, x in w.items()}; w[7] = k * a; w[8] = k * (1 - a)
        l = sorted(w.items(), key=lambda x: -x[1])[:4] or [(1, 1.)]; s = sum(x[1] for x in l); e = [round(x[1] / s * 255) for x in l]; e[0] += 255 - sum(e); W.append(([x[0] for x in l] + [0] * 4)[:4] + (e + [0] * 4)[:4])
    vu = {}
    for lt in me.loop_triangles:
        for li in lt.loops:
            l = me.loops[li]; vi = l.vertex_index; u = uv[li].uv; key = (vi, round(u.x * 8192), round(u.y * 8192), round(l.normal.x * 24), round(l.normal.y * 24), round(l.normal.z * 24)); i = vu.get(key)
            if i is None: i = vu[key] = len(S); S.append((CV(me.vertices[vi].co), CV(l.normal), k, CV(l.tangent), l.bitangent_sign, u.x, 1 - u.y, W[vi]))
            I.append(i)
b = np.zeros(len(S), dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('t', 'i1', 4), ('uv', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)])
for i, (p, n, k, t, sg, u, v, w) in enumerate(S): b[i] = (p, tuple(round(x * 127) for x in n) + (k,), tuple(round(x * 127) for x in t) + (int(sg * 127),), (round(min(1, max(0, u)) * 65535), round(min(1, max(0, v)) * 65535)), w[:4], w[4:])
AS = os.path.join(OUT, '..', '..', '..', 'assets'); open(os.path.join(AS, 'rider.bin'), 'wb').write(b.tobytes() + np.array(I, '<u2').tobytes())
json.dump(dict(nv=len(S), ni=len(I), cheville=an_z - zb, os={n: [round(x, 4) for x in CV(J[n][0])] for n in ('pelvis', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_l', 'ball_r')}), open(os.path.join(AS, 'rider.json'), 'w'))
print('EXPORT', len(S), 'sommets', len(I) // 3, 'triangles'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'rider2.blend')); top('fin')
