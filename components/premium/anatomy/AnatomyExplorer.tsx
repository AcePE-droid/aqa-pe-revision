"use client";

// The 3D viewer. Loaded only in the browser (see AnatomyExplorerLoader.tsx):
// three.js needs WebGL and has nothing useful to render on the server.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Bounds, Html, OrbitControls, useBounds, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { RotateCcw } from "lucide-react";
import {
  BONES,
  LANDMARKS,
  REGIONS,
  landmarksOn,
  parseNodeName,
  selectionLabel,
  type BoneId,
  type Selection,
  type Side,
} from "./structures";
import { JOINTS, JOINT_IDS, JOINT_TYPES, PLANES, jointsOf, type JointId, type Plane } from "./joints";
import { MUSCLES, MUSCLE_REGIONS, musclesIn, partnersOf, rolesOf, type MuscleId } from "./muscles";
import landmarkPoints from "./landmarks.json";
import jointCentres from "./joint-centres.json";

const SKELETON_URL = "/premium/anatomy/skeleton.glb";
const MUSCLES_URL = "/premium/anatomy/muscles.glb";

// useGLTF(url, draco, meshopt). Draco off: its default decoder is fetched
// from a Google CDN, and the model doesn't use it. Meshopt on: that's how
// tools/anatomy compresses it, and its decoder ships inside three-stdlib.
const DRACO = false;
const MESHOPT = true;

const BONE = "#e9dfc9";
const BONE_HOVER = "#fbf4e4";
const MUSCLE = "#b4574c";
const MUSCLE_HOVER = "#cd6f63";
// Amber marks what's selected, and the agonist in a pair; violet (the site
// highlight, --color-blue-600) marks the antagonist. The panel's legend dots
// use the matching bg-amber-500 and bg-blue-600.
const SELECTED = "#f59e0b"; // amber-500, premium's accent
const ANTAGONIST = "#736aec";
// A pale tint for a bone that's involved but isn't the point: a landmark's
// bone (lighting all of the hip bone up in full amber for "Ischium" would
// say the whole bone is the ischium), or a joint's bones while one of its
// movements lights the muscles up.
const SOFT_BONE = "#f3dcae";
// While anything is selected in muscle view, the other muscles fade to this,
// so the bones and deeper muscles (supraspinatus, gluteus minimus) show.
const FADED_OPACITY = 0.18;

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
 * selected bone or muscle, a joint's bones, or a movement's agonists;
 * "antagonist" (violet) for a movement's antagonists or a muscle's partners;
 * "soft" for a landmark's bone, or a joint's bones while a movement is shown.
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
      if (parsed.kind === "bone") {
        if (!JOINTS[sel.id].bones.some((b) => b.bone === parsed.id)) return null;
        return sel.action === undefined ? "selected" : "soft";
      }
      if (sel.action === undefined) return null;
      if (musclesIn(sel.id, sel.action, "agonist").includes(parsed.id)) return "selected";
      if (musclesIn(sel.id, sel.action, "antagonist").includes(parsed.id)) return "antagonist";
      return null;
  }
}

/** Whether a selection is about muscles, so it needs muscle view to be seen. */
function showsMuscles(sel: Selection | null): boolean {
  return sel?.kind === "muscle" || (sel?.kind === "joint" && sel.action !== undefined);
}

/** Whether a joint marker on `side` is part of the current selection. */
function jointSelected(id: JointId, side: Side, sel: Selection | null): boolean {
  return sel?.kind === "joint" && sel.id === id && (sel.side === null || sel.side === side);
}

const LAYERS = {
  skeleton: { url: SKELETON_URL, base: BONE, hover: BONE_HOVER, roughness: 0.7, fades: false },
  // Muscles fade while something is selected, so they need transparency on.
  muscles: { url: MUSCLES_URL, base: MUSCLE, hover: MUSCLE_HOVER, roughness: 0.55, fades: true },
} as const;

// One model: the skeleton, or the muscles laid over it.
function Layer({
  layer,
  selection,
  onSelect,
  onLoaded,
}: {
  layer: keyof typeof LAYERS;
  selection: Selection | null;
  onSelect: (sel: Selection) => void;
  onLoaded?: () => void;
}) {
  const { url, base, hover, roughness, fades } = LAYERS[layer];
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
      mesh.material = new THREE.MeshStandardMaterial({ color: base, roughness, metalness: 0, transparent: fades });
    }
    return found;
  }, [scene, base, roughness, fades]);

  useEffect(() => {
    for (const mesh of meshes) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      const tint = tintFor(mesh.name, selection);
      const lit = tint === "selected" ? SELECTED : tint === "antagonist" ? ANTAGONIST : null;
      material.color.set(lit ?? (tint === "soft" ? SOFT_BONE : mesh.name === hovered ? hover : base));
      material.emissive.set(lit ?? "#000000");
      material.emissiveIntensity = lit ? 0.25 : 0;
      if (fades) {
        const faded = selection !== null && tint === null;
        material.opacity = faded ? FADED_OPACITY : 1;
        // A faded muscle mustn't hide what's behind it from the depth test.
        material.depthWrite = !faded;
      }
    }
  }, [meshes, selection, hovered, base, hover, fades]);

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <primitive
      object={scene}
      onClick={(e: ThreeEvent<globalThis.MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > CLICK_SLOP_PX) return;
        const parsed = parseNodeName(e.object.name);
        if (parsed) onSelect(parsed);
      }}
      onPointerOver={(e: ThreeEvent<globalThis.PointerEvent>) => {
        e.stopPropagation();
        setHovered(e.object.name);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(null);
        document.body.style.cursor = "";
      }}
    />
  );
}

useGLTF.preload(SKELETON_URL, DRACO, MESHOPT);
useGLTF.preload(MUSCLES_URL, DRACO, MESHOPT);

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
  onSelect: (sel: Selection) => void;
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

// Re-frames the camera on the whole skeleton whenever `resetKey` changes.
function Refit({ resetKey }: { resetKey: number }) {
  const bounds = useBounds();
  useEffect(() => {
    if (resetKey > 0) bounds.refresh().clip().fit();
  }, [resetKey, bounds]);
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

// Literal classes, for the same reason as LABEL_OFFSETS. bg-blue-600 is the
// site's violet, matching ANTAGONIST on the model.
const DOT = {
  selected: "bg-amber-500",
  antagonist: "bg-blue-600",
} as const;

function Dot({ tone }: { tone: keyof typeof DOT }) {
  return <span aria-hidden="true" className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${DOT[tone]}`} />;
}

/** What the colours on the model mean, shown while a selection lights muscles up. */
function Legend({ selection }: { selection: Selection }) {
  if (!showsMuscles(selection)) return null;
  const first = selection.kind === "muscle" ? "Selected muscle" : "Agonist";
  const second = selection.kind === "muscle" ? "Its antagonistic partners" : "Antagonist";
  return (
    <div className="pointer-events-none absolute bottom-9 left-3 space-y-1 rounded-lg bg-brand-ink/80 px-3 py-2 text-xs text-slate-200 backdrop-blur">
      <p className="flex items-center gap-2">
        <Dot tone="selected" />
        {first}
      </p>
      <p className="flex items-center gap-2">
        <Dot tone="antagonist" />
        {second}
      </p>
    </div>
  );
}

function JointDetails({
  id,
  side,
  action,
  onSelect,
}: {
  id: JointId;
  side: Side | null;
  action: number | undefined;
  onSelect: (sel: Selection) => void;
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
      </section>

      <section>
        <h3 className={PANEL_HEADING}>Movements</h3>
        <p className="mt-1 text-xs text-slate-500">Pick one to light its muscles up on the model.</p>
        <div className="mt-2 space-y-4">
          {planes.map((plane) => (
            <div key={plane}>
              <p className="text-xs text-slate-500">{PLANES[plane]}</p>
              <ul className="mt-1 space-y-1.5">
                {joint.actions.map((a, index) => {
                  if (a.plane !== plane) return null;
                  const active = action === index;
                  return (
                    <li key={a.action}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onSelect(active ? { kind: "joint", id, side } : { kind: "joint", id, side, action: index })
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-amber-500 bg-amber-50"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className="block text-sm font-medium text-slate-900">{a.action}</span>
                        <span className="mt-0.5 flex items-start gap-2 text-sm text-slate-600">
                          <span className="mt-1.5">
                            <Dot tone="selected" />
                          </span>
                          <span>
                            <span className="font-medium text-slate-700">Agonist:</span> {a.agonist}
                          </span>
                        </span>
                        <span className="flex items-start gap-2 text-sm text-slate-600">
                          <span className="mt-1.5">
                            <Dot tone="antagonist" />
                          </span>
                          <span>
                            <span className="font-medium text-slate-700">Antagonist:</span> {a.antagonist}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function BoneJoints({ id, side, onSelect }: { id: BoneId; side: Side | null; onSelect: (sel: Selection) => void }) {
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
    </section>
  );
}

// A muscle's part in each antagonistic pair it belongs to, by joint.
function MuscleDetails({
  id,
  side,
  onSelect,
}: {
  id: MuscleId;
  side: Side | null;
  onSelect: (sel: Selection) => void;
}) {
  const roles = rolesOf(id);
  return (
    <section className="mt-4">
      <h3 className={PANEL_HEADING}>Antagonistic pairs</h3>
      <p className="mt-1 text-xs text-slate-500">Pick one to see the movement at its joint.</p>
      <ul className="mt-2 space-y-1.5">
        {roles.map((r) => {
          const joint = JOINTS[r.joint];
          const a = joint.actions[r.action];
          return (
            <li key={`${r.joint}-${r.action}`}>
              <button
                type="button"
                onClick={() => onSelect({ kind: "joint", id: r.joint, side, action: r.action })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <span className="flex items-center justify-between gap-3">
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
                </span>
                <span className="mt-0.5 block text-sm text-slate-600">
                  {r.role === "agonist" ? "Antagonist" : "Agonist"}: {r.role === "agonist" ? a.antagonist : a.agonist}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type View = "skeleton" | "muscles";

export default function AnatomyExplorer() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [view, setView] = useState<View>("skeleton");
  const [showJoints, setShowJoints] = useState(true);
  const [skeletonLoaded, setSkeletonLoaded] = useState(false);
  const onSkeletonLoaded = useCallback(() => setSkeletonLoaded(true), []);
  const [resetKey, setResetKey] = useState(0);
  const pressedAt = useRef<[number, number]>([0, 0]);

  // Picking a muscle, or a movement's muscle pair, switches to muscle view:
  // in skeleton view there'd be nothing on the model to light up.
  const select = (sel: Selection | null) => {
    if (showsMuscles(sel)) setView("muscles");
    setSelection(sel);
  };

  // Back to the skeleton, a selection that only makes sense with the muscles
  // showing goes: a muscle is cleared, and a movement falls back to its joint.
  const changeView = (next: View) => {
    setView(next);
    if (next === "skeleton" && selection?.kind === "muscle") setSelection(null);
    if (next === "skeleton" && selection?.kind === "joint" && selection.action !== undefined) {
      setSelection({ kind: "joint", id: selection.id, side: selection.side });
    }
  };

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
          aria-label="3D model of the human skeleton, with the specification muscles available as a second layer and the five specification joints marked. Use the lists beside it to select a joint, muscle or bone with a keyboard."
          role="img"
          fallback={
            <p className="p-6 text-sm text-slate-300">
              Your browser can&rsquo;t show 3D graphics, so the explorer can&rsquo;t load here. Try another browser, or
              turn on hardware acceleration.
            </p>
          }
          onPointerMissed={(e) => {
            const [x, y] = pressedAt.current;
            if (Math.hypot(e.clientX - x, e.clientY - y) <= CLICK_SLOP_PX) select(null);
          }}
        >
          <hemisphereLight args={["#ffffff", "#3b3a36", 1.1]} />
          <directionalLight position={[2, 4, 5]} intensity={1.6} />
          <directionalLight position={[-3, 2, -4]} intensity={0.7} />
          <Suspense fallback={null}>
            <Bounds fit clip observe margin={1.1}>
              <Layer layer="skeleton" selection={selection} onSelect={select} onLoaded={onSkeletonLoaded} />
              <Refit resetKey={resetKey} />
            </Bounds>
          </Suspense>
          {/* Pins and markers mount once the skeleton is in, outside its
              Suspense. Mounted inside it, the first of drei's Html overlays
              came up empty on page load (React re-runs their mount effects as
              the boundary resolves, and the old overlay's deferred unmount
              wipes the new one), so the left shoulder marker went missing. */}
          {skeletonLoaded && (
            <>
              <LandmarkPins selection={selection} />
              {showJoints && <JointMarkers selection={selection} onSelect={select} />}
            </>
          )}
          {/* Its own Suspense, outside Bounds: if the muscles are still
              loading when someone switches view, the skeleton stays up, and
              the camera doesn't jump to re-fit them. */}
          {view === "muscles" && (
            <Suspense fallback={null}>
              <Layer layer="muscles" selection={selection} onSelect={select} />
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

        {/* The selected name, inside the viewer. On a phone the side panel
            sits below the fold, so without this a tap would light a bone up
            with no visible name. aria-live so it's announced too. */}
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
              onClick={() => changeView(v)}
              className={`min-h-[36px] rounded-md px-3 text-sm font-medium transition-colors ${
                view === v ? "bg-white text-slate-900" : "text-white hover:bg-white/10"
              }`}
            >
              {v === "skeleton" ? "Skeleton" : "Muscles"}
            </button>
          ))}
        </div>

        <p
          aria-live="polite"
          className="pointer-events-none absolute left-3 top-[60px] max-w-[calc(100%-1.5rem)] rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-amber-950 empty:hidden"
        >
          {selection ? selectionLabel(selection) : ""}
        </p>

        {selection && <Legend selection={selection} />}

        <button
          type="button"
          onClick={() => setResetKey((k) => k + 1)}
          className="absolute right-3 top-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white/20"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset view
        </button>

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
              onClick={() => select(null)}
              className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Clear selection
            </button>
            {selection.kind === "joint" ? (
              <JointDetails id={selection.id} side={selection.side} action={selection.action} onSelect={select} />
            ) : selection.kind === "muscle" ? (
              <MuscleDetails id={selection.id} side={selection.side} onSelect={select} />
            ) : (
              !selection.landmark && <BoneJoints id={selection.id} side={selection.side} onSelect={select} />
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            Click a bone, muscle or joint marker on the model, or pick one below.
          </p>
        )}

        <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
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
            <ul className="mt-2 flex flex-wrap gap-2">
              {JOINT_IDS.map((id) => {
                const active = selection?.kind === "joint" && selection.id === id;
                return (
                  <li key={id}>
                    <Chip
                      label={JOINTS[id].name}
                      active={active}
                      onClick={() => select(active ? null : { kind: "joint", id, side: null })}
                    />
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Muscles next, grouped like the bones below. Picking one switches
              to muscle view. */}
          {MUSCLE_REGIONS.map((region) => (
            <section key={`muscles-${region.name}`}>
              <h3 className={PANEL_HEADING}>{region.name} muscles</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {region.muscles.map((id) => {
                  const active = selection?.kind === "muscle" && selection.id === id;
                  return (
                    <li key={id}>
                      <Chip
                        label={MUSCLES[id].name}
                        active={active}
                        onClick={() => select(active ? null : { kind: "muscle", id, side: null })}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {/* Bones grouped head to toe: 25 in one undivided cloud of chips is
              hard to scan. A landmark's chip sits straight after its bone's. */}
          {REGIONS.map((region) => (
            <section key={region.name}>
              <h3 className={PANEL_HEADING}>{region.name}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {region.bones.flatMap((id) => {
                  const bone = selection?.kind === "bone" ? selection : null;
                  const chips: { key: string; label: string; active: boolean; pick: Selection }[] = [
                    {
                      key: id,
                      label: BONES[id].name,
                      active: bone?.id === id && !bone.landmark,
                      pick: { kind: "bone", id, side: null },
                    },
                    ...landmarksOn(id).map((landmark) => ({
                      key: landmark,
                      label: LANDMARKS[landmark].name,
                      active: bone?.landmark === landmark,
                      pick: { kind: "bone" as const, id, side: null, landmark },
                    })),
                  ];
                  return chips.map((chip) => (
                    <li key={chip.key}>
                      <Chip
                        label={chip.label}
                        active={chip.active}
                        onClick={() => select(chip.active ? null : chip.pick)}
                      />
                    </li>
                  ));
                })}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}
