import * as THREE from 'three';

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeLinearCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type CrackleMode = 'albedo' | 'bump' | 'roughness';

function drawCrackleAndGold(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: CrackleMode
) {
  const sc = w / 1024;
  const r = seededRand(712);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 86; i++) {
    pts.push([r() * w, r() * h]);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
      if (d < 152 * sc) {
        const isGold = (i * 3 + j) % 11 === 0 && d > 44 * sc && d < 142 * sc;
        const isSecondary = (i + j) % 2 === 0;
        const midX = (pts[i][0] + pts[j][0]) * 0.5 + (r() - 0.5) * 28 * sc;
        const midY = (pts[i][1] + pts[j][1]) * 0.5 + (r() - 0.5) * 28 * sc;

        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.quadraticCurveTo(midX, midY, pts[j][0], pts[j][1]);

        if (mode === 'bump') {
          ctx.strokeStyle = isGold ? 'rgba(245,245,245,0.68)' : isSecondary ? 'rgba(215,215,215,0.38)' : 'rgba(180,180,180,0.22)';
          ctx.lineWidth = (isGold ? 3.2 : 1.7) * sc;
        } else if (mode === 'roughness') {
          ctx.strokeStyle = isGold ? '#181818' : 'rgba(92,92,92,0.72)';
          ctx.lineWidth = (isGold ? 3.6 : 1.6) * sc;
        } else if (isGold) {
          ctx.strokeStyle = 'rgba(222,184,96,0.82)';
          ctx.lineWidth = 3.2 * sc;
        } else {
          ctx.strokeStyle = isSecondary ? 'rgba(104,136,136,0.34)' : 'rgba(130,162,160,0.22)';
          ctx.lineWidth = (isSecondary ? 1.45 : 1.0) * sc;
        }
        ctx.stroke();

        if (mode === 'albedo' && isGold) {
          ctx.strokeStyle = 'rgba(255,236,174,0.75)';
          ctx.lineWidth = 1.25 * sc;
          ctx.stroke();
        }
      }
    }
  }

  const r2 = seededRand(2029);
  for (let i = 0; i < 62; i++) {
    const x = r2() * w;
    const y = r2() * h;
    const len = (36 + r2() * 64) * sc;
    const ang = r2() * Math.PI * 2;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;
    const mx = (x + ex) * 0.5 + (r2() - 0.5) * 14 * sc;
    const my = (y + ey) * 0.5 + (r2() - 0.5) * 14 * sc;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    if (mode === 'bump') {
      ctx.strokeStyle = 'rgba(195,195,195,0.24)';
      ctx.lineWidth = Math.max(0.7, 1.0 * sc);
    } else if (mode === 'roughness') {
      ctx.strokeStyle = 'rgba(84,84,84,0.45)';
      ctx.lineWidth = Math.max(0.7, 1.0 * sc);
    } else {
      ctx.strokeStyle = 'rgba(116,148,148,0.18)';
      ctx.lineWidth = Math.max(0.65, 0.85 * sc);
    }
    ctx.stroke();
  }
}

/** Song Dynasty Ru-ware sky-celadon porcelain texture (right-sized 768×768 for lower VRAM) */
export function createCeladonAlbedo(): THREE.CanvasTexture {
  const tex = makeCanvas(768, 768, (ctx, w, h) => {
    const sc = w / 1024;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ebf5f2');
    g.addColorStop(0.5, '#cfe4df');
    g.addColorStop(1, '#b6d3cf');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const poolRand = seededRand(88);
    for (let i = 0; i < 16; i++) {
      const px = poolRand() * w;
      const py = poolRand() * h;
      const pr = (90 + poolRand() * 190) * sc;
      const rg = ctx.createRadialGradient(px, py, 8 * sc, px, py, pr);
      const warm = i % 3 === 0;
      rg.addColorStop(0, warm ? 'rgba(244,238,224,0.18)' : 'rgba(190,224,220,0.16)');
      rg.addColorStop(1, 'rgba(207,228,223,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,252,0.2)';
    ctx.lineWidth = 10 * sc;
    for (let y = 72 * sc; y < h; y += 148 * sc) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 36 * sc) {
        const wy = y + Math.sin(x * 0.015 / sc + y) * 22 * sc;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    drawCrackleAndGold(ctx, w, h, 'albedo');
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Matching celadon ice-crackle relief bump map (right-sized 512×512) */
export function createCeladonBump(): THREE.CanvasTexture {
  const tex = makeLinearCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#999999';
    ctx.fillRect(0, 0, w, h);
    drawCrackleAndGold(ctx, w, h, 'bump');
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Matching roughness map (right-sized 512×512) */
export function createCeladonRoughness(): THREE.CanvasTexture {
  const tex = makeLinearCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#343434';
    ctx.fillRect(0, 0, w, h);
    drawCrackleAndGold(ctx, w, h, 'roughness');
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Deep Song indigo & crisp gold-thread Seigaiha ocean wave mantle tapestry (512×512) */
export function createWaveMantleTexture(): THREE.CanvasTexture {
  return makeCanvas(512, 512, (ctx, w, h) => {
    const sc = w / 1024;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0e2746');
    bg.addColorStop(0.55, '#173c64');
    bg.addColorStop(1, '#0c213b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }

    const rows = 9;
    const cols = 7;
    const rw = w / cols;
    const rh = h / rows;

    for (let r = -1; r <= rows + 1; r++) {
      for (let c = -1; c <= cols + 1; c++) {
        const cx = (c + (r % 2) * 0.5) * rw;
        const cy = r * rh;

        [78, 60, 42, 24].forEach((rad, idx) => {
          ctx.beginPath();
          ctx.arc(cx, cy, rad * sc, Math.PI, Math.PI * 2);
          ctx.strokeStyle =
            idx === 0
              ? '#f0cf78'
              : idx === 1
                ? 'rgba(130,218,228,0.82)'
                : idx === 2
                  ? 'rgba(240,207,120,0.68)'
                  : '#f2faf9';
          ctx.lineWidth = (idx === 0 ? 6.5 : 3.5) * sc;
          ctx.stroke();
        });

        ctx.fillStyle = '#ffe9a8';
        for (let k = -1; k <= 1; k++) {
          const a = Math.PI * 1.5 + k * 0.36;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 69 * sc, cy + Math.sin(a) * 69 * sc, 3.2 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.strokeStyle = '#f2d484';
    ctx.lineWidth = 30 * sc;
    ctx.strokeRect(16 * sc, 16 * sc, w - 32 * sc, h - 32 * sc);
    ctx.strokeStyle = '#84dfd8';
    ctx.lineWidth = 7 * sc;
    ctx.strokeRect(42 * sc, 42 * sc, w - 84 * sc, h - 84 * sc);
  });
}

/** Original celadon jade plaque with gold bevel rim: 风 / 潮 / 明 */
export function createJadePlaqueTexture(char: string): THREE.CanvasTexture {
  return makeCanvas(256, 256, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const g = ctx.createRadialGradient(cx - 28, cy - 28, 10, cx, cy, 128);
    g.addColorStop(0, '#eef7f4');
    g.addColorStop(0.58, '#cbe2dd');
    g.addColorStop(1, '#98beb8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#d8b96a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, 100, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#133052';
    ctx.font = '700 124px "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, cx, cy + 8);
  });
}

/** Original 6-point crystalline frost porcelain tile (384×384 right-sized) */
export function createFrostTileTexture(hero = false): THREE.CanvasTexture {
  return makeCanvas(384, 384, (ctx, w, h) => {
    const sc = w / 512;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    const arms = hero ? 8 : 6;
    for (let i = 0; i < arms; i++) {
      const a = (i * Math.PI * 2) / arms;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);

      const pg = ctx.createLinearGradient(0, -16 * sc, 0, -210 * sc);
      if (hero) {
        pg.addColorStop(0, '#ffd8d2');
        pg.addColorStop(0.55, '#f27c78');
        pg.addColorStop(1, '#ffdca0');
      } else {
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.6, '#d8ebf2');
        pg.addColorStop(1, '#b6d2e4');
      }
      ctx.fillStyle = pg;
      ctx.strokeStyle = hero ? '#ffe29c' : 'rgba(224,238,248,0.92)';
      ctx.lineWidth = (hero ? 8 : 6) * sc;

      ctx.beginPath();
      ctx.moveTo(0, -22 * sc);
      ctx.lineTo((hero ? 38 : 32) * sc, -108 * sc);
      ctx.lineTo(0, (hero ? -212 : -204) * sc);
      ctx.lineTo((hero ? -38 : -32) * sc, -108 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!hero) {
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.lineWidth = 4 * sc;
        ctx.beginPath();
        ctx.moveTo(0, -110 * sc);
        ctx.lineTo(28 * sc, -142 * sc);
        ctx.moveTo(0, -110 * sc);
        ctx.lineTo(-28 * sc, -142 * sc);
        ctx.stroke();
      }

      ctx.restore();
    }

    const cg = ctx.createRadialGradient(cx, cy, 4 * sc, cx, cy, 42 * sc);
    if (hero) {
      cg.addColorStop(0, '#fff7dc');
      cg.addColorStop(0.6, '#ffcb74');
      cg.addColorStop(1, '#e86a66');
    } else {
      cg.addColorStop(0, '#a8e6f0');
      cg.addColorStop(0.65, '#3b7ea8');
      cg.addColorStop(1, '#1e4d72');
    }
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#f2d98e';
    ctx.lineWidth = 7 * sc;
    ctx.beginPath();
    ctx.arc(cx, cy, 34 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

/** Original Octagonal Deep-Teal & Emerald-Gold Ocean Star Lattice Tile (384×384 right-sized) */
export function createOceanStarTileTexture(hero = false): THREE.CanvasTexture {
  return makeCanvas(384, 384, (ctx, w, h) => {
    const sc = w / 512;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    const frameColor = hero ? '#ff7c98' : '#3ee6cc';
    const trimColor = hero ? '#ffe29c' : '#85ffd8';

    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 4);
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 18 * sc;
      ctx.strokeRect(-118 * sc, -118 * sc, 236 * sc, 236 * sc);
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 5 * sc;
      ctx.strokeRect(-130 * sc, -130 * sc, 260 * sc, 260 * sc);
      ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? (hero ? '#ffccd8' : '#e6fff9') : '#ffe088';
      ctx.beginPath();
      ctx.moveTo(0, -16 * sc);
      ctx.quadraticCurveTo(-24 * sc, -62 * sc, 0, (i % 2 === 0 ? -128 : -96) * sc);
      ctx.quadraticCurveTo(24 * sc, -62 * sc, 0, -16 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const cg = ctx.createRadialGradient(cx, cy, 3 * sc, cx, cy, 30 * sc);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.55, hero ? '#ffca78' : '#7ef5df');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, 30 * sc, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Delicate 4-ray crescent gold star spark for interstitial grid nodes */
export function createGoldStarTexture(): THREE.CanvasTexture {
  return makeCanvas(192, 192, (ctx, w, h) => {
    const sc = w / 256;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * Math.PI) / 2);
      const pg = ctx.createLinearGradient(0, 0, 0, -110 * sc);
      pg.addColorStop(0, '#fffdf0');
      pg.addColorStop(0.5, '#ffe08a');
      pg.addColorStop(1, 'rgba(255,224,138,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, -6 * sc);
      ctx.quadraticCurveTo(16 * sc, -24 * sc, 0, -112 * sc);
      ctx.quadraticCurveTo(-16 * sc, -24 * sc, 0, -6 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 12 * sc, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Original Song Dynasty Indigo -> Misty Sky-Celadon horizon backdrop */
export function createSongSeaBackdrop(): THREE.CanvasTexture {
  return makeCanvas(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#123354');
    g.addColorStop(0.36, '#235582');
    g.addColorStop(0.7, '#5c97ba');
    g.addColorStop(0.9, '#b4d6e0');
    g.addColorStop(1, '#e6f1f2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
