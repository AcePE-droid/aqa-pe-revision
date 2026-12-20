"""
Builds the anatomy explorer's 3D model from the Z-Anatomy Blender file.

Takes only the structures on the AQA 7582 spec (see STRUCTURES), bakes each
into its world position, merges multi-part structures into one clickable
mesh, slims down anything heavy, and writes a single compressed GLB.

Run with Blender's Python module, not the system Python:

    pip install bpy                     # in a venv; big, keep it out of the repo
    python tools/anatomy/build.py /path/to/Z-Anatomy/Startup.blend

Then compress (needs Node):

    npx @gltf-transform/cli optimize public/premium/anatomy/skeleton.raw.glb \\
        public/premium/anatomy/skeleton.glb --compress meshopt --simplify false

See tools/anatomy/README.md for where the source file comes from and the
licence that applies to what this writes.
"""

import os
import sys

import bpy  # must come first: the pip build of bpy is what puts bmesh on the path
import bmesh  # noqa: E402

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO, "public", "premium", "anatomy")

# Output node name -> the Z-Anatomy meshes merged into it.
#
# Node names are the contract with the app: lib/anatomy.ts keys its labels
# by them, and `_l` / `_r` mark the student's left and right. Z-Anatomy names
# its main meshes "<Name>.l" / "<Name>.r"; its ".i", ".j", ".ol", ".el" etc.
# objects are 2-vertex labels and attachment markers and are never used.
#
# The spec scopes the skeleton by joint rather than listing bones: the
# articulating bones of the shoulder, elbow, hip, knee and ankle. The pelvis
# is one structure because that is how the spec (and the notes) treat it at
# the hip, so both hip bones, the sacrum and the coccyx become one mesh.
STRUCTURES = {
    "skeleton": {
        "pelvis": ["Hip bone.l", "Hip bone.r", "Sacrum", "Coccyx"],
        **{
            f"{bone}_{side}": [f"{bone.capitalize()}.{side}"]
            for bone in ["femur", "tibia", "fibula", "talus", "humerus", "scapula", "radius", "ulna"]
            for side in ["l", "r"]
        },
    },
}

# Above this many vertices a node is decimated down to it. The scapula ships
# at 12,690 per side and the merged pelvis at ~10,200; everything else is
# already under. Keeps the model light enough for a phone on school wifi.
MAX_VERTS = 3000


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
    if verts > MAX_VERTS:
        mod = node.modifiers.new("decimate", "DECIMATE")
        mod.ratio = MAX_VERTS / verts
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        slim = bpy.data.meshes.new_from_object(node.evaluated_get(dg), depsgraph=dg)
        node.modifiers.remove(mod)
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

    for layer, nodes in STRUCTURES.items():
        collection = bpy.data.collections.new(f"export_{layer}")
        bpy.context.scene.collection.children.link(collection)

        made = []
        for name, sources in nodes.items():
            node, before, after = build_node(name, sources, depsgraph, collection)
            made.append(node)
            note = f"  (decimated from {before})" if after < before else ""
            print(f"  {name:12s} {after:6d} verts{note}")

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


if __name__ == "__main__":
    main()
