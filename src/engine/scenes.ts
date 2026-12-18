export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface BuiltScene {
  canvas: HTMLCanvasElement;
  winRects: number[];
  lampPts: number[];
  smokePts: number[];
  treeLights: number[];
}

export interface SkySample {
  skyTop: RGB;
  skyBot: RGB;
  mulSky: RGB;
  nightF: number;
}

export function parseHex(hex: string): RGB {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

export function lerpColor(a: RGB, b: RGB, f: number): RGB {
  const t = Math.max(0, Math.min(1, f));
  return {
    r: Math.max(0, Math.min(255, Math.round(a.r + (b.r - a.r) * t))),
    g: Math.max(0, Math.min(255, Math.round(a.g + (b.g - a.g) * t))),
    b: Math.max(0, Math.min(255, Math.round(a.b + (b.b - a.b) * t))),
  };
}

export function rgbCss(c: RGB, alpha = 1): string {
  if (alpha >= 0.999) return `rgb(${c.r}, ${c.g}, ${c.b})`;
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function multiplyRgb(c: RGB, mul: RGB): RGB {
  return {
    r: Math.round((c.r * mul.r) / 255),
    g: Math.round((c.g * mul.g) / 255),
    b: Math.round((c.b * mul.b) / 255),
  };
}

const KF_H = [0, 5, 6, 7, 9, 12, 15.5, 17, 18, 19, 20.5, 24];
const KF_TOP = [
  '#0A1430', '#0A1430', '#33427A', '#5C86C9', '#6FA6E6', '#5B9BE8',
  '#6AA0DC', '#5B7DBF', '#3C4A86', '#1E2A57', '#0A1430', '#0A1430',
].map(parseHex);

const KF_BOT = [
  '#25406D', '#25406D', '#F6B27A', '#FFD0A0', '#CFE6F7', '#BFE0F8',
  '#CFE3F2', '#FFCF9A', '#F58E64', '#6A5A8F', '#25406D', '#25406D',
].map(parseHex);

const KF_MUL = [
  '#5A6A96', '#5A6A96', '#B79AA8', '#F0D2C0', '#F9F6F1', '#FFFFFF',
  '#FBF6EF', '#FFDDB8', '#E0A89A', '#8890B8', '#5A6A96', '#5A6A96',
].map(parseHex);

const KF_NIGHT = [1, 1, 0.35, 0, 0, 0, 0, 0, 0.1, 0.6, 1, 1];

export function sampleSky(hr: number): SkySample {
  let i = 0;
  while (i < KF_H.length - 2 && hr >= KF_H[i + 1]) i++;
  const denom = KF_H[i + 1] - KF_H[i] || 1;
  const f = Math.max(0, Math.min(1, (hr - KF_H[i]) / denom));
  return {
    skyTop: lerpColor(KF_TOP[i], KF_TOP[i + 1], f),
    skyBot: lerpColor(KF_BOT[i], KF_BOT[i + 1], f),
    mulSky: lerpColor(KF_MUL[i], KF_MUL[i + 1], f),
    nightF: KF_NIGHT[i] + (KF_NIGHT[i + 1] - KF_NIGHT[i]) * f,
  };
}

function createRng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sMountains(
  cv: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseY: number,
  hgt: number,
  col: string,
  cap: string,
  seed: number
) {
  const rnd = createRng(seed);
  const n = 5;
  const step = w / n;
  const px: number[] = [];
  const py: number[] = [];

  cv.beginPath();
  cv.moveTo(-10, h);
  cv.lineTo(-10, baseY);
  for (let i = 0; i <= n; i++) {
    const x = i * step + (rnd() - 0.5) * step * 0.5;
    const y = baseY - hgt * (0.5 + 0.5 * rnd());
    px.push(x);
    py.push(y);
    cv.lineTo(x, y);
    cv.lineTo(x + step * 0.5, baseY - hgt * (0.05 + 0.2 * rnd()));
  }
  cv.lineTo(w + 10, baseY);
  cv.lineTo(w + 10, h);
  cv.closePath();
  cv.fillStyle = col;
  cv.fill();

  cv.fillStyle = cap;
  for (let i = 0; i <= n; i++) {
    cv.beginPath();
    cv.moveTo(px[i], py[i]);
    cv.lineTo(px[i] - step * 0.13, py[i] + hgt * 0.17);
    cv.lineTo(px[i] - step * 0.03, py[i] + hgt * 0.13);
    cv.lineTo(px[i] + step * 0.04, py[i] + hgt * 0.19);
    cv.lineTo(px[i] + step * 0.12, py[i] + hgt * 0.14);
    cv.closePath();
    cv.fill();
  }
}

function sHill(
  cv: CanvasRenderingContext2D,
  w: number,
  h: number,
  topY: number,
  amp: number,
  col: string,
  seed: number
) {
  const rnd = createRng(seed);
  const n = 6;
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    ys.push(topY + amp * (rnd() - 0.5) * 2);
  }
  const step = w / n;
  cv.beginPath();
  cv.moveTo(0, h);
  cv.lineTo(0, ys[0]);
  for (let i = 1; i <= n; i++) {
    const x0 = (i - 1) * step;
    const x1 = i * step;
    const xm = (x0 + x1) * 0.5;
    cv.bezierCurveTo(xm, ys[i - 1], xm, ys[i], x1, ys[i]);
  }
  cv.lineTo(w, h);
  cv.closePath();
  cv.fillStyle = col;
  cv.fill();
}

function sPine(
  cv: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  th: number,
  col: string,
  snowC: string
) {
  const tw = th * 0.34;
  // Trunk
  cv.fillStyle = '#4A3123';
  cv.fillRect(x - tw * 0.12, baseY - th * 0.16, tw * 0.24, th * 0.18);

  const tiers = [
    { ty: baseY - th * 0.12, h: th * 0.44, w: tw },
    { ty: baseY - th * 0.38, h: th * 0.40, w: tw * 0.8 },
    { ty: baseY - th * 0.62, h: th * 0.38, w: tw * 0.58 },
  ];

  for (const tier of tiers) {
    cv.beginPath();
    cv.moveTo(x, tier.ty - tier.h);
    cv.lineTo(x - tier.w, tier.ty);
    cv.lineTo(x + tier.w, tier.ty);
    cv.closePath();
    cv.fillStyle = col;
    cv.fill();

    cv.beginPath();
    cv.moveTo(x, tier.ty - tier.h);
    cv.lineTo(x - tier.w * 0.55, tier.ty - tier.h * 0.45);
    cv.lineTo(x - tier.w * 0.15, tier.ty - tier.h * 0.55);
    cv.lineTo(x + tier.w * 0.2, tier.ty - tier.h * 0.42);
    cv.lineTo(x + tier.w * 0.55, tier.ty - tier.h * 0.45);
    cv.closePath();
    cv.fillStyle = snowC;
    cv.fill();
  }
}

function sHouse(
  cv: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  wd: number,
  ht: number,
  wall: string,
  roof: string,
  logs: boolean,
  winL: number[],
  lampL: number[],
  smokeL: number[]
) {
  cv.fillStyle = wall;
  cv.fillRect(x, baseY - ht, wd, ht);

  if (logs) {
    cv.strokeStyle = 'rgba(0, 0, 0, 0.27)';
    cv.lineWidth = Math.max(1, ht * 0.025);
    let ly = baseY - ht + ht * 0.14;
    while (ly < baseY) {
      cv.beginPath();
      cv.moveTo(x, ly);
      cv.lineTo(x + wd, ly);
      cv.stroke();
      ly += ht * 0.14;
    }
  }

  const rh = ht * 0.6;
  cv.beginPath();
  cv.moveTo(x - wd * 0.07, baseY - ht);
  cv.lineTo(x + wd * 0.5, baseY - ht - rh);
  cv.lineTo(x + wd * 1.07, baseY - ht);
  cv.closePath();
  cv.fillStyle = roof;
  cv.fill();

  // Chimney
  cv.fillStyle = '#6B4A3A';
  cv.fillRect(x + wd * 0.70, baseY - ht - rh * 0.95, wd * 0.10, rh * 0.65);
  cv.fillStyle = '#F4F8FF';
  cv.fillRect(x + wd * 0.69, baseY - ht - rh * 1.0, wd * 0.12, rh * 0.07);
  smokeL.push(x + wd * 0.75, baseY - ht - rh * 1.0);

  // Snowy roof eaves
  cv.strokeStyle = '#F4F8FF';
  cv.lineWidth = ht * 0.16;
  cv.lineCap = 'round';
  cv.beginPath();
  cv.moveTo(x - wd * 0.07, baseY - ht);
  cv.lineTo(x + wd * 0.5, baseY - ht - rh);
  cv.lineTo(x + wd * 1.07, baseY - ht);
  cv.stroke();
  cv.lineCap = 'butt';

  // Door
  cv.fillStyle = '#5A3A24';
  cv.fillRect(x + wd * 0.44, baseY - ht * 0.55, wd * 0.14, ht * 0.55);

  // Windows
  cv.fillStyle = '#2F3B55';
  const wy1 = baseY - ht * 0.80;
  const wy2 = baseY - ht * 0.42;
  cv.fillRect(x + wd * 0.10, wy1, wd * 0.22, wy2 - wy1);
  cv.fillRect(x + wd * 0.70, wy1, wd * 0.20, wy2 - wy1);

  winL.push(x + wd * 0.10, wy1, x + wd * 0.32, wy2);
  winL.push(x + wd * 0.70, wy1, x + wd * 0.90, wy2);

  // Porch lamp
  lampL.push(x + wd * 0.64, baseY - ht * 0.50, ht * 0.06);
}

function sLamp(
  cv: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  hgt: number,
  lampL: number[]
) {
  cv.fillStyle = '#2A2F3A';
  cv.fillRect(x - hgt * 0.02, baseY - hgt, hgt * 0.04, hgt);
  cv.fillRect(x - hgt * 0.07, baseY - hgt - hgt * 0.02, hgt * 0.14, hgt * 0.04);
  lampL.push(x, baseY - hgt - hgt * 0.06, hgt * 0.05);
}

function sStar(cv: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  cv.beginPath();
  for (let k = 0; k < 10; k++) {
    const ang = (-90 + k * 36) * 0.0174533;
    const rr = k % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(ang) * rr;
    const py = cy + Math.sin(ang) * rr;
    if (k === 0) cv.moveTo(px, py);
    else cv.lineTo(px, py);
  }
  cv.closePath();
  cv.fillStyle = '#FFD166';
  cv.fill();
}

function sGift(
  cv: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  sz: number,
  body: string,
  rib: string
) {
  cv.fillStyle = body;
  cv.fillRect(x - sz / 2, baseY - sz, sz, sz);
  cv.fillStyle = rib;
  cv.fillRect(x - sz * 0.09, baseY - sz, sz * 0.18, sz);
  cv.fillRect(x - sz / 2, baseY - sz * 0.58, sz, sz * 0.16);
  cv.beginPath();
  cv.arc(x - sz * 0.16, baseY - sz * 1.07, sz * 0.15, 0, Math.PI * 2);
  cv.arc(x + sz * 0.16, baseY - sz * 1.07, sz * 0.15, 0, Math.PI * 2);
  cv.fill();
}

export function buildScene(sceneIdx: number, w: number, h: number): BuiltScene | null {
  if (sceneIdx <= 0 || w <= 0 || h <= 0) return null;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const cv = canvas.getContext('2d');
  if (!cv) return null;

  const winL: number[] = [];
  const lampL: number[] = [];
  const smokeL: number[] = [];
  const treeL: number[] = [];

  const wf = w;
  const hf = h;
  const rnd = createRng(sceneIdx * 31 + 7);
  const snow1 = '#DCE8F7';
  const snow2 = '#E8F0FB';
  const snow3 = '#F4F8FF';
  const pineFar = '#3F7561';
  const pineMid = '#2C5E4A';
  const pineNear = '#1E4D3A';
  const capCol = '#F4F8FF';

  switch (sceneIdx) {
    case 1: {
      // 🌲 Forêt
      sMountains(cv, wf, hf, hf * 0.50, hf * 0.16, '#A9B9D6', capCol, 11);
      sMountains(cv, wf, hf, hf * 0.55, hf * 0.10, '#8FA3C7', capCol, 12);
      sHill(cv, wf, hf, hf * 0.58, hf * 0.015, snow1, 13);
      let x = wf * 0.02;
      let k = 0;
      while (x < wf) {
        sPine(cv, x, hf * 0.61 + (k % 3) * hf * 0.004, hf * (0.07 + 0.03 * rnd()), pineFar, capCol);
        x += wf * (0.05 + 0.04 * rnd());
        k++;
      }
      sHill(cv, wf, hf, hf * 0.68, hf * 0.02, snow2, 14);
      x = 0;
      while (x < wf) {
        sPine(cv, x, hf * 0.74, hf * (0.10 + 0.05 * rnd()), pineMid, capCol);
        x += wf * (0.08 + 0.06 * rnd());
      }
      sHill(cv, wf, hf, hf * 0.80, hf * 0.02, snow3, 15);
      sPine(cv, wf * 0.07, hf * 0.88, hf * 0.30, pineNear, capCol);
      sPine(cv, wf * 0.94, hf * 0.87, hf * 0.26, pineNear, capCol);
      sPine(cv, wf * 0.22, hf * 0.86, hf * 0.14, pineNear, capCol);
      sPine(cv, wf * 0.80, hf * 0.86, hf * 0.16, pineNear, capCol);
      break;
    }
    case 2: {
      // 🏔️ Chalet
      sMountains(cv, wf, hf, hf * 0.52, hf * 0.20, '#A9B9D6', capCol, 21);
      sHill(cv, wf, hf, hf * 0.60, hf * 0.012, snow1, 22);
      let x = wf * 0.02;
      while (x < wf * 0.40) {
        sPine(cv, x, hf * 0.63, hf * (0.07 + 0.03 * rnd()), pineFar, capCol);
        x += wf * (0.05 + 0.04 * rnd());
      }
      sPine(cv, wf * 0.96, hf * 0.64, hf * 0.09, pineFar, capCol);
      sHill(cv, wf, hf, hf * 0.70, hf * 0.015, snow2, 23);
      sPine(cv, wf * 0.10, hf * 0.76, hf * 0.15, pineMid, capCol);
      sPine(cv, wf * 0.24, hf * 0.75, hf * 0.12, pineMid, capCol);
      sHouse(cv, wf * 0.38, hf * 0.745, wf * 0.46, hf * 0.085, '#8A5A36', '#4B3524', true, winL, lampL, smokeL);
      sPine(cv, wf * 0.92, hf * 0.78, hf * 0.17, pineMid, capCol);
      sHill(cv, wf, hf, hf * 0.80, hf * 0.012, snow3, 24);
      sPine(cv, wf * 0.07, hf * 0.89, hf * 0.30, pineNear, capCol);
      sPine(cv, wf * 0.95, hf * 0.88, hf * 0.24, pineNear, capCol);
      break;
    }
    case 3: {
      // 🏘️ Village
      sMountains(cv, wf, hf, hf * 0.50, hf * 0.15, '#A9B9D6', capCol, 31);
      sHill(cv, wf, hf, hf * 0.57, hf * 0.012, snow1, 32);
      let x = wf * 0.03;
      while (x < wf) {
        sPine(cv, x, hf * 0.60, hf * (0.06 + 0.03 * rnd()), pineFar, capCol);
        x += wf * (0.05 + 0.04 * rnd());
      }
      sHill(cv, wf, hf, hf * 0.64, hf * 0.012, snow1, 33);
      sHouse(cv, wf * 0.08, hf * 0.66, wf * 0.22, hf * 0.05, '#D8C7A8', '#7A4A3A', false, winL, lampL, smokeL);
      sHouse(cv, wf * 0.40, hf * 0.665, wf * 0.24, hf * 0.055, '#B8C7D9', '#4A5A78', false, winL, lampL, smokeL);
      sHouse(cv, wf * 0.74, hf * 0.66, wf * 0.22, hf * 0.05, '#E0B88A', '#6B3F36', false, winL, lampL, smokeL);
      sHill(cv, wf, hf, hf * 0.70, hf * 0.012, snow2, 34);
      sPine(cv, wf * 0.30, hf * 0.72, hf * 0.11, pineMid, capCol);
      sPine(cv, wf * 0.69, hf * 0.72, hf * 0.10, pineMid, capCol);
      sHouse(cv, wf * 0.10, hf * 0.775, wf * 0.30, hf * 0.07, '#C9593F', '#4B3A33', false, winL, lampL, smokeL);
      sHouse(cv, wf * 0.55, hf * 0.78, wf * 0.32, hf * 0.075, '#E8D9B8', '#8C3B2F', false, winL, lampL, smokeL);
      sLamp(cv, wf * 0.46, hf * 0.79, hf * 0.085, lampL);
      sLamp(cv, wf * 0.93, hf * 0.80, hf * 0.09, lampL);
      sHill(cv, wf, hf, hf * 0.83, hf * 0.012, snow3, 35);
      sPine(cv, wf * 0.05, hf * 0.92, hf * 0.26, pineNear, capCol);
      sPine(cv, wf * 0.96, hf * 0.92, hf * 0.22, pineNear, capCol);
      break;
    }
    case 4: {
      // 🧊 Lac gelé
      sMountains(cv, wf, hf, hf * 0.50, hf * 0.22, '#9FB2D3', capCol, 41);
      sMountains(cv, wf, hf, hf * 0.55, hf * 0.12, '#8196BC', capCol, 42);
      sHill(cv, wf, hf, hf * 0.58, hf * 0.012, snow1, 43);

      const ly = hf * 0.665;
      const lrx = wf * 0.47;
      const lry = hf * 0.065;
      const grad = cv.createLinearGradient(0, ly - lry, 0, ly + lry);
      grad.addColorStop(0, '#D5E8F6');
      grad.addColorStop(1, '#9CC3E0');
      cv.fillStyle = grad;
      cv.beginPath();
      cv.ellipse(wf * 0.5, ly, lrx, lry, 0, 0, Math.PI * 2);
      cv.fill();

      cv.strokeStyle = '#F4F8FF';
      cv.lineWidth = hf * 0.004;
      cv.stroke();

      cv.strokeStyle = 'rgba(255, 255, 255, 0.43)';
      cv.lineWidth = Math.max(1, hf * 0.0015);
      for (let k = 0; k < 7; k++) {
        const sx = wf * (0.2 + 0.6 * rnd());
        const sy = ly + (rnd() - 0.5) * lry * 1.2;
        cv.beginPath();
        cv.moveTo(sx, sy);
        cv.lineTo(sx + wf * (0.04 + 0.06 * rnd()), sy - hf * 0.003);
        cv.stroke();
      }

      let x = wf * 0.02;
      while (x < wf * 0.22) {
        sPine(cv, x, hf * 0.70, hf * (0.08 + 0.04 * rnd()), pineMid, capCol);
        x += wf * (0.05 + 0.03 * rnd());
      }
      x = wf * 0.78;
      while (x < wf) {
        sPine(cv, x, hf * 0.70, hf * (0.08 + 0.04 * rnd()), pineMid, capCol);
        x += wf * (0.05 + 0.03 * rnd());
      }
      sHill(cv, wf, hf, hf * 0.81, hf * 0.015, snow3, 44);
      sPine(cv, wf * 0.06, hf * 0.90, hf * 0.28, pineNear, capCol);
      sPine(cv, wf * 0.94, hf * 0.90, hf * 0.24, pineNear, capCol);
      break;
    }
    case 5: {
      // 🎄 Sapin
      sMountains(cv, wf, hf, hf * 0.50, hf * 0.14, '#A9B9D6', capCol, 51);
      sHill(cv, wf, hf, hf * 0.58, hf * 0.012, snow1, 52);
      let x = wf * 0.02;
      while (x < wf) {
        sPine(cv, x, hf * 0.62, hf * (0.07 + 0.03 * rnd()), pineFar, capCol);
        x += wf * (0.05 + 0.04 * rnd());
      }
      sHill(cv, wf, hf, hf * 0.70, hf * 0.015, snow2, 53);
      sPine(cv, wf * 0.08, hf * 0.78, hf * 0.17, pineMid, capCol);
      sPine(cv, wf * 0.92, hf * 0.78, hf * 0.17, pineMid, capCol);
      sHill(cv, wf, hf, hf * 0.80, hf * 0.012, snow3, 54);

      const tx = wf * 0.5;
      const tb = hf * 0.86;
      const th = hf * 0.40;
      // Trunk
      cv.fillStyle = '#5B3A24';
      cv.fillRect(tx - th * 0.06, tb - th * 0.10, th * 0.12, th * 0.12);

      const tyList: number[] = [];
      const twList: number[] = [];
      for (let i = 0; i < 5; i++) {
        const ty = tb - th * (0.08 + i * 0.17);
        const tw = th * (0.36 - i * 0.055);
        const tierH = th * 0.24;
        tyList.push(ty);
        twList.push(tw);

        cv.beginPath();
        cv.moveTo(tx, ty - tierH);
        cv.lineTo(tx - tw, ty);
        cv.lineTo(tx + tw, ty);
        cv.closePath();
        cv.fillStyle = i % 2 === 0 ? '#1D6B3C' : '#24803F';
        cv.fill();

        cv.fillStyle = capCol;
        cv.beginPath();
        cv.arc(tx - tw, ty, th * 0.012, 0, Math.PI * 2);
        cv.arc(tx + tw, ty, th * 0.012, 0, Math.PI * 2);
        cv.fill();
      }

      // Gold garlands
      cv.strokeStyle = '#F2C14E';
      cv.lineWidth = th * 0.012;
      cv.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        cv.beginPath();
        cv.moveTo(tx - twList[i] * 0.85, tyList[i] - th * 0.02);
        cv.quadraticCurveTo(tx, tyList[i] + th * 0.05, tx + twList[i] * 0.85, tyList[i] - th * 0.02);
        cv.stroke();
      }
      cv.lineCap = 'butt';

      // Ornaments
      const orn = ['#D62F3A', '#F2C14E', '#3C8DDE', '#F4F8FF'];
      for (let k = 0; k < 18; k++) {
        const i = Math.floor(rnd() * 5);
        const ox = tx + (rnd() * 2 - 1) * twList[i] * 0.7;
        const oy = tyList[i] - rnd() * th * 0.12;
        cv.fillStyle = orn[k % orn.length];
        cv.beginPath();
        cv.arc(ox, oy, th * 0.015, 0, Math.PI * 2);
        cv.fill();
      }

      // Tree lights
      for (let k = 0; k < 30; k++) {
        const i = Math.floor(rnd() * 5);
        treeL.push(
          tx + (rnd() * 2 - 1) * twList[i] * 0.75,
          tyList[i] - rnd() * th * 0.12,
          k % 4
        );
      }

      sStar(cv, tx, tb - th * 1.0, th * 0.045);
      lampL.push(tx, tb - th * 1.0, th * 0.03);

      sGift(cv, tx - th * 0.22, tb + th * 0.005, th * 0.09, '#D62F3A', '#FFD166');
      sGift(cv, tx + th * 0.16, tb + th * 0.005, th * 0.075, '#2E9E5B', '#F4F8FF');
      sGift(cv, tx + th * 0.30, tb + th * 0.005, th * 0.055, '#3C8DDE', '#FFD166');
      sGift(cv, tx - th * 0.09, tb + th * 0.005, th * 0.06, '#F2B134', '#D62F3A');

      sPine(cv, wf * 0.05, hf * 0.92, hf * 0.24, pineNear, capCol);
      sPine(cv, wf * 0.96, hf * 0.92, hf * 0.22, pineNear, capCol);
      break;
    }
    case 6: {
      // 🌌 Aurores
      sMountains(cv, wf, hf, hf * 0.51, hf * 0.21, pineFar, capCol, 61);
      sMountains(cv, wf, hf, hf * 0.57, hf * 0.11, pineMid, capCol, 62);
      sHill(cv, wf, hf, hf * 0.68, hf * 0.014, snow1, 63);
      let x = wf * 0.02;
      while (x < wf) {
        sPine(cv, x, hf * 0.74, hf * (0.08 + 0.03 * rnd()), pineMid, capCol);
        x += wf * (0.06 + 0.04 * rnd());
      }
      sHill(cv, wf, hf, hf * 0.84, hf * 0.016, snow3, 64);
      sPine(cv, wf * 0.08, hf * 0.94, hf * 0.28, pineNear, capCol);
      sPine(cv, wf * 0.92, hf * 0.93, hf * 0.25, pineNear, capCol);
      break;
    }
    default: {
      // 🎪 Marché de Noël (scene 7)
      sMountains(cv, wf, hf, hf * 0.52, hf * 0.17, pineFar, capCol, 71);
      sHill(cv, wf, hf, hf * 0.65, hf * 0.014, snow1, 72);
      sPine(cv, wf * 0.04, hf * 0.80, hf * 0.24, pineNear, capCol);
      sHouse(cv, wf * 0.12, hf * 0.81, wf * 0.22, hf * 0.09, '#D62F3A', '#A1202A', true, winL, lampL, smokeL);
      sHouse(cv, wf * 0.40, hf * 0.82, wf * 0.24, hf * 0.11, '#F2B134', '#8C3B2F', true, winL, lampL, smokeL);
      sHouse(cv, wf * 0.70, hf * 0.81, wf * 0.22, hf * 0.09, '#2E9E5B', '#1F7440', true, winL, lampL, smokeL);
      sLamp(cv, wf * 0.36, hf * 0.81, hf * 0.10, lampL);
      sLamp(cv, wf * 0.65, hf * 0.82, hf * 0.10, lampL);
      sHill(cv, wf, hf, hf * 0.88, hf * 0.015, snow3, 73);
      sPine(cv, wf * 0.94, hf * 0.94, hf * 0.27, pineNear, capCol);
      break;
    }
  }

  return {
    canvas,
    winRects: winL,
    lampPts: lampL,
    smokePts: smokeL,
    treeLights: treeL,
  };
}

export function createTintedCanvas(
  source: HTMLCanvasElement,
  mul: RGB
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext('2d');
  if (!ctx) return source;
  ctx.drawImage(source, 0, 0);
  if (mul.r < 254 || mul.g < 254 || mul.b < 254) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = rgbCss(mul);
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  return out;
}
