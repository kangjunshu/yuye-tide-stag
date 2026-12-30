import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import { batchBlossoms } from './blossomBatch';
import * as THREE from 'three';
import {
  createBlossomPetalTexture,
  createCeladonAlbedo,
  createCeladonBump,
  createCeladonRoughness,
  createJadePlaqueTexture,
  createWaveMantleTexture,
} from './textures';

export interface StagPoseState {
  sitBlend: number; // 1 = kneeling serenely, 0 = standing gracefully
  walkPhase: number;
  walkSpeed: number; // 0..1 drives asymmetric 4-beat gait & body sway
  jumpHeight: number;
  headLookYaw: number;
  sniffDip: number;
  blossomBloom: number; // 0.65 budded in Ch 0 -> 1.0 full bloom
  frostCover: number; // 1.0 in Ch 0 -> 0.0 melted in Ch 1..4
  pointerLookX?: number; // subtle alive gaze tracking (-1..1)
  pointerLookY?: number; // subtle alive gaze tracking (-1..1)
}

export interface StagRig {
  root: THREE.Group;
  bodyAnchor: THREE.Group;
  headGroup: THREE.Group;
  pendantPivot: THREE.Group;
  showerPetals: (intensity?: number) => void;
  update: (t: number, dt: number, manualShakeAge: number, pose: StagPoseState) => void;
}

interface FrostSeed {
  home: THREE.Vector3;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  scale: number;
  delay: number;
  onHead: boolean;
}

interface PetalParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  swayPhase: number;
  swayFreq: number;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function buildTaperedTube(
  curve: THREE.CatmullRomCurve3,
  rStart: number,
  rEnd: number,
  tubularSegments = 28,
  radialSegments = 12
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const radius = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);
      v.copy(p).addScaledVector(N, radius * cos).addScaledVector(B, radius * sin);
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildLoftedProfile(
  spinePts: THREE.Vector3[],
  rxList: number[],
  ryList: number[],
  segs = 64,
  ringSegs = 44,
  uvScaleV = 2.2
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(spinePts);

  const sampleProfile = (list: number[], u: number) => {
    const f = u * (list.length - 1);
    const i0 = Math.floor(f);
    const i1 = Math.min(list.length - 1, i0 + 1);
    const t = f - i0;
    const st = t * t * (3 - 2 * t);
    return list[i0] + (list[i1] - list[i0]) * st;
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const right = new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3();
  const up = new THREE.Vector3();
  const pt = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, pt);
    curve.getTangentAt(u, tangent).normalize();
    up.crossVectors(tangent, right).normalize();

    const rx = sampleProfile(rxList, u);
    const ry = sampleProfile(ryList, u);

    for (let j = 0; j <= ringSegs; j++) {
      const th = (j / ringSegs) * Math.PI * 2;
      const sx = Math.cos(th) * rx;
      const sy = Math.sin(th) * ry;
      positions.push(
        pt.x + right.x * sx + up.x * sy,
        pt.y + right.y * sx + up.y * sy,
        pt.z + right.z * sx + up.z * sy
      );
      uvs.push(j / ringSegs, u * uvScaleV);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = (ringSegs + 1) * i + j;
      const b = (ringSegs + 1) * (i + 1) + j;
      const c = (ringSegs + 1) * (i + 1) + (j + 1);
      const d = (ringSegs + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildNotchedSakuraPetalGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-0.044, 0.028, -0.056, 0.088, -0.018, 0.118);
  s.lineTo(0, 0.102); // classic cherry-blossom notch
  s.lineTo(0.018, 0.118);
  s.bezierCurveTo(0.056, 0.088, 0.044, 0.028, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 10);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    pos.setZ(i, px * px * 2.5 + py * py * 0.45);
    // Clean normalized UVs: u = 0..1 across width, v = 0..1 base throat -> notched tip
    uv.setXY(i, clamp01(px / 0.116 + 0.5), clamp01(py / 0.12));
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSakuraBlossom(
  petalGeo: THREE.BufferGeometry,
  petalMat: THREE.Material,
  stamenMat: THREE.Material,
  pearlMat: THREE.Material,
  scale = 1.0
): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(petalGeo, petalMat);
    p.rotation.z = (i * Math.PI * 2) / 5;
    p.rotation.x = 0.34;
    g.add(p);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), stamenMat);
  core.position.z = 0.018;
  g.add(core);

  // Refined 7-stamen golden filament crown with luminous pearl-gold anthers
  const filGeo = new THREE.CylinderGeometry(0.0022, 0.0018, 0.042, 5);
  const antherGeo = new THREE.SphereGeometry(0.0085, 8, 6);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7 + 0.18;
    const rad = i % 2 === 0 ? 0.036 : 0.025;
    const h = i % 2 === 0 ? 0.038 : 0.048;

    const fil = new THREE.Mesh(filGeo, stamenMat);
    fil.position.set(Math.cos(a) * rad * 0.55, Math.sin(a) * rad * 0.55, h * 0.5);
    fil.rotation.x = Math.PI * 0.5 - Math.sin(a) * 0.32;
    fil.rotation.z = -Math.cos(a) * 0.32;
    g.add(fil);

    const anther = new THREE.Mesh(antherGeo, pearlMat);
    anther.position.set(Math.cos(a) * rad, Math.sin(a) * rad, h);
    g.add(anther);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Refined Song Ru-ware celadon porcelain stag sculpture:
 * - Sleeker sculpted deer body & tapered brow-to-muzzle head
 * - Multi-scale ice-crackle + kintsugi albedo/bump/roughness glaze material with satin sheen
 * - Visible deep-indigo gold-wave Seigaiha flank mantle & gold-tasseled jade plaques
 * - Properly proportioned tapered legs with asymmetric natural 4-beat quadruped walk gait
 * - 22 notched 5-petal sakura blossoms on gilded antlers + 140-petal wind-flutter crown fall
 */
export function buildCeladonStag(): StagRig {
  const root = new THREE.Group();
  const bodyAnchor = new THREE.Group();
  root.add(bodyAnchor);

  const albedo = createCeladonAlbedo();
  const bump = createCeladonBump();
  const roughnessMap = createCeladonRoughness();
  const mantleTex = createWaveMantleTexture();

  const celadonMat = new THREE.MeshPhysicalMaterial({
    color: 0xd2f2ea,
    map: albedo,
    bumpMap: bump,
    bumpScale: 0.036,
    roughness: 0.22,
    roughnessMap,
    metalness: 0.03,
    clearcoat: 0.92,
    clearcoatRoughness: 0.145,
    sheen: 0.44,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0xd2f4ec),
    ior: 1.54,
    reflectivity: 0.78,
    iridescence: 0.07,
    iridescenceIOR: 1.38,
  });

  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xd8d6dc, roughness: 0.38 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0ca6e, roughness: 0.2, metalness: 0.92 });
  const darkGlazeMat = new THREE.MeshStandardMaterial({ color: 0x132840, roughness: 0.2, metalness: 0.14 });
  const indigoTrimMat = new THREE.MeshStandardMaterial({ color: 0x122c4c, roughness: 0.46, metalness: 0.22 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x9ecae6, roughness: 0.32, metalness: 0.48 });
  const jadeMat = new THREE.MeshPhysicalMaterial({
    color: 0x56d4c7,
    roughness: 0.09,
    metalness: 0.08,
    clearcoat: 1.0,
    transmission: 0.38,
    thickness: 0.35,
  });

  // ---- Sleeker Sculpted Lofted Body (static matrix frozen for zero per-frame recomputation) ----
  const bodySpine = [
    new THREE.Vector3(0, 0.56, -1.24),
    new THREE.Vector3(0, 0.62, -0.78),
    new THREE.Vector3(0, 0.71, -0.22),
    new THREE.Vector3(0, 0.86, 0.24),
    new THREE.Vector3(0, 1.38, 0.34),
    new THREE.Vector3(0, 1.88, 0.29),
    new THREE.Vector3(0, 2.32, 0.23),
  ];
  const bodyRx = [0.20, 0.54, 0.56, 0.54, 0.34, 0.23, 0.20];
  const bodyRy = [0.19, 0.52, 0.55, 0.58, 0.38, 0.25, 0.21];
  const sculpted: [string,THREE.Mesh][]=[];
  const bodyMesh = new THREE.Mesh(buildLoftedProfile(bodySpine, bodyRx, bodyRy, 64, 44, 2.2), celadonMat);
  bodyMesh.matrixAutoUpdate = false;
  bodyMesh.updateMatrix();
  bodyAnchor.add(bodyMesh);

  // ---- Properly Proportioned Tapered Porcelain Legs ----
  const buildLeg = (x: number, z: number) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.58, z);

    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), celadonMat);
    hip.add(socket);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.075, 0.44, 16), celadonMat);
    upper.position.y = -0.21;
    hip.add(upper);sculpted.push([z>0?'Shoulder':'Haunch',upper]);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const jointBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), celadonMat);
    knee.add(jointBall);

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.44, 14), celadonMat);
    lower.position.y = -0.22;
    knee.add(lower);sculpted.push(['Shank',lower]);

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 20), goldMat);
    anklet.position.y = -0.40;
    anklet.rotation.x = Math.PI * 0.5;
    knee.add(anklet);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.08, 14), darkGlazeMat);
    hoof.position.y = -0.46;
    knee.add(hoof);sculpted.push(['Hoof',hoof]);

    bodyAnchor.add(hip);
    return { hip, knee };
  };

  const legFL = buildLeg(-0.28, 0.28);
  const legFR = buildLeg(0.28, 0.28);
  const legBL = buildLeg(-0.30, -0.78);
  const legBR = buildLeg(0.30, -0.78);

  // Graceful curved tail pivot for gentle sway
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.68, -1.16);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.0),
    new THREE.Vector3(0, 0.24, -0.18),
    new THREE.Vector3(0, 0.44, -0.10),
  ]);
  tailPivot.add(new THREE.Mesh(buildTaperedTube(tailCurve, 0.145, 0.058, 18, 14), celadonMat));
  bodyAnchor.add(tailPivot);

  // ---- Sculpted Deer Head (Seamless Neck-to-Skull Blend + Tapered Muzzle) ----
  const neckBlend = new THREE.Mesh(new THREE.SphereGeometry(0.225, 24, 18), celadonMat);
  neckBlend.position.set(0, 2.28, 0.22);
  bodyAnchor.add(neckBlend);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.18, 0.22);
  bodyAnchor.add(headGroup);

  const headSpine = [
    new THREE.Vector3(0, 0.14, -0.18),
    new THREE.Vector3(0, 0.22, -0.02),
    new THREE.Vector3(0, 0.24, 0.20),
    new THREE.Vector3(0, 0.19, 0.43),
    new THREE.Vector3(0, 0.14, 0.62),
  ];
  const headRx = [0.185, 0.275, 0.255, 0.155, 0.095];
  const headRy = [0.19, 0.285, 0.24, 0.145, 0.09];
  const mask=new THREE.Mesh(buildLoftedProfile(headSpine,headRx,headRy,36,28,1),celadonMat);
  headGroup.add(mask);sculpted.push(['Porcelain',bodyMesh],['Mask',mask]);

  // Soft chin cap
  const chinCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 14), celadonMat);
  chinCap.position.set(0, 0.13, 0.60);
  headGroup.add(chinCap);
  // The original procedural cast stays available if the GLB is offline.
  new GLTFLoader().load('./celadon.glb',({scene})=>{
    const pieces=sculpted.map(([name])=>(scene.getObjectByName(name) as THREE.Mesh)?.geometry);
    if(pieces.some(g=>!g))return;
    sculpted.forEach(([,mesh],i)=>{
      mesh.geometry.dispose();mesh.geometry=pieces[i];
      mesh.position.set(0,0,0);mesh.updateMatrix();
    });
    chinCap.visible=false;root.userData.sculpt='celadon';
  },undefined,()=>{root.userData.sculpt='fallback'});


  // Sculpted dark-glazed nose tip
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 14), darkGlazeMat);
  nose.scale.set(1.22, 0.72, 0.85);
  nose.position.set(0, 0.155, 0.675);
  headGroup.add(nose);

  // Gilded crescent brow mark
  const browMark = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 8, 20, Math.PI), goldMat);
  browMark.position.set(0, 0.44, 0.31);
  browMark.rotation.set(-0.62, 0, Math.PI);
  headGroup.add(browMark);

  // Serene curved crescent eyes with subtle golden starlight catchlights
  const starDotMat = new THREE.MeshBasicMaterial({ color: 0xffeeb0 });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 10, 24, Math.PI * 0.82), darkGlazeMat);
    eye.position.set(side * 0.245, 0.23, 0.20);
    eye.rotation.set(0.18, side * 1.18, Math.PI * 1.12);
    headGroup.add(eye);
    const lid=new THREE.Mesh(new THREE.TorusGeometry(.065,.004,8,32,Math.PI*.87),goldMat);
    lid.position.copy(eye.position); lid.position.y-=.008;lid.rotation.copy(eye.rotation);headGroup.add(lid);

    const catchDot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), starDotMat);
    catchDot.position.set(side * 0.268, 0.248, 0.23);
    headGroup.add(catchDot);
  });

  // Concave sculpted leaf-shaped deer ears
  const buildEar = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.20, 0.40, -0.06);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.175, 28, 20), celadonMat);
    outer.scale.set(1.66, 0.32, 0.64);
    outer.position.set(side * 0.23, 0.09, -0.04);
    outer.rotation.z = side * 0.46;
    outer.rotation.y = side * -0.28;
    pivot.add(outer);

    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.128, 20, 14), innerEarMat);
    inner.scale.set(1.52, 0.16, 0.45);
    inner.position.set(side * 0.23, 0.08, 0.018);
    inner.rotation.z = side * 0.46;
    inner.rotation.y = side * -0.28;
    pivot.add(inner);

    headGroup.add(pivot);
    return pivot;
  };
  const leftEar = buildEar(-1);
  const rightEar = buildEar(1);

  // ---- 24K Gilded Branching Antlers & 22 Spotted Watercolor 5-Petal Sakura Blossoms ----
  const notchedPetalGeo = buildNotchedSakuraPetalGeo();
  const pinkTex = createBlossomPetalTexture('pink');
  const blushTex = createBlossomPetalTexture('blush');
  const moonTex = createBlossomPetalTexture('moon');

  const pinkPetalMat = new THREE.MeshStandardMaterial({
    map: pinkTex,
    emissive: 0xff6b94,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const blushPetalMat = new THREE.MeshStandardMaterial({
    map: blushTex,
    emissive: 0xffa6be,
    emissiveIntensity: 0.2,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const moonPetalMat = new THREE.MeshStandardMaterial({
    map: moonTex,
    emissive: 0xffe4aa,
    emissiveIntensity: 0.22,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const pearlAntherMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const flowerMats = [pinkPetalMat, blushPetalMat, moonPetalMat];

  const flowerGroups: THREE.Group[] = [];
  const blossomAnchors: THREE.Vector3[] = [];
  const blossomBaseScales: number[] = [];
  const blossomBaseRots: THREE.Euler[] = [];

  const addAntler = (side: -1 | 1) => {
    const main = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.12, 0.45, -0.02),
      new THREE.Vector3(side * 0.35, 0.80, -0.14),
      new THREE.Vector3(side * 0.56, 1.28, -0.06),
      new THREE.Vector3(side * 0.64, 1.72, 0.10),
    ]);
    headGroup.add(new THREE.Mesh(buildTaperedTube(main, 0.048, 0.011, 30, 12), goldMat));

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.016, 10, 20), goldMat);
    baseRing.position.set(side * 0.12, 0.46, -0.02);
    baseRing.rotation.x = Math.PI * 0.46;
    baseRing.rotation.y = side * -0.35;
    headGroup.add(baseRing);

    const tine1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.30, 0.76, -0.12),
      new THREE.Vector3(side * 0.19, 1.04, 0.18),
      new THREE.Vector3(side * 0.13, 1.35, 0.32),
    ]);
    headGroup.add(new THREE.Mesh(buildTaperedTube(tine1, 0.030, 0.009, 20, 10), goldMat));

    const tine2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.47, 1.12, -0.10),
      new THREE.Vector3(side * 0.79, 1.32, -0.18),
      new THREE.Vector3(side * 0.96, 1.58, -0.11),
    ]);
    headGroup.add(new THREE.Mesh(buildTaperedTube(tine2, 0.028, 0.009, 20, 10), goldMat));

    const tine3 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.56, 1.36, -0.02),
      new THREE.Vector3(side * 0.34, 1.63, -0.06),
    ]);
    headGroup.add(new THREE.Mesh(buildTaperedTube(tine3, 0.022, 0.008, 14, 10), goldMat));

    // 11 blossoms per side = 22 total crown blossoms
    const budSpecs: Array<{ p: [number, number, number]; s: number; rot: [number, number, number] }> = [
      { p: [side * 0.64, 1.72, 0.10], s: 1.18, rot: [0.22, side * 0.45, 0.1] },
      { p: [side * 0.13, 1.35, 0.32], s: 1.08, rot: [0.12, side * 0.28, -0.2] },
      { p: [side * 0.96, 1.58, -0.11], s: 1.12, rot: [0.16, side * 0.82, 0.28] },
      { p: [side * 0.34, 1.63, -0.06], s: 0.98, rot: [-0.18, side * 0.4, 0.1] },
      { p: [side * 0.56, 1.24, -0.06], s: 0.96, rot: [0.3, side * 0.88, 0.2] },
      { p: [side * 0.77, 1.32, -0.15], s: 0.88, rot: [0.1, side * 1.08, -0.12] },
      { p: [side * 0.27, 0.92, 0.06], s: 0.84, rot: [0.2, side * 0.62, 0.22] },
      { p: [side * 0.48, 1.50, 0.04], s: 0.82, rot: [0.26, side * 0.35, -0.15] },
      { p: [side * 0.62, 1.48, -0.04], s: 0.86, rot: [-0.1, side * 0.7, 0.18] },
      { p: [side * 0.17, 1.15, 0.24], s: 0.78, rot: [0.18, side * 0.2, 0.14] },
      { p: [side * 0.86, 1.44, -0.14], s: 0.84, rot: [0.24, side * 0.92, -0.08] },
    ];
    budSpecs.forEach(({ p, s, rot }, idx) => {
      const f = buildSakuraBlossom(notchedPetalGeo, flowerMats[(idx + (side > 0 ? 1 : 0)) % 3], goldMat, pearlAntherMat, s);
      f.position.set(...p);
      f.rotation.set(...rot);
      headGroup.add(f);
      flowerGroups.push(f);
      blossomAnchors.push(new THREE.Vector3(...p));
      blossomBaseScales.push(s);
      blossomBaseRots.push(new THREE.Euler(...rot));
    });
  };
  addAntler(-1);
  addAntler(1);
  const syncCrown = batchBlossoms(headGroup, flowerGroups, true);

  // ---- 36 Delicate Floating Golden-Blush Crown Pollen & Dew Micro-Sparks ----
  const dewCount = 36;
  const dewPos = new Float32Array(dewCount * 3);
  const dewSeed = new Float32Array(dewCount * 3);
  const dr = seededRand(1618);
  for (let i = 0; i < dewCount; i++) {
    const a = blossomAnchors[i % blossomAnchors.length];
    dewPos[i * 3] = a.x + (dr() - 0.5) * 0.28;
    dewPos[i * 3 + 1] = a.y + (dr() - 0.5) * 0.24;
    dewPos[i * 3 + 2] = a.z + (dr() - 0.5) * 0.24;
    dewSeed[i * 3] = dr() * Math.PI * 2;
    dewSeed[i * 3 + 1] = 0.8 + dr() * 1.4;
    dewSeed[i * 3 + 2] = 0.5 + dr() * 0.8;
  }
  const dewGeo = new THREE.BufferGeometry();
  dewGeo.setAttribute('position', new THREE.BufferAttribute(dewPos, 3));
  dewGeo.setAttribute('aSeed', new THREE.BufferAttribute(dewSeed, 3));
  const dewUniforms = {
    uTime: { value: 0 },
    uBloom: { value: 0.7 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };
  const dewPoints = new THREE.Points(
    dewGeo,
    new THREE.ShaderMaterial({
      uniforms: dewUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vTwinkle;
        varying float vTone;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.9 * aSeed.z + aSeed.x) * 0.06;
          p.x += cos(uTime * 0.7 * aSeed.z + aSeed.x * 1.3) * 0.04;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (2.8 + aSeed.y * 2.4) * uPixelRatio * (5.2 / max(1.8, -mv.z));
          vTwinkle = 0.45 + 0.55 * sin(uTime * (1.8 + aSeed.y) + aSeed.x);
          vTone = fract(aSeed.x);
        }
      `,
      fragmentShader: `
        uniform float uBloom;
        varying float vTwinkle;
        varying float vTone;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          if (r > 1.0) discard;
          float glow = exp(-r * r * 5.0);
          vec3 col = mix(vec3(1.0, 0.9, 0.65), vec3(1.0, 0.82, 0.88), vTone);
          float a = glow * vTwinkle * 0.75 * uBloom;
          gl_FragColor = vec4(col * a, a);
        }
      `,
    })
  );
  headGroup.add(dewPoints);

  // ---- Collar Ribbon & Celadon Jade Teardrop Pendant (hugs neck snugly) ----
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 14, 52), collarMat);
  collarRing.position.set(0, 1.66, 0.32);
  collarRing.rotation.set(Math.PI * 0.48, 0, 0);
  collarRing.scale.set(0.98, 1.12, 1.0);
  bodyAnchor.add(collarRing);

  const pendantPivot = new THREE.Group();
  pendantPivot.position.set(0, 1.59, 0.62);
  bodyAnchor.add(pendantPivot);

  pendantPivot.add(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 8, 16), goldMat));
  const dropGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.008, 0),
    new THREE.Vector2(0.052, -0.085),
    new THREE.Vector2(0.11, -0.22),
    new THREE.Vector2(0.082, -0.31),
    new THREE.Vector2(0.0, -0.34),
  ], 28);
  const drop = new THREE.Mesh(dropGeo, jadeMat);
  drop.position.y = -0.02;
  pendantPivot.add(drop);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.052, 20), goldMat);
  cap.position.y = -0.062;
  pendantPivot.add(cap);

  // ---- Visible Deep-Indigo Gold-Wave Saddle Mantle Symmetrically Draped Over Back & Both Flanks ----
  const mantleGeo = new THREE.CylinderGeometry(0.575, 0.565, 1.04, 40, 1, true, -Math.PI * 0.46, Math.PI * 0.92);
  const mantle = new THREE.Mesh(
    mantleGeo,
    new THREE.MeshStandardMaterial({
      map: mantleTex,
      roughness: 0.42,
      metalness: 0.28,
      side: THREE.DoubleSide,
    })
  );
  mantle.position.set(0, 0.72, -0.44);
  mantle.rotation.set(-Math.PI * 0.5, 0, 0);
  mantle.scale.set(1.03, 1.0, 1.04);
  bodyAnchor.add(mantle);

  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.18, 1.32, 0.10),
      new THREE.Vector3(side * 0.46, 1.00, -0.06),
      new THREE.Vector3(side * 0.58, 0.68, -0.42),
      new THREE.Vector3(side * 0.52, 0.58, -0.82),
      new THREE.Vector3(side * 0.22, 0.74, -1.10),
    ]);
    bodyAnchor.add(new THREE.Mesh(buildTaperedTube(curve, 0.028, 0.020, 28, 10), indigoTrimMat));
  });

  // ---- Gold-Tasseled Jade Plaques:「风」「潮」「明」 ----
  const jadeChars = ['风', '潮', '明'];
  const plaqueArc: Array<{ p: [number, number, number]; rotY: number; rotX: number }> = [
    { p: [0.55, 0.96, 0.0], rotY: 1.16, rotX: -0.04 },
    { p: [0.62, 0.70, -0.36], rotY: 1.48, rotX: 0.0 },
    { p: [0.55, 0.60, -0.78], rotY: 1.84, rotX: 0.04 },
  ];
  const tassels: THREE.Group[] = [];

  [-1, 1].forEach((side) => {
    plaqueArc.forEach(({ p, rotY, rotX }, i) => {
      const med = new THREE.Group();
      med.position.set(side * p[0], p[1], p[2]);
      med.rotation.set(rotX, side * rotY, 0);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.052, 36), goldMat);
      rim.rotation.x = Math.PI / 2;
      med.add(rim);

      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.155, 36),
        new THREE.MeshPhysicalMaterial({
          map: createJadePlaqueTexture(jadeChars[i]),
          roughness: 0.14,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
        })
      );
      face.position.z = 0.029;
      med.add(face);

      const tasselPivot = new THREE.Group();
      tasselPivot.position.set(0, -0.17, 0.01);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.085, 6), goldMat);
      cord.position.y = -0.04;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), jadeMat);
      bead.position.y = -0.085;
      const fringe = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.13, 10), goldMat);
      fringe.position.y = -0.16;
      tasselPivot.add(cord, bead, fringe);
      med.add(tasselPivot);
      tassels.push(tasselPivot);

      bodyAnchor.add(med);
    });
  });

  // ---- Frost Crystals Bursting on Antler Shake ----
  const rand = seededRand(2027);
  const frostCount = 280;
  const frostGeo = new THREE.OctahedronGeometry(0.044, 0);
  const frostMat = new THREE.MeshStandardMaterial({ color: 0xeef8ff, roughness: 0.36, metalness: 0.12 });
  const frostMesh = new THREE.InstancedMesh(frostGeo, frostMat, frostCount);
  const frostSeeds: FrostSeed[] = [];

  for (let i = 0; i < frostCount; i++) {
    const onHead = i < 140;
    const home = onHead
      ? new THREE.Vector3((rand() < 0.5 ? -1 : 1) * (0.14 + rand() * 0.66), 0.56 + rand() * 1.05, (rand() - 0.5) * 0.34)
      : new THREE.Vector3(Math.sin((rand() - 0.5) * 1.4) * 0.54, 1.06 + rand() * 0.32, -0.4 + (rand() * 1.1 - 0.35) * 0.58);
    const dir = home.clone().normalize().add(new THREE.Vector3((rand() - 0.5) * 1.3, 0.45 + rand() * 0.85, (rand() - 0.5) * 1.1));
    frostSeeds.push({
      home,
      vel: dir.multiplyScalar(1.2 + rand() * 2.0),
      rotSpeed: new THREE.Vector3(rand() * 5, rand() * 5, rand() * 5),
      scale: 0.42 + rand() * 0.82,
      delay: rand() * 0.35,
      onHead,
    });
  }
  bodyAnchor.add(frostMesh);

  // ---- 140 Instanced Notched Sakura Petals Falling From Antler Crown ----
  const petalCount = 140;
  const petalMat = new THREE.MeshStandardMaterial({
    map: blushTex,
    emissive: 0xff7da0,
    emissiveIntensity: 0.28,
    roughness: 0.32,
    side: THREE.DoubleSide,
  });
  const petalInst = new THREE.InstancedMesh(notchedPetalGeo, petalMat, petalCount);
  const palette = [new THREE.Color(0xff94b4), new THREE.Color(0xffcadb), new THREE.Color(0xfff5ec)];
  for (let i = 0; i < petalCount; i++) {
    petalInst.setColorAt(i, palette[i % 3]);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;

  const petals: PetalParticle[] = Array.from({ length: petalCount }, () => ({
    active: false,
    pos: new THREE.Vector3(0, -100, 0),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(),
    rotVel: new THREE.Vector3(),
    age: 0,
    life: 4.0,
    scale: 1,
    swayPhase: Math.random() * Math.PI * 2,
    swayFreq: 1.5 + Math.random() * 1.8,
  }));
  bodyAnchor.add(petalInst);

  let blossomShakeAge = -1;
  let activePetals = 0;
  const spawnTmp = new THREE.Vector3();

  const showerPetals = (intensity = 1.0) => {
    const toSpawn = Math.round(clamp01(intensity * 0.72) * 44) + 12;
    let spawned = 0;
    blossomShakeAge = 0;

    for (const p of petals) {
      if (!p.active && spawned < toSpawn) {
        const anchor = blossomAnchors[Math.floor(Math.random() * blossomAnchors.length)];
        spawnTmp.copy(anchor).applyEuler(headGroup.rotation).add(headGroup.position);
        p.active = true;
        activePetals++;
        p.age = 0;
        p.life = 3.6 + Math.random() * 2.1;
        p.pos.set(
          spawnTmp.x + (Math.random() - 0.5) * 0.16,
          spawnTmp.y + (Math.random() - 0.5) * 0.12,
          spawnTmp.z + (Math.random() - 0.5) * 0.16
        );
        p.vel.set(
          (Math.random() - 0.5) * 1.35 * intensity,
          (0.18 + Math.random() * 0.55) * intensity,
          (Math.random() - 0.5) * 0.95 * intensity
        );
        p.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        p.rotVel.set(
          (Math.random() - 0.5) * 3.8,
          (Math.random() - 0.5) * 3.8,
          (Math.random() - 0.5) * 3.8
        );
        p.scale = 1.15 + Math.random() * 1.1;
        p.swayPhase = Math.random() * Math.PI * 2;
        p.swayFreq = 1.6 + Math.random() * 1.6;
        spawned++;
      }
    }
    if (activePetals > 0) petalInst.visible = true;
  };

  let smoothWalkSpeed = 0;
  let ambientPetalTimer = 0;
  const dummy = new THREE.Object3D();
  const tmpVec = new THREE.Vector3();
  const frostCol = new THREE.Color(0x9ecae6);
  const amberCol = new THREE.Color(0xebb44c);

  const update = (t: number, dt: number, manualShakeAge: number, pose: StagPoseState) => {
    const manEnv = manualShakeAge >= 0 && manualShakeAge < 1.15 ? Math.sin((manualShakeAge / 1.15) * Math.PI) : 0;

    if (blossomShakeAge >= 0) {
      blossomShakeAge += dt;
      if (blossomShakeAge > 0.95) blossomShakeAge = -1;
    }
    const crownFlutter = blossomShakeAge >= 0 ? Math.sin(blossomShakeAge * 36) * (1 - blossomShakeAge / 0.95) : 0;

    // Smoothly damp walk speed for organic start/stop momentum
    smoothWalkSpeed += (pose.walkSpeed - smoothWalkSpeed) * Math.min(1, dt * 6.0);
    const standAmt = 1 - pose.sitBlend;

    // Grounded body elevation: standing hooves kiss y = -2.72; kneeling sits cleanly on frost
    const bodyBaseY = standAmt * 0.36 + pose.sitBlend * -0.10;
    const walkBob = (Math.sin(pose.walkPhase * 2) * 0.032 + Math.cos(pose.walkPhase) * 0.014) * smoothWalkSpeed * standAmt;
    const breathe = Math.sin(t * 1.35) * 0.014;
    bodyAnchor.position.y = bodyBaseY + walkBob + breathe + pose.jumpHeight;

    // Subtle organic roll & pitch counter-motion
    bodyAnchor.rotation.z = Math.sin(pose.walkPhase) * 0.022 * smoothWalkSpeed * standAmt;
    bodyAnchor.rotation.x = Math.cos(pose.walkPhase * 2) * 0.016 * smoothWalkSpeed * standAmt - pose.jumpHeight * 0.14;

    // Natural asymmetric 4-beat quadruped walk gait: stance (0..0.60) & graceful tucked swing (0.60..1.0)
    const applyLeg = (
      leg: { hip: THREE.Group; knee: THREE.Group },
      phaseOffset: number,
      isFront: boolean
    ) => {
      const raw = (pose.walkPhase + phaseOffset) / (Math.PI * 2);
      const u = ((raw % 1) + 1) % 1;
      let walkHip = 0;
      let walkKnee = 0;

      if (u < 0.60) {
        // Stance: smooth steady sweep backward supporting body weight
        const st = u / 0.60;
        walkHip = (0.36 - st * 0.72) * smoothWalkSpeed;
        walkKnee = (isFront ? 0.06 : -0.05) * Math.sin(st * Math.PI) * smoothWalkSpeed;
      } else {
        // Swing: graceful forward arc with soft tucked knee lift
        const sw = (u - 0.60) / 0.40;
        const easeSw = sw * sw * (3 - 2 * sw);
        walkHip = (-0.36 + easeSw * 0.72) * smoothWalkSpeed;
        walkKnee = Math.pow(Math.sin(sw * Math.PI), 1.35) * (isFront ? 0.88 : -0.68) * smoothWalkSpeed;
      }

      const sitHip = isFront ? -1.16 : 1.06;
      const sitKnee = isFront ? 1.88 : -1.56;
      leg.hip.rotation.x = walkHip * standAmt + sitHip * pose.sitBlend;
      leg.knee.rotation.x = walkKnee * standAmt + sitKnee * pose.sitBlend;
    };

    applyLeg(legBL, 0, false);
    applyLeg(legFL, Math.PI * 0.5, true);
    applyLeg(legBR, Math.PI, false);
    applyLeg(legFR, Math.PI * 1.5, true);

    // Gentle tail sway
    tailPivot.rotation.y = Math.sin(t * 1.8) * 0.09 + Math.sin(pose.walkPhase) * 0.14 * smoothWalkSpeed;
    tailPivot.rotation.x = Math.cos(t * 1.2) * 0.04;

    // Head look, alive cursor gaze tracking, delayed walk nod & joyful shake
    const shakeFreq = manualShakeAge * 24;
    const headNod = Math.sin(pose.walkPhase - 0.5) * 0.055 * smoothWalkSpeed;
    const pLookX = (pose.pointerLookX ?? 0) * 0.18;
    const pLookY = (pose.pointerLookY ?? 0) * -0.10;
    headGroup.rotation.y =
      pose.headLookYaw + pLookX + Math.sin(t * 0.42) * 0.055 + Math.sin(shakeFreq) * manEnv * 0.30;
    headGroup.rotation.z = Math.cos(shakeFreq * 1.1) * manEnv * 0.12 + crownFlutter * 0.025;
    headGroup.rotation.x =
      pose.sniffDip * 0.42 + pLookY - 0.03 + Math.cos(t * 0.55) * 0.03 + headNod;

    leftEar.rotation.z = 0.04 + Math.sin(shakeFreq - 0.5) * manEnv * 0.36 + Math.sin(t * 2.1) * 0.02;
    rightEar.rotation.z = -0.04 + Math.sin(shakeFreq + 0.5) * manEnv * 0.36 - Math.sin(t * 2.1 + 0.4) * 0.02;

    const swingBase = Math.sin(pose.walkPhase) * 0.09 * smoothWalkSpeed;
    pendantPivot.rotation.z = Math.sin(t * 1.35) * 0.05 + Math.sin(shakeFreq * 1.2) * manEnv * 0.40 + swingBase;
    tassels.forEach((ts, idx) => {
      ts.rotation.z = Math.sin(t * 1.7 + idx * 0.9) * 0.075 + Math.sin(shakeFreq + idx) * manEnv * 0.24 + swingBase * 0.8;
    });

    // Collar smoothly warms from frost silver-blue to amber gold as blossoms bloom
    const goldBlend = clamp01((pose.blossomBloom - 0.65) / 0.35);
    collarMat.color.copy(frostCol).lerp(amberCol, goldBlend);

    // 22 Crown Sakura Blossoms + golden dew micro-sparks + gentle ambient single-petal drift
    dewUniforms.uTime.value = t;
    dewUniforms.uBloom.value = clamp01(pose.blossomBloom);

    ambientPetalTimer += dt;
    if (pose.blossomBloom > 0.72 && activePetals < 18 && ambientPetalTimer >= 2.4) {
      ambientPetalTimer = 0;
      const idle = petals.find((p) => !p.active);
      if (idle) {
        const anchor = blossomAnchors[Math.floor(Math.random() * blossomAnchors.length)];
        spawnTmp.copy(anchor).applyEuler(headGroup.rotation).add(headGroup.position);
        idle.active = true;
        activePetals++;
        idle.age = 0;
        idle.life = 4.5 + Math.random() * 1.8;
        idle.pos.copy(spawnTmp);
        idle.vel.set((Math.random() - 0.5) * 0.45, -0.18 - Math.random() * 0.14, (Math.random() - 0.5) * 0.32);
        idle.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        idle.rotVel.set((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4);
        idle.scale = 1.05 + Math.random() * 0.75;
        idle.swayPhase = Math.random() * Math.PI * 2;
        idle.swayFreq = 1.4 + Math.random() * 1.4;
        petalInst.visible = true;
      }
    }

    flowerGroups.forEach((f, idx) => {
      const breatheF = 1 + Math.sin(t * 1.65 + idx * 0.7) * 0.045;
      const targetScale = blossomBaseScales[idx] * pose.blossomBloom * breatheF;
      f.scale.setScalar(Math.max(0.05, targetScale));
      const baseRot = blossomBaseRots[idx];
      f.rotation.set(
        baseRot.x + crownFlutter * 0.14 * Math.sin(idx * 1.7),
        baseRot.y + crownFlutter * 0.08 * Math.cos(idx * 1.3),
        baseRot.z + Math.sin(t * 0.7 + idx) * 0.07 + crownFlutter * 0.22
      );
    });

    syncCrown();
    // Skip all 280 frost matrix updates completely when melted!
    const frostVis = pose.frostCover * (1 - manEnv * 0.75);
    if (frostVis < 0.04) {
      frostMesh.visible = false;
    } else {
      frostMesh.visible = true;
      for (let i = 0; i < frostCount; i++) {
        const f = frostSeeds[i];
        if (f.onHead) tmpVec.copy(f.home).applyEuler(headGroup.rotation).add(headGroup.position);
        else tmpVec.copy(f.home);
        if (manEnv > 0.02) {
          tmpVec.addScaledVector(f.vel, manEnv * 0.36);
        }
        dummy.position.copy(tmpVec);
        dummy.rotation.set(i * 0.4 + t * 0.2, i * 0.8, 0);
        dummy.scale.setScalar(f.scale * frostVis);
        dummy.updateMatrix();
        frostMesh.setMatrixAt(i, dummy.matrix);
      }
      frostMesh.instanceMatrix.needsUpdate = true;
    }

    // Skip all 140 petal matrix updates & GPU uploads when idle!
    if (activePetals <= 0) {
      petalInst.visible = false;
    } else {
      petalInst.visible = true;
      let aliveCount = 0;
      for (let i = 0; i < petalCount; i++) {
        const p = petals[i];
        if (!p.active) {
          dummy.position.set(0, -100, 0);
          dummy.scale.setScalar(0.0001);
        } else {
          p.age += dt;
          const groundFloor = -bodyAnchor.position.y - 0.02;
          if (p.age >= p.life || p.pos.y < groundFloor - 0.08) {
            p.active = false;
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.0001);
          } else {
            aliveCount++;
            p.vel.y = Math.max(-0.78, p.vel.y - dt * 0.36);
            p.vel.x *= Math.max(0.92, 1 - dt * 0.45);
            p.vel.z *= Math.max(0.92, 1 - dt * 0.45);

            const windX = Math.sin(t * p.swayFreq + p.swayPhase) * 0.46 - 0.14;
            const windZ = Math.cos(t * p.swayFreq * 0.8 + p.swayPhase) * 0.24;
            p.pos.x += (p.vel.x + windX) * dt;
            p.pos.y += p.vel.y * dt;
            p.pos.z += (p.vel.z + windZ) * dt;

            p.rot.x += p.rotVel.x * dt;
            p.rot.y += p.rotVel.y * dt;
            p.rot.z += p.rotVel.z * dt;

            const fadeTail = 1 - Math.max(0, (p.age - p.life * 0.68) / (p.life * 0.32));
            dummy.position.copy(p.pos);
            dummy.rotation.copy(p.rot);
            dummy.scale.setScalar(p.scale * fadeTail);
          }
        }
        dummy.updateMatrix();
        petalInst.setMatrixAt(i, dummy.matrix);
      }
      activePetals = aliveCount;
      petalInst.instanceMatrix.needsUpdate = true;
    }
  };

  update(1.0, 0.016, -1, {
    sitBlend: 1,
    walkPhase: 0,
    walkSpeed: 0,
    jumpHeight: 0,
    headLookYaw: 0,
    sniffDip: 0,
    blossomBloom: 0.65,
    frostCover: 1,
  });

  return { root, bodyAnchor, headGroup, pendantPivot, showerPetals, update };
}
