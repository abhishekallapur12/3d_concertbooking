import * as THREE from "three";
import type { CrowdAnimationState } from "./crowdCatalog";

export interface CharacterBones {
  pelvis: THREE.Object3D | null;
  spine1: THREE.Object3D | null;
  spine2: THREE.Object3D | null;
  neck: THREE.Object3D | null;
  head: THREE.Object3D | null;
  lUpperArm: THREE.Object3D | null;
  lForearm: THREE.Object3D | null;
  lHand: THREE.Object3D | null;
  rUpperArm: THREE.Object3D | null;
  rForearm: THREE.Object3D | null;
  rHand: THREE.Object3D | null;
}

export interface CharacterMorphMesh {
  mesh: THREE.SkinnedMesh;
  jawOpenIdx?: number;
  blinkLeftIdx?: number;
  blinkRightIdx?: number;
  smileLeftIdx?: number;
  smileRightIdx?: number;
}

export interface AnimatedCharacterRig {
  avatarId: string;
  tier: "lod1" | "lod2";
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: THREE.AnimationClip[];
  activeClipName: string;
  action: THREE.AnimationAction | null;
  bones: CharacterBones;
  morphMeshes: CharacterMorphMesh[];
  phoneMesh: THREE.Group | null;
  state: CrowdAnimationState;
  isSeated: boolean;
  phase: number;
  speedMultiplier: number;
}

const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);
const _rootWorldQuat = new THREE.Quaternion();
const _parentWorldQuat = new THREE.Quaternion();
const _worldAxis = new THREE.Vector3();
const _worldRot = new THREE.Quaternion();
const _localDelta = new THREE.Quaternion();

function rotateBoneInCharacterSpace(
  root: THREE.Object3D,
  bone: THREE.Object3D | null,
  charAxis: THREE.Vector3,
  angle: number
) {
  if (!bone || !bone.parent || Math.abs(angle) < 1e-4) return;
  root.getWorldQuaternion(_rootWorldQuat);
  bone.parent.getWorldQuaternion(_parentWorldQuat);

  _worldAxis.copy(charAxis).applyQuaternion(_rootWorldQuat).normalize();
  _worldRot.setFromAxisAngle(_worldAxis, angle);

  _localDelta.copy(_parentWorldQuat).invert().multiply(_worldRot).multiply(_parentWorldQuat);
  bone.quaternion.premultiply(_localDelta);
}

export function selectClipName(
  animState: CrowdAnimationState,
  isSeated: boolean,
  phase: number
): string {
  if (isSeated) return "sit_chair_idle";
  if (animState === "cheering") return phase > 3.1 ? "wave" : "idle_breathe";
  if (animState === "phone-recording") return "idle_breathe";
  if (animState === "standing") {
    return phase > 4.2 ? "idle_look_around" : phase > 2.0 ? "idle" : "idle_breathe";
  }
  return "idle_breathe";
}

export function enhanceCharacterMaterials(sceneRoot: THREE.Object3D) {
  sceneRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const isOpacityLayer = mats.some((m) => m?.name?.toLowerCase().includes("opacity"));
    mesh.castShadow = false;
    mesh.receiveShadow = !isOpacityLayer;

    for (const m of mats) {
      if (!m || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) continue;
      const std = m as THREE.MeshStandardMaterial;
      std.envMapIntensity = 0.85;
      if (std.name.includes("head")) {
        std.roughness = Math.max(std.roughness, 0.58);
        std.metalness = 0.0;
      } else if (std.name.includes("opacity")) {
        std.depthWrite = false;
        std.alphaTest = 0.15;
      } else {
        std.roughness = Math.max(std.roughness, 0.68);
      }
    }
  });
}

function createHeldPhoneProp(): THREE.Group {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.142, 0.008),
    new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.35, metalness: 0.8 })
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.064, 0.128),
    new THREE.MeshBasicMaterial({ color: "#93c5fd" })
  );
  screen.position.z = -0.0045;
  screen.rotation.y = Math.PI;
  grp.add(body, screen);
  grp.position.set(0.04, 0.02, 0.03);
  grp.rotation.set(0.25, 0.4, -Math.PI * 0.45);
  return grp;
}

export function createPooledCharacterRig({
  avatarId,
  tier,
  clonedScene,
  clips,
}: {
  avatarId: string;
  tier: "lod1" | "lod2";
  clonedScene: THREE.Group;
  clips: THREE.AnimationClip[];
}): AnimatedCharacterRig {
  enhanceCharacterMaterials(clonedScene);
  const mixer = new THREE.AnimationMixer(clonedScene);

  const bones: CharacterBones = {
    pelvis: clonedScene.getObjectByName("Bip01 Pelvis") ?? null,
    spine1: clonedScene.getObjectByName("Bip01 Spine1") ?? null,
    spine2: clonedScene.getObjectByName("Bip01 Spine2") ?? null,
    neck: clonedScene.getObjectByName("Bip01 Neck") ?? null,
    head: clonedScene.getObjectByName("Bip01 Head") ?? null,
    lUpperArm: clonedScene.getObjectByName("Bip01 L UpperArm") ?? null,
    lForearm: clonedScene.getObjectByName("Bip01 L Forearm") ?? null,
    lHand: clonedScene.getObjectByName("Bip01 L Hand") ?? null,
    rUpperArm: clonedScene.getObjectByName("Bip01 R UpperArm") ?? null,
    rForearm: clonedScene.getObjectByName("Bip01 R Forearm") ?? null,
    rHand: clonedScene.getObjectByName("Bip01 R Hand") ?? null,
  };

  const morphMeshes: CharacterMorphMesh[] = [];
  if (tier === "lod1") {
    clonedScene.traverse((obj) => {
      const sm = obj as THREE.SkinnedMesh;
      if (sm.isSkinnedMesh && sm.morphTargetDictionary && sm.morphTargetInfluences) {
        const dict = sm.morphTargetDictionary;
        morphMeshes.push({
          mesh: sm,
          jawOpenIdx: dict.jawOpen,
          blinkLeftIdx: dict.eyeBlinkLeft,
          blinkRightIdx: dict.eyeBlinkRight,
          smileLeftIdx: dict.mouthSmileLeft,
          smileRightIdx: dict.mouthSmileRight,
        });
      }
    });
  }

  let phoneMesh: THREE.Group | null = null;
  if (bones.rHand) {
    phoneMesh = createHeldPhoneProp();
    phoneMesh.visible = false;
    bones.rHand.add(phoneMesh);
  }

  return {
    avatarId,
    tier,
    root: clonedScene,
    mixer,
    clips,
    activeClipName: "",
    action: null,
    bones,
    morphMeshes,
    phoneMesh,
    state: "standing",
    isSeated: false,
    phase: 0,
    speedMultiplier: 1,
  };
}

/**
 * Re-assigns an already-cloned pooled skeleton rig to a crowd person in O(1)
 * with zero SkeletonUtils.clone() or shader recompilation during camera movement.
 */
export function assignPersonToPooledRig(
  rig: AnimatedCharacterRig,
  animState: CrowdAnimationState,
  isSeated: boolean,
  phase: number,
  speedMultiplier: number
) {
  rig.state = animState;
  rig.isSeated = isSeated;
  rig.phase = phase;
  rig.speedMultiplier = speedMultiplier;
  if (rig.phoneMesh) {
    rig.phoneMesh.visible = animState === "phone-recording";
  }

  const preferredName = selectClipName(animState, isSeated, phase);
  if (rig.activeClipName !== preferredName) {
    const clip =
      rig.clips.find((c) => c.name === preferredName) ??
      rig.clips.find((c) => c.name === (isSeated ? "sit_chair_idle" : "idle")) ??
      rig.clips[0];
    if (clip) {
      if (rig.action) rig.action.stop();
      rig.action = rig.mixer.clipAction(clip);
      rig.action.timeScale = speedMultiplier;
      rig.action.play();
      rig.mixer.setTime((phase / (Math.PI * 2)) * Math.max(1, clip.duration));
      rig.activeClipName = preferredName;
    }
  } else if (rig.action) {
    rig.action.timeScale = speedMultiplier;
  }
}

export function updateAnimatedCharacterRig(
  rig: AnimatedCharacterRig,
  delta: number,
  elapsedTime: number,
  enableFacialMorphs: boolean
) {
  rig.mixer.update(delta);
  rig.root.updateMatrixWorld(true);

  const beatFreq = (124 / 60) * Math.PI * rig.speedMultiplier;
  const t = elapsedTime;
  const p = rig.phase;
  const { root, bones, state } = rig;

  if (state === "seated") {
    const headNod = Math.sin(t * beatFreq * 0.5 + p) * 0.06;
    const headLook = Math.sin(t * 0.45 + p * 1.7) * 0.1;
    rotateBoneInCharacterSpace(root, bones.spine2, _axisX, headNod * 0.5);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, headNod);
    rotateBoneInCharacterSpace(root, bones.head, _axisY, headLook);
  } else if (state === "standing") {
    const groove = Math.sin(t * beatFreq * 0.5 + p) * 0.05;
    const look = Math.sin(t * 0.52 + p * 1.3) * 0.12;
    rotateBoneInCharacterSpace(root, bones.spine1, _axisZ, groove * 0.7);
    rotateBoneInCharacterSpace(root, bones.head, _axisY, look);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, Math.abs(groove) * 0.6);
  } else if (state === "dancing") {
    const swayZ = Math.sin(t * beatFreq * 0.5 + p) * 0.13;
    const twistY = Math.cos(t * beatFreq * 0.5 + p) * 0.11;
    const bounceX = Math.abs(Math.sin(t * beatFreq + p)) * 0.08;
    rotateBoneInCharacterSpace(root, bones.spine1, _axisZ, swayZ);
    rotateBoneInCharacterSpace(root, bones.spine2, _axisY, twistY);
    rotateBoneInCharacterSpace(root, bones.spine2, _axisX, -bounceX);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, bounceX * 1.2);

    rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisX, -0.45 - Math.sin(t * beatFreq + p) * 0.22);
    rotateBoneInCharacterSpace(root, bones.lForearm, _axisX, -0.95 + Math.cos(t * beatFreq + p) * 0.18);
    rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisX, -0.45 + Math.sin(t * beatFreq + p) * 0.22);
    rotateBoneInCharacterSpace(root, bones.rForearm, _axisX, -0.95 - Math.cos(t * beatFreq + p) * 0.18);
  } else if (state === "clapping") {
    const clapPulse = Math.max(0, Math.sin(t * beatFreq * 1.5 + p));
    const headBob = Math.sin(t * beatFreq + p) * 0.07;
    rotateBoneInCharacterSpace(root, bones.spine2, _axisX, -0.05);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, headBob);

    rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisX, -0.82);
    rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisY, -0.34);
    rotateBoneInCharacterSpace(root, bones.lForearm, _axisX, -0.95);
    rotateBoneInCharacterSpace(root, bones.lForearm, _axisY, -0.35 + clapPulse * 0.34);

    rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisX, -0.82);
    rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisY, 0.34);
    rotateBoneInCharacterSpace(root, bones.rForearm, _axisX, -0.95);
    rotateBoneInCharacterSpace(root, bones.rForearm, _axisY, 0.35 - clapPulse * 0.34);
  } else if (state === "cheering") {
    const waveCycle = Math.sin(t * 5.2 + p) * 0.24;
    const bodyPulse = Math.sin(t * beatFreq + p) * 0.08;
    rotateBoneInCharacterSpace(root, bones.spine2, _axisX, 0.08 + bodyPulse * 0.4);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, -0.14);

    if (p <= 3.1 || rig.isSeated) {
      rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisZ, 2.35 + waveCycle * 0.4);
      rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisX, -0.32);
      rotateBoneInCharacterSpace(root, bones.lForearm, _axisZ, 0.28 + waveCycle * 0.5);

      rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisZ, -2.35 - waveCycle * 0.4);
      rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisX, -0.32);
      rotateBoneInCharacterSpace(root, bones.rForearm, _axisZ, -0.28 - waveCycle * 0.5);
    } else {
      rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisX, -0.55 - Math.abs(waveCycle) * 0.4);
      rotateBoneInCharacterSpace(root, bones.lForearm, _axisX, -0.8);
    }
  } else if (state === "singing") {
    const sway = Math.sin(t * beatFreq * 0.5 + p) * 0.08;
    rotateBoneInCharacterSpace(root, bones.spine2, _axisZ, sway);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, -0.09 + Math.sin(t * beatFreq + p) * 0.06);
    rotateBoneInCharacterSpace(root, bones.lUpperArm, _axisX, -0.65);
    rotateBoneInCharacterSpace(root, bones.lForearm, _axisX, -0.9 + Math.sin(t * beatFreq + p) * 0.14);
    rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisX, -0.55);
    rotateBoneInCharacterSpace(root, bones.rForearm, _axisX, -0.7);
  } else if (state === "phone-recording") {
    const panYaw = Math.sin(t * 0.65 + p) * 0.16;
    rotateBoneInCharacterSpace(root, bones.spine2, _axisY, panYaw * 0.4);
    rotateBoneInCharacterSpace(root, bones.head, _axisX, -0.08);
    rotateBoneInCharacterSpace(root, bones.head, _axisY, panYaw * 0.6);

    rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisX, -1.42);
    rotateBoneInCharacterSpace(root, bones.rUpperArm, _axisY, 0.18 + panYaw * 0.5);
    rotateBoneInCharacterSpace(root, bones.rForearm, _axisX, -1.02);
  }

  if (enableFacialMorphs && rig.morphMeshes.length > 0) {
    const blinkCycle = (t * 0.28 + p * 0.37) % 1;
    const blinkVal =
      blinkCycle > 0.96 ? Math.sin(((blinkCycle - 0.96) / 0.04) * Math.PI) : 0;
    const singOpen =
      state === "singing" || state === "cheering"
        ? Math.max(0, Math.sin(t * 6.4 + p) * 0.38 + 0.18)
        : 0;
    const smile = state === "cheering" || state === "dancing" ? 0.42 : 0.18;

    for (const mm of rig.morphMeshes) {
      const inf = mm.mesh.morphTargetInfluences!;
      if (mm.blinkLeftIdx !== undefined) inf[mm.blinkLeftIdx] = blinkVal;
      if (mm.blinkRightIdx !== undefined) inf[mm.blinkRightIdx] = blinkVal;
      if (mm.jawOpenIdx !== undefined) inf[mm.jawOpenIdx] = singOpen;
      if (mm.smileLeftIdx !== undefined) inf[mm.smileLeftIdx] = smile;
      if (mm.smileRightIdx !== undefined) inf[mm.smileRightIdx] = smile;
    }
  }
}
