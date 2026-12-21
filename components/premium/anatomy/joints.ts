// The five joints on the AQA 7582 spec, for the explorer's joint markers.
//
// Every fact here comes from the musculoskeletal notes
// (content/notes-blocks/paper-1/applied-anatomy.json: "Types of joints and
// articulating bones" and "Agonist and antagonist muscles"), so the explorer
// says exactly what the course says. Change the notes and this together.
//
// Planes follow the spec's own grouping of joint actions: sagittal plane /
// transverse axis, frontal plane / sagittal axis, transverse plane /
// longitudinal axis.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import type { BoneId } from "./structures";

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

type JointAction = { action: string; plane: Plane; agonist: string; antagonist: string };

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
      { action: "Flexion", plane: "sagittal", agonist: "Anterior deltoid", antagonist: "Latissimus dorsi" },
      {
        action: "Extension / hyper-extension",
        plane: "sagittal",
        agonist: "Latissimus dorsi",
        antagonist: "Anterior deltoid",
      },
      {
        action: "Abduction",
        plane: "frontal",
        agonist: "Middle deltoid / supraspinatus",
        antagonist: "Posterior deltoid / latissimus dorsi",
      },
      {
        action: "Adduction",
        plane: "frontal",
        agonist: "Posterior deltoid / latissimus dorsi",
        antagonist: "Middle deltoid / supraspinatus",
      },
      { action: "Horizontal abduction", plane: "transverse", agonist: "Latissimus dorsi", antagonist: "Pectorals" },
      { action: "Horizontal adduction", plane: "transverse", agonist: "Pectorals", antagonist: "Latissimus dorsi" },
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
      { action: "Flexion", plane: "sagittal", agonist: "Biceps", antagonist: "Triceps" },
      { action: "Extension", plane: "sagittal", agonist: "Triceps", antagonist: "Biceps" },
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
      { action: "Flexion", plane: "sagittal", agonist: "Iliopsoas / hip flexors", antagonist: "Gluteals" },
      { action: "Extension / hyper-extension", plane: "sagittal", agonist: "Gluteals", antagonist: "Hip flexors" },
      {
        action: "Abduction",
        plane: "frontal",
        agonist: "Tensor fascia latae, gluteus medius/minimus",
        antagonist: "Adductors",
      },
      {
        action: "Adduction",
        plane: "frontal",
        agonist: "Adductors",
        antagonist: "Tensor fascia latae, gluteus medius/minimus",
      },
      {
        action: "Horizontal abduction",
        plane: "transverse",
        agonist: "Tensor fascia latae, gluteus medius/minimus",
        antagonist: "Adductors",
      },
      {
        action: "Horizontal adduction",
        plane: "transverse",
        agonist: "Adductors",
        antagonist: "Tensor fascia latae, gluteus medius/minimus",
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
      { action: "Flexion", plane: "sagittal", agonist: "Hamstrings", antagonist: "Quadriceps" },
      { action: "Extension", plane: "sagittal", agonist: "Quadriceps", antagonist: "Hamstrings" },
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
      { action: "Plantar-flexion", plane: "sagittal", agonist: "Gastrocnemius", antagonist: "Tibialis anterior" },
      { action: "Dorsi-flexion", plane: "sagittal", agonist: "Tibialis anterior", antagonist: "Gastrocnemius" },
    ],
  },
} as const satisfies Record<string, Joint>;

export type JointId = keyof typeof JOINTS;

export const JOINT_IDS = Object.keys(JOINTS) as JointId[];

/** The joints a bone articulates at, head to toe - e.g. the femur at the hip and knee. */
export function jointsOf(bone: BoneId): JointId[] {
  return JOINT_IDS.filter((id) => JOINTS[id].bones.some((b) => b.bone === bone));
}
