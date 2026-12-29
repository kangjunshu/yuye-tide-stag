import * as THREE from 'three';

export interface FrostGround {
  root: THREE.Group;
  update: (t: number) => void;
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

/** Wide crystalline sea-frost shore retreating gracefully into deep night & rising back for Act 6 loop */
export function buildFrostGround(): FrostGround {
  const root = new THREE.Group();

  const frostMat = new THREE.MeshStandardMaterial({
    color: 0xe6f2f6,
    roughness: 0.85,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(36, 1.35, 6.5), frostMat);
  base.position.set(0, -3.55, 0.2);
  root.add(base);

  const rand = seededRand(505);
  const count = 720;
  const crystalGeo = new THREE.OctahedronGeometry(0.088, 0);
  const crystals = new THREE.InstancedMesh(crystalGeo, frostMat, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 32;
    const z = (rand() - 0.5) * 4.8 + 0.1;
    const h = 0.06 + Math.sin(x * 0.5) * 0.09 + rand() * 0.16;
    dummy.position.set(x, -2.92 + h, z);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.setScalar(0.55 + rand() * 1.1);
    dummy.updateMatrix();
    crystals.setMatrixAt(i, dummy.matrix);
  }
  root.add(crystals);

  const update = (t: number) => {
    const melt = smoothstep(14.8, 18.8, t) * (1 - smoothstep(28.8, 31.8, t));
    if (melt >= 0.99) {
      root.visible = false;
      return;
    }
    root.visible = true;
    root.position.y = -melt * 2.85;
  };

  return { root, update };
}
