"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { CameraMode, Seat } from "@/types";
import { computeSeatViewMetrics } from "@/lib/venueGenerator";

export interface CameraTargetSpec {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

interface CameraRigProps {
  mode: CameraMode;
  cameraSpec: CameraTargetSpec;
  previewSeat: Seat | null;
  fpFov: number;
  resetLookNonce?: number;
  onFpFovChange?: (fov: number) => void;
}

const DEFAULT_ORBIT_FOV = 48;
const MIN_ZOOM_DIST = 11;
const MAX_ZOOM_DIST = 64;

function shortestAngleLerp(current: number, target: number, alpha: number) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * alpha;
}

export function CameraRig({
  mode,
  cameraSpec,
  previewSeat,
  fpFov,
  resetLookNonce = 0,
  onFpFovChange,
}: CameraRigProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const initializedTargetRef = useRef(false);

  const isAnimatingPresetRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(...cameraSpec.position));
  const desiredTargetRef = useRef(new THREE.Vector3(...cameraSpec.target));

  // Smooth damped wheel-zoom velocity state for Orbit mode
  const zoomVelocityRef = useRef(0);
  const offsetVecRef = useRef(new THREE.Vector3());

  // First-person look-around state
  const fpTargetPosRef = useRef(new THREE.Vector3());
  const fpBaseYawRef = useRef(0);
  const fpBasePitchRef = useRef(0);
  const fpYawOffsetRef = useRef(0);
  const fpPitchOffsetRef = useRef(0);
  const fpCurrentYawRef = useRef(0);
  const fpCurrentPitchRef = useRef(0);
  const wasFpModeRef = useRef(false);
  const isDraggingFpRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const fpLookQuatRef = useRef(new THREE.Quaternion());
  const fpEulerRef = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
  const keysHeldRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!initializedTargetRef.current && controlsRef.current) {
      controlsRef.current.target.set(...cameraSpec.target);
      controlsRef.current.update();
      initializedTargetRef.current = true;
    }
  }, [cameraSpec.target]);

  useEffect(() => {
    if (mode === "first-person") return;
    desiredPosRef.current.set(...cameraSpec.position);
    desiredTargetRef.current.set(...cameraSpec.target);
    zoomVelocityRef.current = 0;
    isAnimatingPresetRef.current = true;
  }, [cameraSpec, mode]);

  useEffect(() => {
    if (mode === "first-person" && resetLookNonce > 0) {
      fpYawOffsetRef.current = 0;
      fpPitchOffsetRef.current = 0;
    }
  }, [mode, resetLookNonce]);

  useEffect(() => {
    if (mode !== "first-person" || !previewSeat) {
      wasFpModeRef.current = false;
      return;
    }

    const metrics = computeSeatViewMetrics(previewSeat);
    const eye = new THREE.Vector3(...metrics.eyePosition);
    const stageTarget = new THREE.Vector3(...metrics.lookAtTarget);

    const dir = new THREE.Vector3().subVectors(stageTarget, eye).normalize();
    eye.addScaledVector(dir, 0.16);
    fpTargetPosRef.current.copy(eye);

    const baseYaw = Math.atan2(-dir.x, -dir.z);
    const basePitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));

    if (!wasFpModeRef.current) {
      const startEuler = new THREE.Euler().setFromQuaternion(
        camera.quaternion,
        "YXZ"
      );
      fpCurrentYawRef.current = startEuler.y;
      fpCurrentPitchRef.current = startEuler.x;
      wasFpModeRef.current = true;
    }

    fpBaseYawRef.current = baseYaw;
    fpBasePitchRef.current = basePitch;
    fpYawOffsetRef.current = 0;
    fpPitchOffsetRef.current = 0;
  }, [mode, previewSeat, camera]);

  // Smooth custom wheel zoom listener in Orbit mode (replaces jerky OrbitControls wheel steps)
  useEffect(() => {
    if (mode === "first-person") return;
    const dom = gl.domElement;

    const onOrbitWheel = (e: WheelEvent) => {
      e.preventDefault();
      isAnimatingPresetRef.current = false;
      // Normalize trackpad vs mouse wheel delta smoothly
      const clampedDelta = THREE.MathUtils.clamp(e.deltaY, -120, 120);
      zoomVelocityRef.current = THREE.MathUtils.clamp(
        zoomVelocityRef.current + clampedDelta * 0.0045,
        -1.2,
        1.2
      );
    };

    dom.addEventListener("wheel", onOrbitWheel, { passive: false });
    return () => {
      dom.removeEventListener("wheel", onOrbitWheel);
    };
  }, [mode, gl]);

  // First-person pointer drag, wheel FOV zoom, and arrow keys
  useEffect(() => {
    if (mode !== "first-person") return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDraggingFpRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      dom.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingFpRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      fpYawOffsetRef.current = THREE.MathUtils.clamp(
        fpYawOffsetRef.current - dx * 0.0036,
        -Math.PI * 0.72,
        Math.PI * 0.72
      );
      fpPitchOffsetRef.current = THREE.MathUtils.clamp(
        fpPitchOffsetRef.current - dy * 0.003,
        -0.55,
        0.72
      );
    };

    const onPointerUp = () => {
      isDraggingFpRef.current = false;
      dom.style.cursor = "grab";
    };

    const onWheel = (e: WheelEvent) => {
      if (!onFpFovChange) return;
      e.preventDefault();
      const next = THREE.MathUtils.clamp(fpFov + e.deltaY * 0.018, 36, 76);
      onFpFovChange(Math.round(next));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        keysHeldRef.current.add(e.key);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.key);
    };

    dom.style.cursor = "grab";
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      dom.style.cursor = "auto";
      keysHeldRef.current.clear();
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [mode, gl, fpFov, onFpFovChange]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const moveAlpha = 1 - Math.exp(-6.2 * dt);
    const lookAlpha = 1 - Math.exp(-10.0 * dt);
    const perspCam = camera as THREE.PerspectiveCamera;

    if (mode === "first-person" && previewSeat) {
      const keys = keysHeldRef.current;
      if (keys.has("ArrowLeft")) fpYawOffsetRef.current += 1.2 * dt;
      if (keys.has("ArrowRight")) fpYawOffsetRef.current -= 1.2 * dt;
      if (keys.has("ArrowUp")) fpPitchOffsetRef.current += 0.9 * dt;
      if (keys.has("ArrowDown")) fpPitchOffsetRef.current -= 0.9 * dt;
      fpYawOffsetRef.current = THREE.MathUtils.clamp(
        fpYawOffsetRef.current,
        -Math.PI * 0.72,
        Math.PI * 0.72
      );
      fpPitchOffsetRef.current = THREE.MathUtils.clamp(
        fpPitchOffsetRef.current,
        -0.55,
        0.72
      );

      camera.position.lerp(fpTargetPosRef.current, moveAlpha);

      const targetYaw = fpBaseYawRef.current + fpYawOffsetRef.current;
      const targetPitch = fpBasePitchRef.current + fpPitchOffsetRef.current;

      fpCurrentYawRef.current = shortestAngleLerp(
        fpCurrentYawRef.current,
        targetYaw,
        lookAlpha
      );
      fpCurrentPitchRef.current = THREE.MathUtils.lerp(
        fpCurrentPitchRef.current,
        targetPitch,
        lookAlpha
      );

      fpEulerRef.current.set(
        fpCurrentPitchRef.current,
        fpCurrentYawRef.current,
        0,
        "YXZ"
      );
      fpLookQuatRef.current.setFromEuler(fpEulerRef.current);
      camera.quaternion.copy(fpLookQuatRef.current);

      if (Math.abs(perspCam.fov - fpFov) > 0.08) {
        perspCam.fov = THREE.MathUtils.lerp(perspCam.fov, fpFov, moveAlpha);
        perspCam.updateProjectionMatrix();
      }
      return;
    }

    if (Math.abs(perspCam.fov - DEFAULT_ORBIT_FOV) > 0.08) {
      perspCam.fov = THREE.MathUtils.lerp(
        perspCam.fov,
        DEFAULT_ORBIT_FOV,
        moveAlpha
      );
      perspCam.updateProjectionMatrix();
    }

    const controls = controlsRef.current;
    if (!controls) return;

    if (isAnimatingPresetRef.current) {
      camera.position.lerp(desiredPosRef.current, moveAlpha);
      controls.target.lerp(desiredTargetRef.current, moveAlpha);

      if (
        camera.position.distanceTo(desiredPosRef.current) < 0.25 &&
        controls.target.distanceTo(desiredTargetRef.current) < 0.2
      ) {
        isAnimatingPresetRef.current = false;
      }
    }

    // Silky-smooth exponentially damped wheel zoom
    if (Math.abs(zoomVelocityRef.current) > 0.0005) {
      const offset = offsetVecRef.current.subVectors(
        camera.position,
        controls.target
      );
      const curDist = offset.length();
      const stepFactor = Math.exp(zoomVelocityRef.current * dt * 8.5);
      const nextDist = THREE.MathUtils.clamp(
        curDist * stepFactor,
        MIN_ZOOM_DIST,
        MAX_ZOOM_DIST
      );
      offset.setLength(nextDist);
      camera.position.copy(controls.target).add(offset);
      zoomVelocityRef.current *= Math.exp(-9.5 * dt);
    } else {
      zoomVelocityRef.current = 0;
    }

    // Gentle boundary clamping without fighting OrbitControls damping
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -18, 18);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 1, 12);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -28, 16);

    const dx = camera.position.x;
    const dz = camera.position.z - -5;
    const horizR = Math.hypot(dx, dz);
    if (horizR > 52) {
      const s = 52 / horizR;
      camera.position.x = dx * s;
      camera.position.z = -5 + dz * s;
    }
    if (camera.position.y < 2.5) camera.position.y = 2.5;
    if (camera.position.y > 65) camera.position.y = 65;

    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={mode !== "first-person"}
      enableZoom={false}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.72}
      panSpeed={0.7}
      screenSpacePanning={false}
      minDistance={MIN_ZOOM_DIST}
      maxDistance={MAX_ZOOM_DIST}
      maxPolarAngle={Math.PI * 0.43}
      minPolarAngle={0.06}
      onStart={() => {
        isAnimatingPresetRef.current = false;
      }}
    />
  );
}
