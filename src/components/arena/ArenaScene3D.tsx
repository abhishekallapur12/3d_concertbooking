"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode, Seat } from "@/types";
import { ArenaArchitecture } from "./ArenaArchitecture";
import { ConcertStage } from "./ConcertStage";
import { SeatsInstancedMesh } from "./SeatsInstancedMesh";
import { CameraRig, type CameraTargetSpec } from "./CameraRig";
import { PostProcessing } from "./PostProcessing";

useGLTF.preload("/models/arena-seat.glb");
useGLTF.preload("/models/floor-pod.glb");
useGLTF.preload("/models/speaker-array.glb");
useGLTF.preload("/models/truss-bay.glb");
useGLTF.preload("/models/stage-rig.glb");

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
  onFpFovChange,
  onHoverSeat,
  onSelectSeat,
}: ArenaScene3DProps) {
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
      <color attach="background" args={["#0a0514"]} />
      <fogExp2 attach="fog" args={["#120820", 0.0056]} />

      {/* Realistic Studio/Arena Reflection Rig */}
      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#f5d0fe"
          scale={[42, 14, 1]}
          position={[0, 29, -18]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#d946ef"
          scale={18}
          position={[0, 18, -10]}
          rotation={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.85}
          color="#a855f7"
          scale={[30, 8, 1]}
          position={[-34, 18, 8]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.85}
          color="#f472b6"
          scale={[30, 8, 1]}
          position={[34, 18, 8]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      {/* Atmospheric Stadium Lighting: Magenta/Rose Roof & Bowl Glow + Crisp Seat Highlights */}
      <ambientLight intensity={0.42} color="#e9d5ff" />
      <hemisphereLight args={["#d946ef", "#110d1c", 0.85]} />
      <directionalLight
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
      <directionalLight position={[-28, 42, 18]} intensity={0.78} color="#c084fc" />
      <directionalLight position={[0, 38, -32]} intensity={0.62} color="#f472b6" />
      {/* Consolidated Bowl Wash Light */}
      <pointLight position={[0, 26, 20]} intensity={145} distance={85} decay={1.2} color="#e879f9" />

      <Suspense fallback={null}>
        <ArenaArchitecture accentColor={accentColor} cameraMode={cameraMode} />

        <ConcertStage
          eventTitle={eventTitle}
          artistName={artistName}
          accentColor={accentColor}
          cameraMode={cameraMode}
        />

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
