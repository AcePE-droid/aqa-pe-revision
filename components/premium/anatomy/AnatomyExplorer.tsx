"use client";

// The 3D viewer. Loaded only in the browser (see AnatomyExplorerLoader.tsx):
// three.js needs WebGL and has nothing useful to render on the server.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Bounds, Html, OrbitControls, useBounds, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import {
  BONES,
  LANDMARKS,
  REGIONS,
  landmarksOn,
  parseNodeName,
  selectionLabel,
  type BoneId,
  type BoneSelection,
  type JointSelection,
  type MuscleSelection,
  type ParsedNode,
  type Selection,
  type Side,
} from "./structures";
import { JOINTS, JOINT_IDS, JOINT_TYPES, PLANES, jointsOf, type JointId, type Plane } from "./joints";
import { MUSCLES, MUSCLE_REGIONS, partnersOf, rolesOf, type MuscleId } from "./muscles";
import landmarkPoints from "./landmarks.json";
import jointCentres from "./joint-centres.json";

const SKELETON_URL = "/premium/anatomy/skeleton.glb";
// The muscle view: the clickable spec muscles, and every other muscle and
// tendon around them so it looks like a whole body (muscle-body.glb).
const MUSCLES_URL = "/premium/anatomy/muscles.glb";
const BODY_URL = "/premium/anatomy/muscle-body.glb";

// useGLTF(url, draco, meshopt). Draco off: its default decoder is fetched
// from a Google CDN, and the model doesn't use it. Meshopt on: that's how
// tools/anatomy compresses it, and its decoder ships inside three-stdlib.
const DRACO = false;
const MESHOPT = true;

const BONE = "#e9dfc9";
const BONE_HOVER = "#fbf4e4";
const MUSCLE = "#b4574c";
const MUSCLE_HOVER = "#cd6f63";
const TENDON = "#ebe3d5";
// Amber marks what's selected; violet (the site highlight, --color-blue-600)
// marks a selected muscle's antagonistic partners. The legend's dots use the
// matching bg-amber-500 and bg-blue-600.
const SELECTED = "#f59e0b"; // amber-500, premium's accent
const ANTAGONIST = "#736aec";
// How strongly a lit muscle shows through whatever covers it, so a deep one
// (gluteus minimus under gluteus medius, pectoralis minor under major)
// or one on the far side of the body can still be seen.
const XRAY_OPACITY = 0.45;
// A landmark's bone gets only a pale tint: lighting all of the hip bone up in
// full amber for "Ischium" would say the whole bone is the ischium.
const SOFT_BONE = "#f3dcae";

// A pointer that moves further than this between press and release was a
// drag to rotate, not a click - so it neither selects nor clears.
const CLICK_SLOP_PX = 5;

const SIDES: Side[] = ["l", "r"];
type Point = [number, number, number];

/** Reads a point from one of the build's JSON files, or null if it's malformed. */
function point(source: Record<string, number[]>, key: string): Point | null {
  const p = source[key];
  return p?.length === 3 ? [p[0], p[1], p[2]] : null;
}

type Tint = "selected" | "antagonist" | "soft" | null;

/**
 * How a node is lit for the current selection: "selected" (amber) for the
 * selected bone or muscle, or a joint's bones; "antagonist" (violet) for a
 * selected muscle's partners; "soft" for a landmark's bone.
 */
function tintFor(node: string, sel: Selection | null): Tint {
  if (!sel) return null;
  const parsed = parseNodeName(node);
  if (!parsed) return null;
  if (sel.side !== null && parsed.side !== null && parsed.side !== sel.side) return null;
  switch (sel.kind) {
    case "bone":
      if (parsed.kind !== "bone" || parsed.id !== sel.id) return null;
      return sel.landmark ? "soft" : "selected";
    case "muscle":
      if (parsed.kind !== "muscle") return null;
      if (parsed.id === sel.id) return "selected";
      return partnersOf(sel.id).includes(parsed.id) ? "antagonist" : null;
    case "joint":
      if (parsed.kind !== "bone") return null;
      return JOINTS[sel.id].bones.some((b) => b.bone === parsed.id) ? "selected" : null;
  }
}

/** Whether a joint marker on `side` is part of the current selection. */
function jointSelected(id: JointId, side: Side, sel: Selection | null): boolean {
  return sel?.kind === "joint" && sel.id === id && (sel.side === null || sel.side === side);
}

const LAYERS = {
  skeleton: { url: SKELETON_URL, base: () => BONE, hover: BONE_HOVER, roughness: 0.7, xray: false },
  // xray: a lit muscle also shows through what's in front of it.
  muscles: { url: MUSCLES_URL, base: () => MUSCLE, hover: MUSCLE_HOVER, roughness: 0.55, xray: true },
  // Two meshes: "body-tendons" (tendons, aponeuroses) and "body-muscles".
  body: {
    url: BODY_URL,
    base: (node: string) => (node === "body-tendons" ? TENDON : MUSCLE),
    hover: MUSCLE_HOVER,
    roughness: 0.55,
    xray: false,
  },
} as const;

// One model: the skeleton, the spec muscles, or the muscle body around them.
// A layer that isn't `interactive` still catches clicks, so a click on the
// muscle body (or a bone showing through it) does nothing rather than
// selecting a spec muscle hidden behind it, or clearing the selection.
function Layer({
  layer,
  selection,
  onSelect,
  interactive = true,
  onLoaded,
}: {
  layer: keyof typeof LAYERS;
  selection: Selection | null;
  onSelect?: (node: ParsedNode) => void;
  interactive?: boolean;
  onLoaded?: () => void;
}) {
  const { url, base, hover, roughness, xray } = LAYERS[layer];
  const { scene } = useGLTF(url, DRACO, MESHOPT);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => onLoaded?.(), [onLoaded]);

  // A material per mesh, so one structure can change colour without the rest.
  const meshes = useMemo(() => {
    const found: THREE.Mesh[] = [];
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) found.push(obj as THREE.Mesh);
    });
    for (const mesh of found) {
      mesh.material = new THREE.MeshStandardMaterial({ color: base(mesh.name), roughness, metalness: 0 });
    }
    return found;
  }, [scene, base, roughness]);

  // For an xray layer, a see-through copy of each mesh drawn after everything
  // else and ignoring depth, shown only while the mesh is lit: where the
  // muscle is in plain view it just sits on top of the same colour, and
  // where it's covered it shows through as a glow. It shares the mesh's
  // geometry, so it costs no extra download.
  const overlays = useMemo(() => {
    const made = new Map<THREE.Mesh, THREE.Mesh>();
    if (!xray) return made;
    for (const mesh of meshes) {
      const overlay = new THREE.Mesh(
        mesh.geometry,
        new THREE.MeshStandardMaterial({
          roughness,
          metalness: 0,
          transparent: true,
          opacity: XRAY_OPACITY,
          depthTest: false,
          depthWrite: false,
        }),
      );
      overlay.renderOrder = 10;
      overlay.visible = false;
      overlay.raycast = () => {}; // clicks go to the real mesh
      mesh.add(overlay);
      made.set(mesh, overlay);
    }
    return made;
  }, [meshes, xray, roughness]);

  useEffect(
    () => () => {
      for (const [mesh, overlay] of overlays) mesh.remove(overlay);
    },
    [overlays],
  );

  useEffect(() => {
    for (const mesh of meshes) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      const tint = tintFor(mesh.name, selection);
      const lit = tint === "selected" ? SELECTED : tint === "antagonist" ? ANTAGONIST : null;
      const hovering = interactive && mesh.name === hovered;
      material.color.set(lit ?? (tint === "soft" ? SOFT_BONE : hovering ? hover : base(mesh.name)));
      material.emissive.set(lit ?? "#000000");
      material.emissiveIntensity = lit ? 0.25 : 0;

      const overlay = overlays.get(mesh);
      if (overlay) {
        overlay.visible = lit !== null;
        const overlayMaterial = overlay.material as THREE.MeshStandardMaterial;
        overlayMaterial.color.set(lit ?? base(mesh.name));
        overlayMaterial.emissive.set(lit ?? "#000000");
        overlayMaterial.emissiveIntensity = 0.4;
      }
    }
  }, [meshes, overlays, selection, hovered, interactive, base, hover]);

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <primitive
      object={scene}
      onClick={(e: ThreeEvent<globalThis.MouseEvent>) => {
        e.stopPropagation();
        if (!interactive || e.delta > CLICK_SLOP_PX) return;
        const parsed = parseNodeName(e.object.name);
        if (parsed) onSelect?.(parsed);
      }}
      onPointerOver={(e: ThreeEvent<globalThis.PointerEvent>) => {
        e.stopPropagation();
        setHovered(e.object.name);
        document.body.style.cursor = interactive ? "pointer" : "";
      }}
      onPointerOut={() => {
        setHovered(null);
        document.body.style.cursor = "";
      }}
    />
  );
}

useGLTF.preload(SKELETON_URL, DRACO, MESHOPT);
// The muscle files (~2.2 MB together) load when the Muscles view is first
// opened, not with the page: not everyone will open it.

/**
 * For each labelled point, whether its label should sit on the left. Labels
 * point away from the body's midline as it currently appears on screen, so a
 * left and right pair never run into each other - worked out per frame,
 * because rotating the body swaps which side is on the left.
 */
function useLabelsAwayFromMidline(points: { key: string; position: Point }[]): Record<string, boolean> {
  const camera = useThree((state) => state.camera);
  const [labelLeft, setLabelLeft] = useState<Record<string, boolean>>({});
  const current = useRef(labelLeft);
  const projected = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  useFrame(() => {
    let changed = false;
    const next = { ...current.current };
    for (const { key, position } of points) {
      const [x, y, z] = position;
      const pointX = projected[0].set(x, y, z).project(camera).x;
      const midlineX = projected[1].set(0, y, z).project(camera).x; // the model's midline is x = 0
      const left = pointX < midlineX;
      if (next[key] !== left) {
        next[key] = left;
        changed = true;
      }
    }
    if (changed) {
      current.current = next;
      setLabelLeft(next);
    }
  });
  return labelLeft;
}

// How far a label sits from its point: clear of a landmark's 10px dot, or of
// a joint marker's 28px hit area. Written out in full because Tailwind only
// generates classes it can find literally in the source - a class assembled
// at runtime, like `right-[${gap}]`, would silently get no CSS at all.
const LABEL_OFFSETS = {
  pin: { left: "right-[10px]", right: "left-[10px]" },
  marker: { left: "right-[16px]", right: "left-[16px]" },
} as const;

function Label({
  children,
  left,
  offset,
}: {
  children: React.ReactNode;
  left: boolean | undefined;
  offset: keyof typeof LABEL_OFFSETS;
}) {
  return (
    <span
      className={`pointer-events-none absolute top-0 -translate-y-1/2 whitespace-nowrap rounded-md bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950 shadow ${
        left ? LABEL_OFFSETS[offset].left : LABEL_OFFSETS[offset].right
      }`}
    >
      {children}
    </span>
  );
}

// Labelled pins for landmarks on the selected bone: whenever a hip bone is
// selected (by clicking it, or picking "Ischium"), the ischium is pinned on
// that side, or on both when both sides are selected.
function LandmarkPins({ selection }: { selection: Selection | null }) {
  const pins = useMemo(() => {
    if (selection?.kind !== "bone") return [];
    const sides = selection.side ? [selection.side] : SIDES;
    return landmarksOn(selection.id).flatMap((landmark) =>
      sides.flatMap((side) => {
        const position = point(landmarkPoints, `${landmark}_${side}`);
        return position ? [{ key: `${landmark}_${side}`, name: LANDMARKS[landmark].name, position }] : [];
      }),
    );
  }, [selection]);
  const labelLeft = useLabelsAwayFromMidline(pins);

  return pins.map((pin) => (
    // zIndexRange keeps pins under the site header (z-30) when the page
    // scrolls; drei's default puts them above everything.
    <Html key={pin.key} position={pin.position} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      {/* Zero-size anchor: the dot is centred on the point. */}
      <div className="relative">
        <span className="absolute -left-[5px] -top-[5px] h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-amber-950/60" />
        <Label left={labelLeft[pin.key]} offset="pin">
          {pin.name}
        </Label>
      </div>
    </Html>
  ));
}

// A clickable ring on each side's shoulder, elbow, hip, knee and ankle.
function JointMarkers({
  selection,
  onSelect,
}: {
  selection: Selection | null;
  onSelect: (sel: JointSelection) => void;
}) {
  const markers = useMemo(
    () =>
      JOINT_IDS.flatMap((id) =>
        SIDES.flatMap((side) => {
          const position = point(jointCentres, `${id}_${side}`);
          return position ? [{ key: `${id}_${side}`, id, side, position }] : [];
        }),
      ),
    [],
  );
  const labelLeft = useLabelsAwayFromMidline(markers);

  // The markers are DOM buttons laid over the canvas, and React Three Fiber
  // listens for pointer events on the canvas's container. Without stopping
  // them here, a click on a marker would also reach the 3D scene - selecting
  // the bone behind it, or clearing the selection as a click on empty space.
  const stop = (e: PointerEvent | MouseEvent) => e.stopPropagation();

  return markers.map((m) => {
    const selected = jointSelected(m.id, m.side, selection);
    const name = selectionLabel({ kind: "joint", id: m.id, side: m.side });
    return (
      <Html key={m.key} position={m.position} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <div className="relative">
          <button
            type="button"
            aria-label={name}
            aria-pressed={selected}
            title={name}
            onPointerDown={stop}
            onPointerUp={stop}
            onClick={(e) => {
              stop(e);
              onSelect(selected ? { kind: "joint", id: m.id, side: null } : { kind: "joint", id: m.id, side: m.side });
            }}
            // A 28px hit area around a 14px ring: easy to tap without the
            // ring itself covering the joint.
            className="pointer-events-auto absolute -left-3.5 -top-3.5 flex h-7 w-7 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span
              className={`block h-3.5 w-3.5 rounded-full border-2 transition-colors ${
                selected ? "border-amber-950 bg-amber-400" : "border-amber-400 bg-brand-ink/60 hover:bg-amber-400/60"
              }`}
            />
          </button>
          {selected && (
            <Label left={labelLeft[m.key]} offset="marker">
              {name}
            </Label>
          )}
        </div>
      </Html>
    );
  });
}

// The view buttons: which way the camera looks at the body from. The model
// faces +z, and the body's left is +x, so "Side" shows its left side.
const ANGLES = {
  front: { label: "Front", direction: [0, 0, 1] },
  back: { label: "Back", direction: [0, 0, -1] },
  side: { label: "Side", direction: [1, 0, 0] },
} as const;
type Angle = keyof typeof ANGLES;

// Swings the camera round to the requested angle and frames the whole body.
// `n` makes a repeat press of the same button (after rotating away) count
// as a new request. Bounds animates the move and keeps OrbitControls'
// target in step.
function CameraAngle({ request }: { request: { angle: Angle; n: number } | null }) {
  const bounds = useBounds();
  useEffect(() => {
    if (!request) return;
    const { center, distance } = bounds.refresh().clip().getSize();
    const position = new THREE.Vector3(...ANGLES[request.angle].direction).multiplyScalar(distance).add(center);
    bounds.moveTo(position).lookAt({ target: center, up: [0, 1, 0] });
  }, [request, bounds]);
  return null;
}

function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-300">
      Loading 3D model&hellip; {Math.round(progress)}%
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-[36px] rounded-full border px-3 text-sm transition-colors ${
        active
          ? "border-amber-500 bg-amber-500 text-amber-950"
          : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      {label}
    </button>
  );
}

const PANEL_HEADING = "text-xs font-semibold uppercase tracking-wide text-slate-500";

// The musculoskeletal notes, and the sections of them the explorer links to.
// The anchors are the section headings run through lib/slug's slugify (the
// notes page gives each heading that id), so renaming a heading in the notes
// means updating it here too.
const NOTES_PATH = "/notes/anatomy-physiology/applied-anatomy/musculoskeletal";
const NOTES_SECTIONS = {
  joints: { anchor: "types-of-joints-and-articulating-bones", label: "Joint types in the notes" },
  muscles: { anchor: "agonist-and-antagonist-muscles", label: "Agonists and antagonists in the notes" },
} as const;

function NotesLink({ section }: { section: keyof typeof NOTES_SECTIONS }) {
  const { anchor, label } = NOTES_SECTIONS[section];
  return (
    <Link
      href={`${NOTES_PATH}#${anchor}`}
      className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
    >
      <BookOpen className="h-4 w-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

type ListItem = { key: string; label: string; active: boolean; onPick: () => void; indent?: boolean };

// Quiet rows rather than a cloud of buttons: the selected one gets a thin
// amber bar. Padding classes are written out in full for Tailwind.
function ItemList({ id, items, nested }: { id?: string; items: ListItem[]; nested: boolean }) {
  return (
    <ul id={id} className={`space-y-0.5 ${nested ? "pb-2" : "mt-2"}`}>
      {items.map((item) => (
        <li key={item.key}>
          <button
            type="button"
            aria-pressed={item.active}
            onClick={item.onPick}
            className={`flex min-h-[36px] w-full items-center rounded-r-md border-l-2 py-1.5 pr-2 text-left text-sm transition-colors ${
              item.indent ? "pl-10" : nested ? "pl-7" : "pl-3"
            } ${
              item.active
                ? "border-amber-500 bg-amber-50/70 font-medium text-slate-900"
                : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** A region of the body that opens to list its bones or muscles. */
function Region({
  name,
  items,
  open,
  onToggle,
}: {
  name: string;
  items: ListItem[];
  open: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left text-sm font-medium text-slate-900"
      >
        <span className="flex items-center gap-2">
          <ChevronRight
            className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}
            aria-hidden="true"
          />
          {name}
        </span>
        <span className="text-xs tabular-nums text-slate-400">{items.length}</span>
      </button>
      {open && <ItemList id={id} items={items} nested />}
    </li>
  );
}

// Literal classes, for the same reason as LABEL_OFFSETS. bg-blue-600 is the
// site's violet, matching ANTAGONIST on the model.
const DOT = {
  selected: "bg-amber-500",
  antagonist: "bg-blue-600",
} as const;

function Dot({ tone }: { tone: keyof typeof DOT }) {
  return <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${DOT[tone]}`} />;
}

/** What the colours mean, shown in the muscle view while a muscle is selected. */
function Legend({ partners }: { partners: boolean }) {
  return (
    <div className="pointer-events-none absolute bottom-9 left-3 space-y-1 rounded-lg bg-brand-ink/80 px-3 py-2 text-xs text-slate-200 backdrop-blur">
      <p className="flex items-center gap-2">
        <Dot tone="selected" />
        Selected muscle
      </p>
      {partners && (
        <p className="flex items-center gap-2">
          <Dot tone="antagonist" />
          Its antagonistic partners
        </p>
      )}
    </div>
  );
}

/** What the skeleton view can select: a bone (or landmark) or a joint. */
type SkeletonSelection = BoneSelection | JointSelection;

function JointDetails({
  id,
  side,
  onSelect,
}: {
  id: JointId;
  side: Side | null;
  onSelect: (sel: SkeletonSelection) => void;
}) {
  const joint = JOINTS[id];
  const type = JOINT_TYPES[joint.type];
  const planes = (Object.keys(PLANES) as Plane[]).filter((plane) => joint.actions.some((a) => a.plane === plane));

  return (
    <div className="mt-4 space-y-5">
      <section>
        <h3 className={PANEL_HEADING}>Joint type</h3>
        <p className="mt-1 font-medium text-slate-900">{type.name}</p>
        <p className="mt-1 text-sm text-slate-600">{type.meaning}</p>
      </section>

      <section>
        <h3 className={PANEL_HEADING}>Articulating bones</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {joint.bones.map((b) => (
            <li key={b.bone}>
              <Chip label={b.name} active={false} onClick={() => onSelect({ kind: "bone", id: b.bone, side })} />
            </li>
          ))}
        </ul>
        <NotesLink section="joints" />
      </section>

      <section>
        <h3 className={PANEL_HEADING}>Movements</h3>
        <div className="mt-2 space-y-4">
          {planes.map((plane) => (
            <div key={plane}>
              <p className="text-xs text-slate-500">{PLANES[plane]}</p>
              <dl className="mt-1 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {joint.actions
                  .filter((a) => a.plane === plane)
                  .map((a) => (
                    <div key={a.action} className="px-3 py-2">
                      <dt className="text-sm font-medium text-slate-900">{a.action}</dt>
                      <dd className="mt-0.5 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Agonist:</span> {a.agonist}
                      </dd>
                      <dd className="text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Antagonist:</span> {a.antagonist}
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>
          ))}
        </div>
        <NotesLink section="muscles" />
      </section>
    </div>
  );
}

function BoneJoints({
  id,
  side,
  onSelect,
}: {
  id: BoneId;
  side: Side | null;
  onSelect: (sel: SkeletonSelection) => void;
}) {
  const joints = jointsOf(id);
  if (joints.length === 0) return null;
  return (
    <section className="mt-4">
      <h3 className={PANEL_HEADING}>Articulates at</h3>
      <ul className="mt-2 space-y-2">
        {joints.map((joint) => (
          <li key={joint}>
            <button
              type="button"
              onClick={() => onSelect({ kind: "joint", id: joint, side })}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <span className="font-medium text-slate-900">{JOINTS[joint].name} joint</span>
              <span className="text-slate-500">{JOINT_TYPES[JOINTS[joint].type].name}</span>
            </button>
          </li>
        ))}
      </ul>
      <NotesLink section="joints" />
    </section>
  );
}

// A muscle's part in each antagonistic pair it belongs to, by joint.
function MuscleDetails({ id }: { id: MuscleId }) {
  const roles = rolesOf(id);
  if (roles.length === 0) {
    return (
      <p className="mt-4 text-sm text-slate-600">
        Not one of the agonist and antagonist pairs in the notes for the shoulder, elbow, hip, knee and ankle.
      </p>
    );
  }
  return (
    <section className="mt-4">
      <h3 className={PANEL_HEADING}>Antagonistic pairs</h3>
      <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
        {roles.map((r) => {
          const joint = JOINTS[r.joint];
          const a = joint.actions[r.action];
          return (
            <li key={`${r.joint}-${r.action}`} className="px-3 py-2">
              <p className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-slate-900">
                  {joint.name} {a.action.charAt(0).toLowerCase() + a.action.slice(1)}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    r.role === "agonist" ? "bg-amber-100 text-amber-800" : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {r.role === "agonist" ? "Agonist" : "Antagonist"}
                </span>
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                <span className="font-medium text-slate-700">{r.role === "agonist" ? "Antagonist" : "Agonist"}:</span>{" "}
                {r.role === "agonist" ? a.antagonist : a.agonist}
              </p>
            </li>
          );
        })}
      </ul>
      <NotesLink section="muscles" />
    </section>
  );
}

// The two views are separate: the skeleton view is bones, joints and their
// labels; the muscle view is a whole muscle body where only the spec muscles
// can be picked. Each keeps its own selection, so switching between them
// never carries a label or highlight across.
type View = "skeleton" | "muscles";

export default function AnatomyExplorer() {
  const [view, setView] = useState<View>("skeleton");
  const [skeletonSel, setSkeletonSel] = useState<SkeletonSelection | null>(null);
  const [muscleSel, setMuscleSel] = useState<MuscleSelection | null>(null);
  const selection: Selection | null = view === "skeleton" ? skeletonSel : muscleSel;
  const [showJoints, setShowJoints] = useState(true);
  const [skeletonLoaded, setSkeletonLoaded] = useState(false);
  const onSkeletonLoaded = useCallback(() => setSkeletonLoaded(true), []);
  const [angleRequest, setAngleRequest] = useState<{ angle: Angle; n: number } | null>(null);
  const pressedAt = useRef<[number, number]>([0, 0]);

  // Which region of each list is open. Selecting something, on the model or
  // in the panel, opens its region so the highlighted row is in view.
  const [openBones, setOpenBones] = useState<string | null>(null);
  const [openMuscles, setOpenMuscles] = useState<string | null>(null);
  const selectSkeleton = (sel: SkeletonSelection | null) => {
    if (sel?.kind === "bone") setOpenBones(BONES[sel.id].region);
    setSkeletonSel(sel);
  };
  const selectMuscle = (sel: MuscleSelection | null) => {
    if (sel) setOpenMuscles(MUSCLES[sel.id].region);
    setMuscleSel(sel);
  };

  const clear = () => (view === "skeleton" ? setSkeletonSel(null) : setMuscleSel(null));
  const pickBone = (node: ParsedNode) => node.kind === "bone" && selectSkeleton(node);
  const pickMuscle = (node: ParsedNode) => node.kind === "muscle" && selectMuscle(node);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_20rem]">
      <div
        className="relative h-[70vh] min-h-[420px] max-h-[760px] overflow-hidden rounded-2xl bg-brand-ink"
        onPointerDown={(e) => (pressedAt.current = [e.clientX, e.clientY])}
      >
        {/* Soft amber glow behind the model, matching the premium hero. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/10 blur-3xl"
        />

        <Canvas
          camera={{ position: [0, 1, 3], fov: 35 }}
          dpr={[1, 2]}
          aria-label={
            view === "skeleton"
              ? "3D model of the human skeleton with the five specification joints marked. Use the lists beside it to select a bone or joint with a keyboard."
              : "3D model of the human muscles. Use the list beside it to select a specification muscle with a keyboard."
          }
          role="img"
          fallback={
            <p className="p-6 text-sm text-slate-300">
              Your browser can&rsquo;t show 3D graphics, so the explorer can&rsquo;t load here. Try another browser, or
              turn on hardware acceleration.
            </p>
          }
          onPointerMissed={(e) => {
            const [x, y] = pressedAt.current;
            if (Math.hypot(e.clientX - x, e.clientY - y) <= CLICK_SLOP_PX) clear();
          }}
        >
          <hemisphereLight args={["#ffffff", "#3b3a36", 1.1]} />
          <directionalLight position={[2, 4, 5]} intensity={1.6} />
          <directionalLight position={[-3, 2, -4]} intensity={0.7} />
          {/* The skeleton is in both views. In the muscle view it's the bone
              showing between muscles (knees, shins, hands, face), so it can't
              be clicked or lit up there. */}
          <Suspense fallback={null}>
            <Bounds fit clip observe margin={1.1}>
              <Layer
                layer="skeleton"
                selection={view === "skeleton" ? skeletonSel : null}
                onSelect={pickBone}
                interactive={view === "skeleton"}
                onLoaded={onSkeletonLoaded}
              />
              <CameraAngle request={angleRequest} />
            </Bounds>
          </Suspense>
          {/* Pins and markers mount once the skeleton is in, outside its
              Suspense. Mounted inside it, the first of drei's Html overlays
              came up empty on page load (React re-runs their mount effects as
              the boundary resolves, and the old overlay's deferred unmount
              wipes the new one), so the left shoulder marker went missing. */}
          {skeletonLoaded && view === "skeleton" && (
            <>
              <LandmarkPins selection={skeletonSel} />
              {showJoints && <JointMarkers selection={skeletonSel} onSelect={selectSkeleton} />}
            </>
          )}
          {/* Its own Suspense, outside Bounds: while the muscles load the
              skeleton stays up, and the camera doesn't jump to re-fit. */}
          {view === "muscles" && (
            <Suspense fallback={null}>
              <Layer layer="muscles" selection={muscleSel} onSelect={pickMuscle} />
              <Layer layer="body" selection={null} interactive={false} />
            </Suspense>
          )}
          {/* zoomToCursor: scrolling over the skull zooms into the skull. By
              default OrbitControls zooms at the centre of the body, so trying
              to look closely at a hand or the head drifts it off screen.
              zoomSpeed: three-stdlib zooms a fixed 5% per wheel event however
              far the wheel turns, so on a notched mouse (school PCs) reaching
              a hand took dozens of notches. 1.5 gives ~7.4% per notch without
              making trackpads, which fire many small events, feel twitchy. */}
          <OrbitControls makeDefault enableDamping dampingFactor={0.1} zoomToCursor zoomSpeed={1.5} />
        </Canvas>

        <LoadingOverlay />

        <div
          role="group"
          aria-label="Model layer"
          className="absolute left-3 top-3 inline-flex rounded-lg bg-white/10 p-1 backdrop-blur"
        >
          {(["skeleton", "muscles"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`min-h-[36px] rounded-md px-3 text-sm font-medium transition-colors ${
                view === v ? "bg-white text-slate-900" : "text-white hover:bg-white/10"
              }`}
            >
              {v === "skeleton" ? "Skeleton" : "Muscles"}
            </button>
          ))}
        </div>

        {/* The selected name, inside the viewer. On a phone the side panel
            sits below the fold, so without this a tap would light a bone up
            with no visible name. aria-live so it's announced too. */}
        <p
          aria-live="polite"
          className="pointer-events-none absolute left-3 top-[60px] max-w-[calc(100%-6.5rem)] rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-amber-950 empty:hidden"
        >
          {selection ? selectionLabel(selection) : ""}
        </p>

        {view === "muscles" && muscleSel && <Legend partners={partnersOf(muscleSel.id).length > 0} />}

        {/* View buttons, stacked like map controls so they fit beside the
            layer switch on a phone. Front doubles as "reset view". */}
        <div
          role="group"
          aria-label="View from"
          className="absolute right-3 top-3 flex flex-col rounded-lg bg-white/10 p-1 backdrop-blur"
        >
          {(Object.keys(ANGLES) as Angle[]).map((angle) => (
            <button
              key={angle}
              type="button"
              onClick={() => setAngleRequest((r) => ({ angle, n: (r?.n ?? 0) + 1 }))}
              className="min-h-[36px] rounded-md px-3 text-sm font-medium text-white transition-colors hover:bg-white/15"
            >
              {ANGLES[angle].label}
            </button>
          ))}
        </div>

        {/* Separate wording for touch screens: "scroll" and "right-drag" mean
            nothing on a phone. */}
        <p className="pointer-events-none absolute inset-x-0 bottom-3 px-4 text-center text-xs text-slate-400">
          <span className="pointer-coarse:hidden">
            Drag to rotate &middot; Scroll to zoom &middot; Right-drag to move
          </span>
          <span className="hidden pointer-coarse:inline">
            Drag to rotate &middot; Pinch to zoom &middot; Two fingers to move
          </span>
        </p>
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {selection ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Selected</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-slate-900">
              {selectionLabel(selection)}
            </h2>
            {selection.kind === "bone" && selection.landmark && (
              <p className="mt-1 text-sm text-slate-600">{LANDMARKS[selection.landmark].note}</p>
            )}
            <button
              type="button"
              onClick={clear}
              className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Clear selection
            </button>
            {selection.kind === "joint" ? (
              <JointDetails id={selection.id} side={selection.side} onSelect={selectSkeleton} />
            ) : selection.kind === "muscle" ? (
              <MuscleDetails id={selection.id} />
            ) : (
              !selection.landmark && <BoneJoints id={selection.id} side={selection.side} onSelect={selectSkeleton} />
            )}
          </div>
        ) : view === "skeleton" ? (
          <p className="text-sm text-slate-600">Click a bone or a joint marker on the model, or pick one below.</p>
        ) : (
          <p className="text-sm text-slate-600">
            Click a specification muscle on the model, or pick one below. The rest of the body is there to show
            where they sit.
          </p>
        )}

        {view === "skeleton" ? (
          <div className="mt-6 space-y-6 border-t border-slate-100 pt-5">
            {/* Joints first: they're what the specification is organised around. */}
            <section>
              <div className="flex items-center justify-between gap-3">
                <h3 className={PANEL_HEADING}>Joints</h3>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={showJoints}
                    onChange={(e) => setShowJoints(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Show on model
                </label>
              </div>
              <ItemList
                nested={false}
                items={JOINT_IDS.map((id) => {
                  const active = skeletonSel?.kind === "joint" && skeletonSel.id === id;
                  return {
                    key: id,
                    label: JOINTS[id].name,
                    active,
                    onPick: () => selectSkeleton(active ? null : { kind: "joint", id, side: null }),
                  };
                })}
              />
            </section>

            {/* Bones by region, head to toe. A landmark sits straight after
                its bone, indented. */}
            <section>
              <h3 className={PANEL_HEADING}>Bones</h3>
              <ul className="mt-1 divide-y divide-slate-100">
                {REGIONS.map((region) => {
                  const bone = skeletonSel?.kind === "bone" ? skeletonSel : null;
                  const items: ListItem[] = region.bones.flatMap((id) => {
                    const active = bone?.id === id && !bone.landmark;
                    return [
                      {
                        key: id,
                        label: BONES[id].name,
                        active,
                        onPick: () => selectSkeleton(active ? null : { kind: "bone", id, side: null }),
                      },
                      ...landmarksOn(id).map((landmark) => {
                        const landmarkActive = bone?.landmark === landmark;
                        return {
                          key: landmark,
                          label: LANDMARKS[landmark].name,
                          active: landmarkActive,
                          indent: true,
                          onPick: () =>
                            selectSkeleton(landmarkActive ? null : { kind: "bone", id, side: null, landmark }),
                        };
                      }),
                    ];
                  });
                  return (
                    <Region
                      key={region.name}
                      name={region.name}
                      items={items}
                      open={openBones === region.name}
                      onToggle={() => setOpenBones(openBones === region.name ? null : region.name)}
                    />
                  );
                })}
              </ul>
            </section>
          </div>
        ) : (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <section>
              <h3 className={PANEL_HEADING}>Muscles</h3>
              <ul className="mt-1 divide-y divide-slate-100">
                {MUSCLE_REGIONS.map((region) => (
                  <Region
                    key={region.name}
                    name={region.name}
                    items={region.muscles.map((id) => {
                      const active = muscleSel?.id === id;
                      return {
                        key: id,
                        label: MUSCLES[id].name,
                        active,
                        onPick: () => selectMuscle(active ? null : { kind: "muscle", id, side: null }),
                      };
                    })}
                    open={openMuscles === region.name}
                    onToggle={() => setOpenMuscles(openMuscles === region.name ? null : region.name)}
                  />
                ))}
              </ul>
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}
