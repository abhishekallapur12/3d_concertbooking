import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { enhanceCharacterMaterials } from "./CharacterAnimator";
import type { CrowdPersonSpec } from "./crowdDistribution";

export type Lod3PoseKind = "seated" | "standing" | "cheering";

export interface BakedLod3Template {
  geometry: THREE.BufferGeometry;
  materials: THREE.Material[];
}

// Persistent session cache so toggling Live Show OFF/ON never re-bakes meshes
const bakedLod3Cache = new Map<string, BakedLod3Template>();

export function getCachedLod3Template(key: string): BakedLod3Template | undefined {
  return bakedLod3Cache.get(key);
}

/**
 * Evaluates all clothed & head SkinnedMeshes of a Rocketbox avatar in a target
 * mocap clip pose once, transforms quantized Int16 attributes into Float32 world
 * coordinates, and merges body + head into a single multi-material BufferGeometry
 * for ultra-fast full-stadium InstancedMesh rendering at LOD 3.
 */
export function bakeRocketboxLod3TemplateCached(
  cacheKey: string,
  sourceScene: THREE.Group,
  clips: THREE.AnimationClip[],
  pose: Lod3PoseKind
): BakedLod3Template {
  const existing = bakedLod3Cache.get(cacheKey);
  if (existing) return existing;

  const cloned = cloneSkeleton(sourceScene) as THREE.Group;
  cloned.position.set(0, 0, 0);
  cloned.rotation.set(0, 0, 0);
  cloned.scale.set(1, 1, 1);

  const mixer = new THREE.AnimationMixer(cloned);
  const clipName =
    pose === "seated"
      ? "sit_chair_idle"
      : pose === "cheering"
        ? "wave"
        : "idle_breathe";

  const clip =
    clips.find((c) => c.name === clipName) ??
    clips.find((c) => c.name === "idle") ??
    clips[0];

  if (clip) {
    const action = mixer.clipAction(clip);
    action.play();
    mixer.setTime(pose === "cheering" ? Math.min(1.1, clip.duration * 0.4) : 0.65);
  }

  cloned.updateMatrixWorld(true);

  if (pose === "cheering") {
    const lArm = cloned.getObjectByName("Bip01 L UpperArm");
    if (lArm && lArm.parent) {
      lArm.parent.updateWorldMatrix(true, false);
      const pq = new THREE.Quaternion();
      lArm.parent.getWorldQuaternion(pq);
      const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 2.3);
      lArm.quaternion.premultiply(pq.clone().invert().multiply(rot).multiply(pq));
      cloned.updateMatrixWorld(true);
    }
  }

  enhanceCharacterMaterials(cloned);

  // Collect ALL opaque SkinnedMeshes (both body/clothing AND head/hair/face)
  const subGeos: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const v = new THREE.Vector3();

  cloned.traverse((obj) => {
    const sm = obj as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;

    const mat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
    if (!mat || mat.name.toLowerCase().includes("opacity")) return;

    const srcGeo = sm.geometry;
    const g = new THREE.BufferGeometry();
    if (srcGeo.index) g.setIndex(srcGeo.index.clone());

    const posAttr = srcGeo.getAttribute("position");
    const floatPositions = new Float32Array(posAttr.count * 3);
    for (let i = 0; i < posAttr.count; i++) {
      sm.getVertexPosition(i, v);
      v.applyMatrix4(sm.matrixWorld);
      floatPositions[i * 3] = v.x;
      floatPositions[i * 3 + 1] = v.y;
      floatPositions[i * 3 + 2] = v.z;
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(floatPositions, 3));

    const uvAttr = srcGeo.getAttribute("uv");
    if (uvAttr) {
      const floatUvs = new Float32Array(uvAttr.count * 2);
      for (let i = 0; i < uvAttr.count; i++) {
        floatUvs[i * 2] = uvAttr.getX(i);
        floatUvs[i * 2 + 1] = uvAttr.getY(i);
      }
      g.setAttribute("uv", new THREE.Float32BufferAttribute(floatUvs, 2));
    }

    g.computeVertexNormals();
    const nonIndexed = g.index ? g.toNonIndexed() : g;

    const clonedMat = mat.clone();
    if ((clonedMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
      const std = clonedMat as THREE.MeshStandardMaterial;
      std.envMapIntensity = 1.05;
      std.flatShading = false;
    }

    subGeos.push(nonIndexed);
    materials.push(clonedMat);
  });

  mixer.stopAllAction();

  if (subGeos.length === 0) {
    const fallback = {
      geometry: new THREE.BoxGeometry(0.4, 1.6, 0.3),
      materials: [new THREE.MeshStandardMaterial({ color: "#64748b" })],
    };
    bakedLod3Cache.set(cacheKey, fallback);
    return fallback;
  }

  const mergedGeo =
    subGeos.length === 1 ? subGeos[0] : mergeGeometries(subGeos, true);
  mergedGeo.computeBoundingBox();
  mergedGeo.computeBoundingSphere();

  if (subGeos.length > 1) {
    subGeos.forEach((sg) => sg.dispose());
  }

  const tpl = { geometry: mergedGeo, materials };
  bakedLod3Cache.set(cacheKey, tpl);
  return tpl;
}

export interface LodPartitionResult {
  lod1Hero: CrowdPersonSpec[];
  lod2Animated: CrowdPersonSpec[];
  lod3Distant: CrowdPersonSpec[];
}

const LOD1_MAX_DIST_SQ = 18 * 18;
const LOD2_MAX_DIST_SQ = 36 * 36;
const LOD1_BUDGET = 12;
const LOD2_BUDGET = 22;

export function partitionCrowdByCamera(
  allCrowd: CrowdPersonSpec[],
  camPos: THREE.Vector3
): LodPartitionResult {
  const closeCandidates: { spec: CrowdPersonSpec; distSq: number }[] = [];
  const midCandidates: { spec: CrowdPersonSpec; distSq: number }[] = [];
  const lod3Distant: CrowdPersonSpec[] = [];

  for (let i = 0; i < allCrowd.length; i++) {
    const p = allCrowd[i];
    const dx = p.x - camPos.x;
    const dy = p.y + 1.0 - camPos.y;
    const dz = p.z - camPos.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    if (distSq <= LOD1_MAX_DIST_SQ) {
      closeCandidates.push({ spec: p, distSq });
    } else if (distSq <= LOD2_MAX_DIST_SQ) {
      midCandidates.push({ spec: p, distSq });
    } else {
      lod3Distant.push(p);
    }
  }

  closeCandidates.sort((a, b) => a.distSq - b.distSq);
  midCandidates.sort((a, b) => a.distSq - b.distSq);

  const lod1Hero: CrowdPersonSpec[] = [];
  const lod2Animated: CrowdPersonSpec[] = [];

  for (let i = 0; i < closeCandidates.length; i++) {
    if (lod1Hero.length < LOD1_BUDGET) {
      lod1Hero.push(closeCandidates[i].spec);
    } else if (lod2Animated.length < LOD2_BUDGET) {
      lod2Animated.push(closeCandidates[i].spec);
    } else {
      lod3Distant.push(closeCandidates[i].spec);
    }
  }

  for (let i = 0; i < midCandidates.length; i++) {
    if (lod2Animated.length < LOD2_BUDGET) {
      lod2Animated.push(midCandidates[i].spec);
    } else {
      lod3Distant.push(midCandidates[i].spec);
    }
  }

  return { lod1Hero, lod2Animated, lod3Distant };
}
