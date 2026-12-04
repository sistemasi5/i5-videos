"""Funções para montar a casa da planta no Higgsfield 3D Jutsu (bpy, Blender 5.2).

Não é um script local: o Claude cola estas funções no `code` de `scene_builder_3d_run_python`,
preenchendo as listas de paredes, móveis e cenas com o que leu na planta.
Testado na casa 361 E Kings Way (projeto e011ca43-744b-4cfb-a11b-5cbef6c64edf).

Coordenadas: as funções recebem PIXELS da planta ampliada ("zoom px") e convertem para metros.
  S  = metros por pixel (calibre por algo conhecido: garagem 2 carros ≈ 6,7 m)
  YM = altura de referência para inverter o Y (no Blender o Y cresce para cima)
"""
import math

import bpy

S = 0.02    # m por px (ajuste para cada planta)
YM = 770    # px: maior Y da imagem usada
H = 2.9     # pé-direito (m)
EXT, INT = 0.25, 0.13  # espessura de parede externa / interna (m)


def mx(z):
    return z * S


def my(z):
    return (YM - z) * S


def coll(name):
    c = bpy.data.collections.get(name)
    if not c:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


def mat(name, rgba, rough=0.8, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = rgba
    b.inputs["Roughness"].default_value = rough
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    m.diffuse_color = rgba  # é a cor que o WORKBENCH usa
    return m


def box(name, x0, y0, x1, y1, z0, z1, m, c):
    """Caixa alinhada aos eixos, em metros (criada por dados, sem bpy.ops)."""
    x0, x1 = min(x0, x1), max(x0, x1)
    y0, y1 = min(y0, y1), max(y0, y1)
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
         (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.update()
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    return o


# Abertura: (peitoril, verga) em metros
OP = {"door": (0, 2.1), "garage": (0, 2.4), "win": (0.9, 2.2), "slider": (0, 2.4)}


def wall(name, x1, y1, x2, y2, t, openings, m_wall, m_glass, c_wall, c_glass):
    """Parede reta horizontal ou vertical, em px. openings = [("door", de_px, ate_px), ...]
    medidos ao longo da parede. Janelas e portas de correr ganham um vidro fino (ARCH_glass)."""
    horiz = y1 == y2
    a, b = (min(x1, x2), max(x1, x2)) if horiz else (min(y1, y2), max(y1, y2))
    fixed = y1 if horiz else x1
    ht = t / 2 / S

    def piece(n, s0, s1, z0, z1, m=m_wall, c=c_wall, thin=False):
        h2 = (0.02 / S) if thin else ht
        if horiz:
            box(n, mx(s0), my(fixed - h2), mx(s1), my(fixed + h2), z0, z1, m, c)
        else:
            box(n, mx(fixed - h2), my(s0), mx(fixed + h2), my(s1), z0, z1, m, c)

    cur, i = a - ht, 0
    for kind, o0, o1 in sorted(openings, key=lambda o: o[1]):
        if o0 > cur:
            piece(f"{name}_s{i}", cur, o0, 0, H)
        sill, head = OP[kind]
        if sill > 0:
            piece(f"{name}_sill{i}", o0, o1, 0, sill)
        piece(f"{name}_head{i}", o0, o1, head, H)
        if kind in ("win", "slider"):
            piece(f"{name}_glass{i}", o0, o1, sill, head, m_glass, c_glass, thin=True)
        cur, i = o1, i + 1
    if b + ht > cur:
        piece(f"{name}_s{i}", cur, b + ht, 0, H)


def camera_cena(nome, caminho, olhar, olho=1.55, quadros=120, lente=18):
    """Câmera de uma cena: caminho e olhar = listas de (x_px, y_px) do mesmo tamanho.
    Cria CAM_<nome> + TGT_<nome> com Track To e keyframes espalhados em 1..quadros."""
    cc = coll("CAM")
    cd = bpy.data.cameras.new("CAM_" + nome)
    cd.lens = lente
    cd.sensor_fit = "AUTO"
    cd.clip_start = 0.05
    co = bpy.data.objects.new("CAM_" + nome, cd)
    cc.objects.link(co)
    tg = bpy.data.objects.new("TGT_" + nome, None)
    cc.objects.link(tg)
    con = co.constraints.new("TRACK_TO")
    con.target = tg
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    n = len(caminho)
    for i, ((px, py), (lx, ly)) in enumerate(zip(caminho, olhar)):
        f = 1 + round(i * (quadros - 1) / (n - 1))
        co.location = (mx(px), my(py), olho)
        co.keyframe_insert("location", frame=f)
        tg.location = (mx(lx), my(ly), 1.2)
        tg.keyframe_insert("location", frame=f)
    return co


# --- Render (dentro de scene_builder_3d_query_python) -------------------------------------
RENDER_GUIA = '''
import bpy
sc = bpy.context.scene
for m in sc.timeline_markers: m.camera = None   # o editor web cria "Shots" que trocam a câmera
sc.render.engine = "BLENDER_WORKBENCH"          # EEVEE estoura o limite de 5 min do servidor
sh = sc.display.shading
sh.light = "STUDIO"; sh.color_type = "MATERIAL"; sh.show_shadows = True; sh.show_cavity = True
sc.render.resolution_x = 360; sc.render.resolution_y = 640
sc.render.fps = 24; sc.frame_start = 1; sc.frame_end = 120
sc.camera = bpy.data.objects["CAM_<nome>"]
t = artifacts.file(name="guia_<nome>.mp4", media_type="video/mp4")
sc.render.filepath = str(t.path)
sc.render.image_settings.media_type = "VIDEO"
sc.render.image_settings.file_format = "FFMPEG"
sc.render.ffmpeg.format = "MPEG4"; sc.render.ffmpeg.codec = "H264"
bpy.ops.render.render(animation=True)
t.publish()
result = {"ok": True}
'''
# Para a foto do 1º quadro (base da foto de IA): mesma configuração, 720x1280, PNG,
# sc.frame_set(1) e bpy.ops.render.render(write_still=True).
