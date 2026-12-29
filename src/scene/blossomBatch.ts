import * as THREE from 'three';

// A blossom is a rigid assembly. Group identical parts across flowers, keeping
// the original petal surfaces, gold filaments and individual flower poses.
export function batchBlossoms(parent: THREE.Group, flowers: THREE.Group[], animated = false) {
  type Part = { flower: THREE.Group; local: THREE.Matrix4 };
  const groups = new Map<string, { geometry: THREE.BufferGeometry; material: THREE.Material; parts: Part[] }>();
  for (const flower of flowers) {
    for (const child of flower.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      child.updateMatrix();
      const { geometry, material } = child;
      const signature = geometry.type === "ShapeGeometry" ? geometry.uuid : JSON.stringify(geometry.parameters);
      const key = material.uuid + geometry.type + signature;
      if (!groups.has(key)) groups.set(key, { geometry, material, parts: [] });
      groups.get(key)!.parts.push({ flower, local: child.matrix });
    }
    parent.remove(flower);
    flower.clear();
  }
  const batches = Array.from(groups.values(), ({ geometry, material, parts }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
    if (animated) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // Heads turn and flowers open beyond their initial bounding sphere.
      mesh.frustumCulled = false;
    }
    parent.add(mesh);
    return { mesh, parts };
  });
  const matrix = new THREE.Matrix4();
  const sync = () => {
    for (const flower of flowers) flower.updateMatrix();
    for (const { mesh, parts } of batches) {
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        mesh.setMatrixAt(i, matrix.multiplyMatrices(part.flower.matrix, part.local));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  sync();
  return sync;
}
