"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  createPooledCharacterRig,
  assignPersonToPooledRig,
  updateAnimatedCharacterRig,
} from "./crowd/CharacterAnimator";
import {
  ROCKETBOX_FEMALE_ANIMS_URL,
  ROCKETBOX_MALE_ANIMS_URL,
} from "./crowd/crowdCatalog";

interface StagePerformersProps {
  active: boolean;
}

type BandRole = "vocalist" | "guitarist" | "pianist" | "drummer";

/**
 * Realistic rigged ReadyPlayerMe human musician animated directly on skeleton bones.
 */
function BandMusician({
  role,
  position,
  rotationY = 0,
  withGuitar = false,
  shirtColor,
}: {
  role: BandRole;
  position: [number, number, number];
  rotationY?: number;
  withGuitar?: boolean;
  shirtColor: string;
}) {
  const gltf = useGLTF("/models/rpm-human.glb");

  const { model, bones, baseQuats } = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        if (mesh.name === "Wolf3D_Outfit_Top" && mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.color.set(shirtColor);
          mesh.material = mat;
        }
      }
    });

    const getBone = (name: string) => cloned.getObjectByName(name) ?? null;
    const boneMap = {
      hips: getBone("Hips"),
      spine: getBone("Spine1"),
      head: getBone("Head"),
      leftArm: getBone("LeftArm"),
      rightArm: getBone("RightArm"),
      leftForeArm: getBone("LeftForeArm"),
      rightForeArm: getBone("RightForeArm"),
    };

    const quats: Record<string, THREE.Quaternion> = {};
    for (const [k, b] of Object.entries(boneMap)) {
      if (b) quats[k] = b.quaternion.clone();
    }

    return { model: cloned, bones: boneMap, baseQuats: quats };
  }, [gltf.scene, shirtColor]);

  const deltaQuatRef = useRef(new THREE.Quaternion());
  const deltaEulerRef = useRef(new THREE.Euler());

  const applyBoneDelta = (
    key: keyof typeof bones,
    rx: number,
    ry: number,
    rz: number
  ) => {
    const bone = bones[key];
    const base = baseQuats[key];
    if (!bone || !base) return;
    deltaEulerRef.current.set(rx, ry, rz);
    deltaQuatRef.current.setFromEuler(deltaEulerRef.current);
    bone.quaternion.copy(base).multiply(deltaQuatRef.current);
  };

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const beat = t * ((124 / 60) * Math.PI * 2);

    // Natural groove in spine & head
    applyBoneDelta("spine", Math.sin(beat * 0.5) * 0.06, Math.sin(beat * 0.25) * 0.07, 0);
    applyBoneDelta("head", Math.sin(beat) * 0.09, Math.sin(beat * 0.25) * 0.1, 0);

    if (role === "vocalist") {
      // Right hand holds near mic / gestures; left arm hypes up crowd
      applyBoneDelta("rightArm", -0.55 + Math.sin(beat * 0.5) * 0.08, 0, -0.15);
      applyBoneDelta("rightForeArm", -1.1, 0, 0);
      applyBoneDelta(
        "leftArm",
        -0.4 + Math.sin(beat * 0.5 + 1.2) * 0.28,
        0,
        0.2 + Math.sin(beat * 0.5) * 0.12
      );
      applyBoneDelta("leftForeArm", -0.85, 0, 0);
    } else if (role === "guitarist") {
      // Left hand frets neck; right forearm strums actively on beat
      applyBoneDelta("leftArm", -0.42, 0.25, 0.22);
      applyBoneDelta("leftForeArm", -0.95, 0, 0);
      applyBoneDelta("rightArm", -0.35, -0.15, -0.18);
      applyBoneDelta("rightForeArm", -0.9 + Math.sin(beat * 2) * 0.28, 0, 0);
    } else if (role === "pianist") {
      // Both arms forward over grand piano keys, alternating playing motion
      applyBoneDelta("leftArm", -0.58, 0, 0.08);
      applyBoneDelta("leftForeArm", -0.78 + Math.sin(beat * 2) * 0.16, 0, 0);
      applyBoneDelta("rightArm", -0.58, 0, -0.08);
      applyBoneDelta("rightForeArm", -0.78 - Math.sin(beat * 2) * 0.16, 0, 0);
    } else if (role === "drummer") {
      // Alternating rapid drumstick hits on snare & cymbals
      applyBoneDelta("leftArm", -0.52, 0, 0.12);
      applyBoneDelta("leftForeArm", -0.65 + Math.sin(beat * 2) * 0.35, 0, 0);
      applyBoneDelta("rightArm", -0.52, 0, -0.12);
      applyBoneDelta("rightForeArm", -0.65 + Math.cos(beat * 2) * 0.35, 0, 0);
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <primitive object={model} />
      {withGuitar && (
        <group position={[0.04, 1.05, 0.22]} rotation={[0.12, 0.1, 0.48]}>
          <mesh>
            <boxGeometry args={[0.34, 0.45, 0.055]} />
            <meshStandardMaterial color="#9a3412" roughness={0.22} metalness={0.28} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.05, 0.65, 0.025]} />
            <meshStandardMaterial color="#181b23" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Synchronized Mixamo SambaDance performer (Lead Star + B-Stage backup dancers).
 */
function MixamoStageDancer({
  position,
  rotationY = 0,
  scale = 1.04,
  timeOffset = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  timeOffset?: number;
}) {
  const gltf = useGLTF("/models/michelle.glb");

  const { model, mixer } = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
      }
    });
    const m = new THREE.AnimationMixer(cloned);
    const danceClip =
      gltf.animations.find((a) => a.name.toLowerCase().includes("samba")) ??
      gltf.animations[0];
    if (danceClip) {
      const action = m.clipAction(danceClip);
      action.play();
      if (timeOffset > 0) m.setTime(timeOffset);
    }
    return { model: cloned, mixer: m };
  }, [gltf.scene, gltf.animations, timeOffset]);

  useEffect(() => {
    return () => {
      mixer.stopAllAction();
    };
  }, [mixer]);

  useFrame((_, delta) => {
    mixer.update(Math.min(delta, 0.05));
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <primitive object={model} />
    </group>
  );
}

/**
 * Synchronized Rocketbox Concert Stage/Catwalk Backup Dancer.
 */
function StageBackupDancer({
  modelUrl,
  gender,
  position,
  rotationY = 0,
  phase = 0,
}: {
  modelUrl: string;
  gender: "female" | "male";
  position: [number, number, number];
  rotationY?: number;
  phase?: number;
}) {
  const charGltf = useGLTF(modelUrl);
  const animGltf = useGLTF(
    gender === "female" ? ROCKETBOX_FEMALE_ANIMS_URL : ROCKETBOX_MALE_ANIMS_URL
  );
  const groupRef = useRef<THREE.Group>(null);

  const rig = useMemo(() => {
    const cloned = cloneSkeleton(charGltf.scene) as THREE.Group;
    const r = createPooledCharacterRig({
      avatarId: modelUrl,
      tier: "lod1",
      clonedScene: cloned,
      clips: animGltf.animations,
    });
    assignPersonToPooledRig(r, "dancing", false, phase, 1.15);
    return r;
  }, [charGltf.scene, animGltf.animations, modelUrl, phase]);

  useEffect(() => {
    return () => {
      rig.mixer.stopAllAction();
    };
  }, [rig]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    updateAnimatedCharacterRig(rig, dt, t, true);
    if (groupRef.current) {
      const bounce = Math.abs(Math.sin(t * ((104 / 60) * Math.PI) + phase)) * 0.065;
      const sway = Math.sin(t * ((104 / 60) * Math.PI * 0.5) + phase) * 0.16;
      groupRef.current.position.set(position[0], position[1] + bounce, position[2]);
      groupRef.current.rotation.y = rotationY + sway;
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]} scale={[1.04, 1.04, 1.04]}>
      <primitive object={rig.root} />
    </group>
  );
}

export function StagePerformers({ active }: StagePerformersProps) {
  if (!active) return null;

  return (
    <group>
      {/* Lead Star dancing live on the illuminated Circular B-Stage */}
      <MixamoStageDancer position={[0, 1.86, 19.2]} scale={1.08} />

      {/* Synchronized B-Stage Backup Dancers flanking Lead Star */}
      <MixamoStageDancer position={[-2.15, 1.86, 18.2]} rotationY={0.18} scale={0.98} timeOffset={0.22} />
      <MixamoStageDancer position={[2.15, 1.86, 18.2]} rotationY={-0.18} scale={0.98} timeOffset={0.44} />

      {/* Catwalk Runway Dancers */}
      <StageBackupDancer
        modelUrl="/models/crowd/mid/Female_Party_01.mid.glb"
        gender="female"
        position={[-1.25, 1.86, 12.6]}
        rotationY={0.12}
        phase={0.5}
      />
      <StageBackupDancer
        modelUrl="/models/crowd/mid/Male_Adult_04.mid.glb"
        gender="male"
        position={[1.25, 1.86, 12.6]}
        rotationY={-0.12}
        phase={1.8}
      />

      {/* Main Stage Front Apron Hype Dancers */}
      <StageBackupDancer
        modelUrl="/models/crowd/mid/Female_Adult_01.mid.glb"
        gender="female"
        position={[-6.2, 2.02, 4.4]}
        rotationY={0.15}
        phase={1.1}
      />
      <StageBackupDancer
        modelUrl="/models/crowd/mid/Male_Adult_06.mid.glb"
        gender="male"
        position={[6.2, 2.02, 4.4]}
        rotationY={-0.15}
        phase={2.4}
      />

      {/* Main Stage Lead Vocalist at Center Boom Mic */}
      <BandMusician
        role="vocalist"
        position={[0, 2.02, 3.25]}
        rotationY={0}
        shirtColor="#1e1b4b"
      />

      {/* Lead Guitarist (Stage Right) */}
      <BandMusician
        role="guitarist"
        position={[4.6, 2.02, 2.1]}
        rotationY={-0.25}
        withGuitar
        shirtColor="#3f1d2b"
      />

      {/* Concert Grand Pianist (Stage Left behind Grand Piano keys) */}
      <BandMusician
        role="pianist"
        position={[-7.38, 2.02, 0.08]}
        rotationY={0.42}
        shirtColor="#18181b"
      />

      {/* Drummer on Riser (top surface y = 2.70m) behind the 7-Piece Drum Kit */}
      <BandMusician
        role="drummer"
        position={[0, 2.70, -2.08]}
        rotationY={0}
        shirtColor="#27272a"
      />
    </group>
  );
}
