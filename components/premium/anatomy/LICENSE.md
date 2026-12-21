# Licence: anatomy explorer

The anatomy explorer and its 3D model are adapted from
[Z-Anatomy](https://www.z-anatomy.com), which is licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Z-Anatomy's
licence FAQ applies its ShareAlike term to "the modified model and the code
of this app", so the model and the code built to display it are shared here
under the same licence.

## What this covers

Only these paths. **Nothing else in this repository is covered by this
notice.**

| Path | What it is |
| --- | --- |
| `components/premium/anatomy/` | The viewer and its structure data |
| `app/premium/anatomy-explorer/` | The page that hosts it |
| `tools/anatomy/` | The script that builds the model |
| `public/premium/anatomy/` | The built model files |

Licence text: <https://creativecommons.org/licenses/by-sa/4.0/legalcode>

## Attribution

- **Z-Anatomy** – CC BY-SA 4.0 – <https://www.z-anatomy.com>
- **"BodyParts3D, © The Database Center for Life Science licensed under CC
  Attribution 4.0 International"** – the dataset Z-Anatomy's human model is
  built on

The same credit is shown on the explorer page itself, which both licences
require. Keep it there.

## Source

`Z-Anatomy/Startup.blend` (file dated 2 May 2023) from
[Z-Anatomy/models-of-human-anatomy](https://github.com/Z-Anatomy/models-of-human-anatomy)
at commit `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97` (16 December 2026).

Z-Anatomy publishes material under CC BY-SA 4.0 before 2027 and CC BY-NC-SA
4.0 from 2027. This snapshot predates the change, so it stays under CC BY-SA
4.0, which permits commercial use. **Do not refresh the model from a 2027 or
later release** without first checking its licence: the non-commercial
terms would rule it out for a paid feature unless a commercial licence is
bought from Z-Anatomy.

## Changes made

- Reduced to the bones of the skeleton and the muscular system. Left out:
  nasal cartilages, the frontal and sphenoid sinuses, the ear ossicles, the
  hyoid, the costal cartilages, the sesamoid bones of the foot, fascia,
  tendon sheaths, bursae, deep muscles that can't be seen from outside
  (intercostals, transversus abdominis, the pharynx and larynx, the pelvic
  floor, ...), and every other system.
- Grouped bones merged into one mesh each: the cranium (with the upper
  teeth), the mandible (with the lower teeth), each region of the spine,
  the sternum, and per side the ribs, carpals, metacarpals, tarsals,
  metatarsals and the phalanges of each hand and foot.
- Muscles merged into the groups the specification uses, per side: the
  biceps and triceps heads, the pectoralis major's parts, the iliacus and
  psoas major (iliopsoas), the adductor magnus and minimus, the four
  quadriceps, the four hamstrings and both heads of the gastrocnemius. The
  deltoid stays split into its anterior, middle and posterior parts.
- Every other muscle merged into one non-clickable mesh, and the tendons,
  aponeuroses and retinacula into another, each decimated to about a quarter
  of its vertices.
- Pin positions for the ischium taken from Z-Anatomy's ischium label point
  on the right hip bone, mirrored for the left, into `landmarks.json`.
- Joint marker positions computed from where each joint's bones meet, into
  `joint-centres.json`.
- Meshes decimated to a per-structure vertex limit (3,000 by default, more
  for the cranium, mandible, thoracic vertebrae, ribs, latissimus dorsi,
  quadriceps and hamstrings).
- Materials, labels and every other structure removed; geometry baked to
  world space and exported as meshopt-compressed glTF.
