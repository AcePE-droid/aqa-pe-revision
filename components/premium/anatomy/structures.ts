// What each part of the 3D model is, keyed by the node names
// tools/anatomy/build.py writes into public/premium/anatomy/*.glb.
//
// A node is "<id>" for a midline bone or "<id>_l" / "<id>_r" for the body's
// own left and right. Ids use hyphens, so the side is always whatever follows
// the last underscore.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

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
  // they are in an adult, so the ischium is not separately clickable.
  "hip-bone": { name: "Hip bone", region: "Pelvis and leg" },
  femur: { name: "Femur", region: "Pelvis and leg" },
  tibia: { name: "Tibia", region: "Pelvis and leg" },
  fibula: { name: "Fibula", region: "Pelvis and leg" },
  // A tarsal, but its own structure: it is an articulating bone of the ankle.
  talus: { name: "Talus", region: "Foot" },
  tarsals: { name: "Tarsals", region: "Foot" },
  metatarsals: { name: "Metatarsals", region: "Foot" },
  "foot-phalanges": { name: "Phalanges (foot)", region: "Foot" },
} as const;

export type BoneId = keyof typeof BONES;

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

/** A selected structure. `side` is null when both sides are meant. */
export type Selection = { id: BoneId; side: Side | null };

/** Splits a node name like "hip-bone_l" into its structure and side. */
export function parseNodeName(node: string): { id: BoneId; side: Side | null } | null {
  const match = /^(.*)_(l|r)$/.exec(node);
  const id = match ? match[1] : node;
  if (!(id in BONES)) return null;
  return { id: id as BoneId, side: match ? (match[2] as Side) : null };
}

/**
 * "Left femur", "Femur" when both sides are meant, "Sacrum" for midline
 * bones. Names with a bracketed qualifier keep it at the end:
 * "Left phalanges (hand)".
 */
export function selectionLabel(sel: Selection): string {
  const name = BONES[sel.id].name;
  if (sel.side === null) return name;
  const lower = name.charAt(0).toLowerCase() + name.slice(1);
  return `${sel.side === "l" ? "Left" : "Right"} ${lower}`;
}
