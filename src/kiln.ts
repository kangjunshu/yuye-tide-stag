import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { paper, layout } from "./atelier";
import { river } from "./river";
import "./kiln.css";

type Stroke = { y: number; color: string; kind: number };
const fresh = () => ({
  r: Array.from(
    { length: 51 },
    (_, j) =>
      0.66 +
      0.11 * Math.sin((Math.PI * j) / 50) -
      0.05 * Math.cos((Math.PI * j) / 25),
  ),
  height: 1.46,
  wall: 0.098,
  dry: 0,
  heat: 0,
  quality: 0,
  phase: 0,
  marks: [] as Stroke[],
  stops: [] as number[],
  base: 0,
});
type Pot = ReturnType<typeof fresh>;
const hues = ["#ebebd9", "#a4c9bb", "#c2d6dc", "#292e39"];
const colors = ["#17487b", "#458573", "#b64933", "#cb9b4c", "#f4eed3"];
const $ = (id: string) => document.getElementById(id)!;
const clamp = T.MathUtils.clamp;
export async function kiln() {
  document.body.className = "kiln";
  document.body.innerHTML = `<canvas></canvas><header><button id="home">← 塑鹿</button><strong>窑记</strong><button id="shelf">器藏</button></header>
 <div id="note"><h1></h1><p></p></div><div id="gauge"><i></i><b></b></div>
 <div id="picks"></div><footer><div id="tools"></div><button id="action"></button></footer><dialog></dialog><div id="load">正在开窑</div>`;
  let db = {
    pot: fresh(),
    collection: [] as Pot[],
    coins: 0,
    sales: 0,
    premium: false,
  };
  try {
    const saved = localStorage.getItem("tide.workshop");
    if (saved) db = JSON.parse(saved);
  } catch {}
  const credit = Number(localStorage.getItem("jade.credit"));
  if (credit > 0) {
    db.coins += credit;
    db.sales++;
    localStorage.setItem("tide.workshop", JSON.stringify(db));
    localStorage.removeItem("jade.credit");
  }
  let p = db.pot;
  p.wall ??= 0.098;
  p.dry ??= 0;
  const stamp = Number(new URLSearchParams(location.search).get("stamp"));
  if (
    [6, 7, 9].includes(stamp) &&
    localStorage.getItem("kiln.mission") === String(stamp)
  ) {
    if (!p.stops.includes(stamp)) p.stops.push(stamp);
    localStorage.removeItem("kiln.mission");
  }
  history.replaceState(null, "", "?kiln");
  function save() {
    db.pot = p;
    try {
      localStorage.setItem("tide.workshop", JSON.stringify(db));
    } catch {
      hint("本机存储已满，本轮暂存于页面。");
    }
  }
  const canvas = document.querySelector("canvas")!,
    dialog = document.querySelector("dialog")!,
    caption = document.querySelector("h1")!,
    hint = (v: string) => (document.querySelector("p")!.textContent = v);
  $("home").onclick = () => location.assign("./?jade");
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.setClearColor(0, 0);
  r.toneMapping = T.ACESFilmicToneMapping;
  const cam = new T.OrthographicCamera(),
    scene = new T.Scene(),
    pm = new T.PMREMGenerator(r),
    env = new RoomEnvironment();
  scene.environment = pm.fromScene(env, 0.04).texture;
  env.dispose();
  pm.dispose();
  const key = new T.DirectionalLight(0xffebd2, 2.1),
    rim = new T.DirectionalLight(0xaccada, 1.6),
    sky = new T.HemisphereLight(0xffffff, 0xdbb289, 0.52);
  key.position.set(-4, 6, 4);
  rim.position.set(3, 4, -4);
  const fire = new T.PointLight(0xff7230, 0, 7);
  fire.position.set(0, 0.62, 1.4);
  const loader = new GLTFLoader();
  const [wheel, oven] = await Promise.all(
    ["Wheel", "Hearth"].map(
      async (n) => (await loader.loadAsync("./" + n + ".glb")).scene,
    ),
  );
  const map = river();
  if (db.premium) colors.push("#734369");
  const mooring = Number(sessionStorage.getItem("tide.mooring"));
  if (p.phase === 3 && mooring) map.dock(mooring - 1);
  const plinth = new T.Mesh(
    new T.CylinderGeometry(1.41, 1.48, 0.39, 96),
    new T.MeshStandardMaterial({ color: 0x674639, roughness: 0.94 }),
  );
  plinth.position.y = -0.201;
  scene.add(plinth);
  const dark = paper(256, 256),
    fall = dark.createRadialGradient(128, 128, 0, 128, 128, 128);
  fall.addColorStop(0, "#190a04ed");
  fall.addColorStop(0.65, "#190a04ac");
  fall.addColorStop(1, "#190a0400");
  dark.fillStyle = fall;
  dark.fillRect(0, 0, 256, 256);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(dark.canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.006;
  scene.add(shadow);
  const stem = new T.Mesh(
    new T.CylinderGeometry(0.597, 0.73, 6, 96),
    new T.MeshStandardMaterial({ color: 0x71381b }),
  );
  stem.position.y = -4.88;
  wheel.add(stem);
  const band = new T.Mesh(
    new T.CylinderGeometry(0.615, 0.615, 0.09, 96),
    new T.MeshStandardMaterial({
      color: 0xbb8648,
      metalness: 0.7,
      roughness: 0.36,
    }),
  );
  band.position.y = -1.89;
  wheel.add(band);

  const c = paper(1536, 768),
    tex = new T.CanvasTexture(c.canvas),
    bump = paper(512, 512),
    random = layout();
  for (let y = 0; y < 512; y++) {
    const v = 120 + Math.sin(y * 0.6) * 13 + random() * 7;
    bump.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
    bump.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 45000; i++) {
    bump.fillStyle = "#65504428";
    bump.fillRect(random() * 512, random() * 512, 1, 1);
  }
  const relief = new T.CanvasTexture(bump.canvas);
  tex.anisotropy = 4;
  tex.colorSpace = T.SRGBColorSpace;
  const clay = new T.MeshPhysicalMaterial({
    map: tex,
    bumpMap: relief,
    roughness: 0.84,
    side: T.DoubleSide,
  });
  const vessel = new T.Mesh(new T.BufferGeometry(), clay);
  scene.add(sky, rim, key, fire, oven, wheel, vessel, map.group);
  // Cross section runs from the foot around a rounded lip, then down to the inner floor.
  function shape() {
    shadow.scale.setScalar(p.r[0] * 1.36);
    const path = [new T.Vector2(0, 0)],
      rad = p.r,
      h = p.height,
      n = rad.length - 1;
    rad.forEach((a, i) => path.push(new T.Vector2(a, (h * i) / n)));
    for (let j = 1; j < 10; j++)
      path.push(
        new T.Vector2(
          rad[n] -
            (p.wall ?? 0.098) / 2 +
            ((p.wall ?? 0.098) / 2) * Math.cos((Math.PI * j) / 10),
          h + ((p.wall ?? 0.098) / 2) * Math.sin((Math.PI * j) / 10),
        ),
      );
    for (let i = n; i >= 0; i--)
      path.push(
        new T.Vector2(
          rad[i] - (p.wall ?? 0.098),
          0.113 + ((h - 0.113) * i) / n,
        ),
      );
    path.push(new T.Vector2(0, 0.113));
    const geo = new T.LatheGeometry(path, 128);
    for (let i = 0; i < geo.attributes.uv.count; i++)
      geo.attributes.uv.setY(
        i,
        clamp(geo.attributes.position.getY(i) / h, 0, 1),
      );
    vessel.geometry.dispose();
    vessel.geometry = geo;
  }
  function surface() {
    const plain = p.phase < 2 && !p.heat;
    c.fillStyle = plain ? "#bc8261" : hues[p.base];
    c.fillRect(0, 0, 1536, 768);
    const rand = layout();
    for (let j = 0; j < 30000; j++) {
      c.fillStyle = j % 2 ? "#55372113" : "#f5e5da25";
      c.fillRect(rand() * 1536, rand() * 768, 1.6, 1.2);
    }
    if (!plain)
      for (let j = 0; j < Math.floor(1500 * (1 - p.quality)); j++) {
        c.fillStyle = "#5c321635";
        c.beginPath();
        c.arc(rand() * 1536, rand() * 768, rand() * 1.9, 0, Math.PI * 2);
        c.fill();
      }
    for (const { kind, y, color } of p.marks) {
      c.fillStyle = c.strokeStyle = color;
      c.lineWidth = 3;
      if (kind === 0) c.fillRect(0, y - 11, 1536, 22);
      else if (kind === 1) {
        for (let i = -1; i <= 24; i++)
          for (let k = 0; k < 4; k++) {
            c.beginPath();
            c.arc(i * 64, y + 25, 32 - k * 6, Math.PI, 2 * Math.PI);
            c.stroke();
          }
      } else {
        for (let i = 0; i < 16; i++) {
          const x = i * 96 + 48;
          for (let j = 0; j < 5; j++) {
            const a = 1.257 * j;
            c.beginPath();
            c.ellipse(
              x + Math.cos(a) * 16,
              y + Math.sin(a) * 16,
              13,
              10,
              a,
              0,
              Math.PI * 2,
            );
            c.fill();
          }
          c.save();
          c.fillStyle = "#eac572";
          c.beginPath();
          c.arc(x, y, 5, 0, 7);
          c.fill();
          c.restore();
        }
      }
    }
    tex.needsUpdate = true;
    clay.bumpScale = plain ? 0.045 : 0.009;
    clay.roughness = plain ? 0.8 : 0.22;
    clay.clearcoat = plain ? 0 : 0.78;
  }
  const fireGeo = new T.PlaneGeometry(4.4, 2.8),
    flames = new T.Group();
  const flameMat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { t: { value: 0 }, heat: { value: 0 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float t,heat;
 void main(){float y=v.y,x=v.x;float a=sin(19.*x+sin(6.*y-t*4.)+t)+sin(x*45.+sin(8.*y-t*5.))+sin(x*77.+sin(16.*y-t*6.));
 float h=(.18+heat*.65)*(.75+.17*a);float f=(1.-smoothstep(.0,max(.01,h),y))*smoothstep(0.,.18,min(x,1.-x));
 gl_FragColor=vec4(mix(vec3(1.,.13,.012),vec3(1.,.89,.35),f*f),f*(.26+heat*.74));}`,
  });
  for (const z of [-1.25, 1.18]) {
    const o = new T.Mesh(fireGeo, flameMat);
    o.scale.y = z > 0 ? 0.35 : 1;
    o.position.set(0, 1.4 * o.scale.y - 0.14, z);
    flames.add(o);
  }
  scene.add(flames);
  const sparks = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({ size: 0.024, color: 0xffc260, transparent: true }),
  );
  const ash = new Float32Array(3 * 145);
  sparks.geometry.setAttribute("position", new T.BufferAttribute(ash, 3));
  flames.add(sparks);
  let height = 0,
    width = 0;
  function resize() {
    const aspect = innerWidth / innerHeight;
    height =
      p.phase === 3 ? Math.max(12, 9 / aspect) : Math.max(5.45, 3.85 / aspect);
    width = height * aspect;
    cam.left = -width / 2;
    cam.right = width / 2;
    cam.top = height / 2;
    cam.bottom = -height / 2;
    cam.near = 0.01;
    cam.far = 100;
    cam.updateProjectionMatrix();
    cam.position.set(0, p.phase === 1 ? 2.68 : 4.25, 11);
    cam.lookAt(0, 1.04, 0);
    r.setPixelRatio(
      Math.min(devicePixelRatio, 2, 2000 / Math.max(innerWidth, innerHeight)),
    );
    r.setSize(innerWidth, innerHeight, false);
  }
  window.addEventListener("resize", resize);
  let spin = true,
    drag = false,
    lastX = 0,
    lastY = 0,
    level = 0.5,
    side = 1,
    turn = 0,
    color = 0,
    kind = 1,
    near = -1,
    heat = 0,
    elapsed = 0,
    score = 0,
    running = false,
    clock = 0,
    view: Pot | undefined;
  let chamber = 0;
  let bids: number[] = [],
    names: string[] = [],
    lot = 0,
    timer = 0;
  const undo: Pot[] = [],
    redo: Pot[] = [];
  function edit() {
    redo.length = 0;
    undo.push(structuredClone(p));
    if (undo.length > 24) undo.shift();
    p.dry = 0;
  }
  function btn(host: HTMLElement, title: string, act: () => void) {
    const b = document.createElement("button");
    b.textContent = title;
    b.onclick = act;
    host.append(b);
    return b;
  }
  const tool = (name: string, fn: () => void) => btn($("tools"), name, fn);
  function show(title: string) {
    dialog.innerHTML = "";
    btn(dialog, "关闭 ×", () => dialog.close());
    const h = document.createElement("h2");
    h.textContent = title;
    dialog.append(h);
    dialog.showModal();
  }
  function reset() {
    sessionStorage.removeItem("tide.mooring");
    map.dock(-1);
    undo.length = redo.length = 0;
    p = fresh();
    go(0);
  }
  $("shelf").onclick = () => {
    show("器藏 · " + db.coins + " 文");
    const line = document.createElement("p");
    line.textContent =
      "已成交 " + db.sales + " 件　自留 " + db.collection.length + " 件";
    dialog.append(line);
    if (!db.premium && db.coins >= 80)
      btn(dialog, "用八十文换一盒紫彩", () => {
        db.coins -= 80;
        db.premium = true;
        colors.push("#734369");
        save();
        selections();
        dialog.close();
        hint("紫彩已放入色盘，可在上彩时使用。");
      });
    if (db.premium) line.textContent += "　已藏紫彩";
    db.collection.forEach((m, i) =>
      btn(
        dialog,
        "第 " + (i + 1) + " 件 · " + m.marks.length + " 道纹饰",
        () => {
          dialog.close();
          view = p;
          p = structuredClone(m);
          go(5);
        },
      ),
    );
  };
  const pick = (title: string, fn: () => void) => btn($("picks"), title, fn);
  function selections() {
    $("picks").replaceChildren();
    if (p.phase !== 2) return;
    for (let i = 0; i < colors.length; i++) {
      const s = pick("", () => {
        color = i;
        selections();
      });
      s.style.background = colors[i];
      s.className = "ink" + (color === i ? " chosen" : "");
      s.ariaLabel = ["青花", "松绿", "赭红", "泥金", "月白", "紫彩"][i];
    }
    for (const [i, label] of ["弦纹", "水波", "梅花"].entries())
      pick(label, () => {
        kind = i;
        selections();
      }).className = kind === i ? "active" : "";
  }
  function action(text: string, fn: () => void) {
    $("action").textContent = text;
    $("action").onclick = fn;
  }
  function go(i: number) {
    clay.map = tex;
    clay.needsUpdate = true;
    clay.color.setHex(
      i >= 2 && p.heat
        ? p.quality > 0.6
          ? 0xffffff
          : p.quality > 0.3
            ? 0xfff5df
            : 0xffdfbf
        : 0xffffff,
    );
    clay.emissive.setHex(0);
    fire.intensity = 0;
    chamber = 0;
    vessel.position.z = shadow.position.z = plinth.position.z = 0;
    p.phase = i;
    drag = false;
    near = -1;
    running = false;
    heat = 0;
    elapsed = 0;
    score = 0;
    spin = true;
    turn = 0;
    if (i !== 5) save();
    document.body.dataset.mode = String(i);
    $("shelf").hidden = i === 5 || i === 4 || i === 1;
    $("tools").replaceChildren();
    selections();
    plinth.visible = i === 1;
    shadow.visible = i !== 3;
    scene.environmentIntensity = i === 1 ? 0.09 : 0.57;
    key.intensity = i === 1 ? 0.46 : 1.75;
    rim.intensity = i === 1 ? 0.14 : 1.18;
    sky.intensity = i === 1 ? 0.15 : 0.44;
    wheel.visible = i !== 3 && i !== 1;
    oven.visible = flames.visible = i === 1;
    map.group.visible = i === 3;
    vessel.visible = i !== 3;
    map.labels.forEach((b, j) => {
      b.hidden = i !== 3;
      b.onclick = () => map.move(j);
      b.textContent =
        map.sites[j][2] + (p.stops.includes(map.sites[j][3]) ? " ✓" : "");
    });
    resize();
    shape();
    surface();
    caption.textContent = ["拉坯", "守窑", "上彩", "行舟", "潮市", "器藏"][i];
    if (i === 0) {
      hint("横拖收放，竖拖提坯。试着给祖父拉一只盛海的碗。");
      tool("退一步", () => {
        const a = undo.pop();
        if (a) redo.push(structuredClone(p));
        if (a) {
          p = a;
          shape();
          save();
        }
      });
      tool("重揉", () => {
        edit();
        p = fresh();
        shape();
        save();
      });
      tool("重做", () => {
        const a = redo.pop();
        if (a) {
          undo.push(structuredClone(p));
          p = a;
          shape();
          save();
        }
      });
      tool("修坯", () => {
        show("修坯 · 试模");
        const info = document.createElement("p");
        dialog.append(info);
        function inspect() {
          const slender = p.height / (2 * p.r[0]),
            uneven = Math.max(
              ...p.r
                .slice(1, -1)
                .map((v, j) => Math.abs(v * 2 - p.r[j] - p.r[j + 2])),
            );
          const q = clamp(
            1 -
              Math.max(0, slender - 1.6) * 0.21 -
              uneven * 2 -
              Math.abs(p.wall - 0.09) * 2,
            0.08,
            1,
          );
          info.textContent =
            "壁厚 " +
            Math.round(p.wall * 100) +
            " 格 · " +
            (slender > 2
              ? "足窄，试着展宽底足"
              : uneven > 0.05
                ? "侧壁折痕明显，试试刮泥"
                : "重心稳，适合晾坯");
          return q;
        }
        inspect();
        const change = (f: () => void) => {
          edit();
          f();
          inspect();
          shape();
          save();
        };
        for (const [i, n] of ["盏", "瓶", "盘", "杯"].entries())
          btn(dialog, n, () =>
            change(() => {
              p.height = [0.78, 2.32, 0.5, 1.37][i];
              p.r = p.r.map((_, j) => {
                const u = j / 50;
                return [
                  0.36 + 0.71 * u ** 0.68,
                  0.47 + 0.42 * Math.sin(u * 4.73) + 0.26 * u,
                  0.48 + 0.78 * u,
                  0.52 + 0.09 * u,
                ][i];
              });
            }),
          );
        for (const n of [-1, 1])
          btn(dialog, n === 1 ? "加厚" : "削薄", () =>
            change(() => (p.wall = clamp(p.wall + 0.01 * n, 0.045, 0.15))),
          );
        btn(dialog, "展足", () =>
          change(
            () =>
              (p.r = p.r.map((a, i) =>
                Math.min(1.28, a + 0.08 * Math.exp((-i * i) / 45)),
              )),
          ),
        );
        btn(dialog, "平口", () => change(() => p.r.fill(p.r[47], 48)));
        btn(dialog, "刮泥", () =>
          change(
            () =>
              (p.r = p.r.map((v, i) =>
                i && i < 50 ? (p.r[i - 1] + 2 * v + p.r[i + 1]) / 4 : v,
              )),
          ),
        );
        btn(dialog, "晾坯", () => {
          p.dry = inspect();
          dialog.close();
          save();
          clay.color.setHex(0xe7cfb6);
          clay.roughness = 0.92;
          hint(
            "坯色转浅 · 修整 " +
              Math.round(p.dry * 100) +
              " 分。再次揉捏会重新润坯。",
          );
        });
      });
      action("入窑 →", () => go(1));
    } else if (i === 1) {
      spin = false;
      if (p.heat) {
        hint("素烧完成，可以上彩了。");
        action("出窑上彩 →", () => go(2));
        return;
      }
      hint("火从窑底起。点火后调节风门，让指针跟住金区。");
      tool("修坯", () => go(0));
      action("点火", () => {
        running = true;
        $("tools").replaceChildren();
        $("gauge").classList.add("on");
        action("收风降温", () => {
          draft = false;
        });
        tool("鼓风升温", () => {
          draft = true;
        });
        draft = true;
      });
    } else if (i === 2) {
      hint("轻点器身落纹，横拖转器。可叠印，也可不加纹饰。");
      tool("换底色", () => {
        p.base = (p.base + 1) % hues.length;
        surface();
        save();
      });
      tool("撤一笔", () => {
        p.marks.pop();
        surface();
        save();
      });
      action("装船 →", () => go(3));
    } else if (i === 3) {
      hint("点水面掌舵，或点地名靠岸。沿途接委托，也可直去潮市。");
      tool("转视角", () => map.rotate());
      tool("再上彩", () => go(2));
      action("去潮市 →", () => map.move(3));
    } else if (i === 4) {
      const ratio = p.height / (2 * Math.max(...p.r)),
        craft =
          55 +
          Math.round(
            p.quality * 82 +
              (p.dry || 0) * 15 +
              (p.marks.some((m) => m.color === "#734369") ? 13 : 0),
          ) +
          Math.min(5, p.marks.length) * 7 +
          new Set(p.marks.map((m) => m.kind)).size * 9 +
          20 * p.stops.length;
      const a = [
        ["茶肆", ratio < 0.86 ? 47 : 9],
        ["花房", ratio > 1.14 ? 55 : 13],
        ["行商", p.stops.length * 9 + 22],
      ] as const;
      const sorted = a
        .map(([n, v]) => ({ n, v: Math.round(craft * 0.72 + v) }))
        .sort((a, b) => a.v - b.v);
      bids = sorted.map((s, j) => s.v + j * 2);
      names = sorted.map((s) => s.n);
      lot = 0;
      timer = 0;
      tool("自留", () => {
        db.collection.push(structuredClone(p));
        reset();
        hint("已入器藏。可以再做一件。");
      });
      action("等待出价", () => {});
      hint(
        "模拟竞拍 · " + p.stops.length + " 枚渡印。茶肆喜宽碗，花房偏爱高瓶。",
      );
    } else {
      hint("拖动转看，原作仍留在器藏。");
      action("返回", () => {
        if (view) {
          p = view;
          view = undefined;
          go(p.phase);
        }
      });
    }
  }
  let draft = true;
  function updateFire(dt: number) {
    chamber += dt;
    const rail =
      (1 - T.MathUtils.smoothstep(chamber, 0, 1.35)) * 1.6 +
      (p.heat ? 1.32 : 0);
    plinth.position.z += (rail - plinth.position.z) * Math.min(1, dt * 5);
    shadow.position.z = vessel.position.z = plinth.position.z;

    if (running) {
      elapsed += dt;
      const cooling = elapsed >= 13,
        goal = elapsed < 4 ? 0.32 : elapsed < 8 ? 0.62 : 0.86;
      heat = clamp(
        heat + dt * (cooling ? -0.245 : draft ? 0.185 : -0.123),
        0,
        1,
      );
      if (!cooling) score += dt * Math.max(0, 1 - Math.abs(heat - goal) * 3.1);
      $("gauge").style.opacity = cooling ? "0" : "1";
      $("gauge").style.setProperty("--goal", goal * 100 + "%");
      $("gauge").style.setProperty("--at", heat * 100 + "%");
      hint(
        (cooling
          ? "封窑缓冷"
          : elapsed < 4
            ? "烘坯"
            : elapsed < 8
              ? "升火"
              : "保温") +
          "　" +
          Math.round(22 + heat * 1060) +
          " ℃　" +
          (cooling ? "请稍候" : draft ? "风门开" : "风门收"),
      );
      if (cooling && heat === 0) {
        running = false;
        p.quality = Math.min(1, (score / 13) * 0.8 + 0.2 * (p.dry || 0));
        p.heat = 1;
        save();
        $("gauge").classList.remove("on");
        $("gauge").style.opacity = "";
        $("tools").replaceChildren();
        hint(
          "素烧完成 · " +
            (p.quality > 0.6
              ? "火色匀净"
              : p.quality > 0.3
                ? "温润微黄"
                : "斑驳留痕") +
            "　可开窑上彩",
        );
        surface();
        clay.color.setHex(0xffefcf);
        action("出窑上彩 →", () => {
          clay.map = tex;
          clay.needsUpdate = true;
          go(2);
        });
      }
    }
    flameMat.uniforms.heat.value = heat;
    flameMat.uniforms.t.value = clock;
    key.intensity = p.heat ? 0.92 : 0.46;
    flames.visible = running;
    fire.intensity = running
      ? (1 + heat * 11) * (0.95 + 0.05 * Math.sin(clock * 23))
      : 0;
    clay.emissive.setRGB(heat ** 3 * 1.62, heat ** 4 * 0.29, 0.02 * heat);
    for (let j = 0; j < 145; j++) {
      ash[j * 3] = Math.sin(j * 74.21) * 1.45 + 0.1 * Math.sin(clock * 2 + j);
      ash[j * 3 + 1] = (j * 4.91 + clock * ((j % 4) + 2) * 0.31) % 3.14;
      ash[j * 3 + 2] = 1.07;
    }
    sparks.geometry.attributes.position.needsUpdate = true;
    sparks.material.opacity = 0.12 + heat * 0.85;
  }
  const ray = new T.Raycaster();
  function aim(e: PointerEvent) {
    const a = (e.clientX / innerWidth) * 2 - 1,
      b = 1 - (e.clientY / innerHeight) * 2;
    if (p.phase === 3) {
      map.sail(a, b, cam);
      return;
    }
    ray.setFromCamera(new T.Vector2(a, b), cam);
    return ray.intersectObject(vessel)[0]?.uv;
  }
  let length = 0;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || running || p.phase === 1) return;
    const pt = aim(e);
    if (p.phase === 0 && !pt) return;
    if (p.phase === 0) {
      edit();
    }
    lastX = e.clientX;
    lastY = e.clientY;
    length = 0;
    side = lastX < innerWidth / 2 ? -1 : 1;
    level = pt?.y ?? 0.5;
    canvas.setPointerCapture(e.pointerId);
    drag = true;
  };
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    length += Math.hypot(dx, dy);
    if (p.phase === 0) {
      const unit = height / innerHeight;
      p.height = clamp(p.height - dy * unit * 0.77, 0.5, 2.52);
      p.r = p.r.map((v, j) =>
        clamp(
          v +
            side *
              dx *
              unit *
              0.64 *
              Math.exp(-((j / 50 - level) ** 2) / 0.026),
          0.19,
          1.28,
        ),
      );
      for (let j = 1; j < 51; j++)
        p.r[j] = clamp(p.r[j], p.r[j - 1] - 0.066, p.r[j - 1] + 0.066);
      shape();
    } else if (p.phase === 3) aim(e);
    else turn += dx * 0.012;
  };
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    drag = false;
    if (p.phase === 2 && length < 10) {
      const pt = aim(e);
      if (pt) {
        p.marks.push({
          kind,
          color: colors[color],
          y: Math.round((1 - pt.y) * 768),
        });
        surface();
      }
    }
    if (!view) save();
  };
  canvas.onlostpointercapture = () => (drag = false);
  function sail(dt: number) {
    const i = map.update(dt, clock, cam);
    if (near === i) return;
    near = i;
    if (i < 0) {
      action("去潮市 →", () => map.move(3));
      hint("沿途可取三枚渡印，每枚令估价增加二十文。");
      return;
    }
    const [, , place, n] = map.sites[i];
    if (!n) {
      hint("潮市已到 · " + p.stops.length + " 枚渡印");
      action("上拍 →", () => go(4));
      return;
    }
    hint(
      place +
        "　" +
        (p.stops.includes(n)
          ? "渡印已收，可继续行船。"
          : i === 0
            ? "帮纸灯避雨"
            : i === 1
              ? "重燃桥灯"
              : "领白鹤入月"),
    );
    action(p.stops.includes(n) ? "去潮市 →" : "接委托 →", () => {
      if (p.stops.includes(n)) map.move(3);
      else {
        sessionStorage.setItem("tide.mooring", String(i + 1));
        save();
        location.assign("?mission=" + n);
      }
    });
  }
  let last = performance.now();
  function frame(t: number) {
    const dt = Math.max(0, Math.min(0.1, (t - last) / 1000));
    last = t;
    if (!dialog.open && !document.hidden) {
      clock += dt;
      if (p.phase === 3) sail(dt);
      else {
        if (spin && !drag) turn += dt * (p.phase === 0 ? 1.12 : 0.31);
        vessel.rotation.y = wheel.rotation.y = turn;
        if (p.phase === 1) updateFire(dt);
        const reduction =
          1 -
          0.047 *
            (p.heat
              ? 1
              : p.phase === 1
                ? T.MathUtils.smoothstep(elapsed, 4, 13)
                : 0);
        vessel.scale.setScalar(reduction);
        shadow.scale.setScalar(p.r[0] * 1.36 * reduction);
        if (p.phase === 4 && lot < 3) {
          timer += dt;
          if (timer > 1.28) {
            timer = 0;
            lot++;
            hint(
              names[lot - 1] +
                " 出价　" +
                bids[lot - 1] +
                " 文　·　" +
                lot +
                " / 3",
            );
            action("落槌 " + bids[lot - 1] + " 文", () => {
              const price = bids[lot - 1];
              db.coins += price;
              db.sales++;
              reset();
              hint("已成交 " + price + " 文。现有 " + db.coins + " 文。");
            });
          }
        }
      }
      r.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  go(p.phase);
  $("load").remove();
  requestAnimationFrame(frame);
}
