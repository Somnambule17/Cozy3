import {
  AURORA_COLOR_OPTIONS,
  CozySettings,
  CozyTriggers,
  DEFAULT_SETTINGS,
  ELF_RESPAWN_SECONDS,
  PLOW_PALETTE,
  PLOW_PALETTE_DARK,
  PLOW_PALETTE_LIGHT,
  SNOWMAN_RESPAWN_SECONDS,
  STAR_COLOR_OPTIONS,
} from '../types/cozy';
import {
  drawBellOrBaubleBody,
  drawStyledElfVector,
} from './characterStyles';
import { CozyAudio } from './CozyAudio';
import {
  BuiltScene,
  RGB,
  buildScene,
  createTintedCanvas,
  lerpColor,
  multiplyRgb,
  parseHex,
  rgbCss,
  sampleSky,
} from './scenes';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  ph: number;
  pvx: number;
  pvy: number;
  alpha: number;
  kind: number; // 0 = classic round, 1 = flat wafer, 2 = 6-arm crystal
  rot: number;
  spin: number;
  flutter: number;
  flat: number;
  depth: number; // 0 (distant mist) .. 1 (close foreground bokeh)
  tumble: number;
  tumbleSpd: number;
  seed: number;
}

interface Chunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  powder?: boolean;
  alpha?: number;
  wisp?: number;
  phase?: number;
}

interface SnowDebris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'powder' | 'clump' | 'mist';
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  alpha: number;
  stretch: number;
  seed: number;
  bounced: boolean;
  settled: boolean;
}

interface Shoot {
  x: number;
  y: number;
  ux: number;
  uy: number;
  speed: number;
  len: number;
  maxLife: number;
  life: number;
  color: [number, number, number];
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  maxLife: number;
  r: number;
  big: boolean;
  life: number;
}

interface PlowClod {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  seed: number;
  bounced: boolean;
  kind: 'clod' | 'spray';
}

type GiftShape = 'cube' | 'wide' | 'tall' | 'hatbox';
type GiftPattern =
  | 'solid'
  | 'stripes'
  | 'polka'
  | 'plaid'
  | 'stars'
  | 'snowflakes'
  | 'chevron'
  | 'kraft';

interface GiftStyleDef {
  body: string;
  ribbon: string;
  patternColor: string;
  shape: GiftShape;
  pattern: GiftPattern;
  hasTag: boolean;
  doubleRibbon: boolean;
}

interface Gift {
  x: number;
  y: number;
  size: number;
  styleIdx: number;
  body: string;
  ribbon: string;
  tx: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  landTilt: number;
  snowCap: number;
  landed: boolean;
  bounced: boolean;
  pushed: boolean;
  parachute?: boolean;
  golden?: boolean;
  swayPhase?: number;
}

type FireworkStyle =
  | 'chrysanthemum'
  | 'willow'
  | 'crackle'
  | 'ring'
  | 'crossette'
  | 'palm'
  | 'strobe'
  | 'rainbow'
  | 'heart'
  | 'star'
  | 'spiral'
  | 'kamuro'
  | 'butterfly'
  | 'snowflake';

interface GiftOpenBox {
  x: number;
  y: number;
  size: number;
  styleIdx: number;
  body: string;
  ribbon: string;
  lidX: number;
  lidY: number;
  lidVx: number;
  lidVy: number;
  lidRot: number;
  lidVrot: number;
  life: number;
  maxLife: number;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  trail: Array<{ x: number; y: number }>;
  trailAcc: number;
  color: string;
  secondaryColor: string;
  style: FireworkStyle;
  life: number;
  flightTime: number;
  smokeAcc: number;
  sparkAcc: number;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: Array<{ x: number; y: number }>;
  trailAcc: number;
  r: number;
  color: string;
  rgb: RGB;
  life: number;
  maxLife: number;
  drag: number;
  gravity: number;
  twinkleOffset: number;
  kind: 'star' | 'willow' | 'crackle' | 'ember' | 'fountain' | 'crossette' | 'propellant';
  splitDone?: boolean;
  splitTime?: number;
  strobeFreq?: number;
  emberAcc?: number;
}

interface SantaPhotoLeg {
  canvas: HTMLCanvasElement;
  px: number;
  py: number;
  ox: number;
  oy: number;
  w: number;
  h: number;
  deer: number;
  phaseOffset: number;
  amp: number;
}

interface SantaPhotoRig {
  body: HTMLCanvasElement;
  legs: SantaPhotoLeg[];
  w: number;
  h: number;
}

interface FireworkFlash {
  x: number;
  y: number;
  maxR: number;
  shockMaxR: number;
  life: number;
  maxLife: number;
  rgb: RGB;
  groundGlow: boolean;
}

interface FireworkSmoke {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  life: number;
  maxLife: number;
  alpha: number;
  tint: RGB;
}

interface SantaDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  phase: number;
  star: boolean;
  hue: number;
}

interface ElfActor {
  x: number;
  targetX: number;
  dir: number;
  workDir: number;
  exitDir: number;
  size: number;
  style: number;
  mode: number;
  phase: number;
  timer: number;
  throwCount: number;
  nextThrow: number;
  buildProgress: number;
  stridePhase: number;
  blinkTimer: number;
  breathTimer: number;
  throwAnim: number;
  actionCycle: number;
  snowBallShot: boolean;
  scoopDustAcc: number;
  bootDustAcc: number;
  sharedSnowman?: boolean;
  snowmanSpotX?: number;
  pushSubPhase?: 'approach' | 'push' | 'wait';
  pushDir?: number;
  pushSpeed?: number;
  pushDuration?: number;
  pushWait?: number;
  pushesLeft?: number;
  nextTargetX?: number;
  nextTargetY?: number;
  usedTargets?: Array<{ x: number; y: number }>;
  jumpY?: number;
  jumpVy?: number;
  flipTimer?: number;
  scurryTimer?: number;
  dragging?: boolean;
  dragOffsetX?: number;
  dragOffsetY?: number;
  wigglePhase?: number;
}

interface FunPopup {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'heart' | 'star';
  color: string;
  size: number;
  rot: number;
  vrot: number;
}

interface ElfSnowball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  impactTime: number;
  rot: number;
  vrot: number;
  seed: number;
  trailAcc: number;
}

interface SnowSplatSlide {
  ox: number;
  oy: number;
  yOff: number;
  xOff: number;
  r: number;
  stretch: number;
  rot: number;
  delay: number;
  vy: number;
  vx: number;
  wobbleSeed: number;
  crumbAcc: number;
  maxSlide: number;
}

interface SnowSplat {
  x: number;
  y: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  seed: number;
  lobes: Array<{ ang: number; dist: number; rx: number; ry: number; rot: number }>;
  granules: Array<{ ox: number; oy: number; r: number }>;
  slides: SnowSplatSlide[];
}

interface SplatParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'trail' | 'spray' | 'crumb';
  life: number;
  maxLife: number;
  alpha: number;
  rot: number;
  vrot: number;
}

interface ElfSnowman {
  x: number;
  size: number;
  style: number;
  life: number;
  vx: number;
  lean: number;
  dustAcc: number;
  endMode: 0 | 1 | 2;
  endProg: number;
  debrisStep?: number;
}

interface Icicle {
  x: number;
  length: number;
  width: number;
  seed: number;
  style: number;
  state: number;
  y: number;
  vy: number;
  timer: number;
}

interface IceShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  bounced: boolean;
  mist: boolean;
  kind?: 'ice' | 'mist' | 'clod' | 'plume';
}

interface IcicleImpact {
  x: number;
  rx: number;
  depth: number;
  life: number;
  maxLife: number;
  seed: number;
  stubTilt: number;
  stubLen: number;
  stubW: number;
}

interface BellSnowParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
}

const GIFT_STYLES: GiftStyleDef[] = [
  // 1. Rouge Noël satin + rayures fines & ruban or
  { body: '#C62839', ribbon: '#F4C44E', patternColor: '#E84D5D', shape: 'cube', pattern: 'stripes', hasTag: true, doubleRibbon: true },
  // 2. Vert sapin + tartan écossais & ruban rouge
  { body: '#1E6B43', ribbon: '#D9323A', patternColor: '#F2C94C', shape: 'wide', pattern: 'plaid', hasTag: false, doubleRibbon: true },
  // 3. Kraft naturel + ficelle bicolore rouge & étiquette
  { body: '#B8895C', ribbon: '#D63638', patternColor: '#9C6D43', shape: 'tall', pattern: 'kraft', hasTag: true, doubleRibbon: false },
  // 4. Bleu nuit étoilé + ruban argent satiné
  { body: '#1D3C75', ribbon: '#E4EDF9', patternColor: '#F6D87A', shape: 'cube', pattern: 'stars', hasTag: false, doubleRibbon: true },
  // 5. Or champagne à pois + boîte ronde velours bordeaux
  { body: '#DFB658', ribbon: '#7D1D2F', patternColor: '#FFF5D1', shape: 'hatbox', pattern: 'polka', hasTag: false, doubleRibbon: false },
  // 6. Blanc nacré flocons + ruban carmin
  { body: '#EBF1FA', ribbon: '#D42A3A', patternColor: '#98BCE3', shape: 'wide', pattern: 'snowflakes', hasTag: true, doubleRibbon: true },
  // 7. Prune impérial rayé + ruban or rose
  { body: '#692C68', ribbon: '#F3B49F', patternColor: '#8B4589', shape: 'tall', pattern: 'stripes', hasTag: false, doubleRibbon: false },
  // 8. Menthe givrée à pois blancs + boîte ronde
  { body: '#419E82', ribbon: '#F7FAFF', patternColor: '#CFF3E7', shape: 'hatbox', pattern: 'polka', hasTag: true, doubleRibbon: false },
  // 9. Bordeaux velours uni + ruban crème
  { body: '#781A2B', ribbon: '#F5E8CF', patternColor: '#96273B', shape: 'cube', pattern: 'solid', hasTag: true, doubleRibbon: true },
  // 10. Cuivre automne chevrons + ruban émeraude
  { body: '#C66230', ribbon: '#228054', patternColor: '#E88A56', shape: 'wide', pattern: 'chevron', hasTag: false, doubleRibbon: true },
  // 11. Bleu glacier flocons + ruban or
  { body: '#4A96D4', ribbon: '#FFD166', patternColor: '#DFF0FF', shape: 'cube', pattern: 'snowflakes', hasTag: false, doubleRibbon: true },
  // 12. Émeraude à pois or + boîte haute
  { body: '#1F8758', ribbon: '#FAD05A', patternColor: '#FDE693', shape: 'tall', pattern: 'polka', hasTag: true, doubleRibbon: false },
  // 13. Noir minuit étoilé + ruban doré luxe
  { body: '#232836', ribbon: '#F2C14E', patternColor: '#FFE599', shape: 'cube', pattern: 'stars', hasTag: false, doubleRibbon: true },
  // 14. Rose framboise rayé + boîte ronde ivoire
  { body: '#D14878', ribbon: '#FFF4E6', patternColor: '#EA759E', shape: 'hatbox', pattern: 'stripes', hasTag: false, doubleRibbon: false },
  // 15. Sucre d'orge crème & rouge + ruban vert houx
  { body: '#F4ECE2', ribbon: '#21874C', patternColor: '#D6323F', shape: 'wide', pattern: 'stripes', hasTag: true, doubleRibbon: true },
];
const TREE_COLORS = ['#FF4D4D', '#FFD166', '#5AC8FA', '#9BE564'].map(parseHex);
const FIREWORK_COLORS = [
  '#FF2A55',
  '#FFD966',
  '#00D4FF',
  '#10E88A',
  '#B44CFF',
  '#FF6B35',
  '#FF5EC4',
  '#FFF4C2',
  '#00F5D4',
  '#FFE66D',
  '#60A5FA',
  '#F43F5E',
  '#A3E635',
  '#E879F9',
];
const FIREWORK_PALETTES: Array<[string, string]> = [
  ['#FF2A55', '#FFD966'], // Rubis & Or impérial
  ['#00D4FF', '#E0F7FF'], // Saphir & Glace
  ['#10E88A', '#FFE066'], // Émeraude & Or
  ['#B44CFF', '#FF5EC4'], // Améthyste & Rose néon
  ['#FF6B35', '#FFE66D'], // Corail & Ambre
  ['#00F5D4', '#F15BB5'], // Turquoise & Magenta
  ['#FFFFFF', '#FFB3C6'], // Diamant & Or rose
  ['#38BDF8', '#FDE047'], // Azur & Soleil
];
const FIREWORK_STYLES: FireworkStyle[] = [
  'chrysanthemum',
  'willow',
  'crackle',
  'ring',
  'crossette',
  'palm',
  'strobe',
  'rainbow',
  'heart',
  'star',
  'spiral',
  'kamuro',
  'butterfly',
  'snowflake',
];

const C_SKY1 = parseHex('#070D18');
const C_SKY2 = parseHex('#1F3358');
const C_MOON = parseHex('#FFF4D6');
const C_SUN_HIGH = parseHex('#FFF6D0');
const C_SUN_LOW = parseHex('#FFAA55');
const C_SNOW = parseHex('#EAF2FF');
const C_BALL = parseHex('#F4F8FF');
const C_OUTLINE = parseHex('#B9CBE6');
const C_ARM = parseHex('#6B4A2B');
const C_DARK = parseHex('#2A2F3A');
const C_CARROT = parseHex('#F28C28');
const C_RED = parseHex('#D64550');
const C_HAT = parseHex('#1E1E26');

export class SnowEngine {
  private w = 0;
  private h = 0;
  private d = 1;
  private colW = 6;
  private t = 0;

  private settings: CozySettings = { ...DEFAULT_SETTINGS };

  // Touch / pointer
  private touchActive = false;
  private touchX = 0;
  private touchY = 0;
  private lastTapMs = 0;

  // Particles & ground
  private flakes: Flake[] = [];
  private stars: Star[] = [];
  private pile: number[] = [];

  // Tuning variables
  private densityF = 1;
  private speedF = 1;
  private plowInterval = 300;
  private plowSpeed = 160;
  private plowBounceAmp = 1.1;
  private accF = 1;
  private flakeSizeF = 1;
  private flakeStyle = 0;
  private tapPlowOn = true;
  private wakeOn = true;
  private plowScale = 1;
  private snowmanSize = 1;
  private snowOn = true;
  private snowRealistic = true;
  private snowGust = 0;
  private snowGustTarget = 0;
  private snowGustTimer = 2.5;
  private snowmanOn = true;
  private tiltSnowOn = true;
  private tiltManOn = true;
  private tiltLedgeOn = true;
  private tiltThr = 0.275;
  private tiltRaw = 0;
  private tilt = 0;
  private maxPileH = 100;
  private ledgeF = 1;

  // Sky / scene
  private sceneIdx = 0;
  private builtSceneIdx = -1;
  private builtW = 0;
  private builtH = 0;
  private builtScene: BuiltScene | null = null;
  private tintedSceneCanvas: HTMLCanvasElement | null = null;
  private lastTintedMulKey = '';
  private cycleOn = true;
  private simHour = 0;
  private hourNow = 23;
  private timeCheck = 0;
  private skyTopC: RGB = C_SKY1;
  private skyBotC: RGB = C_SKY2;
  private gradEnd = 0;
  private mulSky: RGB = { r: 255, g: 255, b: 255 };
  private lightMul: RGB = { r: 255, g: 255, b: 255 };
  private nightF = 1;

  // Custom background photo
  private bgImg: HTMLImageElement | null = null;
  private loadedBgUrl: string | null = null;
  private bgLuma = 0;
  private dimAlpha = 0.3;

  // Snowman
  private snowmanStyle = 0;
  private snowmanFront = false;
  private snowmanX = 0;
  private snowmanY = 0;
  private snowmanVx = 0;
  private rollAngle = 0;
  private snowmanScale = 0;
  private snowmanRespawnDelay = 0;
  private snowmanRespawnTimer = 0;
  private snowmanInit = false;
  private wobbleA = 0;
  private wobbleV = 0;
  private collapsed = false;
  private standingUp = false;
  private collapseP = 0;
  private collapseWait = 0;
  private readonly collapseRebuildDelay = 2.0;
  private draggingSnowman = false;
  private dragStartX = 0;
  private dragLastX = 0;
  private dragLastY = 0;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragLastTimeMs = 0;
  private dragMovedDist = 0;
  private dragTrailAcc = 0;
  private dragTiltTarget = 0;
  private breakOnLand = false;
  private snowmanJumpY = 0;
  private snowmanJumpVy = 0;
  private lastSnowmanTapMs = 0;

  // Christmas audio & vibrations
  private audio = new CozyAudio();
  private bellSound = 0;
  private vibBellOn = true;
  private vibFireworkOn = true;
  private vibDurationPct = 35;

  // Snowplow
  private plowColorIdx = 0;
  private plowing = false;
  private plowLoop = false;
  private plowEdge = 0; // 0 = bottom, 1 = side up, 2 = top across, 3 = side down
  private plowX = 0;
  private plowY = 0;
  private plowAngle = 0;
  private plowTargetAngle = 0;
  private plowDir = 1;
  private plowStartX = 0;
  private plowRatio = 0;
  private lastPlowEnd = 0;
  private plowMotion = 0;
  private plowSmokeTimer = 0;
  private beaconPhase = 0;
  private moundH = 0;
  private plowSnowLoad = 0;
  private plowClodAcc = 0;
  private plowClods: PlowClod[] = [];
  private rubbleOn = false;
  private rubbleX = 0;
  private rubbleSize = 1;
  private puffs: Puff[] = [];
  private puffAcc = 0;
  private smokePuffs: Puff[] = [];

  // Santa, bell, gifts & fireworks
  private santaOn = true;
  private bellOn = true;
  private bellStyle = 0;
  private bellX = 11;
  private bellY = 0;
  private bellCord = 18;
  private bellAngle = 0;
  private bellAngVel = 0;
  private bellClapperAngle = 0;
  private bellClapperVel = 0;
  private bellRingTimer = 0;
  private bellSnow: BellSnowParticle[] = [];
  private santaInterval = 480;
  private santaScale = 1.2;
  private santaState = 0;
  private santaX = 0;
  private santaBaseY = 0;
  private santaFeetY = 0;
  private santaPitch = 0;
  private santaTimer = 0;
  private santaDrops = 0;
  private santaTotal = 4;
  private lastSantaEnd = 0;
  private santaDir = 1;
  private santaNextDrop = 0.6;
  private santaSpeed = 180;
  private santaGiftCount = 4;
  private santaHeightRatio = 0.16;
  private santaDepth = 1;
  private santaWaveTimer = 0;
  private santaBubbleTimer = 0;
  private santaBubbleText = '';
  private santaBubbleX = 0;
  private santaBubbleY = 0;
  private reindeerTurboTimer = 0;
  private santaSnowmanWaveCd = 0;
  private santaPassHasGolden = false;
  private santaGoldenDropped = false;
  private santaGoldenDropIdx = -1;
  private gifts: Gift[] = [];
  private santaDust: SantaDust[] = [];
  private santaDustAcc = 0;
  private giftOpenBoxes: GiftOpenBox[] = [];
  private fireworkRockets: FireworkRocket[] = [];
  private fireworkSparks: FireworkSpark[] = [];
  private fireworkFlashes: FireworkFlash[] = [];
  private fireworkSmoke: FireworkSmoke[] = [];

  // Shooting stars
  private starsOn = true;
  private starsNight = false;
  private starsInterval = 20;
  private starsSpeedFactor = 1.0;
  private starsColors: [number, number, number][] = [[255, 255, 255]];
  private nightNow = true;
  private nextShootT = 4;
  private shoots: Shoot[] = [];

  // Icon snow ledges
  private ledgeOn = false;
  private gridCols = 4;
  private gridRows = 6;
  private gridTopP = 0.08;
  private gridBotP = 0.18;
  private gridOffsetX = 0;
  private gridOffsetY = 0;
  private iconSize = 52;
  private iconFine = 0;
  private dockN = 4;
  private dockPosP = 0.07;
  private gridShow = false;
  private ledge: number[] = [];
  private ledgeRate: number[] = [];
  private ledgeSlide: number[] = [];
  private ledgeDisabled = new Set<number>();
  private chunks: Chunk[] = [];
  private snowmanDebris: SnowDebris[] = [];

  private screenShake = 0;

  // Cached offscreen aurora borealis sprites & gradients for silky-smooth 60/120fps frame pacing
  private auroraOn = true;
  private auroraColor = 0;
  private auroraSpriteColor = -1;
  private auroraCanvas: HTMLCanvasElement | null = null;
  private auroraCtx: CanvasRenderingContext2D | null = null;
  private auroraW = 0;
  private auroraH = 0;
  private auroraRaySprites: HTMLCanvasElement[] | null = null;
  private auroraRimSprite: HTMLCanvasElement | null = null;
  private auroraWashSprite: HTMLCanvasElement | null = null;
  private skyGradCached: CanvasGradient | null = null;
  private skyGradKey = '';
  private snowGradCached: CanvasGradient | null = null;
  private snowGradKey = '';
  private mistGradCached: CanvasGradient | null = null;
  private mistGradKey = '';
  private moonStandaloneGrad: CanvasGradient | null = null;
  private moonStandaloneKey = '';
  private moonArcGrad: CanvasGradient | null = null;
  private moonArcKey = '';

  // Elves & snow splats
  private elvesOn = true;
  private elfStyle = 0;
  private elfRandomStyle = false;
  private elfMode = 2;
  private elfCount = 0;
  private elfInterval = 600;
  private elfSpeed = 1;
  private elfScale = 0.875;
  private elfCountdown = 12;
  private elves: ElfActor[] = [];
  private elfBalls: ElfSnowball[] = [];
  private elfSnowmen: ElfSnowman[] = [];
  private snowSplats: SnowSplat[] = [];
  private splatParticles: SplatParticle[] = [];
  private snowSplatSize = 1;
  private draggingElf: ElfActor | null = null;
  private draggingElfSnowman: ElfSnowman | null = null;
  private elfSmDragOffsetX = 0;
  private elfSmDragLastX = 0;
  private elfSmDragLastTime = 0;
  private elfSmDragTiltTarget = 0;
  private elfSmDragTrailAcc = 0;
  private elfDragMoved = 0;
  private elfDragLastX = 0;
  private elfDragLastY = 0;
  private funPopups: FunPopup[] = [];

  // Icicles
  private stalactitesOn = true;
  private stalactiteStyle = 0;
  private stalactiteOpacity = 0.35;
  private stalactiteScale = 1;
  private stalactiteRegenDelay = 30;
  private icicles: Icicle[] = [];
  private iceShards: IceShard[] = [];
  private icicleCraters: IcicleImpact[] = [];

  // Trigger tracking
  private seenTriggers: CozyTriggers = {
    call_plow: 0,
    call_santa: 0,
    call_elves: 0,
    call_shake: 0,
  };

  // Sprites loaded from /assets/
  private plowPhoto: HTMLImageElement | null = null;
  private snowmanPhoto: HTMLImageElement | null = null;
  private santaPhoto: HTMLImageElement | null = null;
  private santaRig: SantaPhotoRig | null = null;
  private splatPhoto: HTMLImageElement | null = null;

  constructor() {
    this.loadSprites();
  }

  private buildSantaPhotoRig(img: HTMLImageElement): SantaPhotoRig | null {
    if (typeof document === 'undefined' || img.width <= 0 || img.height <= 0) return null;
    const w = img.width;
    const h = img.height;
    const sx = w / 355;
    const sy = h / 138;

    const body = document.createElement('canvas');
    body.width = w;
    body.height = h;
    const bctx = body.getContext('2d');
    if (!bctx) return null;
    bctx.drawImage(img, 0, 0);
    bctx.save();
    bctx.globalCompositeOperation = 'destination-out';
    bctx.fillStyle = '#000';
    const cuts: number[][][] = [
      [
        [133, 94.5], [150, 95], [156, 96.5], [163, 96.5], [166, 95.5],
        [184, 96], [190, 98.5], [200, 101.0], [208, 101.2], [216, 100.2],
        [231, 98.5], [242, 97.5], [242, 138], [133, 138],
      ],
      [
        [255, 108.5], [266, 109], [278, 110.2], [290, 110.6], [299, 111.5],
        [306, 111.0], [318, 111.2], [330, 110.5], [334, 110], [334, 138], [255, 138],
      ],
    ];
    for (const poly of cuts) {
      bctx.beginPath();
      bctx.moveTo(poly[0][0] * sx, poly[0][1] * sy);
      for (let i = 1; i < poly.length; i++) bctx.lineTo(poly[i][0] * sx, poly[i][1] * sy);
      bctx.closePath();
      bctx.fill();
    }
    bctx.restore();

    const defs: Array<{
      px: number; py: number; deer: number; phaseOffset: number; amp: number; poly: number[][];
    }> = [
      { px: 149.5, py: 93.0, deer: 0, phaseOffset: 0.0, amp: 0.62, poly: [[141,89],[159,89],[158,99],[153,108],[148,115.5],[136.5,115.5],[136,105],[139.5,97]] },
      { px: 174.5, py: 94.0, deer: 0, phaseOffset: 0.72, amp: 0.56, poly: [[164,89],[186,89],[184,98],[186,108],[188.5,122],[174,122],[172,110],[164,99]] },
      { px: 207.5, py: 97.0, deer: 0, phaseOffset: 3.15, amp: 0.62, poly: [[197,94],[216,94],[216,107],[217,112.5],[213,118],[194,118],[194,108],[200,104],[198,99]] },
      { px: 221.0, py: 97.5, deer: 0, phaseOffset: 3.92, amp: 0.60, poly: [[216,94],[233,94],[231,101],[236,111],[241,129.5],[220,129.5],[218,115],[217,111.5],[216,105]] },
      { px: 266.0, py: 106.5, deer: 1, phaseOffset: 0.0, amp: 0.62, poly: [[257,103],[274,103],[272.5,113],[274,122],[278,128],[278,135.5],[268,135.5],[263,124],[257,113]] },
      { px: 281.0, py: 107.0, deer: 1, phaseOffset: 0.72, amp: 0.56, poly: [[273,103],[289,103],[288,113],[291,122],[292.5,126],[292.5,136.5],[279.5,136.5],[278.5,126],[274,118]] },
      { px: 306.5, py: 108.0, deer: 1, phaseOffset: 3.15, amp: 0.62, poly: [[299,104],[312.5,104],[312.5,113],[312.5,120],[309.5,124],[307.5,134],[292.8,134],[292.8,124],[298,120],[300,114]] },
      { px: 319.5, py: 108.5, deer: 1, phaseOffset: 3.92, amp: 0.60, poly: [[312.5,104],[331,104],[331,118],[326,125],[319,131],[307.5,131],[309.5,124],[312.5,120],[312.5,113]] },
    ];

    const legs: SantaPhotoLeg[] = [];
    for (const d of defs) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const [x, y] of d.poly) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
      const lw = maxX - minX;
      const lh = maxY - minY;
      const lc = document.createElement('canvas');
      lc.width = Math.max(1, Math.ceil(lw * sx));
      lc.height = Math.max(1, Math.ceil(lh * sy));
      const lctx = lc.getContext('2d');
      if (!lctx) continue;
      lctx.save();
      lctx.beginPath();
      lctx.moveTo((d.poly[0][0] - minX) * sx, (d.poly[0][1] - minY) * sy);
      for (let i = 1; i < d.poly.length; i++) {
        lctx.lineTo((d.poly[i][0] - minX) * sx, (d.poly[i][1] - minY) * sy);
      }
      lctx.closePath();
      lctx.clip();
      lctx.drawImage(img, -minX * sx, -minY * sy);
      lctx.restore();
      legs.push({
        canvas: lc,
        px: d.px,
        py: d.py,
        ox: minX,
        oy: minY,
        w: lw,
        h: lh,
        deer: d.deer,
        phaseOffset: d.phaseOffset,
        amp: d.amp,
      });
    }
    return { body, legs, w, h };
  }

  private loadSprites() {
    const load = (src: string, onLoad: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.onload = () => onLoad(img);
      img.src = src;
    };

    load('/assets/plow.png', (img) => (this.plowPhoto = img));
    load('/assets/snowman.png', (img) => (this.snowmanPhoto = img));
    load('/assets/arrival_1.png', (img) => {
      this.santaPhoto = img;
      this.santaRig = this.buildSantaPhotoRig(img);
    });
    load('/assets/splat_1.png', (img) => (this.splatPhoto = img));
  }

  public resize(width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    if (this.w === width && this.h === height) return;
    this.w = width;
    this.h = height;
    this.d = Math.max(1.0, Math.min(2.1, Math.min(width, height) / 420));
    this.colW = 6 * this.d;

    const newPileLen = Math.floor(this.w / this.colW) + 2;
    const oldPile = this.pile;
    this.pile = new Array(newPileLen).fill(0);
    if (oldPile.length > 0) {
      for (let i = 0; i < newPileLen; i++) {
        const oldIdx = Math.min(oldPile.length - 1, Math.floor((i / newPileLen) * oldPile.length));
        this.pile[i] = oldPile[oldIdx] || 0;
      }
    }

    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h * 0.55,
        r: (0.6 + Math.random() * 1.2) * this.d,
      });
    }

    this.flakes = [];
    this.snowmanInit = false;
    this.snowmanX = this.w * 0.22;

    this.applySettings(this.settings);
    this.ensureScene();
    this.updateTime();
  }

  public applySettings(next: CozySettings) {
    this.settings = { ...next };
    if (this.w === 0 || this.h === 0) return;

    const sp = this.settings;
    this.auroraOn = Boolean(sp.aurora_on ?? true);
    this.auroraColor = Math.max(0, Math.min(9, Math.floor(Number(sp.aurora_color ?? 0) || 0)));
    this.snowOn = sp.snow_on;
    this.snowRealistic = Boolean(sp.snow_realistic ?? true);
    this.snowmanOn = sp.snowman_on;

    this.stalactitesOn = sp.stalactites_on;
    this.stalactiteStyle = Math.max(0, Math.min(5, Math.floor(sp.stalactite_style ?? 0)));
    this.stalactiteOpacity = 1 - sp.stalactite_opacity / 100;
    this.stalactiteScale = 0.5 + sp.stalactite_size / 100;
    this.stalactiteRegenDelay = 5 + sp.stalactite_regen;
    const icicleCount = 2 + Math.max(0, Math.min(12, sp.stalactite_count));
    if (this.icicles.length !== icicleCount) {
      this.icicles = [];
      for (let i = 0; i < icicleCount; i++) {
        this.icicles.push({
          x: Math.random(),
          length: 0.22 + Math.pow(Math.random(), 1.25) * 1.45,
          width: 0.32 + Math.random() * 1.15,
          seed: Math.random() * 100,
          style: i % 5,
          state: 0,
          y: 0,
          vy: 0,
          timer: 0,
        });
      }
    }

    this.densityF = 0.2 + (1.6 * sp.density) / 100;
    this.speedF = 0.3 + (1.4 * sp.speed) / 100;
    this.plowInterval =
      sp.plowfreq === 0
        ? -1
        : sp.plowfreq === 1
          ? 600
          : sp.plowfreq === 2
            ? 300
            : sp.plowfreq === 3
              ? 120
              : 60;
    this.plowSpeed = (60 + (200 * sp.plowspeed) / 100) * this.d;
    this.plowBounceAmp = (sp.plow_bounce / 100) * 5.5 * this.d;
    this.tapPlowOn = sp.tap_plow_on;
    this.accF = 0.2 + (1.6 * sp.accum) / 100;
    this.wakeOn = sp.plow_wake;
    this.plowLoop = sp.plow_loop;

    this.santaOn = sp.santa_on;
    this.bellOn = sp.bell_on;
    this.bellStyle = Math.max(0, Math.min(14, Math.floor(sp.bell_style ?? 0)));
    this.bellX = Math.max(0, Math.min(100, sp.bell_x ?? 11));
    this.bellY = Math.max(0, Math.min(90, sp.bell_y ?? 0));
    this.bellCord = Math.max(0, Math.min(100, sp.bell_cord ?? 18));
    if (this.bellSnow.length === 0) {
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * 11.5;
        this.bellSnow.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          vx: (Math.random() - 0.5) * 10,
          vy: 4 + Math.random() * 8,
          r: 0.65 + Math.random() * 0.85,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    this.santaSpeed = (100 + 2 * sp.santa_speed) * this.d;
    this.santaGiftCount = Math.max(1, Math.min(10, sp.santa_gifts));
    this.santaHeightRatio =
      0.05 + (0.55 * Math.max(0, Math.min(100, sp.santa_height))) / 100;
    this.santaInterval =
      sp.santa_freq === 0
        ? 900
        : sp.santa_freq === 1
          ? 480
          : sp.santa_freq === 2
            ? 240
            : 90;

    this.plowScale = (50 + sp.size_plow) / 100;
    this.snowmanFront = Boolean(sp.snowman_front);
    this.snowmanStyle = Math.max(0, Math.min(9, Math.floor(sp.snowman_style ?? 0)));
    this.snowmanSize = (50 + sp.size_snowman) / 100;
    const smRespIdx = Math.max(
      0,
      Math.min(SNOWMAN_RESPAWN_SECONDS.length - 1, Math.floor(sp.snowman_respawn ?? 0))
    );
    this.snowmanRespawnDelay = SNOWMAN_RESPAWN_SECONDS[smRespIdx];
    this.snowmanRespawnTimer = Math.min(this.snowmanRespawnTimer, this.snowmanRespawnDelay);
    for (const m of this.elfSnowmen) {
      if (m.style === this.snowmanStyle) m.style = this.pickElfSnowmanStyle();
      m.size = this.snowmanSize;
    }
    this.bellSound = Math.max(0, Math.min(7, Math.floor(sp.bell_sound ?? 0)));
    this.audio.setEnabled(false);
    this.vibBellOn = Boolean(sp.vib_bell_on ?? true);
    this.vibFireworkOn = Boolean(sp.vib_firework_on ?? true);
    this.vibDurationPct = Math.max(0, Math.min(100, Math.floor(sp.vib_duration ?? 35)));
    this.sceneIdx = Math.max(0, Math.min(7, sp.scene));
    this.cycleOn = sp.cycle_on;
    this.simHour = sp.sim_hour;

    const nfs = sp.flake_size === 0 ? 0.55 : sp.flake_size === 2 ? 1.7 : 1;
    if (nfs !== this.flakeSizeF) {
      this.flakeSizeF = nfs;
      for (const f of this.flakes) this.spawnFlake(f, false);
    }
    const nStyle = Math.max(0, Math.min(3, sp.flake_style ?? 0));
    if (nStyle !== this.flakeStyle) {
      this.flakeStyle = nStyle;
      for (const f of this.flakes) this.applyFlakeStyle(f);
    }

    this.tiltSnowOn = sp.tilt_snow;
    this.tiltManOn = sp.tilt_man;
    this.tiltLedgeOn = sp.tilt_ledge;
    this.tiltThr = 0.45 - (0.35 * sp.tilt_sens) / 100;
    this.maxPileH = this.h * (0.02 + (0.1 * sp.maxpile) / 100);
    this.ledgeF = 0.2 + (1.6 * sp.ledge_rate) / 100;

    this.starsOn = sp.stars_on;
    this.starsNight = sp.stars_night;
    this.starsInterval =
      sp.stars_freq === 0 ? 45 : sp.stars_freq === 1 ? 20 : sp.stars_freq === 2 ? 9 : 4;
    this.starsSpeedFactor = 0.35 + (sp.stars_speed / 100) * 1.85;
    const validColors = (sp.stars_colors || [])
      .filter((idx) => idx >= 0 && idx < STAR_COLOR_OPTIONS.length)
      .map((idx) => STAR_COLOR_OPTIONS[idx].rgb);
    this.starsColors = validColors.length > 0 ? validColors : [STAR_COLOR_OPTIONS[0].rgb];

    this.ledgeOn = sp.ledge_on;
    this.gridCols = 3 + sp.grid_cols;
    this.gridRows = 3 + sp.grid_rows;
    this.gridTopP = sp.grid_top / 100;
    this.gridBotP = sp.grid_bottom / 100;
    this.gridOffsetX = ((sp.grid_x - 50) / 50) * this.w * 0.2;
    this.gridOffsetY = ((sp.grid_y - 50) / 50) * this.h * 0.2;
    this.iconSize = (36 + sp.icon_size) * this.d;
    this.iconFine = (sp.icon_fine - 20) * this.d;
    this.dockN = sp.dock_n;
    this.dockPosP = sp.dock_pos / 100;
    this.gridShow = sp.grid_show;
    this.ledgeDisabled = new Set(Array.isArray(sp.ledge_disabled) ? sp.ledge_disabled : []);

    const cnt = this.gridCols * this.gridRows + this.dockN;
    if (this.ledge.length !== cnt) {
      this.ledge = new Array(cnt).fill(0);
      this.ledgeRate = new Array(cnt).fill(0).map(() => 0.5 + Math.random());
      this.ledgeSlide = new Array(cnt).fill(0);
    }
    for (let i = 0; i < this.ledge.length; i++) {
      if (this.ledgeDisabled.has(i)) {
        this.ledge[i] = 0;
        this.ledgeSlide[i] = 0;
      }
    }

    this.plowColorIdx = Math.max(0, Math.min(PLOW_PALETTE.length - 1, sp.plowcolor));
    this.elvesOn = sp.elves_on;
    this.elfStyle = Math.max(0, Math.min(9, Math.floor(sp.elf_style ?? 0)));
    this.elfRandomStyle = Boolean(sp.elf_random_style ?? false);
    this.elfMode = Math.max(0, Math.min(3, sp.elf_mode));
    this.elfCount = Math.max(0, Math.min(6, Math.floor(sp.elf_count ?? 0)));
    this.snowSplatSize = 0.5 + Math.max(0, Math.min(100, sp.splat_size)) / 100;
    const respawnIdx = Math.max(0, Math.min(ELF_RESPAWN_SECONDS.length - 1, Math.floor(sp.elf_respawn ?? 8)));
    this.elfInterval = ELF_RESPAWN_SECONDS[respawnIdx];
    if (this.elves.length === 0 && this.elfCountdown > this.elfInterval) {
      this.elfCountdown = this.elfInterval;
    }
    this.elfSpeed = 0.3 + (1.4 * sp.elf_speed) / 100;
    this.elfScale = 0.25 + (1.25 * sp.elf_size) / 100;

    // Background photo
    this.dimAlpha = Math.max(0, Math.min(1, sp.dim / 100));
    if (!sp.hasbg || !sp.bgDataUrl) {
      this.bgImg = null;
      this.loadedBgUrl = null;
      this.bgLuma = 0;
    } else if (sp.bgDataUrl !== this.loadedBgUrl) {
      this.loadedBgUrl = sp.bgDataUrl;
      const img = new Image();
      img.onload = () => {
        this.bgImg = img;
        this.computeBgLuma(img);
      };
      img.src = sp.bgDataUrl;
    }

    // Target flake count
    const base = Math.max(60, Math.min(220, Math.floor((this.w * this.h) / (3500 * this.d * this.d))));
    const target = Math.max(15, Math.min(400, Math.floor(base * this.densityF)));
    while (this.flakes.length < target) {
      const f: Flake = {
        x: 0,
        y: 0,
        r: 0,
        vy: 0,
        ph: 0,
        pvx: 0,
        pvy: 0,
        alpha: 1,
        kind: 0,
        rot: 0,
        spin: 0,
        flutter: 1,
        flat: 0.45,
        depth: 0.5,
        tumble: 0,
        tumbleSpd: 1,
        seed: 0,
      };
      this.spawnFlake(f, false);
      this.flakes.push(f);
    }
    while (this.flakes.length > target) {
      this.flakes.pop();
    }

    this.ensureScene();
    this.updateTime();
  }

  public isSnowmanStanding(): boolean {
    return this.snowmanOn && !this.collapsed && !this.standingUp && this.snowmanScale >= 0.9;
  }

  public applyTriggers(triggers: CozyTriggers) {
    if (triggers.call_plow !== this.seenTriggers.call_plow) {
      this.seenTriggers.call_plow = triggers.call_plow;
      if (!this.plowing) this.startPlow();
    }
    if (triggers.call_santa !== this.seenTriggers.call_santa) {
      this.seenTriggers.call_santa = triggers.call_santa;
      this.startSanta();
    }
    if (triggers.call_elves !== this.seenTriggers.call_elves) {
      this.seenTriggers.call_elves = triggers.call_elves;
      this.startElfVisit();
    }
    if (triggers.call_shake !== this.seenTriggers.call_shake) {
      this.seenTriggers.call_shake = triggers.call_shake;
      this.onShake();
    }
  }

  public unlockAudio() {
    this.audio.unlock();
  }

  public previewBellSound(soundIdx: number) {
    this.audio.playBell(soundIdx, true);
  }

  public previewVibration() {
    this.vibratePattern([160, 50, 90]);
  }

  public setDeviceTilt(rawTilt: number) {
    this.tiltRaw = Math.max(-1, Math.min(1, rawTilt));
  }

  public triggerShake() {
    this.onShake();
  }

  private computeBgLuma(img: HTMLImageElement) {
    try {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 16, 16);
      const data = ctx.getImageData(0, 0, 16, 16).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      }
      this.bgLuma = sum / 256;
    } catch {
      this.bgLuma = 0.3;
    }
  }

  private ensureScene() {
    if (this.bgImg !== null || this.sceneIdx <= 0) {
      this.builtScene = null;
      this.tintedSceneCanvas = null;
      this.builtSceneIdx = -1;
      return;
    }
    if (
      !this.builtScene ||
      this.builtSceneIdx !== this.sceneIdx ||
      this.builtW !== this.w ||
      this.builtH !== this.h
    ) {
      this.builtScene = buildScene(this.sceneIdx, this.w, this.h);
      this.builtSceneIdx = this.sceneIdx;
      this.builtW = this.w;
      this.builtH = this.h;
      this.tintedSceneCanvas = null;
      this.lastTintedMulKey = '';
    }
  }

  private updateTime() {
    if (this.w === 0 || this.h === 0) return;
    const now = new Date();
    this.hourNow =
      this.simHour > 0
        ? this.simHour - 1 + 0.5
        : now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;

    const active = this.cycleOn && (this.sceneIdx >= 0 || this.bgImg !== null);
    const sample = sampleSky(active ? this.hourNow : 23);
    this.skyTopC = sample.skyTop;
    this.skyBotC = sample.skyBot;
    this.mulSky = sample.mulSky;
    this.nightF = sample.nightF;
    this.gradEnd = this.h * 0.62;

    if (!active && this.sceneIdx === 0 && this.bgImg === null) {
      this.skyTopC = C_SKY1;
      this.skyBotC = C_SKY2;
      this.gradEnd = this.h;
    }

    this.lightMul = active
      ? lerpColor({ r: 255, g: 255, b: 255 }, this.mulSky, 0.6)
      : { r: 255, g: 255, b: 255 };
  }

  private emitSnowmanPowder(amount: number, dirSign = 0) {
    for (let i = 0; i < amount; i++) {
      if (this.puffs.length >= 340) break;
      const spreadX = (Math.random() - 0.5) * 26 * this.d * this.snowmanSize;
      this.puffs.push({
        x: this.snowmanX + spreadX,
        y: this.snowmanY - (1 + Math.random() * 5) * this.d,
        vx: -dirSign * (25 + Math.random() * 48) * this.d + (Math.random() - 0.5) * 26 * this.d,
        vy: -(20 + Math.random() * 46) * this.d,
        maxLife: 0.45 + Math.random() * 0.35,
        r: (1.1 + Math.random() * 1.7) * this.d,
        big: i % 3 === 0,
        life: 0,
      });
    }
  }

  public pointerDown(x: number, y: number) {
    this.audio.unlock();
    this.touchActive = true;
    this.touchX = x;
    this.touchY = y;
    this.tapStalactite(x, y);

    // Check if grabbing the snowman to drag freely anywhere on screen
    const sx = this.snowmanX;
    const baseSnowY = this.snowmanY - this.snowmanJumpY;
    if (
      this.snowmanOn &&
      !this.collapsed &&
      !this.standingUp &&
      this.snowmanScale > 0.5 &&
      Math.abs(x - sx) < 38 * this.d * this.snowmanSize &&
      y <= baseSnowY + 14 * this.d &&
      y >= baseSnowY - 84 * this.d * this.snowmanSize
    ) {
      this.draggingSnowman = true;
      this.dragStartX = x;
      this.dragLastX = x;
      this.dragLastY = y;
      this.dragOffsetX = sx - x;
      this.dragOffsetY = baseSnowY - y;
      this.dragLastTimeMs = performance.now();
      this.dragMovedDist = 0;
      this.dragTiltTarget = 0;
      this.snowmanVx = 0;
      this.snowmanJumpVy = 0;
      this.breakOnLand = false;
      this.rollAngle = 0;
      this.burst(x, y);
      return;
    }

    // Check if grabbing an elf to lift/wiggle or tap
    for (let i = this.elves.length - 1; i >= 0; i--) {
      const e = this.elves[i];
      const gy = this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0);
      const hitHalfW = 22 * this.d * e.size;
      const hitH = 54 * this.d * e.size;
      if (Math.abs(x - e.x) <= hitHalfW && y <= gy + 12 * this.d && y >= gy - hitH) {
        this.draggingElf = e;
        e.dragging = true;
        e.dragOffsetX = e.x - x;
        e.dragOffsetY = gy - y;
        e.jumpVy = 0;
        e.wigglePhase = e.stridePhase;
        this.elfDragMoved = 0;
        this.elfDragLastX = x;
        this.elfDragLastY = y;
        this.emitSnowBurstAt(e.x, gy - 12 * this.d * e.size, 6, 65 * this.d);
        return;
      }
    }

    // Check if grabbing an elf-built snowman to slide & lean it
    if (this.snowmanOn) {
      for (let i = this.elfSnowmen.length - 1; i >= 0; i--) {
        const m = this.elfSnowmen[i];
        if (m.endMode !== 0) continue;
        const mgy = this.h - 4 * this.d - this.pileAt(m.x);
        if (
          Math.abs(x - m.x) < 38 * this.d * this.snowmanSize &&
          y <= mgy + 14 * this.d &&
          y >= mgy - 84 * this.d * this.snowmanSize
        ) {
          this.draggingElfSnowman = m;
          this.elfSmDragOffsetX = m.x - x;
          this.elfSmDragLastX = x;
          this.elfSmDragLastTime = performance.now();
          this.elfSmDragTiltTarget = 0;
          this.elfSmDragTrailAcc = 0;
          m.vx = 0;
          this.burst(x, y);
          return;
        }
      }
    }

    this.handleTap(x, y);
  }

  public pointerMove(x: number, y: number) {
    this.touchX = x;
    this.touchY = y;
    if (!this.touchActive) return;

    if (this.draggingElf) {
      const e = this.draggingElf;
      const dx = x - this.elfDragLastX;
      const dy = y - this.elfDragLastY;
      this.elfDragMoved += Math.hypot(dx, dy);
      this.elfDragLastX = x;
      this.elfDragLastY = y;

      const margin = 20 * this.d * e.size;
      e.x = Math.max(margin, Math.min(this.w - margin, x + (e.dragOffsetX ?? 0)));
      const groundY = this.h - 4 * this.d - this.pileAt(e.x);
      const minBaseY = 58 * this.d * e.size;
      const targetBaseY = Math.max(minBaseY, Math.min(groundY, y + (e.dragOffsetY ?? 0)));
      e.jumpY = Math.max(0, groundY - targetBaseY);
      e.jumpVy = 0;
      if (Math.abs(dx) > 1.5 * this.d) {
        e.dir = dx >= 0 ? 1 : -1;
      }
      return;
    }

    if (this.draggingSnowman) {
      const now = performance.now();
      const dtMove = Math.max(0.008, (now - this.dragLastTimeMs) / 1000);
      const dx = x - this.dragLastX;
      const dy = y - this.dragLastY;
      this.dragMovedDist += Math.hypot(dx, dy);

      const lim = 28 * this.d * this.snowmanSize;
      this.snowmanX = Math.max(lim, Math.min(this.w - lim, x + this.dragOffsetX));

      const groundY = this.h - 4 * this.d - this.pileAt(this.snowmanX);
      this.snowmanY = groundY;
      const minBaseY = 76 * this.d * this.snowmanSize;
      const targetBaseY = Math.max(minBaseY, Math.min(groundY, y + this.dragOffsetY));
      this.snowmanJumpY = Math.max(0, groundY - targetBaseY);
      this.snowmanJumpVy = 0;

      // Keep snowman upright and lean slightly in the direction of drag movement
      this.rollAngle = 0;
      this.snowmanVx = 0;
      const pullVx = dx / dtMove;
      this.dragTiltTarget = Math.max(-12, Math.min(12, pullVx / (36 * this.d)));

      this.dragTrailAcc += Math.hypot(dx, dy);
      if (this.dragTrailAcc >= 7 * this.d && this.snowmanJumpY < 10 * this.d) {
        this.dragTrailAcc = 0;
        this.emitSnowmanPowder(2, Math.sign(dx));
      }
      this.dragLastX = x;
      this.dragLastY = y;
      this.dragLastTimeMs = now;
      return;
    }

    if (this.draggingElfSnowman) {
      const m = this.draggingElfSnowman;
      const now = performance.now();
      const dtMove = Math.max(0.008, (now - this.elfSmDragLastTime) / 1000);
      const dx = x - this.elfSmDragLastX;
      const lim = 28 * this.d * this.snowmanSize;
      m.x = Math.max(lim, Math.min(this.w - lim, x + this.elfSmDragOffsetX));
      m.vx = 0;
      const pullVx = dx / dtMove;
      this.elfSmDragTiltTarget = Math.max(-14, Math.min(14, pullVx / (32 * this.d)));
      m.lean += (this.elfSmDragTiltTarget - m.lean) * 0.45;
      this.elfSmDragTrailAcc += Math.abs(dx);
      if (this.elfSmDragTrailAcc >= 7 * this.d) {
        this.elfSmDragTrailAcc = 0;
        const mgy = this.h - 4 * this.d - this.pileAt(m.x);
        this.emitSnowBurstAt(m.x - Math.sign(dx) * 8 * this.d, mgy - 4 * this.d, 2, 48 * this.d);
      }
      this.elfSmDragLastX = x;
      this.elfSmDragLastTime = now;
      return;
    }

    this.tapStalactite(x, y);
  }

  public pointerUp() {
    this.touchActive = false;
    if (this.draggingElfSnowman) {
      this.draggingElfSnowman = null;
      this.elfSmDragTiltTarget = 0;
      return;
    }
    if (this.draggingElf) {
      const e = this.draggingElf;
      this.draggingElf = null;
      e.dragging = false;
      if (this.elfDragMoved <= 10 * this.d) {
        this.triggerElfTap(e, this.touchX, this.touchY);
      } else {
        // Gentle drop back down onto the snow
        e.jumpVy = Math.min(0, e.jumpVy ?? 0);
        if ((e.jumpY ?? 0) > 22 * this.d) {
          this.audio.playElfGiggle();
          this.emitFunPopups(e.x, this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0) - 34 * this.d * e.size, 3);
        }
      }
      return;
    }
    if (this.draggingSnowman) {
      this.draggingSnowman = false;
      this.dragTiltTarget = 0;
      this.rollAngle = 0;
      this.snowmanVx = 0;
      const now = performance.now();
      const currentBaseY = this.snowmanY - this.snowmanJumpY;
      if (this.dragMovedDist <= 7 * this.d && this.snowmanJumpY < 8 * this.d) {
        if (now - this.lastSnowmanTapMs < 360) {
          // Double-tap -> joyful bounce hop!
          this.lastSnowmanTapMs = 0;
          this.breakOnLand = false;
          this.snowmanJumpVy = Math.max(this.snowmanJumpVy, 265 * this.d);
          this.wobbleV = (Math.random() < 0.5 ? 1 : -1) * 145;
          this.emitSnowmanPowder(6, 0);
        } else {
          this.lastSnowmanTapMs = now;
          this.wobbleV = this.dragStartX < this.snowmanX ? 220 : -220;
        }
      } else {
        this.lastSnowmanTapMs = 0;
        if (this.snowmanJumpY > 2 * this.d) {
          this.breakOnLand = currentBaseY < this.h * 0.5;
          this.snowmanJumpVy = Math.min(0, this.snowmanJumpVy);
        } else {
          this.breakOnLand = false;
          this.snowmanJumpY = 0;
          this.snowmanJumpVy = 0;
        }
      }
    }
  }

  private collapseSnowman(impactSpeed = 0, dirHint = 0) {
    this.collapsed = true;
    this.standingUp = false;
    this.collapseP = 0;
    this.collapseWait = 0;
    if (this.snowmanOn && this.w > 0) {
      const sx = this.snowmanX;
      const gy = this.snowmanY;
      const sc = Math.max(0.5, this.snowmanScale * this.snowmanSize);
      const energy = 1 + Math.min(0.85, impactSpeed / Math.max(1, 950 * this.d));

      // 3 snowball zones (bottom, torso, head) for spatially accurate shattering
      const zones = [
        { cy: gy - 15 * this.d * sc, rad: 17 * this.d * sc },
        { cy: gy - 39.5 * this.d * sc, rad: 12.5 * this.d * sc },
        { cy: gy - 57 * this.d * sc, rad: 9 * this.d * sc },
      ];

      // 1. Ground-skimming & volumetric snow powder mist clouds ("nuage de poudreuse")
      for (let i = 0; i < 20; i++) {
        if (this.snowmanDebris.length >= 260) break;
        const side = dirHint !== 0 ? (Math.random() < 0.72 ? Math.sign(dirHint) : -Math.sign(dirHint)) : i % 2 === 0 ? 1 : -1;
        const isGroundWave = i < 10;
        const originY = isGroundWave
          ? gy - (2 + Math.random() * 14) * this.d * sc
          : gy - (16 + Math.random() * 44) * this.d * sc;
        this.snowmanDebris.push({
          x: sx + (Math.random() - 0.5) * 24 * this.d * sc,
          y: originY,
          vx: side * (isGroundWave ? 42 + Math.random() * 98 : 18 + Math.random() * 68) * this.d * energy + dirHint * 30 * this.d,
          vy: isGroundWave ? -(8 + Math.random() * 34) * this.d * energy : -(22 + Math.random() * 78) * this.d * energy,
          r: (isGroundWave ? 9 + Math.random() * 9 : 7 + Math.random() * 8) * this.d * sc,
          kind: 'mist',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 1.4,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.65,
          alpha: isGroundWave ? 0.44 + Math.random() * 0.2 : 0.34 + Math.random() * 0.2,
          stretch: 1.25 + Math.random() * 0.45,
          seed: Math.random() * 10,
          bounced: false,
          settled: false,
        });
      }

      // 2. Fine airborne snow powder grains bursting from all 3 snowballs
      for (let i = 0; i < 76; i++) {
        if (this.snowmanDebris.length >= 260) break;
        const zone = zones[i % zones.length];
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * zone.rad * 0.85;
        const px = sx + Math.cos(ang) * dist;
        const py = zone.cy + Math.sin(ang) * dist * 0.75;
        const outDir = Math.sign(px - sx) || (i % 2 === 0 ? 1 : -1);
        const horizSpeed = (28 + Math.random() * 145) * this.d * energy;
        this.snowmanDebris.push({
          x: px,
          y: py,
          vx: outDir * horizSpeed + dirHint * (45 + Math.random() * 65) * this.d + (Math.random() - 0.5) * 40 * this.d,
          vy: -(30 + Math.random() * 185) * this.d * energy,
          r: (0.85 + Math.random() * 1.95) * this.d * Math.max(0.75, sc),
          kind: 'powder',
          rot: 0,
          vrot: 0,
          life: 0,
          maxLife: 0.95 + Math.random() * 1.15,
          alpha: 0.62 + Math.random() * 0.35,
          stretch: 1,
          seed: Math.random() * 20,
          bounced: false,
          settled: false,
        });
      }

      // 3. Irregular compacted snow clumps that arc, bounce once softly, and settle on the ground pile
      for (let i = 0; i < 24; i++) {
        if (this.snowmanDebris.length >= 260) break;
        const zone = zones[i % zones.length];
        const side = dirHint !== 0 && Math.random() < 0.7 ? Math.sign(dirHint) : i % 2 === 0 ? 1 : -1;
        this.snowmanDebris.push({
          x: sx + (Math.random() - 0.5) * zone.rad * 1.1,
          y: zone.cy + (Math.random() - 0.5) * zone.rad * 0.7,
          vx: side * (24 + Math.random() * 96) * this.d * energy + dirHint * 40 * this.d,
          vy: -(55 + Math.random() * 165) * this.d * energy,
          r: (2.2 + Math.random() * 3.6) * this.d * Math.max(0.72, sc),
          kind: 'clump',
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
          life: 0,
          maxLife: 2.0 + Math.random() * 0.6,
          alpha: 0.96,
          stretch: 0.72 + Math.random() * 0.45,
          seed: Math.random() * 10,
          bounced: false,
          settled: false,
        });
      }
    }
  }

  private onShake() {
    this.dropRandomIcicles(2);
    if (this.ledgeOn) {
      const hw = this.iconSize * 0.5 * 0.95;
      for (let i = 0; i < this.ledge.length; i++) {
        if (this.ledge[i] > 0.6 * this.d && !this.ledgeDisabled.has(i)) {
          this.ledge[i] *= 0.45;
          const [px, py] = this.ledgePos(i);
          for (const side of [-1, 1]) {
            if (this.chunks.length < 460) {
              this.chunks.push({
                x: px + side * hw * (0.5 + Math.random() * 0.5),
                y: py - Math.random() * 4 * this.d,
                vx: side * (22 + Math.random() * 48) * this.d,
                vy: (-18 + Math.random() * 32) * this.d,
                r: (1.2 + Math.random() * 1.9) * this.d,
                powder: true,
                alpha: 0.72,
                wisp: 1.5,
                phase: Math.random() * Math.PI * 2,
              });
            }
          }
        }
      }
    }
    if (this.snowmanScale >= 0.9 && !this.collapsed && !this.standingUp) {
      this.collapseSnowman();
    }
  }

  private launchGiftFirework(gift: Gift) {
    const cx = gift.x;
    const cy = gift.y - gift.size * 0.5;
    this.audio.playFireworkLaunch();

    // Open gift box + spinning lid flying off
    this.giftOpenBoxes.push({
      x: gift.x,
      y: gift.y,
      size: gift.size,
      styleIdx: gift.styleIdx,
      body: gift.body,
      ribbon: gift.ribbon,
      lidX: gift.x,
      lidY: gift.y - gift.size * 0.92,
      lidVx: (Math.random() - 0.5) * 95 * this.d,
      lidVy: -(180 + Math.random() * 85) * this.d,
      lidRot: (Math.random() - 0.5) * 0.3,
      lidVrot: (Math.random() < 0.5 ? -1 : 1) * (6.5 + Math.random() * 5.5),
      life: 0,
      maxLife: 0.85,
    });

    // Ground-level sparkler fountain erupting out of the opened gift
    const goldRgb = parseHex('#FFD97D');
    const ribbonRgb = parseHex(gift.ribbon);
    for (let i = 0; i < 22; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.62;
      const spd = (120 + Math.random() * 210) * this.d;
      const useRibbon = i % 4 === 0;
      const col = useRibbon ? gift.ribbon : '#FFE399';
      this.fireworkSparks.push({
        x: cx + (Math.random() - 0.5) * gift.size * 0.35,
        y: gift.y - gift.size * 0.82,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        trail: [{ x: cx, y: gift.y - gift.size * 0.82 }],
        trailAcc: 0,
        r: (1.3 + Math.random() * 1.4) * this.d,
        color: col,
        rgb: useRibbon ? ribbonRgb : goldRgb,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.28,
        drag: 1.7,
        gravity: 340 * this.d,
        twinkleOffset: Math.random() * 12,
        kind: 'fountain',
      });
    }

    // Small puff of launch smoke at the open gift
    for (let k = 0; k < 3; k++) {
      this.fireworkSmoke.push({
        x: cx + (Math.random() - 0.5) * 8 * this.d,
        y: gift.y - gift.size * 0.9,
        vx: (Math.random() - 0.5) * 26 * this.d,
        vy: -(24 + Math.random() * 26) * this.d,
        r: (6 + Math.random() * 5) * this.d,
        grow: 18 * this.d,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45,
        alpha: 0.22,
        tint: goldRgb,
      });
    }

    // Launch 1 primary mortar shell (plus frequent twin companion shell for richer sky)
    const shellCount = Math.random() < 0.48 ? 2 : 1;
    for (let s = 0; s < shellCount; s++) {
      const style = FIREWORK_STYLES[Math.floor(Math.random() * FIREWORK_STYLES.length)];
      const pal = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
      const primaryColor =
        s === 0 && style === 'willow'
          ? '#FFD670'
          : s === 0 && Math.random() < 0.35
            ? gift.body
            : pal[0];
      const secondaryColor =
        s === 0 && Math.random() < 0.35 ? gift.ribbon : pal[1];

      const startY = gift.y - gift.size * 0.85;
      const minTargetY = 48 * this.d;
      const maxTargetY = Math.max(minTargetY + 20 * this.d, startY - 125 * this.d);
      const targetY = Math.min(
        maxTargetY,
        Math.max(minTargetY, this.h * (s === 0 ? 0.14 + Math.random() * 0.22 : 0.18 + Math.random() * 0.24))
      );
      const spreadX = (s === 0 ? (Math.random() - 0.5) * 76 : (s === 1 ? 1 : -1) * (48 + Math.random() * 55)) * this.d;
      const targetX = Math.max(36 * this.d, Math.min(this.w - 36 * this.d, cx + spreadX));
      const flightTime = (s === 0 ? 0.56 : 0.68) + Math.random() * 0.22;
      const gRocket = 240 * this.d;
      const vx0 = (targetX - cx) / flightTime;
      const vy0 = (targetY - startY - 0.5 * gRocket * flightTime * flightTime) / flightTime;

      this.fireworkRockets.push({
        x: cx,
        y: startY,
        vx: vx0,
        vy: vy0,
        gravity: gRocket,
        trail: [{ x: cx, y: startY }],
        trailAcc: 0,
        color: primaryColor,
        secondaryColor,
        style,
        life: 0,
        flightTime,
        smokeAcc: 0,
        sparkAcc: 0,
      });
    }
  }

  private detonateFirework(
    cx: number,
    cy: number,
    primaryColor: string,
    secondaryColor: string,
    style: FireworkStyle
  ) {
    this.audio.playFireworkBurst(style === 'crackle' || style === 'chrysanthemum');
    this.vibrateFirework(style);

    const primaryRgb = parseHex(primaryColor);
    const secondaryRgb = parseHex(secondaryColor);
    const goldRgb = parseHex('#FFD97D');
    const emberRgb = parseHex('#FF8A3D');

    this.fireworkFlashes.push({
      x: cx,
      y: cy,
      maxR: (style === 'willow' || style === 'rainbow' ? 128 : 108) * this.d,
      shockMaxR: 152 * this.d,
      life: 0,
      maxLife: 0.48,
      rgb: primaryRgb,
      groundGlow: true,
    });

    // Lit volumetric smoke clouds expanding from burst core
    const breeze = (Math.sin(this.t * 0.45) * 14 + this.tilt * 22) * this.d;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + Math.random() * 0.5;
      const spd = (12 + Math.random() * 28) * this.d;
      this.fireworkSmoke.push({
        x: cx + Math.cos(ang) * 6 * this.d,
        y: cy + Math.sin(ang) * 6 * this.d,
        vx: Math.cos(ang) * spd + breeze * 0.35,
        vy: Math.sin(ang) * spd - 8 * this.d,
        r: (14 + Math.random() * 14) * this.d,
        grow: (16 + Math.random() * 10) * this.d,
        life: 0,
        maxLife: 1.5 + Math.random() * 0.85,
        alpha: 0.16 + Math.random() * 0.08,
        tint: primaryRgb,
      });
    }

    if (style === 'chrysanthemum') {
      const outerCount = 58;
      for (let i = 0; i < outerCount; i++) {
        const ang = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
        const shellScale = 0.84 + Math.random() * 0.3;
        const spd = (175 + Math.random() * 85) * this.d * shellScale;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.8 + Math.random() * 1.4) * this.d,
          color: primaryColor,
          rgb: primaryRgb,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.4,
          drag: 2.05,
          gravity: 138 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
      // Inner contrasting pistil
      const innerCount = 24;
      for (let i = 0; i < innerCount; i++) {
        const ang = (i / innerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const spd = (82 + Math.random() * 44) * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.5 + Math.random() * 1.1) * this.d,
          color: secondaryColor,
          rgb: secondaryRgb,
          life: 0,
          maxLife: 0.78 + Math.random() * 0.26,
          drag: 2.25,
          gravity: 120 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
        });
      }
    } else if (style === 'willow') {
      const count = 48;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const spd = (115 + Math.random() * 115) * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 16 * this.d,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.9 + Math.random() * 1.3) * this.d,
          color: '#FFD97D',
          rgb: goldRgb,
          life: 0,
          maxLife: 1.55 + Math.random() * 0.55,
          drag: 1.38,
          gravity: 168 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'willow',
          emberAcc: 0,
        });
      }
    } else if (style === 'crackle') {
      const count = 42;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const spd = (135 + Math.random() * 115) * this.d;
        const useSec = i % 3 === 0;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.8 + Math.random() * 1.3) * this.d,
          color: useSec ? secondaryColor : primaryColor,
          rgb: useSec ? secondaryRgb : primaryRgb,
          life: 0,
          maxLife: 0.72 + Math.random() * 0.24,
          drag: 2.0,
          gravity: 140 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'crackle',
          splitDone: false,
          splitTime: 0.44 + Math.random() * 0.22,
          strobeFreq: 38 + Math.random() * 20,
        });
      }
    } else if (style === 'ring') {
      // Tilted 3D ring projected onto 2D
      const ringCount = 36;
      const tilt = 0.45 + Math.random() * 0.35;
      const roll = (Math.random() - 0.5) * 1.1;
      const cosR = Math.cos(roll);
      const sinR = Math.sin(roll);
      const baseSpd = 195 * this.d;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const rx = Math.cos(a) * baseSpd;
        const ry = Math.sin(a) * baseSpd * tilt;
        const vx = rx * cosR - ry * sinR + (Math.random() - 0.5) * 12 * this.d;
        const vy = rx * sinR + ry * cosR + (Math.random() - 0.5) * 12 * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx,
          vy,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.0 + Math.random() * 0.9) * this.d,
          color: primaryColor,
          rgb: primaryRgb,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.28,
          drag: 1.95,
          gravity: 125 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + Math.random() * 0.25;
        const spd = (65 + Math.random() * 48) * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.5 + Math.random() * 1.0) * this.d,
          color: secondaryColor,
          rgb: secondaryRgb,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.25,
          drag: 2.1,
          gravity: 118 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
        });
      }
      // Second perpendicular Saturn inner ring!
      const ring2Count = 26;
      const roll2 = roll + Math.PI * 0.5;
      const cosR2 = Math.cos(roll2);
      const sinR2 = Math.sin(roll2);
      const baseSpd2 = 132 * this.d;
      for (let i = 0; i < ring2Count; i++) {
        const a = (i / ring2Count) * Math.PI * 2;
        const rx = Math.cos(a) * baseSpd2;
        const ry = Math.sin(a) * baseSpd2 * 0.48;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: rx * cosR2 - ry * sinR2,
          vy: rx * sinR2 + ry * cosR2,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.7 + Math.random() * 0.8) * this.d,
          color: secondaryColor,
          rgb: secondaryRgb,
          life: 0,
          maxLife: 0.92 + Math.random() * 0.25,
          drag: 1.98,
          gravity: 122 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
    } else if (style === 'palm') {
      // Majestic golden/colorful palm fronds sweeping out and cascading gracefully
      const fronds = 10;
      for (let f = 0; f < fronds; f++) {
        const ang = (f / fronds) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        for (let k = 0; k < 5; k++) {
          const spd = (120 + k * 28 + Math.random() * 18) * this.d;
          const useSec = k >= 3;
          this.fireworkSparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 28 * this.d,
            trail: [{ x: cx, y: cy }],
            trailAcc: 0,
            r: (2.8 - k * 0.28) * this.d,
            color: useSec ? secondaryColor : primaryColor,
            rgb: useSec ? secondaryRgb : primaryRgb,
            life: 0,
            maxLife: 1.42 + k * 0.08 + Math.random() * 0.2,
            drag: 1.32,
            gravity: 175 * this.d,
            twinkleOffset: Math.random() * 12,
            kind: 'willow',
            emberAcc: 0,
          });
        }
      }
    } else if (style === 'strobe') {
      // High-energy glittering multi-color strobe bouquet
      const count = 64;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (75 + Math.random() * 195) * this.d;
        const colHex =
          i % 3 === 0 ? primaryColor : i % 3 === 1 ? secondaryColor : FIREWORK_COLORS[i % FIREWORK_COLORS.length];
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.0 + Math.random() * 1.4) * this.d,
          color: colHex,
          rgb: parseHex(colHex),
          life: 0,
          maxLife: 1.15 + Math.random() * 0.55,
          drag: 2.15,
          gravity: 112 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'crackle',
          splitDone: true,
          strobeFreq: 26 + Math.random() * 28,
        });
      }
    } else if (style === 'rainbow') {
      // Full-spectrum rainbow peony with white-hot core
      const outerCount = 68;
      for (let i = 0; i < outerCount; i++) {
        const ang = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
        const spd = (165 + Math.random() * 88) * this.d;
        const colHex = FIREWORK_COLORS[i % FIREWORK_COLORS.length];
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.1 + Math.random() * 1.2) * this.d,
          color: colHex,
          rgb: parseHex(colHex),
          life: 0,
          maxLife: 1.18 + Math.random() * 0.42,
          drag: 1.98,
          gravity: 132 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
      const whiteRgb = parseHex('#FFFFFF');
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2;
        const spd = (72 + Math.random() * 34) * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.7 + Math.random() * 0.9) * this.d,
          color: '#FFFFFF',
          rgb: whiteRgb,
          life: 0,
          maxLife: 0.72 + Math.random() * 0.25,
          drag: 2.25,
          gravity: 115 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
        });
      }
    } else if (style === 'heart') {
      // Parametric luminous heart burst with soft rose/white inner shimmer
      const count = 58;
      const scale = 12.2 * this.d;
      const heartColor = Math.random() < 0.5 ? '#FF2A6D' : primaryColor;
      const heartRgb = parseHex(heartColor);
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(th), 3);
        const hy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th));
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: hx * scale,
          vy: hy * scale,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.3 + Math.random() * 0.9) * this.d,
          color: heartColor,
          rgb: heartRgb,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.35,
          drag: 2.05,
          gravity: 88 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
      const whiteRgb = parseHex('#FFE8F0');
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = (35 + Math.random() * 55) * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (1.5 + Math.random() * 0.8) * this.d,
          color: '#FFE8F0',
          rgb: whiteRgb,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.28,
          drag: 2.2,
          gravity: 82 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
        });
      }
    } else if (style === 'star') {
      // Crisp 5-pointed star radiating outward
      const points = 5;
      const total = 60;
      const rot0 = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.35;
      for (let i = 0; i < total; i++) {
        const f = i / total;
        const seg = f * points;
        const segIdx = Math.floor(seg);
        const segT = seg - segIdx;
        const a0 = rot0 + (segIdx / points) * Math.PI * 2;
        const aMid = rot0 + ((segIdx + 0.5) / points) * Math.PI * 2;
        const a1 = rot0 + ((segIdx + 1) / points) * Math.PI * 2;
        const rOuter = 215 * this.d;
        const rInner = 88 * this.d;
        const ax = segT < 0.5 ? Math.cos(a0) * rOuter : Math.cos(aMid) * rInner;
        const ay = segT < 0.5 ? Math.sin(a0) * rOuter : Math.sin(aMid) * rInner;
        const bx = segT < 0.5 ? Math.cos(aMid) * rInner : Math.cos(a1) * rOuter;
        const by = segT < 0.5 ? Math.sin(aMid) * rInner : Math.sin(a1) * rOuter;
        const u = segT < 0.5 ? segT * 2 : (segT - 0.5) * 2;
        const vx = ax + (bx - ax) * u;
        const vy = ay + (by - ay) * u;
        const tipSpark = Math.abs(segT) < 0.08 || Math.abs(segT - 1) < 0.08;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx,
          vy,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (tipSpark ? 2.9 : 2.0) * this.d,
          color: tipSpark ? '#FFFFFF' : primaryColor,
          rgb: tipSpark ? parseHex('#FFFFFF') : primaryRgb,
          life: 0,
          maxLife: 1.2 + Math.random() * 0.3,
          drag: 2.02,
          gravity: 96 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
    } else if (style === 'spiral') {
      // Triple-arm galactic spiral with smooth hue transition
      const arms = 3;
      const perArm = 22;
      for (let arm = 0; arm < arms; arm++) {
        const baseA = (arm / arms) * Math.PI * 2;
        for (let k = 0; k < perArm; k++) {
          const frac = k / (perArm - 1);
          const ang = baseA + frac * Math.PI * 2.15;
          const spd = (48 + frac * 198) * this.d;
          const colHex = FIREWORK_COLORS[(k + arm * 4) % FIREWORK_COLORS.length];
          this.fireworkSparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            trail: [{ x: cx, y: cy }],
            trailAcc: 0,
            r: (1.6 + frac * 1.4) * this.d,
            color: colHex,
            rgb: parseHex(colHex),
            life: 0,
            maxLife: 1.05 + frac * 0.55,
            drag: 1.85,
            gravity: 108 * this.d,
            twinkleOffset: Math.random() * 12,
            kind: 'star',
            emberAcc: 0,
          });
        }
      }
    } else if (style === 'kamuro') {
      // Ultra-dense golden/champagne cascading brocade canopy
      const kamuroColors = ['#FFF1B8', '#FFD670', '#F59E0B', '#FDE68A'];
      const count = 78;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
        const spd = (95 + Math.random() * 155) * this.d;
        const colHex = kamuroColors[i % kamuroColors.length];
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 22 * this.d,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.0 + Math.random() * 1.3) * this.d,
          color: colHex,
          rgb: parseHex(colHex),
          life: 0,
          maxLife: 1.75 + Math.random() * 0.65,
          drag: 1.35,
          gravity: 158 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'willow',
          emberAcc: 0,
        });
      }
    } else if (style === 'butterfly') {
      // Symmetrical dual-wing butterfly burst in vivid dual-tone palette
      const count = 64;
      const scale = 68 * this.d;
      for (let i = 0; i < count; i++) {
        const th = (i / count) * Math.PI * 2;
        const r = Math.exp(Math.cos(th)) - 2 * Math.cos(4 * th) - Math.pow(Math.sin(th / 12), 5);
        const vx = Math.sin(th) * r * scale;
        const vy = -Math.cos(th) * r * scale;
        const useSec = Math.abs(Math.sin(th)) > 0.65;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx,
          vy,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.1 + Math.random() * 0.9) * this.d,
          color: useSec ? secondaryColor : primaryColor,
          rgb: useSec ? secondaryRgb : primaryRgb,
          life: 0,
          maxLife: 1.25 + Math.random() * 0.35,
          drag: 2.04,
          gravity: 90 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'star',
          emberAcc: 0,
        });
      }
    } else if (style === 'snowflake') {
      // Crisp 6-branch crystalline winter snowflake
      const branches = 6;
      const iceHex = ['#FFFFFF', '#BAE6FD', '#38BDF8'];
      for (let b = 0; b < branches; b++) {
        const ang = (b / branches) * Math.PI * 2 - Math.PI * 0.5;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        for (let k = 1; k <= 7; k++) {
          const dist = k * 31 * this.d;
          const colHex = iceHex[k % iceHex.length];
          this.fireworkSparks.push({
            x: cx,
            y: cy,
            vx: cosA * dist,
            vy: sinA * dist,
            trail: [{ x: cx, y: cy }],
            trailAcc: 0,
            r: (k === 7 ? 2.8 : 1.9) * this.d,
            color: colHex,
            rgb: parseHex(colHex),
            life: 0,
            maxLife: 1.28 + Math.random() * 0.28,
            drag: 2.02,
            gravity: 78 * this.d,
            twinkleOffset: Math.random() * 12,
            kind: 'star',
            emberAcc: 0,
          });
          // Delicate side crystal barbs at k=3 and k=5
          if (k === 3 || k === 5) {
            const barbLen = k === 3 ? 42 * this.d : 34 * this.d;
            for (const sgn of [-1, 1]) {
              const ba = ang + sgn * 0.95;
              this.fireworkSparks.push({
                x: cx,
                y: cy,
                vx: cosA * dist + Math.cos(ba) * barbLen,
                vy: sinA * dist + Math.sin(ba) * barbLen,
                trail: [{ x: cx, y: cy }],
                trailAcc: 0,
                r: 1.7 * this.d,
                color: '#E0F7FF',
                rgb: parseHex('#E0F7FF'),
                life: 0,
                maxLife: 1.18 + Math.random() * 0.25,
                drag: 2.05,
                gravity: 78 * this.d,
                twinkleOffset: Math.random() * 12,
                kind: 'star',
              });
            }
          }
        }
      }
    } else {
      // Crossette: heavy primary comets that split cleanly in mid-air
      const count = 12;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const spd = (170 + Math.random() * 45) * this.d;
        this.fireworkSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          trail: [{ x: cx, y: cy }],
          trailAcc: 0,
          r: (2.6 + Math.random() * 0.9) * this.d,
          color: primaryColor,
          rgb: primaryRgb,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.18,
          drag: 1.55,
          gravity: 135 * this.d,
          twinkleOffset: Math.random() * 12,
          kind: 'crossette',
          splitDone: false,
          splitTime: 0.36 + Math.random() * 0.1,
          emberAcc: 0,
        });
      }
    }

    // Fine glowing core embers
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (25 + Math.random() * 65) * this.d;
      this.fireworkSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        trail: [{ x: cx, y: cy }],
        trailAcc: 0,
        r: (1.0 + Math.random() * 1.0) * this.d,
        color: '#FF9E54',
        rgb: emberRgb,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4,
        drag: 2.8,
        gravity: 95 * this.d,
        twinkleOffset: Math.random() * 12,
        kind: 'ember',
      });
    }
  }

  private bellAnchor(): { ax: number; ay: number; cordLen: number; bx: number; by: number } {
    const marginX = 24 * this.d;
    const usableW = Math.max(20 * this.d, this.w - 2 * marginX);
    const ax = marginX + usableW * (this.bellX / 100);
    const ay = Math.max(0, Math.min(Math.max(0, this.h - 56 * this.d), this.h * (this.bellY / 100)));
    const maxCord = Math.max(18 * this.d, this.h * 0.55);
    const rawCord = 14 * this.d + (maxCord - 14 * this.d) * Math.pow(this.bellCord / 100, 1.35);
    const cordLen = Math.min(rawCord, Math.max(12 * this.d, this.h - ay - 42 * this.d));
    const tipX = ax - Math.sin(this.bellAngle * 0.35) * Math.min(14 * this.d, cordLen * 0.14);
    const bellMidDist = 18 * this.d;
    const bx = tipX - Math.sin(this.bellAngle) * bellMidDist;
    const by = ay + cordLen + Math.cos(this.bellAngle) * bellMidDist;
    return { ax, ay, cordLen, bx, by };
  }

  private vibratePattern(pattern: number | number[]) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const scale = (30 + this.vibDurationPct * 2) / 100;
        const scaled = Array.isArray(pattern)
          ? pattern.map((ms, idx) =>
              idx % 2 === 0
                ? Math.max(12, Math.round(ms * scale))
                : Math.max(15, Math.round(ms * (0.65 + 0.35 * scale)))
            )
          : Math.max(12, Math.round(pattern * scale));
        navigator.vibrate(scaled);
      }
    } catch {
      // ignore unsupported vibration API
    }
  }

  private vibrateBell() {
    if (!this.vibBellOn) return;
    this.vibratePattern([140, 55, 95, 55, 65]);
  }

  private vibrateFirework(style: FireworkStyle) {
    if (!this.vibFireworkOn) return;
    if (style === 'crackle' || style === 'chrysanthemum') {
      this.vibratePattern([190, 45, 90, 40, 65, 35, 45]);
    } else {
      this.vibratePattern([220, 60, 110, 55, 60]);
    }
  }

  private ringBell() {
    this.audio.playBell(this.bellSound);
    this.bellRingTimer = 1.65;
    const impulseDir = this.bellAngle >= 0 ? -1 : 1;
    this.bellAngVel = impulseDir * 9.2;
    this.bellClapperVel = -impulseDir * 13.5;
    for (const bs of this.bellSnow) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 16 + Math.random() * 24;
      bs.vx += Math.cos(ang) * spd;
      bs.vy = -Math.abs(Math.sin(ang) * spd) - 10;
    }
    const { bx, by } = this.bellAnchor();
    for (let i = 0; i < 16; i++) {
      if (this.santaDust.length >= 520) break;
      const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.35;
      const spd = (18 + Math.random() * 42) * this.d;
      this.santaDust.push({
        x: bx + Math.cos(ang) * 10 * this.d,
        y: by + Math.sin(ang) * 10 * this.d,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8 * this.d,
        r: (0.7 + Math.random() * 1.1) * this.d,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        star: i % 3 === 0,
        hue: i % 3,
      });
    }
  }

  private handleTap(x: number, y: number) {
    // 0. Check hanging bell / bauble first
    if (this.bellOn) {
      const { bx, by } = this.bellAnchor();
      const bdx = x - bx;
      const bdy = y - by;
      const hitR = 48 * this.d;
      if (bdx * bdx + bdy * bdy <= hitR * hitR) {
        this.vibrateBell();
        this.ringBell();
        this.startSanta();
        this.burst(bx, by);
        return;
      }
    }

    // 1. Check gifts on the ground OR golden parachute gifts descending in mid-air
    for (let i = this.gifts.length - 1; i >= 0; i--) {
      const g = this.gifts[i];
      if (!g.landed && !g.parachute) continue;
      const cx = g.x;
      const cy = g.y - g.size * 0.5;
      const hitRadius = Math.max(24 * this.d, g.size * (g.parachute ? 1.85 : 1.4));
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        this.gifts.splice(i, 1);
        this.launchGiftFirework(g);
        if (g.golden) {
          // Mini bouquet of fireworks for golden parachute gifts
          this.launchGiftFirework({ ...g, x: Math.max(24 * this.d, cx - 34 * this.d) });
          this.launchGiftFirework({ ...g, x: Math.min(this.w - 24 * this.d, cx + 34 * this.d) });
          this.emitFunPopups(cx, cy - 10 * this.d, 10, true);
        }
        this.burst(cx, cy);
        return;
      }
    }

    // 1b. Check Santa sleigh & reindeer interactions!
    if (this.santaState !== 0) {
      const u = this.d * this.santaScale * this.santaDepth;
      const lx = ((x - this.santaX) * this.santaDir) / Math.max(0.1, u);
      const ly = (y - this.santaFeetY) / Math.max(0.1, u);
      if (ly >= -68 && ly <= 22) {
        if (lx >= -52 && lx <= 26) {
          // Tapped Santa!
          this.audio.playSantaHoHoHo();
          this.santaWaveTimer = 1.5;
          this.santaBubbleText = 'Ho Ho Ho !';
          this.santaBubbleTimer = 1.8;
          this.santaBubbleX = this.santaX;
          this.santaBubbleY = this.santaFeetY - 62 * u;
          this.emitFunPopups(this.santaX - this.santaDir * 6 * u, this.santaFeetY - 38 * u, 9, true);
          this.dropGift(false);
          this.burst(x, y);
          return;
        } else if (lx > 26 && lx <= 138) {
          // Tapped reindeer / Rudolph!
          this.audio.playReindeerTurbo();
          this.reindeerTurboTimer = 1.7;
          this.santaBubbleText = 'Turbo !';
          this.santaBubbleTimer = 1.3;
          this.santaBubbleX = this.santaX + this.santaDir * 72 * u;
          this.santaBubbleY = this.santaFeetY - 52 * u;
          this.emitFunPopups(this.santaX + this.santaDir * 88 * u, this.santaFeetY - 26 * u, 8, true);
          this.burst(x, y);
          return;
        }
      }
    }


    const nowTap = performance.now();
    if (nowTap - this.lastTapMs < 220) {
      this.burst(x, y);
      return;
    }
    this.lastTapMs = nowTap;

    const sx = this.snowmanX;
    const brokenTap =
      this.snowmanOn &&
      this.collapsed &&
      this.collapseP >= 0.7 &&
      this.snowmanScale > 0.3 &&
      Math.abs(x - sx) < 48 * this.d * this.snowmanSize &&
      y > this.snowmanY - 22 * this.d * this.snowmanSize &&
      y < this.snowmanY + 8 * this.d;

    if (brokenTap) {
      this.collapsed = false;
      this.standingUp = true;
      this.collapseWait = 0;
      this.snowmanScale = 1;
      this.snowmanVx = 0;
      this.rollAngle = 0;
      this.wobbleA = 0;
      this.wobbleV = 0;
    } else if (
      this.snowmanOn &&
      !this.collapsed &&
      !this.standingUp &&
      this.snowmanScale > 0.5 &&
      Math.abs(x - sx) < 30 * this.d * this.snowmanSize &&
      y < this.snowmanY &&
      y > this.snowmanY - 75 * this.d * this.snowmanSize
    ) {
      this.wobbleV = x < sx ? 220 : -220;
    } else if (this.tapPlowOn && y > this.h * 0.82 && !this.plowing) {
      this.startPlow();
    }

    this.burst(x, y);
  }

  private burst(x: number, y: number) {
    const rb = 110 * this.d;
    const rb2 = rb * rb;
    for (const f of this.flakes) {
      let dx = f.x - x;
      let dy = f.y - y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < rb2) {
        let dist = Math.sqrt(dist2);
        if (dist < 1) {
          dx = Math.random() - 0.5;
          dy = Math.random() - 0.5;
          dist = Math.max(Math.sqrt(dx * dx + dy * dy), 0.01);
        }
        const k = 1 - dist / rb;
        const speed = (250 + 450 * k) * this.d;
        f.pvx += (dx / dist) * speed;
        f.pvy += (dy / dist) * speed;
      }
    }
  }

  private emitSnowBurstAt(x: number, y: number, count: number, spreadSpeed: number) {
    for (let k = 0; k < count; k++) {
      if (this.puffs.length >= 340) break;
      const ang = (k / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spd = spreadSpeed * (0.45 + Math.random() * 0.85);
      this.puffs.push({
        x: x + Math.cos(ang) * 4 * this.d,
        y: y + Math.sin(ang) * 4 * this.d,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35 * this.d,
        maxLife: 0.42 + Math.random() * 0.34,
        r: (1.5 + Math.random() * 2.2) * this.d,
        big: k % 3 === 0,
        life: 0,
      });
    }
  }

  private emitFunPopups(x: number, y: number, count: number, preferStars = false) {
    const colors = ['#FDE68A', '#F9A8D4', '#FCA5A5', '#BAE6FD', '#FBBF24'];
    for (let k = 0; k < count; k++) {
      if (this.funPopups.length >= 48) this.funPopups.shift();
      const isStar = preferStars ? k % 3 !== 0 : k % 2 === 0;
      this.funPopups.push({
        x: x + (Math.random() - 0.5) * 26 * this.d,
        y: y + (Math.random() - 0.5) * 14 * this.d,
        vx: (Math.random() - 0.5) * 48 * this.d,
        vy: -(52 + Math.random() * 44) * this.d,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.5,
        kind: isStar ? 'star' : 'heart',
        color: isStar ? (k % 2 === 0 ? '#FDE68A' : '#FFFFFF') : colors[k % 3 === 0 ? 1 : 2],
        size: (5.2 + Math.random() * 3.8) * this.d,
        rot: (Math.random() - 0.5) * 0.6,
        vrot: (Math.random() - 0.5) * 3.2,
      });
    }
  }

  private triggerElfTap(e: ElfActor, tapX: number, tapY: number) {
    const gy = this.h - 4 * this.d - this.pileAt(e.x);
    // Joyful hop + 360° flip + speed boost
    e.jumpVy = 235 * this.d;
    e.flipTimer = 0.52;
    e.scurryTimer = 3.2;

    // Sparkles, hearts, snow powder & playful giggle SFX
    this.emitSnowBurstAt(e.x, gy - 16 * this.d * e.size, 10, 95 * this.d);
    this.emitFunPopups(e.x, gy - 36 * this.d * e.size, 6, false);
    this.audio.playElfGiggle();
    this.vibratePattern([28, 22, 24]);
    this.burst(e.x, gy - 20 * this.d * e.size);

    // Immediate snowball toss toward the glass near the tap!
    e.nextTargetX = Math.max(
      28 * this.d,
      Math.min(this.w - 28 * this.d, tapX + (Math.random() - 0.5) * 90 * this.d)
    );
    e.nextTargetY = Math.max(
      48 * this.d,
      Math.min(this.h * 0.68, tapY - 60 * this.d + (Math.random() - 0.5) * 60 * this.d)
    );
    this.throwElfSnowball(e);

    // Cycle action between snowball thrower (0) and mini-snowman builder (1)
    if (e.phase === 1) {
      if (e.mode === 0) {
        e.mode = 1;
        e.buildProgress = 0;
        e.timer = 0;
        e.snowmanSpotX = Math.max(
          36 * this.d,
          Math.min(this.w - 36 * this.d, e.x + e.dir * 24 * this.d * e.size)
        );
      } else {
        e.mode = 0;
        e.throwCount = 0;
        e.actionCycle = 0;
        e.snowBallShot = false;
        e.timer = 0;
      }
    }
  }


  private applyFlakeStyle(f: Flake) {
    if (this.flakeStyle === 0) {
      f.kind = 0;
    } else if (this.flakeStyle === 1) {
      f.kind = 2;
    } else if (this.flakeStyle === 2) {
      f.kind = 1;
    } else {
      const roll = Math.random();
      f.kind = roll < 0.45 ? 1 : roll < 0.75 ? 0 : 2;
    }
    f.rot = Math.random() * Math.PI * 2;
    f.spin = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 1.15);
    f.flutter = 0.75 + Math.random() * 0.65;
    f.flat = 0.34 + Math.random() * 0.24;
  }

  private spawnFlake(f: Flake, top: boolean) {
    f.depth = Math.pow(Math.random(), 0.92); // 0 = far distant mist, 1 = close foreground bokeh
    f.r = (1.2 + Math.random() * 2.6) * this.d * this.flakeSizeF;
    f.vy = 30 * this.d + f.r * 14;
    f.ph = Math.random() * 6.28;
    f.pvx = 0;
    f.pvy = 0;
    f.x = Math.random() * this.w;
    f.y = top ? -f.r * 3 : Math.random() * this.h;
    const a = Math.max(0, Math.min(255, Math.floor(140 + (f.r * 20) / this.d)));
    f.alpha = a / 255;
    f.tumble = Math.random() * Math.PI * 2;
    f.tumbleSpd = 0.65 + Math.random() * 1.45;
    f.seed = Math.random() * 100;
    this.applyFlakeStyle(f);
  }

  private addToPile(col: number, amount: number) {
    const maxPile = this.maxPileH;
    for (let k = -1; k <= 1; k++) {
      const i = col + k;
      if (i >= 0 && i < this.pile.length) {
        const share = k === 0 ? 1 : 0.5;
        this.pile[i] = Math.max(this.pile[i], Math.min(maxPile, this.pile[i] + amount * share));
      }
    }
  }

  private avgPile(): number {
    if (this.pile.length === 0) return 0;
    let s = 0;
    for (let i = 0; i < this.pile.length; i++) s += this.pile[i];
    return s / this.pile.length;
  }

  private pileAt(x: number): number {
    const c = Math.floor(x / this.colW);
    let s = 0;
    let n = 0;
    for (let i = c - 3; i <= c + 3; i++) {
      if (i >= 0 && i < this.pile.length) {
        s += this.pile[i];
        n++;
      }
    }
    return n === 0 ? 0 : s / n;
  }

  private plowS(): number {
    return this.plowScale * 0.8;
  }

  public startPlow() {
    if (this.w === 0) return;
    const off = 145 * this.d * this.plowS();
    this.plowing = true;
    this.plowEdge = 0;
    this.plowAngle = 0;
    this.plowTargetAngle = 0;
    this.plowDir = Math.random() < 0.5 ? 1 : -1;
    this.plowX = this.plowDir > 0 ? -off : this.w + off;
    this.plowY = this.h - 2 * this.d;
    this.plowStartX = this.plowX;
    this.plowRatio = Math.max(0.16, Math.min(1, this.avgPile() / Math.max(1, this.maxPileH)));
    this.plowSnowLoad = 0.08 + 0.12 * this.plowRatio;
    this.plowClodAcc = 0;
    this.plowClods = [];
  }

  private ledgePos(i: number): [number, number] {
    const n = this.gridCols * this.gridRows;
    const mx = this.w * 0.05;
    if (i < n) {
      const c = i % this.gridCols;
      const r = Math.floor(i / this.gridCols);
      const cellW = (this.w - 2 * mx) / this.gridCols;
      const yTop = this.h * this.gridTopP + this.gridOffsetY;
      const yBot = Math.max(yTop + 10, this.h * (1 - this.gridBotP) + this.gridOffsetY);
      const cellH = (yBot - yTop) / this.gridRows;
      return [
        mx + this.gridOffsetX + cellW * (c + 0.5),
        yTop + cellH * r + (cellH - (this.iconSize + 18 * this.d)) / 2 + this.iconFine,
      ];
    } else {
      const k = i - n;
      const cellW = (this.w - 2 * mx) / Math.max(1, this.dockN);
      return [
        mx + this.gridOffsetX + cellW * (k + 0.5),
        this.h * (1 - this.dockPosP) - this.iconSize / 2 + this.iconFine + this.gridOffsetY,
      ];
    }
  }

  private spawnShoot() {
    const dirX = Math.random() < 0.5 ? 1 : -1;
    const ang = (15 + Math.random() * 25) * 0.0174533;
    const x =
      dirX > 0
        ? Math.random() * this.w * 0.6
        : this.w * 0.4 + Math.random() * this.w * 0.6;
    const y = Math.random() * this.h * 0.4;
    const color = this.starsColors[Math.floor(Math.random() * this.starsColors.length)];
    this.shoots.push({
      x,
      y,
      ux: dirX * Math.cos(ang),
      uy: Math.sin(ang),
      speed: (650 + Math.random() * 450) * this.d * this.starsSpeedFactor,
      len: (90 + Math.random() * 70) * this.d,
      maxLife: (0.7 + Math.random() * 0.5) / Math.max(0.5, Math.sqrt(this.starsSpeedFactor)),
      life: 0,
      color,
    });
  }

  public startSanta() {
    if (this.w === 0 || this.santaState !== 0) return;
    this.audio.playWindSleigh();
    this.santaDir = Math.random() < 0.5 ? 1 : -1;
    this.santaDepth = 0.72 + Math.random() * 0.52;
    const effScale = this.santaScale * this.santaDepth;
    this.santaX =
      this.santaDir > 0
        ? -145 * this.d * effScale
        : this.w + 145 * this.d * effScale;
    const depthYOffset = (1 - this.santaDepth) * 48 * this.d;
    this.santaBaseY = Math.max(
      76 * this.d,
      Math.min(
        Math.max(85 * this.d, this.h - 40 * this.d),
        this.h * this.santaHeightRatio - depthYOffset
      )
    );
    this.santaFeetY = this.santaBaseY;
    this.santaPitch = 0;
    this.santaState = 1;
    this.santaTimer = 0;
    this.santaDrops = 0;
    this.santaTotal = this.santaGiftCount;
    this.santaNextDrop = 1.05;
    this.santaWaveTimer = 0;
    this.reindeerTurboTimer = 0;
    this.santaSnowmanWaveCd = 0;
    this.santaPassHasGolden = Math.random() < 0.25;
    this.santaGoldenDropped = false;
    this.santaGoldenDropIdx = this.santaPassHasGolden
      ? Math.floor(Math.random() * Math.max(1, this.santaTotal))
      : -1;
  }

  private santaWaveAt(xPos: number): { y: number; pitch: number } {
    const waveFreq = (Math.PI * 2.5) / Math.max(320, this.w);
    const waveAmp = 3.0 * this.d;
    const phase = xPos * waveFreq + this.t * 1.15;
    const y =
      this.santaBaseY +
      Math.sin(phase) * waveAmp +
      Math.cos(phase * 0.5) * 0.9 * this.d;
    const dyDx =
      Math.cos(phase) * waveAmp * waveFreq -
      Math.sin(phase * 0.5) * 0.45 * this.d * waveFreq;
    return { y, pitch: Math.atan2(dyDx, 1) };
  }

  private dropGift(isScheduled = true) {
    const isGolden =
      isScheduled &&
      this.santaPassHasGolden &&
      !this.santaGoldenDropped &&
      this.santaDrops === this.santaGoldenDropIdx;
    if (isGolden) this.santaGoldenDropped = true;
    const effScale = this.santaScale * this.santaDepth;
    const side = this.santaDrops % 2 === 0 ? 1 : -1;
    const sz = isGolden ? (26 + Math.random() * 6) * this.d : (14 + Math.random() * 9) * this.d;
    const k = Math.floor(Math.random() * GIFT_STYLES.length);
    const st = GIFT_STYLES[k];
    const giftX = this.santaX - this.santaDir * 30 * this.d * effScale;
    const tx = Math.max(
      sz,
      Math.min(this.w - sz, giftX + side * (24 + Math.random() * 26) * this.d * effScale)
    );
    const g: Gift = {
      x: giftX,
      y: this.santaFeetY - 6 * this.d * effScale,
      size: sz,
      styleIdx: k,
      body: isGolden ? '#FFD166' : st.body,
      ribbon: isGolden ? '#DC2626' : st.ribbon,
      tx,
      vx: isGolden ? 0 : (tx - giftX) / 0.45,
      vy: isGolden ? 52 * this.d : -60 * this.d,
      rot: (Math.random() - 0.5) * (isGolden ? 0.14 : 0.4),
      vrot: isGolden ? 0 : (Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 3.0),
      landTilt: (Math.random() - 0.5) * 0.09,
      snowCap: 0,
      landed: false,
      bounced: false,
      pushed: false,
      parachute: isGolden,
      golden: isGolden,
      swayPhase: Math.random() * Math.PI * 2,
    };
    if (this.gifts.length >= 14) this.gifts.shift();
    this.gifts.push(g);
  }

  private emitPuff() {
    const sS = this.plowS();
    const cosA = Math.cos(this.plowAngle);
    const sinA = Math.sin(this.plowAngle);
    const load = Math.max(0.1, this.plowSnowLoad);
    const speedRatio = Math.max(0.4, Math.min(1.6, this.plowSpeed / (160 * this.d)));

    // 72% blade crest & side-spill fine powder mist; 28% caterpillar track churn
    const isBladeMist = this.plowEdge === 0 && Math.random() < 0.72;
    let localX: number;
    let localY: number;
    let vxLocal: number;
    let vyLocal: number;
    let big: boolean;
    let maxLife: number;
    let r: number;

    if (isBladeMist) {
      // Top curling lip & outer spill edge of the shovel (x: 56..92)
      const crestRoll = Math.random();
      if (crestRoll < 0.65) {
        localX = this.plowDir * (60 + Math.random() * 24) * this.d * sS;
        localY = -(10 + load * 15 + Math.random() * 8) * this.d * sS;
        vxLocal = this.plowDir * (this.plowSpeed * 0.25 + (Math.random() - 0.35) * 85 * this.d * speedRatio);
        vyLocal = -(52 + Math.random() * 98 * (0.65 + load * 0.6)) * this.d * speedRatio;
      } else {
        // Fine side spill puff at near corner of blade
        localX = this.plowDir * (50 + Math.random() * 14) * this.d * sS;
        localY = -(2 + Math.random() * 8) * this.d * sS;
        vxLocal = -this.plowDir * (12 + Math.random() * 48) * this.d;
        vyLocal = -(35 + Math.random() * 68) * this.d;
      }
      big = Math.random() < 0.22;
      maxLife = 0.45 + Math.random() * 0.55;
      r = (big ? 3.2 + Math.random() * 2.4 : 1.0 + Math.random() * 1.7) * this.d * Math.max(0.75, sS);
    } else {
      // Low powder kicked backward from the spinning treads
      localX = -this.plowDir * (10 + Math.random() * 32) * this.d * sS;
      localY = -(1 + Math.random() * 5) * this.d * sS;
      vxLocal = -this.plowDir * (this.plowSpeed * 0.18 + 24 * this.d + Math.random() * 78 * this.d);
      vyLocal = -(28 + Math.random() * 76) * this.d;
      big = Math.random() < 0.16;
      maxLife = 0.42 + Math.random() * 0.48;
      r = (big ? 2.6 + Math.random() * 2.0 : 0.9 + Math.random() * 1.4) * this.d * Math.max(0.75, sS);
    }

    const px = this.plowX + localX * cosA - localY * sinA;
    const py = this.plowY + localX * sinA + localY * cosA;
    this.puffs.push({
      x: px,
      y: py,
      vx: vxLocal * cosA - vyLocal * sinA,
      vy: vxLocal * sinA + vyLocal * cosA,
      maxLife,
      r,
      big,
      life: 0,
    });
  }

  public startElfVisit() {
    if (this.w === 0 || this.elves.length > 0) return;
    const count =
      this.elfCount === 0
        ? 1 + Math.floor(Math.random() * 2)
        : Math.max(1, Math.min(6, this.elfCount));
    const center = this.w * (0.32 + Math.random() * 0.36);
    const canPush = this.isSnowmanStanding() && !this.draggingSnowman && this.snowmanJumpY < 4 * this.d;
    let baseMode: number;
    if (this.elfMode === 0) baseMode = 0;
    else if (this.elfMode === 1) baseMode = 1;
    else if (this.elfMode === 2) baseMode = canPush ? 2 : 0;
    else baseMode = canPush ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * 2);

    const stylePool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let si = stylePool.length - 1; si > 0; si--) {
      const j = Math.floor(Math.random() * (si + 1));
      const tmp = stylePool[si];
      stylePool[si] = stylePool[j];
      stylePool[j] = tmp;
    }
    if (!this.elfRandomStyle) {
      const idx0 = stylePool.indexOf(this.elfStyle);
      if (idx0 > 0) {
        stylePool[idx0] = stylePool[0];
        stylePool[0] = this.elfStyle;
      }
    }

    const firstPushDir = Math.random() < 0.5 ? 1 : -1;
    const stepX = Math.min(56 * this.d, Math.max(26 * this.d, (this.w - 84 * this.d) / Math.max(1, count)));
    for (let k = 0; k < count; k++) {
      const style = stylePool[k % stylePool.length];
      const mode =
        baseMode === 2
          ? 2
          : count === 2 && baseMode === 1
            ? 1
            : this.elfMode === 0
              ? 0
              : this.elfMode === 1
                ? 1
                : Math.floor(Math.random() * 2);

      const size = this.elfScale * (0.88 + Math.random() * 0.24);
      let target: number;
      let enterDir: number;
      let workDir: number;
      let exitDir: number;
      let pushDir = k % 2 === 0 ? firstPushDir : -firstPushDir;

      if (mode === 2) {
        const contactDist = (17.5 * this.snowmanSize + 9 * size) * this.d;
        enterDir = pushDir;
        workDir = pushDir;
        exitDir = -pushDir;
        const waitDist = (52 + Math.max(0, k - 1) * 26) * this.d;
        target =
          k === 0
            ? Math.max(24 * this.d, Math.min(this.w - 24 * this.d, this.snowmanX - pushDir * contactDist))
            : Math.max(32 * this.d, Math.min(this.w - 32 * this.d, this.snowmanX - pushDir * waitDist));
      } else if (count === 2 && baseMode === 1) {
        // Two different elves team up from opposite sides of the mini-snowman!
        const offset = (k === 0 ? -1 : 1) * 24 * this.d;
        target = Math.max(42 * this.d, Math.min(this.w - 42 * this.d, center + offset));
        enterDir = k === 0 ? 1 : -1;
        workDir = k === 0 ? 1 : -1;
        exitDir = k === 0 ? -1 : 1;
      } else {
        enterDir = Math.random() < 0.5 ? 1 : -1;
        const rawCenter = count > 2 ? this.w * 0.5 : center;
        target = Math.max(
          42 * this.d,
          Math.min(this.w - 42 * this.d, rawCenter + (k - (count - 1) * 0.5) * stepX)
        );
        workDir = enterDir;
        exitDir = enterDir;
      }
      const startX = enterDir > 0 ? -55 * this.d * size : this.w + 55 * this.d * size;
      this.elves.push({
        x: startX,
        targetX: target,
        dir: enterDir,
        workDir,
        exitDir,
        size,
        style,
        mode,
        phase: 0,
        timer: 0,
        throwCount: 0,
        nextThrow: 0.35 + k * 0.12,
        buildProgress: 0,
        stridePhase: Math.random() * Math.PI * 2,
        blinkTimer: Math.random() * 3.5,
        breathTimer: Math.random() * 2.8,
        throwAnim: 1,
        actionCycle: 0,
        snowBallShot: false,
        scoopDustAcc: 0,
        bootDustAcc: 0,
        sharedSnowman: count === 2 && baseMode === 1 && k === 0,
        snowmanSpotX: count === 2 && baseMode === 1 ? center : target + workDir * 24 * this.d * size,
        pushSubPhase: mode === 2 ? (k === 0 ? 'push' : 'wait') : undefined,
        pushDir: mode === 2 ? pushDir : undefined,
        pushSpeed: mode === 2 ? (14 + Math.random() * 26) * this.d * this.elfSpeed : undefined,
        pushDuration: mode === 2 ? 0.9 + Math.random() * 2.3 : undefined,
        pushWait: mode === 2 ? k : undefined,
        pushesLeft: mode === 2 ? (count === 1 ? (Math.random() < 0.7 ? 1 : 0) : 0) : undefined,
      });
    }
  }

  private pickNextSnowballTarget(e: ElfActor) {
    const padX = Math.min(this.w * 0.12, 36 * this.d);
    const minX = padX;
    const maxX = Math.max(minX + 10, this.w - padX);
    const minY = Math.max(36 * this.d, this.h * 0.11);
    const maxY = Math.max(minY + 20, this.h * 0.76);

    const prev = e.usedTargets ?? [];
    let bestX = minX + Math.random() * (maxX - minX);
    let bestY = minY + Math.random() * (maxY - minY);
    let bestScore = -1;

    // Sample candidate points across the whole screen and pick the one best separated from prior throws
    for (let k = 0; k < 14; k++) {
      const cx = minX + Math.random() * (maxX - minX);
      const cy = minY + Math.random() * (maxY - minY);
      let minDistSq = Infinity;
      for (const p of prev) {
        const dx = cx - p.x;
        const dy = cy - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < minDistSq) minDistSq = d2;
      }
      if (prev.length === 0) {
        bestX = cx;
        bestY = cy;
        break;
      }
      if (minDistSq > bestScore) {
        bestScore = minDistSq;
        bestX = cx;
        bestY = cy;
      }
    }

    e.nextTargetX = bestX;
    e.nextTargetY = bestY;
    if (!e.usedTargets) e.usedTargets = [];
    e.usedTargets.push({ x: bestX, y: bestY });

    if (Math.abs(bestX - e.x) > 12 * this.d) {
      const aim = bestX >= e.x ? 1 : -1;
      e.workDir = aim;
      e.dir = aim;
    }
  }

  private throwElfSnowball(e: ElfActor) {
    const gy = this.h - 4 * this.d - this.pileAt(e.x);
    if (e.nextTargetX === undefined || e.nextTargetY === undefined) {
      this.pickNextSnowballTarget(e);
    }
    const targetX = e.nextTargetX!;
    const targetY = e.nextTargetY!;
    const aim = Math.abs(targetX - e.x) > 12 * this.d ? (targetX >= e.x ? 1 : -1) : e.dir;
    e.workDir = aim;
    e.dir = aim;
    e.throwAnim = 0;
    const startX = e.x + aim * 14 * this.d * e.size;
    const startY = gy - 32 * this.d * e.size;
    const distNorm = Math.hypot(targetX - startX, targetY - startY) / Math.max(1, Math.hypot(this.w, this.h));
    const flight = 0.88 + distNorm * 0.48 + Math.random() * 0.14;
    const gravity = 340 * this.d;
    this.elfBalls.push({
      x: startX,
      y: startY,
      vx: (targetX - startX) / flight,
      vy: (targetY - startY - 0.5 * gravity * flight * flight) / flight,
      r: (4.6 + Math.random() * 1.4) * this.d * e.size,
      life: 0,
      impactTime: flight,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (4.5 + Math.random() * 4.5),
      seed: Math.random() * 20,
      trailAcc: 0,
    });
  }

  private spawnSnowSplat(x: number, y: number, size: number) {
    const lobes: SnowSplat['lobes'] = [];
    const lobeCount = 10;
    for (let i = 0; i < lobeCount; i++) {
      const ang = (i / lobeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
      lobes.push({
        ang,
        dist: 0.28 + Math.random() * 0.46,
        rx: 0.34 + Math.random() * 0.32,
        ry: 0.22 + Math.random() * 0.24,
        rot: ang + (Math.random() - 0.5) * 0.5,
      });
    }
    const granules: SnowSplat['granules'] = [];
    for (let i = 0; i < 20; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 0.72 + Math.random() * 0.75;
      granules.push({
        ox: Math.cos(ang) * dist,
        oy: Math.sin(ang) * dist,
        r: 0.045 + Math.random() * 0.075,
      });
    }
    const slides: SnowSplatSlide[] = [];
    const slideCount = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < slideCount; i++) {
      const spread = slideCount > 1 ? i / (slideCount - 1) - 0.5 : 0;
      slides.push({
        ox: spread * 0.7 + (Math.random() - 0.5) * 0.18,
        oy: 0.08 + Math.random() * 0.28,
        yOff: 0,
        xOff: 0,
        r: (2.2 + Math.random() * 2.4) * this.d * size,
        stretch: 0.78 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 2,
        delay: 0.14 + Math.random() * 0.48,
        vy: (12 + Math.random() * 18) * this.d,
        vx: (Math.random() - 0.5) * 8 * this.d,
        wobbleSeed: Math.random() * 12,
        crumbAcc: 0,
        maxSlide: (34 + Math.random() * 48) * this.d * size,
      });
    }

    this.snowSplats.push({
      x,
      y,
      size,
      life: 0,
      maxLife: 2.35,
      rot: Math.random() * Math.PI * 2,
      seed: Math.random() * 15,
      lobes,
      granules,
      slides,
    });

    // Dynamic 360-degree impact powder spray & compacted snow flecks
    for (let i = 0; i < 28; i++) {
      if (this.splatParticles.length >= 260) break;
      const ang = Math.random() * Math.PI * 2;
      const spd = (45 + Math.random() * 175) * this.d * Math.max(0.75, size);
      this.splatParticles.push({
        x: x + Math.cos(ang) * 4 * this.d * size,
        y: y + Math.sin(ang) * 4 * this.d * size,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14 * this.d,
        r: (1.0 + Math.random() * 2.1) * this.d * Math.max(0.8, size),
        kind: 'spray',
        life: 0,
        maxLife: 0.36 + Math.random() * 0.38,
        alpha: 0.72 + Math.random() * 0.25,
        rot: 0,
        vrot: 0,
      });
    }
    for (let i = 0; i < 12; i++) {
      if (this.splatParticles.length >= 260) break;
      const ang = Math.random() * Math.PI * 2;
      const spd = (35 + Math.random() * 115) * this.d * Math.max(0.75, size);
      this.splatParticles.push({
        x: x + Math.cos(ang) * 5 * this.d * size,
        y: y + Math.sin(ang) * 5 * this.d * size,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.7 - (25 + Math.random() * 55) * this.d,
        r: (1.6 + Math.random() * 2.2) * this.d * Math.max(0.8, size),
        kind: 'crumb',
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        alpha: 0.92,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  private updateElves(dt: number) {
    if (!this.elvesOn) {
      this.elves = [];
      this.elfBalls = [];
      this.elfSnowmen = [];
      this.snowSplats = [];
      this.splatParticles = [];
      return;
    }
    if (this.elves.length === 0) {
      this.elfCountdown -= dt;
      if (this.elfCountdown <= 0) this.startElfVisit();
    }
    for (let i = this.elves.length - 1; i >= 0; i--) {
      const e = this.elves[i];
      e.timer += dt;
      e.blinkTimer = (e.blinkTimer + dt) % 3.6;
      e.breathTimer = (e.breathTimer + dt) % 2.9;
      if (e.throwAnim < 1) {
        e.throwAnim = Math.min(1, e.throwAnim + dt / 0.42);
      }
      e.scurryTimer = Math.max(0, (e.scurryTimer ?? 0) - dt);
      e.flipTimer = Math.max(0, (e.flipTimer ?? 0) - dt);
      if (e.dragging) {
        e.wigglePhase = (e.wigglePhase ?? 0) + dt * 26;
        e.stridePhase = e.wigglePhase;
        continue;
      }
      if ((e.jumpY ?? 0) > 0 || (e.jumpVy ?? 0) !== 0) {
        e.jumpVy = (e.jumpVy ?? 0) - 720 * this.d * dt;
        e.jumpY = (e.jumpY ?? 0) + e.jumpVy * dt;
        if (e.jumpY <= 0) {
          e.jumpY = 0;
          e.jumpVy = 0;
          this.emitSnowBurstAt(e.x, this.h - 4 * this.d - this.pileAt(e.x), 5, 48 * this.d);
        }
      }

      const scurryMul = (e.scurryTimer ?? 0) > 0 ? 1.85 : 1;
      const speed = 92 * this.d * this.elfSpeed * e.size * scurryMul;
      const contactDist = (17.5 * this.snowmanSize + 9 * e.size) * this.d;
      if (e.mode === 2 && e.phase < 2 && (!this.isSnowmanStanding() || this.draggingSnowman || this.snowmanJumpY > 4 * this.d)) {
        e.phase = 2;
        e.timer = 0;
        e.dir = e.x < this.w * 0.5 ? -1 : 1;
        e.exitDir = e.dir;
      }

      if (e.phase === 0) {
        if (e.mode === 2) {
          const pd = e.pushDir ?? 1;
          e.targetX =
            e.pushWait === 1
              ? Math.max(32 * this.d, Math.min(this.w - 32 * this.d, this.snowmanX - pd * 52 * this.d))
              : Math.max(24 * this.d, Math.min(this.w - 24 * this.d, this.snowmanX - pd * contactDist));
          e.dir = e.targetX >= e.x ? 1 : -1;
        }
        e.stridePhase += dt * 11 * this.elfSpeed;
        e.bootDustAcc += dt * 14 * this.elfSpeed;
        while (e.bootDustAcc >= 1) {
          e.bootDustAcc -= 1;
          if (this.puffs.length < 340) {
            const gy = this.h - 4 * this.d - this.pileAt(e.x);
            this.puffs.push({
              x: e.x - e.dir * 5 * this.d * e.size + (Math.random() - 0.5) * 6 * this.d,
              y: gy - 1.5 * this.d,
              vx: -e.dir * (18 + Math.random() * 28) * this.d,
              vy: -(16 + Math.random() * 32) * this.d,
              maxLife: 0.35 + Math.random() * 0.25,
              r: (1.0 + Math.random() * 1.4) * this.d * e.size,
              big: false,
              life: 0,
            });
          }
        }
        e.x += e.dir * speed * dt;
        if ((e.dir > 0 && e.x >= e.targetX) || (e.dir < 0 && e.x <= e.targetX)) {
          e.x = e.targetX;
          e.phase = 1;
          e.timer = 0;
          e.actionCycle = 0;
          e.snowBallShot = false;
          if (e.mode === 0) {
            this.pickNextSnowballTarget(e);
          } else {
            e.dir = e.mode === 2 && e.pushWait === 1 ? (this.snowmanX >= e.x ? 1 : -1) : e.workDir;
          }
        }
      } else if (e.phase === 1) {
        if (e.mode === 0) {
          const cycleDur = 0.96 / Math.max(0.65, this.elfSpeed);
          e.actionCycle += dt / cycleDur;
          if (e.throwCount < 4 && e.actionCycle >= 0.1 && e.actionCycle <= 0.34) {
            // Emit fine snow puffs while crouching and scooping snow at ground level
            e.scoopDustAcc += dt * 24;
            while (e.scoopDustAcc >= 1) {
              e.scoopDustAcc -= 1;
              if (this.puffs.length < 340) {
                const gy = this.h - 4 * this.d - this.pileAt(e.x);
                this.puffs.push({
                  x: e.x + e.dir * (9 + Math.random() * 5) * this.d * e.size,
                  y: gy - 2.5 * this.d,
                  vx: e.dir * (10 + Math.random() * 22) * this.d + (Math.random() - 0.5) * 18 * this.d,
                  vy: -(22 + Math.random() * 34) * this.d,
                  maxLife: 0.32 + Math.random() * 0.22,
                  r: (1.0 + Math.random() * 1.2) * this.d * e.size,
                  big: false,
                  life: 0,
                });
              }
            }
          }
          if (e.throwCount < 4 && !e.snowBallShot && e.actionCycle >= 0.85) {
            e.snowBallShot = true;
            this.throwElfSnowball(e);
            e.throwCount++;
          }
          if (e.actionCycle >= 1 && e.throwCount < 4) {
            e.actionCycle = 0;
            e.snowBallShot = false;
            this.pickNextSnowballTarget(e);
          }
          if (e.throwCount >= 4 && e.actionCycle >= 1.35) {
            e.phase = 2;
            e.timer = 0;
            e.dir = e.exitDir;
          }
        } else if (e.mode === 1) {
          e.buildProgress = Math.max(0, Math.min(1, e.timer / 5.2));
          if (e.buildProgress < 0.44) {
            e.scoopDustAcc += dt * 14;
            while (e.scoopDustAcc >= 1) {
              e.scoopDustAcc -= 1;
              if (this.puffs.length < 340) {
                const sx = e.snowmanSpotX ?? e.targetX + e.workDir * 24 * this.d * e.size;
                const gy = this.h - 4 * this.d - this.pileAt(sx);
                this.puffs.push({
                  x: sx + (Math.random() - 0.5) * 10 * this.d * e.size,
                  y: gy - 3 * this.d,
                  vx: (Math.random() - 0.5) * 26 * this.d,
                  vy: -(16 + Math.random() * 28) * this.d,
                  maxLife: 0.34 + Math.random() * 0.24,
                  r: (0.95 + Math.random() * 1.15) * this.d * e.size,
                  big: false,
                  life: 0,
                });
              }
            }
          }
          if (e.timer >= 5.2) {
            const isCreator =
              e.sharedSnowman ||
              !this.elves.some((other) => other !== e && other.sharedSnowman && other.mode === 1);
            if (isCreator) {
              if (this.elfSnowmen.length >= 6) this.elfSnowmen.shift();
              this.elfSnowmen.push({
                x: e.snowmanSpotX ?? e.targetX + e.workDir * 24 * this.d * e.size,
                size: this.snowmanSize,
                style: this.pickElfSnowmanStyle(),
                life: 0,
                vx: 0,
                lean: 0,
                dustAcc: 0,
                endMode: 0,
                endProg: 0,
                debrisStep: 0,
              });
            }
            e.phase = 2;
            e.timer = 0;
            e.dir = e.exitDir;
          }
        } else {
          // Mode 2: Push the snowman randomly left/right along the ground for a random duration
          const pd = e.pushDir ?? 1;
          const spotX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, this.snowmanX - pd * contactDist));
          if (e.pushSubPhase === 'wait') {
            e.dir = this.snowmanX >= e.x ? 1 : -1;
            const otherActive = this.elves.some(
              (other) =>
                other !== e &&
                other.mode === 2 &&
                other.phase < 2 &&
                (other.pushWait ?? 0) < (e.pushWait ?? 0)
            );
            if (!otherActive) {
              e.pushSubPhase = 'approach';
              e.timer = 0;
            }
          } else if (e.pushSubPhase === 'approach') {
            const moveDir = spotX >= e.x ? 1 : -1;
            e.dir = moveDir;
            e.stridePhase += dt * 11 * this.elfSpeed;
            e.x += moveDir * speed * 1.15 * dt;
            if ((moveDir > 0 && e.x >= spotX) || (moveDir < 0 && e.x <= spotX) || Math.abs(e.x - spotX) <= 4 * this.d) {
              e.x = spotX;
              e.dir = pd;
              e.pushSubPhase = 'push';
              e.timer = 0;
            }
          } else {
            e.dir = pd;
            e.stridePhase += dt * 7.5 * this.elfSpeed;
            const lim = 28 * this.d * this.snowmanSize;
            const pushSpd = e.pushSpeed ?? 24 * this.d * this.elfSpeed;
            const nextSX = Math.max(lim, Math.min(this.w - lim, this.snowmanX + pd * pushSpd * dt));
            const hitEdge = (nextSX <= lim + 1 && pd < 0) || (nextSX >= this.w - lim - 1 && pd > 0);
            this.snowmanX = nextSX;
            this.rollAngle = 0;
            this.snowmanVx = 0;
            this.wobbleA = pd * (3.5 + 1.5 * Math.sin(e.timer * 7));
            this.wobbleV = 0;
            e.x = this.snowmanX - pd * contactDist;
            if (Math.random() < dt * 7) {
              this.emitSnowmanPowder(1, pd);
            }
            if (e.timer >= (e.pushDuration ?? 1.8) || hitEdge) {
              if ((e.pushesLeft ?? 0) > 0 && !hitEdge) {
                e.pushesLeft = (e.pushesLeft ?? 1) - 1;
                e.pushDir = Math.random() < 0.8 ? -pd : pd;
                e.pushDuration = 0.85 + Math.random() * 2.1;
                e.pushSpeed = (14 + Math.random() * 26) * this.d * this.elfSpeed;
                e.pushSubPhase = 'approach';
                e.timer = 0;
              } else {
                e.phase = 2;
                e.timer = 0;
                e.exitDir = e.x < this.w * 0.5 ? -1 : 1;
                e.dir = e.exitDir;
              }
            }
          }
        }
      } else {
        e.stridePhase += dt * 11.5 * this.elfSpeed;
        e.bootDustAcc += dt * 14 * this.elfSpeed;
        while (e.bootDustAcc >= 1) {
          e.bootDustAcc -= 1;
          if (this.puffs.length < 340) {
            const gy = this.h - 4 * this.d - this.pileAt(e.x);
            this.puffs.push({
              x: e.x - e.dir * 5 * this.d * e.size + (Math.random() - 0.5) * 6 * this.d,
              y: gy - 1.5 * this.d,
              vx: -e.dir * (18 + Math.random() * 28) * this.d,
              vy: -(16 + Math.random() * 32) * this.d,
              maxLife: 0.35 + Math.random() * 0.25,
              r: (1.0 + Math.random() * 1.4) * this.d * e.size,
              big: false,
              life: 0,
            });
          }
        }
        e.x += e.dir * speed * dt;
        if (
          (e.dir > 0 && e.x > this.w + 60 * this.d * e.size) ||
          (e.dir < 0 && e.x < -60 * this.d * e.size)
        ) {
          this.elves.splice(i, 1);
          if (this.elves.length === 0) this.elfCountdown = this.elfInterval;
        }
      }
    }

    for (let i = this.elfBalls.length - 1; i >= 0; i--) {
      const b = this.elfBalls[i];
      b.life += dt;
      b.vy += 340 * this.d * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vrot * dt;

      const prog = Math.max(0, Math.min(1, b.life / Math.max(0.01, b.impactTime)));
      const perspScale = 0.68 + 2.25 * Math.pow(prog, 1.35);
      const curR = b.r * perspScale * Math.max(0.75, this.snowSplatSize * 0.85);

      // Fine powder trail left behind the snowball in flight
      b.trailAcc += dt * (24 + 28 * prog);
      while (b.trailAcc >= 1) {
        b.trailAcc -= 1;
        if (this.splatParticles.length < 260) {
          this.splatParticles.push({
            x: b.x + (Math.random() - 0.5) * curR * 0.8,
            y: b.y + (Math.random() - 0.5) * curR * 0.8,
            vx: -b.vx * 0.14 + (Math.random() - 0.5) * 26 * this.d,
            vy: -b.vy * 0.1 + (Math.random() - 0.5) * 20 * this.d,
            r: (0.75 + Math.random() * 1.35) * this.d * (0.7 + 0.5 * prog),
            kind: 'trail',
            life: 0,
            maxLife: 0.28 + Math.random() * 0.22,
            alpha: 0.62 + Math.random() * 0.25,
            rot: 0,
            vrot: 0,
          });
        }
      }

      if (b.life >= b.impactTime) {
        if (b.x >= 0 && b.x <= this.w && b.y >= 0 && b.y <= this.h && this.snowSplats.length < 10) {
          this.spawnSnowSplat(b.x, b.y, this.snowSplatSize);
        }
        this.elfBalls.splice(i, 1);
      } else if (b.life > 3 || b.y < -20 || b.y > this.h) {
        this.elfBalls.splice(i, 1);
      }
    }

    for (let i = this.snowSplats.length - 1; i >= 0; i--) {
      const splat = this.snowSplats[i];
      splat.life += dt;
      const baseR = 26 * this.d * splat.size;
      for (const sl of splat.slides) {
        const age = splat.life - sl.delay;
        if (age <= 0) continue;
        // Stick-slip gravity slide down the glass
        const slipPulse = 0.65 + 0.55 * Math.sin(age * 9 + sl.wobbleSeed);
        sl.vy = Math.min(92 * this.d, sl.vy + 75 * this.d * dt);
        sl.vy *= Math.exp(-1.8 * dt);
        sl.yOff += sl.vy * slipPulse * dt;
        sl.xOff += Math.sin(age * 5.5 + sl.wobbleSeed) * 6 * this.d * dt;
        if (sl.yOff < sl.maxSlide && splat.life < splat.maxLife - 0.35) {
          sl.crumbAcc += dt * 7.5;
          if (sl.crumbAcc >= 1) {
            sl.crumbAcc -= 1;
            if (this.splatParticles.length < 260) {
              this.splatParticles.push({
                x: splat.x + sl.ox * baseR + sl.xOff + (Math.random() - 0.5) * 3 * this.d,
                y: splat.y + sl.oy * baseR + sl.yOff,
                vx: (Math.random() - 0.5) * 24 * this.d,
                vy: (18 + Math.random() * 32) * this.d,
                r: (0.7 + Math.random() * 1.1) * this.d * splat.size,
                kind: 'crumb',
                life: 0,
                maxLife: 0.45 + Math.random() * 0.3,
                alpha: 0.8,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 10,
              });
            }
          }
        }
      }
      if (splat.life >= splat.maxLife) this.snowSplats.splice(i, 1);
    }

    for (let i = this.splatParticles.length - 1; i >= 0; i--) {
      const sp = this.splatParticles[i];
      sp.life += dt;
      if (sp.kind === 'spray') {
        const drag = Math.exp(-3.4 * dt);
        sp.vx *= drag;
        sp.vy = sp.vy * drag + 85 * this.d * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.r += 4.5 * this.d * dt;
      } else if (sp.kind === 'trail') {
        sp.vx *= Math.exp(-2.6 * dt);
        sp.vy = sp.vy * Math.exp(-2.2 * dt) + 95 * this.d * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
      } else {
        sp.vy += 560 * this.d * dt;
        sp.vx *= Math.exp(-0.9 * dt);
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vrot * dt;
      }
      if (sp.life >= sp.maxLife || sp.y > this.h + 20 * this.d) {
        this.splatParticles.splice(i, 1);
      }
    }

    const elfLim = 28 * this.d * this.snowmanSize;
    for (let i = this.elfSnowmen.length - 1; i >= 0; i--) {
      const m = this.elfSnowmen[i];
      m.life += dt;
      if (m.endMode === 0) {
        if (m === this.draggingElfSnowman) {
          if (performance.now() - this.elfSmDragLastTime > 45) {
            this.elfSmDragTiltTarget *= Math.max(0, 1 - 12 * dt);
          }
          m.lean += (this.elfSmDragTiltTarget - m.lean) * Math.min(1, 14 * dt);
        } else if (this.tiltManOn && Math.abs(this.tilt) > this.tiltThr) {
          m.vx += this.tilt * 1050 * this.d * dt;
          m.vx *= Math.max(0, 1 - 1.15 * dt);
          m.x += m.vx * dt;
          if (m.x < elfLim) {
            m.x = elfLim;
            m.vx = Math.abs(m.vx) * 0.25;
          }
          if (m.x > this.w - elfLim) {
            m.x = this.w - elfLim;
            m.vx = -Math.abs(m.vx) * 0.25;
          }
          const leanTarget = Math.max(-14, Math.min(14, m.vx / (24 * this.d)));
          m.lean += (leanTarget - m.lean) * Math.min(1, 10 * dt);
          m.dustAcc += Math.abs(m.vx) * dt;
          if (m.dustAcc >= 9 * this.d && Math.abs(m.vx) > 14 * this.d) {
            m.dustAcc = 0;
            const mgy = this.h - 4 * this.d - this.pileAt(m.x);
            this.emitSnowBurstAt(m.x - Math.sign(m.vx) * 9 * this.d, mgy - 4 * this.d, 2, 46 * this.d);
          }
        } else if (Math.abs(m.vx) > 4 * this.d) {
          m.x += m.vx * dt;
          m.vx *= Math.max(0, 1 - 3.4 * dt);
          if (m.x < elfLim) {
            m.x = elfLim;
            m.vx = Math.abs(m.vx) * 0.25;
          }
          if (m.x > this.w - elfLim) {
            m.x = this.w - elfLim;
            m.vx = -Math.abs(m.vx) * 0.25;
          }
          const leanTarget = Math.max(-14, Math.min(14, m.vx / (24 * this.d)));
          m.lean += (leanTarget - m.lean) * Math.min(1, 10 * dt);
          m.dustAcc += Math.abs(m.vx) * dt;
          if (m.dustAcc >= 10 * this.d && Math.abs(m.vx) > 14 * this.d) {
            m.dustAcc = 0;
            const mgy = this.h - 4 * this.d - this.pileAt(m.x);
            this.emitSnowBurstAt(m.x - Math.sign(m.vx) * 9 * this.d, mgy - 4 * this.d, 1, 38 * this.d);
          }
        } else {
          m.vx = 0;
          m.lean += (0 - m.lean) * Math.min(1, 8 * dt);
          if (Math.abs(m.lean) < 0.2) m.lean = 0;
        }
        // After 30 seconds: melt in the sun (day), break apart gradually at night
        if (m.life >= 30) {
          if (this.draggingElfSnowman === m) this.draggingElfSnowman = null;
          m.endMode = this.nightF > 0.45 ? 2 : 1;
          m.endProg = 0;
          m.debrisStep = 0;
        }
      } else if (m.endMode === 1) {
        // Melting smoothly under the sun (~5.5 s)
        m.endProg = Math.min(1, m.endProg + dt / 5.5);
        m.lean *= Math.max(0, 1 - 4 * dt);
        if (Math.random() < dt * 4.5) {
          const mgy = this.h - 4 * this.d - this.pileAt(m.x);
          this.emitSnowBurstAt(m.x + (Math.random() - 0.5) * 18 * this.d, mgy - 3 * this.d, 1, 20 * this.d);
        }
        if (m.endProg >= 1) this.elfSnowmen.splice(i, 1);
      } else {
        // Breaking apart gradually at night (~5.0 s)
        m.endProg = Math.min(1, m.endProg + dt / 5.0);
        const step = Math.floor(m.endProg * 5);
        if (step > (m.debrisStep ?? 0)) {
          m.debrisStep = step;
          const mgy = this.h - 4 * this.d - this.pileAt(m.x);
          this.emitSnowBurstAt(m.x, mgy - (26 - step * 4) * this.d * this.snowmanSize, 6, 85 * this.d);
        }
        if (m.endProg >= 1) this.elfSnowmen.splice(i, 1);
      }
    }
  }


  private tapStalactite(x: number, y: number) {
    if (!this.stalactitesOn || y > 115 * this.d || x < 40 * this.d || x > this.w - 40 * this.d) {
      return;
    }
    if (this.bellOn) {
      const { bx, by } = this.bellAnchor();
      const bdx = x - bx;
      const bdy = y - by;
      if (bdx * bdx + bdy * bdy <= 42 * this.d * (42 * this.d)) return;
    }
    let best: Icicle | null = null;
    let bestDist = Infinity;
    for (const ice of this.icicles) {
      if (ice.state !== 0) continue;
      const dist = Math.abs(ice.x * this.w - x);
      if (dist < bestDist) {
        bestDist = dist;
        best = ice;
      }
    }
    if (best && bestDist < 40 * this.d) {
      best.state = 1;
      best.y = 0;
      best.vy = 0;
    }
  }

  private dropRandomIcicles(amount: number) {
    if (!this.stalactitesOn) return;
    const ready = this.icicles.filter((i) => i.state === 0);
    for (let i = ready.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ready[i], ready[j]] = [ready[j], ready[i]];
    }
    for (const ice of ready.slice(0, amount)) {
      ice.state = 1;
      ice.y = 0;
      ice.vy = 0;
    }
  }

  private carveSnowCrater(x: number, radiusPx: number, depthPx: number) {
    if (this.pile.length === 0 || this.colW <= 0) return;
    const center = x / this.colW;
    const rCols = radiusPx / this.colW;
    const iMin = Math.max(0, Math.floor(center - rCols * 1.9));
    const iMax = Math.min(this.pile.length - 1, Math.ceil(center + rCols * 1.9));
    for (let i = iMin; i <= iMax; i++) {
      const dist = Math.abs(i - center) / Math.max(0.5, rCols);
      if (dist <= 1.0) {
        // Parabolic snow hole depression
        const k = 1 - dist * dist;
        this.pile[i] = Math.max(0, this.pile[i] - depthPx * k);
      } else if (dist <= 1.85) {
        // Displaced raised snow lip surrounding the crater
        const u = (dist - 1.0) / 0.85;
        const rim = Math.sin(u * Math.PI);
        this.pile[i] = Math.min(this.maxPileH, this.pile[i] + depthPx * 0.42 * rim);
      }
    }
  }

  private shatterIcicle(
    x: number,
    groundY: number,
    scale: number,
    widthFactor: number,
    isGround = false,
    lenPx = 40
  ) {
    const sc = Math.max(0.75, scale * 0.9);
    const wF = Math.max(0.55, Math.min(1.5, widthFactor));

    // Carve realistic ground hole + crater visual + micro thud shake
    if (isGround) {
      const rx = (13 + 12 * wF) * this.d * Math.max(0.72, Math.min(1.38, scale));
      const pileHere = this.pileAt(x);
      const depth = Math.min(Math.max(pileHere * 0.82, 4 * this.d), (8 + 0.22 * lenPx) * Math.max(0.72, Math.min(1.35, scale)));
      this.carveSnowCrater(x, rx, depth);
      if (this.icicleCraters.length >= 16) this.icicleCraters.shift();
      this.icicleCraters.push({
        x,
        rx,
        depth,
        life: 0,
        maxLife: 13 + Math.random() * 6,
        seed: Math.random() * 100,
        stubTilt: (Math.random() - 0.5) * 0.42,
        stubLen: (8 + Math.random() * 9) * this.d * Math.max(0.75, Math.min(1.35, scale)),
        stubW: (3.2 + 2.6 * wF) * this.d * Math.max(0.72, Math.min(1.25, scale)),
      });
      this.screenShake = Math.max(this.screenShake, Math.min(0.24, 0.11 + 0.06 * scale));
    }

    // Translucent ice crystal shards
    const count = 16 + Math.floor(Math.random() * 6);
    for (let k = 0; k < count; k++) {
      if (this.iceShards.length >= 340) this.iceShards.shift();
      const spread = (Math.random() - 0.5) * 2.1;
      const spd = (65 + Math.random() * 155) * this.d * sc;
      this.iceShards.push({
        x: x + (Math.random() - 0.5) * 7 * this.d * wF,
        y: groundY - (1 + Math.random() * 4) * this.d,
        vx: spread * spd,
        vy: -(95 + Math.random() * 185) * this.d * sc,
        size: (2.2 + Math.random() * 4.5) * this.d * sc,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 15,
        life: 0,
        maxLife: 0.78 + Math.random() * 0.55,
        bounced: false,
        mist: false,
        kind: 'ice',
      });
    }

    // Dramatic ground snow projection: heavy ballistic snow clods arcing outward
    const clodCount = isGround ? 12 + Math.floor(Math.random() * 5) : 4;
    for (let c = 0; c < clodCount; c++) {
      if (this.iceShards.length >= 340) this.iceShards.shift();
      const side = c % 2 === 0 ? -1 : 1;
      const fan = side * (0.28 + Math.random() * 0.95);
      const spd = (80 + Math.random() * 150) * this.d * sc;
      this.iceShards.push({
        x: x + side * (2 + Math.random() * 8) * this.d * wF,
        y: groundY - (1 + Math.random() * 3) * this.d,
        vx: fan * spd,
        vy: -(110 + Math.random() * 205) * this.d * sc,
        size: (2.6 + Math.random() * 4.2) * this.d * sc,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        bounced: false,
        mist: false,
        kind: 'clod',
      });
    }

    // Upward powdery snow plume & low lateral splash puffs
    const plumeCount = isGround ? 13 + Math.floor(Math.random() * 4) : 7;
    for (let m = 0; m < plumeCount; m++) {
      if (this.iceShards.length >= 340) this.iceShards.shift();
      const isSideSplash = m >= plumeCount - 5;
      const side = m % 2 === 0 ? -1 : 1;
      this.iceShards.push({
        x: x + (isSideSplash ? side * (6 + Math.random() * 10) * this.d * wF : (Math.random() - 0.5) * 10 * this.d),
        y: groundY - (2 + Math.random() * 3) * this.d,
        vx: isSideSplash ? side * (75 + Math.random() * 85) * this.d * sc : (Math.random() - 0.5) * 95 * this.d * sc,
        vy: isSideSplash ? -(18 + Math.random() * 38) * this.d * sc : -(48 + Math.random() * 105) * this.d * sc,
        size: (5.2 + Math.random() * 6.8) * this.d * sc,
        rot: 0,
        vrot: 0,
        life: 0,
        maxLife: 0.58 + Math.random() * 0.45,
        bounced: true,
        mist: true,
        kind: isGround ? 'plume' : 'mist',
      });
    }
  }

  private updateIcicles(dt: number) {
    for (const ice of this.icicles) {
      if (ice.state === 1) {
        ice.vy += 1000 * this.d * dt;
        ice.y += ice.vy * dt;
        const x = ice.x * this.w;
        const len = (20 + 48 * ice.length) * this.d * this.stalactiteScale;
        const groundY = this.h - 4 * this.d - this.pileAt(x);
        if (
          this.snowmanOn &&
          !this.collapsed &&
          !this.standingUp &&
          this.snowmanScale >= 0.9 &&
          Math.abs(x - this.snowmanX) < 36 * this.d * this.snowmanSize &&
          ice.y + len >= this.snowmanY - 65 * this.d * this.snowmanSize
        ) {
          this.collapseSnowman(520 * this.d, 0);
          this.burst(this.snowmanX, this.snowmanY - 24 * this.d);
          this.shatterIcicle(x, this.snowmanY - 42 * this.d * this.snowmanSize, this.stalactiteScale, ice.width, false, len);
          ice.state = 2;
          ice.timer = 0;
        } else if (ice.y + len >= groundY) {
          this.shatterIcicle(x, groundY, this.stalactiteScale, ice.width, true, len);
          ice.state = 2;
          ice.timer = 0;
        }
      } else if (ice.state === 2) {
        ice.timer += dt;
        if (ice.timer >= this.stalactiteRegenDelay) {
          ice.x = Math.random();
          ice.length = 0.22 + Math.pow(Math.random(), 1.25) * 1.45;
          ice.width = 0.32 + Math.random() * 1.15;
          ice.seed = Math.random() * 100;
          ice.style = Math.floor(Math.random() * 5);
          ice.state = 0;
          ice.y = 0;
          ice.timer = 0;
        }
      }
    }

    for (let i = this.icicleCraters.length - 1; i >= 0; i--) {
      const cr = this.icicleCraters[i];
      cr.life += dt;
      if (cr.life >= cr.maxLife) this.icicleCraters.splice(i, 1);
    }

    for (let i = this.iceShards.length - 1; i >= 0; i--) {
      const sh = this.iceShards[i];
      sh.life += dt;
      if (sh.kind === 'plume') {
        sh.vx *= Math.max(0, 1 - 2.3 * dt);
        sh.vy += 120 * this.d * dt;
        sh.vy *= Math.max(0, 1 - 1.7 * dt);
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
      } else if (sh.mist) {
        sh.vx *= Math.max(0, 1 - 2.6 * dt);
        sh.vy *= Math.max(0, 1 - 2.0 * dt);
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
      } else {
        sh.vy += (sh.kind === 'clod' ? 920 : 820) * this.d * dt;
        sh.vx *= Math.max(0, 1 - 0.55 * dt);
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += sh.vrot * dt;
        const gy = this.h - 4 * this.d - this.pileAt(sh.x);
        if (sh.y >= gy) {
          sh.y = gy;
          if (!sh.bounced && sh.vy > 45 * this.d) {
            sh.bounced = true;
            sh.vy = -sh.vy * (sh.kind === 'clod' ? 0.24 : 0.36);
            sh.vx *= sh.kind === 'clod' ? 0.56 : 0.72;
            sh.vrot *= 0.65;
          } else {
            sh.vy = 0;
            sh.vx *= Math.max(0, 1 - 8 * dt);
            sh.vrot *= 0.4;
          }
        }
      }
      if (sh.life >= sh.maxLife) this.iceShards.splice(i, 1);
    }
  }

  private updatePlowEffects(dt: number) {
    if (this.plowing) {
      this.plowSmokeTimer += dt;
      while (this.plowSmokeTimer >= 0.12) {
        this.plowSmokeTimer -= 0.12;
        if (this.smokePuffs.length < 36) {
          const scale = this.plowS();
          const cosA = Math.cos(this.plowAngle);
          const sinA = Math.sin(this.plowAngle);
          const localX = -this.plowDir * 23 * this.d * scale;
          const localY = -46 * this.d * scale;
          const sx = this.plowX + localX * cosA - localY * sinA;
          const sy = this.plowY + localX * sinA + localY * cosA;
          const vxLocal = -this.plowDir * (8 + Math.random() * 18) * this.d;
          const vyLocal = -(26 + Math.random() * 35) * this.d;
          this.smokePuffs.push({
            x: sx,
            y: sy,
            vx: vxLocal * cosA - vyLocal * sinA,
            vy: vxLocal * sinA + vyLocal * cosA,
            maxLife: 1.1 + Math.random() * 0.7,
            r: (1.3 + Math.random() * 1.4) * this.d,
            big: false,
            life: 0,
          });
        }
      }

      // Dynamic blade crest spray & tumbling snow clods along the shovel face
      if (this.plowEdge === 0 && this.plowSnowLoad > 0.06) {
        const sS = this.plowS();
        const speedNorm = Math.max(0.4, Math.min(1.8, this.plowSpeed / (160 * this.d)));
        const spawnRate = (this.wakeOn ? 38 : 14) * (0.35 + 0.65 * this.plowSnowLoad) * speedNorm;
        this.plowClodAcc += spawnRate * dt;
        while (this.plowClodAcc >= 1) {
          this.plowClodAcc -= 1;
          if (this.plowClods.length >= 160) break;
          const load = this.plowSnowLoad;
          const isClod = Math.random() < 0.42;
          if (isClod) {
            const lx = (72 + Math.random() * 24) * this.d * sS;
            const ly = -(7 + load * 17 + Math.random() * 5) * this.d * sS;
            this.plowClods.push({
              x: this.plowX + this.plowDir * lx,
              y: this.plowY + ly,
              vx: this.plowDir * (this.plowSpeed * (0.48 + Math.random() * 0.42) + (15 + Math.random() * 48) * this.d),
              vy: -(48 + Math.random() * 88 * (0.55 + load * 0.55)) * this.d * speedNorm,
              r: (1.7 + Math.random() * 2.5 * (0.65 + load * 0.45)) * this.d * Math.max(0.75, sS),
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 9),
              life: 0,
              maxLife: 0.75 + Math.random() * 0.45,
              seed: Math.random() * 100,
              bounced: false,
              kind: 'clod',
            });
          } else {
            const lx = (60 + Math.random() * 24) * this.d * sS;
            const ly = -(12 + load * 14 + Math.random() * 6) * this.d * sS;
            this.plowClods.push({
              x: this.plowX + this.plowDir * lx,
              y: this.plowY + ly,
              vx: this.plowDir * (this.plowSpeed * 0.22 + (Math.random() - 0.45) * 95 * this.d * speedNorm),
              vy: -(70 + Math.random() * 105 * (0.6 + load * 0.5)) * this.d * speedNorm,
              r: (0.85 + Math.random() * 1.45) * this.d * Math.max(0.75, sS),
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 8,
              life: 0,
              maxLife: 0.52 + Math.random() * 0.42,
              seed: Math.random() * 100,
              bounced: false,
              kind: 'spray',
            });
          }
        }
      }
    }

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const p = this.smokePuffs[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 2.5 * this.d * dt;
      if (p.life >= p.maxLife) this.smokePuffs.splice(i, 1);
    }

    for (let i = this.plowClods.length - 1; i >= 0; i--) {
      const c = this.plowClods[i];
      c.life += dt;
      const gAcc = c.kind === 'clod' ? 620 * this.d : 340 * this.d;
      c.vy += gAcc * dt;
      c.vx *= Math.max(0, 1 - (c.kind === 'clod' ? 0.8 : 1.8) * dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;

      const groundY = this.h - 2.5 * this.d - this.pileAt(c.x);
      if (c.kind === 'clod' && c.y >= groundY && c.vy > 0) {
        if (!c.bounced) {
          c.bounced = true;
          c.y = groundY;
          c.vy = -c.vy * (0.26 + Math.random() * 0.14);
          c.vx *= 0.65;
          c.vrot *= 0.5;
          c.r *= 0.82;
        } else {
          c.y = groundY;
          c.vy = 0;
          c.vx *= 0.82;
          c.vrot *= 0.5;
        }
      }
      if (c.life >= c.maxLife || c.y > this.h + 12 * this.d) {
        this.plowClods.splice(i, 1);
      }
    }
  }

  private updateFireworks(dt: number) {
    // 1. Opening gift boxes & flying lids
    for (let i = this.giftOpenBoxes.length - 1; i >= 0; i--) {
      const box = this.giftOpenBoxes[i];
      box.life += dt;
      box.lidVy += 520 * this.d * dt;
      box.lidX += box.lidVx * dt;
      box.lidY += box.lidVy * dt;
      box.lidRot += box.lidVrot * dt;
      if (box.life >= box.maxLife) this.giftOpenBoxes.splice(i, 1);
    }

    // 2. Rising aerial mortar shells
    const goldRgb = parseHex('#FFD97D');
    for (let i = this.fireworkRockets.length - 1; i >= 0; i--) {
      const rk = this.fireworkRockets[i];
      rk.life += dt;
      rk.vy += rk.gravity * dt;
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;

      rk.trailAcc += dt;
      if (rk.trailAcc >= 0.014) {
        rk.trailAcc = 0;
        rk.trail.push({ x: rk.x, y: rk.y });
        if (rk.trail.length > 14) rk.trail.shift();
      }

      // Shed golden propellant sparks & translucent trail smoke
      rk.sparkAcc += dt * 42;
      while (rk.sparkAcc >= 1) {
        rk.sparkAcc -= 1;
        if (this.fireworkSparks.length < 900) {
          this.fireworkSparks.push({
            x: rk.x + (Math.random() - 0.5) * 2.5 * this.d,
            y: rk.y + (Math.random() - 0.5) * 2.5 * this.d,
            vx: -rk.vx * 0.14 + (Math.random() - 0.5) * 32 * this.d,
            vy: -rk.vy * 0.14 + (15 + Math.random() * 25) * this.d,
            trail: [{ x: rk.x, y: rk.y }],
            trailAcc: 0,
            r: (1.0 + Math.random() * 0.9) * this.d,
            color: '#FFE08A',
            rgb: goldRgb,
            life: 0,
            maxLife: 0.22 + Math.random() * 0.18,
            drag: 3.0,
            gravity: 110 * this.d,
            twinkleOffset: Math.random() * 10,
            kind: 'propellant',
          });
        }
      }

      const breeze = (Math.sin(this.t * 0.45) * 14 + this.tilt * 22) * this.d;
      rk.smokeAcc += dt * 16;
      while (rk.smokeAcc >= 1) {
        rk.smokeAcc -= 1;
        if (this.fireworkSmoke.length < 160) {
          this.fireworkSmoke.push({
            x: rk.x,
            y: rk.y,
            vx: (Math.random() - 0.5) * 14 * this.d + breeze * 0.25,
            vy: (Math.random() - 0.5) * 10 * this.d,
            r: (4 + Math.random() * 3.5) * this.d,
            grow: 12 * this.d,
            life: 0,
            maxLife: 0.85 + Math.random() * 0.35,
            alpha: 0.14,
            tint: goldRgb,
          });
        }
      }

      if (rk.life >= rk.flightTime) {
        this.fireworkRockets.splice(i, 1);
        this.detonateFirework(rk.x, rk.y, rk.color, rk.secondaryColor, rk.style);
      }
    }

    // 3. Burst flashes & snow reflections
    for (let i = this.fireworkFlashes.length - 1; i >= 0; i--) {
      const fl = this.fireworkFlashes[i];
      fl.life += dt;
      if (fl.life >= fl.maxLife) this.fireworkFlashes.splice(i, 1);
    }

    // 4. Illuminated smoke clouds
    const smokeBreeze = (Math.sin(this.t * 0.45) * 14 + this.tilt * 22) * this.d + this.snowGust * 1.15;
    for (let i = this.fireworkSmoke.length - 1; i >= 0; i--) {
      const sm = this.fireworkSmoke[i];
      sm.life += dt;
      sm.x += (sm.vx + smokeBreeze * 0.22) * dt;
      sm.y += sm.vy * dt;
      sm.vx *= Math.max(0, 1 - 1.2 * dt);
      sm.vy *= Math.max(0, 1 - 1.2 * dt);
      sm.r += sm.grow * dt;
      if (sm.life >= sm.maxLife) this.fireworkSmoke.splice(i, 1);
    }

    // 5. Stars, willow tails, crackles, crossettes & embers
    const crackleRgb = parseHex('#FFF3C4');
    const emberRgb = parseHex('#FF9E44');
    for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
      const sp = this.fireworkSparks[i];
      sp.life += dt;

      const dragFactor = Math.exp(-sp.drag * dt);
      sp.vx = sp.vx * dragFactor + smokeBreeze * 0.16 * dt;
      sp.vy = sp.vy * dragFactor + sp.gravity * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      sp.trailAcc += dt;
      const trailStep = sp.kind === 'willow' ? 0.018 : 0.016;
      if (sp.trailAcc >= trailStep) {
        sp.trailAcc = 0;
        sp.trail.push({ x: sp.x, y: sp.y });
        const maxLen = sp.kind === 'willow' ? 14 : sp.kind === 'star' || sp.kind === 'crossette' ? 9 : 5;
        if (sp.trail.length > maxLen) sp.trail.shift();
      }

      // Willow & chrysanthemum stars shed glowing micro-embers along their arc
      if (
        (sp.kind === 'willow' || sp.kind === 'star') &&
        sp.emberAcc !== undefined &&
        sp.life < sp.maxLife * 0.85 &&
        this.fireworkSparks.length < 1300
      ) {
        sp.emberAcc += dt * (sp.kind === 'willow' ? 18 : 7);
        while (sp.emberAcc >= 1) {
          sp.emberAcc -= 1;
          this.fireworkSparks.push({
            x: sp.x + (Math.random() - 0.5) * 2 * this.d,
            y: sp.y + (Math.random() - 0.5) * 2 * this.d,
            vx: sp.vx * 0.15 + (Math.random() - 0.5) * 18 * this.d,
            vy: sp.vy * 0.15 + (Math.random() - 0.5) * 18 * this.d,
            trail: [{ x: sp.x, y: sp.y }],
            trailAcc: 0,
            r: (0.75 + Math.random() * 0.65) * this.d,
            color: '#FFB454',
            rgb: sp.kind === 'willow' ? goldRgb : emberRgb,
            life: 0,
            maxLife: 0.25 + Math.random() * 0.25,
            drag: 3.4,
            gravity: 90 * this.d,
            twinkleOffset: Math.random() * 10,
            kind: 'ember',
          });
        }
      }

      // Crossette mid-air split into 4 crisp perpendicular stars
      if (
        sp.kind === 'crossette' &&
        !sp.splitDone &&
        sp.splitTime !== undefined &&
        sp.life >= sp.splitTime
      ) {
        sp.splitDone = true;
        const baseAng = Math.atan2(sp.vy, sp.vx);
        const subSpd = (78 + Math.random() * 34) * this.d;
        for (let k = 0; k < 4; k++) {
          const a = baseAng + k * (Math.PI * 0.5) + Math.PI * 0.25;
          this.fireworkSparks.push({
            x: sp.x,
            y: sp.y,
            vx: sp.vx * 0.35 + Math.cos(a) * subSpd,
            vy: sp.vy * 0.35 + Math.sin(a) * subSpd,
            trail: [{ x: sp.x, y: sp.y }],
            trailAcc: 0,
            r: sp.r * 0.68,
            color: sp.color,
            rgb: sp.rgb,
            life: 0,
            maxLife: 0.48 + Math.random() * 0.22,
            drag: 2.2,
            gravity: 130 * this.d,
            twinkleOffset: Math.random() * 12,
            kind: 'star',
          });
        }
        this.fireworkSparks.splice(i, 1);
        continue;
      }

      // Crackle stars pop into rapid white-gold strobe sparks
      if (
        sp.kind === 'crackle' &&
        !sp.splitDone &&
        sp.splitTime !== undefined &&
        sp.life >= sp.splitTime
      ) {
        sp.splitDone = true;
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * Math.PI * 2;
          const spd = (32 + Math.random() * 58) * this.d;
          this.fireworkSparks.push({
            x: sp.x,
            y: sp.y,
            vx: sp.vx * 0.22 + Math.cos(a) * spd,
            vy: sp.vy * 0.22 + Math.sin(a) * spd,
            trail: [{ x: sp.x, y: sp.y }],
            trailAcc: 0,
            r: (1.5 + Math.random() * 1.1) * this.d,
            color: '#FFF3C4',
            rgb: crackleRgb,
            life: 0,
            maxLife: 0.22 + Math.random() * 0.16,
            drag: 2.9,
            gravity: 95 * this.d,
            twinkleOffset: Math.random() * 15,
            kind: 'ember',
            strobeFreq: 48,
          });
        }
        this.fireworkSparks.splice(i, 1);
        continue;
      }

      if (sp.life >= sp.maxLife) this.fireworkSparks.splice(i, 1);
    }
  }

  public step(dtRaw: number) {
    if (this.w === 0 || this.h === 0) return;
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));
    this.t += dt;

    this.updateElves(dt);
    this.updateIcicles(dt);
    this.beaconPhase += dt;
    this.updatePlowEffects(dt);
    this.updateFireworks(dt);
    // Subtle cold breath wisps from active elves in chilly twilight/night air
    if (this.elvesOn && this.elves.length > 0 && this.puffs.length < 320 && this.nightF > 0.25) {
      for (const e of this.elves) {
        if (Math.random() < dt * 0.72) {
          this.puffs.push({
            x: e.x + (e.dir >= 0 ? 1 : -1) * 8 * this.d * e.size,
            y: this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0) - 29 * this.d * e.size,
            vx: ((e.dir >= 0 ? 1 : -1) * 12 + this.snowGust * 0.35) * this.d,
            vy: -(10 + Math.random() * 10) * this.d,
            maxLife: 0.42 + Math.random() * 0.2,
            r: (1.2 + Math.random() * 1.0) * this.d * Math.max(0.7, e.size),
            big: false,
            life: 0,
          });
        }
      }
    }
    if (this.bellOn) {
      const gustSway = Math.max(-0.22, Math.min(0.22, this.snowGust / Math.max(1, 140 * this.d)));
      const targetIdle =
        Math.sin(this.t * 0.85) * 0.024 + Math.sin(this.t * 1.93 + 0.7) * 0.011 + gustSway;
      const bellAccel =
        -38 * Math.sin(this.bellAngle - targetIdle) - 1.95 * this.bellAngVel;
      this.bellAngVel += bellAccel * dt;
      this.bellAngle += this.bellAngVel * dt;

      // Coupled clapper pendulum inertia & inner rim bounce
      const clapAccel =
        -68 * (this.bellClapperAngle - this.bellAngle * 0.35) -
        5.2 * this.bellClapperVel -
        bellAccel * 0.34;
      this.bellClapperVel += clapAccel * dt;
      this.bellClapperAngle += this.bellClapperVel * dt;
      if (this.bellClapperAngle > 0.38) {
        this.bellClapperAngle = 0.38;
        this.bellClapperVel = -Math.abs(this.bellClapperVel) * 0.55;
      } else if (this.bellClapperAngle < -0.38) {
        this.bellClapperAngle = -0.38;
        this.bellClapperVel = Math.abs(this.bellClapperVel) * 0.55;
      }

      this.bellRingTimer = Math.max(0, this.bellRingTimer - dt);

      if (this.bellStyle === 10) {
        const ringBoost = this.bellRingTimer > 0 ? 1 + this.bellRingTimer * 1.2 : 1;
        for (const bs of this.bellSnow) {
          bs.vx += Math.sin(this.t * 2.3 + bs.phase) * 9 * ringBoost * dt;
          bs.vy += (7.5 - Math.cos(this.t * 1.7 + bs.phase) * 4.5) * dt;
          bs.vx *= Math.max(0, 1 - 1.4 * dt);
          bs.vy *= Math.max(0, 1 - 1.1 * dt);
          bs.x += bs.vx * dt;
          bs.y += bs.vy * dt;
          const dist = Math.hypot(bs.x, bs.y);
          if (dist > 11.8) {
            const nx = bs.x / dist;
            const ny = bs.y / dist;
            bs.x = nx * 11.6;
            bs.y = ny * 11.6;
            if (bs.y > 7.5) {
              bs.y = -9.5 + Math.random() * 4;
              bs.x = (Math.random() - 0.5) * 14;
              bs.vx = (Math.random() - 0.5) * 8;
              bs.vy = 2 + Math.random() * 6;
            } else {
              bs.vx *= -0.45;
              bs.vy *= -0.45;
            }
          }
        }
      }
    }

    const rp = 80 * this.d;
    const rp2 = rp * rp;
    const damp = Math.max(0, 1 - 2.5 * dt);
    const vmax = 900 * this.d;
    const effectiveRawTilt =
      Math.abs(this.settings.sim_tilt) > 1
        ? Math.max(-1, Math.min(1, this.settings.sim_tilt / 100))
        : this.tiltRaw;

    const tgt = this.tiltSnowOn || this.tiltManOn || this.tiltLedgeOn ? effectiveRawTilt : 0;
    this.tilt += (tgt - this.tilt) * Math.min(1, 8 * dt);
    const drift = this.tiltSnowOn ? this.tilt * 0.9 : 0;

    if (this.snowRealistic) {
      this.snowGustTimer -= dt;
      if (this.snowGustTimer <= 0) {
        this.snowGustTimer = 3.2 + Math.random() * 5.2;
        const calm = Math.random() < 0.28;
        this.snowGustTarget = calm ? 0 : (Math.random() - 0.5) * 42 * this.d;
      }
      this.snowGust += (this.snowGustTarget - this.snowGust) * Math.min(1, 0.72 * dt);
    } else {
      this.snowGust = 0;
    }

    for (const f of this.flakes) {
      if (!this.snowOn) continue;
      if (this.touchActive) {
        const dx = f.x - this.touchX;
        const dy = f.y - this.touchY;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < rp2 && dist2 > 0.01) {
          const dist = Math.sqrt(dist2);
          const acc = (600 + 1400 * (1 - dist / rp)) * this.d * dt;
          f.pvx += (dx / dist) * acc;
          f.pvy += (dy / dist) * acc;
        }
      }
      f.pvx = Math.max(-vmax, Math.min(vmax, f.pvx * damp));
      f.pvy = Math.max(-vmax, Math.min(vmax, f.pvy * damp));

      if (this.snowRealistic) {
        const depthSpeed = 0.54 + f.depth * 0.92;
        const swirl =
          Math.sin(f.x * 0.0065 / Math.max(0.5, this.d) + this.t * 0.55) *
          Math.cos(f.y * 0.0055 / Math.max(0.5, this.d) - this.t * 0.42);
        const updraft =
          Math.cos(f.x * 0.0048 / Math.max(0.5, this.d) - this.t * 0.46 + f.ph * 0.3) *
          (0.22 - 0.08 * f.depth);
        const flutterWave = Math.sin(f.ph + this.t * (f.kind === 1 ? 1.65 : 1.15) * f.flutter);
        const dragMul =
          f.kind === 1
            ? 0.84 - 0.2 * Math.abs(flutterWave)
            : f.kind === 2
            ? 0.9 - 0.14 * Math.abs(flutterWave)
            : 0.96 - 0.1 * Math.abs(swirl);
        const fallV = Math.max(12 * this.d, f.vy * depthSpeed * dragMul * (1 - updraft) * this.speedF);

        const gustGain = 1.32 - 0.45 * f.depth;
        const lateralSway =
          (flutterWave * (f.kind === 1 ? 24 : f.kind === 2 ? 18 : 13) +
            swirl * 16 +
            Math.cos(f.ph * 1.5 + this.t * 2.2 * f.flutter) * 6) *
          this.d *
          (0.65 + 0.55 * f.depth);
        const windPush = this.snowGust * gustGain;

        f.y += (fallV + f.pvy) * dt;
        f.x += (lateralSway + windPush + f.pvx + drift * fallV * 1.15) * dt;
        f.rot += f.spin * (0.75 + 0.45 * Math.abs(swirl)) * dt;
        f.tumble += f.tumbleSpd * (0.85 + 0.35 * Math.abs(flutterWave)) * dt;
      } else if (f.kind === 0) {
        f.y += (f.vy * this.speedF + f.pvy) * dt;
        f.x += (Math.sin(f.ph + this.t * 0.8) * 14 * this.d + f.pvx + drift * f.vy * this.speedF) * dt;
      } else {
        const flutterWave = Math.sin(f.ph + this.t * (f.kind === 1 ? 1.65 : 1.15) * f.flutter);
        const dragSlowdown =
          f.kind === 1 ? 1 - 0.24 * Math.abs(flutterWave) : 1 - 0.12 * Math.abs(flutterWave);
        const fallV = f.vy * (f.kind === 1 ? 0.82 : 0.9) * dragSlowdown * this.speedF;
        const glideVx =
          (flutterWave * (f.kind === 1 ? 26 : 19) +
            Math.cos(f.ph * 1.6 + this.t * 2.4 * f.flutter) * (f.kind === 1 ? 8 : 4)) *
          this.d;
        f.y += (fallV + f.pvy) * dt;
        f.x += (glideVx + f.pvx + drift * fallV * (f.kind === 1 ? 1.25 : 1.1)) * dt;
        f.rot += f.spin * dt;
      }
      if (f.x < -14 * this.d) f.x += this.w + 28 * this.d;
      if (f.x > this.w + 14 * this.d) f.x -= this.w + 28 * this.d;

      const col = Math.max(0, Math.min(this.pile.length - 1, Math.floor(f.x / this.colW)));
      if (f.y >= this.h - 4 * this.d - this.pile[col]) {
        this.addToPile(col, f.r * 0.35 * this.accF);
        this.spawnFlake(f, true);
      }
    }

    if (!this.snowOn) {
      this.pile.fill(0);
    }
    for (let i = 1; i < this.pile.length - 1; i++) {
      const avg = (this.pile[i - 1] + this.pile[i + 1]) / 2;
      this.pile[i] += (avg - this.pile[i]) * 0.02;
    }

    // Snowman drag, tilt, fall-to-ground, and wobble
    const elfPushingSnowman = this.elves.some(
      (e) => e.mode === 2 && e.phase === 1 && e.pushSubPhase === 'push'
    );
    const homeX = this.w * 0.22;
    if (this.snowmanX === 0) this.snowmanX = homeX;
    const lim = 28 * this.d * this.snowmanSize;
    if (this.draggingSnowman) {
      if (performance.now() - this.dragLastTimeMs > 45) {
        this.dragTiltTarget *= Math.max(0, 1 - 12 * dt);
      }
      this.wobbleA += (this.dragTiltTarget - this.wobbleA) * Math.min(1, 14 * dt);
      this.wobbleV = 0;
      this.rollAngle = 0;
    } else if (elfPushingSnowman) {
      this.snowmanVx = 0;
      this.rollAngle = 0;
    } else if (this.collapsed || this.standingUp) {
      this.snowmanVx = 0;
      this.rollAngle = 0;
    } else if (this.snowmanJumpY > 0) {
      // Falling back straight/upright to the ground
      this.snowmanVx = 0;
      this.rollAngle = 0;
    } else if (
      this.tiltManOn &&
      this.snowmanScale >= 0.9 &&
      Math.abs(this.tilt) > this.tiltThr
    ) {
      this.snowmanVx += this.tilt * 1100 * this.d * dt;
      this.snowmanVx *= Math.max(0, 1 - 1.15 * dt);
      this.snowmanX += this.snowmanVx * dt;
      if (this.snowmanX < lim) {
        this.snowmanX = lim;
        this.snowmanVx = Math.abs(this.snowmanVx) * 0.25;
      }
      if (this.snowmanX > this.w - lim) {
        this.snowmanX = this.w - lim;
        this.snowmanVx = -Math.abs(this.snowmanVx) * 0.25;
      }
      // Stay upright (never spin/roll), lean into slide direction, trail snow dust
      this.rollAngle = 0;
      const leanTarget = Math.max(-14, Math.min(14, this.snowmanVx / (24 * this.d)));
      this.wobbleA += (leanTarget - this.wobbleA) * Math.min(1, 10 * dt);
      this.wobbleV = 0;
      if (Math.abs(this.snowmanVx) > 12 * this.d && Math.random() < Math.min(0.95, Math.abs(this.snowmanVx) / (155 * this.d))) {
        this.emitSnowmanPowder(1, Math.sign(this.snowmanVx));
      }
    } else if (Math.abs(this.snowmanVx) > 4 * this.d) {
      this.snowmanX += this.snowmanVx * dt;
      this.snowmanVx *= Math.max(0, 1 - 3.4 * dt);
      if (this.snowmanX < lim) {
        this.snowmanX = lim;
        this.snowmanVx = Math.abs(this.snowmanVx) * 0.25;
      }
      if (this.snowmanX > this.w - lim) {
        this.snowmanX = this.w - lim;
        this.snowmanVx = -Math.abs(this.snowmanVx) * 0.25;
      }
      this.rollAngle = 0;
      const leanTarget = Math.max(-14, Math.min(14, this.snowmanVx / (24 * this.d)));
      this.wobbleA += (leanTarget - this.wobbleA) * Math.min(1, 10 * dt);
      this.wobbleV = 0;
      if (Math.random() < Math.min(0.85, Math.abs(this.snowmanVx) / (175 * this.d))) {
        this.emitSnowmanPowder(1, Math.sign(this.snowmanVx));
      }
    } else {
      this.snowmanVx = 0;
      this.rollAngle = 0;
    }

    // Vertical fall / double-tap hop physics
    if (!this.draggingSnowman && (this.snowmanJumpY > 0 || this.snowmanJumpVy !== 0)) {
      this.snowmanJumpY += this.snowmanJumpVy * dt;
      this.snowmanJumpVy -= 920 * this.d * dt;
      if (this.snowmanJumpY <= 0) {
        const impactVy = Math.abs(this.snowmanJumpVy);
        this.snowmanJumpY = 0;
        if (this.breakOnLand) {
          this.breakOnLand = false;
          this.snowmanJumpVy = 0;
          this.collapseSnowman(impactVy, 0);
          this.burst(this.snowmanX, this.snowmanY - 22 * this.d);
        } else if (impactVy > 150 * this.d && !this.collapsed && !this.standingUp) {
          this.snowmanJumpVy = impactVy * 0.25;
          this.emitSnowmanPowder(5, 0);
        } else {
          this.snowmanJumpVy = 0;
        }
      }
    }

    // Snowman growth, wobble, collapse, and smooth stand-up after 2 seconds
    const sx = this.snowmanX;
    const targetY = this.h - 4 * this.d - this.pileAt(sx);
    if (!this.snowmanInit) {
      this.snowmanY = targetY;
      this.snowmanInit = true;
    } else {
      this.snowmanY += (targetY - this.snowmanY) * Math.min(1, 6 * dt);
    }

    if (this.snowmanRespawnTimer > 0) {
      this.snowmanRespawnTimer = Math.max(0, this.snowmanRespawnTimer - dt);
    }
    if (
      !this.collapsed &&
      !this.standingUp &&
      this.snowmanRespawnTimer <= 0 &&
      this.pileAt(sx) >= 6 * this.d &&
      this.snowmanScale < 1
    ) {
      this.snowmanScale = Math.min(1, this.snowmanScale + dt / 3);
    }

    if (this.collapsed || this.standingUp) {
      this.wobbleV = 0;
      this.wobbleA = 0;
    } else if (!this.draggingSnowman && !elfPushingSnowman) {
      this.wobbleV += (-70 * this.wobbleA - 5 * this.wobbleV) * dt;
      this.wobbleA += this.wobbleV * dt;
    }

    if (this.collapsed) {
      if (this.collapseP < 1) {
        this.collapseP = Math.min(1, this.collapseP + dt / 0.24);
      } else {
        this.collapseWait += dt;
        if (this.collapseWait >= this.collapseRebuildDelay) {
          this.collapsed = false;
          this.standingUp = true;
          this.collapseWait = 0;
          this.snowmanScale = 1;
        }
      }
    } else if (this.standingUp) {
      this.collapseP = Math.max(0, this.collapseP - dt / 0.75);
      // Swirling powder grains gathering upward as the snowman reforms
      if (this.snowmanDebris.length < 260 && Math.random() < Math.min(1, dt * 42)) {
        const sc = Math.max(0.5, this.snowmanScale * this.snowmanSize);
        const side = Math.random() < 0.5 ? -1 : 1;
        const startOffset = (16 + Math.random() * 24) * this.d * sc;
        this.snowmanDebris.push({
          x: this.snowmanX + side * startOffset,
          y: this.snowmanY - Math.random() * 14 * this.d * sc,
          vx: -side * (24 + Math.random() * 34) * this.d,
          vy: -(38 + Math.random() * 54) * this.d,
          r: (0.9 + Math.random() * 1.4) * this.d,
          kind: 'powder',
          rot: 0,
          vrot: 0,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25,
          alpha: 0.78,
          stretch: 1,
          seed: Math.random() * 10,
          bounced: false,
          settled: false,
        });
      }
      if (this.collapseP <= 0) {
        this.collapseP = 0;
        this.standingUp = false;
        this.wobbleV = 0;
        this.wobbleA = 0;
      }
    }

    // Update snowman shatter powder, mist & compacted snow clumps
    for (let i = this.snowmanDebris.length - 1; i >= 0; i--) {
      const db = this.snowmanDebris[i];
      db.life += dt;
      if (db.kind === 'mist') {
        const drag = Math.exp(-3.1 * dt);
        db.vx = db.vx * drag + this.tilt * 50 * this.d * dt;
        db.vy = db.vy * drag - 10 * this.d * dt;
        db.x += db.vx * dt;
        db.y += db.vy * dt;
        db.r += 16 * this.d * dt;
      } else if (db.kind === 'powder') {
        const drag = Math.exp(-2.35 * dt);
        const swirl = Math.sin(this.t * 7.2 + db.seed) * 32 * this.d;
        db.vx = db.vx * drag + (swirl + this.tilt * 85 * this.d) * dt;
        db.vy = db.vy * Math.exp(-1.25 * dt) + 235 * this.d * dt;
        db.x += db.vx * dt;
        db.y += db.vy * dt;
        const floorY = this.h - 4 * this.d - this.pileAt(db.x);
        if (db.y >= floorY) {
          db.y = floorY;
          db.vy = 0;
          db.vx *= Math.exp(-6 * dt);
          db.life += dt * 1.4;
        }
      } else {
        // Compacted snow clump
        if (!db.settled) {
          db.vy += 880 * this.d * dt;
          db.vx *= Math.exp(-0.85 * dt);
          db.x += db.vx * dt;
          db.y += db.vy * dt;
          db.rot += db.vrot * dt;
          const floorY = this.h - 4 * this.d - this.pileAt(db.x) - db.r * 0.45;
          if (db.y >= floorY) {
            db.y = floorY;
            if (!db.bounced && Math.abs(db.vy) > 90 * this.d) {
              db.bounced = true;
              db.vy = -Math.abs(db.vy) * 0.24;
              db.vx *= 0.48;
              db.vrot *= 0.35;
              // Tiny powder splash on clump bounce
              for (let k = 0; k < 2; k++) {
                if (this.snowmanDebris.length >= 260) break;
                this.snowmanDebris.push({
                  x: db.x + (Math.random() - 0.5) * 4 * this.d,
                  y: floorY,
                  vx: (Math.random() - 0.5) * 45 * this.d,
                  vy: -(18 + Math.random() * 34) * this.d,
                  r: (0.7 + Math.random() * 1.1) * this.d,
                  kind: 'powder',
                  rot: 0,
                  vrot: 0,
                  life: 0,
                  maxLife: 0.45 + Math.random() * 0.3,
                  alpha: 0.65,
                  stretch: 1,
                  seed: Math.random() * 10,
                  bounced: false,
                  settled: false,
                });
              }
            } else {
              db.settled = true;
              db.vy = 0;
              db.vx = 0;
              db.vrot = 0;
            }
          }
        } else if (this.standingUp) {
          // Draw settled clumps back away smoothly while rebuilding
          db.life += dt * 1.8;
        }
      }
      if (db.life >= db.maxLife || db.x < -60 * this.d || db.x > this.w + 60 * this.d) {
        this.snowmanDebris.splice(i, 1);
      }
    }

    // Tilt slides snow pile
    if (this.snowOn && this.tiltSnowOn && Math.abs(this.tilt) > this.tiltThr) {
      const frac = Math.min(0.4, (Math.abs(this.tilt) - this.tiltThr) * 6 * dt);
      const capP = this.maxPileH * 2.5;
      if (this.tilt > 0) {
        for (let i = this.pile.length - 2; i >= 0; i--) {
          const mv = this.pile[i] * frac;
          this.pile[i] -= mv;
          this.pile[i + 1] = Math.min(capP, this.pile[i + 1] + mv);
        }
      } else {
        for (let i = 1; i < this.pile.length; i++) {
          const mv = this.pile[i] * frac;
          this.pile[i] -= mv;
          this.pile[i - 1] = Math.min(capP, this.pile[i - 1] + mv);
        }
      }
    }

    // Time & shooting stars
    this.timeCheck -= dt;
    if (this.timeCheck <= 0) {
      this.timeCheck = 1;
      this.updateTime();
    }
    this.nightNow = this.hourNow >= 18 || this.hourNow < 7;
    const darkScene =
      this.bgImg !== null
        ? this.bgLuma * (1 - this.dimAlpha) < 0.35 && this.nightF > 0.5
        : this.nightF > 0.6;
    if (
      this.starsOn &&
      (!this.starsNight || this.nightNow) &&
      darkScene &&
      this.t >= this.nextShootT
    ) {
      this.spawnShoot();
      this.nextShootT = this.t + this.starsInterval * (0.6 + 0.8 * Math.random());
    }
    for (let i = this.shoots.length - 1; i >= 0; i--) {
      const sh = this.shoots[i];
      sh.life += dt;
      sh.x += sh.ux * sh.speed * dt;
      sh.y += sh.uy * sh.speed * dt;
      if (sh.life >= sh.maxLife) this.shoots.splice(i, 1);
    }

    // App icon snow ledges + tilt powder slide
    const tiltLedgeThr = Math.max(0.08, this.tiltThr * 0.55);
    const tiltSliding = this.tiltLedgeOn && Math.abs(this.tilt) > tiltLedgeThr;
    const slideDir = this.tilt >= 0 ? 1 : -1;
    const slidePower = Math.min(1.6, Math.abs(this.tilt) * 1.45);
    if (this.ledgeOn) {
      const cap = 9 * this.d;
      const rate = 0.035 * this.d * this.ledgeF * this.densityF;
      const hw = this.iconSize * 0.5 * 0.95;
      for (let i = 0; i < this.ledge.length; i++) {
        if (this.ledgeDisabled.has(i)) {
          this.ledge[i] = 0;
          this.ledgeSlide[i] = 0;
          continue;
        }
        this.ledge[i] += rate * this.ledgeRate[i] * dt;
        if (tiltSliding && this.ledge[i] > 0.5 * this.d) {
          this.ledgeSlide[i] = Math.max(
            -1,
            Math.min(1, this.ledgeSlide[i] + (slideDir - this.ledgeSlide[i]) * Math.min(1, 5.5 * dt))
          );
          const drain = (3.8 + 4.8 * slidePower) * this.d * dt;
          const taken = Math.min(this.ledge[i], drain);
          this.ledge[i] -= taken;
          if (this.chunks.length < 460 && Math.random() < Math.min(0.95, dt * (28 + 26 * slidePower))) {
            const [px, py] = this.ledgePos(i);
            const emitCount = slidePower > 0.85 ? 2 : 1;
            for (let q = 0; q < emitCount; q++) {
              const offsetFrac = 0.25 + 0.7 * Math.random();
              this.chunks.push({
                x: px + slideDir * hw * offsetFrac + (Math.random() - 0.5) * 4 * this.d,
                y: py - Math.random() * taken * 0.9,
                vx: slideDir * (35 + Math.random() * 85 * slidePower) * this.d,
                vy: (-12 + Math.random() * 30) * this.d,
                r: (1.1 + Math.random() * 2.1) * this.d,
                powder: true,
                alpha: 0.55 + Math.random() * 0.4,
                wisp: 1.3 + Math.random() * 1.1,
                phase: Math.random() * Math.PI * 2,
              });
            }
          }
        } else {
          this.ledgeSlide[i] *= Math.max(0, 1 - 4.5 * dt);
        }
        if (this.ledge[i] >= cap) {
          // Garde la neige au maximum sans la remettre a zero : elle deborde en poussiere tres fine
          this.ledge[i] = cap;
          const spillProb = Math.min(0.92, dt * (3.8 + 3.2 * this.ledgeF * this.densityF));
          if (this.snowOn && this.chunks.length < 480 && Math.random() < spillProb) {
            const [px, py] = this.ledgePos(i);
            for (const side of [-1, 1]) {
              if (this.chunks.length >= 480) break;
              this.chunks.push({
                x: px + side * (hw + Math.random() * 1.6 * this.d),
                y: py + (1.5 + Math.random() * 6.5) * this.d,
                vx: side * (3 + Math.random() * 9) * this.d,
                vy: (10 + Math.random() * 18) * this.d,
                r: (0.42 + Math.random() * 0.65) * this.d,
                powder: true,
                alpha: 0.34 + Math.random() * 0.38,
                wisp: 1.85,
                phase: Math.random() * Math.PI * 2,
              });
            }
          }
        }
      }
    }
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const ck = this.chunks[i];
      if (ck.powder) {
        ck.vy += 220 * this.d * dt;
        const swirl = Math.sin(this.t * 6.2 + (ck.phase ?? 0)) * 28 * this.d;
        ck.vx = ck.vx * Math.max(0, 1 - 1.55 * dt) + (swirl + this.tilt * 115 * this.d) * dt;
        ck.x += ck.vx * dt;
        ck.y += ck.vy * dt;
        if (ck.x < -20 * this.d) ck.x = -20 * this.d;
        if (ck.x > this.w + 20 * this.d) ck.x = this.w + 20 * this.d;
      } else {
        ck.vy += 900 * this.d * dt;
        ck.vx *= Math.max(0, 1 - 0.8 * dt);
        ck.x += ck.vx * dt;
        ck.y += ck.vy * dt;
      }
      const col = Math.max(0, Math.min(this.pile.length - 1, Math.floor(ck.x / this.colW)));
      if (ck.y >= this.h - 4 * this.d - this.pile[col]) {
        // La neige qui tombe des applications se dissipe sans faire monter le niveau au sol
        this.chunks.splice(i, 1);
      }
    }

    // Santa flying in smooth waves + turbo + character waves + golden parachute gifts
    if (this.santaBubbleTimer > 0) {
      this.santaBubbleTimer = Math.max(0, this.santaBubbleTimer - dt);
      if (this.santaBubbleTimer <= 0) this.santaBubbleText = '';
    }
    if (this.santaWaveTimer > 0) {
      this.santaWaveTimer = Math.max(0, this.santaWaveTimer - dt);
    }
    if (this.reindeerTurboTimer > 0) {
      this.reindeerTurboTimer = Math.max(0, this.reindeerTurboTimer - dt);
    }
    if (this.santaSnowmanWaveCd > 0) {
      this.santaSnowmanWaveCd = Math.max(0, this.santaSnowmanWaveCd - dt);
    }

    if (this.santaState === 0) {
      if (this.santaOn && this.santaInterval > 0 && this.t - this.lastSantaEnd > this.santaInterval) {
        this.startSanta();
      }
    } else {
      this.santaTimer += dt;
      const depthSpd = 0.78 + 0.36 * this.santaDepth;
      const turboMul = this.reindeerTurboTimer > 0 ? 1 + 0.85 * Math.min(1, this.reindeerTurboTimer / 0.8) : 1;
      const effScale = this.santaScale * this.santaDepth;
      this.santaX += this.santaDir * this.santaSpeed * depthSpd * turboMul * dt;
      const wave = this.santaWaveAt(this.santaX);
      const turboHop =
        this.reindeerTurboTimer > 0
          ? Math.sin(Math.min(1, this.reindeerTurboTimer / 1.7) * Math.PI) * 14 * this.d
          : 0;
      this.santaFeetY = wave.y - turboHop;
      this.santaPitch = wave.pitch + (this.reindeerTurboTimer > 0 ? -0.08 * this.santaDir : 0);

      // Snowman & elves wave/hop happily when Santa passes overhead
      if (
        this.snowmanOn &&
        !this.collapsed &&
        !this.standingUp &&
        !this.draggingSnowman &&
        this.snowmanJumpY < 1 &&
        this.santaSnowmanWaveCd <= 0 &&
        Math.abs(this.santaX - this.snowmanX) < 105 * this.d
      ) {
        this.snowmanJumpVy = 175 * this.d;
        this.wobbleV = (Math.random() < 0.5 ? 1 : -1) * 105;
        this.emitFunPopups(this.snowmanX, this.snowmanY - 76 * this.d * this.snowmanSize, 3, true);
        this.santaSnowmanWaveCd = 2.8;
      }
      for (const e of this.elves) {
        if (
          !e.dragging &&
          (e.jumpY ?? 0) < 1 &&
          Math.abs(this.santaX - e.x) < 92 * this.d &&
          Math.random() < dt * 2.8
        ) {
          e.jumpVy = 148 * this.d;
          const egy = this.h - 4 * this.d - this.pileAt(e.x);
          this.emitFunPopups(e.x, egy - 42 * this.d * e.size, 2, true);
        }
      }

      const uS = this.d * effScale;
      const rot = this.santaPitch * this.santaDir * 0.85;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      this.santaDustAcc += (this.reindeerTurboTimer > 0 ? 320 : 195) * dt;
      while (this.santaDustAcc >= 1) {
        this.santaDustAcc -= 1;
        if (this.santaDust.length < 560) {
          const lx = -this.santaDir * (26 + Math.random() * 24) * uS;
          const ly = -(1 + Math.random() * 19) * uS;
          this.santaDust.push({
            x: this.santaX + lx * cosR - ly * sinR,
            y: this.santaFeetY + lx * sinR + ly * cosR,
            vx: -this.santaDir * (6 + Math.random() * 28) * this.d + (Math.random() - 0.5) * 16 * this.d,
            vy: (-12 + Math.random() * 34) * this.d,
            r: (0.45 + Math.random() * (this.reindeerTurboTimer > 0 ? 1.55 : 1.05)) * this.d,
            life: 0,
            maxLife: 1.55 + Math.random() * 1.65,
            phase: Math.random() * Math.PI * 2,
            star: Math.random() < (this.reindeerTurboTimer > 0 ? 0.65 : 0.34),
            hue: Math.floor(Math.random() * 3),
          });
        }
      }

      if (this.santaDrops < this.santaTotal && this.santaTimer >= this.santaNextDrop) {
        this.dropGift();
        this.santaDrops++;
        this.santaNextDrop += 0.72 + Math.random() * 0.42;
      }
      if (
        (this.santaDir > 0 && this.santaX > this.w + 165 * this.d * effScale) ||
        (this.santaDir < 0 && this.santaX < -165 * this.d * effScale)
      ) {
        this.santaState = 0;
        this.lastSantaEnd = this.t;
      }
    }

    for (let i = this.santaDust.length - 1; i >= 0; i--) {
      const sp = this.santaDust[i];
      sp.life += dt;
      sp.vx = sp.vx * Math.max(0, 1 - 1.15 * dt) + Math.sin(this.t * 2.6 + sp.phase) * 9 * this.d * dt;
      sp.vy = sp.vy * Math.max(0, 1 - 0.9 * dt) + 26 * this.d * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life >= sp.maxLife) this.santaDust.splice(i, 1);
    }

    // Gifts (including gently swaying golden parachute gifts)
    for (let i = this.gifts.length - 1; i >= 0; i--) {
      const g = this.gifts[i];
      const ground = this.h - 4 * this.d - this.pileAt(g.x);
      if (!g.pushed) {
        if (!g.landed) {
          if (g.parachute) {
            g.vy = 52 * this.d;
            g.y += g.vy * dt;
            const sw = Math.sin(this.t * 2.2 + (g.swayPhase ?? 0));
            g.x = Math.max(g.size, Math.min(this.w - g.size, g.x + sw * 26 * this.d * dt));
            g.rot = sw * 0.14;
          } else {
            g.vy += 1500 * this.d * dt;
            g.y += g.vy * dt;
            g.x += g.vx * dt;
            g.rot += g.vrot * dt;
            if ((g.vx > 0 && g.x >= g.tx) || (g.vx < 0 && g.x <= g.tx)) {
              g.x = g.tx;
              g.vx = 0;
            }
          }
          if (g.y >= ground) {
            g.y = ground;
            if (g.parachute) {
              g.parachute = false;
              g.landed = true;
              g.vy = 0;
              g.vx = 0;
              g.rot = g.landTilt;
              g.vrot = 0;
            } else if (!g.bounced) {
              g.bounced = true;
              g.vy = -g.vy * 0.35;
              g.vrot *= 0.45;
            } else {
              g.landed = true;
              g.vy = 0;
              g.vx = 0;
              g.vrot = 0;
            }
          }
        } else {
          g.y += (ground - g.y) * Math.min(1, 8 * dt);
          g.rot += (g.landTilt - g.rot) * Math.min(1, 10 * dt);
          if (this.snowOn && g.snowCap < 1) {
            g.snowCap = Math.min(1, g.snowCap + dt * 0.28);
          }
        }
      }
      if (g.x < -60 * this.d || g.x > this.w + 60 * this.d) this.gifts.splice(i, 1);
    }

    // Plow puffs
    if (this.plowing && this.wakeOn) {
      const wakeRate = (this.plowEdge === 0 ? 78 * (0.4 + 0.6 * this.plowSnowLoad) : 45);
      this.puffAcc += wakeRate * dt;
      while (this.puffAcc >= 1) {
        this.puffAcc -= 1;
        if (this.puffs.length < 320) this.emitPuff();
      }
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life += dt;
      p.vy += 520 * this.d * dt;
      p.vx *= Math.max(0, 1 - 0.9 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife || p.y > this.h) this.puffs.splice(i, 1);
    }

    for (let i = this.funPopups.length - 1; i >= 0; i--) {
      const fp = this.funPopups[i];
      fp.life += dt;
      fp.x += fp.vx * dt;
      fp.y += fp.vy * dt;
      fp.vx *= Math.max(0, 1 - 1.6 * dt);
      fp.vy += 40 * this.d * dt;
      fp.rot += fp.vrot * dt;
      if (fp.life >= fp.maxLife) this.funPopups.splice(i, 1);
    }

    this.screenShake = Math.max(0, this.screenShake - dt * 2.8);

    // Snowplow (with optional 4-edge perimeter loop)
    if (
      !this.plowing &&
      this.plowInterval > 0 &&
      this.avgPile() > 2 * this.d &&
      this.t - this.lastPlowEnd > this.plowInterval
    ) {
      this.startPlow();
    }
    if (this.plowing) {
      const sS = this.plowS();
      const off = 145 * this.d * sS;
      const stepDist = this.plowSpeed * dt;
      this.plowMotion += (stepDist / (this.d * Math.max(0.35, sS))) * 0.08 * (this.plowEdge === 0 ? this.plowDir : 1);
      this.plowAngle += (this.plowTargetAngle - this.plowAngle) * Math.min(1, 14 * dt);

      if (this.plowEdge === 0) {
        this.plowY = this.h - 2 * this.d;
        this.plowTargetAngle = 0;
        this.plowX += this.plowDir * stepDist;
        const bladeHeelRel = 54 * this.d * sS;
        const bladeTipRel = 84 * this.d * sS;
        const rearRel = -44 * this.d * sS;
        const frontRel = 88 * this.d * sS;
        const prog = Math.max(
          0,
          Math.min(1, Math.abs(this.plowX - this.plowStartX) / (this.w + 2 * off))
        );

        let scoopedAmount = 0;
        let scoopedCols = 0;
        for (let i = 0; i < this.pile.length; i++) {
          const xi = i * this.colW;
          const rel = (xi - this.plowX) * this.plowDir;
          if (rel >= rearRel && rel <= bladeHeelRel) {
            if (this.pile[i] > 0) {
              scoopedAmount += this.pile[i];
              scoopedCols++;
              this.pile[i] = 0;
            }
          } else if (rel > bladeHeelRel && rel <= bladeTipRel + 12 * this.d * sS) {
            // Smooth beveled cut along the angled steel blade face
            const cutU = (rel - bladeHeelRel) / Math.max(1, bladeTipRel + 12 * this.d * sS - bladeHeelRel);
            const maxAllowed = this.maxPileH * Math.pow(cutU, 1.35);
            if (this.pile[i] > maxAllowed) {
              scoopedAmount += this.pile[i] - maxAllowed;
              scoopedCols++;
              this.pile[i] = maxAllowed;
            }
          }
        }

        const scoopNorm = Math.min(
          1,
          scoopedAmount / Math.max(1, Math.max(1, scoopedCols) * Math.max(8 * this.d, this.maxPileH * 0.65))
        );
        const targetLoad = Math.min(
          1,
          0.14 * this.plowRatio + prog * 0.52 * this.plowRatio + scoopNorm * 0.5
        );
        this.plowSnowLoad +=
          (targetLoad - this.plowSnowLoad) * Math.min(1, (targetLoad > this.plowSnowLoad ? 6.5 : 1.5) * dt);
        this.moundH = (6 + 34 * this.plowSnowLoad) * this.d * sS;

        for (const g of this.gifts) {
          const rel = (g.x - this.plowX) * this.plowDir;
          if (!g.pushed && g.landed && rel < frontRel + g.size * 0.5 && rel > -44 * this.d * sS) {
            g.pushed = true;
          }
          if (g.pushed) {
            g.x = this.plowX + this.plowDir * (frontRel + g.size * 0.48 + 4 * this.d * sS);
            g.y = this.h - 2 * this.d - this.moundH * 0.42;
          }
        }

        for (let i = this.elfSnowmen.length - 1; i >= 0; i--) {
          const mini = this.elfSnowmen[i];
          const relMini = (mini.x - this.plowX) * this.plowDir;
          if (relMini <= frontRel + 10 * this.d * sS && relMini >= -44 * this.d * sS) {
            if (!this.rubbleOn) {
              this.rubbleOn = true;
              this.rubbleSize = this.snowmanSize;
            }
            this.elfSnowmen.splice(i, 1);
          }
        }

        if (this.collapsed && this.collapseP >= 1 && !this.rubbleOn) {
          const rel2 = (this.snowmanX - this.plowX) * this.plowDir;
          if (rel2 < frontRel + 10 * this.d && rel2 > -44 * this.d * sS) {
            this.rubbleOn = true;
            this.rubbleSize = this.snowmanSize;
            this.collapsed = false;
            this.standingUp = false;
            this.collapseP = 0;
            this.collapseWait = 0;
            this.snowmanScale = 0;
            this.snowmanRespawnTimer = this.snowmanRespawnDelay;
            for (let k = 0; k < 16; k++) {
              this.puffs.push({
                x: this.snowmanX + (Math.random() - 0.5) * 30 * this.d,
                y: this.snowmanY - Math.random() * 20 * this.d,
                vx: (Math.random() - 0.5) * 160 * this.d,
                vy: -(80 + Math.random() * 200) * this.d,
                maxLife: 0.8 + Math.random() * 0.6,
                r: (2 + Math.random() * 3) * this.d,
                big: k % 3 === 0,
                life: 0,
              });
            }
          }
        }

        if (this.rubbleOn) {
          this.rubbleX = this.plowX + this.plowDir * (frontRel + 12 * this.d * sS);
        }

        if (this.plowLoop) {
          const cornerX = this.plowDir > 0 ? this.w - 18 * this.d : 18 * this.d;
          if ((this.plowDir > 0 && this.plowX >= cornerX) || (this.plowDir < 0 && this.plowX <= cornerX)) {
            this.plowEdge = 1;
            this.plowX = this.plowDir > 0 ? this.w - 2 * this.d : 2 * this.d;
            this.plowTargetAngle = this.plowDir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
            this.rubbleOn = false;
          }
        } else if ((this.plowDir > 0 && this.plowX > this.w + off) || (this.plowDir < 0 && this.plowX < -off)) {
          this.plowing = false;
          this.rubbleOn = false;
          this.lastPlowEnd = this.t;
        }
      } else if (this.plowEdge === 1) {
        this.plowX = this.plowDir > 0 ? this.w - 2 * this.d : 2 * this.d;
        this.plowY -= stepDist;
        this.plowTargetAngle = this.plowDir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        if (this.plowY <= 18 * this.d) {
          this.plowY = 2 * this.d;
          this.plowEdge = 2;
          this.plowTargetAngle = this.plowDir > 0 ? -Math.PI : Math.PI;
        }
      } else if (this.plowEdge === 2) {
        this.plowY = 2 * this.d;
        this.plowX -= this.plowDir * stepDist;
        this.plowTargetAngle = this.plowDir > 0 ? -Math.PI : Math.PI;
        if (this.stalactitesOn) {
          for (const ice of this.icicles) {
            if (ice.state === 0 && Math.abs(ice.x * this.w - this.plowX) < 36 * this.d * sS) {
              ice.state = 1;
              ice.y = 4 * this.d;
              ice.vy = 45 * this.d;
            }
          }
        }
        const cornerTopX = this.plowDir > 0 ? 18 * this.d : this.w - 18 * this.d;
        if ((this.plowDir > 0 && this.plowX <= cornerTopX) || (this.plowDir < 0 && this.plowX >= cornerTopX)) {
          this.plowX = this.plowDir > 0 ? 2 * this.d : this.w - 2 * this.d;
          this.plowEdge = 3;
          this.plowTargetAngle = this.plowDir > 0 ? -Math.PI * 1.5 : Math.PI * 1.5;
        }
      } else {
        this.plowX = this.plowDir > 0 ? 2 * this.d : this.w - 2 * this.d;
        this.plowY += stepDist;
        this.plowTargetAngle = this.plowDir > 0 ? -Math.PI * 1.5 : Math.PI * 1.5;
        if (this.plowY >= this.h + off) {
          this.plowing = false;
          this.plowEdge = 0;
          this.rubbleOn = false;
          this.lastPlowEnd = this.t;
        }
      }
    }
  }

  public render(c: CanvasRenderingContext2D) {
    if (this.w === 0 || this.h === 0) return;

    const shaking = this.screenShake > 0.01;
    if (shaking) {
      const mag = this.screenShake * this.screenShake * 6.5 * this.d;
      const ox = (Math.sin(this.t * 78) + Math.cos(this.t * 113)) * 0.5 * mag;
      const oy = (Math.cos(this.t * 91) + Math.sin(this.t * 67)) * 0.5 * mag;
      c.save();
      c.translate(this.w * 0.5 + ox, this.h * 0.5 + oy);
      c.scale(1.018, 1.018);
      c.translate(-this.w * 0.5, -this.h * 0.5);
    }

    this.drawBackground(c);
    this.drawStalactites(c);
    this.drawShoots(c);
    if (!this.snowmanFront) {
      this.drawSnowman(c);
      this.drawSnowmanDebris(c);
    }

    if (this.snowOn) {
      this.drawFlakes(c);
      this.drawLedges(c);
    } else if (this.gridShow) {
      this.drawLedges(c);
    }

    // Ground snow pile with cached depth gradient, aurora crest tint & glistening ice sparkles
    const baseSnow = multiplyRgb(C_SNOW, this.lightMul);
    const auroraPulse = 0.78 + 0.22 * Math.sin(this.t * 0.65);
    const auroraActive = this.auroraOn && this.bgImg === null && this.nightF > 0.14;
    const auroraGlow = auroraActive ? Math.min(1, (this.nightF - 0.14) / 0.55) * auroraPulse * (this.sceneIdx === 6 ? 1 : 0.78) : 0;
    const crestOpt = AURORA_COLOR_OPTIONS[this.auroraColor] ?? AURORA_COLOR_OPTIONS[0];
    const rawCrest = lerpColor(baseSnow, { r: 255, g: 255, b: 255 }, 0.35);
    const crestSnow = auroraGlow > 0 ? lerpColor(rawCrest, { r: crestOpt.crest[0], g: crestOpt.crest[1], b: crestOpt.crest[2] }, 0.3 * auroraGlow) : rawCrest;
    const deepSnow = lerpColor(baseSnow, { r: 162, g: 192, b: 226 }, 0.38);
    let minPileY = this.h - 14 * this.d;
    for (let i = 0; i < this.pile.length; i++) {
      const py = this.h - 4 * this.d - this.pile[i];
      if (py < minPileY) minPileY = py;
    }
    c.beginPath();
    c.moveTo(0, this.h);
    for (let i = 0; i < this.pile.length; i++) {
      c.lineTo(i * this.colW, this.h - 4 * this.d - this.pile[i]);
    }
    c.lineTo(this.w + this.colW, this.h);
    c.closePath();
    const minYBucket = Math.round(minPileY / 3) * 3;
    const sgKey = `${minYBucket},${this.h},${crestSnow.r},${crestSnow.g},${crestSnow.b},${baseSnow.r},${baseSnow.g},${baseSnow.b}`;
    if (!this.snowGradCached || this.snowGradKey !== sgKey) {
      const snowGrad = c.createLinearGradient(0, minYBucket, 0, this.h);
      snowGrad.addColorStop(0, rgbCss(crestSnow));
      snowGrad.addColorStop(0.42, rgbCss(baseSnow));
      snowGrad.addColorStop(1, rgbCss(deepSnow));
      this.snowGradCached = snowGrad;
      this.snowGradKey = sgKey;
    }
    c.fillStyle = this.snowGradCached;
    c.fill();

    // Soft sunlit/moonlit rim crest along the top snow contour
    c.save();
    c.beginPath();
    for (let i = 0; i < this.pile.length; i++) {
      const px = i * this.colW;
      const py = this.h - 4 * this.d - this.pile[i];
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.strokeStyle = this.nightF > 0.5 ? 'rgba(205, 228, 255, 0.55)' : 'rgba(255, 255, 255, 0.78)';
    c.lineWidth = Math.max(1.2, 2.0 * this.d);
    c.stroke();

    // Subtle animated snow crystal glints across the ground drift
    const glintBoost = this.nightF > 0.45 ? 0.68 : 0.92;
    for (let g = 0; g < 16; g++) {
      const gx = ((g * 0.6180339 + 0.07) % 1) * this.w;
      const pDepth = this.pileAt(gx);
      if (pDepth < 2 * this.d) continue;
      const gy = this.h - 3 * this.d - pDepth * (0.28 + ((g * 37) % 10) * 0.058);
      const tw = Math.pow(Math.max(0, Math.sin(this.t * (1.8 + (g % 5) * 0.35) + g * 2.4)), 6);
      if (tw < 0.08) continue;
      const ga = tw * glintBoost;
      const arm = (1.6 + tw * 2.2) * this.d;
      c.strokeStyle = `rgba(255, 255, 255, ${ga.toFixed(3)})`;
      c.lineWidth = Math.max(0.7, 0.95 * this.d);
      c.beginPath();
      c.moveTo(gx - arm, gy);
      c.lineTo(gx + arm, gy);
      c.moveTo(gx, gy - arm);
      c.lineTo(gx, gy + arm);
      c.stroke();
    }
    c.restore();

    this.drawSnowmanLanternGroundGlow(c);
    this.drawIcicleCraters(c);

    if (this.snowmanFront) {
      this.drawSnowman(c);
      this.drawSnowmanDebris(c);
    }

    this.drawGifts(c);
    this.drawFireworks(c);
    this.drawIceShards(c);
    this.drawPuffs(c);
    this.drawSmoke(c);
    this.drawSantaDust(c);
    this.drawSanta(c);
    this.drawPlow(c);
    this.drawPlowClods(c);
    this.drawElves(c);
    this.drawFunPopups(c);
    this.drawSnowSplats(c);
    this.drawBell(c);

    if (shaking) {
      c.restore();
    }
  }

  private ensureAuroraSprites() {
    if (
      this.auroraSpriteColor === this.auroraColor &&
      this.auroraRaySprites &&
      this.auroraRimSprite &&
      this.auroraWashSprite
    ) {
      return;
    }
    this.auroraSpriteColor = this.auroraColor;

    type Stop = readonly [number, number, number, number, number];
    const palettes: { ray0: Stop[]; ray1: Stop[]; ray2: Stop[]; rim: [number, number, number]; wash: [[number, number, number], [number, number, number], [number, number, number]] }[] = [
      // 0: Émeraude polaire
      {
        ray0: [[0, 48, 226, 178, 0], [0.09, 52, 232, 184, 0.88], [0.28, 42, 178, 214, 0.68], [0.54, 118, 92, 238, 0.44], [0.78, 212, 74, 198, 0.24], [1, 195, 58, 165, 0]],
        ray1: [[0, 96, 255, 186, 0], [0.07, 112, 255, 190, 1], [0.16, 48, 246, 172, 0.9], [0.36, 36, 206, 188, 0.64], [0.6, 88, 128, 236, 0.36], [0.82, 182, 78, 226, 0.16], [1, 196, 68, 185, 0]],
        ray2: [[0, 140, 255, 198, 0], [0.08, 126, 255, 204, 0.98], [0.2, 46, 238, 198, 0.84], [0.44, 48, 178, 228, 0.54], [0.72, 152, 92, 242, 0.26], [1, 214, 82, 192, 0]],
        rim: [182, 255, 222],
        wash: [[34, 218, 168], [36, 152, 192], [84, 68, 164]],
      },
      // 1: Cyan boréal
      {
        ray0: [[0, 56, 228, 255, 0], [0.09, 68, 238, 255, 0.9], [0.3, 36, 146, 248, 0.68], [0.58, 72, 92, 238, 0.44], [0.82, 124, 66, 224, 0.22], [1, 124, 58, 205, 0]],
        ray1: [[0, 118, 252, 255, 0], [0.07, 112, 248, 255, 1], [0.18, 42, 216, 252, 0.9], [0.4, 38, 132, 245, 0.62], [0.68, 96, 78, 236, 0.34], [1, 124, 58, 210, 0]],
        ray2: [[0, 164, 255, 255, 0], [0.08, 108, 244, 255, 0.96], [0.22, 34, 196, 248, 0.8], [0.5, 56, 118, 242, 0.48], [0.8, 132, 72, 232, 0.2], [1, 132, 62, 215, 0]],
        rim: [176, 250, 255],
        wash: [[44, 212, 246], [34, 112, 220], [82, 54, 185]],
      },
      // 2: Violet cosmique
      {
        ray0: [[0, 168, 98, 255, 0], [0.09, 186, 112, 255, 0.9], [0.3, 126, 58, 238, 0.68], [0.58, 212, 58, 178, 0.44], [0.82, 244, 72, 132, 0.22], [1, 212, 48, 112, 0]],
        ray1: [[0, 212, 152, 255, 0], [0.07, 206, 136, 255, 1], [0.18, 152, 82, 248, 0.9], [0.42, 118, 52, 235, 0.62], [0.68, 224, 62, 164, 0.34], [1, 240, 62, 118, 0]],
        ray2: [[0, 232, 178, 255, 0], [0.08, 196, 126, 255, 0.96], [0.22, 148, 72, 244, 0.8], [0.5, 228, 68, 172, 0.48], [0.8, 244, 78, 122, 0.2], [1, 210, 52, 108, 0]],
        rim: [232, 192, 255],
        wash: [[154, 86, 242], [136, 52, 206], [214, 58, 136]],
      },
      // 3: Rose aurore
      {
        ray0: [[0, 255, 118, 186, 0], [0.09, 255, 136, 198, 0.9], [0.3, 236, 72, 156, 0.68], [0.58, 168, 68, 238, 0.44], [0.82, 128, 62, 228, 0.22], [1, 112, 52, 204, 0]],
        ray1: [[0, 255, 176, 216, 0], [0.07, 255, 154, 204, 1], [0.18, 248, 92, 172, 0.9], [0.42, 212, 68, 188, 0.62], [0.68, 148, 76, 242, 0.34], [1, 124, 62, 220, 0]],
        ray2: [[0, 255, 192, 226, 0], [0.08, 255, 136, 194, 0.96], [0.22, 238, 82, 168, 0.8], [0.52, 176, 78, 238, 0.48], [0.8, 132, 68, 228, 0.2], [1, 118, 56, 206, 0]],
        rim: [255, 204, 232],
        wash: [[244, 108, 178], [206, 66, 156], [128, 66, 208]],
      },
      // 4: Rouge solaire
      {
        ray0: [[0, 255, 116, 98, 0], [0.09, 255, 108, 96, 0.9], [0.3, 224, 48, 58, 0.7], [0.58, 168, 42, 148, 0.46], [0.82, 128, 38, 192, 0.22], [1, 108, 32, 164, 0]],
        ray1: [[0, 255, 162, 132, 0], [0.07, 255, 134, 112, 1], [0.18, 244, 72, 74, 0.92], [0.42, 198, 38, 88, 0.64], [0.68, 152, 46, 178, 0.34], [1, 124, 36, 168, 0]],
        ray2: [[0, 255, 178, 144, 0], [0.08, 255, 124, 104, 0.96], [0.22, 232, 58, 66, 0.82], [0.52, 184, 46, 142, 0.48], [0.8, 138, 42, 188, 0.2], [1, 112, 34, 164, 0]],
        rim: [255, 188, 164],
        wash: [[232, 74, 72], [186, 42, 82], [116, 38, 156]],
      },
      // 5: Or impérial
      {
        ray0: [[0, 255, 220, 112, 0], [0.09, 255, 214, 102, 0.9], [0.3, 244, 154, 38, 0.68], [0.58, 234, 82, 62, 0.42], [0.82, 186, 56, 108, 0.2], [1, 154, 42, 92, 0]],
        ray1: [[0, 255, 240, 162, 0], [0.07, 255, 226, 124, 1], [0.18, 252, 184, 58, 0.9], [0.42, 242, 124, 36, 0.62], [0.68, 222, 68, 72, 0.32], [1, 182, 48, 86, 0]],
        ray2: [[0, 255, 246, 184, 0], [0.08, 255, 218, 112, 0.96], [0.22, 248, 168, 48, 0.8], [0.52, 232, 96, 54, 0.46], [0.8, 194, 58, 92, 0.2], [1, 158, 42, 78, 0]],
        rim: [255, 244, 188],
        wash: [[246, 182, 58], [218, 114, 38], [156, 52, 72]],
      },
      // 6: Émeraude & rose
      {
        ray0: [[0, 68, 236, 146, 0], [0.09, 76, 244, 154, 0.9], [0.28, 36, 198, 178, 0.7], [0.54, 244, 108, 182, 0.48], [0.8, 248, 118, 196, 0.24], [1, 226, 86, 172, 0]],
        ray1: [[0, 132, 255, 168, 0], [0.07, 118, 255, 164, 1], [0.18, 46, 232, 156, 0.9], [0.38, 34, 196, 188, 0.66], [0.62, 244, 104, 178, 0.4], [0.84, 248, 128, 202, 0.2], [1, 228, 92, 178, 0]],
        ray2: [[0, 152, 255, 186, 0], [0.08, 106, 248, 172, 0.96], [0.24, 42, 212, 182, 0.8], [0.52, 238, 98, 178, 0.52], [0.8, 246, 118, 194, 0.22], [1, 224, 86, 172, 0]],
        rim: [176, 255, 206],
        wash: [[48, 218, 158], [52, 154, 178], [218, 86, 162]],
      },
      // 7: Bleu arctique
      {
        ray0: [[0, 126, 212, 255, 0], [0.09, 138, 218, 255, 0.9], [0.3, 76, 154, 252, 0.68], [0.58, 128, 122, 250, 0.44], [0.82, 172, 132, 252, 0.22], [1, 162, 116, 238, 0]],
        ray1: [[0, 186, 232, 255, 0], [0.07, 168, 224, 255, 1], [0.18, 92, 178, 255, 0.9], [0.42, 62, 126, 246, 0.62], [0.68, 146, 128, 250, 0.34], [1, 168, 122, 244, 0]],
        ray2: [[0, 204, 238, 255, 0], [0.08, 154, 218, 255, 0.96], [0.22, 82, 162, 250, 0.8], [0.52, 132, 126, 248, 0.48], [0.8, 172, 134, 250, 0.2], [1, 158, 118, 238, 0]],
        rim: [214, 240, 255],
        wash: [[104, 184, 248], [62, 114, 224], [134, 108, 226]],
      },
      // 8: Arc-en-ciel polaire
      {
        ray0: [[0, 94, 234, 212, 0], [0.09, 98, 242, 216, 0.9], [0.3, 66, 178, 248, 0.7], [0.56, 166, 122, 252, 0.48], [0.82, 252, 118, 162, 0.24], [1, 248, 102, 142, 0]],
        ray1: [[0, 126, 252, 222, 0], [0.08, 94, 242, 206, 1], [0.24, 112, 188, 252, 0.86], [0.46, 176, 132, 252, 0.62], [0.7, 252, 118, 168, 0.36], [1, 255, 164, 112, 0]],
        ray2: [[0, 255, 198, 138, 0], [0.08, 255, 178, 126, 0.94], [0.26, 252, 112, 164, 0.8], [0.52, 172, 118, 252, 0.5], [0.78, 72, 216, 238, 0.24], [1, 78, 232, 214, 0]],
        rim: [198, 255, 240],
        wash: [[88, 218, 212], [132, 118, 236], [224, 98, 152]],
      },
      // 9: Menthe glacée
      {
        ray0: [[0, 148, 248, 210, 0], [0.09, 168, 250, 216, 0.9], [0.3, 62, 224, 182, 0.68], [0.58, 92, 228, 246, 0.44], [0.82, 166, 236, 252, 0.22], [1, 156, 224, 246, 0]],
        ray1: [[0, 196, 255, 228, 0], [0.07, 178, 252, 220, 1], [0.18, 72, 238, 182, 0.9], [0.42, 68, 216, 222, 0.62], [0.68, 134, 236, 252, 0.34], [1, 164, 242, 255, 0]],
        ray2: [[0, 212, 255, 236, 0], [0.08, 166, 248, 218, 0.96], [0.22, 58, 226, 196, 0.8], [0.52, 108, 234, 248, 0.48], [0.8, 176, 242, 252, 0.2], [1, 158, 232, 248, 0]],
        rim: [216, 255, 238],
        wash: [[124, 240, 198], [64, 206, 216], [122, 198, 232]],
      },
    ];
    const pal = palettes[this.auroraColor] ?? palettes[0];

    const makeRay = (stops: readonly Stop[]): HTMLCanvasElement => {
      const w = 24;
      const h = 160;
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext('2d');
      if (!ctx) return cv;
      const img = ctx.createImageData(w, h);
      const data = img.data;
      for (let py = 0; py < h; py++) {
        // v = 0 at bottom (100 km ionization base), v = 1 at top (300+ km fade)
        const v = 1 - py / (h - 1);
        let r = 0, g = 0, b = 0, a = 0;
        for (let s = 0; s < stops.length - 1; s++) {
          const s0 = stops[s];
          const s1 = stops[s + 1];
          if (v >= s0[0] && v <= s1[0]) {
            const f = (v - s0[0]) / Math.max(1e-4, s1[0] - s0[0]);
            const smooth = f * f * (3 - 2 * f);
            r = s0[1] + (s1[1] - s0[1]) * smooth;
            g = s0[2] + (s1[2] - s0[2]) * smooth;
            b = s0[3] + (s1[3] - s0[3]) * smooth;
            a = s0[4] + (s1[4] - s0[4]) * smooth;
            break;
          }
        }
        for (let px = 0; px < w; px++) {
          const nx = (px / (w - 1)) * 2 - 1;
          const hFalloff = Math.exp(-(nx * nx) * 4.2);
          const idx = (py * w + px) * 4;
          data[idx] = Math.round(r);
          data[idx + 1] = Math.round(g);
          data[idx + 2] = Math.round(b);
          data[idx + 3] = Math.round(Math.max(0, Math.min(255, a * hFalloff * 255)));
        }
      }
      ctx.putImageData(img, 0, 0);
      return cv;
    };

    this.auroraRaySprites = [makeRay(pal.ray0), makeRay(pal.ray1), makeRay(pal.ray2)];

    // Luminous lower ionization border sprite matching the active palette
    const rim = document.createElement('canvas');
    rim.width = 32;
    rim.height = 18;
    const rCtx = rim.getContext('2d');
    if (rCtx) {
      const [rr, rgC, rb] = pal.rim;
      const [mR, mG, mB] = pal.wash[0];
      const rg = rCtx.createRadialGradient(16, 9, 1, 16, 9, 16);
      rg.addColorStop(0, `rgba(${rr}, ${rgC}, ${rb}, 0.92)`);
      rg.addColorStop(0.35, `rgba(${mR}, ${mG}, ${mB}, 0.58)`);
      rg.addColorStop(0.75, `rgba(${pal.wash[1][0]}, ${pal.wash[1][1]}, ${pal.wash[1][2]}, 0.16)`);
      rg.addColorStop(1, `rgba(${pal.wash[1][0]}, ${pal.wash[1][1]}, ${pal.wash[1][2]}, 0)`);
      rCtx.save();
      rCtx.translate(16, 9);
      rCtx.scale(1, 0.52);
      rCtx.translate(-16, -9);
      rCtx.fillStyle = rg;
      rCtx.fillRect(0, 0, 32, 32);
      rCtx.restore();
    }
    this.auroraRimSprite = rim;

    // Ambient diffuse polar sky glow dome matching the active palette
    const wash = document.createElement('canvas');
    wash.width = 256;
    wash.height = 128;
    const wCtx = wash.getContext('2d');
    if (wCtx) {
      const [w0, w1, w2] = pal.wash;
      const wg = wCtx.createRadialGradient(128, 86, 8, 128, 86, 128);
      wg.addColorStop(0, `rgba(${w0[0]}, ${w0[1]}, ${w0[2]}, 0.30)`);
      wg.addColorStop(0.42, `rgba(${w1[0]}, ${w1[1]}, ${w1[2]}, 0.18)`);
      wg.addColorStop(0.76, `rgba(${w2[0]}, ${w2[1]}, ${w2[2]}, 0.08)`);
      wg.addColorStop(1, `rgba(${w2[0]}, ${w2[1]}, ${w2[2]}, 0)`);
      wCtx.fillStyle = wg;
      wCtx.fillRect(0, 0, 256, 128);
    }
    this.auroraWashSprite = wash;
  }

  private drawBackground(c: CanvasRenderingContext2D) {
    if (this.bgImg !== null) {
      const s = Math.max(this.w / this.bgImg.width, this.h / this.bgImg.height);
      const dw = this.bgImg.width * s;
      const dh = this.bgImg.height * s;
      const dx = (this.w - dw) / 2;
      const dy = (this.h - dh) / 2;
      c.drawImage(this.bgImg, dx, dy, dw, dh);
      if (this.dimAlpha > 0) {
        c.fillStyle = `rgba(0, 0, 0, ${this.dimAlpha})`;
        c.fillRect(0, 0, this.w, this.h);
      }
      if (this.cycleOn) {
        const tint = lerpColor({ r: 255, g: 255, b: 255 }, this.mulSky, 0.8);
        c.save();
        c.globalCompositeOperation = 'multiply';
        c.fillStyle = rgbCss(tint);
        c.fillRect(0, 0, this.w, this.h);
        c.restore();
      }
      return;
    }

    const skyKey = `${this.gradEnd},${this.skyTopC.r},${this.skyTopC.g},${this.skyTopC.b},${this.skyBotC.r},${this.skyBotC.g},${this.skyBotC.b}`;
    if (!this.skyGradCached || this.skyGradKey !== skyKey) {
      const sg = c.createLinearGradient(0, 0, 0, this.gradEnd);
      sg.addColorStop(0, rgbCss(this.skyTopC));
      sg.addColorStop(1, rgbCss(this.skyBotC));
      this.skyGradCached = sg;
      this.skyGradKey = skyKey;
    }
    c.fillStyle = this.skyGradCached;
    c.fillRect(0, 0, this.w, this.h);

    const active = this.cycleOn && this.sceneIdx >= 0;
    const starVis = active ? this.nightF : 1;
    if (starVis > 0.05) {
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const a = ((0.5 + 0.5 * Math.sin(this.t * 1.4 + i * 2.1)) * starVis * 220) / 255;
        c.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        c.fill();
      }
    }

    if (active) {
      this.drawSunMoon(c);
    } else {
      const mx = this.w * 0.76;
      const my = this.h * 0.14;
      const mr = 26 * this.d;
      const mKey = `${this.w},${this.h},${Math.round(mr)}`;
      if (!this.moonStandaloneGrad || this.moonStandaloneKey !== mKey) {
        const mg = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.8);
        mg.addColorStop(0, 'rgba(255, 244, 214, 0.42)');
        mg.addColorStop(0.35, 'rgba(205, 224, 255, 0.16)');
        mg.addColorStop(1, 'rgba(180, 210, 255, 0)');
        this.moonStandaloneGrad = mg;
        this.moonStandaloneKey = mKey;
      }
      c.fillStyle = this.moonStandaloneGrad;
      c.beginPath();
      c.arc(mx, my, mr * 3.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(C_MOON);
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
      // Subtle lunar craters
      c.fillStyle = 'rgba(148, 163, 184, 0.22)';
      for (const [cx, cy, cr] of [[-0.28, -0.18, 0.22], [0.22, 0.16, 0.16], [-0.08, 0.34, 0.12], [0.26, -0.28, 0.1]]) {
        c.beginPath();
        c.arc(mx + cx * mr, my + cy * mr, cr * mr, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Photorealistic silky-smooth aurora borealis rendered with pre-baked Gaussian spectral sprites (0 allocs/frame)
    if (this.auroraOn && this.nightF > 0.06) {
      this.ensureAuroraSprites();
      const aw = Math.max(240, Math.min(384, Math.round(this.w * 0.34)));
      const ah = Math.max(128, Math.min(216, Math.round(this.h * 0.40)));
      if (!this.auroraCanvas || this.auroraW !== aw || this.auroraH !== ah) {
        this.auroraCanvas = document.createElement('canvas');
        this.auroraCanvas.width = aw;
        this.auroraCanvas.height = ah;
        this.auroraCtx = this.auroraCanvas.getContext('2d');
        this.auroraW = aw;
        this.auroraH = ah;
      }
      const ac = this.auroraCtx;
      const sprites = this.auroraRaySprites;
      const rimSprite = this.auroraRimSprite;
      const washSprite = this.auroraWashSprite;
      if (ac && sprites && rimSprite && washSprite) {
        const t = this.t;
        const nf = Math.min(1, this.nightF);
        ac.globalCompositeOperation = 'source-over';
        ac.clearRect(0, 0, aw, ah);
        ac.globalCompositeOperation = 'lighter';

        // Soft breathing polar sky dome illumination
        const washDrift = 0.09 * Math.sin(t * 0.13);
        const washBreath = 0.78 + 0.22 * Math.sin(t * 0.28 + 0.9);
        ac.globalAlpha = nf * 0.62 * washBreath;
        ac.drawImage(
          washSprite,
          aw * (-0.18 + washDrift),
          ah * -0.06,
          aw * 1.36,
          ah * 1.18
        );

        // 4 depth-layered folded curtains converging subtly toward the magnetic zenith
        // [spriteIdx, yBase, height, rays, speed, phase, alpha, swayAmp, rimAlpha]
        const layers: readonly [number, number, number, number, number, number, number, number, number][] = [
          [0, 0.54, 0.64, 38, 0.14, 1.8, 0.24, 0.11, 0.12],
          [1, 0.69, 0.70, 56, 0.21, 0.0, 0.34, 0.13, 0.36],
          [2, 0.78, 0.56, 48, 0.27, 2.7, 0.29, 0.10, 0.30],
          [1, 0.87, 0.42, 42, 0.33, 4.9, 0.22, 0.075, 0.24],
        ];
        const zenithX = aw * 0.5;
        for (let li = 0; li < layers.length; li++) {
          const [spIdx, yBase, hFrac, nRays, speed, phase, lAlpha, swayAmp, rimAlpha] = layers[li];
          const sp = sprites[spIdx];
          const stepW = aw / nRays;
          const rayW = stepW * 3.1;
          for (let i = 0; i < nRays; i++) {
            const u = (i + 0.5) / nRays;
            const edgeS = Math.sin(u * Math.PI);
            const edgeFade = 0.22 + 0.78 * edgeS * Math.sqrt(Math.max(0, edgeS));

            // Organic multi-harmonic curtain ribbon path
            const a1 = u * 4.2 + t * speed + phase;
            const a2 = u * 9.3 - t * speed * 1.38 + phase * 1.4;
            const a3 = u * 16.5 + t * speed * 2.1 + li * 1.7;
            const wave = Math.sin(a1) * 0.62 + Math.sin(a2) * 0.28 + Math.sin(a3) * 0.10;

            // Edge-on fold brightening: folds looking tangent to viewer intensify naturally
            const slope = Math.cos(a1) * 0.55 + Math.cos(a2) * 0.32 + Math.cos(a3) * 0.13;
            const foldBoost = 0.56 + 0.92 * Math.min(1, slope * slope * 1.5);

            // Traveling substorm shimmer waves sweeping along the curtain
            const sh1 = 0.5 + 0.5 * Math.sin(u * 18.0 - t * (0.78 + li * 0.22) + phase);
            const sh2 = 0.5 + 0.5 * Math.sin(u * 35.0 + t * (1.28 + li * 0.19) + li * 2.5);
            const shimmer = 0.38 + 0.62 * sh1 * sh1 * (0.68 + 0.32 * sh2);

            const rayAlpha = nf * lAlpha * edgeFade * foldBoost * shimmer;
            if (rayAlpha < 0.012) continue;

            // Subtle longitudinal fold drift so curtains appear truly 3D as waves roll through
            const xBot = u * aw + Math.cos(a1) * aw * 0.022 * (li === 0 ? 0.6 : 1);
            const yBot = ah * (yBase + swayAmp * wave);
            const curH = ah * hFrac * (0.66 + 0.44 * sh1 + 0.14 * sh2);

            // Perspective skew leaning rays softly toward the magnetic zenith
            const tiltSkew = ((xBot - zenithX) / aw) * 0.28;
            const drawW = rayW * (0.85 + 0.35 * (1 - Math.abs(slope)));

            ac.setTransform(1, 0, tiltSkew, 1, xBot, yBot);
            ac.globalAlpha = Math.min(0.95, rayAlpha);
            ac.drawImage(sp, -drawW * 0.5, -curH, drawW, curH);

            // Crisp glowing emerald ionization arc along the bottom edge of the curtain
            if (rimAlpha > 0 && rayAlpha > 0.025) {
              ac.setTransform(1, 0, 0, 1, 0, 0);
              const rA = Math.min(0.85, rayAlpha * (rimAlpha / lAlpha) * 1.15);
              ac.globalAlpha = rA;
              const rw = stepW * 3.4;
              const rh = ah * (0.048 + 0.028 * sh1);
              ac.drawImage(rimSprite, xBot - rw * 0.5, yBot - rh * 0.62, rw, rh);
            }
          }
        }
        ac.setTransform(1, 0, 0, 1, 0, 0);
        ac.globalAlpha = 1;
        ac.globalCompositeOperation = 'source-over';
      }
      if (this.auroraCanvas) {
        c.save();
        c.globalCompositeOperation = 'screen';
        c.imageSmoothingEnabled = true;
        c.drawImage(this.auroraCanvas, -this.w * 0.06, -this.h * 0.01, this.w * 1.12, this.h * 0.56);
        c.restore();
      }
    }

    // Cached soft winter horizon mist adding atmospheric depth behind the foreground scene
    const isNightMist = this.nightF > 0.45;
    const mistBucket = isNightMist ? `N${Math.round(this.nightF * 20)}` : 'D';
    const mgKey = `${this.h},${mistBucket}`;
    if (!this.mistGradCached || this.mistGradKey !== mgKey) {
      const mg = c.createLinearGradient(0, this.h * 0.42, 0, this.h * 0.78);
      if (isNightMist) {
        mg.addColorStop(0, 'rgba(140, 176, 224, 0)');
        mg.addColorStop(0.55, `rgba(130, 165, 215, ${(0.08 + this.nightF * 0.05).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(130, 165, 215, 0)');
      } else {
        mg.addColorStop(0, 'rgba(255, 250, 242, 0)');
        mg.addColorStop(0.55, 'rgba(232, 242, 255, 0.14)');
        mg.addColorStop(1, 'rgba(232, 242, 255, 0)');
      }
      this.mistGradCached = mg;
      this.mistGradKey = mgKey;
    }
    c.fillStyle = this.mistGradCached;
    c.fillRect(0, this.h * 0.42, this.w, this.h * 0.36);

    if (this.builtScene) {
      const mulKey = `${this.mulSky.r},${this.mulSky.g},${this.mulSky.b},${this.builtSceneIdx},${this.w},${this.h}`;
      if (!this.tintedSceneCanvas || this.lastTintedMulKey !== mulKey) {
        this.tintedSceneCanvas = createTintedCanvas(this.builtScene.canvas, this.mulSky);
        this.lastTintedMulKey = mulKey;
      }
      c.drawImage(this.tintedSceneCanvas, 0, 0);
      this.drawSceneLights(c, this.builtScene);
    }
  }

  private drawSunMoon(c: CanvasRenderingContext2D) {
    const hrn = this.hourNow;
    const horizon = this.h * 0.52;
    const rr = 26 * this.d;

    if (hrn >= 5.8 && hrn <= 18.8) {
      const fr = Math.max(0, Math.min(1, (hrn - 5.8) / 13));
      const sx = this.w * (0.1 + 0.8 * fr);
      const sy = horizon - Math.sin(fr * Math.PI) * this.h * 0.3;
      const low = 1 - Math.sin(fr * Math.PI);
      const sc = lerpColor(C_SUN_HIGH, C_SUN_LOW, low * low);

      c.fillStyle = rgbCss(sc, 22 / 255);
      c.beginPath();
      c.arc(sx, sy, rr * 6, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(sc, 40 / 255);
      c.beginPath();
      c.arc(sx, sy, rr * 3.6, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(sc, 80 / 255);
      c.beginPath();
      c.arc(sx, sy, rr * 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(sc);
      c.beginPath();
      c.arc(sx, sy, rr, 0, Math.PI * 2);
      c.fill();
    }

    if (hrn >= 18 || hrn <= 6.5) {
      const mh = hrn >= 18 ? hrn - 18 : hrn + 6;
      const fr = Math.max(0, Math.min(1, mh / 12.5));
      const mx = this.w * (0.1 + 0.8 * fr);
      const my = horizon - Math.sin(fr * Math.PI) * this.h * 0.3;
      const mr = rr * 0.95;
      const maKey = `${Math.round(mx)},${Math.round(my)},${Math.round(rr)}`;
      if (!this.moonArcGrad || this.moonArcKey !== maKey) {
        const mg = c.createRadialGradient(mx, my, mr * 0.5, mx, my, rr * 3.8);
        mg.addColorStop(0, 'rgba(255, 246, 222, 0.38)');
        mg.addColorStop(0.38, 'rgba(198, 220, 255, 0.14)');
        mg.addColorStop(1, 'rgba(180, 210, 255, 0)');
        this.moonArcGrad = mg;
        this.moonArcKey = maKey;
      }
      c.fillStyle = this.moonArcGrad;
      c.beginPath();
      c.arc(mx, my, rr * 3.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(C_MOON);
      c.beginPath();
      c.arc(mx, my, mr, 0, Math.PI * 2);
      c.fill();
      // Subtle lunar craters
      c.fillStyle = 'rgba(148, 163, 184, 0.22)';
      for (const [cx, cy, cr] of [[-0.28, -0.18, 0.22], [0.22, 0.16, 0.16], [-0.08, 0.34, 0.12], [0.26, -0.28, 0.1]]) {
        c.beginPath();
        c.arc(mx + cx * mr, my + cy * mr, cr * mr, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  private drawSceneLights(c: CanvasRenderingContext2D, sc: BuiltScene) {
    const lv = Math.max(0, Math.min(1, this.nightF));
    if (lv > 0.05) {
      for (let i = 0; i + 3 < sc.winRects.length; i += 4) {
        const x1 = sc.winRects[i];
        const y1 = sc.winRects[i + 1];
        const x2 = sc.winRects[i + 2];
        const y2 = sc.winRects[i + 3];
        c.fillStyle = `rgba(255, 200, 100, ${(30 * lv) / 255})`;
        c.beginPath();
        c.roundRect(x1 - 4 * this.d, y1 - 4 * this.d, x2 - x1 + 8 * this.d, y2 - y1 + 8 * this.d, 4 * this.d);
        c.fill();
        c.fillStyle = `rgba(255, 208, 112, ${(235 * lv) / 255})`;
        c.fillRect(x1, y1, x2 - x1, y2 - y1);
      }

      for (let i = 0; i + 2 < sc.lampPts.length; i += 3) {
        const lx = sc.lampPts[i];
        const ly = sc.lampPts[i + 1];
        const lr = sc.lampPts[i + 2];
        c.fillStyle = `rgba(255, 214, 130, ${(28 * lv) / 255})`;
        c.beginPath();
        c.arc(lx, ly, lr * 6, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255, 214, 130, ${(50 * lv) / 255})`;
        c.beginPath();
        c.arc(lx, ly, lr * 3.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255, 236, 170, ${(230 * lv) / 255})`;
        c.beginPath();
        c.arc(lx, ly, lr, 0, Math.PI * 2);
        c.fill();
      }
    }

    for (let j = 0; j < sc.treeLights.length / 3; j++) {
      const tx = sc.treeLights[j * 3];
      const ty = sc.treeLights[j * 3 + 1];
      const col = TREE_COLORS[Math.floor(sc.treeLights[j * 3 + 2]) % TREE_COLORS.length];
      const tw = 0.5 + 0.5 * Math.sin(this.t * 3 + j * 1.7);
      const a = ((0.25 + 0.75 * lv) * (120 + 135 * tw)) / 255;
      c.fillStyle = rgbCss(col, a);
      c.beginPath();
      c.arc(tx, ty, 2.6 * this.d, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(col, a * 0.3);
      c.beginPath();
      c.arc(tx, ty, 6.5 * this.d, 0, Math.PI * 2);
      c.fill();
    }

    for (let s = 0; s + 1 < sc.smokePts.length; s += 2) {
      for (let q = 0; q <= 4; q++) {
        const ph = (this.t * 0.22 + q * 0.2 + s * 0.07) % 1;
        c.fillStyle = `rgba(214, 221, 232, ${((1 - ph) * 85) / 255})`;
        c.beginPath();
        c.arc(
          sc.smokePts[s] + ph * 16 * this.d + Math.sin(ph * 6 + q) * 3 * this.d,
          sc.smokePts[s + 1] - ph * 42 * this.d,
          (2.5 + ph * 7) * this.d,
          0,
          Math.PI * 2
        );
        c.fill();
      }
    }
  }

  private drawSingleIcicleSpire(
    c: CanvasRenderingContext2D,
    x: number,
    top: number,
    len: number,
    half: number,
    seed: number,
    kind: number,
    alpha: number,
    size: number
  ) {
    const grad = c.createLinearGradient(x, top, x, top + len);
    grad.addColorStop(0, `rgba(238, 249, 255, ${Math.min(1, alpha * 1.15)})`);
    grad.addColorStop(0.45, `rgba(180, 225, 252, ${alpha * 0.92})`);
    grad.addColorStop(0.85, `rgba(140, 206, 245, ${alpha * 0.8})`);
    grad.addColorStop(1, `rgba(235, 250, 255, ${alpha * 0.95})`);

    if (kind === 3) {
      // Faceted geometric crystal prism
      const bend = Math.sin(seed) * half * 0.18;
      const midY1 = top + len * 0.28;
      const midY2 = top + len * 0.64;
      const tipX = x + bend * 0.6;
      c.beginPath();
      c.moveTo(x - half * 1.05, top);
      c.lineTo(x - half * 0.72 + bend * 0.2, midY1);
      c.lineTo(x - half * 0.42 + bend * 0.45, midY2);
      c.lineTo(tipX, top + len);
      c.lineTo(x + half * 0.36 + bend * 0.45, midY2);
      c.lineTo(x + half * 0.78 + bend * 0.2, midY1);
      c.lineTo(x + half * 1.05, top);
      c.closePath();
      c.fillStyle = grad;
      c.fill();

      // Right shaded crystal facet
      c.fillStyle = `rgba(105, 172, 220, ${alpha * 0.32})`;
      c.beginPath();
      c.moveTo(x + half * 0.08, top);
      c.lineTo(x - half * 0.04 + bend * 0.3, midY1);
      c.lineTo(x + half * 0.06 + bend * 0.45, midY2);
      c.lineTo(tipX, top + len);
      c.lineTo(x + half * 0.36 + bend * 0.45, midY2);
      c.lineTo(x + half * 0.78 + bend * 0.2, midY1);
      c.lineTo(x + half * 1.05, top);
      c.closePath();
      c.fill();

      // Left bright crystal ridge
      c.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 0.78)})`;
      c.lineWidth = Math.max(0.85, 1.15 * this.d * size);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - half * 0.52, top + len * 0.05);
      c.lineTo(x - half * 0.36 + bend * 0.2, midY1);
      c.lineTo(x - half * 0.16 + bend * 0.45, midY2);
      c.lineTo(tipX, top + len * 0.96);
      c.stroke();
      return;
    }

    const steps = 10;
    const leftPts: [number, number][] = [];
    const rightPts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const y = top + p * len;
      const taperExp = kind === 4 ? 0.72 : kind === 1 ? 0.88 : 0.9;
      const baseRadius = half * Math.pow(1 - p, taperExp);
      let ripple = 1;
      let asym = 0;
      if (i === 0) {
        ripple = kind === 4 ? 1.25 : 1.12;
      } else if (i === steps) {
        ripple = 0;
      } else if (kind === 1) {
        // Beaded / twisted rings
        ripple = 1 + 0.26 * Math.sin(p * Math.PI * 7.5 + seed);
        asym = Math.sin(p * Math.PI * 4.0 + seed) * half * 0.14 * (1 - p);
      } else if (kind === 4) {
        // Organic lumpy drip with freeze nodules
        const lump = Math.exp(-Math.pow((p - 0.34) / 0.11, 2)) * 0.34 +
          Math.exp(-Math.pow((p - 0.65) / 0.1, 2)) * 0.26;
        ripple = 1 + lump + 0.12 * Math.sin(p * Math.PI * 5 + seed);
        asym = Math.sin(p * Math.PI * 1.4 + seed) * half * 0.22;
      } else {
        // Classic slender taper
        ripple = 1 + 0.08 * Math.sin(p * Math.PI * 4.5 + seed);
        asym = Math.sin(p * Math.PI + seed) * half * 0.06;
      }
      const wAtY = Math.max(0.35, baseRadius * ripple);
      leftPts.push([x - wAtY + asym, y]);
      rightPts.push([x + wAtY + asym, y]);
    }

    c.beginPath();
    c.moveTo(leftPts[0][0], leftPts[0][1]);
    for (let i = 1; i <= steps; i++) c.lineTo(leftPts[i][0], leftPts[i][1]);
    c.lineTo(rightPts[steps][0], top + len);
    for (let i = steps; i >= 0; i--) c.lineTo(rightPts[i][0], rightPts[i][1]);
    c.closePath();
    c.fillStyle = grad;
    c.fill();

    c.strokeStyle = `rgba(90, 155, 205, ${alpha * 0.35})`;
    c.lineWidth = Math.max(0.8, 1.05 * this.d);
    c.beginPath();
    for (let i = 0; i <= steps; i++) {
      if (i === 0) c.moveTo(rightPts[i][0], rightPts[i][1]);
      else c.lineTo(rightPts[i][0], rightPts[i][1]);
    }
    c.stroke();

    c.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 0.7)})`;
    c.lineWidth = Math.max(0.85, 1.25 * this.d * size);
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 1; i < steps - 1; i++) {
      const hx = leftPts[i][0] * 0.62 + (leftPts[i][0] + rightPts[i][0]) * 0.19;
      const hy = leftPts[i][1];
      if (i === 1) c.moveTo(hx, hy);
      else c.lineTo(hx, hy);
    }
    c.stroke();

    if (kind === 1) {
      // Spiral diagonal sheen bands
      c.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.45})`;
      c.lineWidth = Math.max(0.7, 0.95 * this.d);
      for (let b = 1; b <= 4; b++) {
        const idxPt = Math.min(steps - 1, b * 2);
        c.beginPath();
        c.moveTo(leftPts[idxPt][0] * 0.8 + rightPts[idxPt][0] * 0.2, leftPts[idxPt][1]);
        c.lineTo(rightPts[idxPt][0] * 0.78 + leftPts[idxPt][0] * 0.22, rightPts[idxPt][1] + len * 0.045);
        c.stroke();
      }
    }

    const tipX = (leftPts[steps][0] + rightPts[steps][0]) * 0.5;
    const glint = 0.6 + 0.4 * Math.sin(this.t * 3.2 + seed);
    c.fillStyle = `rgba(255, 255, 255, ${alpha * 0.75 * glint})`;
    c.beginPath();
    c.arc(tipX, top + len, Math.max(0.85, 1.15 * this.d * size), 0, Math.PI * 2);
    c.fill();
  }

  private drawStalactites(c: CanvasRenderingContext2D) {
    if (!this.stalactitesOn || this.icicles.length === 0) return;
    const size = this.stalactiteScale;

    for (const ice of this.icicles) {
      if (ice.state === 2) continue;
      const x = ice.x * this.w;
      const len = (16 + 52 * ice.length) * this.d * size;
      const half = (2.6 + 5.2 * ice.width) * this.d * size;
      const alpha = Math.max(0, Math.min(1, this.stalactiteOpacity));
      if (alpha <= 0.01) continue;
      const top = ice.state === 1 ? ice.y : 0;
      const kind = this.stalactiteStyle === 0 ? (ice.style ?? 0) : this.stalactiteStyle - 1;

      if (kind === 2) {
        // Multi-tip frozen cluster (2 or 3 fused stalactites)
        const dirSide = Math.sin(ice.seed) >= 0 ? 1 : -1;
        this.drawSingleIcicleSpire(
          c,
          x + dirSide * half * 0.78,
          top,
          len * 0.66,
          half * 0.65,
          ice.seed + 2.1,
          0,
          alpha * 0.92,
          size
        );
        if (Math.cos(ice.seed * 1.7) > -0.25) {
          this.drawSingleIcicleSpire(
            c,
            x - dirSide * half * 0.85,
            top,
            len * 0.48,
            half * 0.54,
            ice.seed + 4.3,
            4,
            alpha * 0.88,
            size
          );
        }
        this.drawSingleIcicleSpire(c, x, top, len, half * 0.9, ice.seed, 0, alpha, size);
      } else {
        this.drawSingleIcicleSpire(c, x, top, len, half, ice.seed, kind, alpha, size);
      }

      if (ice.state === 0) {
        const collarW = kind === 2 ? half * 1.65 : half * 1.25;
        c.fillStyle = `rgba(242, 248, 255, ${Math.min(1, alpha * 1.1)})`;
        c.beginPath();
        c.ellipse(x, 0, collarW, half * 0.45, 0, 0, Math.PI);
        c.fill();
      }
      c.lineCap = 'butt';
    }
  }

  private drawIceShards(c: CanvasRenderingContext2D) {
    if (this.iceShards.length === 0) return;
    const baseAlpha = Math.max(0.35, Math.min(1, this.stalactiteOpacity + 0.15));
    for (const sh of this.iceShards) {
      const prog = sh.life / sh.maxLife;
      const fade = Math.max(0, 1 - prog * prog);
      if (fade <= 0.02) continue;
      if (sh.kind === 'plume') {
        const rad = sh.size * (0.72 + prog * 1.42);
        c.fillStyle = `rgba(244, 250, 255, ${(fade * 0.56).toFixed(3)})`;
        c.beginPath();
        c.arc(sh.x, sh.y, rad, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(186, 214, 240, ${(fade * 0.28).toFixed(3)})`;
        c.beginPath();
        c.arc(sh.x, sh.y + rad * 0.18, rad * 0.78, 0, Math.PI * 2);
        c.fill();
        continue;
      }
      if (sh.mist) {
        const rad = sh.size * (0.7 + prog * 1.15);
        c.fillStyle = `rgba(220, 244, 255, ${(fade * 0.34).toFixed(3)})`;
        c.beginPath();
        c.arc(sh.x, sh.y, rad, 0, Math.PI * 2);
        c.fill();
        continue;
      }
      if (sh.kind === 'clod') {
        c.save();
        c.translate(sh.x, sh.y);
        c.rotate(sh.rot);
        const s = sh.size;
        const a = Math.min(1, fade * 0.96);
        c.fillStyle = `rgba(248, 252, 255, ${a.toFixed(3)})`;
        c.strokeStyle = `rgba(162, 194, 224, ${(a * 0.65).toFixed(3)})`;
        c.lineWidth = Math.max(0.65, 0.85 * this.d);
        c.beginPath();
        c.moveTo(-s * 0.82, s * 0.08);
        c.quadraticCurveTo(-s * 0.45, -s * 0.78, s * 0.22, -s * 0.62);
        c.quadraticCurveTo(s * 0.88, -s * 0.42, s * 0.76, s * 0.28);
        c.quadraticCurveTo(s * 0.2, s * 0.82, -s * 0.56, s * 0.54);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
        continue;
      }
      c.save();
      c.translate(sh.x, sh.y);
      c.rotate(sh.rot);
      const s = sh.size;
      const a = Math.min(1, fade * baseAlpha);
      c.fillStyle = `rgba(186, 232, 255, ${(a * 0.88).toFixed(3)})`;
      c.strokeStyle = `rgba(255, 255, 255, ${(a * 0.92).toFixed(3)})`;
      c.lineWidth = Math.max(0.7, 0.9 * this.d);
      c.beginPath();
      c.moveTo(0, -s * 0.95);
      c.lineTo(s * 0.58, -s * 0.15);
      c.lineTo(s * 0.16, s * 0.85);
      c.lineTo(-s * 0.45, s * 0.28);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = `rgba(255, 255, 255, ${(a * 0.55).toFixed(3)})`;
      c.beginPath();
      c.moveTo(0, -s * 0.8);
      c.lineTo(s * 0.25, -s * 0.1);
      c.lineTo(-s * 0.12, s * 0.15);
      c.closePath();
      c.fill();
      c.restore();
    }
  }

  private drawIcicleCraters(c: CanvasRenderingContext2D) {
    if (this.icicleCraters.length === 0) return;
    for (const cr of this.icicleCraters) {
      const prog = cr.life / cr.maxLife;
      const fade = prog < 0.7 ? 1 : Math.max(0, 1 - (prog - 0.7) / 0.3);
      if (fade <= 0.02) continue;

      const gy = this.h - 4 * this.d - this.pileAt(cr.x);
      const ry = Math.max(4.5 * this.d, cr.depth * 0.62);

      // Expanding compressed-snow shockwave ring during the initial impact
      if (cr.life < 0.48) {
        const sp = cr.life / 0.48;
        const ease = 1 - Math.pow(1 - sp, 2.2);
        const srx = cr.rx * (0.9 + ease * 1.9);
        const sry = ry * (0.75 + ease * 1.35);
        c.save();
        c.strokeStyle = `rgba(235, 248, 255, ${((1 - sp) * 0.72).toFixed(3)})`;
        c.lineWidth = Math.max(1.2, (3.4 - sp * 2.2) * this.d);
        c.beginPath();
        c.ellipse(cr.x, gy + 1.5 * this.d, srx, sry, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      c.save();
      c.globalAlpha = fade;

      // Shadowed recessed snow rim underside
      c.fillStyle = this.nightF > 0.45 ? 'rgba(98, 128, 174, 0.42)' : 'rgba(138, 168, 206, 0.42)';
      c.beginPath();
      c.ellipse(cr.x, gy + 1.8 * this.d, cr.rx * 1.28, ry * 1.25, 0, 0, Math.PI * 2);
      c.fill();

      // Raised pushed-up snow lip around the impact hole
      c.fillStyle = this.nightF > 0.45 ? 'rgba(202, 224, 248, 0.72)' : 'rgba(255, 255, 255, 0.88)';
      c.beginPath();
      c.ellipse(cr.x, gy + 0.6 * this.d, cr.rx * 1.18, ry * 1.04, 0, 0, Math.PI * 2);
      c.fill();

      // Deep dark glacial puncture hole inside the crater
      const hg = c.createRadialGradient(cr.x, gy + 2.2 * this.d, 1, cr.x, gy + 1.5 * this.d, cr.rx * 0.94);
      if (this.nightF > 0.45) {
        hg.addColorStop(0, 'rgba(18, 34, 62, 0.88)');
        hg.addColorStop(0.55, 'rgba(48, 78, 122, 0.72)');
        hg.addColorStop(1, 'rgba(116, 152, 198, 0.25)');
      } else {
        hg.addColorStop(0, 'rgba(54, 86, 128, 0.74)');
        hg.addColorStop(0.55, 'rgba(108, 144, 186, 0.56)');
        hg.addColorStop(1, 'rgba(186, 210, 236, 0.2)');
      }
      c.fillStyle = hg;
      c.beginPath();
      c.ellipse(cr.x, gy + 1.6 * this.d, cr.rx * 0.92, ry * 0.82, 0, 0, Math.PI * 2);
      c.fill();

      // Fine radial snow fracture lines fanning from the rim
      c.strokeStyle = this.nightF > 0.45 ? 'rgba(72, 106, 154, 0.46)' : 'rgba(128, 162, 202, 0.52)';
      c.lineWidth = Math.max(0.8, 1.05 * this.d);
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const ang = cr.seed + k * 1.26;
        const dx = Math.cos(ang);
        const dy = Math.sin(ang) * 0.45;
        const r0 = cr.rx * 0.75;
        const r1 = cr.rx * (1.28 + 0.35 * ((k * 7) % 3) * 0.5);
        c.moveTo(cr.x + dx * r0, gy + 1.4 * this.d + dy * r0);
        c.lineTo(cr.x + dx * r1, gy + 1.4 * this.d + dy * r1);
      }
      c.stroke();

      // Embedded broken translucent stalactite stub tilted inside the hole
      const sink = prog > 0.45 ? (prog - 0.45) / 0.55 : 0;
      const sLen = cr.stubLen * (1 - sink * 0.55);
      if (sLen > 2.2 * this.d) {
        c.save();
        c.translate(cr.x, gy + 1.2 * this.d);
        c.rotate(cr.stubTilt);
        const sw = cr.stubW;
        c.fillStyle = `rgba(176, 228, 255, ${(0.82 * (1 - sink * 0.5)).toFixed(3)})`;
        c.strokeStyle = `rgba(255, 255, 255, ${(0.9 * (1 - sink * 0.5)).toFixed(3)})`;
        c.lineWidth = Math.max(0.7, 0.9 * this.d);
        c.beginPath();
        c.moveTo(-sw * 0.58, 1.2 * this.d);
        c.lineTo(-sw * 0.32, -sLen * 0.72);
        c.lineTo(sw * 0.08, -sLen);
        c.lineTo(sw * 0.38, -sLen * 0.52);
        c.lineTo(sw * 0.58, 1.2 * this.d);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }

      c.restore();
    }
  }

  private drawShoots(c: CanvasRenderingContext2D) {
    if (this.shoots.length === 0) return;
    c.save();
    c.lineCap = 'round';
    for (const sh of this.shoots) {
      const k = sh.life / sh.maxLife;
      const fade = k < 0.15 ? k / 0.15 : (1 - k) / 0.85;
      const [cr, cg, cb] = sh.color;
      const segs = 10;
      for (let j = 0; j < segs; j++) {
        const f0 = j / segs;
        const f1 = (j + 1) / segs;
        const a = Math.max(0, Math.min(1, fade * (1 - f0)));
        c.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${a})`;
        c.lineWidth = 2.6 * this.d * (1 - f0) + 0.6;
        c.beginPath();
        c.moveTo(sh.x - sh.ux * sh.len * f0, sh.y - sh.uy * sh.len * f0);
        c.lineTo(sh.x - sh.ux * sh.len * f1, sh.y - sh.uy * sh.len * f1);
        c.stroke();
      }
      c.fillStyle = `rgba(255, 255, 255, ${Math.max(0, Math.min(1, fade))})`;
      c.beginPath();
      c.arc(sh.x, sh.y, 2.4 * this.d, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${Math.max(0, Math.min(1, fade * 0.45))})`;
      c.beginPath();
      c.arc(sh.x, sh.y, 5.2 * this.d, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  private drawHat(c: CanvasRenderingContext2D, cx: number, cy: number, rotDeg: number) {
    c.save();
    c.translate(cx, cy);
    c.rotate((rotDeg * Math.PI) / 180);
    c.fillStyle = rgbCss(multiplyRgb(C_HAT, this.lightMul));
    c.beginPath();
    c.roundRect(-10 * this.d, -1.5 * this.d, 20 * this.d, 3 * this.d, this.d);
    c.fill();
    c.beginPath();
    c.roundRect(-6 * this.d, -11 * this.d, 12 * this.d, 10.5 * this.d, this.d);
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(C_RED, this.lightMul));
    c.fillRect(-6 * this.d, -4 * this.d, 12 * this.d, 2.5 * this.d);
    c.restore();
  }

  private drawSnowmanLanternGroundGlow(c: CanvasRenderingContext2D) {
    if (!this.snowmanOn || this.snowmanScale <= 0) return;
    const nightGlow = this.nightF > 0.45 ? Math.min(1, (this.nightF - 0.45) / 0.25) : 0;
    if (nightGlow <= 0.02) return;

    const x = this.snowmanX;
    const p = this.collapseP;
    const q = p * p * (3 - 2 * p);
    const sc = this.snowmanScale * this.snowmanSize;
    const style = this.snowmanStyle;
    const mr = (style === 2 ? 11.8 : 12.6) * this.d;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const hop = (t: number, h: number) => Math.sin(Math.min(1, t * 1.15) * Math.PI) * h * this.d;

    const standBy = -15 * this.d;
    const standMy = standBy - 24.5 * this.d;
    const mry = mr * (1 - 0.35 * q);
    const mcxRel = lerp(0, 10 * this.d, q);
    const mcyRel = lerp(standMy, -mry * 0.7, q);
    const lHandRelX = mcxRel - mr - 11 * this.d;
    const handRelY = mcyRel + lerp(-8 * this.d, 4 * this.d, q);
    const lanternRelX = lerp(lHandRelX, -16 * this.d, q) * sc;
    const lanternRelY = (lerp(handRelY, -3.5 * this.d, q) - hop(q, 8)) * sc;

    const wobbleRad = (Math.max(-25, Math.min(25, this.wobbleA)) * Math.PI) / 180;
    const worldLanternX =
      x + lanternRelX * Math.cos(wobbleRad) - lanternRelY * Math.sin(wobbleRad);
    const snowLightX = worldLanternX + 3 * this.d * sc;
    const snowLightY = this.h - 4 * this.d - this.pileAt(snowLightX) - 1 * this.d;

    const liftH = Math.max(0, this.snowmanJumpY);
    const maxLightHeight = 78 * this.d * Math.max(0.65, sc);
    if (liftH >= maxLightHeight) return;

    const hFrac = liftH / maxLightHeight;
    const heightAtten = Math.pow(1 - hFrac, 1.6);
    const rx = (62 + 26 * hFrac) * this.d * Math.max(0.7, sc);
    const ry = (18 + 7 * hFrac) * this.d * Math.max(0.7, sc);

    const flicker = 0.88 + 0.12 * Math.sin(this.t * 9.5 + x * 0.05);
    const gAlpha = nightGlow * flicker * (1 - 0.35 * q) * heightAtten;

    c.save();
    c.translate(snowLightX, snowLightY);
    c.scale(1, ry / rx);
    const snowGrad = c.createRadialGradient(0, 0, 2 * this.d, 0, 0, rx);
    snowGrad.addColorStop(0, `rgba(255, 214, 110, ${(0.56 * gAlpha).toFixed(3)})`);
    snowGrad.addColorStop(0.5, `rgba(255, 180, 70, ${(0.24 * gAlpha).toFixed(3)})`);
    snowGrad.addColorStop(1, 'rgba(255, 160, 50, 0)');
    c.fillStyle = snowGrad;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private drawSnowman(c: CanvasRenderingContext2D) {
    if (!this.snowmanOn || this.snowmanScale <= 0) return;
    const x = this.snowmanX;
    const gy = this.snowmanY - this.snowmanJumpY;
    const p = this.collapseP;
    const q = p * p * (3 - 2 * p);
    const sc = this.snowmanScale * this.snowmanSize;
    const style = this.snowmanStyle;
    const showSunglasses = this.nightF <= 0.45;
    const nightGlow = this.nightF > 0.45 ? Math.min(1, (this.nightF - 0.45) / 0.25) : 0;

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    c.save();
    c.translate(x, gy);
    c.rotate((Math.max(-25, Math.min(25, this.wobbleA)) * Math.PI) / 180);
    if (!this.collapsed && !this.standingUp && Math.abs(this.rollAngle) > 0.5) {
      c.translate(0, -36 * this.d * sc);
      c.rotate((this.rollAngle * Math.PI) / 180);
      c.translate(0, 36 * this.d * sc);
    }
    c.scale(sc, sc);
    c.translate(-x, -gy);

    const br = (style === 2 ? 16 : 17.5) * this.d;
    const mr = (style === 2 ? 11.8 : 12.6) * this.d;
    const hr = (style === 4 ? 9.4 : 9.0) * this.d;
    const standBy = gy - 15 * this.d;
    const standMy = standBy - 24.5 * this.d;
    const standHy = standMy - 17.5 * this.d;
    const isRebuilding = this.standingUp;

    // Shatter & scatter progress vs staggered rebuild
    const hop = (t: number, h: number) => Math.sin(Math.min(1, t * 1.15) * Math.PI) * h * this.d;
    const bReform = isRebuilding ? Math.max(0, Math.min(1, (1 - q) / 0.45)) : Math.max(0, 1 - q * 1.85);
    const mReform = isRebuilding ? Math.max(0, Math.min(1, (0.78 - q) / 0.45)) : Math.max(0, 1 - q * 2.15);
    const hReform = isRebuilding ? Math.max(0, Math.min(1, (0.58 - q) / 0.48)) : Math.max(0, 1 - q * 2.45);

    const ry = br * (1 - 0.55 * q);
    const mry = mr * (1 - 0.35 * q);
    const mrx = mr * (1 + 0.16 * q);
    const hry = hr * (1 - 0.28 * q);
    const hrx = hr * (1 + 0.12 * q);
    const bcx = x;
    const bcy = lerp(standBy, gy - ry * 0.72, q);
    const mcx = lerp(x, x + 10 * this.d, q);
    const mcy = lerp(standMy, gy - mry * 0.7, q);
    const hcx = lerp(x, x - 12 * this.d, q);
    const hcy = lerp(standHy, gy - hry * 0.75, q);

    const lHandX = mcx - mr - 11 * this.d;
    const rHandX = mcx + mr + 11 * this.d;
    const handY = mcy + lerp(-8 * this.d, 4 * this.d, q);
    const lanternAnchorX = lerp(lHandX, x - 16 * this.d, q);
    const lanternAnchorY = lerp(handY, gy - 3.5 * this.d, q) - hop(q, 8);

    const ballColor =
      style === 4
        ? multiplyRgb(parseHex('#EAF4FF'), this.lightMul)
        : multiplyRgb(C_BALL, this.lightMul);
    const lineColor =
      style === 4
        ? multiplyRgb(parseHex('#8CBCE8'), this.lightMul)
        : multiplyRgb(C_OUTLINE, this.lightMul);
    const shadeColor =
      style === 4
        ? multiplyRgb(parseHex('#B6D8FA'), this.lightMul)
        : multiplyRgb(parseHex('#D4E2F6'), this.lightMul);

    // Realistic irregular crumbled snowdrift heap & settled snow lumps when broken
    if (q > 0.05) {
      const moundT = Math.min(1, q * 1.18);
      const mw = 46 * this.d * (0.45 + 0.55 * moundT);
      const mh = 17 * this.d * Math.sin(Math.min(1, moundT) * Math.PI * 0.5);

      // Soft powder halo along the snow floor
      c.fillStyle = rgbCss(ballColor, moundT * 0.36);
      c.beginPath();
      c.ellipse(x, gy - 1 * this.d, mw * 1.24, 5.5 * this.d * moundT, 0, 0, Math.PI * 2);
      c.fill();

      // Main multi-peaked shattered snowdrift heap
      c.fillStyle = rgbCss(ballColor, Math.min(0.98, moundT * 1.05));
      c.strokeStyle = rgbCss(lineColor, moundT * 0.72);
      c.lineWidth = 0.9 * this.d;
      c.beginPath();
      c.moveTo(x - mw, gy + 0.5 * this.d);
      c.quadraticCurveTo(x - mw * 0.78, gy - mh * 0.58, x - mw * 0.42, gy - mh * 0.66);
      c.quadraticCurveTo(x - mw * 0.14, gy - mh * 1.08, x + mw * 0.1, gy - mh * 0.86);
      c.quadraticCurveTo(x + mw * 0.45, gy - mh * 0.96, x + mw * 0.72, gy - mh * 0.48);
      c.quadraticCurveTo(x + mw * 0.92, gy - mh * 0.2, x + mw, gy + 0.5 * this.d);
      c.closePath();
      c.fill();
      c.stroke();

      // Subtle sculpted snow shadow ridge inside the heap
      c.fillStyle = rgbCss(shadeColor, moundT * 0.55);
      c.beginPath();
      c.moveTo(x - mw * 0.68, gy - 0.5 * this.d);
      c.quadraticCurveTo(x - mw * 0.18, gy - mh * 0.42, x + mw * 0.22, gy - mh * 0.28);
      c.quadraticCurveTo(x + mw * 0.55, gy - mh * 0.36, x + mw * 0.76, gy - 0.5 * this.d);
      c.closePath();
      c.fill();

      // Compacted snow fragments settled around the mound
      const lumps: Array<[number, number, number, number]> = [
        [-31, -2.5, 5.2, 3.6],
        [-17, -5.2, 4.5, 3.2],
        [14, -4.8, 5.6, 3.8],
        [29, -2.8, 4.6, 3.1],
        [-41, -1.2, 3.2, 2.2],
        [40, -1.4, 3.4, 2.3],
        [2, -8.5, 4.1, 2.9],
      ];
      for (const [lx, ly, rxL, ryL] of lumps) {
        c.fillStyle = rgbCss(ballColor, moundT * 0.95);
        c.strokeStyle = rgbCss(lineColor, moundT * 0.6);
        c.lineWidth = 0.75 * this.d;
        c.beginPath();
        c.ellipse(x + lx * this.d * moundT, gy + ly * this.d * moundT, rxL * this.d * moundT, ryL * this.d * moundT, lx * 0.04, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }

    // Arms: attached upright, snapping into two loose twig branches in the snow on impact
    c.strokeStyle = rgbCss(multiplyRgb(C_ARM, this.lightMul));
    c.lineCap = 'round';
    c.lineWidth = 1.8 * this.d;
    if (q < 0.25) {
      c.beginPath();
      c.moveTo(mcx - mr + this.d, mcy);
      c.lineTo(lHandX, handY);
      c.moveTo(mcx + mr - this.d, mcy);
      c.lineTo(rHandX, handY);
      c.stroke();
    } else {
      const tw = (q - 0.25) / 0.75;
      const armHop = hop(tw, 7);
      c.beginPath();
      c.moveTo(lerp(mcx - mr + this.d, x - 28 * this.d, tw), lerp(mcy, gy - 4.5 * this.d, tw) - armHop);
      c.lineTo(lerp(lHandX, x - 39 * this.d, tw), lerp(handY, gy - 1.5 * this.d, tw) - armHop * 0.6);
      c.moveTo(lerp(mcx + mr - this.d, x + 22 * this.d, tw), lerp(mcy, gy - 5 * this.d, tw) - armHop * 0.8);
      c.lineTo(lerp(rHandX, x + 36 * this.d, tw), lerp(handY, gy - 1.8 * this.d, tw) - armHop * 0.5);
      c.stroke();
    }

    if (style === 1) {
      c.fillStyle = rgbCss(multiplyRgb(C_RED, this.lightMul));
      const mx1 = lerp(lHandX, x - 39 * this.d, q);
      const mx2 = lerp(rHandX, x + 36 * this.d, q);
      const myM = lerp(handY, gy - 2 * this.d, q);
      c.beginPath();
      c.arc(mx1, myM, 2.8 * this.d, 0, Math.PI * 2);
      c.arc(mx2, myM, 2.8 * this.d, 0, Math.PI * 2);
      c.fill();
    } else if (style === 4) {
      c.save();
      c.translate(lerp(rHandX, x + 35 * this.d, q), lerp(handY, gy - 2.5 * this.d, q));
      c.rotate((84 * q * Math.PI) / 180);
      c.strokeStyle = '#9BD8FF';
      c.lineWidth = 1.4 * this.d;
      c.beginPath();
      c.moveTo(0, 5 * this.d);
      c.lineTo(0, -10 * this.d);
      c.stroke();
      c.fillStyle = '#FFE484';
      c.beginPath();
      c.arc(0, -11.5 * this.d, 2.4 * this.d, 0, Math.PI * 2);
      c.fill();
      c.restore();
    } else if (style === 6) {
      c.save();
      c.translate(lerp(rHandX, x + 35 * this.d, q), lerp(handY, gy - 2.5 * this.d, q));
      c.rotate((84 * q * Math.PI) / 180);
      c.strokeStyle = '#5C3D2E';
      c.lineWidth = 1.3 * this.d;
      c.beginPath();
      c.moveTo(0, 4 * this.d);
      c.lineTo(1.5 * this.d, -10 * this.d);
      c.stroke();
      c.fillStyle = '#FFD166';
      c.beginPath();
      const wx = 1.8 * this.d;
      const wy = -11.5 * this.d;
      for (let si = 0; si < 8; si++) {
        const ang = (si * Math.PI) / 4 - Math.PI / 2;
        const rad = si % 2 === 0 ? 3.0 * this.d : 1.2 * this.d;
        if (si === 0) c.moveTo(wx + Math.cos(ang) * rad, wy + Math.sin(ang) * rad);
        else c.lineTo(wx + Math.cos(ang) * rad, wy + Math.sin(ang) * rad);
      }
      c.closePath();
      c.fill();
      c.restore();
    }

    // Night golden lantern held in left hand (or resting on snow mound if collapsed)
    if (nightGlow > 0.02) {
      const flicker = 0.88 + 0.12 * Math.sin(this.t * 9.5 + x * 0.05);
      const sway = (1 - q) * Math.sin(this.t * 2.2) * 0.08 + q * 1.15;
      c.save();
      c.translate(lanternAnchorX, lanternAnchorY);
      c.rotate(sway);

      const halo = c.createRadialGradient(0, 9.5 * this.d, 1 * this.d, 0, 9.5 * this.d, 20 * this.d);
      halo.addColorStop(0, `rgba(255, 224, 120, ${(0.55 * nightGlow * flicker).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255, 190, 70, 0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(0, 9.5 * this.d, 20 * this.d, 0, Math.PI * 2);
      c.fill();

      // Hook & handle ring
      c.strokeStyle = '#D99B26';
      c.lineWidth = 1.1 * this.d;
      c.beginPath();
      c.arc(0, 1.8 * this.d, 1.8 * this.d, 0, Math.PI * 2);
      c.stroke();

      // Brass dome cap
      c.fillStyle = '#B87A14';
      c.beginPath();
      c.moveTo(-4.2 * this.d, 5.2 * this.d);
      c.lineTo(4.2 * this.d, 5.2 * this.d);
      c.quadraticCurveTo(0, 2.2 * this.d, -4.2 * this.d, 5.2 * this.d);
      c.closePath();
      c.fill();

      // Amber glowing glass body
      c.fillStyle = `rgba(255, 214, 102, ${(0.92 * nightGlow).toFixed(3)})`;
      c.strokeStyle = '#9C6214';
      c.lineWidth = 0.9 * this.d;
      c.beginPath();
      c.roundRect(-3.4 * this.d, 5.2 * this.d, 6.8 * this.d, 8.2 * this.d, 1.2 * this.d);
      c.fill();
      c.stroke();

      // Warm flame core inside
      c.fillStyle = '#FFFBEA';
      c.beginPath();
      c.ellipse(0, 9.4 * this.d, 1.45 * this.d * flicker, 2.3 * this.d * flicker, 0, 0, Math.PI * 2);
      c.fill();

      // Brass base
      c.fillStyle = '#9C6214';
      c.beginPath();
      c.roundRect(-4.2 * this.d, 13.2 * this.d, 8.4 * this.d, 1.8 * this.d, 0.8 * this.d);
      c.fill();
      c.restore();
    }

    // 3 Snowballs: crack & shatter into the snow mound when broken; swell upward in sequence when rebuilding
    if (bReform > 0.02) {
      c.fillStyle = rgbCss(ballColor, bReform);
      c.strokeStyle = rgbCss(lineColor, bReform);
      c.lineWidth = this.d;
      c.beginPath();
      c.ellipse(bcx, bcy, br * (1 + 0.16 * q), ry * (isRebuilding ? 0.65 + 0.35 * bReform : 1), 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    if (mReform > 0.02) {
      c.fillStyle = rgbCss(ballColor, mReform);
      c.strokeStyle = rgbCss(lineColor, mReform);
      c.lineWidth = this.d;
      c.beginPath();
      c.ellipse(mcx, mcy, mrx * (isRebuilding ? 0.65 + 0.35 * mReform : 1), mry * (isRebuilding ? 0.65 + 0.35 * mReform : 1), 0.18 * q, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    if (hReform > 0.02) {
      c.fillStyle = rgbCss(ballColor, hReform);
      c.strokeStyle = rgbCss(lineColor, hReform);
      c.lineWidth = this.d;
      c.beginPath();
      c.ellipse(hcx, hcy, hrx * (isRebuilding ? 0.65 + 0.35 * hReform : 1), hry * (isRebuilding ? 0.65 + 0.35 * hReform : 1), -0.25 * q, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Jagged fracture cracks during initial shatter
    if (!isRebuilding && q > 0.03 && q < 0.6) {
      const crackA = Math.min(1, q * 4) * Math.max(0, 1 - Math.max(0, q - 0.25) / 0.35);
      c.strokeStyle = rgbCss(lineColor, crackA * 0.95);
      c.lineWidth = 1.35 * this.d;
      c.beginPath();
      c.moveTo(bcx - 7 * this.d, bcy - ry * 0.75);
      c.lineTo(bcx - 2 * this.d, bcy - ry * 0.15);
      c.lineTo(bcx + 5 * this.d, bcy + ry * 0.28);
      c.moveTo(bcx + 4 * this.d, bcy - ry * 0.55);
      c.lineTo(bcx - 1 * this.d, bcy - ry * 0.1);
      c.moveTo(mcx + 4 * this.d, mcy - mry * 0.65);
      c.lineTo(mcx - 1.5 * this.d, mcy - mry * 0.05);
      c.lineTo(mcx + 3 * this.d, mcy + mry * 0.4);
      c.stroke();
    }

    // Chest buttons scattered into the snow mound
    const btnOffsets: Array<[number, number, number]> = [
      [-4.2, -16, -3.5],
      [0.8, 5, -2.2],
      [5.8, -6, -4.8],
    ];
    for (let bi = 0; bi < btnOffsets.length; bi++) {
      const [dy, xScatter, yRest] = btnOffsets[bi];
      const scatterT = Math.max(0, Math.min(1, (q - 0.15) / 0.85));
      const bxBtn = q > 0.15 ? lerp(mcx, x + xScatter * this.d, scatterT) : mcx;
      const by = q > 0.15 ? lerp(mcy + dy * this.d, gy + yRest * this.d, scatterT) - hop(scatterT, 6) : mcy + dy * this.d;
      if (style === 2) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#F2B134'), this.lightMul));
        c.beginPath();
        c.arc(bxBtn, by, 1.45 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 4) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#4FA8FF'), this.lightMul));
        c.beginPath();
        c.moveTo(bxBtn, by - 1.7 * this.d);
        c.lineTo(bxBtn + 1.5 * this.d, by);
        c.lineTo(bxBtn, by + 1.7 * this.d);
        c.lineTo(bxBtn - 1.5 * this.d, by);
        c.closePath();
        c.fill();
      } else if (style === 5) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#F59E0B'), this.lightMul));
        c.strokeStyle = rgbCss(multiplyRgb(parseHex('#92400E'), this.lightMul));
        c.lineWidth = 0.6 * this.d;
        c.beginPath();
        c.arc(bxBtn, by, 1.55 * this.d, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else if (style === 6) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#FFD166'), this.lightMul));
        c.beginPath();
        c.moveTo(bxBtn, by - 1.9 * this.d);
        c.lineTo(bxBtn + 0.6 * this.d, by - 0.6 * this.d);
        c.lineTo(bxBtn + 1.9 * this.d, by);
        c.lineTo(bxBtn + 0.6 * this.d, by + 0.6 * this.d);
        c.lineTo(bxBtn, by + 1.9 * this.d);
        c.lineTo(bxBtn - 0.6 * this.d, by + 0.6 * this.d);
        c.lineTo(bxBtn - 1.9 * this.d, by);
        c.lineTo(bxBtn - 0.6 * this.d, by - 0.6 * this.d);
        c.closePath();
        c.fill();
      } else if (style === 7) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#DC2626'), this.lightMul));
        c.beginPath();
        c.arc(bxBtn, by, 1.4 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 8) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#B45309'), this.lightMul));
        c.beginPath();
        c.arc(bxBtn, by, 1.45 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 9) {
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#64748B'), this.lightMul));
        c.strokeStyle = rgbCss(multiplyRgb(parseHex('#334155'), this.lightMul));
        c.lineWidth = 0.6 * this.d;
        c.beginPath();
        c.arc(bxBtn, by, 1.5 * this.d, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      } else {
        c.fillStyle = rgbCss(multiplyRgb(style === 1 ? C_RED : C_DARK, this.lightMul));
        c.beginPath();
        c.arc(bxBtn, by, 1.3 * this.d, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Face features (on head when standing/rebuilding, scattered cleanly on snow heap when shattered)
    const faceAlpha = hReform;
    if (faceAlpha > 0.04) {
      c.save();
      c.globalAlpha *= faceAlpha;
      c.translate(hcx, hcy);
      c.rotate((65 * q * Math.PI) / 180);
      if (style === 3 || style === 1) {
        c.fillStyle = 'rgba(244, 114, 134, 0.45)';
        c.beginPath();
        c.arc(-4.6 * this.d, 1.2 * this.d, 1.6 * this.d, 0, Math.PI * 2);
        c.arc(4.6 * this.d, 1.2 * this.d, 1.6 * this.d, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = rgbCss(multiplyRgb(C_DARK, this.lightMul));
      c.beginPath();
      c.arc(-3.2 * this.d, -2 * this.d, 1.2 * this.d, 0, Math.PI * 2);
      c.arc(3.2 * this.d, -2 * this.d, 1.2 * this.d, 0, Math.PI * 2);
      c.fill();

      if (style === 2) {
        c.strokeStyle = '#FFD166';
        c.lineWidth = 0.85 * this.d;
        c.beginPath();
        c.arc(3.2 * this.d, -2 * this.d, 2.3 * this.d, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(5.4 * this.d, -1.5 * this.d);
        c.quadraticCurveTo(6.2 * this.d, 2.5 * this.d, 4.8 * this.d, 5.5 * this.d);
        c.stroke();
      } else if (style === 5) {
        c.strokeStyle = rgbCss(multiplyRgb(parseHex('#111827'), this.lightMul));
        c.lineWidth = 0.9 * this.d;
        c.beginPath();
        c.moveTo(-7.8 * this.d, -4.8 * this.d);
        c.lineTo(6.2 * this.d, 0.8 * this.d);
        c.stroke();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#111827'), this.lightMul));
        c.beginPath();
        c.arc(-3.2 * this.d, -2 * this.d, 2.1 * this.d, 0, Math.PI * 2);
        c.fill();
      }

      if (showSunglasses) {
        const frameColor = style === 1 ? '#D62839' : style === 4 ? '#1E3A8A' : '#1E242E';
        c.strokeStyle = frameColor;
        c.lineWidth = 1.15 * this.d;
        c.beginPath();
        c.moveTo(-7.8 * this.d, -2.5 * this.d);
        c.lineTo(-6.2 * this.d, -2.3 * this.d);
        c.moveTo(6.2 * this.d, -2.3 * this.d);
        c.lineTo(7.8 * this.d, -2.5 * this.d);
        c.moveTo(-0.8 * this.d, -2.5 * this.d);
        c.lineTo(0.8 * this.d, -2.5 * this.d);
        c.stroke();

        for (const lx of [-3.4 * this.d, 3.4 * this.d]) {
          c.fillStyle = '#0F172A';
          c.strokeStyle = frameColor;
          c.lineWidth = 1.05 * this.d;
          c.beginPath();
          c.roundRect(lx - 2.6 * this.d, -3.9 * this.d, 5.2 * this.d, 3.4 * this.d, 1.3 * this.d);
          c.fill();
          c.stroke();
          c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          c.lineWidth = 0.75 * this.d;
          c.beginPath();
          c.moveTo(lx - 1.5 * this.d, -3.2 * this.d);
          c.lineTo(lx - 0.1 * this.d, -1.4 * this.d);
          c.stroke();
        }
      }

      c.fillStyle = rgbCss(multiplyRgb(C_CARROT, this.lightMul));
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo((style === 3 ? 7.2 : 9) * this.d, 1.5 * this.d);
      c.lineTo(0, 2.5 * this.d);
      c.closePath();
      c.fill();

      c.fillStyle = rgbCss(multiplyRgb(C_DARK, this.lightMul));
      for (const [sxPt, syPt] of [
        [-2.8, 3.6],
        [-1.4, 4.3],
        [0, 4.5],
        [1.4, 4.3],
        [2.8, 3.6],
      ]) {
        c.beginPath();
        c.arc(sxPt * this.d, syPt * this.d, 0.55 * this.d, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Scattered carrot & sunglasses resting on the snow heap once broken
    if (q >= 0.2) {
      const sT = Math.min(1, (q - 0.2) / 0.8);
      c.save();
      c.globalAlpha *= sT;
      c.translate(lerp(hcx, x + 16 * this.d, sT), lerp(hcy, gy - 5 * this.d, sT) - hop(sT, 9));
      c.rotate(0.32 * sT);
      c.fillStyle = rgbCss(multiplyRgb(C_CARROT, this.lightMul));
      c.beginPath();
      c.moveTo(0, -1 * this.d);
      c.lineTo(8 * this.d, 0.5 * this.d);
      c.lineTo(0, 1.5 * this.d);
      c.closePath();
      c.fill();
      c.restore();

      if (showSunglasses) {
        c.save();
        c.globalAlpha *= sT;
        c.translate(lerp(hcx, x - 9 * this.d, sT), lerp(hcy, gy - 4 * this.d, sT) - hop(sT, 7));
        c.rotate(-0.42 * sT);
        const frameColor = style === 1 ? '#D62839' : style === 4 ? '#1E3A8A' : '#1E242E';
        for (const lx of [-3.1 * this.d, 3.1 * this.d]) {
          c.fillStyle = '#0F172A';
          c.strokeStyle = frameColor;
          c.lineWidth = 0.95 * this.d;
          c.beginPath();
          c.roundRect(lx - 2.3 * this.d, -1.6 * this.d, 4.6 * this.d, 3 * this.d, 1.1 * this.d);
          c.fill();
          c.stroke();
        }
        c.restore();
      }
    }

    // Neckwear (Scarf draped crumpled over the snow heap / Bow tie)
    const neckY = lerp(hcy + hr - 3 * this.d, gy - 11.5 * this.d, q) - hop(q, 5);
    const scarfX = lerp(hcx, x - 2 * this.d, q);
    const tail = lerp(9.5 * this.d, 6 * this.d, q);
    if (style === 2) {
      c.fillStyle = rgbCss(multiplyRgb(parseHex('#C62828'), this.lightMul));
      c.beginPath();
      c.moveTo(scarfX, neckY + 2 * this.d);
      c.lineTo(scarfX - 5.5 * this.d, neckY - 0.5 * this.d);
      c.lineTo(scarfX - 5.5 * this.d, neckY + 4.5 * this.d);
      c.closePath();
      c.moveTo(scarfX, neckY + 2 * this.d);
      c.lineTo(scarfX + 5.5 * this.d, neckY - 0.5 * this.d);
      c.lineTo(scarfX + 5.5 * this.d, neckY + 4.5 * this.d);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(scarfX, neckY + 2 * this.d, 1.5 * this.d, 0, Math.PI * 2);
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
      c.fillStyle = rgbCss(multiplyRgb(parseHex(scarfHex), this.lightMul));
      c.beginPath();
      c.roundRect(scarfX - 8 * this.d, neckY, 16 * this.d, 4.5 * this.d, this.d);
      c.fill();
      c.beginPath();
      c.roundRect(scarfX + 3 * this.d, neckY + 2 * this.d, 4 * this.d, tail + this.d, this.d);
      c.fill();
      c.fillStyle = rgbCss(multiplyRgb(parseHex(stripeHex), this.lightMul));
      c.fillRect(scarfX - 4 * this.d, neckY + 0.5 * this.d, 2.2 * this.d, 3.5 * this.d);
      c.fillRect(scarfX + 2 * this.d, neckY + 0.5 * this.d, 2.2 * this.d, 3.5 * this.d);
      c.fillRect(scarfX + 3.2 * this.d, neckY + tail * 0.55, 3.6 * this.d, 1.8 * this.d);
    }

    // Hat / Crown tumbled with a realistic arc into the snow beside the heap
    const hatX = lerp(x, x - 34 * this.d, q);
    const hatY = lerp(standHy - hr + 2 * this.d, gy - 4 * this.d, q) - hop(q, 14);
    const hatRot = lerp(0, -112, q);
    if (style === 0) {
      this.drawHat(c, hatX, hatY, hatRot);
    } else {
      c.save();
      c.translate(hatX, hatY);
      c.rotate((hatRot * Math.PI) / 180);
      if (style === 1) {
        // Red Santa pom-pom beanie
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#D32F2F'), this.lightMul));
        c.beginPath();
        c.moveTo(-8.5 * this.d, 0);
        c.quadraticCurveTo(0, -16 * this.d, 8.5 * this.d, 0);
        c.closePath();
        c.fill();
        c.fillStyle = rgbCss(multiplyRgb(C_BALL, this.lightMul));
        c.beginPath();
        c.roundRect(-9.2 * this.d, -2 * this.d, 18.4 * this.d, 4 * this.d, 2 * this.d);
        c.fill();
        c.beginPath();
        c.arc(2.5 * this.d, -12.5 * this.d, 2.8 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 2) {
        // Chic brown bowler hat with gold band
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#3B2A22'), this.lightMul));
        c.beginPath();
        c.ellipse(0, 0, 10.5 * this.d, 2.2 * this.d, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(0, -1 * this.d, 7.2 * this.d, Math.PI, 0);
        c.fill();
        c.fillStyle = '#FFD166';
        c.fillRect(-7.1 * this.d, -2.8 * this.d, 14.2 * this.d, 1.8 * this.d);
      } else if (style === 3) {
        // Alpine chapka / fur earflap hat
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#2B6CB0'), this.lightMul));
        c.beginPath();
        c.roundRect(-8 * this.d, -10.5 * this.d, 16 * this.d, 10.5 * this.d, 4 * this.d);
        c.fill();
        // Earflaps
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#DCE8F5'), this.lightMul));
        c.beginPath();
        c.roundRect(-9.8 * this.d, -4 * this.d, 4.2 * this.d, 8.5 * this.d, 2 * this.d);
        c.roundRect(5.6 * this.d, -4 * this.d, 4.2 * this.d, 8.5 * this.d, 2 * this.d);
        c.roundRect(-7.8 * this.d, -5.5 * this.d, 15.6 * this.d, 5 * this.d, 2 * this.d);
        c.fill();
      } else if (style === 4) {
        // Ice Prince golden crown with sapphire gem
        c.fillStyle = '#FFD166';
        c.strokeStyle = '#B87212';
        c.lineWidth = 0.8 * this.d;
        c.beginPath();
        c.moveTo(-7.5 * this.d, 0);
        c.lineTo(-8.5 * this.d, -8 * this.d);
        c.lineTo(-3.8 * this.d, -3.5 * this.d);
        c.lineTo(0, -10.5 * this.d);
        c.lineTo(3.8 * this.d, -3.5 * this.d);
        c.lineTo(8.5 * this.d, -8 * this.d);
        c.lineTo(7.5 * this.d, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = '#38BDF8';
        c.beginPath();
        c.arc(0, -3.2 * this.d, 1.5 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 5) {
        // Pirate tricorne hat with red band & gold emblem
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#1E1B24'), this.lightMul));
        c.beginPath();
        c.moveTo(-12.5 * this.d, -1 * this.d);
        c.quadraticCurveTo(-8 * this.d, -9 * this.d, 0, -10.5 * this.d);
        c.quadraticCurveTo(8 * this.d, -9 * this.d, 12.5 * this.d, -1 * this.d);
        c.quadraticCurveTo(6 * this.d, 1.6 * this.d, 0, 1.2 * this.d);
        c.quadraticCurveTo(-6 * this.d, 1.6 * this.d, -12.5 * this.d, -1 * this.d);
        c.closePath();
        c.fill();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#C81E1E'), this.lightMul));
        c.fillRect(-8 * this.d, -1.6 * this.d, 16 * this.d, 2.2 * this.d);
        c.fillStyle = '#FFD166';
        c.beginPath();
        c.arc(0, -5.2 * this.d, 1.8 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 6) {
        // Pointed midnight-blue wizard hat with gold band & star
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#1E2B6B'), this.lightMul));
        c.beginPath();
        c.ellipse(0, 0, 12.2 * this.d, 2.5 * this.d, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(-7.2 * this.d, -0.5 * this.d);
        c.quadraticCurveTo(-1 * this.d, -10.5 * this.d, 4.5 * this.d, -18.5 * this.d);
        c.quadraticCurveTo(3.8 * this.d, -9.5 * this.d, 7.2 * this.d, -0.5 * this.d);
        c.closePath();
        c.fill();
        c.fillStyle = '#F59E0B';
        c.fillRect(-6.8 * this.d, -2.5 * this.d, 13.6 * this.d, 1.9 * this.d);
        c.fillStyle = '#FFD166';
        c.beginPath();
        c.arc(0.5 * this.d, -7.8 * this.d, 1.4 * this.d, 0, Math.PI * 2);
        c.arc(2.4 * this.d, -12.5 * this.d, 0.9 * this.d, 0, Math.PI * 2);
        c.fill();
      } else if (style === 7) {
        // Puffy white chef toque with red ribbon
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#FFFDF9'), this.lightMul));
        c.strokeStyle = rgbCss(multiplyRgb(parseHex('#B9CBE6'), this.lightMul));
        c.lineWidth = 0.7 * this.d;
        c.beginPath();
        c.arc(-4.5 * this.d, -9.5 * this.d, 4.2 * this.d, 0, Math.PI * 2);
        c.arc(4.5 * this.d, -9.5 * this.d, 4.2 * this.d, 0, Math.PI * 2);
        c.arc(0, -11.5 * this.d, 4.8 * this.d, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.beginPath();
        c.roundRect(-7.2 * this.d, -8.5 * this.d, 14.4 * this.d, 8.8 * this.d, 1.6 * this.d);
        c.fill();
        c.stroke();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#DC2626'), this.lightMul));
        c.fillRect(-7.0 * this.d, -2.2 * this.d, 14.0 * this.d, 1.8 * this.d);
      } else if (style === 8) {
        // Brown western cowboy hat with leather band & gold buckle
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#6B4226'), this.lightMul));
        c.beginPath();
        c.moveTo(-12.8 * this.d, -3.2 * this.d);
        c.quadraticCurveTo(-8.5 * this.d, 2.2 * this.d, 0, 1.6 * this.d);
        c.quadraticCurveTo(8.5 * this.d, 2.2 * this.d, 12.8 * this.d, -3.2 * this.d);
        c.quadraticCurveTo(8 * this.d, -1.2 * this.d, 0, -1.6 * this.d);
        c.quadraticCurveTo(-8 * this.d, -1.2 * this.d, -12.8 * this.d, -3.2 * this.d);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(-6.8 * this.d, -0.5 * this.d);
        c.lineTo(-5.8 * this.d, -8.8 * this.d);
        c.quadraticCurveTo(0, -7.0 * this.d, 5.8 * this.d, -8.8 * this.d);
        c.lineTo(6.8 * this.d, -0.5 * this.d);
        c.closePath();
        c.fill();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#3B2214'), this.lightMul));
        c.fillRect(-6.5 * this.d, -2.8 * this.d, 13 * this.d, 2.0 * this.d);
        c.fillStyle = '#FFD166';
        c.fillRect(-1.8 * this.d, -3.1 * this.d, 3.6 * this.d, 2.5 * this.d);
      } else {
        // Viking horned steel helmet with fur rim
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#F5EFE0'), this.lightMul));
        c.strokeStyle = rgbCss(multiplyRgb(parseHex('#BFA988'), this.lightMul));
        c.lineWidth = 0.7 * this.d;
        c.beginPath();
        c.moveTo(-7.2 * this.d, -4 * this.d);
        c.quadraticCurveTo(-13.5 * this.d, -6.5 * this.d, -11.5 * this.d, -13.5 * this.d);
        c.quadraticCurveTo(-9.5 * this.d, -8.5 * this.d, -5.8 * this.d, -7.5 * this.d);
        c.closePath();
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(7.2 * this.d, -4 * this.d);
        c.quadraticCurveTo(13.5 * this.d, -6.5 * this.d, 11.5 * this.d, -13.5 * this.d);
        c.quadraticCurveTo(9.5 * this.d, -8.5 * this.d, 5.8 * this.d, -7.5 * this.d);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#8A9BB0'), this.lightMul));
        c.beginPath();
        c.arc(0, -1 * this.d, 8.2 * this.d, Math.PI, 0);
        c.closePath();
        c.fill();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#475569'), this.lightMul));
        c.fillRect(-8.4 * this.d, -2.6 * this.d, 16.8 * this.d, 2.2 * this.d);
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#E2E8F0'), this.lightMul));
        c.beginPath();
        c.roundRect(-8.8 * this.d, -1.2 * this.d, 17.6 * this.d, 2.6 * this.d, 1.3 * this.d);
        c.fill();
      }
      c.restore();
    }

    c.restore();
  }

  private drawSnowmanDebris(c: CanvasRenderingContext2D) {
    if (this.snowmanDebris.length === 0) return;
    const brightSnow = multiplyRgb(C_BALL, this.lightMul);
    const shadeSnow = multiplyRgb(C_OUTLINE, this.lightMul);

    for (const db of this.snowmanDebris) {
      const t = Math.max(0, Math.min(1, db.life / db.maxLife));
      if (db.kind === 'mist') {
        const fade = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86);
        const a = db.alpha * fade;
        if (a <= 0.01) continue;
        c.save();
        c.translate(db.x, db.y);
        c.rotate(db.rot);
        c.scale(db.stretch, 1);
        const g = c.createRadialGradient(0, 0, db.r * 0.12, 0, 0, db.r);
        g.addColorStop(0, rgbCss(brightSnow, a));
        g.addColorStop(0.5, rgbCss(brightSnow, a * 0.45));
        g.addColorStop(1, rgbCss(brightSnow, 0));
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, db.r, 0, Math.PI * 2);
        c.fill();
        c.restore();
      } else if (db.kind === 'powder') {
        const fade = t < 0.08 ? t / 0.08 : Math.max(0, 1 - (t - 0.08) / 0.92);
        const a = db.alpha * fade;
        if (a <= 0.01) continue;
        c.fillStyle = rgbCss(brightSnow, a * 0.28);
        c.beginPath();
        c.arc(db.x, db.y, db.r * 1.9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = rgbCss(brightSnow, a);
        c.beginPath();
        c.arc(db.x, db.y, db.r * 0.9, 0, Math.PI * 2);
        c.fill();
      } else {
        const fade = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
        const a = db.alpha * fade;
        if (a <= 0.01) continue;
        c.save();
        c.translate(db.x, db.y);
        c.rotate(db.rot);
        c.scale(1, db.stretch);
        // Irregular snow clump with soft cool underside shadow
        c.fillStyle = rgbCss(brightSnow, a);
        c.strokeStyle = rgbCss(shadeSnow, a * 0.75);
        c.lineWidth = 0.75 * this.d;
        c.beginPath();
        c.moveTo(-db.r, 0.1 * db.r);
        c.quadraticCurveTo(-db.r * 0.65, -db.r * 0.95, 0.1 * db.r, -db.r * 0.85);
        c.quadraticCurveTo(db.r * 0.95, -db.r * 0.72, db.r * 0.92, 0.15 * db.r);
        c.quadraticCurveTo(db.r * 0.45, db.r * 0.88, -db.r * 0.25, db.r * 0.75);
        c.quadraticCurveTo(-db.r * 0.9, db.r * 0.6, -db.r, 0.1 * db.r);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    }
  }

  private drawLedges(c: CanvasRenderingContext2D) {
    const snowRgb = multiplyRgb(C_SNOW, this.lightMul);
    c.fillStyle = rgbCss(snowRgb);
    if (this.ledgeOn) {
      const hw = this.iconSize * 0.5 * 0.95;
      const cap = 9 * this.d;
      for (let i = 0; i < this.ledge.length; i++) {
        if (this.ledgeDisabled.has(i)) continue;
        const hgt = this.ledge[i];
        if (hgt < 0.4 * this.d) continue;
        const [x, y] = this.ledgePos(i);
        const slideShift = (this.ledgeSlide[i] ?? 0) * hw * 0.45;
        const fillRatio = Math.max(0, Math.min(1, hgt / cap));
        const spill = fillRatio > 0.45 ? ((fillRatio - 0.45) / 0.55) : 0;
        const spillL = spill * (this.iconSize * 0.34 + Math.sin(i * 1.7 + 0.6) * 3.5 * this.d);
        const spillR = spill * (this.iconSize * 0.34 + Math.cos(i * 2.1 + 0.3) * 3.5 * this.d);

        c.beginPath();
        c.moveTo(x - hw, y + 3 * this.d);
        if (spillL > 1.5 * this.d) {
          // Neige qui coule le long du cote gauche de l'application
          c.quadraticCurveTo(x - hw - 2.6 * this.d, y + spillL * 0.55, x - hw - 0.6 * this.d, y + spillL);
          c.quadraticCurveTo(x - hw + 2.4 * this.d, y + spillL * 0.45, x - hw + 2.8 * this.d, y + 2.2 * this.d);
        }
        c.lineTo(x - hw, y);
        c.quadraticCurveTo(x + slideShift, y - 2 * hgt, x + hw, y);
        if (spillR > 1.5 * this.d) {
          // Neige qui coule le long du cote droit de l'application
          c.lineTo(x + hw - 2.8 * this.d, y + 2.2 * this.d);
          c.quadraticCurveTo(x + hw - 2.4 * this.d, y + spillR * 0.45, x + hw + 0.6 * this.d, y + spillR);
          c.quadraticCurveTo(x + hw + 2.6 * this.d, y + spillR * 0.55, x + hw, y + 3 * this.d);
        } else {
          c.lineTo(x + hw, y + 3 * this.d);
        }
        c.closePath();
        c.fill();
      }
    }

    for (const ck of this.chunks) {
      if (ck.powder) {
        const a = ck.alpha ?? 0.75;
        const haloR = ck.r * (ck.wisp ?? 1.7);
        c.fillStyle = rgbCss(snowRgb, a * 0.35);
        c.beginPath();
        c.arc(ck.x, ck.y, haloR, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = rgbCss(snowRgb, a);
        c.beginPath();
        c.arc(ck.x, ck.y, ck.r * 0.85, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = rgbCss(snowRgb);
        c.beginPath();
        c.arc(ck.x, ck.y, ck.r, 0, Math.PI * 2);
        c.fill();
      }
    }

    if (this.gridShow) {
      const hw = this.iconSize * 0.5;
      c.lineWidth = 2 * this.d;
      for (let i = 0; i < this.ledge.length; i++) {
        const [px, py] = this.ledgePos(i);
        const isOff = this.ledgeDisabled.has(i);
        c.save();
        c.strokeStyle = isOff ? 'rgba(155, 175, 200, 0.4)' : 'rgba(255, 64, 129, 0.86)';
        if (isOff) c.setLineDash([4 * this.d, 4 * this.d]);
        c.beginPath();
        c.roundRect(px - hw, py, this.iconSize, this.iconSize, 8 * this.d);
        c.stroke();
        c.restore();
      }
    }
  }

  private giftDimensions(sz: number, shape: GiftShape): { w: number; h: number; r: number } {
    switch (shape) {
      case 'wide':
        return { w: sz * 1.28, h: sz * 0.74, r: sz * 0.08 };
      case 'tall':
        return { w: sz * 0.82, h: sz * 1.16, r: sz * 0.08 };
      case 'hatbox':
        return { w: sz * 1.08, h: sz * 0.82, r: sz * 0.16 };
      default:
        return { w: sz, h: sz * 0.94, r: sz * 0.08 };
    }
  }

  private drawGiftPattern(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pattern: GiftPattern,
    patRgb: RGB
  ) {
    if (pattern === 'solid') return;
    c.save();
    if (pattern === 'stripes') {
      c.strokeStyle = rgbCss(patRgb, 0.48);
      c.lineWidth = Math.max(1.2, w * 0.09);
      const step = Math.max(3.5, w * 0.22);
      for (let sx = -h; sx < w + h; sx += step) {
        c.beginPath();
        c.moveTo(x + sx, y);
        c.lineTo(x + sx - h * 0.55, y + h);
        c.stroke();
      }
    } else if (pattern === 'plaid') {
      const step = Math.max(4, w * 0.28);
      c.fillStyle = rgbCss({ r: 165, g: 24, b: 36 }, 0.34);
      for (let sx = x + step * 0.3; sx < x + w; sx += step) {
        c.fillRect(sx, y, step * 0.32, h);
      }
      for (let sy = y + step * 0.3; sy < y + h; sy += step) {
        c.fillRect(x, sy, w, step * 0.32);
      }
      c.strokeStyle = rgbCss(patRgb, 0.55);
      c.lineWidth = Math.max(0.8, w * 0.035);
      for (let sx = x + step * 0.46; sx < x + w; sx += step) {
        c.beginPath();
        c.moveTo(sx, y);
        c.lineTo(sx, y + h);
        c.stroke();
      }
      for (let sy = y + step * 0.46; sy < y + h; sy += step) {
        c.beginPath();
        c.moveTo(x, sy);
        c.lineTo(x + w, sy);
        c.stroke();
      }
    } else if (pattern === 'polka') {
      c.fillStyle = rgbCss(patRgb, 0.72);
      const stepX = Math.max(4, w * 0.26);
      const stepY = Math.max(4, h * 0.28);
      const dotR = Math.max(1.0, w * 0.048);
      let row = 0;
      for (let py = y + stepY * 0.45; py < y + h; py += stepY) {
        const off = (row % 2) * (stepX * 0.5);
        for (let px = x + stepX * 0.35 + off; px < x + w; px += stepX) {
          c.beginPath();
          c.arc(px, py, dotR, 0, Math.PI * 2);
          c.fill();
        }
        row++;
      }
    } else if (pattern === 'chevron') {
      c.strokeStyle = rgbCss(patRgb, 0.46);
      c.lineWidth = Math.max(1.1, w * 0.065);
      const stepY = Math.max(4, h * 0.26);
      const zigW = Math.max(4, w * 0.25);
      for (let py = y; py < y + h + stepY; py += stepY) {
        c.beginPath();
        let up = true;
        for (let px = x; px <= x + w + zigW; px += zigW * 0.5) {
          const yy = py + (up ? 0 : stepY * 0.42);
          if (px === x) c.moveTo(px, yy);
          else c.lineTo(px, yy);
          up = !up;
        }
        c.stroke();
      }
    } else if (pattern === 'stars' || pattern === 'snowflakes') {
      c.strokeStyle = rgbCss(patRgb, 0.78);
      c.fillStyle = rgbCss(patRgb, 0.78);
      c.lineWidth = Math.max(0.8, w * 0.038);
      const stepX = Math.max(5, w * 0.31);
      const stepY = Math.max(5, h * 0.33);
      const arm = Math.max(1.6, w * 0.075);
      let row = 0;
      for (let py = y + stepY * 0.48; py < y + h; py += stepY) {
        const off = (row % 2) * (stepX * 0.5);
        for (let px = x + stepX * 0.4 + off; px < x + w; px += stepX) {
          c.beginPath();
          c.moveTo(px - arm, py);
          c.lineTo(px + arm, py);
          c.moveTo(px, py - arm);
          c.lineTo(px, py + arm);
          if (pattern === 'snowflakes') {
            const dArm = arm * 0.7;
            c.moveTo(px - dArm, py - dArm);
            c.lineTo(px + dArm, py + dArm);
            c.moveTo(px + dArm, py - dArm);
            c.lineTo(px - dArm, py + dArm);
          }
          c.stroke();
        }
        row++;
      }
    } else if (pattern === 'kraft') {
      // Natural kraft fiber grain & tiny speckles
      c.strokeStyle = rgbCss(patRgb, 0.28);
      c.lineWidth = Math.max(0.7, w * 0.025);
      for (let sy = y + 2; sy < y + h - 1; sy += Math.max(2.6, h * 0.14)) {
        c.beginPath();
        c.moveTo(x + 1, sy);
        c.lineTo(x + w - 1, sy + 0.6);
        c.stroke();
      }
    }
    c.restore();
  }

  private drawGiftBow(
    c: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    sz: number,
    ribbonRgb: RGB
  ) {
    const hi = lerpColor(ribbonRgb, { r: 255, g: 255, b: 255 }, 0.36);
    const sh = lerpColor(ribbonRgb, { r: 10, g: 12, b: 24 }, 0.32);

    c.save();
    c.translate(cx, cy);

    // Ribbon tails draping down over the lid edge
    for (const dir of [-1, 1]) {
      c.fillStyle = rgbCss(sh);
      c.beginPath();
      c.moveTo(dir * sz * 0.03, sz * 0.02);
      c.lineTo(dir * sz * 0.24, sz * 0.23);
      c.lineTo(dir * sz * 0.17, sz * 0.18);
      c.lineTo(dir * sz * 0.14, sz * 0.26);
      c.lineTo(dir * sz * 0.01, sz * 0.04);
      c.closePath();
      c.fill();

      c.fillStyle = rgbCss(ribbonRgb);
      c.beginPath();
      c.moveTo(dir * sz * 0.02, 0);
      c.lineTo(dir * sz * 0.22, sz * 0.21);
      c.lineTo(dir * sz * 0.16, sz * 0.17);
      c.lineTo(dir * sz * 0.12, sz * 0.24);
      c.lineTo(0, sz * 0.03);
      c.closePath();
      c.fill();
    }

    // Outer wide ribbon loops with dark fold pocket
    for (const dir of [-1, 1]) {
      c.save();
      c.rotate(dir * 0.22);
      c.fillStyle = rgbCss(ribbonRgb);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(
        dir * sz * 0.14,
        -sz * 0.22,
        dir * sz * 0.34,
        -sz * 0.2,
        dir * sz * 0.31,
        -sz * 0.04
      );
      c.bezierCurveTo(dir * sz * 0.28, sz * 0.06, dir * sz * 0.1, sz * 0.04, 0, 0);
      c.fill();

      // Inner loop shadow pocket
      c.fillStyle = rgbCss(sh, 0.52);
      c.beginPath();
      c.ellipse(dir * sz * 0.18, -sz * 0.06, sz * 0.09, sz * 0.038, dir * 0.1, 0, Math.PI * 2);
      c.fill();

      // Upper silk edge highlight
      c.strokeStyle = rgbCss(hi, 0.65);
      c.lineWidth = Math.max(0.8, sz * 0.025);
      c.beginPath();
      c.moveTo(dir * sz * 0.05, -sz * 0.06);
      c.quadraticCurveTo(dir * sz * 0.2, -sz * 0.18, dir * sz * 0.28, -sz * 0.07);
      c.stroke();
      c.restore();
    }

    // Inner smaller top loops
    for (const dir of [-1, 1]) {
      c.fillStyle = rgbCss(hi, 0.85);
      c.beginPath();
      c.ellipse(dir * sz * 0.1, -sz * 0.09, sz * 0.09, sz * 0.05, dir * 0.45, 0, Math.PI * 2);
      c.fill();
    }

    // Center pinched satin knot
    c.fillStyle = rgbCss(sh);
    c.beginPath();
    c.roundRect(-sz * 0.065, -sz * 0.06, sz * 0.13, sz * 0.11, sz * 0.035);
    c.fill();
    c.fillStyle = rgbCss(hi, 0.9);
    c.beginPath();
    c.roundRect(-sz * 0.055, -sz * 0.05, sz * 0.11, sz * 0.085, sz * 0.03);
    c.fill();

    c.restore();
  }

  private drawGiftTag(c: CanvasRenderingContext2D, cx: number, cy: number, sz: number, lightTone: RGB) {
    c.save();
    c.translate(cx + sz * 0.14, cy + sz * 0.06);
    c.rotate(0.32);
    // Thin twine string
    c.strokeStyle = rgbCss(multiplyRgb(parseHex('#EBDCCB'), lightTone), 0.85);
    c.lineWidth = Math.max(0.7, sz * 0.02);
    c.beginPath();
    c.moveTo(-sz * 0.11, -sz * 0.05);
    c.lineTo(0, 0);
    c.stroke();

    // Cream card tag with clipped corner
    const tw = sz * 0.24;
    const th = sz * 0.15;
    c.fillStyle = rgbCss(multiplyRgb(parseHex('#F7EBD6'), lightTone));
    c.beginPath();
    c.moveTo(0, -th * 0.35);
    c.lineTo(tw * 0.2, -th * 0.5);
    c.lineTo(tw, -th * 0.5);
    c.lineTo(tw, th * 0.5);
    c.lineTo(tw * 0.2, th * 0.5);
    c.lineTo(0, th * 0.35);
    c.closePath();
    c.fill();

    c.strokeStyle = 'rgba(130, 95, 65, 0.35)';
    c.lineWidth = Math.max(0.6, sz * 0.015);
    c.stroke();

    // Tiny gold eyelet & written line hint
    c.fillStyle = '#D9A94E';
    c.beginPath();
    c.arc(tw * 0.18, 0, Math.max(0.8, sz * 0.022), 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(115, 80, 55, 0.45)';
    c.beginPath();
    c.moveTo(tw * 0.36, -th * 0.14);
    c.lineTo(tw * 0.85, -th * 0.14);
    c.moveTo(tw * 0.36, th * 0.16);
    c.lineTo(tw * 0.74, th * 0.16);
    c.stroke();
    c.restore();
  }

  private drawGifts(c: CanvasRenderingContext2D) {
    const giftLight = lerpColor({ r: 255, g: 255, b: 255 }, this.lightMul, 0.72);
    const snowCapRgb = multiplyRgb(C_BALL, this.lightMul);

    for (const g of this.gifts) {
      const st = GIFT_STYLES[g.styleIdx % GIFT_STYLES.length];
      const sz = g.size;
      const { w, h, r } = this.giftDimensions(sz, st.shape);
      const bodyRgb = g.golden
        ? multiplyRgb(parseHex('#FFD166'), giftLight)
        : multiplyRgb(parseHex(st.body), giftLight);
      const ribRgb = g.golden
        ? multiplyRgb(parseHex('#DC2626'), giftLight)
        : multiplyRgb(parseHex(st.ribbon), giftLight);
      const patRgb = g.golden
        ? multiplyRgb(parseHex('#FFF3C4'), giftLight)
        : multiplyRgb(parseHex(st.patternColor), giftLight);
      const bodyHi = lerpColor(bodyRgb, { r: 255, g: 255, b: 255 }, 0.22);
      const bodySh = lerpColor(bodyRgb, { r: 10, g: 14, b: 28 }, 0.34);
      const ribHi = lerpColor(ribRgb, { r: 255, g: 255, b: 255 }, 0.32);
      const ribSh = lerpColor(ribRgb, { r: 10, g: 12, b: 24 }, 0.26);

      c.save();
      c.translate(g.x, g.y);

      // Ground contact shadow beneath landed/low gifts
      const groundY = this.h - 4 * this.d - this.pileAt(g.x);
      const distAbove = Math.max(0, groundY - g.y);
      if (distAbove < 70 * this.d) {
        const shAlpha = (1 - distAbove / (70 * this.d)) * 0.34;
        const shScale = 1 - distAbove / (140 * this.d);
        c.fillStyle = `rgba(14, 22, 42, ${shAlpha.toFixed(3)})`;
        c.beginPath();
        c.ellipse(0, distAbove + 1 * this.d, w * 0.56 * shScale, Math.max(1.5, sz * 0.13 * shScale), 0, 0, Math.PI * 2);
        c.fill();
      }

      // Apply tumble or snowplow sway around center
      const tiltAng = g.pushed
        ? (6 * Math.sin(this.t * 9 + g.x * 0.05) * Math.PI) / 180
        : g.rot;
      c.translate(0, -h * 0.5);
      c.rotate(tiltAng);
      c.translate(0, h * 0.5);

      // 3D depth side bevel on right edge (gives subtle 3/4 thickness)
      const sideW = w * 0.12;
      c.fillStyle = rgbCss(bodySh);
      c.beginPath();
      c.roundRect(w * 0.5 - sideW * 0.5, -h, sideW, h, r * 0.7);
      c.fill();

      // Main front box body with paper lighting gradient + clipped pattern
      c.save();
      c.beginPath();
      c.roundRect(-w * 0.5, -h, w, h, r);
      c.clip();

      const bodyGrad = c.createLinearGradient(-w * 0.5, -h, w * 0.5, 0);
      bodyGrad.addColorStop(0, rgbCss(bodyHi));
      bodyGrad.addColorStop(0.55, rgbCss(bodyRgb));
      bodyGrad.addColorStop(1, rgbCss(bodySh));
      c.fillStyle = bodyGrad;
      c.fillRect(-w * 0.5, -h, w, h);

      this.drawGiftPattern(c, -w * 0.5, -h, w, h, st.pattern, patRgb);

      // Subtle paper fold crease & soft snow-reflection bounce near bottom
      c.fillStyle = 'rgba(0, 0, 0, 0.14)';
      c.fillRect(-w * 0.5, -h * 0.14, w, h * 0.14);
      c.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      c.lineWidth = Math.max(0.7, sz * 0.02);
      c.strokeRect(-w * 0.5 + 0.5, -h + 0.5, w - 1, h - 1);

      // Satin ribbon vertical & optional horizontal wrap
      const ribW = Math.max(2.2, w * 0.16);
      const rGrad = c.createLinearGradient(-ribW * 0.5, 0, ribW * 0.5, 0);
      rGrad.addColorStop(0, rgbCss(ribSh));
      rGrad.addColorStop(0.42, rgbCss(ribHi));
      rGrad.addColorStop(1, rgbCss(ribSh));
      c.fillStyle = rGrad;
      c.fillRect(-ribW * 0.5, -h, ribW, h);

      if (st.doubleRibbon) {
        const ribH = Math.max(2.0, h * 0.15);
        const ry = -h * 0.54;
        const rhGrad = c.createLinearGradient(0, ry, 0, ry + ribH);
        rhGrad.addColorStop(0, rgbCss(ribHi));
        rhGrad.addColorStop(0.5, rgbCss(ribRgb));
        rhGrad.addColorStop(1, rgbCss(ribSh));
        c.fillStyle = rhGrad;
        c.fillRect(-w * 0.5, ry, w, ribH);
      }

      // Crisp overhanging lid drop-shadow cast onto the front of the box
      const lidW = w * (st.shape === 'hatbox' ? 1.07 : 1.08);
      const lidH = h * 0.25;
      const lidY = -h - h * 0.02;
      c.fillStyle = 'rgba(10, 14, 28, 0.28)';
      c.fillRect(-w * 0.5, -h + lidH * 0.96, w, Math.max(1.5, h * 0.07));
      c.restore();

      // Overhanging fitted lid
      c.save();
      c.beginPath();
      c.roundRect(-lidW * 0.5, lidY, lidW, lidH, r * 0.85);
      c.clip();

      const lidGrad = c.createLinearGradient(-lidW * 0.5, lidY, lidW * 0.5, lidY + lidH);
      lidGrad.addColorStop(0, rgbCss(lerpColor(bodyHi, { r: 255, g: 255, b: 255 }, 0.12)));
      lidGrad.addColorStop(0.6, rgbCss(bodyRgb));
      lidGrad.addColorStop(1, rgbCss(bodySh));
      c.fillStyle = lidGrad;
      c.fillRect(-lidW * 0.5, lidY, lidW, lidH);

      this.drawGiftPattern(c, -lidW * 0.5, lidY, lidW, lidH, st.pattern, patRgb);

      // Top lid rim sheen
      c.fillStyle = 'rgba(255, 255, 255, 0.22)';
      c.fillRect(-lidW * 0.5, lidY, lidW, Math.max(1, lidH * 0.18));

      // Ribbon continuing cleanly over the lid
      const rGradLid = c.createLinearGradient(-ribW * 0.5, 0, ribW * 0.5, 0);
      rGradLid.addColorStop(0, rgbCss(ribSh));
      rGradLid.addColorStop(0.42, rgbCss(ribHi));
      rGradLid.addColorStop(1, rgbCss(ribSh));
      c.fillStyle = rGradLid;
      c.fillRect(-ribW * 0.5, lidY, ribW, lidH);
      c.restore();

      // Subtle dark outline for lid separation
      c.strokeStyle = 'rgba(10, 14, 28, 0.24)';
      c.lineWidth = Math.max(0.6, sz * 0.02);
      c.beginPath();
      c.roundRect(-lidW * 0.5, lidY, lidW, lidH, r * 0.85);
      c.stroke();

      // Multi-loop silk bow + optional hanging gift tag
      this.drawGiftBow(c, 0, lidY, sz, ribRgb);
      if (st.hasTag) {
        this.drawGiftTag(c, 0, lidY, sz, giftLight);
      }

      // Delicate fresh snow dusting on top of landed gifts
      if (g.snowCap > 0.04) {
        c.fillStyle = rgbCss(snowCapRgb, Math.min(0.88, g.snowCap * 0.88));
        c.beginPath();
        c.ellipse(-lidW * 0.24, lidY + 0.5 * this.d, lidW * 0.22, Math.max(1.2, sz * 0.055 * g.snowCap), 0, 0, Math.PI * 2);
        c.ellipse(lidW * 0.24, lidY + 0.5 * this.d, lidW * 0.2, Math.max(1.1, sz * 0.05 * g.snowCap), 0, 0, Math.PI * 2);
        c.fill();
      }

      // Luminous parachute canopy & rigging cords for golden descending gifts
      if (g.parachute && !g.landed) {
        const pw = sz * 1.15;
        const pTopY = -h - sz * 1.05;
        const cordGlow = c.createRadialGradient(0, pTopY + sz * 0.2, 2, 0, pTopY + sz * 0.2, pw * 1.15);
        cordGlow.addColorStop(0, 'rgba(255, 224, 120, 0.42)');
        cordGlow.addColorStop(1, 'rgba(255, 224, 120, 0)');
        c.fillStyle = cordGlow;
        c.beginPath();
        c.arc(0, pTopY + sz * 0.2, pw * 1.15, 0, Math.PI * 2);
        c.fill();

        c.strokeStyle = 'rgba(255, 245, 210, 0.85)';
        c.lineWidth = Math.max(0.8, 0.9 * this.d);
        c.beginPath();
        for (const px of [-pw * 0.9, -pw * 0.35, pw * 0.35, pw * 0.9]) {
          c.moveTo(px, pTopY + sz * 0.34);
          c.lineTo(0, -h);
        }
        c.stroke();

        c.fillStyle = '#FFFDF5';
        c.strokeStyle = '#F59E0B';
        c.lineWidth = Math.max(0.9, 1.0 * this.d);
        c.beginPath();
        c.moveTo(-pw, pTopY + sz * 0.36);
        c.quadraticCurveTo(0, pTopY - sz * 0.65, pw, pTopY + sz * 0.36);
        c.quadraticCurveTo(pw * 0.5, pTopY + sz * 0.2, 0, pTopY + sz * 0.34);
        c.quadraticCurveTo(-pw * 0.5, pTopY + sz * 0.2, -pw, pTopY + sz * 0.36);
        c.closePath();
        c.fill();
        c.stroke();

        // Gold center stripe on canopy
        c.fillStyle = '#FFD166';
        c.beginPath();
        c.moveTo(-pw * 0.36, pTopY + sz * 0.28);
        c.quadraticCurveTo(0, pTopY - sz * 0.56, pw * 0.36, pTopY + sz * 0.28);
        c.closePath();
        c.fill();
      }

      c.restore();
    }
  }

  private drawFireworks(c: CanvasRenderingContext2D) {
    if (
      this.giftOpenBoxes.length === 0 &&
      this.fireworkRockets.length === 0 &&
      this.fireworkFlashes.length === 0 &&
      this.fireworkSmoke.length === 0 &&
      this.fireworkSparks.length === 0
    ) {
      return;
    }

    c.save();

    // 1. Ground snow reflection pools from aerial bursts & opening gifts
    for (const fl of this.fireworkFlashes) {
      if (!fl.groundGlow) continue;
      const k = fl.life / fl.maxLife;
      const a = Math.max(0, 1 - k) * 0.26;
      if (a <= 0.005) continue;
      const gy = this.h - 4 * this.d - this.pileAt(fl.x);
      const rx = fl.maxR * 2.4;
      const ry = fl.maxR * 0.52;
      c.save();
      c.translate(fl.x, gy);
      c.scale(1, ry / Math.max(1, rx));
      const gGrad = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      gGrad.addColorStop(0, rgbCss(fl.rgb, a));
      gGrad.addColorStop(0.55, rgbCss(fl.rgb, a * 0.4));
      gGrad.addColorStop(1, rgbCss(fl.rgb, 0));
      c.fillStyle = gGrad;
      c.beginPath();
      c.arc(0, 0, rx, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // 2. Lit smoke clouds (drawn behind bright sparks)
    for (const sm of this.fireworkSmoke) {
      const k = sm.life / sm.maxLife;
      const fade = Math.sin(Math.min(1, k * 4.5) * Math.PI * 0.5) * Math.pow(Math.max(0, 1 - k), 1.35);
      const litRatio = Math.max(0, 1 - k * 1.4);
      const col = lerpColor({ r: 138, g: 150, b: 170 }, sm.tint, 0.55 * litRatio);
      const grad = c.createRadialGradient(sm.x, sm.y, 0, sm.x, sm.y, sm.r);
      grad.addColorStop(0, rgbCss(col, sm.alpha * fade));
      grad.addColorStop(0.58, rgbCss(col, sm.alpha * fade * 0.42));
      grad.addColorStop(1, rgbCss(col, 0));
      c.fillStyle = grad;
      c.beginPath();
      c.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
      c.fill();
    }

    // 3. Opening gift boxes with inner golden glow & flying lid matching gift style
    const giftLight = lerpColor({ r: 255, g: 255, b: 255 }, this.lightMul, 0.72);
    for (const box of this.giftOpenBoxes) {
      const k = box.life / box.maxLife;
      const boxAlpha = k < 0.55 ? 1 : Math.max(0, 1 - (k - 0.55) / 0.45);
      const st = GIFT_STYLES[box.styleIdx % GIFT_STYLES.length];
      const sz = box.size;
      const { w, h, r } = this.giftDimensions(sz, st.shape);
      const bodyRgb = multiplyRgb(parseHex(st.body), giftLight);
      const ribRgb = multiplyRgb(parseHex(st.ribbon), giftLight);
      const patRgb = multiplyRgb(parseHex(st.patternColor), giftLight);
      const bodyHi = lerpColor(bodyRgb, { r: 255, g: 255, b: 255 }, 0.22);
      const bodySh = lerpColor(bodyRgb, { r: 10, g: 14, b: 28 }, 0.34);

      // Golden spill on the snow & inside box
      const glowA = Math.max(0, 1 - k * 1.35) * 0.72;
      if (glowA > 0.01) {
        const gGrad = c.createRadialGradient(
          box.x,
          box.y - h * 0.75,
          0,
          box.x,
          box.y - h * 0.75,
          sz * 2.3
        );
        gGrad.addColorStop(0, `rgba(255, 248, 210, ${glowA})`);
        gGrad.addColorStop(0.45, `rgba(255, 200, 90, ${glowA * 0.45})`);
        gGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
        c.fillStyle = gGrad;
        c.beginPath();
        c.arc(box.x, box.y - h * 0.75, sz * 2.3, 0, Math.PI * 2);
        c.fill();
      }

      if (boxAlpha > 0.01) {
        c.save();
        c.globalAlpha = boxAlpha;
        c.translate(box.x, box.y);

        // Open base box with matching pattern
        const openH = h * 0.84;
        c.save();
        c.beginPath();
        c.roundRect(-w * 0.5, -openH, w, openH, r);
        c.clip();
        const bGrad = c.createLinearGradient(-w * 0.5, -openH, w * 0.5, 0);
        bGrad.addColorStop(0, rgbCss(bodyHi));
        bGrad.addColorStop(0.55, rgbCss(bodyRgb));
        bGrad.addColorStop(1, rgbCss(bodySh));
        c.fillStyle = bGrad;
        c.fillRect(-w * 0.5, -openH, w, openH);
        this.drawGiftPattern(c, -w * 0.5, -openH, w, openH, st.pattern, patRgb);
        c.fillStyle = rgbCss(ribRgb);
        const ribW = Math.max(2.2, w * 0.16);
        c.fillRect(-ribW * 0.5, -openH, ribW, openH);
        if (st.doubleRibbon) {
          c.fillRect(-w * 0.5, -openH * 0.54, w, Math.max(2.0, openH * 0.16));
        }
        c.restore();

        // Warm glowing interior mouth
        c.fillStyle = `rgba(255, 232, 160, ${0.42 + 0.55 * Math.max(0, 1 - k * 1.4)})`;
        c.beginPath();
        c.ellipse(0, -openH, w * 0.44, Math.max(2, h * 0.11), 0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Spinning lid matching the box design + bow
        const lidW = w * 1.08;
        const lidH = h * 0.24;
        c.save();
        c.globalAlpha = boxAlpha;
        c.translate(box.lidX, box.lidY);
        c.rotate(box.lidRot);
        c.save();
        c.beginPath();
        c.roundRect(-lidW * 0.5, -lidH * 0.5, lidW, lidH, r * 0.85);
        c.clip();
        c.fillStyle = rgbCss(bodyRgb);
        c.fillRect(-lidW * 0.5, -lidH * 0.5, lidW, lidH);
        this.drawGiftPattern(c, -lidW * 0.5, -lidH * 0.5, lidW, lidH, st.pattern, patRgb);
        c.fillStyle = rgbCss(ribRgb);
        const lidRibW = Math.max(2.2, w * 0.16);
        c.fillRect(-lidRibW * 0.5, -lidH * 0.5, lidRibW, lidH);
        c.restore();
        this.drawGiftBow(c, 0, -lidH * 0.5, sz * 0.95, ribRgb);
        c.restore();
      }
    }

    // 4. Additive pyrotechnic flashes, rising mortar tails, and curved star trails
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.lineJoin = 'round';

    for (const fl of this.fireworkFlashes) {
      const k = fl.life / fl.maxLife;
      const flashA = Math.pow(Math.max(0, 1 - k), 1.65);
      const r = fl.maxR * (0.28 + 0.72 * Math.sqrt(k));
      const grad = c.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, r);
      grad.addColorStop(0, `rgba(255, 254, 245, ${flashA * 0.95})`);
      grad.addColorStop(0.28, rgbCss(fl.rgb, flashA * 0.72));
      grad.addColorStop(1, rgbCss(fl.rgb, 0));
      c.fillStyle = grad;
      c.beginPath();
      c.arc(fl.x, fl.y, r, 0, Math.PI * 2);
      c.fill();

      // Subtle atmospheric shockwave ring right at detonation
      if (k < 0.45) {
        const sk = k / 0.45;
        const sr = fl.shockMaxR * (0.18 + 0.82 * Math.sqrt(sk));
        c.strokeStyle = rgbCss(fl.rgb, (1 - sk) * 0.34);
        c.lineWidth = (2.2 * (1 - sk) + 0.5) * this.d;
        c.beginPath();
        c.arc(fl.x, fl.y, sr, 0, Math.PI * 2);
        c.stroke();
      }
    }

    // Rising mortar rockets
    for (const rk of this.fireworkRockets) {
      if (rk.trail.length >= 2) {
        for (let tIdx = 1; tIdx < rk.trail.length; tIdx++) {
          const frac = tIdx / rk.trail.length;
          const p0 = rk.trail[tIdx - 1];
          const p1 = rk.trail[tIdx];
          c.strokeStyle = `rgba(255, 224, 150, ${frac * 0.78})`;
          c.lineWidth = (0.7 + 2.1 * frac) * this.d;
          c.beginPath();
          c.moveTo(p0.x, p0.y);
          c.lineTo(p1.x, p1.y);
          c.stroke();
        }
      }
      const pLast = rk.trail[rk.trail.length - 1];
      if (pLast) {
        c.strokeStyle = 'rgba(255, 248, 220, 0.9)';
        c.lineWidth = 2.6 * this.d;
        c.beginPath();
        c.moveTo(pLast.x, pLast.y);
        c.lineTo(rk.x, rk.y);
        c.stroke();
      }

      const headGlow = c.createRadialGradient(rk.x, rk.y, 0, rk.x, rk.y, 9 * this.d);
      headGlow.addColorStop(0, 'rgba(255, 255, 245, 0.98)');
      headGlow.addColorStop(0.45, 'rgba(255, 210, 120, 0.55)');
      headGlow.addColorStop(1, 'rgba(255, 160, 60, 0)');
      c.fillStyle = headGlow;
      c.beginPath();
      c.arc(rk.x, rk.y, 9 * this.d, 0, Math.PI * 2);
      c.fill();
    }

    // Incandescent star & spark trails
    const hotWhite: RGB = { r: 255, g: 252, b: 240 };
    const coolEmber: RGB = { r: 255, g: 118, b: 42 };

    for (const sp of this.fireworkSparks) {
      const k = Math.min(1, sp.life / sp.maxLife);
      const baseFade = Math.max(0, 1 - Math.pow(k, 1.85));
      const twinkle =
        sp.strobeFreq !== undefined
          ? 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(this.t * sp.strobeFreq + sp.twinkleOffset), 2)
          : sp.kind === 'willow'
          ? 0.72 + 0.28 * Math.sin(this.t * 28 + sp.twinkleOffset)
          : 0.76 + 0.24 * Math.sin(this.t * 22 + sp.twinkleOffset);
      const alpha = baseFade * twinkle;
      if (alpha <= 0.015) continue;

      // Thermal color evolution: white-hot -> vivid pyrotechnic -> warm cooling ember
      let headRgb: RGB;
      if (k < 0.14) {
        headRgb = lerpColor(hotWhite, sp.rgb, k / 0.14);
      } else if (k < 0.72 || sp.kind === 'fountain') {
        headRgb = sp.rgb;
      } else {
        headRgb = lerpColor(sp.rgb, coolEmber, ((k - 0.72) / 0.28) * 0.65);
      }

      const trailPoints = sp.trail;
      const tLen = trailPoints.length;
      if (tLen >= 1) {
        for (let tIdx = 0; tIdx < tLen; tIdx++) {
          const p0 = trailPoints[tIdx];
          const p1 = tIdx + 1 < tLen ? trailPoints[tIdx + 1] : { x: sp.x, y: sp.y };
          const segFrac = (tIdx + 1) / (tLen + 1);
          const segRgb = lerpColor(coolEmber, headRgb, Math.min(1, 0.25 + segFrac * 0.75));
          c.strokeStyle = rgbCss(segRgb, alpha * segFrac * (sp.kind === 'willow' ? 0.92 : 0.78));
          c.lineWidth = Math.max(0.5 * this.d, sp.r * (0.35 + 0.65 * segFrac) * (1 - 0.35 * k));
          c.beginPath();
          c.moveTo(p0.x, p0.y);
          c.lineTo(p1.x, p1.y);
          c.stroke();
        }
      }

      const headR = sp.r * (1 - 0.35 * k);
      if (sp.kind !== 'ember' && sp.kind !== 'propellant') {
        const haloR = headR * (k < 0.22 ? 4.4 : 3.2);
        const halo = c.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, haloR);
        halo.addColorStop(0, rgbCss(hotWhite, alpha * 0.85));
        halo.addColorStop(0.35, rgbCss(headRgb, alpha * 0.45));
        halo.addColorStop(1, rgbCss(headRgb, 0));
        c.fillStyle = halo;
        c.beginPath();
        c.arc(sp.x, sp.y, haloR, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = rgbCss(headRgb, alpha);
        c.beginPath();
        c.arc(sp.x, sp.y, headR, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  private drawPuffs(c: CanvasRenderingContext2D) {
    if (this.puffs.length === 0) return;
    for (const p of this.puffs) {
      const k = 1 - p.life / p.maxLife;
      const a = Math.max(0, Math.min(1, (k * (p.big ? 70 : 200)) / 255));
      c.fillStyle = `rgba(255, 255, 255, ${a})`;
      c.beginPath();
      c.arc(p.x, p.y, p.r * (1.2 - 0.4 * k), 0, Math.PI * 2);
      c.fill();
    }
  }

  private drawSmoke(c: CanvasRenderingContext2D) {
    for (const p of this.smokePuffs) {
      const fade = Math.max(0, Math.min(1, 1 - p.life / p.maxLife));
      c.fillStyle = `rgba(175, 181, 185, ${(120 * fade) / 255})`;
      c.beginPath();
      c.arc(p.x, p.y, p.r * (0.7 + p.life / p.maxLife), 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgba(220, 225, 228, ${(72 * fade) / 255})`;
      c.beginPath();
      c.arc(p.x - p.r * 0.25, p.y - p.r * 0.25, p.r * 0.45, 0, Math.PI * 2);
      c.fill();
    }
  }

  private drawSkyReindeerLeg(
    c: CanvasRenderingContext2D,
    hipX: number,
    hipY: number,
    phase: number,
    frontLeg: boolean,
    coatColor: string,
    shade: boolean
  ) {
    const thighAngle = (frontLeg ? -0.35 : 0.35) + Math.sin(phase) * 0.85;
    const kneeBend = Math.max(0, Math.cos(phase)) * 0.95 + 0.35;
    const kneeX = hipX + Math.sin(thighAngle) * 7.2;
    const kneeY = hipY + Math.cos(thighAngle) * 7.2;
    const shinAngle = thighAngle - kneeBend;
    const footX = kneeX + Math.sin(shinAngle) * 6.8;
    const footY = kneeY + Math.cos(shinAngle) * 6.8;

    c.strokeStyle = '#1D1410';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = shade ? 3.2 : 3.6;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.lineTo(footX, footY);
    c.stroke();

    c.strokeStyle = coatColor;
    c.lineWidth = shade ? 1.9 : 2.3;
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kneeX, kneeY);
    c.lineTo(footX, footY);
    c.stroke();

    c.fillStyle = '#2B1E16';
    c.beginPath();
    c.arc(footX, footY, 1.3, 0, Math.PI * 2);
    c.fill();
  }

  private drawSantaDust(c: CanvasRenderingContext2D) {
    if (this.santaDust.length === 0) return;
    c.save();
    for (const p of this.santaDust) {
      const prog = p.life / p.maxLife;
      const fadeIn = Math.min(1, p.life * 6);
      const fadeOut = Math.max(0, 1 - prog);
      const twinkle = 0.42 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 8.5 + p.phase), 1.4);
      const a = fadeIn * fadeOut * twinkle;
      if (a <= 0.01) continue;

      const rgb =
        p.hue === 0 ? '255, 240, 175' : p.hue === 1 ? '255, 250, 224' : '255, 255, 255';

      // Fine bright stardust grain (crisp without orange haze)
      c.fillStyle = `rgba(${rgb}, ${Math.min(0.96, a).toFixed(3)})`;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();

      // Razor-fine 4-point twinkling star sparkle on selected grains
      if (p.star && twinkle > 0.52) {
        const arm = p.r * (2.6 + 1.4 * twinkle);
        c.strokeStyle = `rgba(255, 253, 242, ${(a * 0.92).toFixed(3)})`;
        c.lineWidth = Math.max(0.55, p.r * 0.62);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(p.x - arm, p.y);
        c.lineTo(p.x + arm, p.y);
        c.moveTo(p.x, p.y - arm);
        c.lineTo(p.x, p.y + arm);
        c.stroke();
      }
    }
    c.restore();
  }

  private drawSantaOverlays(c: CanvasRenderingContext2D, u: number) {
    // Glowing red Rudolph nose & turbo sparks
    const turboBoost = this.reindeerTurboTimer > 0 ? Math.min(1, this.reindeerTurboTimer / 0.6) : 0;
    const nosePulse = 0.72 + 0.28 * Math.sin(this.t * (turboBoost > 0 ? 18 : 6));
    const sprite = this.santaPhoto;
    const noseX =
      sprite && sprite.width > 0 && sprite.height > 0
        ? this.santaX + this.santaDir * (64 * u * (sprite.width / sprite.height)) * 0.68
        : this.santaX + this.santaDir * (34 + 2 * 32 + 16) * u;
    const noseY =
      sprite && sprite.width > 0 && sprite.height > 0
        ? this.santaFeetY - 31 * u
        : this.santaWaveAt(this.santaX + this.santaDir * 98 * u).y - 25 * u;
    const glowR = (turboBoost > 0 ? 22 : 9) * u * nosePulse;
    const nGrad = c.createRadialGradient(noseX, noseY, 0.5, noseX, noseY, Math.max(2, glowR));
    nGrad.addColorStop(0, `rgba(255, 70, 70, ${(turboBoost > 0 ? 0.95 : 0.65).toFixed(2)})`);
    nGrad.addColorStop(0.45, `rgba(255, 45, 55, ${(turboBoost > 0 ? 0.55 : 0.2).toFixed(2)})`);
    nGrad.addColorStop(1, 'rgba(255, 45, 55, 0)');
    // Soft warm forward sleigh headlight glow piercing night air
    if (this.nightF > 0.25) {
      const lampX = noseX + this.santaDir * 10 * u;
      const lampY = noseY + 4 * u;
      const lRad = 54 * u;
      const lGrad = c.createRadialGradient(lampX, lampY, 2 * u, lampX + this.santaDir * 24 * u, lampY + 4 * u, lRad);
      lGrad.addColorStop(0, `rgba(255, 232, 168, ${(0.18 * this.nightF).toFixed(3)})`);
      lGrad.addColorStop(0.5, `rgba(255, 214, 130, ${(0.07 * this.nightF).toFixed(3)})`);
      lGrad.addColorStop(1, 'rgba(255, 214, 130, 0)');
      c.fillStyle = lGrad;
      c.beginPath();
      c.arc(lampX + this.santaDir * 14 * u, lampY + 2 * u, lRad, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = nGrad;
    c.beginPath();
    c.arc(noseX, noseY, Math.max(2, glowR), 0, Math.PI * 2);
    c.fill();
    c.fillStyle = turboBoost > 0 ? '#FFEDED' : '#FF3B30';
    c.beginPath();
    c.arc(noseX, noseY, Math.max(1.2, (turboBoost > 0 ? 2.6 : 1.7) * u), 0, Math.PI * 2);
    c.fill();

    // Cheerful waving Santa mitten when tapped
    if (this.santaWaveTimer > 0) {
      const waveAng = Math.sin(this.t * 16) * 0.45;
      c.save();
      c.translate(this.santaX - this.santaDir * 4 * u, this.santaFeetY - 40 * u);
      c.rotate(this.santaDir * (-0.5 + waveAng));
      c.strokeStyle = '#DC2626';
      c.lineWidth = Math.max(2, 4.2 * u);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -14 * u);
      c.stroke();
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(0, -12 * u, 2.7 * u, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#B91C1C';
      c.beginPath();
      c.arc(0, -16 * u, 3.2 * u, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Festive floating speech bubble following Santa's head ("Ho Ho Ho !") or reindeer ("Turbo !")
    if (this.santaBubbleTimer > 0 && this.santaBubbleText) {
      const alpha = Math.min(1, this.santaBubbleTimer / 0.45);
      const isTurbo = this.santaBubbleText === 'Turbo !';
      const bob = Math.sin(this.t * 5) * 1.8 * this.d;
      const targetX = isTurbo
        ? this.santaX + this.santaDir * 72 * u
        : this.santaX - this.santaDir * 6 * u;
      const targetY = isTurbo ? this.santaFeetY - 58 * u : this.santaFeetY - 72 * u;
      c.save();
      c.globalAlpha *= alpha;
      const fs = Math.round(12.5 * this.d);
      c.font = `bold ${fs}px system-ui, -apple-system, sans-serif`;
      const tw = c.measureText(this.santaBubbleText).width;
      const bw = tw + 18 * this.d;
      const bh = 22 * this.d;
      const bx = Math.max(
        bw * 0.5 + 8 * this.d,
        Math.min(this.w - bw * 0.5 - 8 * this.d, targetX)
      );
      const by = Math.max(bh * 0.5 + 10 * this.d, targetY + bob);
      const tailX = Math.max(bx - bw * 0.28, Math.min(bx + bw * 0.28, targetX));
      const tailTipY = by + bh * 0.5 + 5.5 * this.d;
      c.fillStyle = 'rgba(255, 252, 240, 0.96)';
      c.strokeStyle = '#DC2626';
      c.lineWidth = 1.6 * this.d;
      c.beginPath();
      c.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, bh * 0.5);
      c.fill();
      c.stroke();
      // Speech-bubble pointer pointing at Santa's head
      c.beginPath();
      c.moveTo(tailX - 4.2 * this.d, by + bh * 0.5 - 1.2 * this.d);
      c.lineTo(tailX, tailTipY);
      c.lineTo(tailX + 4.2 * this.d, by + bh * 0.5 - 1.2 * this.d);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(tailX - 4.2 * this.d, by + bh * 0.5 - 0.2 * this.d);
      c.lineTo(tailX, tailTipY);
      c.lineTo(tailX + 4.2 * this.d, by + bh * 0.5 - 0.2 * this.d);
      c.stroke();
      c.fillStyle = '#B91C1C';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(this.santaBubbleText, bx, by + 0.5 * this.d);
      c.restore();
    }
  }

  private drawSanta(c: CanvasRenderingContext2D) {
    if (this.santaState === 0) return;
    const u = this.d * this.santaScale * this.santaDepth;
    const sleighAnchorY = this.santaFeetY;

    // Fine shimmering stardust ribbon close to the sleigh runners (no orange haze)
    for (let k = 1; k <= 26; k++) {
      const tx = this.santaX - this.santaDir * (26 + k * 5.2) * u;
      const wv = this.santaWaveAt(tx);
      const baseA = Math.max(0, 0.72 * (1 - k / 27));
      for (let lane = -1; lane <= 1; lane++) {
        const twinkle = Math.pow(0.5 + 0.5 * Math.sin(this.t * 9.5 + k * 1.9 + lane * 2.1), 1.4);
        const a = baseA * (0.32 + 0.68 * twinkle);
        const oy = lane * 3.8 * u + Math.sin(this.t * 6 + k * 0.9 + lane) * 2.1 * u;
        const rDot = (1.05 - k * 0.03) * (lane === 0 ? 1 : 0.68) * u;
        c.fillStyle =
          lane === 0 ? `rgba(255, 255, 255, ${a.toFixed(3)})` : `rgba(255, 246, 200, ${(a * 0.78).toFixed(3)})`;
        c.beginPath();
        c.arc(tx, wv.y - 6 * u + oy, Math.max(0.35, rDot), 0, Math.PI * 2);
        c.fill();
      }
    }

    const sprite = this.santaPhoto;
    const rig = this.santaRig;
    if (sprite && sprite.width > 0 && sprite.height > 0) {
      const sh = 64 * u;
      const sw = sh * (sprite.width / sprite.height);
      const legSpeed = this.reindeerTurboTimer > 0 ? 13.5 : 7.8;
      const gallopBob = Math.abs(Math.sin(this.t * legSpeed)) * (this.reindeerTurboTimer > 0 ? 1.8 : 0.95) * u;
      const gallopRock = Math.sin(this.t * legSpeed) * 0.02;

      c.save();
      c.translate(this.santaX, sleighAnchorY - gallopBob);
      c.rotate(this.santaPitch * this.santaDir * 0.55 + gallopRock);
      c.scale(this.santaDir, 1);

      const dx = -0.26 * sw;
      const dy = -0.84 * sh;
      if (rig) {
        const rx = sw / 355;
        const ry = sh / 138;
        for (const leg of rig.legs) {
          const phase = this.t * legSpeed + leg.deer * 1.15 + leg.phaseOffset;
          const isFront = leg.phaseOffset > 2.5;
          const stride = Math.sin(phase) + Math.sin(phase * 2) * 0.12;
          const ang = stride * (leg.amp * 0.85) + (isFront ? 0.12 : -0.12);
          const kickY = -Math.max(0, Math.cos(phase)) * 1.1 * ry;
          c.save();
          c.translate(dx + leg.px * rx, dy + leg.py * ry + kickY);
          c.rotate(ang);
          c.drawImage(
            leg.canvas,
            (leg.ox - leg.px) * rx,
            (leg.oy - leg.py) * ry,
            leg.w * rx,
            leg.h * ry
          );
          c.restore();
        }
        c.drawImage(rig.body, dx, dy, sw, sh);
      } else {
        c.drawImage(sprite, dx, dy, sw, sh);
      }
      c.restore();
      this.drawSantaOverlays(c, u);
      return;
    }

    // Golden reins & harness line connecting sleigh to each galloping reindeer
    c.save();
    c.strokeStyle = 'rgba(255, 214, 110, 0.85)';
    c.lineWidth = Math.max(1, 1.3 * u);
    c.beginPath();
    c.moveTo(this.santaX - this.santaDir * 2 * u, sleighAnchorY - 19 * u);
    for (let i = 0; i <= 2; i++) {
      const rx = this.santaX + this.santaDir * (34 + i * 32) * u;
      const rw = this.santaWaveAt(rx);
      c.lineTo(rx, rw.y - 16 * u);
    }
    c.stroke();
    c.restore();

    // Sleigh + Santa pitching smoothly with the wave
    c.save();
    c.translate(this.santaX, sleighAnchorY);
    c.rotate(this.santaPitch * this.santaDir * 0.85);
    c.scale(u * this.santaDir, u);

    // Golden runners
    c.strokeStyle = '#FFD166';
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-42, 4);
    c.lineTo(13, 4);
    c.quadraticCurveTo(21, 3, 22, -4);
    c.moveTo(-36, 4);
    c.lineTo(-44, -2);
    c.moveTo(-29, 4);
    c.lineTo(-27, -3);
    c.moveTo(3, 4);
    c.lineTo(5, -3);
    c.stroke();

    // Overflowing gifts peeking out of the open sack ("hotte") behind Santa
    const drawSackGift = (
      gx: number,
      gy: number,
      gw: number,
      gh: number,
      rot: number,
      boxCol: string,
      ribCol: string
    ) => {
      c.save();
      c.translate(gx, gy);
      c.rotate(rot);
      c.fillStyle = boxCol;
      c.strokeStyle = '#3B2313';
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(-gw * 0.5, -gh * 0.5, gw, gh, 1.4);
      c.fill();
      c.stroke();
      c.fillStyle = ribCol;
      c.fillRect(-1.1, -gh * 0.5, 2.2, gh);
      c.fillRect(-gw * 0.5, -1.1, gw, 2.2);
      // Little bow on top
      c.beginPath();
      c.arc(-1.8, -gh * 0.5 - 1, 1.5, 0, Math.PI * 2);
      c.arc(1.8, -gh * 0.5 - 1, 1.5, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };

    // Candy cane peeking out at the back of the sack
    c.save();
    c.translate(-34, -27);
    c.rotate(-0.42);
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 6);
    c.lineTo(0, -4);
    c.arc(-2.5, -4, 2.5, 0, Math.PI, true);
    c.stroke();
    c.strokeStyle = '#E53935';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-0.3, 3);
    c.lineTo(0.4, 1.5);
    c.moveTo(-0.3, -1);
    c.lineTo(0.4, -2.5);
    c.moveTo(-2.5, -6.3);
    c.lineTo(-4, -5.2);
    c.stroke();
    c.restore();

    // Gifts stacked inside the open sack
    drawSackGift(-30, -28, 9.5, 9.5, -0.24, '#2E9E5B', '#FFD166');
    drawSackGift(-23.5, -31, 10, 9.5, 0.12, '#E53935', '#FFFFFF');
    drawSackGift(-18.5, -26, 8.5, 8.5, 0.28, '#3C8DDE', '#FFD166');

    // Brown gift sack ("hotte") holding the gifts
    c.fillStyle = '#8D5A36';
    c.strokeStyle = '#4A2B18';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-36, -24);
    c.quadraticCurveTo(-39, -11, -28, -5);
    c.lineTo(-17, -5);
    c.quadraticCurveTo(-11, -12, -14, -23);
    c.quadraticCurveTo(-25, -20, -36, -24);
    c.closePath();
    c.fill();
    c.stroke();
    // Sack rim cuff & golden tie cord
    c.fillStyle = '#A36B43';
    c.beginPath();
    c.ellipse(-25, -23.5, 11.2, 2.8, 0.04, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#FFD166';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-34.5, -21);
    c.quadraticCurveTo(-25, -18.5, -15, -20.5);
    c.stroke();

    // Red sleigh body with gold trim
    c.fillStyle = '#B71C1C';
    c.strokeStyle = '#FFD166';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-36, -12);
    c.quadraticCurveTo(-24, -4, -6, -9);
    c.lineTo(15, -15);
    c.quadraticCurveTo(18, -2, 8, 1);
    c.lineTo(-32, 1);
    c.quadraticCurveTo(-40, -3, -36, -12);
    c.closePath();
    c.fill();
    c.stroke();

    // Santa torso & coat
    c.fillStyle = '#D32F2F';
    c.beginPath();
    c.roundRect(-16, -34, 19, 24, 6);
    c.fill();
    // White fur trim
    c.fillStyle = '#FFFFFF';
    c.fillRect(-16, -15, 19, 4);
    // Belt
    c.fillStyle = '#1E1E24';
    c.fillRect(-16, -22, 19, 3.5);
    c.fillStyle = '#FFD166';
    c.fillRect(-9, -22.5, 5, 4.5);

    // Waving arm
    const waveArm = Math.sin(this.t * 8) * 0.35;
    c.save();
    c.translate(-8, -28);
    c.rotate(-0.9 + waveArm);
    c.strokeStyle = '#D32F2F';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -11);
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(0, -12, 2.8, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Santa head & detailed joyful face (facing right +X)
    c.fillStyle = '#F7CAA6';
    c.beginPath();
    c.arc(-5.5, -40.5, 7.2, 0, Math.PI * 2);
    c.fill();

    // Fluffy white beard
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.moveTo(-11.5, -39.5);
    c.quadraticCurveTo(-11.5, -29.5, -4, -28.5);
    c.quadraticCurveTo(3.5, -29.5, 2.2, -39.5);
    c.quadraticCurveTo(-4.5, -36.5, -11.5, -39.5);
    c.closePath();
    c.fill();

    // Rosy cheeks
    c.fillStyle = 'rgba(240, 100, 120, 0.55)';
    c.beginPath();
    c.arc(-7.5, -39.2, 1.5, 0, Math.PI * 2);
    c.arc(0.4, -39.2, 1.4, 0, Math.PI * 2);
    c.fill();

    // Cheerful eyes + sparkle + white eyebrows
    c.fillStyle = '#1E1E26';
    c.beginPath();
    c.arc(-5.2, -41.4, 1.05, 0, Math.PI * 2);
    c.arc(-0.9, -41.4, 1.05, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(-5.5, -41.8, 0.35, 0, Math.PI * 2);
    c.arc(-1.2, -41.8, 0.35, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 1.3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-6.7, -43.3);
    c.lineTo(-4.1, -43.6);
    c.moveTo(-2.1, -43.6);
    c.lineTo(0.4, -43.2);
    c.stroke();

    // Smile peeking under mustache
    c.fillStyle = '#9E2A2B';
    c.beginPath();
    c.arc(-2.7, -36.4, 1.6, 0, Math.PI);
    c.fill();

    // Curly white mustache
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(-5.3, -37.5, 2.7, 1.4, -0.18, 0, Math.PI * 2);
    c.ellipse(-0.3, -37.5, 2.7, 1.4, 0.18, 0, Math.PI * 2);
    c.fill();

    // Round rosy nose
    c.fillStyle = '#E56B6F';
    c.beginPath();
    c.arc(-2.7, -39.3, 1.6, 0, Math.PI * 2);
    c.fill();

    // Santa hat
    c.fillStyle = '#D32F2F';
    c.beginPath();
    c.moveTo(-13.5, -44.5);
    c.lineTo(2.5, -44.5);
    c.lineTo(-8.5, -58.5);
    c.closePath();
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.roundRect(-14.2, -46.5, 17.5, 3.6, 1.8);
    c.fill();
    c.beginPath();
    c.arc(-8.5, -58.5, 2.9, 0, Math.PI * 2);
    c.fill();

    c.restore();

    // 3 Sky-galloping reindeer undulating gently along the smaller wave
    const gallopSpeed = 7.2;
    for (let i = 0; i <= 2; i++) {
      const rx = this.santaX + this.santaDir * (34 + i * 32) * u;
      const rw = this.santaWaveAt(rx);
      const stridePhase = this.t * gallopSpeed - i * 0.9;
      const bodyPitch = rw.pitch * this.santaDir * 0.55 + Math.sin(stridePhase) * 0.08;
      const strideLift = Math.sin(stridePhase + 0.6) * 1.4;

      c.save();
      c.translate(rx, rw.y - (13 + strideLift) * u);
      c.rotate(bodyPitch);
      c.scale(u * this.santaDir, u);

      // Far legs
      this.drawSkyReindeerLeg(c, -8, 2, stridePhase + Math.PI * 0.85, false, '#65422B', true);
      this.drawSkyReindeerLeg(c, 7, 1, stridePhase + 0.35, true, '#65422B', true);

      // Body
      c.fillStyle = '#87593A';
      c.strokeStyle = '#1D1410';
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(0, 0, 10.5, 5.4, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Tail
      c.fillStyle = '#E5D3B8';
      c.beginPath();
      c.ellipse(-11, -2, 2.5, 1.5, -0.4, 0, Math.PI * 2);
      c.fill();

      // Red harness
      c.fillStyle = '#CC2428';
      c.fillRect(-2, -5.2, 3.2, 10.4);
      c.fillStyle = '#FFD166';
      c.beginPath();
      c.arc(-0.4, 0, 1.1, 0, Math.PI * 2);
      c.fill();

      // Neck & head
      c.fillStyle = '#87593A';
      c.strokeStyle = '#1D1410';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(5, -1);
      c.lineTo(10, -10);
      c.lineTo(14, -8);
      c.lineTo(9, 2);
      c.closePath();
      c.fill();
      c.stroke();

      // Ear
      c.fillStyle = '#754C30';
      c.strokeStyle = '#1D1410';
      c.lineWidth = 1.0;
      c.beginPath();
      c.ellipse(9.2, -13.1, 2.3, 1.15, -0.45, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Head & cream muzzle
      c.fillStyle = '#87593A';
      c.strokeStyle = '#1D1410';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(13, -10.5, 5, 3.4, 0.12, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.fillStyle = '#DEC8AA';
      c.beginPath();
      c.ellipse(16.1, -9.8, 2.1, 1.7, 0.1, 0, Math.PI * 2);
      c.fill();

      // Antlers
      c.strokeStyle = '#B89572';
      c.lineWidth = 1.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(10, -13);
      c.lineTo(8, -20);
      c.moveTo(9, -17);
      c.lineTo(13, -19);
      c.stroke();

      // Expressive eye (white sclera + dark pupil + sparkle)
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(14.1, -11.4, 1.35, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#141418';
      c.beginPath();
      c.arc(14.4, -11.4, 0.9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(14.65, -11.7, 0.35, 0, Math.PI * 2);
      c.fill();

      // Lead reindeer Rudolph red glowing nose!
      if (i === 2) {
        c.fillStyle = 'rgba(255, 65, 65, 0.45)';
        c.beginPath();
        c.arc(18, -10, 3.8, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#FF2E2E';
        c.beginPath();
        c.arc(18, -10, 1.8, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = '#2A1B14';
        c.beginPath();
        c.arc(18, -10, 1.2, 0, Math.PI * 2);
        c.fill();
      }

      // Near galloping legs
      this.drawSkyReindeerLeg(c, -6, 2, stridePhase + Math.PI * 1.15, false, '#87593A', false);
      this.drawSkyReindeerLeg(c, 8, 1, stridePhase, true, '#87593A', false);

      c.restore();
    }
    this.drawSantaOverlays(c, u);
  }

  private drawPlowSnowBank(
    c: CanvasRenderingContext2D,
    s: number,
    load: number,
    lamp: number
  ) {
    const bankH = 7 + 23 * load;
    const bankLen = 36 + 24 * load;
    const roll = this.plowMotion * 2.1;
    const snowLit = multiplyRgb(C_SNOW, this.lightMul);
    const snowMid = multiplyRgb(lerpColor(C_SNOW, { r: 175, g: 205, b: 236 }, 0.32), this.lightMul);
    const snowShadow = multiplyRgb(lerpColor(C_SNOW, { r: 130, g: 165, b: 205 }, 0.55), this.lightMul);

    c.save();
    c.translate(this.plowX, this.h - 2 * this.d);
    c.scale(s * this.d * this.plowDir, s * this.d);

    // Grounded contact shadow under pushed snow bank & front edge
    c.fillStyle = 'rgba(12, 24, 42, 0.24)';
    c.beginPath();
    c.ellipse(76 + bankLen * 0.44, 1.0, 20 + bankLen * 0.48, 2.7, 0, 0, Math.PI * 2);
    c.fill();

    // Organic asymmetric snow wedge pushed ahead of the blade bottom lip (x = 58 .. 84 + bankLen)
    const xStart = 58;
    const xPeak = 82 + 6 * load;
    const xMid = xPeak + bankLen * 0.45;
    const xToe = 84 + bankLen;
    const lump1 = Math.sin(roll) * 2.2 * load;
    const lump2 = Math.cos(roll * 1.35 + 1.1) * 2.0 * load;

    const traceBank = () => {
      c.beginPath();
      c.moveTo(xStart, 0.6);
      c.lineTo(xStart + 3, -bankH * 0.72);
      c.quadraticCurveTo(xPeak - 6, -bankH * 1.06 + lump1, xPeak + 4, -bankH * 0.96 + lump2);
      c.bezierCurveTo(
        xPeak + bankLen * 0.22,
        -bankH * 0.86 - lump1 * 0.7,
        xMid,
        -bankH * 0.5 + lump2 * 0.8,
        xToe,
        0.6
      );
      c.closePath();
    };

    const grad = c.createLinearGradient(0, -bankH, 0, 1);
    grad.addColorStop(0, rgbCss(snowLit));
    grad.addColorStop(0.62, rgbCss(snowMid));
    grad.addColorStop(1, rgbCss(snowShadow));
    c.fillStyle = grad;
    traceBank();
    c.fill();

    // Rolling snow pillows along the front face of the pushed bank
    c.fillStyle = rgbCss(snowLit, 0.92);
    for (let k = 0; k < 3; k++) {
      const u = (k + ((roll * 0.14) % 1)) / 3;
      const px = xPeak - 2 + u * (bankLen * 0.72);
      const py = -bankH * (0.72 * (1 - u * 0.72));
      const rx = (6.5 + 4.5 * load) * (1 - u * 0.35);
      const ry = (4.2 + 3.2 * load) * (1 - u * 0.3);
      c.beginPath();
      c.ellipse(px, py, rx, ry, 0.32, 0, Math.PI * 2);
      c.fill();
    }

    // Crisp cool crease shadow under the rolling crest
    c.fillStyle = rgbCss(snowShadow, 0.45);
    c.beginPath();
    c.moveTo(xPeak - 4, -bankH * 0.42);
    c.quadraticCurveTo(xPeak + bankLen * 0.25, -bankH * 0.26 + lump1 * 0.5, xToe - 8, -1.2);
    c.quadraticCurveTo(xPeak + bankLen * 0.2, -bankH * 0.1, xPeak - 2, -bankH * 0.18);
    c.closePath();
    c.fill();

    // Warm tractor headlight sheen across the pushed snow crest at dusk/night
    if (lamp > 0.08) {
      c.save();
      traceBank();
      c.clip();
      const hlGrad = c.createRadialGradient(78, -bankH * 0.85, 2, 92, -bankH * 0.35, 34 + bankLen * 0.45);
      hlGrad.addColorStop(0, `rgba(255, 240, 178, ${0.46 * lamp})`);
      hlGrad.addColorStop(0.55, `rgba(255, 228, 148, ${0.22 * lamp})`);
      hlGrad.addColorStop(1, 'rgba(255, 228, 148, 0)');
      c.fillStyle = hlGrad;
      c.fillRect(xStart, -bankH * 1.4, xToe - xStart + 12, bankH * 1.6);
      c.restore();
    }

    c.restore();
  }

  private drawPlowBladeCurl(
    c: CanvasRenderingContext2D,
    load: number,
    lamp: number
  ) {
    // Drawn inside the plow's local scaled frame so it hugs the concave steel pocket (x = 53..88, y = -1..-27)
    const waveH = 7.5 + 16.5 * load;
    const roll = this.plowMotion * 2.4;
    const snowLit = multiplyRgb(C_SNOW, this.lightMul);
    const snowMid = multiplyRgb(lerpColor(C_SNOW, { r: 178, g: 207, b: 238 }, 0.3), this.lightMul);
    const snowDeep = multiplyRgb(lerpColor(C_SNOW, { r: 122, g: 158, b: 200 }, 0.58), this.lightMul);

    // 1. Contact occlusion shadow along the bottom riveted cutting lip & inner blade curve
    c.fillStyle = 'rgba(22, 42, 68, 0.32)';
    c.beginPath();
    c.moveTo(53.5, -0.8);
    c.quadraticCurveTo(68, -2.5, 84.5, -2.2);
    c.lineTo(83, -0.2);
    c.quadraticCurveTo(67, -0.2, 53.5, 0.2);
    c.closePath();
    c.fill();

    // 2. Main packed snow mass rising up the concave steel bowl & curling forward at top
    const curlShift = Math.sin(roll) * 1.3 * load;
    const traceCurl = () => {
      c.beginPath();
      c.moveTo(54.5, -1.0);
      // Follows the concave inner steel curve upward
      c.quadraticCurveTo(53.5, -waveH * 0.56, 60.5, -waveH * 0.96);
      // Top curling lip overhanging forward
      c.bezierCurveTo(
        68.5,
        -waveH * 1.14 + curlShift,
        79.5,
        -waveH * 1.04 - curlShift * 0.7,
        85.5 + 6 * load,
        -waveH * 0.56
      );
      // Cascades down into the forward bank
      c.quadraticCurveTo(91 + 9 * load, -waveH * 0.2, 92 + 10 * load, -1.1);
      c.quadraticCurveTo(72, -1.4, 54.5, -1.0);
      c.closePath();
    };

    const curlGrad = c.createLinearGradient(54, -waveH, 92, -1);
    curlGrad.addColorStop(0, rgbCss(snowDeep));
    curlGrad.addColorStop(0.32, rgbCss(snowMid));
    curlGrad.addColorStop(0.68, rgbCss(snowLit));
    curlGrad.addColorStop(1, rgbCss(snowMid));
    c.fillStyle = curlGrad;
    traceCurl();
    c.fill();

    // 3. Swirling inner curl streaks showing snow rolling forward inside the shovel
    c.save();
    traceCurl();
    c.clip();

    // Dark cool recess underneath the forward curl overhang
    c.fillStyle = rgbCss(snowDeep, 0.58);
    c.beginPath();
    c.moveTo(61, -waveH * 0.65);
    c.quadraticCurveTo(73, -waveH * 0.82 + curlShift * 0.6, 84, -waveH * 0.45);
    c.quadraticCurveTo(75, -waveH * 0.56, 63, -waveH * 0.4);
    c.closePath();
    c.fill();

    // Rotating snow roll ribs inside the scoop
    c.strokeStyle = rgbCss(snowLit, 0.78);
    c.lineCap = 'round';
    c.lineWidth = 2.4;
    for (let r = 0; r < 3; r++) {
      const phase = ((roll * 0.22 + r * 0.33) % 1);
      const rx = 59 + phase * (24 + 5 * load);
      const ry = -2.2 - Math.sin(phase * Math.PI) * (waveH * 0.74);
      c.beginPath();
      c.arc(rx, ry + 3.2, 3.6 + 1.8 * load, Math.PI * 1.08, Math.PI * 1.88);
      c.stroke();
    }

    // Warm headlight illumination on the upper curling wave crest
    if (lamp > 0.08) {
      const crestGlow = c.createRadialGradient(71, -waveH * 0.95, 1, 75, -waveH * 0.75, 24);
      crestGlow.addColorStop(0, `rgba(255, 242, 185, ${0.52 * lamp})`);
      crestGlow.addColorStop(1, 'rgba(255, 242, 185, 0)');
      c.fillStyle = crestGlow;
      c.fillRect(52, -waveH * 1.3, 52, waveH * 1.4);
    }
    c.restore();

    // 4. Small near-side windrow spill overflowing past the bottom-left blade corner
    c.fillStyle = rgbCss(snowMid, 0.92);
    c.beginPath();
    c.moveTo(47, 0.4);
    c.quadraticCurveTo(51.5, -3.8 - 1.8 * load, 57, -1.5);
    c.quadraticCurveTo(54, 0.6, 47, 0.4);
    c.closePath();
    c.fill();
  }

  private drawPlowClods(c: CanvasRenderingContext2D) {
    if (this.plowClods.length === 0) return;
    const snowLit = multiplyRgb(C_SNOW, this.lightMul);
    const snowShade = multiplyRgb(lerpColor(C_SNOW, { r: 145, g: 180, b: 220 }, 0.45), this.lightMul);
    const lamp = 0.35 + 0.65 * this.nightF;
    const s = this.plowS();

    for (const clod of this.plowClods) {
      const k = 1 - clod.life / clod.maxLife;
      const alpha = Math.max(0, Math.min(1, k * 1.25));

      // Subtle warm tint if flying through the snowplow's front headlight zone at night
      let warmMix = 0;
      if (this.plowing && lamp > 0.1) {
        const dx = (clod.x - this.plowX) * this.plowDir;
        const dy = clod.y - this.plowY;
        if (dx > 40 * this.d * s && dx < 145 * this.d * s && dy > -35 * this.d * s && dy < 5 * this.d * s) {
          warmMix = 0.38 * lamp;
        }
      }

      if (clod.kind === 'spray') {
        const col = warmMix > 0 ? lerpColor(snowLit, { r: 255, g: 242, b: 192 }, warmMix) : snowLit;
        c.fillStyle = rgbCss(col, alpha * 0.88);
        c.beginPath();
        c.arc(clod.x, clod.y, clod.r * (0.75 + 0.35 * k), 0, Math.PI * 2);
        c.fill();
      } else {
        // Textured irregular 3-lobe tumbling snow clod with shaded bottom
        const topCol = warmMix > 0 ? lerpColor(snowLit, { r: 255, g: 240, b: 185 }, warmMix) : snowLit;
        c.save();
        c.translate(clod.x, clod.y);
        c.rotate(clod.rot);

        const r = clod.r * (0.65 + 0.35 * k);
        c.fillStyle = rgbCss(snowShade, alpha * 0.92);
        c.beginPath();
        c.ellipse(0.25 * r, 0.25 * r, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = rgbCss(topCol, alpha * 0.96);
        c.beginPath();
        c.arc(-0.22 * r, -0.18 * r, r * 0.72, 0, Math.PI * 2);
        c.arc(0.32 * r, -0.08 * r, r * 0.62, 0, Math.PI * 2);
        c.arc(0.05 * r, 0.2 * r, r * 0.56, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }
    }
  }

  private drawPlow(c: CanvasRenderingContext2D) {
    if (!this.plowing) return;
    const s = this.plowS();
    const lamp = 0.35 + 0.65 * this.nightF;
    const load = Math.max(0.08, this.plowSnowLoad);

    if (this.plowEdge === 0) {
      this.drawPlowSnowBank(c, s, load, lamp);

      // Snowman rubble riding at the front of the pushed snow bank
      if (this.rubbleOn) {
        const gy = this.h - 2 * this.d;
        const r = this.rubbleSize;
        const by = gy - this.moundH * 0.45;
        c.fillStyle = rgbCss(multiplyRgb(C_BALL, this.lightMul));
        c.beginPath();
        c.arc(this.rubbleX, by - 12 * this.d * r, 12 * this.d * r, 0, Math.PI * 2);
        c.arc(this.rubbleX - this.plowDir * 15 * this.d * r, by - 8 * this.d * r, 8 * this.d * r, 0, Math.PI * 2);
        c.arc(this.rubbleX + this.plowDir * 6 * this.d * r, by - 26 * this.d * r, 7 * this.d * r, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = rgbCss(multiplyRgb(C_HAT, this.lightMul));
        c.fillRect(this.rubbleX - 9 * this.d * r, by - 4 * this.d * r, 8 * this.d * r, 3 * this.d * r);
      }
    }

    const bounce = Math.abs(Math.sin(this.t * 24)) * this.plowBounceAmp;

    c.save();
    c.translate(this.plowX, this.plowY);
    c.rotate(this.plowAngle);
    c.translate(0, -bounce);
    c.scale(s * this.d * this.plowDir, s * this.d);

    // Headlight beam & glow pool aimed across the blade and snow wave
    const beamGrad = c.createLinearGradient(41, -24, 152, -4);
    beamGrad.addColorStop(0, `rgba(255, 241, 176, ${0.34 * lamp})`);
    beamGrad.addColorStop(0.55, `rgba(255, 238, 168, ${0.22 * lamp})`);
    beamGrad.addColorStop(1, 'rgba(255, 236, 160, 0)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(41, -30);
    c.lineTo(152, -16);
    c.lineTo(152, 4);
    c.lineTo(41, -20);
    c.closePath();
    c.fill();

    for (let k = 0; k <= 3; k++) {
      const rx = 56 - k * 10;
      const ry = 10 - k * 1.5;
      c.fillStyle = `rgba(255, 236, 170, ${((18 + 14 * k) * lamp) / 255})`;
      c.beginPath();
      c.ellipse(106, -3, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Ground shadow under treads
    c.fillStyle = 'rgba(0, 0, 0, 0.27)';
    c.beginPath();
    c.ellipse(8, 0.4, 46, 2.2, 0, 0, Math.PI * 2);
    c.fill();

    const photo = this.plowPhoto;
    if (photo) {
      c.drawImage(photo, -44, -60, 133, 60);
      const wheelX = [-28.5, -11, 7, 25];
      for (const wx of wheelX) {
        c.save();
        c.translate(wx, -9.5);
        c.rotate(this.plowMotion);
        c.fillStyle = 'rgba(88, 52, 33, 0.59)';
        c.beginPath();
        c.arc(0, 0, 4.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#D7A66D';
        c.beginPath();
        c.arc(0, 0, 3.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#523A2B';
        c.beginPath();
        c.arc(0, 0, 1.8, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#FFF0C8';
        c.lineWidth = 0.9;
        for (let spk = 0; spk < 4; spk++) {
          c.beginPath();
          c.moveTo(0, -1.5);
          c.lineTo(0, -3);
          c.stroke();
          c.rotate(Math.PI / 2);
        }
        c.restore();
      }
      const flash = Math.max(
        0,
        Math.min(1, 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.beaconPhase * 8)))
      );
      c.fillStyle = `rgba(255, 172, 20, ${(235 * flash) / 255})`;
      c.beginPath();
      c.arc(8, -54, 5.3, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgba(255, 218, 90, ${(100 * flash) / 255})`;
      c.beginPath();
      c.arc(8, -54, 8, 0, Math.PI * 2);
      c.fill();

      // Curling snow wave pressed right inside the concave shovel pocket
      if (this.plowEdge === 0) {
        this.drawPlowBladeCurl(c, load, lamp);
      }

      c.restore();
      return;
    }

    // Procedural fallback plow
    const cBody = PLOW_PALETTE[this.plowColorIdx];
    const cBodyDark = PLOW_PALETTE_DARK[this.plowColorIdx];
    const cBodyLight = PLOW_PALETTE_LIGHT[this.plowColorIdx];

    c.fillStyle = '#2A2F3A';
    c.beginPath();
    c.roundRect(-42, -19, 83, 19, 8.5);
    c.fill();

    c.fillStyle = cBodyDark;
    c.beginPath();
    c.roundRect(-38, -29, 80, 13, 3);
    c.fill();

    c.fillStyle = cBody;
    c.beginPath();
    c.roundRect(-38, -30, 80, 10, 3);
    c.fill();

    c.beginPath();
    c.moveTo(-36, -29);
    c.lineTo(-36, -50);
    c.lineTo(-8, -54);
    c.lineTo(7, -29);
    c.closePath();
    c.fill();

    c.fillStyle = cBodyLight;
    c.fillRect(5, -36, 26, 6);

    c.fillStyle = '#BFE3F5';
    c.beginPath();
    c.moveTo(-32, -50);
    c.lineTo(-10, -50);
    c.lineTo(-5, -32);
    c.lineTo(-32, -32);
    c.closePath();
    c.fill();

    // Hydraulic push arm connecting chassis to concave shovel
    c.strokeStyle = cBodyDark;
    c.lineWidth = 4.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(35, -10);
    c.lineTo(54, -4);
    c.moveTo(38, -19);
    c.lineTo(56, -15);
    c.stroke();

    // Concave curved steel snowplow shovel matching plow.png geometry (x = 52..86)
    const bladeGrad = c.createLinearGradient(50, -28, 84, -2);
    bladeGrad.addColorStop(0, '#6B7482');
    bladeGrad.addColorStop(0.5, '#BCC5D1');
    bladeGrad.addColorStop(1, '#8D97A6');
    c.fillStyle = bladeGrad;
    c.beginPath();
    c.moveTo(55, -27);
    c.lineTo(86, -27);
    c.quadraticCurveTo(75, -14, 83, -1.5);
    c.lineTo(52, -0.5);
    c.quadraticCurveTo(48, -14, 55, -27);
    c.closePath();
    c.fill();

    // Cutting edge bar with rivets
    c.fillStyle = '#9D7B5A';
    c.beginPath();
    c.moveTo(52, -0.5);
    c.lineTo(83, -1.5);
    c.lineTo(84, -4.5);
    c.lineTo(51.5, -3.5);
    c.closePath();
    c.fill();

    if (this.plowEdge === 0) {
      this.drawPlowBladeCurl(c, load, lamp);
    }

    const rotA = this.t * 5.5;
    const lit = Math.max(0, Math.cos(rotA));
    const li = lit * lit * lit;
    c.fillStyle = `rgb(${Math.round(105 + 150 * li)}, ${Math.round(64 + 126 * li)}, ${Math.round(14 + 40 * li)})`;
    c.beginPath();
    c.arc(-17, -50.6, 2.4, 0, Math.PI * 2);
    c.fill();

    c.restore();
  }


  private drawFunPopups(c: CanvasRenderingContext2D) {
    if (this.funPopups.length === 0) return;
    c.save();
    for (const fp of this.funPopups) {
      const u = Math.min(1, fp.life / fp.maxLife);
      const alpha = u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82;
      const scale = u < 0.22 ? 0.55 + (u / 0.22) * 0.65 : 1.2 - 0.35 * ((u - 0.22) / 0.78);
      const s = fp.size * scale;

      c.save();
      c.translate(fp.x, fp.y);
      c.rotate(fp.rot);
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.fillStyle = fp.color;

      if (fp.kind === 'heart') {
        c.beginPath();
        c.moveTo(0, s * 0.38);
        c.bezierCurveTo(-s * 1.1, -s * 0.25, -s * 0.55, -s * 1.1, 0, -s * 0.36);
        c.bezierCurveTo(s * 0.55, -s * 1.1, s * 1.1, -s * 0.25, 0, s * 0.38);
        c.closePath();
        c.fill();
      } else {
        c.beginPath();
        const spikes = 4;
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? s * 1.05 : s * 0.36;
          const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }

  private pickElfSnowmanStyle(): number {
    const candidates: number[] = [];
    for (let i = 0; i < 10; i++) {
      if (i !== this.snowmanStyle) candidates.push(i);
    }
    if (candidates.length === 0) return (this.snowmanStyle + 1) % 10;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private drawElves(c: CanvasRenderingContext2D) {
    if (this.snowmanOn && this.elfSnowmen.length > 0) {
      const savedX = this.snowmanX;
      const savedY = this.snowmanY;
      const savedJumpY = this.snowmanJumpY;
      const savedCollapseP = this.collapseP;
      const savedWobbleA = this.wobbleA;
      const savedRollAngle = this.rollAngle;
      const savedStandingUp = this.standingUp;
      const savedCollapsed = this.collapsed;
      const savedStyle = this.snowmanStyle;
      const savedScale = this.snowmanScale;
      const savedSize = this.snowmanSize;
      try {
        for (const m of this.elfSnowmen) {
          const gy = this.h - 4 * this.d - this.pileAt(m.x);
          this.snowmanX = m.x;
          this.snowmanY = gy;
          this.snowmanJumpY = 0;
          this.wobbleA = m.lean;
          this.rollAngle = 0;
          this.standingUp = false;
          this.snowmanStyle = m.style === savedStyle ? this.pickElfSnowmanStyle() : m.style;
          this.snowmanScale = 1;
          this.snowmanSize = savedSize;

          if (m.endMode === 1) {
            // Hyper-realistic sunny melt: organic wet puddle, concentric ripples, dripping drops, soft slumping body & floating slush
            const mp = m.endProg;
            const meltEase = mp * mp * (3 - 2 * mp);
            const sy = Math.max(0.06, 1 - Math.pow(mp, 0.88) * 0.94);
            const sxm = 1 + meltEase * 0.42;
            const bodyAlpha = mp > 0.62 ? Math.max(0, (1 - mp) / 0.38) : 1;
            const puddleGrow = Math.min(1, mp * 1.45);
            const puddleFade = mp > 0.78 ? Math.max(0, (1 - mp) / 0.22) : 1;
            const pW = (18 + puddleGrow * 34) * this.d * savedSize;
            const pH = (4.2 + puddleGrow * 4.5) * this.d * Math.max(0.85, savedSize * 0.95);
            const px = m.x;
            const py = gy + 2 * this.d;

            // 1. Dark damp snow absorption rim around the puddle
            c.save();
            c.globalAlpha *= puddleGrow * puddleFade;
            const rimGrad = c.createRadialGradient(px, py, pW * 0.25, px, py, pW * 1.18);
            rimGrad.addColorStop(0, 'rgba(120, 165, 200, 0.45)');
            rimGrad.addColorStop(0.68, 'rgba(148, 184, 214, 0.32)');
            rimGrad.addColorStop(1, 'rgba(148, 184, 214, 0)');
            c.fillStyle = rimGrad;
            c.beginPath();
            c.ellipse(px, py, pW * 1.18, pH * 1.45, 0, 0, Math.PI * 2);
            c.fill();

            // 2. Organic multi-lobed glossy water puddle with sky reflection gradient
            const wGrad = c.createLinearGradient(px, py - pH, px, py + pH);
            wGrad.addColorStop(0, 'rgba(165, 224, 255, 0.80)');
            wGrad.addColorStop(0.45, 'rgba(108, 186, 232, 0.74)');
            wGrad.addColorStop(1, 'rgba(72, 148, 202, 0.68)');
            c.fillStyle = wGrad;
            c.beginPath();
            c.ellipse(px, py, pW, pH, 0, 0, Math.PI * 2);
            c.ellipse(px - pW * 0.48, py + pH * 0.16, pW * 0.56, pH * 0.78, -0.06, 0, Math.PI * 2);
            c.ellipse(px + pW * 0.52, py - pH * 0.12, pW * 0.50, pH * 0.72, 0.05, 0, Math.PI * 2);
            c.fill();

            // Specular glistening sun/sky reflection streaks on the water
            c.fillStyle = 'rgba(255, 255, 255, 0.52)';
            c.beginPath();
            c.ellipse(px - pW * 0.22, py - pH * 0.32, pW * 0.34, Math.max(0.8, pH * 0.24), -0.04, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = 'rgba(255, 255, 255, 0.36)';
            c.beginPath();
            c.ellipse(px + pW * 0.28, py + pH * 0.26, pW * 0.20, Math.max(0.6, pH * 0.16), 0.03, 0, Math.PI * 2);
            c.fill();

            // Concentric expanding ripples from melting drips
            c.strokeStyle = 'rgba(235, 249, 255, 0.62)';
            c.lineWidth = Math.max(0.7, 1.0 * this.d);
            for (let ri = 0; ri < 3; ri++) {
              const rPhase = (this.t * 1.15 + ri * 0.33 + m.x * 0.01) % 1;
              const rx = px + (ri - 1) * pW * 0.38;
              const ry = py + (ri === 1 ? -pH * 0.15 : pH * 0.12);
              c.save();
              c.globalAlpha *= (1 - rPhase) * 0.75 * (1 - mp * 0.4);
              c.beginPath();
              c.ellipse(rx, ry, (3 + rPhase * pW * 0.34), (0.8 + rPhase * pH * 0.52), 0, 0, Math.PI * 2);
              c.stroke();
              c.restore();
            }
            c.restore();

            // 3. Softly slumping/unevenly leaning melting snowman body
            if (bodyAlpha > 0.02) {
              const slumpTilt = (Math.sin(m.x * 0.07) >= 0 ? 1 : -1) * meltEase * 0.16;
              c.save();
              c.globalAlpha *= bodyAlpha;
              c.translate(px, gy + 1.5 * this.d);
              c.transform(sxm, 0, slumpTilt, sy, 0, 0);
              c.translate(-px, -gy);
              this.collapseP = 0;
              this.collapsed = false;
              this.drawSnowman(c);
              c.restore();

              // 4. Shiny melting water drops streaming down the sides into the puddle
              if (mp < 0.76) {
                const topH = Math.max(10, 68 * this.d * savedSize * sy);
                c.save();
                c.globalAlpha *= Math.min(1, mp * 3) * (1 - mp / 0.85);
                for (let di = 0; di < 5; di++) {
                  const sideSgn = di % 2 === 0 ? -1 : 1;
                  const dropPhase = (this.t * (1.75 + (di % 3) * 0.38) + di * 0.27) % 1;
                  const dx = px + sideSgn * (11 + (di * 4.5) % 14) * this.d * savedSize * (1 + meltEase * 0.18);
                  const dy = gy - topH * (0.68 - dropPhase * 0.68);
                  const dr = (1.3 + (di % 2) * 0.55) * this.d;
                  c.fillStyle = 'rgba(202, 238, 255, 0.86)';
                  c.beginPath();
                  c.ellipse(dx, dy, dr * 0.78, dr * 1.45, 0, 0, Math.PI * 2);
                  c.fill();
                  c.fillStyle = 'rgba(255, 255, 255, 0.9)';
                  c.beginPath();
                  c.arc(dx - dr * 0.22, dy - dr * 0.35, dr * 0.32, 0, Math.PI * 2);
                  c.fill();
                }
                c.restore();
              }
            }

            // 5. Floating slushy white snow remnants melting inside the puddle
            if (mp > 0.22) {
              const slushLife = mp > 0.72 ? Math.max(0, (1 - mp) / 0.28) : 1;
              const slushShrink = Math.max(0.25, 1 - Math.max(0, mp - 0.38) * 1.15);
              c.save();
              c.globalAlpha *= Math.min(1, (mp - 0.22) * 3.0) * slushLife;
              c.fillStyle = 'rgba(241, 248, 255, 0.84)';
              c.beginPath();
              c.ellipse(px - pW * 0.18, py - pH * 0.08, 10 * this.d * savedSize * slushShrink, 3.6 * this.d * slushShrink, -0.05, 0, Math.PI * 2);
              c.ellipse(px + pW * 0.24, py + pH * 0.06, 8 * this.d * savedSize * slushShrink, 3.0 * this.d * slushShrink, 0.06, 0, Math.PI * 2);
              c.ellipse(px + pW * 0.04, py - pH * 0.22, 6.5 * this.d * savedSize * slushShrink, 2.5 * this.d * slushShrink, 0, 0, Math.PI * 2);
              c.fill();
              c.restore();
            }
          } else if (m.endMode === 2) {
            // Breaking apart gradually at night then fading into snow
            const bp = m.endProg;
            const alpha = bp > 0.68 ? Math.max(0, (1 - bp) / 0.32) : 1;
            c.save();
            c.globalAlpha *= alpha;
            this.collapseP = Math.min(1, bp * 1.25);
            this.collapsed = bp > 0;
            this.drawSnowman(c);
            c.restore();
          } else {
            this.collapseP = 0;
            this.collapsed = false;
            this.drawSnowman(c);
          }
        }
      } finally {
        this.snowmanX = savedX;
        this.snowmanY = savedY;
        this.snowmanJumpY = savedJumpY;
        this.collapseP = savedCollapseP;
        this.wobbleA = savedWobbleA;
        this.rollAngle = savedRollAngle;
        this.standingUp = savedStandingUp;
        this.collapsed = savedCollapsed;
        this.snowmanStyle = savedStyle;
        this.snowmanScale = savedScale;
        this.snowmanSize = savedSize;
      }
    }

    for (const e of this.elves) {
      const groundY = this.h - 4 * this.d - this.pileAt(e.x);
      const liftY = e.jumpY ?? 0;
      const gy = groundY - liftY;
      const isRunning =
        Boolean(e.dragging) ||
        e.phase === 0 ||
        e.phase === 2 ||
        (e.phase === 1 && e.mode === 2 && e.pushSubPhase === 'approach');
      const isThrowing = !e.dragging && e.phase === 1 && e.mode === 0;
      const isRolling = !e.dragging && e.phase === 1 && e.mode === 1;
      const isPushing = !e.dragging && e.phase === 1 && e.mode === 2 && e.pushSubPhase === 'push';
      const blink = e.blinkTimer < 0.14 ? 1 : 0;
      const breathAlpha =
        e.breathTimer < 0.85 ? Math.sin((e.breathTimer / 0.85) * Math.PI) : 0;

      // Ground shadow shrinks softly as the elf hops or is lifted into the air
      const shadowScale = Math.max(0.35, 1 - liftY / (140 * this.d));
      c.save();
      c.translate(e.x, groundY);
      c.scale(e.size * this.d, e.size * this.d);
      c.fillStyle = `rgba(0, 0, 0, ${0.22 * shadowScale})`;
      c.beginPath();
      c.ellipse(0, 1, 13 * shadowScale, 2 * shadowScale, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();

      c.save();
      c.translate(e.x, gy);
      c.scale(e.size * this.d * e.dir, e.size * this.d);
      if (e.dragging) {
        c.translate(0, -32);
        c.rotate(Math.sin(this.t * 14) * 0.14);
        c.translate(0, 32);
      } else if ((e.flipTimer ?? 0) > 0) {
        const fp = 1 - (e.flipTimer ?? 0) / 0.52;
        c.translate(0, -24);
        c.rotate(fp * Math.PI * 2);
        c.translate(0, 24);
      }

      let crouch = 0;
      let lean = 0;
      let lookY = 0;
      let holdBall = 0;
      let snowHands = 0;
      const throwProg = Math.max(0, Math.min(1, e.actionCycle));

      if (isThrowing && e.throwCount < 4) {
        const p = throwProg;
        if (p < 0.36) {
          // Crouch down low to scoop snow from the ground
          const s = Math.sin((p / 0.36) * Math.PI);
          crouch = 0.9 * s + 0.35 * (p / 0.36);
          lean = 0.92 * s + 0.25 * (p / 0.36);
          lookY = 0.92;
          holdBall = p > 0.24 ? ((p - 0.24) / 0.12) * 0.45 : 0;
          snowHands = p > 0.12 ? 0.95 : 0;
        } else if (p < 0.68) {
          // Stand halfway up while packing the snowball between both hands
          const u = (p - 0.36) / 0.32;
          crouch = 0.52 * (1 - u * 0.72);
          lean = 0.48 * (1 - u * 0.65);
          lookY = 0.68 * (1 - u * 0.55);
          holdBall = 0.45 + 0.55 * u;
          snowHands = 0.9 - 0.25 * u;
        } else if (p < 0.85) {
          // Wind up overhead with finished snowball
          const u = (p - 0.68) / 0.17;
          crouch = 0.14 * (1 - u * 0.5);
          lean = 0.15 - 0.28 * u;
          lookY = 0.1;
          holdBall = 1;
          snowHands = 0.55;
        } else {
          // Release follow-through
          const u = (p - 0.85) / 0.15;
          crouch = 0.08;
          lean = -0.13 + 0.3 * u;
          lookY = 0;
          holdBall = 0;
          snowHands = 0.4 * (1 - u);
        }
      } else if (isRolling) {
        const bp = e.buildProgress;
        if (bp < 0.42) {
          // Deep crouch & forward lean rolling the large base snowball
          crouch = 0.9 + Math.sin(this.t * 8.5) * 0.05;
          lean = 0.92;
          lookY = 0.9;
          snowHands = 0.95;
        } else if (bp < 0.76) {
          // Half-crouch lifting and sculpting the middle ball
          const u = (bp - 0.42) / 0.34;
          crouch = 0.78 - 0.45 * u;
          lean = 0.78 - 0.44 * u;
          lookY = 0.65 - 0.45 * u;
          snowHands = 0.85;
        } else {
          // Straightening up & reaching high to place the head, carrot & eyes
          const u = (bp - 0.76) / 0.24;
          crouch = Math.max(0, 0.33 * (1 - u * 1.4));
          lean = Math.max(0.08, 0.34 * (1 - u));
          lookY = 0.15 * (1 - u);
          snowHands = 0.5 * (1 - u);
        }
      }

      drawStyledElfVector(c, e.style, {
        running: isRunning,
        stridePhase: e.stridePhase,
        throwing: isThrowing && e.throwCount < 4,
        throwProg,
        rolling: isRolling,
        rollPhase: this.t * 8.5,
        buildStage: e.buildProgress,
        pushing: isPushing,
        pushPhase: e.timer * 8.0,
        crouch,
        lean,
        lookY,
        holdBall,
        snowHands,
        blink,
        breathAlpha,
        nightF: this.nightF,
        t: this.t,
      });

      if (isRolling && (e.sharedSnowman || !this.elves.some((o) => o !== e && o.sharedSnowman))) {
        const spotLocalX = e.snowmanSpotX !== undefined ? ((e.snowmanSpotX - e.x) / (e.size * this.d * e.dir)) : 24;
        const bx = spotLocalX;
        const by = -2;
        c.fillStyle = 'rgb(235, 243, 252)';
        if (e.buildProgress > 0.12) {
          c.beginPath();
          c.arc(bx, by - 7, 9 * Math.min(1, e.buildProgress * 2), 0, Math.PI * 2);
          c.fill();
        }
        if (e.buildProgress > 0.45) {
          c.beginPath();
          c.arc(bx, by - 20, 6.5 * Math.min(1, (e.buildProgress - 0.35) * 3), 0, Math.PI * 2);
          c.fill();
        }
        if (e.buildProgress > 0.78) {
          c.beginPath();
          c.arc(bx, by - 30, 4.8 * Math.min(1, (e.buildProgress - 0.65) * 3), 0, Math.PI * 2);
          c.fill();
        }
        if (e.buildProgress > 0.9) {
          c.fillStyle = 'rgb(30, 30, 40)';
          c.beginPath();
          c.arc(bx - 1.5, by - 31, 0.7, 0, Math.PI * 2);
          c.arc(bx + 1.5, by - 31, 0.7, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = 'rgb(242, 125, 35)';
          c.beginPath();
          c.moveTo(bx, by - 30);
          c.lineTo(bx + 5, by - 29);
          c.lineTo(bx, by - 28);
          c.closePath();
          c.fill();
        }
      }

      c.restore();
    }

    const brightSnow = multiplyRgb(C_BALL, this.lightMul);
    const midSnow = multiplyRgb(C_SNOW, this.lightMul);
    const shadeSnow = multiplyRgb(C_OUTLINE, this.lightMul);

    for (const b of this.elfBalls) {
      const prog = Math.max(0, Math.min(1, b.life / Math.max(0.01, b.impactTime)));
      const perspScale = 0.68 + 2.25 * Math.pow(prog, 1.35);
      const curR = b.r * perspScale * Math.max(0.75, this.snowSplatSize * 0.85);

      // Soft aerodynamic air halo around fast approaching snowball
      const airGrad = c.createRadialGradient(b.x, b.y, curR * 0.35, b.x, b.y, curR * 1.65);
      airGrad.addColorStop(0, rgbCss(brightSnow, 0.34));
      airGrad.addColorStop(1, rgbCss(brightSnow, 0));
      c.fillStyle = airGrad;
      c.beginPath();
      c.arc(b.x, b.y, curR * 1.65, 0, Math.PI * 2);
      c.fill();

      // Textured irregular 3D-lit snowball rotating in flight
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.rot);

      c.beginPath();
      const pts = 12;
      for (let k = 0; k < pts; k++) {
        const ang = (k / pts) * Math.PI * 2;
        const bump = 1 + 0.085 * Math.sin(k * 2.7 + b.seed) + 0.05 * Math.cos(k * 4.1 - b.seed);
        const px = Math.cos(ang) * curR * bump;
        const py = Math.sin(ang) * curR * bump;
        if (k === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();

      // Rotate light direction back to world top-left so shadow stays below while ball spins
      c.rotate(-b.rot);
      const ballGrad = c.createRadialGradient(
        -curR * 0.32,
        -curR * 0.34,
        curR * 0.12,
        0,
        0,
        curR * 1.08
      );
      ballGrad.addColorStop(0, rgbCss(brightSnow));
      ballGrad.addColorStop(0.55, rgbCss(midSnow));
      ballGrad.addColorStop(1, rgbCss(shadeSnow));
      c.fillStyle = ballGrad;
      c.fill();
      c.strokeStyle = rgbCss(shadeSnow, 0.55);
      c.lineWidth = 0.8 * this.d;
      c.stroke();

      // Subtle crisp snow grain highlights on upper face
      c.rotate(b.rot);
      c.fillStyle = rgbCss(brightSnow, 0.72);
      for (let g = 0; g < 3; g++) {
        const ga = b.seed + g * 2.1;
        c.beginPath();
        c.arc(Math.cos(ga) * curR * 0.36, Math.sin(ga) * curR * 0.36, curR * 0.14, 0, Math.PI * 2);
        c.fill();
      }

      c.restore();
    }
  }

  private drawSnowSplats(c: CanvasRenderingContext2D) {
    const brightSnow = multiplyRgb(C_BALL, this.lightMul);
    const midSnow = multiplyRgb(C_SNOW, this.lightMul);
    const shadeSnow = multiplyRgb(C_OUTLINE, this.lightMul);

    // Draw flying powder trails + radial impact spray + falling snow crumbs
    for (const sp of this.splatParticles) {
      const t = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      if (sp.kind === 'spray' || sp.kind === 'trail') {
        const fade = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.88);
        const a = sp.alpha * fade;
        if (a <= 0.01) continue;
        c.fillStyle = rgbCss(brightSnow, a * 0.32);
        c.beginPath();
        c.arc(sp.x, sp.y, sp.r * 1.85, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = rgbCss(brightSnow, a);
        c.beginPath();
        c.arc(sp.x, sp.y, sp.r * 0.9, 0, Math.PI * 2);
        c.fill();
      } else {
        const fade = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
        const a = sp.alpha * fade;
        if (a <= 0.01) continue;
        c.save();
        c.translate(sp.x, sp.y);
        c.rotate(sp.rot);
        c.fillStyle = rgbCss(brightSnow, a);
        c.strokeStyle = rgbCss(shadeSnow, a * 0.65);
        c.lineWidth = 0.65 * this.d;
        c.beginPath();
        c.moveTo(-sp.r, 0);
        c.lineTo(-sp.r * 0.35, -sp.r * 0.82);
        c.lineTo(sp.r * 0.72, -sp.r * 0.52);
        c.lineTo(sp.r * 0.88, sp.r * 0.42);
        c.lineTo(-sp.r * 0.3, sp.r * 0.8);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    }

    if (this.snowSplats.length === 0) return;
    const sprite = this.splatPhoto;

    for (const splat of this.snowSplats) {
      const baseR = 26 * this.d * splat.size;
      const impactPop = Math.min(1, splat.life / 0.075);
      const popScale = 0.55 + 0.45 * (1 - Math.pow(1 - impactPop, 2));

      // Outer frosted rim fades sooner while thick core stays longer before melting
      const rimFadeOut =
        splat.life > 1.15
          ? Math.max(0, Math.min(1, (splat.maxLife - 0.25 - splat.life) / 0.95))
          : 1;
      const coreFadeOut =
        splat.life > 1.45
          ? Math.max(0, Math.min(1, (splat.maxLife - splat.life) / 0.9))
          : 1;
      const rimAlpha = impactPop * rimFadeOut;
      const coreAlpha = impactPop * coreFadeOut;

      if (coreAlpha > 0.01) {
        c.save();
        c.translate(splat.x, splat.y);
        c.scale(popScale, popScale);

        // 1. Soft misty frost halo where powder impacted the glass
        if (rimAlpha > 0.01) {
          const halo = c.createRadialGradient(0, 0, baseR * 0.2, 0, 0, baseR * 1.45);
          halo.addColorStop(0, rgbCss(midSnow, 0.32 * rimAlpha));
          halo.addColorStop(0.65, rgbCss(midSnow, 0.14 * rimAlpha));
          halo.addColorStop(1, rgbCss(midSnow, 0));
          c.fillStyle = halo;
          c.beginPath();
          c.arc(0, 0, baseR * 1.45, 0, Math.PI * 2);
          c.fill();
        }

        // 2. Rotated irregular multi-lobed crushed snow plaque
        c.save();
        c.rotate(splat.rot);
        if (rimAlpha > 0.01) {
          for (const lb of splat.lobes) {
            const lx = Math.cos(lb.ang) * baseR * lb.dist;
            const ly = Math.sin(lb.ang) * baseR * lb.dist;
            c.fillStyle = rgbCss(midSnow, 0.78 * rimAlpha);
            c.beginPath();
            c.ellipse(lx, ly, baseR * lb.rx, baseR * lb.ry, lb.rot, 0, Math.PI * 2);
            c.fill();
          }
          // Scattered outer snow spatter droplets
          c.fillStyle = rgbCss(brightSnow, 0.85 * rimAlpha);
          for (const gr of splat.granules) {
            c.beginPath();
            c.arc(gr.ox * baseR, gr.oy * baseR, gr.r * baseR, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.restore();

        // 3. Optional subtle rotated photo grain blended into the plaque
        if (sprite && rimAlpha > 0.01) {
          const targetH = 56 * this.d * splat.size;
          const targetW = (targetH * sprite.width) / sprite.height;
          c.save();
          c.rotate(splat.rot);
          c.globalAlpha = 0.24 * rimAlpha;
          c.drawImage(sprite, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
          c.restore();
        }

        // 4. Thick compacted snow core with realistic 3D shadow undercut (world top-left light)
        const coreGrad = c.createRadialGradient(-baseR * 0.16, -baseR * 0.18, baseR * 0.08, 0, 0, baseR * 0.62);
        coreGrad.addColorStop(0, rgbCss(brightSnow, 0.96 * coreAlpha));
        coreGrad.addColorStop(0.65, rgbCss(midSnow, 0.9 * coreAlpha));
        coreGrad.addColorStop(1, rgbCss(shadeSnow, 0.65 * coreAlpha));
        c.fillStyle = coreGrad;
        c.beginPath();
        c.ellipse(0, 0, baseR * 0.54, baseR * 0.46, splat.rot * 0.3, 0, Math.PI * 2);
        c.fill();

        c.restore();
      }

      // 5. Realistic irregular snow clumps sliding & sticking down the glass
      for (const sl of splat.slides) {
        const age = splat.life - sl.delay;
        if (age <= 0 || sl.yOff >= sl.maxSlide) continue;
        const lifeFrac = Math.max(0, Math.min(1, 1 - sl.yOff / sl.maxSlide));
        const alpha = Math.min(1, age / 0.1) * lifeFrac * coreFadeOut;
        if (alpha <= 0.01) continue;

        const sx = splat.x + sl.ox * baseR + sl.xOff;
        const sy = splat.y + sl.oy * baseR + sl.yOff;

        // Faint wet-snow smear trail behind the sliding clump
        const trailLen = Math.min(sl.yOff, 16 * this.d * splat.size);
        if (trailLen > 2 * this.d) {
          const tGrad = c.createLinearGradient(sx, sy - trailLen, sx, sy);
          tGrad.addColorStop(0, rgbCss(midSnow, 0));
          tGrad.addColorStop(1, rgbCss(midSnow, 0.35 * alpha));
          c.strokeStyle = tGrad;
          c.lineWidth = sl.r * 0.95;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(sx - sl.xOff * 0.3, sy - trailLen);
          c.lineTo(sx, sy);
          c.stroke();
        }

        // Irregular sliding snow clump
        c.save();
        c.translate(sx, sy);
        c.rotate(sl.rot);
        c.scale(1, sl.stretch);
        c.fillStyle = rgbCss(brightSnow, 0.92 * alpha);
        c.strokeStyle = rgbCss(shadeSnow, 0.65 * alpha);
        c.lineWidth = 0.7 * this.d;
        c.beginPath();
        c.moveTo(-sl.r, 0.1 * sl.r);
        c.quadraticCurveTo(-sl.r * 0.55, -sl.r * 0.9, 0.15 * sl.r, -sl.r * 0.8);
        c.quadraticCurveTo(sl.r * 0.95, -sl.r * 0.6, sl.r * 0.88, 0.2 * sl.r);
        c.quadraticCurveTo(sl.r * 0.35, sl.r * 0.92, -sl.r * 0.3, sl.r * 0.78);
        c.quadraticCurveTo(-sl.r * 0.92, sl.r * 0.55, -sl.r, 0.1 * sl.r);
        c.closePath();
        c.fill();
        c.stroke();
        c.restore();
      }
    }
    c.lineCap = 'butt';
  }

  private drawBell(c: CanvasRenderingContext2D) {
    if (!this.bellOn) return;
    const { ax, ay, cordLen } = this.bellAnchor();
    const s = 1.05 * this.d;
    const st = this.bellStyle;
    const topY = ay <= 1 * this.d ? -2 : ay;
    const pivotY = ay + cordLen - (1 - Math.cos(this.bellAngle)) * 2.2 * this.d;
    const tipX = ax - Math.sin(this.bellAngle * 0.35) * Math.min(14 * this.d, cordLen * 0.14);

    c.save();

    // Gentle acoustic chime glow & arcs when rung
    if (this.bellRingTimer > 0) {
      const k = Math.min(1, this.bellRingTimer / 1.65);
      const bx = tipX - Math.sin(this.bellAngle) * 18 * s;
      const by = pivotY + Math.cos(this.bellAngle) * 18 * s;
      const auraCol = st === 10 || st === 5 || st === 2 || st === 12 || st === 13 ? '160, 225, 255' : '255, 224, 110';
      const aura = c.createRadialGradient(bx, by, 2 * s, bx, by, 38 * s);
      aura.addColorStop(0, `rgba(${auraCol}, ${(0.34 * k).toFixed(3)})`);
      aura.addColorStop(1, `rgba(${auraCol}, 0)`);
      c.fillStyle = aura;
      c.beginPath();
      c.arc(bx, by, 38 * s, 0, Math.PI * 2);
      c.fill();

      c.lineCap = 'round';
      for (let wave = 0; wave < 2; wave++) {
        const prog = ((1.65 - this.bellRingTimer) * 1.4 + wave * 0.45) % 1;
        const rad = (18 + prog * 18) * s;
        const a = Math.max(0, (1 - prog) * k * 0.8);
        c.strokeStyle = `rgba(${auraCol}, ${a.toFixed(3)})`;
        c.lineWidth = (2.1 - prog * 0.9) * this.d;
        c.beginPath();
        c.arc(bx, by, rad, -0.45, 0.45);
        c.stroke();
        c.beginPath();
        c.arc(bx, by, rad, Math.PI - 0.45, Math.PI + 0.45);
        c.stroke();
      }
    }

    // Realistic braided flexing cord with catenary lag
    const isCoolMetal = st === 2 || st === 5 || st === 10 || st === 12 || st === 13;
    const whipLag = Math.max(-8 * this.d, Math.min(8 * this.d, this.bellAngVel * 0.42 * this.d));
    const ctrl1X = ax + Math.sin(this.bellAngle) * cordLen * 0.05 + whipLag * 0.6;
    const ctrl1Y = ay + cordLen * 0.35;
    const ctrl2X = tipX - Math.sin(this.bellAngle) * (2.5 * this.d + cordLen * 0.08) - whipLag * 0.35;
    const ctrl2Y = ay + cordLen * 0.72;

    c.strokeStyle = isCoolMetal ? '#4A6278' : st === 6 ? '#5D3A1A' : '#7C5318';
    c.lineWidth = 3.2 * this.d;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ax, topY);
    c.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, pivotY);
    c.stroke();

    c.strokeStyle = isCoolMetal ? '#D5E9FA' : st === 1 || st === 3 || st === 7 || st === 11 || st === 14 ? '#E63946' : '#F7CA5E';
    c.lineWidth = 1.6 * this.d;
    c.beginPath();
    c.moveTo(ax, topY);
    c.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, tipX, pivotY);
    c.stroke();

    c.fillStyle = isCoolMetal ? '#E4F1FD' : '#FFD978';
    c.beginPath();
    c.arc(ax, ay <= 1 * this.d ? 2.2 * this.d : ay, 2.8 * this.d, 0, Math.PI * 2);
    c.fill();

    // Ornament body rotating naturally around attachment eyelet
    c.translate(tipX, pivotY);
    c.rotate(this.bellAngle);
    c.scale(s, s);
    drawBellOrBaubleBody(c, st, this.bellAngle, this.bellClapperAngle, this.bellSnow);

    c.restore();
    c.lineCap = 'butt';
  }

  private drawFlakes(c: CanvasRenderingContext2D) {
    const tiltDrift = this.tiltSnowOn ? this.tilt : 0;

    if (!this.snowRealistic) {
      for (const f of this.flakes) {
        if (f.kind === 0) {
          c.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(3)})`;
          c.beginPath();
          c.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          c.fill();
        } else if (f.kind === 1) {
          const flutterWave = Math.sin(f.ph + this.t * 1.45 * f.flutter);
          const tiltScale = Math.max(
            0.38,
            f.flat * (0.68 + 0.32 * Math.cos(this.t * 1.55 * f.flutter + f.ph))
          );
          const bank =
            Math.sin(this.t * 1.75 * f.flutter + f.ph) * 0.38 +
            flutterWave * 0.24 +
            tiltDrift * 0.32 +
            Math.max(-0.45, Math.min(0.45, f.pvx / (240 * this.d)));
          const rx = f.r * 1.42;
          const ry = Math.max(0.75 * this.d, f.r * tiltScale);

          c.save();
          c.translate(f.x, f.y);
          c.rotate(bank);
          c.fillStyle = `rgba(244, 250, 255, ${(f.alpha * 0.22).toFixed(3)})`;
          c.beginPath();
          c.ellipse(0, 0, rx * 1.2, ry * 1.4, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = `rgba(250, 253, 255, ${f.alpha.toFixed(3)})`;
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        } else {
          const arm = f.r * 1.38;
          c.save();
          c.translate(f.x, f.y);
          c.rotate(f.rot);
          c.fillStyle = `rgba(225, 244, 255, ${(f.alpha * 0.2).toFixed(3)})`;
          c.beginPath();
          c.arc(0, 0, arm * 0.92, 0, Math.PI * 2);
          c.fill();

          c.strokeStyle = `rgba(248, 252, 255, ${f.alpha.toFixed(3)})`;
          c.lineCap = 'round';
          c.lineWidth = Math.max(0.75 * this.d, f.r * 0.3);
          const detailed = f.r >= 2.0 * this.d;
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI) / 3;
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            c.beginPath();
            c.moveTo(-ca * arm, -sa * arm);
            c.lineTo(ca * arm, sa * arm);
            c.stroke();
            if (detailed) {
              const bLen = arm * 0.34;
              for (const dir of [-1, 1]) {
                const bx = dir * ca * arm * 0.58;
                const by = dir * sa * arm * 0.58;
                const a1 = ang + 0.58;
                const a2 = ang - 0.58;
                c.beginPath();
                c.moveTo(bx, by);
                c.lineTo(bx + dir * Math.cos(a1) * bLen, by + dir * Math.sin(a1) * bLen);
                c.moveTo(bx, by);
                c.lineTo(bx + dir * Math.cos(a2) * bLen, by + dir * Math.sin(a2) * bLen);
                c.stroke();
              }
            }
          }
          c.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(3)})`;
          c.beginPath();
          c.arc(0, 0, Math.max(0.6 * this.d, f.r * 0.32), 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
      return;
    }

    // Ultra-realistic snowfall: 3 depth bands, soft foreground bokeh, organic snow tufts,
    // 3D tumbling crystal facets, scene/lantern lighting, and smooth snowdrift landing fade
    const baseSnow = lerpColor({ r: 255, g: 255, b: 255 }, this.lightMul, 0.36);
    const coolMist = lerpColor({ r: 215, g: 232, b: 252 }, this.lightMul, 0.42);
    const warmLantern: RGB = { r: 255, g: 222, b: 148 };
    const hasLanternGlow = this.snowmanOn && !this.collapsed && this.nightF > 0.35 && this.snowmanScale >= 0.85;
    const lanX = this.snowmanX + 24 * this.d * this.snowmanSize;
    const lanY = this.snowmanY - this.snowmanJumpY - 38 * this.d * this.snowmanSize;
    const lanR = 95 * this.d;
    const lanR2 = lanR * lanR;
    const landDist = 10 * this.d;

    const layers: Flake[][] = [[], [], []];
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      layers[f.depth < 0.34 ? 0 : f.depth < 0.78 ? 1 : 2].push(f);
    }

    for (let layer = 0; layer < 3; layer++) {
      const bucket = layers[layer];
      for (let i = 0; i < bucket.length; i++) {
        const f = bucket[i];

        const pileY = this.h - 4 * this.d - this.pileAt(f.x);
        const distSnow = Math.max(0, pileY - f.y);
        const landFade = distSnow < landDist ? distSnow / landDist : 1;
        if (landFade <= 0.02) continue;

        const depthAlpha =
          layer === 0
            ? f.alpha * (0.42 + 0.35 * (f.depth / 0.34))
            : layer === 1
            ? f.alpha * 0.92
            : f.alpha * (0.58 - (f.depth - 0.78) * 1.15);
        const alpha = Math.max(0.06, Math.min(0.95, depthAlpha * landFade));

        let col = layer === 0 ? coolMist : baseSnow;
        if (hasLanternGlow) {
          const dx = f.x - lanX;
          const dy = f.y - lanY;
          const d2 = dx * dx + dy * dy;
          if (d2 < lanR2) {
            const prox = 1 - Math.sqrt(d2) / (95 * this.d);
            col = lerpColor(col, warmLantern, prox * 0.56 * this.nightF);
          }
        }

        const sizeScale =
          layer === 0
            ? 0.5 + f.depth * 0.55
            : layer === 1
            ? 0.78 + f.depth * 0.48
            : 1.25 + (f.depth - 0.78) * 2.15;
        const r = f.r * sizeScale;

        // Close foreground camera bokeh flakes (velvety out-of-focus soft circles)
        if (layer === 2) {
          c.fillStyle = rgbCss(col, alpha * 0.18);
          c.beginPath();
          c.arc(f.x, f.y, r * 1.85, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = rgbCss(col, alpha * 0.42);
          c.beginPath();
          c.arc(f.x, f.y, r * 1.22, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = rgbCss(col, alpha * 0.72);
          c.beginPath();
          c.arc(f.x, f.y, r * 0.62, 0, Math.PI * 2);
          c.fill();
          continue;
        }

        if (f.kind === 0) {
          // Organic fluffy multi-lobe snow tuft with soft powdery halo
          c.save();
          c.translate(f.x, f.y);
          c.rotate(f.rot);

          c.fillStyle = rgbCss(col, alpha * 0.24);
          c.beginPath();
          c.arc(0, 0, r * 1.48, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = rgbCss(col, alpha * 0.68);
          c.beginPath();
          for (let l = 0; l < 4; l++) {
            const ang = (l * Math.PI) * 0.5 + Math.sin(f.seed + l * 2.1) * 0.4;
            const ox = Math.cos(ang) * r * (0.28 + 0.14 * Math.cos(f.seed * 1.7 + l));
            const oy = Math.sin(ang) * r * (0.28 + 0.14 * Math.sin(f.seed * 2.3 + l));
            const lr = r * (0.58 + 0.18 * Math.sin(f.seed + l * 3.1));
            c.moveTo(ox + lr, oy);
            c.arc(ox, oy, lr, 0, Math.PI * 2);
          }
          c.fill();

          c.fillStyle = rgbCss({ r: 255, g: 255, b: 255 }, alpha * 0.85);
          c.beginPath();
          c.arc(0, 0, r * 0.48, 0, Math.PI * 2);
          c.fill();
          c.restore();
        } else if (f.kind === 1) {
          // 3D tumbling frosted ice wafer / plate with facet glint
          const tumbleCos = Math.cos(f.tumble);
          const tiltScale = Math.max(0.28, f.flat * (0.52 + 0.48 * Math.abs(tumbleCos)));
          const glint = Math.pow(Math.max(0, tumbleCos), 4);
          const bank =
            Math.sin(this.t * 1.55 * f.flutter + f.ph) * 0.42 +
            tiltDrift * 0.35 +
            Math.max(-0.45, Math.min(0.45, (f.pvx + this.snowGust) / (210 * this.d)));
          const rx = r * 1.48;
          const ry = Math.max(0.65 * this.d, r * tiltScale);

          c.save();
          c.translate(f.x, f.y);
          c.rotate(bank);
          c.fillStyle = rgbCss(col, alpha * 0.2);
          c.beginPath();
          c.ellipse(0, 0, rx * 1.32, ry * 1.48, 0, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = rgbCss(col, alpha * (0.76 + 0.22 * glint));
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          c.fill();

          if (glint > 0.35) {
            c.fillStyle = `rgba(255, 255, 255, ${(alpha * glint * 0.65).toFixed(3)})`;
            c.beginPath();
            c.ellipse(-rx * 0.16, 0, rx * 0.42, ry * 0.55, 0, 0, Math.PI * 2);
            c.fill();
          }
          c.restore();
        } else {
          // 3D tumbling dendritic ice crystal with feathery sub-branches & facet glint
          const tumbleCos = Math.cos(f.tumble);
          const yForeshorten = 0.54 + 0.46 * Math.abs(tumbleCos);
          const glint = Math.pow(Math.max(0, tumbleCos), 4);
          const arm = r * 1.44;

          c.save();
          c.translate(f.x, f.y);
          c.rotate(f.rot);
          c.scale(1, yForeshorten);

          c.fillStyle = rgbCss(col, alpha * 0.18);
          c.beginPath();
          c.arc(0, 0, arm * 1.02, 0, Math.PI * 2);
          c.fill();

          c.strokeStyle = rgbCss(col, alpha * (0.82 + 0.16 * glint));
          c.lineCap = 'round';
          c.lineWidth = Math.max(0.65 * this.d, r * 0.24);
          const detailed = r >= 1.75 * this.d;
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI) / 3;
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            c.beginPath();
            c.moveTo(-ca * arm, -sa * arm);
            c.lineTo(ca * arm, sa * arm);
            c.stroke();
            if (detailed) {
              const bLen = arm * 0.36;
              for (const dir of [-1, 1]) {
                const bx = dir * ca * arm * 0.56;
                const by = dir * sa * arm * 0.56;
                const a1 = ang + 0.6;
                const a2 = ang - 0.6;
                c.beginPath();
                c.moveTo(bx, by);
                c.lineTo(bx + dir * Math.cos(a1) * bLen, by + dir * Math.sin(a1) * bLen);
                c.moveTo(bx, by);
                c.lineTo(bx + dir * Math.cos(a2) * bLen, by + dir * Math.sin(a2) * bLen);
                c.stroke();
              }
            }
          }
          c.fillStyle = rgbCss({ r: 255, g: 255, b: 255 }, alpha * (0.78 + 0.22 * glint));
          c.beginPath();
          c.arc(0, 0, Math.max(0.55 * this.d, r * (0.26 + 0.14 * glint)), 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
    }
  }
}
