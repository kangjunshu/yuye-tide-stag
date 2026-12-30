import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
type Pt = [number, number, number];
const vec = (p: Pt) => new T.Vector3(...p);
export function layout(seed = 271) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function paper(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}
export function hills(
  c: CanvasRenderingContext2D,
  y: number,
  height: number,
  color: string,
  seed: number,
) {
  const rand = layout(seed),
    w = c.canvas.width;
  const n = Array.from({ length: 10 }, () => rand() * 18);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, y);
  for (let x = 0; x <= w; x++) {
    let h = 0.49;
    for (let k = 0; k < 10; k++)
      h +=
        Math.sin(n[k] + (x / w) * 7 * Math.pow(2.12, k)) *
        0.29 *
        Math.pow(0.61, k);
    c.lineTo(x, y - height * (h + rand() * 0.025));
  }
  c.lineTo(w, y);
  c.closePath();
  c.fill();
}
export function china() {
  const c = paper(1536, 1536),
    rand = layout();
  c.fillStyle = "#bddece";
  c.fillRect(0, 0, 1536, 1536);
  // faint glaze fissures
  c.strokeStyle = "#688c8433";
  c.lineWidth = 0.73;
  for (let i = 0; i < 400; i++) {
    let x = rand() * 1536,
      y = rand() * 1536,
      a = rand() * 6;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 11; j++) {
      a += (rand() - 0.5) * 1.45;
      x += Math.sin(a) * 9;
      y += Math.cos(a) * 9;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  for (let i = 0; i < 27000; i++) {
    c.fillStyle = rand() < 0.5 ? "#25444c16" : "#fffffe55";
    c.fillRect(rand() * 1536, rand() * 1536, rand() * 2, rand() * 2);
  }
  for (let i = 0; i < 5; i++)
    hills(
      c,
      1130,
      440 - i * 65,
      ["#578b9744", "#376d8e77", "#254e7199", "#1c487294", "#103769ba"][i],
      30 + i,
    );
  const grad = c.createLinearGradient(0, 1040, 0, 1190);
  grad.addColorStop(0, "#e5eee700");
  grad.addColorStop(1, "#cde2d9");
  c.fillStyle = grad;
  c.fillRect(0, 1040, 1536, 150);
  for (let i = 0; i < 120; i++) {
    c.fillStyle = "#e6e2c596";
    c.fillRect(rand() * 1536, 1020 + rand() * 104, rand() * 50, rand() * 2);
  }
  return c;
}
export async function deer(
  r: T.WebGLRenderer,
  scene: T.Scene,
  texture: T.CanvasTexture,
) {
  const env = new RoomEnvironment(),
    pm = new T.PMREMGenerator(r);
  scene.environment = pm.fromScene(env, 0.06).texture;
  env.dispose();
  pm.dispose();
  scene.environmentIntensity = 0.53;
  const glb = await new GLTFLoader().loadAsync("./jade.glb");
  const body = glb.scene.getObjectByName("Jade") as T.Mesh;
  body.updateWorldMatrix(true, false);
  body.geometry.applyMatrix4(body.matrixWorld);
  body.removeFromParent();
  body.position.set(0, 0, 0);
  body.quaternion.identity();
  body.scale.setScalar(1);
  const g = body.geometry,
    p = g.attributes.position,
    uv = [];
  for (let i = 0; i < p.count; i++)
    uv.push((p.getX(i) + 1.9) / 3.5, p.getY(i) / 3.5);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const glaze = new T.MeshPhysicalMaterial({
    map: texture,
    clearcoat: 0.84,
    clearcoatRoughness: 0.18,
    roughness: 0.24,
  });
  body.material = glaze;
  const root = new T.Group();
  root.add(body);
  const metal = new T.MeshStandardMaterial({
    color: 0xe4ad54,
    metalness: 0.84,
    roughness: 0.28,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x203741, roughness: 0.28 });
  const ear = new T.MeshStandardMaterial({
    color: 0x9bc8be,
    side: T.DoubleSide,
    roughness: 0.23,
  });
  const blush = new T.MeshStandardMaterial({ color: 0xda7269 }),
    shell = new T.MeshStandardMaterial({ color: 0xffd6c4 });
  const bits = new Map<T.Material, T.BufferGeometry[]>();
  function part(geo: T.BufferGeometry, mat: T.Material) {
    if (!bits.has(mat)) bits.set(mat, []);
    bits.get(mat)!.push(geo.index ? geo.toNonIndexed() : geo);
  }
  function bead(at: Pt, s: Pt, mat: T.Material, angle = 0) {
    part(
      new T.SphereGeometry(1, 28, 18)
        .scale(...s)
        .rotateZ(angle)
        .translate(...at),
      mat,
    );
  }
  function twig(path: Pt[], rad: number, mat = metal, tip = 0.1) {
    const curve = new T.CatmullRomCurve3(path.map(vec)),
      geo = new T.TubeGeometry(curve, 32, rad, 10);
    const a = geo.attributes.position,
      q = new T.Vector3();
    for (let i = 0; i < a.count; i++) {
      const u = Math.floor(i / 11) / 32;
      q.fromBufferAttribute(a, i).lerp(curve.getPointAt(u), u * (1 - tip));
      a.setXYZ(i, q.x, q.y, q.z);
    }
    geo.computeVertexNormals();
    part(geo, mat);
  }
  bead([-1.792, 2.568, 0], [0.041, 0.035, 0.073], dark, 0.33);
  const random = layout();
  for (const s of [-1, 1]) {
    const pt = (x: number, y: number, z: number): Pt => [x, y, s * z];
    bead(pt(-1.374, 2.603, 0.187), [0.043, 0.031, 0.016], dark, 0.23);
    twig(
      [
        pt(-1.426, 2.586, 0.176),
        pt(-1.375, 2.63, 0.194),
        pt(-1.306, 2.642, 0.219),
      ],
      0.012,
      dark,
    );
    twig(
      [
        pt(-1.777, 2.51, 0.055),
        pt(-1.733, 2.501, 0.086),
        pt(-1.657, 2.5, 0.107),
      ],
      0.005,
      dark,
    );
    const geo = new T.PlaneGeometry(1, 1, 26, 14),
      v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const u = (i % 27) / 26,
        h = Math.floor(i / 27) / 7 - 1,
        w = Math.sin(Math.PI * u) ** 0.8;
      v.setXYZ(
        i,
        -1.114 + u * 0.427 - h * w * 0.042,
        2.672 + 0.236 * u + 0.115 * h * w,
        s * (0.112 + 0.29 * u + 0.077 * h * h * w),
      );
    }
    geo.computeVertexNormals();
    part(geo, ear);
    twig(
      [pt(-1.11, 2.66, 0.113), pt(-0.884, 2.677, 0.33), pt(-0.686, 2.908, 0.4)],
      0.012,
    );
    const a = s === 1 ? 0 : 0.27;
    twig(
      [
        pt(-1.19, 2.762, 0.096),
        pt(-1.1, 3.03, 0.189),
        pt(-0.83 - a, 3.26, 0.24),
        pt(-0.66 - a, 3.58, 0.32),
        pt(-0.32 - a, 3.88, 0.31),
      ],
      0.051,
    );
    twig(
      [
        pt(-1.1, 3.03, 0.19),
        pt(-1.32 - a, 3.25, 0.18),
        pt(-1.4 - a, 3.48, 0.234),
      ],
      0.027,
    );
    twig(
      [
        pt(-0.835 - a, 3.26, 0.24),
        pt(-0.566 - a, 3.314, 0.307),
        pt(-0.275 - a, 3.535, 0.28),
      ],
      0.026,
    );
    twig(
      [
        pt(-0.66 - a, 3.58, 0.32),
        pt(-0.77 - a, 3.83, 0.3),
        pt(-0.76 - a, 4.02, 0.3),
      ],
      0.019,
    );
    if (s === 1)
      for (const [x, y, z] of [
        [-0.32, 3.88, 0.31],
        [-0.275, 3.535, 0.28],
        [-0.76, 4.02, 0.3],
        [-0.525, 3.71, 0.32],
        [-0.67, 3.58, 0.32],
        [-1.41, 3.48, 0.23],
      ]) {
        const k = 0.6 + 0.6 * random();
        for (let j = 0; j < 5; j++) {
          const t = j * 1.257 + y;
          bead(
            [x + 0.055 * k * Math.cos(t), y + 0.055 * k * Math.sin(t), z],
            [0.055 * k, 0.044 * k, 0.026 * k],
            j % 3 ? shell : blush,
            t,
          );
        }
        bead([x, y, z + 0.022], [0.026, 0.026, 0.026], metal);
        twig(
          [
            [x, y, z],
            [x + 0.066, y + 0.085, z],
          ],
          0.006,
        );
        bead([x + 0.066, y + 0.085, z], [0.022, 0.029, 0.025], blush);
      }
  }
  for (const [x, y, z] of [
    [-0.894, 0.05, 0.217],
    [-1.208, 0.126, -0.217],
    [0.83, 0.05, 0.217],
    [1.07, 0.05, -0.217],
  ])
    bead([x, y, z], [0.098, 0.052, 0.067], metal, -0.17);
  bits.forEach((arr, m) => {
    root.add(new T.Mesh(mergeGeometries(arr), m));
    arr.forEach((a) => a.dispose());
  });
  return { root, body, glaze };
}

// Turned dishes with a raised foot and a narrow gilt lip.
export function dishes(pigments: string[]) {
  const group = new T.Group();
  const profile = [
    [0, 0.1],
    [0.25, 0.1],
    [0.48, 0.13],
    [0.66, 0.19],
    [0.76, 0.245],
    [0.78, 0.242],
    [0.76, 0.21],
    [0.61, 0.125],
    [0.37, 0.056],
    [0.35, 0.008],
    [0.29, 0.008],
    [0.29, 0.045],
    [0, 0.045],
  ];
  const bowl = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    96,
  );
  const porcelain = new T.MeshPhysicalMaterial({
    color: 0xe2e8d9,
    clearcoat: 1,
    roughness: 0.24,
    side: T.DoubleSide,
  });
  const gilt = new T.MeshStandardMaterial({
    color: 0xd99a48,
    metalness: 0.8,
    roughness: 0.27,
  });
  pigments.forEach((color) => {
    const dish = new T.Group();
    const rim = new T.Mesh(new T.TorusGeometry(0.767, 0.012, 8, 96), gilt);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.244;
    const pool = new T.Mesh(
      new T.SphereGeometry(1, 72, 24),
      new T.MeshPhysicalMaterial({ color, roughness: 0.17, clearcoat: 0.84 }),
    );
    pool.scale.set(0.554, 0.012, 0.554);
    pool.position.y = 0.158;
    dish.add(new T.Mesh(bowl, porcelain), rim, pool);
    group.add(dish);
  });
  return group;
}
