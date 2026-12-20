// What each part of the 3D model is, keyed by the node names
// tools/anatomy/build.py writes into public/premium/anatomy/*.glb.
//
// Scope is the AQA 7582 spec, which defines it by joint rather than listing
// bones: the articulating bones of the shoulder, elbow, hip, knee and ankle.
// Facts come from the musculoskeletal notes, not from Z-Anatomy's own
// definitions, so the explorer says exactly what the course says.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

export type Side = "l" | "r";

export const BONES = {
  pelvis: { name: "Pelvis" },
  femur: { name: "Femur" },
  tibia: { name: "Tibia" },
  fibula: { name: "Fibula" },
  talus: { name: "Talus" },
  humerus: { name: "Humerus" },
  scapula: { name: "Scapula" },
  radius: { name: "Radius" },
  ulna: { name: "Ulna" },
} as const;

export type BoneId = keyof typeof BONES;

/** A selected structure. `side` is null when both sides are meant. */
export type Selection = { id: BoneId; side: Side | null };

/** Splits a node name like "femur_l" into its structure and side. */
export function parseNodeName(node: string): { id: BoneId; side: Side | null } | null {
  const [id, side] = node.split("_");
  if (!(id in BONES)) return null;
  return { id: id as BoneId, side: side === "l" || side === "r" ? side : null };
}

/** "Left femur", "Femur" for both sides, and "Pelvis" for midline parts. */
export function selectionLabel(sel: Selection): string {
  const name = BONES[sel.id].name;
  if (sel.side === null) return name;
  return `${sel.side === "l" ? "Left" : "Right"} ${name.toLowerCase()}`;
}
