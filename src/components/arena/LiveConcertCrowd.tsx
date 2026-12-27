"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CameraMode, Seat } from "@/types";
import {
  CROWD_AVATAR_CATALOG,
  LOD3_ARCHETYPE_IDS,
  ROCKETBOX_FEMALE_ANIMS_URL,
  ROCKETBOX_MALE_ANIMS_URL,
  type CrowdDensityPreset,
} from "./crowd/crowdCatalog";
import {
  buildCrowdDistribution,
  type CrowdPersonSpec,
} from "./crowd/crowdDistribution";
import {
  assignPersonToPooledRig,
  createPooledCharacterRig,
  updateAnimatedCharacterRig,
  type AnimatedCharacterRig,
} from "./crowd/CharacterAnimator";
import {
  bakeRocketboxLod3TemplateCached,
  getCachedLod3Template,
  partitionCrowdByCamera,
  type Lod3PoseKind,
} from "./crowd/CrowdLOD";

interface LiveConcertCrowdProps {
  active: boolean;
  seats: Seat[];
  selectedSeatIds: string[];
  previewSeatId: string | null;
  cameraMode: CameraMode;
  densityPreset?: CrowdDensityPreset;
}

const POSES: Lod3PoseKind[] = ["seated", "standing", "cheering"];

interface ActivePoolAssignment {
  rig: AnimatedCharacterRig;
  person: CrowdPersonSpec;
  tier: "lod1" | "lod2";
}

/**
 * Photorealistic, zero-stutter 3-Level LOD Human Crowd Renderer:
 * - Pre-pooled LOD 1 & LOD 2 rigged Rocketbox skeletons (no remount clones mid-orbit)
 * - Module-cached incrementally-baked LOD 3 textured Rocketbox InstancedMeshes
 * - Static seated LOD 3 matrices written once (zero per-frame matrix churn for 1,400+ seats)
 */
export function LiveConcertCrowd({
  active,
  seats,
  selectedSeatIds,
  previewSeatId,
  cameraMode,
  densityPreset = "full",
}: LiveConcertCrowdProps) {
  const { camera } = useThree();

  // Shared animation packs + compact 6-character low cast + 4 hero mid casts
  const femaleAnims = useGLTF(ROCKETBOX_FEMALE_ANIMS_URL);
  const maleAnims = useGLTF(ROCKETBOX_MALE_ANIMS_URL);

  const low0 = useGLTF(CROWD_AVATAR_CATALOG[0].lowPath);
  const low1 = useGLTF(CROWD_AVATAR_CATALOG[1].lowPath);
  const low2 = useGLTF(CROWD_AVATAR_CATALOG[2].lowPath);
  const low3 = useGLTF(CROWD_AVATAR_CATALOG[3].lowPath);
  const low4 = useGLTF(CROWD_AVATAR_CATALOG[4].lowPath);
  const low5 = useGLTF(CROWD_AVATAR_CATALOG[5].lowPath);

  const mid0 = useGLTF(CROWD_AVATAR_CATALOG[0].midPath);
  const mid2 = useGLTF(CROWD_AVATAR_CATALOG[2].midPath);
  const mid3 = useGLTF(CROWD_AVATAR_CATALOG[3].midPath);
  const mid4 = useGLTF(CROWD_AVATAR_CATALOG[4].midPath);

  const lowScenesById = useMemo(() => {
    const arr = [low0, low1, low2, low3, low4, low5];
    const map = new Map<string, THREE.Group>();
    CROWD_AVATAR_CATALOG.forEach((def, idx) => {
      map.set(def.id, arr[idx].scene as THREE.Group);
    });
    return map;
  }, [low0, low1, low2, low3, low4, low5]);

  const midScenesById = useMemo(() => {
    const map = new Map<string, THREE.Group>();
    map.set(CROWD_AVATAR_CATALOG[0].id, mid0.scene as THREE.Group);
    map.set(CROWD_AVATAR_CATALOG[2].id, mid2.scene as THREE.Group);
    map.set(CROWD_AVATAR_CATALOG[3].id, mid3.scene as THREE.Group);
    map.set(CROWD_AVATAR_CATALOG[4].id, mid4.scene as THREE.Group);
    return map;
  }, [mid0, mid2, mid3, mid4]);

  // Incrementally bake missing LOD 3 templates (3 per frame, cached permanently across toggles)
  const [bakedVersion, setBakedVersion] = useState(0);
  useEffect(() => {
    const missing: { key: string; id: string; pose: Lod3PoseKind }[] = [];
    for (let a = 0; a < LOD3_ARCHETYPE_IDS.length; a++) {
      const id = LOD3_ARCHETYPE_IDS[a];
      for (const pose of POSES) {
        const key = `${a}_${pose}`;
        if (!getCachedLod3Template(key)) {
          missing.push({ key, id, pose });
        }
      }
    }
    if (missing.length === 0) return;

    let idx = 0;
    let rafId = 0;
    const stepBake = () => {
      const batchEnd = Math.min(idx + 3, missing.length);
      for (; idx < batchEnd; idx++) {
        const item = missing[idx];
        const def = CROWD_AVATAR_CATALOG.find((c) => c.id === item.id)!;
        const scene = lowScenesById.get(item.id)!;
        const clips =
          def.gender === "female"
            ? femaleAnims.animations
            : maleAnims.animations;
        bakeRocketboxLod3TemplateCached(item.key, scene, clips, item.pose);
      }
      setBakedVersion((v) => v + 1);
      if (idx < missing.length) {
        rafId = requestAnimationFrame(stepBake);
      }
    };
    rafId = requestAnimationFrame(stepBake);
    return () => cancelAnimationFrame(rafId);
  }, [lowScenesById, femaleAnims.animations, maleAnims.animations]);

  // Deterministic crowd spatial distribution
  const { allCrowd } = useMemo(
    () =>
      buildCrowdDistribution({
        seats,
        selectedSeatIds,
        previewSeatId,
        cameraMode,
        densityPreset,
      }),
    [seats, selectedSeatIds, previewSeatId, cameraMode, densityPreset]
  );

  // Camera-distance LOD partitioning (checks every 0.5s when camera moves >6.0m)
  const [lodPartition, setLodPartition] = useState(() =>
    partitionCrowdByCamera(allCrowd, camera.position)
  );
  const lastCamPosRef = useRef(camera.position.clone());
  const lodCheckTimerRef = useRef(0);

  useEffect(() => {
    setLodPartition(partitionCrowdByCamera(allCrowd, camera.position));
    lastCamPosRef.current.copy(camera.position);
  }, [allCrowd, camera]);

  // Persistent reusable rig pool (eliminates mid-orbit SkeletonUtils.clone stutters)
  const rigContainerRef = useRef<THREE.Group>(null);
  const rigPoolRef = useRef<Map<string, AnimatedCharacterRig[]>>(new Map());
  const activeAssignmentsRef = useRef<ActivePoolAssignment[]>([]);

  useEffect(() => {
    const container = rigContainerRef.current;
    if (!container || !active) return;

    const pool = rigPoolRef.current;
    const usedCounts = new Map<string, number>();

    // Hide all pooled rigs first before re-assigning active slots
    pool.forEach((list) => {
      for (const r of list) {
        r.root.visible = false;
      }
    });

    const assignList = (
      specs: CrowdPersonSpec[],
      tier: "lod1" | "lod2",
      out: ActivePoolAssignment[]
    ) => {
      for (const person of specs) {
        const poolKey = `${person.avatar.id}_${tier}`;
        let list = pool.get(poolKey);
        if (!list) {
          list = [];
          pool.set(poolKey, list);
        }
        const slotIdx = usedCounts.get(poolKey) ?? 0;
        usedCounts.set(poolKey, slotIdx + 1);

        let rig = list[slotIdx];
        if (!rig) {
          const src =
            tier === "lod1"
              ? midScenesById.get(person.avatar.id) ??
                lowScenesById.get(person.avatar.id)!
              : lowScenesById.get(person.avatar.id)!;
          const clips =
            person.avatar.gender === "female"
              ? femaleAnims.animations
              : maleAnims.animations;
          const cloned = cloneSkeleton(src) as THREE.Group;
          rig = createPooledCharacterRig({
            avatarId: person.avatar.id,
            tier,
            clonedScene: cloned,
            clips,
          });
          list.push(rig);
          container.add(rig.root);
        }

        assignPersonToPooledRig(
          rig,
          person.animState,
          person.isSeated,
          person.phase,
          person.speedMultiplier
        );
        rig.root.position.set(person.x, person.y, person.z);
        rig.root.rotation.set(0, person.rotY, 0);
        rig.root.scale.set(person.scaleXZ, person.scaleY, person.scaleXZ);
        rig.root.visible = true;

        out.push({ rig, person, tier });
      }
    };

    const nextAssignments: ActivePoolAssignment[] = [];
    assignList(lodPartition.lod1Hero, "lod1", nextAssignments);
    assignList(lodPartition.lod2Animated, "lod2", nextAssignments);
    activeAssignmentsRef.current = nextAssignments;
  }, [
    active,
    lodPartition,
    midScenesById,
    lowScenesById,
    femaleAnims.animations,
    maleAnims.animations,
  ]);

  // Cleanup pooled mixers & phone props on component unmount
  useEffect(() => {
    const pool = rigPoolRef.current;
    return () => {
      pool.forEach((list) => {
        for (const rig of list) {
          rig.mixer.stopAllAction();
          if (rig.phoneMesh) {
            rig.phoneMesh.traverse((c) => {
              const m = c as THREE.Mesh;
              if (m.isMesh) {
                m.geometry.dispose();
                (m.material as THREE.Material).dispose();
              }
            });
          }
        }
      });
      pool.clear();
    };
  }, []);

  // Bucket LOD 3 distant fans into (archetype 0..5 x pose) InstancedMeshes
  const lod3Buckets = useMemo(() => {
    const buckets: Record<string, CrowdPersonSpec[]> = {};
    for (let a = 0; a < LOD3_ARCHETYPE_IDS.length; a++) {
      for (const pose of POSES) {
        buckets[`${a}_${pose}`] = [];
      }
    }
    for (const p of lodPartition.lod3Distant) {
      const pose: Lod3PoseKind = p.isSeated
        ? "seated"
        : p.animState === "cheering" || p.animState === "phone-recording"
          ? "cheering"
          : "standing";
      buckets[`${p.avatar.archetypeIdx}_${pose}`].push(p);
    }
    return buckets;
  }, [lodPartition.lod3Distant]);

  const lod3Refs = useRef<Record<string, THREE.InstancedMesh | null>>({});
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Write static seated LOD 3 matrices ONCE when buckets or baked templates update
  useEffect(() => {
    if (!active) return;
    for (let a = 0; a < LOD3_ARCHETYPE_IDS.length; a++) {
      const key = `${a}_seated`;
      const list = lod3Buckets[key];
      const mesh = lod3Refs.current[key];
      if (!mesh || !list || list.length === 0) continue;

      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [active, lod3Buckets, bakedVersion, dummy]);

  // Crisp fast fade-in (0.45s) + staggered dancing across ALL tiers and pit
  const activationRef = useRef(0);
  const frameParityRef = useRef(0);
  const lod2AccumRef = useRef(0);
  const lod3AccumRef = useRef(0);
  const lod3HalfRef = useRef(0);

  useFrame(({ clock }, delta) => {
    if (!active) {
      activationRef.current = 0;
      return;
    }

    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    activationRef.current = Math.min(1, activationRef.current + dt * 2.2);
    const act = activationRef.current;
    const scaleBlend = 0.82 + 0.18 * THREE.MathUtils.smoothstep(act, 0, 1);

    // 1. Check camera LOD re-bucketing only every 0.5s & >6m move
    lodCheckTimerRef.current += dt;
    if (lodCheckTimerRef.current >= 0.5) {
      lodCheckTimerRef.current = 0;
      if (lastCamPosRef.current.distanceToSquared(camera.position) > 6.0 * 6.0) {
        lastCamPosRef.current.copy(camera.position);
        setLodPartition(partitionCrowdByCamera(allCrowd, camera.position));
      }
    }

    // 2. Step pooled skeletal rigs (LOD 1 every frame; LOD 2 interleaved every 2nd frame)
    frameParityRef.current = (frameParityRef.current + 1) % 2;
    lod2AccumRef.current += dt;
    const stepLod2 = frameParityRef.current === 0;
    const lod2Dt = stepLod2 ? lod2AccumRef.current : 0;
    if (stepLod2) lod2AccumRef.current = 0;

    const beatFreq = (104 / 60) * Math.PI;
    const assignments = activeAssignmentsRef.current;

    for (let i = 0; i < assignments.length; i++) {
      const { rig, person, tier } = assignments[i];
      if (tier === "lod1") {
        updateAnimatedCharacterRig(rig, dt, t, true);
      } else if (stepLod2) {
        updateAnimatedCharacterRig(rig, lod2Dt, t, false);
      }

      const bounce =
        person.animState === "cheering" || person.animState === "dancing"
          ? Math.abs(Math.sin(t * beatFreq * person.speedMultiplier + person.phase)) *
            (person.isSeated ? 0.018 : 0.044) *
            act
          : 0;
      rig.root.position.y = person.y + bounce;
      rig.root.scale.set(
        person.scaleXZ * scaleBlend,
        person.scaleY * scaleBlend,
        person.scaleXZ * scaleBlend
      );
    }

    // 3. Interleaved full-stadium dancing across LOD 3 (half of archetypes per tick)
    lod3AccumRef.current += dt;
    if (lod3AccumRef.current >= 0.04) {
      lod3AccumRef.current = 0;
      const half = lod3HalfRef.current;
      lod3HalfRef.current = (half + 1) % 2;
      const startA = half * 3;
      const endA = Math.min(LOD3_ARCHETYPE_IDS.length, startA + 3);

      for (let a = startA; a < endA; a++) {
        for (const pose of POSES) {
          const key = `${a}_${pose}`;
          const mesh = lod3Refs.current[key];
          const list = lod3Buckets[key];
          if (!mesh || !list || list.length === 0) continue;

          for (let i = 0; i < list.length; i++) {
            const p = list[i];
            const hop =
              pose === "seated"
                ? Math.abs(Math.sin(t * beatFreq * p.speedMultiplier + p.phase)) * 0.016
                : Math.abs(Math.sin(t * beatFreq * p.speedMultiplier + p.phase)) *
                  (pose === "cheering" ? 0.062 : 0.038);
            const sway = Math.sin(t * beatFreq * 0.5 + p.phase) * (pose === "seated" ? 0.048 : 0.065);
            dummy.position.set(p.x, p.y + hop, p.z);
            dummy.rotation.set(0, p.rotY, sway);
            dummy.scale.set(
              p.scaleXZ * scaleBlend,
              p.scaleY * scaleBlend,
              p.scaleXZ * scaleBlend
            );
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
          }
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
  });

  if (!active) return null;

  return (
    <group>
      {/* Pooled LOD 1 & LOD 2 Skeletal Humans */}
      <group ref={rigContainerRef} />

      {/* LOD 3: Distant Stadium Crowd (Cached Textured Rocketbox InstancedMeshes) */}
      {Object.entries(lod3Buckets).map(([key, list]) => {
        if (list.length === 0) return null;
        const tpl = getCachedLod3Template(key);
        if (!tpl) return null;
        return (
          <instancedMesh
            key={`lod3-${key}`}
            ref={(el) => {
              lod3Refs.current[key] = el;
            }}
            args={[tpl.geometry, tpl.materials, list.length]}
            frustumCulled={false}
          />
        );
      })}
    </group>
  );
}
