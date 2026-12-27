"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/**
 * HDR MSAA Post-Processing Pipeline:
 * 4x MSAA HalfFloat RenderTarget -> RenderPass -> Subtle Selective Bloom -> ACES OutputPass.
 */
export function PostProcessing() {
  const { gl, scene, camera, size } = useThree();

  const { composer, bloomPass, renderTarget } = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, size.width),
      Math.max(1, size.height),
      {
        samples: 2,
        type: THREE.HalfFloatType,
      }
    );
    const comp = new EffectComposer(gl, rt);
    comp.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    comp.setSize(size.width, size.height);

    const renderPass = new RenderPass(scene, camera);
    comp.addPass(renderPass);

    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.26, // controlled concert halation (never whites out first-person view)
      0.48,
      0.91
    );
    comp.addPass(bloom);

    const outputPass = new OutputPass();
    comp.addPass(outputPass);

    return { composer: comp, bloomPass: bloom, renderTarget: rt };
  }, [gl, scene, camera]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    composer.setSize(size.width, size.height);
    bloomPass.resolution.set(size.width, size.height);
  }, [composer, bloomPass, size.width, size.height]);

  useEffect(() => {
    return () => {
      composer.dispose();
      renderTarget.dispose();
    };
  }, [composer, renderTarget]);

  useFrame(() => {
    composer.render();
  }, 1);

  return null;
}
