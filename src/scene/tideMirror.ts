import * as THREE from 'three';

export interface TideMirror {
  group: THREE.Group;
  reflect:(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera)=>void;
  dispose:()=>void;
  emitRipple: (worldX: number, worldZ: number, strength?: number, tintHex?: number) => void;
  setLantern: (worldX: number, worldZ: number, active: boolean) => void;
  addUserLantern: (worldX: number, worldZ: number) => number;
  clearUserLanterns: () => void;
  update: (clock: number, dt: number, revealAmount: number, lanternGlow?: number) => void;
}

const MAX_RIPPLES = 8;
const MAX_USER_LANTERNS = 3;

function buildUserLotusGeo(): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const petalCount = 6;
  const rings = 4;
  const segsU = 4;

  const addPetal = (angle: number, tilt: number, len: number, maxW: number, yOff: number) => {
    const base = positions.length / 3;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    for (let iv = 0; iv <= rings; iv++) {
      const v = iv / rings;
      const w = Math.sin(Math.pow(v, 0.72) * Math.PI) * maxW;
      const r0 = 0.05 + v * len * Math.sin(tilt);
      const y = yOff + v * len * Math.cos(tilt);
      for (let iu = 0; iu <= segsU; iu++) {
        const side = (iu / segsU - 0.5) * 2;
        const lw = side * w;
        const r = r0 + (1 - side * side) * 0.02 * Math.sin(v * Math.PI);
        positions.push(cosA * r - sinA * lw, y, sinA * r + cosA * lw);
      }
    }
    const row = segsU + 1;
    for (let iv = 0; iv < rings; iv++) {
      for (let iu = 0; iu < segsU; iu++) {
        const a = base + iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  };

  for (let i = 0; i < petalCount; i++) {
    const a = (i * Math.PI * 2) / petalCount;
    addPetal(a, 0.74, 0.2, 0.09, 0.015);
    addPetal(a + Math.PI / petalCount, 0.42, 0.16, 0.068, 0.026);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSoftGlowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 48);
  g.addColorStop(0, 'rgba(255, 226, 150, 0.9)');
  g.addColorStop(0.35, 'rgba(255, 198, 108, 0.42)');
  g.addColorStop(0.7, 'rgba(255, 172, 84, 0.1)');
  g.addColorStop(1, 'rgba(255, 172, 84, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sharedLotusGeo = buildUserLotusGeo();
const sharedGlowTex = createSoftGlowTex();

function createLanternMesh(scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.11, 0.032, 12),
    new THREE.MeshStandardMaterial({ color: 0x162430, roughness: 0.55 })
  );

  const petals = new THREE.Mesh(
    sharedLotusGeo,
    new THREE.MeshStandardMaterial({
      color: 0xfff0dd,
      emissive: 0xffb36c,
      emissiveIntensity: 0.85,
      roughness: 0.46,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    })
  );

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff8df })
  );
  core.position.y = 0.085;

  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.18),
    new THREE.MeshBasicMaterial({
      map: sharedGlowTex,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.rotation.x = -Math.PI * 0.5;
  halo.position.y = -0.015;

  g.add(base, petals, core, halo);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Clearly visible shimmering moonlit river surface (`y = -2.72`, `NormalBlending`)!
 * Distinguishes liquid river body from night sky with gentle silver-celadon wave sheen,
 * horizon mist fade, golden lantern-channel reflection, and restrained concentric water ripples.
 */
export function buildTideMirror(): TideMirror {
  const group = new THREE.Group();

  const centers = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const tints = Array.from({ length: MAX_RIPPLES }, () => new THREE.Color(0xbceef2));
  let slot = 0;

  // A second, small camera sees only the ceramics, bridge, sails and lanterns.
  const rt = new THREE.WebGLRenderTarget(512,300);
  const virtual = new THREE.PerspectiveCamera();
  virtual.layers.set(3);
  virtual.matrixAutoUpdate=false;
  const flip = new THREE.Matrix4().makeScale(1,-1,1).setPosition(0,-5.44,0);
  const handedness = new THREE.Matrix4().makeScale(-1,1,1);
  function reflect(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera){
    if(uniforms.uReveal.value<.005)return;
    camera.updateMatrixWorld();
    virtual.projectionMatrix.copy(camera.projectionMatrix);
    virtual.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    virtual.matrix.multiplyMatrices(flip,camera.matrixWorld).multiply(handedness);
    virtual.matrixWorldNeedsUpdate=true;
    const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(rt);
    renderer.render(scene,virtual);
    renderer.setRenderTarget(prev);
    renderer.setClearAlpha(alpha);
  }
  const uniforms = {
    uMirror:{value:rt.texture},
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uLanternGlow: { value: 0 },
    uCenters: { value: centers },
    uTints: { value: tints },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      varying vec3 vWorld; varying vec4 clipPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp; clipPos=gl_Position;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uReveal; uniform sampler2D uMirror;
      uniform float uLanternGlow;
      uniform vec4 uCenters[${MAX_RIPPLES}];
      uniform vec3 uTints[${MAX_RIPPLES}];
      varying vec3 vWorld; varying vec4 clipPos;

      void main() {
        if (uReveal <= 0.005) discard;

        // Smooth natural horizon fade so the river blends poetically into night mist
        float horizonFade = smoothstep(-10., -5.9, vWorld.z);
        float nearFade = 1.0 - smoothstep(4.2, 8.5, vWorld.z);
        float bodyMask = horizonFade * nearFade;

        // Rich abyssal ink-teal river body clearly distinct from dark indigo sky
        float midT = smoothstep(-5.2, 2.2, vWorld.z);
        vec3 farCol = vec3(0.068, 0.175, 0.275);
        vec3 nearCol = vec3(0.022, 0.072, 0.128);
        vec3 waterCol = mix(farCol, nearCol, midT);

        // Dual-octave gentle liquid wave shimmer lines
        float wA = sin(vWorld.x * 1.15 + uTime * 0.55 + sin(vWorld.z * 1.7 + uTime * 0.22) * 0.9);
        float wB = sin(vWorld.x * 2.1 - uTime * 0.42 + vWorld.z * 3.4);
        float wave = 0.5 + 0.5 * (wA * 0.62 + wB * 0.38);

        // Silver-celadon moonlit specular sheen stretching gently across the river channel
        float moonBand = exp(-pow((vWorld.x + 0.3) * 0.22, 2.0)) * exp(-pow((vWorld.z + 1.8) * 0.36, 2.0));
        float sparkle = pow(max(0.0, wave), 4.0) * (0.28 + moonBand * 0.68);
        waterCol += vec3(0.36, 0.66, 0.78) * (wave * 0.065 + sparkle * 0.18);

        // Subtle misty horizon rim glow separating river plane from sky
        float bankRim = exp(-pow((vWorld.z + 3.85) * 1.15, 2.0)) * 0.22;
        waterCol += vec3(0.28, 0.56, 0.68) * bankRim;

        // Warm golden reflection shimmer along the floating lotus lantern channel in Ch 4
        if (uLanternGlow > 0.01) {
          float chan = exp(-pow((vWorld.z + 1.15) * 0.62, 2.0));
          float goldRipple = 0.5 + 0.5 * sin(vWorld.x * 1.9 + uTime * 0.72 + vWorld.z * 4.2);
          waterCol += vec3(0.95, 0.68, 0.32) * chan * (0.045 + pow(goldRipple, 3.0) * 0.11) * uLanternGlow;
        }

        float totalA = (0.64 + midT * 0.24) * bodyMask * uReveal;

        // Restrained whisper-thin single primary ripple + faint inner echo
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          vec4 c = uCenters[i];
          float age = uTime - c.z;
          if (age < 0.0 || age > 3.1) continue;
          float d = length(vWorld.xz - c.xy);

          float r1 = age * 0.9;
          float r2 = max(0.0, (age - 0.42) * 0.7);
          float rw1 = exp(-pow((d - r1) * 15.0, 2.0));
          float rw2 = exp(-pow((d - r2) * 17.0, 2.0)) * 0.24;

          float env = smoothstep(0.0, 0.22, age) * (1.0 - smoothstep(0.85, 3.1, age));
          float amp = (rw1 + rw2) * env * c.w;
          waterCol += uTints[i] * amp * 0.55;
          totalA = max(totalA, amp * 0.36 * uReveal);
        }

        if (totalA < 0.004) discard;
        vec2 uv=clipPos.xy/clipPos.w*.5+.5;
        float z=vWorld.z,x=vWorld.x;
        float r=sin(z*24.+x*2.+2.*uTime+sin(x*4.+z*5.))*.55+
          sin(z*61.-uTime*2.2+sin(x*6.-z*2.))*.3+sin(z*98.+x*7.+uTime)*.15;
        vec4 ref=texture2D(uMirror,vec2(1.-uv.x,uv.y)+vec2(.007*r,.014*r));
        waterCol=waterCol*(1.-.52*ref.a)+ref.rgb*vec3(.34,.38,.4);
        waterCol+=vec3(.46,.76,.87)*(.018*r+.19*smoothstep(.68,.98,r)*(.28+.72*wave));
        gl_FragColor = vec4(waterCol, min(0.9, totalA));
      }
    `,
  });

  const water = new THREE.Mesh(new THREE.PlaneGeometry(46, 24), mat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -2.72, 1.0);
  water.renderOrder = -2;
  group.add(water);

  // Transient guide lantern
  const guideLantern = createLanternMesh(0.92);
  guideLantern.visible = false;
  group.add(guideLantern);

  // Up to 3 persistent user-placed floating lotus lanterns for Ch 4 (渡灯)
  const userLanterns: Array<{
    mesh: THREE.Group;
    active: boolean;
    x: number;
    z: number;
    glow: number;
    lastRipple: number;
    phase: number;
  }> = Array.from({ length: MAX_USER_LANTERNS }, (_, i) => {
    const mesh = createLanternMesh(1.0);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, active: false, x: 0, z: 0, glow: 0, lastRipple: -10, phase: i * 1.9 };
  });
  let userSlot = 0;

  let localClock = 0;
  let guideActive = false;
  let guideGlow = 0;
  let lastGuideRipple = -10;
  let smoothReveal = 0;
  let smoothLanternGlow = 0;

  const emitRipple = (worldX: number, worldZ: number, strength = 0.5, tintHex = 0xc8f0f4) => {
    centers[slot].set(worldX, worldZ, localClock, strength);
    tints[slot].setHex(tintHex);
    slot = (slot + 1) % MAX_RIPPLES;
  };

  const setLantern = (worldX: number, worldZ: number, active: boolean) => {
    guideActive = active;
    if (active) {
      guideLantern.position.set(worldX, -2.68, worldZ);
      guideLantern.visible = true;
      emitRipple(worldX, worldZ, 0.6, 0xffe4a6);
      lastGuideRipple = localClock;
    }
  };

  const addUserLantern = (worldX: number, worldZ: number): number => {
    const item = userLanterns[userSlot];
    item.active = true;
    item.x = worldX;
    item.z = worldZ;
    item.glow = Math.max(item.glow, 0.4);
    item.lastRipple = localClock;
    item.mesh.position.set(worldX, -2.68, worldZ);
    item.mesh.visible = true;
    emitRipple(worldX, worldZ, 0.58, 0xffe4a6);
    userSlot = (userSlot + 1) % MAX_USER_LANTERNS;
    return userLanterns.filter((l) => l.active).length;
  };

  const clearUserLanterns = () => {
    userLanterns.forEach((l) => {
      l.active = false;
    });
  };

  const update = (_clock: number, dt: number, revealAmount: number, lanternGlow = 0) => {
    localClock += dt;
    uniforms.uTime.value = localClock;

    const anyUser = userLanterns.some((l) => l.active);
    const targetReveal = Math.max(revealAmount, guideActive || anyUser ? 0.85 : 0);
    smoothReveal += (targetReveal - smoothReveal) * Math.min(1, dt * 3.0);
    uniforms.uReveal.value = smoothReveal;

    smoothLanternGlow += (lanternGlow - smoothLanternGlow) * Math.min(1, dt * 2.5);
    uniforms.uLanternGlow.value = smoothLanternGlow;

    water.visible = smoothReveal > 0.008;

    const targetGuide = guideActive ? 1 : 0;
    guideGlow += (targetGuide - guideGlow) * Math.min(1, dt * 4.0);
    guideLantern.visible = guideGlow > 0.02;
    if (guideLantern.visible) {
      guideLantern.position.y = -2.68 + Math.sin(localClock * 2.1) * 0.032;
      guideLantern.scale.setScalar(0.35 + guideGlow * 0.58);
      if (guideActive && localClock - lastGuideRipple >= 3.2) {
        lastGuideRipple = localClock;
        emitRipple(guideLantern.position.x, guideLantern.position.z, 0.4, 0xffdf96);
      }
    }

    for (const l of userLanterns) {
      const target = l.active ? 1 : 0;
      l.glow += (target - l.glow) * Math.min(1, dt * 3.5);
      l.mesh.visible = l.glow > 0.02;
      if (l.mesh.visible) {
        l.mesh.position.set(l.x, -2.68 + Math.sin(localClock * 1.85 + l.phase) * 0.034, l.z);
        l.mesh.rotation.y = Math.sin(localClock * 0.65 + l.phase) * 0.2;
        l.mesh.scale.setScalar(0.35 + l.glow * 0.72);
        if (l.active && localClock - l.lastRipple >= 3.4) {
          l.lastRipple = localClock;
          emitRipple(l.x, l.z, 0.36, 0xffe2a2);
        }
      }
    }
  };

  return { group, reflect, dispose:()=>rt.dispose(), emitRipple, setLantern, addUserLantern, clearUserLanterns, update };
}
