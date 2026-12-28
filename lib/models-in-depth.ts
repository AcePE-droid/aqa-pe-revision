import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BrainCircuit,
  ChartSpline,
  CircleDot,
  Contact,
  Crosshair,
  Equal,
  Eye,
  Fingerprint,
  GitMerge,
  Grid2x2,
  HandHelping,
  Layers,
  Lightbulb,
  Megaphone,
  Mountain,
  Network,
  Repeat,
  Scale,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

// The models and theories covered by the premium "Models in depth" section.
//
// Each model belongs to one subtopic bucket from content/subtopics.json, the
// site's canonical cross-reference key, and the section groups models by
// bucket so the ones a student revises together sit side by side. Bucket,
// topic and paper names are never repeated here: the pages look them up from
// content/, so they can't drift from the rest of the site.
//
// Plain data with no file-system access, so the client-side browser can
// import it too.

export type ModelInDepth = {
  /** URL slug under /premium/models-in-depth/. */
  slug: string;
  name: string;
  /** Subtopic bucket id from content/subtopics.json. */
  subtopicId: string;
  /**
   * The heading of the notes section that covers this model, exactly as it
   * appears in content/notes-blocks/. The notes page gives each section an id
   * of its slugified heading, so this becomes a deep link.
   */
  notesSection: string;
  icon: LucideIcon;
};

export type ModelGroupLayout = {
  subtopicId: string;
  /** Full width across the grid at lg rather than half. */
  wide: boolean;
};

// Display order of the buckets, and how wide each one sits in the grid. Three-
// and four-model buckets take the full width; the smaller ones pair up two to
// a row. Spec order, except that self-efficacy is moved below leadership so
// it can pair with group dynamics rather than leave a gap on its own.
export const MODEL_GROUPS: ModelGroupLayout[] = [
  { subtopicId: "principles-theories-learning", wide: true },
  { subtopicId: "memory-models", wide: true },
  { subtopicId: "personality", wide: true },
  { subtopicId: "arousal", wide: true },
  { subtopicId: "achievement-motivation-theory", wide: false },
  { subtopicId: "attribution-theory", wide: false },
  { subtopicId: "leadership", wide: true },
  { subtopicId: "self-efficacy-confidence", wide: false },
  { subtopicId: "group-dynamics", wide: false },
];

// In the order they appear within each bucket's notes.
export const MODELS: ModelInDepth[] = [
  // Principles & Theories of Learning
  {
    slug: "operant-conditioning",
    name: "Operant conditioning (Skinner)",
    subtopicId: "principles-theories-learning",
    notesSection: "Operant conditioning (Skinner)",
    icon: Repeat,
  },
  {
    slug: "observational-learning",
    name: "Observational learning (Bandura)",
    subtopicId: "principles-theories-learning",
    notesSection: "Observational learning (Bandura)",
    icon: Eye,
  },
  {
    slug: "social-development-theory",
    name: "Social development theory (Vygotsky)",
    subtopicId: "principles-theories-learning",
    notesSection: "Social development theory (Vygotsky)",
    icon: HandHelping,
  },
  {
    slug: "insight-learning",
    name: "Insight learning (Gestalt)",
    subtopicId: "principles-theories-learning",
    notesSection: "Insight learning (the Gestaltists)",
    icon: Lightbulb,
  },

  // Memory Models
  {
    slug: "working-memory-model",
    name: "Working memory model",
    subtopicId: "memory-models",
    notesSection: "The working memory model",
    icon: BrainCircuit,
  },
  {
    slug: "schema-theory",
    name: "Schema theory",
    subtopicId: "memory-models",
    notesSection: "Schema theory (Schmidt)",
    icon: Layers,
  },

  // Personality
  {
    slug: "trait-theory",
    name: "Trait theory",
    subtopicId: "personality",
    notesSection: "Trait theory",
    icon: Fingerprint,
  },
  {
    slug: "social-learning-theory",
    name: "Social learning theory",
    subtopicId: "personality",
    notesSection: "Social learning theory",
    icon: Contact,
  },
  {
    slug: "interactionist-perspective",
    name: "Interactionist perspective",
    subtopicId: "personality",
    notesSection: "The interactionist perspective",
    icon: GitMerge,
  },
  {
    slug: "hollander",
    name: "Hollander's structure of personality",
    subtopicId: "personality",
    notesSection: "The interactionist perspective",
    icon: CircleDot,
  },

  // Arousal
  {
    slug: "drive-theory",
    name: "Drive theory",
    subtopicId: "arousal",
    notesSection: "Arousal and drive theory",
    icon: TrendingUp,
  },
  {
    slug: "inverted-u-theory",
    name: "Inverted-U theory",
    subtopicId: "arousal",
    notesSection: "The inverted-U theory",
    icon: ChartSpline,
  },
  {
    slug: "catastrophe-theory",
    name: "Catastrophe theory",
    subtopicId: "arousal",
    notesSection: "Catastrophe theory",
    icon: TrendingDown,
  },
  {
    slug: "zone-of-optimal-functioning",
    name: "Zone of optimal functioning",
    subtopicId: "arousal",
    notesSection: "The zone of optimal functioning and peak flow",
    icon: Crosshair,
  },

  // Achievement Motivation Theory
  {
    slug: "achievement-motivation-theory",
    name: "Achievement motivation theory",
    subtopicId: "achievement-motivation-theory",
    notesSection: "Achievement motivation: NACH and NAF",
    icon: Mountain,
  },

  // Attribution Theory
  {
    slug: "weiner",
    name: "Weiner's model of attribution",
    subtopicId: "attribution-theory",
    notesSection: "Attribution theory and Weiner's model",
    icon: Grid2x2,
  },

  // Self-Efficacy & Confidence
  {
    slug: "vealey",
    name: "Vealey's model of sport confidence",
    subtopicId: "self-efficacy-confidence",
    notesSection: "Trait and state confidence",
    icon: ShieldCheck,
  },
  {
    slug: "self-efficacy-theory",
    name: "Bandura's self-efficacy theory",
    subtopicId: "self-efficacy-confidence",
    notesSection: "Bandura's self-efficacy theory",
    icon: BadgeCheck,
  },

  // Leadership
  {
    slug: "lewin",
    name: "Lewin's styles of leadership",
    subtopicId: "leadership",
    notesSection: "Lewin's three styles of leadership",
    icon: Megaphone,
  },
  {
    slug: "fiedler",
    name: "Fiedler's contingency model",
    subtopicId: "leadership",
    notesSection: "Fiedler's contingency model",
    icon: Scale,
  },
  {
    slug: "chelladurai",
    name: "Chelladurai's multi-dimensional model",
    subtopicId: "leadership",
    notesSection: "Chelladurai's multi-dimensional model",
    icon: Network,
  },

  // Group Dynamics
  {
    slug: "steiner",
    name: "Steiner's model of team performance",
    subtopicId: "group-dynamics",
    notesSection: "Steiner's model of team performance",
    icon: Equal,
  },
];

export function getModelBySlug(slug: string): ModelInDepth | undefined {
  return MODELS.find((m) => m.slug === slug);
}

export function getModelsBySubtopicId(subtopicId: string): ModelInDepth[] {
  return MODELS.filter((m) => m.subtopicId === subtopicId);
}
