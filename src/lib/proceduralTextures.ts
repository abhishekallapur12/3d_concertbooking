"use client";

import * as THREE from "three";

export interface PbrTextureSet {
  map?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
}

const cache = new Map<string, PbrTextureSet>();

function seededNoise(x: number, y: number, seed = 1) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makeCanvas(size = 512) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function wrapTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Polished dark architectural concrete / terrazzo floor with expansion joints.
 */
export function getArenaFloorTextures(): PbrTextureSet {
  const key = "arena-floor";
  if (cache.has(key)) return cache.get(key)!;

  const size = 512;
  const colC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);

  const cCtx = colC.getContext("2d")!;
  const rCtx = roughC.getContext("2d")!;
  const bCtx = bumpC.getContext("2d")!;

  cCtx.fillStyle = "#10121b";
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "#787878";
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Subtle mineral speckles & poured concrete variation
  for (let i = 0; i < 4200; i++) {
    const x = seededNoise(i, 1, 11) * size;
    const y = seededNoise(i, 2, 17) * size;
    const rad = 1 + seededNoise(i, 3, 23) * 3.5;
    const shade = 14 + Math.floor(seededNoise(i, 4, 29) * 18);
    cCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 8}, 0.28)`;
    cCtx.fillRect(x, y, rad, rad);

    const rVal = 105 + Math.floor(seededNoise(i, 5, 31) * 70);
    rCtx.fillStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.35)`;
    rCtx.fillRect(x, y, rad * 1.4, rad * 1.4);

    const bVal = 112 + Math.floor(seededNoise(i, 6, 37) * 36);
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.35)`;
    bCtx.fillRect(x, y, rad, rad);
  }

  // Concrete slab expansion seams (2x2 grid per tile)
  cCtx.strokeStyle = "rgba(8, 10, 14, 0.72)";
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = "rgba(35, 35, 35, 0.85)";
  bCtx.lineWidth = 3;
  rCtx.strokeStyle = "rgba(220, 220, 220, 0.7)";
  rCtx.lineWidth = 2;

  for (const pos of [0, size / 2]) {
    for (const ctx of [cCtx, bCtx, rCtx]) {
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }
  }

  const set: PbrTextureSet = {
    map: wrapTex(colC, 18, 18, true),
    roughnessMap: wrapTex(roughC, 18, 18, false),
    bumpMap: wrapTex(bumpC, 18, 18, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Brushed architectural concrete for tiered stadium risers & structural walls.
 */
export function getConcreteBowlTextures(): PbrTextureSet {
  const key = "concrete-bowl";
  if (cache.has(key)) return cache.get(key)!;

  const size = 512;
  const colC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const roughC = makeCanvas(size);

  const cCtx = colC.getContext("2d")!;
  const bCtx = bumpC.getContext("2d")!;
  const rCtx = roughC.getContext("2d")!;

  cCtx.fillStyle = "#171a26";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#c0c0c0";
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5000; i++) {
    const x = seededNoise(i, 7, 41) * size;
    const y = seededNoise(i, 8, 43) * size;
    const w = 2 + seededNoise(i, 9, 47) * 8;
    const v = 20 + Math.floor(seededNoise(i, 10, 53) * 18);
    cCtx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 10}, 0.22)`;
    cCtx.fillRect(x, y, w, 1.5);

    const bv = 108 + Math.floor(seededNoise(i, 11, 59) * 44);
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.3)`;
    bCtx.fillRect(x, y, w, 1.5);
  }

  // Formwork panel lines
  cCtx.strokeStyle = "rgba(10, 12, 18, 0.55)";
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = "rgba(50, 50, 50, 0.7)";
  bCtx.lineWidth = 2;
  for (let y = 64; y < size; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(size, y);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }

  const set: PbrTextureSet = {
    map: wrapTex(colC, 12, 6, true),
    bumpMap: wrapTex(bumpC, 12, 6, false),
    roughnessMap: wrapTex(roughC, 12, 6, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Modular touring concert stage decking (2m x 1m matte black Marley/StageDex panels).
 */
export function getStageDeckTextures(): PbrTextureSet {
  const key = "stage-deck";
  if (cache.has(key)) return cache.get(key)!;

  const size = 512;
  const colC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);

  const cCtx = colC.getContext("2d")!;
  const rCtx = roughC.getContext("2d")!;
  const bCtx = bumpC.getContext("2d")!;

  cCtx.fillStyle = "#161922";
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#6e6e6e";
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Scuff marks & brushed floor sheen
  for (let i = 0; i < 2600; i++) {
    const x = seededNoise(i, 12, 61) * size;
    const y = seededNoise(i, 13, 67) * size;
    const len = 3 + seededNoise(i, 14, 71) * 14;
    const rv = 80 + Math.floor(seededNoise(i, 15, 73) * 85);
    rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.28)`;
    rCtx.fillRect(x, y, len, 1.5);
  }

  // Stage deck modular panel grid (4x8)
  cCtx.strokeStyle = "rgba(42, 48, 62, 0.7)";
  cCtx.lineWidth = 2;
  bCtx.strokeStyle = "rgba(45, 45, 45, 0.85)";
  bCtx.lineWidth = 2;

  for (let x = 0; x <= size; x += 128) {
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    cCtx.lineTo(x, size);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, size);
    bCtx.stroke();
  }
  for (let y = 0; y <= size; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(size, y);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }

  const set: PbrTextureSet = {
    map: wrapTex(colC, 6, 3, true),
    roughnessMap: wrapTex(roughC, 6, 3, false),
    bumpMap: wrapTex(bumpC, 6, 3, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Woven acoustic upholstery texture for auditorium chairs (eliminates plastic toy look).
 */
export function getSeatFabricTextures(): PbrTextureSet {
  const key = "seat-fabric";
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const bumpC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bCtx = bumpC.getContext("2d")!;
  const rCtx = roughC.getContext("2d")!;

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#d8d8d8";
  rCtx.fillRect(0, 0, size, size);

  // Fine cross-hatch weave
  for (let y = 0; y < size; y += 4) {
    bCtx.fillStyle = y % 8 === 0 ? "rgba(175,175,175,0.45)" : "rgba(95,95,95,0.45)";
    bCtx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    bCtx.fillStyle = x % 8 === 0 ? "rgba(165,165,165,0.4)" : "rgba(90,90,90,0.4)";
    bCtx.fillRect(x, 0, 2, size);
  }

  const set: PbrTextureSet = {
    bumpMap: wrapTex(bumpC, 4, 4, false),
    roughnessMap: wrapTex(roughC, 4, 4, false),
  };
  cache.set(key, set);
  return set;
}

/**
 * Corrugated acoustic metal roof decking for stadium ceiling dome.
 */
export function getRoofPanelTextures(): PbrTextureSet {
  const key = "roof-panel";
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const colC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const roughC = makeCanvas(size);

  const cCtx = colC.getContext("2d")!;
  const bCtx = bumpC.getContext("2d")!;
  const rCtx = roughC.getContext("2d")!;

  cCtx.fillStyle = "#262235";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#969696";
  rCtx.fillRect(0, 0, size, size);

  // Corrugated ribs across X
  for (let x = 0; x < size; x += 8) {
    cCtx.fillStyle = x % 16 === 0 ? "rgba(64, 56, 86, 0.55)" : "rgba(18, 16, 28, 0.55)";
    cCtx.fillRect(x, 0, 4, size);

    bCtx.fillStyle = x % 16 === 0 ? "#d8d8d8" : "#3a3a3a";
    bCtx.fillRect(x, 0, 4, size);

    rCtx.fillStyle = x % 16 === 0 ? "#707070" : "#b8b8b8";
    rCtx.fillRect(x, 0, 4, size);
  }

  // Structural purlin seams along Y
  cCtx.strokeStyle = "rgba(12, 10, 20, 0.7)";
  cCtx.lineWidth = 3;
  bCtx.strokeStyle = "#202020";
  bCtx.lineWidth = 3;
  for (let y = 0; y < size; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(size, y);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }

  const set: PbrTextureSet = {
    map: wrapTex(colC, 24, 10, true),
    bumpMap: wrapTex(bumpC, 24, 10, false),
    roughnessMap: wrapTex(roughC, 24, 10, false),
  };
  cache.set(key, set);
  return set;
}
