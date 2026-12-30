import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import { junk, stoneBridge, crane } from "./scene/passage";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export function river() {
  const group = new T.Group(),
    ship = junk(),
    bridge = stoneBridge();
  const sites: [number, number, string, number][] = [
    [-2.45, 4.1, "纸灯渡", 6],
    [0, 0.1, "石桥", 7],
    [2.65, -3.4, "鹤汀", 9],
    [0, -7.2, "潮市", 0],
  ];
  const water = new T.Mesh(
    new T.PlaneGeometry(160, 160),
    new T.ShaderMaterial({
      uniforms: { tone: { value: new T.Color(0xabcaca) }, time: { value: 0 } },
      vertexShader:
        "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform vec3 tone;uniform float time;
 void main(){
 float y=v.y,x=v.x;
 float w=sin(y*13.+sin(x*2.+time)+time)+sin(y*29.+sin(x*6.-time)*.6+time*1.3)*.5;
 vec3 c=mix(vec3(.033,.175,.19),vec3(.31,.59,.55),smoothstep(-9.,13.,y));
 c+=vec3(.3,.24,.17)*smoothstep(1.28,1.49,w)*(.35+.3*sin(x*2.+y+time));
 c+=.022*w;c=mix(c,tone,.13);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  group.add(water);
  const parts = new Map<number, T.BufferGeometry[]>();
  const add = (
    geo: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
  ) => {
    if (!parts.has(c)) parts.set(c, []);
    parts
      .get(c)!
      .push((geo.index ? geo.toNonIndexed() : geo).translate(x, y, z));
  };
  let seed = 331;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function house(x: number, z: number, n: number) {
    for (let j = 0; j < n; j++) {
      const y = 0.48 + j * 0.94,
        s = 1 - j * 0.085;
      add(
        new T.BoxGeometry(1.53 * s, 0.82, 1.15 * s),
        0xf4dfb7,
        x,
        y + 0.39,
        z,
      );
      for (const side of [-1, 1]) {
        add(
          new T.BoxGeometry(0.29, 0.38, 0.04),
          0x814537,
          x + side * 0.394 * s,
          y + 0.4,
          z + 0.58 * s,
        );
        add(
          new T.BoxGeometry(0.075, 0.79, 0.09),
          0x6c3022,
          x + side * 0.71 * s,
          y + 0.4,
          z + 0.59 * s,
        );
        const roof = new T.PlaneGeometry(2.17 * s, 1, 16, 8),
          p = roof.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const a = p.getX(i),
            b = p.getY(i) + 0.5;
          p.setXYZ(
            i,
            a,
            1.24 - 0.53 * Math.sqrt(b) + 0.21 * b * a ** 4,
            side * b * 0.91 * s,
          );
        }
        roof.computeVertexNormals();
        add(roof, 0x263e45, x, y, z);
      }
      add(new T.BoxGeometry(2 * s, 0.061, 0.09), 0x506264, x, y + 1.25, z);
    }
  }
  for (const side of [-1, 1])
    for (let j = -4; j <= 4; j++) {
      const x = side * (5.62 + 0.42 * Math.sin(j * 2)),
        z = j * 3.5;
      add(
        new T.SphereGeometry(1, 26, 14).scale(2.64, 0.83, 2.93),
        0x587069,
        x,
        -0.28,
        z,
      );
      for (let i = 0; i < 15; i++) {
        const a = rand() * 6.28;
        add(
          new T.SphereGeometry(1, 10, 8).scale(0.42, 0.38, 0.55),
          i % 2 ? 0x6e8179 : 0x909585,
          x + 2.38 * Math.cos(a),
          -0.08,
          z + 2.68 * Math.sin(a),
        );
      }
      for (let i = 0; i < 10; i++) {
        if (Math.abs(j) < 3 && i > 1) break;
        const a = x + (rand() - 0.38) * 2.64 * side,
          b = z + (rand() - 0.5) * 3.3;
        if (Math.abs(j) < 3 && Math.abs(a) < 6.2) continue;
        add(new T.CylinderGeometry(0.036, 0.07, 0.89), 0x60432b, a, 0.74, b);
        const color = [0xdd947c, 0xe9bbad, 0x2f6558, 0x809451][i % 4];
        for (let k = 0; k < 4; k++)
          add(
            new T.SphereGeometry(0.27 + rand() * 0.24, 10, 8),
            color,
            a + 0.24 * Math.cos(k * 2),
            1.19 + rand() * 0.47,
            b + 0.23 * Math.sin(k * 2),
          );
      }
      if (Math.abs(j) === 3) house(x - side * 1.31, z, j === -3 ? 4 : 1);
    }
  house(0, -9.7, 2);
  add(new T.BoxGeometry(5, 0.51, 1.94), 0x77563b, 0, 0.13, -9.49);
  for (const [color, arr] of parts) {
    group.add(
      new T.Mesh(
        mergeGeometries(arr),
        new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
      ),
    );
    arr.forEach((x) => x.dispose());
  }
  bridge.g.scale.setScalar(0.63);
  group.add(bridge.g, ship);
  ship.scale.setScalar(0.36);
  const flock = Array.from({ length: 4 }, crane);
  flock.forEach((b) => group.add(b.g));
  const labels = sites.map(([, , title]) => {
    const b = document.createElement("button");
    b.className = "pier";
    b.textContent = title;
    document.body.append(b);
    return b;
  });
  let x = 0,
    z = 7.4,
    tx = x,
    tz = z,
    angle = 0,
    turn = 0;
  const pointer = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    hit = new T.Vector3();
  function sail(u: number, v: number, camera: T.Camera) {
    pointer.setFromCamera(new T.Vector2(u, v), camera);
    if (pointer.ray.intersectPlane(plane, hit)) {
      tx = T.MathUtils.clamp(hit.x, -2.53, 2.53);
      tz = T.MathUtils.clamp(hit.z, -7.35, 8);
    }
  }
  function dock(i: number) {
    tx = x = sites[i]?.[0] ?? 0;
    tz = z = sites[i]?.[1] ?? 7.4;
  }
  function move(i: number) {
    tx = sites[i][0];
    tz = sites[i][1];
  }
  let loaded = false;
  async function banks() {
    const st = (await new GLTFLoader().loadAsync("./isles.glb")).scene;
    st.traverse((m) => {
      if (m.name.startsWith("Water")) m.visible = false;
    });
    st.position.y = 0.37;
    group.add(st);
    if (localStorage.getItem("jade.current")) {
      const { library, hart } = await import("./hart");
      const w = (await library()).find(
        (q) => q.id === Number(localStorage.getItem("jade.current")),
      );
      if (w) {
        const d = await hart(w, true);
        d.root.scale.setScalar(0.59);
        d.root.position.set(-2.95, 0.35, 0);
        const tender = new T.Mesh(
          new T.CylinderGeometry(1.12, 0.83, 0.27, 48),
          new T.MeshStandardMaterial({ color: 0x6a4430 }),
        );
        tender.scale.z = 0.56;
        tender.position.set(-2.95, 0.12, 0);
        ship.add(tender);
        ship.add(d.root);
        water.material.uniforms.tone.value.set(w.color);
      }
    }
  }
  function update(dt: number, t: number, camera: T.OrthographicCamera) {
    if (!loaded) {
      loaded = true;
      void banks().catch(console.warn);
    }
    const pathX = z * tz < 0 && Math.abs(z) < 2.3 ? 0 : tx;
    const pathZ =
      z * tz < 0 && Math.abs(z) < 2.3 && Math.abs(x) > 0.62 ? z : tz;
    const d = Math.hypot(pathX - x, pathZ - z),
      step = Math.min(d, dt * 3.3);
    if (d > 0.001) {
      const a = Math.atan2(-(pathZ - z), pathX - x);
      angle +=
        Math.atan2(Math.sin(a - angle), Math.cos(a - angle)) *
        Math.min(1, dt * 6);
      x += ((pathX - x) / d) * step;
      z += ((pathZ - z) / d) * step;
    }
    ship.scale.y =
      0.36 - 0.14 * (1 - T.MathUtils.smoothstep(Math.abs(z), 0.55, 1.9));
    ship.position.set(x, 0.025 * Math.sin(t * 2), z);
    ship.rotation.set(0.033 * Math.sin(t * 2), angle, 0.02 * Math.sin(t));
    water.material.uniforms.time.value = t;
    const center = T.MathUtils.clamp(z, -4.7, 4.7);
    camera.position.set(12 * Math.sin(turn), 14, center + 12 * Math.cos(turn));
    camera.lookAt(0, 0, center);
    camera.updateMatrixWorld();
    flock.forEach(({ g, wings }, j) => {
      g.scale.setScalar(0.44);
      g.position.set(
        2.1 * Math.sin(t * 0.37) - j * 0.54,
        1.87 + 0.35 * Math.cos(t + j),
        -4.6 + j * 0.66,
      );
      wings.forEach(
        (w, i) =>
          (w.rotation.x = (i ? 1 : -1) * (0.35 + 0.59 * Math.sin(t * 3 + j))),
      );
    });
    let near = -1;
    sites.forEach(([a, b], j) => {
      const p = new T.Vector3(a, j === 1 ? 2.32 : 0.86, b).project(camera),
        label = labels[j];
      label.style.left = (p.x + 1) * 50 + "%";
      label.style.top = (1 - p.y) * 50 + "%";
      label.hidden = Math.abs(p.x) > 0.85 || p.y > 0.65 || p.y < -0.61;
      if (Math.hypot(x - a, z - b) < 0.33) near = j;
    });
    return near;
  }
  return {
    group,
    dock,
    sites,
    labels,
    sail,
    update,
    move,
    rotate: () => (turn = turn === 0 ? 0.42 : 0),
  };
}
