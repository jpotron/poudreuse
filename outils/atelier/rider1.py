# Snowboardeur, étape 1 : corps MPFB, chaussures, gants, puis veste et pantalon par simulation de tissu.
# usage : blender -b --python rider1.py -- <dossier>
import bpy, bmesh, sys, os, math, time, json
import numpy as np
from mathutils import Vector, Quaternion, Matrix, noise
from bl_ext.user_default.mpfb.services.humanservice import HumanService
OUT = sys.argv[sys.argv.index('--') + 1]; T0 = time.time()
def top(n): print('CHRONO', n, round(time.time() - T0, 1), 's', flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
info = HumanService._create_default_human_info_dict()
info['phenotype'].update(gender=.85, age=.5, muscle=.6, weight=.42, height=.55); info['phenotype']['race'] = dict(caucasian=.6, asian=.2, african=.2)
info.update(targets=[], eyes='', eyebrows='', eyelashes='', teeth='', hair='', skin_mhmat='middleage_caucasian_male/middleage_caucasian_male.mhmat', skin_material_type='ENHANCED', rig='game_engine', clothes=[], alternative_materials={})
st = HumanService.get_default_deserialization_settings(); st['subdiv_levels'] = 0
HumanService.deserialize_from_dict(info, st)
hu = bpy.data.objects['Human']; rig = bpy.data.objects['Human.rig']; top('corps')
bpy.context.view_layer.objects.active = rig
for pb in rig.pose.bones:   # doigts repliés
    n = pb.name; pb.rotation_mode = 'QUATERNION'
    for f, k in (('index', .8), ('middle', .85), ('ring', .9), ('pinky', .95)):
        if n.startswith(f):
            a = (.42, .8, .55)[int(n.split('_')[1]) - 1] * k; s = 1 if n.endswith('_l') else -1; b = rig.data.bones[n]; d = (b.tail_local - b.head_local).normalized()
            ax = d.cross(Vector((-s, 0, -.6)).normalized()).normalized(); pb.rotation_quaternion = Quaternion(b.matrix_local.to_3x3().inverted() @ ax, a)
bpy.context.view_layer.update()
J = {b.name.lower(): (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for b in rig.data.bones}
helpers = {g.index for g in hu.vertex_groups if 'helper' in g.name.lower() or 'joint' in g.name.lower()}
for m in list(hu.modifiers):
    if m.type in ('SUBSURF', 'MASK'): hu.modifiers.remove(m)
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(hu.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(hu.matrix_world)
C = bpy.data.objects.new('corps', me); bpy.context.collection.objects.link(C)
for g in hu.vertex_groups: C.vertex_groups.new(name=g.name)
bm = bmesh.new(); bm.from_mesh(me); dl = bm.verts.layers.deform.active
bmesh.ops.delete(bm, geom=[v for v in bm.verts if any(k in helpers and w > .5 for k, w in v[dl].items())], context='VERTS'); bm.to_mesh(me); bm.free()
hu.hide_render = True
P0 = lambda n: J[n][0]
print('JOINTS', {k: tuple(round(x, 3) for x in P0(k)) for k in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'ball_l')}, 'hauteur', max(v.co.z for v in me.vertices))
json.dump({k: [list(a), list(b)] for k, (a, b) in J.items()}, open(os.path.join(OUT, 'joints.json'), 'w'))
def actif(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def mod(o, t, **k):
    actif(o); m = o.modifiers.new('m', t)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
def lisse(o):
    for p in o.data.polygons: p.use_smooth = True
def axe(p, a, b): d = b - a; return (p - a).dot(d) / d.length_squared
def extrait(nom, garde, gonfle):
    o = C.copy(); o.data = C.data.copy(); o.name = nom; bpy.context.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not garde(v.co)], context='VERTS'); bm.normal_update()
    q = [(v, v.co + v.normal * gonfle(v.co)) for v in bm.verts]
    for v, p in q: v.co = p
    bm.to_mesh(o.data); bm.free(); return o
wr = {s: (P0('lowerarm_' + s), P0('hand_' + s)) for s in 'lr'}; an = {s: P0('foot_' + s) for s in 'lr'}
cote = lambda p: 'l' if p.x > 0 else 'r'
bras = lambda p: abs(p.x) > P0('upperarm_l').x + .02 and p.z > P0('thigh_l').z + .03 or abs(p.x) > .30
# --- chaussures : enveloppes convexes du pied et du bas de jambe, fondues ensemble
def bottes(s):
    pied = [v.co.copy() for v in C.data.vertices if cote(v.co) == s and not bras(v.co) and v.co.z < an[s].z + .02]; tige = [v.co.copy() for v in C.data.vertices if cote(v.co) == s and not bras(v.co) and an[s].z - .02 < v.co.z < an[s].z + .20]
    bm = bmesh.new()
    for pts, g in ((pied, .021), (tige, .026)):
        c = sum(pts, Vector()) / len(pts); b2 = bmesh.new()
        for p in pts: d = p - c; d.z *= .6; b2.verts.new(p + d.normalized() * g)
        r = bmesh.ops.convex_hull(b2, input=b2.verts); t = bpy.data.meshes.new('t'); bmesh.ops.delete(b2, geom=[v for v in b2.verts if not v.link_faces], context='VERTS'); b2.to_mesh(t); b2.free(); bm.from_mesh(t)
    m = bpy.data.meshes.new('botte_' + s); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('botte_' + s, m); bpy.context.collection.objects.link(o)
    mod(o, 'REMESH', mode='VOXEL', voxel_size=.007); mod(o, 'SMOOTH', factor=.6, iterations=9)
    zb = min(v.co.z for v in o.data.vertices); cy = an[s].y
    for v in o.data.vertices:   # semelle plate et débordante, bourrelets de tige
        z = v.co.z - zb
        if z < .032:
            k = .0045 if z < .026 else 0.; n = Vector((v.normal.x, v.normal.y, 0)); v.co += n * k; v.co.z = zb + (max(0, z - .012) * 1.6)
        for h in (.105, .165, .215): v.co += Vector((v.normal.x, v.normal.y, 0)) * -.0035 * math.exp(-((z - h) / .006) ** 2)
    mod(o, 'SMOOTH', factor=.4, iterations=1); lisse(o); return o
B = [bottes(s) for s in 'lr']; top('chaussures')
# --- gants : mains épaissies
def gant(s):
    a, b = wr[s]; o = extrait('gant_' + s, lambda p: bras(p) and cote(p) == s and axe(p, a, b) > .80, lambda p: .0055 + .010 * max(0, 1 - (axe(p, a, b) - .8) / .2))
    mod(o, 'SOLIDIFY', thickness=.004, offset=-1); mod(o, 'REMESH', mode='VOXEL', voxel_size=.0042); mod(o, 'SMOOTH', factor=.5, iterations=4); lisse(o); return o
G = [gant(s) for s in 'lr']; top('gants')
# --- vêtements
zc = P0('thigh_l').z; ze = P0('neck_01').z; crotch = zc - .09
def bord(o, choix, decal, n):   # prolonge un bord ouvert (bas de veste, col)
    bm = bmesh.new(); bm.from_mesh(o.data); e = [x for x in bm.edges if x.is_boundary and all(choix(v.co) for v in x.verts)]
    for i in range(n):
        r = bmesh.ops.extrude_edge_only(bm, edges=e)['geom']; vs = [g for g in r if isinstance(g, bmesh.types.BMVert)]; e = [g for g in r if isinstance(g, bmesh.types.BMEdge) and g.is_boundary]
        c = sum((v.co for v in vs), Vector()) / len(vs)
        for v in vs: v.co = decal(v.co, c, i)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
def tissu(nom, garde, gonfle, epingle, expansion, images, plis, graine, prolonge=None):
    o = extrait(nom, garde, gonfle); mod(o, 'LAPLACIANSMOOTH', iterations=9, lambda_factor=.2, use_volume_preserve=True)
    if prolonge: prolonge(o)
    mod(o, 'SUBSURF', levels=1, subdivision_type='CATMULL_CLARK')
    if len(o.data.vertices) < 9000: mod(o, 'SUBSURF', levels=1, subdivision_type='SIMPLE')
    print(nom, len(o.data.vertices), 'sommets')
    g = o.vertex_groups.new(name='epingle')
    for v in o.data.vertices:
        w = epingle(v.co)
        if w > 0: g.add([v.index], w, 'REPLACE')
        v.co += v.normal * .004 * noise.noise(v.co * 23 + Vector((graine, 0, 0)))
    actif(o); m = o.modifiers.new('tissu', 'CLOTH'); c = m.settings; c.quality = 5; c.mass = .35; c.tension_stiffness = c.compression_stiffness = 22; c.shear_stiffness = 9; c.bending_stiffness = plis; c.tension_damping = c.compression_damping = 9; c.air_damping = 2
    c.vertex_group_mass = 'epingle'; c.pin_stiffness = 1.; c.shrink_min = -expansion; c.shrink_max = -expansion; c.use_pressure = True; c.uniform_pressure_force = .55; c.effector_weights.gravity = .55
    k = m.collision_settings; k.distance_min = .006; k.collision_quality = 2; k.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = images
    sc = bpy.context.scene
    for f in range(1, images + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = n; sc.frame_set(1)
    mod(o, 'SMOOTH', factor=.35, iterations=1); lisse(o); top(nom); return o
for o in [C] + B:
    actif(o); o.modifiers.new('choc', 'COLLISION'); o.collision.thickness_outer = .004; o.collision.cloth_friction = 12
bas = {s: an[s].z + .075 for s in 'lr'}; taille = P0('spine_01').z + .03
def g_pant(p):
    if p.z > zc: return .012
    t = min(1, (zc - p.z) / (zc - bas['l'])); return .016 + .040 * t ** 1.6
pant = tissu('pantalon', lambda p: not bras(p) and bas['l'] < p.z < taille + .03, g_pant, lambda p: 1. if p.z > taille - .02 else .92 if p.z < bas['l'] + .022 else 0., .085, 38, .7, 3)
actif(pant); pant.modifiers.new('choc', 'COLLISION'); pant.collision.thickness_outer = .003
hem = zc - .02; HB = .125; HC = .055
def g_veste(p):
    if bras(p): t = max(0, min(1, axe(p, *wr[cote(p)]))); return .021 + .004 * math.sin(t * 3.1)
    return .024 + .026 * max(0, min(1, (zc + .16 - p.z) / .25))
def garde_v(p):
    if bras(p): return axe(p, *wr[cote(p)]) < .93
    return hem < p.z < ze + .03
def ep_v(p):
    if bras(p) and axe(p, *wr[cote(p)]) > .86: return 1.
    if not bras(p) and p.z < hem - HB + .035: return .85
    return 1. if p.z > ze + .03 and abs(p.x) < .13 else 0.
def allonge(o):
    def bas_(p, c, i): d = Vector((p.x - c.x, p.y - c.y, 0)); return Vector((p.x, p.y, p.z * .5 + (hem - HB * (i + 1) / 3) * .5)) + d.normalized() * .009
    def col_(p, c, i): d = Vector((p.x - c.x, p.y - c.y, 0)); return Vector((p.x, p.y - .004, p.z + HC / 2)) + d.normalized() * .003
    bord(o, lambda p: not bras(p) and p.z < hem + .06, bas_, 3); bord(o, lambda p: abs(p.x) < .14 and p.z > ze - .06, col_, 2)
veste = tissu('veste', garde_v, g_veste, ep_v, .115, 42, .4, 9, allonge)
for o in (C, pant, *B): 
    for m in list(o.modifiers): o.modifiers.remove(m)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'rider1.blend')); top('sauvé')
# --- aperçu
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12; sc.render.resolution_x = 420; sc.render.resolution_y = 760; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.4; l.angle = .05; lo = bpy.data.objects.new('s', l); lo.rotation_euler = (.9, .15, .7); bpy.context.collection.objects.link(lo)
for n, c in (('veste', (.7, .06, .02)), ('pantalon', (.05, .07, .1)), ('corps', (.6, .4, .3)), ('botte_l', (.03,) * 3), ('botte_r', (.03,) * 3), ('gant_l', (.04,) * 3), ('gant_r', (.04,) * 3)):
    m = bpy.data.materials.new(n); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*c, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .65; o = bpy.data.objects[n]; o.data.materials.clear(); o.data.materials.append(m)
rig.hide_render = True; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.95; bpy.context.collection.objects.link(cam); sc.camera = cam
for i, a in enumerate((25, 160)):
    r = math.radians(a); cam.location = (math.sin(r) * 5, -math.cos(r) * 5, 1.0); cam.rotation_euler = (math.pi / 2, 0, r); sc.render.filepath = os.path.join(OUT, f'rider1_{i}.png'); bpy.ops.render.render(write_still=True)
top('aperçu')
