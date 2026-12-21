"""
Builds the anatomy explorer's 3D model from the Z-Anatomy Blender file.

Takes the bones and muscles listed in STRUCTURES, bakes each into its world
position, merges groups (all twelve ribs on a side, the four quadriceps,
...) into one clickable mesh each, slims down anything heavy, and writes a
GLB per layer. A third layer, muscle-body, is every other muscle and tendon,
for the muscle view to look like a whole body (see BODY_* below).

Run with Blender's Python module, not the system Python:

    pip install bpy                     # in a venv; big, keep it out of the repo
    python tools/anatomy/build.py /path/to/Z-Anatomy/Startup.blend

Then compress (needs Node):

    npx @gltf-transform/cli optimize public/premium/anatomy/<layer>.raw.glb \\
        public/premium/anatomy/<layer>.glb --compress meshopt --simplify false \\
        --join false --instance false

for each of skeleton, muscles and muscle-body.

See tools/anatomy/README.md for where the source file comes from and the
licence that applies to what this writes.
"""

import json
import os
import re
import sys

import bpy  # must come first: the pip build of bpy is what puts bmesh on the path
import bmesh  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO, "public", "premium", "anatomy")
LANDMARKS_OUT = os.path.join(REPO, "components", "premium", "anatomy", "landmarks.json")
JOINT_CENTRES_OUT = os.path.join(REPO, "components", "premium", "anatomy", "joint-centres.json")

# Output node name -> the Z-Anatomy meshes merged into it.
#
# Node names are the contract with the app: components/premium/anatomy/
# structures.ts keys its labels by them. A node is "<id>" for a midline bone
# or "<id>_l" / "<id>_r" for the body's own left and right; ids use hyphens so
# the side suffix is always the part after the last underscore.
#
# Z-Anatomy names its main meshes "<Name>.l" / "<Name>.r"; its ".i", ".j",
# ".ol", ".el" etc. objects are 2-vertex labels and attachment markers and
# are never used. Left out on purpose even where Z-Anatomy files them with
# the skeleton: nasal cartilages (not bone), the frontal and sphenoid sinuses
# (air spaces), the ear ossicles (inside the skull, unclickable), the hyoid,
# the costal cartilages, and the sesamoid bones of the foot.

SIDES = ("l", "r")
ORDINALS = ("First", "Second", "Third", "Fourth", "Fifth")
RIBS = ORDINALS + ("Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth")
TEETH = (
    "medial incisor", "lateral incisor", "canine", "first premolar", "second premolar",
    "first molar tooth", "second molar tooth",
)
CRANIUM_MIDLINE = ("Frontal bone", "Occipital bone", "Sphenoid bone", "Ethmoid bone", "Vomer")
CRANIUM_PAIRED = (
    "Parietal bone", "Temporal bone", "Zygomatic bone", "Maxilla", "Nasal bone",
    "Lacrimal bone", "Palatine bone", "Inferior nasal concha bone",
)
CARPALS = (
    "Scaphoid bone", "Lunate bone", "Triquetrum bone", "Pisiform bone",
    "Trapezium bone", "Trapezoid bone", "Capitate bone", "Hamate bone",
)
# The talus is a tarsal too, but it gets a node of its own: it's one of the
# articulating bones of the ankle joint, so the explorer needs to pick it out.
TARSALS = (
    "Calcaneus", "Navicular bone", "Cuboid bone",
    "Medial cuneiform bone", "Intermediate cuneiform bone", "Lateral cuneiform bone",
)


def phalanges(limb):
    """Z-Anatomy's names for one hand's or foot's 14 phalanges ("finger of foot" is TA2 for toe)."""
    return [
        f"{segment} phalanx of {digit.lower()} finger of {limb}"
        for digit in ORDINALS
        for segment in ("Proximal", "Middle", "Distal")
        if not (digit == "First" and segment == "Middle")  # the thumb and big toe have two
    ]


def paired(node_id, names):
    """One node per side, each merging that side's copy of every listed mesh."""
    return {f"{node_id}_{side}": [f"{name}.{side}" for name in names] for side in SIDES}


STRUCTURES = {
    "skeleton": {
        # Skull. Upper teeth go with the cranium and lower with the mandible,
        # matching the bone each set sits in; a skull without them looks wrong.
        "cranium": list(CRANIUM_MIDLINE)
        + [f"{name}.{side}" for name in CRANIUM_PAIRED for side in SIDES]
        + [f"Upper {tooth}.{side}" for tooth in TEETH for side in SIDES],
        "mandible": ["Mandible"] + [f"Lower {tooth}.{side}" for tooth in TEETH for side in SIDES],
        # Spine
        "cervical-vertebrae": ["Atlas (C1)", "Axis (C2)"] + [f"Vertebra C{i}" for i in range(3, 8)],
        "thoracic-vertebrae": [f"Vertebra T{i}" for i in range(1, 13)],
        "lumbar-vertebrae": [f"Vertebra L{i}" for i in range(1, 6)],
        "sacrum": ["Sacrum"],
        "coccyx": ["Coccyx"],
        # Thorax
        "sternum": ["Manubrium of sternum", "Body of sternum", "Xiphoid process"],
        **paired("ribs", [f"{n} rib" for n in RIBS]),
        # Shoulder girdle and arm
        **paired("clavicle", ["Clavicle"]),
        **paired("scapula", ["Scapula"]),
        **paired("humerus", ["Humerus"]),
        **paired("radius", ["Radius"]),
        **paired("ulna", ["Ulna"]),
        # Hand
        **paired("carpals", CARPALS),
        **paired("metacarpals", [f"{n} metacarpal bone" for n in ORDINALS]),
        **paired("hand-phalanges", phalanges("hand")),
        # Pelvis and leg. Each hip bone is the ilium, ischium and pubis, which
        # Z-Anatomy (like the adult skeleton) models as one fused bone.
        **paired("hip-bone", ["Hip bone"]),
        **paired("femur", ["Femur"]),
        **paired("patella", ["Patella"]),
        **paired("tibia", ["Tibia"]),
        **paired("fibula", ["Fibula"]),
        # Foot
        **paired("talus", ["Talus"]),
        **paired("tarsals", TARSALS),
        **paired("metatarsals", [f"{n} metatarsal bone" for n in ORDINALS]),
        **paired("foot-phalanges", phalanges("foot")),
    },
    # The muscles on the spec: the main agonists and antagonists for the
    # shoulder, elbow, hip, knee and ankle actions, as the notes name them,
    # plus the pectoralis minor and soleus, which the course's muscle diagram
    # labels too. Groups the notes treat as one (quadriceps, hamstrings,
    # iliopsoas) become one clickable mesh per side; the adductors are split
    # into longus, brevis and magnus, as the diagram labels them. The deltoid is
    # the other way round: the notes name its anterior, middle and posterior
    # parts separately, and Z-Anatomy splits it the same way (clavicular,
    # acromial and scapular spinal parts). "Deltoid fascia" is connective
    # tissue and stays out. The supraspinatus is left to the muscle body (not
    # clickable): the explorer leaves it out of the clickable muscles.
    "muscles": {
        **paired("anterior-deltoid", ["Clavicular part of deltoid muscle"]),
        **paired("middle-deltoid", ["Acromial part of deltoid muscle"]),
        **paired("posterior-deltoid", ["Scapular spinal part of deltoid muscle"]),
        **paired("latissimus-dorsi", ["Latissimus dorsi muscle"]),
        **paired(
            "pectoralis-major",
            [
                "Clavicular head of pectoralis major muscle",
                "Sternocostal head of pectoralis major muscle",
                "(Abdominal part of pectoralis major muscle)",
            ],
        ),
        **paired("pectoralis-minor", ["Pectoralis minor muscle"]),
        **paired("biceps", ["Long head of biceps brachii", "Short head of biceps brachii"]),
        **paired(
            "triceps",
            ["Long head of triceps brachii", "Lateral head of triceps brachii", "Medial head of triceps brachii"],
        ),
        **paired("iliopsoas", ["Iliacus muscle", "Psoas major"]),
        **paired("gluteus-maximus", ["Gluteus maximus muscle"]),
        **paired("gluteus-medius", ["Gluteus medius muscle"]),
        **paired("gluteus-minimus", ["Gluteus minimus muscle"]),
        **paired("tensor-fascia-latae", ["Tensor fasciae latae"]),
        **paired("adductor-longus", ["Adductor longus"]),
        **paired("adductor-brevis", ["Adductor brevis"]),
        # The adductor minimus is the top part of the adductor magnus.
        **paired("adductor-magnus", ["Adductor magnus", "(Adductor minimus)"]),
        **paired(
            "quadriceps",
            ["Rectus femoris muscle", "Vastus lateralis muscle", "Vastus medialis muscle", "Vastus intermedius muscle"],
        ),
        **paired(
            "hamstrings",
            [
                "Long head of biceps femoris",
                "Short head of biceps femoris",
                "Semitendinosus muscle",
                "Semimembranosus muscle",
            ],
        ),
        **paired("gastrocnemius", ["Lateral head of gastrocnemius", "Medial head of gastrocnemius"]),
        **paired("soleus", ["Soleus muscle"]),
        **paired("tibialis-anterior", ["Tibialis anterior muscle"]),
    },
}

# Above its limit a node is decimated down to it. 3,000 suits a single long
# bone. The skull and ribs get more, because squeezing 55,000 and 21,000
# vertices down to 3,000 leaves them visibly lumpy; the vertebrae get a bit
# more because seven to twelve bones share each limit. The whole skeleton
# lands under 100,000 vertices, light enough for a phone on school wifi.
DEFAULT_MAX_VERTS = 3000
MAX_VERTS = {
    "cranium": 10000,
    "mandible": 4000,
    "thoracic-vertebrae": 4000,
    "ribs_l": 5000,
    "ribs_r": 5000,
    # Muscle groups of four (quadriceps, hamstrings) and the broad
    # latissimus dorsi, which would otherwise show their facets.
    **{f"{muscle}_{side}": 4000 for muscle in ("quadriceps", "hamstrings") for side in SIDES},
    **{f"latissimus-dorsi_{side}": 3500 for side in SIDES},
}


# The muscle view's background: every other muscle in Z-Anatomy's muscular
# system, so the spec muscles sit in a whole body rather than floating on
# their own. Not clickable, so it's just two meshes, coloured differently:
# BODY_PALE (tendons, aponeuroses, retinacula, the iliotibial tract) shows
# white like real tendon, the rest is muscle.
BODY_COLLECTION = "4: Muscular system"
# Left out: fascia, tendon sheaths and bursae wrap over the muscles and would
# hide them; the rest are deep layers that can't be seen from outside the
# body anyway, so they'd only add download.
BODY_EXCLUDE = re.compile(
    r"fascia\b|fascia\.|sheath|bursa|intermuscular septum|internal intercostal|innermost intercostal"
    r"|transversus abdominis|internal abdominal oblique|diaphragm|pharyn|palat|laryn|arytenoid"
    r"|glossus|levator ani|coccygeus|^muscular system",
    re.IGNORECASE,
)
BODY_PALE = re.compile(r"tendon|aponeuros|retinacul|tract|ligament|linea alba", re.IGNORECASE)
# The whole body is decimated to roughly this many vertices, every muscle by
# the same ratio, except that none goes below BODY_MIN_VERTS (small muscles
# of the face and hand would otherwise collapse into spikes).
BODY_BUDGET = 150_000
BODY_MIN_VERTS = 150


def body_sources():
    """The muscle-body layer's two nodes and the Z-Anatomy meshes in each."""
    spec = {source for sources in STRUCTURES["muscles"].values() for source in sources}
    pale, muscle = [], []
    for obj in bpy.data.collections[BODY_COLLECTION].all_objects:
        if obj.type != "MESH" or len(obj.data.vertices) <= 2:  # 2-vertex objects are label lines
            continue
        name = obj.name
        if BODY_EXCLUDE.search(name) and "fasciae latae" not in name:
            continue
        if name in spec:  # already in muscles.glb, under its own name
            continue
        (pale if BODY_PALE.search(name) else muscle).append(name)
    return {"body-tendons": sorted(set(pale)), "body-muscles": sorted(set(muscle))}


def build_body_node(name, sources, ratio, depsgraph, collection):
    """Like build_node, but decimates each source before merging, so every
    muscle keeps its shape at the same ratio instead of the merged whole
    being squeezed unevenly."""
    bm = bmesh.new()
    before = 0
    for source in sources:
        obj = bpy.data.objects[source]
        mesh = bake(obj, depsgraph)
        verts = len(mesh.vertices)
        before += verts
        target = max(verts * ratio, min(verts, BODY_MIN_VERTS))
        if target < verts:
            tmp = bpy.data.objects.new(f"tmp_{name}", mesh)
            collection.objects.link(tmp)
            mod = tmp.modifiers.new("decimate", "DECIMATE")
            mod.ratio = target / verts
            bpy.context.view_layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            slim = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg), depsgraph=dg)
            bpy.data.objects.remove(tmp)
            bpy.data.meshes.remove(mesh)
            mesh = slim
        bm.from_mesh(mesh)
        bpy.data.meshes.remove(mesh)

    merged = bpy.data.meshes.new(name)
    bm.to_mesh(merged)
    bm.free()
    merged.validate()
    merged.shade_smooth()
    node = bpy.data.objects.new(name, merged)
    collection.objects.link(node)
    return node, before, len(merged.vertices)


def export_layer(layer, made):
    for obj in bpy.context.view_layer.objects:
        obj.select_set(False)
    for node in made:
        node.select_set(True)

    raw = os.path.join(OUT_DIR, f"{layer}.raw.glb")
    bpy.ops.export_scene.gltf(
        filepath=raw,
        export_format="GLB",
        use_selection=True,
        export_materials="NONE",  # the viewer sets its own
        export_texcoords=False,
        export_normals=True,
        export_yup=True,
    )
    print(f"wrote {os.path.relpath(raw, REPO)}  ({len(made)} nodes)")


# Points the explorer pins a label to, for parts that aren't separate meshes.
# Landmark id -> (Z-Anatomy label object, the bone it sits on).
#
# The ischium is the reason this exists: Z-Anatomy, like the adult skeleton,
# has the ilium, ischium and pubis fused into one hip bone, and marks the
# ischium only with a label - a 2-vertex line from a point on the bone out to
# where its text sits. That point is what gets pinned.
#
# Z-Anatomy labels one side only. The hip bones are exact mirror images
# across x = 0, so the other side's point is the same point mirrored - and
# both are checked against the bone's actual surface, so a label that has
# drifted off the bone, or a model that stops being symmetric, fails the
# build instead of putting a pin in mid-air.
LANDMARKS = {
    "ischium": ("Ischium.j", "Hip bone"),
}
SURFACE_TOLERANCE = 0.002  # metres: within 2 mm of the bone's surface


def surface(obj, depsgraph):
    """A BVH tree over the object's world-space surface, for nearest-point queries."""
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    mesh.transform(obj.matrix_world)
    tree = BVHTree.FromPolygons([v.co.copy() for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])
    evaluated.to_mesh_clear()
    return tree


def find_landmarks(depsgraph):
    found = {}
    for landmark, (label_name, bone) in LANDMARKS.items():
        label = bpy.data.objects.get(label_name)
        if label is None:
            raise SystemExit(f"{landmark}: label {label_name!r} not found in the Blender file")
        bones = {side: surface(bpy.data.objects[f"{bone}.{side}"], depsgraph) for side in SIDES}

        # Whichever end of the label line touches a bone is the anchor.
        best = None
        for vertex in label.data.vertices:
            point = label.matrix_world @ vertex.co
            for side, tree in bones.items():
                distance = tree.find_nearest(point)[3]
                if best is None or distance < best[0]:
                    best = (distance, side, point.copy())
        distance, side, point = best
        if distance > SURFACE_TOLERANCE:
            raise SystemExit(f"{landmark}: label is {distance * 1000:.1f} mm from the nearest {bone}")

        other = "r" if side == "l" else "l"
        mirrored = point.copy()
        mirrored.x = -mirrored.x
        mirror_distance = bones[other].find_nearest(mirrored)[3]
        if mirror_distance > SURFACE_TOLERANCE:
            raise SystemExit(
                f"{landmark}: mirrored point is {mirror_distance * 1000:.1f} mm off the {bone}.{other} surface"
            )

        for s, p in ((side, point), (other, mirrored)):
            # Blender is Z-up and the GLB is exported Y-up: (x, y, z) -> (x, z, -y).
            found[f"{landmark}_{s}"] = [round(p.x, 5), round(p.z, 5), round(-p.y, 5)]
        print(
            f"  landmark {landmark}: label on {bone}.{side} ({distance * 1000:.2f} mm), "
            f"mirror on {bone}.{other} ({mirror_distance * 1000:.2f} mm)"
        )
    return found


# Where the explorer puts each joint's marker. Joint id -> the two Z-Anatomy
# bones that meet there (the main pair; the radius at the elbow and the fibula
# at the ankle sit beside these). components/premium/anatomy/joints.ts holds
# the facts about each joint; this only places it.
JOINT_BONES = {
    "shoulder": ("Humerus", "Scapula"),
    "elbow": ("Humerus", "Ulna"),
    "hip": ("Femur", "Hip bone"),
    "knee": ("Femur", "Tibia"),
    "ankle": ("Talus", "Tibia"),
}
# A joint's centre is the middle of the zone where its two bones come close:
# every vertex of either bone within CONTACT of the other's surface, averaged.
# The gap between bones varies (the model has no cartilage), so CONTACT starts
# tight and widens until enough points are found.
CONTACT_START = 0.003  # metres
CONTACT_MAX = 0.025
CONTACT_MIN_POINTS = 12


def world_vertices(obj, depsgraph):
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    points = [obj.matrix_world @ v.co for v in mesh.vertices]
    evaluated.to_mesh_clear()
    return points


def joint_centre(name_a, name_b, depsgraph):
    a, b = bpy.data.objects[name_a], bpy.data.objects[name_b]
    tree_a, tree_b = surface(a, depsgraph), surface(b, depsgraph)
    verts_a, verts_b = world_vertices(a, depsgraph), world_vertices(b, depsgraph)
    contact = CONTACT_START
    while contact <= CONTACT_MAX:
        near = [v for v in verts_a if tree_b.find_nearest(v, contact)[0] is not None]
        near += [v for v in verts_b if tree_a.find_nearest(v, contact)[0] is not None]
        if len(near) >= CONTACT_MIN_POINTS:
            centre = sum(near, near[0] * 0) / len(near)
            return centre, contact, len(near)
        contact *= 1.5
    raise SystemExit(f"{name_a} and {name_b} never come within {CONTACT_MAX * 1000:.0f} mm of each other")


def find_joint_centres(depsgraph):
    found = {}
    for joint, (a, b) in JOINT_BONES.items():
        for side in SIDES:
            centre, contact, count = joint_centre(f"{a}.{side}", f"{b}.{side}", depsgraph)
            # Blender is Z-up and the GLB is exported Y-up: (x, y, z) -> (x, z, -y).
            found[f"{joint}_{side}"] = [round(centre.x, 5), round(centre.z, 5), round(-centre.y, 5)]
            print(f"  joint {joint}_{side}: {count} contact points within {contact * 1000:.1f} mm")
    return found


def bake(obj, depsgraph):
    """The object's final geometry with modifiers applied, in world space."""
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
    mesh.transform(obj.matrix_world)
    return mesh


def build_node(name, sources, depsgraph, collection):
    bm = bmesh.new()
    for source in sources:
        obj = bpy.data.objects.get(source)
        if obj is None or obj.type != "MESH":
            raise SystemExit(f"{name}: source mesh {source!r} not found in the Blender file")
        mesh = bake(obj, depsgraph)
        bm.from_mesh(mesh)  # appends, so several sources merge into one
        bpy.data.meshes.remove(mesh)

    merged = bpy.data.meshes.new(name)
    bm.to_mesh(merged)
    bm.free()

    node = bpy.data.objects.new(name, merged)
    collection.objects.link(node)

    verts = len(merged.vertices)
    limit = MAX_VERTS.get(name, DEFAULT_MAX_VERTS)
    if verts > limit:
        mod = node.modifiers.new("decimate", "DECIMATE")
        mod.ratio = limit / verts
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        slim = bpy.data.meshes.new_from_object(node.evaluated_get(dg), depsgraph=dg)
        node.modifiers.remove(mod)
        # Decimating a few muscles leaves degenerate faces the glTF exporter
        # warns about; validate() drops them and leaves a clean mesh untouched.
        slim.validate()
        node.data = slim
        bpy.data.meshes.remove(merged)

    node.data.shade_smooth()
    return node, verts, len(node.data.vertices)


def main():
    blend = sys.argv[-1]
    if not blend.endswith(".blend"):
        raise SystemExit("usage: python tools/anatomy/build.py /path/to/Startup.blend")

    # Embedded scripts stay disabled: the file is downloaded data.
    bpy.ops.wm.open_mainfile(filepath=blend, load_ui=False)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    os.makedirs(OUT_DIR, exist_ok=True)

    landmarks = find_landmarks(depsgraph)
    with open(LANDMARKS_OUT, "w", encoding="utf-8") as f:
        json.dump(landmarks, f, indent=2, sort_keys=True)
        f.write("\n")
    print(f"wrote {os.path.relpath(LANDMARKS_OUT, REPO)}  ({len(landmarks)} points)")

    centres = find_joint_centres(depsgraph)
    with open(JOINT_CENTRES_OUT, "w", encoding="utf-8") as f:
        json.dump(centres, f, indent=2, sort_keys=True)
        f.write("\n")
    print(f"wrote {os.path.relpath(JOINT_CENTRES_OUT, REPO)}  ({len(centres)} points)")

    for layer, nodes in STRUCTURES.items():
        collection = bpy.data.collections.new(f"export_{layer}")
        bpy.context.scene.collection.children.link(collection)

        made = []
        for name, sources in nodes.items():
            node, before, after = build_node(name, sources, depsgraph, collection)
            made.append(node)
            note = f"  (decimated from {before})" if after < before else ""
            print(f"  {name:12s} {after:6d} verts{note}")
        export_layer(layer, made)

    body = body_sources()
    total = sum(len(bpy.data.objects[s].data.vertices) for sources in body.values() for s in sources)
    ratio = min(1.0, BODY_BUDGET / total)
    collection = bpy.data.collections.new("export_muscle-body")
    bpy.context.scene.collection.children.link(collection)
    made = []
    for name, sources in body.items():
        node, before, after = build_body_node(name, sources, ratio, depsgraph, collection)
        made.append(node)
        print(f"  {name:12s} {after:6d} verts from {len(sources)} meshes ({before})")
    export_layer("muscle-body", made)


if __name__ == "__main__":
    main()
