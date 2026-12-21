// What each bone in the 3D model is, keyed by the node names
// tools/anatomy/build.py writes into public/premium/anatomy/skeleton.glb, and
// what can be selected. The muscles are in muscles.ts.
//
// A node is "<id>" for a midline bone or "<id>_l" / "<id>_r" for the body's
// own left and right. Ids use hyphens, so the side is always whatever follows
// the last underscore.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import { JOINTS, type JointId } from "./joints";
import { MUSCLES, type MuscleId } from "./muscles";

export type Side = "l" | "r";

export const BONES = {
  cranium: { name: "Cranium", region: "Skull" },
  mandible: { name: "Mandible", region: "Skull" },
  "cervical-vertebrae": { name: "Cervical vertebrae", region: "Spine" },
  "thoracic-vertebrae": { name: "Thoracic vertebrae", region: "Spine" },
  "lumbar-vertebrae": { name: "Lumbar vertebrae", region: "Spine" },
  sacrum: { name: "Sacrum", region: "Spine" },
  coccyx: { name: "Coccyx", region: "Spine" },
  sternum: { name: "Sternum", region: "Thorax" },
  ribs: { name: "Ribs", region: "Thorax" },
  clavicle: { name: "Clavicle", region: "Shoulder and arm" },
  scapula: { name: "Scapula", region: "Shoulder and arm" },
  humerus: { name: "Humerus", region: "Shoulder and arm" },
  radius: { name: "Radius", region: "Shoulder and arm" },
  ulna: { name: "Ulna", region: "Shoulder and arm" },
  carpals: { name: "Carpals", region: "Hand" },
  metacarpals: { name: "Metacarpals", region: "Hand" },
  "hand-phalanges": { name: "Phalanges (hand)", region: "Hand" },
  // Z-Anatomy models the ilium, ischium and pubis as one fused hip bone, as
  // they are in an adult, so the ischium is a pinned landmark (below) rather
  // than a separately clickable mesh.
  "hip-bone": { name: "Hip bone", region: "Pelvis and leg" },
  femur: { name: "Femur", region: "Pelvis and leg" },
  patella: { name: "Patella", region: "Pelvis and leg" },
  tibia: { name: "Tibia", region: "Pelvis and leg" },
  fibula: { name: "Fibula", region: "Pelvis and leg" },
  // A tarsal, but its own structure: it is an articulating bone of the ankle.
  talus: { name: "Talus", region: "Foot" },
  tarsals: { name: "Tarsals", region: "Foot" },
  metatarsals: { name: "Metatarsals", region: "Foot" },
  "foot-phalanges": { name: "Phalanges (foot)", region: "Foot" },
} as const;

export type BoneId = keyof typeof BONES;

/**
 * Named parts of a bone that aren't separate meshes, shown as a pin at the
 * point in landmarks.json (written by tools/anatomy/build.py). Selecting one
 * tints its bone and pins the label, rather than lighting the whole bone up
 * as if all of it were the landmark.
 */
export const LANDMARKS = {
  ischium: { name: "Ischium", bone: "hip-bone", note: "Part of the hip bone, marked with a pin." },
} as const satisfies Record<string, { name: string; bone: BoneId; note: string }>;

export type LandmarkId = keyof typeof LANDMARKS;

/** Landmarks sitting on a given bone, for listing them next to it. */
export function landmarksOn(bone: BoneId): LandmarkId[] {
  return (Object.keys(LANDMARKS) as LandmarkId[]).filter((id) => LANDMARKS[id].bone === bone);
}

/** Regions in head-to-toe order, each with its bones in the order above. */
export const REGIONS: { name: string; bones: BoneId[] }[] = (() => {
  const order: string[] = [];
  const byRegion = new Map<string, BoneId[]>();
  for (const id of Object.keys(BONES) as BoneId[]) {
    const region = BONES[id].region;
    if (!byRegion.has(region)) {
      byRegion.set(region, []);
      order.push(region);
    }
    byRegion.get(region)!.push(id);
  }
  return order.map((name) => ({ name, bones: byRegion.get(name)! }));
})();

/**
 * What's selected: a bone, a muscle or a joint. `side` is null when both
 * sides are meant. A bone selection with `landmark` means that named part of
 * the bone (the ischium) rather than the whole bone. A joint selection with
 * `action` (an index into the joint's actions) means that one movement, with
 * its agonists and antagonists lit up.
 */
export type BoneSelection = { kind: "bone"; id: BoneId; side: Side | null; landmark?: LandmarkId };
export type MuscleSelection = { kind: "muscle"; id: MuscleId; side: Side | null };
export type JointSelection = { kind: "joint"; id: JointId; side: Side | null; action?: number };
export type Selection = BoneSelection | MuscleSelection | JointSelection;

/** A model node: which bone or muscle it is, and its side. */
export type ParsedNode =
  | { kind: "bone"; id: BoneId; side: Side | null }
  | { kind: "muscle"; id: MuscleId; side: Side | null };

/** Splits a node name like "hip-bone_l" or "biceps_r" into its structure and side. */
export function parseNodeName(node: string): ParsedNode | null {
  const match = /^(.*)_(l|r)$/.exec(node);
  const id = match ? match[1] : node;
  const side = match ? (match[2] as Side) : null;
  if (id in BONES) return { kind: "bone", id: id as BoneId, side };
  if (id in MUSCLES) return { kind: "muscle", id: id as MuscleId, side };
  return null;
}

/**
 * "Left femur", "Femur" when both sides are meant, "Sacrum" for midline
 * bones, "Left biceps", "Left knee joint" for joints and "Left knee joint:
 * flexion" for one of its movements. Names with a bracketed qualifier keep
 * it at the end: "Left phalanges (hand)".
 */
export function selectionLabel(sel: Selection): string {
  const name =
    sel.kind === "joint"
      ? `${JOINTS[sel.id].name} joint`
      : sel.kind === "muscle"
        ? MUSCLES[sel.id].name
        : sel.landmark
          ? LANDMARKS[sel.landmark].name
          : BONES[sel.id].name;
  const sided =
    sel.side === null ? name : `${sel.side === "l" ? "Left" : "Right"} ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  const action = sel.kind === "joint" && sel.action !== undefined ? JOINTS[sel.id].actions[sel.action] : undefined;
  return action ? `${sided}: ${action.action.toLowerCase()}` : sided;
}
