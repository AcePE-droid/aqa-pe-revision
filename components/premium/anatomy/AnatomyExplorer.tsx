"use client";

// The 3D viewer. Loaded only in the browser (see AnatomyExplorerLoader.tsx):
// three.js needs WebGL and has nothing useful to render on the server.
//
// Licensed CC BY-SA 4.0 with the rest of this directory - see LICENSE.md.

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Bounds, OrbitControls, useBounds, useGLTF, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { RotateCcw } from "lucide-react";
import { BONES, REGIONS, parseNodeName, selectionLabel, type Selection } from "./structures";

const MODEL_URL = "/premium/anatomy/skeleton.glb";

// useGLTF(url, draco, meshopt). Draco off: its default decoder is fetched
// from a Google CDN, and the model doesn't use it. Meshopt on: that's how
// tools/anatomy compresses it, and its decoder ships inside three-stdlib.
const DRACO = false;
const MESHOPT = true;

const BONE = "#e9dfc9";
const BONE_HOVER = "#fbf4e4";
const SELECTED = "#f59e0b"; // amber-500, premium's accent

// A pointer that moves further than this between press and release was a
// drag to rotate, not a click - so it neither selects nor clears.
const CLICK_SLOP_PX = 5;

function isSelected(node: string, sel: Selection | null): boolean {
  if (!sel) return false;
  const parsed = parseNodeName(node);
  if (!parsed || parsed.id !== sel.id) return false;
  return sel.side === null || parsed.side === null || parsed.side === sel.side;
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
      const selected = isSelected(mesh.name, selection);
      material.color.set(selected ? SELECTED : mesh.name === hovered ? BONE_HOVER : BONE);
      material.emissive.set(selected ? SELECTED : "#000000");
      material.emissiveIntensity = selected ? 0.25 : 0;
    }
  }, [meshes, selection, hovered]);

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <primitive
      object={scene}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > CLICK_SLOP_PX) return;
        const parsed = parseNodeName(e.object.name);
        if (parsed) onSelect(parsed);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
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

export default function AnatomyExplorer() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const pressedAt = useRef<[number, number]>([0, 0]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_18rem]">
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
          aria-label="3D model of the human skeleton. Use the bone list to select a bone with a keyboard."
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
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Clear selection
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-600">Click a bone on the model, or pick one below.</p>
        )}

        {/* Grouped head to toe: 25 bones in one undivided cloud of chips is
            hard to scan. */}
        <div className="mt-6 space-y-4">
          {REGIONS.map((region) => (
            <section key={region.name}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{region.name}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {region.bones.map((id) => {
                  const active = selection?.id === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelection(active ? null : { id, side: null })}
                        className={`min-h-[36px] rounded-full border px-3 text-sm transition-colors ${
                          active
                            ? "border-amber-500 bg-amber-500 text-amber-950"
                            : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {BONES[id].name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}
