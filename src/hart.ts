import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
export const N = 2048;
export function pad(n = N, h = n) {
  const c = document.createElement("canvas");
  c.width = n;
  c.height = h;
  return c.getContext("2d")!;
}
export const fresh = () => ({
  id: Date.now(),
  date: new Date().toLocaleDateString(),
  title: "一川烟雨",
  author: "无名",
  length: 1,
  turn: 0,
  bend: 0,
  bow: 0,
  width: 1,
  ear: 1,
  horn: 1,
  style: 0,
  base: 1,
  flowers: 5,
  bloom: "#ec9e95",
  color: "#90bfba",
  metal: "#cc9142",
  rough: 0.25,
  coat: 0.68,
  crackle: 0.12,
  thickness: 0.3,
  heat: 0,
  light: 1.68,
  place: 0,
  theme: 0,
  history: [] as string[],
  damage: false,
  repair: 0,
  layers: ["", "", ""],
  show: [true, true, true],
});
export type Work = ReturnType<typeof fresh>;
export async function library(
  action = "list",
  w?: Work,
  batch: Work[] = [],
): Promise<Work[]> {
  return new Promise((ok, no) => {
    let r = indexedDB.open("porcelain", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("pieces", { keyPath: "id" });
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const tx = r.result.transaction("pieces", "readwrite"),
        s = tx.objectStore("pieces");
      if (w) action === "put" ? s.put(w) : s.delete(w.id);
      batch.forEach((v) => s.add(v));
      const a = s.getAll();
      tx.oncomplete = () => {
        ok(a.result.reverse().map((v: Work) => ({ ...fresh(), ...v })));
        r.result.close();
      };
      tx.onabort = () => no(tx.error);
    };
  });
}
export async function image(src: string) {
  let im = new Image();
  im.src = src;
  await im.decode();
  return im;
}
export async function hart(w: Work, miniature = false) {
  const N = miniature ? 512 : 2048,
    pad = (d = N) => {
      const c = document.createElement("canvas");
      c.width = c.height = d;
      return c.getContext("2d")!;
    };
  const root = (await new GLTFLoader().loadAsync("./hart.glb")).scene;
  const layers = w.layers.map(() => pad()),
    surface = pad(),
    mask = pad(),
    patina = pad();
  await Promise.all(
    w.layers.map(async (s, i) => {
      if (s) layers[i].drawImage(await image(s), 0, 0, N, N);
    }),
  );
  const tex = (ctx: CanvasRenderingContext2D, s = false) => {
    let t = new T.CanvasTexture(ctx.canvas);
    t.flipY = false;
    t.anisotropy = 4;
    if (s) t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const gild = pad(),
    goldMap = tex(gild, true),
    map = tex(surface, true),
    relief = tex(mask),
    grain = tex(patina);
  const glaze = new T.MeshPhysicalMaterial({
    map,
    metalnessMap: relief,
    metalness: 1,
    bumpMap: grain,
    bumpScale: 0.003,
    clearcoatRoughness: 0.18,
  });
  const gold = new T.MeshStandardMaterial({
      metalness: 0.8,
      roughness: 0.27,
      map: goldMap,
    }),
    dark = new T.MeshStandardMaterial({ color: 0x281c17, roughness: 0.21 });
  const meshes: T.Mesh[] = [],
    original: T.BufferAttribute[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      if (/Eye|Lip|Nose/.test(o.name)) o.material = dark;
      else meshes.push(o);
      original.push(o.geometry.attributes.position.clone());
    }
  });
  const plinth = new T.Group(),
    decor = new T.Group();
  root.add(plinth, decor);
  const parts: T.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh) parts.push(o);
  });
  const strip = new T.MeshStandardMaterial({
    color: 0xb7884b,
    metalness: 0.76,
    roughness: 0.32,
  });
  function empty(g: T.Group) {
    g.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose();
    });
    g.clear();
  }
  const wood = new T.MeshStandardMaterial({ color: 0x49261c, roughness: 0.43 }),
    petal = new T.MeshPhysicalMaterial({ clearcoat: 0.5 });
  const normals = parts.map((o) => o.geometry.attributes.normal.clone());
  function shape() {
    empty(plinth);
    empty(decor);
    petal.color.set(w.bloom);
    if (w.base) {
      for (let j = 0; j < 3; j++) {
        let m = new T.Mesh(
          new T.CylinderGeometry(1.01, 1, 0.046, w.base === 1 ? 128 : 8),
          j === 1 ? strip : wood,
        );
        m.position.set(-0.06, -0.025 - 0.045 * j, 0);
        m.scale.set(1.61 * w.length + (j === 1 ? 0.016 : 0), 1, 0.71);
        plinth.add(m);
      }
    }
    let buds = 0;
    parts.forEach((o, i) => {
      const horn = /Horn|Tine/.test(o.name),
        ear = o.name.startsWith("Ear"),
        a = o.geometry.attributes.position,
        p = original[i];
      o.visible = !(w.style === 1 && o.name.startsWith("Tine"));
      if (o.material !== dark)
        o.material =
          (horn && w.style !== 2) || o.name.startsWith("Hoof") ? gold : glaze;
      let top = new T.Vector3(0, -1, 0);
      for (let j = 0; j < p.count; j++) {
        let x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j);
        if (horn) {
          x = -1.18 + (x + 1.18) * w.horn;
          y = 2.732 + (y - 2.732) * w.horn;
          z *= 1 + (w.horn - 1) * 0.6;
        }
        if (ear) {
          x = -1.12 + (x + 1.12) * w.ear;
          y = 2.654 + (y - 2.654) * w.ear;
        }
        let h = T.MathUtils.smoothstep(y, 1.78, 2.46),
          t = h * w.turn,
          b = h * w.bow,
          u = x + 1.19,
          v = y - 2.52;
        let dx = u * Math.cos(b) - v * Math.sin(b);
        x = -1.19 + dx * Math.cos(t) - z * Math.sin(t) + w.bend * h;
        z = dx * Math.sin(t) + z * Math.cos(t);
        y = 2.52 + u * Math.sin(b) + v * Math.cos(b);
        x += (w.length - 1) * T.MathUtils.clamp(x, -0.85, 1.01);
        z *= 1 + (w.width - 1) * T.MathUtils.smoothstep(y, 0.7, 1.1) * (1 - h);
        a.setXYZ(j, x, y, z);
        const old = normals[i],
          nx = old.getX(j),
          ny = old.getY(j),
          nz = old.getZ(j),
          rx = nx * Math.cos(b) - ny * Math.sin(b);
        o.geometry.attributes.normal.setXYZ(
          j,
          rx * Math.cos(t) - nz * Math.sin(t),
          nx * Math.sin(b) + ny * Math.cos(b),
          rx * Math.sin(t) + nz * Math.cos(t),
        );
        if (y > top.y) top.set(x, y, z);
      }
      a.needsUpdate = true;
      o.geometry.attributes.normal.needsUpdate = true;
      o.geometry.computeBoundingBox();
      o.geometry.computeBoundingSphere();
      if (horn && o.visible && buds++ < w.flowers) {
        const bud = new T.Group();
        bud.position.copy(top);
        bud.rotation.set(0.3 * buds, 0.57 * buds, 0.4 * buds);
        for (let k = 0; k < 6; k++) {
          let m = new T.Mesh(
              new T.SphereGeometry(1, 16, 12),
              k === 5 ? strip : petal,
            ),
            r = k * 1.2566;
          m.scale.set(0.04, 0.052, 0.017);
          m.rotation.z = -r;
          m.position.set(0.046 * Math.sin(r), 0.046 * Math.cos(r), 0);
          if (k === 5) {
            m.scale.setScalar(0.022);
            m.position.set(0, 0, 0.018);
          }
          bud.add(m);
        }
        decor.add(bud);
      }
    });
  }
  // Seeded nearest-cell edges, glaze pooling and fine grain
  const noise = pad(1024),
    data = noise.createImageData(1024, 1024),
    hash = (a: number) => Math.sin(a * 397.7) * 0.36 + 0.5;
  for (let i = 0; !miniature && i < 1024 ** 2; i++) {
    let x = (i % 1024) / 24,
      y = (i >> 10) / 24,
      a = 5,
      b = 5;
    for (let u = (x | 0) - 1; u <= (x | 0) + 1; u++)
      for (let v = (y | 0) - 1; v <= (y | 0) + 1; v++) {
        let d =
          (x - u - hash(u + 87 * v)) ** 2 + (y - v - hash(v + 53 * u)) ** 2;
        if (d < a) {
          b = a;
          a = d;
        } else b = Math.min(d, b);
      }
    data.data[i * 4 + 3] = Math.max(0, 1 - (b - a) * 16) * 228 + hash(i) * 16;
  }
  noise.putImageData(data, 0, 0);
  function compose() {
    glaze.roughness = w.rough;
    glaze.clearcoat = w.coat;
    gild.fillStyle = w.metal;
    gild.fillRect(0, 0, N, N);
    goldMap.needsUpdate = true;
    surface.fillStyle = w.color;
    surface.fillRect(0, 0, N, N);
    surface.globalAlpha = w.crackle;
    surface.drawImage(noise.canvas, 0, 0, N, N);
    surface.globalAlpha = 1;
    mask.clearRect(0, 0, N, N);
    patina.clearRect(0, 0, N, N);
    patina.globalAlpha = w.crackle;
    patina.drawImage(noise.canvas, 0, 0, N, N);
    patina.globalAlpha = 1;
    layers.forEach((l, i) => {
      if (w.show[i]) {
        surface.drawImage(l.canvas, 0, 0);
        gild.drawImage(l.canvas, 0, 0);
        if (i === 2) mask.drawImage(l.canvas, 0, 0);
      }
    });
    mask.globalCompositeOperation = "source-in";
    mask.fillStyle = "#bbbbbb";
    mask.fillRect(0, 0, N, N);
    mask.globalCompositeOperation = "source-over";
    patina.drawImage(mask.canvas, 0, 0);
    patina.globalCompositeOperation = "destination-over";
    patina.fillStyle = "#777";
    patina.fillRect(0, 0, N, N);
    patina.globalCompositeOperation = "source-over";
    map.needsUpdate = grain.needsUpdate = relief.needsUpdate = true;
    glaze.sheen = w.thickness * 0.34;
    glaze.sheenColor.set(w.color);
    glaze.ior = 1.42 + w.thickness * 0.36;
  }
  shape();
  compose();
  return { root, meshes, shape, compose, glaze, layers, decor, plinth };
}
