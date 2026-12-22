# Builds the figures of `BodyProgress` (src/components/body-figures) from the MakeHuman base mesh, its shape targets and
# its rig, all CC0, as the MPFB extension for Blender ships them. None of MPFB's own code is used. By hand, only to change
# the figures: the files it writes are kept in the repository and nothing in the build or the tests runs this.
#   1. Download MPFB 2.0.18 (https://extensions.blender.org/add-ons/mpfb/), sha256 c075b3e9…, and unzip it.
#   2. pip install bpy==5.3.1 numpy scipy scikit-image pillow meshoptimizer
#   3. python3 scripts/body-figures.py <the unzipped folder>/data/ src/components/body-figures
# For each figure: mix the targets, pose the rig, take the face and the ears away, lay the clothes, bake how much light
# reaches each point, simplify to 13,000 triangles and pack (read back by `readBody` in body-progress-engine.ts).
import base64, ctypes as C, glob, gzip, json, math, os, sys, zlib
import bpy, meshoptimizer as mo, meshoptimizer.simplifier as _s, numpy as np, scipy.sparse as sp
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from multiprocessing import Pool
from PIL import Image, ImageDraw
from scipy.sparse.linalg import spsolve
from scipy.spatial import ConvexHull
from skimage.measure import approximate_polygon, find_contours
D, OUT = os.path.join(sys.argv[1], ''), sys.argv[2]

V=[];F=[];G=[];g=None
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l.split()[1]
    elif l.startswith('f '): F.append([int(t.split('/')[0])-1 for t in l.split()[1:]]); G.append(g)
V=np.array(V)
groups={}
for f,g in zip(F,G): groups.setdefault(g,set()).update(f)
body=[f for f,g in zip(F,G) if g=='body']
used=sorted({i for f in body for i in f}); remap={o:i for i,o in enumerate(used)}
bf=[[remap[i] for i in f] for f in body]
def tgt(p):
    d=np.zeros_like(V)
    for l in gzip.open(D+'targets/'+p+'.target.gz','rt'):
        s=l.split()
        if len(s)==4 and s[0][0]!='#': d[int(s[0])]+=[float(x) for x in s[1:]]
    return d
def shape(sex,muscle,weight,extra):
    # muscle, weight in [-1,1]: 0 is average
    v=V.copy()+tgt(f'macrodetails/caucasian-{sex}-young')
    def mix(x,n): return {('max' if x>0 else 'min')+n:abs(x),'average'+n:1-abs(x)}
    for m,a in mix(muscle,'muscle').items():
        for w,b in mix(weight,'weight').items():
            if a*b>0: v+=a*b*tgt(f'macrodetails/universal-{sex}-young-{m}-{w}')
    for p,k in extra.items(): v+=k*tgt(p)
    return v
rig=json.load(open(D+'rigs/standard/rig.game_engine.json'))
W=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
toB=lambda p:Vector((p[0],-p[2],p[1]))
def loc(v,e):
    if e['strategy']=='CUBE': return v[sorted(groups[e['cube_name']])].mean(0)
    if e['strategy']=='VERTEX': return v[e['vertex_index']]
    return v[e['vertex_indices']].mean(0)
def posed(v,pose):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    me=bpy.data.meshes.new('b'); me.from_pydata([toB(p) for p in v[used]],[],bf); me.update()
    ob=bpy.data.objects.new('b',me); bpy.context.collection.objects.link(ob)
    ad=bpy.data.armatures.new('a'); ao=bpy.data.objects.new('a',ad); bpy.context.collection.objects.link(ao)
    bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    for k,b in rig.items():
        e=ad.edit_bones.new(k); e.head=toB(loc(v,b['head'])); e.tail=toB(loc(v,b['tail']))
        if (e.head-e.tail).length<1e-4: e.tail=e.head+Vector((0,0,.1))
    for k,b in rig.items():
        if b['parent']: ad.edit_bones[k].parent=ad.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='POSE')
    for k,ws in W.items():
        vg=ob.vertex_groups.new(name=k)
        for i,w in ws:
            if i in remap: vg.add([remap[i]],w,'REPLACE')
    def aim(bn,d,amount=1):   # turn a bone so that it points along d
        pb=ao.pose.bones[bn]; cur=(pb.tail-pb.head).normalized(); q=cur.rotation_difference(Vector(d).normalized())
        ax,an=q.to_axis_angle(); spin(bn,ax,an*amount)
    def spin(bn,ax,an):
        pb=ao.pose.bones[bn]; h=pb.head.copy(); pb.matrix=Matrix.Translation(h)@Matrix.Rotation(an,4,ax)@Matrix.Translation(-h)@pb.matrix
        bpy.context.view_layer.update()
    pose(ao.pose.bones,aim,spin)
    m=ob.modifiers.new('a','ARMATURE'); m.object=ao; m.use_deform_preserve_volume=True
    c=ob.modifiers.new('c','CORRECTIVE_SMOOTH'); c.factor=.5; c.iterations=6; c.use_only_smooth=False
    dg=bpy.context.evaluated_depsgraph_get(); ev=ob.evaluated_get(dg).to_mesh()
    return np.array([x.co[:] for x in ev.vertices])
def curl(P,spin,s,a):
    kn=(P['middle_01_'+s].head-P['hand_'+s].head).normalized()
    side=(P['index_01_'+s].head-P['pinky_01_'+s].head).normalized()
    for f in ('index','middle','ring','pinky'):
        for j,e in (('01',1.0),('02',1.12),('03',.8)): spin(f'{f}_{j}_{s}',side,a*e*(1 if s=='l' else -1))
    n=kn.cross(side)
    spin('thumb_01_'+s,side,.5*a*(1 if s=='l' else -1)); spin('thumb_02_'+s,kn,.7*(1 if s=='l' else -1))
def flex(P,aim,spin):
    X=Vector((1,0,0)); Z=Vector((0,0,1)); Y=Vector((0,1,0))
    for s,k in (('l',1),('r',-1)):
        aim('clavicle_'+s,(k*.95,.05,.32),.8)
        aim('upperarm_'+s,(k*.97,-.10,.20 if s=='l' else .12))
        aim('lowerarm_'+s,(-k*.34,-.16,.93))
        aim('hand_'+s,(-k*.62,-.10,.78))
        curl(P,spin,s,CURL)
    # weight on one leg, the other one out
    aim('thigh_l',(.13,-.02,-.98)); aim('calf_l',(.07,.06,-.99)); 
    aim('thigh_r',(-.13,-.10,-.98)); aim('calf_r',(-.15,.12,-.97)); spin('thigh_r',Z,-.25); spin('thigh_l',Z,.15)
    aim('foot_l',(.30,-.86,-.42)); aim('foot_r',(-.42,-.80,-.42))
    spin('neck_01',Z,-.18); spin('head',Z,-.22); spin('head',X,-.04)
CURL=1.55
def stand(P,aim,spin):
    Z=Vector((0,0,1))
    for s,k in (('l',1),('r',-1)):
        aim('clavicle_'+s,(k*.98,.05,.10),.7)
        aim('upperarm_'+s,(k*.42,.04,-.90)); aim('lowerarm_'+s,(k*.24,-.20,-.95)); aim('hand_'+s,(k*.10,-.22,-.97))
        curl(P,spin,s,.38)
    aim('thigh_l',(.12,-.02,-.99)); aim('calf_l',(.06,.05,-.99)); aim('thigh_r',(-.14,-.08,-.98)); aim('calf_r',(-.10,.12,-.98))
    aim('foot_l',(.25,-.86,-.42)); aim('foot_r',(-.35,-.82,-.42)); spin('head',Z,-.2)
A=lambda k:{f'arms/{s}-upperarm-muscle-incr':k for s in 'lr'}|{f'arms/{s}-upperarm-shoulder-muscle-incr':k*.8 for s in 'lr'}|{f'arms/{s}-lowerarm-muscle-incr':k*.7 for s in 'lr'}
L=lambda k:{f'legs/{s}-upperleg-muscle-incr':k for s in 'lr'}|{f'legs/{s}-lowerleg-muscle-incr':k for s in 'lr'}
T=lambda k:{'torso/torso-muscle-dorsi-incr':k,'torso/torso-muscle-pectoral-incr':k*.8,'stomach/stomach-tone-incr':1}
M={ # stance -> (muscle, weight, extra targets, definition)
 'lean':(1,-.35,A(.8)|L(.5)|T(.8),.75),
 'strong':(1,.12,A(1.1)|L(.8)|T(1),.6),
 'relaxed':(.45,-.12,{'stomach/stomach-tone-incr':.6},.5),
}
F={
 'lean':(.95,-.30,A(.35)|L(.3)|{'stomach/stomach-tone-incr':1},.65),
 'strong':(1,.08,A(.45)|L(.5)|{'stomach/stomach-tone-incr':1},.55),
 'relaxed':(.4,-.12,{'stomach/stomach-tone-incr':.6},.4),
}
E=sorted({tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in bf for i in range(len(f))}); E=np.array(E)
n=len(used); Adj=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr(); Lap=sp.diags(1/np.asarray(Adj.sum(1)).ravel())@Adj
def smooth(v,mask,it):
    v=v.copy()
    for _ in range(it): v+=mask[:,None]*(Lap@v-v)*.6
    return v
def wt(*names):
    w=np.zeros(n)
    for k in names:
        for i,x in W[k]:
            if i in remap: w[remap[i]]+=x
    return w
hands=wt(*[k for k in W if any(t in k for t in('hand','index','middle','ring','pinky','thumb','foot','ball'))])
headw=wt('head'); armw=wt(*[k for k in W if 'arm' in k])+hands*0
rest=shape('male',0,0,{})[used]
ears=np.zeros(n)
chin=rest[headw>.95][:,1].min()
face=np.clip(headw*1.3-.3,0,1)
body_m=(1-np.clip(headw*1.5,0,1))*(1-np.clip(hands*1.5,0,1))
isarm=(armw+hands)>.5
def cloth(sex,top):
    v=shape(sex,0,0,{})[used]; y=v[:,1]
    nav=y[np.abs(v[:,0])<.3]; hip=np.mean([v[i,1] for i in range(n) if abs(v[i,0])<.2 and v[i,2]>0 and 0<1][:1])
    crotch=J(sex,'thigh_l'); knee=J(sex,'calf_l'); sp3=J(sex,'spine_03'); neck=J(sex,'neck_01')
    waist=crotch+.75; hem=crotch-(crotch-knee)*(.42 if sex!='female' else .30)
    f=np.minimum(waist-y,y-hem)
    if top:
        lo=J(sex,'spine_02')+.35 if top=='bra' else waist-.4
        hi=neck-.95+.75*np.clip(np.abs(v[:,0])/1.15,0,1)**2
        t=np.minimum(y-lo,hi-y); t=np.minimum(t,(1.62-np.abs(v[:,0]))*1.2)
        f=np.maximum(f,t)
    f[(hands>.2)|(armw>.65)]=-.6
    f=np.clip(f,-.6,.6)
    for _ in range(5): f=.5*f+.5*(Lap@f)
    return f
earv=np.zeros(n)
for f in glob.glob(D+'targets/ears/*.gz'):
    d=np.linalg.norm(tgt('ears/'+os.path.basename(f)[:-10]),axis=1)[used]; earv=np.maximum(earv,d)
earv=(earv>.004)&(np.abs(rest[:,0])>.5)
# eye sockets, mouth and nostrils: skin that cannot be reached from outside the head
_t=BVHTree.FromPolygons(rest.tolist(),bf); _q=rest[(headw>.9)&~earv]; _c=(_q.min(0)+_q.max(0))/2
cav=np.zeros(n,bool)
for i in np.nonzero((headw>.9)&~earv)[0]:
    u=Vector(rest[i]-_c).normalized(); cav[i]=_t.ray_cast(Vector(rest[i])+u*.01,u)[0] is not None
for _ in range(3): cav=(Adj@cav.astype(float)>0)&(headw>.5)
def membrane(p):   # close them: each becomes a flat patch stretched over its own rim
    I=np.nonzero(cav)[0]; O=~cav; A=(sp.eye(n)-Lap).tocsr()[I]; q=p.copy()
    q[I]=np.column_stack([spsolve(A[:,I].tocsc(),-(A[:,O]@p[O][:,j])) for j in range(3)]); return q
def mannequin(p):
    p=membrane(p)
    core=(headw>.9)&~earv&~cav; q=p[core]; c=(q.min(0)+q.max(0))/2
    h=ConvexHull(q); eq=h.equations; u=p-c; u/=np.linalg.norm(u,axis=1)[:,None]
    den=u@eq[:,:3].T; off=-(eq[:,3]+eq[:,:3]@c)
    r=np.where(den>1e-6,off/np.maximum(den,1e-6),1e9).min(1)
    k=np.clip((headw-.55)/.4,0,1); k=(k*k*(3-2*k))[:,None]
    p=p*(1-k)+(c+u*r[:,None]*.985)*k
    return smooth(p,np.clip(headw*1.2,0,1),12)
def J(sex,b): return loc(shape(sex,0,0,{}),rig[b]['head'])[1]
faces=np.array(bf); quads=np.r_[faces[:,[0,1,2]],faces[:,[0,2,3]]].astype('u4')
def normals(p, t):
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); r = np.zeros_like(p)
    for j in range(3): np.add.at(r, t[:, j], fn)
    return r / np.maximum(np.linalg.norm(r, axis=1), 1e-9)[:, None]
def build(sex,stance):
    def one(sx):
        m,w,x,d=(M if sx=='male' else F)[stance]
        return shape(sx,m,w,x),d
    if sex=='neutral':
        (a,d1),(b,d2)=one('male'),one('female'); v=a*.6+b*.4; d=(d1+d2)/2
    else: v,d=one(sex)
    p=posed(v,stand if stance=='relaxed' else flex)
    p=mannequin(p)                                   # a mannequin: no face
    p=smooth(p,np.clip(wt(*[k for k in W if any(t in k for t in('index','middle','ring','pinky','thumb'))]),0,1),4)
    low=smooth(p,body_m,14); p=p+d*body_m[:,None]*(p-low)  # definition: lift what the smoothing would remove
    c=cloth('male' if sex=='male' else 'female',{'male':'','female':'bra','neutral':'tee'}[sex])
    k=np.clip((c+.04)/.3,0,1); k=k*k*(3-2*k); up=np.clip((p[:,2]-J('male','spine_02'))/1.6+.5,0,1); up=(up*up*(3-2*up))[:,None]; p=p+k[:,None]*(smooth(p,k,60)*up+smooth(p,k,14)*(1-up)-p)
    return p+normals(p,quads)*(k*.06)[:,None],c

# --- Packing. ---
_u, _f, _z = C.POINTER(C.c_uint), C.POINTER(C.c_float), C.c_size_t   # the binding of 0.2 declares one argument too few
_s.lib.meshopt_simplifyWithAttributes.argtypes = [_u, _u, _z, _f, _z, _z, _f, _z, _f, _z, C.POINTER(C.c_ubyte), _z, C.c_float, C.c_uint, _f]
TRIANGLES = 13000
YAW, PITCH, EYE = -.35, .16, 4.2          # as in the engine: the outline has to lie on the drawing that replaces it

R = np.random.default_rng(1).normal(size=(40, 3)); R /= np.linalg.norm(R, axis=1)[:, None]
def occlusion(p):
    N = normals(p, quads); b = BVHTree.FromPolygons(p.tolist(), bf); o = np.zeros(len(p))
    for i in range(len(p)):
        n = N[i]; s = np.where((R @ n)[:, None] < 0, -R, R) + n * .15; h = Vector(p[i] + n * .03); w = t = 0
        for r in s:
            c = max(r @ n, 0); t += c
            if b.ray_cast(h, Vector(r), 4)[0] is None: w += c
        o[i] = w / t
    return o
def oct8(n):
    n = n / np.abs(n).sum(1)[:, None]; xy = n[:, :2].copy(); s = np.where(xy >= 0, 1, -1)
    xy = np.where(n[:, 2:3] < 0, (1 - np.abs(xy[:, ::-1])) * s, xy); return np.round(xy * 127).astype(int)
def planes(a, bits):                       # difference from the vertex before, folded to unsigned, a plane for each byte
    e = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), int)); half = 1 << (bits - 1); e = (e + half) % (2 * half) - half; z = (e << 1) ^ (e >> 31)
    return b''.join((((z >> s) & 255).astype('u1').T).tobytes() for s in range(0, bits, 8))
def one(job):
    who, stance = job; p, cl = build(who, stance); ao = occlusion(p)
    lo, hi = p[:, 2].min(), p[:, 2].max(); H = hi - lo; cx = (p[:, 0].max() + p[:, 0].min()) / 2; cy = np.median(p[:, 1])
    q = np.c_[(p[:, 0] - cx) / H, (p[:, 2] - lo) / H, -(p[:, 1] - cy) / H]      # feet at 0, head at 1, z to the viewer
    n = normals(q, quads)
    t = np.zeros(quads.size, 'u4')
    k = mo.simplify_with_attributes(t, quads.ravel(), q.astype('f4'), np.c_[n, cl[:, None] * 2].astype('f4'), np.array([.4, .4, .4, .6], 'f4'), target_index_count=TRIANGLES * 3, target_error=.02)
    t = t[:k]; c = t.copy(); mo.optimize_vertex_cache(c, t, vertex_count=len(q))
    order, seen = [], {}
    for i in c:
        if i not in seen: seen[i] = len(order); order.append(i)
    idx = np.array([seen[i] for i in c]); order = np.array(order); top = 0; code = np.zeros(len(idx), int)
    for j, i in enumerate(idx):
        code[j] = top - i
        if i == top: top += 1
    v = np.round(q[order] * 16384).astype(int)
    raw = np.array([len(order), len(idx)], '<u4').tobytes() + planes(v, 16) + planes(oct8(n[order]), 8) \
        + planes(np.round(ao[order][:, None] * 127).astype(int), 8) + planes(np.round(np.clip(cl[order][:, None] / .6, -1, 1) * 127).astype(int), 8) \
        + (code & 255).astype('u1').tobytes() + (code >> 8).astype('u1').tobytes()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); z = z.compress(raw) + z.flush()
    # the outline, seen as the engine draws it at rest
    c_, s_ = np.cos(YAW), np.sin(YAW); cp, sp = np.cos(PITCH), np.sin(PITCH)
    x, y, w = q[:, 0], q[:, 1] - .5, q[:, 2]; x, w = c_ * x + s_ * w, -s_ * x + c_ * w; y, w = cp * y - sp * w, sp * y + cp * w
    f = (EYE - w) / EYE; X, Y = x / f, .5 - y / f; Z = 1600; im = Image.new('L', (Z, Z)); g = ImageDraw.Draw(im)
    for a in np.c_[X * 1200 + Z / 2, Y * 1200 + 200][quads]: g.polygon([tuple(u) for u in a], fill=255)
    path = ''
    for c in find_contours(np.array(im) / 255., .5):
        c = approximate_polygon(c, 1.1)
        if len(c) < 8: continue
        u = np.round(np.c_[(c[:, 1] - Z / 2) / 1.2, (c[:, 0] - 200) / 1.2]).astype(int)[:-1]; e = np.diff(u, axis=0)
        path += f'M{u[0,0]} {u[0,1]}l' + ' '.join(f'{a} {b}' for a, b in e) + 'z'
    # how far the figure reaches at each twentieth of its height, for the line that joins it to its figure in words
    edges = [[int(round(g(X[np.abs(q[:, 1] - k / 20) < .02]) * 1000)) for k in range(21)] for g in (np.min, np.max)]
    path = {'path': path, 'start': edges[0], 'end': edges[1]}
    return who, stance, len(order), len(idx) // 3, base64.b64encode(z).decode(), path
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); outlines = {}
    with Pool(4) as P:
        for who, stance, nv, nt, b, path in P.imap(one, [(w, p) for w in ('male', 'female', 'neutral') for p in M]):
            open(f'{OUT}/{who}-{stance}.ts', 'w').write(f'// Generated by scripts/body-figures.py: a figure of {nv} points and {nt} triangles for `BodyProgress` (MakeHuman, CC0).\nexport default "{b}" as string\n')
            outlines[f'{who}-{stance}'] = path; print(who, stance, nv, nt, len(b), len(path['path']))
    head = '// Generated by scripts/body-figures.py: each figure of `BodyProgress` at rest, a thousand units tall. `path` is its outline,\n// `start` and `end` how far it reaches to the left and to the right at each twentieth of its height, from the feet.\n'
    body = ',\n'.join(f"  '{k}': {{ path: '{v['path']}', start: {v['start']}, end: {v['end']} }}" for k, v in outlines.items())
    open(f'{OUT}/outlines.ts', 'w').write(head + 'export const BODY_OUTLINES = {\n' + body + ',\n} as const satisfies Record<string, { path: string; start: readonly number[]; end: readonly number[] }>\n')
