import * as T from "three";
import { pad, N } from "./hart";
const V = T.Vector3;
export const names = [
  "青花",
  "工笔",
  "洇墨",
  "平涂",
  "描金",
  "渐釉",
  "点彩",
  "刻划",
  "橡皮",
  "山水",
  "云气",
  "海水",
  "莲花",
  "缠枝",
  "梅花",
  "飞鹤",
  "鱼藻",
  "花鸟",
  "星月",
  "回纹",
  "自选",
];
export function tip(
  style: number,
  ink: string,
  angle: number,
  img?: HTMLImageElement,
) {
  const c = pad(256);
  c.translate(128, 128);
  c.rotate(angle);
  c.scale(1.16, 1.16);
  c.strokeStyle = c.fillStyle =
    style === 4 ? "#ecb552" : style === 7 ? "#54716a" : ink;
  c.lineCap = "round";
  c.lineWidth = 5;
  const line = (d: string) => c.stroke(new Path2D(d));
  function blossom(n: number) {
    for (let j = 0; j < n; j++) {
      c.rotate(6.283 / n);
      c.beginPath();
      c.ellipse(0, -43, n === 5 ? 30 : 19, 40, 0, 0, 7);
      if (n === 5) c.fill();
      else c.stroke();
    }
    c.fillStyle = "#f5cb76";
    for (let j = 0; j < 10; j++) {
      c.rotate(0.628);
      c.beginPath();
      c.arc(0, 20, 4, 0, 7);
      c.fill();
    }
  }
  if (style === 20 && img) c.drawImage(img, -90, -90, 180, 180);
  else if (style === 9)
    line(
      "M-90 38L-40 -24L-17 2L22 -61L88 40M-65 48H78M-40 62H22M22 -61L12 -14L43 23M-40 -24L-42 6",
    );
  else if (style === 10)
    line(
      "M-90 38H60C125 34 80 -37 48 -8C67 -84 -40 -62 -20 -15C-76 -39 -83 22 -44 17H30C65 20 37 -22 14 0",
    );
  else if (style === 11) {
    for (let j = 0; j < 4; j++)
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.arc(k * 62, 15, 31 - j * 7, Math.PI, 6.28);
        c.stroke();
      }
  } else if (style === 12) blossom(8);
  else if (style === 13) {
    line("M-88 55Q-42 -75 0 0T88 -55");
    for (let i = -1; i <= 1; i += 2) {
      c.save();
      c.translate(i * 43, i * 34);
      c.scale(0.28, 0.28);
      blossom(5);
      c.restore();
    }
  } else if (style === 14) blossom(5);
  else if (style === 15)
    line(
      "M-94 25Q-39 20 -31 1L-76 -55Q-21 -41 -4 -5Q23 -71 74 -74L14 -9Q47 3 73 -13L95 -8M-53 31L-22 16Q0 17 21 -5",
    );
  else if (style === 16)
    line(
      "M-87 1Q-42 -56 41 2L86 -28L73 1L86 33L41 2Q-32 58 -87 1M-60 0H-58M-48 -19Q-25 0 -48 21M-33 59Q2 36 58 52",
    );
  else if (style === 17) {
    line(
      "M-75 53L73 8M-49 22Q-26 7 -12 -35Q0 -57 31 -37L50 -33L32 -25Q23 0 -49 22",
    );
    c.translate(47, 35);
    c.scale(0.42, 0.42);
    blossom(5);
  } else if (style === 18)
    line("M-14 -78A78 78 0 1 0 62 49Q-29 44 -14 -78M38 -50V1M13 -26H63");
  else if (style === 19)
    line("M0 0H29V30H-27V-25H57V58H-57V-54H82V82H-81V-82H82");
  else if (style === 6) {
    for (let i = 0; i < 80; i++) {
      let a = Math.random() * 6.28,
        r = Math.random() * 92;
      c.beginPath();
      c.arc(r * Math.cos(a), r * Math.sin(a), 1 + Math.random() * 4, 0, 7);
      c.fill();
    }
  } else if (style === 7) {
    c.fillRect(-10, -46, 20, 92);
    c.fillStyle = "#faf6df";
    c.fillRect(-10, -46, 5, 92);
  } else {
    if ([0, 2, 5].includes(style)) {
      let g =
        style === 5
          ? c.createLinearGradient(-95, 0, 95, 0)
          : c.createRadialGradient(0, 0, 0, 0, 0, 100);
      g.addColorStop(0, ink);
      g.addColorStop(style === 0 ? 0.72 : 0.25, ink + "b0");
      g.addColorStop(1, ink + "00");
      c.fillStyle = g;
    }
    c.beginPath();
    c.ellipse(
      0,
      0,
      style === 1 ? 14 : style === 4 ? 24 : 99,
      style === 1 ? 49 : 99,
      0,
      0,
      7,
    );
    c.fill();
  }
  return c.canvas;
}
// Local tangent projection through each UV island. Reject back faces and distant folds.
export function atlas(meshes: T.Mesh[]) {
  const buckets = new Map<number, number[]>(),
    tri: number[][] = [];
  const key = (x: number, y: number, z: number) => x + 100 * y + 10000 * z;
  for (const m of meshes) {
    const g = m.geometry,
      p = g.attributes.position,
      t = g.attributes.uv,
      ix = g.index!;
    for (let j = 0; j < ix.count; j += 3) {
      const a = ix.getX(j),
        b = ix.getX(j + 1),
        c = ix.getX(j + 2),
        A = new V().fromBufferAttribute(p, a),
        B = new V().fromBufferAttribute(p, b),
        C = new V().fromBufferAttribute(p, c),
        n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(),
        l = A.clone().min(B).min(C).multiplyScalar(6).floor(),
        h = A.clone().max(B).max(C).multiplyScalar(6).floor();
      const id =
        tri.push([
          ...A.toArray(),
          ...B.toArray(),
          ...C.toArray(),
          ...n.toArray(),
          t.getX(a) * N,
          t.getY(a) * N,
          t.getX(b) * N,
          t.getY(b) * N,
          t.getX(c) * N,
          t.getY(c) * N,
          m.id,
        ]) - 1;
      for (let x = l.x; x <= h.x; x++)
        for (let y = l.y; y <= h.y; y++)
          for (let z = l.z; z <= h.z; z++) {
            let k = key(x, y, z);
            if (!buckets.has(k)) buckets.set(k, []);
            buckets.get(k)!.push(id);
          }
    }
  }
  return (
    ctx: CanvasRenderingContext2D,
    pt: T.Vector3,
    n: T.Vector3,
    r: number,
    brush: HTMLCanvasElement,
    visible: Set<number>,
  ) => {
    const e = new V(0, 1, 0);
    if (Math.abs(n.y) > 0.94) e.set(0, 0, 1);
    const u = e.cross(n).normalize(),
      v = u.clone().cross(n),
      seen = new Set<number>();
    for (let x = Math.floor((pt.x - r) * 6); x <= (pt.x + r) * 6; x++)
      for (let y = Math.floor((pt.y - r) * 6); y <= (pt.y + r) * 6; y++)
        for (let z = Math.floor((pt.z - r) * 6); z <= (pt.z + r) * 6; z++)
          for (const id of buckets.get(key(x, y, z)) || []) {
            if (seen.has(id)) continue;
            seen.add(id);
            const t = tri[id];
            if (
              !visible.has(t[18]) ||
              t[9] * n.x + t[10] * n.y + t[11] * n.z < 0.16
            )
              continue;
            const dot = (d: T.Vector3, i: number) =>
              (t[i] - pt.x) * d.x +
              (t[i + 1] - pt.y) * d.y +
              (t[i + 2] - pt.z) * d.z;
            if (
              Math.min(
                Math.abs(dot(n, 0)),
                Math.abs(dot(n, 3)),
                Math.abs(dot(n, 6)),
              ) >
              r * 0.56 + 0.009
            )
              continue;
            const X = dot(u, 0),
              Y = dot(v, 0),
              x1 = dot(u, 3),
              y1 = dot(v, 3),
              x2 = dot(u, 6),
              y2 = dot(v, 6);
            if (
              Math.min(X, x1, x2) > r ||
              Math.max(X, x1, x2) < -r ||
              Math.min(Y, y1, y2) > r ||
              Math.max(Y, y1, y2) < -r
            )
              continue;
            const dx = x1 - X,
              dy = y1 - Y,
              ex = x2 - X,
              ey = y2 - Y,
              D = dx * ey - dy * ex;
            if (Math.abs(D) < 1e-10) continue;
            const U = t[12],
              W = t[13],
              a = ((t[14] - U) * ey - (t[16] - U) * dy) / D,
              b = ((t[15] - W) * ey - (t[17] - W) * dy) / D,
              c = ((t[16] - U) * dx - (t[14] - U) * ex) / D,
              d = ((t[17] - W) * dx - (t[15] - W) * ex) / D;
            ctx.save();
            ctx.beginPath();
            for (let i = 12; i < 18; i += 2) {
              let du = t[i] - (U + t[14] + t[16]) / 3,
                dv = t[i + 1] - (W + t[15] + t[17]) / 3,
                s = 1.4 / Math.max(0.1, Math.hypot(du, dv));
              ctx.lineTo(t[i] + du * s, t[i + 1] + dv * s);
            }
            ctx.closePath();
            ctx.clip();
            ctx.transform(a, b, c, d, U - a * X - c * Y, W - b * X - d * Y);
            ctx.drawImage(brush, -r, -r, 2 * r, 2 * r);
            ctx.restore();
          }
  };
}
