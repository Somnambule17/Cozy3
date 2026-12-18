import { lerpColor, multiplyRgb, parseHex, RGB, rgbCss } from './scenes';

export interface BellSnowDot {
  x: number;
  y: number;
  r: number;
}

export interface YetiStyleSpec {
  fur: RGB;
  shade: RGB;
  light: RGB;
  face: RGB;
  mouth: RGB;
  eyeGlow?: string;
  hat?: 'none' | 'horns' | 'ice_horns' | 'santa' | 'antlers' | 'cosmic' | 'pirate' | 'crown' | 'ninja' | 'scarf';
  beltColor?: string;
}

export const YETI_SPECS: YetiStyleSpec[] = [
  // 0: Polaire blanc
  {
    fur: parseHex('#DCE8F5'),
    shade: parseHex('#A9BBD3'),
    light: parseHex('#F4F8FF'),
    face: parseHex('#9CC4E8'),
    mouth: parseHex('#5B1A24'),
    hat: 'none',
  },
  // 1: Montagnard brun
  {
    fur: parseHex('#7A4B2A'),
    shade: parseHex('#513019'),
    light: parseHex('#A8734A'),
    face: parseHex('#E5B890'),
    mouth: parseHex('#4A151B'),
    hat: 'horns',
  },
  // 2: Cristal glacé
  {
    fur: parseHex('#6CC4F2'),
    shade: parseHex('#378BBF'),
    light: parseHex('#C7ECFF'),
    face: parseHex('#E1F6FF'),
    mouth: parseHex('#173C5E'),
    eyeGlow: '#B8F3FF',
    hat: 'ice_horns',
  },
  // 3: Yéti Père Noël
  {
    fur: parseHex('#EEF4FA'),
    shade: parseHex('#B6C6D9'),
    light: parseHex('#FFFFFF'),
    face: parseHex('#F4C2A6'),
    mouth: parseHex('#6D1B22'),
    hat: 'santa',
    beltColor: '#1F242D',
  },
  // 4: Forestier
  {
    fur: parseHex('#2F6E49'),
    shade: parseHex('#1B472E'),
    light: parseHex('#66A67D'),
    face: parseHex('#B9D9AF'),
    mouth: parseHex('#3E2216'),
    hat: 'antlers',
  },
  // 5: Cosmique
  {
    fur: parseHex('#5A3791'),
    shade: parseHex('#371D63'),
    light: parseHex('#9A75D6'),
    face: parseHex('#C7B0F2'),
    mouth: parseHex('#230E3D'),
    eyeGlow: '#FFD166',
    hat: 'cosmic',
  },
  // 6: Pirate
  {
    fur: parseHex('#4F5B69'),
    shade: parseHex('#2E3640'),
    light: parseHex('#808E9E'),
    face: parseHex('#D8B094'),
    mouth: parseHex('#4A181E'),
    hat: 'pirate',
  },
  // 7: Roi couronné
  {
    fur: parseHex('#F3E6C8'),
    shade: parseHex('#BFA878'),
    light: parseHex('#FFF9EB'),
    face: parseHex('#E8D3AD'),
    mouth: parseHex('#641E2B'),
    hat: 'crown',
  },
  // 8: Ninja des neiges
  {
    fur: parseHex('#252B36'),
    shade: parseHex('#141820'),
    light: parseHex('#465066'),
    face: parseHex('#A9B8CC'),
    mouth: parseHex('#181B24'),
    eyeGlow: '#FF5A5F',
    hat: 'ninja',
  },
  // 9: Barbe à papa
  {
    fur: parseHex('#F49AC1'),
    shade: parseHex('#C96694'),
    light: parseHex('#FFD4E8'),
    face: parseHex('#FFE8F3'),
    mouth: parseHex('#7D2248'),
    hat: 'scarf',
  },
];

export interface ElfStyleSpec {
  tunic: string;
  tunicDark: string;
  belt: string;
  buckle: string;
  hat: string;
  hatDark: string;
  trim: string;
  boots: string;
  skin: string;
  hair: string;
  scarf: string;
  scarfStripe: string;
  accent?: 'classic' | 'fur' | 'feather' | 'candy' | 'pastry' | 'holly' | 'stars' | 'goggles';
}

export const ELF_SPECS: ElfStyleSpec[] = [
  { tunic: '#235B38', tunicDark: '#163D25', belt: '#BE2D2F', buckle: '#FFD166', hat: '#BE2D2F', hatDark: '#871C1E', trim: '#F4F8FF', boots: '#252A31', skin: '#F2DCBE', hair: '#7C4A26', scarf: '#D62839', scarfStripe: '#FFD166', accent: 'classic' },
  { tunic: '#C82D32', tunicDark: '#8A1A1F', belt: '#1E6B3E', buckle: '#FFD166', hat: '#C82D32', hatDark: '#8A1A1F', trim: '#FFFFFF', boots: '#3B2314', skin: '#F4E2C8', hair: '#D97706', scarf: '#1E6B3E', scarfStripe: '#FFFFFF', accent: 'fur' },
  { tunic: '#2B6CB0', tunicDark: '#1A4778', belt: '#D6E8FA', buckle: '#7DD3FC', hat: '#1E4E8C', hatDark: '#123159', trim: '#FFFFFF', boots: '#2D3748', skin: '#F5E7D4', hair: '#FCD34D', scarf: '#60A5FA', scarfStripe: '#FFFFFF', accent: 'fur' },
  { tunic: '#6B21A8', tunicDark: '#471273', belt: '#FFD166', buckle: '#FFF4B8', hat: '#581C87', hatDark: '#380E59', trim: '#FFD166', boots: '#1F1B2E', skin: '#F1DFC2', hair: '#27272A', scarf: '#F59E0B', scarfStripe: '#FEF3C7', accent: 'feather' },
  { tunic: '#D62839', tunicDark: '#991825', belt: '#2E9E5B', buckle: '#FFD166', hat: '#D62839', hatDark: '#991825', trim: '#FFFFFF', boots: '#2B2B2B', skin: '#F2E0C4', hair: '#92400E', scarf: '#2E9E5B', scarfStripe: '#FFFFFF', accent: 'candy' },
  { tunic: '#D99B26', tunicDark: '#9E6D14', belt: '#6B4226', buckle: '#FFF3B0', hat: '#B87A14', hatDark: '#7D510B', trim: '#FFF8E1', boots: '#4E2E18', skin: '#F2DEBE', hair: '#6B3E26', scarf: '#991B1B', scarfStripe: '#FDE68A', accent: 'fur' },
  { tunic: '#4A6B35', tunicDark: '#2E471F', belt: '#7B4B2A', buckle: '#E6A024', hat: '#3A5328', hatDark: '#243518', trim: '#F4F8FF', boots: '#3E2723', skin: '#EED8B8', hair: '#78350F', scarf: '#C82D32', scarfStripe: '#4ADE80', accent: 'holly' },
  { tunic: '#1E3A8A', tunicDark: '#0F1F4D', belt: '#93C5FD', buckle: '#FFD166', hat: '#1E3A8A', hatDark: '#102154', trim: '#FDE68A', boots: '#0F172A', skin: '#F5E7D4', hair: '#E2E8F0', scarf: '#3B82F6', scarfStripe: '#FFD166', accent: 'stars' },
  { tunic: '#DB2777', tunicDark: '#9D174D', belt: '#34D399', buckle: '#FFFFFF', hat: '#BE185D', hatDark: '#831040', trim: '#FDF2F8', boots: '#3F2E3E', skin: '#FCE7D6', hair: '#F59E0B', scarf: '#10B981', scarfStripe: '#FDF2F8', accent: 'pastry' },
  { tunic: '#0F766E', tunicDark: '#094D47', belt: '#78350F', buckle: '#FBBF24', hat: '#115E59', hatDark: '#0A3B38', trim: '#FDE68A', boots: '#292524', skin: '#ECCFA8', hair: '#451A03', scarf: '#D97706', scarfStripe: '#FEF3C7', accent: 'goggles' },
];

function drawShaggyFurSilhouette(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  spikes: number,
  spikeDepth: number,
  fillStyle: string | CanvasGradient,
  seedOffset = 0
) {
  c.fillStyle = fillStyle;
  c.beginPath();
  for (let i = 0; i < spikes; i++) {
    const a0 = (i / spikes) * Math.PI * 2;
    const aMid = ((i + 0.5) / spikes) * Math.PI * 2;
    const jitter = 0.85 + 0.3 * Math.sin(i * 2.7 + seedOffset);
    const ox = cx + Math.cos(a0) * (rx + spikeDepth * jitter);
    const oy = cy + Math.sin(a0) * (ry + spikeDepth * 0.9 * jitter);
    const ix = cx + Math.cos(aMid) * (rx - 1.2);
    const iy = cy + Math.sin(aMid) * (ry - 1.0);
    if (i === 0) c.moveTo(ox, oy);
    else c.lineTo(ox, oy);
    c.lineTo(ix, iy);
  }
  c.closePath();
  c.fill();
}

export interface YetiFurMotion {
  /** Hair tip offset X in local Yeti coordinates (negative = trailing backward behind facing dir). */
  dragX?: number;
  /** Hair tip offset Y in local Yeti coordinates (negative = floating upward when descending/landing). */
  dragY?: number;
  /** Radial fur puff/flare (0..1.5) on roar, smash punch, or heavy snow landing. */
  flare?: number;
  /** Continuous animation clock in seconds for per-lock wind ripple. */
  time?: number;
  /** Roar tremor (0..1) for vibrating mane/beard tufts. */
  roarShake?: number;
}

/** Draws a single tapered, curved lock of long fur that bends naturally with motion. */
function drawFurLock(
  c: CanvasRenderingContext2D,
  bx: number,
  by: number,
  tipX: number,
  tipY: number,
  halfWidth: number,
  fillStyle: string | CanvasGradient,
  highlightStyle?: string
) {
  const dx = tipX - bx;
  const dy = tipY - by;
  const len = Math.hypot(dx, dy);
  if (len < 0.8) return;
  const nx = -dy / len;
  const ny = dx / len;

  // Control point slightly arched for natural weight & gravity curl
  const ctrlX = bx + dx * 0.45 + nx * halfWidth * 0.25;
  const ctrlY = by + dy * 0.42 + ny * halfWidth * 0.15 + len * 0.08;

  const lx = bx + nx * halfWidth;
  const ly = by + ny * halfWidth;
  const rx = bx - nx * halfWidth;
  const ry = by - ny * halfWidth;

  c.fillStyle = fillStyle;
  c.beginPath();
  c.moveTo(lx, ly);
  c.quadraticCurveTo(ctrlX + nx * halfWidth * 0.55, ctrlY + ny * halfWidth * 0.45, tipX, tipY);
  c.quadraticCurveTo(ctrlX - nx * halfWidth * 0.45, ctrlY - ny * halfWidth * 0.35, rx, ry);
  c.closePath();
  c.fill();

  if (highlightStyle) {
    c.strokeStyle = highlightStyle;
    c.lineWidth = Math.max(0.55, halfWidth * 0.28);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bx + nx * halfWidth * 0.18, by + ny * halfWidth * 0.18);
    c.quadraticCurveTo(ctrlX, ctrlY, tipX - dx * 0.14, tipY - dy * 0.14);
    c.stroke();
  }
}

/** Draws a dense, layered curtain of swinging long fur locks around a body anchor. */
function drawFurCascade(
  c: CanvasRenderingContext2D,
  anchors: ReadonlyArray<[number, number, number, number, number]>, // [bx, by, baseAngRad, len, halfW]
  motion: YetiFurMotion,
  baseFill: string,
  highlightFill: string | undefined,
  seed: number,
  frostTipFill?: string,
  swayScale = 1
) {
  const dragX = motion.dragX ?? 0;
  const dragY = motion.dragY ?? 0;
  const flare = motion.flare ?? 0;
  const time = motion.time ?? 0;
  const roarShake = motion.roarShake ?? 0;

  for (let i = 0; i < anchors.length; i++) {
    const [bx, by, baseAng, len, halfW] = anchors[i];
    const h1 = Math.sin(i * 3.71 + seed * 1.9);
    const h2 = Math.cos(i * 2.13 + seed * 3.1);

    // Individual lock wind ripple + high-frequency roar shudder
    const wind =
      Math.sin(time * (3.1 + 0.55 * h1) + i * 1.37 + seed) * (1.7 + Math.abs(dragX) * 0.18) +
      Math.sin(time * 7.2 + i * 2.4) * (0.45 + Math.abs(dragY) * 0.14);
    const shudder = roarShake > 0 ? Math.sin(time * 48 + i * 5.1) * roarShake * 2.6 : 0;

    // Flare pushes locks radially outward from their natural hang direction
    const flareLen = len * (1 + flare * 0.34);
    const dirX = Math.cos(baseAng);
    const dirY = Math.sin(baseAng);

    // Gravity pulls downward gently; inertia offsets tip along dragX / dragY
    const flex = (0.72 + 0.36 * (0.5 + 0.5 * h2)) * swayScale;
    const tipX =
      bx +
      dirX * flareLen +
      (dragX * flex * 0.95 + wind * 0.85 + shudder) * (0.65 + flare * 0.35);
    const tipY =
      by +
      dirY * flareLen +
      dragY * flex * 0.88 -
      Math.abs(dragX) * 0.16 * flex +
      shudder * 0.22;

    drawFurLock(c, bx, by, tipX, tipY, halfW, baseFill, highlightFill);

    // Tiny frosted/snowy highlight tip on outer locks for crisp winter realism
    if (frostTipFill && (i % 2 === 0 || h1 > 0.35)) {
      const fx0 = bx + (tipX - bx) * 0.68;
      const fy0 = by + (tipY - by) * 0.68;
      c.strokeStyle = frostTipFill;
      c.lineWidth = Math.max(0.7, halfW * 0.36);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(fx0, fy0);
      c.lineTo(tipX, tipY);
      c.stroke();
    }
  }
}

/** Draws long flowing arm fur fringe along upper arm & forearm segments. */
function drawArmFurFringe(
  c: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  count: number,
  hangLen: number,
  halfW: number,
  motion: YetiFurMotion,
  fill: string,
  highlight: string | undefined,
  seed: number,
  hangSign = 1,
  frostTip?: string
) {
  const dragX = motion.dragX ?? 0;
  const dragY = motion.dragY ?? 0;
  const flare = motion.flare ?? 0;
  const time = motion.time ?? 0;
  const segDx = bx - ax;
  const segDy = by - ay;
  const segLen = Math.max(1, Math.hypot(segDx, segDy));
  // Perpendicular pointing down/outward relative to segment
  let nx = -segDy / segLen * hangSign;
  let ny = segDx / segLen * hangSign;
  // Bias hang direction gently downward so gravity pulls long hair toward snow
  const downMix = 0.58;
  const hx = nx * (1 - downMix);
  const hy = ny * (1 - downMix) + downMix;
  const hNorm = Math.max(0.01, Math.hypot(hx, hy));
  const ux = hx / hNorm;
  const uy = hy / hNorm;

  for (let i = 0; i < count; i++) {
    const f = (i + 0.35) / (count + 0.15);
    const sx = ax + segDx * f;
    const sy = ay + segDy * f;
    const len = hangLen * (0.78 + 0.38 * Math.sin(i * 2.5 + seed)) * (1 + flare * 0.28);
    const flutter = Math.sin(time * 3.8 + i * 1.9 + seed) * (1.2 + Math.abs(dragX) * 0.12);
    const tipX = sx + ux * len + dragX * 0.62 + flutter;
    const tipY = sy + uy * len + dragY * 0.56 - Math.abs(dragX) * 0.12;
    drawFurLock(c, sx, sy, tipX, tipY, halfW, fill, highlight);
    if (frostTip && i % 2 === 0) {
      c.strokeStyle = frostTip;
      c.lineWidth = Math.max(0.65, halfW * 0.32);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sx + (tipX - sx) * 0.65, sy + (tipY - sy) * 0.65);
      c.lineTo(tipX, tipY);
      c.stroke();
    }
  }
}

/** Subtle radial hair strand accents for volume inside the torso silhouette. */
function drawTorsoFurStrands(
  c: CanvasRenderingContext2D,
  motion: YetiFurMotion,
  shadeStr: string,
  lightStr: string,
  centerOffsetX = 0
) {
  const dragX = motion.dragX ?? 0;
  const dragY = motion.dragY ?? 0;
  const time = motion.time ?? 0;
  c.lineCap = 'round';
  const strands: ReadonlyArray<[number, number, number]> = [
    [-11, -46, 8.5],
    [-6, -42, 9.5],
    [-1, -40, 8.0],
    [5, -43, 8.8],
    [10, -40, 7.6],
    [-10, -33, 9.0],
    [-4, -30, 8.6],
    [3, -29, 8.4],
    [9, -31, 7.4],
    [-6, -23, 7.0],
    [2, -22, 6.8],
  ];
  for (let i = 0; i < strands.length; i++) {
    const [sx0, sy0, len] = strands[i];
    const sx = sx0 + centerOffsetX;
    const wave = Math.sin(time * 2.9 + i * 1.45) * 0.9;
    const ex = sx + dragX * 0.24 + wave + (sx0 * 0.08);
    const ey = sy0 + len + dragY * 0.2;
    c.strokeStyle = i % 2 === 0 ? shadeStr : lightStr;
    c.lineWidth = i % 2 === 0 ? 1.05 : 0.85;
    c.beginPath();
    c.moveTo(sx, sy0);
    c.quadraticCurveTo((sx + ex) * 0.5 + wave * 0.5, (sy0 + ey) * 0.5, ex, ey);
    c.stroke();
  }
  c.lineCap = 'butt';
}

// Precomputed long-fur anchor tables (zero GC allocations per frame)
// [baseX, baseY, baseAngleRad, length, halfWidth]
const YETI_ROPE_BACK_MANE: ReadonlyArray<[number, number, number, number, number]> = [
  [-17, -53, Math.PI * 0.66, 15.5, 4.2],
  [-13, -55, Math.PI * 0.6, 17.5, 4.4],
  [-8, -56, Math.PI * 0.54, 15.0, 4.0],
  [8, -56, Math.PI * 0.46, 15.0, 4.0],
  [13, -55, Math.PI * 0.4, 17.5, 4.4],
  [17, -53, Math.PI * 0.34, 15.5, 4.2],
];

const YETI_ROPE_SKIRT_FUR: ReadonlyArray<[number, number, number, number, number]> = [
  [-16, -28, Math.PI * 0.64, 14.5, 3.8],
  [-11, -24, Math.PI * 0.57, 15.2, 4.0],
  [-5, -22, Math.PI * 0.52, 13.8, 3.7],
  [0, -21, Math.PI * 0.5, 13.5, 3.6],
  [5, -22, Math.PI * 0.48, 13.8, 3.7],
  [11, -24, Math.PI * 0.43, 15.2, 4.0],
  [16, -28, Math.PI * 0.36, 14.5, 3.8],
];

const YETI_ROPE_CHEST_RUFF: ReadonlyArray<[number, number, number, number, number]> = [
  [-14, -52, Math.PI * 0.6, 12.5, 3.4],
  [-7, -53, Math.PI * 0.54, 13.5, 3.6],
  [0, -54, Math.PI * 0.5, 14.2, 3.7],
  [7, -53, Math.PI * 0.46, 13.5, 3.6],
  [14, -52, Math.PI * 0.4, 12.5, 3.4],
];

const YETI_ROPE_HEAD_FUR: ReadonlyArray<[number, number, number, number, number]> = [
  [-12, -68, Math.PI * 0.72, 10.5, 3.0],
  [-13, -62, Math.PI * 0.68, 11.2, 3.0],
  [-7, -74, -Math.PI * 0.68, 7.2, 2.5],
  [0, -76, -Math.PI * 0.5, 7.8, 2.6],
  [7, -74, -Math.PI * 0.32, 7.2, 2.5],
  [12, -68, Math.PI * 0.28, 10.5, 3.0],
  [13, -62, Math.PI * 0.32, 11.2, 3.0],
];

const YETI_STAND_BACK_MANE: ReadonlyArray<[number, number, number, number, number]> = [
  [-11, -55, Math.PI * 0.74, 18.0, 4.5],
  [-15, -50, Math.PI * 0.78, 19.5, 4.7],
  [-17, -43, Math.PI * 0.74, 18.2, 4.4],
  [-17, -36, Math.PI * 0.68, 17.5, 4.3],
  [-16, -28, Math.PI * 0.62, 16.5, 4.1],
  [-5, -56, Math.PI * 0.66, 15.5, 4.1],
];

const YETI_STAND_SKIRT_FUR: ReadonlyArray<[number, number, number, number, number]> = [
  [-15, -24, Math.PI * 0.64, 15.0, 4.0],
  [-9, -20, Math.PI * 0.56, 15.6, 4.0],
  [-3, -18, Math.PI * 0.52, 14.2, 3.8],
  [4, -18, Math.PI * 0.48, 14.2, 3.8],
  [10, -21, Math.PI * 0.44, 15.0, 3.9],
  [15, -25, Math.PI * 0.38, 14.0, 3.7],
];

const YETI_STAND_CHEST_RUFF: ReadonlyArray<[number, number, number, number, number]> = [
  [-8, -51, Math.PI * 0.62, 13.5, 3.6],
  [-2, -52, Math.PI * 0.54, 14.8, 3.8],
  [5, -52, Math.PI * 0.49, 14.2, 3.6],
  [12, -50, Math.PI * 0.43, 12.8, 3.3],
];

const YETI_STAND_HEAD_CREST: ReadonlyArray<[number, number, number, number, number]> = [
  [-6, -69, Math.PI * 0.85, 11.8, 3.2],
  [-5, -63, Math.PI * 0.78, 12.6, 3.2],
  [-1, -74, -Math.PI * 0.76, 8.2, 2.7],
  [4, -76, -Math.PI * 0.62, 8.6, 2.8],
  [9, -75, -Math.PI * 0.48, 7.6, 2.5],
];

const YETI_STAND_BEARD: ReadonlyArray<[number, number, number, number, number]> = [
  [-1, -58, Math.PI * 0.62, 12.5, 3.2],
  [3, -55, Math.PI * 0.54, 13.8, 3.4],
  [8, -54, Math.PI * 0.5, 14.5, 3.5],
  [13, -55, Math.PI * 0.44, 12.2, 3.0],
  [16, -58, Math.PI * 0.38, 9.8, 2.6],
];

export function drawYetiRopeVector(
  c: CanvasRenderingContext2D,
  styleIdx: number,
  t: number,
  opts: {
    climbPhase?: number;
    climbingDown?: boolean;
    fur?: YetiFurMotion;
  } = {}
) {
  const spec = YETI_SPECS[Math.max(0, Math.min(YETI_SPECS.length - 1, styleIdx))];
  const fur = rgbCss(spec.fur);
  const shade = rgbCss(spec.shade);
  const light = rgbCss(spec.light);
  const face = rgbCss(spec.face);
  const deepShade = rgbCss(lerpColor(spec.shade, parseHex('#0F172A'), 0.32));
  const rimHighlight = rgbCss(lerpColor(spec.light, parseHex('#FFFFFF'), 0.35), 0.72);
  const frostTip = rgbCss(lerpColor(spec.light, parseHex('#FFFFFF'), 0.65), 0.68);
  const grooveStroke = rgbCss(lerpColor(spec.shade, parseHex('#0F172A'), 0.15), 0.42);

  const ph = opts.climbPhase ?? t * 9;
  const dir = opts.climbingDown === false ? -1 : 1;
  const furMotion: YetiFurMotion = opts.fur ?? {
    dragX: Math.sin(t * 2.4) * 2.2,
    dragY: dir > 0 ? -4.5 : 3.8,
    flare: 0.15,
    time: t,
    roarShake: 0,
  };

  // Alternating hand-over-hand reach cycles on the rope (at x ≈ 0)
  const drawClimbArm = (side: -1 | 1, armPh: number) => {
    const reachWave = Math.sin(armPh);
    const outWave = Math.max(0, Math.cos(armPh * dir));
    const shX = side * 16;
    const shY = -52 - reachWave * 2.5;
    const handX = side * (1.8 + outWave * 6.5);
    const handY = -62 - reachWave * 14;
    const midX = (shX + handX) * 0.5 + side * (11 + outWave * 5);
    const midY = (shY + handY) * 0.5 + 4;

    // Long hanging arm fur behind forearm/bicep
    drawArmFurFringe(c, shX, shY, midX, midY, 4, 11.5, 2.7, furMotion, shade, rimHighlight, side * 1.4, -side, frostTip);
    drawArmFurFringe(c, midX, midY, handX, handY, 3, 9.5, 2.3, furMotion, fur, rimHighlight, side * 3.1, -side, frostTip);

    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = deepShade;
    c.lineWidth = 11.4;
    c.beginPath();
    c.moveTo(shX, shY);
    c.lineTo(midX, midY);
    c.lineTo(handX, handY);
    c.stroke();

    c.strokeStyle = fur;
    c.lineWidth = 8.8;
    c.beginPath();
    c.moveTo(shX, shY);
    c.lineTo(midX, midY);
    c.lineTo(handX, handY);
    c.stroke();

    c.strokeStyle = light;
    c.lineWidth = 4.0;
    c.beginPath();
    c.moveTo(shX - side * 1, shY - 1.5);
    c.lineTo(midX - side * 1, midY - 1.2);
    c.stroke();

    // Gripping paw + knuckles & claws wrapping around the rope
    c.fillStyle = shade;
    c.beginPath();
    c.arc(handX, handY, 5.8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = face;
    c.beginPath();
    c.arc(handX - side * 1.3, handY, 3.8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = deepShade;
    for (let ci = -1; ci <= 1; ci++) {
      c.beginPath();
      c.ellipse(handX - side * 4.5, handY + ci * 2.1, 1.5, 0.85, side * 0.2, 0, Math.PI * 2);
      c.fill();
    }
  };

  // Articulated legs bracing/pumping as the Yeti climbs along the rope
  for (const side of [-1, 1] as const) {
    const legPh = ph + (side === 1 ? Math.PI : 0);
    const kneeLift = Math.sin(legPh) * 5.5;
    const hipX = side * 9;
    const hipY = -20;
    const kneeX = side * 15 + Math.cos(legPh) * 2.5;
    const kneeY = -10 + kneeLift * 0.45;
    const footX = side * 7;
    const footY = 1 + kneeLift;

    // Long thigh/calf fur trailing behind the leg motion
    drawArmFurFringe(c, hipX, hipY, kneeX, kneeY, 3, 9.5, 2.5, furMotion, shade, undefined, side * 2.2, -side, frostTip);

    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = deepShade;
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.lineTo(footX, footY);
    c.stroke();

    c.strokeStyle = fur;
    c.lineWidth = 8.2;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.lineTo(footX, footY);
    c.stroke();

    // Ankle fur cuff cascading over the paw
    drawFurLock(
      c,
      footX + side * 1,
      footY - 4,
      footX + side * 3 + (furMotion.dragX ?? 0) * 0.35,
      footY + 3.8 + (furMotion.dragY ?? 0) * 0.3,
      3.1,
      light,
      frostTip
    );

    c.fillStyle = shade;
    c.beginPath();
    c.ellipse(footX + side * 2, footY + 1.5, 6.8, 4.2, side * 0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = deepShade;
    for (let ti = -1; ti <= 1; ti++) {
      c.beginPath();
      c.ellipse(footX + side * 7.4, footY + 1.5 + ti * 1.9, 1.5, 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Slight torso tilt driven by which arm is pulling harder
  const torsoTilt = Math.sin(ph) * 0.065;
  c.save();
  c.translate(0, -40);
  c.rotate(torsoTilt);
  c.translate(0, 40);

  // Back long shoulder mane & waist skirt (darker depth layer)
  drawFurCascade(c, YETI_ROPE_BACK_MANE, furMotion, shade, undefined, 0.7, frostTip, 1.15);
  drawFurCascade(c, YETI_ROPE_SKIRT_FUR, furMotion, shade, undefined, 1.9, frostTip, 1.08);

  // Volumetric shaggy torso
  const bodyGrad = c.createRadialGradient(-4, -48, 4, 0, -39, 25);
  bodyGrad.addColorStop(0, light);
  bodyGrad.addColorStop(0.55, fur);
  bodyGrad.addColorStop(1, shade);
  drawShaggyFurSilhouette(c, 0, -40, 18.5, 22.5, 16, 3.4, bodyGrad, 0.4);

  // Belly patch & layered fur chest ruff
  const bellyGrad = c.createRadialGradient(0, -41, 2, 0, -37, 17);
  bellyGrad.addColorStop(0, light);
  bellyGrad.addColorStop(1, rgbCss(lerpColor(spec.light, spec.fur, 0.6)));
  c.fillStyle = bellyGrad;
  c.beginPath();
  c.ellipse(0, -37, 12.2, 16.5, 0, 0, Math.PI * 2);
  c.fill();

  drawFurCascade(c, YETI_ROPE_CHEST_RUFF, furMotion, light, rimHighlight, 2.8, frostTip, 0.9);
  drawTorsoFurStrands(c, furMotion, grooveStroke, rimHighlight, 0);

  // Soft neck ambient occlusion shadow under the chin
  c.fillStyle = rgbCss(spec.shade, 0.38);
  c.beginPath();
  c.ellipse(0, -54, 11, 3.8, 0, 0, Math.PI * 2);
  c.fill();

  // Head & ears
  const headShiftY = dir > 0 ? 1.8 : -2.2;
  for (const sSide of [-1, 1] as const) {
    c.fillStyle = shade;
    c.beginPath();
    c.arc(sSide * 13.5, -65 + headShiftY, 4.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = face;
    c.beginPath();
    c.arc(sSide * 13.2, -65 + headShiftY, 2.2, 0, Math.PI * 2);
    c.fill();
  }

  // Long shaggy head/cheek fur framing the head
  c.save();
  c.translate(0, headShiftY);
  drawFurCascade(c, YETI_ROPE_HEAD_FUR, furMotion, shade, rimHighlight, 4.2, frostTip, 0.92);
  c.restore();

  const headGrad = c.createRadialGradient(-3, -69 + headShiftY, 2, 0, -64 + headShiftY, 16);
  headGrad.addColorStop(0, light);
  headGrad.addColorStop(0.6, fur);
  headGrad.addColorStop(1, shade);
  drawShaggyFurSilhouette(c, 0, -64 + headShiftY, 13.2, 13.0, 12, 2.4, headGrad, 1.2);

  c.fillStyle = face;
  c.beginPath();
  c.ellipse(0, -63 + headShiftY, 10, 8.6, 0, 0, Math.PI * 2);
  c.fill();

  // Deeper brow shadow ridge + dual nostrils + subtle wet highlight
  c.fillStyle = rgbCss(spec.shade, 0.48);
  c.beginPath();
  c.ellipse(0, -66.6 + headShiftY, 7.6, 2.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(lerpColor(spec.face, parseHex('#FFFFFF'), 0.4), 0.55);
  c.beginPath();
  c.ellipse(0, -61.8 + headShiftY, 3.6, 1.3, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(spec.mouth, 0.78);
  c.beginPath();
  c.ellipse(-1.8, -61 + headShiftY, 1.15, 0.78, -0.25, 0, Math.PI * 2);
  c.ellipse(1.8, -61 + headShiftY, 1.15, 0.78, 0.25, 0, Math.PI * 2);
  c.fill();

  const eyeY = -64.8 + headShiftY + (dir > 0 ? 1.0 : -1.0);
  const irisCss = rgbCss(lerpColor(spec.shade, spec.face, 0.35));
  for (const ex of [-4.2, 4.2]) {
    c.fillStyle = spec.eyeGlow || '#FFFFFF';
    c.beginPath();
    c.arc(ex, eyeY, 2.45, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = irisCss;
    c.beginPath();
    c.arc(ex, eyeY + (dir > 0 ? 0.35 : -0.35), 1.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#141820';
    c.beginPath();
    c.arc(ex, eyeY + (dir > 0 ? 0.45 : -0.45), 0.92, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(ex - 0.65, eyeY - 0.6, 0.6, 0, Math.PI * 2);
    c.fill();
  }

  // Gritted determined mouth + glistening fangs
  c.fillStyle = rgbCss(spec.mouth);
  c.beginPath();
  c.ellipse(0, -57.5 + headShiftY, 3.8, 1.9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.moveTo(-2.2, -57.8 + headShiftY);
  c.lineTo(-1.4, -56.1 + headShiftY);
  c.lineTo(-0.5, -57.8 + headShiftY);
  c.moveTo(0.5, -57.8 + headShiftY);
  c.lineTo(1.4, -56.1 + headShiftY);
  c.lineTo(2.2, -57.8 + headShiftY);
  c.fill();

  if (spec.hat === 'santa') {
    c.fillStyle = '#D62839';
    c.beginPath();
    c.moveTo(-12, -74 + headShiftY);
    c.quadraticCurveTo(0, -94 + headShiftY, 14, -74 + headShiftY);
    c.closePath();
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.roundRect(-13, -77 + headShiftY, 26, 6, 3);
    c.fill();
    c.beginPath();
    c.arc(11, -85 + headShiftY, 3.8, 0, Math.PI * 2);
    c.fill();
  } else if (spec.hat === 'crown') {
    c.fillStyle = '#FFD166';
    c.beginPath();
    c.moveTo(-9, -74 + headShiftY);
    c.lineTo(-11, -85 + headShiftY);
    c.lineTo(-4, -79 + headShiftY);
    c.lineTo(0, -88 + headShiftY);
    c.lineTo(4, -79 + headShiftY);
    c.lineTo(11, -85 + headShiftY);
    c.lineTo(9, -74 + headShiftY);
    c.closePath();
    c.fill();
  } else if (spec.hat === 'pirate') {
    c.fillStyle = '#D62839';
    c.beginPath();
    c.arc(0, -70 + headShiftY, 13, Math.PI, 0);
    c.fill();
  }
  c.restore();

  // Draw climbing arms in front of torso gripping the center rope
  drawClimbArm(-1, ph);
  drawClimbArm(1, ph + Math.PI);
  c.lineCap = 'butt';
}

function drawYetiArmLocal(
  c: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  angDeg: number,
  color: RGB,
  shade: RGB,
  light?: RGB,
  face?: RGB,
  furMotion?: YetiFurMotion,
  seed = 0
) {
  const a = angDeg * 0.0174533;
  const elbowX = sx + Math.sin(a) * 14.0;
  const elbowY = sy + Math.cos(a) * 14.0;
  const foreA = a + 0.38;
  const ex = elbowX + Math.sin(foreA) * 13.0;
  const ey = elbowY + Math.cos(foreA) * 13.0;
  const deepShade = lerpColor(shade, parseHex('#0F172A'), 0.28);
  const lightRgb = light ?? lerpColor(color, parseHex('#FFFFFF'), 0.35);
  const rimHighlight = rgbCss(lerpColor(lightRgb, parseHex('#FFFFFF'), 0.35), 0.65);
  const frostTip = rgbCss(lerpColor(lightRgb, parseHex('#FFFFFF'), 0.65), 0.62);

  // Flowing long fur curtain hanging from bicep & forearm
  if (furMotion) {
    drawArmFurFringe(
      c,
      sx,
      sy,
      elbowX,
      elbowY,
      4,
      12.8,
      2.8,
      furMotion,
      rgbCss(shade),
      rimHighlight,
      seed + 1.1,
      -1,
      frostTip
    );
    drawArmFurFringe(
      c,
      elbowX,
      elbowY,
      ex,
      ey,
      4,
      11.0,
      2.5,
      furMotion,
      rgbCss(color),
      rimHighlight,
      seed + 2.7,
      -1,
      frostTip
    );
  }

  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Shadow/outline muscle sleeve
  c.strokeStyle = rgbCss(deepShade);
  c.lineWidth = 12.8;
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(elbowX, elbowY);
  c.lineTo(ex, ey);
  c.stroke();

  // Main fur arm
  c.strokeStyle = rgbCss(color);
  c.lineWidth = 9.8;
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(elbowX, elbowY);
  c.lineTo(ex, ey);
  c.stroke();

  // Highlight fur sheen along upper bicep & forearm
  c.strokeStyle = rgbCss(lightRgb);
  c.lineWidth = 4.0;
  c.beginPath();
  c.moveTo(sx + 1, sy - 1.5);
  c.lineTo(elbowX + 1.2, elbowY - 1.2);
  c.lineTo(ex + 0.8, ey - 1.0);
  c.stroke();

  // Sweeping elbow fur tuft responding to motion
  const dragX = furMotion?.dragX ?? 0;
  const dragY = furMotion?.dragY ?? 0;
  drawFurLock(
    c,
    elbowX - Math.cos(a) * 3.0,
    elbowY + Math.sin(a) * 2.0,
    elbowX - Math.cos(a) * 8.5 + dragX * 0.75,
    elbowY + 9.5 + dragY * 0.55,
    3.6,
    rgbCss(shade),
    rimHighlight
  );

  // Heavy clawed fist/paw
  c.fillStyle = rgbCss(shade);
  c.beginPath();
  c.ellipse(ex, ey, 7.2, 6.6, foreA * 0.4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(face ?? lerpColor(color, parseHex('#FFFFFF'), 0.15));
  c.beginPath();
  c.ellipse(ex + 1.2, ey + 0.6, 4.8, 4.2, foreA * 0.4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(deepShade);
  for (let ci = -1; ci <= 1; ci++) {
    c.beginPath();
    c.ellipse(ex + 6.2, ey + ci * 2.3, 1.9, 0.9, 0.18 * ci, 0, Math.PI * 2);
    c.fill();
  }
  c.lineCap = 'butt';
}

function drawYetiPushArmLocal(
  c: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  pushProgress: number,
  color: RGB,
  shade: RGB,
  face: RGB,
  light?: RGB,
  furMotion?: YetiFurMotion,
  seed = 0
) {
  const reach = 14 + 34 * pushProgress;
  const elbowX = sx + reach * 0.48;
  const elbowY = sy + (1 - pushProgress) * 9 - 2;
  const handX = sx + reach;
  const handY = sy + (1 - pushProgress) * 5 - 3;
  const deepShade = lerpColor(shade, parseHex('#0F172A'), 0.28);
  const lightRgb = light ?? lerpColor(color, parseHex('#FFFFFF'), 0.35);
  const rimHighlight = rgbCss(lerpColor(lightRgb, parseHex('#FFFFFF'), 0.35), 0.68);
  const frostTip = rgbCss(lerpColor(lightRgb, parseHex('#FFFFFF'), 0.65), 0.65);

  if (furMotion) {
    drawArmFurFringe(
      c,
      sx,
      sy,
      elbowX,
      elbowY,
      4,
      14.2,
      3.0,
      furMotion,
      rgbCss(shade),
      rimHighlight,
      seed + 0.9,
      1,
      frostTip
    );
    drawArmFurFringe(
      c,
      elbowX,
      elbowY,
      handX,
      handY,
      4,
      12.4,
      2.6,
      furMotion,
      rgbCss(color),
      rimHighlight,
      seed + 2.3,
      1,
      frostTip
    );
  }

  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = rgbCss(deepShade);
  c.lineWidth = 13.4;
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(elbowX, elbowY);
  c.lineTo(handX, handY);
  c.stroke();

  c.strokeStyle = rgbCss(color);
  c.lineWidth = 10.4;
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(elbowX, elbowY);
  c.lineTo(handX, handY);
  c.stroke();

  c.strokeStyle = rgbCss(lightRgb);
  c.lineWidth = 4.2;
  c.beginPath();
  c.moveTo(sx, sy - 2);
  c.lineTo(elbowX, elbowY - 2);
  c.lineTo(handX - 2, handY - 1.5);
  c.stroke();

  c.fillStyle = rgbCss(shade);
  c.beginPath();
  c.ellipse(handX + 2, handY, 7.8, 8.8, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(face);
  c.beginPath();
  c.ellipse(handX + 3.6, handY, 5.4, 6.4, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(deepShade);
  for (let ci = -1; ci <= 1; ci++) {
    c.beginPath();
    c.ellipse(handX + 9.6, handY + ci * 2.8, 2.0, 0.95, 0.14 * ci, 0, Math.PI * 2);
    c.fill();
  }
  c.lineCap = 'butt';
}

export function drawStyledYetiVector(
  c: CanvasRenderingContext2D,
  styleIdx: number,
  opts: {
    running?: boolean;
    legPh?: number;
    roar?: boolean;
    pushing?: boolean;
    pushExt?: number;
    frontA?: number;
    backA?: number;
    crouch?: number;
    fur?: YetiFurMotion;
  } = {}
) {
  const spec = YETI_SPECS[Math.max(0, Math.min(YETI_SPECS.length - 1, styleIdx))];
  const {
    running = false,
    legPh = 0,
    roar = false,
    pushing = false,
    pushExt = 0,
    frontA = 25,
    backA = 25,
    crouch = 0,
  } = opts;

  const furMotion: YetiFurMotion = opts.fur ?? {
    dragX: running ? -6.5 : -1.2,
    dragY: crouch > 0.2 ? -4.5 * crouch : 0,
    flare: roar ? 0.28 : 0.08,
    time: legPh * 0.4,
    roarShake: roar ? 0.2 : 0,
  };

  const furStr = rgbCss(spec.fur);
  const shadeStr = rgbCss(spec.shade);
  const lightStr = rgbCss(spec.light);
  const faceStr = rgbCss(spec.face);
  const mouthStr = rgbCss(spec.mouth);
  const deepShade = lerpColor(spec.shade, parseHex('#0F172A'), 0.3);
  const deepShadeStr = rgbCss(deepShade);
  const rimHighlight = rgbCss(lerpColor(spec.light, parseHex('#FFFFFF'), 0.35), 0.72);
  const frostTip = rgbCss(lerpColor(spec.light, parseHex('#FFFFFF'), 0.65), 0.7);
  const grooveStroke = rgbCss(lerpColor(spec.shade, parseHex('#0F172A'), 0.14), 0.4);
  const dropY = Math.max(0, Math.min(1, crouch)) * 9.5;

  // Soft volumetric ground contact shadow under the Yeti's heavy snow-feet
  c.fillStyle = 'rgba(12, 20, 36, 0.28)';
  c.beginPath();
  c.ellipse(1, 0.5, 22 + crouch * 4.5, 4.8, 0, 0, Math.PI * 2);
  c.fill();

  // Articulated 2-segment legs (grounded furred legs, flexing knees, long ankle fur cuffs, snow-dusted claws)
  for (let k = 0; k <= 1; k++) {
    const hipX = k === 0 ? -7 : 7;
    const hipY = -22 + dropY;
    const ph = legPh + k * Math.PI;
    const fx = running ? Math.sin(ph) * 11 : k === 0 ? -4 - crouch * 2 : 5 + crouch * 2;
    const lift = running ? Math.max(0, Math.cos(ph)) * 6.5 : 0;
    const footX = hipX + fx;
    const footY = -4 - lift;
    const kneeX = (hipX + footX) * 0.5 + 4.5 + crouch * 5.5 + (running ? Math.max(0, Math.cos(ph)) * 3.5 : 0);
    const kneeY = (hipY + footY) * 0.5 - (running ? Math.max(0, Math.cos(ph)) * 1.5 : 0);

    // Long fluttering leg fur trailing backward behind each thigh/calf
    drawFurLock(
      c,
      hipX - 2,
      hipY + 3,
      hipX - 10 + (furMotion.dragX ?? 0) * 0.75,
      kneeY + 6 + (furMotion.dragY ?? 0) * 0.45,
      3.5,
      k === 1 ? shadeStr : deepShadeStr,
      k === 1 ? rimHighlight : undefined
    );

    c.strokeStyle = deepShadeStr;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 12.2;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.lineTo(footX, footY);
    c.stroke();

    c.strokeStyle = k === 1 ? furStr : shadeStr;
    c.lineWidth = 9.0;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.lineTo(footX, footY);
    c.stroke();

    // Knee fur highlight
    if (k === 1) {
      c.strokeStyle = lightStr;
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(hipX + 1.5, hipY);
      c.lineTo(kneeX + 1.5, kneeY);
      c.stroke();
    }

    // Long shaggy calf/ankle fur cuff swinging over the paw
    for (const ao of [-3.5, 0, 3.2]) {
      drawFurLock(
        c,
        footX + ao,
        footY - 4.2,
        footX + ao * 0.8 + (furMotion.dragX ?? 0) * 0.42 - 1.4,
        footY + 2.8 + (furMotion.dragY ?? 0) * 0.25,
        2.5,
        k === 1 ? furStr : shadeStr,
        k === 1 ? frostTip : undefined
      );
    }

    // Heavy Yeti paw-foot with claws & clinging snow powder rim
    c.fillStyle = shadeStr;
    c.beginPath();
    c.roundRect(footX - 6.5, -7.2 - lift, 16, 7.2, 3.4);
    c.fill();
    c.fillStyle = 'rgba(244, 250, 255, 0.72)';
    c.beginPath();
    c.roundRect(footX - 5.5, -7.2 - lift, 12, 2.2, 1.1);
    c.fill();
    c.fillStyle = deepShadeStr;
    for (let ti = 0; ti < 3; ti++) {
      c.beginPath();
      c.ellipse(footX + 8.8, -5.2 - lift + ti * 1.8, 1.9, 0.9, 0.15, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Upper body shifts down smoothly on crouch
  c.save();
  c.translate(0, dropY);

  // Back arm
  if (pushing) {
    drawYetiPushArmLocal(
      c,
      -2,
      -48,
      Math.max(-0.2, pushExt * 0.7),
      spec.shade,
      deepShade,
      spec.face,
      spec.fur,
      furMotion,
      0.5
    );
  } else {
    drawYetiArmLocal(c, -3, -48, backA, spec.shade, deepShade, spec.fur, spec.face, furMotion, 0.5);
  }

  // Royal cape on King Yeti (style 7) — billows with the same fur lag!
  if (spec.hat === 'crown') {
    const cLagX = (furMotion.dragX ?? 0) * 1.05;
    const cLagY = (furMotion.dragY ?? 0) * 0.75;
    c.fillStyle = '#B91C1C';
    c.beginPath();
    c.moveTo(-8, -54);
    c.quadraticCurveTo(-24 + cLagX * 0.5, -30 + cLagY * 0.3, -22 + cLagX, -6 + cLagY);
    c.lineTo(-4 + cLagX * 0.45, -10 + cLagY * 0.4);
    c.closePath();
    c.fill();
    c.strokeStyle = '#FFD166';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-22 + cLagX, -6 + cLagY);
    c.lineTo(-4 + cLagX * 0.45, -10 + cLagY * 0.4);
    c.stroke();
  }

  // Back long mane & waist fur skirt (layered depth behind torso)
  drawFurCascade(c, YETI_STAND_BACK_MANE, furMotion, shadeStr, rimHighlight, 1.3, frostTip, 1.28);
  drawFurCascade(c, YETI_STAND_SKIRT_FUR, furMotion, shadeStr, undefined, 2.5, frostTip, 1.12);

  // Volumetric shaggy torso with layered fur silhouette
  const bodyGrad = c.createRadialGradient(2, -44, 4, -1, -36, 25);
  bodyGrad.addColorStop(0, lightStr);
  bodyGrad.addColorStop(0.55, furStr);
  bodyGrad.addColorStop(1, shadeStr);
  drawShaggyFurSilhouette(c, 0, -36, 17.5, 22.0, 16, 3.3, bodyGrad, 0.8);

  // Shaggy shoulder ruff & chest mass
  const bellyGrad = c.createRadialGradient(4, -40, 2, 3, -35, 16);
  bellyGrad.addColorStop(0, lightStr);
  bellyGrad.addColorStop(1, rgbCss(lerpColor(spec.light, spec.fur, 0.55)));
  c.fillStyle = bellyGrad;
  c.beginPath();
  c.ellipse(3, -35, 10.5, 15.2, 0, 0, Math.PI * 2);
  c.fill();

  // Flowing front chest ruff & internal hair strand texture
  drawFurCascade(c, YETI_STAND_CHEST_RUFF, furMotion, lightStr, rimHighlight, 3.4, frostTip, 0.96);
  drawTorsoFurStrands(c, furMotion, grooveStroke, rimHighlight, 2);

  // Subtle ambient occlusion under jaw / shoulder
  c.fillStyle = rgbCss(spec.shade, 0.36);
  c.beginPath();
  c.ellipse(5, -52.5, 10.5, 3.5, 0.08, 0, Math.PI * 2);
  c.fill();

  // Cosmic sparkles on style 5
  if (spec.hat === 'cosmic') {
    c.fillStyle = '#FFD166';
    for (const [sx, sy, sr] of [[-7, -42, 1.3], [9, -28, 1.1], [-2, -24, 1.0], [10, -44, 1.4]]) {
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Santa belt on style 3
  if (spec.beltColor) {
    c.fillStyle = spec.beltColor;
    c.fillRect(-16, -29, 32, 4.8);
    c.fillStyle = '#FFD166';
    c.fillRect(4, -30, 5.5, 6.8);
    c.fillStyle = spec.beltColor;
    c.fillRect(5.5, -28.2, 2.5, 3.2);
  }

  // Side furred ear peeking beside jaw
  c.fillStyle = shadeStr;
  c.beginPath();
  c.arc(-4.5, -64.5, 3.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = faceStr;
  c.beginPath();
  c.arc(-4.3, -64.5, 1.9, 0, Math.PI * 2);
  c.fill();

  // Long flowing head crest & cheek mane behind head
  drawFurCascade(c, YETI_STAND_HEAD_CREST, furMotion, shadeStr, rimHighlight, 4.6, frostTip, 1.05);

  // Volumetric shaggy head & crown fur crest
  const headGrad = c.createRadialGradient(4, -69, 2, 6, -64, 15.5);
  headGrad.addColorStop(0, lightStr);
  headGrad.addColorStop(0.6, furStr);
  headGrad.addColorStop(1, shadeStr);
  drawShaggyFurSilhouette(c, 6, -64, 12.2, 12.2, 11, 2.3, headGrad, 1.9);

  // Long swinging jawline beard tufts (react heavily to roar tremor & motion!)
  drawFurCascade(c, YETI_STAND_BEARD, furMotion, furStr, rimHighlight, 5.4, frostTip, 1.12);

  // Sculpted snout & facial plate
  const faceGrad = c.createRadialGradient(10, -64, 1.5, 9, -63, 9.5);
  faceGrad.addColorStop(0, rgbCss(lerpColor(spec.face, parseHex('#FFFFFF'), 0.24)));
  faceGrad.addColorStop(1, faceStr);
  c.fillStyle = faceGrad;
  c.beginPath();
  c.ellipse(9, -63, 8.2, 8.2, 0, 0, Math.PI * 2);
  c.fill();

  // Deeper brow shadow ridge + subtle muzzle sheen + dual nostrils
  c.fillStyle = rgbCss(spec.shade, 0.44);
  c.beginPath();
  c.ellipse(10.5, -67.2, 6.6, 2.3, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(lerpColor(spec.face, parseHex('#FFFFFF'), 0.45), 0.55);
  c.beginPath();
  c.ellipse(11.2, -62.2, 3.2, 1.3, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgbCss(spec.mouth, 0.8);
  c.beginPath();
  c.ellipse(9.4, -61.2, 1.1, 0.72, -0.25, 0, Math.PI * 2);
  c.ellipse(12.8, -61.2, 1.1, 0.72, 0.25, 0, Math.PI * 2);
  c.fill();

  // Style-specific headgear & scarves
  if (spec.hat === 'horns') {
    c.fillStyle = '#F3E5C8';
    c.beginPath();
    c.moveTo(0, -73);
    c.quadraticCurveTo(-7, -83, -2, -88);
    c.quadraticCurveTo(3, -82, 4, -74);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(11, -74);
    c.quadraticCurveTo(19, -84, 15, -88);
    c.quadraticCurveTo(11, -82, 8, -74);
    c.closePath();
    c.fill();
  } else if (spec.hat === 'ice_horns') {
    c.fillStyle = '#DDF5FF';
    c.strokeStyle = '#60D5FF';
    c.lineWidth = 1;
    for (const [bx, tx] of [[0, -5], [6, 7], [11, 16]]) {
      c.beginPath();
      c.moveTo(bx - 2.5, -75);
      c.lineTo(tx, -89);
      c.lineTo(bx + 2.5, -75);
      c.closePath();
      c.fill();
      c.stroke();
    }
  } else if (spec.hat === 'santa') {
    const pomLag = (furMotion.dragX ?? 0) * 0.55;
    c.fillStyle = '#D62839';
    c.beginPath();
    c.moveTo(-5, -73);
    c.quadraticCurveTo(4 + pomLag * 0.4, -93, 17, -73);
    c.closePath();
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.roundRect(-6.5, -76, 24, 5.2, 2.5);
    c.fill();
    c.beginPath();
    c.arc(1 + pomLag, -86 + (furMotion.dragY ?? 0) * 0.3, 3.6, 0, Math.PI * 2);
    c.fill();
  } else if (spec.hat === 'antlers') {
    c.strokeStyle = '#6B4226';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(1, -74);
    c.lineTo(-4, -86);
    c.moveTo(-2, -81);
    c.lineTo(2, -85);
    c.moveTo(10, -74);
    c.lineTo(15, -86);
    c.moveTo(13, -81);
    c.lineTo(9, -85);
    c.stroke();
    c.lineCap = 'butt';
  } else if (spec.hat === 'pirate') {
    const tailLag = (furMotion.dragX ?? 0) * 0.65;
    c.fillStyle = '#D62839';
    c.beginPath();
    c.arc(6, -69, 11.5, Math.PI, 0);
    c.fill();
    c.fillStyle = '#B01E2B';
    c.fillRect(-5, -73, 22, 4);
    c.beginPath();
    c.moveTo(-5, -72);
    c.lineTo(-14 + tailLag, -76 + (furMotion.dragY ?? 0) * 0.35);
    c.lineTo(-12 + tailLag * 0.85, -69 + (furMotion.dragY ?? 0) * 0.35);
    c.closePath();
    c.fill();
  } else if (spec.hat === 'crown') {
    c.fillStyle = '#FFD166';
    c.strokeStyle = '#B87212';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-2, -74);
    c.lineTo(-4, -85);
    c.lineTo(2, -80);
    c.lineTo(6, -88);
    c.lineTo(10, -80);
    c.lineTo(16, -85);
    c.lineTo(14, -74);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#38BDF8';
    c.beginPath();
    c.arc(6, -78, 1.8, 0, Math.PI * 2);
    c.fill();
  } else if (spec.hat === 'ninja') {
    const tailLag = (furMotion.dragX ?? 0) * 0.72;
    c.fillStyle = '#D62839';
    c.fillRect(-5, -74, 22, 4.2);
    c.beginPath();
    c.moveTo(-5, -73);
    c.lineTo(-16 + tailLag, -77 + (furMotion.dragY ?? 0) * 0.4);
    c.lineTo(-13 + tailLag * 0.85, -70 + (furMotion.dragY ?? 0) * 0.4);
    c.closePath();
    c.fill();
  } else if (spec.hat === 'scarf') {
    const scLag = (furMotion.dragX ?? 0) * 0.65;
    c.fillStyle = '#2DD4BF';
    c.beginPath();
    c.roundRect(-2, -55, 19, 5.2, 2.5);
    c.fill();
    c.beginPath();
    c.moveTo(1, -53);
    c.lineTo(6, -53);
    c.lineTo(6 + scLag, -40 + (furMotion.dragY ?? 0) * 0.3);
    c.lineTo(1 + scLag, -40 + (furMotion.dragY ?? 0) * 0.3);
    c.closePath();
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.fillRect(1.5 + scLag * 0.65, -45 + (furMotion.dragY ?? 0) * 0.2, 4.4, 2.2);
  }

  // Expressive Eyes (sclera + colored iris + sharp pupil + catchlight glint)
  const irisCss = rgbCss(lerpColor(spec.shade, spec.face, 0.3));
  for (const [ex, px] of [[8, 8.8], [14, 14.8]]) {
    c.fillStyle = spec.eyeGlow || '#FFFFFF';
    c.beginPath();
    c.arc(ex, -65, 2.75, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = irisCss;
    c.beginPath();
    c.arc(px, -65, 1.65, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#141820';
    c.beginPath();
    c.arc(px + 0.2, -65, 1.0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(ex - 0.7, -65.8, 0.68, 0, Math.PI * 2);
    c.fill();
  }

  // Eyebrows / pirate patch
  if (spec.hat === 'pirate') {
    c.strokeStyle = '#1A1C22';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(0, -69);
    c.lineTo(17, -62);
    c.stroke();
    c.fillStyle = '#1A1C22';
    c.beginPath();
    c.arc(14, -65, 3.2, 0, Math.PI * 2);
    c.fill();
  } else {
    c.strokeStyle = '#232832';
    c.lineWidth = 1.9;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(4.5, -70.4);
    c.lineTo(10.5, -67);
    c.moveTo(17.5, -70.4);
    c.lineTo(12, -67);
    c.stroke();
    c.lineCap = 'butt';
  }

  // Mouth + pronounced fangs
  c.fillStyle = mouthStr;
  c.beginPath();
  c.ellipse(11, roar ? -57.2 : -56.8, 4.7, roar ? 4.6 : 2.1, 0, 0, Math.PI * 2);
  c.fill();

  if (roar) {
    c.fillStyle = rgbCss(lerpColor(spec.mouth, parseHex('#FF7A85'), 0.45), 0.75);
    c.beginPath();
    c.ellipse(11, -54.8, 2.8, 1.4, 0, 0, Math.PI * 2);
    c.fill();
  }

  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.moveTo(7.4, roar ? -60.2 : -58.2);
  c.lineTo(9.0, roar ? -55.4 : -56.2);
  c.lineTo(10.5, roar ? -60.2 : -58.2);
  c.lineTo(11.8, roar ? -56.2 : -56.6);
  c.lineTo(13.2, roar ? -60.2 : -58.2);
  c.lineTo(14.5, roar ? -55.4 : -56.2);
  c.lineTo(15.2, roar ? -60.2 : -58.2);
  c.closePath();
  c.fill();

  // Front arm
  if (pushing) {
    drawYetiPushArmLocal(
      c,
      5,
      -48,
      Math.max(-0.25, pushExt),
      spec.fur,
      spec.shade,
      spec.face,
      spec.light,
      furMotion,
      1.7
    );
  } else {
    drawYetiArmLocal(c, 5, -48, frontA, spec.fur, spec.shade, spec.light, spec.face, furMotion, 1.7);
  }
  c.restore();
}

export function drawElfBoot(
  c: CanvasRenderingContext2D,
  hipX: number,
  stride: number,
  lift: number,
  bootColor: string,
  shade: boolean,
  hipDrop = 0,
  kneeForward = 0
) {
  const footX = hipX + stride;
  const footY = -lift;
  const kneeX = hipX + stride * 0.48 + kneeForward;
  const kneeY = -9 + hipDrop * 0.72 - lift * 0.45;

  // Leg / tights bending naturally at the knee
  c.strokeStyle = shade ? '#1B2430' : '#253342';
  c.lineWidth = 4.2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(hipX, -15 + hipDrop);
  c.lineTo(kneeX, kneeY);
  c.lineTo(footX, footY - 3.5);
  c.stroke();

  // Curved-toe elf boot
  c.fillStyle = bootColor;
  c.beginPath();
  c.moveTo(footX - 3.5, footY - 6);
  c.lineTo(footX + 3.2, footY - 6);
  c.quadraticCurveTo(footX + 7.2, footY - 3.5, footX + 8.6, footY - 5.8);
  c.quadraticCurveTo(footX + 7.6, footY - 0.5, footX + 3.2, footY);
  c.lineTo(footX - 4.0, footY);
  c.closePath();
  c.fill();

  // Fluffy ankle cuff
  c.fillStyle = '#F4F8FF';
  c.beginPath();
  c.roundRect(footX - 3.8, footY - 7.2, 7.6, 2.4, 1.2);
  c.fill();

  // Shiny little golden jingle bell on boot tip
  c.fillStyle = '#FFD166';
  c.beginPath();
  c.arc(footX + 8.7, footY - 5.8, 1.45, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#FFF9D6';
  c.beginPath();
  c.arc(footX + 8.4, footY - 6.2, 0.5, 0, Math.PI * 2);
  c.fill();
}

export function drawStyledElfVector(
  c: CanvasRenderingContext2D,
  styleIdx: number,
  opts: {
    walk?: number;
    stridePhase?: number;
    running?: boolean;
    throwing?: boolean;
    throwProg?: number; // 0..1 cycle: scoop -> pack -> windup -> throw
    rolling?: boolean;
    rollPhase?: number;
    buildStage?: number; // 0..1 snowman build progress
    pushing?: boolean;
    pushPhase?: number;
    crouch?: number; // 0..1 hip squat & knee flexion
    lean?: number; // 0..1 forward torso lean
    lookY?: number; // 0..1 downward gaze
    holdBall?: number; // 0..1 snowball size in hands
    snowHands?: number; // 0..1 snow clinging to mittens
    blink?: number; // 0 open .. 1 closed
    breathAlpha?: number; // 0..1 cold breath vapor
    nightF?: number;
    t?: number;
  } = {}
) {
  const spec = ELF_SPECS[Math.max(0, Math.min(ELF_SPECS.length - 1, styleIdx))];
  const {
    walk = 0,
    stridePhase = 0,
    running = Math.abs(walk) > 0.05,
    throwing = false,
    throwProg = 0,
    rolling = false,
    rollPhase = 0,
    buildStage = 0,
    pushing = false,
    pushPhase = 0,
    crouch = 0,
    lean = 0,
    lookY = 0,
    holdBall = 0,
    snowHands = 0,
    blink = 0,
    breathAlpha = 0,
    nightF = 0,
    t = 0,
  } = opts;

  const bobY = running ? Math.abs(Math.sin(stridePhase)) * 2.4 : pushing ? Math.abs(Math.sin(stridePhase)) * 1.4 : 0;
  const pomBounce = (running ? Math.sin(stridePhase * 2 - 0.8) * 2.4 : Math.sin(t * 2.5) * 0.6) + lean * 1.8;
  const scarfFlutter = running ? 1 : pushing ? 0.5 : 0.25;
  const hipDrop = crouch * 9.5;
  const kneeForward = crouch * 6.8;
  const torsoPivotY = -13 + hipDrop;
  const bodyPitch = pushing ? 0.16 + Math.sin(pushPhase) * 0.03 : lean * 0.48;

  c.save();
  c.translate(0, -bobY);

  // Far leg + front leg anchored to ground while hips squat down and knees flex forward
  const strideBack = running
    ? Math.sin(stridePhase + Math.PI) * 7.2
    : pushing
      ? Math.sin(stridePhase + Math.PI) * 4.8 - 3.0
      : crouch > 0.05
        ? -3.2 - crouch * 2.0
        : -3;
  const liftBack = running
    ? Math.max(0, Math.cos(stridePhase + Math.PI)) * 4.5
    : pushing
      ? Math.max(0, Math.cos(stridePhase + Math.PI)) * 2.2
      : 0;
  drawElfBoot(c, -2.5, strideBack, liftBack, spec.boots, true, hipDrop, kneeForward);

  const strideFront = running
    ? Math.sin(stridePhase) * 7.2
    : pushing
      ? Math.sin(stridePhase) * 4.8 + 1.5
      : crouch > 0.05
        ? 3.0 + crouch * 1.5
        : 3.2;
  const liftFront = running
    ? Math.max(0, Math.cos(stridePhase)) * 4.5
    : pushing
      ? Math.max(0, Math.cos(stridePhase)) * 2.2
      : 0;
  drawElfBoot(c, 2.5, strideFront, liftFront, spec.boots, false, hipDrop, kneeForward);

  // Rotate & drop upper torso/head/arms around the hip pivot so leaning/crouching looks natural
  c.save();
  c.translate(0, torsoPivotY);
  c.rotate(bodyPitch);
  c.translate(0, 13);

  // Twinkling starry cape on style 7 ("Nuit étoilée")
  if (spec.accent === 'stars') {
    const wave = Math.sin(t * 5.2 + stridePhase) * (running ? 4.2 : 1.4);
    c.fillStyle = '#0F1F4D';
    c.beginPath();
    c.moveTo(-4, -34);
    c.quadraticCurveTo(-18 - Math.abs(wave) * 0.5, -22, -19 + wave * 0.6, -8);
    c.quadraticCurveTo(-10, -10, -3, -12);
    c.closePath();
    c.fill();
    c.strokeStyle = '#FFD166';
    c.lineWidth = 0.8;
    c.stroke();
    c.fillStyle = '#FFE484';
    for (const [cx, cy, ph] of [[-12, -23, 0], [-15, -14, 1.5], [-8, -17, 3.1]]) {
      const tw = 0.65 + 0.35 * Math.sin(t * 7 + ph);
      c.beginPath();
      c.arc(cx + wave * 0.25, cy, 1.15 * tw, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Fluttering trailing scarf behind neck
  const scW = Math.sin(t * (running ? 11 : 3.2) + stridePhase) * (running ? 4.5 : 1.2);
  c.save();
  c.fillStyle = spec.scarf;
  c.beginPath();
  c.moveTo(-3, -34.5);
  c.quadraticCurveTo(-12 - scarfFlutter * 6, -34 + scW * 0.4, -18 - scarfFlutter * 7, -28 + scW);
  c.lineTo(-16 - scarfFlutter * 6, -24 + scW);
  c.quadraticCurveTo(-10 - scarfFlutter * 4, -29 + scW * 0.35, -3, -31);
  c.closePath();
  c.fill();
  c.fillStyle = spec.scarfStripe;
  c.beginPath();
  c.arc(-14 - scarfFlutter * 5, -27.5 + scW * 0.78, 1.35, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Compute natural back & front arm poses for each action
  let backArmAng = -0.15;
  let backArmLenX = 5;
  let backArmLenY = 8.5;
  if (running) {
    backArmAng = Math.sin(stridePhase) * 0.55;
  } else if (pushing) {
    backArmAng = -1.05 + Math.sin(pushPhase) * 0.14;
  } else if (rolling) {
    const reachLift = buildStage < 0.42 ? 0.15 : buildStage < 0.76 ? -0.25 : -0.78;
    backArmAng = -0.72 + reachLift + Math.sin(rollPhase) * 0.28;
    backArmLenX = 7.5;
    backArmLenY = 5.5;
  } else if (throwing) {
    if (throwProg < 0.36) {
      // Reaching down into the snow with both hands
      const dig = Math.sin((throwProg / 0.36) * Math.PI);
      backArmAng = -0.15 + dig * 0.25;
      backArmLenX = 6.8;
      backArmLenY = 8.2;
    } else if (throwProg < 0.68) {
      // Cupping both hands together in front to compact the snowball
      const pat = Math.sin((throwProg - 0.36) * 28) * 0.12;
      backArmAng = -0.88 + pat;
      backArmLenX = 8.2;
      backArmLenY = 4.2;
    } else {
      // Balancing while front arm winds up and throws
      backArmAng = -0.22;
    }
  }

  // Back arm
  c.save();
  c.translate(5, -30);
  c.rotate(backArmAng);
  c.strokeStyle = spec.tunicDark;
  c.lineWidth = 4.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(backArmLenX, backArmLenY);
  c.stroke();
  c.fillStyle = spec.trim;
  c.beginPath();
  c.arc(backArmLenX * 0.8, backArmLenY * 0.8, 2.1, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = spec.belt;
  c.beginPath();
  c.arc(backArmLenX * 1.06, backArmLenY * 1.06, 2.4, 0, Math.PI * 2);
  c.fill();
  if (snowHands > 0.05) {
    c.fillStyle = `rgba(244, 248, 255, ${(0.75 * snowHands).toFixed(2)})`;
    c.beginPath();
    c.arc(backArmLenX * 1.12, backArmLenY * 1.08, 1.4, 0, Math.PI * 2);
    c.fill();
  }
  // Handheld miniature golden lantern at night when walking
  if (nightF > 0.45 && !throwing && !rolling && !pushing) {
    c.translate(6.2, 10.5);
    c.rotate(-backArmAng - bodyPitch);
    c.fillStyle = 'rgba(255, 206, 95, 0.32)';
    c.beginPath();
    c.arc(0, 3.2, 8.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFE484';
    c.strokeStyle = '#9C6214';
    c.lineWidth = 0.8;
    c.beginPath();
    c.roundRect(-2.4, 0.5, 4.8, 5.2, 1.2);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFF9D6';
    c.beginPath();
    c.arc(0, 3.1, 1.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // Tunic with soft vertical shading gradient
  const tunicGrad = c.createLinearGradient(-10, -35, 10, -11);
  tunicGrad.addColorStop(0, spec.tunic);
  tunicGrad.addColorStop(1, spec.tunicDark);
  c.fillStyle = tunicGrad;
  c.beginPath();
  c.roundRect(-10, -34, 20, 23, 5.5);
  c.fill();

  // Candy stripes on style 4 tunic
  if (spec.accent === 'candy') {
    c.save();
    c.beginPath();
    c.roundRect(-10, -34, 20, 23, 5.5);
    c.clip();
    c.fillStyle = 'rgba(255, 255, 255, 0.9)';
    c.fillRect(-10, -29, 20, 3.1);
    c.fillRect(-10, -22.5, 20, 3.1);
    c.restore();
  }

  // Stars on midnight tunic (style 7)
  if (spec.accent === 'stars') {
    c.fillStyle = '#FFD166';
    for (const [sx, sy] of [[-5, -28], [4, -24], [-3, -15], [6, -30]]) {
      c.beginPath();
      c.arc(sx, sy, 1.1, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Fluffy scalloped cotton fur hem along bottom of tunic
  c.fillStyle = spec.trim;
  for (let fx = -8; fx <= 8; fx += 4) {
    c.beginPath();
    c.arc(fx, -11.5, 2.7, 0, Math.PI * 2);
    c.fill();
  }

  // Tinker tool apron (style 9) or pastry apron (style 8) or fur collar
  if (spec.accent === 'goggles') {
    c.fillStyle = '#92400E';
    c.beginPath();
    c.roundRect(-8, -28, 16, 15, 3);
    c.fill();
    // Pocket + miniature wrench & hammer tucked inside
    c.fillStyle = '#78350F';
    c.fillRect(-6.5, -22, 13, 6.5);
    // Hammer handle + head
    c.strokeStyle = '#D97706';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-3.5, -20.5);
    c.lineTo(-4.8, -26);
    c.stroke();
    c.fillStyle = '#CBD5E1';
    c.fillRect(-7.0, -27.2, 4.6, 2.2);
    // Wrench
    c.strokeStyle = '#E2E8F0';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(3.2, -20.5);
    c.lineTo(4.5, -26.2);
    c.stroke();
    c.beginPath();
    c.arc(4.6, -26.8, 1.6, 0.4, Math.PI * 1.7);
    c.stroke();
  } else if (spec.accent === 'pastry') {
    // Pastry baker apron + candy cane tucked
    c.fillStyle = '#FFFDF9';
    c.beginPath();
    c.roundRect(-7.5, -27, 15, 14, 3);
    c.fill();
    // Mini candy cane
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 2.1;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(4.2, -21);
    c.lineTo(4.2, -27.5);
    c.arc(6.0, -27.5, 1.8, Math.PI, 0, false);
    c.stroke();
    c.strokeStyle = '#E11D48';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(4.2, -23);
    c.lineTo(4.2, -24.5);
    c.moveTo(4.2, -26);
    c.lineTo(4.5, -27.5);
    c.stroke();
  } else if (spec.accent === 'candy') {
    // Held/slung striped candy cane on Candy Cane Elf (style 4)
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-4.8, -15);
    c.lineTo(-4.8, -28.5);
    c.arc(-2.7, -28.5, 2.1, Math.PI, 0, false);
    c.stroke();
    c.strokeStyle = '#D62839';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-4.8, -18);
    c.lineTo(-4.8, -20);
    c.moveTo(-4.8, -23.5);
    c.lineTo(-4.8, -25.5);
    c.moveTo(-3.4, -30.5);
    c.lineTo(-1.8, -30.2);
    c.stroke();
  }

  // Belt & golden buckle + golden chest buttons
  c.fillStyle = spec.belt;
  c.fillRect(-10, -20, 20, 3.8);
  c.fillStyle = spec.buckle;
  c.beginPath();
  c.roundRect(-2.6, -20.6, 5.2, 5.0, 1);
  c.fill();
  c.fillStyle = '#FFD166';
  for (const by of [-29.5, -24.5]) {
    c.beginPath();
    c.arc(0, by, 1.35, 0, Math.PI * 2);
    c.fill();
  }

  // Fluffy collar + scarf neck wrap
  c.fillStyle = spec.scarf;
  c.beginPath();
  c.roundRect(-8.2, -35.8, 16.4, 3.8, 1.8);
  c.fill();
  c.fillStyle = spec.trim;
  for (let fx = -7; fx <= 7; fx += 3.5) {
    c.beginPath();
    c.arc(fx, -33.2, 2.1, 0, Math.PI * 2);
    c.fill();
  }

  // Head & pointed ears
  c.fillStyle = spec.skin;
  c.beginPath();
  c.moveTo(-8, -43);
  c.lineTo(-12.5, -45.5);
  c.lineTo(-7.5, -39.5);
  c.closePath();
  c.moveTo(8, -43);
  c.lineTo(12.5, -45.5);
  c.lineTo(7.5, -39.5);
  c.closePath();
  c.fill();

  c.beginPath();
  c.arc(0, -42.2, 8.2, 0, Math.PI * 2);
  c.fill();

  // Light hair wisps peeking under the hat brim
  c.fillStyle = spec.hair;
  c.beginPath();
  c.moveTo(-7.5, -46.5);
  c.quadraticCurveTo(-5.8, -43.2, -3.8, -46.2);
  c.quadraticCurveTo(-1.8, -44.2, 0, -46.5);
  c.quadraticCurveTo(2.4, -44.0, 4.5, -46.2);
  c.quadraticCurveTo(6.5, -43.5, 7.6, -46.5);
  c.closePath();
  c.fill();

  // Rosy cheeks + rosy winter nose
  c.fillStyle = 'rgba(244, 114, 134, 0.45)';
  c.beginPath();
  c.arc(-4.6, -40.2, 1.65, 0, Math.PI * 2);
  c.arc(4.6, -40.2, 1.65, 0, Math.PI * 2);
  c.fill();

  // Expressive eyes with white highlight glint + periodic blink
  for (const ex of [-2.4, 2.8]) {
    if (blink > 0.5) {
      c.strokeStyle = '#252A31';
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(ex, -42.8, 1.4, 0.1 * Math.PI, 0.9 * Math.PI);
      c.stroke();
    } else {
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(ex, -43.1, 1.55, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1E242E';
      c.beginPath();
      c.arc(ex + 0.2 + lookY * 0.2, -43.1 + lookY * 0.55, 1.05, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(ex + 0.55, -43.5 + lookY * 0.35, 0.45, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Mischievous eyebrows
  c.strokeStyle = spec.hair;
  c.lineWidth = 1.05;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-4.0, -45.2);
  c.quadraticCurveTo(-2.4, -46.0, -1.1, -45.1);
  c.moveTo(1.3, -45.1);
  c.quadraticCurveTo(2.8, -46.1, 4.3, -45.0);
  c.stroke();

  // Cute rosy nose
  c.fillStyle = '#F0717E';
  c.beginPath();
  c.arc(0.4, -41.1, 1.15, 0, Math.PI * 2);
  c.fill();

  // Smile
  c.strokeStyle = '#7A3E2C';
  c.lineWidth = 0.95;
  c.beginPath();
  c.arc(0.2, -39.4, 2.3, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();

  // Cold winter breath vapor puff in front of mouth
  if (breathAlpha > 0.02) {
    c.save();
    c.fillStyle = `rgba(225, 242, 255, ${(breathAlpha * 0.45).toFixed(3)})`;
    c.beginPath();
    c.arc(7.5 + (1 - breathAlpha) * 6, -39.2 - (1 - breathAlpha) * 3.5, 2.2 + (1 - breathAlpha) * 2.8, 0, Math.PI * 2);
    c.arc(10.5 + (1 - breathAlpha) * 7.5, -40.8 - (1 - breathAlpha) * 4.5, 1.6 + (1 - breathAlpha) * 2.1, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Front animated arm (scooping snow, packing ball, wind-up/snap throw, snowman-sculpting, or walking swing)
  let frontArmX = 0;
  let frontArmY = 0;
  let frontArmAng = 0;
  let mx = 4.5;
  let my = 9.2;
  if (throwing) {
    frontArmX = 5;
    frontArmY = -29;
    if (throwProg < 0.36) {
      // Scoop down into the snow
      const dig = Math.sin((throwProg / 0.36) * Math.PI);
      frontArmAng = -0.1 + dig * 0.28;
      mx = 7.2;
      my = 8.4;
    } else if (throwProg < 0.68) {
      // Compact snowball between both mittens
      const pat = Math.sin((throwProg - 0.36) * 28) * 0.14;
      frontArmAng = -0.95 - pat;
      mx = 8.8;
      my = 3.2;
    } else if (throwProg < 0.85) {
      // Wind up behind head
      const p = (throwProg - 0.68) / 0.17;
      frontArmAng = -0.95 - p * 1.45;
      mx = 7.2;
      my = 4.5;
    } else {
      // Snap forward release
      const p = (throwProg - 0.85) / 0.15;
      frontArmAng = -2.4 + p * 2.15;
      mx = 8.5;
      my = 2.0;
    }
  } else if (pushing) {
    frontArmAng = -0.18 + Math.sin(pushPhase + 0.6) * 0.14;
    frontArmX = 5;
    frontArmY = -28;
    mx = 9.5;
    my = 1.5;
  } else if (rolling) {
    const reachLift = buildStage < 0.42 ? 0.2 : buildStage < 0.76 ? -0.32 : -0.92;
    frontArmAng = -0.58 + reachLift + Math.sin(rollPhase + 1.2) * 0.26;
    frontArmX = 5.5;
    frontArmY = -28;
    mx = 9.2;
    my = 2.2;
  } else if (running) {
    frontArmAng = -Math.sin(stridePhase) * 0.65;
    frontArmX = -4;
    frontArmY = -30;
  } else {
    frontArmAng = 0.25;
    frontArmX = -4;
    frontArmY = -30;
  }

  c.save();
  c.translate(frontArmX, frontArmY);
  c.rotate(frontArmAng);
  c.strokeStyle = spec.tunic;
  c.lineWidth = 4.3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(mx, my);
  c.stroke();
  c.fillStyle = spec.trim;
  c.beginPath();
  c.arc(mx * 0.78, my * 0.78, 2.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = spec.belt;
  c.beginPath();
  c.arc(mx, my, 2.5, 0, Math.PI * 2);
  c.fill();
  if (snowHands > 0.05) {
    c.fillStyle = `rgba(244, 248, 255, ${(0.82 * snowHands).toFixed(2)})`;
    c.beginPath();
    c.arc(mx * 1.06, my * 1.05, 1.5, 0, Math.PI * 2);
    c.fill();
  }
  // Visible packed snowball held in mitten during shaping & windup
  if (holdBall > 0.05) {
    const ballR = 2.4 + holdBall * 2.1;
    c.fillStyle = '#E6F0FA';
    c.beginPath();
    c.arc(mx + 2.2, my + 0.4, ballR, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(mx + 1.6, my - 0.3, ballR * 0.55, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // Pointed hat with soft shading gradient & bouncing pom-pom
  const hatGrad = c.createLinearGradient(-8, -62, 8, -47);
  hatGrad.addColorStop(0, spec.hat);
  hatGrad.addColorStop(1, spec.hatDark);
  c.fillStyle = hatGrad;
  c.beginPath();
  c.moveTo(-8.5, -47);
  c.lineTo(8.5, -47);
  c.quadraticCurveTo(4.5, -55, 1.5 - pomBounce * 0.5, -61 + pomBounce * 0.6);
  c.quadraticCurveTo(-4.8, -58, -8.5, -47);
  c.closePath();
  c.fill();

  // Fluffy scalloped cotton fur brim
  c.fillStyle = spec.trim;
  for (let fx = -7.2; fx <= 7.2; fx += 3.6) {
    c.beginPath();
    c.arc(fx, -47.2, 2.35, 0, Math.PI * 2);
    c.fill();
  }

  // Warm golden night glow on hat bell/pom-pom
  const pomX = 1.5 - pomBounce * 0.5;
  const pomY = -61.5 + pomBounce * 0.6;
  if (nightF > 0.45) {
    c.fillStyle = 'rgba(255, 224, 130, 0.36)';
    c.beginPath();
    c.arc(pomX, pomY, 5.8, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = nightF > 0.45 ? '#FFE590' : spec.trim;
  c.beginPath();
  c.arc(pomX, pomY, 2.6, 0, Math.PI * 2);
  c.fill();

  if (spec.accent === 'holly') {
    c.fillStyle = '#22C55E';
    c.beginPath();
    c.ellipse(-4.5, -49.5, 3, 1.4, -0.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#EF4444';
    c.beginPath();
    c.arc(-3.5, -48.5, 1.3, 0, Math.PI * 2);
    c.fill();
  } else if (spec.accent === 'feather') {
    c.strokeStyle = '#FFD166';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-5.5, -49);
    c.quadraticCurveTo(-11, -55, -8, -59);
    c.stroke();
  } else if (spec.accent === 'goggles') {
    c.strokeStyle = '#FBBF24';
    c.lineWidth = 1.3;
    c.fillStyle = 'rgba(125, 211, 252, 0.78)';
    for (const gx of [-3.2, 3.2]) {
      c.beginPath();
      c.arc(gx, -47.2, 2.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  }

  c.restore(); // close upper torso/head lean transform
  c.restore();
  c.lineCap = 'butt';
}

function drawFivePointStar(c: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function drawMiniatureSnowflake(c: CanvasRenderingContext2D, cx: number, cy: number, rad: number) {
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    const dx = Math.cos(a) * rad;
    const dy = Math.sin(a) * rad;
    c.beginPath();
    c.moveTo(cx - dx, cy - dy);
    c.lineTo(cx + dx, cy + dy);
    c.stroke();
  }
}

export function drawBellOrBaubleBody(
  c: CanvasRenderingContext2D,
  st: number,
  bellAngle: number,
  clapperAngle: number,
  bellSnow: BellSnowDot[]
) {
  const isCoolMetal = st === 2 || st === 5 || st === 10 || st === 12 || st === 13;
  const gleamShift = Math.max(-5, Math.min(5, bellAngle * 7.5));

  // Top suspension ring
  c.strokeStyle = isCoolMetal ? '#8FA9C0' : '#9C6214';
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 1.5, 3.6, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = isCoolMetal ? '#F0F7FF' : '#FFE58A';
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(0, 1.5, 3.6, 0, Math.PI * 2);
  c.stroke();

  // Models 10..14: 5 Distinct Christmas Baubles ("boules de Noël")
  if (st >= 10 && st <= 14) {
    const cy = 18.5;
    const rGlobe = 15.2;

    // Decorative Ornament Cap
    c.fillStyle = st === 12 || st === 13 ? '#C8D8E8' : '#E6A024';
    c.strokeStyle = st === 12 || st === 13 ? '#5A738C' : '#7A4C0E';
    c.lineWidth = 1.0;
    c.beginPath();
    c.roundRect(-5.2, 2.6, 10.4, 3.5, 1.2);
    c.fill();
    c.stroke();

    if (st === 10) {
      // 10: Transparent snow globe bauble with pine & swirling snow inside
      const glassGrad = c.createRadialGradient(-4.5 + gleamShift * 0.4, cy - 5.5, 1.5, 0, cy, rGlobe);
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
      glassGrad.addColorStop(0.55, 'rgba(180, 224, 255, 0.14)');
      glassGrad.addColorStop(1, 'rgba(95, 165, 225, 0.36)');
      c.fillStyle = glassGrad;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.beginPath();
      c.arc(0, cy, rGlobe - 0.8, 0, Math.PI * 2);
      c.clip();

      c.fillStyle = 'rgba(235, 246, 255, 0.72)';
      c.beginPath();
      c.ellipse(0, cy + 12.2, 13.5, 5.5, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(24, 96, 58, 0.85)';
      c.beginPath();
      c.moveTo(0, cy - 1.5);
      c.lineTo(-5.4, cy + 7.5);
      c.lineTo(5.4, cy + 7.5);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(0, cy - 5.2);
      c.lineTo(-4.0, cy + 2.5);
      c.lineTo(4.0, cy + 2.5);
      c.closePath();
      c.fill();

      c.fillStyle = '#FFD166';
      c.beginPath();
      c.arc(0, cy - 6.0, 1.35, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(255, 255, 255, 0.92)';
      for (const bs of bellSnow) {
        c.beginPath();
        c.arc(bs.x, cy + bs.y, bs.r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      c.strokeStyle = 'rgba(220, 244, 255, 0.86)';
      c.lineWidth = 1.45;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.stroke();
    } else if (st === 11) {
      // 11: Crimson velvet bauble with golden ribbon belt & 5-pointed star
      const g = c.createRadialGradient(-4.5 + gleamShift * 0.4, cy - 5.2, 1.5, 0, cy, rGlobe);
      g.addColorStop(0, '#FF758F');
      g.addColorStop(0.45, '#C81D32');
      g.addColorStop(1, '#590814');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.beginPath();
      c.arc(0, cy, rGlobe - 0.5, 0, Math.PI * 2);
      c.clip();
      c.strokeStyle = '#FFD166';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-rGlobe, cy - 0.8);
      c.quadraticCurveTo(0, cy + 3.2, rGlobe, cy - 0.8);
      c.stroke();
      c.fillStyle = '#FFE484';
      drawFivePointStar(c, 0, cy + 0.5, 6.2, 2.5);
      c.fill();
      c.restore();

      c.strokeStyle = '#FFD166';
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.stroke();
    } else if (st === 12) {
      // 12: Aurora borealis deep-teal bauble with luminous aurora wave & stars
      const g = c.createRadialGradient(-4 + gleamShift * 0.4, cy - 5, 1.5, 0, cy, rGlobe);
      g.addColorStop(0, '#2EC4B6');
      g.addColorStop(0.5, '#0F4C5C');
      g.addColorStop(1, '#071E2E');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.beginPath();
      c.arc(0, cy, rGlobe - 0.5, 0, Math.PI * 2);
      c.clip();
      c.strokeStyle = 'rgba(110, 231, 183, 0.78)';
      c.lineWidth = 3.8;
      c.beginPath();
      c.moveTo(-rGlobe, cy + 3);
      c.bezierCurveTo(-5, cy - 7, 5, cy + 8, rGlobe, cy - 4);
      c.stroke();
      c.strokeStyle = 'rgba(192, 132, 252, 0.58)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-rGlobe, cy - 3);
      c.bezierCurveTo(-4, cy + 5, 6, cy - 8, rGlobe, cy + 2);
      c.stroke();
      c.fillStyle = '#FFFFFF';
      for (const [sx, sy] of [[-6, cy - 7], [5, cy - 8], [-7, cy + 7], [6, cy + 6]]) {
        c.beginPath();
        c.arc(sx, sy, 0.9, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      c.strokeStyle = '#99F6E4';
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.stroke();
    } else if (st === 13) {
      // 13: Frosted ice-blue snowflake bauble
      const g = c.createRadialGradient(-4 + gleamShift * 0.4, cy - 5, 1.5, 0, cy, rGlobe);
      g.addColorStop(0, '#E0F7FF');
      g.addColorStop(0.55, '#56AEE6');
      g.addColorStop(1, '#1A4E7A');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.beginPath();
      c.arc(0, cy, rGlobe - 0.5, 0, Math.PI * 2);
      c.clip();
      c.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      c.lineWidth = 1.25;
      c.lineCap = 'round';
      drawMiniatureSnowflake(c, 0, cy, 5.2);
      c.lineWidth = 0.95;
      drawMiniatureSnowflake(c, -8, cy - 5, 2.8);
      drawMiniatureSnowflake(c, 8, cy + 5, 2.8);
      c.restore();

      c.strokeStyle = '#BAE6FD';
      c.lineWidth = 1.15;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.stroke();
    } else {
      // 14: Pearl candy-cane swirl bauble with festive red bow
      const g = c.createRadialGradient(-4 + gleamShift * 0.4, cy - 5, 1.5, 0, cy, rGlobe);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.6, '#F4ECE8');
      g.addColorStop(1, '#D2C0BA');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.beginPath();
      c.arc(0, cy, rGlobe - 0.5, 0, Math.PI * 2);
      c.clip();
      c.fillStyle = '#D62839';
      for (let xOff = -24; xOff <= 24; xOff += 9) {
        c.beginPath();
        c.moveTo(xOff, cy - rGlobe - 2);
        c.lineTo(xOff + 4.2, cy - rGlobe - 2);
        c.lineTo(xOff - 10, cy + rGlobe + 2);
        c.lineTo(xOff - 14.2, cy + rGlobe + 2);
        c.closePath();
        c.fill();
      }
      c.fillStyle = '#FFD166';
      for (let xOff = -19.5; xOff <= 24; xOff += 9) {
        c.beginPath();
        c.moveTo(xOff, cy - rGlobe - 2);
        c.lineTo(xOff + 1.4, cy - rGlobe - 2);
        c.lineTo(xOff - 12.8, cy + rGlobe + 2);
        c.lineTo(xOff - 14.2, cy + rGlobe + 2);
        c.closePath();
        c.fill();
      }
      c.restore();

      c.strokeStyle = '#E6A024';
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(0, cy, rGlobe, 0, Math.PI * 2);
      c.stroke();

      // Crimson bow at collar
      c.fillStyle = '#D62839';
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(0, 4.2);
        c.bezierCurveTo(side * 4.5, 0.5, side * 7.2, 3.0, side * 5.2, 5.8);
        c.closePath();
        c.fill();
      }
    }

    // Specular glass gleam on all baubles
    c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    c.lineWidth = 2.0;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(gleamShift * 0.2, cy, rGlobe - 3.0, Math.PI * 1.12, Math.PI * 1.44);
    c.stroke();
    c.fillStyle = 'rgba(255, 255, 255, 0.85)';
    c.beginPath();
    c.arc(-8.2 + gleamShift * 0.25, cy - 7.4, 1.4, 0, Math.PI * 2);
    c.fill();
    c.lineCap = 'butt';
    return;
  }

  // Style 1: Crimson & gold round sleigh jingle bell ("grelot")
  if (st === 1) {
    const cy = 16.5;
    const rJingle = 13.5;
    const jGrad = c.createRadialGradient(-4 + gleamShift * 0.35, cy - 4.5, 1.5, 0, cy, rJingle);
    jGrad.addColorStop(0, '#FF8A8A');
    jGrad.addColorStop(0.45, '#D62839');
    jGrad.addColorStop(1, '#6E0D17');
    c.fillStyle = jGrad;
    c.strokeStyle = '#FFD166';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, cy, rJingle, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.strokeStyle = '#FFD166';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(-rJingle + 1, cy - 1);
    c.quadraticCurveTo(0, cy + 2, rJingle - 1, cy - 1);
    c.stroke();
    c.strokeStyle = '#3B080D';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-7.5, cy + 4.2);
    c.lineTo(7.5, cy + 4.2);
    c.moveTo(0, cy + 0.5);
    c.lineTo(0, cy + 9.5);
    c.stroke();
    c.fillStyle = '#3B080D';
    c.beginPath();
    c.arc(-7.5, cy + 4.2, 2.2, 0, Math.PI * 2);
    c.arc(7.5, cy + 4.2, 2.2, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = 'rgba(255,255,255,0.62)';
    c.beginPath();
    c.ellipse(-5.2 + gleamShift * 0.25, cy - 6.2, 2.8, 1.5, -0.5, 0, Math.PI * 2);
    c.fill();
    return;
  }

  // Style 9: Twin brass miniature sleigh bells on an arched yoke bar
  if (st === 9) {
    c.strokeStyle = '#9C6214';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-11.5, 8.5);
    c.quadraticCurveTo(0, 2.0, 11.5, 8.5);
    c.stroke();
    c.strokeStyle = '#FFE082';
    c.lineWidth = 1.5;
    c.stroke();

    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 10.5, 9.2);
      c.rotate(bellAngle * 0.4 + clapperAngle * 0.25 + side * 0.12);
      c.fillStyle = '#4B2A06';
      c.beginPath();
      c.ellipse(0, 14.2, 7.6, 1.8, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFD166';
      c.beginPath();
      c.arc(Math.sin(clapperAngle) * 2.5, 14.8, 2.1, 0, Math.PI * 2);
      c.fill();

      const bGrad = c.createLinearGradient(-8, 0, 8, 14);
      bGrad.addColorStop(0, '#9B5D0E');
      bGrad.addColorStop(0.42, '#FFF2AE');
      bGrad.addColorStop(1, '#9B5D0E');
      c.fillStyle = bGrad;
      c.strokeStyle = '#6E4108';
      c.lineWidth = 1.0;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(4.2, 0, 5.2, 4.5, 8.2, 13.5);
      c.quadraticCurveTo(0, 15.2, -8.2, 13.5);
      c.bezierCurveTo(-5.2, 4.5, -4.2, 0, 0, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
    c.fillStyle = '#D62839';
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, 3.6);
      c.bezierCurveTo(side * 4.5, -0.2, side * 6.8, 2.4, side * 5.0, 5.2);
      c.closePath();
      c.fill();
    }
    return;
  }

  // Standard hanging bell silhouette with 8 finish styles (0, 2, 3, 4, 5, 6, 7, 8)
  const paletteMap: Record<
    number,
    { stops: [string, string, string, string]; stroke: string; rim: string; cavity: string; etchDark: string; etchLight: string }
  > = {
    0: { stops: ['#9B5D0E', '#F7BE40', '#FFF2AE', '#7F4A08'], stroke: '#6E4108', rim: '#FFEFA8', cavity: '#4B2A06', etchDark: '#884E0B', etchLight: '#FFF7CA' },
    2: { stops: ['#708090', '#C9D6E3', '#FFFFFF', '#5A6978'], stroke: '#4A5764', rim: '#F2F8FF', cavity: '#2E3A47', etchDark: '#4D6073', etchLight: '#FFFFFF' },
    3: { stops: ['#6B0F1A', '#D62839', '#FF8FA3', '#4A0810'], stroke: '#FFD166', rim: '#FFE599', cavity: '#360409', etchDark: '#FFD166', etchLight: '#FFF4C2' },
    4: { stops: ['#0E4D2E', '#218A53', '#8AE0B0', '#09331E'], stroke: '#FFD166', rim: '#FFE599', cavity: '#072617', etchDark: '#FFD166', etchLight: '#FFF4C2' },
    5: { stops: ['#1D6FA5', '#68C3F5', '#E8F7FF', '#154E78'], stroke: '#BFE8FF', rim: '#FFFFFF', cavity: '#0E3352', etchDark: '#FFFFFF', etchLight: '#D8F2FF' },
    6: { stops: ['#6D3418', '#C86D3B', '#F5BC90', '#4E220D'], stroke: '#421C09', rim: '#FFD3AC', cavity: '#2D1306', etchDark: '#572710', etchLight: '#FFE0C2' },
    7: { stops: ['#C62828', '#F2F4F8', '#FFFFFF', '#B71C1C'], stroke: '#FFD166', rim: '#FFD166', cavity: '#521111', etchDark: '#D62839', etchLight: '#FFFFFF' },
    8: { stops: ['#0F172A', '#263868', '#5C77B8', '#090D18'], stroke: '#FFD166', rim: '#FFE599', cavity: '#050812', etchDark: '#FFD166', etchLight: '#FFF8D6' },
  };
  const pal = paletteMap[st] ?? paletteMap[0];

  // Realistic inertial clapper inside the bell
  c.save();
  c.translate(0, 15.5);
  c.rotate(clapperAngle);
  c.strokeStyle = isCoolMetal ? '#647C94' : '#7A4C0E';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(0, 12.2);
  c.stroke();
  c.fillStyle = st === 5 ? '#BFE8FF' : st === 2 ? '#E8F2FC' : '#E9A72A';
  c.beginPath();
  c.arc(0, 12.6, 3.4, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Dark cavity
  c.fillStyle = pal.cavity;
  c.beginPath();
  c.ellipse(0, 24.8, 15.2, 3.3, 0, 0, Math.PI * 2);
  c.fill();

  const bodyGrad = c.createLinearGradient(-16 + gleamShift * 0.4, 4, 16 + gleamShift * 0.4, 26);
  bodyGrad.addColorStop(0, pal.stops[0]);
  bodyGrad.addColorStop(0.28, pal.stops[1]);
  bodyGrad.addColorStop(0.46, pal.stops[2]);
  bodyGrad.addColorStop(0.75, pal.stops[1]);
  bodyGrad.addColorStop(1, pal.stops[3]);

  const bellPath = () => {
    c.beginPath();
    c.moveTo(0, 3.2);
    c.bezierCurveTo(6.5, 3.2, 9.8, 6.2, 10.4, 11.8);
    c.bezierCurveTo(11.1, 17.5, 13.8, 21.5, 16.8, 24.4);
    c.quadraticCurveTo(17.4, 25.8, 15.5, 26.2);
    c.quadraticCurveTo(0, 27.8, -15.5, 26.2);
    c.quadraticCurveTo(-17.4, 25.8, -16.8, 24.4);
    c.bezierCurveTo(-13.8, 21.5, -11.1, 17.5, -10.4, 11.8);
    c.bezierCurveTo(-9.8, 6.2, -6.5, 3.2, 0, 3.2);
    c.closePath();
  };

  bellPath();
  c.fillStyle = bodyGrad;
  c.fill();
  c.strokeStyle = pal.stroke;
  c.lineWidth = 1.25;
  c.stroke();

  c.save();
  bellPath();
  c.clip();

  if (st === 7) {
    c.fillStyle = '#D62839';
    for (let xOff = -26; xOff <= 26; xOff += 9) {
      c.beginPath();
      c.moveTo(xOff, 2);
      c.lineTo(xOff + 4.4, 2);
      c.lineTo(xOff - 8.6, 28);
      c.lineTo(xOff - 13, 28);
      c.closePath();
      c.fill();
    }
  } else if (st === 8) {
    c.fillStyle = '#FFD166';
    for (const [sx, sy, sr] of [
      [-6, 11, 1.0],
      [5, 9, 0.9],
      [-2, 16.5, 1.6],
      [7, 19, 1.1],
      [-9, 21, 0.9],
      [1, 22, 0.85],
    ]) {
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    c.strokeStyle = pal.etchDark;
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-11, 9.6);
    c.quadraticCurveTo(0, 11.4, 11, 9.6);
    c.stroke();

    c.strokeStyle = pal.etchLight;
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-11, 10.3);
    c.quadraticCurveTo(0, 12.1, 11, 10.3);
    c.stroke();

    c.strokeStyle = pal.etchDark;
    c.lineWidth = 1.25;
    c.lineCap = 'round';
    const scy = 16.4;
    c.beginPath();
    c.moveTo(0, scy - 4.2);
    c.lineTo(0, scy + 4.2);
    c.moveTo(-4.2, scy);
    c.lineTo(4.2, scy);
    c.moveTo(-2.6, scy - 2.6);
    c.lineTo(2.6, scy + 2.6);
    c.moveTo(2.6, scy - 2.6);
    c.lineTo(-2.6, scy + 2.6);
    c.stroke();
  }

  c.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  c.lineWidth = 2.0;
  c.beginPath();
  c.moveTo(-4.8 + gleamShift * 0.25, 5.4);
  c.bezierCurveTo(-6.4 + gleamShift * 0.25, 9.2, -7.2 + gleamShift * 0.2, 16.5, -10.6 + gleamShift * 0.15, 22.8);
  c.stroke();

  c.strokeStyle = pal.rim;
  c.lineWidth = 1.15;
  c.beginPath();
  c.moveTo(-14.6, 25.4);
  c.quadraticCurveTo(0, 26.9, 14.6, 25.4);
  c.stroke();
  c.restore();

  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 3.8, 3.6);
    c.rotate(side * 0.48);
    c.fillStyle = st === 2 || st === 5 ? '#38BDF8' : '#217A42';
    c.strokeStyle = st === 2 || st === 5 ? '#1D4E89' : '#134D29';
    c.lineWidth = 0.75;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(side * 4.5, -3.5, side * 8.2, -0.4);
    c.quadraticCurveTo(side * 4.2, 3.2, 0, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }

  c.fillStyle = st === 3 ? '#FFD166' : st === 2 || st === 5 ? '#E0F2FE' : '#D62839';
  c.strokeStyle = st === 3 ? '#9C6214' : st === 2 || st === 5 ? '#0284C7' : '#7E101C';
  c.lineWidth = 0.75;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(0, 3.2);
    c.bezierCurveTo(side * 4.2, -0.5, side * 6.8, 2.2, side * 5.2, 5.1);
    c.quadraticCurveTo(side * 2.2, 5.4, 0, 3.8);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

export function drawSnowmanVariant(
  c: CanvasRenderingContext2D,
  style: number,
  lightMul: RGB = { r: 255, g: 255, b: 255 },
  d = 1
) {
  const C_BALL = parseHex('#F4F8FF');
  const C_OUTLINE = parseHex('#B9CBE6');
  const C_ARM = parseHex('#6B4A2B');
  const C_DARK = parseHex('#2A2F3A');
  const C_CARROT = parseHex('#F28C28');
  const C_RED = parseHex('#D64550');
  const C_HAT = parseHex('#1E1E26');

  const br = (style === 2 ? 16 : 17.5) * d;
  const mr = (style === 2 ? 11.8 : 12.6) * d;
  const hr = (style === 4 ? 9.4 : 9.0) * d;
  const by = -15 * d;
  const my = by - 24.5 * d;
  const hy = my - 17.5 * d;

  // Arms
  c.strokeStyle = rgbCss(multiplyRgb(C_ARM, lightMul));
  c.lineCap = 'round';
  c.lineWidth = 1.8 * d;
  const lHandX = -mr - 11 * d;
  const rHandX = mr + 11 * d;
  const handY = my - 8 * d;
  c.beginPath();
  c.moveTo(-mr + d, my);
  c.lineTo(lHandX, handY);
  c.moveTo(mr - d, my);
  c.lineTo(rHandX, handY);
  c.stroke();

  if (style === 1) {
    c.fillStyle = rgbCss(multiplyRgb(C_RED, lightMul));
    c.beginPath();
    c.arc(lHandX, handY, 2.8 * d, 0, Math.PI * 2);
    c.arc(rHandX, handY, 2.8 * d, 0, Math.PI * 2);
    c.fill();
  } else if (style === 4) {
    c.strokeStyle = '#9BD8FF';
    c.lineWidth = 1.4 * d;
    c.beginPath();
    c.moveTo(rHandX, handY + 5 * d);
    c.lineTo(rHandX, handY - 10 * d);
    c.stroke();
    c.fillStyle = '#FFE484';
    c.beginPath();
    c.arc(rHandX, handY - 11.5 * d, 2.4 * d, 0, Math.PI * 2);
    c.fill();
  } else if (style === 6) {
    c.strokeStyle = '#5C3D2E';
    c.lineWidth = 1.3 * d;
    c.beginPath();
    c.moveTo(rHandX, handY + 4 * d);
    c.lineTo(rHandX + 1.5 * d, handY - 10 * d);
    c.stroke();
    c.fillStyle = '#FFD166';
    c.beginPath();
    const wx = rHandX + 1.8 * d;
    const wy = handY - 11.5 * d;
    for (let si = 0; si < 8; si++) {
      const ang = (si * Math.PI) / 4 - Math.PI / 2;
      const rad = si % 2 === 0 ? 3.0 * d : 1.2 * d;
      if (si === 0) c.moveTo(wx + Math.cos(ang) * rad, wy + Math.sin(ang) * rad);
      else c.lineTo(wx + Math.cos(ang) * rad, wy + Math.sin(ang) * rad);
    }
    c.closePath();
    c.fill();
  }

  const ballColor =
    style === 4 ? multiplyRgb(parseHex('#EAF4FF'), lightMul) : multiplyRgb(C_BALL, lightMul);
  const lineColor =
    style === 4 ? multiplyRgb(parseHex('#8CBCE8'), lightMul) : multiplyRgb(C_OUTLINE, lightMul);
  c.fillStyle = rgbCss(ballColor);
  c.strokeStyle = rgbCss(lineColor);
  c.lineWidth = d;

  c.beginPath();
  c.ellipse(0, by, br, br, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(0, my, mr, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(0, hy, hr, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  for (const dyBtn of [-4.2, 0.8, 5.8]) {
    const bty = my + dyBtn * d;
    if (style === 2) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#F2B134'), lightMul));
      c.beginPath();
      c.arc(0, bty, 1.45 * d, 0, Math.PI * 2);
      c.fill();
    } else if (style === 4) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#4FA8FF'), lightMul));
      c.beginPath();
      c.moveTo(0, bty - 1.7 * d);
      c.lineTo(1.5 * d, bty);
      c.lineTo(0, bty + 1.7 * d);
      c.lineTo(-1.5 * d, bty);
      c.closePath();
      c.fill();
    } else if (style === 5) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#F59E0B'), lightMul));
      c.strokeStyle = rgbCss(multiplyRgb(parseHex('#92400E'), lightMul));
      c.lineWidth = 0.6 * d;
      c.beginPath();
      c.arc(0, bty, 1.55 * d, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (style === 6) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#FFD166'), lightMul));
      c.beginPath();
      c.moveTo(0, bty - 1.9 * d);
      c.lineTo(0.6 * d, bty - 0.6 * d);
      c.lineTo(1.9 * d, bty);
      c.lineTo(0.6 * d, bty + 0.6 * d);
      c.lineTo(0, bty + 1.9 * d);
      c.lineTo(-0.6 * d, bty + 0.6 * d);
      c.lineTo(-1.9 * d, bty);
      c.lineTo(-0.6 * d, bty - 0.6 * d);
      c.closePath();
      c.fill();
    } else if (style === 7) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#DC2626'), lightMul));
      c.beginPath();
      c.arc(0, bty, 1.4 * d, 0, Math.PI * 2);
      c.fill();
    } else if (style === 8) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#B45309'), lightMul));
      c.beginPath();
      c.arc(0, bty, 1.45 * d, 0, Math.PI * 2);
      c.fill();
    } else if (style === 9) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#64748B'), lightMul));
      c.strokeStyle = rgbCss(multiplyRgb(parseHex('#334155'), lightMul));
      c.lineWidth = 0.6 * d;
      c.beginPath();
      c.arc(0, bty, 1.5 * d, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      c.fillStyle = rgbCss(multiplyRgb(style === 1 ? C_RED : C_DARK, lightMul));
      c.beginPath();
      c.arc(0, bty, 1.3 * d, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Face
  if (style === 3 || style === 1) {
    c.fillStyle = 'rgba(244, 114, 134, 0.45)';
    c.beginPath();
    c.arc(-4.6 * d, hy + 1.2 * d, 1.6 * d, 0, Math.PI * 2);
    c.arc(4.6 * d, hy + 1.2 * d, 1.6 * d, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = rgbCss(multiplyRgb(C_DARK, lightMul));
  c.beginPath();
  c.arc(-3.2 * d, hy - 2 * d, 1.2 * d, 0, Math.PI * 2);
  c.arc(3.2 * d, hy - 2 * d, 1.2 * d, 0, Math.PI * 2);
  c.fill();
  if (style === 2) {
    c.strokeStyle = '#FFD166';
    c.lineWidth = 0.85 * d;
    c.beginPath();
    c.arc(3.2 * d, hy - 2 * d, 2.3 * d, 0, Math.PI * 2);
    c.stroke();
  } else if (style === 5) {
    c.strokeStyle = rgbCss(multiplyRgb(parseHex('#111827'), lightMul));
    c.lineWidth = 0.9 * d;
    c.beginPath();
    c.moveTo(-7.8 * d, hy - 4.8 * d);
    c.lineTo(6.2 * d, hy + 0.8 * d);
    c.stroke();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#111827'), lightMul));
    c.beginPath();
    c.arc(-3.2 * d, hy - 2 * d, 2.1 * d, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = rgbCss(multiplyRgb(C_CARROT, lightMul));
  c.beginPath();
  c.moveTo(0, hy);
  c.lineTo((style === 3 ? 7.2 : 9) * d, hy + 1.5 * d);
  c.lineTo(0, hy + 2.5 * d);
  c.closePath();
  c.fill();
  c.fillStyle = rgbCss(multiplyRgb(C_DARK, lightMul));
  for (const [sxPt, syPt] of [[-2.8, 3.6], [-1.4, 4.3], [0, 4.5], [1.4, 4.3], [2.8, 3.6]]) {
    c.beginPath();
    c.arc(sxPt * d, hy + syPt * d, 0.55 * d, 0, Math.PI * 2);
    c.fill();
  }

  // Scarf / Bow tie
  const neckY = hy + hr - 3 * d;
  if (style === 2) {
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#C62828'), lightMul));
    c.beginPath();
    c.moveTo(0, neckY + 2 * d);
    c.lineTo(-5.5 * d, neckY - 0.5 * d);
    c.lineTo(-5.5 * d, neckY + 4.5 * d);
    c.closePath();
    c.moveTo(0, neckY + 2 * d);
    c.lineTo(5.5 * d, neckY - 0.5 * d);
    c.lineTo(5.5 * d, neckY + 4.5 * d);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(0, neckY + 2 * d, 1.5 * d, 0, Math.PI * 2);
    c.fill();
  } else {
    const scarfHex =
      style === 1
        ? '#2E9E5B'
        : style === 3
          ? '#2B6CB0'
          : style === 4
            ? '#1D3557'
            : style === 5
              ? '#B91C1C'
              : style === 6
                ? '#6D28D9'
                : style === 7
                  ? '#9F1239'
                  : style === 8
                    ? '#C2410C'
                    : style === 9
                      ? '#0E7490'
                      : '#D64550';
    const stripeHex =
      style === 1
        ? '#D62F3A'
        : style === 3
          ? '#90CDF4'
          : style === 4
            ? '#FFD166'
            : style === 5
              ? '#1F2937'
              : style === 6
                ? '#FFD166'
                : style === 7
                  ? '#FFF7ED'
                  : style === 8
                    ? '#FEF3C7'
                    : style === 9
                      ? '#FCD34D'
                      : '#B02A37';
    c.fillStyle = rgbCss(multiplyRgb(parseHex(scarfHex), lightMul));
    c.beginPath();
    c.roundRect(-8 * d, neckY, 16 * d, 4.5 * d, d);
    c.fill();
    c.beginPath();
    c.roundRect(3 * d, neckY + 2 * d, 4 * d, 10.5 * d, d);
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(parseHex(stripeHex), lightMul));
    c.fillRect(-4 * d, neckY + 0.5 * d, 2.2 * d, 3.5 * d);
    c.fillRect(2 * d, neckY + 0.5 * d, 2.2 * d, 3.5 * d);
  }

  // Hat / Crown
  const hatY = hy - hr + 2 * d;
  c.save();
  c.translate(0, hatY);
  if (style === 0) {
    c.fillStyle = rgbCss(multiplyRgb(C_HAT, lightMul));
    c.beginPath();
    c.roundRect(-10 * d, -1.5 * d, 20 * d, 3 * d, d);
    c.fill();
    c.beginPath();
    c.roundRect(-6 * d, -11 * d, 12 * d, 10.5 * d, d);
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(C_RED, lightMul));
    c.fillRect(-6 * d, -4 * d, 12 * d, 2.5 * d);
  } else if (style === 1) {
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#D32F2F'), lightMul));
    c.beginPath();
    c.moveTo(-8.5 * d, 0);
    c.quadraticCurveTo(0, -16 * d, 8.5 * d, 0);
    c.closePath();
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(C_BALL, lightMul));
    c.beginPath();
    c.roundRect(-9.2 * d, -2 * d, 18.4 * d, 4 * d, 2 * d);
    c.fill();
    c.beginPath();
    c.arc(2.5 * d, -12.5 * d, 2.8 * d, 0, Math.PI * 2);
    c.fill();
  } else if (style === 2) {
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#3B2A22'), lightMul));
    c.beginPath();
    c.ellipse(0, 0, 10.5 * d, 2.2 * d, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(0, -1 * d, 7.2 * d, Math.PI, 0);
    c.fill();
    c.fillStyle = '#FFD166';
    c.fillRect(-7.1 * d, -2.8 * d, 14.2 * d, 1.8 * d);
  } else if (style === 3) {
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#2B6CB0'), lightMul));
    c.beginPath();
    c.roundRect(-8 * d, -10.5 * d, 16 * d, 10.5 * d, 4 * d);
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#DCE8F5'), lightMul));
    c.beginPath();
    c.roundRect(-9.8 * d, -4 * d, 4.2 * d, 8.5 * d, 2 * d);
    c.roundRect(5.6 * d, -4 * d, 4.2 * d, 8.5 * d, 2 * d);
    c.roundRect(-7.8 * d, -5.5 * d, 15.6 * d, 5 * d, 2 * d);
    c.fill();
  } else if (style === 4) {
    c.fillStyle = '#FFD166';
    c.strokeStyle = '#B87212';
    c.lineWidth = 0.8 * d;
    c.beginPath();
    c.moveTo(-7.5 * d, 0);
    c.lineTo(-8.5 * d, -8 * d);
    c.lineTo(-3.8 * d, -3.5 * d);
    c.lineTo(0, -10.5 * d);
    c.lineTo(3.8 * d, -3.5 * d);
    c.lineTo(8.5 * d, -8 * d);
    c.lineTo(7.5 * d, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#38BDF8';
    c.beginPath();
    c.arc(0, -3.2 * d, 1.5 * d, 0, Math.PI * 2);
    c.fill();
  } else if (style === 5) {
    // Pirate tricorne hat with red band & gold emblem
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#1E1B24'), lightMul));
    c.beginPath();
    c.moveTo(-12.5 * d, -1 * d);
    c.quadraticCurveTo(-8 * d, -9 * d, 0, -10.5 * d);
    c.quadraticCurveTo(8 * d, -9 * d, 12.5 * d, -1 * d);
    c.quadraticCurveTo(6 * d, 1.6 * d, 0, 1.2 * d);
    c.quadraticCurveTo(-6 * d, 1.6 * d, -12.5 * d, -1 * d);
    c.closePath();
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#C81E1E'), lightMul));
    c.fillRect(-8 * d, -1.6 * d, 16 * d, 2.2 * d);
    c.fillStyle = '#FFD166';
    c.beginPath();
    c.arc(0, -5.2 * d, 1.8 * d, 0, Math.PI * 2);
    c.fill();
  } else if (style === 6) {
    // Pointed midnight-blue wizard hat with gold band & star
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#1E2B6B'), lightMul));
    c.beginPath();
    c.ellipse(0, 0, 12.2 * d, 2.5 * d, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-7.2 * d, -0.5 * d);
    c.quadraticCurveTo(-1 * d, -10.5 * d, 4.5 * d, -18.5 * d);
    c.quadraticCurveTo(3.8 * d, -9.5 * d, 7.2 * d, -0.5 * d);
    c.closePath();
    c.fill();
    c.fillStyle = '#F59E0B';
    c.fillRect(-6.8 * d, -2.5 * d, 13.6 * d, 1.9 * d);
    c.fillStyle = '#FFD166';
    c.beginPath();
    c.arc(0.5 * d, -7.8 * d, 1.4 * d, 0, Math.PI * 2);
    c.arc(2.4 * d, -12.5 * d, 0.9 * d, 0, Math.PI * 2);
    c.fill();
  } else if (style === 7) {
    // Puffy white chef toque with red ribbon
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#FFFDF9'), lightMul));
    c.strokeStyle = rgbCss(multiplyRgb(parseHex('#B9CBE6'), lightMul));
    c.lineWidth = 0.7 * d;
    c.beginPath();
    c.arc(-4.5 * d, -9.5 * d, 4.2 * d, 0, Math.PI * 2);
    c.arc(4.5 * d, -9.5 * d, 4.2 * d, 0, Math.PI * 2);
    c.arc(0, -11.5 * d, 4.8 * d, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.roundRect(-7.2 * d, -8.5 * d, 14.4 * d, 8.8 * d, 1.6 * d);
    c.fill();
    c.stroke();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#DC2626'), lightMul));
    c.fillRect(-7.0 * d, -2.2 * d, 14.0 * d, 1.8 * d);
  } else if (style === 8) {
    // Brown western cowboy hat with leather band & gold buckle
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#6B4226'), lightMul));
    c.beginPath();
    c.moveTo(-12.8 * d, -3.2 * d);
    c.quadraticCurveTo(-8.5 * d, 2.2 * d, 0, 1.6 * d);
    c.quadraticCurveTo(8.5 * d, 2.2 * d, 12.8 * d, -3.2 * d);
    c.quadraticCurveTo(8 * d, -1.2 * d, 0, -1.6 * d);
    c.quadraticCurveTo(-8 * d, -1.2 * d, -12.8 * d, -3.2 * d);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-6.8 * d, -0.5 * d);
    c.lineTo(-5.8 * d, -8.8 * d);
    c.quadraticCurveTo(0, -7.0 * d, 5.8 * d, -8.8 * d);
    c.lineTo(6.8 * d, -0.5 * d);
    c.closePath();
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#3B2214'), lightMul));
    c.fillRect(-6.5 * d, -2.8 * d, 13 * d, 2.0 * d);
    c.fillStyle = '#FFD166';
    c.fillRect(-1.8 * d, -3.1 * d, 3.6 * d, 2.5 * d);
  } else {
    // Viking horned steel helmet with fur rim
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#F5EFE0'), lightMul));
    c.strokeStyle = rgbCss(multiplyRgb(parseHex('#BFA988'), lightMul));
    c.lineWidth = 0.7 * d;
    c.beginPath();
    c.moveTo(-7.2 * d, -4 * d);
    c.quadraticCurveTo(-13.5 * d, -6.5 * d, -11.5 * d, -13.5 * d);
    c.quadraticCurveTo(-9.5 * d, -8.5 * d, -5.8 * d, -7.5 * d);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(7.2 * d, -4 * d);
    c.quadraticCurveTo(13.5 * d, -6.5 * d, 11.5 * d, -13.5 * d);
    c.quadraticCurveTo(9.5 * d, -8.5 * d, 5.8 * d, -7.5 * d);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#8A9BB0'), lightMul));
    c.beginPath();
    c.arc(0, -1 * d, 8.2 * d, Math.PI, 0);
    c.closePath();
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#475569'), lightMul));
    c.fillRect(-8.4 * d, -2.6 * d, 16.8 * d, 2.2 * d);
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#E2E8F0'), lightMul));
    c.beginPath();
    c.roundRect(-8.8 * d, -1.2 * d, 17.6 * d, 2.6 * d, 1.3 * d);
    c.fill();
  }
  c.restore();
  c.lineCap = 'butt';
}
