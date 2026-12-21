# Anatomy explorer model build

Turns the Z-Anatomy Blender file into the 3D model the anatomy explorer
loads. Run it only when the set of structures changes.

Licence and attribution for this directory and its output are in
[`components/premium/anatomy/LICENSE.md`](../../components/premium/anatomy/LICENSE.md):
read that before changing the source model, because newer Z-Anatomy releases
are non-commercial.

## Running it

It needs Blender's Python module rather than the system Python, and that is
a large download, so keep it in a virtual environment outside the repo:

```bash
python3 -m venv ~/bpy-venv
~/bpy-venv/bin/pip install bpy
~/bpy-venv/bin/python tools/anatomy/build.py /path/to/Z-Anatomy/Startup.blend
```

That writes `public/premium/anatomy/skeleton.raw.glb`, `muscles.raw.glb`
and `muscle-body.raw.glb`. Compress each:

```bash
for layer in skeleton muscles muscle-body; do
  npx @gltf-transform/cli optimize \
    public/premium/anatomy/$layer.raw.glb public/premium/anatomy/$layer.glb \
    --compress meshopt --simplify false --join false --instance false
  rm public/premium/anatomy/$layer.raw.glb
done
```

**`--join false` is load-bearing.** By default `optimize` merges meshes to
cut draw calls, which would fuse every bone (or muscle) into one object and make it
impossible to click them individually. `--simplify false` because
`build.py` has already decimated what needs it.

## What it writes

| Output | Notes |
| --- | --- |
| `public/premium/anatomy/skeleton.glb` | 44 named meshes: one per bone or bone group, per side |
| `public/premium/anatomy/muscles.glb` | 36 named meshes: the 18 spec muscles or muscle groups, per side |
| `public/premium/anatomy/muscle-body.glb` | 2 meshes, not clickable: every other muscle (`body-muscles`) and tendon (`body-tendons`), so the muscle view is a whole body |
| `components/premium/anatomy/landmarks.json` | Pin positions for parts that aren't separate meshes (the ischium) |
| `components/premium/anatomy/joint-centres.json` | Marker positions for the five spec joints, each side |

Each joint marker sits at the middle of the zone where that joint's two main
bones come within a few millimetres of each other (`JOINT_BONES` in
`build.py`), measured separately on each side. The facts about each joint -
type, articulating bones, agonists and antagonists - are not generated: they
live in `components/premium/anatomy/joints.ts`, taken from the notes, with
the muscles themselves listed in `muscles.ts`.

The ischium pin comes from Z-Anatomy's own ischium label, which sits on the
right hip bone only; the left pin is that point mirrored. The build checks
both points lie on a hip bone's surface and stops if either doesn't.

Node names are the contract with the app: `<id>` for a midline bone
(`cranium`, `sacrum`) and `<id>_l` / `<id>_r` for the body's own left and
right (`femur_l`, `hip-bone_r`). Ids use hyphens, so the side is always
whatever follows the last underscore.
`components/premium/anatomy/structures.ts` keys its labels by them, so
renaming a node in `build.py` means renaming it there too.

## Where the source file is

Not in this repo: it is 300 MB. Clone
[Z-Anatomy/models-of-human-anatomy](https://github.com/Z-Anatomy/models-of-human-anatomy)
and unzip `Z-Anatomy.zip`. The commit this was built from is recorded in the
licence file.

Embedded scripts in the `.blend` file are not run: Blender disables them by
default for opened files, and `build.py` leaves that alone.
