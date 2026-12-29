import * as THREE from 'three';

export interface MotesField {
  points: THREE.Points;
  update: (t: number, nightOverride?: number) => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Single-draw-call GLSL depth-of-field atmospheric motes morphing seamlessly across all 6 acts:
 * - Act 1 (听霜): gently drifting crystalline snowfall
 * - Act 2–5 (惊鹿→观潮): gravity reverses into warm gold & sea-aqua bioluminescent sea-fireflies
 * - Act 6 (归寂): cools smoothly back to winter snow for perfect loop continuity
 */
export function buildMotesField(): MotesField {
  const count = 420;
  const rand = seededRand(4411);

  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand() - 0.5) * 26;
    pos[i * 3 + 1] = (rand() - 0.5) * 14;
    pos[i * 3 + 2] = -3.8 + rand() * 7.6;
    seed[i * 3] = rand() * Math.PI * 2;
    seed[i * 3 + 1] = 0.45 + rand() * 1.15;
    seed[i * 3 + 2] = rand();
    sizes[i] = 4.0 + Math.pow(rand(), 1.8) * 18.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aSeed;
      attribute float aSize;
      uniform float uTime;
      uniform float uNight;
      uniform float uPixelRatio;
      varying float vKind;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        float dir = mix(-1.0, 1.0, uNight); // snowfall down -> sea-fireflies rising up!
        float speed = aSeed.y * (0.42 + uNight * 0.16);
        float rawY = p.y + dir * uTime * speed;
        p.y = mod(rawY + 7.0, 14.0) - 7.0;
        p.x += sin(uTime * 0.55 + aSeed.x + p.y * 0.35) * (0.35 + uNight * 0.25);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (7.5 / max(2.2, -mv.z));
        vKind = aSeed.z;
        vTwinkle = 0.55 + 0.45 * sin(uTime * (1.5 + aSeed.y * 1.4) + aSeed.x);
      }
    `,
    fragmentShader: `
      uniform float uNight;
      varying float vKind;
      varying float vTwinkle;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        // Soft optical bokeh circle with gentle core
        float glow = exp(-r * r * 3.8) * 0.72 + exp(-r * r * 14.0) * 0.45;
        vec3 snowCol = vec3(0.92, 0.96, 1.0);
        vec3 fireflyCol = vKind < 0.45
          ? vec3(1.0, 0.88, 0.52)
          : vKind < 0.82
            ? vec3(0.32, 0.95, 0.88)
            : vec3(1.0, 0.56, 0.72);
        vec3 col = mix(snowCol, fireflyCol, uNight);
        float alpha = glow * vTwinkle * mix(0.46, 0.62, uNight);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  const update = (t: number, nightOverride?: number) => {
    uniforms.uTime.value = t;
    uniforms.uNight.value =
      nightOverride !== undefined
        ? nightOverride
        : smoothstep(4.8, 6.8, t) * (1 - smoothstep(28.6, 31.8, t));
  };

  return { points, update };
}
