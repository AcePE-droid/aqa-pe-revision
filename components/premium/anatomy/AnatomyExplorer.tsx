"use client";

// The 3D viewer. Loaded only in the browser (see AnatomyExplorerLoader.tsx):
// three.js needs WebGL and has nothing useful to render on the server.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import { Suspense, useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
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
import landmarkPoints from "./landmarks.json";
import jointCentres from "./joint-centres.json";

const MODEL_URL = "/premium/anatomy/skeleton.glb";

// useGLTF(url, draco, meshopt). Draco off: its default decoder is fetched
// from a Google CDN, and the model doesn't use it. Meshopt on: that's how
// tools/anatomy compresses it, and its decoder ships inside three-stdlib.
const DRACO = false;
const MESHOPT = true;

const BONE = "#e9dfc9";
const BONE_HOVER = "#fbf4e4";
const SELECTED = "#f59e0b"; // amber-500, premium's accent
// A landmark's bone gets only a pale tint: lighting all of the hip bone up in
// full amber for "Ischium" would say the whole bone is the ischium.
const LANDMARK_BONE = "#f3dcae";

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

/** "full" for a selected bone or a selected joint's bones, "soft" for a landmark's bone. */
function tintFor(node: string, sel: Selection | null): "full" | "soft" | null {
  if (!sel) return null;
  const parsed = parseNodeName(node);
  if (!parsed) return null;
  if (sel.side !== null && parsed.side !== null && parsed.side !== sel.side) return null;
  if (sel.kind === "joint") {
    return JOINTS[sel.id].bones.some((b) => b.bone === parsed.id) ? "full" : null;
  }
  if (parsed.id !== sel.id) return null;
  return sel.landmark ? "soft" : "full";
}

/** Whether a joint marker on `side` is part of the current selection. */
function jointSelected(id: JointId, side: Side, sel: Selection | null): boolean {
  return sel?.kind === "joint" && sel.id === id && (sel.side === null || sel.side === side);
}

function Skeleton({
  selection,
  onSelect,
}: {
  selection: Selection | null;
  onSelect: (sel: Selection) => void;
}) {
  const { scene } = useGLTF(MODEL_URL, DRACO, MESHOPT);
  const [hovered, setHovered] = useState<string | null>(null);

  // A material per mesh, so one bone can change colour without the rest.
  const meshes = useMemo(() => {
    const found: THREE.Mesh[] = [];
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) found.push(obj as THREE.Mesh);
    });
    for (const mesh of found) {
      mesh.material = new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.7, metalness: 0 });
    }
    return found;
  }, [scene]);

  useEffect(() => {
    for (const mesh of meshes) {
      const material = mesh.material as THREE.MeshStandardMaterial;
      const tint = tintFor(mesh.name, selection);
      material.color.set(
        tint === "full" ? SELECTED : tint === "soft" ? LANDMARK_BONE : mesh.name === hovered ? BONE_HOVER : BONE,
      );
      material.emissive.set(tint === "full" ? SELECTED : "#000000");
      material.emissiveIntensity = tint === "full" ? 0.25 : 0;
    }
  }, [meshes, selection, hovered]);

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <primitive
      object={scene}
      onClick={(e: ThreeEvent<globalThis.MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > CLICK_SLOP_PX) return;
        const parsed = parseNodeName(e.object.name);
        if (parsed) onSelect({ kind: "bone", ...parsed });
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

useGLTF.preload(MODEL_URL, DRACO, MESHOPT);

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

function JointDetails({ id, side, onSelect }: { id: JointId; side: Side | null; onSelect: (sel: Selection) => void }) {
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

export default function AnatomyExplorer() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [showJoints, setShowJoints] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const pressedAt = useRef<[number, number]>([0, 0]);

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
          aria-label="3D model of the human skeleton with the five specification joints marked. Use the lists beside it to select a bone or joint with a keyboard."
          role="img"
          fallback={
            <p className="p-6 text-sm text-slate-300">
              Your browser can&rsquo;t show 3D graphics, so the explorer can&rsquo;t load here. Try
              another browser, or turn on hardware acceleration.
            </p>
          }
          onPointerMissed={(e) => {
            const [x, y] = pressedAt.current;
            if (Math.hypot(e.clientX - x, e.clientY - y) <= CLICK_SLOP_PX) setSelection(null);
          }}
        >
          <hemisphereLight args={["#ffffff", "#3b3a36", 1.1]} />
          <directionalLight position={[2, 4, 5]} intensity={1.6} />
          <directionalLight position={[-3, 2, -4]} intensity={0.7} />
          <Suspense fallback={null}>
            <Bounds fit clip observe margin={1.1}>
              <Skeleton selection={selection} onSelect={setSelection} />
              <Refit resetKey={resetKey} />
            </Bounds>
            <LandmarkPins selection={selection} />
            {showJoints && <JointMarkers selection={selection} onSelect={setSelection} />}
          </Suspense>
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
        <p
          aria-live="polite"
          className="pointer-events-none absolute left-3 top-3 max-w-[60%] rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-amber-950 empty:hidden"
        >
          {selection ? selectionLabel(selection) : ""}
        </p>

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
              onClick={() => setSelection(null)}
              className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Clear selection
            </button>
            {selection.kind === "joint" ? (
              <JointDetails id={selection.id} side={selection.side} onSelect={setSelection} />
            ) : (
              !selection.landmark && <BoneJoints id={selection.id} side={selection.side} onSelect={setSelection} />
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-600">Click a bone or a joint marker on the model, or pick one below.</p>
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
                      onClick={() => setSelection(active ? null : { kind: "joint", id, side: null })}
                    />
                  </li>
                );
              })}
            </ul>
          </section>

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
                        onClick={() => setSelection(chip.active ? null : chip.pick)}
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
