// The five joints on the AQA 7582 spec, for the explorer's joint markers.
//
// Every fact here comes from the musculoskeletal notes
// (content/notes-blocks/paper-1/applied-anatomy.json: "Types of joints and
// articulating bones" and "Agonist and antagonist muscles"), so the explorer
// says exactly what the course says. Change the notes and this together.
//
// "Middle deltoid / supraspinatus" lights up only the middle deltoid: the
// supraspinatus isn't a clickable muscle in the explorer.
//
// "Pectorals" lights up the pectoralis major, and "Adductors" the adductor
// longus, brevis and magnus.
//
// "Gluteals" (hip extension, and the antagonist to hip flexion) lights up the
// gluteus maximus: it's the gluteal that extends the hip, while the notes
// give gluteus medius and minimus their own role in abduction.
//
// Planes follow the spec's own grouping of joint actions: sagittal plane /
// transverse axis, frontal plane / sagittal axis, transverse plane /
// longitudinal axis.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import type { BoneId } from "./structures";
import type { MuscleId } from "./muscles";

export const JOINT_TYPES = {
  "ball-and-socket": {
    name: "Ball and socket",
    meaning:
      "Allows movement in every direction. The round head of one bone fits into a cup-shaped socket on the connecting bone.",
  },
  hinge: {
    name: "Hinge",
    meaning: "Allows movement in only one direction, because of the shape of the articulating bones.",
  },
} as const;

export const PLANES = {
  sagittal: "Sagittal plane, transverse axis",
  frontal: "Frontal plane, sagittal axis",
  transverse: "Transverse plane, longitudinal axis",
} as const;

export type Plane = keyof typeof PLANES;

type JointAction = {
  action: string;
  plane: Plane;
  /** The notes' wording, shown as is. */
  agonist: string;
  antagonist: string;
  /** The same muscles as model structures, for lighting them up. */
  agonists: readonly MuscleId[];
  antagonists: readonly MuscleId[];
};

type Joint = {
  name: string;
  type: keyof typeof JOINT_TYPES;
  /** Articulating bones: the explorer bone each maps to, and its name as the notes give it. */
  bones: { bone: BoneId; name: string }[];
  actions: JointAction[];
};

export const JOINTS = {
  shoulder: {
    name: "Shoulder",
    type: "ball-and-socket",
    bones: [
      { bone: "humerus", name: "Humerus" },
      { bone: "scapula", name: "Scapula" },
    ],
    actions: [
      {
        action: "Flexion",
        plane: "sagittal",
        agonist: "Anterior deltoid",
        antagonist: "Latissimus dorsi",
        agonists: ["anterior-deltoid"],
        antagonists: ["latissimus-dorsi"],
      },
      {
        action: "Extension / hyper-extension",
        plane: "sagittal",
        agonist: "Latissimus dorsi",
        antagonist: "Anterior deltoid",
        agonists: ["latissimus-dorsi"],
        antagonists: ["anterior-deltoid"],
      },
      {
        action: "Abduction",
        plane: "frontal",
        agonist: "Middle deltoid / supraspinatus",
        antagonist: "Posterior deltoid / latissimus dorsi",
        agonists: ["middle-deltoid"],
        antagonists: ["posterior-deltoid", "latissimus-dorsi"],
      },
      {
        action: "Adduction",
        plane: "frontal",
        agonist: "Posterior deltoid / latissimus dorsi",
        antagonist: "Middle deltoid / supraspinatus",
        agonists: ["posterior-deltoid", "latissimus-dorsi"],
        antagonists: ["middle-deltoid"],
      },
      {
        action: "Horizontal abduction",
        plane: "transverse",
        agonist: "Latissimus dorsi",
        antagonist: "Pectorals",
        agonists: ["latissimus-dorsi"],
        antagonists: ["pectoralis-major"],
      },
      {
        action: "Horizontal adduction",
        plane: "transverse",
        agonist: "Pectorals",
        antagonist: "Latissimus dorsi",
        agonists: ["pectoralis-major"],
        antagonists: ["latissimus-dorsi"],
      },
    ],
  },
  elbow: {
    name: "Elbow",
    type: "hinge",
    bones: [
      { bone: "humerus", name: "Humerus" },
      { bone: "radius", name: "Radius" },
      { bone: "ulna", name: "Ulna" },
    ],
    actions: [
      {
        action: "Flexion",
        plane: "sagittal",
        agonist: "Biceps",
        antagonist: "Triceps",
        agonists: ["biceps"],
        antagonists: ["triceps"],
      },
      {
        action: "Extension",
        plane: "sagittal",
        agonist: "Triceps",
        antagonist: "Biceps",
        agonists: ["triceps"],
        antagonists: ["biceps"],
      },
    ],
  },
  hip: {
    name: "Hip",
    type: "ball-and-socket",
    bones: [
      { bone: "femur", name: "Femur" },
      // The notes and the spec say "pelvis"; in the model the socket is part of the hip bone.
      { bone: "hip-bone", name: "Pelvis" },
    ],
    actions: [
      {
        action: "Flexion",
        plane: "sagittal",
        agonist: "Iliopsoas / hip flexors",
        antagonist: "Gluteals",
        agonists: ["iliopsoas"],
        antagonists: ["gluteus-maximus"],
      },
      {
        action: "Extension / hyper-extension",
        plane: "sagittal",
        agonist: "Gluteals",
        antagonist: "Hip flexors",
        agonists: ["gluteus-maximus"],
        antagonists: ["iliopsoas"],
      },
      {
        action: "Abduction",
        plane: "frontal",
        agonist: "Tensor fascia latae, gluteus medius/minimus",
        antagonist: "Adductors",
        agonists: ["tensor-fascia-latae", "gluteus-medius", "gluteus-minimus"],
        antagonists: ["adductor-longus", "adductor-brevis", "adductor-magnus"],
      },
      {
        action: "Adduction",
        plane: "frontal",
        agonist: "Adductors",
        antagonist: "Tensor fascia latae, gluteus medius/minimus",
        agonists: ["adductor-longus", "adductor-brevis", "adductor-magnus"],
        antagonists: ["tensor-fascia-latae", "gluteus-medius", "gluteus-minimus"],
      },
      {
        action: "Horizontal abduction",
        plane: "transverse",
        agonist: "Tensor fascia latae, gluteus medius/minimus",
        antagonist: "Adductors",
        agonists: ["tensor-fascia-latae", "gluteus-medius", "gluteus-minimus"],
        antagonists: ["adductor-longus", "adductor-brevis", "adductor-magnus"],
      },
      {
        action: "Horizontal adduction",
        plane: "transverse",
        agonist: "Adductors",
        antagonist: "Tensor fascia latae, gluteus medius/minimus",
        agonists: ["adductor-longus", "adductor-brevis", "adductor-magnus"],
        antagonists: ["tensor-fascia-latae", "gluteus-medius", "gluteus-minimus"],
      },
    ],
  },
  knee: {
    name: "Knee",
    type: "hinge",
    bones: [
      { bone: "femur", name: "Femur" },
      { bone: "tibia", name: "Tibia" },
    ],
    actions: [
      {
        action: "Flexion",
        plane: "sagittal",
        agonist: "Hamstrings",
        antagonist: "Quadriceps",
        agonists: ["hamstrings"],
        antagonists: ["quadriceps"],
      },
      {
        action: "Extension",
        plane: "sagittal",
        agonist: "Quadriceps",
        antagonist: "Hamstrings",
        agonists: ["quadriceps"],
        antagonists: ["hamstrings"],
      },
    ],
  },
  ankle: {
    name: "Ankle",
    type: "hinge",
    bones: [
      { bone: "talus", name: "Talus" },
      { bone: "tibia", name: "Tibia" },
      { bone: "fibula", name: "Fibula" },
    ],
    actions: [
      {
        action: "Plantar-flexion",
        plane: "sagittal",
        agonist: "Gastrocnemius",
        antagonist: "Tibialis anterior",
        agonists: ["gastrocnemius"],
        antagonists: ["tibialis-anterior"],
      },
      {
        action: "Dorsi-flexion",
        plane: "sagittal",
        agonist: "Tibialis anterior",
        antagonist: "Gastrocnemius",
        agonists: ["tibialis-anterior"],
        antagonists: ["gastrocnemius"],
      },
    ],
  },
} as const satisfies Record<string, Joint>;

export type JointId = keyof typeof JOINTS;

export const JOINT_IDS = Object.keys(JOINTS) as JointId[];

/** The joints a bone articulates at, head to toe - e.g. the femur at the hip and knee. */
export function jointsOf(bone: BoneId): JointId[] {
  return JOINT_IDS.filter((id) => JOINTS[id].bones.some((b) => b.bone === bone));
}
