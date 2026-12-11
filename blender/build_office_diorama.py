"""Build Renan's corner office diorama with the late-night Cozy Synth rig. Run with Blender 5.3 in background mode."""

import itertools
import math
import random
import struct
import tempfile
import zlib
from contextlib import contextmanager
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
R = random.Random(2407)
LAYOUT_UNIT = 0.66  # Metres per horizontal drafting unit.
DESK_UNIT = 0.60  # Desktop props are drawn on a finer grid.
TOP = 0.80
PI = math.pi
TAU = math.tau
MATS = {}
SCENE_MESHES = []
PALETTE = {
    "ink": "171d2b",
    "rim": "354352",
    "night": "253549",
    "shadow": "332a30",
    "walnut": "744937",
    "oak": "966344",
    "grain": "87583d",
    "endgrain": "573c35",
    "trim": "5e4135",
    "brass": "ca9257",
    "bronze": "886344",
    "wall": "e6c49c",
    "wallshade": "c9a985",
    "plaster": "efd1a8",
    "linen": "e2be8a",
    "oat": "f6dfad",
    "paper": "fff0c8",
    "cream": "f5de9b",
    "chalk": "e9e4cf",
    "graphite": "242936",
    "rubber": "292735",
    "mesh": "454955",
    "metal": "576170",
    "black": "151824",
    "coral": "df6b55",
    "vermilion": "bb453d",
    "wine": "783c3e",
    "teal": "569c9c",
    "lagoon": "80cac0",
    "petrol": "294f59",
    "mustard": "e9ae47",
    "coffee": "38252c",
    "glint": "f3ce89",
    "led": "69ecdc",
    "amber": "ffb24f",
    "shelf_glow": "edaf64",
    "aluminum": "939ba6",
    "Steam interaction": "ffffff",
}
FILMS = ["DUNE", "ORBIT", "RELAY", "PINES", "NOIR", "TIDE"]
# Plan coordinates meet at the inside faces of the plaster and the side of the bookcase.
LEFT, BACK, FLOOR_FRONT = -2.40, 1.72, -1.05
WING_DEPTH = 0.76 / LAYOUT_UNIT
CASE_LEFT, CASE_RIGHT = 1.60, 2.48
DESK_FRONT = BACK - WING_DEPTH
RETURN_FRONT = -0.92
DISPLAY_X, DISPLAY_Y = 0.255, 1.48
SHELVES = (0.105, 0.53, 0.955, 1.38, 1.805)
EMISSION = {"led": 5.0, "amber": 4.2, "shelf_glow": 3.4, "df2142": 1.25, "ff4251": 1.7}


def rgb(code):
    return tuple(bytes.fromhex(code))


def linear(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def material(key):
    if key in MATS:
        return MATS[key]
    color = (*map(linear, rgb(PALETTE.get(key, key))), 1)
    m = bpy.data.materials.new(key)
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = color
    bs.inputs["Roughness"].default_value = {
        "wine": 0.34, "vermilion": 0.24, "coral": 0.32, "cream": 0.42, "paper": 0.48,
    }.get(key, 0.84)
    if key in ("brass", "metal", "bronze", "aluminum"):
        bs.inputs["Metallic"].default_value = 0.42
    if key in EMISSION:
        # Keep red embroidery saturated through the highlight roll-off.
        tint = {"df2142": "dd0928", "ff4251": "fb1030"}.get(key)
        bs.inputs["Emission Color"].default_value = (*map(linear, rgb(tint)), 1) if tint else color
        bs.inputs["Emission Strength"].default_value = EMISSION[key]
    m.diffuse_color = color
    MATS[key] = m
    return m


class Pixels:
    """Top-left raster coordinates. Each drawing is an original indexed-color print."""

    def __init__(self, w, h, color):
        self.w, self.h = w, h
        self.pixels = bytearray(rgb(color) * (w * h))

    def rect(self, x, y, w, h, color):
        x1, x2 = max(0, int(x)), min(self.w, int(x + w))
        if x2 <= x1:
            return
        row = bytes(rgb(color)) * (x2 - x1)
        for j in range(max(0, int(y)), min(self.h, int(y + h))):
            i = 3 * (self.w * j + x1)
            self.pixels[i : i + len(row)] = row

    def poly(self, points, color):
        edges = list(zip(points, points[1:] + points[:1]))
        for y in range(max(0, min(p[1] for p in points)), min(self.h, max(p[1] for p in points) + 1)):
            sy = y + 0.5
            ends = sorted(
                x0 + (sy - y0) * (x1 - x0) / (y1 - y0)
                for (x0, y0), (x1, y1) in edges
                if min(y0, y1) <= sy < max(y0, y1)
            )
            for a, b in zip(ends[::2], ends[1::2]):
                self.rect(round(a), y, round(b) - round(a), 1, color)

    def disc(self, x, y, rx, ry, c):
        for j in range(-ry, ry + 1):
            d = round(rx * math.sqrt(max(0, 1 - (j / ry) ** 2)))
            self.rect(x - d, y + j, 2 * d + 1, 1, c)

    def save(self, path):
        def chunk(k, data):
            return struct.pack(">I", len(data)) + k + data + struct.pack(">I", zlib.crc32(k + data))

        stride = self.w * 3
        rows = b"".join(b"\0" + self.pixels[i : i + stride] for i in range(0, len(self.pixels), stride))
        path.write_bytes(
            b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", self.w, self.h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 9))
            + chunk(b"IEND", b"")
        )


def print_material(name, art, directory, glow=0, repeat=False):
    path = directory / (name + ".png")
    art.save(path)
    img = bpy.data.images.load(str(path))
    img.pack()
    img.filepath = "//" + path.name
    m = bpy.data.materials.new(name)
    ns = m.node_tree
    tex = ns.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Closest"
    tex.extension = "REPEAT" if repeat else "EXTEND"
    bs = ns.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value = 0.9
    ns.links.new(tex.outputs["Color"], bs.inputs["Base Color"])
    if glow:
        m.cycles.emission_sampling = "NONE"  # The light rig supplies the screen and window spill.
        ns.links.new(tex.outputs["Color"], bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = glow
    MATS[name] = m
    return m


GLYPHS = {
    "A": "010101111101101",
    "B": "110101110101110",
    "C": "011100100100011",
    "D": "110101101101110",
    "E": "111100110100111",
    "F": "111100110100100",
    "G": "011100101101011",
    "H": "101101111101101",
    "I": "111010010010111",
    "J": "001001001101010",
    "K": "101101110101101",
    "L": "100100100100111",
    "M": "101111111101101",
    "N": "101111111111101",
    "O": "010101101101010",
    "P": "110101110100100",
    "Q": "010101101111011",
    "R": "110101110101101",
    "S": "011100010001110",
    "T": "111010010010010",
    "U": "101101101101111",
    "V": "101101101101010",
    "W": "101101111111101",
    "X": "101101010101101",
    "Y": "101101010010010",
    "Z": "111001010100111",
    "4": "101101111001001",
    "0": "111101101101111",
}


def letters(p, word, x, y, col, scale=1):
    for i, letter in enumerate(word):
        for k, bit in enumerate(GLYPHS.get(letter, "")):
            if bit == "1":
                p.rect(x + (i * 4 + k % 3) * scale, y + k // 3 * scale, scale, scale, col)


def babel():
    rng = random.Random(121)
    p = Pixels(320, 136, "243c61")
    for y, c in [
        (12, "36567a"),
        (29, "50748e"),
        (47, "71929f"),
        (61, "a1a9a0"),
        (74, "d3b691"),
        (84, "e2bb8e"),
    ]:
        p.rect(0, y, 320, 136 - y, c)
    for _ in range(50):
        p.rect(rng.randrange(320), rng.randrange(45), 1, 1, "b5c7be")
    p.disc(248, 42, 14, 14, "ffda89")
    for x, y in [(12, 40), (58, 30), (101, 48), (220, 26), (266, 56), (9, 62)]:
        for j in range(7):
            p.rect(x + rng.randrange(23), y + rng.randrange(6), rng.randrange(4, 24), 1, "b6b9a9")
    for y, c in [(81, "667e83"), (90, "476870"), (99, "314f59")]:
        pts = [(x, y + rng.randint(-6, 4)) for x in range(0, 321, 8)]
        p.poly(pts + [(320, 136), (0, 136)], c)
    p.rect(0, 105, 320, 31, "477a85")
    for _ in range(500):
        p.rect(
            rng.randrange(320),
            rng.randrange(105, 136),
            rng.randrange(1, 8),
            1,
            rng.choice(["65949a", "345d6c", "9baaa0"]),
        )
    for x in range(0, 320, 4):
        y = 99 + rng.randrange(4)
        h = rng.randint(2, 6)
        p.rect(x, y - h, 4, h, rng.choice(["d9b688", "ae8974", "7d7470"]))
        p.poly([(x - 1, y - h), (x + 1, y - h - 3), (x + 4, y - h)], "6e5354")
    p.poly([(43, 129), (69, 113), (110, 107), (202, 107), (241, 120), (211, 126), (124, 130)], "2c5058")
    # Receding masonry galleries, vaulted portals and a sunlit spiral ramp.
    for level in range(7):
        base = 117 - level * 13
        width = 163 - level * 21
        x = 143 + level * 4 - width // 2
        h = 14 if level < 6 else 11
        p.rect(x, base - h, width, h, "bb8060")
        p.rect(x + width * 0.57, base - h, width * 0.26, h, "976551")
        p.rect(x + width * 0.83, base - h, width * 0.17, h, "744d4b")
        for i in range(max(2, width // 8)):
            ax = x + 3 + i * 8
            if ax + 4 > x + width:
                break
            p.rect(ax, base - 7, 4, 6, "654c49")
            p.rect(ax + 1, base - 9, 2, 2, "6e5451")
            p.rect(ax - 1, base - 6, 1, 6, "e4ae79")
            p.rect(ax - 1, base - 9, 1, 2, "f3ce91")
        for _ in range(width // 2):
            p.rect(
                x + rng.randrange(width - 2),
                base - h + rng.randrange(4),
                2,
                1,
                rng.choice(["d69b6e", "b17559", "e0af7e"]),
            )
        p.poly(
            [(x - 2, base - 2), (x + width, base - 7), (x + width + 1, base - 4), (x - 2, base + 2)],
            "dca377",
        )
        p.poly(
            [
                (x - 2, base - h),
                (x + int(width * 0.7), base - h - 2),
                (x + width, base - h),
                (x + width, base - h + 2),
                (x - 2, base - h + 2),
            ],
            "f1c48e",
        )
    # Unfinished summit, half-built arches and timber cranes break the skyline.
    for x, y, h in [(154, 30, 9), (160, 30, 14), (165, 29, 7), (174, 30, 5)]:
        p.rect(x, y - h, 4, h, "c88b62")
        p.rect(x, y - h, 2, h, "e9b87c")
    p.rect(159, 12, 1, 8, "6b5052")
    p.rect(156, 12, 10, 1, "765852")
    p.rect(164, 13, 1, 4, "765852")
    for x, y in [(19, 119), (24, 123), (35, 118), (272, 121), (291, 128), (303, 120), (9, 121)]:
        p.poly([(x - 3, y), (x, y - 12), (x + 3, y)], "263e4b")
    for x, y in [(76, 45), (83, 42), (238, 66), (267, 48)]:
        p.rect(x, y, 2, 1, "3a5366")
        p.rect(x + 2, y + 1, 1, 1, "3a5366")
        p.rect(x + 3, y, 2, 1, "3a5366")
    return p


def poster(title, theme):
    p = Pixels(48, 64, "1f3948")
    ink, red, gold, cream, blue = "202c3b", "d16051", "efb967", "f3d6a0", "5c9b9a"
    if theme == 0:
        p.rect(0, 0, 48, 64, red)
        p.disc(31, 18, 12, 12, gold)
        p.poly([(0, 43), (14, 24), (22, 29), (33, 18), (48, 42), (48, 64), (0, 64)], ink)
        p.poly([(20, 31), (33, 18), (28, 30)], cream)
    elif theme == 1:
        p.disc(24, 25, 17, 17, blue)
        p.disc(25, 25, 11, 11, ink)
        p.poly([(2, 42), (28, 24), (39, 6), (32, 26)], gold)
        p.rect(8, 9, 2, 2, cream)
    elif theme == 2:
        p.rect(0, 0, 48, 64, cream)
        p.rect(8, 8, 32, 36, red)
        p.disc(24, 23, 10, 10, ink)
        p.poly([(8, 45), (22, 18), (27, 17), (32, 45)], blue)
        p.rect(23, 22, 6, 3, cream)
    elif theme == 3:
        p.rect(0, 0, 48, 64, blue)
        p.disc(13, 15, 7, 7, cream)
        for j in range(4):
            p.poly([(0, 49 - j), (8 + j * 7, 25 - j * 4), (17 + j * 7, 49)], ink if j % 2 else "365965")
    elif theme == 4:
        p.rect(0, 0, 48, 64, "b94f47")
        for j in range(6):
            p.rect(j * 4, 12 + j * 4, 48 - j * 8, 2, cream)
        p.poly([(12, 45), (24, 20), (36, 45)], ink)
        p.disc(24, 21, 3, 3, gold)
    elif theme == 5:
        p.rect(0, 0, 48, 64, "335766")
        p.disc(26, 23, 16, 16, gold)
        for j in range(5):
            p.rect(5, 24 + j * 4, 37, 1 + j // 2, "335766")
        p.poly([(3, 44), (15, 33), (22, 43), (39, 29), (48, 44)], ink)
    p.rect(0, 48, 48, 16, ink)
    letters(p, title, (48 - len(title) * 4) // 2, 50, cream)
    p.rect(18, 58, 12, 1, red)
    p.rect(21, 60, 6, 1, "8e9692")
    for i in range(0, len(p.pixels), 3):
        r, g, b = p.pixels[i : i + 3]
        gray = 0.2126 * r + 0.7152 * g + 0.0722 * b
        p.pixels[i : i + 3] = bytes(round(0.85 * v + 0.15 * gray) for v in (r, g, b))
    return p


def textiles(directory):
    p = Pixels(152, 100, "273645")
    for y in range(p.h):
        for x in range(p.w):
            # Seigaiha scallops in two offset rows.
            row = y // 13
            dist = math.hypot((x + row * 15) % 30 - 15, (y % 13) - 14)
            k = int(dist)
            if k in (6, 7, 11, 14, 15, 19):
                c = ["5e9393", "487078", "b96849", "d18c58"][(x // 45 + row // 2) % 4]
                p.rect(x, y, 1, 1, c)
    for cx, cy, size, foam in [(39, 63, 29, "b8c7ae"), (94, 41, 22, "df9868"), (130, 86, 31, "95b7ad")]:
        # A broad breaking crest over the fine wave repeat.
        def crest(points, c, cx=cx, cy=cy, size=size):
            p.poly([(int(cx + x * size), int(cy + y * size)) for x, y in points], c)

        crest(
            [
                (-1.3, 0.85),
                (-0.72, 0.55),
                (-0.28, -0.05),
                (0.05, -0.65),
                (0.47, -0.98),
                (0.83, -0.96),
                (1.08, -0.74),
                (0.94, -0.38),
                (0.74, -0.59),
                (0.46, -0.48),
                (0.31, -0.20),
                (0.36, 0.22),
                (0.8, 0.56),
                (1.16, 0.67),
                (0.77, 0.76),
                (0.28, 0.72),
                (-0.2, 0.53),
                (-0.77, 0.79),
            ],
            "42646a",
        )
        crest(
            [
                (-1.2, 0.84),
                (-0.66, 0.50),
                (-0.18, -0.27),
                (0.15, -0.77),
                (0.46, -0.97),
                (0.84, -0.95),
                (1.08, -0.74),
                (0.98, -0.49),
                (0.89, -0.72),
                (0.69, -0.76),
                (0.49, -0.68),
                (0.32, -0.73),
                (0.06, -0.50),
                (-0.32, 0.17),
                (-0.64, 0.58),
            ],
            foam,
        )
        for t in range(4):
            p.rect(cx + size * 0.66 + t * 4, cy - size - 4 + t % 2 * 2, 2, 2, foam)
    print_material("Wave study", p, directory)
    p = Pixels(192, 128, "c6a078")
    for y in range(128):
        for x in range(192):
            d = abs((x + 24) % 48 - 24) + abs((y + 24) % 48 - 24)
            c = "ddc39b" if d > 25 else "996b50" if d > 16 else "573f3a" if d > 8 else "edd0a4"
            edge = min(x, 191 - x, y, 127 - y)
            if edge < 3 or 5 <= edge < 7:
                c = "795849"
            if (x + 2 * (y // 2)) % 4 == 0 or R.random() < 0.035:
                c = bytes(max(0, v - 12) for v in rgb(c)).hex()
            p.rect(x, y, 1, 1, c)
    print_material("Kilims", p, directory)
    p = Pixels(104, 138, "e5d6ac")
    letters(p, "FOUR", 6, 9, "252b34", 3)
    letters(p, "THOUSAND", 6, 29, "252b34", 3)
    letters(p, "WEEKS", 6, 49, "252b34", 3)
    p.disc(50, 84, 18, 18, "688484")
    p.disc(50, 84, 16, 16, "e5d6ac")
    p.rect(50, 71, 1, 14, "4c5760")
    p.poly([(50, 83), (62, 87), (61, 89), (50, 85)], "a25846")
    p.rect(8, 121, 41, 2, "6d6e66")
    print_material("Four thousand weeks", p, directory)


def surface_tiles(directory):
    rng = random.Random(713)
    for name, base, palette, streak in [
        ("Walnut veneer", "754c36", ("714a34", "7d533b", "694633", "79513a"), 9),
        ("Oiled floorboards", "946c50", ("8a6248", "9e7556", "825d46", "a37959"), 13),
        ("Limewash", "b8a58f", ("b2a08c", "bfad98", "bba893", "b5a28f"), 2),
    ]:
        art = Pixels(64, 64, base)
        for _ in range(560):
            art.rect(rng.randrange(64), rng.randrange(64), rng.randint(1, streak),
                     rng.choice((1, 1, 2)), rng.choice(palette))
        if name == "Walnut veneer":
            # Grain follows the desk edge. Short paired strokes read as pores in the finish.
            for x, y in [(8, 20), (38, 48), (22, 7)]:
                for dx, dy, w in [(0, 0, 8), (5, -1, 9), (9, 1, 11), (17, 0, 7)]:
                    art.rect(x+dx, y+dy, w, 1, "644332")
        mat = print_material(name, art, directory, repeat=True)
        if name == "Walnut veneer":
            # A packed linear roughness map also survives the glTF metallic/roughness export.
            rough = Pixels(64, 64, "929292")
            for i in range(0, len(art.pixels), 3):
                val = 103 + (art.pixels[i] - 99)
                rough.pixels[i:i+3] = bytes((val, val, val))
            path = directory / "Walnut finish.png"
            rough.save(path)
            img = bpy.data.images.load(str(path))
            img.colorspace_settings.name = "Non-Color"
            img.pack()
            img.filepath = "//" + path.name
            tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
            tex.image, tex.interpolation = img, "Closest"
            mat.node_tree.links.new(tex.outputs["Color"], mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"])


class Model:
    """Batch component faces in local space. The named origin remains suitable for R3F."""

    def __init__(self, name, origin=(0, 0, 0), unit=None, elevation=1):
        self.name = name
        # Draft architecture in elevation, with one shared plan grid for the room.
        # Props use their own uniform scale around the point touching the desktop.
        self.origin = Vector((origin[0] * LAYOUT_UNIT, origin[1] * LAYOUT_UNIT, origin[2]))
        if unit is None:
            unit = DESK_UNIT if origin[2] == TOP else None
        self.scale = (unit, unit, unit) if unit is not None else (LAYOUT_UNIT, LAYOUT_UNIT, elevation)
        self.matrix = Matrix.Identity(4)
        self.verts, self.faces, self.slots, self.indices, self.uv = [], [], {}, [], []

    @contextmanager
    def at(self, loc=(0, 0, 0), rx=0, ry=0, rz=0):
        old = self.matrix
        self.matrix = old @ Matrix.Translation(Vector(loc))
        for angle, axis in [(rz, "Z"), (ry, "Y"), (rx, "X")]:
            if angle:
                self.matrix = self.matrix @ Matrix.Rotation(angle, 4, axis)
        try:
            yield
        finally:
            self.matrix = old

    def geometry(self, verts, faces, color, uv=None):
        off = len(self.verts)
        self.verts.extend(self.matrix @ Vector(v) for v in verts)
        idx = self.slots.setdefault(color, len(self.slots))
        for i, face in enumerate(faces):
            self.faces.append(tuple(off + j for j in face))
            self.indices.append(idx)
            self.uv.append(uv[i] if uv else None)

    def box(self, x, y, z, w, d, h, c, tile=None, crossgrain=False):
        x0, x1 = x - w / 2, x + w / 2
        y0, y1 = y - d / 2, y + d / 2
        z0, z1 = z - h / 2, z + h / 2
        verts = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                 (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        uv = None
        if tile:
            top_axes = (1, 0) if crossgrain else (0, 1)
            axes = [top_axes, top_axes, (0, 2), (1, 2), (0, 2), (1, 2)]
            uv = [[(verts[i][u]*self.scale[u]/tile, verts[i][v]*self.scale[v]/tile)
                   for i in face] for face, (u, v) in zip(faces, axes)]
        self.geometry(verts, faces, c, uv)

    def quad(self, points, c):
        self.geometry(points, [(0, 1, 2, 3)], c, [[(0, 0), (1, 0), (1, 1), (0, 1)]])

    def print_top(self, x, y, z, w, d, c):
        self.quad(
            [
                (x - w / 2, y - d / 2, z),
                (x + w / 2, y - d / 2, z),
                (x + w / 2, y + d / 2, z),
                (x - w / 2, y + d / 2, z),
            ],
            c,
        )

    def print_front(self, x, y, z, w, h, c):
        self.quad(
            [
                (x - w / 2, y, z - h / 2),
                (x + w / 2, y, z - h / 2),
                (x + w / 2, y, z + h / 2),
                (x - w / 2, y, z + h / 2),
            ],
            c,
        )

    def profile(self, outline, thickness, c):
        """Extrude a clockwise X/Z silhouette in depth; use for planar voxel facets."""
        n = len(outline)
        verts = [(x, y, z) for y in (-thickness / 2, thickness / 2) for x, z in outline]
        self.geometry(
            verts,
            [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
            + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)],
            c,
        )

    def cylinder(self, x, y, z, r, h, c, n=12):
        ring = [(x + r * math.cos(TAU * i / n), y + r * math.sin(TAU * i / n)) for i in range(n)]
        verts = [(a, b, z + dz) for dz in (-h / 2, h / 2) for a, b in ring]
        faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
        faces.extend((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))
        self.geometry(verts, faces, c)

    def bar(self, a, b, w, d, c):
        p, q = Vector(a), Vector(b)
        old = self.matrix
        self.matrix = (
            old @ Matrix.Translation((p + q) / 2) @ (q - p).to_track_quat("Z", "Y").to_matrix().to_4x4()
        )
        self.box(0, 0, 0, w, d, (q - p).length, c)
        self.matrix = old

    def finish(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(
            [(v.x * self.scale[0], v.y * self.scale[1], v.z * self.scale[2]) for v in self.verts],
            [],
            self.faces,
        )
        for key in self.slots:
            mesh.materials.append(material(key))
        mesh.polygons.foreach_set("material_index", self.indices)
        if any(self.uv):
            layer = mesh.uv_layers.new(name="UVMap")
            for face, coords in zip(mesh.polygons, self.uv):
                if coords:
                    for i, co in zip(face.loop_indices, coords):
                        layer.data[i].uv = co
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = self.origin
        SCENE_MESHES.append(obj)
        return obj


def night_view(directory):
    rng = random.Random(54)
    p = Pixels(144, 80, "20324e")
    for y, col in [(16, "2a4060"), (30, "395373"), (44, "52677e"), (55, "7f8186")]:
        p.rect(0, y, 144, 80 - y, col)
    for _ in range(45):
        p.rect(rng.randrange(144), rng.randrange(39), 1, 1, "acbac5")
    p.disc(110, 21, 8, 8, "e7c999")
    p.disc(113, 18, 7, 7, "2a4060")
    for y, col in [(57, "465a71"), (65, "32495e"), (78, "26394f")]:
        x = -4
        while x < 144:
            w = rng.randint(6, 17)
            h = rng.randint(7, 25)
            p.rect(x, y - h, w, h + 10, col)
            for i in range(x + 2, x + w - 1, 3):
                for j in range(y - h + 3, y, 4):
                    if rng.random() < 0.25:
                        p.rect(i, j, 1, 2, rng.choice(["a5a597", "dbaf7d", "718c9c"]))
            x += w + rng.randint(0, 2)
    for x, y, height in [(6, 82, 19), (16, 83, 14), (72, 82, 12), (126, 82, 22), (138, 82, 16)]:
        for j in range(height):
            half = (j // 3) + 1
            p.rect(x-half, y-height+j, 2*half-1, 1, "213449")
    print_material("After midnight", p, directory, 1.24)


def walls_and_floor():
    m = Model("Cutaway • walnut and brass", elevation=0.64)
    end = BACK + 0.12
    depth = end - FLOOR_FRONT
    mid = (end + FLOOR_FRONT) / 2
    m.box(0, mid, -0.190, 5.06, depth + 0.06, 0.28, "endgrain")
    m.box(0, mid, -0.344, 5.01, depth + 0.01, 0.048, "trim")
    m.box(0, mid, -0.408, 4.92, depth - 0.08, 0.090, "rim")
    m.box(0, mid, -0.462, 4.85, depth - 0.15, 0.036, "ink")
    m.box(0, mid, -0.052, 5.08, depth + 0.08, 0.055, "trim")
    m.box(0, FLOOR_FRONT - 0.038, -0.076, 5.04, 0.008, 0.013, "brass")
    m.box(2.539, mid, -0.076, 0.008, depth + 0.06, 0.013, "brass")
    for x in [-2.38, 2.38]:
        m.box(x, FLOOR_FRONT - 0.034, -0.17, 0.17, 0.012, 0.067, "rim")
        for dx in [-0.052, 0.052]:
            m.box(x + dx, FLOOR_FRONT - 0.044, -0.17, 0.016, 0.012, 0.016, "brass")
    m.finish()
    m = Model("Parquet • staggered boards")
    m.box(0, mid, -0.019, 5.00, depth, 0.038, "shadow")
    rows = 14
    for row in range(rows):
        y = FLOOR_FRONT + (row + 0.5) * depth / rows
        x = -2.50
        while x < 2.499:
            w = min(2.5 - x, (0.46 + (row % 3) * 0.29) if x == -2.5 else R.uniform(0.94, 1.41))
            m.box(
                x + w / 2,
                y,
                -0.007,
                w - 0.011,
                depth / rows - 0.012,
                0.034,
                "Oiled floorboards", tile=0.31 + 0.026*(row % 4),
            )
            x += w
    m.finish()
    m = Model("Walls • lime plaster", elevation=0.84)
    back, left = BACK + 0.06, LEFT - 0.06
    span = BACK - FLOOR_FRONT
    wall_mid = (FLOOR_FRONT + BACK) / 2
    m.box(0, back, 1.15, 5.0, 0.12, 2.30, "Limewash", tile=0.64)
    m.box(left, wall_mid, 1.15, 0.12, span, 2.30, "Limewash", tile=0.64)
    for z, h, c in [(0.073, 0.14, "trim"), (0.153, 0.023, "oak"), (2.307, 0.038, "linen")]:
        m.box(0, BACK - 0.011, z, 5, 0.038, h, c)
        m.box(LEFT + 0.006, wall_mid, z, 0.038, span, h, c)
    for z, depth, h in [(0.034, 0.064, 0.046), (2.278, 0.048, 0.047), (2.336, 0.045, 0.020)]:
        m.box(0, BACK, z, 5.01, depth, h, "wallshade")
        m.box(LEFT, wall_mid, z, depth, span, h, "wallshade")
    m.box(2.477, back, 1.17, 0.061, 0.16, 2.36, "linen")
    m.box(left, FLOOR_FRONT, 1.17, 0.158, 0.060, 2.36, "linen")
    m.finish()
    m = Model("Window • sleeping city", (-2.387, 0.03, 1.44), elevation=0.74)
    with m.at(rz=PI / 2):
        m.box(0, 0, 0, 1.64, 0.055, 1.08, "trim")
        m.box(0, -0.03, 0, 1.55, 0.045, 0.99, "night")
        m.print_front(0, -0.055, 0, 1.51, 0.95, "After midnight")
        for x in [-0.768, 0, 0.768]:
            m.box(x, -0.071, 0, 0.030, 0.047, 1.0, "trim")
        m.box(0, -0.072, 0.27, 1.53, 0.05, 0.030, "trim")
        m.box(0, -0.066, -0.538, 1.78, 0.27, 0.060, "oak")
        m.box(0, -0.050, -0.587, 1.70, 0.19, 0.040, "trim")
        for edge in [-0.805, 0.805]:
            m.box(edge, -0.054, 0, 0.035, 0.096, 1.06, "grain")
        # Rolled Roman blind, cord and a tiny brass pull.
        for j in range(3):
            m.box(0, -0.075, 0.53 - j * 0.042, 1.66, 0.068, 0.043, "linen" if j % 2 == 0 else "wallshade")
        m.bar((0.72, -0.10, 0.45), (0.72, -0.10, 0.12), 0.008, 0.008, "oat")
        m.box(0.72, -0.10, 0.10, 0.027, 0.024, 0.042, "brass")
    m.finish()
    m = Model("Woven wool rug", (0.25, -0.10, 0.016))
    width, depth = 3.18, 1.61
    m.box(0, 0, 0.008, width, depth, 0.016, "walnut")
    m.print_top(0, 0, 0.018, width, depth, "Kilims")
    for side in [-1, 1]:
        for j in range(52):
            m.box((j + 0.5) * width / 52 - width / 2, side * (depth / 2 + 0.017),
                  0.008, 0.026, 0.050 + 0.010*(j % 3), 0.013, "oat" if j % 4 else "linen")
    m.finish()


def poster_gallery():
    m = Model("wall_poster", (-1.78, BACK - 0.037, 1.582))
    for i, name in enumerate(FILMS):
        x = (i % 3 - 1) * 0.396
        z = (0.5 - i // 3) * 0.344
        m.box(x, 0, z, 0.384, 0.058, 0.328, "shadow")
        m.box(x, -0.034, z, 0.360, 0.022, 0.311, "trim")
        m.box(x, -0.047, z, 0.338, 0.008, 0.293, "beab92")
        for sign in (-1, 1):
            m.box(x + sign*0.174, -0.055, z, 0.016, 0.028, 0.309, "endgrain")
            m.box(x, -0.055, z + sign*0.147, 0.334, 0.028, 0.015, "trim")
        m.print_front(x, -0.052, z, 0.318, 0.273, name)
    m.finish()


def desk():
    m = Model("Desk • fitted walnut")
    inner = LEFT + WING_DEPTH
    # A full rear slab and a return butted against its front edge share one top elevation.
    for x0, x1, y0, y1 in [(LEFT, CASE_LEFT, DESK_FRONT, BACK),
                            (LEFT, inner, RETURN_FRONT, DESK_FRONT)]:
        x, y = (x0 + x1) / 2, (y0 + y1) / 2
        w, d = x1 - x0, y1 - y0
        m.box(x, y, TOP - 0.031, w, d, 0.062, "Walnut veneer", tile=0.41, crossgrain=d > w)
        m.box(x, y+0.006, TOP-0.068, w-0.014, d-0.016, 0.012, "trim")
    for x0, x1, y in [(inner, CASE_LEFT, DESK_FRONT), (LEFT, inner, RETURN_FRONT)]:
        m.box((x0+x1)/2, y, TOP-0.036, x1-x0, 0.009, 0.026, "endgrain")
    # Wall cleats and a recessed rear rail give the joinery a dark contact line.
    m.box((LEFT + CASE_LEFT)/2, BACK-0.035, TOP-0.083, CASE_LEFT-LEFT, 0.07, 0.075, "endgrain")
    m.box(LEFT+0.04, (BACK+RETURN_FRONT)/2, TOP-0.083, 0.08, BACK-RETURN_FRONT, 0.075, "endgrain")
    m.box(CASE_LEFT-0.045, (BACK+DESK_FRONT)/2, 0.375, 0.090, WING_DEPTH-0.045, 0.74, "endgrain")
    # Front-load rack bay and a shallow pencil drawer in the left pedestal.
    x, y = -1.82, RETURN_FRONT + 0.09
    m.box(x, y+0.39, 0.046, 0.9, 0.66, 0.081, "shadow")
    for side in (-1, 1):
        m.box(x+side*0.45, y+0.37, 0.404, 0.064, 0.74, 0.67, "endgrain")
    m.box(x, y+0.37, 0.093, 0.87, 0.74, 0.04, "trim")
    m.box(x, y+0.37, 0.655, 0.86, 0.74, 0.18, "walnut")
    m.box(x, y, 0.663, 0.851, 0.034, 0.156, "grain")
    m.box(x, y-0.028, 0.69, 0.24, 0.032, 0.016, "bronze")
    m.finish()


def monitor():
    center = (DISPLAY_X, DISPLAY_Y, TOP)
    # 45-inch 21:9 active surface on an 800 mm radius; aim the middle at the chair.
    aspect = 21 / 9
    diagonal = 45 * 0.0254
    height = diagonal / math.hypot(1, aspect)
    radius = 0.800 / DESK_UNIT + 0.002
    screen_radius = radius - 0.002
    arc = height * aspect / (2 * screen_radius * DESK_UNIT) + 0.019
    # Keep the reference curvature and scale its entire silhouette to the hero composition.
    bezel_chord = 2 * (radius + 0.032) * math.sin(arc)
    display_unit = 0.585 * (CASE_LEFT - LEFT) * LAYOUT_UNIT / bezel_chord
    m = Model("monitor_body", center, unit=display_unit)
    m.box(0, -0.015, 0.022, 0.51, 0.287, 0.044, "graphite")
    m.box(0, -0.012, 0.047, 0.445, 0.215, 0.012, "rim")
    m.box(0, 0.102, 0.19, 0.099, 0.065, 0.30, "metal")
    m.box(0, 0.075, 0.28, 0.19, 0.068, 0.156, "graphite")
    segments = 40
    bottom, top = 0.160, 0.160 + height / DESK_UNIT + 0.038

    def point(theta, z, r=radius):
        return (r * math.sin(theta), r * math.cos(theta) - radius, z)

    def shell(theta0, theta1, z0, z1, front, back):
        verts = [point(t, z, r) for r in (front, back) for z in (z0, z1) for t in (theta0, theta1)]
        m.geometry(
            verts,
            [(0, 1, 3, 2), (5, 4, 6, 7), (4, 5, 1, 0), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)],
            "black",
        )

    # One bent housing. End caps and four continuous rails form a shallow bezel.
    ts = [-arc + 2 * arc * i / segments for i in range(segments + 1)]
    for a, b in itertools.pairwise(ts):
        shell(a, b, bottom, top, radius, radius + 0.032)
    screen = Model("monitor_screen", center, unit=display_unit)
    inner = arc - 0.019
    for i in range(segments):
        a, b = (inner * (2 * j / segments - 1) for j in (i, i + 1))
        verts = [
            point(a, bottom + 0.022, radius - 0.002),
            point(b, bottom + 0.022, radius - 0.002),
            point(b, top - 0.016, radius - 0.002),
            point(a, top - 0.016, radius - 0.002),
        ]
        screen.geometry(
            verts,
            [(0, 1, 2, 3)],
            "Babel at dusk",
            [[(i / segments, 0), ((i + 1) / segments, 0), ((i + 1) / segments, 1), (i / segments, 1)]],
        )
    m.box(0, -0.002, bottom + 0.009, 0.04, 0.004, 0.004, "metal")
    m.finish()
    screen.finish()


def voxel_surface(m, cells):
    """Emit merged exterior quads, with grid layer zero resting on the prop origin."""
    for axis in range(3):
        u, v = (axis+1)%3, (axis+2)%3
        for sign in (-1, 1):
            planes = {}
            for pos, col in cells.items():
                neighbor = list(pos)
                neighbor[axis] += sign
                if tuple(neighbor) not in cells:
                    planes.setdefault(pos[axis], {})[pos[u], pos[v]] = col
            for k, grid in planes.items():
                while grid:
                    i, j = min(grid, key=lambda p: (p[1], p[0]))
                    col = grid[i, j]
                    w = h = 1
                    while grid.get((i+w, j)) == col:
                        w += 1
                    while all(grid.get((i+t, j+h)) == col for t in range(w)):
                        h += 1
                    for di in range(w):
                        for dj in range(h):
                            del grid[i+di, j+dj]
                    verts = []
                    for du, dv in [(0, 0), (w, 0), (w, h), (0, h)]:
                        point = [0, 0, 0]
                        point[axis] = k+sign*0.5
                        point[u], point[v] = i+du-0.5, j+dv-0.5
                        point[2] += 0.5
                        verts.append(point)
                    m.geometry(verts, [(0, 1, 2, 3) if sign == 1 else (3, 2, 1, 0)], col)


def macbook():
    x, y = -1.34, 1.54
    pitch = 0.0095
    m = Model("macbook_vertical", (x, y, TOP), unit=DESK_UNIT*pitch)
    cells = {}
    alloy, light, dark, edge = "9ca5b1", "a5aeba", "909ba8", "b3bdc7"
    for swatch in (alloy, light, dark, edge):
        shader = material(swatch).node_tree.nodes["Principled BSDF"]
        shader.inputs["Metallic"].default_value = 0.54
        shader.inputs["Roughness"].default_value = 0.31

    # The foot tapers into two stepped jaws. Rubber lines their inner faces.
    for z in range(10):
        width = (26, 28, 28, 26, 22, 21, 20, 19, 18, 17)[z]
        depth = (10, 11, 11, 10, 9, 8, 8, 7, 7, 6)[z]
        for j in range(-depth, depth+1):
            for i in range(-width, width+1):
                if abs(i)+abs(j) > width+depth-3 or (z >= 4 and abs(j) < 3):
                    continue
                color = "metal" if z in (3, 9) else "rim"
                if z == 0 or (z >= 4 and abs(j) == 3):
                    color = "rubber"
                cells[i, j, z] = color

    # Lid, inset gasket and lower case each end on a separate stair at the rim.
    logo = [
        ".....##..", "....##...", ".........", ".###.###.", "#########",
        "#######..", "#######..", "########.", ".#######.", "..##.##..",
    ]
    for j, half_w, bottom, top, shell in [
        (-2, 27, 6, 46, alloy), (-1, 28, 5, 47, edge),
        (0, 27, 6, 46, "graphite"), (1, 28, 5, 47, "metal"), (2, 27, 6, 46, dark),
    ]:
        for z in range(bottom, top+1):
            corner = max(0, 3-min(z-bottom, top-z))
            for i in range(-half_w+corner, half_w-corner+1):
                color = shell
                if j == -2:
                    # Short satin grain marks follow the long direction of the lid.
                    tile = ((i+30+(z//2)%3)//5*31 + (z//2)*13) % 23
                    color = light if tile == 0 else dark if tile == 1 else alloy
                    if 0 <= 31-z < len(logo) and -4 <= i <= 4 and logo[31-z][i+4] == "#":
                        color = "graphite"
                cells[i, j, z] = color
    for i in (*range(-24, -15), *range(16, 25)):
        for z in (6, 7):
            cells[i, -3, z] = "graphite" if z == 6 else "metal"

    # USB-C ferrule and strain relief lead to a flat stepped cable behind the display.
    for i in range(29, 36):
        for j in (0, 1):
            for z in (12, 13):
                cells[i, j, z] = edge if i < 31 else "graphite"
    angle = 0.12
    dx = (DISPLAY_X-x)*LAYOUT_UNIT/DESK_UNIT/pitch
    dy = ((DISPLAY_Y-y)*LAYOUT_UNIT/DESK_UNIT+0.15)/pitch
    end_x = round(dx*math.cos(angle)+dy*math.sin(angle))
    end_y = round(-dx*math.sin(angle)+dy*math.cos(angle))
    cable = [(35, 1, 12), (38, 2, 12), (44, 7, 3), (51, 12, 0),
             (end_x-17, end_y+10, 0), (end_x, end_y+7, 4), (end_x, end_y, 17)]
    for start, end in itertools.pairwise(cable):
        steps = max(abs(b-a) for a, b in zip(start, end))
        for step in range(steps+1):
            i, j, z = (round(a+(b-a)*step/steps) for a, b in zip(start, end))
            for offset in (0, 1):
                cells[i, j+offset, z] = "graphite"
                cells[i, j+offset, z+1] = "graphite"
    with m.at(rz=angle):
        voxel_surface(m, cells)
    m.finish()


def keyboard_and_notes():
    m = Model("split_keyboard", (0.043, 0.855, TOP), unit=0.69)
    for side in [-1, 1]:
        with m.at((side * 0.36, 0, 0), rz=side * -0.22):
            m.box(0, 0, 0.015, 0.329, 0.211, 0.029, "linen")
            m.box(0, 0, 0.031, 0.318, 0.204, 0.017, "cream")
            for row in range(4):
                for col in range(6):
                    x = (col - 2.5) * 0.047
                    y = (row - 1.5) * 0.043 + (0.007 if col in (2, 3) else 0)
                    z = 0.049 + row * 0.002
                    m.box(x, y, z-0.003, 0.044, 0.040, 0.019, "linen")
                    m.box(x, y, z+0.009, 0.039, 0.035, 0.009, "cream")
                    m.box(x, y, z + 0.017, 0.033, 0.029, 0.008, "paper" if (row + col) % 7 else "cream")
                    m.box(x - 0.007, y + 0.005, z + 0.0215, 0.007, 0.003, 0.001, "ad9c85")
            if side == -1:
                m.box(-0.118, 0.106, 0.026, 0.083, 0.077, 0.040, "cream")
                m.cylinder(-0.118, 0.112, 0.063, 0.031, 0.043, "metal", 16)
                m.cylinder(-0.118, 0.112, 0.086, 0.026, 0.006, "lagoon", 16)
                m.box(-0.118, 0.125, 0.090, 0.004, 0.013, 0.002, "chalk")
            with m.at((-side * 0.111, -0.106, 0.012), rz=side * 0.20):
                m.box(0, 0, 0.016, 0.102, 0.054, 0.028, "linen")
                for x in [-0.024, 0.024]:
                    m.box(x, 0, 0.034, 0.042, 0.040, 0.018, "cream")
            m.box(side * 0.131, -0.102, 0.037, 0.022, 0.006, 0.005, "led")
    path = [
        (-0.24, 0.072, 0.019),
        (-0.18, 0.129, 0.012),
        (-0.125, 0.161, 0.008),
        (-0.077, 0.174, 0.008),
        (-0.059, 0.198, 0.008),
        (-0.082, 0.218, 0.008),
        (-0.113, 0.203, 0.008),
        (-0.110, 0.184, 0.014),
        (-0.060, 0.153, 0.012),
        (0.10, 0.151, 0.008),
        (0.20, 0.12, 0.009),
        (0.24, 0.073, 0.022),
    ]
    for a, b in itertools.pairwise(path):
        steps = max(1, math.ceil(max(abs(b[0]-a[0]), abs(b[1]-a[1])) / 0.022))
        for step in range(steps):
            x, y, z = (a[i] + (b[i]-a[i])*step/steps for i in range(3))
            nx, ny = (a[i] + (b[i]-a[i])*(step+1)/steps for i in range(2))
            m.box((x+nx)/2, y, z, abs(nx-x)+0.012, 0.012, 0.011, "chalk")
            if abs(ny-y) > 0.001:
                m.box(nx, (y+ny)/2, z+0.0002, 0.012, abs(ny-y)+0.010, 0.010, "chalk")
    m.finish()
    m = Model("center_notebook", (0.043, 0.813, TOP), unit=0.69)
    with m.at(rz=-0.11):
        m.box(0, 0, 0.009, 0.298, 0.173, 0.018, "vermilion")
        for side in [-1, 1]:
            m.box(side * 0.073, 0, 0.022, 0.142, 0.166, 0.021, "cream")
            m.box(side * 0.073, 0, 0.034, 0.139, 0.162, 0.006, "f0ca70")
            for j in range(6):
                for k in range(3):
                    m.box(
                        side * 0.073 - 0.048 + k * 0.031,
                        0.053 - j * 0.019,
                        0.038,
                        0.016 + R.random() * 0.013,
                        0.002,
                        0.001,
                        "ad976f",
                    )
        m.box(0, 0, 0.031, 0.010, 0.162, 0.007, "linen")
        with m.at((0.018, 0, 0.045), rz=-0.49):
            m.box(0, 0, 0, 0.011, 0.153, 0.010, "black")
            m.box(0, 0.059, 0.006, 0.004, 0.029, 0.004, "brass")
    m.finish()
    m = Model("mouse_pad", (0.955, 0.885, TOP))
    m.box(0, 0, 0.006, 0.674, 0.388, 0.012, "graphite")
    m.print_top(0, 0, 0.0125, 0.665, 0.380, "Wave study")
    with m.at((0.037, -0.020, 0.013), rz=-0.15):
        # Lofts over octagonal sections give the mouse a palm swell and a tapered nose.
        outline = [
            (-0.35, -0.50),
            (0.24, -0.50),
            (0.48, -0.30),
            (0.49, 0.32),
            (0.30, 0.5),
            (-0.34, 0.49),
            (-0.49, 0.27),
            (-0.49, -0.25),
        ]
        rings = [
            (0.10, 0.165, 0.002, 0),
            (0.107, 0.169, 0.023, 0),
            (0.094, 0.143, 0.044, -0.002),
            (0.064, 0.092, 0.062, -0.009),
        ]
        verts = [(x * w, y * d + offset, z) for w, d, z, offset in rings for x, y in outline]
        faces = [tuple(range(7, -1, -1)), tuple(range(24, 32))]
        faces += [
            (r * 8 + j, r * 8 + (j + 1) % 8, (r + 1) * 8 + (j + 1) % 8, (r + 1) * 8 + j)
            for r in range(3)
            for j in range(8)
        ]
        m.geometry(verts, faces, "chalk")
        m.box(0, 0.020, 0.064, 0.007, 0.027, 0.010, "metal")
        m.box(0, 0.045, 0.053, 0.003, 0.025, 0.004, "rim")
    m.finish()


def current_book():
    m = Model("current_book", (-1.79, -0.31, TOP), unit=1)
    with m.at(rz=math.radians(16)):
        m.box(0, 0, 0.002, 0.230, 0.308, 0.004, "b6a67e")
        m.box(0.001, 0, 0.015, 0.225, 0.303, 0.022, "paper")
        m.box(-0.113, 0, 0.015, 0.004, 0.308, 0.025, "b6a67e")
        with m.at((0.056, -0.153, 0.012), rz=-0.07):
            m.bar((0, 0.005, 0), (0, -0.023, -0.009), 0.010, 0.002, "wine")
        m.box(0, 0, 0.028, 0.230, 0.308, 0.004, "b6a67e")
        m.print_top(0, 0, 0.0302, 0.229, 0.307, "Four thousand weeks")
    m.finish()


def headphones():
    m = Model("headphones_stand", (-1.86, 0.82, TOP), unit=0.72)
    for i, x in enumerate([-0.205, 0.20]):
        with m.at((x, 0, 0), rz=math.radians(50 if i == 0 else 46)):
            m.cylinder(0, 0, 0.013, 0.115, 0.026, "graphite", 20)
            m.cylinder(0, 0, 0.030, 0.097, 0.009, "rubber", 20)
            m.box(0, 0, 0.194, 0.019, 0.024, 0.325, "metal")
            m.box(0, 0, 0.35, 0.117, 0.06, 0.022, "rubber")
            for side in (-1, 1):
                for x, z, w, h in [(0.139, 0.286, 0.024, 0.110), (0.128, 0.355, 0.034, 0.042),
                                   (0.109, 0.384, 0.040, 0.028), (0.083, 0.405, 0.046, 0.023),
                                   (0.052, 0.420, 0.050, 0.022)]:
                    m.box(side*x, -0.014, z, w, 0.055, h, "graphite")
            m.box(0, -0.014, 0.430, 0.083, 0.056, 0.023, "graphite")
            m.box(0, -0.014, 0.412, 0.108, 0.066, 0.018, "rubber")
            for side in [-1, 1]:
                with m.at((side * 0.125, -0.012, 0.220), ry=-side * 0.115):
                    for offset, radius, depth, col in [
                        (-0.014, 0.080, 0.043, "rubber"),
                        (0.014, 0.077, 0.028, "mustard" if i else "rim"),
                        (0.031, 0.065, 0.013, "cream" if i else "graphite"),
                        (0.040, 0.054, 0.008, "mesh"),
                    ]:
                        with m.at((side * offset, 0, 0), ry=PI / 2):
                            m.box(0, 0, 0, radius*1.65, radius*1.65, depth, col)
                            for sign in (-1, 1):
                                m.box(sign*radius*0.91, 0, 0, radius*0.18, radius*1.12, depth, col)
                                m.box(0, sign*radius*0.91, 0, radius*1.12, radius*0.18, depth, col)
                    for k in range(-2, 3):
                        m.box(side * 0.046, k * 0.015, 0, 0.005, 0.006, 0.082 - abs(k) * 0.009, "graphite")
    m.finish()


def porygon():
    m = Model("porygon_plush", (-1.31, 0.76, TOP), unit=0.0085)
    cells = {}
    pink, blush, rose = "df637e", "f2879b", "b64b6d"
    cyan, ice, teal = "58b9ca", "88d8de", "37879e"

    # Cut planar cheeks and shoulders into the lattice. The shallow planes leave
    # Porygon's characteristic facets visible between the individual stair steps.
    def facet(x, y, z, rx, ry, rz):
        a, b, c = abs(x/rx), abs(y/ry), abs(z/rz)
        return max(a, b, c) <= 1 and a+b <= 1.53 and a+c <= 1.55 and b+c <= 1.58 and a+b+c <= 2.05

    for z in range(26):
        for y in range(-18, 23):
            for x in range(-11, 12):
                color = None
                # Two splayed wedge feet and a rising, tapered tail.
                foot_x = abs(x) - 5.5 - max(0, -y)*0.16
                if facet(foot_x, y+2, z-2.2, 3.4, 6.4, 2.6):
                    color = ice if z >= 4 else teal if z == 0 else cyan
                if 5 <= y <= 21:
                    t = (y-5)/16
                    if abs(x-2*t) <= 3.4-2.5*t and abs(z-(8+11*t)) <= 3.1-1.8*t:
                        color = ice if z >= 9+11*t else cyan if x >= 0 else teal
                if facet(x, y-1, z-9, 7.3, 8.6, 6.7):
                    bib = z < 10.3 - 0.39*y
                    color = (ice if y <= -4 else cyan) if bib else (rose if y >= 5 else pink)
                # The crown sweeps back to a point above the nape.
                if 0 <= y <= 8 and abs(x) <= 4.5-y*0.45 and 19+y*0.46 <= z <= 22+y*0.44:
                    color = blush if z > 21+y*0.44 else pink
                if facet(x, y+4.6, z-18.7, 6.3, 6.9, 5.9):
                    color = blush if z >= 22 else rose if y >= 0 and z <= 18 else pink
                    # Stitched side eyes follow each cheek around the turn toward the bill.
                    if abs(x) >= 4 and ((y+7)/2.8)**2 + ((z-19.8)/2.65)**2 <= 1.15:
                        color = "fffaed"
                        if -9 <= y <= -8 and 19 <= z <= 21:
                            color = "212335"
                if -17 <= y <= -9:
                    t = (-y-9)/8
                    if abs(x) <= 4.7-2.6*t and abs(z-(17.2-2.1*t)) <= 2.3-1.3*t:
                        color = ice if z >= 17.3-2*t else cyan if abs(x) < 4 else teal
                if color:
                    cells[x, y, z] = color
    with m.at(rz=math.radians(-19)):
        voxel_surface(m, cells)
    m.finish()


def gengar():
    pitch = 0.0141
    m = Model("gengar_plush", ((CASE_LEFT+CASE_RIGHT)/2, BACK-0.30, SHELVES[-1]+0.055), unit=pitch)
    coat, velvet, shadow = "7547aa", "8251b8", "58397e"
    cells = {}

    def ellipsoid(center, radii, color):
        cx, cy, cz = center
        rx, ry, rz = radii
        for x in range(math.ceil(cx-rx), math.floor(cx+rx)+1):
            for y in range(math.ceil(cy-ry), math.floor(cy+ry)+1):
                for z in range(math.ceil(cz-rz), math.floor(cz+rz)+1):
                    if ((x-cx)/rx)**2 + ((y-cy)/ry)**2 + ((z-cz)/rz)**2 <= 1:
                        cells[x, y, z] = color

    # All parts share a lattice, so the silhouette has no seams between the haunches and head.
    ellipsoid((0, 0, 10), (10.6, 7.4, 9.35), coat)
    # Flatten the muzzle by two voxels so the eyes and teeth read in the elevated hero view.
    cells = {pos: col for pos, col in cells.items() if pos[1] >= -5}
    for side in (-1, 1):
        ellipsoid((side*5.7, -2.5, 2), (4.0, 4.5, 2.5), velvet)
        ellipsoid((side*9.8, -0.5, 7.2), (2.8, 3.4, 3.3), coat)
        for level in range(9):
            radius = (9-level)*0.47
            cx = side*(6 + level*0.58)
            for x in range(math.ceil(cx-radius), math.floor(cx+radius)+1):
                for y in range(-math.ceil(radius), math.ceil(radius)+1):
                    if abs(x-cx) + 0.55*abs(y) <= radius+0.32:
                        cells[x, y, 16+level] = velvet if y <= 0 else coat
    for x, y, z, height in [(0, 4, 17, 5), (-4, 5, 15, 5), (4, 5, 15, 5),
                             (-7, 4, 12, 4), (7, 4, 12, 4), (0, 6, 12, 5)]:
        for level in range(height):
            half = (height-level)//2
            for dx in range(-half, half+1):
                for dy in range(-half, half+1):
                    cells[x+dx, y+dy+level//2, z+level] = shadow

    # Embroider the frontmost voxel in each column. The grin wraps around the cheeks.
    front = {}
    for x, y, z in cells:
        front[x, z] = min(y, front.get((x, z), y))
    for (x, z), y in front.items():
        a = abs(x)
        if 2 <= a <= 8:
            brow = 13 + (a-2)//2
            eye_base = 12 + int(a >= 7)
            if eye_base <= z <= brow:
                cells[x, y, z] = "df2142" if z == eye_base else "ff4251"
                if a == 5 and z in (13, 14):
                    cells[x, y, z] = "6b193c"
        if a <= 8:
            lip = 9 + int(a >= 5) + int(a >= 7)
            chin = 5 + int(a >= 4) + int(a >= 6) + 2*int(a >= 8)
            if chin-1 <= z <= lip:
                ink = "432741"
                if chin <= z <= lip-1:
                    ink = "fff0d9" if z > chin else "ecd6c7"
                    if (a == 2 and z <= lip-2) or (a == 6 and z >= chin+1):
                        ink = "8e6475"
                cells[x, y, z] = ink
        # Carry the embroidery around each stair tread at the temples and cheeks.
        if cells[x, y, z] not in (coat, velvet, shadow) and (x, y+1, z) in cells:
            cells[x, y+1, z] = cells[x, y, z]

    # Local -Y is the embroidered face. Aim it at the chair pivot in plan.
    with m.at(rz=math.atan2(0.07-(CASE_LEFT+CASE_RIGHT)/2, BACK-0.30+0.245)):
        voxel_surface(m, cells)
    m.finish()


def mug():
    origin = (1.43, 0.935, TOP)
    m = Model("coffee_mug", origin)
    n = 14
    rings = [(0.060, 0), (0.073, 0.019), (0.073, 0.150), (0.062, 0.150), (0.062, 0.121)]
    pts = [(r * math.cos(i * TAU / n), r * math.sin(i * TAU / n), z) for r, z in rings for i in range(n)]
    for j, c in enumerate(["wine", "vermilion", "coral", "wine"]):
        faces = [
            (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)
        ]
        m.geometry(pts, faces, c)
    m.cylinder(0, 0, 0.123, 0.0619, 0.005, "coffee", n)
    for x in [-0.017, 0.005]:
        m.box(x, -0.039, 0.126, 0.018, 0.004, 0.001, "oak")
    for a, b in [
        ((0.062, 0, 0.122), (0.112, 0, 0.122)),
        ((0.112, 0, 0.122), (0.125, 0, 0.105)),
        ((0.125, 0, 0.105), (0.125, 0, 0.064)),
        ((0.125, 0, 0.064), (0.102, 0, 0.046)),
        ((0.102, 0, 0.046), (0.064, 0, 0.046)),
    ]:
        m.bar(a, b, 0.017, 0.020, "vermilion")
    obj = m.finish()
    empty = bpy.data.objects.new("coffee_steam_anchor", None)
    bpy.context.collection.objects.link(empty)
    empty.parent = obj
    empty.location = (0, 0, 0.131 * DESK_UNIT)
    empty.empty_display_size = 0.026
    SCENE_MESHES.append(empty)
    # Three.js recursively raycasts children. Keep the attachment transform as an Empty.
    hit_material = material("Steam interaction")
    hit_material.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0
    proxy = Model("Steam hit area", unit=1)
    proxy.box(0, 0, 0, 0.015, 0.015, 0.004, "Steam interaction")
    proxy.finish().parent = empty


def rack():
    m = Model("homelab_rack", (-1.82, RETURN_FRONT + 0.40, 0.115))
    m.scale = (1.03, 0.95, 0.93)
    for x in [-0.224, 0.224]:
        for y in [-0.17, 0.17]:
            m.box(x, y, 0.035, 0.063, 0.057, 0.07, "rubber")
    m.box(0, 0, 0.269, 0.537, 0.43, 0.405, "graphite")
    for x in [-0.26, 0.26]:
        m.box(x, -0.221, 0.269, 0.030, 0.026, 0.419, "metal")
    for j in range(3):
        z = 0.134 + j * 0.124
        m.box(0, -0.225, z, 0.48, 0.024, 0.112, "586774" if j == 0 else "414d5e")
        for k in range(8):
            m.box(-0.184 + k * 0.027, -0.240, z + 0.005, 0.014, 0.006, 0.049, "black")
        for k in range(3):
            m.box(0.072 + k * 0.027, -0.24, z - 0.016, 0.012, 0.007, 0.008, "led" if k != j else "amber")
        m.box(0.171, -0.244, z, 0.049, 0.014, 0.042, "graphite")
        m.box(0.169, -0.253, z, 0.025, 0.004, 0.014, "metal")
    for k in range(8):
        m.box(0.269, -0.137 + k * 0.037, 0.285, 0.006, 0.017, 0.191, "black")
    m.finish()


def chair():
    m = Model("Task chair • graphite mesh", (0.07, -0.245, 0.034))
    m.scale = (0.90, 0.88, 0.96)
    with m.at(rz=math.radians(-20)):
        m.cylinder(0, 0, 0.214, 0.038, 0.31, "metal")
        m.cylinder(0, 0, 0.292, 0.055, 0.13, "graphite")
        for i in range(5):
            a = TAU * i / 5
            tip = (0.326 * math.cos(a), 0.326 * math.sin(a), 0.071)
            m.bar((0, 0, 0.138), tip, 0.048, 0.036, "graphite")
            with m.at(tip, rz=a):
                m.box(0.004, 0, -0.031, 0.072, 0.083, 0.063, "black")
                for side in (-1, 1):
                    m.box(0.004, side*0.043, -0.045, 0.060, 0.021, 0.040, "mesh")
                    m.box(0.004, side*0.043, -0.067, 0.038, 0.022, 0.012, "rubber")
        m.box(0, 0, 0.359, 0.324, 0.30, 0.073, "graphite")

        def cushion(w, d, z, h, c):
            cut = 0.055
            ring = [
                (-w / 2 + cut, -d / 2),
                (w / 2 - cut, -d / 2),
                (w / 2, -d / 2 + cut),
                (w / 2, d / 2 - cut),
                (w / 2 - cut, d / 2),
                (-w / 2 + cut, d / 2),
                (-w / 2, d / 2 - cut),
                (-w / 2, -d / 2 + cut),
            ]
            verts = [(x, y, z + dz) for dz in [0, h] for x, y in ring]
            m.geometry(
                verts,
                [tuple(reversed(range(8))), tuple(range(8, 16))]
                + [(i, (i + 1) % 8, (i + 1) % 8 + 8, i + 8) for i in range(8)],
                c,
            )

        cushion(0.494, 0.45, 0.386, 0.063, "graphite")
        cushion(0.478, 0.434, 0.449, 0.026, "mesh")
        for s in [-1, 1]:
            m.box(s * 0.267, 0.005, 0.501, 0.030, 0.052, 0.221, "metal")
            m.box(s * 0.258, 0.005, 0.62, 0.055, 0.191, 0.034, "graphite")
            m.box(s*0.258, 0.003, 0.644, 0.070, 0.175, 0.018, "mesh")
        m.bar((0, -0.14, 0.36), (0, -0.26, 0.66), 0.080, 0.045, "graphite")
        # Mesh back faces the camera. Change section width and rake through the lumbar curve.
        stations = [
            (0.49, 0.163, -0.227),
            (0.56, 0.211, -0.243),
            (0.67, 0.226, -0.217),
            (0.84, 0.219, -0.245),
            (1.02, 0.210, -0.278),
            (1.073, 0.174, -0.285),
        ]
        for (z, w, y), (zz, ww, yy) in itertools.pairwise(stations):
            for s in [-1, 1]:
                m.bar((s * w, y, z), (s * ww, yy, zz), 0.031, 0.034, "graphite")
            count = max(1, round((zz - z) / 0.027))
            for j in range(count):
                t = j / count
                u = w + (ww - w) * t
                v = y + (yy - y) * t
                m.box(0, v, z + (zz - z) * t, 2 * u, 0.015, 0.013, "mesh")
                for k in range(-3, 4):
                    m.box((k+0.35*(j%2))*u/4, v-0.010, z+(zz-z)*t, 0.017, 0.008, 0.014, "56606b")
            for k in range(-7, 8):
                m.bar((w * k / 8, y + 0.006, z), (ww * k / 8, yy + 0.006, zz), 0.008, 0.012, "graphite")
        for z, w, y in [stations[0], stations[-1]]:
            m.box(0, y, z, 2 * w, 0.034, 0.032, "graphite")
        m.box(0, -0.244, 0.645, 0.39, 0.023, 0.038, "graphite")
    m.finish()


def window_plant():
    m = Model("Window succulent • terracotta", (-2.28, -0.48, 1.062), unit=0.72)
    for z, w, h, col in [(0.016, 0.100, 0.032, "a85d44"), (0.059, 0.132, 0.054, "c67853"),
                         (0.103, 0.158, 0.034, "df9466"), (0.121, 0.125, 0.008, "endgrain")]:
        m.box(0, 0, z, w, w, h, col)
    for i, (x, y) in enumerate([(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (0, 0)]):
        for j in range(4):
            r = 0.019 + j*0.012
            w = (0.035, 0.050, 0.037, 0.019)[j]
            m.box(x*r, y*r, 0.134+j*(0.040 if i == 6 else 0.023), w, w, 0.041,
                  ("3c7974", "508b79", "72ab8e", "9dc4a2")[j])
    m.finish()


def bookshelf():
    x = (CASE_LEFT + CASE_RIGHT) / 2
    m = Model("bookshelf", (x, BACK, 0))
    w, d = CASE_RIGHT - CASE_LEFT, 0.56
    top = SHELVES[-1]
    m.box(0, -0.034, top/2, w, 0.068, top, "543c32")
    for side in [-1, 1]:
        m.box(side*(w/2-0.027), -d/2, top/2, 0.054, d, top, "endgrain")
        m.box(side*(w/2-0.027), -d, top/2, 0.054, 0.015, top, "grain")
    m.box(0, -d/2+0.025, 0.053, w-0.06, d-0.05, 0.106, "trim")
    for level in SHELVES:
        m.box(0, -d/2, level, w, d, 0.035, "walnut")
        m.box(0, -d-0.008, level, w, 0.017, 0.039, "grain")
        if level > SHELVES[0]:
            m.box(0, -d+0.082, level-0.022, w-0.12, 0.027, 0.009, "shelf_glow")

    m.box(0, -d/2, top+0.025, w+0.042, d+0.036, 0.020, "grain")
    m.box(0, -d/2, top+0.045, w+0.068, d+0.066, 0.020, "Walnut veneer", tile=0.33)

    def volume(left, z, width, height, color, lean, offset):
        with m.at((left, -0.345+offset, z), ry=lean):
            m.box(width/2, 0, height/2, width-0.012, 0.248, height-0.014, "beab88")
            for edge in (0.004, width-0.004):
                m.box(edge, 0, height/2, 0.008, 0.275, height, color)
            m.box(width/2, -0.132, height/2, width, 0.021, height, color)
            for edge in (0.012, height-0.012):
                m.box(width/2, -0.145, edge, width, 0.014, 0.014, color)
            for stripe in (0.14, 0.72, 0.78):
                m.box(width/2, -0.145, height*stripe, width*0.72, 0.005, 0.008, "bca478")

    colors = ["b95342", "344e6a", "d79d42", "d3c4a5", "819758", "545260"]
    for row, (widths, heights) in enumerate([
        ([0.13,0.12,0.10,0.15,0.13], [0.24,0.29,0.27,0.34,0.26]),
        ([0.10,0.13,0.11], [0.29,0.33,0.26]),
        ([0.11,0.11,0.085,0.125,0.10,0.095], [0.25,0.29,0.27,0.32,0.26,0.30]),
        ([0.12,0.11,0.11,0.14,0.10], [0.32,0.28,0.25,0.31,0.26]),
    ]):
        bottom = SHELVES[row]+0.018
        left = -w/2+0.067
        for i, (width, height) in enumerate(zip(widths, heights)):
            lean = 0.21 if row in (0,2,3) and i == len(widths)-1 else 0
            volume(left, bottom + width*math.sin(lean), width, height, colors[(row*2+i)%6], lean,
                   (0, -0.038, 0.031, -0.016)[(i+row)%4])
            left += width + 0.008
        if row == 1:
            for i, c in enumerate(["344c55", "aa704b", "718169"]):
                with m.at((0.205, -0.34, bottom+0.043*i), rz=(i-1)*0.055):
                    m.box(0, 0, 0.021, 0.31-0.011*i, 0.28, 0.042, c)
                    m.box(0, -0.142, 0.021, 0.248, 0.005, 0.024, "cab99a")
    m.finish()


def lamp(name, kind, loc, target, power, color):
    data = bpy.data.lights.new(name, kind)
    data.energy = power
    data.color = color
    data.volume_factor = 0
    obj = bpy.data.objects.new(name, data)
    obj.visible_volume_scatter = kind == "SPOT"
    bpy.context.collection.objects.link(obj)
    obj.location = (loc[0] * LAYOUT_UNIT, loc[1] * LAYOUT_UNIT, loc[2])
    target = (target[0] * LAYOUT_UNIT, target[1] * LAYOUT_UNIT, target[2])
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    return data


def area(name, loc, target, power, color, width, height):
    data = lamp(name, "AREA", loc, target, power, color)
    data.shape = "RECTANGLE"
    data.size, data.size_y = width, height
    return data


def window_air():
    # Only the window lights scatter in this bounded volume. It stays out of the GLB.
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.20, 1.08))
    air = bpy.context.object
    air.name = "Window air"
    air.dimensions = (3.22, 1.99, 2.18)
    air.display_type = "WIRE"
    mat = bpy.data.materials.new("Moonlit air")
    tree = mat.node_tree
    tree.nodes.remove(tree.nodes.get("Principled BSDF"))
    scatter = tree.nodes.new("ShaderNodeVolumeScatter")
    scatter.inputs["Density"].default_value = 0.135
    scatter.inputs["Anisotropy"].default_value = 0.16
    tree.links.new(scatter.outputs["Volume"], tree.nodes["Material Output"].inputs["Volume"])
    air.data.materials.append(mat)


def fog_glow(scene):
    tree = bpy.data.node_groups.new("Night halation", "CompositorNodeTree")
    tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    source = tree.nodes.new("CompositorNodeRLayers")
    glow = tree.nodes.new("CompositorNodeGlare")
    for key, value in {"Type": "Fog Glow", "Quality": "High", "Threshold": 0.64,
                       "Strength": 0.78, "Size": 0.62}.items():
        glow.inputs[key].default_value = value
    output = tree.nodes.new("NodeGroupOutput")
    tree.links.new(source.outputs["Image"], glow.inputs["Image"])
    tree.links.new(glow.outputs["Image"], output.inputs["Image"])
    scene.compositor_effects.new("Night halation").node_group = tree


def camera(name, loc, target, scale):
    data = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
    data.type = "ORTHO"
    data.ortho_scale = scale
    data.lens = 36
    return obj


def frame_miniature(cam, aspect, margin):
    cam.data.type = "PERSP"
    cam.data.lens = 65
    cam.data.sensor_fit = "HORIZONTAL"
    bpy.context.view_layer.update()
    rotation = cam.rotation_euler.to_matrix()
    points = [rotation.transposed() @ (obj.matrix_world @ vertex.co)
              for obj in SCENE_MESHES if obj.type == "MESH" for vertex in obj.data.vertices]
    # Every vertex must fit in the same perspective frustum, including the front of the plinth.
    slopes = [cam.data.sensor_width/(2*cam.data.lens)*(1-2*margin)]
    slopes.append(slopes[0]/aspect)
    bounds = [(max(p[i]+s*p.z for p in points), min(p[i]-s*p.z for p in points))
              for i, s in enumerate(slopes)]
    distance = max((hi-lo)/(2*s) for (hi, lo), s in zip(bounds, slopes))
    cam.location = rotation @ Vector((*(0.5*(hi+lo) for hi, lo in bounds), distance))


def setup_studio():
    scene = bpy.context.scene
    # Fixed CPU samples keep the fine volume gradients reproducible across builds.
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.seed = 2407
    scene.cycles.samples = 64
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_use_gpu = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 0
    scene.cycles.volume_bounces = 1
    scene.unit_settings.system = "METRIC"
    scene.world = bpy.data.worlds.new("Midnight obsidian")
    bg = scene.world.node_tree.nodes.get("Background")
    scene.render.dither_intensity = 0
    # AgX maps this world input to #060914 in the finished PNG.
    bg.inputs["Color"].default_value = (*map(linear, rgb("151624")), 1)
    bg.inputs["Strength"].default_value = 1
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    fog_glow(scene)
    window_air()

    # The window is a print on solid plaster. Start the shafts on the room side
    # of two panes so the muntin leaves a dark break in the light.
    for name, y, power in [("Moon through upper pane", 0.38, 104),
                           ("Moon through near pane", -0.27, 57)]:
        origin, target = (-2.28, y, 1.72), (0.38, y-0.75, 0.07)
        beam = lamp(name, "SPOT", origin, target, power, (0.16, 0.40, 1))
        beam.spot_size = math.radians(32)
        beam.spot_blend = 0.42
        beam.shadow_soft_size = 0.05
        beam.use_square = True
        beam.volume_factor = 2.65
        # Lift the shaft in air without bleaching the headphones under it.
        shaft = lamp(name + " haze", "SPOT", origin, target, power * 2.65, (0.11, 0.35, 1))
        shaft.spot_size = math.radians(30)
        shaft.spot_blend = 0.4
        shaft.volume_factor = 1
        haze = bpy.data.objects[shaft.name]
        haze.visible_diffuse = False
        haze.visible_glossy = False
        haze.visible_transmission = False
    area("Window reveal", (-2.23, 0.30, 1.40), (-1.4, 0.55, 0.80),
         8.5, (0.22, 0.50, 1), 0.59, 0.28)
    area("Silk fill", (2.75, -2.7, 2.3), (-0.6, 0.72, 0.79),
         10, (0.47, 0.42, 0.82), 1.7, 1.35)
    area("Moonlit joinery", (-1.45, -1.85, 0.64), (-1.82, -0.77, 0.38),
         1.8, (0.32, 0.45, 0.89), 0.48, 0.21)
    area("Plinth grazing light", (2.45, -2.7, 0.22), (0.25, -1.05, -0.12),
         2.8, (0.50, 0.38, 0.60), 1.1, 0.22)
    area("Walnut rim", (-0.34, 1.36, 2.63), (-0.25, -0.48, 0.59),
         12, (0.52, 0.58, 1), 1.12, 0.18)
    area("Chair edge", (1.0, -1.45, 1.46), (0.12, -0.3, 0.64),
         4.0, (0.42, 0.51, 0.94), 0.70, 0.15)
    area("Aluminum glint", (-1.05, 0.05, 1.62), (-1.40, 1.53, 0.96),
         3.3, (0.61, 0.77, 1), 0.48, 0.085)
    area("Ceramic glint", (2.12, 0.28, 1.18), (1.43, 0.935, 0.86),
         1.35, (1, 0.48, 0.29), 0.20, 0.07)
    area("Display bounce", (DISPLAY_X, 1.18, 1.18), (0.16, 0.74, TOP),
         13, (1, 0.64, 0.38), 1.06, 0.23)
    area("Babel sky spill", (0.30, 1.55, 1.52), (0.2, 1.72, 1.63),
         1.25, (0.18, 0.46, 0.9), 1.32, 0.26)
    area("Poster reflection", (-1.37, 0.48, 1.67), (-1.78, BACK, 1.59),
         3.1, (0.52, 0.62, 1), 0.64, 0.38)
    area("Rack diode spill", (-1.66, -0.88, 0.26), (-1.5, -1.04, 0.03),
         0.28, (0.035, 0.8, 0.90), 0.12, 0.06)
    case_x = (CASE_LEFT + CASE_RIGHT) / 2
    area("Velvet rim", (2.66, 1.62, 2.28), (case_x, 1.39, 2.05),
         3.0, (0.49, 0.31, 0.95), 0.38, 0.17)
    area("Velvet face", (2.16, 0.91, 1.93), (case_x, 1.39, 2.02),
         0.72, (1, 0.45, 0.23), 0.25, 0.09)
    for i, level in enumerate(SHELVES[1:]):
        strip = area(f"Shelf wash {i+1}", (case_x, BACK-0.55, level-0.044),
                     (case_x, BACK-0.32, level-0.23), 2.25, (1, 1, 1), 0.39, 0.045)
        strip.use_temperature = True
        strip.temperature = 2400
    hero = camera("Camera_Hero", (3.05, -7.2, 5.15), (0, 0.16, 0.91), 5.74)
    frame_miniature(hero, 1600/1000, 0.083)
    return [
        (hero, "hero_iso", 1600, 1000),
        (camera("Camera_Desk", (1.35, -4.9, 4.57), (-0.12, 0.53, 1.10), 3.79), "closeup_desk", 1280, 800),
        (camera("Camera_Alternate", (1.0, -5.8, 3.10), (0.0, 0.24, 1.08), 5.45), "angle_alt", 1280, 800),
    ]


def web_paint(name, metallic):
    mat = bpy.data.materials.new(name)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = 0.84
    attr = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Paint"
    mat.node_tree.links.new(attr.outputs["Color"], shader.inputs["Base Color"])
    return mat


def batch_paint(mesh, paint, metal):
    """Collapse solid paint swatches into a single draw per surface finish."""
    palette = list(mesh.materials)
    surfaces = []
    for mat in palette:
        shader = mat.node_tree.nodes.get("Principled BSDF")
        if (shader.inputs["Base Color"].is_linked or shader.inputs["Emission Strength"].default_value
                or not math.isclose(shader.inputs["Roughness"].default_value, 0.84, abs_tol=1e-5)
                or shader.inputs["Alpha"].default_value < 1):
            surfaces.append(mat)
        else:
            surfaces.append(metal if shader.inputs["Metallic"].default_value else paint)
    if surfaces == palette:
        return
    colors = mesh.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="CORNER")
    batches = list(dict.fromkeys(surfaces))
    indices = []
    for face in mesh.polygons:
        slot = face.material_index
        dest = surfaces[slot]
        indices.append(batches.index(dest))
        tint = palette[slot].diffuse_color if dest in (paint, metal) else (1, 1, 1, 1)
        for loop in face.loop_indices:
            colors.data[loop].color = tint
    mesh.materials.clear()
    for mat in batches:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", indices)
    mesh.update()


def export_web(path, hero):
    """Use punctual lights on the web. Keep editable paint and softboxes in the blend."""
    from io_scene_gltf2 import is_draco_available

    if not is_draco_available():
        raise RuntimeError("The office GLB requires a Blender build with a Draco encoder.")

    bpy.ops.object.select_all(action="DESELECT")
    hero.select_set(True)
    paint, metal = web_paint("Voxel paint", 0), web_paint("Brushed hardware", 0.42)
    originals = []
    spots = []
    try:
        for obj in SCENE_MESHES:
            obj.select_set(True)
            if obj.type == "MESH":
                originals.append((obj, obj.data))
                obj.data = obj.data.copy()
                batch_paint(obj.data, paint, metal)
        for softbox in list(bpy.context.scene.objects):
            if softbox.type != "LIGHT" or not softbox.visible_diffuse:
                continue
            source = softbox.data
            lamp = bpy.data.lights.new("Web " + softbox.name, "SPOT")
            lamp.color = source.color
            if source.use_temperature:
                lamp.color = tuple(c * t for c, t in zip(source.color, source.temperature_color))
            lamp.energy = source.energy * 0.32
            lamp.spot_size = source.spot_size if source.type == "SPOT" else math.radians(130)
            lamp.spot_blend = source.spot_blend if source.type == "SPOT" else 0.8
            obj = bpy.data.objects.new(lamp.name, lamp)
            bpy.context.collection.objects.link(obj)
            obj.matrix_world = softbox.matrix_world.copy()
            obj.select_set(True)
            spots.append(obj)
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_cameras=True,
            export_lights=True,
            export_import_convert_lighting_mode="RAW",
            export_vertex_color="ACTIVE",
            export_animations=False,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=16,
            export_draco_texcoord_quantization=14,
        )
    finally:
        for obj, original in originals:
            temporary = obj.data
            obj.data = original
            bpy.data.meshes.remove(temporary)
        for obj in spots:
            light = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.lights.remove(light)
        for mat in [paint, metal]:
            bpy.data.materials.remove(mat)


def build():
    R.seed(2407)
    MATS.clear()
    SCENE_MESHES.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        print_material("Babel at dusk", babel(), directory, 2.48)
        night_view(directory)
        textiles(directory)
        surface_tiles(directory)
        for i, name in enumerate(FILMS):
            print_material(name, poster(name, i), directory)
    walls_and_floor()
    poster_gallery()
    desk()
    monitor()
    keyboard_and_notes()
    bookshelf()
    current_book()
    headphones()
    porygon()
    gengar()
    mug()
    rack()
    chair()
    window_plant()
    macbook()
    shots = setup_studio()
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.resolution_percentage = 100
    scene.camera = shots[0][0]
    scene.render.resolution_x, scene.render.resolution_y = shots[0][2:]
    for screen in bpy.data.screens:
        for area_ui in screen.areas:
            if area_ui.type == "VIEW_3D":
                area_ui.spaces.active.region_3d.view_perspective = "CAMERA"
                area_ui.spaces.active.overlay.show_overlays = False
                area_ui.spaces.active.shading.color_type = "MATERIAL"
    model_path = ROOT / "public/models/office_diorama.glb"
    render_dir = ROOT / "blender/renders"
    render_dir.mkdir(exist_ok=True, parents=True)
    model_path.parent.mkdir(exist_ok=True, parents=True)
    scene.render.filepath = "//renders/hero_iso.png"
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "blender/office_diorama.blend"), compress=True)
    export_web(model_path, shots[0][0])
    for cam, name, w, h in shots:
        scene.camera = cam
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        scene.render.filepath = str(render_dir / (name + ".png"))
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build()
