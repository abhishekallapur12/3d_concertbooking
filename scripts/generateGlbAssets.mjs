import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend?.();
      this.onload?.({ target: this });
    });
  }
};

const OUT_DIR = path.resolve(process.cwd(), "public", "models");
fs.mkdirSync(OUT_DIR, { recursive: true });

function exportGlb(objectOrScene, filename) {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      objectOrScene,
      (result) => {
        const outPath = path.join(OUT_DIR, filename);
        fs.writeFileSync(outPath, Buffer.from(result));
        console.log(`Generated ${outPath} (${result.byteLength} bytes)`);
        resolve(outPath);
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

function roundedRectShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function prepGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute("uv")) {
    const count = g.getAttribute("position").count;
    const uvs = new Float32Array(count * 2);
    const pos = g.getAttribute("position");
    for (let i = 0; i < count; i++) {
      uvs[i * 2] = pos.getX(i) * 1.4 + 0.5;
      uvs[i * 2 + 1] = pos.getY(i) * 1.4 + pos.getZ(i) * 1.4;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// 1. Multi-Material Auditorium Chair (.glb)
// ---------------------------------------------------------------------------
async function buildArenaSeatGlb() {
  const cushionParts = [];
  const frameParts = [];

  const seatPan = new THREE.ExtrudeGeometry(roundedRectShape(0.55, 0.48, 0.08), {
    depth: 0.095,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 8,
  });
  seatPan.rotateX(Math.PI / 2);
  seatPan.translate(0, 0.44, 0.03);
  cushionParts.push(prepGeo(seatPan));

  const backMain = new THREE.ExtrudeGeometry(roundedRectShape(0.38, 0.56, 0.08), {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 8,
  });
  backMain.rotateX(-0.14);
  backMain.translate(0, 0.73, -0.24);
  cushionParts.push(prepGeo(backMain));

  for (const side of [-1, 1]) {
    const bolster = new THREE.ExtrudeGeometry(roundedRectShape(0.13, 0.52, 0.04), {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 6,
    });
    bolster.rotateY(side * -0.26);
    bolster.rotateX(-0.13);
    bolster.translate(side * 0.22, 0.72, -0.2);
    cushionParts.push(prepGeo(bolster));
  }

  const panShell = new THREE.BoxGeometry(0.52, 0.038, 0.44);
  panShell.translate(0, 0.34, 0.02);
  frameParts.push(prepGeo(panShell));

  const backSpine = new THREE.BoxGeometry(0.12, 0.46, 0.035);
  backSpine.rotateX(-0.14);
  backSpine.translate(0, 0.58, -0.28);
  frameParts.push(prepGeo(backSpine));

  for (const side of [-1, 1]) {
    const armPad = new THREE.ExtrudeGeometry(roundedRectShape(0.065, 0.36, 0.02), {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 4,
    });
    armPad.rotateX(Math.PI / 2);
    armPad.translate(side * 0.32, 0.59, 0.02);
    frameParts.push(prepGeo(armPad));

    const armPost = new THREE.BoxGeometry(0.032, 0.25, 0.045);
    armPost.translate(side * 0.32, 0.45, 0.04);
    frameParts.push(prepGeo(armPost));
  }

  const stanchion = new THREE.CylinderGeometry(0.05, 0.078, 0.33, 12);
  stanchion.translate(0, 0.17, -0.02);
  frameParts.push(prepGeo(stanchion));

  const floorPlate = new THREE.CylinderGeometry(0.17, 0.2, 0.03, 14);
  floorPlate.translate(0, 0.015, -0.02);
  frameParts.push(prepGeo(floorPlate));

  const cushionMesh = new THREE.Mesh(
    mergeGeometries(cushionParts, false),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.05 })
  );
  cushionMesh.name = "SeatCushion";

  const frameMesh = new THREE.Mesh(
    mergeGeometries(frameParts, false),
    new THREE.MeshStandardMaterial({ color: 0x1d222c, roughness: 0.42, metalness: 0.72 })
  );
  frameMesh.name = "SeatFrame";

  const scene = new THREE.Scene();
  scene.add(cushionMesh);
  scene.add(frameMesh);
  await exportGlb(scene, "arena-seat.glb");
}

// ---------------------------------------------------------------------------
// 2. Plush Padded Floor Orchestra Concert Chair (.glb)
// ---------------------------------------------------------------------------
async function buildFloorPodGlb() {
  const cushionParts = [];
  const frameParts = [];

  const seatCushion = new THREE.ExtrudeGeometry(roundedRectShape(0.52, 0.48, 0.07), {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 6,
  });
  seatCushion.rotateX(Math.PI / 2);
  seatCushion.translate(0, 0.46, 0.02);
  cushionParts.push(prepGeo(seatCushion));

  const backCushion = new THREE.ExtrudeGeometry(roundedRectShape(0.48, 0.42, 0.07), {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 6,
  });
  backCushion.rotateX(-0.12);
  backCushion.translate(0, 0.76, -0.22);
  cushionParts.push(prepGeo(backCushion));

  for (const lx of [-0.24, 0.24]) {
    for (const lz of [-0.21, 0.21]) {
      const leg = new THREE.CylinderGeometry(0.018, 0.015, 0.45, 8);
      leg.translate(lx, 0.225, lz);
      frameParts.push(prepGeo(leg));
    }
    const backPost = new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8);
    backPost.rotateX(-0.12);
    backPost.translate(lx, 0.66, -0.23);
    frameParts.push(prepGeo(backPost));
  }

  const cushionMesh = new THREE.Mesh(
    mergeGeometries(cushionParts, false),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.06 })
  );
  cushionMesh.name = "FloorCushion";

  const frameMesh = new THREE.Mesh(
    mergeGeometries(frameParts, false),
    new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.35, metalness: 0.82 })
  );
  frameMesh.name = "FloorFrame";

  const scene = new THREE.Scene();
  scene.add(cushionMesh);
  scene.add(frameMesh);
  await exportGlb(scene, "floor-pod.glb");
}

// ---------------------------------------------------------------------------
// 3. Pro Touring Line-Array PA Cluster (.glb)
// ---------------------------------------------------------------------------
async function buildSpeakerArrayGlb() {
  const group = new THREE.Group();
  group.name = "SpeakerArray";

  const cabinetMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f29,
    roughness: 0.52,
    metalness: 0.38,
  });
  const grillMat = new THREE.MeshStandardMaterial({
    color: 0x2c3342,
    roughness: 0.68,
    metalness: 0.65,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.35,
    metalness: 0.85,
  });

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.2, 1.4), steelMat);
  bumper.position.set(0, 0.6, 0);
  group.add(bumper);

  for (const sx of [-0.72, 0.72]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), steelMat);
    rod.position.set(sx, 1.7, 0);
    group.add(rod);
  }

  for (let i = 0; i < 9; i++) {
    const cab = new THREE.Group();
    const tilt = i * 0.075;
    cab.position.set(0, -i * 0.42, Math.sin(tilt) * i * 0.13);
    cab.rotation.x = tilt;

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.96), cabinetMat);
    cab.add(box);

    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.28, 0.06), grillMat);
    grill.position.set(0, 0, 0.48);
    cab.add(grill);

    for (const px of [-0.82, 0.82]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.7), steelMat);
      plate.position.set(px, 0, 0);
      cab.add(plate);
    }

    group.add(cab);
  }

  const scene = new THREE.Scene();
  scene.add(group);
  await exportGlb(scene, "speaker-array.glb");
}

// ---------------------------------------------------------------------------
// 4. Open-Frame Aluminum Box Truss Bay (.glb)
// ---------------------------------------------------------------------------
async function buildTrussBayGlb() {
  const parts = [];
  const half = 0.36;
  const len = 4.0;
  const chordR = 0.034;

  for (const y of [-half, half]) {
    for (const z of [-half, half]) {
      const chord = new THREE.CylinderGeometry(chordR, chordR, len, 8);
      chord.rotateZ(Math.PI / 2);
      chord.translate(0, y, z);
      parts.push(prepGeo(chord));
    }
  }

  const bays = 7;
  const step = len / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -len / 2 + i * step;
    for (const z of [-half, half]) {
      const vBar = new THREE.CylinderGeometry(0.018, 0.018, half * 2, 6);
      vBar.translate(x, 0, z);
      parts.push(prepGeo(vBar));
    }
    for (const y of [-half, half]) {
      const hBar = new THREE.CylinderGeometry(0.018, 0.018, half * 2, 6);
      hBar.rotateX(Math.PI / 2);
      hBar.translate(x, y, 0);
      parts.push(prepGeo(hBar));
    }
    if (i < bays) {
      const xMid = x + step / 2;
      const diagLen = Math.hypot(step, half * 2);
      const diagAngle = Math.atan2(half * 2, step);
      for (const z of [-half, half]) {
        const diag = new THREE.CylinderGeometry(0.016, 0.016, diagLen, 6);
        diag.rotateZ(i % 2 === 0 ? diagAngle : -diagAngle);
        diag.translate(xMid, 0, z);
        parts.push(prepGeo(diag));
      }
    }
  }

  const merged = mergeGeometries(parts, false);
  merged.computeBoundingSphere();

  const mesh = new THREE.Mesh(
    merged,
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.34,
      metalness: 0.85,
    })
  );
  mesh.name = "TrussBayMesh";

  const scene = new THREE.Scene();
  scene.add(mesh);
  await exportGlb(scene, "truss-bay.glb");
}

// ---------------------------------------------------------------------------
// 5. Realistic Pro Concert Stage Equipment (NO cartoonish stick figures!)
//    Includes: Grand Piano w/ Open Lid, 7-Piece Acoustic Drum Kit,
//    Synth/DJ Workstation, Guitar Amp Stacks w/ Guitars on Stands,
//    Stage Monitors w/ Speaker Cones, and Boom Mic Stands.
// ---------------------------------------------------------------------------
async function buildStageRigGlb() {
  const group = new THREE.Group();
  group.name = "StageEquipmentRig";

  const pianoLacquer = new THREE.MeshStandardMaterial({
    color: 0x0d0f14,
    metalness: 0.35,
    roughness: 0.14,
  });
  const matteCabinet = new THREE.MeshStandardMaterial({
    color: 0x181b23,
    metalness: 0.25,
    roughness: 0.72,
  });
  const speakerConeMat = new THREE.MeshStandardMaterial({
    color: 0x090b0f,
    metalness: 0.15,
    roughness: 0.85,
  });
  const brushedChrome = new THREE.MeshStandardMaterial({
    color: 0xd4dce6,
    metalness: 0.92,
    roughness: 0.18,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    metalness: 0.9,
    roughness: 0.22,
  });
  const drumShell = new THREE.MeshStandardMaterial({
    color: 0x253854,
    metalness: 0.62,
    roughness: 0.22,
  });
  const drumHead = new THREE.MeshStandardMaterial({
    color: 0xe8e4da,
    metalness: 0.04,
    roughness: 0.6,
  });
  const guitarSunburst = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    metalness: 0.28,
    roughness: 0.2,
  });
  const ledCyan = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  // --- 1. Concert Grand Piano (Stage Left) ---
  const piano = new THREE.Group();
  piano.position.set(-6.8, 0, 1.4);
  piano.rotation.y = 0.42;

  const pianoShape = new THREE.Shape();
  pianoShape.moveTo(-1.05, -0.75);
  pianoShape.lineTo(1.05, -0.75);
  pianoShape.lineTo(1.05, 0.35);
  pianoShape.quadraticCurveTo(0.95, 1.15, 0.15, 1.45);
  pianoShape.quadraticCurveTo(-0.9, 1.65, -1.05, 0.7);
  pianoShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(pianoShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  bodyGeo.rotateX(Math.PI / 2);
  const pianoBody = new THREE.Mesh(bodyGeo, pianoLacquer);
  pianoBody.position.set(0, 1.04, 0);
  piano.add(pianoBody);

  // Open Piano Lid + Prop Stick
  const lidGeo = new THREE.ExtrudeGeometry(pianoShape, {
    depth: 0.03,
    bevelEnabled: false,
  });
  lidGeo.rotateX(Math.PI / 2);
  const lid = new THREE.Mesh(lidGeo, pianoLacquer);
  lid.position.set(-1.02, 1.06, 0);
  lid.rotation.z = 0.46;
  lid.translateX(1.02);
  piano.add(lid);

  const propStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.85, 8),
    brass
  );
  propStick.position.set(0.62, 1.42, 0.1);
  propStick.rotation.z = -0.25;
  piano.add(propStick);

  // Keybed & Keys
  const keyFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.12, 0.34),
    pianoLacquer
  );
  keyFrame.position.set(0, 0.78, -0.88);
  piano.add(keyFrame);

  const ivoryKeys = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.04, 0.2),
    drumHead
  );
  ivoryKeys.position.set(0, 0.85, -0.92);
  piano.add(ivoryKeys);

  // 3 Legs + Pedal Lyre + Bench
  for (const [lx, lz] of [
    [-0.88, -0.62],
    [0.88, -0.62],
    [-0.25, 1.1],
  ]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.038, 0.72, 12),
      pianoLacquer
    );
    leg.position.set(lx, 0.36, lz);
    piano.add(leg);
  }
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.08, 0.42),
    matteCabinet
  );
  bench.position.set(0, 0.48, -1.45);
  piano.add(bench);
  for (const [bx, bz] of [
    [-0.4, -1.6],
    [0.4, -1.6],
    [-0.4, -1.3],
    [0.4, -1.3],
  ]) {
    const bLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.02, 0.46, 8),
      pianoLacquer
    );
    bLeg.position.set(bx, 0.23, bz);
    piano.add(bLeg);
  }
  group.add(piano);

  // --- 2. Detailed 7-Piece Acoustic Drum Kit (on Center Riser) ---
  const drums = new THREE.Group();
  drums.position.set(0, 0.7, -1.2);

  // Bass drum + chrome tension hoops
  const kick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.64, 32),
    drumShell
  );
  kick.rotation.x = Math.PI / 2;
  kick.position.set(0, 0.74, 0);
  drums.add(kick);

  for (const hz of [-0.33, 0.33]) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.022, 8, 32),
      brushedChrome
    );
    hoop.position.set(0, 0.74, hz);
    drums.add(hoop);
  }

  const kickHead = new THREE.Mesh(new THREE.CircleGeometry(0.69, 32), drumHead);
  kickHead.position.set(0, 0.74, 0.335);
  drums.add(kickHead);

  // Dual Rack Toms + Snare + 2 Floor Toms
  for (const [tx, ty, tz, rad, h, rotX] of [
    [-0.38, 1.44, 0.14, 0.22, 0.26, 0.32],
    [0.38, 1.44, 0.14, 0.25, 0.28, 0.32],
    [-0.48, 0.88, -0.35, 0.24, 0.14, 0.08],
    [0.88, 0.68, -0.15, 0.32, 0.52, 0.0],
    [1.36, 0.64, -0.45, 0.36, 0.54, 0.0],
  ]) {
    const tom = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad, h, 22),
      drumShell
    );
    tom.position.set(tx, ty, tz);
    tom.rotation.x = rotX;
    drums.add(tom);

    const head = new THREE.Mesh(new THREE.CircleGeometry(rad * 0.96, 22), drumHead);
    head.rotation.x = -Math.PI / 2 + rotX;
    head.position.set(tx, ty + h * 0.51, tz);
    drums.add(head);
  }

  // Drum Throne
  const throneSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.1, 18),
    matteCabinet
  );
  throneSeat.position.set(0, 0.56, -0.82);
  drums.add(throneSeat);
  const thronePost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.52, 10),
    brushedChrome
  );
  thronePost.position.set(0, 0.26, -0.82);
  drums.add(thronePost);

  // Cymbal Stands & Bronze Cymbals
  for (const [cx, cy, cz, r] of [
    [-1.08, 1.68, 0.15, 0.46],
    [1.08, 1.72, 0.18, 0.48],
    [1.45, 1.48, -0.08, 0.54],
    [-1.24, 1.32, -0.2, 0.3],
  ]) {
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.025, cy, 8),
      brushedChrome
    );
    stand.position.set(cx, cy / 2, cz);
    drums.add(stand);

    const cymbal = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, 0.02, 26),
      brass
    );
    cymbal.position.set(cx, cy, cz);
    cymbal.rotation.x = 0.16;
    drums.add(cymbal);
  }
  group.add(drums);

  // --- 3. Dual-Tier Synthesizer / DJ Console (Center-Left) ---
  const synth = new THREE.Group();
  synth.position.set(-2.9, 0, 2.2);
  synth.rotation.y = 0.2;
  const standFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.96, 0.72),
    matteCabinet
  );
  standFrame.position.set(0, 0.48, 0);
  synth.add(standFrame);
  const deckTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.08, 0.8),
    brushedChrome
  );
  deckTop.position.set(0, 1.0, 0);
  synth.add(deckTop);
  const padMatrix = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.02, 0.48),
    ledCyan
  );
  padMatrix.position.set(0, 1.05, 0.02);
  synth.add(padMatrix);
  group.add(synth);

  // --- 4. Twin Guitar Amp Stacks + Electric Guitars on Stands (Stage Right) ---
  for (const [ax, rot] of [
    [5.8, -0.22],
    [7.4, -0.28],
  ]) {
    const stack = new THREE.Group();
    stack.position.set(ax, 0, -1.8);
    stack.rotation.y = rot;

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 1.32, 0.65),
      matteCabinet
    );
    cab.position.set(0, 0.66, 0);
    stack.add(cab);

    // 4 visible 12" speaker cones recessed on front
    for (const sx of [-0.3, 0.3]) {
      for (const sy of [0.38, 0.94]) {
        const cone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.14, 0.05, 18),
          speakerConeMat
        );
        cone.rotation.x = Math.PI / 2;
        cone.position.set(sx, sy, 0.33);
        stack.add(cone);
      }
    }

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.36, 0.48),
      matteCabinet
    );
    head.position.set(0, 1.5, 0);
    stack.add(head);
    const faceplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.12, 0.02),
      brass
    );
    faceplate.position.set(0, 1.44, 0.25);
    stack.add(faceplate);

    group.add(stack);
  }

  // Sculpted Electric Guitars on A-Frame Stands
  for (const [gx, gz, ry] of [
    [4.4, 2.2, -0.25],
    [5.6, 2.5, -0.35],
  ]) {
    const gStand = new THREE.Group();
    gStand.position.set(gx, 0, gz);
    gStand.rotation.y = ry;

    const standPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.025, 0.95, 8),
      brushedChrome
    );
    standPole.position.set(0, 0.48, -0.08);
    gStand.add(standPole);

    const gBody = new THREE.Mesh(
      new THREE.ExtrudeGeometry(roundedRectShape(0.36, 0.46, 0.12), {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
      }),
      guitarSunburst
    );
    gBody.position.set(0, 0.48, 0.02);
    gBody.rotation.x = -0.18;
    gStand.add(gBody);

    const gNeck = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.68, 0.025),
      matteCabinet
    );
    gNeck.position.set(0, 0.96, -0.06);
    gNeck.rotation.x = -0.18;
    gStand.add(gNeck);

    group.add(gStand);
  }

  // --- 5. Stage Lip Wedge Floor Monitors with Dual Speaker Cones ---
  for (const mx of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) {
    const mon = new THREE.Group();
    mon.position.set(mx, 0, 5.5);
    mon.rotation.x = 0.46;

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.34, 0.48),
      matteCabinet
    );
    box.position.y = 0.17;
    mon.add(box);

    for (const cx of [-0.22, 0.22]) {
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.08, 0.04, 14),
        speakerConeMat
      );
      cone.rotation.x = Math.PI / 2;
      cone.position.set(cx, 0.17, 0.24);
      mon.add(cone);
    }
    group.add(mon);
  }

  // --- 6. Lead & Backing Vocal Boom Microphone Stands ---
  for (const [mx, mz] of [
    [0, 3.8],
    [-3.4, 3.4],
    [3.4, 3.4],
  ]) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16),
      matteCabinet
    );
    base.position.set(mx, 0.02, mz);
    group.add(base);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.022, 1.52, 8),
      brushedChrome
    );
    pole.position.set(mx, 0.76, mz);
    group.add(pole);

    const boom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.65, 8),
      brushedChrome
    );
    boom.position.set(mx, 1.58, mz + 0.15);
    boom.rotation.x = 1.15;
    group.add(boom);

    const micHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 12, 12),
      brushedChrome
    );
    micHead.position.set(mx, 1.7, mz + 0.42);
    group.add(micHead);
  }

  const scene = new THREE.Scene();
  scene.add(group);
  await exportGlb(scene, "stage-rig.glb");
}

// ---------------------------------------------------------------------------
// 6. Realistic Seated & Standing Concert Audience (.glb)
//    Proper human proportions:
//    - Seated total height ~1.30m (head clearly above 1.03m chair backrest!)
//    - Standing total height ~1.74m
//    - Separate CrowdBody, CrowdSkin, and CrowdHair for realistic rendering
// ---------------------------------------------------------------------------
async function buildCrowdGlbs() {
  // --- A. Seated Concertgoer ---
  {
    const bodyParts = [];
    const skinParts = [];
    const hairParts = [];

    // Thighs on seat pan (y = 0.48)
    for (const lx of [-0.1, 0.1]) {
      const thigh = new THREE.CylinderGeometry(0.068, 0.06, 0.36, 8);
      thigh.rotateX(Math.PI / 2);
      thigh.translate(lx, 0.5, 0.16);
      bodyParts.push(prepGeo(thigh));

      const shin = new THREE.CylinderGeometry(0.056, 0.045, 0.44, 8);
      shin.translate(lx, 0.24, 0.32);
      bodyParts.push(prepGeo(shin));
    }

    // Torso & Shoulders leaning slightly forward (y = 0.52 .. 1.06)
    const torso = new THREE.CylinderGeometry(0.185, 0.155, 0.54, 10);
    torso.translate(0, 0.8, 0.0);
    bodyParts.push(prepGeo(torso));

    const shoulders = new THREE.BoxGeometry(0.44, 0.14, 0.2);
    shoulders.translate(0, 1.01, 0.0);
    bodyParts.push(prepGeo(shoulders));

    // Arms resting / clapping forward
    for (const side of [-1, 1]) {
      const upperArm = new THREE.CylinderGeometry(0.048, 0.042, 0.28, 8);
      upperArm.rotateX(0.35);
      upperArm.translate(side * 0.23, 0.88, 0.06);
      bodyParts.push(prepGeo(upperArm));

      const foreArm = new THREE.CylinderGeometry(0.04, 0.034, 0.24, 8);
      foreArm.rotateX(1.15);
      foreArm.translate(side * 0.21, 0.78, 0.2);
      bodyParts.push(prepGeo(foreArm));
    }

    // Neck & Face (y = 1.08 .. 1.32)
    const neck = new THREE.CylinderGeometry(0.048, 0.054, 0.09, 8);
    neck.translate(0, 1.1, 0.01);
    skinParts.push(prepGeo(neck));

    const head = new THREE.SphereGeometry(0.11, 12, 10);
    head.scale(0.9, 1.08, 0.96);
    head.translate(0, 1.22, 0.02);
    skinParts.push(prepGeo(head));

    // Hair Cap covering top & back of head
    const hair = new THREE.SphereGeometry(0.116, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    hair.rotateX(-0.35);
    hair.scale(0.93, 1.08, 0.98);
    hair.translate(0, 1.23, 0.01);
    hairParts.push(prepGeo(hair));

    const scene = new THREE.Scene();
    const bMesh = new THREE.Mesh(mergeGeometries(bodyParts, false), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    bMesh.name = "CrowdBody";
    const sMesh = new THREE.Mesh(mergeGeometries(skinParts, false), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    sMesh.name = "CrowdSkin";
    const hMesh = new THREE.Mesh(mergeGeometries(hairParts, false), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    hMesh.name = "CrowdHair";
    scene.add(bMesh, sMesh, hMesh);
    await exportGlb(scene, "crowd-seated.glb");
  }

  // --- B. Standing Concertgoer (1.74m) + Cheering Variant (with raised arm) ---
  const buildStanding = async (cheering, filename) => {
    const bodyParts = [];
    const skinParts = [];
    const hairParts = [];

    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.CylinderGeometry(0.072, 0.052, 0.84, 8);
      leg.translate(lx, 0.42, 0);
      bodyParts.push(prepGeo(leg));
    }

    const torso = new THREE.CylinderGeometry(0.185, 0.155, 0.58, 10);
    torso.translate(0, 1.13, 0);
    bodyParts.push(prepGeo(torso));

    const shoulders = new THREE.BoxGeometry(0.45, 0.14, 0.2);
    shoulders.translate(0, 1.37, 0);
    bodyParts.push(prepGeo(shoulders));

    for (const side of [-1, 1]) {
      if (cheering && side === 1) {
        // Right arm raised high cheering / holding phone!
        const armUp = new THREE.CylinderGeometry(0.048, 0.042, 0.34, 8);
        armUp.rotateZ(-0.35);
        armUp.rotateX(-0.3);
        armUp.translate(0.28, 1.54, 0.06);
        bodyParts.push(prepGeo(armUp));

        const foreUp = new THREE.CylinderGeometry(0.038, 0.032, 0.28, 8);
        foreUp.rotateZ(0.15);
        foreUp.rotateX(-0.2);
        foreUp.translate(0.32, 1.79, 0.12);
        skinParts.push(prepGeo(foreUp));
      } else {
        const arm = new THREE.CylinderGeometry(0.048, 0.04, 0.52, 8);
        arm.rotateZ(side * 0.1);
        arm.translate(side * 0.25, 1.13, 0.02);
        bodyParts.push(prepGeo(arm));
      }
    }

    const neck = new THREE.CylinderGeometry(0.048, 0.054, 0.09, 8);
    neck.translate(0, 1.47, 0);
    skinParts.push(prepGeo(neck));

    const head = new THREE.SphereGeometry(0.112, 12, 10);
    head.scale(0.92, 1.08, 0.96);
    head.translate(0, 1.61, 0.01);
    skinParts.push(prepGeo(head));

    const hair = new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    hair.rotateX(-0.35);
    hair.scale(0.94, 1.08, 0.98);
    hair.translate(0, 1.62, 0.0);
    hairParts.push(prepGeo(hair));

    const scene = new THREE.Scene();
    const bMesh = new THREE.Mesh(mergeGeometries(bodyParts, false), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    bMesh.name = "CrowdBody";
    const sMesh = new THREE.Mesh(mergeGeometries(skinParts, false), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    sMesh.name = "CrowdSkin";
    const hMesh = new THREE.Mesh(mergeGeometries(hairParts, false), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    hMesh.name = "CrowdHair";
    scene.add(bMesh, sMesh, hMesh);
    await exportGlb(scene, filename);
  };

  await buildStanding(false, "crowd-standing.glb");
  await buildStanding(true, "crowd-cheering.glb");
}

await buildArenaSeatGlb();
await buildFloorPodGlb();
await buildSpeakerArrayGlb();
await buildTrussBayGlb();
await buildStageRigGlb();
await buildCrowdGlbs();
