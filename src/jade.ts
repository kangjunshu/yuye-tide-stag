import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { fresh, hart, library, pad, type Work, N, image } from "./hart";
import { atlas, names, tip } from "./brush";
import "./jade.css";
export async function jade() {
  document.body.className = "editor";
  document.body.innerHTML =
    '<main><canvas></canvas><div class="topline"><span>窑记</span>观潮<button class="back">入画 →</button></div><div id="msg">瓷鹿入室…</div><div class="tools"></div></main><div class="panel"><nav></nav><div id="tray"></div><div class="bottom row"></div></div>';
  const $ = (s: string) => document.querySelector<HTMLElement>(s)!,
    main = $("main"),
    tray = $("#tray"),
    tools = $(".tools"),
    bottom = $(".bottom"),
    canvas = document.querySelector("canvas")!;
  let timer = 0;
  function msg(s: string) {
    clearTimeout(timer);
    $("#msg").textContent = s;
    timer = window.setTimeout(() => ($("#msg").textContent = ""), 2800);
  }
  const list = await library(),
    w =
      list.find((a) => a.id === Number(localStorage.getItem("jade.current"))) ||
      fresh();
  const r = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    s = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.04, 100),
    o = new OrbitControls(cam, canvas);
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.08;
  const pm = new T.PMREMGenerator(r),
    room = new RoomEnvironment();
  s.environment = pm.fromScene(room, 0.04).texture;
  pm.dispose();
  room.dispose();
  s.environmentIntensity = 0.78;
  const key = new T.DirectionalLight(0xffebcf, 1.68),
    rim = new T.DirectionalLight(0xe1faff, 2.3),
    fire = new T.PointLight(0xff631c, 0, 6);
  key.position.set(-4, 6, 3);
  rim.position.set(3, 4, -3);
  fire.position.set(0, 0.9, 1);
  const deer = await hart(w),
    { root, meshes, shape, compose, layers } = deer;
  const shade = pad(256),
    grad = shade.createRadialGradient(128, 128, 0, 128, 128, 127);
  grad.addColorStop(0, "#1c261f95");
  grad.addColorStop(0.65, "#18231c48");
  grad.addColorStop(1, "#18231c00");
  shade.fillStyle = grad;
  shade.fillRect(0, 0, 256, 256);
  const sh = new T.Mesh(
    new T.PlaneGeometry(4.6, 1.8),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade.canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  sh.rotation.x = -Math.PI / 2;
  s.add(root, key, rim, sh, fire);
  sh.position.y = w.base ? -0.14 : 0;
  let tab = 0,
    paint = false,
    style = 0,
    ink = "#14396a",
    radius = 0.088,
    opacity = 1,
    mirror = false,
    layer = 0,
    angle = 0,
    stamp: HTMLImageElement | undefined,
    dirty = true,
    draw = false,
    project: ReturnType<typeof atlas> | undefined;
  let loaded = "",
    stage: T.Group | undefined,
    serial = 0,
    busy = false;
  function render() {
    dirty = true;
  }
  o.addEventListener("change", render);
  o.minDistance = 0.85;
  o.maxDistance = 15;
  function home() {
    const close = loaded === "hall" || loaded === "fire",
      f = close ? 1 : Math.max(1, 0.82 / cam.aspect);
    o.target.set(-0.12, close ? (loaded === "hall" ? 2.05 : 1.32) : 1.95, 0);
    cam.position.set(
      close ? 0.26 : -2 * f,
      close ? 2.38 : 2.88,
      close ? (loaded === "hall" ? 4.3 : 6.35) : 8.68 * f,
    );
    cam.fov = loaded === "hall" ? 41 : loaded === "fire" ? 39 : 34;
    cam.updateProjectionMatrix();
    o.update();
    render();
  }
  function resize() {
    const a = main.clientWidth,
      b = main.clientHeight;
    r.setPixelRatio(Math.min(2, devicePixelRatio));
    r.setSize(a, b, false);
    cam.aspect = a / b;
    cam.updateProjectionMatrix();
    home();
  }
  new ResizeObserver(resize).observe(main);
  resize();
  function frame() {
    if (dirty) {
      r.render(s, cam);
      dirty = false;
    }
    requestAnimationFrame(frame);
  }
  frame();
  async function scene(name: string) {
    if (name === loaded) return;
    let id = ++serial;
    if (stage) {
      s.remove(stage);
      stage.traverse((q) => {
        if (q instanceof T.Mesh) {
          if (q !== shelf) q.geometry.dispose();
          if (q !== shelf && q.material !== blaze) q.material.dispose();
        }
      });
      stage = undefined;
    }
    key.intensity = name === "hall" ? w.light : 1.68;
    root.position.x = shadow.position.x = name === "hall" ? w.place : 0;
    s.remove(shadow);
    loaded = name;
    main.classList.toggle("scene", !!name);
    root.scale.setScalar(name === "hall" ? 0.55 : name === "fire" ? 0.59 : 1);
    root.position.y = name === "hall" ? 0.99 : name === "fire" ? 0.074 : 0;
    sh.visible = !name;
    deer.plinth.visible = !name;
    o.minDistance = name ? 1.6 : 0.85;
    o.maxDistance = name === "hall" ? 4.65 : 15;
    o.maxAzimuthAngle = name === "fire" ? 0.22 : Infinity;
    o.minAzimuthAngle = -o.maxAzimuthAngle;
    o.maxPolarAngle = name ? 1.67 : Math.PI;
    home();
    if (name) {
      msg("开门中…");
      const st = (await new GLTFLoader().loadAsync("./" + name + ".glb")).scene;
      if (serial !== id) return;
      stage = st;
      s.add(stage);
      if (name === "fire") {
        st.add(shelf);
        for (const side of [-1, 1])
          for (let j = 0; j < 3; j++) {
            let m = new T.Mesh(new T.PlaneGeometry(0.68, 1.67), blaze);
            m.position.set(side * 1.32, 0.87, j - 0.8);
            m.rotation.y = 0.5 * side;
            st.add(m);
          }
      }
      shadow.position.y = name === "fire" ? 0.075 : 0.983;
      s.add(shadow);
      msg("");
      render();
    }
  }
  const button = (
    el: HTMLElement,
    label: string,
    fn: () => unknown,
    on?: boolean,
  ) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = async () => {
      if (busy) return;
      try {
        await fn();
      } catch (e) {
        console.error(e);
        msg("操作未完成，请检查存储空间或文件");
      }
    };
    if (on !== undefined) b.setAttribute("aria-pressed", String(on));
    el.append(b);
    return b;
  };
  function row() {
    let e = document.createElement("div");
    e.className = "row";
    tray.append(e);
    return e;
  }
  function text(t: string, tag = "p") {
    let a = document.createElement(tag);
    a.textContent = t;
    tray.append(a);
  }
  function label(t: string) {
    let e = document.createElement("label");
    e.textContent = t;
    tray.append(e);
    return e;
  }
  function field(t: string, v: string, fn: (v: string) => void, type = "text") {
    let a = document.createElement("input");
    a.type = type;
    a.value = v;
    a.maxLength = 20;
    a.oninput = () => fn(a.value);
    label(t).append(a);
    return a;
  }
  function range(
    t: string,
    v: number,
    min: number,
    max: number,
    fn: (v: number) => void,
    step = 0.01,
  ) {
    let a = field(t, "", (x) => fn(+x), "range");
    Object.assign(a, { min, max, step, value: v });
  }
  function select(
    t: string,
    items: string[],
    v: number,
    fn: (n: number) => void,
  ) {
    let a = document.createElement("select");
    items.forEach((n) => a.add(new Option(n)));
    a.selectedIndex = v;
    a.onchange = () => fn(a.selectedIndex);
    label(t).append(a);
  }
  function adjust(k: keyof Work, n: number | string, mat = false) {
    Object.assign(w, { [k]: n });
    if (mat) {
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          compose();
          render();
        });
      }
    } else {
      shape();
      if (w.damage) flaw();
      project = undefined;
      sh.position.y = w.base ? -0.14 : 0;
    }
    render();
  }
  type Snap = {
    i: number;
    canvas: HTMLCanvasElement;
    repair: number;
    damage: boolean;
  };
  let undo: Snap[] = [],
    redo: Snap[] = [];
  function keep(arr: Snap[], i: number) {
    const a = pad();
    a.drawImage(layers[i].canvas, 0, 0);
    arr.push({ i, canvas: a.canvas, repair: w.repair, damage: w.damage });
    if (arr.length > (innerWidth < 760 ? 4 : 8)) arr.shift();
  }
  function back(a: Snap[], b: Snap[]) {
    const q = a.pop();
    if (q) {
      keep(b, q.i);
      layers[q.i].clearRect(0, 0, N, N);
      layers[q.i].drawImage(q.canvas, 0, 0);
      w.repair = q.repair;
      w.damage = q.damage;
      flaw();
      compose();
      render();
    }
  }
  let started = false,
    brush: HTMLCanvasElement,
    last: T.Vector2 | undefined,
    pending = false;
  const ray = new T.Raycaster();
  function dab(e: PointerEvent) {
    const p = new T.Vector2(e.offsetX, e.offsetY),
      rect = canvas.getBoundingClientRect(),
      r0 = radius * (e.pointerType === "pen" ? 0.28 + 0.94 * e.pressure : 1);
    const count = last
      ? Math.ceil(
          last.distanceTo(p) /
            Math.max(
              0.85,
              ((r0 * rect.height) / o.getDistance()) *
                (style === 1 ? 0.18 : 0.55),
            ),
        )
      : 1;
    const vis = new Set(meshes.filter((m) => m.visible).map((m) => m.id));
    for (let i = 1; i <= count; i++) {
      const q = last ? last.clone().lerp(p, i / count) : p;
      ray.setFromCamera(
        new T.Vector2((q.x / rect.width) * 2 - 1, 1 - (q.y / rect.height) * 2),
        cam,
      );
      const h = ray
        .intersectObjects(meshes, false)
        .find((a) => a.object.visible);
      if (!h?.face) continue;
      if (!project) project = atlas(meshes);
      if (!started) {
        keep(undo, layer);
        redo = [];
        started = true;
      }
      const ctx = layers[layer];
      ctx.globalAlpha = opacity;
      ctx.globalCompositeOperation =
        style === 8 ? "destination-out" : "source-over";
      const n = h.face.normal.clone(),
        hit = root.worldToLocal(h.point);
      project(ctx, hit, n, r0, brush, vis);
      if (mirror) {
        hit.z *= -1;
        n.z *= -1;
        project(ctx, hit, n, r0, brush, vis);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      if (style === 4 && opacity > 0.16 && w.damage && layer === 2) {
        crackPts.forEach((p, i) => {
          if (p.distanceTo(hit) < Math.min(0.055, r0) && i % 2 === 0)
            w.repair |= 1 << (i / 2);
        });
        if (w.repair.toString(2).split("1").length > 16) {
          w.damage = false;
          w.history.push("以金循裂，补缮完成");
          flaw();
          msg("补缮完成 · 可再次入藏");
        }
      }
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          compose();
          render();
          pending = false;
        });
      }
    }
    last = p;
  }
  canvas.onpointerdown = (e) => {
    if (!paint || draw) return;
    if (style === 20 && !stamp) {
      msg("请先导入纹样");
      return;
    }
    if (!w.show[layer]) {
      msg("请先显示当前图层");
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    started = false;
    draw = true;
    last = undefined;
    brush = tip(style, ink, angle, stamp);
    dab(e);
  };
  canvas.onpointermove = (e) => {
    if (draw && canvas.hasPointerCapture(e.pointerId) && style < 9) dab(e);
  };
  canvas.onlostpointercapture = () => (draw = false);
  function saveData() {
    w.layers = layers.map((l) => l.canvas.toDataURL());
  }
  async function save(copy = false) {
    saveData();
    if (copy) {
      w.id = Date.now();
      w.date = new Date().toLocaleDateString();
    }
    const a = await library("put", w);
    list.splice(0, list.length, ...a);
    localStorage.setItem("jade.current", String(w.id));
    msg("已藏入本机 · " + w.title);
  }
  $(".back").onclick = async () => {
    if (busy) return;
    await save();
    location.assign("./?story&work=" + w.id);
  };
  function ui() {
    tray.replaceChildren();
    tools.replaceChildren();
    bottom.replaceChildren();
    $("nav").replaceChildren();
    ["塑形", "施釉", "绘瓷", "候火", "藏阁"].forEach((n, i) =>
      button(
        $("nav"),
        n,
        () => {
          tab = i;
          paint = i === 2;
          tray.scrollTop = 0;
          ui();
        },
        i === tab,
      ),
    );
    o.enabled = !paint;
    canvas.style.cursor = paint ? "crosshair" : "grab";
    void scene(tab === 3 ? "fire" : tab === 4 ? "hall" : "");
    button(
      tools,
      "环看",
      () => {
        paint = false;
        ui();
      },
      !paint,
    );
    button(
      tools,
      "落笔",
      () => {
        tab = 2;
        paint = true;
        ui();
      },
      paint,
    );
    button(tools, "归位", home);
    if (tab === 2) {
      button(tools, "撤销", () => back(undo, redo));
      button(tools, "重做", () => back(redo, undo));
    }
    if (tab === 0) {
      text("一鹿初成", "h2");
      text("窗下压着祖父的半张鹿稿。耳朵旁写着两个小字，听潮。");
      let z = row();
      for (const [i, t] of ["静立", "饮水", "回望"].entries())
        button(z, t, () => {
          adjust("bow", [0, 0.51, -0.09][i]);
          adjust("turn", [0, 0.1, -0.87][i]);
          ui();
        });
      (
        [
          ["length", "身长", 0.87, 1.21],
          ["width", "丰瘦", 0.79, 1.22],
          ["bend", "颈曲", -0.19, 0.14],
          ["turn", "回首", -1.22, 1.22],
          ["bow", "俯仰", -0.23, 0.6],
          ["ear", "耳长", 0.66, 1.25],
          ["horn", "角长", 0.56, 1.19],
          ["flowers", "梅花", 0, 10],
        ] as const
      ).forEach(([k, t, a, b]) =>
        range(t, w[k], a, b, (v) => adjust(k, v), k === "flowers" ? 1 : 0.01),
      );
      select("鹿角", ["错金", "疏枝", "同釉"], w.style, (v) =>
        adjust("style", v),
      );
      select("底座", ["无", "椭圆漆座", "八方漆座"], w.base, (v) =>
        adjust("base", v),
      );
      field("花色", w.bloom, (v) => adjust("bloom", v), "color");
    } else if (tab === 1) {
      text("试釉", "h2");
      text(
        "故宫藏汝窑天青釉盘，细看釉上有开片。试着转一转鹿身，看纹路怎样接住窗光。",
      );
      const z = row();
      ["天青", "粉青", "梅子青", "白瓷", "青花底", "乌金"].forEach((n, i) => {
        const c = [
          "#90bfba",
          "#b8d9c9",
          "#518f78",
          "#fff9e9",
          "#edf6ff",
          "#272b2d",
        ][i];
        let b = button(z, "", () => {
          adjust("color", c, true);
          ui();
        });
        b.title = n;
        b.ariaLabel = n;
        b.style.background = c;
        b.className = "sw";
      });
      field("釉色", w.color, (c) => adjust("color", c, true), "color");
      field("错金", w.metal, (c) => adjust("metal", c, true), "color");
      (
        [
          ["coat", "光泽"],
          ["rough", "粗糙"],
          ["thickness", "厚薄"],
          ["crackle", "开片"],
        ] as const
      ).forEach(([k, t]) => range(t, w[k], 0.01, 1, (v) => adjust(k, v, true)));
      text(
        "这里可自由调色，非实物配方。开片是釉面的细纹。胎体裂损才需要修补，金缮则以漆和金粉留下修复的痕迹。",
      );
    } else if (tab === 2) {
      select("笔法", names, style, (v) => {
        style = v;
        layer = v === 4 ? 2 : layer === 2 && v !== 8 ? 0 : layer;
        radius = v >= 9 ? 0.29 : 0.08;
        ui();
      });
      if (style === 20 && !stamp) {
        text("请先导入一张 PNG、JPEG 或 WebP 图。");
      }
      if (style === 12 || style === 16)
        text(
          "故宫藏青花鱼莲纹罐上，鱼在莲间游。这里的鱼与莲是分开画的，留一点空白给水。",
        );
      field("颜色", ink, (c) => (ink = c), "color");
      range("大小", radius, 0.014, 0.55, (v) => (radius = v));
      range("浓度", opacity, 0.04, 1, (v) => (opacity = v));
      range("旋转", angle, -3.14, 3.14, (v) => (angle = v));
      select("图层", ["底稿", "罩彩", "金饰"], layer, (v) => {
        layer = v;
        ui();
      });
      let z = row();
      button(
        z,
        "对称",
        () => {
          mirror = !mirror;
          ui();
        },
        mirror,
      );
      button(z, w.show[layer] ? "隐藏" : "显示", () => {
        w.show[layer] = !w.show[layer];
        compose();
        render();
        ui();
      });
      button(z, "清层", () => {
        keep(undo, layer);
        redo = [];
        layers[layer].clearRect(0, 0, N, N);
        compose();
        render();
      });
      const a = field("拓印", "", () => {}, "file");
      a.parentElement!.hidden = true;
      button(tray, "导入纹样", () => a.click());
      a.accept = "image/png,image/jpeg,image/webp";
      a.onchange = async () => {
        if (a.files?.length) {
          let u = URL.createObjectURL(a.files[0]);
          stamp = await image(u);
          URL.revokeObjectURL(u);
          style = 20;
          radius = 0.32;
          ui();
        }
      };
      text(
        "落笔时直接画在鹿身上。切换环看可旋转缩放。纹样为原创意绘，轻点一次即可拓印。",
      );
    } else if (tab === 3) kilnUI();
    else gallery();
    button(bottom, "制陶", async () => {
      await save();
      location.assign("./?kiln");
    });
    button(bottom, "存档", async () => {
      await save();
      if (tab === 4) ui();
    });
    button(
      bottom,
      ["试釉", "绘瓷", "入窑", "藏阁", "另存副本"][tab],
      async () => {
        if (tab === 4) await save(true);
        else {
          tab++;
          paint = tab === 2;
        }
        ui();
      },
    ).className = "primary";
  }
  let draft = 0.42,
    fuel = 0.6,
    mode = 0;
  const blaze = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, heat: { value: 0 } },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
 varying vec2 v; uniform float time,heat;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.5)))*43758.55);}
 float mist(vec2 p){vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
 void main(){float h=v.y;vec2 p=vec2(v.x*6.+sin(h*6.-time*4.)*.36,h*3.-time*3.);float a=mist(p)+.32*mist(p*2.4)+.21*mist(p*4.1);float d=a*(.55+.51*heat)-1.45*h-.22*abs(2.*v.x-1.);float f=smoothstep(.0,.36,d)*smoothstep(.5,.26,abs(v.x-.5));gl_FragColor=vec4(1.,.16+.59*f*f,.045*f,clamp(f*heat*1.5,0.,1.));}
`.replace(
      "smoothstep(.5,.26,abs(v.x-.5))",
      "(1.-smoothstep(.26,.5,abs(v.x-.5)))",
    ),
  });
  const shelf = new T.Mesh(
    new T.CylinderGeometry(1.07, 1.09, 0.07, 80),
    new T.MeshStandardMaterial({ color: 0xcdb599, roughness: 0.89 }),
  );
  shelf.position.y = 0.036;
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 64),
    new T.MeshBasicMaterial({
      map: sh.material.map,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1, 0.42, 1);
  const crackPts: T.Vector3[] = [];
  function flaw() {
    const ray = new T.Raycaster(),
      pts: T.Vector3[] = [];
    root.updateMatrixWorld();
    const body = meshes.find((a) => a.name === "Jade")!;
    for (let i = 0; i <= 38; i++) {
      let x = -0.4 + i * 0.023,
        y =
          1.58 -
          i * 0.011 +
          0.026 * Math.sin(i * 0.7) +
          0.011 * Math.cos(i * 3);
      ray.set(
        root.localToWorld(new T.Vector3(x, y, 1)),
        new T.Vector3(0, 0, -1),
      );
      const h = ray.intersectObject(body, false)[0];
      if (h)
        pts.push(root.worldToLocal(h.point).add(new T.Vector3(0, 0, 0.003)));
    }
    crackPts.splice(0, crackPts.length, ...pts);
    const old = root.getObjectByName("Fissure") as T.Mesh | undefined;
    if (old) {
      old.geometry.dispose();
      old.removeFromParent();
    }
    if (w.damage && pts.length > 2) {
      const line = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 80, 0.008, 7, false),
        darkLine,
      );
      line.name = "Fissure";
      root.add(line);
    }
  }
  const darkLine = new T.MeshStandardMaterial({ color: 0x52291c });
  function kilnUI() {
    text("一窑三候", "h2");
    text("火穿过两排松柴。先慢烘，再添柴升温，最后收风等窑冷。");
    select("窑气", ["清焰 · 温白", "还原 · 青碧"], mode, (i) => (mode = i));
    range("松柴", fuel, 0.1, 1, (v) => (fuel = v));
    range("风门", draft, 0.05, 1, (v) => (draft = v));
    const info = document.createElement("p");
    tray.append(info);
    info.textContent = w.damage
      ? "胎上有裂。用描金笔顺着侧腹深色裂线描补。"
      : w.heat
        ? "上次火记 · " + w.heat + " 分"
        : "火候模拟，非实际烧制参数。";
    if (w.damage) {
      button(tray, "去修补", () => {
        tab = 2;
        paint = true;
        style = 4;
        layer = 2;
        radius = 0.037;
        ui();
        home();
      });
      return;
    }
    const start = button(tray, "点火", async () => {
      if (!stage) {
        msg("窑室正在载入");
        return;
      }
      busy = true;
      o.enabled = false;
      start.disabled = true;
      start.textContent = "烧造中";
      home();
      const begin = performance.now(),
        doors = stage.children.filter((o) => o.name.startsWith("Door")),
        orig = doors.map((d) => d.position.x);
      let last = begin,
        heat = 0,
        err = 0,
        peak = 0,
        air = 0;
      const loop = (now: number) => {
        let t = Math.min(23, (now - begin) * 0.001),
          dt = Math.min(0.8, (now - last) * 0.001);
        last = now;
        let source =
          t < 16 ? fuel * (0.45 + 0.75 * draft) : 0.01 + draft * 0.16;
        heat += (source - heat) * (1 - Math.exp(-dt * 0.94));
        peak = Math.max(peak, heat);
        let goal = t < 5 ? 0.31 : t < 16 ? 0.89 : 0.07;
        err += dt * Math.abs(goal - heat);
        air += dt * draft;
        info.textContent =
          (t < 5
            ? "烘坯 · 减柴缓升"
            : t < 16
              ? "烧成 · 添柴开风"
              : "退火 · 闭风慢冷") +
          "　" +
          Math.round(25 + heat * 1340) +
          " ℃　" +
          Math.ceil(23 - t) +
          " 秒";
        const shut =
          T.MathUtils.smoothstep(t, 0, 2) *
          (1 - T.MathUtils.smoothstep(t, 19, 23));
        doors.forEach((d, i) => (d.position.x = orig[i] * (1 - 0.28 * shut)));
        const zoom = T.MathUtils.smoothstep(t, 19, 23);
        cam.position.z = 6.35 - zoom * 1.94;
        cam.position.y = 2.38 - zoom * 0.95;
        cam.lookAt(0, 1.32 - 0.35 * zoom, 0);
        blaze.uniforms.time.value = t;
        blaze.uniforms.heat.value = heat * 1.32;
        fire.intensity = heat * 26;
        s.environmentIntensity = 0.78 - shut * 0.55;
        key.intensity = 1.68 * (1 - shut * 0.89);
        deer.glaze.emissive.setRGB(
          heat ** 3,
          0.12 * heat ** 3,
          0.02 * heat ** 3,
        );
        render();
        if (t < 23) {
          requestAnimationFrame(loop);
          return;
        }
        busy = false;
        o.target.set(0, 0.97, 0);
        o.enabled = true;
        fire.intensity = blaze.uniforms.heat.value = 0;
        deer.glaze.emissive.set(0);
        w.heat = Math.round(
          Math.max(1, 100 - err * 5 - 20 * Math.abs(peak - 0.9)),
        );
        w.damage = peak > 1.085;
        w.history.push(
          (mode ? "还原" : "清焰") +
            " · " +
            w.heat +
            " 分 · " +
            (w.damage ? "胎裂待补" : "出窑") +
            " · " +
            new Date().toLocaleDateString(),
        );
        w.repair = 0;
        const c = new T.Color(w.color);
        c.lerp(
          new T.Color(mode ? "#357f76" : "#fff4dd"),
          0.09 + 0.16 * peak + 0.003 * air,
        );
        w.color = "#" + c.getHexString();
        w.rough = 0.39 - w.heat * 0.0026;
        w.crackle = Math.min(
          0.95,
          0.09 + Math.abs(peak - 0.86) * 0.9 + air * 0.009,
        );
        compose();
        flaw();
        ui();
        void save();
      };
      requestAnimationFrame(loop);
    });
    start.className = "primary";
  }
  function output(blob: Blob, ext: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (w.title || "观潮") + "." + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function picture(poster: boolean) {
    const ctx = pad(2000, 2500);
    const copy = new T.Scene();
    copy.environment = s.environment;
    copy.environmentIntensity = 0.79;
    const model = root.clone();
    model.position.set(0, 0, 0);
    model.scale.setScalar(1);
    model.children[root.children.indexOf(deer.plinth)].visible = true;
    copy.add(model, key.clone(), rim.clone());
    const camera = cam.clone();
    camera.aspect = 0.8;
    camera.position
      .copy(cam.position)
      .sub(o.target)
      .normalize()
      .multiplyScalar(10.7);
    camera.position.y += 2;
    camera.lookAt(0, 2, 0);
    camera.updateProjectionMatrix();
    const size = r.getSize(new T.Vector2()),
      ratio = r.getPixelRatio();
    try {
      r.setPixelRatio(1);
      r.setSize(2000, 2500, false);
      r.render(copy, camera);
      if (poster) {
        ctx.fillStyle = "#f5f1e5";
        ctx.fillRect(0, 0, 2000, 2500);
      }
      ctx.drawImage(canvas, 0, 0);
      if (poster) {
        ctx.fillStyle = "#214942";
        ctx.font = "78px serif";
        ctx.fillText(w.title, 120, 185, 1650);
        ctx.font = "44px serif";
        ctx.fillText(w.author + "   ·   " + w.date, 120, 2360, 1350);
        ctx.fillStyle = "#97391f";
        ctx.fillText("观 潮", 1710, 2360);
      }
      ctx.canvas.toBlob((b) => b && output(b, poster ? "海报.png" : "png"));
    } finally {
      r.setPixelRatio(ratio);
      r.setSize(size.x, size.y, false);
      render();
    }
  }
  const keys = [
    "tide.workshop",
    "jade.credit",
    "jade.orders",
    "yuye.ink.2",
    "kiln.mission",
    "jade.current",
  ];
  function gallery() {
    text("藏阁", "h2");
    field("题名", w.title, (x) => (w.title = x));
    field("落款", w.author, (x) => (w.author = x));
    text("转动展台，选定作品的角度。存档保留在当前浏览器。");
    range("展灯", key.intensity, 0.2, 3.8, (v) => {
      w.light = key.intensity = v;
      render();
    });
    range("展位", root.position.x, -0.45, 0.45, (v) => {
      w.place = root.position.x = shadow.position.x = v;
      render();
    });
    select(
      "入画",
      ["随釉", "梅雨", "月夜", "晴川"],
      w.theme,
      (v) => (w.theme = v),
    );
    button(tray, "拍下展厅", () => {
      r.render(s, cam);
      canvas.toBlob((b) => b && output(b, "展厅.png"));
    });
    let z = row();
    button(z, "透明图", () => picture(false));
    button(z, "海报", () => picture(true));
    button(z, "模型", async () => {
      const { GLTFExporter } =
        await import("three/examples/jsm/exporters/GLTFExporter.js");
      let model = root.clone();
      model.position.set(0, 0, 0);
      model.scale.setScalar(1);
      model.children[root.children.indexOf(deer.plinth)].visible = true;
      const a = (await new GLTFExporter().parseAsync(model, {
        binary: true,
      })) as ArrayBuffer;
      output(new Blob([a]), "glb");
    });
    button(z, "备份", () => {
      saveData();
      output(new Blob([JSON.stringify(w)]), "json");
    });
    const f = field("恢复", "", () => {}, "file");
    f.parentElement!.hidden = true;
    button(tray, "恢复备份", () => f.click());
    f.accept = ".json";
    f.onchange = async () => {
      if (!f.files?.length) return;
      try {
        const input = JSON.parse(await f.files[0].text()),
          all = input.version === 2;
        const pieces: Work[] = all ? input.list : [input];
        const start = Date.now();
        if (!Array.isArray(pieces) || !pieces.length) throw Error();
        const ids = new Map<number, number>();
        for (const [i, v] of pieces.entries()) {
          const a = { ...fresh(), ...v };
          if (
            !Object.entries(fresh()).every(
              ([k, t]) => typeof a[k as keyof Work] === typeof t,
            ) ||
            !Array.isArray(a.history) ||
            !Array.isArray(a.layers) ||
            a.layers.length !== 3 ||
            !a.layers.every(
              (x: string) => !x || /^data:image\/png;base64,/.test(x),
            ) ||
            !Array.isArray(a.show)
          )
            throw Error();
          await Promise.all(a.layers.filter(Boolean).map(image));
          ids.set(a.id, start + i);
          pieces[i] = { ...a, id: start + i };
        }
        if (all) {
          const state = input.data;
          if (
            !state ||
            keys.some((k) => state[k] !== null && typeof state[k] !== "string")
          )
            throw Error();
          if (
            state["tide.workshop"] &&
            !Array.isArray(JSON.parse(state["tide.workshop"]).pot.r)
          )
            throw Error();
          if (state["yuye.ink.2"]) JSON.parse(state["yuye.ink.2"]);
          const sales = JSON.parse(state["jade.orders"] || "{}");
          for (const [old, id] of ids) if (sales[old]) sales[id] = sales[old];
          state["jade.orders"] = JSON.stringify(sales);
          if (
            !confirm(
              "合并瓷鹿作品，并用备份中的器物、收入和故事进度恢复本机记录？",
            )
          )
            return;
        }
        await library("put", undefined, pieces);
        if (all)
          for (const k of keys) {
            const x = input.data[k];
            if (x == null) localStorage.removeItem(k);
            else localStorage.setItem(k, x);
          }
        open(ids.get(Number(input.data?.["jade.current"])) || start);
      } catch {
        msg("存档格式不符");
      }
    };
    function open(id: number) {
      localStorage.setItem("jade.current", String(id));
      location.assign("?jade");
    }
    button(tray, "＋ 另起新坯", async () => {
      await save();
      open(0);
    });
    w.history.slice(-3).forEach((n) => text(n));
    if (w.heat && !w.damage) {
      const bazaar = button(tray, "送样潮市", async () => {
        await save();
        bazaar.disabled = true;
        const workshop = JSON.parse(
          localStorage.getItem("tide.workshop") || "null",
        );
        const records = JSON.parse(localStorage.getItem("jade.orders") || "{}");
        if (records[w.id]) {
          text("此件已接单 · " + records[w.id] + " 文");
          return;
        }
        const value = Math.round(
          40 +
            w.heat * 0.8 +
            w.coat * 9 +
            w.flowers * 2 +
            Number(w.repair > 0) * 18 +
            layers.filter((l) =>
              l
                .getImageData(0, 0, N, N)
                .data.some((v, i) => i % 4 === 3 && v > 0),
            ).length *
              12,
        );
        const offers = [
          ["茶楼 · 喜素瓷", value + (!w.flowers ? 30 : 0)],
          ["渡口 · 收梅枝", value + w.flowers * 4],
          ["书院 · 寻低首鹿", value + (w.bow > 0.32 ? 35 : 0)],
        ] as const;
        text("模拟订件，交付复刻品，原作留藏。每件只接一单。");
        for (const [buyer, price] of offers)
          button(tray, buyer + "　" + price + " 文", () => {
            if (records[w.id]) return;
            records[w.id] = price;
            localStorage.setItem("jade.orders", JSON.stringify(records));
            if (workshop) {
              workshop.coins += price;
              workshop.sales++;
              localStorage.setItem("tide.workshop", JSON.stringify(workshop));
            } else
              localStorage.setItem(
                "jade.credit",
                String(Number(localStorage.getItem("jade.credit")) + price),
              );
            ui();
            msg("已接单 · 收入 " + price + " 文，可到制陶器藏兑换紫彩");
          });
        tray.scrollTop = tray.scrollHeight;
      });
    }
    button(tray, "备份全部", async () => {
      await save();
      const data = Object.fromEntries(
        keys.map((k) => [k, localStorage.getItem(k)]),
      );
      output(
        new Blob([JSON.stringify({ version: 2, list, data })]),
        "整库.json",
      );
    });
    for (const a of list) {
      const z = row();
      button(z, a.title + " · " + a.date, () => open(a.id), a.id === w.id);
      button(z, "删除", async () => {
        if (confirm("删除这件存档？")) {
          const all = await library("delete", a);
          list.splice(0, list.length, ...all);
          if (w.id === a.id) open(0);
          else ui();
        }
      });
    }
  }
  addEventListener("keydown", (e) => {
    if (busy || /INPUT|SELECT/.test((e.target as HTMLElement).tagName)) return;
    if (e.key === "Escape") {
      paint = false;
      ui();
    }
    if (e.key === "Home") home();
    if (e.ctrlKey || e.metaKey) {
      if (e.key === "s") {
        e.preventDefault();
        void save();
      }
      if (e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) back(redo, undo);
        else back(undo, redo);
      }
    }
  });
  flaw();
  ui();
  msg("");
}
