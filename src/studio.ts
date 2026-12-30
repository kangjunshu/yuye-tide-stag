import * as T from "three";
import { china, deer, paper, hills, dishes } from "./atelier";
import { lake } from "./lake";
import { tideAudio } from "./audio/tideAudio";
import { stoneBridge, junk, crane, parasol } from "./scene/passage";
import { Volume2, VolumeX } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

const story = [
  [
    "观潮",
    "窑口离海三百里。祖父说，他在一只鹿身上见过潮水。",
    "左右拖动，转看瓷鹿",
    "鹿背上有山。山脚下，留着一段空白。",
  ],
  [
    "素地",
    "祖父的底稿只画了半幅。我把鹿捧到窗边，山脚的水线断了。",
    "上下拖动，让窗光掠过釉面",
    "山色沉下去，肩头浮起一点青。",
  ],
  [
    "试色",
    "他的小碟里有三摊没用完的颜料。哪一种像你记得的海？",
    "轻触瓷碟，蘸取一色",
    "我把笔尖在碟沿上轻轻一捻。",
  ],
  [
    "补水",
    "山有了，水由你来画。落在鹿身上的那一笔，会跟着我们过河。",
    "在鹿身上画下水纹",
    "墨迹留在了瓷上。",
  ],
  [
    "候火",
    "小时候我总问，青色的海烧起来是什么颜色？祖父叫我守着窑口看。",
    "按住升温，在火色进入金色区时松手",
    "火退了。釉下那一笔，像隔着一层很薄的水。",
  ],
  [
    "开河",
    "那夜，我梦见自己走进了画里。山脚那一笔，成了岸。",
    "横向抹开水雾，看看你的画",
    "岸线从雾里露了出来。远处传来雨声。",
  ],
  [
    "听雨",
    "河上漂着一盏纸灯。再淋一会儿，就该灭了。",
    "把红伞拖到灯的正上方",
    "雨点沿着伞骨滚进河里，灯芯又亮了。",
  ],
  [
    "照桥",
    "灯漂到石桥下。在故乡，夜归的船要认桥头的灯。",
    "从左到右，轻点三组桥灯",
    "桥影合拢，一条船从暗处驶来。",
  ],
  [
    "借风",
    "祖父从前坐这种船，送瓷去海边。回程时，船舱里装什么？",
    "向右划风，送船过河",
    "船靠了岸。舱里只有一只盛着海水的碗。",
  ],
  [
    "引鹤",
    "一只白鹤低头饮水，翅尖沾上了碗里的月光。",
    "从白鹤起笔，画一条飞向月亮的路",
    "群鹤飞过，月亮还在碗里。",
  ],
  [
    "回潮",
    "醒来时，祖父的碗就在窗台上。我转过瓷鹿，终于看见了潮水。",
    "轻点倒影，开启潮声",
    "原来他把一趟回家的路，画在了这件小东西上。",
  ],
  [
    "落款",
    "这只鹿上，有他画的山，也有你添的水。",
    "留下名字，收好这张小像",
    "",
  ],
];
type Mark = { color: string; pts: number[][] };
const colors = ["#154575", "#226d67", "#a03c29"];
const $ = <E extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<E>(s)!;
export async function openStudio() {
  const mission = Number(new URLSearchParams(location.search).get("mission"));
  document.body.innerHTML = `<canvas></canvas><header><strong>YUYE</strong><div><button id="sound" aria-label="潮声"></button><button id="sculpt">塑鹿</button><button id="kiln">制陶</button><button id="book">卷目</button></div></header>
 <article><small></small><h1></h1><p></p></article>
 <aside></aside><footer><div><button id="prev">←</button><span></span></div><button id="next"></button></footer>
 <dialog><button id="close">合卷 ×</button><h2>观潮</h2><p>一件虚构的家传瓷鹿，一次从窑口到海边的梦。借天青釉的颜色、青花山水的笔意，讲祖孙二人的故事。试色与候火是互动演绎。</p><section></section><p>关掉页面后，笔迹和落款保存在这台设备的浏览器里。</p></dialog><div id="load">观 潮</div>`;
  const canvas = $<HTMLCanvasElement>("canvas"),
    r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.setClearColor(0, 0);
  const view = lake(r),
    u = view.u,
    scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  cam.position.z = 20;
  const wash = china(),
    paint = paper(1536, 1536),
    tex = new T.CanvasTexture(paint.canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  let { root, glaze, body } = await deer(r, scene, tex);
  const current = Number(localStorage.getItem("jade.current"));
  let custom = false,
    theme = 0,
    bankTone = "";
  const painted: number[][] = [];
  if (current) {
    const { library, hart } = await import("./hart");
    const w = (await library()).find((q) => q.id === current);
    if (w) {
      const d = await hart(w);
      root = d.root;
      glaze = d.glaze;
      custom = true;
      theme = w.theme || 0;
      d.plinth.visible = false;
      bankTone = w.color;
      // Reduce the visible pigment layers to an elevation profile, never infer their meaning.
      const small = paper(256, 256);
      d.layers.forEach((l, i) => {
        if (w.show[i]) small.drawImage(l.canvas, 0, 0, 256, 256);
      });
      const dots = small.getImageData(0, 0, 256, 256).data;
      for (let x = 0; x < 256; x++) {
        let mass = 0,
          height = 0;
        for (let y = 0; y < 256; y++) {
          const a = dots[(256 * y + x) * 4 + 3];
          mass += a;
          height += a * y;
        }
        if (mass > 10) painted.push([x * 6, (6 * height) / mass, 4]);
      }
    }
  }
  $("#sculpt").onclick = () => location.assign("./?jade");
  const key = new T.DirectionalLight(0xffebcc, 0.73),
    rim = new T.DirectionalLight(0xc8edff, 0.78);
  key.position.set(-4, 5, 4);
  rim.position.set(4, 4, -3);
  scene.add(root, key, rim, new T.HemisphereLight(0xffffff, 0x6c998e, 0.31));
  const pigments = dishes(colors);
  scene.add(pigments);
  const bridge = stoneBridge(),
    boat = junk(),
    birds = Array.from({ length: 5 }, crane),
    umbrella = parasol(0xb83623);
  const lamp = new T.Group();
  for (let j = 0; j < 10; j++) {
    const a = j * 0.628,
      petal = new T.Mesh(
        new T.SphereGeometry(0.1, 18, 14),
        new T.MeshStandardMaterial({ color: 0xffb789, emissive: 0xd85018 }),
      );
    petal.position.set(0.14 * Math.cos(a), 0.09, 0.14 * Math.sin(a));
    petal.scale.set(0.72, 1.42, 1);
    petal.rotation.z = -Math.cos(a) * 0.65;
    lamp.add(petal);
  }
  const light = new T.Mesh(
    new T.SphereGeometry(0.09, 18, 14),
    new T.MeshBasicMaterial({ color: 0xfff2a2 }),
  );
  light.position.y = 0.24;
  light.scale.y = 1.7;
  lamp.add(light);
  const shore = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  scene.add(bridge.g, boat, umbrella, lamp, shore, ...birds.map((b) => b.g));
  const page = $<HTMLDialogElement>("dialog"),
    info = $("aside"),
    next = $("#next"),
    prev = $<HTMLButtonElement>("#prev");
  let ch = 0,
    ink = 0,
    marks: Mark[] = [],
    name = "",
    success = new Set<number>(),
    fired = 0.5;
  try {
    const save = JSON.parse(localStorage.getItem("yuye.ink.2") || "{}");
    if (save.marks) {
      marks = save.marks;
      ink = save.ink;
      name = save.name;
      success = new Set(save.done);
      fired = save.fired;
    }
  } catch {}
  function save() {
    try {
      localStorage.setItem(
        "yuye.ink.2",
        JSON.stringify({ marks, ink, name, done: [...success], fired }),
      );
    } catch {}
  }
  function redraw() {
    paint.drawImage(wash.canvas, 0, 0);
    for (const m of marks) {
      paint.fillStyle = m.color;
      for (const [x, y, w] of m.pts) {
        paint.beginPath();
        paint.ellipse(x, y, w * 1.25, w, 0.4, 0, 7);
        paint.fill();
      }
    }
    tex.needsUpdate = true;
  }
  redraw();
  function landscape() {
    const c = paper(1600, 600),
      arr = custom ? painted : marks.flatMap((m) => m.pts);
    hills(c, 598, 275, colors[ink] + "48", ink + 3);
    // Convert the painted profile into an ink-wash bank, preserving changes of height.
    if (arr.length) {
      const trace = arr.slice(0, 40000).sort((a, b) => a[0] - b[0]);
      const ys = trace.map((p) => p[1]),
        x0 = trace[0][0],
        y0 = Math.min(...ys),
        w = Math.max(1, trace[trace.length - 1][0] - x0),
        h = Math.max(152, Math.max(...ys) - y0);
      const gradient = c.createLinearGradient(0, 170, 0, 600);
      const color = custom ? bankTone : marks[marks.length - 1].color;
      gradient.addColorStop(0, color + "b9");
      gradient.addColorStop(0.83, color + "91");
      gradient.addColorStop(1, color + "32");
      c.fillStyle = gradient;
      c.beginPath();
      c.moveTo(0, 600);
      let j = 0,
        h1 = 0;
      for (let x = 0; x <= 1600; x++) {
        while (j < trace.length - 1 && trace[j][0] < x0 + (w * x) / 1600) j++;
        h1 += ((trace[j][1] - y0) / h - h1) * (x === 0 ? 1 : 0.062);
        c.lineTo(
          x,
          253 +
            185 * h1 +
            12 * Math.sin(x * 0.022) +
            4 * Math.sin(x * 0.265) +
            1.7 * Math.cos(x * 1.57),
        );
      }
      c.lineTo(1600, 600);
      c.fill();
      c.strokeStyle = "#eed6a999";
      c.lineWidth = 2;
      c.stroke();
    }
    shore.material.map?.dispose();
    shore.material.map = new T.CanvasTexture(c.canvas);
    shore.material.map.colorSpace = T.SRGBColorSpace;
    shore.material.needsUpdate = true;
  }
  const audio = () => {
    $("#sound").innerHTML = renderToStaticMarkup(
      createElement(tideAudio.isEnabled() ? Volume2 : VolumeX, {
        size: 19,
        strokeWidth: 1.5,
      }),
    );
  };
  audio();
  $("#sound").onclick = () => {
    tideAudio.toggle();
    audio();
  };
  $("#book").onclick = () => {
    document
      .querySelectorAll("section button")
      .forEach((b, i) => b.classList.toggle("visited", success.has(i)));
    page.showModal();
  };
  $("#close").onclick = () => page.close();
  story.forEach(([title], i) => {
    const b = document.createElement("button");
    b.textContent = title;
    b.onclick = () => {
      page.close();
      go(i);
    };
    $("section").append(b);
  });
  let ar = 1,
    mobile = false,
    W = 10,
    H = 7,
    angle = -0.24,
    yaw = angle,
    scale = 1,
    pos = 0,
    t = 0,
    age = 0,
    progress = 0,
    pressed = false,
    lastX = 0,
    lastY = 0,
    hold = 0,
    shade = 0.18,
    ship = 0.24,
    bx = 0.37,
    by = 0.54,
    lights = 0,
    seal = false,
    guide = false,
    drag = false,
    strokeWind = 0;
  function resize() {
    ar = innerWidth / innerHeight;
    mobile = ar <= 1;
    u.moon.value = mobile ? 0.63 : 0.72;
    H = mobile ? Math.max(8.4, 4.35 / ar) : 6.45;
    W = ar * H;
    cam.left = -W / 2;
    cam.right = W / 2;
    cam.top = H * 0.755;
    cam.bottom = -H * 0.245;
    cam.updateProjectionMatrix();
    r.setPixelRatio(
      Math.min(devicePixelRatio, 2, 1900 / Math.max(innerWidth, innerHeight)),
    );
    r.setSize(innerWidth, innerHeight, false);
    view.resize();
    u.ar.value = ar;
  }
  resize();
  window.addEventListener("resize", resize);
  const xw = (n: number) => (n - 0.5) * W;
  let won = false,
    guard = 0,
    target = 0.73,
    Check = 0;
  const sequence = [1, 0, 2, 1];
  function done() {
    won = true;
    if (ch !== 11 && !success.has(ch)) {
      success.add(ch);
      save();
      tideAudio.playJadeChime();
    }
    $("article p").textContent = story[ch][3];
    next.textContent = story[ch + 1]?.[0] + "　→";
    if (ch === mission && [6, 7, 9].includes(ch)) {
      localStorage.setItem("kiln.mission", String(ch));
      next.textContent = "取印回船 →";
      next.onclick = () => location.assign("./?kiln&stamp=" + mission);
    }
  }
  function buttons() {
    info.replaceChildren();
    const btn = (str: string, fn: () => void) => {
      const b = document.createElement("button");
      b.textContent = str;
      b.onclick = fn;
      info.append(b);
      return b;
    };
    if (ch === 2) {
      ["青花", "石绿", "赭红"].forEach((n, i) => {
        btn(n, () => {
          ink = i;
          done();
          buttons();
        }).setAttribute("aria-pressed", String(ink === i));
      });
    } else if (ch === 3 && custom) {
      btn("重绘瓷鹿", () => location.assign("./?jade"));
      $("article p").textContent = "你落下的纹样留在瓷上。转动它，看看另一面。";
    } else if (ch === 3) {
      const undo = () => {
        marks.pop();
        redraw();
        if (!marks.length) {
          success.delete(3);
          $("article p").textContent = story[3][1];
          next.textContent = "候火　→";
        }
        save();
      };
      btn("换色", () => go(2));
      btn("撤一笔", undo);
      btn("洗去", () => {
        marks = [];
        undo();
      });
    } else if (ch === 11) {
      const field = document.createElement("input");
      field.placeholder = "落款";
      field.maxLength = 6;
      field.value = name;
      field.oninput = () => {
        name = field.value;
        save();
      };
      info.append(field);
      btn("保存小像", postcard);
    } else if (ch === 4)
      info.innerHTML =
        '<span>按住升温，指针入金区后松手</span><div id="heat"><b></b></div>';
    else info.textContent = story[ch][2];
  }
  function go(i: number) {
    pressed = false;
    guide = false;
    drag = false;
    strokeWind = 0;
    ch = i;
    won = false;
    guard = 0;
    Check = 0;
    document.body.dataset.scene = String(i);
    view.turn();
    document
      .querySelectorAll("section button")
      .forEach((button, j) => button.classList.toggle("here", j === ch));
    $("article").animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 540, easing: "ease-out" },
    );
    age = 0;
    progress = 0;
    hold = 0;
    shade = 0.18;
    ship = 0.24;
    bx = 0.37;
    by = 0.54;
    lights = 0;
    document.body.classList.toggle("dark", [4, 6, 7, 9].includes(ch));
    angle = [
      -0.27, 0.65, 0.05, 0, -0.56, 0.16, 0.25, 0.25, 0.25, 0.25, -0.4, -0.22,
    ][ch];
    $("small").textContent = ch
      ? "观潮　／　" + String(ch).padStart(2, "0")
      : "天青瓷鹿";
    $("h1").innerHTML = story[ch][0] + (ch ? "" : "<i>裕野</i>");
    $("article p").textContent = story[ch][1];
    $("footer span").textContent = String(i + 1).padStart(2, "0") + "　/　12";
    prev.disabled = !i;
    prev.style.visibility = i ? "visible" : "hidden";
    next.textContent = !i
      ? "入卷　→"
      : i === 11
        ? "回到卷首"
        : i === 2
          ? "补水　→"
          : i === 3 && marks.length
            ? "候火　→"
            : story[i + 1][0] + "　→";
    if (i >= 5 && i <= 9) landscape();
    info.removeAttribute("aria-label");
    if (i === 3) info.setAttribute("aria-label", "在鹿身上画下水纹");
    if (i === 3 && !marks.length)
      $("article p").textContent =
        "用手指在鹿身上添一笔水。等到了梦里，沿岸就能找到自己的笔迹。";
    if (i === 11 && !marks.length && !custom)
      $("article p").textContent = "留下名字，或回到补水一幕，给小鹿添一笔。";
    buttons();
    next.onclick = () => go((ch + 1) % story.length);
    if (ch === mission && [6, 7, 9].includes(ch)) {
      next.textContent = "回船";
      next.onclick = () => location.assign("./?kiln");
    }
    if (ch === 4) $("#kiln").textContent = "去拉坯";
    else $("#kiln").textContent = "制陶";
    if (mission === 6 && ch === 6)
      info.textContent = "拖住伞跟随纸灯，护住两秒";
    if (mission === 7 && ch === 7)
      info.textContent = "记住四次亮灯，照顺序点回去";
    if (mission === 9 && ch === 9)
      info.textContent = "按住白鹤，先掠过水面，再飞向月亮";
    if (ch === 3) {
      yaw = 0;
      pos = xw(mobile ? 0.525 : 0.69);
      scale = mobile
        ? Math.min(W * 0.283, H * 0.105)
        : Math.min(1.02, W * 0.128) * 1.14;
    }
    key.position.y = 5;
    wind = 0.37;
    if (ch === 11 || ch === 0) yaw = angle;
    tideAudio.playJadeChime(0.08);
  }
  prev.onclick = () => go(Math.max(0, ch - 1));

  window.addEventListener("keydown", (e) => {
    if (page.open || e.target instanceof HTMLInputElement) return;
    if (e.key === "ArrowRight") next.click();
    if (e.key === "ArrowLeft") prev.click();
  });
  const ray = new T.Raycaster();
  let prior: number[] | undefined, stroke: Mark | undefined;
  function brush(x: number, y: number) {
    ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - 2 * y), cam);
    const uv = ray.intersectObject(body, false)[0]?.uv;
    if (!uv) {
      prior = undefined;
      return;
    }
    if (!stroke) {
      stroke = { color: colors[ink], pts: [] };
      marks.push(stroke);
    }
    const a = uv.x * 1536,
      b = (1 - uv.y) * 1536;
    const [x0, y0] = prior || [a, b],
      n = Math.ceil(Math.hypot(x0 - a, y0 - b) / 4) + 1;
    for (let j = 1; j <= n; j++) {
      const k = j / n,
        pt = [x0 + (a - x0) * k, y0 + (b - y0) * k, Math.max(3, 11 - n * 0.35)];
      stroke.pts.push(pt);
      paint.fillStyle = stroke.color;
      paint.beginPath();
      paint.ellipse(pt[0], pt[1], 1.25 * pt[2], pt[2], 0.4, 0, 7);
      paint.fill();
    }
    prior = [a, b];
    tex.needsUpdate = true;
  }
  function gesture(e: PointerEvent, first = false) {
    const x = e.clientX / innerWidth,
      y = e.clientY / innerHeight,
      dx = first ? 0 : x - lastX,
      dy = first ? 0 : y - lastY;
    lastX = x;
    lastY = y;
    if (first) u.touch.value.set(x, Math.min(0.245, 1 - y), t);
    if (ch === 2 && first) {
      const hit = Math.round((x - 0.5) / 0.295) + 1;
      if (hit >= 0 && hit < 3 && Math.abs(y - 0.658) < 0.13) {
        ink = hit;
        done();
        buttons();
      }
    }
    if ([0, 1, 10, 11].includes(ch) || (ch === 3 && custom)) {
      angle += dx * 6;
      if (ch === 0 && Math.abs(angle + 0.27) > 0.65) done();
      if (ch === 1) {
        key.position.y = T.MathUtils.clamp(key.position.y - dy * 28, -4, 10);
        progress += Math.abs(dy);
        if (progress > 0.16) done();
      }
      if (ch === 10 && first && y > 0.69) {
        if (!tideAudio.isEnabled()) {
          tideAudio.toggle();
          audio();
        }
        done();
      }
    }
    if (ch === 3 && !custom) brush(x, y);
    if (ch === 5) {
      progress = Math.min(1, progress + Math.abs(dx) * 1.45);
      if (progress >= 0.99) done();
    }
    if (ch === 6) {
      if (first) drag = Math.abs(x - shade) < 0.2 && y > 0.25 && y < 0.72;
      if (!drag || won) return;
      shade = T.MathUtils.clamp(x, 0.05, 0.95);
      if (mission !== 6 && Math.abs(shade - 0.73) < 0.09) {
        shade = 0.73;
        drag = false;
        done();
      }
    }
    if (ch === 7 && first) {
      const q = (((x - 0.5) * W) / (bridge.g.scale.x * 1.92) + 3) / 2;
      if (mission === 7) {
        if (age < 3.6 || won || y < 0.32 || y > 0.8) return;
        if (Math.floor(q) === sequence[Check]) {
          Check++;
          tideAudio.playJadeChime();
          info.textContent = "已点亮 " + Check + " / 4";
          if (Check === 4) {
            lights = 3;
            done();
            info.textContent = "桥灯已明";
          }
        } else {
          age = 0;
          Check = 0;
          info.textContent = "再看一遍亮灯顺序";
        }
        return;
      }
      if (y > 0.29 && y < 0.79 && Math.floor(q) === lights && lights < 3) {
        lights++;
        tideAudio.playJadeChime();
        if (lights === 3) done();
      }
    }
    if (ch === 8) {
      strokeWind = Math.min(1, strokeWind + Math.max(0, dx) * 8);
      ship = T.MathUtils.clamp(ship + Math.max(0, dx) * 1.12, 0.24, 0.82);
      if (ship > 0.76) done();
    }
    if (ch === 9) {
      if (first) guide = Math.hypot((x - bx) * ar, y - by) < 0.16;
      if (!guide) return;
      bx = x;
      by = Math.max(0.19, Math.min(0.71, y));
      if (mission === 9 && by > 0.66) {
        Check = 1;
        info.textContent = "沾到水了，带它飞向月亮";
      }
      if (mission === 9 && !Check) return;
      if (Math.hypot((x - 0.82) * ar, y - (1 - u.moon.value)) < 0.083) {
        guide = false;
        done();
      }
    }
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || page.open) return;
    pressed = true;
    canvas.setPointerCapture(e.pointerId);
    stroke = undefined;
    prior = undefined;
    gesture(e, true);
  };
  canvas.onpointermove = (e) => {
    if (pressed && e.isPrimary) gesture(e);
  };
  canvas.onlostpointercapture = () => {
    pressed = false;
  };
  canvas.onpointercancel = () => {
    pressed = false;
    hold = 0;
    if (stroke) {
      save();
      stroke = undefined;
    }
  };
  canvas.onpointerup = (e) => {
    if (!pressed || !e.isPrimary) return;
    pressed = false;
    if (ch === 3 && stroke) {
      done();
      save();
    } else if (ch === 3 && custom) done();
    else if (ch === 3) {
      $("article p").textContent = "把笔落在瓷鹿的肩背上，再试一次。";
    }
    if (ch === 4) {
      if (hold >= 0.48 && hold <= 0.83) {
        fired = hold;
        done();
        save();
      } else
        $("article p").textContent =
          hold < 0.48 ? "火还浅，再多等一会儿。" : "火过了，松早一点试试。";
      hold = 0;
    }
  };
  function postcard() {
    seal = true;
    frame(0);
    seal = false;
    const w = canvas.width,
      h = canvas.height,
      c = paper(w, h);
    c.drawImage(canvas, 0, 0);
    c.fillStyle = "#183c3c";
    c.font = (mobile ? 0.085 : 0.059) * w + "px serif";
    c.fillText("观 潮", 0.065 * w, 0.13 * h);
    const stamp = Math.min(0.043 * w, 0.052 * h);
    c.fillStyle = "#a13326";
    c.fillRect(0.068 * w, 0.16 * h, stamp * 1.18, stamp * 2.26);
    c.fillStyle = "#fff4dc";
    c.font = stamp + "px serif";
    c.fillText("裕", 0.069 * w, 0.16 * h + stamp);
    c.fillText("野", 0.069 * w, 0.16 * h + stamp * 2.05);
    c.fillStyle = "#faf5df";
    c.font = Math.min(w * 0.035, h * 0.035) + "px serif";
    c.fillText(
      "天青瓷鹿　·　" + (name.trim() || "无名氏"),
      0.065 * w,
      0.93 * h,
    );
    c.textAlign = "right";
    c.fillText(custom ? "窑记" : marks.length + " 笔", 0.94 * w, 0.93 * h);
    success.add(11);
    save();
    const link = document.createElement("a");
    link.href = c.canvas.toDataURL();
    link.download = "观潮.png";
    link.click();
  }
  let last = performance.now(),
    night = 0,
    wind = 0.37;
  function frame(dt: number) {
    t += dt;
    age += dt;
    const f = seal ? 1 : 1 - Math.exp(-dt * 6);
    u.fire.value = ch === 4 ? hold : 0;
    u.page.value = !ch || seal ? 1 : Math.min(1, age / 0.72);
    u.mist.value += ((ch === 5 ? 0.94 : 0) - u.mist.value) * f;
    u.wipe.value += (progress * 1.25 - 0.12 - u.wipe.value) * f;
    pigments.visible = ch === 2;
    if (pigments.visible) {
      pigments.children.forEach((dish, j) => {
        const sz = Math.min(W * 0.18, H * 0.245);
        dish.scale.setScalar(sz);
        dish.position.set(
          (j - 1) * 0.295 * W,
          sz * 0.405 + (j === ink ? 0.034 * H : 0),
          0,
        );
        dish.rotation.x =
          0.64 + 0.14 * Math.sin(t * 0.98 + j) + (j === ink ? 0.16 : 0);
      });
    }
    const main = (ch < 5 && ch !== 2) || ch > 9;
    const zoom = mobile
      ? 1
      : ch === 1
        ? 1.08
        : ch === 3
          ? 1.14
          : ch === 2
            ? 1.04
            : 1;
    const desiredScale = mobile
      ? Math.min(W * 0.283, H * 0.105)
      : Math.min(1.02, W * 0.128);
    scale += ((main ? zoom : 0) * desiredScale - scale) * f;
    pos += (xw(mobile ? 0.525 : ch === 3 ? 0.69 : 0.67) - pos) * f;
    yaw += (angle - yaw) * f;
    root.rotation.y = yaw;
    root.scale.setScalar(scale);
    root.position.set(pos, ch === 3 && !mobile ? -0.26 * scale : 0, 0);
    root.visible = scale > 0.004;
    u.focus.value = main ? pos / W + 0.5 : -2;
    u.time.value = t;
    night +=
      ((ch === 7 || ch === 9 || ch === 4 ? 1 : ch === 6 ? 0.8 : 0) - night) * f;
    u.night.value = night;
    u.dusk.value += ((ch === 8 || ch === 4 ? 1 : 0) - u.dusk.value) * f;
    u.rain.value += ((ch === 6 && shade !== 0.73 ? 1 : 0) - u.rain.value) * f;
    if (custom && [0, 1, 10, 11].includes(ch)) {
      u.night.value = theme === 2 ? 0.96 : theme === 1 ? 0.38 : 0;
      u.rain.value = theme === 1 ? 0.72 : 0;
      u.dusk.value = theme === 3 ? 0.33 : 0;
    }
    if (ch !== 1) key.position.y += (5 - key.position.y) * f;
    if (ch === 4) {
      if (pressed) hold = Math.min(1, hold + dt * 0.4);
      $("#heat b").style.left = hold * 100 + "%";
    }
    glaze.emissive.setRGB(0.95, 0.21, 0.03).multiplyScalar(ch === 4 ? hold : 0);
    if (!custom)
      glaze.color.setRGB(0.76 + fired * 0.34, 0.95, 1.22 - fired * 0.36);
    const reveal = T.MathUtils.smoothstep(age, 0, 0.72);
    shore.visible = ch >= 5 && ch <= 9;
    if (shore.visible) {
      const high = ch === 5 ? 0.42 : 0.24;
      shore.scale.set(W, H * high, 1);
      shore.position.set(0, (H * high) / 2, -2);
      shore.material.opacity = ch === 5 ? 0.56 + 0.36 * progress : 0.32;
    }
    const size = Math.min(H * 0.18, W * 0.215);
    umbrella.visible = lamp.visible = ch === 6;
    umbrella.position.set(xw(shade), H * 0.215 + (1 - reveal) * H * 0.18, 0);
    umbrella.rotation.set(0.26, t * 0.18, 0.18 * (shade - 0.73));
    umbrella.scale.setScalar(size * 0.76);
    target = mission === 6 && !won ? 0.53 + 0.24 * Math.cos(age * 1.36) : 0.73;
    if (ch === 6 && mission === 6 && !won) {
      guard = Math.max(
        0,
        guard +
          (pressed && drag && Math.abs(shade - target) < 0.125
            ? dt
            : -dt * 0.5),
      );
      info.textContent = "拖伞护灯　" + Math.round(guard * 50) + "%";
      if (guard >= 2) {
        done();
        shade = 0.73;
        info.textContent = "纸灯安然渡河";
      }
    }
    lamp.position.set(xw(target), 0.014, 1);
    lamp.scale.setScalar(size);
    light.scale.y = shade === 0.73 ? 2.6 : 1 + 0.28 * Math.sin(t * 6);
    bridge.g.visible = ch === 7;
    bridge.g.scale.setScalar(Math.min(W * 0.084, H * 0.11));
    bridge.g.position.y = -(1 - reveal) * 3;
    bridge.lamps.forEach(
      (m, i) =>
        (m.emissiveIntensity =
          mission === 7 && ch === 7 && !won
            ? age < 3.6 &&
              sequence[Math.floor(age / 0.9)] === Math.floor(i / 2) &&
              age % 0.9 < 0.65
              ? 4.2
              : 0.02
            : i < 2 * lights
              ? 2.7
              : i < 2 * lights + 2
                ? 0.6 + 0.48 * Math.sin(t * 5)
                : 0.02),
    );
    if (mission === 7 && ch === 7 && age >= 3.6 && !Check && !won)
      info.textContent = "轮到你了 · 按顺序点四次";
    strokeWind *= Math.exp(-dt * 1.8);
    boat.visible = ch === 8;
    boat.position.set(xw(ship), 0.024 * Math.sin(t * 1.8), 0);
    boat.rotation.set(
      0,
      -0.27 + strokeWind * 0.5,
      0.035 * Math.sin(t) - strokeWind * 0.083,
    );
    boat.scale.setScalar(Math.min(W * 0.101, H * 0.105) * (0.7 + reveal * 0.3));
    wind += (bx - wind) * f;
    birds.forEach(({ g, wings }, j) => {
      g.visible = ch === 9;
      g.position.set(
        xw(wind - 0.065 * j),
        (0.755 - by) * H + 0.24 * Math.sin(t * 1.5 - j) - 0.3 * j,
        j * 0.2,
      );
      g.scale.setScalar(size * (0.48 - 0.05 * j));
      g.rotation.y = -0.36;
      wings.forEach(
        (wing, k) =>
          (wing.rotation.x =
            (k ? 1 : -1) * (0.3 + 0.73 * Math.sin(t * 2.89 + j))),
      );
    });
    view.render(scene, cam);
  }
  const loop = (now: number) => {
    if (!page.open && !document.hidden)
      frame(Math.max(0, Math.min(0.08, (now - last) / 1000)));
    last = now;
    requestAnimationFrame(loop);
  };
  const enter = () => location.assign("./?kiln");
  $("#kiln").onclick = enter;
  go([6, 7, 9].includes(mission) ? mission : 0);
  pos = xw(mobile ? 0.525 : 0.67);
  frame(0.06);
  $("#load").remove();
  requestAnimationFrame(loop);
}
