// The muscles on the AQA 7582 spec, keyed by the node names
// tools/anatomy/build.py writes into public/premium/anatomy/muscles.glb
// ("<id>_l" / "<id>_r").
//
// The muscles the musculoskeletal notes name as agonists and antagonists at
// the five spec joints, plus the pectoralis minor and soleus, which the
// course's muscle diagram labels too (they aren't in any of the notes'
// pairs). A group the notes treat as one (quadriceps, hamstrings, iliopsoas)
// is one structure here too; the adductors are split into longus, brevis
// and magnus, as the diagram labels them. The notes' "pectorals" is the
// pectoralis major. The supraspinatus, which the notes pair with the middle
// deltoid, is deliberately not a clickable muscle; the joint text still
// names it.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import { JOINTS, JOINT_IDS, type JointId } from "./joints";

export const MUSCLES = {
  "anterior-deltoid": { name: "Anterior deltoid", region: "Shoulder and chest" },
  "middle-deltoid": { name: "Middle deltoid", region: "Shoulder and chest" },
  "posterior-deltoid": { name: "Posterior deltoid", region: "Shoulder and chest" },
  "latissimus-dorsi": { name: "Latissimus dorsi", region: "Shoulder and chest" },
  "pectoralis-major": { name: "Pectoralis major", region: "Shoulder and chest" },
  "pectoralis-minor": { name: "Pectoralis minor", region: "Shoulder and chest" },
  biceps: { name: "Biceps", region: "Arm" },
  triceps: { name: "Triceps", region: "Arm" },
  iliopsoas: { name: "Iliopsoas", region: "Hip" },
  "gluteus-maximus": { name: "Gluteus maximus", region: "Hip" },
  "gluteus-medius": { name: "Gluteus medius", region: "Hip" },
  "gluteus-minimus": { name: "Gluteus minimus", region: "Hip" },
  "tensor-fascia-latae": { name: "Tensor fascia latae", region: "Hip" },
  "adductor-longus": { name: "Adductor longus", region: "Hip" },
  "adductor-brevis": { name: "Adductor brevis", region: "Hip" },
  "adductor-magnus": { name: "Adductor magnus", region: "Hip" },
  quadriceps: { name: "Quadriceps", region: "Thigh" },
  hamstrings: { name: "Hamstrings", region: "Thigh" },
  gastrocnemius: { name: "Gastrocnemius", region: "Lower leg" },
  soleus: { name: "Soleus", region: "Lower leg" },
  "tibialis-anterior": { name: "Tibialis anterior", region: "Lower leg" },
} as const;

export type MuscleId = keyof typeof MUSCLES;

export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[];

/** Muscle regions in head-to-toe order, each with its muscles in the order above. */
export const MUSCLE_REGIONS: { name: string; muscles: MuscleId[] }[] = (() => {
  const order: string[] = [];
  const byRegion = new Map<string, MuscleId[]>();
  for (const id of MUSCLE_IDS) {
    const region = MUSCLES[id].region;
    if (!byRegion.has(region)) {
      byRegion.set(region, []);
      order.push(region);
    }
    byRegion.get(region)!.push(id);
  }
  return order.map((name) => ({ name, muscles: byRegion.get(name)! }));
})();

export type Role = "agonist" | "antagonist";

/** One joint action a muscle takes part in, and the muscles on the other side of the pair. */
export type MuscleRole = {
  joint: JointId;
  /** Index into JOINTS[joint].actions. */
  action: number;
  role: Role;
  opposing: readonly MuscleId[];
};

/** The muscles working as agonists, or as antagonists, in one joint action. */
export function musclesIn(joint: JointId, action: number, role: Role): readonly MuscleId[] {
  const a = JOINTS[joint].actions[action];
  if (!a) return [];
  return role === "agonist" ? a.agonists : a.antagonists;
}

/** Every joint action a muscle is an agonist or antagonist in, head to toe. */
export function rolesOf(muscle: MuscleId): MuscleRole[] {
  return JOINT_IDS.flatMap((joint) =>
    JOINTS[joint].actions.flatMap((_, action): MuscleRole[] => {
      const agonists = musclesIn(joint, action, "agonist");
      const antagonists = musclesIn(joint, action, "antagonist");
      if (agonists.includes(muscle)) return [{ joint, action, role: "agonist", opposing: antagonists }];
      if (antagonists.includes(muscle)) return [{ joint, action, role: "antagonist", opposing: agonists }];
      return [];
    }),
  );
}

/** The muscles a muscle forms an antagonistic pair with, in any action. */
export function partnersOf(muscle: MuscleId): MuscleId[] {
  return [...new Set(rolesOf(muscle).flatMap((r) => r.opposing))];
}
