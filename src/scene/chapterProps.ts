import { batchBlossoms } from './blossomBatch';
import * as THREE from 'three';
import { createBlossomPetalTexture } from './textures';

export interface ChapterProps {
  root: THREE.Group;
  windChimeGroup: THREE.Group;
  moonGateGroup: THREE.Group;
  boughGroup: THREE.Group;
  steppingPathGroup: THREE.Group;
  ringChime: () => void;
  pulseGate: () => void;
  shakeBough: (intensity?: number) => void;
  update: (
    clock: number,
    dt: number,
    weights: number[],
    isNarrow: boolean,
    pointerNDC: THREE.Vector2,
    camera: THREE.PerspectiveCamera,
    bufferHeight: number
  ) => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildTaperedTube(
  curve: THREE.CatmullRomCurve3,
  rStart: number,
  rEnd: number,
  tubularSegments = 24,
  radialSegments = 10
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
      const th = (j / radialSegments) * Math.PI * 2;
      v.copy(p).addScaledVector(N, radius * -Math.cos(th)).addScaledVector(B, radius * Math.sin(th));
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radialSegments, t);
    }
  }
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = b + 1;
      const d = a + 1;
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

function buildNotchedPetalGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-0.044, 0.028, -0.056, 0.088, -0.018, 0.118);
  s.lineTo(0, 0.102);
  s.lineTo(0.018, 0.118);
  s.bezierCurveTo(0.056, 0.088, 0.044, 0.028, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    pos.setZ(i, px * px * 2.2 + py * py * 0.4);
    uv.setXY(i, Math.max(0, Math.min(1, px / 0.116 + 0.5)), Math.max(0, Math.min(1, py / 0.12)));
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCuppedBlossom(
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
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), stamenMat);
  core.position.z = 0.016;
  g.add(core);
  // Delicate 6-pearl gold stamen anthers matching the stag's antlers
  const antherGeo = new THREE.SphereGeometry(0.0085, 6, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.25;
    const d = new THREE.Mesh(antherGeo, pearlMat);
    d.position.set(Math.cos(a) * 0.032, Math.sin(a) * 0.032, 0.034);
    g.add(d);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Builds a clean single-mesh 6-petal open cupped lotus blossom geometry for GPU instancing */
function buildLotusCupGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const petalCount = 6;
  const rings = 5;
  const segsU = 4;

  const addPetal = (angle: number, tilt: number, len: number, maxW: number, yOff: number) => {
    const baseVertex = positions.length / 3;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    for (let iv = 0; iv <= rings; iv++) {
      const v = iv / rings;
      const width = Math.sin(Math.pow(v, 0.72) * Math.PI) * maxW;
      const radial = 0.055 + v * len * Math.sin(tilt) - Math.pow(v, 2.2) * 0.03;
      const height = yOff + v * len * Math.cos(tilt) + Math.sin(v * Math.PI) * 0.02;

      for (let iu = 0; iu <= segsU; iu++) {
        const u = iu / segsU;
        const side = (u - 0.5) * 2;
        const localW = side * width;
        const cup = (1 - side * side) * 0.022 * Math.sin(v * Math.PI);
        const r = radial + cup;
        positions.push(cosA * r - sinA * localW, height, sinA * r + cosA * localW);
        uvs.push(u, v);
      }
    }

    const rowLen = segsU + 1;
    for (let iv = 0; iv < rings; iv++) {
      for (let iu = 0; iu < segsU; iu++) {
        const a = baseVertex + iv * rowLen + iu;
        const b = a + 1;
        const c = a + rowLen;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  };

  for (let i = 0; i < petalCount; i++) {
    const a = (i * Math.PI * 2) / petalCount;
    addPetal(a, 0.76, 0.21, 0.095, 0.02);
    addPetal(a + Math.PI / petalCount, 0.44, 0.165, 0.072, 0.032);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPlaqueCharTexture(char: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#eef7f5');
  g.addColorStop(0.5, '#cde4df');
  g.addColorStop(1, '#a9cbc5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = 'rgba(214,178,94,0.82)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 108, 236);

  ctx.fillStyle = '#153456';
  ctx.font = '600 72px "Noto Serif SC", "Songti SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 64, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// One indexed mesh per blossom. The five curved petals share a warm throat,
// while the fine filaments and their pollen tips catch the existing bloom.
function buildPathPlum(close: boolean): THREE.BufferGeometry {
  const xyz: number[] = [], rgb: number[] = [], indices: number[] = [];
  const throat = new THREE.Color(0xb32c53);
  const blush = new THREE.Color(0xff90ae);
  const edge = new THREE.Color(0xfff1eb);
  const gold = new THREE.Color(0xffb535).multiplyScalar(1.6);
  const pollen = new THREE.Color(0xffda71).multiplyScalar(3);
  const tau = Math.PI * 2;
  const vertex = (x: number, y: number, z: number, col: THREE.Color) => {
    xyz.push(x, y, z);
    rgb.push(col.r, col.g, col.b);
  };
  const join = (base: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = base + i, b = base + (i + 1) % n;
      indices.push(a, a + n, b, b, a + n, b + n);
    }
  };
  for (let k = 0; k < 5; k++) {
    const angle = tau * k / 5 + 0.045 * Math.sin(k * 3);
    const co = Math.cos(angle), si = Math.sin(angle);
    const start = xyz.length / 3;
    const n = close ? 24 : 12;
    const rings = close ? 5 : 2;
    vertex(0.083 * co, 0.083 * si, 0.012, blush);
    for (let ring = 1; ring <= rings; ring++) {
      const r = ring / rings;
      for (let i = 0; i < n; i++) {
        const t = i * tau / n;
        const u = 0.5 + 0.5 * r * Math.cos(t);
        const v = r * Math.sin(t);
        const x = 0.006 + 0.154 * u - 0.009 * Math.max(0, Math.cos(t)) ** 32 * r;
        const y = v * (0.049 + 0.031 * u);
        const z = (0.041 + 0.009 * Math.cos(k * 4)) * u * u + 0.022 * v * v
          + 0.009 * v + 0.003 * Math.sin(t * 5 + k) * r * r;
        const tint = throat.clone().lerp(blush, Math.min(1, u * 2))
          .lerp(edge, 0.72 * u * u + 0.23 * r ** 4);
        vertex(x * co - y * si, x * si + y * co, z, tint);
        if (ring === 1) indices.push(start, start + 1 + i, start + 1 + (i + 1) % n);
      }
      if (ring > 1) join(start + 1 + (ring - 2) * n, n);
    }
  }
  // Tapered stalks and rounded anthers in two offset whorls.
  const sides = close ? 6 : 4;
  const profile = close
    ? [[0, 0.004], [0.60, 0.0024], [0.90, 0.002], [1, 0.009], [1.12, 0.006], [1.16, 0]]
    : [[0, 0.006], [1, 0.011], [1.16, 0]];
  for (let k = 0; k < (close ? 13 : 7); k++) {
    const a = k * 2.4, d = k === 0 ? 0 : k % 2 ? 0.045 : 0.026;
    const h = 0.069 - d * 0.43 + 0.006 * Math.cos(k * 2);
    const start = xyz.length / 3;
    profile.forEach(([u, radius], j) => {
      const spread = d * Math.min(1, u ** 1.5);
      for (let i = 0; i < sides; i++) {
        const t = tau * i / sides;
        vertex(spread * Math.cos(a) + radius * Math.cos(t),
          spread * Math.sin(a) + radius * Math.sin(t), h * u, j < (close ? 3 : 1) ? gold : pollen);
      }
      if (j) join(start + (j - 1) * sides, sides);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 48);
  g.addColorStop(0, 'rgba(255, 226, 150, 0.92)');
  g.addColorStop(0.35, 'rgba(255, 198, 108, 0.45)');
  g.addColorStop(0.7, 'rgba(255, 172, 84, 0.12)');
  g.addColorStop(1, 'rgba(255, 172, 84, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMeniscusTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 16, 48, 48, 46);
  g.addColorStop(0, 'rgba(130, 210, 224, 0.0)');
  g.addColorStop(0.58, 'rgba(148, 220, 232, 0.24)');
  g.addColorStop(0.8, 'rgba(110, 190, 210, 0.08)');
  g.addColorStop(1, 'rgba(110, 190, 210, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRiverStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const rg = ctx.createRadialGradient(128, 118, 16, 128, 128, 130);
  rg.addColorStop(0, '#445868');
  rg.addColorStop(0.62, '#2d3f4e');
  rg.addColorStop(0.88, '#1e2c39');
  rg.addColorStop(1, '#14202b');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 256, 256);

  const r = seededRand(515);
  // Subtle natural mineral grain & pale feldspar flecks
  for (let i = 0; i < 620; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const rad = 0.7 + r() * 2.1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(190, 212, 222, 0.14)' : 'rgba(14, 24, 34, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Organic rounded river-worn flagstone mesh — domed smooth top fading seamlessly beneath water */
function buildOrganicRiverStoneGeometry(): THREE.BufferGeometry {
  const rings = 7;
  const segs = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir <= rings; ir++) {
    const v = ir / rings; // 0 = center top, 1 = submerged rounded skirt
    const radBase = Math.sin(v * Math.PI * 0.62);
    const y =
      v < 0.65
        ? 0.048 * Math.cos((v / 0.65) * Math.PI * 0.36)
        : 0.02 - Math.pow((v - 0.65) / 0.35, 1.5) * 0.068;

    for (let is = 0; is <= segs; is++) {
      const th = (is / segs) * Math.PI * 2;
      const organic =
        1.0 +
        0.11 * Math.sin(th * 2 + 0.4) +
        0.07 * Math.cos(th * 3 - 0.8) +
        0.035 * Math.sin(th * 5 + 0.2);
      const r = 0.56 * radBase * organic;
      positions.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uvs.push(0.5 + Math.cos(th) * v * 0.48, 0.5 + Math.sin(th) * v * 0.48);
    }
  }

  const rowLen = segs + 1;
  for (let ir = 0; ir < rings; ir++) {
    for (let is = 0; is < segs; is++) {
      const a = ir * rowLen + is;
      const b = a + 1;
      const c = a + rowLen;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface BoughPetal {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  phase: number;
  active: boolean;
}

/**
 * Refined, sculptural & GPU-instanced 3D props across all 7 chapters:
 * - Ch 0 (霜窑): Hanging Song celadon & gold wind chime (听风铃)
 * - Ch 1 & 3 (惊梅 / 花径): Overhanging dark-ink plum/sakura bough with 18 blossoms & drifting petals
 * - Ch 2 (星窗): Gilded Water Moon Gate with sleek low lotus plinths
 * - Ch 2–6: Grounded wet-slate stepping-stone blossom path (青石汀步花径, 9 stones + 36 fallen petals = 2 draw calls!)
 * - Ch 4 (渡灯): 14 GPU-instanced sculpted 6-petal lotus lanterns floating on the shimmering river (4 draw calls!)
 * - Ch 5 (极光): Two ultra-fine counter-rotating celestial astrolabe gold rings with cursor tilt
 */
export function buildChapterProps(): ChapterProps {
  const root = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xecc870, roughness: 0.22, metalness: 0.92 });
  const brushedBronzeMat = new THREE.MeshStandardMaterial({ color: 0xd9b86c, roughness: 0.28, metalness: 0.88 });
  const darkJadeMat = new THREE.MeshPhysicalMaterial({ color: 0x162b38, roughness: 0.34, metalness: 0.14, clearcoat: 0.65 });
  const petalGeo = buildNotchedPetalGeo();

  // ==================== Ch 0: Hanging Celadon & Gold Wind Chime (听风铃) ====================
  const windChimeGroup = new THREE.Group();
  windChimeGroup.position.set(-2.55, 2.25, 1.25);

  const chimePivot = new THREE.Group();
  chimePivot.position.set(0, 1.4, 0);
  windChimeGroup.add(chimePivot);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 3.8, 6), goldMat);
  cord.position.y = -0.35;
  chimePivot.add(cord);

  const bellProfile = [
    new THREE.Vector2(0.0, -1.62),
    new THREE.Vector2(0.08, -1.65),
    new THREE.Vector2(0.18, -1.78),
    new THREE.Vector2(0.24, -1.98),
    new THREE.Vector2(0.32, -2.14),
    new THREE.Vector2(0.35, -2.18),
  ];
  const bellOuter = new THREE.Mesh(
    new THREE.LatheGeometry(bellProfile, 36),
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe3df,
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.95,
      side: THREE.DoubleSide,
    })
  );
  chimePivot.add(bellOuter);

  const crownBead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), goldMat);
  crownBead.position.y = -1.6;
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.348, 0.014, 10, 36), goldMat);
  bellRim.position.y = -2.18;
  bellRim.rotation.x = Math.PI * 0.5;
  const innerCord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.85, 6), goldMat);
  innerCord.position.y = -2.35;
  const clapperPearl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), goldMat);
  clapperPearl.position.y = -2.14;
  chimePivot.add(crownBead, bellRim, innerCord, clapperPearl);

  const plaquePivot = new THREE.Group();
  plaquePivot.position.y = -2.76;
  chimePivot.add(plaquePivot);

  const plaqueMat = new THREE.MeshPhysicalMaterial({
    map: createPlaqueCharTexture('风'),
    roughness: 0.16,
    clearcoat: 0.92,
    transparent: true,
    opacity: 0.94,
  });
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.02), plaqueMat);
  plaque.position.y = -0.29;
  const pTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.028), brushedBronzeMat);
  const pBotBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.024, 0.028), brushedBronzeMat);
  pBotBar.position.y = -0.58;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 10), goldMat);
  tassel.position.y = -0.72;
  plaquePivot.add(plaque, pTopBar, pBotBar, tassel);

  const chimeHit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
  chimeHit.position.y = -2.4;
  chimePivot.add(chimeHit);
  root.add(windChimeGroup);

  // ==================== Ch 1 & 3: Overhanging Plum & Sakura Bough (斜出梅樱枝) ====================
  const boughGroup = new THREE.Group();
  const boughPivot = new THREE.Group();
  boughPivot.position.set(-4.8, 2.8, 0.6);
  boughGroup.add(boughPivot);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x1e222e, roughness: 0.85, metalness: 0.08 });
  const mainBranch = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.2, 0.6, -0.2),
    new THREE.Vector3(0.4, 0.1, 0.0),
    new THREE.Vector3(1.85, -0.45, 0.18),
    new THREE.Vector3(3.15, -1.05, 0.3),
  ]);
  const twig1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.15, -0.18, 0.08),
    new THREE.Vector3(1.75, 0.38, 0.24),
    new THREE.Vector3(2.35, 0.62, 0.32),
  ]);
  const twig2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.1, -0.58, 0.2),
    new THREE.Vector3(2.75, -0.42, 0.38),
    new THREE.Vector3(3.5, -0.62, 0.42),
  ]);
  boughPivot.add(
    new THREE.Mesh(buildTaperedTube(mainBranch, 0.11, 0.022, 26, 10), barkMat),
    new THREE.Mesh(buildTaperedTube(twig1, 0.042, 0.012, 16, 8), barkMat),
    new THREE.Mesh(buildTaperedTube(twig2, 0.036, 0.01, 16, 8), barkMat)
  );

  const plumMat = new THREE.MeshStandardMaterial({ map: createBlossomPetalTexture('pink'), emissive: 0xff5a88, emissiveIntensity: 0.22, roughness: 0.34, side: THREE.DoubleSide });
  const sakuraMat = new THREE.MeshStandardMaterial({ map: createBlossomPetalTexture('blush'), emissive: 0xff94b4, emissiveIntensity: 0.2, roughness: 0.34, side: THREE.DoubleSide });
  const snowBlossomMat = new THREE.MeshStandardMaterial({ map: createBlossomPetalTexture('moon'), emissive: 0xffe4aa, emissiveIntensity: 0.2, roughness: 0.34, side: THREE.DoubleSide });
  const boughPearlMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const boughMats = [plumMat, sakuraMat, snowBlossomMat];
  const boughAnchors: THREE.Vector3[] = [];

  const blossomCurves = [
    { c: mainBranch, u: 0.28, s: 1.05 }, { c: mainBranch, u: 0.4, s: 1.25 },
    { c: mainBranch, u: 0.52, s: 0.95 }, { c: mainBranch, u: 0.65, s: 1.3 },
    { c: mainBranch, u: 0.78, s: 1.15 }, { c: mainBranch, u: 0.88, s: 1.0 },
    { c: mainBranch, u: 0.98, s: 1.22 },
    { c: twig1, u: 0.35, s: 0.95 }, { c: twig1, u: 0.55, s: 1.18 },
    { c: twig1, u: 0.75, s: 1.08 }, { c: twig1, u: 0.96, s: 1.12 },
    { c: twig1, u: 0.68, s: 0.86 },
    { c: twig2, u: 0.3, s: 0.92 }, { c: twig2, u: 0.48, s: 1.18 },
    { c: twig2, u: 0.68, s: 1.02 }, { c: twig2, u: 0.85, s: 1.1 },
    { c: twig2, u: 0.98, s: 0.98 }, { c: twig2, u: 0.6, s: 0.82 },
  ];
  const branchFlowers: THREE.Group[] = [];
  blossomCurves.forEach(({ c, u, s }, i) => {
    const pt = c.getPointAt(u);
    pt.y += (i % 2 === 0 ? 1 : -1) * 0.04;
    pt.z += 0.05;
    const f = buildCuppedBlossom(petalGeo, boughMats[i % 3], goldMat, boughPearlMat, s);
    f.position.copy(pt);
    f.rotation.set(0.18 + (i % 3) * 0.14, (i % 5) * 0.35 - 0.5, i * 0.4);
    branchFlowers.push(f);
    boughAnchors.push(pt.clone());
  });

  batchBlossoms(boughPivot, branchFlowers);
  // 48 gently drifting plum/sakura petals from overhanging bough
  const bpCount = 48;
  const bpMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xff80a2,
    emissiveIntensity: 0.34,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const bpInst = new THREE.InstancedMesh(petalGeo, bpMat, bpCount);
  const bpPalette = [new THREE.Color(0xff84a6), new THREE.Color(0xffd0de), new THREE.Color(0xfff6ef)];
  for (let i = 0; i < bpCount; i++) {
    bpInst.setColorAt(i, bpPalette[i % 3]);
  }
  if (bpInst.instanceColor) bpInst.instanceColor.needsUpdate = true;
  boughGroup.add(bpInst);

  const boughPetals: BoughPetal[] = Array.from({ length: bpCount }, () => ({
    pos: new THREE.Vector3(0, -100, 0),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(),
    rotVel: new THREE.Vector3(),
    age: 0,
    life: 5.5,
    scale: 1,
    phase: Math.random() * Math.PI * 2,
    active: false,
  }));

  const spawnBoughPetal = (p: BoughPetal, speedScale = 1) => {
    const a = boughAnchors[Math.floor(Math.random() * boughAnchors.length)];
    // Account for horizontal mirror (scale.x < 0) arching from upper-right edge
    const sx = boughPivot.scale.x;
    const sy = boughPivot.scale.y;
    p.pos.set(
      boughPivot.position.x + a.x * sx + (Math.random() - 0.5) * 0.25,
      boughPivot.position.y + a.y * sy + (Math.random() - 0.5) * 0.16,
      boughPivot.position.z + a.z * Math.abs(sx) + (Math.random() - 0.5) * 0.2
    );
    p.vel.set((-0.18 - Math.random() * 0.32) * speedScale, (-0.35 - Math.random() * 0.32) * speedScale, (Math.random() - 0.5) * 0.2);
    p.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    p.rotVel.set((Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 2.8);
    p.age = 0;
    p.life = 4.2 + Math.random() * 2.8;
    p.scale = 1.05 + Math.random() * 0.9;
    p.active = true;
  };
  let boughShakeBoost = 0;
  let boughSpawnTimer = 0;
  const shakeBough = (intensity = 1.0) => {
    boughShakeBoost = Math.min(1.6, boughShakeBoost + 1.0);
    let spawned = 0;
    for (const p of boughPetals) {
      if (!p.active && spawned < Math.round(14 * intensity)) {
        spawnBoughPetal(p, 1.35);
        spawned++;
      }
    }
  };
  root.add(boughGroup);

  // ==================== Ch 2: Gilded Water Moon Gate with Sleek Lotus Plinths ====================
  const moonGateGroup = new THREE.Group();
  moonGateGroup.position.set(-0.25, -0.55, -1.05);

  const gateGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf2cf76,
    emissive: 0xffe092,
    emissiveIntensity: 0.16,
    roughness: 0.2,
    metalness: 0.94,
  });
  const outerArch = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.056, 16, 80), gateGoldMat);
  moonGateGroup.add(outerArch);

  const innerCeladonMat = new THREE.MeshPhysicalMaterial({
    color: 0xbce6e2,
    emissive: 0x52c8be,
    emissiveIntensity: 0.12,
    roughness: 0.18,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1,
  });
  const innerArch = new THREE.Mesh(new THREE.TorusGeometry(2.11, 0.026, 12, 72), innerCeladonMat);
  moonGateGroup.add(innerArch);

  [-1.36, 1.36].forEach((px) => {
    const discBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.09, 24), darkJadeMat);
    discBase.position.set(px, -2.14, 0);
    const discTop = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.08, 24), darkJadeMat);
    discTop.position.set(px, -2.07, 0);
    const discRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.012, 8, 28), goldMat);
    discRim.rotation.x = Math.PI * 0.5;
    discRim.position.set(px, -2.1, 0);
    moonGateGroup.add(discBase, discTop, discRim);
  });

  const reflMat = new THREE.MeshBasicMaterial({
    color: 0xffdf96,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const gateRefl = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.12), reflMat);
  gateRefl.rotation.x = -Math.PI * 0.5;
  gateRefl.position.set(0, -2.15, 0.35);
  moonGateGroup.add(gateRefl);
  root.add(moonGateGroup);

  // ==================== Ch 3..6: Organic River-Worn Wet Flagstone Stepping Path (3 draw calls!) ====================
  const steppingPathGroup = new THREE.Group();
  const stoneSpecs: Array<[number, number, number, number, number]> = [
    [-3.68, 1.08, 0.94, 0.62, 0.18],
    [-2.74, 1.28, 0.86, 0.56, -0.22],
    [-1.84, 1.18, 0.92, 0.60, 0.34],
    [-0.90, 1.36, 0.88, 0.58, -0.14],
    [0.04, 1.22, 0.98, 0.64, 0.11],
    [1.00, 1.36, 0.90, 0.58, -0.28],
    [1.90, 1.24, 0.98, 0.66, 0.08],
    [2.76, 1.32, 0.86, 0.56, -0.18],
    [3.56, 1.16, 0.82, 0.54, 0.25],
  ];
  const stoneMat = new THREE.MeshPhysicalMaterial({
    map: createRiverStoneTexture(),
    roughness: 0.34,
    metalness: 0.06,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });
  const stoneInst = new THREE.InstancedMesh(buildOrganicRiverStoneGeometry(), stoneMat, stoneSpecs.length);
  const meniscusGeo = new THREE.PlaneGeometry(1.38, 1.38);
  meniscusGeo.rotateX(-Math.PI * 0.5);
  const meniscusMat = new THREE.MeshBasicMaterial({
    map: createMeniscusTexture(),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const meniscusInst = new THREE.InstancedMesh(meniscusGeo, meniscusMat, stoneSpecs.length);

  const rimDummy = new THREE.Object3D();
  stoneSpecs.forEach(([x, z, sx, sz, ry], i) => {
    rimDummy.position.set(x, -2.716, z);
    rimDummy.rotation.set(0, ry, 0);
    rimDummy.scale.set(sx, 1, sz);
    rimDummy.updateMatrix();
    stoneInst.setMatrixAt(i, rimDummy.matrix);

    rimDummy.position.set(x, -2.713, z);
    rimDummy.scale.set(sx, 1, sz);
    rimDummy.updateMatrix();
    meniscusInst.setMatrixAt(i, rimDummy.matrix);
  });
  stoneInst.instanceMatrix.needsUpdate = true;
  stoneInst.matrixAutoUpdate = false;
  stoneInst.updateMatrix();
  meniscusInst.instanceMatrix.needsUpdate = true;
  meniscusInst.matrixAutoUpdate = false;
  meniscusInst.updateMatrix();
  steppingPathGroup.add(meniscusInst, stoneInst);

  // Four drifting flowers and three smaller blooms nestled against the stones.
  const nearPlum = buildPathPlum(true);
  const farPlum = buildPathPlum(false);
  const plums = new THREE.InstancedMesh(farPlum, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.46, side: THREE.DoubleSide,
    emissive: 0x8c213f, emissiveIntensity: 0.16,
  }), 7);
  plums.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  plums.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -2.45, 1.25), 3.5);
  // Soft contact shadows stay on the stones as the petals rise.
  const shadowMap = createSoftGlowTexture();
  const shadows = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.42),
    new THREE.MeshBasicMaterial({ map: shadowMap, color: 0x201225, transparent: true,
      opacity: 0.54, depthWrite: false }), plums.count);
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shadows.boundingSphere = plums.boundingSphere.clone();
  steppingPathGroup.add(shadows);
  const plumPose = new THREE.Object3D();
  const shades = [0xffecf4, 0xffc8d5, 0xfffaff, 0xffdce7];
  for (let j = 0; j < plums.count; j++) plums.setColorAt(j, new THREE.Color(shades[j % 4]));
  steppingPathGroup.add(plums);

  // Keep the loose petals, including their original seeded placement.
  const firstLoose = 20;
  const fallenCount = 36 - firstLoose;
  const fallenMat = new THREE.MeshStandardMaterial({
    map: createBlossomPetalTexture('blush'),
    emissive: 0xff8ea8,
    emissiveIntensity: 0.22,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });
  const fallenInst = new THREE.InstancedMesh(petalGeo, fallenMat, fallenCount);

  const fr = seededRand(808);
  const fpPalette = [new THREE.Color(0xff94b4), new THREE.Color(0xffd0de), new THREE.Color(0xfff6ee)];
  for (let i = 0; i < fallenCount + firstLoose; i++) {
    const st = stoneSpecs[i % stoneSpecs.length];
    const onStone = i % 3 !== 0;
    const fx = st[0] + (fr() - 0.5) * (onStone ? 0.44 : 0.92);
    const fz = st[1] + (fr() - 0.5) * (onStone ? 0.26 : 0.62);
    rimDummy.position.set(fx, onStone ? -2.668 : -2.712, fz);
    rimDummy.rotation.set(-Math.PI * 0.5 + (fr() - 0.5) * 0.03, (fr() - 0.5) * 0.04, fr() * Math.PI * 2);
    rimDummy.scale.setScalar(0.88 + fr() * 0.72);
    rimDummy.updateMatrix();
    if (i < firstLoose) continue;
    fallenInst.setMatrixAt(i - firstLoose, rimDummy.matrix);
    fallenInst.setColorAt(i - firstLoose, fpPalette[i % 3]);
  }
  fallenInst.instanceMatrix.needsUpdate = true;
  if (fallenInst.instanceColor) fallenInst.instanceColor.needsUpdate = true;
  fallenInst.matrixAutoUpdate = false;
  fallenInst.updateMatrix();
  steppingPathGroup.add(fallenInst);
  root.add(steppingPathGroup);

  // ==================== Ch 4: 14 GPU-Instanced Sculpted 6-Petal Lotus Lanterns (4 draw calls!) ====================
  const shoalGroup = new THREE.Group();
  const lanternCount = 14;

  const baseInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.11, 0.032, 12), darkJadeMat, lanternCount);
  const lotusPetalMat = new THREE.MeshStandardMaterial({
    color: 0xfff0dd,
    emissive: 0xffb36c,
    emissiveIntensity: 0.78,
    roughness: 0.46,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const outerPetalInst = new THREE.InstancedMesh(buildLotusCupGeometry(), lotusPetalMat, lanternCount);
  const coreInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.052, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff7dc }),
    lanternCount
  );
  const glowMat = new THREE.MeshBasicMaterial({
    map: createSoftGlowTexture(),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowGeo = new THREE.PlaneGeometry(1.15, 1.15);
  glowGeo.rotateX(-Math.PI * 0.5);
  const glowInst = new THREE.InstancedMesh(glowGeo, glowMat, lanternCount);

  shoalGroup.add(baseInst, outerPetalInst, coreInst, glowInst);
  root.add(shoalGroup);

  const lr = seededRand(612);
  const lanterns = Array.from({ length: lanternCount }, () => ({
    baseX: (lr() - 0.5) * 13.4,
    baseZ: -2.95 + lr() * 3.1,
    speed: 0.14 + lr() * 0.18,
    phase: lr() * Math.PI * 2,
    scale: 0.8 + lr() * 0.46,
  }));

  // ==================== Ch 5: Celestial Astrolabe Gold Rings with Pointer Tilt ====================
  const astrolabeGroup = new THREE.Group();
  astrolabeGroup.position.set(0.12, 1.35, -2.1);
  const astroMat = new THREE.MeshStandardMaterial({
    color: 0xf4d686,
    emissive: 0xffd27a,
    emissiveIntensity: 0.24,
    roughness: 0.22,
    metalness: 0.94,
    transparent: true,
    opacity: 0.85,
  });
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.015, 12, 120), astroMat);
  ringOuter.rotation.set(0.45, 0.32, 0.12);
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.014, 12, 108), astroMat);
  ringInner.rotation.set(-0.38, -0.42, 0.25);
  astrolabeGroup.add(ringOuter, ringInner);
  root.add(astrolabeGroup);

  let chimeAngle = 0;
  let chimeVel = 0;
  let gatePulse = 0;
  const dummy = new THREE.Object3D();

  const ringChime = () => {
    chimeVel += (chimeVel >= 0 ? 1 : -1) * 1.45;
  };
  const pulseGate = () => {
    gatePulse = 1.0;
  };

  const update = (
    clock: number,
    dt: number,
    weights: number[],
    isNarrow: boolean,
    pointerNDC: THREE.Vector2,
    camera: THREE.PerspectiveCamera,
    bufferHeight: number
  ) => {
    const w0 = weights[0] ?? 0; // 霜窑: wind chime
    const w1 = weights[1] ?? 0; // 惊梅: plum/sakura bough
    const w2 = weights[2] ?? 0; // 星窗: moon gate
    const w3 = weights[3] ?? 0; // 花径: bough + stepping stones
    const w4 = weights[4] ?? 0; // 渡灯: lotus lanterns
    const w5 = weights[5] ?? 0; // 极光: astrolabe gold rings
    const w6 = weights[6] ?? 0; // 观潮: subtle stepping stones

    gatePulse = Math.max(0, gatePulse - dt * 0.85);

    // Ch 0: Hanging celadon & gold wind chime (clear of upper-left caption!)
    windChimeGroup.visible = w0 > 0.015;
    if (windChimeGroup.visible) {
      windChimeGroup.position.set(isNarrow ? -0.68 : -1.45, (isNarrow ? 2.15 : 2.38) + (1 - w0) * 1.8, isNarrow ? 1.1 : 1.25);
      windChimeGroup.scale.setScalar(isNarrow ? 0.78 : 1.0);
      const breeze = Math.sin(clock * 0.95) * 0.045 + Math.cos(clock * 0.42) * 0.025;
      chimeVel += (-6.2 * (chimeAngle - breeze) - 1.35 * chimeVel) * dt;
      chimeAngle += chimeVel * dt;
      chimePivot.rotation.z = chimeAngle;
      chimePivot.rotation.y = Math.sin(clock * 0.36) * 0.18;
      plaquePivot.rotation.z = -chimeAngle * 0.65 + Math.sin(clock * 1.55) * 0.06;
      plaquePivot.rotation.y = Math.sin(clock * 0.85) * 0.25 + chimeAngle * 0.8;
    }

    // Ch 1 & Ch 3: Overhanging plum & sakura bough arching from UPPER-RIGHT right over stag's antlers!
    const boughW = Math.min(1, w1 + w3);
    boughGroup.visible = boughW > 0.015;
    if (boughGroup.visible) {
      boughShakeBoost = Math.max(0, boughShakeBoost - dt * 1.1);
      boughPivot.position.set(
        (isNarrow ? 2.75 : 4.75) + (1 - boughW) * 2.2,
        isNarrow ? 2.35 : 2.48,
        0.65
      );
      boughPivot.scale.set(isNarrow ? -0.72 : -1.08, isNarrow ? 0.72 : 1.08, isNarrow ? 0.72 : 1.08);
      boughPivot.rotation.z = -Math.sin(clock * 0.78) * (0.025 + boughShakeBoost * 0.06);

      boughSpawnTimer += dt;
      if (boughSpawnTimer >= 0.32) {
        boughSpawnTimer = 0;
        const idle = boughPetals.find((p) => !p.active);
        if (idle) spawnBoughPetal(idle, 0.9);
      }

      for (let i = 0; i < bpCount; i++) {
        const p = boughPetals[i];
        if (!p.active) {
          dummy.position.set(0, -100, 0);
          dummy.scale.setScalar(0.0001);
        } else {
          p.age += dt;
          if (p.age >= p.life || p.pos.y < -2.72) {
            p.active = false;
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.0001);
          } else {
            p.pos.x += (p.vel.x + Math.sin(clock * 1.4 + p.phase) * 0.28) * dt;
            p.pos.y += p.vel.y * dt;
            p.pos.z += p.vel.z * dt;
            p.rot.x += p.rotVel.x * dt;
            p.rot.y += p.rotVel.y * dt;
            p.rot.z += p.rotVel.z * dt;
            const fade = Math.min(1, p.age / 0.35) * (1 - Math.max(0, (p.age - p.life * 0.72) / (p.life * 0.28)));
            dummy.position.copy(p.pos);
            dummy.rotation.copy(p.rot);
            dummy.scale.setScalar(p.scale * fade * boughW);
          }
        }
        dummy.updateMatrix();
        bpInst.setMatrixAt(i, dummy.matrix);
      }
      bpInst.instanceMatrix.needsUpdate = true;
    }

    // Ch 2: Gilded Moon Gate
    moonGateGroup.visible = w2 > 0.015;
    if (moonGateGroup.visible) {
      moonGateGroup.position.set(isNarrow ? 0.0 : -0.25, -0.55 - (1 - w2) * 3.6, -1.05);
      moonGateGroup.scale.setScalar(isNarrow ? 0.72 : 1.0);
      gateGoldMat.emissiveIntensity = 0.16 + Math.sin(clock * 1.3) * 0.05 + gatePulse * 0.72;
      innerCeladonMat.emissiveIntensity = 0.12 + gatePulse * 0.55;
      reflMat.opacity = (0.14 + gatePulse * 0.24) * w2;
    }

    // Only show stepping stones on open river chapters (Ch 3..6), never sitting awkwardly on Ch 2 frost!
    const pathW = Math.min(1, w3 + w4 * 0.92 + w5 * 0.82 + w6 * 0.78);
    steppingPathGroup.visible = pathW > 0.02;
    if (steppingPathGroup.visible) {
      steppingPathGroup.position.y = -(1 - pathW) * 0.24;
      // Estimate the largest flower in device pixels, with hysteresis for orbit zoom.
      const eye = camera.position;
      const distance = Math.hypot(Math.max(0, Math.abs(eye.x) - 3), eye.y + 2.45, eye.z - 1.26);
      const diameter = 0.16 * bufferHeight * camera.projectionMatrix.elements[5] / Math.max(0.1, distance);
      if (diameter > 42) plums.geometry = nearPlum;
      else if (diameter < 34) plums.geometry = farPlum;
      // A short breeze followed by a longer rest. The flower tilts into
      // the current as it rises, then lies nearly flat on the wet stone.
      for (let j = 0; j < plums.count; j++) {
        const drifting = j < 4;
        const [x, z] = stoneSpecs[drifting ? 1 + j * 2 : (j - 3) * 2];
        const phase = clock * (0.82 + j * 0.045) + j * 4.1;
        const lift = drifting ? (0.5 - 0.5 * Math.cos(phase)) ** 2 : 0;
        const sway = Math.sin(phase);
        const dx = drifting ? 0.17 * sway : 0.21 * (j % 2 ? 1 : -1);
        const height = -2.655 + lift * (0.29 + 0.04 * j);
        plumPose.position.set(x + dx, height, z + (drifting ? 0.09 * Math.cos(phase) : 0.065));
        plumPose.rotation.set(-1.45 + lift * 1.08, 0.09 + 0.26 * sway * lift,
          j * 1.7 + (drifting ? 0.42 * phase + 0.19 * sway : 0));
        plumPose.scale.setScalar((drifting ? 0.97 + 0.09 * Math.cos(j * 2) : 0.64) * pathW);
        plumPose.updateMatrix();
        plums.setMatrixAt(j, plumPose.matrix);
        plumPose.position.y = -2.665;
        plumPose.rotation.set(-Math.PI / 2, 0, 0);
        plumPose.scale.multiplyScalar(1 - 0.8 * lift);
        plumPose.updateMatrix();
        shadows.setMatrixAt(j, plumPose.matrix);
      }
      plums.instanceMatrix.needsUpdate = true;
      shadows.instanceMatrix.needsUpdate = true;
    }

    // Ch 4: 14 GPU-Instanced Sculpted Lotus Lanterns floating on the visible river
    shoalGroup.visible = w4 > 0.015;
    if (shoalGroup.visible) {
      shoalGroup.position.y = -(1 - w4) * 1.0;
      lotusPetalMat.emissiveIntensity = 0.74 + Math.sin(clock * 2.2) * 0.1;
      glowMat.opacity = 0.65 * w4;

      for (let i = 0; i < lanternCount; i++) {
        const l = lanterns[i];
        const driftX = ((l.baseX + 7.2 + clock * l.speed) % 14.4) - 7.2;
        const bob = Math.sin(clock * 1.55 + l.phase) * 0.032;
        const z = l.baseZ + Math.sin(clock * 0.4 + l.phase) * 0.12;
        const rotY = Math.sin(clock * 0.5 + l.phase) * 0.25;

        dummy.position.set(driftX, -2.68 + bob, z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.setScalar(l.scale);
        dummy.updateMatrix();
        baseInst.setMatrixAt(i, dummy.matrix);
        outerPetalInst.setMatrixAt(i, dummy.matrix);

        dummy.position.y = -2.59 + bob;
        dummy.updateMatrix();
        coreInst.setMatrixAt(i, dummy.matrix);

        dummy.position.y = -2.705;
        dummy.updateMatrix();
        glowInst.setMatrixAt(i, dummy.matrix);
      }
      baseInst.instanceMatrix.needsUpdate = true;
      outerPetalInst.instanceMatrix.needsUpdate = true;
      coreInst.instanceMatrix.needsUpdate = true;
      glowInst.instanceMatrix.needsUpdate = true;
    }

    // Ch 5: Celestial astrolabe gold rings with cursor tilt
    astrolabeGroup.visible = w5 > 0.015;
    if (astrolabeGroup.visible) {
      astrolabeGroup.scale.setScalar(0.85 + w5 * 0.15);
      astroMat.opacity = w5 * 0.74;
      ringOuter.rotation.z = 0.12 + clock * 0.072;
      ringOuter.rotation.y = 0.32 + Math.sin(clock * 0.18) * 0.14 + pointerNDC.x * 0.16;
      ringOuter.rotation.x = 0.45 + pointerNDC.y * 0.12;
      ringInner.rotation.z = 0.25 - clock * 0.1;
      ringInner.rotation.x = -0.38 + Math.cos(clock * 0.15) * 0.11 - pointerNDC.y * 0.1;
      ringInner.rotation.y = -0.42 + pointerNDC.x * 0.14;
    }
  };

  return {
    root,
    windChimeGroup,
    moonGateGroup,
    boughGroup,
    steppingPathGroup,
    ringChime,
    pulseGate,
    shakeBough,
    update,
  };
}
