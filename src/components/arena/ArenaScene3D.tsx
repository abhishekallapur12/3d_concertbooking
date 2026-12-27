"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode, Seat } from "@/types";
import {
  CROWD_AVATAR_CATALOG,
  ROCKETBOX_FEMALE_ANIMS_URL,
  ROCKETBOX_MALE_ANIMS_URL,
  type CrowdDensityPreset,
} from "./crowd/crowdCatalog";
import { ArenaArchitecture } from "./ArenaArchitecture";
import { ConcertStage } from "./ConcertStage";
import { SeatsInstancedMesh } from "./SeatsInstancedMesh";
import { CameraRig, type CameraTargetSpec } from "./CameraRig";
import { PostProcessing } from "./PostProcessing";
import { LiveConcertCrowd } from "./LiveConcertCrowd";

useGLTF.preload("/models/arena-seat.glb");
useGLTF.preload("/models/floor-pod.glb");
useGLTF.preload("/models/speaker-array.glb");
useGLTF.preload("/models/truss-bay.glb");
useGLTF.preload("/models/stage-rig.glb");
useGLTF.preload("/models/michelle.glb");
useGLTF.preload("/models/rpm-human.glb");

/**
 * Smoothly transitions arena house lights into dramatic concert mode and
 * sweeps colorful magenta/blue/amber stage-spill lights across the human crowd.
 */
function ConcertLightingRig({ liveShowActive }: { liveShowActive: boolean }) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyDirRef = useRef<THREE.DirectionalLight>(null);
  const fillDirRef = useRef<THREE.DirectionalLight>(null);
  const rimDirRef = useRef<THREE.DirectionalLight>(null);
  const bowlWashRef = useRef<THREE.PointLight>(null);
  const crowdSweepRef = useRef<THREE.PointLight>(null);
  const mixRef = useRef(liveShowActive ? 1 : 0);
  const colorCyan = useMemo(() => new THREE.Color("#38bdf8"), []);
  const colorMagenta = useMemo(() => new THREE.Color("#c084fc"), []);
  const colorWarm = useMemo(() => new THREE.Color("#fb923c"), []);

  useFrame(({ clock }, delta) => {
    const target = liveShowActive ? 1 : 0;
    mixRef.current = THREE.MathUtils.lerp(
      mixRef.current,
      target,
      1 - Math.exp(-Math.min(delta, 0.05) * 3.0)
    );
    const m = mixRef.current;
    const t = clock.getElapsedTime();

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(0.42, 0.24, m);
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = THREE.MathUtils.lerp(0.85, 0.52, m);
    }
    if (keyDirRef.current) {
      keyDirRef.current.intensity = THREE.MathUtils.lerp(1.25, 0.45, m);
    }
    if (fillDirRef.current) {
      fillDirRef.current.intensity = THREE.MathUtils.lerp(0.78, 0.34, m);
    }
    if (rimDirRef.current) {
      rimDirRef.current.intensity = THREE.MathUtils.lerp(0.62, 0.3, m);
    }
    if (bowlWashRef.current) {
      bowlWashRef.current.intensity = THREE.MathUtils.lerp(145, 42, m);
    }

    // Single lightweight sweeping stage-spill light cycling across cyan, purple, and amber
    if (crowdSweepRef.current) {
      crowdSweepRef.current.intensity = m * (95 + Math.sin(t * 2.6) * 20);
      crowdSweepRef.current.position.set(
        Math.sin(t * 0.55) * 14,
        12.5,
        -10 + Math.cos(t * 0.42) * 9
      );
      const phase = (Math.sin(t * 0.45) + 1) * 0.5;
      if (phase < 0.5) {
        crowdSweepRef.current.color.lerpColors(colorCyan, colorMagenta, phase * 2);
      } else {
        crowdSweepRef.current.color.lerpColors(colorMagenta, colorWarm, (phase - 0.5) * 2);
      }
    }
  });

  return (
    <>
      <ambientLight
        ref={ambientRef}
        intensity={0.42}
        color={liveShowActive ? "#cbd5e1" : "#e9d5ff"}
      />
      <hemisphereLight
        ref={hemiRef}
        args={[
          liveShowActive ? "#f59e0b" : "#d946ef",
          "#06050a",
          0.85,
        ]}
      />
      <directionalLight
        ref={keyDirRef}
        position={[24, 54, 30]}
        intensity={1.25}
        color="#fae8ff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={10}
        shadow-camera-far={165}
        shadow-camera-left={-54}
        shadow-camera-right={54}
        shadow-camera-top={54}
        shadow-camera-bottom={-54}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight
        ref={fillDirRef}
        position={[-28, 42, 18]}
        intensity={0.78}
        color={liveShowActive ? "#60a5fa" : "#c084fc"}
      />
      <directionalLight
        ref={rimDirRef}
        position={[0, 38, -32]}
        intensity={0.62}
        color="#f472b6"
      />
      <pointLight
        ref={bowlWashRef}
        position={[0, 26, 20]}
        intensity={145}
        distance={85}
        decay={1.2}
        color={liveShowActive ? "#f59e0b" : "#e879f9"}
      />

      {/* Consolidated Sweeping Stage-Spill Light */}
      <pointLight
        ref={crowdSweepRef}
        position={[0, 12.5, -10]}
        intensity={0}
        distance={54}
        decay={1.25}
        color="#38bdf8"
      />
    </>
  );
}

interface ArenaScene3DProps {
  eventTitle: string;
  artistName: string;
  accentColor: string;
  seats: Seat[];
  selectedSeatIds: string[];
  hoveredSeatId: string | null;
  cameraMode: CameraMode;
  cameraSpec: CameraTargetSpec;
  previewSeat: Seat | null;
  fpFov: number;
  resetLookNonce?: number;
  liveShowActive?: boolean;
  crowdDensity?: CrowdDensityPreset;
  onFpFovChange: (fov: number) => void;
  onHoverSeat: (seat: Seat | null, clientX?: number, clientY?: number) => void;
  onSelectSeat: (seat: Seat) => void;
}

export function ArenaScene3D({
  eventTitle,
  artistName,
  accentColor,
  seats,
  selectedSeatIds,
  hoveredSeatId,
  cameraMode,
  cameraSpec,
  previewSeat,
  fpFov,
  resetLookNonce = 0,
  liveShowActive = false,
  crowdDensity = "full",
  onFpFovChange,
  onHoverSeat,
  onSelectSeat,
}: ArenaScene3DProps) {
  // Background-preload compact Rocketbox assets after arena opens so Live Show starts instantly
  useEffect(() => {
    const t1 = window.setTimeout(() => {
      useGLTF.preload(ROCKETBOX_FEMALE_ANIMS_URL);
      useGLTF.preload(ROCKETBOX_MALE_ANIMS_URL);
      for (const def of CROWD_AVATAR_CATALOG) {
        useGLTF.preload(def.lowPath);
      }
    }, 500);
    const t2 = window.setTimeout(() => {
      for (const def of CROWD_AVATAR_CATALOG) {
        if (def.midPath !== def.lowPath) {
          useGLTF.preload(def.midPath);
        }
      }
    }, 1400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.25]}
      camera={{
        position: [0, 22, 36],
        fov: 48,
        near: 0.1,
        far: 320,
      }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
      }}
      className="h-full w-full"
    >
      <color attach="background" args={[liveShowActive ? "#030208" : "#0a0514"]} />
      <fogExp2
        attach="fog"
        args={[liveShowActive ? "#080612" : "#120820", liveShowActive ? 0.0064 : 0.0056]}
      />

      {/* Realistic Studio/Arena Reflection Rig */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={liveShowActive ? 0.55 : 1.15}
          color={liveShowActive ? "#fde68a" : "#f5d0fe"}
          scale={[42, 14, 1]}
          position={[0, 29, -18]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={liveShowActive ? 0.85 : 1.1}
          color={liveShowActive ? "#38bdf8" : "#d946ef"}
          scale={18}
          position={[0, 18, -10]}
          rotation={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={liveShowActive ? 0.45 : 0.85}
          color="#a855f7"
          scale={[30, 8, 1]}
          position={[-34, 18, 8]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={liveShowActive ? 0.45 : 0.85}
          color="#f472b6"
          scale={[30, 8, 1]}
          position={[34, 18, 8]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      <ConcertLightingRig liveShowActive={liveShowActive} />

      <Suspense fallback={null}>
        <ArenaArchitecture
          accentColor={accentColor}
          cameraMode={cameraMode}
          liveShowActive={liveShowActive}
        />

        <ConcertStage
          eventTitle={eventTitle}
          artistName={artistName}
          accentColor={accentColor}
          cameraMode={cameraMode}
          liveShowActive={liveShowActive}
        />

        {liveShowActive && (
          <Suspense fallback={null}>
            <LiveConcertCrowd
              active={liveShowActive}
              seats={seats}
              selectedSeatIds={selectedSeatIds}
              previewSeatId={previewSeat?.id ?? null}
              cameraMode={cameraMode}
              densityPreset={crowdDensity}
            />
          </Suspense>
        )}

        <SeatsInstancedMesh
          seats={seats}
          selectedSeatIds={selectedSeatIds}
          hoveredSeatId={hoveredSeatId}
          cameraMode={cameraMode}
          previewSeatId={previewSeat?.id ?? null}
          onHoverSeat={onHoverSeat}
          onSelectSeat={onSelectSeat}
        />

        <CameraRig
          mode={cameraMode}
          cameraSpec={cameraSpec}
          previewSeat={previewSeat}
          fpFov={fpFov}
          resetLookNonce={resetLookNonce}
          onFpFovChange={onFpFovChange}
        />

        <PostProcessing />
      </Suspense>
    </Canvas>
  );
}
