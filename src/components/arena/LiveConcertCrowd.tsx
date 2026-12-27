"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { CameraMode, Seat } from "@/types";
import { STAGE_CENTER } from "@/lib/venueGenerator";

interface LiveConcertCrowdProps {
  active: boolean;
  seats: Seat[];
  selectedSeatIds: string[];
  previewSeatId: string | null;
  cameraMode: CameraMode;
}

const WARDROBE_PALETTE = [
  "#14161b",
  "#1f242d",
  "#2a303c",
  "#1e293b",
  "#332629",
  "#262f2a",
  "#3a3530",
  "#475569",
  "#52525b",
  "#6b7280",
];

const HAIR_HEAD_PALETTE = [
  "#1a1614",
  "#27201c",
  "#382a22",
  "#4b392e",
  "#20242c",
  "#5e4a3b",
  "#2d2825",
];

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function extractGeo(
  scene: THREE.Object3D,
  name: string,
  fallback: THREE.BufferGeometry
): THREE.BufferGeometry {
  let found: THREE.BufferGeometry | null = null;
  scene.traverse((o) => {
    if (!found && (o as THREE.Mesh).isMesh && o.name === name) {
      found = (o as THREE.Mesh).geometry;
    }
  });
  return found ?? fallback;
}

function useCrowdMaterial(roughness = 0.84) {
  const timeUniform = useMemo(() => ({ value: 0 }), []);

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      roughness,
      metalness: 0.04,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
          #include <begin_vertex>
          float instSeed = instanceMatrix[3][0] * 0.73 + instanceMatrix[3][2] * 1.19;
          float heightWeight = clamp((position.y - 0.38) * 0.85, 0.0, 1.0);
          float bounce = abs(sin(uTime * 6.38 + instSeed)) * 0.042 * heightWeight;
          float sway = sin(uTime * 3.19 + instSeed * 1.4) * 0.025 * heightWeight;
          transformed.y += bounce;
          transformed.x += sway;
          `
        );
    };
    return mat;
  }, [timeUniform, roughness]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    timeUniform.value = clock.getElapsedTime();
  });

  return material;
}

export function LiveConcertCrowd({
  active,
  seats,
  selectedSeatIds,
  previewSeatId,
  cameraMode,
}: LiveConcertCrowdProps) {
  const seatedBodyRef = useRef<THREE.InstancedMesh>(null);
  const seatedHeadRef = useRef<THREE.InstancedMesh>(null);
  const standingBodyRef = useRef<THREE.InstancedMesh>(null);
  const standingHeadRef = useRef<THREE.InstancedMesh>(null);
  const phoneMeshRef = useRef<THREE.InstancedMesh>(null);

  const seatedGltf = useGLTF("/models/crowd-seated.glb");
  const standingGltf = useGLTF("/models/crowd-standing.glb");

  const { seatedBodyGeo, seatedHeadGeo, standingBodyGeo, standingHeadGeo } =
    useMemo(() => {
      const fb = new THREE.BoxGeometry(0.35, 0.6, 0.3);
      return {
        seatedBodyGeo: extractGeo(seatedGltf.scene, "CrowdBody", fb),
        seatedHeadGeo: extractGeo(seatedGltf.scene, "CrowdHead", fb),
        standingBodyGeo: extractGeo(standingGltf.scene, "CrowdBody", fb),
        standingHeadGeo: extractGeo(standingGltf.scene, "CrowdHead", fb),
      };
    }, [seatedGltf.scene, standingGltf.scene]);

  const phoneGeo = useMemo(() => new THREE.BoxGeometry(0.055, 0.09, 0.015), []);
  useEffect(() => () => phoneGeo.dispose(), [phoneGeo]);

  const bodyMat = useCrowdMaterial(0.86);
  const headMat = useCrowdMaterial(0.76);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const previewSeat = useMemo(
    () => (previewSeatId ? seats.find((s) => s.id === previewSeatId) ?? null : null),
    [previewSeatId, seats]
  );

  // Keep user's selected seats & immediate First-Person camera radius clear
  const seatedCrowdList = useMemo(() => {
    if (!active) return [];
    const isFp = cameraMode === "first-person" && previewSeat !== null;
    return seats.filter((s, idx) => {
      if (selectedSet.has(s.id) || s.id === previewSeatId) return false;
      if (isFp && previewSeat) {
        const dist = Math.hypot(
          s.position[0] - previewSeat.position[0],
          s.position[2] - previewSeat.position[2]
        );
        if (dist < 1.9) return false;
      }
      return seeded(idx + 5) < 0.9;
    });
  }, [active, seats, selectedSet, previewSeatId, cameraMode, previewSeat]);

  const standingCrowdList = useMemo(() => {
    if (!active) return [];
    const list: {
      pos: [number, number, number];
      rotY: number;
      bodyColor: string;
      headColor: string;
    }[] = [];
    for (let i = 0; i < 240; i++) {
      const rx = (seeded(i * 3 + 1) - 0.5) * 23.0;
      const rz = -20.0 + seeded(i * 3 + 2) * 21.5;
      if (rz <= -11.5 && Math.abs(rx) <= 2.6) continue;
      if (Math.hypot(rx, rz - -7.8) <= 5.1) continue;
      const rotY = Math.atan2(STAGE_CENTER[0] - rx, STAGE_CENTER[2] - rz);
      list.push({
        pos: [rx, 0, rz],
        rotY,
        bodyColor: WARDROBE_PALETTE[i % WARDROBE_PALETTE.length],
        headColor: HAIR_HEAD_PALETTE[i % HAIR_HEAD_PALETTE.length],
      });
    }
    return list;
  }, [active]);

  const phoneLightList = useMemo(() => {
    if (!active) return [];
    const list: { pos: [number, number, number]; color: string }[] = [];
    seatedCrowdList.forEach((s, idx) => {
      if (seeded(idx * 17 + 9) < 0.1) {
        list.push({
          pos: [s.position[0] + 0.14, s.position[1] + 1.24, s.position[2]],
          color: idx % 2 === 0 ? "#fef3c7" : "#e0f2fe",
        });
      }
    });
    standingCrowdList.forEach((p, idx) => {
      if (seeded(idx * 23 + 3) < 0.16) {
        list.push({
          pos: [p.pos[0], 1.78, p.pos[2]],
          color: idx % 2 === 0 ? "#fef3c7" : "#e0f2fe",
        });
      }
    });
    return list;
  }, [active, seatedCrowdList, standingCrowdList]);

  useEffect(() => {
    if (!active) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (seatedBodyRef.current && seatedHeadRef.current) {
      const hadB = Boolean(seatedBodyRef.current.instanceColor);
      const hadH = Boolean(seatedHeadRef.current.instanceColor);
      seatedCrowdList.forEach((seat, idx) => {
        const heightVar = 0.94 + seeded(idx * 7) * 0.11;
        dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
        dummy.rotation.set(0, seat.rotationY, 0);
        dummy.scale.set(1, heightVar, 1);
        dummy.updateMatrix();
        seatedBodyRef.current!.setMatrixAt(idx, dummy.matrix);
        seatedHeadRef.current!.setMatrixAt(idx, dummy.matrix);

        color.set(
          WARDROBE_PALETTE[Math.floor(seeded(idx * 13) * WARDROBE_PALETTE.length)]
        );
        seatedBodyRef.current!.setColorAt(idx, color);

        color.set(
          HAIR_HEAD_PALETTE[
          Math.floor(seeded(idx * 19) * HAIR_HEAD_PALETTE.length)
          ]
        );
        seatedHeadRef.current!.setColorAt(idx, color);
      });
      seatedBodyRef.current.instanceMatrix.needsUpdate = true;
      seatedHeadRef.current.instanceMatrix.needsUpdate = true;
      if (seatedBodyRef.current.instanceColor) {
        seatedBodyRef.current.instanceColor.needsUpdate = true;
        if (!hadB) bodyMat.needsUpdate = true;
      }
      if (seatedHeadRef.current.instanceColor) {
        seatedHeadRef.current.instanceColor.needsUpdate = true;
        if (!hadH) headMat.needsUpdate = true;
      }
    }

    if (standingBodyRef.current && standingHeadRef.current) {
      const hadB = Boolean(standingBodyRef.current.instanceColor);
      const hadH = Boolean(standingHeadRef.current.instanceColor);
      standingCrowdList.forEach((fan, idx) => {
        const heightVar = 0.94 + seeded(idx * 11) * 0.11;
        dummy.position.set(fan.pos[0], fan.pos[1], fan.pos[2]);
        dummy.rotation.set(0, fan.rotY, 0);
        dummy.scale.set(1, heightVar, 1);
        dummy.updateMatrix();
        standingBodyRef.current!.setMatrixAt(idx, dummy.matrix);
        standingHeadRef.current!.setMatrixAt(idx, dummy.matrix);

        color.set(fan.bodyColor);
        standingBodyRef.current!.setColorAt(idx, color);
        color.set(fan.headColor);
        standingHeadRef.current!.setColorAt(idx, color);
      });
      standingBodyRef.current.instanceMatrix.needsUpdate = true;
      standingHeadRef.current.instanceMatrix.needsUpdate = true;
      if (standingBodyRef.current.instanceColor) {
        standingBodyRef.current.instanceColor.needsUpdate = true;
        if (!hadB) bodyMat.needsUpdate = true;
      }
      if (standingHeadRef.current.instanceColor) {
        standingHeadRef.current.instanceColor.needsUpdate = true;
        if (!hadH) headMat.needsUpdate = true;
      }
    }

    if (phoneMeshRef.current) {
      const hadP = Boolean(phoneMeshRef.current.instanceColor);
      phoneLightList.forEach((ph, idx) => {
        dummy.position.set(ph.pos[0], ph.pos[1], ph.pos[2]);
        dummy.rotation.set(0, seeded(idx) * Math.PI, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        phoneMeshRef.current!.setMatrixAt(idx, dummy.matrix);

        color.set(ph.color);
        phoneMeshRef.current!.setColorAt(idx, color);
      });
      phoneMeshRef.current.instanceMatrix.needsUpdate = true;
      if (phoneMeshRef.current.instanceColor) {
        phoneMeshRef.current.instanceColor.needsUpdate = true;
        if (!hadP && !Array.isArray(phoneMeshRef.current.material)) {
          phoneMeshRef.current.material.needsUpdate = true;
        }
      }
    }
  }, [active, seatedCrowdList, standingCrowdList, phoneLightList, bodyMat, headMat]);

  if (!active) return null;

  return (
    <group>
      {seatedCrowdList.length > 0 && (
        <>
          <instancedMesh
            ref={seatedBodyRef}
            args={[seatedBodyGeo, bodyMat, seatedCrowdList.length]}
            raycast={() => null}
          />
          <instancedMesh
            ref={seatedHeadRef}
            args={[seatedHeadGeo, headMat, seatedCrowdList.length]}
            raycast={() => null}
          />
        </>
      )}

      {standingCrowdList.length > 0 && (
        <>
          <instancedMesh
            ref={standingBodyRef}
            args={[standingBodyGeo, bodyMat, standingCrowdList.length]}
            raycast={() => null}
          />
          <instancedMesh
            ref={standingHeadRef}
            args={[standingHeadGeo, headMat, standingCrowdList.length]}
            raycast={() => null}
          />
        </>
      )}

      {phoneLightList.length > 0 && (
        <instancedMesh
          ref={phoneMeshRef}
          args={[phoneGeo, undefined, phoneLightList.length]}
          raycast={() => null}
        >
          <meshBasicMaterial />
        </instancedMesh>
      )}
    </group>
  );
}
