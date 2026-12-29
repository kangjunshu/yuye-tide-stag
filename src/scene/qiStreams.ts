import * as THREE from 'three';

export interface QiStreams {
  root: THREE.Group;
  update: (t: number, pointerWorld: THREE.Vector2, pointerVel: THREE.Vector2, visibility?: number) => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 100% GPU-animated 200 optical-fiber aurora silk ribbons:
 * - Zero JS loops, zero Float32Array writes, zero GPU buffer uploads per frame!
 * - All motion, sine curl, C∞ Gaussian pointer repulsion, pulse & center dimming run inside GLSL.
 */
export function buildQiStreams(): QiStreams {
  const root = new THREE.Group();
  root.position.set(0, 0, -2.0);

  const rand = seededRand(9021);
  const colors = [
    new THREE.Color(0x2ff5e8),
    new THREE.Color(0xffe28a),
    new THREE.Color(0x66ffb8),
    new THREE.Color(0x748eff),
    new THREE.Color(0xff6fa3),
    new THREE.Color(0x4be3ff),
  ];

  const ribbonCount = 200;
  const segs = 24;
  const vertsPerRibbon = (segs + 1) * 2;
  const totalVerts = ribbonCount * vertsPerRibbon;

  const positions = new Float32Array(totalVerts * 3); // dummy bounding placeholder
  const colArr = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const aBase = new Float32Array(totalVerts * 4); // baseX, startY, speed, length
  const aWave = new Float32Array(totalVerts * 4); // amp, freq, phase, sway
  const aMeta = new Float32Array(totalVerts * 3); // widthHead, sideSign, birthOffset
  const indices: number[] = [];

  for (let i = 0; i < ribbonCount; i++) {
    const color = colors[Math.floor(rand() * colors.length)];
    const baseX = (rand() - 0.5) * 23.0;
    const startY = -5.8 + rand() * 1.6;
    const speed = 1.75 + rand() * 2.05;
    const length = 2.4 + rand() * 4.0;
    const amp = 0.34 + rand() * 0.85;
    const freq = 0.32 + rand() * 0.44;
    const phase = rand() * Math.PI * 2;
    const sway = (rand() - 0.5) * 0.5;
    const widthHead = 0.095 + rand() * 0.055;
    const birthOffset = (i % 13) * 0.65 + 4.0;

    const vBase = i * vertsPerRibbon;
    for (let s = 0; s <= segs; s++) {
      const uAlong = s / segs;
      for (let side = 0; side < 2; side++) {
        const vi = vBase + s * 2 + side;
        positions[vi * 3] = baseX;
        positions[vi * 3 + 1] = 0;
        positions[vi * 3 + 2] = 0;

        uvs[vi * 2] = uAlong;
        uvs[vi * 2 + 1] = side;

        colArr[vi * 3] = color.r;
        colArr[vi * 3 + 1] = color.g;
        colArr[vi * 3 + 2] = color.b;

        aBase[vi * 4] = baseX;
        aBase[vi * 4 + 1] = startY;
        aBase[vi * 4 + 2] = speed;
        aBase[vi * 4 + 3] = length;

        aWave[vi * 4] = amp;
        aWave[vi * 4 + 1] = freq;
        aWave[vi * 4 + 2] = phase;
        aWave[vi * 4 + 3] = sway;

        aMeta[vi * 3] = widthHead;
        aMeta[vi * 3 + 1] = side === 0 ? -1.0 : 1.0;
        aMeta[vi * 3 + 2] = birthOffset;
      }
    }

    for (let s = 0; s < segs; s++) {
      const a = vBase + s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aBase', new THREE.BufferAttribute(aBase, 4));
  geo.setAttribute('aWave', new THREE.BufferAttribute(aWave, 4));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(aMeta, 3));
  geo.setIndex(indices);

  const uniforms = {
    uTime: { value: 0 },
    uVisibility: { value: 0 },
    uPointer: { value: new THREE.Vector2(99, 99) },
    uPointerVel: { value: new THREE.Vector2(0, 0) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 color;
      attribute vec4 aBase;
      attribute vec4 aWave;
      attribute vec3 aMeta;
      uniform float uTime;
      uniform float uVisibility;
      uniform vec2 uPointer;
      uniform vec2 uPointerVel;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float u = uv.x;
        float baseX = aBase.x;
        float startY = aBase.y;
        float speed = aBase.z;
        float len = aBase.w;

        float amp = aWave.x;
        float freq = aWave.y;
        float phase = aWave.z;
        float sway = aWave.w;

        float widthHead = aMeta.x;
        float sideSign = aMeta.y;
        float birthOffset = aMeta.z;

        float age = uTime + birthOffset;
        float headY = startY + mod(age * speed, 15.6);
        float y = headY - (1.0 - u) * len;
        float x = baseX + sin(y * freq + phase + uTime * 0.28) * amp + (y + 4.0) * sway * 0.16;

        // C∞ Gaussian pointer repulsion + soft velocity wake directly on GPU
        float dx = x - uPointer.x;
        float dy = y - uPointer.y;
        float distSq = dx * dx + dy * dy;
        if (distSq < 36.0) {
          float falloff = exp(-distSq * 0.1033);
          x += dx * falloff * 0.42 + uPointerVel.x * falloff * 0.35;
        }

        float z = cos(y * 0.36 + phase) * 0.55;
        float halfW = widthHead * (0.35 + pow(u, 0.72) * 0.85);
        vec3 wp = vec3(x + sideSign * halfW, y, z);

        float centerDim = (abs(x) < 2.0 && y > 0.1 && y < 3.5) ? 0.52 : 1.0;
        vUv = uv;
        vColor = color;
        vAlpha = uVisibility * centerDim;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = abs(vUv.y - 0.5) * 2.0;
        float core = exp(-d * d * 38.0);
        float halo = exp(-d * d * 5.2);
        float alongFade = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.95, 1.0, vUv.x));
        float headPearl = exp(-pow((vUv.x - 0.94) * 14.0, 2.0)) * 0.65;
        float pulse = 0.85 + 0.25 * sin(vUv.x * 16.0 - uTime * 4.2);

        vec3 coreCol = mix(vColor, vec3(1.0), 0.72) * (core * 1.15 + headPearl * core);
        vec3 haloCol = vColor * (halo * 0.42 + headPearl * halo * 0.28);
        vec3 finalCol = (coreCol + haloCol) * pulse * vAlpha * alongFade;
        float alpha = (core * 0.9 + halo * 0.45) * vAlpha * alongFade;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  root.add(mesh);

  const update = (t: number, pointerWorld: THREE.Vector2, pointerVel: THREE.Vector2, visibility = 0) => {
    const v = Math.max(0, Math.min(1, visibility));
    if (v <= 0.005) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    uniforms.uTime.value = t;
    uniforms.uVisibility.value = v;
    uniforms.uPointer.value.copy(pointerWorld);
    uniforms.uPointerVel.value.copy(pointerVel);
  };

  return { root, update };
}
