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
  ELF_SPECS,
} from './characterStyles';
import { CozyAudio } from './CozyAudio';
import type { WeatherCondition } from './WeatherService';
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
  buildStyle?: number;
  buildImpactStep?: number;
  buildBaseTargetX?: number;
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
  fishSubPhase?: 'drill' | 'fish' | 'bite' | 'reel' | 'celebrate' | 'refill';
  fishHoleX?: number;
  fishTimer?: number;
  fishWaitDur?: number;
  fishCatchKind?: number;
  fishOpenProg?: number;
  fishRipple?: number;
  fishCatchShown?: boolean;
  fishDropAcc?: number;
  fishManualBite?: boolean;
  fishBreakthrough?: boolean;
  campSubPhase?: 'stones' | 'fetch' | 'place' | 'light' | 'warm' | 'eat';
  campTimer?: number;
  campRoast?: boolean;
  campEatPopup?: boolean;
  campStayDur?: number;
  campSide?: number;
  campLogDropped?: boolean;
  campIndex?: number;
  campFireId?: number;
  campStoneAcc?: number;
  campWoodTrips?: number;
  campFetchOut?: boolean;
  campSeatX?: number;
  skateSubPhase?: 'lace' | 'glide' | 'spin' | 'brake' | 'fall' | 'depart';
  skateTimer?: number;
  skateStayDur?: number;
  skateRinkId?: number;
  skateVx?: number;
  skateDir?: number;
  skateHasSkates?: boolean;
  skateTrackAcc?: number;
  skateChipAcc?: number;
  skateSpinPhase?: number;
  skateNextTrick?: number;
  skateFallDone?: boolean;
  skatePartnerIdx?: number;
  skateSide?: number;
  iceReact?: 'none' | 'dizzy' | 'flee' | 'freeze' | 'revenge' | 'startle';
  iceReactTimer?: number;
  iceReactDur?: number;
  iceRevengeShot?: boolean;
  iceStartleMode?: number;
  team?: number;
  battleDur?: number;
  battleSubPhase?: 'fight' | 'cheer';
  battleAction?: 'fight' | 'run' | 'build';
  battleTargetX?: number;
  battleDuckTimer?: number;
  battleCycle?: number;
  battleCycleDur?: number;
  battleBallShot?: boolean;
  battleHitTimer?: number;
  battleDodgeCooldown?: number;
  battleCheerTimer?: number;
  sledRole?: 'passenger' | 'puller';
  sledPhase?: 'pull' | 'leap' | 'glide';
  sledTimer?: number;
  sledVx?: number;
  sledPitch?: number;
  sledJumpY?: number;
  sledJumpVy?: number;
  sledTrackAcc?: number;
  sledPrevX?: number;
  sledPrevY?: number;
  sledBumpCd?: number;
  sledPartnerIdx?: number;
  sledLeapStartOffset?: number;
  skiSubPhase?: 'stride' | 'tuck' | 'jump' | 'brake';
  skiTimer?: number;
  skiVx?: number;
  skiPitch?: number;
  skiTrackAcc?: number;
  skiPrevX?: number;
  skiPrevY?: number;
  skiPoleAcc?: number;
  skiBumpCd?: number;
  polePhase?: number;
  skiJumpSq?: number;
}

interface SnowTrack {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  width: number;
  kind: 'sled' | 'ski';
}

interface ChairRider {
  style: number;
  gogglesUp: boolean;
  goggleColor: string;
  skiColor: string;
  gear: 'ski' | 'snowboard';
  phase: number;
  attitude: 'wave' | 'kick' | 'laugh' | 'cocoa' | 'barUp';
  breathTimer: number;
  blinkTimer: number;
  reliefTimer?: number;
}

interface ChairDragState {
  chair: ChairliftChair;
  rider: ChairRider;
  riderIdx: number;
  startX: number;
  startY: number;
  moved: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lastX: number;
  lastY: number;
  stretchRatio: number;
  clinging: boolean;
}

interface ParachuteElf {
  rider: ChairRider;
  dir: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  state: 'fall' | 'parachute' | 'punctured' | 'crashed' | 'landed' | 'walk';
  stateTimer: number;
  swayAng: number;
  swayVel: number;
  chuteOpen: number;
  chuteVel: number;
  chuteDeflate: number;
  deflateSide: number;
  punctured: boolean;
  tearU: number;
  tearSide: number;
  tearProgress: number;
  airJetTimer: number;
  starTimer: number;
  walkDir: number;
  glidePhase: number;
  sprayTimer: number;
}

interface ParachuteStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
}

interface ChairliftChair {
  x: number;
  dir: number;
  speed: number;
  swingAng: number;
  swingVel: number;
  skiSwing: number;
  skiVel: number;
  barOpen: number;
  riders: ChairRider[];
  kind: 'chair' | 'gondola';
  cabinColor: string;
  cabinStripe: string;
  partyMode?: boolean;
  frosted: boolean;
  leftWheelHit: boolean;
  rightWheelHit: boolean;
  laughTimer: number;
  seed: number;
  snowCap: number;
  hopY?: number;
  hopVy?: number;
  waveHit?: boolean;
}

interface ChairSnowDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

interface BattleWall {
  team: number;
  x: number;
  hp: number;
  width: number;
  height: number;
  hitFlash: number;
  seed: number;
  fade: number;
}

interface TeamBattleBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  team: number;
  life: number;
  maxLife: number;
  trailAcc: number;
  seed: number;
}

interface Campfire {
  id: number;
  x: number;
  stones: number;
  logs: number;
  state: 'build' | 'burning' | 'dying';
  burnLevel: number;
  life: number;
  maxDyingLife: number;
  flare: number;
  emberAcc: number;
  smokeAcc: number;
  seed: number;
  size: number;
}

interface CampEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  isSmoke: boolean;
  color: string;
}

interface FrozenHole {
  x: number;
  rx: number;
  size: number;
  life: number;
  maxLife: number;
  ripple: number;
  seed: number;
}

interface SkatingRink {
  id: number;
  x: number;
  rx: number;
  ry: number;
  openProg: number; // 0..1 freeze reveal
  state: 'active' | 'cover';
  life: number;
  maxCoverLife: number;
  seed: number;
  size: number;
}

interface SkateTrack {
  rinkId: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

interface WaterSplash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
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
  y?: number;
  jumpY?: number;
  jumpVy?: number;
  size: number;
  style: number;
  life: number;
  vx: number;
  lean: number;
  dustAcc: number;
  endMode: 0 | 1 | 2;
  endProg: number;
  debrisStep?: number;
  breakOnLand?: boolean;
  collapsed?: boolean;
  standingUp?: boolean;
  collapseP?: number;
  collapseWait?: number;
  giantLevel?: number;
  giantScale?: number;
  giantTargetScale?: number;
  giantTimer?: number;
  stressCrack?: number;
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
  // Live weather atmosphere (Open-Meteo)
  private weatherActive = false;
  private weatherCondition: WeatherCondition = 'clear';
  private weatherIntensity = 0;
  private weatherCloudCover = 0;
  private weatherWindKmh = 0;
  private weatherSuppressSnow = false;
  private weatherCloudMix = 0;
  private weatherFogMix = 0;
  private weatherRainMix = 0;
  private weatherStormMix = 0;
  private weatherFlashAlpha = 0;
  private weatherFlashTimer = 4.5;
  private weatherFlashForkX = 0.5;
  private weatherClouds: Array<{ x: number; y: number; w: number; h: number; spd: number; seed: number; layer: number }> = [];
  private weatherRainDrops: Array<{ x: number; y: number; len: number; spd: number; a: number }> = [];
  private weatherSplashes: Array<{ x: number; y: number; life: number; maxLife: number; r: number }> = [];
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
  private snowmanHasAppeared = false;
  private snowmanPlowRespawnActive = false;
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
  private snowmanSinking = false;
  private snowmanSinkP = 0;
  private snowmanSinkHoleX = 0;
  private snowmanMelted = false;
  private snowmanMeltedTimer = 0;
  private snowmanMeltedX = 0;
  private snowmanMeltedY = 0;
  private snowmanMeltedFireX = 0;
  private waterSplashes: WaterSplash[] = [];
  private snowmanJumpVy = 0;
  private lastSnowmanTapMs = 0;
  private snowmanGiantLevel = 0;
  private snowmanGiantScale = 1;
  private snowmanGiantTargetScale = 1;
  private snowmanGiantTimer = 0;
  private snowmanStressCrack = 0;

  // Christmas audio & vibrations
  private audio = new CozyAudio();
  private bellSoundOn = true;
  private bellSound = 0;
  private vibBellOn = true;
  private vibFireworkOn = true;
  private vibDurationPct = 35;

  // Snowplow
  private plowColorIdx = 0;
  private plowing = false;
  private plowLoop = false;
  private plowEdge = 0; // 0 = bottom, 1 = side up, 2 = top across, 3 = side down
  private plowPassCount = 0;
  private plowRemoveSnowman = false;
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
  private santaPreview = false;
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
  private moonSprite: HTMLCanvasElement | null = null;
  private lastAuroraT = -1;
  private lastAuroraColor = -1;
  private lastAuroraNightF = -1;
  private avgFrameMs = 16.6;
  private smoothDt = 1 / 60;
  private targetFrameDt = 1 / 60;
  private static readonly PARACHUTE_STAR_COLORS = ['#FDE68A', '#FFFFFF', '#FCA5A5', '#BAE6FD', '#FBBF24'];
  private flakeLayer0: Flake[] = [];
  private flakeLayer1: Flake[] = [];
  private flakeLayer2: Flake[] = [];
  private softWhiteGlow: HTMLCanvasElement | null = null;
  private softGoldGlow: HTMLCanvasElement | null = null;
  private smokeSoftSprite: HTMLCanvasElement | null = null;
  private craterDaySprite: HTMLCanvasElement | null = null;
  private craterNightSprite: HTMLCanvasElement | null = null;
  private glowSpriteCache = new Map<string, HTMLCanvasElement>();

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

  // Alpine chairlift (télésiège & télécabines) across upper viewport
  private chairliftOn = true;
  private chairliftFreq = 2;
  private chairliftDir = 2;
  private chairliftVehicle = 0; // 0 = mix, 1 = chairs only, 2 = gondolas only
  private chairliftHeightPct = 15;
  private chairliftSizePct = 100;
  private chairliftSnowboardPct = 42;
  private chairliftActiveDir = 1;
  private chairliftBatchLeft = 3;
  private chairliftSpawnTimer = 2.0;
  private chairliftRecentGaps: number[] = [];
  private chairliftMixQueue: number[] = [];
  private chairliftEmptyStreak = 0;
  private chairliftWheelPhase = 0;
  private chairliftCableBounce = 0;
  private chairCableDragging = false;
  private chairCableDragX = 0;
  private chairCableDragY = 0;
  private chairCableDragBaseY = 0;
  private chairCableDragPull = 0;
  private chairCableDragCreakCd = 0;
  private chairCableWaveActive = false;
  private chairCableWaveX = 0;
  private chairCableWaveAmp = 0;
  private chairCableWaveAge = 0;
  private chairliftChairs: ChairliftChair[] = [];
  private chairSnowDrops: ChairSnowDrop[] = [];
  private draggingChairRider: ChairDragState | null = null;
  private parachuteElves: ParachuteElf[] = [];
  private parachuteStars: ParachuteStar[] = [];
  private elves: ElfActor[] = [];
  private elfBalls: ElfSnowball[] = [];
  private teamBalls: TeamBattleBall[] = [];
  private battleWalls: BattleWall[] = [];
  private elfSnowmen: ElfSnowman[] = [];
  private frozenHoles: FrozenHole[] = [];
  private campfires: Campfire[] = [];
  private campEmbers: CampEmber[] = [];
  private nextCampfireId = 1;
  private skatingRinks: SkatingRink[] = [];
  private skateTracks: SkateTrack[] = [];
  private snowTracks: SnowTrack[] = [];
  private nextRinkId = 1;
  private snowmanIceSlideVx = 0;
  private snowmanIceSpin = 0;
  private snowmanIceRinkId = 0;
  private snowmanIceTrackAcc = 0;
  private snowSplats: SnowSplat[] = [];
  private splatParticles: SplatParticle[] = [];
  private snowSplatSize = 1;
  private draggingElf: ElfActor | null = null;
  private draggingElfSnowman: ElfSnowman | null = null;
  private skipSnowmanGaze = false;
  private useCachedCarriedGaze = false;
  private cachedCarriedGaze: { x: number; y: number } | null = null;
  private elfSmDragOffsetX = 0;
  private elfSmDragOffsetY = 0;
  private elfSmDragLastX = 0;
  private elfSmDragLastY = 0;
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

  // Events, NYE countdown show & Battery saver
  private eventMode = 0; // 0=auto calendar, 1=normal, 2=NYE, 3=Christmas, 4=Gala
  private eventAutoNye = true;
  private batterySaverActive = false;
  private nyePhase: 'idle' | 'countdown' | 'show' = 'idle';
  private nyeTimer = 0;
  private nyeLastSec = -1;
  private nyeShowDuration = 28;
  private nyeSalvoTimer = 0;
  private nyeBannerTimer = 0;
  private nyeAutoFiredYear = -1;
  private nyeCheerTimer = 0;
  private nyeLeaveTimer = -1;
  private nyeDismissed = false;
  private nyeSpectators: Array<{
    xRatio: number;
    targetXRatio: number;
    depthY: number; // negative = further back, positive = closer foreground
    seat: 'chair' | 'ground';
    state: 'waiting' | 'walking' | 'seated' | 'leaving';
    startDelay: number;
    walkSpeed: number;
    walkPhase: number;
    seatBlend: number; // 0 = standing, 1 = seated
    style: number;
    partyHat: boolean;
    prop: 'sparkler' | 'cocoa' | 'cheer';
    dir: number;
    walkDir: number;
    phase: number;
    appear: number;
    scale: number;
    stepPuffCd: number;
  }> = [];
  private nyeConfetti: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    color: string;
    size: number;
    life: number;
    maxLife: number;
  }> = [];
  private galaFireworkTimer = 3.2;

  // Trigger tracking
  private seenTriggers: CozyTriggers = {
    call_plow: 0,
    call_santa: 0,
    call_elves: 0,
    call_shake: 0,
    call_nye_show: 0,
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

  public setSantaPreview(active: boolean) {
    this.santaPreview = active;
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

    // Live weather state
    const wc = sp.weather_cached;
    if (sp.weather_on && sp.weather_apply_scene && wc) {
      this.weatherActive = true;
      this.weatherCondition = wc.condition;
      this.weatherIntensity = Math.max(0, Math.min(1, wc.intensity));
      this.weatherCloudCover = Math.max(0, Math.min(100, wc.cloudCover));
      this.weatherWindKmh = Math.max(0, Math.min(120, wc.windSpeed));
      this.weatherSuppressSnow = wc.condition !== 'snow';
      if (wc.condition === 'snow') {
        this.snowOn = true;
      }
      if (this.weatherClouds.length === 0) {
        this.initWeatherAtmosphere();
      }
    } else {
      this.weatherActive = false;
      this.weatherSuppressSnow = false;
      this.weatherCondition = 'clear';
      this.weatherIntensity = 0;
      this.weatherCloudCover = 0;
      this.weatherWindKmh = 0;
    }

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
    if (this.weatherActive && this.weatherCondition === 'snow') {
      this.densityF = Math.max(0.35, 0.55 + this.weatherIntensity * 1.15);
    }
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
    if (!this.snowmanPlowRespawnActive) {
      this.snowmanRespawnTimer = Math.min(this.snowmanRespawnTimer, this.snowmanRespawnDelay);
    }
    for (const m of this.elfSnowmen) {
      if (m.style === this.snowmanStyle) m.style = this.pickElfSnowmanStyle();
      m.size = this.snowmanSize;
    }
    this.bellSoundOn = Boolean(sp.bell_sound_on ?? true);
    this.bellSound = Math.max(0, Math.min(17, Math.floor(sp.bell_sound ?? 0)));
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
    this.elfMode = Math.max(0, Math.min(9, sp.elf_mode));
    this.elfCount = Math.max(0, Math.min(6, Math.floor(sp.elf_count ?? 0)));
    this.snowSplatSize = 0.5 + Math.max(0, Math.min(100, sp.splat_size)) / 100;
    const respawnIdx = Math.max(0, Math.min(ELF_RESPAWN_SECONDS.length - 1, Math.floor(sp.elf_respawn ?? 8)));
    this.elfInterval = ELF_RESPAWN_SECONDS[respawnIdx];
    if (this.elves.length === 0 && this.elfCountdown > this.elfInterval) {
      this.elfCountdown = this.elfInterval;
    }
    this.elfSpeed = 0.3 + (1.4 * sp.elf_speed) / 100;
    this.elfScale = 0.25 + (1.25 * sp.elf_size) / 100;

    this.chairliftOn = sp.chairlift_on ?? true;
    this.chairliftFreq = Math.max(0, Math.min(4, Math.floor(sp.chairlift_freq ?? 2)));
    this.chairliftDir = Math.max(0, Math.min(2, Math.floor(sp.chairlift_dir ?? 2)));
    const prevVehicle = this.chairliftVehicle;
    this.chairliftVehicle = Math.max(0, Math.min(2, Math.floor(sp.chairlift_vehicle ?? 0)));
    this.chairliftHeightPct = Math.max(10, Math.min(65, Number(sp.chairlift_height ?? 15)));
    this.chairliftSizePct = Math.max(60, Math.min(160, Number(sp.chairlift_size ?? 100)));
    this.chairliftSnowboardPct = Math.max(0, Math.min(100, Number(sp.chairlift_snowboard_pct ?? 42)));
    if (prevVehicle !== this.chairliftVehicle) {
      this.chairliftMixQueue = [];
      this.chairliftEmptyStreak = 0;
    }
    if (this.chairliftDir === 0) this.chairliftActiveDir = 1;
    else if (this.chairliftDir === 1) this.chairliftActiveDir = -1;
    if (!this.chairliftOn) {
      this.chairliftChairs = [];
      this.chairSnowDrops = [];
      this.draggingChairRider = null;
      this.parachuteElves = [];
      this.parachuteStars = [];
    }

    const prevEventMode = this.eventMode;
    this.eventMode = Math.max(0, Math.min(4, Math.floor(sp.event_mode ?? 0)));
    this.eventAutoNye = Boolean(sp.event_auto_nye ?? true);
    if (prevEventMode !== this.eventMode) {
      if (this.eventMode === 2 || this.eventMode === 4) {
        this.nyeDismissed = false;
        this.nyeLeaveTimer = -1;
        if (this.nyeSpectators.length === 0) this.spawnNyeSpectators(false);
        else {
          for (const s of this.nyeSpectators) {
            if (s.state === 'leaving') s.state = 'walking';
          }
        }
        this.galaFireworkTimer = 1.1;
      } else if ((this.eventMode === 1 || this.eventMode === 3) && this.nyePhase === 'idle' && this.nyeLeaveTimer <= 0) {
        if (this.eventMode === 3) this.nyeDismissed = false;
        for (const s of this.nyeSpectators) {
          s.state = 'leaving';
          s.walkDir = s.xRatio < 0.5 ? -1 : 1;
        }
      }
    }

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

    // Target flake count (reduced smoothly when battery saver is active)
    const base = Math.max(60, Math.min(220, Math.floor((this.w * this.h) / (3500 * this.d * this.d))));
    const saverScale = this.batterySaverActive ? 0.45 : 1;
    const target = Math.max(12, Math.min(400, Math.floor(base * this.densityF * saverScale)));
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
    return (
      this.snowmanOn &&
      !this.collapsed &&
      !this.standingUp &&
      !this.snowmanSinking &&
      !this.snowmanMelted &&
      this.snowmanScale >= 0.9
    );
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
    if (triggers.call_nye_show !== this.seenTriggers.call_nye_show) {
      this.seenTriggers.call_nye_show = triggers.call_nye_show;
      this.startNyeShow(false);
    }
  }

  public setBatterySaverActive(active: boolean) {
    if (this.batterySaverActive === active) return;
    this.batterySaverActive = active;
    if (this.w > 0 && this.h > 0) {
      const base = Math.max(60, Math.min(220, Math.floor((this.w * this.h) / (3500 * this.d * this.d))));
      const saverScale = active ? 0.45 : 1;
      const target = Math.max(12, Math.min(400, Math.floor(base * this.densityF * saverScale)));
      if (this.flakes.length > target) {
        this.flakes.length = target;
      }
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
      !this.snowmanSinking &&
      !this.snowmanMelted &&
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

    // Interactive tap on an elf's descending parachute -> realistic puncture, deflation & snow crash!
    if (this.parachuteElves.length > 0) {
      for (let i = this.parachuteElves.length - 1; i >= 0; i--) {
        const pe = this.parachuteElves[i];
        if (pe.state !== 'parachute' || pe.punctured || pe.chuteOpen <= 0.12) continue;
        const inflate = Math.min(1, pe.chuteOpen);
        const localCanopyY = (-55 + (1 - inflate) * 20 - 8) * pe.scale;
        const cx = pe.x - Math.sin(pe.swayAng) * localCanopyY;
        const cy = pe.y + Math.cos(pe.swayAng) * localCanopyY;
        const dx = x - cx;
        const dy = y - cy;
        if (Math.abs(dx) <= Math.max(36 * this.d, 38 * pe.scale) && Math.abs(dy) <= Math.max(28 * this.d, 32 * pe.scale)) {
          pe.punctured = true;
          pe.state = 'punctured';
          pe.stateTimer = 0;
          pe.tearProgress = 0.08;
          pe.tearU = Math.max(-0.78, Math.min(0.78, dx / Math.max(12, 30.5 * pe.scale)));
          pe.tearSide = pe.tearU >= 0 ? 1 : -1;
          pe.deflateSide = pe.tearSide;
          pe.airJetTimer = 0;
          // Brief air-jet recoil before plummeting
          pe.vy = Math.min(pe.vy, 12 * this.d);
          pe.vx += -pe.tearSide * 28 * this.d;
          pe.swayVel += pe.tearSide * 5.6;
          // Burst of escaping pressurized air puffs right where the finger pierced the fabric
          for (let k = 0; k < 8 && this.puffs.length < 340; k++) {
            const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.3;
            const spd = (26 + Math.random() * 42) * this.d;
            this.puffs.push({
              x: x + (Math.random() - 0.5) * 8 * this.d,
              y: y + (Math.random() - 0.5) * 6 * this.d,
              vx: Math.cos(ang) * spd + pe.tearSide * 14 * this.d,
              vy: Math.sin(ang) * spd - 12 * this.d,
              r: (2.2 + Math.random() * 2.8) * this.d,
              big: k < 3,
              life: 0,
              maxLife: 0.45 + Math.random() * 0.3,
            });
          }
          this.audio.playParachuteTear();
          this.vibratePattern([22, 22, 14]);
          return;
        }
      }
    }

    // Interactive tap or grab on an overhead alpine chairlift seat
    if (this.chairliftOn && this.chairliftChairs.length > 0) {
      const chScale = this.chairliftScale();
      for (let i = this.chairliftChairs.length - 1; i >= 0; i--) {
        const ch = this.chairliftChairs[i];
        const cy = this.chairliftCableY(ch.x);
        const seatY = cy + 32 * chScale;
        const hitW = ch.kind === 'gondola' ? 36 * chScale : ch.riders.length === 2 ? 32 * chScale : 28 * chScale;
        if (Math.abs(x - ch.x) <= hitW && y >= cy - 4 * chScale && y <= seatY + 26 * chScale) {
          if (!ch.frosted && ch.riders.length > 0) {
            // Pick closest rider on the chair or gondola so the user can either tap OR pull them off!
            let riderIdx = 0;
            if (ch.riders.length === 2) {
              const localX = x - ch.x;
              riderIdx = localX < 0 ? 0 : 1;
            } else if (ch.riders.length >= 3) {
              const localX = x - ch.x;
              riderIdx = localX < -7 * chScale ? 0 : localX > 7 * chScale ? 2 : 1;
            }
            const rider = ch.riders[riderIdx];
            const anchor = this.chairRiderWorldAnchor(ch, riderIdx, chScale);
            this.draggingChairRider = {
              chair: ch,
              rider,
              riderIdx,
              startX: x,
              startY: y,
              moved: 0,
              x: anchor.x,
              y: anchor.y,
              vx: 0,
              vy: 0,
              lastX: x,
              lastY: y,
              stretchRatio: 0,
              clinging: true,
            };
            ch.swingVel += (x < ch.x ? 1 : -1) * 0.55;
            this.vibratePattern([14]);
            return;
          }
          // Empty frosted chair: instant tap swing + snow drop
          const pushDir = x < ch.x ? 1 : -1;
          ch.swingVel += pushDir * (2.6 + Math.random() * 0.9);
          ch.skiVel += pushDir * 3.1;
          ch.snowCap = Math.max(0, ch.snowCap - 0.55);
          this.chairliftCableBounce = Math.max(this.chairliftCableBounce, 1.0);
          this.emitSnowBurstAt(ch.x, seatY - 4 * chScale, 12, 82 * this.d);
          const drops = 3 + Math.floor(Math.random() * 3);
          for (let k = 0; k < drops; k++) {
            if (this.chairSnowDrops.length >= 60) this.chairSnowDrops.shift();
            this.chairSnowDrops.push({
              x: ch.x + (Math.random() - 0.5) * 26 * chScale,
              y: seatY + (Math.random() - 0.2) * 8 * chScale,
              vx: ch.dir * ch.speed * 0.25 + (Math.random() - 0.5) * 32 * this.d,
              vy: (18 + Math.random() * 35) * this.d,
              r: (2.4 + Math.random() * 2.2) * this.d,
              life: 0,
              maxLife: 4.5,
            });
          }
          this.burst(ch.x, seatY);
          this.vibratePattern([22, 16, 18]);
          return;
        }
      }
      // Grab the chairlift haul cable directly to pluck it like a guitar string (or slingshot a rider!)
      const leftX = 18 * this.d;
      const rightX = Math.max(leftX + 10, this.w - 18 * this.d);
      if (x >= leftX + 6 * this.d && x <= rightX - 6 * this.d) {
        const cabY = this.chairliftCableY(x);
        if (Math.abs(y - cabY) <= 18 * this.d) {
          this.chairCableDragging = true;
          this.chairCableDragX = x;
          this.chairCableDragBaseY = cabY;
          this.chairCableDragY = cabY;
          this.chairCableDragPull = 0;
          this.chairCableDragCreakCd = 0.08;
          this.chairCableWaveActive = false;
          this.audio.playCableCreak();
          this.vibratePattern([10]);
          return;
        }
      }
    }

    // Interactive tap on an active fishing hole / bobber -> ripples + instant bite!
    if (this.elvesOn) {
      for (const e of this.elves) {
        if (e.mode === 3 && e.phase === 1 && e.fishHoleX !== undefined) {
          const hgy = this.h - 4 * this.d - this.pileAt(e.fishHoleX);
          const dx = x - e.fishHoleX;
          const dy = y - hgy;
          if (Math.abs(dx) < 34 * this.d * e.size && Math.abs(dy) < 28 * this.d) {
            e.fishRipple = 0.01;
            this.emitSnowBurstAt(e.fishHoleX, hgy - 2 * this.d, 6, 52 * this.d);
            if (e.fishSubPhase === 'fish') {
              e.fishSubPhase = 'bite';
              e.fishTimer = 0;
              e.fishManualBite = true;
              this.emitFunPopups(e.fishHoleX, hgy - 22 * this.d, 2, true);
            }
            return;
          }
        }
      }
      for (const fh of this.frozenHoles) {
        const hgy = this.h - 4 * this.d - this.pileAt(fh.x);
        if (Math.abs(x - fh.x) < fh.rx * 1.4 && Math.abs(y - hgy) < 22 * this.d) {
          fh.ripple = 0.01;
          this.emitSnowBurstAt(fh.x, hgy - 1 * this.d, 4, 38 * this.d);
          return;
        }
      }
      // Interactive tap on a campfire -> stoke flames, burst warm embers & light if building
      for (const cf of this.campfires) {
        const cgy = this.h - 4 * this.d - this.pileAt(cf.x);
        if (Math.abs(x - cf.x) < 34 * this.d * Math.max(0.75, cf.size) && Math.abs(y - (cgy - 14 * this.d)) < 38 * this.d) {
          cf.flare = 1;
          if (cf.state === 'build' && cf.stones >= 7 && cf.logs >= 1) {
            cf.state = 'burning';
            cf.burnLevel = Math.max(cf.burnLevel, 0.35);
          } else if (cf.state === 'dying') {
            cf.life = Math.max(0, cf.life - 3.5);
            cf.burnLevel = Math.max(cf.burnLevel, 0.32);
          }
          const n = 14;
          for (let sp = 0; sp < n; sp++) {
            const ang = -Math.PI * (0.2 + Math.random() * 0.6);
            const spd = (32 + Math.random() * 68) * this.d;
            this.campEmbers.push({
              x: cf.x + (Math.random() - 0.5) * 14 * this.d * cf.size,
              y: cgy - 8 * this.d * cf.size,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 18 * this.d,
              r: (1.2 + Math.random() * 1.5) * this.d,
              life: 0,
              maxLife: 0.7 + Math.random() * 0.7,
              isSmoke: false,
              color: sp % 3 === 0 ? '#FFF3B0' : sp % 2 === 0 ? '#FFBA08' : '#F48C06',
            });
          }
          this.emitFunPopups(cf.x, cgy - 28 * this.d * cf.size, 3, true);
          return;
        }
      }
    }

    // Check if grabbing an elf to lift/wiggle or tap
    for (let i = this.elves.length - 1; i >= 0; i--) {
      const e = this.elves[i];
      const gy = this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0);
      const hitHalfW = 22 * this.d * e.size;
      const hitH = 54 * this.d * e.size;
      if (Math.abs(x - e.x) <= hitHalfW && y <= gy + 12 * this.d && y >= gy - hitH) {
        if (e.mode === 7 || e.mode === 8) {
          this.triggerElfTap(e, x, y);
          return;
        }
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
        if (m.endMode !== 0 || m.collapsed || m.standingUp) continue;
        const mBaseY = (m.y ?? (this.h - 4 * this.d - this.pileAt(m.x))) - (m.jumpY ?? 0);
        if (
          Math.abs(x - m.x) < 38 * this.d * this.snowmanSize &&
          y <= mBaseY + 14 * this.d &&
          y >= mBaseY - 84 * this.d * this.snowmanSize
        ) {
          this.draggingElfSnowman = m;
          this.elfSmDragOffsetX = m.x - x;
          this.elfSmDragOffsetY = mBaseY - y;
          this.elfSmDragLastX = x;
          this.elfSmDragLastY = y;
          this.elfSmDragLastTime = performance.now();
          this.elfSmDragTiltTarget = 0;
          this.elfSmDragTrailAcc = 0;
          m.vx = 0;
          m.jumpVy = 0;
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

    if (this.draggingChairRider) {
      const dr = this.draggingChairRider;
      const ch = dr.chair;
      if (!this.chairliftChairs.includes(ch) || !ch.riders.includes(dr.rider)) {
        this.releaseChairRiderToParachute(dr);
        return;
      }
      const chScale = this.chairliftScale();
      const dx = x - dr.lastX;
      const dy = y - dr.lastY;
      dr.moved += Math.hypot(dx, dy);
      dr.vx = dx * 32;
      dr.vy = dy * 32;
      dr.lastX = x;
      dr.lastY = y;

      const anchor = this.chairRiderWorldAnchor(ch, dr.riderIdx, chScale);
      const dist = Math.hypot(x - anchor.x, y - anchor.y);
      const breakDist = 114 * chScale;
      dr.stretchRatio = Math.min(1.15, dist / Math.max(1, breakDist));
      dr.x = x;
      dr.y = y + 6 * chScale;
      dr.clinging = true;

      // Pulling the elf tilts and bounces the chair realistically
      const pullTorque = Math.max(-2.6, Math.min(2.6, (x - anchor.x) / (26 * chScale)));
      ch.swingVel += pullTorque * 0.14;
      this.chairliftCableBounce = Math.max(this.chairliftCableBounce, Math.min(0.75, dr.stretchRatio * 0.65));

      if (dr.moved > 12 * this.d && dist > breakDist) {
        this.releaseChairRiderToParachute(dr);
      }
      return;
    }

    if (this.chairCableDragging) {
      const leftX = 18 * this.d;
      const rightX = Math.max(leftX + 10, this.w - 18 * this.d);
      const px = Math.max(leftX + 14 * this.d, Math.min(rightX - 14 * this.d, x));
      // Rest cable Y (without active drag offset)
      const anchor = this.chairliftAnchorY();
      const sag = Math.min(26 * this.d, this.h * 0.032);
      const u = Math.max(0, Math.min(1, (px - leftX) / (rightX - leftX)));
      const baseY = anchor + sag * 4 * u * (1 - u);
      const maxPullDown = Math.min(92 * this.d, this.h * 0.16);
      const maxPullUp = 36 * this.d;
      const rawPull = y - baseY;
      const clampedPull = Math.max(-maxPullUp, Math.min(maxPullDown, rawPull));
      const prevPull = this.chairCableDragPull;
      this.chairCableDragX = px;
      this.chairCableDragBaseY = baseY;
      this.chairCableDragPull = clampedPull;
      this.chairCableDragY = baseY + clampedPull;

      // Subtle frost creak feedback as tension grows
      if (Math.abs(clampedPull - prevPull) > 3.5 * this.d && this.chairCableDragCreakCd <= 0) {
        this.chairCableDragCreakCd = 0.24;
        this.audio.playCableCreak();
        if (clampedPull >= 46 * this.d && prevPull < 46 * this.d) {
          this.vibratePattern([18, 12, 18]);
        }
      }
      // Nervous swing & frost dusting on nearby chairs while pulling taut
      const tension = Math.min(1, Math.abs(clampedPull) / (46 * this.d));
      if (tension > 0.35) {
        for (const ch of this.chairliftChairs) {
          const dist = Math.abs(ch.x - px);
          if (dist < 140 * this.d) {
            const wgt = 1 - dist / (140 * this.d);
            ch.swingVel += (ch.x < px ? 1 : -1) * wgt * tension * 0.09;
            ch.skiVel += Math.sin(this.t * 18 + ch.seed) * wgt * tension * 0.35;
          }
        }
      }
      return;
    }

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

      const snowGroundY = this.h - 4 * this.d - this.pileAt(this.snowmanX);
      const supportY = this.snowmanSupportYAt(this.snowmanX);
      this.snowmanY = supportY;
      const minBaseY = 76 * this.d * this.snowmanSize;
      const targetBaseY = Math.max(minBaseY, Math.min(snowGroundY, y + this.dragOffsetY));
      this.snowmanJumpY = Math.max(0, supportY - targetBaseY);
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
      const dy = y - this.elfSmDragLastY;
      const lim = 28 * this.d * this.snowmanSize;
      m.x = Math.max(lim, Math.min(this.w - lim, x + this.elfSmDragOffsetX));
      const snowGroundY = this.h - 4 * this.d - this.pileAt(m.x);
      const supportY = this.snowmanSupportYAt(m.x);
      m.y = supportY;
      const minBaseY = 76 * this.d * this.snowmanSize;
      const targetBaseY = Math.max(minBaseY, Math.min(snowGroundY, y + this.elfSmDragOffsetY));
      m.jumpY = Math.max(0, supportY - targetBaseY);
      m.jumpVy = 0;
      m.vx = 0;
      const pullVx = dx / dtMove;
      this.elfSmDragTiltTarget = Math.max(-14, Math.min(14, pullVx / (32 * this.d)));
      m.lean += (this.elfSmDragTiltTarget - m.lean) * 0.45;
      this.elfSmDragTrailAcc += Math.hypot(dx, dy);
      if (this.elfSmDragTrailAcc >= 7 * this.d && m.jumpY < 10 * this.d) {
        this.elfSmDragTrailAcc = 0;
        this.emitSnowBurstAt(m.x - Math.sign(dx) * 8 * this.d, snowGroundY - 4 * this.d, 2, 48 * this.d);
      }
      this.elfSmDragLastX = x;
      this.elfSmDragLastY = y;
      this.elfSmDragLastTime = now;
      return;
    }

    this.tapStalactite(x, y);
  }

  public pointerUp() {
    this.touchActive = false;
    if (this.draggingChairRider) {
      const dr = this.draggingChairRider;
      this.draggingChairRider = null;
      const ch = dr.chair;
      const chScale = this.chairliftScale();
      if (!this.chairliftChairs.includes(ch) || !ch.riders.includes(dr.rider)) {
        this.releaseChairRiderToParachute(dr);
        return;
      }
      if (dr.moved <= 10 * this.d) {
        // Simple tap: swing + snow burst + falling snow clumps + giggle
        const cy = this.chairliftCableY(ch.x);
        const seatY = cy + 32 * chScale;
        const pushDir = dr.startX < ch.x ? 1 : -1;
        ch.swingVel += pushDir * (2.6 + Math.random() * 0.9);
        ch.skiVel += pushDir * 3.1;
        ch.laughTimer = 1.85;
        ch.snowCap = Math.max(0, ch.snowCap - 0.55);
        this.chairliftCableBounce = Math.max(this.chairliftCableBounce, 1.0);
        this.emitSnowBurstAt(ch.x, seatY - 4 * chScale, 12, 82 * this.d);
        const drops = 3 + Math.floor(Math.random() * 3);
        for (let k = 0; k < drops; k++) {
          if (this.chairSnowDrops.length >= 60) this.chairSnowDrops.shift();
          this.chairSnowDrops.push({
            x: ch.x + (Math.random() - 0.5) * 26 * chScale,
            y: seatY + (Math.random() - 0.2) * 8 * chScale,
            vx: ch.dir * ch.speed * 0.25 + (Math.random() - 0.5) * 32 * this.d,
            vy: (18 + Math.random() * 35) * this.d,
            r: (2.4 + Math.random() * 2.2) * this.d,
            life: 0,
            maxLife: 4.5,
          });
        }
        this.emitFunPopups(ch.x, seatY - 22 * chScale, 5, true);
        this.audio.playElfGiggle();
        this.vibratePattern([22, 16, 18]);
      } else {
        const anchor = this.chairRiderWorldAnchor(ch, dr.riderIdx, chScale);
        const dist = Math.hypot(dr.x - anchor.x, dr.y - 6 * chScale - anchor.y);
        if (dist <= 68 * chScale) {
          // Released close to seat -> climbs back onto bench relieved!
          dr.rider.reliefTimer = 1.65;
          ch.laughTimer = 1.05;
          ch.swingVel += (anchor.x < dr.x ? -1 : 1) * 0.9;
          this.chairliftCableBounce = Math.max(this.chairliftCableBounce, 0.45);
          this.emitFunPopups(anchor.x, anchor.y - 18 * chScale, 3, true);
          this.audio.playElfGiggle();
          this.vibratePattern([14, 18, 12]);
        } else {
          // Released too far -> falls and deploys the Christmas red umbrella parachute!
          this.releaseChairRiderToParachute(dr);
        }
      }
      return;
    }
    if (this.chairCableDragging) {
      this.chairCableDragging = false;
      const pull = this.chairCableDragPull;
      const pullX = this.chairCableDragX;
      const pullY = this.chairCableDragY;
      this.chairCableDragPull = 0;
      const absPull = Math.abs(pull);
      const slingThreshold = 46 * this.d;
      const isSlingshot = pull >= slingThreshold;
      // Launch decaying elastic guitar-string wave traveling outward from pluck point
      this.chairCableWaveActive = absPull > 4 * this.d;
      this.chairCableWaveX = pullX;
      this.chairCableWaveAmp = Math.max(-56 * this.d, Math.min(72 * this.d, pull * 0.72));
      this.chairCableWaveAge = 0;
      this.chairliftCableBounce = Math.max(this.chairliftCableBounce, Math.min(1.2, absPull / (30 * this.d)));
      for (const ch of this.chairliftChairs) {
        ch.waveHit = false;
      }
      // Snow puffs knocked loose from both side pulley wheels on release
      if (absPull > 10 * this.d) {
        const anchor = this.chairliftAnchorY();
        this.emitSnowBurstAt(22 * this.d, anchor + 2 * this.d, isSlingshot ? 12 : 6, (isSlingshot ? 88 : 54) * this.d);
        this.emitSnowBurstAt(this.w - 22 * this.d, anchor + 2 * this.d, isSlingshot ? 12 : 6, (isSlingshot ? 88 : 54) * this.d);
        this.emitSnowBurstAt(pullX, pullY, isSlingshot ? 16 : 8, (isSlingshot ? 98 : 62) * this.d);
        this.audio.playCableTwang(isSlingshot);
      }
      // Slingshot launch: if pulled very low, recoil nearest occupied chair upward & catapult one rider into parachute!
      if (isSlingshot) {
        let bestCh: ChairliftChair | null = null;
        let bestDist = Math.max(this.w * 0.52, 230 * this.d);
        for (const ch of this.chairliftChairs) {
          if (ch.frosted || ch.riders.length === 0) continue;
          const dist = Math.abs(ch.x - pullX);
          if (dist < bestDist) {
            bestDist = dist;
            bestCh = ch;
          }
        }
        if (bestCh) {
          const chScale = this.chairliftScale();
          const riderIdx = bestCh.riders.length - 1;
          const rider = bestCh.riders.splice(riderIdx, 1)[0];
          const anchorPos = this.chairRiderWorldAnchor(bestCh, riderIdx, chScale);
          bestCh.hopVy = -Math.min(230 * this.d, (160 + pull * 0.8) * this.d);
          bestCh.swingVel += (bestCh.x < pullX ? -1 : 1) * 3.8;
          bestCh.skiVel += 4.2;
          bestCh.laughTimer = 2.0;
          bestCh.snowCap = Math.max(0, bestCh.snowCap - 0.65);
          this.emitSnowBurstAt(bestCh.x, anchorPos.y, 16, 102 * this.d);
          this.emitFunPopups(anchorPos.x, anchorPos.y - 16 * chScale, 6, true);
          if (this.parachuteElves.length >= 10) {
            const dropIdx = this.parachuteElves.findIndex((p) => p.state === 'landed' || p.state === 'walk');
            this.parachuteElves.splice(dropIdx >= 0 ? dropIdx : 0, 1);
          }
          const launchDir = Math.sign(bestCh.x - pullX || bestCh.dir);
          this.parachuteElves.push({
            rider,
            dir: bestCh.dir,
            x: anchorPos.x,
            y: anchorPos.y - 8 * chScale,
            vx: (launchDir * (28 + Math.random() * 24) + bestCh.dir * 16) * this.d,
            vy: -Math.min(340 * this.d, (215 + pull * 1.45) * this.d),
            scale: chScale,
            state: 'fall',
            stateTimer: -0.22, // gives a clean upward comic arc before parachute pops open!
            swayAng: 0,
            swayVel: launchDir * 2.2,
            chuteOpen: 0,
            chuteVel: 0,
            chuteDeflate: 0,
            deflateSide: launchDir >= 0 ? 1 : -1,
            punctured: false,
            tearU: 0,
            tearSide: 1,
            tearProgress: 0,
            airJetTimer: 0,
            starTimer: 0,
            walkDir: anchorPos.x < this.w * 0.5 ? -1 : 1,
            glidePhase: Math.random() * Math.PI * 2,
            sprayTimer: 0,
          });
          this.audio.playElfGiggle();
          this.vibratePattern([28, 18, 22, 18]);
        } else {
          this.vibratePattern([20, 14]);
        }
      } else if (absPull > 10 * this.d) {
        this.vibratePattern([14]);
      }
      return;
    }
    if (this.draggingElfSnowman) {
      const m = this.draggingElfSnowman;
      this.draggingElfSnowman = null;
      this.elfSmDragTiltTarget = 0;
      if ((m.jumpY ?? 0) > 2 * this.d) {
        const supportY = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
        const currentBaseY = supportY - (m.jumpY ?? 0);
        const onGiftNow = this.giftSurfaceYAt(m.x) !== null;
        m.breakOnLand = !onGiftNow && currentBaseY < this.h * 0.5;
        m.jumpVy = Math.min(0, m.jumpVy ?? 0);
      } else {
        m.breakOnLand = false;
        m.jumpY = 0;
        m.jumpVy = 0;
        this.handleElfSnowmanLand(m, 180 * this.d);
      }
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
          const onGiftNow = this.giftSurfaceYAt(this.snowmanX) !== null;
          this.breakOnLand = !onGiftNow && currentBaseY < this.h * 0.5;
          this.snowmanJumpVy = Math.min(0, this.snowmanJumpVy);
        } else {
          this.breakOnLand = false;
          this.snowmanJumpY = 0;
          this.snowmanJumpVy = 0;
          const giftTop = this.giftSurfaceYAt(this.snowmanX);
          if (this.tryMergeMainSnowmanWithElf()) {
            // Merged with elf-built snowman and grew!
          } else if (giftTop !== null) {
            this.snowmanY = giftTop;
            this.snowmanIceSlideVx = 0;
            this.snowmanIceSpin = 0;
            this.emitSnowmanPowder(5, 0);
          } else if (
            !this.trySplashSnowmanInHole(180 * this.d) &&
            !this.tryMeltSnowmanOnFire()
          ) {
            this.trySlideSnowmanOnRink(180 * this.d, true);
          }
        }
      }
    }
  }

  private emitHoleWaterSplash(hx: number, hgy: number, count: number, boost: number) {
    const palette = ['#FFFFFF', '#DFF6FF', '#9CE5FF', '#47A8E8'];
    for (let i = 0; i < count; i++) {
      if (this.waterSplashes.length >= 180) this.waterSplashes.shift();
      const spread = (Math.random() - 0.5) * 1.48;
      const spd = (115 + Math.random() * 215) * this.d * boost;
      const angle = -Math.PI * 0.5 + spread;
      this.waterSplashes.push({
        x: hx + (Math.random() - 0.5) * 18 * this.d,
        y: hgy - 1.5 * this.d,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - (35 + Math.random() * 55) * this.d,
        r: (1.8 + Math.random() * 2.8) * this.d,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.5,
        color: palette[i % palette.length],
      });
    }
    for (let p = 0; p < Math.min(12, Math.floor(count * 0.35)); p++) {
      if (this.puffs.length >= 340) break;
      this.puffs.push({
        x: hx + (Math.random() - 0.5) * 20 * this.d,
        y: hgy - 2 * this.d,
        vx: (Math.random() - 0.5) * 115 * this.d * boost,
        vy: -(48 + Math.random() * 88) * this.d * boost,
        maxLife: 0.38 + Math.random() * 0.28,
        r: (2.2 + Math.random() * 2.4) * this.d,
        big: false,
        life: 0,
      });
    }
  }

  private trySplashSnowmanInHole(impactVy: number): boolean {
    if (
      !this.snowmanOn ||
      !this.elvesOn ||
      this.snowmanSinking ||
      this.collapsed ||
      this.standingUp ||
      this.snowmanScale < 0.35
    ) {
      return false;
    }
    const sx = this.snowmanX;
    const hitHalfW = Math.max(32 * this.d, 28 * this.d * Math.max(0.8, this.snowmanSize));
    let hitX: number | null = null;
    let startledElf: ElfActor | null = null;
    for (const e of this.elves) {
      if (e.mode === 3 && e.phase === 1 && e.fishHoleX !== undefined && (e.fishOpenProg ?? 0) >= 0.35) {
        if (Math.abs(sx - e.fishHoleX) <= hitHalfW) {
          hitX = e.fishHoleX;
          startledElf = e;
          break;
        }
      }
    }
    if (hitX === null) {
      for (const fh of this.frozenHoles) {
        if (fh.life / fh.maxLife < 0.72 && Math.abs(sx - fh.x) <= Math.max(28 * this.d, fh.rx * 1.45)) {
          hitX = fh.x;
          fh.ripple = 0.01;
          fh.life = Math.min(fh.life, fh.maxLife * 0.12);
          break;
        }
      }
    }
    if (hitX === null) return false;

    const hgy = this.h - 4 * this.d - this.pileAt(hitX);
    const boost = Math.max(0.95, Math.min(1.55, 0.85 + impactVy / (420 * this.d)));
    this.snowmanSinking = true;
    this.snowmanSinkP = 0;
    this.snowmanSinkHoleX = hitX;
    this.snowmanX = hitX;
    this.snowmanY = hgy;
    this.snowmanVx = 0;
    this.snowmanJumpY = 0;
    this.snowmanJumpVy = 0;
    this.breakOnLand = false;
    this.rollAngle = 0;
    this.wobbleA = 0;
    this.wobbleV = 0;
    this.draggingSnowman = false;

    if (startledElf) {
      startledElf.fishRipple = 0.01;
      startledElf.jumpVy = Math.max(startledElf.jumpVy ?? 0, 175 * this.d);
      this.emitFunPopups(startledElf.x, hgy - 38 * this.d * startledElf.size, 4, false);
    }
    this.emitHoleWaterSplash(hitX, hgy, Math.round(36 * boost), boost);
    this.emitFunPopups(hitX, hgy - 28 * this.d, 5, false);
    return true;
  }

  private handleElfSnowmanLand(m: ElfSnowman, impactVy: number): boolean {
    if (this.tryMergeElfSnowmanWithOthers(m)) {
      return true;
    }
    const snowGroundY = this.h - 4 * this.d - this.pileAt(m.x);
    const giftTop = this.giftSurfaceYAt(m.x);
    if (giftTop !== null) {
      m.breakOnLand = false;
      m.y = Math.min(snowGroundY, giftTop);
      m.vx = 0;
      if (impactVy > 150 * this.d) {
        m.jumpVy = impactVy * 0.22;
        this.emitSnowBurstAt(m.x, m.y - 4 * this.d, 5, 42 * this.d);
      } else {
        m.jumpVy = 0;
      }
      return false;
    }
    // Check drop into open fishing hole (zero screen shake)
    const hitHalfW = Math.max(30 * this.d, 26 * this.d * Math.max(0.8, this.snowmanSize));
    let hitX: number | null = null;
    let startledElf: ElfActor | null = null;
    for (const e of this.elves) {
      if (e.mode === 3 && e.phase === 1 && e.fishHoleX !== undefined && (e.fishOpenProg ?? 0) >= 0.35) {
        if (Math.abs(m.x - e.fishHoleX) <= hitHalfW) {
          hitX = e.fishHoleX;
          startledElf = e;
          break;
        }
      }
    }
    if (hitX === null) {
      for (const fh of this.frozenHoles) {
        if (fh.life / fh.maxLife < 0.72 && Math.abs(m.x - fh.x) <= Math.max(28 * this.d, fh.rx * 1.45)) {
          hitX = fh.x;
          fh.ripple = 0.01;
          fh.life = Math.min(fh.life, fh.maxLife * 0.12);
          break;
        }
      }
    }
    if (hitX !== null) {
      const hgy = this.h - 4 * this.d - this.pileAt(hitX);
      const boost = Math.max(0.9, Math.min(1.45, 0.85 + impactVy / (420 * this.d)));
      if (startledElf) {
        startledElf.fishRipple = 0.01;
        startledElf.jumpVy = Math.max(startledElf.jumpVy ?? 0, 175 * this.d);
        this.emitFunPopups(startledElf.x, hgy - 38 * this.d * startledElf.size, 4, false);
      }
      this.emitHoleWaterSplash(hitX, hgy, Math.round(32 * boost), boost);
      this.emitFunPopups(hitX, hgy - 28 * this.d, 4, false);
      const idx = this.elfSnowmen.indexOf(m);
      if (idx >= 0) this.elfSnowmen.splice(idx, 1);
      return true;
    }
    // Check drop onto active campfire -> immediate melt
    const fireHalfW = Math.max(28 * this.d, 22 * this.d * Math.max(0.8, this.snowmanSize));
    for (const cf of this.campfires) {
      const hot = cf.state === 'burning' || (cf.state === 'dying' && cf.burnLevel > 0.2);
      if (hot && Math.abs(m.x - cf.x) <= fireHalfW) {
        m.x = cf.x;
        m.y = snowGroundY;
        m.breakOnLand = false;
        m.endMode = 1;
        m.endProg = 0.25;
        m.vx = 0;
        this.emitSnowBurstAt(cf.x, snowGroundY - 22 * this.d, 10, 62 * this.d);
        return false;
      }
    }
    m.y = snowGroundY;
    if (m.breakOnLand) {
      m.breakOnLand = false;
      m.jumpVy = 0;
      m.vx = 0;
      this.collapseElfSnowman(m, impactVy, 0);
      this.burst(m.x, snowGroundY - 22 * this.d);
      return false;
    }
    if (impactVy > 150 * this.d) {
      m.jumpVy = impactVy * 0.24;
      this.emitSnowBurstAt(m.x, snowGroundY - 4 * this.d, 5, 44 * this.d);
    } else {
      m.jumpVy = 0;
    }
    return false;
  }

  private tryMeltSnowmanOnFire(): boolean {
    if (
      !this.snowmanOn ||
      !this.elvesOn ||
      this.snowmanSinking ||
      this.snowmanMelted ||
      this.snowmanScale < 0.35
    ) {
      return false;
    }
    const sx = this.snowmanX;
    let hitFire: Campfire | null = null;
    const hitHalfW = Math.max(30 * this.d, 24 * this.d * Math.max(0.8, this.snowmanSize));
    for (const cf of this.campfires) {
      const hot = cf.state === 'burning' || (cf.state === 'dying' && cf.burnLevel > 0.2);
      if (!hot) continue;
      if (Math.abs(sx - cf.x) <= hitHalfW) {
        hitFire = cf;
        break;
      }
    }
    if (!hitFire) return false;

    const cgy = this.h - 4 * this.d - this.pileAt(hitFire.x);
    this.snowmanMelted = true;
    this.snowmanMeltedTimer = 0;
    this.snowmanMeltedX = hitFire.x;
    this.snowmanMeltedY = cgy;
    this.snowmanMeltedFireX = hitFire.x;
    this.snowmanX = hitFire.x;
    this.snowmanY = cgy;
    this.snowmanVx = 0;
    this.snowmanJumpY = 0;
    this.snowmanJumpVy = 0;
    this.breakOnLand = false;
    this.rollAngle = 0;
    this.wobbleA = 0;
    this.wobbleV = 0;
    this.collapsed = false;
    this.standingUp = false;
    this.snowmanScale = 0;
    this.draggingSnowman = false;
    hitFire.flare = Math.min(1, hitFire.flare + 0.45);

    // Big burst of warm white steam puffs as the snowman vanishes into the fire
    for (let i = 0; i < 20; i++) {
      if (this.puffs.length >= 340) break;
      this.puffs.push({
        x: hitFire.x + (Math.random() - 0.5) * 28 * this.d,
        y: cgy - (6 + Math.random() * 24) * this.d,
        vx: (Math.random() - 0.5) * 42 * this.d,
        vy: -(38 + Math.random() * 68) * this.d,
        maxLife: 0.75 + Math.random() * 0.65,
        r: (3.2 + Math.random() * 3.8) * this.d,
        big: true,
        life: 0,
      });
    }
    // Startle nearby elves sitting around the campfire
    for (const e of this.elves) {
      if (e.mode === 4 && e.campFireId === hitFire.id) {
        e.jumpVy = Math.max(e.jumpVy ?? 0, 145 * this.d);
      }
    }
    this.emitFunPopups(hitFire.x, cgy - 34 * this.d, 5, false);
    return true;
  }

  private trySlideSnowmanOnRink(impactVy: number, fromDrop = false): boolean {
    if (
      !this.snowmanOn ||
      !this.elvesOn ||
      this.snowmanSinking ||
      this.snowmanMelted ||
      this.collapsed ||
      this.standingUp ||
      this.snowmanScale < 0.35
    ) {
      return false;
    }
    const sx = this.snowmanX;
    const hitRink = this.skatingRinks.find(
      (rk) => rk.openProg > 0.35 && Math.abs(sx - rk.x) <= rk.rx * 0.96
    );
    if (!hitRink) return false;
    if (!fromDrop && Math.abs(this.snowmanIceSlideVx) > 22 * this.d && this.snowmanIceRinkId === hitRink.id) {
      return true;
    }
    if (!fromDrop && impactVy < 90 * this.d) return false;

    const dir = sx < hitRink.x ? 1 : sx > hitRink.x ? -1 : Math.random() < 0.5 ? 1 : -1;
    const boost = Math.max(0.85, Math.min(1.5, 0.9 + impactVy / (380 * this.d)));
    this.snowmanIceRinkId = hitRink.id;
    this.snowmanIceSlideVx = dir * (135 + Math.random() * 45) * this.d * boost;
    this.snowmanIceSpin = 0.01;
    this.snowmanIceTrackAcc = 0;
    const hgy = this.h - 4 * this.d - this.pileAt(sx);
    this.emitSnowBurstAt(sx, hgy - 2 * this.d, 10, 72 * this.d);
    this.emitFunPopups(sx, hgy - 34 * this.d * Math.max(0.7, this.snowmanSize), 3, true);
    for (const e of this.elves) {
      if (e.mode === 5 && e.skateRinkId === hitRink.id && e.phase === 1) {
        if (Math.abs(e.x - sx) < 58 * this.d) {
          e.jumpVy = Math.max(e.jumpVy ?? 0, 155 * this.d);
          e.skateDir = e.x < sx ? -1 : 1;
          e.skateVx = e.skateDir * 92 * this.d * this.elfSpeed;
          this.emitFunPopups(e.x, hgy - 38 * this.d * e.size, 2, false);
        }
      }
    }
    return true;
  }

  private emitSnowmanCollapseDebris(sx: number, gy: number, sc: number, impactSpeed = 0, dirHint = 0) {
    if (this.w <= 0) return;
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

  private tryMergeMainSnowmanWithElf(): boolean {
    if (!this.snowmanOn || this.collapsed || this.standingUp || this.snowmanSinking || this.snowmanMelted || this.snowmanScale < 0.35) {
      return false;
    }
    const baseHitW = 46 * this.d * this.snowmanSize;
    for (let i = this.elfSnowmen.length - 1; i >= 0; i--) {
      const m = this.elfSnowmen[i];
      if (m.endMode !== 0 || m.collapsed || m.standingUp) continue;
      const hitW = baseHitW * Math.max(1, Math.max(this.snowmanGiantScale, m.giantScale ?? 1) * 0.85);
      if (Math.abs(m.x - this.snowmanX) <= hitW) {
        const addedLevels = 1 + (m.giantLevel ?? 0);
        this.elfSnowmen.splice(i, 1);
        this.snowmanGiantLevel = Math.min(3, this.snowmanGiantLevel + addedLevels);
        this.snowmanGiantTargetScale = Math.min(2.15, 1.48 + 0.24 * this.snowmanGiantLevel);
        this.snowmanGiantTimer = 10.0;
        this.snowmanStressCrack = 0;
        this.wobbleV = (Math.random() < 0.5 ? 1 : -1) * 160;
        this.snowmanJumpY = 0;
        this.snowmanJumpVy = 0;
        this.breakOnLand = false;
        this.emitSnowBurstAt(this.snowmanX, this.snowmanY - 34 * this.d * this.snowmanSize, 22, 118 * this.d);
        this.emitFunPopups(this.snowmanX, this.snowmanY - 58 * this.d * this.snowmanSize * this.snowmanGiantTargetScale, 6, true);
        this.audio.playSnowThump(true);
        this.vibratePattern([26, 20, 32]);
        return true;
      }
    }
    return false;
  }

  private tryMergeElfSnowmanWithOthers(m: ElfSnowman): boolean {
    if (!this.snowmanOn || m.endMode !== 0 || m.collapsed || m.standingUp) return false;
    const baseHitW = 46 * this.d * this.snowmanSize;
    // 1. Check dropping onto the main snowman
    if (!this.collapsed && !this.standingUp && !this.snowmanSinking && !this.snowmanMelted && this.snowmanScale >= 0.35) {
      const mainHitW = baseHitW * Math.max(1, Math.max(m.giantScale ?? 1, this.snowmanGiantScale) * 0.85);
      if (Math.abs(m.x - this.snowmanX) <= mainHitW) {
        const idx = this.elfSnowmen.indexOf(m);
        if (idx >= 0) this.elfSnowmen.splice(idx, 1);
        const addedLevels = 1 + (m.giantLevel ?? 0);
        this.snowmanGiantLevel = Math.min(3, this.snowmanGiantLevel + addedLevels);
        this.snowmanGiantTargetScale = Math.min(2.15, 1.48 + 0.24 * this.snowmanGiantLevel);
        this.snowmanGiantTimer = 10.0;
        this.snowmanStressCrack = 0;
        this.wobbleV = (Math.random() < 0.5 ? 1 : -1) * 160;
        this.emitSnowBurstAt(this.snowmanX, this.snowmanY - 34 * this.d * this.snowmanSize, 22, 118 * this.d);
        this.emitFunPopups(this.snowmanX, this.snowmanY - 58 * this.d * this.snowmanSize * this.snowmanGiantTargetScale, 6, true);
        this.audio.playSnowThump(true);
        this.vibratePattern([26, 20, 32]);
        return true;
      }
    }
    // 2. Check dropping onto another elf-built snowman
    for (let i = this.elfSnowmen.length - 1; i >= 0; i--) {
      const target = this.elfSnowmen[i];
      if (target === m || target.endMode !== 0 || target.collapsed || target.standingUp) continue;
      const targetHitW = baseHitW * Math.max(1, Math.max(m.giantScale ?? 1, target.giantScale ?? 1) * 0.85);
      if (Math.abs(m.x - target.x) <= targetHitW) {
        const idx = this.elfSnowmen.indexOf(m);
        if (idx >= 0) this.elfSnowmen.splice(idx, 1);
        const addedLevels = 1 + (m.giantLevel ?? 0);
        target.giantLevel = Math.min(3, (target.giantLevel ?? 0) + addedLevels);
        target.giantTargetScale = Math.min(2.15, 1.48 + 0.24 * target.giantLevel);
        target.giantTimer = 10.0;
        target.stressCrack = 0;
        target.life = 0; // keep alive for full 10s giant countdown
        target.lean = (Math.random() < 0.5 ? 1 : -1) * 10;
        const gy = target.y ?? (this.h - 4 * this.d - this.pileAt(target.x));
        this.emitSnowBurstAt(target.x, gy - 34 * this.d * this.snowmanSize, 22, 118 * this.d);
        this.emitFunPopups(target.x, gy - 58 * this.d * this.snowmanSize * target.giantTargetScale, 6, true);
        this.audio.playSnowThump(true);
        this.vibratePattern([26, 20, 32]);
        return true;
      }
    }
    return false;
  }

  private collapseSnowman(impactSpeed = 0, dirHint = 0) {
    const giantMul = Math.max(1, this.snowmanGiantScale);
    this.collapsed = true;
    this.standingUp = false;
    this.collapseP = 0;
    this.collapseWait = 0;
    this.snowmanGiantLevel = 0;
    this.snowmanGiantScale = 1;
    this.snowmanGiantTargetScale = 1;
    this.snowmanGiantTimer = 0;
    this.snowmanStressCrack = 0;
    if (this.snowmanOn && this.w > 0) {
      this.emitSnowmanCollapseDebris(
        this.snowmanX,
        this.snowmanY,
        Math.max(0.5, this.snowmanScale * this.snowmanSize * giantMul),
        Math.max(impactSpeed, giantMul > 1.2 ? 320 * this.d : 0),
        dirHint
      );
      if (giantMul > 1.2) {
        this.emitSnowBurstAt(this.snowmanX, this.snowmanY - 36 * this.d * this.snowmanSize, 28, 138 * this.d);
        this.audio.playSnowThump(true);
        this.vibratePattern([38, 22, 28]);
      }
    }
  }

  private collapseElfSnowman(m: ElfSnowman, impactSpeed = 0, dirHint = 0) {
    const giantMul = Math.max(1, m.giantScale ?? 1);
    m.collapsed = true;
    m.standingUp = false;
    m.collapseP = 0;
    m.collapseWait = 0;
    m.breakOnLand = false;
    m.vx = 0;
    m.lean = 0;
    m.giantLevel = 0;
    m.giantScale = 1;
    m.giantTargetScale = 1;
    m.giantTimer = 0;
    m.stressCrack = 0;
    if (this.snowmanOn && this.w > 0) {
      const gy = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
      this.emitSnowmanCollapseDebris(
        m.x,
        gy,
        Math.max(0.5, this.snowmanSize * giantMul),
        Math.max(impactSpeed, giantMul > 1.2 ? 320 * this.d : 0),
        dirHint
      );
      if (giantMul > 1.2) {
        this.emitSnowBurstAt(m.x, gy - 36 * this.d * this.snowmanSize, 28, 138 * this.d);
        this.audio.playSnowThump(true);
        this.vibratePattern([38, 22, 28]);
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
      const themedFw = this.pickThemedFirework();
      const style = themedFw.style;
      const pal: [string, string] = [themedFw.primary, themedFw.secondary];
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
    if (this.bellSoundOn) {
      this.audio.playBell(this.bellSound, true);
    }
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
      this.elfSnowmen.some((m) => {
        const my = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
        return (
          m.endMode === 0 &&
          m.collapsed &&
          (m.collapseP ?? 0) >= 0.7 &&
          Math.abs(x - m.x) < 48 * this.d * this.snowmanSize &&
          y > my - 22 * this.d * this.snowmanSize &&
          y < my + 8 * this.d
        );
      })
    ) {
      for (const m of this.elfSnowmen) {
        const my = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
        if (
          m.endMode === 0 &&
          m.collapsed &&
          (m.collapseP ?? 0) >= 0.7 &&
          Math.abs(x - m.x) < 48 * this.d * this.snowmanSize &&
          y > my - 22 * this.d * this.snowmanSize &&
          y < my + 8 * this.d
        ) {
          m.collapsed = false;
          m.standingUp = true;
          m.collapseWait = 0;
          m.vx = 0;
          m.lean = 0;
          break;
        }
      }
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

    // If tapping a sled duo elf, trigger a joyful sled bump hop & cheer!
    if (e.mode === 7) {
      const pax =
        e.sledRole === 'passenger'
          ? e
          : this.elves.find((o) => o.mode === 7 && o.sledRole === 'passenger');
      if (pax) {
        pax.sledJumpVy = Math.max(pax.sledJumpVy ?? 0, 185 * this.d);
        pax.sledBumpCd = 1.2;
        const pgy = this.h - 4 * this.d - this.pileAt(pax.x);
        this.emitSnowBurstAt(pax.x, pgy - 6 * this.d, 12, 92 * this.d);
        this.emitFunPopups(pax.x, pgy - 42 * this.d * pax.size, 6, true);
      }
      this.audio.playElfGiggle();
      this.vibratePattern([24, 18, 22]);
      return;
    }

    // If tapping a skiing elf, trigger a playful alpine trick jump!
    if (e.mode === 8) {
      e.skiSubPhase = 'jump';
      e.skiTimer = 0;
      e.jumpVy = Math.max(e.jumpVy ?? 0, 215 * this.d);
      e.flipTimer = 0.52;
      e.skiBumpCd = 1.4;
      this.emitSnowBurstAt(e.x, gy - 4 * this.d, 12, 96 * this.d);
      this.emitFunPopups(e.x, gy - 40 * this.d * e.size, 5, true);
      this.audio.playElfGiggle();
      this.vibratePattern([24, 18, 22]);
      return;
    }

    // If tapping a skating elf, trigger an immediate joyful bonus pirouette spin!
    if (e.mode === 5 && e.phase === 1 && e.skateSubPhase !== 'lace' && e.skateSubPhase !== 'depart') {
      e.skateSubPhase = 'spin';
      e.skateTimer = 0;
      e.skateSpinPhase = 0;
      e.skateHasSkates = true;
      e.skateVx = (e.skateVx ?? 0) * 0.25;
      e.jumpVy = 195 * this.d;
      this.emitSnowBurstAt(e.x, gy - 4 * this.d, 12, 82 * this.d);
      this.emitFunPopups(e.x, gy - 40 * this.d * e.size, 5, true);
      this.audio.playElfGiggle();
      this.vibratePattern([24, 18, 22]);
      return;
    }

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
        e.buildStyle = this.pickElfSnowmanStyle();
        e.buildImpactStep = 0;
        e.buildBaseTargetX = e.x;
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
    this.plowPassCount += 1;
    this.plowRemoveSnowman = this.plowPassCount >= 3 && Math.random() < 0.5;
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

  private snowSlopeAt(x: number, span: number): number {
    const s = Math.max(4 * this.d, span);
    const y1 = this.h - 4 * this.d - this.pileAt(x - s);
    const y2 = this.h - 4 * this.d - this.pileAt(x + s);
    return Math.max(-0.42, Math.min(0.42, Math.atan2(y2 - y1, s * 2)));
  }

  public startElfVisit() {
    if (this.w === 0 || this.elves.length > 0) return;
    let count =
      this.elfCount === 0
        ? 1 + Math.floor(Math.random() * 2)
        : Math.max(1, Math.min(6, this.elfCount));
    const center = this.w * (0.32 + Math.random() * 0.36);
    const canPush = this.isSnowmanStanding() && !this.draggingSnowman && this.snowmanJumpY < 4 * this.d;
    const isNight = this.nightF > 0.45;
    let baseMode: number;
    if (this.elfMode === 0) baseMode = 0;
    else if (this.elfMode === 1) baseMode = 1;
    else if (this.elfMode === 2) baseMode = canPush ? 2 : 0;
    else if (this.elfMode === 4) baseMode = 3;
    else if (this.elfMode === 5) baseMode = 4;
    else if (this.elfMode === 6) baseMode = 5;
    else if (this.elfMode === 7) baseMode = 6;
    else if (this.elfMode === 8) baseMode = 7;
    else if (this.elfMode === 9) baseMode = 8;
    else {
      const pool: number[] = canPush ? [0, 1, 2, 3, 5, 6, 7, 8] : [0, 1, 3, 5, 6, 7, 8];
      if (isNight) pool.push(4);
      baseMode = pool[Math.floor(Math.random() * pool.length)];
    }

    // Campfire gathering: randomly 1..4 elves (solo allowed!) when elf_count is auto
    if (baseMode === 4 && this.elfCount === 0) {
      count = 1 + Math.floor(Math.random() * 4);
    } else if (baseMode === 3 && this.elfCount === 0) {
      // Ice fishing: randomly 1..3 elves (solo, pair, or trio)
      count = 1 + Math.floor(Math.random() * 3);
    } else if (baseMode === 5 && this.elfCount === 0) {
      // Ice skating: randomly 1..4 elves (solo, duo, trio, quartet)
      count = 1 + Math.floor(Math.random() * 4);
    } else if (baseMode === 6) {
      // Two-team snowball fight: 2v2 or 3v3 in auto mode, always >= 2 elves
      count = this.elfCount === 0 ? (Math.random() < 0.5 ? 4 : 6) : Math.max(2, Math.min(6, this.elfCount));
    } else if (baseMode === 7) {
      // Duo sledding: always exactly 2 elves (passenger + puller)
      count = 2;
    } else if (baseMode === 8) {
      // Alpine / cross-country skiing: 1..2 in auto mode, clamped 1..4 otherwise
      count = this.elfCount === 0 ? 1 + Math.floor(Math.random() * 2) : Math.max(1, Math.min(4, this.elfCount));
    }

    let campfireId = 0;
    const fireMinX = Math.min(this.w * 0.45, 62 * this.d);
    const fireX = Math.max(
      fireMinX,
      Math.min(this.w - fireMinX, this.w * (0.14 + Math.random() * 0.72))
    );
    const campStayDur = 8.5 + Math.random() * 3.5;
    if (baseMode === 4) {
      if (this.campfires.length >= 2) this.campfires.shift();
      campfireId = this.nextCampfireId++;
      this.campfires.push({
        id: campfireId,
        x: fireX,
        stones: 0,
        logs: 0,
        state: 'build',
        burnLevel: 0,
        life: 0,
        maxDyingLife: 14,
        flare: 0,
        emberAcc: 0,
        smokeAcc: 0,
        seed: Math.random() * 6.28,
        size: Math.max(0.75, Math.min(1.35, this.elfScale)),
      });
    }

    let rinkId = 0;
    let rinkX = center;
    let rinkRx = 92 * this.d;
    if (baseMode === 5) {
      const baseHalfW =
        count === 1
          ? (60 + Math.random() * 18) * this.d
          : count === 2
            ? (88 + Math.random() * 24) * this.d
            : (110 + Math.random() * 28) * this.d;
      rinkRx = Math.min(this.w * 0.44, Math.max(54 * this.d, baseHalfW));
      const minRx = rinkRx + 18 * this.d;
      rinkX =
        this.w <= minRx * 2
          ? this.w * 0.5
          : minRx + Math.random() * (this.w - minRx * 2);
      if (this.skatingRinks.length >= 2) this.skatingRinks.shift();
      rinkId = this.nextRinkId++;
      this.skatingRinks.push({
        id: rinkId,
        x: rinkX,
        rx: rinkRx,
        ry: Math.max(7.5 * this.d, Math.min(13.5 * this.d, rinkRx * 0.085)),
        openProg: 0,
        state: 'active',
        life: 0,
        maxCoverLife: 14,
        seed: Math.random() * 6.28,
        size: Math.max(0.75, Math.min(1.35, this.elfScale)),
      });
    }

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
    // Random arrival formation: 0 = all from left, 1 = all from right, 2 = mixed/random sides
    const formation = Math.floor(Math.random() * 3);
    const fishAnchor = this.w * (0.13 + Math.random() * 0.74);
    let campLeftRank = 0;
    let campRightRank = 0;
    const sharedBuildStyle = baseMode === 1 ? this.pickElfSnowmanStyle() : 0;
    const stepX = Math.min(
      baseMode === 3 ? 76 * this.d : 56 * this.d,
      Math.max(26 * this.d, (this.w - 84 * this.d) / Math.max(1, count))
    );
    const leftTeamCount = baseMode === 6 ? Math.ceil(count / 2) : 0;
    const rightTeamCount = baseMode === 6 ? count - leftTeamCount : 0;
    const battleDur = 14.5 + Math.random() * 3.0;
    const wallBaseScale = Math.max(0.75, Math.min(1.25, this.elfScale));
    if (baseMode === 6) {
      for (const teamId of [0, 1]) {
        const wx = Math.max(
          42 * this.d,
          Math.min(this.w - 42 * this.d, teamId === 0 ? this.w * 0.34 : this.w * 0.66)
        );
        const existing = this.battleWalls.find((w) => w.team === teamId);
        if (existing) {
          existing.x = wx;
          existing.hp = 0.08;
          existing.width = 24 * this.d * wallBaseScale;
          existing.height = 24 * this.d * wallBaseScale;
          existing.hitFlash = 0;
          existing.fade = 1;
        } else {
          this.battleWalls.push({
            team: teamId,
            x: wx,
            hp: 0.08,
            width: 24 * this.d * wallBaseScale,
            height: 24 * this.d * wallBaseScale,
            hitFlash: 0,
            seed: Math.random() * 20,
            fade: 1,
          });
        }
      }
    }
    const sledDir = Math.random() < 0.5 ? 1 : -1;
    const sledSharedSize = this.elfScale * (0.94 + Math.random() * 0.14);
    const skiDir = Math.random() < 0.5 ? 1 : -1;
    for (let k = 0; k < count; k++) {
      const style = stylePool[k % stylePool.length];
      const mode =
        baseMode === 8
          ? 8
          : baseMode === 7
            ? 7
            : baseMode === 6
              ? 6
              : baseMode === 5
                ? 5
                : baseMode === 4
                  ? 4
                  : baseMode === 2
                    ? 2
                    : baseMode === 3
                      ? 3
                      : count === 2 && baseMode === 1
                        ? 1
                        : this.elfMode === 0
                          ? 0
                          : this.elfMode === 1
                            ? 1
                            : this.elfMode === 4
                              ? 3
                              : Math.floor(Math.random() * 2);

      const size = mode === 7 ? sledSharedSize : this.elfScale * (0.88 + Math.random() * 0.24);
      let target: number;
      let enterDir: number;
      let workDir: number;
      let exitDir: number;
      let pushDir = k % 2 === 0 ? firstPushDir : -firstPushDir;
      let campSide = 1;
      let skateSide = -1;
      let team = 0;

      if (mode === 7) {
        enterDir = sledDir;
        workDir = sledDir;
        exitDir = sledDir;
        target = sledDir > 0 ? this.w + 95 * this.d * size : -95 * this.d * size;
      } else if (mode === 8) {
        enterDir = skiDir;
        workDir = skiDir;
        exitDir = skiDir;
        target = skiDir > 0 ? this.w + 95 * this.d * size : -95 * this.d * size;
      } else if (mode === 6) {
        const isLeft = k < leftTeamCount;
        team = isLeft ? 0 : 1;
        const tIdx = isLeft ? k : k - leftTeamCount;
        const tSize = isLeft ? leftTeamCount : rightTeamCount;
        const frac = tSize === 1 ? 0.5 : tIdx / (tSize - 1);
        if (isLeft) {
          enterDir = 1;
          workDir = 1;
          exitDir = -1;
          target = this.w * (0.10 + frac * 0.20) + (Math.random() - 0.5) * 8 * this.d;
        } else {
          enterDir = -1;
          workDir = -1;
          exitDir = 1;
          target = this.w * (0.70 + frac * 0.20) + (Math.random() - 0.5) * 8 * this.d;
        }
        target = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, target));
      } else if (mode === 5) {
        if (formation === 0) enterDir = 1;
        else if (formation === 1) enterDir = -1;
        else enterDir = k % 2 === 0 ? 1 : -1;
        skateSide = -enterDir;
        target = Math.max(
          26 * this.d,
          Math.min(this.w - 26 * this.d, rinkX + skateSide * (rinkRx * (0.86 - Math.min(0.28, k * 0.1))))
        );
        workDir = -skateSide;
        exitDir = Math.random() < 0.5 ? skateSide : -skateSide;
      } else if (mode === 4) {
        // Choose arrival side from random formation (all left, all right, or mixed)
        if (formation === 0) enterDir = 1;
        else if (formation === 1) enterDir = -1;
        else if (count === 2 && k === 1) enterDir = Math.random() < 0.5 ? 1 : -1;
        else enterDir = Math.random() < 0.5 ? 1 : -1;

        // Place elves comfortably near fireX; avoid squeezing behind the edge if fireX is near a wall
        if (fireX < 92 * this.d) campSide = 1;
        else if (fireX > this.w - 92 * this.d) campSide = -1;
        else if (formation === 2) campSide = -enterDir;
        else campSide = k % 2 === 0 ? -enterDir : enterDir;

        const rank = campSide < 0 ? campLeftRank++ : campRightRank++;
        const dist = (29 + rank * 21 + Math.random() * 4) * this.d * Math.max(0.8, size);
        target = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, fireX + campSide * dist));
        workDir = fireX >= target ? 1 : -1;
        exitDir = campSide;
      } else if (mode === 2) {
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
      } else if (mode === 3) {
        if (formation === 0) enterDir = 1;
        else if (formation === 1) enterDir = -1;
        else enterDir = Math.random() < 0.5 ? 1 : -1;
        const groupSpan = (count - 1) * stepX;
        const clampedCenter = Math.max(
          48 * this.d + groupSpan * 0.5,
          Math.min(this.w - 48 * this.d - groupSpan * 0.5, fishAnchor)
        );
        const jitter = count === 1 ? 0 : (Math.random() - 0.5) * 14 * this.d;
        target = Math.max(
          46 * this.d,
          Math.min(this.w - 46 * this.d, clampedCenter + (k - (count - 1) * 0.5) * stepX + jitter)
        );
        // Ensure hole in front of elf stays comfortably inside the viewport
        workDir = target > this.w * 0.66 ? -1 : target < this.w * 0.34 ? 1 : enterDir;
        exitDir = -workDir;
      } else {
        enterDir = Math.random() < 0.5 ? 1 : -1;
        const rawCenter = count > 2 ? this.w * 0.5 : center;
        target = Math.max(
          46 * this.d,
          Math.min(this.w - 46 * this.d, rawCenter + (k - (count - 1) * 0.5) * stepX)
        );
        workDir = enterDir;
        exitDir = enterDir;
      }
      const stagger =
        mode === 4 || mode === 3 || mode === 5 || mode === 6
          ? (mode === 6 ? (team === 0 ? k : k - leftTeamCount) : k) * 20 * this.d + Math.random() * 20 * this.d
          : mode === 8
            ? k * 92 * this.d * size + Math.random() * 18 * this.d
            : 0;
      const baseStartX =
        enterDir > 0 ? -75 * this.d * size - stagger : this.w + 75 * this.d * size + stagger;
      const startX =
        mode === 7 && k === 1
          ? baseStartX + enterDir * 44 * this.d * size
          : baseStartX;
      const holeX = Math.max(
        28 * this.d,
        Math.min(this.w - 28 * this.d, target + workDir * 28 * this.d * size)
      );
      this.elves.push({
        x: startX,
        targetX: target,
        dir: enterDir,
        workDir,
        exitDir,
        size,
        style,
        mode,
        phase: mode === 7 || mode === 8 ? 1 : 0,
        fishSubPhase: mode === 3 ? 'drill' : undefined,
        fishHoleX: mode === 3 ? holeX : undefined,
        fishTimer: 0,
        fishWaitDur: mode === 3 ? 2.8 + Math.random() * 2.4 : undefined,
        fishCatchKind: mode === 3 ? Math.floor(Math.random() * 5) : undefined,
        fishOpenProg: 0,
        fishRipple: 0,
        fishCatchShown: false,
        fishDropAcc: 0,
        fishManualBite: false,
        fishBreakthrough: false,
        campSubPhase: mode === 4 ? 'stones' : undefined,
        campTimer: 0,
        campRoast: mode === 4 ? (count === 1 || k === 1 || (k > 1 && Math.random() < 0.45)) : false,
        campStayDur: mode === 4 ? campStayDur + Math.random() * 1.4 : undefined,
        campSide: mode === 4 ? campSide : undefined,
        campLogDropped: false,
        campIndex: mode === 4 ? k : undefined,
        campFireId: mode === 4 ? campfireId : undefined,
        campStoneAcc: 0,
        campWoodTrips: mode === 4 ? (count === 1 ? 2 : count === 2 ? 1 : 0) : 0,
        campFetchOut: false,
        campSeatX: mode === 4 ? target : undefined,
        skateSubPhase: mode === 5 ? 'lace' : undefined,
        skateTimer: 0,
        skateStayDur: mode === 5 ? 11 + Math.random() * 5 : undefined,
        skateRinkId: mode === 5 ? rinkId : undefined,
        skateVx: 0,
        skateDir: workDir,
        skateHasSkates: false,
        skateTrackAcc: 0,
        skateChipAcc: 0,
        skateSpinPhase: 0,
        skateNextTrick: 1.9 + Math.random() * 2.1,
        skateFallDone: false,
        skatePartnerIdx: mode === 5 && count >= 2 && k < 2 ? (k === 0 ? 1 : 0) : undefined,
        skateSide: mode === 5 ? skateSide : undefined,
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
        buildStyle: mode === 1 ? (count === 2 && baseMode === 1 ? sharedBuildStyle : this.pickElfSnowmanStyle()) : undefined,
        buildImpactStep: 0,
        buildBaseTargetX: target,
        pushSubPhase: mode === 2 ? (k === 0 ? 'push' : 'wait') : undefined,
        pushDir: mode === 2 ? pushDir : undefined,
        pushSpeed: mode === 2 ? (14 + Math.random() * 26) * this.d * this.elfSpeed : undefined,
        pushDuration: mode === 2 ? 0.9 + Math.random() * 2.3 : undefined,
        pushWait: mode === 2 ? k : undefined,
        pushesLeft: mode === 2 ? (count === 1 ? (Math.random() < 0.7 ? 1 : 0) : 0) : undefined,
        iceReact: 'none',
        iceReactTimer: 0,
        iceReactDur: 0,
        iceRevengeShot: false,
        iceStartleMode: -1,
        team: mode === 6 ? team : undefined,
        battleDur: mode === 6 ? battleDur : undefined,
        battleSubPhase: mode === 6 ? 'fight' : undefined,
        battleAction:
          mode === 6 &&
          ((team === 0 && k === leftTeamCount - 1) || (team === 1 && k === leftTeamCount))
            ? 'build'
            : 'fight',
        battleTargetX: mode === 6 ? target : undefined,
        battleDuckTimer: 0,
        battleCycle: mode === 6 ? Math.random() * 0.45 : 0,
        battleCycleDur: mode === 6 ? 1.05 + Math.random() * 0.5 : 1.25,
        battleBallShot: false,
        battleHitTimer: 0,
        battleDodgeCooldown: mode === 6 ? 0.8 + Math.random() * 1.4 : 0,
        battleCheerTimer: 0,
        sledRole: mode === 7 ? (k === 0 ? 'passenger' : 'puller') : undefined,
        sledPhase: mode === 7 ? 'pull' : undefined,
        sledTimer: 0,
        sledVx: mode === 7 ? enterDir * 86 * this.d * this.elfSpeed : 0,
        sledPitch: 0,
        sledJumpY: 0,
        sledJumpVy: 0,
        sledTrackAcc: 0,
        sledPrevX: startX,
        sledPrevY: this.h - 4 * this.d - this.pileAt(startX),
        sledBumpCd: 1.6 + Math.random() * 1.2,
        sledPartnerIdx: mode === 7 ? (k === 0 ? 1 : 0) : undefined,
        sledLeapStartOffset: 44 * this.d * size,
        skiSubPhase: mode === 8 ? 'stride' : undefined,
        skiTimer: 0,
        skiVx: mode === 8 ? enterDir * (98 + Math.random() * 24) * this.d * this.elfSpeed : 0,
        skiPitch: 0,
        skiTrackAcc: 0,
        skiPrevX: startX,
        skiPrevY: this.h - 4 * this.d - this.pileAt(startX),
        skiPoleAcc: 0,
        skiBumpCd: 1.2 + Math.random() * 1.4,
        polePhase: Math.random() * Math.PI * 2,
        skiJumpSq: 0,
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
      this.teamBalls = [];
      this.battleWalls = [];
      this.elfSnowmen = [];
      this.frozenHoles = [];
      this.campfires = [];
      this.campEmbers = [];
      this.skatingRinks = [];
      this.skateTracks = [];
      this.snowTracks = [];
      this.snowSplats = [];
      this.splatParticles = [];
      return;
    }
    // Update skating rinks (freeze-in reveal & gentle snow dusting after elves leave)
    for (let ri = this.skatingRinks.length - 1; ri >= 0; ri--) {
      const rk = this.skatingRinks[ri];
      const hasElf = this.elves.some((el) => el.mode === 5 && el.skateRinkId === rk.id);
      if (hasElf) {
        rk.state = 'active';
        rk.openProg = Math.min(1, rk.openProg + dt * 1.45);
        rk.life = 0;
      } else {
        rk.state = 'cover';
        rk.life += dt;
        if (rk.life >= rk.maxCoverLife) {
          this.skatingRinks.splice(ri, 1);
        }
      }
    }
    // Fade carved skate blade tracks gently
    for (let ti = this.skateTracks.length - 1; ti >= 0; ti--) {
      const tr = this.skateTracks[ti];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        this.skateTracks.splice(ti, 1);
      }
    }
    // Fade parallel sled runner & ski tracks in the snow
    for (let ti = this.snowTracks.length - 1; ti >= 0; ti--) {
      const tr = this.snowTracks[ti];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        this.snowTracks.splice(ti, 1);
      }
    }
    // Update lingering frozen fishing holes slowly icing back over
    for (let hi = this.frozenHoles.length - 1; hi >= 0; hi--) {
      const fh = this.frozenHoles[hi];
      fh.life += dt;
      if (fh.ripple > 0) {
        fh.ripple += dt * 1.4;
        if (fh.ripple >= 1) fh.ripple = 0;
      }
      if (fh.life >= fh.maxLife) {
        this.frozenHoles.splice(hi, 1);
      }
    }
    // Update campfires (burning flames, embers, smoke, and cooling dying embers)
    for (let ci = this.campfires.length - 1; ci >= 0; ci--) {
      const cf = this.campfires[ci];
      const cgy = this.h - 4 * this.d - this.pileAt(cf.x);
      if (cf.flare > 0) cf.flare = Math.max(0, cf.flare - dt * 0.65);
      const hasActiveElf = this.elves.some((el) => el.mode === 4 && el.phase < 2 && el.campFireId === cf.id);
      if (cf.state === 'burning') {
        cf.burnLevel = Math.min(1, cf.burnLevel + dt * 1.45);
        if (!hasActiveElf) {
          cf.state = 'dying';
          cf.life = 0;
        }
      } else if (cf.state === 'build') {
        if (!hasActiveElf) {
          if (cf.logs > 0) {
            cf.state = 'dying';
            cf.life = cf.maxDyingLife * 0.5;
          } else {
            this.campfires.splice(ci, 1);
            continue;
          }
        }
      } else {
        cf.life += dt;
        const p = Math.min(1, cf.life / cf.maxDyingLife);
        cf.burnLevel = Math.max(0, (1 - p) * 0.45);
        if (cf.life >= cf.maxDyingLife) {
          this.campfires.splice(ci, 1);
          continue;
        }
      }
      const heat = cf.burnLevel * (1 + cf.flare * 0.65);
      if (heat > 0.08 && this.campEmbers.length < 120) {
        cf.emberAcc += dt * (cf.state === 'burning' ? 7.5 : 1.6) * heat;
        while (cf.emberAcc >= 1) {
          cf.emberAcc -= 1;
          this.campEmbers.push({
            x: cf.x + (Math.random() - 0.5) * 14 * this.d * cf.size,
            y: cgy - (8 + Math.random() * 8) * this.d * cf.size,
            vx: (Math.random() - 0.5) * 20 * this.d,
            vy: -(24 + Math.random() * 44) * this.d * (0.65 + 0.55 * heat),
            r: (1.0 + Math.random() * 1.2) * this.d,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.9,
            isSmoke: false,
            color: Math.random() < 0.35 ? '#FFF3B0' : Math.random() < 0.65 ? '#FFBA08' : '#F48C06',
          });
        }
        cf.smokeAcc += dt * (cf.state === 'burning' ? 2.8 : 2.1);
        while (cf.smokeAcc >= 1) {
          cf.smokeAcc -= 1;
          this.campEmbers.push({
            x: cf.x + (Math.random() - 0.5) * 8 * this.d * cf.size,
            y: cgy - 16 * this.d * cf.size,
            vx: (Math.random() - 0.5) * 10 * this.d + 6 * this.d,
            vy: -(16 + Math.random() * 18) * this.d,
            r: (4.5 + Math.random() * 4) * this.d * cf.size,
            life: 0,
            maxLife: 2.2 + Math.random() * 1.6,
            isSmoke: true,
            color: '#9BA8B4',
          });
        }
      }
    }
    for (let ei = this.campEmbers.length - 1; ei >= 0; ei--) {
      const em = this.campEmbers[ei];
      em.life += dt;
      if (em.life >= em.maxLife) {
        this.campEmbers.splice(ei, 1);
        continue;
      }
      if (em.isSmoke) {
        em.vx += Math.sin(this.t * 1.5 + em.y * 0.02) * 8 * this.d * dt;
        em.r += 4.5 * this.d * dt;
      } else {
        em.vx += Math.sin(this.t * 5 + em.life * 7) * 26 * this.d * dt;
      }
      em.x += em.vx * dt;
      em.y += em.vy * dt;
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
      e.battleHitTimer = Math.max(0, (e.battleHitTimer ?? 0) - dt);
      e.battleDodgeCooldown = Math.max(0, (e.battleDodgeCooldown ?? 0) - dt);
      e.battleDuckTimer = Math.max(0, (e.battleDuckTimer ?? 0) - dt);
      if (e.dragging) {
        e.wigglePhase = (e.wigglePhase ?? 0) + dt * 26;
        e.stridePhase = e.wigglePhase;
        continue;
      }
      if (e.mode !== 7 && ((e.jumpY ?? 0) > 0 || (e.jumpVy ?? 0) !== 0)) {
        e.jumpVy = (e.jumpVy ?? 0) - 720 * this.d * dt;
        e.jumpY = (e.jumpY ?? 0) + e.jumpVy * dt;
        if (e.jumpY <= 0) {
          e.jumpY = 0;
          e.jumpVy = 0;
          this.emitSnowBurstAt(e.x, this.h - 4 * this.d - this.pileAt(e.x), 5, 48 * this.d);
        }
      }

      // Falling stalactite hit reaction state machine (zero screen shake)
      const ir = e.iceReact ?? 'none';
      if (ir !== 'none') {
        e.iceReactTimer = (e.iceReactTimer ?? 0) + dt;
        const rt = e.iceReactTimer;
        const rd = e.iceReactDur ?? 2.0;
        const egy = this.h - 4 * this.d - this.pileAt(e.x);
        if (ir === 'dizzy') {
          if (rt >= rd) {
            e.iceReact = 'none';
            e.iceReactTimer = 0;
            this.emitFunPopups(e.x, egy - 38 * this.d * e.size, 2, true);
          }
          continue;
        } else if (ir === 'freeze') {
          if (rt >= rd) {
            // Shatter the ice cube into sparkling shards & snow puff
            e.iceReact = 'none';
            e.iceReactTimer = 0;
            this.emitSnowBurstAt(e.x, egy - 24 * this.d * e.size, 14, 92 * this.d);
            this.emitFunPopups(e.x, egy - 36 * this.d * e.size, 2, false);
            for (let k = 0; k < 10; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = (55 + Math.random() * 115) * this.d;
              if (this.iceShards.length >= 340) this.iceShards.shift();
              this.iceShards.push({
                x: e.x + (Math.random() - 0.5) * 14 * this.d * e.size,
                y: egy - (10 + Math.random() * 28) * this.d * e.size,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 65 * this.d,
                size: (2.2 + Math.random() * 3.0) * this.d,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 14,
                life: 0,
                maxLife: 0.55 + Math.random() * 0.4,
                bounced: false,
                mist: false,
                kind: 'ice',
              });
            }
            e.jumpVy = 125 * this.d;
          }
          continue;
        } else if (ir === 'revenge') {
          if (!e.iceRevengeShot && rt >= 0.68) {
            e.iceRevengeShot = true;
            this.pickNextSnowballTarget(e);
            this.throwElfSnowball(e);
            this.emitFunPopups(e.x, egy - 38 * this.d * e.size, 2, true);
          }
          if (rt >= rd) {
            e.iceReact = 'none';
            e.iceReactTimer = 0;
            e.iceRevengeShot = false;
          }
          continue;
        } else if (ir === 'startle') {
          if (rt >= rd) {
            e.iceReact = 'none';
            e.iceReactTimer = 0;
          }
          continue;
        } else if (ir === 'flee') {
          // Sprint straight off to nearest screen edge after the startled hop
          if (rt > 0.92) {
            e.iceReact = 'none';
          }
        }
      }

      const scurryMul = (e.scurryTimer ?? 0) > 0 ? 1.95 : 1;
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
            if (e.mode === 4) {
              e.campSubPhase = 'stones';
              e.campTimer = 0;
              e.campStoneAcc = 0;
            }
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
          const buildDur = 6.4;
          e.buildProgress = Math.max(0, Math.min(1, e.timer / buildDur));
          const bp = e.buildProgress;
          const spotX = e.snowmanSpotX ?? e.targetX + e.workDir * 24 * this.d * e.size;
          const baseX = e.buildBaseTargetX ?? e.targetX;
          const isCreator =
            e.sharedSnowman ||
            !this.elves.some((other) => other !== e && other.sharedSnowman && other.mode === 1);
          const isDuo = this.elves.some((other) => other !== e && other.mode === 1 && other.phase === 1 && Math.abs((other.snowmanSpotX ?? other.targetX) - spotX) < 12 * this.d);
          const gy = this.h - 4 * this.d - this.pileAt(spotX);

          // Choreographed elf horizontal travel (standing cleanly outside full-sized snowman!)
          const fullSc = Math.max(0.8, this.snowmanSize);
          if (isCreator) {
            if (bp < 0.30) {
              const rp = bp / 0.30;
              const endRollX = spotX - e.workDir * 31 * this.d * fullSc;
              const startRollX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, endRollX - e.workDir * 32 * this.d * fullSc));
              e.x = startRollX + (endRollX - startRollX) * (rp * (2 - rp));
              e.stridePhase += dt * 7.5;
            } else if (bp < 0.88) {
              const settleX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, spotX - e.workDir * 31 * this.d * fullSc));
              e.x += (settleX - e.x) * Math.min(1, dt * 5);
            } else {
              // Step back proudly to admire the finished full-size snowman
              const admireX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, spotX - e.workDir * 44 * this.d * fullSc));
              e.x += (admireX - e.x) * Math.min(1, dt * 5.5);
            }
          } else {
            // Duo helper: pack head ball slightly back, carry it inward to stack at 0.54–0.68, then step back to cheer
            if (bp < 0.54) {
              const waitX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, spotX - e.workDir * 42 * this.d * fullSc));
              e.x += (waitX - e.x) * Math.min(1, dt * 4);
            } else if (bp < 0.88) {
              const helpX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, spotX - e.workDir * 30 * this.d * fullSc));
              e.x += (helpX - e.x) * Math.min(1, dt * 5);
            } else {
              const admireX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, spotX - e.workDir * 44 * this.d * fullSc));
              e.x += (admireX - e.x) * Math.min(1, dt * 5.5);
            }
          }
          e.dir = e.workDir;

          // Continuous powder puffs during base rolling & smoothing pats
          if ((isCreator && bp < 0.30) || (bp > 0.44 && bp < 0.54)) {
            e.scoopDustAcc += dt * (bp < 0.30 ? 15 : 8);
            while (e.scoopDustAcc >= 1) {
              e.scoopDustAcc -= 1;
              if (this.puffs.length < 340) {
                const dustX = bp < 0.30
                  ? spotX - e.workDir * (1 - bp / 0.30) * 18 * this.d
                  : spotX + (Math.random() - 0.5) * 14 * this.d * e.size;
                const dustY = bp < 0.30 ? gy - 3 * this.d : gy - 18 * this.d * e.size;
                this.puffs.push({
                  x: dustX + (Math.random() - 0.5) * 8 * this.d,
                  y: dustY,
                  vx: (Math.random() - 0.5) * 28 * this.d,
                  vy: -(16 + Math.random() * 26) * this.d,
                  maxLife: 0.32 + Math.random() * 0.22,
                  r: (0.9 + Math.random() * 1.1) * this.d * e.size,
                  big: false,
                  life: 0,
                });
              }
            }
          }

          // One-shot milestone bursts, squash settles & celebration hop/sparkles
          const step = e.buildImpactStep ?? 0;
          if (isCreator && bp >= 0.30 && step < 1) {
            e.buildImpactStep = 1;
            this.emitSnowBurstAt(spotX, gy - 4 * this.d, 6, 42 * this.d);
          } else if (isCreator && bp >= 0.44 && step < 2) {
            e.buildImpactStep = 2;
            this.emitSnowBurstAt(spotX, gy - 16 * this.d * e.size, 8, 48 * this.d);
          } else if ((isCreator || isDuo) && bp >= 0.68 && step < 3) {
            e.buildImpactStep = 3;
            if (isCreator) this.emitSnowBurstAt(spotX, gy - 26 * this.d * e.size, 7, 46 * this.d);
          } else if (bp >= 0.87 && step < 4) {
            e.buildImpactStep = 4;
            if (isCreator) this.emitFunPopups(spotX, gy - 40 * this.d * e.size, 4, true);
          } else if (bp >= 0.90 && step < 5) {
            e.buildImpactStep = 5;
            e.jumpVy = Math.max(e.jumpVy ?? 0, 155 * this.d);
            if (isCreator) {
              this.emitFunPopups(spotX, gy - 46 * this.d * e.size, 5, false);
              this.emitSnowBurstAt(spotX, gy - 6 * this.d, 5, 36 * this.d);
            }
          }

          if (e.timer >= buildDur) {
            if (isCreator) {
              if (this.elfSnowmen.length >= 6) {
                const evictIdx = this.elfSnowmen.findIndex((s) => s !== this.draggingElfSnowman);
                if (evictIdx >= 0) this.elfSnowmen.splice(evictIdx, 1);
              }
              this.elfSnowmen.push({
                x: spotX,
                y: gy,
                jumpY: 0,
                jumpVy: 0,
                size: this.snowmanSize,
                style: e.buildStyle ?? this.pickElfSnowmanStyle(),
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
        } else if (e.mode === 3) {
          // Mode 3: Ice fishing — drill hole with auger, fish, bite, reel, surprise catch, leave frozen hole
          const holeX = e.fishHoleX ?? e.x + e.dir * 30 * this.d * e.size;
          const hgy = this.h - 4 * this.d - this.pileAt(holeX);
          e.dir = e.workDir;
          e.fishTimer = (e.fishTimer ?? 0) + dt;
          if ((e.fishRipple ?? 0) > 0) {
            e.fishRipple = (e.fishRipple ?? 0) + dt * 1.6;
            if (e.fishRipple >= 1) e.fishRipple = 0;
          }
          const ft = e.fishTimer;

          if (e.fishSubPhase === 'drill') {
            const dur = 3.15;
            const prevP = e.fishOpenProg ?? 0;
            const openP = Math.min(1, ft / dur);
            e.fishOpenProg = openP;
            const inIce = openP >= 0.52 && openP < 0.88;
            const rate = openP < 0.52 ? 26 : inIce ? 32 : 16;
            e.fishDropAcc = (e.fishDropAcc ?? 0) + dt * rate;
            while (e.fishDropAcc >= 1) {
              e.fishDropAcc -= 1;
              if (this.puffs.length < 340) {
                this.puffs.push({
                  x: holeX + (Math.random() - 0.5) * (8 + 10 * openP) * this.d * e.size,
                  y: hgy - 2 * this.d,
                  vx: (Math.random() - 0.5) * (46 + 38 * openP) * this.d,
                  vy: -(24 + Math.random() * 44) * this.d,
                  maxLife: 0.30 + Math.random() * 0.24,
                  r: (0.9 + Math.random() * (inIce ? 1.0 : 1.7)) * this.d * e.size,
                  big: false,
                  life: 0,
                });
              }
              // Flying crisp snow pellets & sparkling ice chips for realistic excavation
              if (this.waterSplashes.length < 180 && (inIce || Math.random() < 0.55)) {
                const chipCols = inIce
                  ? ['#FFFFFF', '#D8F3FF', '#8ECAE6', '#5CB8E4']
                  : ['#FFFFFF', '#EDF7FF', '#DCEEFF'];
                const side = Math.random() < 0.5 ? -1 : 1;
                const ang = -Math.PI * 0.5 + side * (0.28 + Math.random() * 0.62);
                const spd = (inIce ? 78 + Math.random() * 115 : 44 + Math.random() * 68) * this.d;
                this.waterSplashes.push({
                  x: holeX + (Math.random() - 0.5) * (6 + 8 * openP) * this.d,
                  y: hgy - 1.5 * this.d,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd - (14 + Math.random() * 24) * this.d,
                  r: (inIce ? 1.1 + Math.random() * 1.4 : 1.0 + Math.random() * 1.2) * this.d,
                  life: 0,
                  maxLife: 0.28 + Math.random() * 0.26,
                  color: chipCols[Math.floor(Math.random() * chipCols.length)],
                });
              }
            }
            if (prevP < 0.88 && openP >= 0.88 && !e.fishBreakthrough) {
              e.fishBreakthrough = true;
              e.fishRipple = 0.01;
              this.emitHoleWaterSplash(holeX, hgy, 15, 0.64);
            }
            if (ft >= dur) {
              e.fishOpenProg = 1;
              e.fishSubPhase = 'fish';
              e.fishTimer = 0;
              e.fishRipple = 0.01;
              this.emitSnowBurstAt(holeX, hgy - 1 * this.d, 7, 56 * this.d);
            }
          } else if (e.fishSubPhase === 'fish') {
            const waitDur = e.fishWaitDur ?? 3.6;
            if (ft >= waitDur) {
              e.fishSubPhase = 'bite';
              e.fishTimer = 0;
              e.fishRipple = 0.01;
              this.emitFunPopups(holeX, hgy - 20 * this.d, 2, true);
            }
          } else if (e.fishSubPhase === 'bite') {
            e.fishDropAcc = (e.fishDropAcc ?? 0) + dt * 16;
            while (e.fishDropAcc >= 1) {
              e.fishDropAcc -= 1;
              if (this.puffs.length < 340) {
                this.puffs.push({
                  x: holeX + (Math.random() - 0.5) * 10 * this.d * e.size,
                  y: hgy - 1 * this.d,
                  vx: (Math.random() - 0.5) * 44 * this.d,
                  vy: -(34 + Math.random() * 34) * this.d,
                  maxLife: 0.28 + Math.random() * 0.18,
                  r: (0.9 + Math.random() * 1.2) * this.d,
                  big: false,
                  life: 0,
                });
              }
            }
            if (ft >= 0.78) {
              e.fishSubPhase = 'reel';
              e.fishTimer = 0;
              e.fishRipple = 0.01;
              this.emitSnowBurstAt(holeX, hgy - 2 * this.d, 10, 74 * this.d);
            }
          } else if (e.fishSubPhase === 'reel') {
            if (ft >= 1.0) {
              e.fishSubPhase = 'celebrate';
              e.fishTimer = 0;
              e.fishCatchShown = false;
            }
          } else if (e.fishSubPhase === 'celebrate') {
            if (!e.fishCatchShown) {
              e.fishCatchShown = true;
              const ck = e.fishCatchKind ?? 0;
              if (ck === 3) {
                // Festive mini gift catch: celebratory golden sparkles!
                this.emitFunPopups(e.x + e.dir * 12 * this.d * e.size, hgy - 42 * this.d * e.size, 8, true);
                for (let sp = 0; sp < 14; sp++) {
                  const ang = (sp / 14) * Math.PI * 2;
                  const spd = (38 + Math.random() * 58) * this.d;
                  this.fireworkSparks.push({
                    x: e.x + e.dir * 12 * this.d * e.size,
                    y: hgy - 42 * this.d * e.size,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 24 * this.d,
                    r: (1.5 + Math.random() * 1.2) * this.d,
                    life: 0,
                    maxLife: 0.65 + Math.random() * 0.35,
                    color: sp % 2 === 0 ? '#FFE078' : '#FF82A5',
                    rgb: sp % 2 === 0 ? { r: 255, g: 224, b: 120 } : { r: 255, g: 130, b: 165 },
                    trail: [],
                    trailAcc: 0,
                    drag: 1.9,
                    gravity: 95 * this.d,
                    kind: 'star',
                    twinkleOffset: Math.random() * 6.28,
                  });
                }
              } else if (ck === 4) {
                // Giant splashy fish!
                this.emitSnowBurstAt(holeX, hgy - 2 * this.d, 14, 92 * this.d);
                this.emitFunPopups(e.x, hgy - 52 * this.d * e.size, 5, false);
              } else if (ck === 2) {
                // Funny old snowy boot
                this.emitSnowBurstAt(e.x + e.dir * 14 * this.d * e.size, hgy - 36 * this.d * e.size, 6, 42 * this.d);
              } else {
                // Silver or golden fish
                this.emitFunPopups(e.x, hgy - 50 * this.d * e.size, ck === 1 ? 6 : 4, true);
              }
            }
            if (ft >= 2.25) {
              e.fishSubPhase = 'refill';
              e.fishTimer = 0;
            }
          } else {
            // 'refill' -> pack up and leave behind a gently freezing hole
            if (ft >= 0.9) {
              if (this.frozenHoles.length >= 6) this.frozenHoles.shift();
              this.frozenHoles.push({
                x: holeX,
                rx: 17 * this.d * Math.max(0.7, e.size),
                size: e.size,
                life: 0,
                maxLife: 18,
                ripple: 0,
                seed: Math.random() * 6.28,
              });
              e.fishHoleX = undefined;
              e.phase = 2;
              e.timer = 0;
              e.dir = e.exitDir;
            }
          }
        } else if (e.mode === 4) {
          // Mode 4: Campfire gathering — place river stones first, then fetch & stack firewood, then light!
          const cf = this.campfires.find((f) => f.id === e.campFireId);
          e.campTimer = (e.campTimer ?? 0) + dt;
          const ct = e.campTimer;
          const seatX = e.campSeatX ?? e.targetX;
          if (e.campSubPhase === 'stones') {
            e.dir = e.workDir;
            e.campStoneAcc = (e.campStoneAcc ?? 0) + dt;
            if (cf && cf.stones < 7 && e.campStoneAcc >= 0.42) {
              e.campStoneAcc = 0;
              const ang = (cf.stones / 7) * Math.PI * 2 + 0.2;
              const fs = cf.size * this.d;
              const sx = cf.x + Math.cos(ang) * 14.5 * fs;
              const sy = this.h - 4 * this.d - this.pileAt(sx);
              cf.stones = Math.min(7, cf.stones + 1);
              this.emitSnowBurstAt(sx, sy - 1 * this.d, 3, 28 * this.d);
            }
            if ((!cf || cf.stones >= 7) && ct >= 0.55) {
              e.campSubPhase = 'fetch';
              e.campFetchOut = true;
              e.campLogDropped = false;
              e.campTimer = 0;
            }
          } else if (e.campSubPhase === 'fetch') {
            const outDir = e.campSide ?? -e.workDir;
            const rawFetchX = seatX + outDir * 28 * this.d * Math.max(0.8, e.size);
            const fetchX = Math.max(20 * this.d, Math.min(this.w - 20 * this.d, rawFetchX));
            const walkSpeed = 48 * this.d * Math.max(0.75, this.elfSpeed);
            e.stridePhase += dt * 10.5 * Math.max(0.75, this.elfSpeed);
            if (e.campFetchOut) {
              const dx = fetchX - e.x;
              if (Math.abs(dx) <= 3 * this.d || ct >= 0.65) {
                e.campFetchOut = false;
                e.campTimer = 0;
              } else {
                e.dir = dx >= 0 ? 1 : -1;
                e.x += e.dir * walkSpeed * dt;
              }
            } else {
              const dx = seatX - e.x;
              if (Math.abs(dx) <= 2.5 * this.d || ct >= 0.9) {
                e.x = seatX;
                e.dir = e.workDir;
                e.campSubPhase = 'place';
                e.campLogDropped = false;
                e.campTimer = 0;
              } else {
                e.dir = dx >= 0 ? 1 : -1;
                e.x += e.dir * walkSpeed * dt;
              }
            }
          } else if (e.campSubPhase === 'place') {
            e.dir = e.workDir;
            if (!e.campLogDropped && ct >= 0.48) {
              e.campLogDropped = true;
              if (cf) {
                cf.logs = Math.min(6, cf.logs + 1);
                const cgy = this.h - 4 * this.d - this.pileAt(cf.x);
                this.emitSnowBurstAt(cf.x, cgy - 2 * this.d, 5, 40 * this.d);
              }
            }
            if (ct >= 0.88) {
              const someoneLighting = this.elves.some(
                (o) => o !== e && o.mode === 4 && o.campFireId === e.campFireId && o.campSubPhase === 'light'
              );
              if (cf && cf.state === 'build' && cf.logs < 2 && (e.campWoodTrips ?? 0) > 0) {
                e.campWoodTrips = (e.campWoodTrips ?? 0) - 1;
                e.campSubPhase = 'fetch';
                e.campFetchOut = true;
                e.campLogDropped = false;
                e.campTimer = 0;
              } else if (cf && cf.state === 'build' && cf.stones >= 7 && cf.logs >= 2 && !someoneLighting) {
                e.campSubPhase = 'light';
                e.campTimer = 0;
              } else if (cf && cf.state === 'build' && cf.stones >= 7 && cf.logs >= 1 && !someoneLighting && this.elves.filter((o) => o.mode === 4 && o.campFireId === e.campFireId).length === 1) {
                e.campSubPhase = 'light';
                e.campTimer = 0;
              } else {
                e.campSubPhase = 'warm';
                e.campTimer = 0;
              }
            }
          } else if (e.campSubPhase === 'light') {
            e.dir = e.workDir;
            if (cf && cf.state === 'build') {
              const cgy = this.h - 4 * this.d - this.pileAt(cf.x);
              if ((ct >= 0.28 && ct - dt < 0.28) || (ct >= 0.52 && ct - dt < 0.52)) {
                for (let sp = 0; sp < 4; sp++) {
                  const ang = -Math.PI * (0.25 + Math.random() * 0.5);
                  const spd = (20 + Math.random() * 34) * this.d;
                  this.campEmbers.push({
                    x: cf.x + (Math.random() - 0.5) * 6 * this.d,
                    y: cgy - 4 * this.d,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    r: (1.0 + Math.random() * 0.7) * this.d,
                    life: 0,
                    maxLife: 0.35 + Math.random() * 0.22,
                    isSmoke: false,
                    color: sp % 2 === 0 ? '#FFF3B0' : '#FFD166',
                  });
                }
              }
              if (ct >= 0.76 && cf.stones >= 7 && cf.logs >= 1) {
                cf.state = 'burning';
                cf.burnLevel = 0.28;
                cf.flare = 0.85;
                for (let sp = 0; sp < 12; sp++) {
                  const ang = -Math.PI * (0.2 + Math.random() * 0.6);
                  const spd = (26 + Math.random() * 52) * this.d;
                  this.campEmbers.push({
                    x: cf.x + (Math.random() - 0.5) * 10 * this.d,
                    y: cgy - 6 * this.d,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 14 * this.d,
                    r: (1.2 + Math.random() * 1.1) * this.d,
                    life: 0,
                    maxLife: 0.6 + Math.random() * 0.5,
                    isSmoke: false,
                    color: sp % 2 === 0 ? '#FFF3B0' : '#FFBA08',
                  });
                }
              }
            }
            if (ct >= 1.18) {
              e.campSubPhase = 'warm';
              e.campTimer = 0;
            }
          } else if (e.campSubPhase === 'eat') {
            e.dir = e.workDir;
            if (!e.campEatPopup && ct >= 0.52) {
              e.campEatPopup = true;
              const egy = this.h - 4 * this.d - this.pileAt(e.x);
              this.emitFunPopups(e.x + e.dir * 6 * this.d * e.size, egy - 44 * this.d * e.size, 3, true);
            }
            if (ct >= 1.48) {
              e.campRoast = false;
              e.phase = 2;
              e.timer = 0;
              e.dir = e.exitDir;
            }
          } else {
            e.dir = e.workDir;
            // 'warm' — gently enjoy the crackling fire, roast marshmallow, then eat it before leaving!
            const stayDur = e.campStayDur ?? 9.5;
            if (ct >= stayDur) {
              if (e.campRoast) {
                e.campSubPhase = 'eat';
                e.campEatPopup = false;
                e.campTimer = 0;
              } else {
                e.phase = 2;
                e.timer = 0;
                e.dir = e.exitDir;
              }
            }
          }
        } else if (e.mode === 5) {
          // Mode 5: Ice skating choreography on a natural frozen rink!
          const rk = this.skatingRinks.find((r) => r.id === e.skateRinkId);
          const rinkX = rk ? rk.x : this.w * 0.5;
          const rinkRx = rk ? rk.rx : 85 * this.d;
          const stayDur = e.skateStayDur ?? 12.5;
          const sub = e.skateSubPhase ?? 'lace';
          e.skateTimer = (e.skateTimer ?? 0) + dt;
          const st = e.skateTimer;
          const egy = this.h - 4 * this.d - this.pileAt(e.x);

          if (sub === 'lace') {
            e.dir = e.workDir;
            if (!e.skateHasSkates && st >= 0.58) {
              e.skateHasSkates = true;
              this.emitSnowBurstAt(e.x, egy - 3 * this.d, 6, 46 * this.d);
              this.emitFunPopups(e.x, egy - 32 * this.d * e.size, 2, true);
            }
            if (st >= 1.38) {
              e.skateSubPhase = 'glide';
              e.skateTimer = 0;
              e.skateDir = e.workDir;
              e.skateVx = e.workDir * 82 * this.d * this.elfSpeed;
            }
          } else if (sub === 'glide') {
            const partner =
              e.skatePartnerIdx !== undefined
                ? this.elves.find(
                    (o) =>
                      o !== e &&
                      o.mode === 5 &&
                      o.phase === 1 &&
                      o.skateRinkId === e.skateRinkId &&
                      o.skateSubPhase === 'glide'
                  )
                : undefined;
            const targetDir = partner && e.skatePartnerIdx === 0 ? (partner.skateDir ?? 1) : (e.skateDir ?? 1);
            e.skateDir = targetDir;
            e.dir = targetDir;
            const maxSpd = (92 + 28 * Math.min(1, this.elfSpeed)) * this.d * Math.max(0.75, e.size);
            e.skateVx = (e.skateVx ?? 0) + (targetDir * maxSpd - (e.skateVx ?? 0)) * Math.min(1, dt * 2.4);
            const prevX = e.x;
            e.x += e.skateVx * dt;
            e.stridePhase += dt * (4.6 + Math.abs(e.skateVx) / Math.max(25 * this.d, 48 * this.d));

            // Smooth carving deceleration and banking near rink borders
            const leftEdge = rinkX - rinkRx * 0.80;
            const rightEdge = rinkX + rinkRx * 0.80;
            const edgeMargin = Math.max(14 * this.d, rinkRx * 0.16);
            if (e.x < leftEdge + edgeMargin && targetDir < 0) {
              const turnF = Math.max(0.25, (e.x - leftEdge) / edgeMargin);
              e.skateVx *= 1 - (1 - turnF) * Math.min(1, dt * 6);
            } else if (e.x > rightEdge - edgeMargin && targetDir > 0) {
              const turnF = Math.max(0.25, (rightEdge - e.x) / edgeMargin);
              e.skateVx *= 1 - (1 - turnF) * Math.min(1, dt * 6);
            }
            if (e.x < leftEdge) {
              e.x = leftEdge;
              e.skateDir = 1;
              e.dir = 1;
              e.skateVx = Math.max(54 * this.d, Math.abs(e.skateVx) * 0.65);
              this.emitSnowBurstAt(e.x, egy - 2 * this.d, 9, 58 * this.d);
            } else if (e.x > rightEdge) {
              e.x = rightEdge;
              e.skateDir = -1;
              e.dir = -1;
              e.skateVx = -Math.max(54 * this.d, Math.abs(e.skateVx) * 0.65);
              this.emitSnowBurstAt(e.x, egy - 2 * this.d, 9, 58 * this.d);
            }

            // Carve realistic dual parallel S-curve skate blade tracks
            e.skateTrackAcc = (e.skateTrackAcc ?? 0) + dt * 18;
            while (e.skateTrackAcc >= 1) {
              e.skateTrackAcc -= 1;
              if (rk) {
                if (this.skateTracks.length >= 220) this.skateTracks.shift();
                if (this.skateTracks.length >= 220) this.skateTracks.shift();
                const curveY = 0.6 * this.d + Math.sin(e.stridePhase) * 2.5 * this.d;
                const dY = Math.cos(e.stridePhase) * 0.9 * this.d;
                this.skateTracks.push({
                  rinkId: rk.id,
                  x1: prevX,
                  y1: curveY - 1.15 * this.d,
                  x2: e.x,
                  y2: curveY + dY - 1.15 * this.d,
                  life: 0,
                  maxLife: 9.0,
                });
                this.skateTracks.push({
                  rinkId: rk.id,
                  x1: prevX,
                  y1: curveY + 1.55 * this.d,
                  x2: e.x,
                  y2: curveY + dY + 1.55 * this.d,
                  life: 0,
                  maxLife: 9.0,
                });
              }
            }

            // Subtle ice shavings sprayed behind blades
            e.skateChipAcc = (e.skateChipAcc ?? 0) + dt * 7;
            while (e.skateChipAcc >= 1) {
              e.skateChipAcc -= 1;
              if (this.puffs.length < 340) {
                this.puffs.push({
                  x: e.x - e.dir * 5 * this.d * e.size,
                  y: egy - 1.2 * this.d,
                  vx: -e.dir * (24 + Math.random() * 28) * this.d,
                  vy: -(14 + Math.random() * 22) * this.d,
                  maxLife: 0.28 + Math.random() * 0.18,
                  r: (0.85 + Math.random() * 0.9) * this.d * e.size,
                  big: false,
                  life: 0,
                });
              }
            }

            // Trigger tricks: spin, hockey stop brake, or one funny slip/fall!
            if (e.timer >= stayDur) {
              e.skateSubPhase = 'depart';
              e.skateTimer = 0;
              e.dir = e.exitDir;
            } else if (st >= (e.skateNextTrick ?? 2.8)) {
              const r = Math.random();
              if (!e.skateFallDone && r < 0.22) {
                e.skateFallDone = true;
                e.skateSubPhase = 'fall';
                e.skateTimer = 0;
                this.emitSnowBurstAt(e.x, egy - 4 * this.d, 10, 62 * this.d);
                this.emitFunPopups(e.x, egy - 32 * this.d * e.size, 3, false);
              } else if (r < 0.62) {
                e.skateSubPhase = 'spin';
                e.skateTimer = 0;
                e.skateSpinPhase = 0;
                e.jumpVy = Math.max(e.jumpVy ?? 0, 95 * this.d);
                this.emitSnowBurstAt(e.x, egy - 2 * this.d, 8, 56 * this.d);
              } else {
                e.skateSubPhase = 'brake';
                e.skateTimer = 0;
                this.emitSnowBurstAt(e.x + e.dir * 8 * this.d, egy - 2 * this.d, 10, 74 * this.d);
              }
              e.skateNextTrick = 2.0 + Math.random() * 2.2;
            }
          } else if (sub === 'spin') {
            e.skateSpinPhase = (e.skateSpinPhase ?? 0) + dt * 16.5;
            e.x += (e.skateVx ?? 0) * 0.15 * dt;
            e.x = Math.max(rinkX - rinkRx * 0.78, Math.min(rinkX + rinkRx * 0.78, e.x));
            e.skateChipAcc = (e.skateChipAcc ?? 0) + dt * 18;
            while (e.skateChipAcc >= 1) {
              e.skateChipAcc -= 1;
              if (this.puffs.length < 340) {
                const ang = Math.random() * Math.PI * 2;
                this.puffs.push({
                  x: e.x + Math.cos(ang) * 7 * this.d,
                  y: egy - 2 * this.d,
                  vx: Math.cos(ang) * (24 + Math.random() * 28) * this.d,
                  vy: -(18 + Math.random() * 34) * this.d,
                  maxLife: 0.34 + Math.random() * 0.22,
                  r: (0.9 + Math.random() * 1.1) * this.d,
                  big: false,
                  life: 0,
                });
              }
            }
            if (st >= 1.48) {
              e.skateSubPhase = e.timer >= stayDur ? 'depart' : 'glide';
              e.skateTimer = 0;
              e.skateSpinPhase = 0;
              e.skateDir = e.skateSubPhase === 'depart' ? e.exitDir : (Math.random() < 0.5 ? 1 : -1);
              e.dir = e.skateDir;
              e.skateVx = e.skateDir * 78 * this.d * this.elfSpeed;
            }
          } else if (sub === 'brake') {
            const brakeDir = e.dir;
            e.skateVx = (e.skateVx ?? 0) * Math.max(0, 1 - dt * 4.2);
            e.x += e.skateVx * dt;
            e.x = Math.max(rinkX - rinkRx * 0.80, Math.min(rinkX + rinkRx * 0.80, e.x));
            e.skateChipAcc = (e.skateChipAcc ?? 0) + dt * 22;
            while (e.skateChipAcc >= 1) {
              e.skateChipAcc -= 1;
              if (this.puffs.length < 340) {
                this.puffs.push({
                  x: e.x + brakeDir * (4 + Math.random() * 6) * this.d,
                  y: egy - 1.5 * this.d,
                  vx: brakeDir * (35 + Math.random() * 48) * this.d,
                  vy: -(22 + Math.random() * 38) * this.d,
                  maxLife: 0.36 + Math.random() * 0.22,
                  r: (1.1 + Math.random() * 1.2) * this.d,
                  big: false,
                  life: 0,
                });
              }
            }
            if (st >= 0.82) {
              e.skateSubPhase = e.timer >= stayDur ? 'depart' : 'glide';
              e.skateTimer = 0;
              e.skateDir = e.skateSubPhase === 'depart' ? e.exitDir : -brakeDir;
              e.dir = e.skateDir;
              e.skateVx = e.skateDir * 82 * this.d * this.elfSpeed;
            }
          } else if (sub === 'fall') {
            e.skateVx = (e.skateVx ?? 0) * Math.max(0, 1 - dt * 5.0);
            e.x += e.skateVx * dt;
            if (st >= 1.55) {
              e.skateSubPhase = e.timer >= stayDur ? 'depart' : 'glide';
              e.skateTimer = 0;
              e.jumpVy = Math.max(e.jumpVy ?? 0, 115 * this.d);
              e.skateDir = e.skateSubPhase === 'depart' ? e.exitDir : e.dir;
              e.skateVx = e.skateDir * 72 * this.d * this.elfSpeed;
              this.emitSnowBurstAt(e.x, egy - 4 * this.d, 6, 44 * this.d);
            }
          } else {
            // Smooth departure glide off the rink edge
            e.skateHasSkates = false;
            e.phase = 2;
            e.timer = 0;
            e.dir = e.exitDir;
          }
        } else if (e.mode === 6) {
          // Mode 6: Two-team snowball fight with snow walls, duck dodges & repositioning runs
          const teamDir = e.team === 0 ? 1 : -1;
          const egy = this.h - 4 * this.d - this.pileAt(e.x);
          const wall = this.battleWalls.find((bw) => bw.team === e.team);
          if (e.battleSubPhase === 'cheer') {
            e.dir = teamDir;
            e.battleCheerTimer = (e.battleCheerTimer ?? 0) + dt;
            if ((e.jumpY ?? 0) <= 0.5 && Math.random() < dt * 3.8) {
              e.jumpVy = (165 + Math.random() * 55) * this.d;
              this.emitFunPopups(e.x, egy - 40 * this.d * e.size, 2, true);
            }
            if (e.battleCheerTimer >= 1.65) {
              e.phase = 2;
              e.timer = 0;
              e.dir = e.exitDir;
            }
          } else {
            if (e.timer >= (e.battleDur ?? 15.0)) {
              e.battleSubPhase = 'cheer';
              e.battleAction = 'fight';
              e.battleDuckTimer = 0;
              e.battleCheerTimer = 0;
              e.jumpVy = 185 * this.d;
              this.emitFunPopups(e.x, egy - 42 * this.d * e.size, 3, true);
            } else {
              // Playful dodge: either crouch/duck low under incoming ball or hop over it
              if ((e.battleDodgeCooldown ?? 0) <= 0 && (e.jumpY ?? 0) <= 0.5 && (e.battleDuckTimer ?? 0) <= 0) {
                const danger = this.teamBalls.some(
                  (tb) =>
                    tb.team !== e.team &&
                    Math.abs(tb.x - e.x) < 56 * this.d &&
                    tb.vx * (e.x - tb.x) > 0 &&
                    tb.y > egy - 56 * this.d * e.size &&
                    tb.y < egy - 14 * this.d * e.size
                );
                if (danger && Math.random() < 0.62) {
                  if (Math.random() < 0.55) {
                    e.battleDuckTimer = 0.55 + Math.random() * 0.28;
                    e.battleDodgeCooldown = 1.3 + Math.random() * 1.1;
                    this.emitSnowBurstAt(e.x, egy - 1 * this.d, 3, 28 * this.d);
                  } else {
                    e.jumpVy = (155 + Math.random() * 45) * this.d;
                    e.battleDodgeCooldown = 1.5 + Math.random() * 1.3;
                  }
                }
              }

              const bAction = e.battleAction ?? 'fight';
              if (bAction === 'run') {
                const tx = e.battleTargetX ?? e.x;
                const moveDir = tx >= e.x ? 1 : -1;
                e.dir = moveDir;
                if ((e.battleDuckTimer ?? 0) <= 0) {
                  e.stridePhase += dt * 13 * this.elfSpeed;
                  e.x += moveDir * speed * 1.18 * dt;
                  e.bootDustAcc += dt * 14;
                  while (e.bootDustAcc >= 1) {
                    e.bootDustAcc -= 1;
                    if (this.puffs.length < 340) {
                      this.puffs.push({
                        x: e.x - moveDir * 4 * this.d * e.size,
                        y: egy - 1.5 * this.d,
                        vx: -moveDir * (14 + Math.random() * 16) * this.d,
                        vy: -(10 + Math.random() * 16) * this.d,
                        maxLife: 0.26 + Math.random() * 0.16,
                        r: (1.0 + Math.random() * 1.1) * this.d * e.size,
                        big: false,
                        life: 0,
                      });
                    }
                  }
                }
                if ((moveDir > 0 && e.x >= tx) || (moveDir < 0 && e.x <= tx) || Math.abs(e.x - tx) <= 5 * this.d) {
                  e.x = tx;
                  e.dir = teamDir;
                  e.battleAction = 'fight';
                  e.battleCycle = 0;
                  e.battleBallShot = false;
                }
              } else if (bAction === 'build' && wall) {
                const buildX = Math.max(
                  24 * this.d,
                  Math.min(this.w - 24 * this.d, wall.x - teamDir * (17 * this.d * e.size + wall.width * 0.2))
                );
                if (Math.abs(e.x - buildX) > 6 * this.d) {
                  const moveDir = buildX >= e.x ? 1 : -1;
                  e.dir = moveDir;
                  e.stridePhase += dt * 12 * this.elfSpeed;
                  e.x += moveDir * speed * 1.1 * dt;
                } else {
                  e.dir = teamDir;
                  wall.hp = Math.min(1, wall.hp + dt * 0.42);
                  e.scoopDustAcc += dt * 16;
                  while (e.scoopDustAcc >= 1) {
                    e.scoopDustAcc -= 1;
                    if (this.puffs.length < 340) {
                      this.puffs.push({
                        x: wall.x - teamDir * (4 + Math.random() * 6) * this.d,
                        y: egy - Math.max(4, wall.height * wall.hp * 0.65),
                        vx: teamDir * (6 + Math.random() * 14) * this.d,
                        vy: -(16 + Math.random() * 22) * this.d,
                        maxLife: 0.28 + Math.random() * 0.16,
                        r: (1.0 + Math.random() * 1.1) * this.d * e.size,
                        big: false,
                        life: 0,
                      });
                    }
                  }
                  if (wall.hp >= 0.98) {
                    e.battleAction = 'fight';
                    e.battleCycle = 0;
                    e.battleBallShot = false;
                    if ((e.jumpY ?? 0) <= 0.5) e.jumpVy = 95 * this.d;
                  }
                }
              } else {
                e.dir = teamDir;
                if ((e.battleHitTimer ?? 0) <= 0.12 && (e.battleDuckTimer ?? 0) <= 0) {
                  const cycDur = (e.battleCycleDur ?? 1.25) / Math.max(0.65, this.elfSpeed);
                  e.battleCycle = (e.battleCycle ?? 0) + dt / cycDur;
                  const bc = e.battleCycle;
                  if (bc >= 0.08 && bc <= 0.36) {
                    e.scoopDustAcc += dt * 18;
                    while (e.scoopDustAcc >= 1) {
                      e.scoopDustAcc -= 1;
                      if (this.puffs.length < 340) {
                        this.puffs.push({
                          x: e.x + e.dir * (8 + Math.random() * 5) * this.d * e.size,
                          y: egy - 2.5 * this.d,
                          vx: e.dir * (10 + Math.random() * 18) * this.d,
                          vy: -(20 + Math.random() * 28) * this.d,
                          maxLife: 0.30 + Math.random() * 0.2,
                          r: (1.0 + Math.random() * 1.1) * this.d * e.size,
                          big: false,
                          life: 0,
                        });
                      }
                    }
                  }
                  if (!e.battleBallShot && bc >= 0.78) {
                    const targets = this.elves.filter(
                      (o) => o.mode === 6 && o.team !== e.team && o.phase === 1 && !o.dragging
                    );
                    if (targets.length > 0) {
                      const foe = targets[Math.floor(Math.random() * targets.length)];
                      const foeGy = this.h - 4 * this.d - this.pileAt(foe.x);
                      const startX = e.x + e.dir * 12 * this.d * e.size;
                      const startY = egy - 28 * this.d * e.size;
                      const isMiss = Math.random() < 0.52;
                      let targetX: number;
                      let targetY: number;
                      if (isMiss) {
                        const throwDir = foe.x >= startX ? 1 : -1;
                        const missType = Math.random();
                        if (missType < 0.38) {
                          // Short throw: lands in the snow in front of the target
                          targetX = foe.x - throwDir * (34 + Math.random() * 44) * this.d;
                          targetY = foeGy + (2 + Math.random() * 6) * this.d;
                        } else if (missType < 0.72) {
                          // Long throw: sails past the target
                          targetX = foe.x + throwDir * (36 + Math.random() * 52) * this.d;
                          targetY = foeGy - (8 + Math.random() * 18) * this.d * foe.size;
                        } else {
                          // High throw: arcs visibly over the target's head
                          targetX = foe.x + (Math.random() - 0.5) * 26 * this.d;
                          targetY = foeGy - (64 + Math.random() * 28) * this.d * foe.size;
                        }
                      } else {
                        targetX = foe.x + (Math.random() - 0.5) * 22 * this.d;
                        targetY = foeGy - (16 + Math.random() * 18) * this.d * foe.size;
                      }
                      const flight = Math.max(0.58, Math.min(1.12, Math.abs(targetX - startX) / Math.max(120 * this.d, this.w * 0.62) * 0.92 + Math.random() * 0.14));
                      const gravity = 360 * this.d;
                      e.throwAnim = 0;
                      this.teamBalls.push({
                        x: startX,
                        y: startY,
                        vx: (targetX - startX) / flight,
                        vy: (targetY - startY - 0.5 * gravity * flight * flight) / flight,
                        r: (4.2 + Math.random() * 1.0) * this.d * Math.max(0.75, e.size),
                        team: e.team ?? 0,
                        life: 0,
                        maxLife: flight + (isMiss ? 1.0 : 0.6),
                        trailAcc: 0,
                        seed: Math.random() * 20,
                      });
                    }
                    e.battleBallShot = true;
                  }
                  if (bc >= 1) {
                    e.battleCycle = 0;
                    e.battleBallShot = false;
                    e.battleCycleDur = 1.0 + Math.random() * 0.55;
                    const someoneBuilding = this.elves.some(
                      (o) => o !== e && o.mode === 6 && o.team === e.team && o.battleAction === 'build'
                    );
                    if (wall && wall.hp < 0.52 && !someoneBuilding && Math.random() < 0.55) {
                      e.battleAction = 'build';
                    } else if (Math.random() < 0.45) {
                      const zMin = e.team === 0 ? this.w * 0.08 : Math.max(this.w * 0.69, wall ? wall.x + 18 * this.d * e.size : this.w * 0.69);
                      const zMax = e.team === 0 ? Math.min(this.w * 0.31, wall ? wall.x - 18 * this.d * e.size : this.w * 0.31) : this.w * 0.92;
                      if (zMax > zMin + 12 * this.d) {
                        let candX = zMin + Math.random() * (zMax - zMin);
                        if (Math.abs(candX - e.x) < 24 * this.d) {
                          candX = Math.abs(e.x - zMin) > Math.abs(zMax - e.x) ? zMin + 4 * this.d : zMax - 4 * this.d;
                        }
                        e.battleTargetX = Math.max(24 * this.d, Math.min(this.w - 24 * this.d, candX));
                        e.battleAction = 'run';
                      }
                    }
                  }
                }
              }
            }
          }
        } else if (e.mode === 7) {
          // Mode 7: Duo sledding (puller pulls sled with taut rope, leaps onto back, both glide together)
          const es = e.size * this.d;
          const d = this.d;
          if (e.sledRole === 'passenger') {
            const sledPhase = e.sledPhase ?? 'pull';
            e.sledTimer = (e.sledTimer ?? 0) + dt;
            e.sledBumpCd = Math.max(0, (e.sledBumpCd ?? 0) - dt);
            const rawSlope = this.snowSlopeAt(e.x, 18 * es);
            const slopeAlongDir = Math.sin(rawSlope) * e.dir;
            e.sledPitch = (e.sledPitch ?? 0) + (rawSlope - (e.sledPitch ?? 0)) * Math.min(1, dt * 10);

            // Sled vertical hop physics on snow crests or user tap
            if ((e.sledJumpY ?? 0) > 0 || (e.sledJumpVy ?? 0) !== 0) {
              e.sledJumpVy = (e.sledJumpVy ?? 0) - 660 * d * dt;
              e.sledJumpY = (e.sledJumpY ?? 0) + (e.sledJumpVy ?? 0) * dt;
              if ((e.sledJumpY ?? 0) <= 0) {
                if ((e.sledJumpVy ?? 0) < -75 * d) {
                  const lgy = this.h - 4 * d - this.pileAt(e.x);
                  this.emitSnowBurstAt(e.x, lgy - 2 * d, 9, 72 * d);
                }
                e.sledJumpY = 0;
                e.sledJumpVy = 0;
              }
            }

            let targetVx = e.dir * 86 * d * this.elfSpeed;
            if (sledPhase === 'pull') {
              const pullBias = Math.max(-16 * d, slopeAlongDir * 70 * d);
              targetVx = e.dir * Math.max(66 * d * this.elfSpeed, 88 * d * this.elfSpeed + pullBias);
              e.sledVx = (e.sledVx ?? targetVx) + (targetVx - (e.sledVx ?? targetVx)) * Math.min(1, dt * 4.5);
              // Transition to leap once sled clears ~38% across the screen
              const leapCross =
                e.dir > 0 ? e.x >= this.w * 0.36 : e.x <= this.w * 0.64;
              if (leapCross && e.x > 16 * d && e.x < this.w - 16 * d) {
                e.sledPhase = 'leap';
                e.sledTimer = 0;
                const puller = this.elves.find((o) => o.mode === 7 && o.sledRole === 'puller');
                if (puller) {
                  puller.sledPhase = 'leap';
                  puller.sledTimer = 0;
                  puller.sledLeapStartOffset = (puller.x - e.x) * e.dir;
                  const pgy = this.h - 4 * d - this.pileAt(puller.x);
                  this.emitSnowBurstAt(puller.x, pgy - 2 * d, 8, 68 * d);
                }
              }
            } else if (sledPhase === 'leap') {
              // Keep gliding smoothly on momentum while puller jumps aboard
              const drag = Math.pow(0.86, dt * 3);
              const baseSpd = Math.max(76 * d * this.elfSpeed, Math.abs(e.sledVx ?? 0) * drag);
              e.sledVx = e.dir * baseSpd;
              if ((e.sledTimer ?? 0) >= 0.58) {
                e.sledPhase = 'glide';
                e.sledTimer = 0;
                e.sledVx = e.dir * Math.max(122 * d * this.elfSpeed, Math.abs(e.sledVx ?? 0) * 1.18);
                e.sledJumpVy = 115 * d;
                const lgy = this.h - 4 * d - this.pileAt(e.x);
                this.emitSnowBurstAt(e.x - e.dir * 12 * es, lgy - 3 * d, 11, 86 * d);
                this.emitFunPopups(e.x, lgy - 38 * es, 4, true);
                const puller = this.elves.find((o) => o.mode === 7 && o.sledRole === 'puller');
                if (puller) {
                  puller.sledPhase = 'glide';
                  puller.sledTimer = 0;
                  puller.jumpY = 0;
                }
              }
            } else {
              // Gliding together with slope acceleration & lively minimum speed
              const minG = 108 * d * this.elfSpeed;
              const maxG = 212 * d * this.elfSpeed;
              let curSpd = Math.abs(e.sledVx ?? minG);
              curSpd += (slopeAlongDir * 220 * d + (minG * 1.12 - curSpd) * 0.48) * dt;
              curSpd = Math.max(minG, Math.min(maxG, curSpd));
              e.sledVx = e.dir * curSpd;
              // Occasional joyful crest mini-hop when gliding fast
              const aheadSlope = Math.sin(this.snowSlopeAt(e.x + e.dir * 16 * es, 14 * es)) * e.dir;
              if (
                (e.sledJumpY ?? 0) <= 0.5 &&
                (e.sledBumpCd ?? 0) <= 0 &&
                e.x > this.w * 0.14 &&
                e.x < this.w * 0.86 &&
                (slopeAlongDir < -0.09 && aheadSlope > 0.04 || Math.random() < dt * 0.42)
              ) {
                e.sledJumpVy = (128 + Math.random() * 44) * d;
                e.sledBumpCd = 2.0 + Math.random() * 1.4;
              }
            }

            e.x += (e.sledVx ?? 0) * dt;
            const gy = this.h - 4 * d - this.pileAt(e.x);
            const onGround = (e.sledJumpY ?? 0) <= 1.2 * d;

            if (onGround) {
              // Parallel steel runner tracks etched gently into snow
              const px = e.sledPrevX ?? e.x;
              const py = e.sledPrevY ?? gy;
              if (Math.hypot(e.x - px, gy - py) >= 6 * d) {
                if (this.snowTracks.length >= 260) this.snowTracks.shift();
                if (this.snowTracks.length >= 260) this.snowTracks.shift();
                this.snowTracks.push({
                  x1: px,
                  y1: py - 1.2 * d,
                  x2: e.x,
                  y2: gy - 1.2 * d,
                  life: 0,
                  maxLife: 9.5,
                  width: 1.5 * d,
                  kind: 'sled',
                });
                this.snowTracks.push({
                  x1: px,
                  y1: py + 1.8 * d,
                  x2: e.x,
                  y2: gy + 1.8 * d,
                  life: 0,
                  maxLife: 9.5,
                  width: 1.7 * d,
                  kind: 'sled',
                });
                e.sledPrevX = e.x;
                e.sledPrevY = gy;
              }
              // Crisp powder spray kicking up from runners
              const spdRate = Math.min(26, Math.abs(e.sledVx ?? 0) / Math.max(1, 7 * d));
              e.bootDustAcc += dt * (sledPhase === 'glide' ? spdRate * 1.1 : spdRate * 0.55);
              while (e.bootDustAcc >= 1) {
                e.bootDustAcc -= 1;
                if (this.puffs.length < 340) {
                  this.puffs.push({
                    x: e.x - e.dir * (16 + Math.random() * 8) * es,
                    y: gy - 1.2 * d,
                    vx: -e.dir * (22 + Math.random() * 44) * d,
                    vy: -(16 + Math.random() * 34) * d,
                    maxLife: 0.34 + Math.random() * 0.28,
                    r: (1.1 + Math.random() * 1.6) * es,
                    big: false,
                    life: 0,
                  });
                }
              }
            } else {
              e.sledPrevX = e.x;
              e.sledPrevY = gy;
            }

            // Cleanly remove both sled partners once passenger exits opposite viewport edge
            if (
              (e.dir > 0 && e.x > this.w + 95 * es) ||
              (e.dir < 0 && e.x < -95 * es)
            ) {
              this.elves = this.elves.filter((o) => o.mode !== 7);
              if (this.elves.length === 0) this.elfCountdown = this.elfInterval;
              break;
            }
          } else {
            // Puller elf linked to passenger sled
            const pax = this.elves.find((o) => o.mode === 7 && o.sledRole === 'passenger');
            if (!pax) {
              this.elves.splice(i, 1);
              if (this.elves.length === 0) this.elfCountdown = this.elfInterval;
              continue;
            }
            const ps = pax.sledPhase ?? 'pull';
            e.sledPhase = ps;
            e.dir = pax.dir;
            e.sledPitch = pax.sledPitch ?? 0;
            e.sledJumpY = pax.sledJumpY ?? 0;
            if (ps === 'pull') {
              const ropeDist = 44 * es;
              e.x = pax.x + pax.dir * ropeDist;
              e.stridePhase += dt * 11.8 * this.elfSpeed * Math.max(0.85, Math.abs(pax.sledVx ?? 0) / Math.max(1, 86 * d));
              e.jumpY = 0;
              e.bootDustAcc += dt * 14 * this.elfSpeed;
              while (e.bootDustAcc >= 1) {
                e.bootDustAcc -= 1;
                if (this.puffs.length < 340) {
                  const pgy = this.h - 4 * d - this.pileAt(e.x);
                  this.puffs.push({
                    x: e.x - e.dir * 5 * es + (Math.random() - 0.5) * 5 * d,
                    y: pgy - 1.5 * d,
                    vx: -e.dir * (18 + Math.random() * 28) * d,
                    vy: -(16 + Math.random() * 30) * d,
                    maxLife: 0.32 + Math.random() * 0.22,
                    r: (1.0 + Math.random() * 1.4) * es,
                    big: false,
                    life: 0,
                  });
                }
              }
            } else if (ps === 'leap') {
              const p = Math.min(1, (pax.sledTimer ?? 0) / 0.58);
              const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
              const startOff = e.sledLeapStartOffset ?? 44 * es;
              const endOff = -10.5 * es;
              const off = startOff + (endOff - startOff) * ease;
              e.x = pax.x + pax.dir * off;
              e.jumpY = Math.sin(p * Math.PI) * 36 * es;
            } else {
              // Seated snug at the rear of the wooden sled behind passenger!
              e.x = pax.x - pax.dir * 10.5 * es;
              e.jumpY = 0;
            }
          }
        } else if (e.mode === 8) {
          // Mode 8: Alpine / cross-country skiing along the snow slopes
          const es = e.size * this.d;
          const d = this.d;
          e.skiTimer = (e.skiTimer ?? 0) + dt;
          e.skiBumpCd = Math.max(0, (e.skiBumpCd ?? 0) - dt);
          e.skiJumpSq = Math.max(0, (e.skiJumpSq ?? 0) - dt * 3.8);
          const rawSlope = this.snowSlopeAt(e.x, 14 * es);
          const slopeAlongDir = Math.sin(rawSlope) * e.dir;
          e.skiPitch = (e.skiPitch ?? 0) + (rawSlope - (e.skiPitch ?? 0)) * Math.min(1, dt * 11);

          let sub = e.skiSubPhase ?? 'stride';
          const airborne = (e.jumpY ?? 0) > 1.0 * d || (e.jumpVy ?? 0) > 0;
          if (!airborne && sub === 'jump') {
            sub = 'stride';
            e.skiSubPhase = 'stride';
            e.skiTimer = 0;
            e.skiJumpSq = 0.85;
            const lgy = this.h - 4 * d - this.pileAt(e.x);
            this.emitSnowBurstAt(e.x, lgy - 2 * d, 9, 76 * d);
          } else if (!airborne) {
            if (sub === 'stride') {
              if (slopeAlongDir > 0.08 && (e.skiTimer ?? 0) > 0.7) {
                e.skiSubPhase = 'tuck';
                e.skiTimer = 0;
              } else if ((e.skiTimer ?? 0) > 2.3 + Math.random() * 1.1) {
                const r = Math.random();
                if (r < 0.42) {
                  e.skiSubPhase = 'tuck';
                  e.skiTimer = 0;
                } else if (r < 0.66 && (e.skiBumpCd ?? 0) <= 0 && e.x > this.w * 0.14 && e.x < this.w * 0.86) {
                  e.skiSubPhase = 'jump';
                  e.skiTimer = 0;
                  e.jumpVy = (162 + Math.random() * 44) * d;
                  e.skiBumpCd = 2.0 + Math.random() * 1.5;
                } else if (r < 0.84 && e.x > this.w * 0.16 && e.x < this.w * 0.84) {
                  e.skiSubPhase = 'brake';
                  e.skiTimer = 0;
                } else {
                  e.skiTimer = 0;
                }
              }
            } else if (sub === 'tuck') {
              if ((e.skiTimer ?? 0) > 1.65 && slopeAlongDir < 0.05) {
                e.skiSubPhase = 'stride';
                e.skiTimer = 0;
              }
            } else if (sub === 'brake') {
              if ((e.skiTimer ?? 0) > 0.56) {
                e.skiSubPhase = 'stride';
                e.skiTimer = 0;
              }
            }
            sub = e.skiSubPhase ?? 'stride';
            // Natural snow-crest mini-hop when moving briskly downhill over a ridge
            const aheadSlope = Math.sin(this.snowSlopeAt(e.x + e.dir * 14 * es, 12 * es)) * e.dir;
            if (
              (e.skiBumpCd ?? 0) <= 0 &&
              slopeAlongDir < -0.08 &&
              aheadSlope > 0.05 &&
              Math.abs(e.skiVx ?? 0) > 118 * d * this.elfSpeed &&
              e.x > this.w * 0.12 &&
              e.x < this.w * 0.88
            ) {
              e.skiSubPhase = 'jump';
              e.skiTimer = 0;
              e.jumpVy = (158 + Math.random() * 40) * d;
              e.skiBumpCd = 1.9 + Math.random() * 1.4;
              sub = 'jump';
            }
          }

          const minS = 84 * d * this.elfSpeed;
          const maxS = 218 * d * this.elfSpeed;
          let curSpd = Math.abs(e.skiVx ?? minS * 1.2);
          if (sub === 'tuck') {
            curSpd += (145 * d * this.elfSpeed + slopeAlongDir * 240 * d - curSpd * 0.65) * dt;
          } else if (sub === 'brake') {
            curSpd -= curSpd * 1.45 * dt;
          } else if (sub === 'jump') {
            curSpd = Math.max(minS * 1.15, curSpd);
          } else {
            const strideTarget = 112 * d * this.elfSpeed + slopeAlongDir * 155 * d;
            curSpd += (strideTarget - curSpd) * Math.min(1, dt * 3.0);
          }
          curSpd = Math.max(sub === 'brake' ? 56 * d * this.elfSpeed : minS, Math.min(maxS, curSpd));
          e.skiVx = e.dir * curSpd;
          e.x += e.skiVx * dt;

          // Alternating pole-plant cadence while striding
          const prevSin = Math.sin(e.polePhase ?? 0);
          if (sub === 'stride') {
            e.polePhase = (e.polePhase ?? 0) + dt * (5.8 + curSpd / Math.max(1, 38 * d)) * this.elfSpeed;
            const curSin = Math.sin(e.polePhase);
            if (prevSin * curSin <= 0 && !airborne && this.puffs.length < 340) {
              const gy = this.h - 4 * d - this.pileAt(e.x);
              this.puffs.push({
                x: e.x - e.dir * 8 * es,
                y: gy - 1.5 * d,
                vx: -e.dir * (12 + Math.random() * 18) * d,
                vy: -(12 + Math.random() * 20) * d,
                maxLife: 0.28 + Math.random() * 0.16,
                r: (1.0 + Math.random() * 1.1) * es,
                big: false,
                life: 0,
              });
            }
          }

          const gy = this.h - 4 * d - this.pileAt(e.x);
          if (!airborne) {
            // Parallel fading ski tracks on the snow surface
            const px = e.skiPrevX ?? e.x;
            const py = e.skiPrevY ?? gy;
            if (Math.hypot(e.x - px, gy - py) >= 6 * d) {
              if (this.snowTracks.length >= 260) this.snowTracks.shift();
              if (this.snowTracks.length >= 260) this.snowTracks.shift();
              this.snowTracks.push({
                x1: px,
                y1: py - 1.1 * d,
                x2: e.x,
                y2: gy - 1.1 * d,
                life: 0,
                maxLife: 9.5,
                width: 1.45 * d,
                kind: 'ski',
              });
              this.snowTracks.push({
                x1: px,
                y1: py + 1.5 * d,
                x2: e.x,
                y2: gy + 1.5 * d,
                life: 0,
                maxLife: 9.5,
                width: 1.6 * d,
                kind: 'ski',
              });
              e.skiPrevX = e.x;
              e.skiPrevY = gy;
            }
            // Rooster-tail powder spray (heavy in tuck/brake!)
            const sprayRate = sub === 'brake' ? 38 : sub === 'tuck' ? 28 : 10;
            e.bootDustAcc += dt * sprayRate * this.elfSpeed;
            while (e.bootDustAcc >= 1) {
              e.bootDustAcc -= 1;
              if (this.puffs.length < 340) {
                const fwd = sub === 'brake' ? 1 : -1;
                this.puffs.push({
                  x: e.x + e.dir * (sub === 'brake' ? 9 : -12) * es,
                  y: gy - 1.2 * d,
                  vx: e.dir * fwd * (sub === 'brake' ? 36 + Math.random() * 52 : 24 + Math.random() * 42) * d,
                  vy: -(sub === 'brake' ? 28 + Math.random() * 44 : 14 + Math.random() * 32) * d,
                  maxLife: 0.34 + Math.random() * 0.28,
                  r: (1.1 + Math.random() * (sub === 'tuck' || sub === 'brake' ? 2.1 : 1.3)) * es,
                  big: false,
                  life: 0,
                });
              }
            }
          } else {
            e.skiPrevX = e.x;
            e.skiPrevY = gy;
          }

          if (
            (e.dir > 0 && e.x > this.w + 95 * es) ||
            (e.dir < 0 && e.x < -95 * es)
          ) {
            this.elves.splice(i, 1);
            if (this.elves.length === 0) this.elfCountdown = this.elfInterval;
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

    // Update team snow walls (fade out gently after all battle elves leave)
    const anyBattleActive = this.elves.some((el) => el.mode === 6 && el.phase < 2);
    for (let wi = this.battleWalls.length - 1; wi >= 0; wi--) {
      const bw = this.battleWalls[wi];
      bw.hitFlash = Math.max(0, bw.hitFlash - dt);
      if (anyBattleActive) {
        bw.fade = Math.min(1, bw.fade + dt * 2.5);
      } else {
        bw.fade = Math.max(0, bw.fade - dt * 0.35);
        if (bw.fade <= 0) this.battleWalls.splice(wi, 1);
      }
    }

    // Update arcing two-team battle snowballs across the screen (zero screen shake)
    for (let i = this.teamBalls.length - 1; i >= 0; i--) {
      const tb = this.teamBalls[i];
      tb.life += dt;
      tb.vy += 360 * this.d * dt;
      tb.x += tb.vx * dt;
      tb.y += tb.vy * dt;
      tb.trailAcc += dt * 20;
      while (tb.trailAcc >= 1) {
        tb.trailAcc -= 1;
        if (this.puffs.length < 340) {
          this.puffs.push({
            x: tb.x,
            y: tb.y,
            vx: -tb.vx * 0.08 + (Math.random() - 0.5) * 14 * this.d,
            vy: -tb.vy * 0.08 + (Math.random() - 0.5) * 14 * this.d,
            maxLife: 0.24 + Math.random() * 0.16,
            r: (1.0 + Math.random() * 1.1) * this.d,
            big: false,
            life: 0,
          });
        }
      }
      let hit = false;
      // Check collision against opposing team's snow wall first
      for (const bw of this.battleWalls) {
        if (bw.team === tb.team || bw.hp <= 0.14 || bw.fade < 0.3) continue;
        const wgy = this.h - 4 * this.d - this.pileAt(bw.x);
        const wTop = wgy - bw.height * Math.max(0.25, bw.hp);
        if (Math.abs(tb.x - bw.x) <= bw.width * 0.52 + tb.r * 0.6 && tb.y >= wTop && tb.y <= wgy + 4 * this.d) {
          this.emitSnowBurstAt(tb.x, tb.y, 9, 68 * this.d);
          bw.hp = Math.max(0.12, bw.hp - 0.11);
          bw.hitFlash = 0.25;
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (const e of this.elves) {
          if (e.mode !== 6 || e.team === tb.team || e.dragging || (e.iceReact ?? 'none') === 'freeze') continue;
          if (e.phase !== 1) continue;
          const egy = this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0);
          const isDucking = (e.battleDuckTimer ?? 0) > 0;
          const topHit = egy - (isDucking ? 22 : 42) * this.d * e.size;
          if (Math.abs(tb.x - e.x) < 17 * this.d * e.size && tb.y >= topHit && tb.y <= egy + 4 * this.d) {
            this.emitSnowBurstAt(tb.x, tb.y, 10, 78 * this.d);
            this.emitFunPopups(e.x, egy - 42 * this.d * e.size, 2, true);
            e.battleHitTimer = 0.45;
            e.battleDuckTimer = 0;
            if ((e.jumpY ?? 0) <= 0.5) e.jumpVy = 135 * this.d;
            hit = true;
            break;
          }
        }
      }
      const groundY = this.h - 4 * this.d - this.pileAt(tb.x);
      if (hit || tb.y >= groundY || tb.life >= tb.maxLife || tb.x < -30 * this.d || tb.x > this.w + 30 * this.d) {
        if (!hit && tb.y >= groundY && tb.x >= 0 && tb.x <= this.w) {
          this.emitSnowBurstAt(tb.x, groundY, 5, 42 * this.d);
        }
        this.teamBalls.splice(i, 1);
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
      if (m !== this.draggingElfSnowman) {
        m.life += dt;
      }
      if (m.endMode === 0) {
        if (m.collapsed) {
          const cp = m.collapseP ?? 0;
          if (cp < 1) {
            m.collapseP = Math.min(1, cp + dt / 0.24);
          } else {
            m.collapseWait = (m.collapseWait ?? 0) + dt;
            if (m.collapseWait >= this.collapseRebuildDelay) {
              m.collapsed = false;
              m.standingUp = true;
              m.collapseWait = 0;
            }
          }
          continue;
        } else if (m.standingUp) {
          const cp = Math.max(0, (m.collapseP ?? 0) - dt / 0.75);
          m.collapseP = cp;
          if (this.snowmanDebris.length < 260 && Math.random() < Math.min(1, dt * 42)) {
            const sc = Math.max(0.5, this.snowmanSize);
            const side = Math.random() < 0.5 ? -1 : 1;
            const startOffset = (16 + Math.random() * 24) * this.d * sc;
            const mgy = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
            this.snowmanDebris.push({
              x: m.x + side * startOffset,
              y: mgy - Math.random() * 14 * this.d * sc,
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
          if (cp <= 0) {
            m.collapseP = 0;
            m.standingUp = false;
            m.lean = 0;
          }
          continue;
        }
        const snowGroundY = this.h - 4 * this.d - this.pileAt(m.x);
        if (m === this.draggingElfSnowman) {
          if (performance.now() - this.elfSmDragLastTime > 45) {
            this.elfSmDragTiltTarget *= Math.max(0, 1 - 12 * dt);
          }
          m.lean += (this.elfSmDragTiltTarget - m.lean) * Math.min(1, 14 * dt);
        } else {
          // Gravity drop when lifted & released, or perched above missing gift
          if ((m.jumpY ?? 0) > 0 || (m.jumpVy ?? 0) !== 0) {
            m.jumpY = (m.jumpY ?? 0) + (m.jumpVy ?? 0) * dt;
            m.jumpVy = (m.jumpVy ?? 0) - 920 * this.d * dt;
            if ((m.jumpY ?? 0) <= 0) {
              const impactVy = Math.abs(m.jumpVy ?? 0);
              m.jumpY = 0;
              if (this.handleElfSnowmanLand(m, impactVy)) continue;
            }
          } else {
            const giftTopY = this.giftSurfaceYAt(m.x);
            const targetY = giftTopY !== null ? Math.min(snowGroundY, giftTopY) : snowGroundY;
            if (m.y === undefined) {
              m.y = targetY;
            } else if (giftTopY === null && m.y < snowGroundY - 4 * this.d) {
              m.jumpY = snowGroundY - m.y;
              m.y = snowGroundY;
              m.jumpVy = 0;
              m.breakOnLand = false;
            } else {
              m.y += (targetY - m.y) * Math.min(1, 10 * dt);
            }
          }
        }
        if (m === this.draggingElfSnowman) {
          // already handled tilt above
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
        // Giant overload timer: swells up, trembles/cracks for final 4s, then breaks apart at 10s!
        if ((m.giantLevel ?? 0) > 0 && (m.giantTimer ?? 0) > 0) {
          const curGs = m.giantScale ?? 1;
          const targetGs = m.giantTargetScale ?? 1;
          m.giantScale = curGs + (targetGs - curGs) * Math.min(1, dt * 7.5);
          m.giantTimer = (m.giantTimer ?? 0) - dt;
          if (m.giantTimer <= 4.0) {
            const pCrack = Math.min(1, Math.max(0, (4.0 - m.giantTimer) / 4.0));
            m.stressCrack = pCrack;
            m.lean += Math.sin(this.t * (20 + pCrack * 18)) * (0.28 + pCrack * 0.65) * 6 * dt;
            if (Math.random() < dt * (2 + pCrack * 7)) {
              const mgy = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
              this.emitSnowBurstAt(m.x + (Math.random() - 0.5) * 24 * this.d * m.giantScale, mgy - (18 + Math.random() * 28) * this.d * m.giantScale, 1, 38 * this.d);
            }
          } else {
            m.stressCrack = 0;
          }
          if (m.giantTimer <= 0 && m !== this.draggingElfSnowman) {
            this.collapseElfSnowman(m, 340 * this.d, 0);
            continue;
          }
        }
        // After 30 seconds: melt in the sun (day), break apart gradually at night (never while held or giant!)
        if (m !== this.draggingElfSnowman && (m.giantLevel ?? 0) === 0 && m.life >= 30) {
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
        maxLife: 4,
        seed: Math.random() * 100,
        stubTilt: (Math.random() - 0.5) * 0.42,
        stubLen: (8 + Math.random() * 9) * this.d * Math.max(0.75, Math.min(1.35, scale)),
        stubW: (3.2 + 2.6 * wF) * this.d * Math.max(0.72, Math.min(1.25, scale)),
      });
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

  private handleIcicleHitElf(e: ElfActor, hitX: number, iceWidth: number, len: number) {
    const egy = this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0);
    const hitY = egy - 34 * this.d * e.size;
    // Shatter falling icicle softly on elf (zero screen shake)
    this.shatterIcicle(hitX, hitY, this.stalactiteScale, iceWidth, false, len);
    this.emitSnowBurstAt(e.x, hitY, 9, 72 * this.d);

    // On sled or skis, react with a playful startle bump hop instead of freezing mid-air
    if (e.mode === 7 || e.mode === 8) {
      if (e.mode === 7) {
        const pax =
          e.sledRole === 'passenger'
            ? e
            : this.elves.find((o) => o.mode === 7 && o.sledRole === 'passenger');
        if (pax) {
          pax.sledJumpVy = Math.max(pax.sledJumpVy ?? 0, 155 * this.d);
          pax.sledBumpCd = 1.2;
        }
      } else {
        e.skiSubPhase = 'jump';
        e.skiTimer = 0;
        e.jumpVy = Math.max(e.jumpVy ?? 0, 175 * this.d);
      }
      this.emitFunPopups(e.x, egy - 40 * this.d * e.size, 3, true);
      return;
    }

    const pool: Array<'dizzy' | 'flee' | 'freeze' | 'revenge'> = ['dizzy', 'flee', 'freeze', 'revenge'];
    const canStartle =
      e.phase === 1 && (e.mode === 1 || e.mode === 3 || e.mode === 4 || e.mode === 5 || e.mode === 6);
    const pick = canStartle && Math.random() < 0.25 ? 'startle' : pool[Math.floor(Math.random() * pool.length)];

    e.iceReact = pick;
    e.iceReactTimer = 0;
    e.iceRevengeShot = false;
    e.iceStartleMode = e.mode;

    if (pick === 'dizzy') {
      e.iceReactDur = 2.35;
      e.jumpVy = 115 * this.d;
      this.emitFunPopups(e.x, egy - 42 * this.d * e.size, 3, true);
    } else if (pick === 'flee') {
      e.iceReactDur = 0.92;
      e.jumpVy = 215 * this.d;
      e.scurryTimer = 3.5;
      e.phase = 2;
      e.exitDir = e.x < this.w * 0.5 ? -1 : 1;
      e.dir = e.exitDir;
      this.emitFunPopups(e.x, egy - 44 * this.d * e.size, 3, false);
    } else if (pick === 'freeze') {
      e.iceReactDur = 2.5;
      e.jumpVy = 0;
      e.jumpY = 0;
    } else if (pick === 'revenge') {
      e.iceReactDur = 1.25;
      e.jumpVy = 125 * this.d;
    } else {
      // Activity-specific playful startle reaction
      e.iceReactDur = 1.15;
      e.jumpVy = 145 * this.d;
      if (e.mode === 3 && e.fishHoleX !== undefined) {
        e.fishRipple = 0.01;
        this.emitSnowBurstAt(e.fishHoleX, egy - 2 * this.d, 10, 68 * this.d);
      } else if (e.mode === 4) {
        const cf = this.campfires.find((f) => f.id === e.campFireId);
        if (cf) cf.flare = 1;
        this.emitFunPopups(e.x, egy - 38 * this.d * e.size, 3, true);
      } else if (e.mode === 5) {
        e.skateVx = -(e.skateVx ?? 0) * 0.6;
        this.emitSnowBurstAt(e.x, egy - 2 * this.d, 12, 82 * this.d);
      } else {
        this.emitSnowBurstAt(e.x, egy - 14 * this.d * e.size, 10, 74 * this.d);
      }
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
        } else {
          let hitElfSm: ElfSnowman | null = null;
          let hitElfSmBaseY = 0;
          if (this.snowmanOn) {
            for (const m of this.elfSnowmen) {
              if (m.endMode !== 0 || m.collapsed || m.standingUp || m === this.draggingElfSnowman) continue;
              const mBaseY = (m.y ?? (this.h - 4 * this.d - this.pileAt(m.x))) - (m.jumpY ?? 0);
              if (
                Math.abs(x - m.x) < 36 * this.d * this.snowmanSize &&
                ice.y + len >= mBaseY - 65 * this.d * this.snowmanSize &&
                ice.y <= mBaseY + 4 * this.d
              ) {
                hitElfSm = m;
                hitElfSmBaseY = mBaseY;
                break;
              }
            }
          }
          if (hitElfSm) {
            this.collapseElfSnowman(hitElfSm, 520 * this.d, 0);
            this.burst(hitElfSm.x, hitElfSmBaseY - 24 * this.d);
            this.shatterIcicle(x, hitElfSmBaseY - 42 * this.d * this.snowmanSize, this.stalactiteScale, ice.width, false, len);
            ice.state = 2;
            ice.timer = 0;
            continue;
          }
          let hitElf: ElfActor | null = null;
          for (const e of this.elves) {
            if (e.dragging || (e.iceReact ?? 'none') !== 'none') continue;
            const egy = this.h - 4 * this.d - this.pileAt(e.x) - (e.jumpY ?? 0);
            if (Math.abs(x - e.x) < 22 * this.d * e.size && ice.y + len >= egy - 38 * this.d * e.size && ice.y <= egy + 4 * this.d) {
              hitElf = e;
              break;
            }
          }
          if (hitElf) {
            this.handleIcicleHitElf(hitElf, x, ice.width, len);
            ice.state = 2;
            ice.timer = 0;
          } else {
            let hitGiftIdx = -1;
            for (let gi = this.gifts.length - 1; gi >= 0; gi--) {
              const g = this.gifts[gi];
              if (!g.landed && !g.parachute) continue;
              const hitHalfW = Math.max(14 * this.d, g.size * 0.65);
              if (
                Math.abs(x - g.x) <= hitHalfW &&
                ice.y + len >= g.y - g.size &&
                ice.y <= g.y + 4 * this.d
              ) {
                hitGiftIdx = gi;
                break;
              }
            }
            if (hitGiftIdx >= 0) {
              const [g] = this.gifts.splice(hitGiftIdx, 1);
              const cy = g.y - g.size * 0.5;
              this.shatterIcicle(x, cy, this.stalactiteScale, ice.width, false, len);
              this.launchGiftFirework(g);
              if (g.golden) {
                this.launchGiftFirework({ ...g, x: Math.max(24 * this.d, g.x - 34 * this.d) });
                this.launchGiftFirework({ ...g, x: Math.min(this.w - 24 * this.d, g.x + 34 * this.d) });
                this.emitFunPopups(g.x, cy - 10 * this.d, 10, true);
              }
              this.burst(g.x, cy);
              ice.state = 2;
              ice.timer = 0;
            } else if (ice.y + len >= groundY) {
              this.shatterIcicle(x, groundY, this.stalactiteScale, ice.width, true, len);
              ice.state = 2;
              ice.timer = 0;
            }
          }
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
    if (dtRaw <= 0 || dtRaw >= 0.25) {
      this.smoothDt = this.targetFrameDt;
    } else {
      const clamped = Math.min(0.05, Math.max(0.001, dtRaw));
      this.avgFrameMs = this.avgFrameMs * 0.85 + Math.min(66, dtRaw * 1000) * 0.15;
      // Track steady VSync cadence across 60/90/120/144Hz screens without locking to 60Hz
      if (clamped >= 0.004 && clamped <= 0.036) {
        this.targetFrameDt = this.targetFrameDt * 0.88 + clamped * 0.12;
      }
      const ratio = clamped / Math.max(0.001, this.smoothDt);
      if (ratio > 1.35 || ratio < 0.72) {
        // Fast adapt on refresh-rate transitions (e.g. LTPO / ProMotion 60Hz <-> 120Hz)
        this.smoothDt = this.smoothDt * 0.25 + clamped * 0.75;
      } else {
        // Light filter during steady VSync lock for jitter-free motion
        this.smoothDt = this.smoothDt * 0.42 + clamped * 0.58;
      }
    }
    const dt = this.smoothDt;
    this.t += dt;

    this.updateElves(dt);
    this.updateChairlift(dt);
    this.updateIcicles(dt);
    this.updateWeather(dt);
    this.beaconPhase += dt;
    this.updatePlowEffects(dt);
    this.updateFireworks(dt);
    this.updateFestiveEvents(dt);
    // Subtle cold breath wisps from active elves in chilly twilight/night air
    if (!this.batterySaverActive && this.elvesOn && this.elves.length > 0 && this.puffs.length < 320 && this.nightF > 0.25) {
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

    // Update flying water splash droplets from snowman hole plunges
    for (let wi = this.waterSplashes.length - 1; wi >= 0; wi--) {
      const ws = this.waterSplashes[wi];
      ws.life += dt;
      ws.vy += 780 * this.d * dt;
      ws.x += ws.vx * dt;
      ws.y += ws.vy * dt;
      if (ws.life >= ws.maxLife || ws.y > this.h + 20 * this.d) {
        this.waterSplashes.splice(wi, 1);
      }
    }

    // Snowman plunging into an ice fishing hole!
    if (this.snowmanSinking) {
      const prevP = this.snowmanSinkP;
      this.snowmanSinkP += dt / 0.78;
      this.snowmanX = this.snowmanSinkHoleX;
      this.snowmanJumpY = 0;
      const hgy = this.h - 4 * this.d - this.pileAt(this.snowmanSinkHoleX);
      this.snowmanY = hgy;
      if (prevP < 0.72 && Math.random() < dt * 26) {
        this.emitHoleWaterSplash(this.snowmanSinkHoleX, hgy, 2, 0.58);
      }
      if (this.snowmanSinkP >= 1) {
        this.snowmanSinking = false;
        this.snowmanSinkP = 0;
        this.snowmanScale = 0;
        this.collapsed = false;
        this.standingUp = false;
        this.snowmanRespawnTimer = this.snowmanRespawnDelay > 0 ? this.snowmanRespawnDelay : 2.8;
      }
    } else if (this.snowmanMelted) {
      // Only accessories stay on the ground with gentle fading steam wisps before regrowing safely away from the fire
      this.snowmanMeltedTimer += dt;
      this.snowmanJumpY = 0;
      this.snowmanJumpVy = 0;
      if (this.snowmanMeltedTimer < 1.8 && Math.random() < dt * 8) {
        if (this.puffs.length < 340) {
          this.puffs.push({
            x: this.snowmanMeltedX + (Math.random() - 0.5) * 26 * this.d,
            y: this.snowmanMeltedY - 2 * this.d,
            vx: (Math.random() - 0.5) * 14 * this.d,
            vy: -(20 + Math.random() * 24) * this.d,
            maxLife: 0.9 + Math.random() * 0.5,
            r: (2.2 + Math.random() * 2.0) * this.d,
            big: false,
            life: 0,
          });
        }
      }
      const keepDur = Math.max(4.5, this.snowmanRespawnDelay);
      if (this.snowmanMeltedTimer >= keepDur) {
        this.snowmanMelted = false;
        this.snowmanMeltedTimer = 0;
        const offset = this.snowmanMeltedFireX < this.w * 0.5 ? 92 * this.d : -92 * this.d;
        this.snowmanX = Math.max(36 * this.d, Math.min(this.w - 36 * this.d, this.snowmanMeltedFireX + offset));
        this.snowmanY = this.h - 4 * this.d - this.pileAt(this.snowmanX);
        this.snowmanScale = 0;
        this.snowmanRespawnTimer = 0;
      }
    } else {
      // Vertical fall / double-tap hop physics
      if (!this.draggingSnowman && (this.snowmanJumpY > 0 || this.snowmanJumpVy !== 0)) {
        this.snowmanJumpY += this.snowmanJumpVy * dt;
        this.snowmanJumpVy -= 920 * this.d * dt;
        if (this.snowmanJumpY <= 0) {
          const impactVy = Math.abs(this.snowmanJumpVy);
          this.snowmanJumpY = 0;
          if (!this.tryMergeMainSnowmanWithElf() && !this.trySplashSnowmanInHole(impactVy) && !this.tryMeltSnowmanOnFire()) {
            const landedOnGift = this.giftSurfaceYAt(this.snowmanX) !== null;
            if (landedOnGift) {
              this.breakOnLand = false;
              this.snowmanY = this.snowmanSupportYAt(this.snowmanX);
              if (impactVy > 150 * this.d && !this.collapsed && !this.standingUp) {
                this.snowmanJumpVy = impactVy * 0.22;
                this.emitSnowmanPowder(5, 0);
              } else {
                this.snowmanJumpVy = 0;
                this.wobbleV = (Math.random() < 0.5 ? 1 : -1) * 75;
              }
            } else if (this.trySlideSnowmanOnRink(impactVy, true)) {
              this.breakOnLand = false;
              this.snowmanJumpVy = 0;
            } else if (this.breakOnLand) {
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
      } else if (!this.draggingSnowman && this.snowmanScale > 0.35) {
        this.tryMeltSnowmanOnFire();
      }

      // Main giant snowman overload: swells, trembles/cracks for final 4s, then breaks apart at 10s!
      if (this.snowmanGiantLevel > 0 && this.snowmanGiantTimer > 0 && !this.collapsed && !this.standingUp && !this.snowmanSinking && !this.snowmanMelted) {
        this.snowmanGiantScale += (this.snowmanGiantTargetScale - this.snowmanGiantScale) * Math.min(1, dt * 7.5);
        this.snowmanGiantTimer -= dt;
        if (this.snowmanGiantTimer <= 4.0) {
          const pCrack = Math.min(1, Math.max(0, (4.0 - this.snowmanGiantTimer) / 4.0));
          this.snowmanStressCrack = pCrack;
          this.wobbleV += Math.sin(this.t * (20 + pCrack * 18)) * (95 + pCrack * 260) * dt;
          if (Math.random() < dt * (2 + pCrack * 7)) {
            this.emitSnowBurstAt(
              this.snowmanX + (Math.random() - 0.5) * 26 * this.d * this.snowmanGiantScale,
              this.snowmanY - (20 + Math.random() * 34) * this.d * this.snowmanGiantScale,
              1,
              42 * this.d
            );
          }
        } else {
          this.snowmanStressCrack = 0;
        }
        if (this.snowmanGiantTimer <= 0 && !this.draggingSnowman) {
          this.collapseSnowman(340 * this.d, 0);
        }
      } else if (this.snowmanGiantLevel === 0) {
        this.snowmanGiantScale += (1 - this.snowmanGiantScale) * Math.min(1, dt * 8);
        this.snowmanStressCrack = 0;
      }

      // Snowman playfully gliding & spinning across an active ice skating rink
      if (!this.draggingSnowman && !this.snowmanSinking && !this.snowmanMelted && Math.abs(this.snowmanIceSlideVx) > 2 * this.d) {
        const rk = this.skatingRinks.find((r) => r.id === this.snowmanIceRinkId);
        this.snowmanX += this.snowmanIceSlideVx * dt;
        this.snowmanIceSpin += (this.snowmanIceSlideVx / Math.max(18 * this.d, 38 * this.d)) * dt * 2.8;
        if (rk) {
          const leftLim = rk.x - rk.rx * 0.86;
          const rightLim = rk.x + rk.rx * 0.86;
          if (this.snowmanX < leftLim) {
            this.snowmanX = leftLim;
            this.snowmanIceSlideVx = Math.abs(this.snowmanIceSlideVx) * 0.72;
            this.emitSnowBurstAt(leftLim, this.snowmanY - 2 * this.d, 6, 48 * this.d);
          } else if (this.snowmanX > rightLim) {
            this.snowmanX = rightLim;
            this.snowmanIceSlideVx = -Math.abs(this.snowmanIceSlideVx) * 0.72;
            this.emitSnowBurstAt(rightLim, this.snowmanY - 2 * this.d, 6, 48 * this.d);
          }
          this.snowmanIceTrackAcc += dt * 16;
          while (this.snowmanIceTrackAcc >= 1) {
            this.snowmanIceTrackAcc -= 1;
            if (this.puffs.length < 340) {
              this.puffs.push({
                x: this.snowmanX + (Math.random() - 0.5) * 10 * this.d,
                y: this.snowmanY - 1 * this.d,
                vx: -this.snowmanIceSlideVx * 0.25 + (Math.random() - 0.5) * 20 * this.d,
                vy: -(16 + Math.random() * 24) * this.d,
                maxLife: 0.32 + Math.random() * 0.22,
                r: (1.2 + Math.random() * 1.4) * this.d,
                big: false,
                life: 0,
              });
            }
          }
        }
        this.snowmanIceSlideVx *= Math.max(0, 1 - dt * 0.62);
        if (Math.abs(this.snowmanIceSlideVx) <= 8 * this.d) {
          this.snowmanIceSlideVx = 0;
          this.snowmanIceSpin = 0;
        }
      }

      // Snowman growth, wobble, collapse, and smooth stand-up after 2 seconds
      const sx = this.snowmanX;
      const snowGroundY = this.h - 4 * this.d - this.pileAt(sx);
      const giftTopY = this.giftSurfaceYAt(sx);
      const targetY = giftTopY !== null ? Math.min(snowGroundY, giftTopY) : snowGroundY;
      if (!this.snowmanInit) {
        this.snowmanY = targetY;
        this.snowmanInit = true;
      } else if (
        !this.draggingSnowman &&
        giftTopY === null &&
        this.snowmanY < snowGroundY - 4 * this.d &&
        this.snowmanJumpY <= 0 &&
        this.snowmanJumpVy === 0
      ) {
        // Gift beneath the snowman disappeared or snowman moved off its edge -> natural gravity drop!
        this.snowmanJumpY = snowGroundY - this.snowmanY;
        this.snowmanY = snowGroundY;
        this.snowmanJumpVy = 0;
        this.breakOnLand = false;
      } else {
        this.snowmanY += (targetY - this.snowmanY) * Math.min(1, 10 * dt);
      }

      if (this.snowmanRespawnTimer > 0) {
        this.snowmanRespawnTimer = Math.max(0, this.snowmanRespawnTimer - dt);
      }
      const readyByPile = this.pileAt(sx) >= 6 * this.d;
      const readyByTime = !this.snowmanHasAppeared && this.t >= 20;
      const alreadyGrowing = this.snowmanScale > 0;
      if (
        !this.collapsed &&
        !this.standingUp &&
        this.snowmanRespawnTimer <= 0 &&
        (readyByPile || readyByTime || alreadyGrowing || this.snowmanPlowRespawnActive) &&
        this.snowmanScale < 1
      ) {
        this.snowmanScale = Math.min(1, this.snowmanScale + dt / 1.5);
        if (this.snowmanScale >= 1) {
          this.snowmanHasAppeared = true;
          this.snowmanPlowRespawnActive = false;
        }
      }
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

        const canSweepCollapsed = this.collapsed && this.collapseP >= 1;
        const canSweepStanding =
          this.plowRemoveSnowman &&
          this.snowmanOn &&
          this.snowmanScale > 0.25 &&
          !this.snowmanSinking &&
          !this.snowmanMelted &&
          !this.draggingSnowman;
        if ((canSweepCollapsed || canSweepStanding) && !this.rubbleOn) {
          const rel2 = (this.snowmanX - this.plowX) * this.plowDir;
          if (rel2 < frontRel + 10 * this.d && rel2 > -44 * this.d * sS) {
            this.rubbleOn = true;
            this.rubbleSize = this.snowmanSize;
            this.collapsed = false;
            this.standingUp = false;
            this.collapseP = 0;
            this.collapseWait = 0;
            this.snowmanScale = 0;
            this.plowPassCount = 0;
            this.plowRemoveSnowman = false;
            this.snowmanPlowRespawnActive = true;
            this.snowmanRespawnTimer =
              this.snowmanRespawnDelay > 0 ? this.snowmanRespawnDelay : 25 + Math.random() * 20;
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
    this.drawWeatherSky(c);
    this.drawStalactites(c);
    this.drawShoots(c);
    if (!this.snowmanFront) {
      this.drawMainSnowman(c);
      this.drawSnowmanDebris(c);
    }

    if (this.snowOn && !this.weatherSuppressSnow) {
      this.drawFlakes(c);
      this.drawLedges(c);
    } else if (this.gridShow) {
      this.drawLedges(c);
    } else if (this.snowOn && this.weatherSuppressSnow) {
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
    const glintCount = this.batterySaverActive ? 0 : 16;
    for (let g = 0; g < glintCount; g++) {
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
      this.drawMainSnowman(c);
      this.drawSnowmanDebris(c);
    }

    this.drawGifts(c);
    this.drawFireworks(c);
    this.drawIceShards(c);
    this.drawWaterSplashes(c);
    this.drawPuffs(c);
    this.drawSmoke(c);
    this.drawChairlift(c);
    this.drawSantaDust(c);
    this.drawSanta(c);
    this.drawPlow(c);
    this.drawPlowClods(c);
    this.drawElves(c);
    this.drawFestiveGarland(c);
    this.drawNyeSpectators(c);
    this.drawNyeOverlay(c);
    this.drawFunPopups(c);
    this.drawSnowSplats(c);
    this.drawWeatherRain(c);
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

  private ensurePerfSprites() {
    if (!this.softWhiteGlow) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const gCtx = cv.getContext('2d');
      if (gCtx) {
        const g = gCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255, 255, 255, 1)');
        g.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
        g.addColorStop(0.62, 'rgba(255, 255, 255, 0.24)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      }
      this.softWhiteGlow = cv;
    }
    if (!this.softGoldGlow) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const gCtx = cv.getContext('2d');
      if (gCtx) {
        const g = gCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255, 246, 200, 1)');
        g.addColorStop(0.32, 'rgba(255, 212, 108, 0.65)');
        g.addColorStop(0.68, 'rgba(255, 176, 66, 0.22)');
        g.addColorStop(1, 'rgba(255, 155, 48, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      }
      this.softGoldGlow = cv;
    }
    if (!this.smokeSoftSprite) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const gCtx = cv.getContext('2d');
      if (gCtx) {
        const g = gCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(176, 188, 208, 1)');
        g.addColorStop(0.55, 'rgba(148, 162, 186, 0.45)');
        g.addColorStop(1, 'rgba(138, 150, 170, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      }
      this.smokeSoftSprite = cv;
    }
    if (!this.craterDaySprite) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const gCtx = cv.getContext('2d');
      if (gCtx) {
        const g = gCtx.createRadialGradient(32, 35, 2, 32, 32, 32);
        g.addColorStop(0, 'rgba(54, 86, 128, 0.74)');
        g.addColorStop(0.55, 'rgba(108, 144, 186, 0.56)');
        g.addColorStop(1, 'rgba(186, 210, 236, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      }
      this.craterDaySprite = cv;
    }
    if (!this.craterNightSprite) {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const gCtx = cv.getContext('2d');
      if (gCtx) {
        const g = gCtx.createRadialGradient(32, 35, 2, 32, 32, 32);
        g.addColorStop(0, 'rgba(18, 34, 62, 0.88)');
        g.addColorStop(0.55, 'rgba(48, 78, 122, 0.72)');
        g.addColorStop(1, 'rgba(116, 152, 198, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      }
      this.craterNightSprite = cv;
    }
  }

  private getColorGlowSprite(r: number, g: number, b: number): HTMLCanvasElement {
    const rq = (r >> 4) << 4;
    const gq = (g >> 4) << 4;
    const bq = (b >> 4) << 4;
    const key = `${rq},${gq},${bq}`;
    const existing = this.glowSpriteCache.get(key);
    if (existing) return existing;
    if (this.glowSpriteCache.size >= 28) {
      const firstKey = this.glowSpriteCache.keys().next().value;
      if (firstKey !== undefined) this.glowSpriteCache.delete(firstKey);
    }
    const cv = document.createElement('canvas');
    cv.width = 48;
    cv.height = 48;
    const gCtx = cv.getContext('2d');
    if (gCtx) {
      const grad = gCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
      grad.addColorStop(0, 'rgba(255, 253, 244, 0.96)');
      grad.addColorStop(0.28, `rgba(${rq}, ${gq}, ${bq}, 0.72)`);
      grad.addColorStop(0.65, `rgba(${rq}, ${gq}, ${bq}, 0.22)`);
      grad.addColorStop(1, `rgba(${rq}, ${gq}, ${bq}, 0)`);
      gCtx.fillStyle = grad;
      gCtx.fillRect(0, 0, 48, 48);
    }
    this.glowSpriteCache.set(key, cv);
    return cv;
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

    // Photorealistic silky-smooth aurora borealis rendered with pre-baked Gaussian spectral sprites
    // Throttled offscreen redraw (~30fps) blitted every frame at full 60/120fps refresh rate
    if (this.auroraOn && this.nightF > 0.06) {
      this.ensureAuroraSprites();
      const slowDev = this.avgFrameMs > 26;
      const aw = slowDev
        ? Math.max(192, Math.min(288, Math.round(this.w * 0.26)))
        : Math.max(240, Math.min(360, Math.round(this.w * 0.32)));
      const ah = slowDev
        ? Math.max(108, Math.min(168, Math.round(this.h * 0.32)))
        : Math.max(128, Math.min(204, Math.round(this.h * 0.38)));
      let sizeChanged = false;
      if (!this.auroraCanvas || this.auroraW !== aw || this.auroraH !== ah) {
        this.auroraCanvas = document.createElement('canvas');
        this.auroraCanvas.width = aw;
        this.auroraCanvas.height = ah;
        this.auroraCtx = this.auroraCanvas.getContext('2d');
        this.auroraW = aw;
        this.auroraH = ah;
        sizeChanged = true;
      }
      // Adapt aurora redraw rate cleanly to display refresh rate (~60fps on 120Hz, ~45fps on 90Hz, ~31fps on 60Hz)
      const auroraInterval = slowDev
        ? 0.048
        : !this.batterySaverActive && this.avgFrameMs < 11.8
          ? 0.016
          : !this.batterySaverActive && this.avgFrameMs < 14.5
            ? 0.022
            : 0.032;
      const nf = Math.min(1, this.nightF);
      const needsAuroraRedraw =
        sizeChanged ||
        this.lastAuroraT < 0 ||
        this.lastAuroraColor !== this.auroraColor ||
        Math.abs(nf - this.lastAuroraNightF) > 0.015 ||
        this.t - this.lastAuroraT >= auroraInterval;

      if (needsAuroraRedraw) {
        this.lastAuroraT = this.t;
        this.lastAuroraColor = this.auroraColor;
        this.lastAuroraNightF = nf;
        const ac = this.auroraCtx;
        const sprites = this.auroraRaySprites;
        const rimSprite = this.auroraRimSprite;
        const washSprite = this.auroraWashSprite;
        if (ac && sprites && rimSprite && washSprite) {
          const t = this.t;
          ac.setTransform(1, 0, 0, 1, 0, 0);
          ac.globalCompositeOperation = 'source-over';
          ac.clearRect(0, 0, aw, ah);
          ac.globalCompositeOperation = 'lighter';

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

          const rayScale = slowDev ? 0.72 : 1;
          const layers: readonly [number, number, number, number, number, number, number, number, number][] = [
            [0, 0.54, 0.64, Math.round(34 * rayScale), 0.14, 1.8, 0.24, 0.11, 0.12],
            [1, 0.69, 0.70, Math.round(48 * rayScale), 0.21, 0.0, 0.34, 0.13, 0.36],
            [2, 0.78, 0.56, Math.round(42 * rayScale), 0.27, 2.7, 0.29, 0.10, 0.30],
            [1, 0.87, 0.42, Math.round(36 * rayScale), 0.33, 4.9, 0.22, 0.075, 0.24],
          ];
          const zenithX = aw * 0.5;
          // Pass 1: Skewed vertical spectral curtains
          for (let li = 0; li < layers.length; li++) {
            const [spIdx, yBase, hFrac, nRays, speed, phase, lAlpha, swayAmp] = layers[li];
            const sp = sprites[spIdx];
            const stepW = aw / nRays;
            const rayW = stepW * 3.25;
            for (let i = 0; i < nRays; i++) {
              const u = (i + 0.5) / nRays;
              const edgeS = Math.sin(u * Math.PI);
              const edgeFade = 0.22 + 0.78 * edgeS * Math.sqrt(Math.max(0, edgeS));

              const a1 = u * 4.2 + t * speed + phase;
              const a2 = u * 9.3 - t * speed * 1.38 + phase * 1.4;
              const a3 = u * 16.5 + t * speed * 2.1 + li * 1.7;
              const wave = Math.sin(a1) * 0.62 + Math.sin(a2) * 0.28 + Math.sin(a3) * 0.10;
              const slope = Math.cos(a1) * 0.55 + Math.cos(a2) * 0.32 + Math.cos(a3) * 0.13;
              const foldBoost = 0.56 + 0.92 * Math.min(1, slope * slope * 1.5);
              const sh1 = 0.5 + 0.5 * Math.sin(u * 18.0 - t * (0.78 + li * 0.22) + phase);
              const sh2 = 0.5 + 0.5 * Math.sin(u * 35.0 + t * (1.28 + li * 0.19) + li * 2.5);
              const shimmer = 0.38 + 0.62 * sh1 * sh1 * (0.68 + 0.32 * sh2);
              const rayAlpha = nf * lAlpha * edgeFade * foldBoost * shimmer;
              if (rayAlpha < 0.015) continue;

              const xBot = u * aw + Math.cos(a1) * aw * 0.022 * (li === 0 ? 0.6 : 1);
              const yBot = ah * (yBase + swayAmp * wave);
              const curH = ah * hFrac * (0.66 + 0.44 * sh1 + 0.14 * sh2);
              const tiltSkew = ((xBot - zenithX) / aw) * 0.28;
              const drawW = rayW * (0.85 + 0.35 * (1 - Math.abs(slope)));

              ac.setTransform(1, 0, tiltSkew, 1, xBot, yBot);
              ac.globalAlpha = Math.min(0.95, rayAlpha);
              ac.drawImage(sp, -drawW * 0.5, -curH, drawW, curH);
            }
          }
          // Pass 2: Glowing lower ionization rims (single identity transform)
          ac.setTransform(1, 0, 0, 1, 0, 0);
          for (let li = 0; li < layers.length; li++) {
            const [, yBase, , nRays, speed, phase, lAlpha, swayAmp, rimAlpha] = layers[li];
            if (rimAlpha <= 0) continue;
            const stepW = aw / nRays;
            const rw = stepW * 3.55;
            for (let i = 0; i < nRays; i += 2) {
              const u = (i + 0.5) / nRays;
              const edgeS = Math.sin(u * Math.PI);
              const edgeFade = 0.22 + 0.78 * edgeS * Math.sqrt(Math.max(0, edgeS));
              const a1 = u * 4.2 + t * speed + phase;
              const a2 = u * 9.3 - t * speed * 1.38 + phase * 1.4;
              const a3 = u * 16.5 + t * speed * 2.1 + li * 1.7;
              const wave = Math.sin(a1) * 0.62 + Math.sin(a2) * 0.28 + Math.sin(a3) * 0.10;
              const slope = Math.cos(a1) * 0.55 + Math.cos(a2) * 0.32 + Math.cos(a3) * 0.13;
              const foldBoost = 0.56 + 0.92 * Math.min(1, slope * slope * 1.5);
              const sh1 = 0.5 + 0.5 * Math.sin(u * 18.0 - t * (0.78 + li * 0.22) + phase);
              const sh2 = 0.5 + 0.5 * Math.sin(u * 35.0 + t * (1.28 + li * 0.19) + li * 2.5);
              const shimmer = 0.38 + 0.62 * sh1 * sh1 * (0.68 + 0.32 * sh2);
              const rayAlpha = nf * lAlpha * edgeFade * foldBoost * shimmer;
              if (rayAlpha < 0.025) continue;

              const xBot = u * aw + Math.cos(a1) * aw * 0.022 * (li === 0 ? 0.6 : 1);
              const yBot = ah * (yBase + swayAmp * wave);
              const rh = ah * (0.052 + 0.028 * sh1);
              ac.globalAlpha = Math.min(0.88, rayAlpha * (rimAlpha / lAlpha) * 1.25);
              ac.drawImage(rimSprite, xBot - rw * 0.5, yBot - rh * 0.62, rw, rh);
            }
          }
          ac.globalAlpha = 1;
          ac.globalCompositeOperation = 'source-over';
        }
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
      const mr = rr * 0.98;
      this.ensureMoonSprite();
      if (this.moonSprite) {
        const sprSz = mr * 7.6;
        c.drawImage(this.moonSprite, mx - sprSz * 0.5, my - sprSz * 0.5, sprSz, sprSz);
      } else {
        c.fillStyle = rgbCss(C_MOON);
        c.beginPath();
        c.arc(mx, my, mr, 0, Math.PI * 2);
        c.fill();
      }
      // Subtle living cloud wisps drifting slowly across the moon face
      c.save();
      c.beginPath();
      c.arc(mx, my, mr * 0.99, 0, Math.PI * 2);
      c.clip();
      for (let wi = 0; wi < 2; wi++) {
        const drift = (((this.t * (0.018 + wi * 0.008) + wi * 0.53) % 1) * 2.8 - 1.4) * mr;
        const wy = my + (wi === 0 ? -0.22 : 0.28) * mr;
        c.fillStyle = `rgba(22, 34, 62, ${(0.08 + 0.04 * wi).toFixed(3)})`;
        c.beginPath();
        c.ellipse(mx + drift, wy, mr * (0.58 + wi * 0.12), mr * (0.12 + wi * 0.03), -0.08, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  private ensureMoonSprite() {
    if (this.moonSprite) return;
    const size = 256;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const mr = size / 7.6; // matches sprSz = mr * 7.6
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const g = cv.getContext('2d');
    if (!g) return;

    // 1. Wide atmospheric winter moonlight halo & faint icy corona ring
    const halo = g.createRadialGradient(cx, cy, mr * 0.85, cx, cy, size * 0.49);
    halo.addColorStop(0, 'rgba(255, 248, 224, 0.48)');
    halo.addColorStop(0.18, 'rgba(218, 232, 255, 0.22)');
    halo.addColorStop(0.45, 'rgba(176, 206, 248, 0.08)');
    halo.addColorStop(1, 'rgba(160, 195, 242, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
    g.fill();

    // Faint frost corona ring
    const ring = g.createRadialGradient(cx, cy, mr * 1.95, cx, cy, mr * 2.75);
    ring.addColorStop(0, 'rgba(205, 228, 255, 0)');
    ring.addColorStop(0.5, 'rgba(220, 235, 255, 0.075)');
    ring.addColorStop(1, 'rgba(205, 228, 255, 0)');
    g.fillStyle = ring;
    g.beginPath();
    g.arc(cx, cy, mr * 2.75, 0, Math.PI * 2);
    g.fill();

    // 2. Spherical lunar body with warm-ivory center-left sunlight & limb darkening
    g.save();
    g.beginPath();
    g.arc(cx, cy, mr, 0, Math.PI * 2);
    g.clip();

    const sphere = g.createRadialGradient(cx - mr * 0.26, cy - mr * 0.24, mr * 0.08, cx, cy, mr * 1.02);
    sphere.addColorStop(0, '#FFFDF6');
    sphere.addColorStop(0.38, '#F2EEDF');
    sphere.addColorStop(0.72, '#D5D8DF');
    sphere.addColorStop(0.92, '#AAB2C2');
    sphere.addColorStop(1, '#848FA6');
    g.fillStyle = sphere;
    g.fillRect(cx - mr, cy - mr, mr * 2, mr * 2);

    // 3. Recognizable organic lunar maria (basalt plains)
    const maria: Array<[number, number, number, number]> = [
      [-0.44, -0.10, 0.36, 0.26], // Oceanus Procellarum
      [-0.22, -0.32, 0.30, 0.24], // Mare Imbrium
      [0.18, -0.28, 0.20, 0.22],  // Mare Serenitatis
      [0.34, -0.02, 0.24, 0.22],  // Mare Tranquillitatis
      [0.58, -0.16, 0.14, 0.18],  // Mare Crisium
      [0.44, 0.22, 0.18, 0.16],   // Mare Fecunditatis
      [-0.14, 0.22, 0.22, 0.20],  // Mare Nubium
      [-0.36, 0.18, 0.16, 0.15],  // Mare Humorum
    ];
    for (const [mxOff, myOff, mrx, ma] of maria) {
      const lx = cx + mxOff * mr;
      const ly = cy + myOff * mr;
      const lr = mrx * mr;
      const mg = g.createRadialGradient(lx, ly, lr * 0.1, lx, ly, lr);
      mg.addColorStop(0, `rgba(102, 112, 130, ${(ma * 1.45).toFixed(3)})`);
      mg.addColorStop(0.65, `rgba(116, 126, 142, ${(ma * 0.9).toFixed(3)})`);
      mg.addColorStop(1, 'rgba(130, 140, 155, 0)');
      g.fillStyle = mg;
      g.beginPath();
      g.arc(lx, ly, lr, 0, Math.PI * 2);
      g.fill();
    }

    // Fine organic highland/regolith mottling (deterministic pseudo-random)
    let seed = 4219;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 65; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * mr * 0.92;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      const pr = (0.02 + rng() * 0.065) * mr;
      const dark = rng() > 0.42;
      g.fillStyle = dark ? 'rgba(98, 108, 126, 0.10)' : 'rgba(255, 252, 240, 0.11)';
      g.beginPath();
      g.arc(px, py, pr, 0, Math.PI * 2);
      g.fill();
    }

    // 4. Delicate bright Tycho ejecta ray system
    const tx = cx - 0.10 * mr;
    const ty = cy + 0.62 * mr;
    g.strokeStyle = 'rgba(255, 254, 244, 0.18)';
    g.lineWidth = Math.max(0.7, mr * 0.022);
    for (let r = 0; r < 9; r++) {
      const ang = -Math.PI * 0.92 + r * 0.34;
      const rLen = (0.38 + (r % 3) * 0.24) * mr;
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(tx + Math.cos(ang) * rLen, ty + Math.sin(ang) * rLen);
      g.stroke();
    }

    // 5. Realistic sunlit craters (shadowed interior + bright sunlit rim)
    const craters: Array<[number, number, number]> = [
      [-0.10, 0.62, 0.068], // Tycho
      [-0.31, -0.02, 0.058], // Copernicus
      [-0.50, -0.04, 0.038], // Kepler
      [0.06, -0.46, 0.044],
      [0.24, 0.18, 0.040],
      [-0.18, -0.18, 0.034],
      [0.32, 0.42, 0.032],
      [-0.42, 0.36, 0.036],
      [0.02, 0.04, 0.028],
      [-0.06, -0.58, 0.030],
    ];
    for (const [cxo, cyo, cro] of craters) {
      const x0 = cx + cxo * mr;
      const y0 = cy + cyo * mr;
      const r0 = cro * mr;
      // Sunlit rim glow
      g.strokeStyle = 'rgba(255, 254, 242, 0.42)';
      g.lineWidth = Math.max(0.6, r0 * 0.24);
      g.beginPath();
      g.arc(x0 + r0 * 0.08, y0 + r0 * 0.08, r0, Math.PI * 0.72, Math.PI * 1.72);
      g.stroke();
      // Shadowed bowl
      g.fillStyle = 'rgba(92, 102, 122, 0.28)';
      g.beginPath();
      g.arc(x0 - r0 * 0.06, y0 - r0 * 0.06, r0 * 0.88, 0, Math.PI * 2);
      g.fill();
      // Bright central peak for Tycho/Copernicus
      if (cro >= 0.055) {
        g.fillStyle = 'rgba(255, 253, 242, 0.55)';
        g.beginPath();
        g.arc(x0, y0, r0 * 0.25, 0, Math.PI * 2);
        g.fill();
      }
    }

    // Subtle cool-blue crescent earthshine shading on bottom-right edge
    const limb = g.createLinearGradient(cx - mr * 0.9, cy - mr * 0.9, cx + mr, cy + mr);
    limb.addColorStop(0, 'rgba(255, 255, 245, 0.06)');
    limb.addColorStop(0.65, 'rgba(20, 30, 56, 0)');
    limb.addColorStop(1, 'rgba(26, 40, 74, 0.28)');
    g.fillStyle = limb;
    g.fillRect(cx - mr, cy - mr, mr * 2, mr * 2);

    g.restore();

    // Soft silver-ivory outer rim kiss so edge blends seamlessly into night sky
    g.strokeStyle = 'rgba(255, 252, 235, 0.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(cx, cy, mr, 0, Math.PI * 2);
    g.stroke();

    this.moonSprite = cv;
  }

  private drawSceneLights(c: CanvasRenderingContext2D, sc: BuiltScene) {
    const lv = Math.max(0, Math.min(1, this.nightF));
    const si = this.builtSceneIdx;
    const d = this.d;
    const w = this.w;
    const h = this.h;
    const glow = this.softGoldGlow;

    // 1. Drifting valley snow-mist ribbons for atmosphere across scenes
    const mistBaseY =
      si === 4 ? h * 0.655 : si === 6 ? h * 0.62 : si === 1 ? h * 0.63 : h * 0.59;
    const mistCount = si === 4 || si === 1 || si === 6 ? 3 : 2;
    const mistCol = lv > 0.45 ? '176, 206, 242' : '236, 244, 255';
    c.save();
    for (let m = 0; m < mistCount; m++) {
      const speed = (6 + m * 2.5) * d + this.snowGust * 0.45;
      const rw = w * (0.42 + (m % 2) * 0.16);
      const rh = (si === 4 ? 14 : 18 + m * 5) * d;
      const mx = (((this.t * speed + m * w * 0.47) % (w + rw)) - rw * 0.5);
      const my = mistBaseY + (m - 1) * 18 * d + Math.sin(this.t * 0.35 + m * 1.9) * 5 * d;
      const ma = (si === 4 ? 0.085 : 0.055) * (0.65 + 0.35 * Math.sin(this.t * 0.5 + m));
      c.fillStyle = `rgba(${mistCol}, ${ma.toFixed(3)})`;
      c.beginPath();
      c.ellipse(mx, my, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 2. Frozen lake (scene 4): aurora reflections, water/ice glint bands, diagonal gleam
    if (si === 4) {
      const ly = h * 0.665;
      const lrx = w * 0.47;
      const lry = h * 0.065;
      c.save();
      c.beginPath();
      c.ellipse(w * 0.5, ly, Math.max(1, lrx - 2 * d), Math.max(1, lry - 1.5 * d), 0, 0, Math.PI * 2);
      c.clip();

      if (this.auroraOn && lv > 0.12) {
        const crestOpt = AURORA_COLOR_OPTIONS[this.auroraColor] ?? AURORA_COLOR_OPTIONS[0];
        const ac = crestOpt.crest;
        const aa = Math.min(1, (lv - 0.12) / 0.6) * (0.14 + 0.08 * Math.sin(this.t * 0.7));
        for (let b = 0; b < 3; b++) {
          const bx = w * (0.3 + 0.2 * b) + Math.sin(this.t * 0.45 + b * 2.1) * w * 0.06;
          const by = ly + (b - 1) * lry * 0.38;
          c.fillStyle = `rgba(${ac[0]}, ${ac[1]}, ${ac[2]}, ${(aa * (0.65 + 0.35 * Math.sin(this.t * 1.1 + b))).toFixed(3)})`;
          c.beginPath();
          c.ellipse(bx, by, lrx * 0.38, lry * 0.42, 0, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Shimmering horizontal reflection streaks (sunlight by day, moonlight by night)
      const glintRgb = lv > 0.45 ? '220, 238, 255' : '255, 252, 240';
      for (let g = 0; g < 9; g++) {
        const seed = g * 1.73 + 0.5;
        const gx = w * (0.16 + ((seed * 0.37) % 0.68)) + Math.sin(this.t * 0.6 + seed) * 14 * d;
        const gy = ly + Math.sin(seed * 3.1) * lry * 0.68;
        const gw = (16 + (g % 3) * 12) * d * (0.85 + 0.25 * Math.sin(this.t * 1.8 + g));
        const ga = (0.14 + 0.24 * Math.pow(0.5 + 0.5 * Math.sin(this.t * 2.4 + g * 2.2), 2)) * (0.65 + 0.35 * lv);
        c.fillStyle = `rgba(${glintRgb}, ${ga.toFixed(3)})`;
        c.fillRect(gx - gw * 0.5, gy - 0.9 * d, gw, 1.8 * d);
      }

      // Slow diagonal specular gleam sweeping across the frozen lake
      const sweep = (this.t * 0.14) % 1.4 - 0.2;
      const sx = w * 0.5 - lrx + sweep * lrx * 2;
      c.fillStyle = `rgba(255, 255, 255, ${(0.07 + 0.05 * lv).toFixed(3)})`;
      c.beginPath();
      c.moveTo(sx - 18 * d, ly - lry);
      c.lineTo(sx + 10 * d, ly - lry);
      c.lineTo(sx - 12 * d, ly + lry);
      c.lineTo(sx - 40 * d, ly + lry);
      c.closePath();
      c.fill();

      // Tiny sparkling ice glints
      for (let k = 0; k < 6; k++) {
        const tw = Math.pow(Math.max(0, Math.sin(this.t * (2.6 + k * 0.35) + k * 2.7)), 6);
        if (tw > 0.08) {
          const px = w * (0.2 + ((k * 0.173) % 0.6));
          const py = ly + Math.cos(k * 2.3) * lry * 0.55;
          c.fillStyle = `rgba(255, 255, 255, ${(tw * 0.9).toFixed(3)})`;
          c.beginPath();
          c.arc(px, py, (1.2 + tw * 1.4) * d, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    }

    // 3. Festive swaying fairy-light garlands between village & Christmas market buildings
    if (si === 3 || si === 7) {
      const spans: Array<[number, number, number, number]> =
        si === 7
          ? [
              [0.34, 0.72, 0.40, 0.71],
              [0.64, 0.71, 0.70, 0.72],
              [0.12, 0.72, 0.36, 0.715],
              [0.65, 0.72, 0.92, 0.72],
            ]
          : [
              [0.40, 0.705, 0.46, 0.705],
              [0.46, 0.705, 0.55, 0.705],
              [0.87, 0.705, 0.93, 0.71],
            ];
      const sway = Math.sin(this.t * 1.55) * (2.2 * d + Math.abs(this.snowGust) * 0.12);
      c.save();
      for (let spIdx = 0; spIdx < spans.length; spIdx++) {
        const [x0f, y0f, x1f, y1f] = spans[spIdx];
        const x0 = w * x0f;
        const y0 = h * y0f;
        const x1 = w * x1f;
        const y1 = h * y1f;
        const cx = (x0 + x1) * 0.5 + sway * 0.45;
        const cy = (y0 + y1) * 0.5 + (si === 7 ? 14 : 10) * d + Math.abs(sway) * 0.25;
        c.strokeStyle = `rgba(38, 42, 48, ${(0.55 + 0.2 * lv).toFixed(3)})`;
        c.lineWidth = Math.max(0.9, 1.0 * d);
        c.beginPath();
        c.moveTo(x0, y0);
        c.quadraticCurveTo(cx, cy, x1, y1);
        c.stroke();

        const bulbs = si === 7 ? 7 : 5;
        for (let b = 1; b <= bulbs; b++) {
          const u = b / (bulbs + 1);
          const inv = 1 - u;
          const bx = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
          const by = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
          const col = TREE_COLORS[(b + spIdx * 2) % TREE_COLORS.length];
          const tw = 0.55 + 0.45 * Math.sin(this.t * 3.4 + b * 1.3 + spIdx * 2.1);
          const ba = (0.3 + 0.7 * lv) * (0.55 + 0.45 * tw);
          if (glow && lv > 0.15) {
            c.globalAlpha = ba * 0.26;
            const gr = 9 * d;
            c.drawImage(glow, bx - gr, by - gr, gr * 2, gr * 2);
            c.globalAlpha = 1;
          }
          c.fillStyle = rgbCss(col, ba);
          c.beginPath();
          c.arc(bx, by + 1.2 * d, 1.9 * d, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    }

    // 4. Warm flickering windows + mullions + snow reflection pools
    if (lv > 0.05) {
      for (let i = 0; i + 3 < sc.winRects.length; i += 4) {
        const x1 = sc.winRects[i];
        const y1 = sc.winRects[i + 1];
        const x2 = sc.winRects[i + 2];
        const y2 = sc.winRects[i + 3];
        const ww = x2 - x1;
        const wh = y2 - y1;
        const wcx = (x1 + x2) * 0.5;
        const wcy = (y1 + y2) * 0.5;
        const wi = i * 0.25;
        const flick =
          0.86 +
          0.09 * Math.sin(this.t * 5.2 + wi * 3.1) +
          0.05 * Math.sin(this.t * 11.7 + wi * 1.9);
        const wLv = lv * Math.max(0.68, Math.min(1.06, flick));

        if (glow) {
          c.save();
          c.globalAlpha = Math.min(0.45, 0.28 * wLv);
          const grx = ww * 1.15 + 10 * d;
          const gry = wh * 1.05 + 10 * d;
          c.drawImage(glow, wcx - grx, wcy - gry * 0.85, grx * 2, gry * 2);
          // Warm light spill cast onto the snow beneath the window
          c.globalAlpha = Math.min(0.32, 0.16 * wLv);
          c.drawImage(glow, wcx - grx * 1.15, y2 + wh * 0.15, grx * 2.3, wh * 1.3);
          c.restore();
        }

        c.fillStyle = `rgba(255, 200, 100, ${(36 * wLv) / 255})`;
        c.beginPath();
        c.roundRect(x1 - 4 * d, y1 - 4 * d, ww + 8 * d, wh + 8 * d, 4 * d);
        c.fill();
        c.fillStyle = `rgba(255, ${Math.round(198 + 20 * flick)}, ${Math.round(98 + 28 * flick)}, ${Math.min(1, (238 * wLv) / 255)})`;
        c.fillRect(x1, y1, ww, wh);
        // Subtle window mullion crossbars for cozy realism
        c.fillStyle = `rgba(92, 54, 30, ${(0.55 * lv).toFixed(3)})`;
        c.fillRect(wcx - Math.max(0.6, d * 0.55), y1, Math.max(1.2, d * 1.1), wh);
        c.fillRect(x1, wcy - Math.max(0.6, d * 0.55), ww, Math.max(1.2, d * 1.1));
      }

      // 5. Lamps with cached warm radial pools & snow ground glow
      for (let i = 0; i + 2 < sc.lampPts.length; i += 3) {
        const lx = sc.lampPts[i];
        const ly = sc.lampPts[i + 1];
        const lr = sc.lampPts[i + 2];
        const pulse = 0.92 + 0.08 * Math.sin(this.t * 3.1 + i * 1.7);
        const lLv = lv * pulse;
        if (glow) {
          c.save();
          c.globalAlpha = Math.min(0.62, 0.42 * lLv);
          const gr = lr * 7.2;
          c.drawImage(glow, lx - gr, ly - gr, gr * 2, gr * 2);
          // Soft lamp pool projected on the snowy ground below
          if (si !== 5) {
            c.globalAlpha = Math.min(0.35, 0.2 * lLv);
            c.drawImage(glow, lx - lr * 6.5, ly + lr * 6, lr * 13, lr * 5.2);
          }
          c.restore();
        }
        c.fillStyle = `rgba(255, 214, 130, ${(52 * lLv) / 255})`;
        c.beginPath();
        c.arc(lx, ly, lr * 3.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255, 240, 182, ${Math.min(1, (238 * lLv) / 255)})`;
        c.beginPath();
        c.arc(lx, ly, lr, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 6. Sapin (scene 5): gentle breathing glow around gifts & twinkling star halo
    if (si === 5 && glow) {
      const tx = w * 0.5;
      const tb = h * 0.86;
      const th = h * 0.4;
      const breath = 0.86 + 0.14 * Math.sin(this.t * 1.9);
      c.save();
      c.globalAlpha = (0.12 + 0.24 * lv) * breath;
      c.drawImage(glow, tx - th * 0.48, tb - th * 0.22, th * 0.96, th * 0.42);
      c.globalAlpha = (0.18 + 0.34 * lv) * (0.8 + 0.2 * Math.sin(this.t * 3.2));
      const sr = th * 0.15;
      c.drawImage(glow, tx - sr, tb - th - sr, sr * 2, sr * 2);
      c.restore();
    }

    // 7. Tree fairy lights (scene 5)
    for (let j = 0; j < sc.treeLights.length / 3; j++) {
      const tx = sc.treeLights[j * 3];
      const ty = sc.treeLights[j * 3 + 1];
      const col = TREE_COLORS[Math.floor(sc.treeLights[j * 3 + 2]) % TREE_COLORS.length];
      const tw = 0.5 + 0.5 * Math.sin(this.t * 3.2 + j * 1.7);
      const a = ((0.28 + 0.72 * lv) * (120 + 135 * tw)) / 255;
      c.fillStyle = rgbCss(col, a);
      c.beginPath();
      c.arc(tx, ty, (2.4 + 0.7 * tw) * d, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(col, a * 0.32);
      c.beginPath();
      c.arc(tx, ty, (6.0 + 1.8 * tw) * d, 0, Math.PI * 2);
      c.fill();
    }

    // 8. Wind-reactive chimney smoke with tiny warm rising embers at night
    const windPush = 16 * d + this.snowGust * 1.15;
    for (let s = 0; s + 1 < sc.smokePts.length; s += 2) {
      const sx0 = sc.smokePts[s];
      const sy0 = sc.smokePts[s + 1];
      for (let q = 0; q <= 7; q++) {
        const ph = (this.t * 0.2 + q * 0.125 + s * 0.07) % 1;
        const alpha = (1 - ph) * (0.28 + 0.1 * lv) * Math.min(1, ph * 6);
        const px = sx0 + ph * ph * windPush * 1.25 + Math.sin(ph * 6.5 + q + this.t * 0.8) * (3 + ph * 4) * d;
        const py = sy0 - ph * 52 * d;
        c.fillStyle = `rgba(218, 226, 238, ${alpha.toFixed(3)})`;
        c.beginPath();
        c.arc(px, py, (2.2 + ph * 8.2) * d, 0, Math.PI * 2);
        c.fill();
      }
      if (lv > 0.25) {
        for (let e = 0; e < 2; e++) {
          const ep = (this.t * 0.42 + e * 0.48 + s * 0.19) % 1;
          const ea = (1 - ep) * lv * 0.85;
          const ex = sx0 + ep * windPush * 0.9 + Math.sin(ep * 11 + e * 3 + this.t * 2) * 3.2 * d;
          const ey = sy0 - ep * 34 * d;
          c.fillStyle = `rgba(255, 194, 98, ${ea.toFixed(3)})`;
          c.beginPath();
          c.arc(ex, ey, (1.1 - ep * 0.5) * d, 0, Math.PI * 2);
          c.fill();
        }
      }
    }

    // 9. Ambient drifting frost sparkles / winter light-dust across scenes
    const moteCount = si === 1 || si === 6 || si === 5 ? 16 : 10;
    const moteRgb = si === 6 && this.auroraOn && lv > 0.2
      ? (AURORA_COLOR_OPTIONS[this.auroraColor] ?? AURORA_COLOR_OPTIONS[0]).crest
      : [232, 244, 255];
    for (let k = 0; k < moteCount; k++) {
      const seed = k * 3.71 + si * 1.13;
      const mx = ((k * 0.193 + this.t * (0.008 + (k % 3) * 0.004) + this.snowGust * 0.0004 * this.t) % 1) * w;
      const my = h * (0.50 + 0.36 * ((Math.sin(seed * 2.1) * 0.5 + 0.5))) + Math.sin(this.t * 0.9 + seed) * 10 * d;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(this.t * (1.8 + (k % 4) * 0.5) + seed), 3);
      if (tw > 0.15) {
        const ma = tw * (0.28 + 0.45 * lv);
        c.fillStyle = `rgba(${moteRgb[0]}, ${moteRgb[1]}, ${moteRgb[2]}, ${ma.toFixed(3)})`;
        c.beginPath();
        c.arc(mx, my, (1.0 + tw * 1.3) * d, 0, Math.PI * 2);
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

      // Deep dark glacial puncture hole inside the crater (cached sprite, 0 gradient alloc/frame)
      this.ensurePerfSprites();
      const holeSprite = this.nightF > 0.45 ? this.craterNightSprite : this.craterDaySprite;
      if (holeSprite) {
        c.drawImage(
          holeSprite,
          cr.x - cr.rx * 0.94,
          gy + 1.6 * this.d - ry * 0.84,
          cr.rx * 1.88,
          ry * 1.68
        );
      }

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

    this.ensurePerfSprites();
    if (this.softGoldGlow) {
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, 0.62 * gAlpha));
      c.drawImage(this.softGoldGlow, snowLightX - rx, snowLightY - ry, rx * 2, ry * 2);
      c.restore();
    }
  }

  private getCarriedGazeTarget(): { x: number; y: number } | null {
    if (this.useCachedCarriedGaze) return this.cachedCarriedGaze;
    if (this.draggingElf) {
      const e = this.draggingElf;
      const gY = this.h - 4 * this.d - this.pileAt(e.x);
      return { x: e.x, y: gY - (e.jumpY ?? 0) - 38 * this.d * e.size };
    }
    if (this.draggingSnowman) {
      const sc = this.snowmanScale * this.snowmanSize * Math.max(1, this.snowmanGiantScale);
      return { x: this.snowmanX, y: this.snowmanY - this.snowmanJumpY - 52 * this.d * sc };
    }
    if (this.draggingElfSnowman) {
      const m = this.draggingElfSnowman;
      const gY = m.y ?? (this.h - 4 * this.d - this.pileAt(m.x));
      const sc = this.snowmanSize * Math.max(1, m.giantScale ?? 1);
      return { x: m.x, y: gY - (m.jumpY ?? 0) - 52 * this.d * sc };
    }
    return null;
  }

  private drawMainSnowman(c: CanvasRenderingContext2D) {
    if (this.snowmanMelted) {
      this.drawMeltedSnowmanAccessories(c);
      return;
    }
    const prevSkipGaze = this.skipSnowmanGaze;
    if (this.draggingSnowman) this.skipSnowmanGaze = true;
    try {
      if (!this.snowmanSinking) {
        if (Math.abs(this.snowmanIceSlideVx) > 8 * this.d) {
          const spinScale = Math.cos(this.snowmanIceSpin);
          c.save();
          c.translate(this.snowmanX, this.snowmanY);
          c.rotate(Math.max(-0.14, Math.min(0.14, this.snowmanIceSlideVx / (450 * this.d))));
          c.scale(Math.abs(spinScale) < 0.22 ? (spinScale < 0 ? -0.22 : 0.22) : spinScale, 1);
          c.translate(-this.snowmanX, -this.snowmanY);
          this.drawSnowman(c);
          c.restore();
          return;
        }
        this.drawSnowman(c);
        return;
      }
      const p = Math.min(1, this.snowmanSinkP);
      const waterY = this.snowmanY + 4.5 * this.d;
      const sinkY = p * p * 98 * this.d * Math.max(0.6, this.snowmanSize);
      const narrow = 1 - p * 0.28;
      const wobble = Math.sin(p * 18) * 0.16 * (1 - p);
      c.save();
      c.beginPath();
      c.rect(0, 0, this.w, waterY);
      c.clip();
      c.translate(this.snowmanX, this.snowmanY + sinkY);
      c.rotate(wobble);
      c.scale(narrow, 1);
      c.translate(-this.snowmanX, -this.snowmanY);
      this.drawSnowman(c);
      c.restore();
    } finally {
      this.skipSnowmanGaze = prevSkipGaze;
    }
  }

  private drawMeltedSnowmanAccessories(c: CanvasRenderingContext2D) {
    if (!this.snowmanOn) return;
    const x = this.snowmanMeltedX;
    const gy = this.h - 4 * this.d - this.pileAt(x);
    const sc = Math.max(0.65, this.snowmanSize);
    const style = this.snowmanStyle;
    const nightGlow = this.nightF > 0.45 ? Math.min(1, (this.nightF - 0.45) / 0.25) : 0;

    c.save();
    c.translate(x, gy);
    c.scale(sc, sc);
    c.translate(-x, -gy);

    // Stick arms lying flat on the snow (no snowballs left!)
    c.strokeStyle = rgbCss(multiplyRgb(C_ARM, this.lightMul));
    c.lineCap = 'round';
    c.lineWidth = 1.8 * this.d;
    c.beginPath();
    c.moveTo(x - 24 * this.d, gy - 1.2 * this.d);
    c.lineTo(x - 11 * this.d, gy - 3.6 * this.d);
    c.moveTo(x + 12 * this.d, gy - 3.2 * this.d);
    c.lineTo(x + 25 * this.d, gy - 0.8 * this.d);
    c.stroke();

    if (style === 1) {
      // Red mittens
      c.fillStyle = rgbCss(multiplyRgb(C_RED, this.lightMul));
      c.beginPath();
      c.arc(x - 25 * this.d, gy - 1.2 * this.d, 2.8 * this.d, 0, Math.PI * 2);
      c.arc(x + 25.5 * this.d, gy - 0.8 * this.d, 2.8 * this.d, 0, Math.PI * 2);
      c.fill();
    } else if (style === 4) {
      // Ice prince star wand
      c.save();
      c.translate(x + 21 * this.d, gy - 2 * this.d);
      c.rotate(1.42);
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
      // Wizard wand
      c.save();
      c.translate(x + 21 * this.d, gy - 2 * this.d);
      c.rotate(1.42);
      c.strokeStyle = '#5C3D2E';
      c.lineWidth = 1.3 * this.d;
      c.beginPath();
      c.moveTo(0, 4 * this.d);
      c.lineTo(1.5 * this.d, -10 * this.d);
      c.stroke();
      c.fillStyle = '#FFD166';
      c.beginPath();
      c.arc(1.8 * this.d, -11.5 * this.d, 2.6 * this.d, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Scarf draped flat on the snow matching snowman style
    const scarfHex =
      style === 1
        ? '#16A34A'
        : style === 2
          ? '#7C2D12'
          : style === 3
            ? '#0284C7'
            : style === 4
              ? '#0EA5E9'
              : style === 5
                ? '#B91C1C'
                : style === 6
                  ? '#4338CA'
                  : style === 7
                    ? '#DC2626'
                    : style === 8
                      ? '#92400E'
                      : style === 9
                        ? '#475569'
                        : '#E63946';
    const stripeHex =
      style === 1 || style === 5 || style === 7
        ? '#FFFFFF'
        : style === 2 || style === 4 || style === 6 || style === 8
          ? '#FCD34D'
          : '#B02A37';
    c.save();
    c.translate(x - 1 * this.d, gy - 1.2 * this.d);
    c.rotate(-0.08);
    c.fillStyle = rgbCss(multiplyRgb(parseHex(scarfHex), this.lightMul));
    c.beginPath();
    c.roundRect(-12 * this.d, -2.1 * this.d, 24 * this.d, 4.2 * this.d, 1.4 * this.d);
    c.fill();
    c.beginPath();
    c.roundRect(7 * this.d, 0.2 * this.d, 9.5 * this.d, 3.6 * this.d, 1.3 * this.d);
    c.fill();
    c.fillStyle = rgbCss(multiplyRgb(parseHex(stripeHex), this.lightMul));
    c.fillRect(-6 * this.d, -2.0 * this.d, 2.2 * this.d, 4.0 * this.d);
    c.fillRect(3 * this.d, -2.0 * this.d, 2.2 * this.d, 4.0 * this.d);
    c.fillRect(11.5 * this.d, 0.3 * this.d, 1.8 * this.d, 3.4 * this.d);
    c.restore();

    // Coal eyes & buttons scattered right on the snow
    c.fillStyle = rgbCss(multiplyRgb(C_DARK, this.lightMul));
    for (const [cx, cy, cr] of [
      [-6.5, -2.8, 1.8],
      [4.5, -3.2, 1.7],
      [-2.2, -0.2, 1.9],
      [1.8, 0.8, 1.7],
      [8.5, -1.6, 1.6],
    ]) {
      c.beginPath();
      c.arc(x + cx * this.d, gy + cy * this.d, cr * this.d, 0, Math.PI * 2);
      c.fill();
    }

    // Bright orange carrot nose lying sideways
    c.save();
    c.translate(x + 2.5 * this.d, gy - 3.6 * this.d);
    c.rotate(0.24);
    c.fillStyle = rgbCss(multiplyRgb(C_CARROT, this.lightMul));
    c.beginPath();
    c.moveTo(-4.5 * this.d, -1.8 * this.d);
    c.lineTo(5.8 * this.d, 0);
    c.lineTo(-4.5 * this.d, 1.8 * this.d);
    c.closePath();
    c.fill();
    c.restore();

    // Exact hat / crown / helmet tilted on the snow beside the scarf
    const hatX = x - 14 * this.d;
    const hatY = gy - 2.6 * this.d;
    if (style === 0) {
      this.drawHat(c, hatX, hatY, -34);
    } else {
      c.save();
      c.translate(hatX, hatY);
      c.rotate((-34 * Math.PI) / 180);
      if (style === 1) {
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
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#2B6CB0'), this.lightMul));
        c.beginPath();
        c.roundRect(-8 * this.d, -10.5 * this.d, 16 * this.d, 10.5 * this.d, 4 * this.d);
        c.fill();
        c.fillStyle = rgbCss(multiplyRgb(parseHex('#DCE8F5'), this.lightMul));
        c.beginPath();
        c.roundRect(-9.8 * this.d, -4 * this.d, 4.2 * this.d, 8.5 * this.d, 2 * this.d);
        c.roundRect(5.6 * this.d, -4 * this.d, 4.2 * this.d, 8.5 * this.d, 2 * this.d);
        c.roundRect(-7.8 * this.d, -5.5 * this.d, 15.6 * this.d, 5 * this.d, 2 * this.d);
        c.fill();
      } else if (style === 4) {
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

    // Night lantern resting right beside the leftover accessories
    if (nightGlow > 0.02) {
      c.save();
      c.translate(x + 17 * this.d, gy - 11.5 * this.d);
      c.rotate(0.45);
      c.fillStyle = '#B87A14';
      c.fillRect(-4 * this.d, 2.5 * this.d, 8 * this.d, 1.8 * this.d);
      c.fillStyle = `rgba(255, 214, 102, ${(0.92 * nightGlow).toFixed(3)})`;
      c.beginPath();
      c.roundRect(-3.4 * this.d, 4.2 * this.d, 6.8 * this.d, 7.6 * this.d, 1.2 * this.d);
      c.fill();
      c.fillStyle = '#9C6214';
      c.fillRect(-4 * this.d, 11.4 * this.d, 8 * this.d, 1.8 * this.d);
      c.restore();
    }

    c.restore();
  }

  private drawWaterSplashes(c: CanvasRenderingContext2D) {
    if (this.waterSplashes.length === 0) return;
    c.save();
    for (const ws of this.waterSplashes) {
      const p = ws.life / ws.maxLife;
      const alpha = Math.max(0, 1 - p * p);
      if (alpha <= 0.02) continue;
      const ang = Math.atan2(ws.vy, ws.vx);
      const speed = Math.hypot(ws.vx, ws.vy);
      const stretch = Math.min(2.1, 1 + speed / (240 * this.d));
      c.save();
      c.globalAlpha = alpha * 0.9;
      c.translate(ws.x, ws.y);
      c.rotate(ang);
      c.fillStyle = ws.color;
      c.beginPath();
      c.ellipse(0, 0, ws.r * stretch, ws.r * 0.68, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  private drawSnowman(c: CanvasRenderingContext2D) {
    if (!this.snowmanOn || this.snowmanScale <= 0) return;
    const x = this.snowmanX;
    const gy = this.snowmanY - this.snowmanJumpY;
    const p = this.collapseP;
    const q = p * p * (3 - 2 * p);
    const sc = this.snowmanScale * this.snowmanSize * Math.max(1, this.snowmanGiantScale);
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

      this.ensurePerfSprites();
      if (this.softGoldGlow) {
        const hr = 20 * this.d;
        const prevA = c.globalAlpha;
        c.globalAlpha = prevA * Math.max(0, Math.min(1, 0.58 * nightGlow * flicker));
        c.drawImage(this.softGoldGlow, -hr, 9.5 * this.d - hr, hr * 2, hr * 2);
        c.globalAlpha = prevA;
      }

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

    // Jagged fracture cracks during initial shatter OR giant snowman overload
    if (!isRebuilding && ((q > 0.03 && q < 0.6) || this.snowmanStressCrack > 0.02)) {
      const shatterA = q > 0.03 && q < 0.6 ? Math.min(1, q * 4) * Math.max(0, 1 - Math.max(0, q - 0.25) / 0.35) : 0;
      const crackA = Math.max(shatterA, this.snowmanStressCrack);
      c.strokeStyle = rgbCss(lineColor, crackA * 0.95);
      c.lineWidth = (1.35 + this.snowmanStressCrack * 0.55) * this.d;
      c.beginPath();
      c.moveTo(bcx - 7 * this.d, bcy - ry * 0.75);
      c.lineTo(bcx - 2 * this.d, bcy - ry * 0.15);
      c.lineTo(bcx + 5 * this.d, bcy + ry * 0.28);
      if (crackA > 0.28) {
        c.moveTo(bcx + 4 * this.d, bcy - ry * 0.55);
        c.lineTo(bcx - 1 * this.d, bcy - ry * 0.1);
        c.moveTo(mcx + 4 * this.d, mcy - mry * 0.65);
        c.lineTo(mcx - 1.5 * this.d, mcy - mry * 0.05);
        c.lineTo(mcx + 3 * this.d, mcy + mry * 0.4);
      }
      if (this.snowmanStressCrack > 0.55) {
        c.moveTo(bcx - 2 * this.d, bcy - ry * 0.15);
        c.lineTo(bcx - 8 * this.d, bcy + ry * 0.35);
        c.moveTo(mcx - 1.5 * this.d, mcy - mry * 0.05);
        c.lineTo(mcx - 7 * this.d, mcy + mry * 0.28);
      }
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
      let gazeX = 0;
      let gazeY = 0;
      let trackingGaze = false;
      if (!this.skipSnowmanGaze && !this.collapsed && !this.standingUp && q < 0.15 && hReform > 0.25) {
        const target = this.getCarriedGazeTarget();
        if (target) {
          const headWorldX = x + (hcx - x) * sc;
          const headWorldY = gy + (hcy - gy) * sc;
          const gdx = target.x - headWorldX;
          const gdy = target.y - headWorldY;
          const gNorm = Math.max(1, Math.hypot(gdx, gdy, 48 * this.d));
          gazeX = gdx / gNorm;
          gazeY = gdy / gNorm;
          trackingGaze = true;
        }
      }
      const eyeOx = trackingGaze ? gazeX * 1.35 * this.d : 0;
      const eyeOy = trackingGaze ? gazeY * 1.45 * this.d : 0;

      c.save();
      c.globalAlpha *= faceAlpha;
      c.translate(hcx, hcy);
      c.rotate((65 * q * Math.PI) / 180);
      if (trackingGaze) {
        c.translate(gazeX * 1.15 * this.d, gazeY * 0.85 * this.d);
        c.rotate(gazeX * 0.1);
      }
      if (style === 3 || style === 1) {
        c.fillStyle = 'rgba(244, 114, 134, 0.45)';
        c.beginPath();
        c.arc(-4.6 * this.d, 1.2 * this.d, 1.6 * this.d, 0, Math.PI * 2);
        c.arc(4.6 * this.d, 1.2 * this.d, 1.6 * this.d, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = rgbCss(multiplyRgb(C_DARK, this.lightMul));
      c.beginPath();
      c.arc(-3.2 * this.d + eyeOx, -2 * this.d + eyeOy, 1.2 * this.d, 0, Math.PI * 2);
      c.arc(3.2 * this.d + eyeOx, -2 * this.d + eyeOy, 1.2 * this.d, 0, Math.PI * 2);
      c.fill();
      if (!showSunglasses) {
        const glintOx = trackingGaze ? gazeX * 0.42 * this.d : 0.34 * this.d;
        const glintOy = trackingGaze ? gazeY * 0.42 * this.d : -0.38 * this.d;
        c.fillStyle = 'rgba(255, 255, 255, 0.92)';
        c.beginPath();
        c.arc(-3.2 * this.d + eyeOx + glintOx, -2 * this.d + eyeOy + glintOy, 0.42 * this.d, 0, Math.PI * 2);
        c.arc(3.2 * this.d + eyeOx + glintOx, -2 * this.d + eyeOy + glintOy, 0.42 * this.d, 0, Math.PI * 2);
        c.fill();
      }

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
          if (trackingGaze) {
            c.fillStyle = 'rgba(255, 255, 255, 0.86)';
            c.beginPath();
            c.arc(lx + gazeX * 1.1 * this.d, -2.2 * this.d + gazeY * 0.65 * this.d, 0.62 * this.d, 0, Math.PI * 2);
            c.fill();
          } else {
            c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
            c.lineWidth = 0.75 * this.d;
            c.beginPath();
            c.moveTo(lx - 1.5 * this.d, -3.2 * this.d);
            c.lineTo(lx - 0.1 * this.d, -1.4 * this.d);
            c.stroke();
          }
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

  private giftSurfaceYAt(x: number): number | null {
    let bestTop: number | null = null;
    for (const g of this.gifts) {
      if (!g.landed || g.pushed) continue;
      const st = GIFT_STYLES[g.styleIdx % GIFT_STYLES.length];
      const dims = this.giftDimensions(g.size, st.shape);
      if (Math.abs(x - g.x) <= dims.w * 0.5 + 8 * this.d) {
        const topY = g.y - dims.h * 1.03;
        if (bestTop === null || topY < bestTop) {
          bestTop = topY;
        }
      }
    }
    return bestTop;
  }

  private snowmanSupportYAt(x: number): number {
    const snowGroundY = this.h - 4 * this.d - this.pileAt(x);
    const giftTop = this.giftSurfaceYAt(x);
    return giftTop !== null ? Math.min(snowGroundY, giftTop) : snowGroundY;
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

    this.ensurePerfSprites();

    // 1. Ground snow reflection pools from aerial bursts & opening gifts (cached glow sprites)
    for (const fl of this.fireworkFlashes) {
      if (!fl.groundGlow) continue;
      const k = fl.life / fl.maxLife;
      const a = Math.max(0, 1 - k) * 0.34;
      if (a <= 0.005) continue;
      const gy = this.h - 4 * this.d - this.pileAt(fl.x);
      const rx = fl.maxR * 2.4;
      const ry = fl.maxR * 0.52;
      const gs = this.getColorGlowSprite(fl.rgb.r, fl.rgb.g, fl.rgb.b);
      c.globalAlpha = a;
      c.drawImage(gs, fl.x - rx, gy - ry, rx * 2, ry * 2);
    }
    c.globalAlpha = 1;

    // 2. Lit smoke clouds (cached soft smoke sprite)
    const smokeSp = this.smokeSoftSprite;
    if (smokeSp) {
      for (const sm of this.fireworkSmoke) {
        const k = sm.life / sm.maxLife;
        const fade = Math.sin(Math.min(1, k * 4.5) * Math.PI * 0.5) * Math.pow(Math.max(0, 1 - k), 1.35);
        const sa = sm.alpha * fade;
        if (sa <= 0.006) continue;
        c.globalAlpha = Math.min(1, sa);
        c.drawImage(smokeSp, sm.x - sm.r, sm.y - sm.r, sm.r * 2, sm.r * 2);
      }
      c.globalAlpha = 1;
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

      // Golden spill on the snow & inside box (cached sprite)
      const glowA = Math.max(0, 1 - k * 1.35) * 0.72;
      if (glowA > 0.01 && this.softGoldGlow) {
        const gr = sz * 2.3;
        c.globalAlpha = glowA;
        c.drawImage(this.softGoldGlow, box.x - gr, box.y - h * 0.75 - gr, gr * 2, gr * 2);
        c.globalAlpha = 1;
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
      const fSprite = this.getColorGlowSprite(fl.rgb.r, fl.rgb.g, fl.rgb.b);
      c.globalAlpha = Math.min(1, flashA * 0.96);
      c.drawImage(fSprite, fl.x - r, fl.y - r, r * 2, r * 2);
      c.globalAlpha = 1;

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

      if (this.softGoldGlow) {
        const hr = 9.5 * this.d;
        c.drawImage(this.softGoldGlow, rk.x - hr, rk.y - hr, hr * 2, hr * 2);
      }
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
          const p1x = tIdx + 1 < tLen ? trailPoints[tIdx + 1].x : sp.x;
          const p1y = tIdx + 1 < tLen ? trailPoints[tIdx + 1].y : sp.y;
          const segFrac = (tIdx + 1) / (tLen + 1);
          const segRgb = lerpColor(coolEmber, headRgb, Math.min(1, 0.25 + segFrac * 0.75));
          c.strokeStyle = rgbCss(segRgb, alpha * segFrac * (sp.kind === 'willow' ? 0.92 : 0.78));
          c.lineWidth = Math.max(0.5 * this.d, sp.r * (0.35 + 0.65 * segFrac) * (1 - 0.35 * k));
          c.beginPath();
          c.moveTo(p0.x, p0.y);
          c.lineTo(p1x, p1y);
          c.stroke();
        }
      }

      const headR = sp.r * (1 - 0.35 * k);
      if (sp.kind !== 'ember' && sp.kind !== 'propellant') {
        const haloR = headR * (k < 0.22 ? 4.4 : 3.2);
        const hSprite = this.getColorGlowSprite(headRgb.r, headRgb.g, headRgb.b);
        c.globalAlpha = Math.min(1, alpha * 0.92);
        c.drawImage(hSprite, sp.x - haloR, sp.y - haloR, haloR * 2, haloR * 2);
        c.globalAlpha = 1;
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

  private drawSantaOverlays(c: CanvasRenderingContext2D, u: number, overrideNoseX?: number, overrideNoseY?: number) {
    // Glowing red Rudolph nose & turbo sparks
    const turboBoost = this.reindeerTurboTimer > 0 ? Math.min(1, this.reindeerTurboTimer / 0.6) : 0;
    const nosePulse = 0.72 + 0.28 * Math.sin(this.t * (turboBoost > 0 ? 18 : 6));
    const sprite = this.santaPhoto;
    const noseX =
      overrideNoseX !== undefined
        ? overrideNoseX
        : sprite && sprite.width > 0 && sprite.height > 0
          ? this.santaX + this.santaDir * ((-0.26 + 349.5 / 355) * (64 * u * (sprite.width / sprite.height)))
          : this.santaX + this.santaDir * (34 + 2 * 32 + 16) * u;
    const noseY =
      overrideNoseY !== undefined
        ? overrideNoseY
        : sprite && sprite.width > 0 && sprite.height > 0
          ? this.santaFeetY + (-0.84 + 80.5 / 138) * (64 * u)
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

  private drawSantaPreview(c: CanvasRenderingContext2D) {
    const px = this.w * 0.5;
    const py = this.h * this.santaHeightRatio;
    const u = this.d * this.santaScale * 0.95;

    // Subtle horizontal altitude guide line + percentage pill
    c.save();
    c.strokeStyle = 'rgba(255, 217, 125, 0.55)';
    c.lineWidth = Math.max(1, 1.2 * this.d);
    c.setLineDash([7 * this.d, 6 * this.d]);
    c.beginPath();
    c.moveTo(16 * this.d, py);
    c.lineTo(this.w - 16 * this.d, py);
    c.stroke();
    c.setLineDash([]);

    const pct = Math.round(this.santaHeightRatio * 100);
    const label = `Traîneau : ${pct} %`;
    c.font = `700 ${Math.round(12 * this.d)}px system-ui, sans-serif`;
    const tw = c.measureText(label).width;
    const bw = tw + 18 * this.d;
    const bh = 24 * this.d;
    const bx = Math.max(12 * this.d, Math.min(this.w - bw - 12 * this.d, px - bw * 0.5));
    const by = py > bh + 44 * this.d ? py - 58 * this.d : py + 18 * this.d;
    c.fillStyle = 'rgba(10, 28, 26, 0.85)';
    c.strokeStyle = 'rgba(255, 217, 125, 0.65)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.roundRect(bx, by, bw, bh, bh * 0.5);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFE39A';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, bx + bw * 0.5, by + bh * 0.52);

    // Subtle golden aura behind sleigh preview
    if (this.softGoldGlow) {
      c.globalAlpha = 0.28;
      const gr = 78 * u;
      c.drawImage(this.softGoldGlow, px - gr, py - 24 * u - gr * 0.65, gr * 2, gr * 1.3);
      c.globalAlpha = 1;
    }

    // Soft stardust trail behind centered sleigh
    for (let k = 1; k <= 16; k++) {
      const tx = px - (26 + k * 5.2) * u;
      const baseA = Math.max(0, 0.68 * (1 - k / 17));
      const twinkle = 0.45 + 0.55 * Math.sin(this.t * 8 + k * 1.8);
      c.fillStyle = `rgba(255, 246, 200, ${(baseA * twinkle).toFixed(3)})`;
      c.beginPath();
      c.arc(tx, py - 6 * u + Math.sin(this.t * 5 + k) * 2.5 * u, Math.max(0.6, (1.5 - k * 0.06) * u), 0, Math.PI * 2);
      c.fill();
    }

    const sprite = this.santaPhoto;
    const rig = this.santaRig;
    const bob = Math.abs(Math.sin(this.t * 7.2)) * 1.4 * u;
    if (sprite && sprite.width > 0 && sprite.height > 0) {
      const sh = 64 * u;
      const sw = sh * (sprite.width / sprite.height);
      const dx = -0.5 * sw;
      const dy = -0.84 * sh;
      c.translate(px, py - bob);
      if (rig) {
        const rx = sw / 355;
        const ry = sh / 138;
        for (const leg of rig.legs) {
          const phase = this.t * 7.2 + leg.deer * 1.15 + leg.phaseOffset;
          const isFront = leg.phaseOffset > 2.5;
          const stride = Math.sin(phase) + Math.sin(phase * 2) * 0.12;
          const ang = stride * (leg.amp * 0.85) + (isFront ? 0.12 : -0.12);
          c.save();
          c.translate(dx + leg.px * rx, dy + leg.py * ry);
          c.rotate(ang);
          c.drawImage(leg.canvas, (leg.ox - leg.px) * rx, (leg.oy - leg.py) * ry, leg.w * rx, leg.h * ry);
          c.restore();
        }
        c.drawImage(rig.body, dx, dy, sw, sh);
      } else {
        c.drawImage(sprite, dx, dy, sw, sh);
      }
    } else {
      // Crisp fallback sleigh silhouette centered at (px, py)
      c.translate(px, py - bob);
      c.scale(u, u);
      c.strokeStyle = '#FFD166';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-42, 4);
      c.lineTo(13, 4);
      c.quadraticCurveTo(21, 3, 22, -4);
      c.stroke();
      c.fillStyle = '#C62828';
      c.beginPath();
      c.roundRect(-36, -14, 48, 15, 5);
      c.fill();
      c.fillStyle = '#F7EFE6';
      c.beginPath();
      c.arc(-10, -22, 6, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#C62828';
      c.beginPath();
      c.moveTo(-16, -24);
      c.lineTo(-4, -24);
      c.lineTo(-15, -34);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  private drawSanta(c: CanvasRenderingContext2D) {
    if (this.santaPreview) {
      this.drawSantaPreview(c);
      return;
    }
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

      const rot = this.santaPitch * this.santaDir * 0.55 + gallopRock;
      c.save();
      c.translate(this.santaX, sleighAnchorY - gallopBob);
      c.rotate(rot);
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
      const noseLx = dx + (349.5 / 355) * sw;
      const noseLy = dy + (80.5 / 138) * sh;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const noseSx = noseLx * this.santaDir;
      const noseX = this.santaX + noseSx * cosR - noseLy * sinR;
      const noseY = sleighAnchorY - gallopBob + noseSx * sinR + noseLy * cosR;
      this.drawSantaOverlays(c, u, noseX, noseY);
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

  private drawVolumetricSnowball(
    c: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    sx: number,
    sy: number,
    rot: number,
    showGroundShadow = false
  ) {
    if (r <= 0.4) return;
    if (showGroundShadow) {
      c.fillStyle = this.nightF > 0.45 ? 'rgba(18, 36, 62, 0.36)' : 'rgba(98, 134, 174, 0.28)';
      c.beginPath();
      c.ellipse(cx, cy + r * sy - 0.6, r * sx * 1.08, Math.max(1.2, r * 0.24), 0, 0, Math.PI * 2);
      c.fill();
    }
    c.save();
    c.translate(cx, cy);
    c.scale(sx, sy);

    // Base ivory snow body with cool ambient tint at night
    c.fillStyle = this.nightF > 0.45 ? '#DCE8F8' : '#F8FBFF';
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();

    // Soft cool ice-blue crescent shading along lower-right hemisphere (zero RadialGradient alloc!)
    c.save();
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = this.nightF > 0.45 ? 'rgba(116, 154, 202, 0.55)' : 'rgba(166, 200, 234, 0.52)';
    c.beginPath();
    c.arc(r * 0.32, r * 0.36, r * 0.96, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = this.nightF > 0.45 ? '#EEF5FF' : '#FFFFFF';
    c.beginPath();
    c.arc(-r * 0.16, -r * 0.18, r * 0.86, 0, Math.PI * 2);
    c.fill();

    // Rotating compacted-snow dimples while rolling
    if (Math.abs(rot) > 0.001) {
      c.rotate(rot);
      c.fillStyle = 'rgba(150, 186, 222, 0.42)';
      c.beginPath();
      c.arc(r * 0.35, -r * 0.12, Math.max(0.7, r * 0.13), 0, Math.PI * 2);
      c.arc(-r * 0.28, r * 0.32, Math.max(0.6, r * 0.11), 0, Math.PI * 2);
      c.arc(-r * 0.15, -r * 0.38, Math.max(0.6, r * 0.10), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // Crisp rim outline
    c.strokeStyle = this.nightF > 0.45 ? 'rgba(130, 166, 208, 0.72)' : 'rgba(176, 206, 234, 0.82)';
    c.lineWidth = Math.max(0.65, r * 0.08);
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();

    c.restore();
  }

  private drawElfSnowmanBuild(
    c: CanvasRenderingContext2D,
    spotX: number,
    spotGy: number,
    bp: number,
    style: number,
    isDuo: boolean,
    workDir: number
  ) {
    // Seamless 0-pixel handoff: once bp >= 0.88 render the exact real full-size snowman!
    if (bp >= 0.88) {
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
      const savedSkipGaze = this.skipSnowmanGaze;
      const savedUseCached = this.useCachedCarriedGaze;
      const savedCachedGaze = this.cachedCarriedGaze;
      const realGazeTarget = this.getCarriedGazeTarget();
      const bounce = bp < 0.94 ? Math.sin(((bp - 0.88) / 0.06) * Math.PI) * 0.04 : 0;
      try {
        this.useCachedCarriedGaze = true;
        this.cachedCarriedGaze = realGazeTarget;
        this.skipSnowmanGaze = false;
        this.snowmanX = spotX;
        this.snowmanY = spotGy;
        this.snowmanJumpY = bounce * 35 * this.d;
        this.collapseP = 0;
        this.wobbleA = 0;
        this.rollAngle = 0;
        this.standingUp = false;
        this.collapsed = false;
        this.snowmanStyle = style;
        this.snowmanScale = 1;
        this.drawSnowman(c);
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
        this.skipSnowmanGaze = savedSkipGaze;
        this.useCachedCarriedGaze = savedUseCached;
        this.cachedCarriedGaze = savedCachedGaze;
      }
      return;
    }

    const sc = this.snowmanSize * this.d;
    c.save();
    c.translate(spotX, spotGy);
    c.scale(sc * workDir, sc);

    const bx = 0;
    const by = 0;
    // Exact full-size snowman dimensions matching drawSnowman()!
    const br = style === 2 ? 16 : 17.5;
    const mr = style === 2 ? 11.8 : 12.6;
    const hr = style === 4 ? 9.4 : 9.0;
    const standBy = -15;
    const standMy = standBy - 24.5;
    const standHy = standMy - 17.5;

    // Ground contact shadow + snow rolling trough during stage 1
    if (bp < 0.30) {
      const rp = bp / 0.30;
      const rollOffset = -(1 - rp) * 34;
      const curR = 6.2 + rp * (br - 6.2);
      c.fillStyle = this.nightF > 0.45 ? 'rgba(72, 108, 152, 0.32)' : 'rgba(150, 186, 220, 0.42)';
      c.beginPath();
      c.roundRect(bx - 36, by - 3.6, Math.max(3, 36 + rollOffset), 5.2, 2.5);
      c.fill();
      this.drawVolumetricSnowball(c, bx + rollOffset, by - curR + 2.5, curR, 1, 1, rp * Math.PI * 2.8, true);
      c.restore();
      return;
    }

    // 1. Settled base snowball with subtle squash when middle ball lands (0.44–0.52)
    const baseSquash = bp >= 0.44 && bp < 0.52 ? Math.sin(((bp - 0.44) / 0.08) * Math.PI) * 0.12 : 0;
    this.drawVolumetricSnowball(c, bx, standBy, br, 1 + baseSquash, 1 - baseSquash, 0, true);

    // 2. Middle torso snowball lifted in an arc onto the base (0.30–0.44), then patted smooth (0.44–0.54)
    if (bp >= 0.30) {
      if (bp < 0.44) {
        const lp = (bp - 0.30) / 0.14;
        const ease = 1 - Math.pow(1 - lp, 2);
        const mx = bx - (1 - ease) * 24;
        const my = standMy + (1 - ease) * 16 - Math.sin(lp * Math.PI) * 18;
        this.drawVolumetricSnowball(c, mx, my, mr * (0.72 + 0.28 * ease), 1, 1, (1 - ease) * 1.4);
      } else {
        const sq = bp < 0.52 ? Math.sin(((bp - 0.44) / 0.08) * Math.PI) * 0.14 : 0;
        const pat = bp < 0.54 ? Math.sin(this.t * 28) * 0.03 : 0;
        this.drawVolumetricSnowball(c, bx, standMy, mr, 1 + sq + pat, 1 - sq - pat, 0);
      }
    }

    // 3. Head snowball lifted onto the torso (0.54–0.68) — from helper side in duo!
    if (bp >= 0.54) {
      if (bp < 0.68) {
        const hp = (bp - 0.54) / 0.14;
        const ease = 1 - Math.pow(1 - hp, 2);
        const fromSide = isDuo ? 1 : -1;
        const hx = bx + fromSide * (1 - ease) * 24;
        const hy = standHy + (1 - ease) * 12 - Math.sin(hp * Math.PI) * 20;
        this.drawVolumetricSnowball(c, hx, hy, hr * (0.8 + 0.2 * ease), 1, 1, -fromSide * (1 - ease) * 1.5);
      } else {
        const hSq = bp < 0.75 ? Math.sin(((bp - 0.68) / 0.07) * Math.PI) * 0.13 : 0;
        this.drawVolumetricSnowball(c, bx, standHy, hr, 1 + hSq, 1 - hSq, 0);
      }
    }

    const torsoRestY = standMy;
    const headRestY = standHy;
    const accScale = 1.76;
    c.save();
    c.scale(accScale, accScale);
    const abx = 0;
    const aTorsoY = torsoRestY / accScale;
    const aHeadY = headRestY / accScale;
    const amr = mr / accScale;
    const ahr = hr / accScale;

    // 4. Progressive accessories matching the real upcoming ElfSnowman style!
    // 4a. Twig arms planted left & right (0.72–0.76)
    if (bp >= 0.72) {
      const ap = Math.min(1, (bp - 0.72) / 0.04);
      c.strokeStyle = '#6B4226';
      c.lineWidth = 1.4;
      c.lineCap = 'round';
      for (const side of [-1, 1]) {
        const ax0 = abx + side * (amr - 1.2);
        const ay0 = aTorsoY - 1;
        const ax1 = ax0 + side * 8.2 * ap;
        const ay1 = ay0 - 4.2 * ap;
        c.beginPath();
        c.moveTo(ax0, ay0);
        c.lineTo(ax1, ay1);
        if (ap > 0.6) {
          c.moveTo(ax1 - side * 2.2, ay1 + 1.1);
          c.lineTo(ax1 - side * 1.0, ay1 - 2.6);
        }
        c.stroke();
      }
    }

    // 4b. Coal eyes, dotted smile & 3 buttons (0.76–0.80)
    if (bp >= 0.76) {
      const cp = Math.min(1, (bp - 0.76) / 0.04);
      c.fillStyle = '#1E2430';
      if (cp > 0.15) {
        const buildTarget = this.getCarriedGazeTarget();
        let bgx = 0;
        let bgy = 0;
        if (buildTarget) {
          const headWorldY = spotGy + standHy * sc;
          const bdx = buildTarget.x - spotX;
          const bdy = buildTarget.y - headWorldY;
          const bNorm = Math.max(1, Math.hypot(bdx, bdy, 48 * this.d));
          bgx = (bdx / bNorm) * workDir;
          bgy = bdy / bNorm;
        }
        const bOx = buildTarget ? bgx * 0.82 : 0;
        const bOy = buildTarget ? bgy * 0.88 : 0;
        c.beginPath();
        c.arc(abx - 1.7 + bOx, aHeadY - 1.0 + bOy, 0.8, 0, Math.PI * 2);
        c.arc(abx + 1.7 + bOx, aHeadY - 1.0 + bOy, 0.8, 0, Math.PI * 2);
        c.fill();
        const gOx = buildTarget ? bgx * 0.25 : 0.22 * workDir;
        const gOy = buildTarget ? bgy * 0.25 : -0.24;
        c.fillStyle = 'rgba(255, 255, 255, 0.92)';
        c.beginPath();
        c.arc(abx - 1.7 + bOx + gOx, aHeadY - 1.0 + bOy + gOy, 0.26, 0, Math.PI * 2);
        c.arc(abx + 1.7 + bOx + gOx, aHeadY - 1.0 + bOy + gOy, 0.26, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1E2430';
      }
      if (cp > 0.45) {
        for (let si = -2; si <= 2; si++) {
          c.beginPath();
          c.arc(abx + si * 0.95, aHeadY + 1.4 - Math.abs(si) * 0.18, 0.42, 0, Math.PI * 2);
          c.fill();
        }
      }
      if (cp > 0.7) {
        for (let bi = 0; bi < 3; bi++) {
          c.beginPath();
          c.arc(abx, aTorsoY - 2.4 + bi * 2.6, 0.72, 0, Math.PI * 2);
          c.fill();
        }
      }
    }

    // 4c. Carrot nose sliding gently into place (0.80–0.83)
    if (bp >= 0.80) {
      const np = Math.min(1, (bp - 0.80) / 0.03);
      const slide = (1 - np) * 3.5;
      c.fillStyle = '#F27D23';
      c.beginPath();
      c.moveTo(abx + slide, aHeadY - 0.2);
      c.lineTo(abx + 5.4 + slide, aHeadY + 0.6);
      c.lineTo(abx + slide, aHeadY + 1.6);
      c.closePath();
      c.fill();
    }

    // 4d. Scarf / bow tie matching buildStyle (0.83–0.86)
    if (bp >= 0.83) {
      const sp = Math.min(1, (bp - 0.83) / 0.03);
      const scarfHex =
        style === 1 ? '#2E9E5B' : style === 3 ? '#2B6CB0' : style === 4 ? '#1D3557' :
        style === 5 ? '#B91C1C' : style === 6 ? '#6D28D9' : style === 7 ? '#9F1239' :
        style === 8 ? '#C2410C' : style === 9 ? '#0E7490' : '#D64550';
      const stripeHex =
        style === 1 ? '#D62F3A' : style === 3 ? '#90CDF4' : style === 4 ? '#FFD166' :
        style === 5 ? '#1F2937' : style === 6 ? '#FFD166' : style === 7 ? '#FFF7ED' :
        style === 8 ? '#FEF3C7' : style === 9 ? '#FCD34D' : '#B02A37';
      const neckY = aHeadY + ahr - 1.2;
      c.save();
      c.translate(abx, neckY);
      c.scale(sp, 1);
      if (style === 2) {
        c.fillStyle = '#C62828';
        c.beginPath();
        c.moveTo(0, 1);
        c.lineTo(-3.6, -0.8);
        c.lineTo(-3.6, 2.8);
        c.closePath();
        c.moveTo(0, 1);
        c.lineTo(3.6, -0.8);
        c.lineTo(3.6, 2.8);
        c.closePath();
        c.fill();
        c.beginPath();
        c.arc(0, 1, 1.1, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = scarfHex;
        c.beginPath();
        c.roundRect(-5.2, -0.8, 10.4, 2.9, 1);
        c.roundRect(1.8, 0.8, 2.8, 5.2 * sp, 1);
        c.fill();
        c.fillStyle = stripeHex;
        c.fillRect(-2.8, -0.5, 1.4, 2.3);
        c.fillRect(1.0, -0.5, 1.4, 2.3);
      }
      c.restore();
    }

    // 4e. Hat / headgear lowered gently onto the head with a tiny settle bounce (0.86–0.88+)
    if (bp >= 0.86) {
      const hp = Math.min(1, (bp - 0.86) / 0.03);
      const ease = 1 - Math.pow(1 - hp, 2);
      const dropY = (1 - ease) * 9;
      const bounce = bp >= 0.89 && bp < 0.94 ? Math.sin(((bp - 0.89) / 0.05) * Math.PI) * 1.4 : 0;
      const hatY = aHeadY - ahr + 1.0 - dropY - bounce;
      c.save();
      c.translate(abx, hatY);
      if (style === 1) {
        c.fillStyle = '#D32F2F';
        c.beginPath();
        c.moveTo(-5.2, 0);
        c.quadraticCurveTo(0, -10.5, 5.2, 0);
        c.closePath();
        c.fill();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.roundRect(-5.8, -1.4, 11.6, 2.6, 1.2);
        c.fill();
        c.beginPath();
        c.arc(1.6, -7.8, 1.7, 0, Math.PI * 2);
        c.fill();
      } else if (style === 2) {
        c.fillStyle = '#3B2A22';
        c.beginPath();
        c.ellipse(0, 0, 6.4, 1.4, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(0, -0.6, 4.4, Math.PI, 0);
        c.fill();
        c.fillStyle = '#FFD166';
        c.fillRect(-4.3, -1.7, 8.6, 1.1);
      } else if (style === 3) {
        c.fillStyle = '#2B6CB0';
        c.beginPath();
        c.roundRect(-5.0, -6.5, 10.0, 6.5, 2.4);
        c.fill();
        c.fillStyle = '#DCE8F5';
        c.beginPath();
        c.roundRect(-6.0, -2.5, 2.6, 5.2, 1.2);
        c.roundRect(3.4, -2.5, 2.6, 5.2, 1.2);
        c.roundRect(-4.8, -3.4, 9.6, 3.0, 1.2);
        c.fill();
      } else if (style === 4) {
        c.fillStyle = '#FFD166';
        c.beginPath();
        c.moveTo(-4.6, 0);
        c.lineTo(-5.2, -5.0);
        c.lineTo(-2.3, -2.2);
        c.lineTo(0, -6.5);
        c.lineTo(2.3, -2.2);
        c.lineTo(5.2, -5.0);
        c.lineTo(4.6, 0);
        c.closePath();
        c.fill();
        c.fillStyle = '#38BDF8';
        c.beginPath();
        c.arc(0, -2.0, 1.0, 0, Math.PI * 2);
        c.fill();
      } else if (style === 5) {
        c.fillStyle = '#1E1B24';
        c.beginPath();
        c.moveTo(-7.6, -0.6);
        c.quadraticCurveTo(-4.8, -5.6, 0, -6.5);
        c.quadraticCurveTo(4.8, -5.6, 7.6, -0.6);
        c.closePath();
        c.fill();
        c.fillStyle = '#C81E1E';
        c.fillRect(-5.0, -1.0, 10.0, 1.4);
      } else if (style === 6) {
        c.fillStyle = '#1E2B6B';
        c.beginPath();
        c.ellipse(0, 0, 7.4, 1.5, 0, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(-4.4, -0.3);
        c.quadraticCurveTo(-0.5, -6.5, 2.8, -11.4);
        c.quadraticCurveTo(2.3, -5.8, 4.4, -0.3);
        c.closePath();
        c.fill();
        c.fillStyle = '#F59E0B';
        c.fillRect(-4.2, -1.5, 8.4, 1.2);
      } else if (style === 7) {
        c.fillStyle = '#FFFDF9';
        c.beginPath();
        c.arc(-2.6, -5.8, 2.6, 0, Math.PI * 2);
        c.arc(2.6, -5.8, 2.6, 0, Math.PI * 2);
        c.arc(0, -7.0, 3.0, 0, Math.PI * 2);
        c.roundRect(-4.4, -5.2, 8.8, 5.4, 1.0);
        c.fill();
        c.fillStyle = '#DC2626';
        c.fillRect(-4.2, -1.4, 8.4, 1.1);
      } else if (style === 8) {
        c.fillStyle = '#6B4226';
        c.beginPath();
        c.ellipse(0, 0, 7.4, 1.4, 0, 0, Math.PI * 2);
        c.fill();
        c.fillRect(-4.0, -5.2, 8.0, 5.0);
        c.fillStyle = '#FFD166';
        c.fillRect(-1.2, -2.0, 2.4, 1.5);
      } else if (style === 9) {
        c.fillStyle = '#94A3B8';
        c.beginPath();
        c.arc(0, 0, 4.8, Math.PI, 0);
        c.fill();
        c.fillStyle = '#F5EFE0';
        c.beginPath();
        c.moveTo(-4.6, -2.6);
        c.lineTo(-7.2, -5.8);
        c.lineTo(-3.4, -4.0);
        c.closePath();
        c.moveTo(4.6, -2.6);
        c.lineTo(7.2, -5.8);
        c.lineTo(3.4, -4.0);
        c.closePath();
        c.fill();
      } else {
        // Classic black top hat with red band
        c.fillStyle = '#1E2430';
        c.beginPath();
        c.roundRect(-7.2, -1.2, 14.4, 2.2, 1);
        c.roundRect(-4.6, -8.8, 9.2, 8.0, 1);
        c.fill();
        c.fillStyle = '#DC2626';
        c.fillRect(-4.6, -2.6, 9.2, 1.6);
      }
      c.restore();
    }
    c.restore(); // close accScale
    c.restore(); // close world-space snowman transform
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
      const savedGiantScale = this.snowmanGiantScale;
      const savedStressCrack = this.snowmanStressCrack;
      const savedSkipGaze = this.skipSnowmanGaze;
      const savedUseCached = this.useCachedCarriedGaze;
      const savedCachedGaze = this.cachedCarriedGaze;
      const realGazeTarget = this.getCarriedGazeTarget();
      try {
        this.useCachedCarriedGaze = true;
        this.cachedCarriedGaze = realGazeTarget;
        for (const m of this.elfSnowmen) {
          const gy = this.h - 4 * this.d - this.pileAt(m.x);
          this.snowmanX = m.x;
          this.snowmanY = m.y ?? gy;
          this.snowmanJumpY = m.jumpY ?? 0;
          this.wobbleA = m.lean;
          this.rollAngle = 0;
          this.standingUp = false;
          this.snowmanStyle = m.style === savedStyle ? this.pickElfSnowmanStyle() : m.style;
          this.snowmanScale = 1;
          this.snowmanSize = savedSize;
          this.snowmanGiantScale = Math.max(1, m.giantScale ?? 1);
          this.snowmanStressCrack = m.stressCrack ?? 0;
          this.skipSnowmanGaze = m === this.draggingElfSnowman;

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
            this.collapseP = m.collapseP ?? 0;
            this.collapsed = Boolean(m.collapsed);
            this.standingUp = Boolean(m.standingUp);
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
        this.snowmanGiantScale = savedGiantScale;
        this.snowmanStressCrack = savedStressCrack;
        this.skipSnowmanGaze = savedSkipGaze;
        this.useCachedCarriedGaze = savedUseCached;
        this.cachedCarriedGaze = savedCachedGaze;
      }
    }

    // Draw lingering frozen fishing holes icing over gently after elves depart
    if (this.frozenHoles.length > 0) {
      for (const fh of this.frozenHoles) {
        const prog = fh.life / fh.maxLife;
        const fade = prog < 0.72 ? 1 : Math.max(0, 1 - (prog - 0.72) / 0.28);
        if (fade <= 0.02) continue;
        const hgy = this.h - 4 * this.d - this.pileAt(fh.x);
        const rx = fh.rx;
        const ry = rx * 0.34;
        const freezeP = Math.min(1, prog * 1.45);
        c.save();
        c.globalAlpha = fade;
        // Raised snow rim
        c.fillStyle = this.nightF > 0.45 ? 'rgba(198, 222, 248, 0.76)' : 'rgba(255, 255, 255, 0.88)';
        c.beginPath();
        c.ellipse(fh.x, hgy + 1.5 * this.d, rx * 1.24, ry * 1.32, 0, 0, Math.PI * 2);
        c.fill();
        // Arctic water base
        c.fillStyle = this.nightF > 0.45 ? 'rgba(18, 56, 98, 0.88)' : 'rgba(34, 102, 148, 0.84)';
        c.beginPath();
        c.ellipse(fh.x, hgy + 1.8 * this.d, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
        // Growing translucent frost ice crust from edge
        c.fillStyle = `rgba(210, 238, 255, ${0.25 + 0.55 * freezeP})`;
        c.beginPath();
        c.ellipse(fh.x, hgy + 1.8 * this.d, rx * (0.4 + 0.6 * freezeP), ry * (0.4 + 0.6 * freezeP), 0, 0, Math.PI * 2);
        c.fill();
        // Subtle frost crack lines
        c.strokeStyle = `rgba(255, 255, 255, ${0.35 + 0.45 * freezeP})`;
        c.lineWidth = Math.max(0.7, 0.9 * this.d);
        c.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = fh.seed + k * 1.57;
          c.moveTo(fh.x, hgy + 1.8 * this.d);
          c.lineTo(fh.x + Math.cos(ang) * rx * 0.78, hgy + 1.8 * this.d + Math.sin(ang) * ry * 0.78);
        }
        c.stroke();
        if (fh.ripple > 0) {
          c.strokeStyle = `rgba(235, 250, 255, ${(1 - fh.ripple) * 0.7})`;
          c.lineWidth = Math.max(0.8, 1.1 * this.d);
          c.beginPath();
          c.ellipse(fh.x, hgy + 1.8 * this.d, rx * (0.3 + fh.ripple * 0.9), ry * (0.3 + fh.ripple * 0.9), 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      }
    }

    // Draw cozy campfires (stone ring, snow melt depression, stacked logs, flickering flames & cached gold glow)
    if (this.campfires.length > 0) {
      this.ensurePerfSprites();
      for (const cf of this.campfires) {
        const cgy = this.h - 4 * this.d - this.pileAt(cf.x);
        const fs = cf.size * this.d;
        const flicker = 0.88 + 0.12 * Math.sin(this.t * 11.5 + cf.seed) * Math.cos(this.t * 7.2);
        const heat = cf.burnLevel * (1 + cf.flare * 0.55) * flicker;
        c.save();
        // Warm golden light pool on snow and surrounding elves (cached sprite, zero RadialGradient)
        if (this.softGoldGlow && heat > 0.04) {
          const gr = (58 + 38 * Math.min(1.4, heat)) * fs;
          c.globalAlpha = Math.min(0.85, (0.28 + 0.42 * this.nightF) * Math.min(1.25, heat));
          c.drawImage(this.softGoldGlow, cf.x - gr, cgy - 12 * fs - gr * 0.72, gr * 2, gr * 1.55);
          c.globalAlpha = 1;
        }
        // Melted snow depression appears only once the fire begins warming the ground
        if (heat > 0.06) {
          const meltA = Math.min(1, (heat - 0.06) * 2.2);
          c.fillStyle = this.nightF > 0.45
            ? `rgba(32, 26, 24, ${0.82 * meltA})`
            : `rgba(62, 48, 38, ${0.65 * meltA})`;
          c.beginPath();
          c.ellipse(cf.x, cgy + 1.4 * fs, 16 * fs * Math.min(1, 0.55 + 0.45 * meltA), 4.6 * fs, 0, 0, Math.PI * 2);
          c.fill();
        }
        // Ring of smooth river stones appearing one by one as elves place them!
        const stones = Math.max(0, Math.min(7, cf.stones));
        for (let si = 0; si < stones; si++) {
          const ang = (si / 7) * Math.PI * 2 + 0.2;
          const sx = cf.x + Math.cos(ang) * 14.5 * fs;
          const sy = cgy + 1.4 * fs + Math.sin(ang) * 3.6 * fs;
          const sr = (2.8 + (si % 2) * 0.7) * fs;
          c.fillStyle = '#525B66';
          c.beginPath();
          c.ellipse(sx, sy, sr * 1.15, sr * 0.72, 0, 0, Math.PI * 2);
          c.fill();
          if (heat > 0.08) {
            c.fillStyle = `rgba(255, 168, 72, ${Math.min(0.65, heat * 0.55)})`;
            c.beginPath();
            c.ellipse(sx + (cf.x - sx) * 0.16, sy - sr * 0.12, sr * 0.65, sr * 0.42, 0, 0, Math.PI * 2);
            c.fill();
          }
        }
        // Stacked firewood logs growing as elves bring them
        const logCount = Math.max(0, Math.min(6, cf.logs));
        const isCharred = cf.state === 'dying';
        const barkCol = isCharred ? '#2E2320' : '#6B4226';
        const endCol = isCharred ? '#5A3422' : '#D4A373';
        const logSpecs = [
          { x: -1, y: -1.5, len: 18, ang: 0.16 },
          { x: 1, y: -2.0, len: 18, ang: -0.22 },
          { x: -3.5, y: -4.2, len: 16, ang: 0.62 },
          { x: 3.5, y: -4.2, len: 16, ang: -0.62 },
          { x: 0, y: -5.5, len: 15, ang: 0.92 },
          { x: 0, y: -5.2, len: 15, ang: -0.92 },
        ];
        for (let li = 0; li < logCount; li++) {
          const sp = logSpecs[li];
          c.save();
          c.translate(cf.x + sp.x * fs, cgy + sp.y * fs);
          c.rotate(sp.ang);
          c.fillStyle = barkCol;
          c.beginPath();
          c.roundRect(-sp.len * 0.5 * fs, -2.1 * fs, sp.len * fs, 4.2 * fs, 1.8 * fs);
          c.fill();
          c.fillStyle = endCol;
          c.beginPath();
          c.arc(sp.len * 0.5 * fs, 0, 1.8 * fs, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
        // Glowing dying coals on charred wood
        if (heat > 0.05) {
          for (let ci = 0; ci < 5; ci++) {
            const ex = cf.x + (-6 + ci * 3) * fs;
            const ey = cgy - (1.2 + (ci % 2) * 1.4) * fs;
            c.fillStyle = ci % 2 === 0
              ? `rgba(255, 110, 30, ${Math.min(0.95, 0.45 + 0.5 * heat)})`
              : `rgba(255, 210, 90, ${Math.min(0.9, 0.3 + 0.5 * heat)})`;
            c.beginPath();
            c.arc(ex, ey, (1.4 + (ci % 2) * 0.5) * fs, 0, Math.PI * 2);
            c.fill();
          }
        }
        // Multi-layer crackling flames when burning (or flickering briefly on flare)
        if (heat > 0.14 && cf.state !== 'build') {
          const fScale = Math.min(1.55, heat * (cf.state === 'dying' ? 0.65 : 1.0));
          const sway1 = Math.sin(this.t * 10.5 + cf.seed) * 2.6 * fs;
          const sway2 = Math.sin(this.t * 14.2 + cf.seed + 1.4) * 2.0 * fs;
          const drawTongue = (ox: number, h: number, w: number, sway: number, color: string) => {
            c.fillStyle = color;
            c.beginPath();
            c.moveTo(cf.x + ox - w, cgy - 2 * fs);
            c.quadraticCurveTo(cf.x + ox - w * 0.9, cgy - h * 0.55, cf.x + ox + sway, cgy - h);
            c.quadraticCurveTo(cf.x + ox + w * 0.9, cgy - h * 0.55, cf.x + ox + w, cgy - 2 * fs);
            c.closePath();
            c.fill();
          };
          drawTongue(-3.5 * fs, 18 * fs * fScale, 5.5 * fs * fScale, sway2 * 0.8, '#D93B14');
          drawTongue(3.5 * fs, 16 * fs * fScale, 5.0 * fs * fScale, -sway1 * 0.7, '#E84A1A');
          drawTongue(0, 26 * fs * fScale, 7.6 * fs * fScale, sway1, '#FF6D00');
          drawTongue(0, 19 * fs * fScale, 5.2 * fs * fScale, sway2, '#FFA91F');
          drawTongue(0, 11.5 * fs * fScale, 3.2 * fs * fScale, sway1 * 0.5, '#FFF3B0');
        }
        c.restore();
      }
    }

    // Draw natural frozen skating rinks with sculpted snow rims, aurora reflection, carved tracks & night lanterns
    if (this.skatingRinks.length > 0) {
      this.ensurePerfSprites();
      const crestOpt = AURORA_COLOR_OPTIONS[this.auroraColor] ?? AURORA_COLOR_OPTIONS[0];
      for (const rk of this.skatingRinks) {
        const rgy = this.h - 4 * this.d - this.pileAt(rk.x);
        const fade =
          rk.state === 'cover'
            ? rk.life / rk.maxCoverLife < 0.65
              ? 1
              : Math.max(0, 1 - (rk.life / rk.maxCoverLife - 0.65) / 0.35)
            : Math.min(1, rk.openProg * 1.15);
        if (fade <= 0.02) continue;
        const snowCover = rk.state === 'cover' ? Math.min(1, (rk.life / rk.maxCoverLife) * 1.1) : 0;
        const rx = rk.rx * (0.65 + 0.35 * Math.min(1, rk.openProg * 1.2));
        const ry = rk.ry;

        c.save();
        c.globalAlpha = fade;

        // Soft sculpted snow rims left/right/back framing the ice pond with cool underside shadow
        c.fillStyle = this.nightF > 0.45 ? 'rgba(130, 162, 200, 0.72)' : 'rgba(182, 208, 232, 0.82)';
        c.beginPath();
        c.ellipse(rk.x, rgy + 2.4 * this.d, rx * 1.11, ry * 1.44, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = this.nightF > 0.45 ? 'rgba(192, 218, 244, 0.9)' : 'rgba(232, 242, 252, 0.96)';
        c.beginPath();
        c.ellipse(rk.x, rgy + 1.0 * this.d, rx * 1.08, ry * 1.34, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = this.nightF > 0.45 ? 'rgba(218, 236, 255, 0.92)' : 'rgba(255, 255, 255, 0.98)';
        c.beginPath();
        c.ellipse(rk.x - rx * 0.95, rgy + 0.1 * this.d, 18 * this.d, 6 * this.d, 0, Math.PI, Math.PI * 2);
        c.ellipse(rk.x + rx * 0.95, rgy + 0.1 * this.d, 18 * this.d, 6 * this.d, 0, Math.PI, Math.PI * 2);
        c.fill();

        // Translucent deep ice thickness lip & layered glacial subsurface depth
        c.fillStyle = this.nightF > 0.45 ? 'rgba(28, 72, 118, 0.92)' : 'rgba(92, 152, 198, 0.9)';
        c.beginPath();
        c.ellipse(rk.x, rgy + 1.8 * this.d, rx, ry * 1.02, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = this.nightF > 0.45 ? 'rgba(58, 122, 174, 0.9)' : 'rgba(138, 198, 236, 0.9)';
        c.beginPath();
        c.ellipse(rk.x, rgy + 1.45 * this.d, rx * 0.96, ry * 0.9, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = this.nightF > 0.45 ? 'rgba(104, 168, 214, 0.34)' : 'rgba(196, 234, 255, 0.48)';
        c.beginPath();
        c.ellipse(rk.x, rgy + 0.9 * this.d, rx * 0.72, ry * 0.56, 0, 0, Math.PI * 2);
        c.fill();

        // Brighter frozen sheen, aurora shimmer, skater reflections, fractures & dual blade tracks
        c.save();
        c.beginPath();
        c.ellipse(rk.x, rgy + 1.6 * this.d, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2);
        c.clip();
        c.fillStyle = this.nightF > 0.45 ? 'rgba(176, 224, 255, 0.28)' : 'rgba(255, 255, 255, 0.46)';
        for (let hi = -1; hi <= 1; hi++) {
          const hx = rk.x + hi * rx * 0.48 + Math.sin(this.t * 0.6 + rk.seed) * 6 * this.d;
          c.beginPath();
          c.moveTo(hx - 14 * this.d, rgy - ry);
          c.lineTo(hx + 8 * this.d, rgy - ry);
          c.lineTo(hx - 12 * this.d, rgy + ry + 3 * this.d);
          c.lineTo(hx - 34 * this.d, rgy + ry + 3 * this.d);
          c.closePath();
          c.fill();
        }
        // Subtle aurora shimmer on the ice at night
        if (this.nightF > 0.45 && this.auroraOn) {
          c.fillStyle = `rgba(${crestOpt.crest[0]}, ${crestOpt.crest[1]}, ${crestOpt.crest[2]}, ${0.16 + 0.09 * Math.sin(this.t * 1.4 + rk.seed)})`;
          c.beginPath();
          c.ellipse(
            rk.x + Math.sin(this.t * 0.8) * rx * 0.25,
            rgy + 1.4 * this.d,
            rx * 0.44,
            ry * 0.68,
            0,
            0,
            Math.PI * 2
          );
          c.fill();
        }

        // Inverted soft skater silhouettes reflected in the polished ice!
        for (const sk of this.elves) {
          if (sk.mode !== 5 || sk.phase !== 1 || sk.skateRinkId !== rk.id) continue;
          const rW = 7.5 * this.d * Math.max(0.75, sk.size);
          const rH = Math.min(ry * 0.9, 10.5 * this.d * Math.max(0.75, sk.size));
          const wave = Math.sin(this.t * 6.2 + sk.x * 0.08) * 1.1 * this.d;
          c.fillStyle = this.nightF > 0.45 ? 'rgba(18, 38, 66, 0.26)' : 'rgba(62, 114, 158, 0.22)';
          c.beginPath();
          c.ellipse(sk.x + wave, rgy + 3.2 * this.d, rW, rH * 0.42, 0, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.ellipse(sk.x + wave * 1.3, rgy + 5.8 * this.d, rW * 0.56, rH * 0.28, 0, 0, Math.PI * 2);
          c.fill();
        }

        // Delicate branching crystalline ice fractures & subtle old scuff lines
        c.strokeStyle = 'rgba(240, 250, 255, 0.42)';
        c.lineWidth = Math.max(0.65, 0.8 * this.d);
        c.beginPath();
        for (let k = 0; k < 4; k++) {
          const fx = rk.x + (k - 1.5) * rx * 0.38;
          c.moveTo(fx - 12 * this.d, rgy + 0.6 * this.d);
          c.lineTo(fx + 2 * this.d, rgy + 2.5 * this.d);
          c.lineTo(fx + 14 * this.d, rgy + 0.4 * this.d);
          c.moveTo(fx + 2 * this.d, rgy + 2.5 * this.d);
          c.lineTo(fx + 6 * this.d, rgy + 5.2 * this.d);
        }
        c.stroke();

        // Dynamic carved white dual skate blade tracks
        c.lineCap = 'round';
        for (const tr of this.skateTracks) {
          if (tr.rinkId !== rk.id) continue;
          const tp = tr.life / tr.maxLife;
          const ta = Math.max(0, (1 - tp) * 0.66);
          if (ta <= 0.02) continue;
          c.strokeStyle = `rgba(255, 255, 255, ${ta.toFixed(3)})`;
          c.lineWidth = Math.max(0.75, 0.95 * this.d);
          c.beginPath();
          c.moveTo(tr.x1, rgy + tr.y1);
          c.lineTo(tr.x2, rgy + tr.y2);
          c.stroke();
        }

        // Tiny sparkling ice-crystal glints twinkling across the rink
        for (let gIdx = 0; gIdx < 5; gIdx++) {
          const tw = Math.pow(Math.max(0, Math.sin(this.t * (2.5 + gIdx * 0.5) + rk.seed + gIdx * 2.1)), 6);
          if (tw > 0.1) {
            const gx = rk.x + Math.sin(gIdx * 2.9 + rk.seed) * rx * 0.72;
            const gy = rgy + 1.2 * this.d + Math.cos(gIdx * 1.7 + rk.seed) * ry * 0.52;
            c.fillStyle = `rgba(255, 255, 255, ${(tw * 0.92).toFixed(3)})`;
            c.beginPath();
            c.arc(gx, gy, (1.0 + tw * 1.1) * this.d, 0, Math.PI * 2);
            c.fill();
          }
        }

        // Gentle snow dusting covering the rink after elves leave
        if (snowCover > 0.04) {
          c.fillStyle = `rgba(235, 244, 255, ${snowCover * 0.88})`;
          c.fillRect(rk.x - rx, rgy - ry, rx * 2, ry * 2.5);
        }
        c.restore();

        // Cozy miniature golden lanterns at left & right rink borders at night
        if (this.nightF > 0.45 && rk.openProg > 0.25) {
          const ls = Math.max(0.75, rk.size) * this.d;
          for (const side of [-1, 1]) {
            const lx = rk.x + side * (rx + 8 * this.d);
            const lgy = this.h - 4 * this.d - this.pileAt(lx);
            if (this.softGoldGlow) {
              const gr = 24 * ls;
              c.globalAlpha = fade * (0.42 + 0.08 * Math.sin(this.t * 5.2 + side));
              c.drawImage(this.softGoldGlow, lx - gr, lgy - 10 * ls - gr * 0.7, gr * 2, gr * 1.4);
              c.globalAlpha = fade;
            }
            c.strokeStyle = '#5C3D2E';
            c.lineWidth = Math.max(1.4, 1.8 * ls);
            c.beginPath();
            c.moveTo(lx, lgy + 1 * ls);
            c.lineTo(lx, lgy - 14 * ls);
            c.lineTo(lx - side * 4 * ls, lgy - 14 * ls);
            c.stroke();
            const bx = lx - side * 4 * ls;
            c.fillStyle = '#FFE484';
            c.strokeStyle = '#9C6214';
            c.lineWidth = 0.8 * ls;
            c.beginPath();
            c.roundRect(bx - 2.3 * ls, lgy - 12.2 * ls, 4.6 * ls, 5.2 * ls, 1 * ls);
            c.fill();
            c.stroke();
            c.fillStyle = '#FFF9D6';
            c.beginPath();
            c.arc(bx, lgy - 9.6 * ls, 1.2 * ls, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.restore();
      }
    }

    // Draw red/gold (left) & blue/silver (right) team pennant flags when a snowball fight is active
    if (this.elves.some((el) => el.mode === 6)) {
      const leftX = this.w * 0.20;
      const rightX = this.w * 0.80;
      const drawFlag = (fx: number, mainCol: string, trimCol: string, waveDir: number) => {
        const fgy = this.h - 4 * this.d - this.pileAt(fx);
        const fs = Math.max(0.75, Math.min(1.25, this.elfScale)) * this.d;
        const poleH = 38 * fs;
        const wave = Math.sin(this.t * 5.2 + waveDir) * 2.8 * fs;
        c.save();
        c.strokeStyle = '#6B4226';
        c.lineWidth = Math.max(1.8, 2.4 * fs);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(fx, fgy + 2 * this.d);
        c.lineTo(fx, fgy - poleH);
        c.stroke();
        c.fillStyle = trimCol;
        c.beginPath();
        c.arc(fx, fgy - poleH - 1.5 * fs, 2.2 * fs, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = mainCol;
        c.beginPath();
        c.moveTo(fx, fgy - poleH + 1 * fs);
        c.quadraticCurveTo(fx + waveDir * 12 * fs, fgy - poleH + 3 * fs + wave * 0.6, fx + waveDir * 22 * fs, fgy - poleH + 7 * fs + wave);
        c.lineTo(fx, fgy - poleH + 13 * fs);
        c.closePath();
        c.fill();
        c.strokeStyle = trimCol;
        c.lineWidth = Math.max(0.8, 1.1 * fs);
        c.stroke();
        c.restore();
      };
      drawFlag(leftX, '#E63946', '#FFD166', 1);
      drawFlag(rightX, '#2563EB', '#E2E8F0', -1);
    }

    // Fading parallel sled runner & ski tracks pressed into the snow surface
    if (this.snowTracks.length > 0) {
      c.save();
      c.lineCap = 'round';
      for (const tr of this.snowTracks) {
        const tp = tr.life / tr.maxLife;
        const a = Math.max(0, 1 - tp);
        if (a <= 0.02) continue;
        // Cool shadow groove
        c.strokeStyle =
          this.nightF > 0.45
            ? `rgba(88, 128, 178, ${(a * 0.46).toFixed(3)})`
            : `rgba(116, 152, 192, ${(a * 0.40).toFixed(3)})`;
        c.lineWidth = Math.max(0.8, tr.width);
        c.beginPath();
        c.moveTo(tr.x1, tr.y1);
        c.lineTo(tr.x2, tr.y2);
        c.stroke();
        // Crisp sunlit rim highlight just above groove
        c.strokeStyle = `rgba(255, 255, 255, ${(a * 0.56).toFixed(3)})`;
        c.lineWidth = Math.max(0.6, tr.width * 0.52);
        c.beginPath();
        c.moveTo(tr.x1, tr.y1 - 0.9 * this.d);
        c.lineTo(tr.x2, tr.y2 - 0.9 * this.d);
        c.stroke();
      }
      c.restore();
    }

    // Draw passenger sled + rope BEFORE elves so the rope connects behind/between hands cleanly
    for (const pax of this.elves) {
      if (pax.mode !== 7 || pax.sledRole !== 'passenger') continue;
      const es = pax.size * this.d;
      const pGroundY = this.h - 4 * this.d - this.pileAt(pax.x);
      const jumpY = pax.sledJumpY ?? 0;
      const pitch = pax.sledPitch ?? 0;
      const dir = pax.dir;
      const ps = pax.sledPhase ?? 'pull';

      // Soft ground contact shadow under sled (shrinks slightly during hops)
      c.save();
      const sScale = Math.max(0.55, 1 - jumpY / (90 * this.d));
      c.translate(pax.x, pGroundY);
      c.rotate(pitch);
      c.fillStyle = `rgba(15, 34, 62, ${(0.22 * sScale).toFixed(3)})`;
      c.beginPath();
      c.ellipse(0, 1.5 * this.d, 25 * es * sScale, 3.0 * es * sScale, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Braided hemp rope anchor in world space (sled front curl hook)
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const lxHook = 22.5 * es * dir;
      const lyHook = -9.6 * es;
      const hookX = pax.x + lxHook * cosP - lyHook * sinP;
      const hookY = pGroundY - jumpY + lxHook * sinP + lyHook * cosP;

      c.save();
      c.lineCap = 'round';
      if (ps === 'pull') {
        const puller = this.elves.find((o) => o.mode === 7 && o.sledRole === 'puller');
        if (puller) {
          const plGy = this.h - 4 * this.d - this.pileAt(puller.x) - (puller.jumpY ?? 0);
          const handX = puller.x - dir * 8.8 * es;
          const handY = plGy - 20.5 * es;
          const tensionVib = Math.sin(this.t * 36) * 0.8 * es;
          const midX = (hookX + handX) * 0.5;
          const midY = (hookY + handY) * 0.5 + 1.8 * es + tensionVib;
          // Rope shadow outline
          c.strokeStyle = '#6B4226';
          c.lineWidth = Math.max(1.6, 2.3 * es);
          c.beginPath();
          c.moveTo(hookX, hookY);
          c.quadraticCurveTo(midX, midY, handX, handY);
          c.stroke();
          // Braided hemp highlight dashes
          c.strokeStyle = '#E6C79C';
          c.lineWidth = Math.max(1.0, 1.25 * es);
          c.setLineDash([2.8 * es, 2.4 * es]);
          c.beginPath();
          c.moveTo(hookX, hookY);
          c.quadraticCurveTo(midX, midY, handX, handY);
          c.stroke();
          c.setLineDash([]);
        }
      } else {
        // Slack draped catenary rope fluttering softly in the winter breeze
        const flutter = Math.sin(this.t * 14 + pax.x * 0.04) * 2.2 * es;
        const endX = hookX + dir * (ps === 'leap' ? 14 : 11) * es;
        const endY = hookY + (ps === 'leap' ? 5.5 : 8.2) * es + flutter * 0.5;
        const ctrlX = (hookX + endX) * 0.5 - dir * 2.5 * es;
        const ctrlY = Math.max(hookY, endY) + 4.5 * es + flutter;
        c.strokeStyle = '#6B4226';
        c.lineWidth = Math.max(1.5, 2.2 * es);
        c.beginPath();
        c.moveTo(hookX, hookY);
        c.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        c.stroke();
        c.strokeStyle = '#E6C79C';
        c.lineWidth = Math.max(0.95, 1.2 * es);
        c.setLineDash([2.5 * es, 2.2 * es]);
        c.beginPath();
        c.moveTo(hookX, hookY);
        c.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        c.stroke();
        c.setLineDash([]);
      }
      c.restore();

      // Handcrafted wooden sled with curved steel runners, slats & festive jingle bow
      c.save();
      c.translate(pax.x, pGroundY - jumpY);
      c.rotate(pitch);
      c.scale(es * dir, es);
      // Curved dark steel runners
      c.strokeStyle = '#475569';
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-24, -1.2);
      c.lineTo(14.5, -1.2);
      c.quadraticCurveTo(23.5, -1.4, 24.5, -8.5);
      c.quadraticCurveTo(24.6, -12.2, 20.6, -11.4);
      c.stroke();
      // Crisp metallic specular highlight along steel runner
      c.strokeStyle = '#CBD5E1';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(-22.5, -2.0);
      c.lineTo(14.0, -2.0);
      c.quadraticCurveTo(21.6, -2.2, 22.8, -7.8);
      c.stroke();
      // Wooden vertical stanchion supports connecting runners to deck
      c.strokeStyle = '#78350F';
      c.lineWidth = 2.2;
      for (const sx of [-17, -4, 9]) {
        c.beginPath();
        c.moveTo(sx, -1.8);
        c.lineTo(sx, -8.4);
        c.stroke();
      }
      // Front angled wooden support brace
      c.beginPath();
      c.moveTo(15, -2.0);
      c.lineTo(20.5, -9.2);
      c.stroke();
      // Warm varnished oak deck slats
      c.fillStyle = '#92400E';
      c.beginPath();
      c.roundRect(-24.5, -10.8, 43.0, 3.6, 1.5);
      c.fill();
      c.fillStyle = '#B45309';
      c.beginPath();
      c.roundRect(-23.5, -10.4, 41.0, 1.9, 0.9);
      c.fill();
      // Upper wood edge highlight + dark crossbar studs
      c.strokeStyle = '#FCD34D';
      c.lineWidth = 0.65;
      c.beginPath();
      c.moveTo(-22.8, -10.1);
      c.lineTo(16.8, -10.1);
      c.stroke();
      c.fillStyle = '#451A03';
      for (const bx of [-17, -4, 9]) {
        c.beginPath();
        c.arc(bx, -9.0, 0.9, 0, Math.PI * 2);
        c.fill();
      }
      // Festive red & gold bow with swaying golden jingle bell tied to front curl
      const sway = Math.sin(this.t * 14 + pax.x * 0.05) * 0.16 + (jumpY > 2 * this.d ? -0.2 : 0);
      c.save();
      c.translate(22.2, -9.6);
      c.rotate(sway);
      c.fillStyle = '#DC2626';
      c.beginPath();
      c.ellipse(-2.0, -1.0, 2.2, 1.2, -0.4, 0, Math.PI * 2);
      c.ellipse(2.0, -1.0, 2.2, 1.2, 0.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFD166';
      c.beginPath();
      c.arc(0, 1.4, 1.65, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFF7D6';
      c.beginPath();
      c.arc(-0.5, 0.9, 0.55, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.restore();
    }

    const carriedGazeTarget = this.getCarriedGazeTarget();
    for (const e of this.elves) {
      const groundY = this.h - 4 * this.d - this.pileAt(e.x);
      const liftY = e.mode === 7 ? (e.sledRole === 'passenger' ? (e.sledJumpY ?? 0) : (e.sledPhase === 'glide' ? (e.sledJumpY ?? 0) : (e.jumpY ?? 0))) : (e.jumpY ?? 0);
      const gy = groundY - liftY;
      const iceReact = e.iceReact ?? 'none';
      const isBattling = !e.dragging && e.phase === 1 && e.mode === 6;
      const isBattleCheer = isBattling && e.battleSubPhase === 'cheer';
      const isBattleDuck = isBattling && (e.battleDuckTimer ?? 0) > 0;
      const isBattleRun = isBattling && !isBattleCheer && e.battleAction === 'run';
      const isBattleBuild = isBattling && !isBattleCheer && e.battleAction === 'build';
      const isBattleThrow =
        isBattling &&
        !isBattleCheer &&
        !isBattleDuck &&
        !isBattleRun &&
        !isBattleBuild &&
        (e.battleHitTimer ?? 0) <= 0.12;
      const ownWall = isBattling ? this.battleWalls.find((bw) => bw.team === e.team) : undefined;
      const isBattleBuildRun =
        isBattleBuild &&
        ownWall !== undefined &&
        Math.abs(
          e.x - (ownWall.x - (e.team === 0 ? 1 : -1) * (17 * this.d * e.size + ownWall.width * 0.2))
        ) >
          6 * this.d;
      const isRunning =
        Boolean(e.dragging) ||
        e.phase === 0 ||
        e.phase === 2 ||
        iceReact === 'flee' ||
        (isBattleRun && !isBattleDuck) ||
        isBattleBuildRun ||
        (e.phase === 1 && e.mode === 2 && e.pushSubPhase === 'approach') ||
        (e.phase === 1 && e.mode === 4 && e.campSubPhase === 'fetch');
      const isThrowing =
        (!e.dragging && e.phase === 1 && e.mode === 0) ||
        isBattleThrow ||
        iceReact === 'revenge';
      const isRolling = !e.dragging && e.phase === 1 && e.mode === 1;
      const isPushing = !e.dragging && e.phase === 1 && e.mode === 2 && e.pushSubPhase === 'push';
      const isFishing = !e.dragging && e.phase === 1 && e.mode === 3;
      const fishPhase = e.fishSubPhase ?? 'drill';
      const isCamping = !e.dragging && e.phase === 1 && e.mode === 4;
      const campPhase = e.campSubPhase ?? 'warm';
      const isSkating = !e.dragging && e.phase === 1 && e.mode === 5;
      const skatePhase = e.skateSubPhase ?? 'glide';
      const blink = iceReact === 'dizzy' || iceReact === 'freeze' || e.blinkTimer < 0.14 ? 1 : 0;
      const breathA = e.breathTimer < 0.85 ? Math.sin((e.breathTimer / 0.85) * Math.PI) : 0;
      const breathAlpha = isCamping && campPhase === 'warm' ? breathA * 0.25 : breathA;

      // Active ice fishing hole + wooden stool + night lantern drawn right on the snow
      if (e.mode === 3 && e.phase === 1 && e.fishHoleX !== undefined) {
        const holeX = e.fishHoleX;
        const hgy = this.h - 4 * this.d - this.pileAt(holeX);
        const openP = e.fishOpenProg ?? 0;
        const rx = (5 + 12.5 * openP) * this.d * Math.max(0.7, e.size);
        const ry = rx * 0.34;
        const crestOpt = AURORA_COLOR_OPTIONS[this.auroraColor] ?? AURORA_COLOR_OPTIONS[0];

        c.save();
        // Sculpted twin snow mounds pushed left & right as the auger digs deeper
        if (openP > 0.05) {
          const moundH = (2.0 + 4.4 * openP) * this.d * Math.max(0.7, e.size);
          const moundW = rx * 0.62;
          const shadeCol = this.nightF > 0.45 ? 'rgba(138, 174, 214, 0.85)' : 'rgba(196, 222, 244, 0.90)';
          const capCol = this.nightF > 0.45 ? 'rgba(210, 230, 250, 0.92)' : 'rgba(255, 255, 255, 0.97)';
          for (const side of [-1, 1]) {
            const mx = holeX + side * rx * 1.12;
            c.fillStyle = shadeCol;
            c.beginPath();
            c.ellipse(mx, hgy + 1.0 * this.d, moundW, moundH * 0.65, 0, Math.PI, Math.PI * 2);
            c.fill();
            c.fillStyle = capCol;
            c.beginPath();
            c.ellipse(mx, hgy + 0.2 * this.d, moundW * 0.82, moundH * 0.45, 0, Math.PI, Math.PI * 2);
            c.fill();
          }
        }
        // Snow rim pushed around the hole
        c.fillStyle = this.nightF > 0.45 ? 'rgba(196, 220, 246, 0.82)' : 'rgba(255, 255, 255, 0.92)';
        c.beginPath();
        c.ellipse(holeX, hgy + 1.4 * this.d, rx * 1.28, ry * 1.38, 0, 0, Math.PI * 2);
        c.fill();
        if (openP < 0.52) {
          // Stage 1: compacted frosty snow pit — NO dark water yet!
          c.fillStyle = this.nightF > 0.45 ? 'rgba(132, 168, 208, 0.78)' : 'rgba(182, 214, 238, 0.85)';
          c.beginPath();
          c.ellipse(holeX, hgy + 1.7 * this.d, rx * 1.04, ry * 1.06, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = this.nightF > 0.45 ? 'rgba(92, 134, 182, 0.76)' : 'rgba(138, 188, 224, 0.82)';
          c.beginPath();
          c.ellipse(holeX, hgy + 1.9 * this.d, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
          c.fill();
        } else if (openP < 0.88) {
          // Stage 2: cracked translucent blue ice layer with radial fractures & tiny dark peekhole
          const frac = (openP - 0.52) / 0.36;
          c.fillStyle = this.nightF > 0.45 ? 'rgba(96, 146, 198, 0.86)' : 'rgba(134, 190, 230, 0.90)';
          c.beginPath();
          c.ellipse(holeX, hgy + 1.8 * this.d, rx * 1.06, ry * 1.08, 0, 0, Math.PI * 2);
          c.fill();
          // Growing dark water peekhole in the center
          c.fillStyle = this.nightF > 0.45 ? 'rgba(14, 48, 86, 0.92)' : 'rgba(28, 102, 152, 0.88)';
          c.beginPath();
          c.ellipse(holeX, hgy + 2.0 * this.d, rx * (0.28 + 0.58 * frac), ry * (0.26 + 0.56 * frac), 0, 0, Math.PI * 2);
          c.fill();
          // Crisp radial ice fracture lines
          c.strokeStyle = 'rgba(235, 250, 255, 0.9)';
          c.lineWidth = Math.max(0.7, 1.0 * this.d);
          for (let ci = 0; ci < 5; ci++) {
            const ang = (ci / 5) * Math.PI * 2 + 0.35;
            c.beginPath();
            c.moveTo(holeX + Math.cos(ang) * rx * 0.25, hgy + 1.9 * this.d + Math.sin(ang) * ry * 0.25);
            c.lineTo(holeX + Math.cos(ang) * rx * 0.96, hgy + 1.9 * this.d + Math.sin(ang) * ry * 0.96);
            c.stroke();
          }
        } else {
          // Stage 3: open arctic water hole
          // Shadowed ice wall rim
          c.fillStyle = this.nightF > 0.45 ? 'rgba(102, 148, 198, 0.78)' : 'rgba(148, 196, 232, 0.82)';
          c.beginPath();
          c.ellipse(holeX, hgy + 1.8 * this.d, rx * 1.06, ry * 1.08, 0, 0, Math.PI * 2);
          c.fill();
          // Deep arctic water surface
          c.fillStyle = this.nightF > 0.45 ? 'rgba(14, 48, 86, 0.94)' : 'rgba(28, 102, 152, 0.90)';
          c.beginPath();
          c.ellipse(holeX, hgy + 2.1 * this.d, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2);
          c.fill();
          // Subtle aurora or sky shimmer on the water
          if (this.auroraOn && this.nightF > 0.25) {
            c.fillStyle = `rgba(${crestOpt.crest[0]}, ${crestOpt.crest[1]}, ${crestOpt.crest[2]}, ${0.22 + 0.14 * Math.sin(this.t * 2.1)})`;
            c.beginPath();
            c.ellipse(holeX - rx * 0.18, hgy + 1.9 * this.d, rx * 0.48, ry * 0.44, 0, 0, Math.PI * 2);
            c.fill();
          } else {
            c.fillStyle = 'rgba(215, 240, 255, 0.28)';
            c.beginPath();
            c.ellipse(holeX - rx * 0.2, hgy + 1.8 * this.d, rx * 0.42, ry * 0.34, 0, 0, Math.PI * 2);
            c.fill();
          }
          // Ambient water ripples (ambient or tap/bite triggered)
          const rp = (e.fishRipple ?? 0) > 0 ? (e.fishRipple ?? 0) : ((this.t * 0.55) % 1);
          const rpAlpha = (e.fishRipple ?? 0) > 0 ? (1 - rp) * 0.85 : (1 - rp) * 0.38;
          c.strokeStyle = `rgba(235, 250, 255, ${rpAlpha})`;
          c.lineWidth = Math.max(0.7, 1.0 * this.d);
          c.beginPath();
          c.ellipse(holeX, hgy + 2.1 * this.d, rx * (0.2 + rp * 0.72), ry * (0.2 + rp * 0.72), 0, 0, Math.PI * 2);
          c.stroke();
        }

        // Cozy night lantern resting beside the fishing hole
        if (this.nightF > 0.35 && fishPhase !== 'drill') {
          const lx = e.x - e.dir * 16 * this.d * e.size;
          const ly = this.h - 4 * this.d - this.pileAt(lx);
          this.ensurePerfSprites();
          if (this.softGoldGlow) {
            const lr = 24 * this.d * Math.max(0.8, e.size);
            c.globalAlpha = Math.min(1, 0.5 * (this.nightF - 0.2) * (0.9 + 0.1 * Math.sin(this.t * 8.5)));
            c.drawImage(this.softGoldGlow, lx - lr, ly - 5 * this.d - lr, lr * 2, lr * 2);
            c.globalAlpha = 1;
          }
          c.fillStyle = '#9C6214';
          c.fillRect(lx - 3 * this.d, ly - 9 * this.d, 6 * this.d, 1.6 * this.d);
          c.fillStyle = '#FFD666';
          c.fillRect(lx - 2.4 * this.d, ly - 7.4 * this.d, 4.8 * this.d, 6 * this.d);
          c.fillStyle = '#7A4B10';
          c.fillRect(lx - 3.2 * this.d, ly - 1.5 * this.d, 6.4 * this.d, 1.8 * this.d);
        }

        // Little wooden stool while fishing
        if (fishPhase === 'fish' || fishPhase === 'bite' || fishPhase === 'reel' || fishPhase === 'celebrate') {
          const stoolX = e.x - e.dir * 2 * this.d * e.size;
          const stS = e.size * this.d;
          c.fillStyle = '#6B4226';
          c.fillRect(stoolX - 6 * stS, hgy - 8 * stS, 2.2 * stS, 9 * stS);
          c.fillRect(stoolX + 3.8 * stS, hgy - 8 * stS, 2.2 * stS, 9 * stS);
          c.fillStyle = '#9A6338';
          c.fillRect(stoolX - 8 * stS, hgy - 10.5 * stS, 16 * stS, 3 * stS);
          c.fillStyle = 'rgba(255,255,255,0.6)';
          c.fillRect(stoolX - 7 * stS, hgy - 10.5 * stS, 14 * stS, 0.9 * stS);
        }
        c.restore();
      }

      // Ground shadow shrinks softly as the elf hops or is lifted into the air
      const shadowScale = Math.max(0.35, 1 - liftY / (140 * this.d));
      c.save();
      c.translate(e.x, groundY);
      c.scale(e.size * this.d, e.size * this.d);
      c.fillStyle = `rgba(0, 0, 0, ${0.22 * shadowScale})`;
      // Skip generic ground ellipse shadow for sled passenger (drawn under sled already) & rideBack puller
      if (!(e.mode === 7 && (e.sledRole === 'passenger' || e.sledPhase === 'glide'))) {
        c.beginPath();
        c.ellipse(0, 1, 13 * shadowScale, 2 * shadowScale, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      c.save();
      const freezeShiver = iceReact === 'freeze' ? Math.sin(this.t * 42 + e.x) * 1.35 * e.size * this.d : 0;
      const isSled = e.mode === 7;
      const isSkiing = e.mode === 8;
      const sledPhase = e.sledPhase ?? 'pull';
      const isSledSeated = isSled && (e.sledRole === 'passenger' || sledPhase === 'glide');
      const sledCheer = isSledSeated && (e.sledJumpY ?? 0) > 6 * this.d;
      const skiPose = e.skiSubPhase ?? 'stride';
      const isWatchingCarried =
        carriedGazeTarget !== null && !e.dragging && e !== this.draggingElf && iceReact !== 'freeze' && iceReact !== 'dizzy';
      let carriedDx = 0;
      let carriedDy = 0;
      let carriedGazeX = 0;
      let carriedGazeY = 0;
      let renderDir = e.dir;
      if (isWatchingCarried && carriedGazeTarget) {
        carriedDx = carriedGazeTarget.x - e.x;
        carriedDy = carriedGazeTarget.y - (gy - 43 * this.d * e.size);
        const cNorm = Math.max(1, Math.hypot(carriedDx, carriedDy, 46 * this.d));
        carriedGazeX = carriedDx / cNorm;
        carriedGazeY = carriedDy / cNorm;
        const canTurn =
          !isRunning &&
          !isSkating &&
          !isSkiing &&
          !isSled &&
          !isBattling &&
          !isPushing &&
          !isFishing &&
          !isRolling &&
          !isThrowing &&
          Math.abs(carriedDx) > 12 * this.d;
        if (canTurn) renderDir = carriedDx >= 0 ? 1 : -1;
      }
      if (isSledSeated) {
        // Rotate & seat elf directly onto the wooden sled deck coordinates
        const pax =
          e.sledRole === 'passenger'
            ? e
            : (this.elves.find((o) => o.mode === 7 && o.sledRole === 'passenger') ?? e);
        const pGroundY = this.h - 4 * this.d - this.pileAt(pax.x);
        const pJumpY = pax.sledJumpY ?? 0;
        const pPitch = pax.sledPitch ?? 0;
        c.translate(pax.x, pGroundY - pJumpY);
        c.rotate(pPitch);
        c.scale(e.size * this.d * pax.dir, e.size * this.d);
        c.translate(e.sledRole === 'passenger' ? 4.5 : -10.5, -6.5);
      } else {
        c.translate(e.x + freezeShiver, gy);
        if (isSkiing) {
          c.rotate(e.skiPitch ?? 0);
        }
        let spinSX = 1;
        if (isSkating && skatePhase === 'spin') {
          const sp = Math.cos(e.skateSpinPhase ?? 0);
          spinSX = Math.abs(sp) < 0.22 ? (sp < 0 ? -0.22 : 0.22) : sp;
        }
        c.scale(e.size * this.d * renderDir * spinSX, e.size * this.d);
        if (isSkiing && (e.skiJumpSq ?? 0) > 0.05) {
          const sq = (e.skiJumpSq ?? 0) * 0.16;
          c.scale(1 + sq, 1 - sq);
        }
      }
      if (e.dragging) {
        c.translate(0, -32);
        c.rotate(Math.sin(this.t * 14) * 0.14);
        c.translate(0, 32);
      } else if ((e.flipTimer ?? 0) > 0) {
        const fp = 1 - (e.flipTimer ?? 0) / 0.52;
        c.translate(0, -24);
        c.rotate(fp * Math.PI * 2);
        c.translate(0, 24);
      } else if (iceReact === 'dizzy') {
        const rt = e.iceReactTimer ?? 0;
        const squash = rt < 0.35 ? 1 - Math.sin((rt / 0.35) * Math.PI) * 0.12 : 1;
        c.scale(2 - squash, squash);
        c.rotate(Math.sin(rt * 11) * 0.15 * Math.max(0.25, 1 - rt / Math.max(0.5, e.iceReactDur ?? 2.35)));
      } else if (isBattling && (e.battleHitTimer ?? 0) > 0) {
        c.rotate(-0.26 * Math.min(1, (e.battleHitTimer ?? 0) / 0.25));
      } else if (isSkating && skatePhase === 'fall') {
        const ft = Math.min(1, (e.skateTimer ?? 0) / 1.55);
        const tilt = ft < 0.22 ? ft / 0.22 : ft < 0.72 ? 1 : Math.max(0, (1 - ft) / 0.28);
        c.translate(0, tilt * 8);
        c.rotate(-tilt * 0.52);
      } else if (isSkating && skatePhase === 'glide') {
        const vxRatio = Math.max(-1, Math.min(1, (e.skateVx ?? 0) / Math.max(1, 120 * this.d)));
        c.rotate(Math.abs(vxRatio) * 0.08);
      }

      let crouch = 0;
      let lean = 0;
      let lookY = 0;
      let holdBall = 0;
      let snowHands = 0;
      const throwProg =
        iceReact === 'revenge'
          ? Math.max(0, Math.min(1, (e.iceReactTimer ?? 0) / 1.0))
          : isBattleThrow
            ? Math.max(0, Math.min(1, e.battleCycle ?? 0))
            : Math.max(0, Math.min(1, e.actionCycle));

      if (isBattleDuck) {
        crouch = 0.96;
        lean = 0.62;
        lookY = 0.55;
        holdBall = 0;
        snowHands = 0.2;
      } else if (isBattleBuild && !isRunning) {
        crouch = 0.72 + Math.sin(this.t * 14) * 0.08;
        lean = 0.64 + Math.sin(this.t * 14) * 0.06;
        lookY = 0.62;
        holdBall = 0;
        snowHands = 0.95;
      } else if (isThrowing && (iceReact === 'revenge' || isBattleThrow || e.throwCount < 4)) {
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
        if (bp < 0.30) {
          // Deep crouch & forward lean rolling the growing base snowball
          crouch = 0.88 + Math.sin(this.t * 8.5) * 0.05;
          lean = 0.88;
          lookY = 0.86;
          snowHands = 0.95;
        } else if (bp < 0.54) {
          // Lifting torso ball, then brisk smoothing pats
          const u = (bp - 0.30) / 0.24;
          crouch = 0.72 - 0.42 * u;
          lean = 0.72 - 0.38 * u;
          lookY = 0.56 - 0.38 * u;
          snowHands = 0.85;
        } else if (bp < 0.72) {
          // Lifting & placing the head snowball
          const u = (bp - 0.54) / 0.18;
          crouch = Math.max(0.06, 0.30 * (1 - u));
          lean = 0.34 - 0.16 * u;
          lookY = 0.18 * (1 - u);
          snowHands = 0.65;
        } else if (bp < 0.88) {
          // Delicate taps placing twig arms, coal, carrot, scarf & hat
          crouch = 0.08 + Math.sin(this.t * 10) * 0.03;
          lean = 0.18;
          lookY = -0.05;
          snowHands = 0.35;
        } else {
          // Proud upright admiring & joyful celebration!
          crouch = 0;
          lean = -0.08 + Math.sin(this.t * 12) * 0.05;
          lookY = -0.18;
          snowHands = 0.12;
        }
      } else if (isFishing) {
        if (fishPhase === 'drill') {
          crouch = 0.25 + 0.08 * Math.sin(this.t * 18);
          lean = 0.34;
          lookY = 0.82;
        } else if (fishPhase === 'fish') {
          crouch = 0.42;
          lean = 0.2 + 0.04 * Math.sin(this.t * 2.2);
          lookY = 0.52;
        } else if (fishPhase === 'bite') {
          crouch = 0.35;
          lean = -0.22 + 0.08 * Math.sin(this.t * 26);
          lookY = 0.35;
        } else if (fishPhase === 'reel') {
          crouch = 0.2;
          lean = -0.34;
          lookY = -0.05;
        } else if (fishPhase === 'celebrate') {
          crouch = 0;
          lean = -0.06 + 0.06 * Math.sin(this.t * 7);
          lookY = -0.15;
        } else {
          crouch = 0.15;
          lean = 0.18;
          lookY = 0.4;
        }
      } else if (isCamping) {
        if (campPhase === 'stones' || campPhase === 'place' || campPhase === 'light') {
          crouch = campPhase === 'light' ? 0.72 : 0.66;
          lean = campPhase === 'light' ? 0.68 : 0.60;
          lookY = 0.74;
        } else if (campPhase === 'fetch') {
          crouch = 0.14;
          lean = 0.28;
          lookY = 0.12;
        } else if (campPhase === 'eat') {
          const ep = Math.min(1, (e.campTimer ?? 0) / 1.48);
          const chew = ep >= 0.4 && ep <= 0.98 ? Math.sin(this.t * 28) * 0.08 : 0;
          crouch = 0.14;
          lean = 0.08 + chew;
          lookY = -0.06 + chew * 0.5;
        } else {
          crouch = 0.22 + 0.04 * Math.sin(this.t * 2.1 + (e.campIndex ?? 0));
          lean = 0.18 + 0.05 * Math.sin(this.t * 1.9 + (e.campIndex ?? 0) * 1.7);
          lookY = 0.25;
        }
      } else if (isSkating) {
        if (skatePhase === 'lace') {
          crouch = 0.72;
          lean = 0.62;
          lookY = 0.78;
        } else if (skatePhase === 'glide') {
          crouch = 0.22 + 0.06 * Math.abs(Math.sin(e.stridePhase));
          lean = 0.28 + 0.04 * Math.sin(e.stridePhase);
          lookY = 0.06;
        } else if (skatePhase === 'spin') {
          crouch = 0.05;
          lean = 0.02;
          lookY = -0.18;
        } else if (skatePhase === 'brake') {
          crouch = 0.48;
          lean = -0.24;
          lookY = 0.20;
        } else if (skatePhase === 'fall') {
          crouch = 0.60;
          lean = -0.26;
          lookY = 0.12;
        }
      }

      const isDrilling = isFishing && fishPhase === 'drill' && e.fishHoleX !== undefined;
      const drillOpenP = e.fishOpenProg ?? 0;
      const drillInIce = drillOpenP >= 0.52 && drillOpenP < 0.88;
      const drillReach = isDrilling
        ? Math.max(11.5, Math.min(24, Math.abs((e.fishHoleX ?? e.x) - e.x) / Math.max(0.25, e.size * this.d) - 4.5))
        : 15;

      const sledPoseArg: 'none' | 'seat' | 'pull' | 'leap' | 'rideBack' =
        e.mode !== 7
          ? 'none'
          : e.sledRole === 'passenger'
            ? 'seat'
            : sledPhase === 'pull'
              ? 'pull'
              : sledPhase === 'leap'
                ? 'leap'
                : 'rideBack';
      if (sledPoseArg === 'pull') {
        lean = 0.56;
        lookY = 0.04;
      } else if (sledPoseArg === 'leap') {
        lean = 0.34;
        lookY = -0.15;
      } else if (isSkiing) {
        if (skiPose === 'tuck') {
          crouch = 0.62;
          lean = 0.75;
          lookY = 0.08;
        } else if (skiPose === 'jump') {
          crouch = 0.26;
          lean = 0.22;
          lookY = -0.22;
        } else if (skiPose === 'brake') {
          crouch = 0.44;
          lean = -0.24;
          lookY = 0.22;
        } else {
          crouch = 0.2 + 0.06 * Math.abs(Math.sin(e.polePhase ?? 0));
          lean = 0.36;
          lookY = 0.05;
        }
      }

      let lookXArg: number | undefined;
      if (isWatchingCarried) {
        const effDir = isSledSeated
          ? (e.sledRole === 'passenger'
              ? e
              : (this.elves.find((o) => o.mode === 7 && o.sledRole === 'passenger') ?? e)
            ).dir
          : renderDir;
        lookXArg = carriedGazeX * effDir;
        lookY = carriedGazeY;
        if (!isSkiing && !isSkating && !isSled && !isRunning) {
          lean = Math.max(-0.35, Math.min(0.85, lean + carriedGazeY * 0.26));
        }
      }

      drawStyledElfVector(c, e.style, {
        running: (isRunning && !isSkating && !isSkiing) || sledPoseArg === 'pull',
        stridePhase: e.stridePhase,
        throwing: isThrowing && (iceReact === 'revenge' || isBattleThrow || e.throwCount < 4),
        throwProg,
        rolling: isRolling,
        rollPhase: this.t * 8.5,
        buildStage: e.buildProgress,
        pushing: isPushing,
        pushPhase: e.timer * 8.0,
        drilling: isDrilling,
        drillPhase: this.t * (drillInIce ? 22 : 16),
        drillReach,
        skates: Boolean(e.skateHasSkates),
        skating: isSkating,
        skatePose: skatePhase === 'depart' ? 'glide' : skatePhase,
        sledPose: sledPoseArg,
        sledCheer,
        skiing: isSkiing,
        skiPose,
        polePhase: e.polePhase ?? 0,
        crouch,
        lean,
        lookY,
        lookX: lookXArg,
        holdBall,
        snowHands,
        blink,
        breathAlpha,
        nightF: this.nightF,
        t: this.t,
      });

      const isCreator =
        e.sharedSnowman || !this.elves.some((o) => o !== e && o.sharedSnowman && o.mode === 1);
      if (isRolling && !isCreator && e.buildProgress < 0.54) {
        // Duo helper forms & carries the future full-size head snowball in front of its mittens!
        const grow = Math.min(1, 0.45 + (e.buildProgress / 0.54) * 0.55);
        this.drawVolumetricSnowball(c, 12.5, -24 + Math.sin(this.t * 6) * 0.9, 8.2 * grow, 1, 1, 0);
      }

      c.restore();

      // Falling stalactite hit visual overlays (ice cube, orbiting dizzy stars, '!' bubble)
      if (iceReact === 'freeze') {
        const es = e.size * this.d;
        const rt = e.iceReactTimer ?? 0;
        const bw = 30 * es;
        const bh = 54 * es;
        const cx = e.x + freezeShiver;
        const top = gy - bh + 2 * es;
        c.save();
        c.fillStyle = 'rgba(130, 224, 255, 0.42)';
        c.beginPath();
        c.roundRect(cx - bw * 0.5, top, bw, bh, 5 * es);
        c.fill();
        // Diagonal glossy shine
        c.fillStyle = 'rgba(255, 255, 255, 0.36)';
        c.beginPath();
        c.moveTo(cx - bw * 0.34, top + 4 * es);
        c.lineTo(cx - bw * 0.08, top + 4 * es);
        c.lineTo(cx - bw * 0.36, top + bh * 0.62);
        c.closePath();
        c.fill();
        // Crisp frost rim
        c.strokeStyle = 'rgba(220, 248, 255, 0.88)';
        c.lineWidth = Math.max(1.2, 1.8 * es);
        c.beginPath();
        c.roundRect(cx - bw * 0.5, top, bw, bh, 5 * es);
        c.stroke();
        // Cracking lines after 1.65s right before shatter
        if (rt >= 1.65) {
          c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          c.lineWidth = Math.max(0.9, 1.2 * es);
          c.beginPath();
          c.moveTo(cx - bw * 0.12, top + bh * 0.25);
          c.lineTo(cx + bw * 0.08, top + bh * 0.44);
          c.lineTo(cx - bw * 0.16, top + bh * 0.64);
          c.moveTo(cx + bw * 0.08, top + bh * 0.44);
          c.lineTo(cx + bw * 0.30, top + bh * 0.58);
          c.stroke();
        }
        c.restore();
      } else if (iceReact === 'dizzy') {
        const es = e.size * this.d;
        const headY = gy - 50 * es;
        c.save();
        for (let si = 0; si < 3; si++) {
          const ang = this.t * 6.5 + (si * Math.PI * 2) / 3;
          const sx = e.x + Math.cos(ang) * 14 * es;
          const sy = headY + Math.sin(ang) * 4.5 * es;
          c.fillStyle = si === 1 ? '#FFE66D' : '#FFD166';
          c.beginPath();
          for (let p = 0; p < 10; p++) {
            const pa = (p * Math.PI) / 5 - Math.PI / 2;
            const pr = (p % 2 === 0 ? 4.4 : 2.0) * es;
            const px = sx + Math.cos(pa) * pr;
            const py = sy + Math.sin(pa) * pr;
            if (p === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
          }
          c.closePath();
          c.fill();
        }
        c.restore();
      }
      const showBang =
        (iceReact === 'flee' && (e.iceReactTimer ?? 0) < 0.9) ||
        (iceReact === 'revenge' && (e.iceReactTimer ?? 0) < 0.72) ||
        (iceReact === 'startle' && (e.iceReactTimer ?? 0) < 0.85) ||
        (isBattling && !isBattleCheer && (e.battleHitTimer ?? 0) > 0.16);
      if (showBang) {
        const es = e.size * this.d;
        const bx = e.x;
        const by = gy - 58 * es;
        c.save();
        c.fillStyle = '#FFFFFF';
        c.strokeStyle = '#E63946';
        c.lineWidth = Math.max(1.0, 1.3 * es);
        c.beginPath();
        c.arc(bx, by, 7.2 * es, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#E63946';
        c.font = `bold ${Math.round(10 * es)}px sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('!', bx, by + 0.5 * es);
        c.restore();
      }

      if (isRolling && isCreator) {
        const isDuo = this.elves.some(
          (o) =>
            o !== e &&
            o.mode === 1 &&
            o.phase === 1 &&
            Math.abs((o.snowmanSpotX ?? o.targetX) - (e.snowmanSpotX ?? e.targetX)) < 12 * this.d
        );
        const spotX = e.snowmanSpotX ?? e.targetX + e.workDir * 24 * this.d * e.size;
        const spotGy = this.h - 4 * this.d - this.pileAt(spotX);
        this.drawElfSnowmanBuild(c, spotX, spotGy, e.buildProgress, e.buildStyle ?? 0, isDuo, e.workDir);
      }

      // Ice fishing props drawn in crisp world coords (auger, flexing rod, bobber, surprise catch!)
      if (isFishing && e.fishHoleX !== undefined) {
        const holeX = e.fishHoleX;
        const hgy = this.h - 4 * this.d - this.pileAt(holeX);
        const es = e.size * this.d;
        const fTimer = e.fishTimer ?? 0;

        c.save();
        if (fishPhase === 'drill') {
          // Realistic spinning ice auger progressively sinking into snow & hard ice
          const openP = e.fishOpenProg ?? 0;
          const inIce = openP >= 0.52 && openP < 0.88;
          const spin = this.t * (inIce ? 22 : 16);
          const jitterX = inIce ? Math.sin(this.t * 48) * 0.75 * es : 0;
          const ax = holeX + jitterX;
          const sink = (2 + 12 * openP) * es;
          const topY = hgy - (34 * es - sink) + Math.sin(this.t * 15) * (inIce ? 1.6 : 0.9) * es;
          // Contact shadow right beneath the auger blades
          c.fillStyle = 'rgba(20, 46, 78, 0.28)';
          c.beginPath();
          c.ellipse(holeX, hgy + 1.8 * this.d, 5.2 * es, 1.8 * es, 0, 0, Math.PI * 2);
          c.fill();
          // Vertical steel shaft with bright metallic sheen stripe
          c.strokeStyle = '#185A85';
          c.lineWidth = Math.max(2.0, 3.2 * es);
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(ax, hgy + 2 * this.d);
          c.lineTo(ax, topY);
          c.stroke();
          c.strokeStyle = 'rgba(220, 245, 255, 0.65)';
          c.lineWidth = Math.max(0.7, 1.0 * es);
          c.beginPath();
          c.moveTo(ax - 0.6 * es, hgy + 1.2 * this.d);
          c.lineTo(ax - 0.6 * es, topY + 2 * es);
          c.stroke();
          // Helical spiral blades visibly lifting upward with riding snow slush crumbs
          const bladeSpan = Math.max(10 * es, hgy - topY - 4 * es);
          for (let b = 0; b < 5; b++) {
            const frac = ((b / 5) + ((this.t * 2.2) % 1)) % 1;
            const by = hgy - frac * bladeSpan;
            const bw = (3.6 + 0.9 * Math.sin(spin + b * 1.4)) * es;
            c.strokeStyle = '#8CCAE6';
            c.lineWidth = Math.max(1.4, 2.1 * es);
            c.beginPath();
            c.moveTo(ax - bw, by + 1.4 * es);
            c.lineTo(ax + bw, by - 1.4 * es);
            c.stroke();
            c.strokeStyle = '#F2FAFF';
            c.lineWidth = Math.max(0.8, 1.0 * es);
            c.beginPath();
            c.moveTo(ax - bw * 0.85, by + 0.8 * es);
            c.lineTo(ax + bw * 0.85, by - 1.6 * es);
            c.stroke();
            // Snow slush crumb riding upward along blade edge
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.arc(ax + bw * (b % 2 === 0 ? 0.82 : -0.82), by - 0.5 * es, 1.15 * es, 0, Math.PI * 2);
            c.fill();
          }
          // Rotating ergonomic red T-crank handle with rounded grips
          const hdx = Math.cos(spin) * 7.8 * es;
          c.strokeStyle = '#C92A37';
          c.lineWidth = Math.max(2.0, 2.8 * es);
          c.beginPath();
          c.moveTo(ax - hdx, topY);
          c.lineTo(ax + hdx, topY);
          c.stroke();
          c.fillStyle = '#1E293B';
          c.beginPath();
          c.arc(ax - hdx, topY, 1.6 * es, 0, Math.PI * 2);
          c.arc(ax + hdx, topY, 1.6 * es, 0, Math.PI * 2);
          c.fill();
        } else if (fishPhase === 'fish' || fishPhase === 'bite' || fishPhase === 'reel' || fishPhase === 'celebrate') {
          const handX = e.x + e.dir * 8 * es;
          const handY = gy - 22 * es;
          const rodBend =
            fishPhase === 'bite'
              ? 14 * es + Math.sin(this.t * 28) * 3.5 * es
              : fishPhase === 'reel'
              ? 10 * es
              : fishPhase === 'celebrate'
              ? 2 * es
              : 1.5 * es * Math.sin(this.t * 2.4);
          const tipX = fishPhase === 'celebrate' ? e.x + e.dir * 16 * es : holeX + e.dir * (fishPhase === 'reel' ? -6 * es : 2 * es);
          const tipY = (fishPhase === 'reel' ? hgy - 48 * es : fishPhase === 'celebrate' ? hgy - 42 * es : hgy - 34 * es) + rodBend;
          const ctrlX = (handX + tipX) * 0.5;
          const ctrlY = Math.min(handY, tipY) - 8 * es;

          // Curved wooden fishing rod
          c.strokeStyle = '#7C4A21';
          c.lineWidth = Math.max(1.5, 2.2 * es);
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(handX, handY);
          c.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          c.stroke();

          // Bobber & fishing line
          const bobberY =
            fishPhase === 'bite'
              ? hgy + 2.2 * this.d + Math.abs(Math.sin(this.t * 22)) * 3.2 * this.d
              : hgy + 1.4 * this.d + Math.sin(this.t * 3.2) * 1.1 * this.d;
          const bobberX = holeX;

          if (fishPhase === 'fish' || fishPhase === 'bite') {
            c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
            c.lineWidth = Math.max(0.7, 0.9 * this.d);
            c.beginPath();
            c.moveTo(tipX, tipY);
            c.lineTo(bobberX, bobberY);
            c.stroke();

            // Red & white fishing bobber
            const br = Math.max(2.2, 3.0 * es);
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.arc(bobberX, bobberY, br, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = '#E63946';
            c.beginPath();
            c.arc(bobberX, bobberY, br, Math.PI, Math.PI * 2);
            c.fill();
          }

          // Reeled catch flying up & proudly held up!
          if (fishPhase === 'reel' || fishPhase === 'celebrate') {
            const p = fishPhase === 'reel' ? Math.min(1, fTimer / 1.0) : 1;
            const ease = 1 - Math.pow(1 - p, 2);
            const showX = e.x + e.dir * 12 * es;
            const showY = hgy - 36 * es + (fishPhase === 'celebrate' ? Math.sin(this.t * 6) * 2 * es : 0);
            const cx = holeX + (showX - holeX) * ease;
            const cy = hgy + (showY - hgy) * ease - Math.sin(p * Math.PI) * 18 * es;
            const ck = e.fishCatchKind ?? 0;

            c.strokeStyle = 'rgba(255, 255, 255, 0.8)';
            c.lineWidth = Math.max(0.7, 0.9 * this.d);
            c.beginPath();
            c.moveTo(tipX, tipY);
            c.lineTo(cx, cy - 3 * es);
            c.stroke();

            c.save();
            c.translate(cx, cy);
            if (fishPhase === 'celebrate' && ck !== 3) {
              c.rotate(Math.sin(this.t * 10) * 0.24);
            }
            if (ck === 2) {
              // Funny old snowy boot
              c.fillStyle = '#5C3A21';
              c.beginPath();
              c.roundRect(-4 * es, -5 * es, 6 * es, 8 * es, 1.5 * es);
              c.roundRect(-4 * es, 1 * es, 10 * es, 4.5 * es, 2 * es);
              c.fill();
              c.fillStyle = 'rgba(255,255,255,0.85)';
              c.fillRect(-4.5 * es, -5.5 * es, 7 * es, 2 * es);
            } else if (ck === 3) {
              // Glowing mini festive gift box
              const gs = 9.5 * es;
              c.fillStyle = '#E63946';
              c.beginPath();
              c.roundRect(-gs * 0.5, -gs * 0.5, gs, gs, 1.6 * es);
              c.fill();
              c.fillStyle = '#FFD166';
              c.fillRect(-gs * 0.14, -gs * 0.5, gs * 0.28, gs);
              c.fillRect(-gs * 0.5, -gs * 0.14, gs, gs * 0.28);
            } else {
              // Sparkling fish (0=silver, 1=gold, 4=giant splashy blue)
              const fScale = ck === 4 ? 1.55 : ck === 1 ? 1.15 : 1.0;
              const fCol = ck === 1 ? '#FFB703' : ck === 4 ? '#3A86FF' : '#90E0EF';
              const fFin = ck === 1 ? '#FB8500' : ck === 4 ? '#023E8A' : '#48CAE4';
              c.scale(fScale * e.dir, fScale);
              c.fillStyle = fFin;
              c.beginPath();
              c.moveTo(-6 * es, 0);
              c.lineTo(-10.5 * es, -4 * es);
              c.lineTo(-10.5 * es, 4 * es);
              c.closePath();
              c.fill();
              c.fillStyle = fCol;
              c.beginPath();
              c.ellipse(0, 0, 7 * es, 3.8 * es, 0, 0, Math.PI * 2);
              c.fill();
              c.fillStyle = 'rgba(255,255,255,0.65)';
              c.beginPath();
              c.ellipse(1 * es, -1.2 * es, 3.5 * es, 1.2 * es, -0.1, 0, Math.PI * 2);
              c.fill();
              c.fillStyle = '#0F172A';
              c.beginPath();
              c.arc(4 * es, -0.8 * es, 0.85 * es, 0, Math.PI * 2);
              c.fill();
            }
            c.restore();
          }
        }
        c.restore();
      }

      // Campfire props carried by elves: river stones first, then firewood log bundle, then marshmallow roasting stick!
      if (e.mode === 4 && !e.dragging && (e.phase === 0 || (e.phase === 1 && campPhase === 'stones'))) {
        const es = e.size * this.d;
        const bob = e.phase === 0 ? Math.abs(Math.sin(e.stridePhase)) * 2.2 * es : Math.sin(this.t * 8 + (e.campIndex ?? 0)) * 1.4 * es;
        const sx = e.x + e.dir * 8.2 * es;
        const sy = gy - (e.phase === 0 ? 16.5 : 13.5) * es - bob;
        c.save();
        c.fillStyle = '#525B66';
        c.beginPath();
        c.ellipse(sx, sy, 3.6 * es, 2.4 * es, 0.1, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#6C7785';
        c.beginPath();
        c.ellipse(sx - 2.2 * es, sy - 1.8 * es, 2.6 * es, 1.8 * es, -0.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.28)';
        c.beginPath();
        c.ellipse(sx - 0.8 * es, sy - 0.9 * es, 1.5 * es, 0.7 * es, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      } else if (
        e.mode === 4 &&
        !e.dragging &&
        e.phase === 1 &&
        ((campPhase === 'fetch' && !e.campFetchOut) || (campPhase === 'place' && !e.campLogDropped))
      ) {
        const es = e.size * this.d;
        const bob = campPhase === 'fetch' ? Math.abs(Math.sin(e.stridePhase)) * 2.4 * es : 3.2 * es;
        const lx = e.x + e.dir * 8.5 * es;
        const ly = gy - 17 * es - bob;
        c.save();
        c.translate(lx, ly);
        c.rotate(e.dir * 0.16);
        const draws = [
          { y: -3.2, len: 15, bark: '#6B4226', end: '#D4A373' },
          { y: 0.4, len: 16, bark: '#58351E', end: '#C69262' },
          { y: -1.4, len: 14, bark: '#7A4C2B', end: '#DFB285' },
        ];
        for (const lg of draws) {
          c.fillStyle = lg.bark;
          c.beginPath();
          c.roundRect(-lg.len * 0.5 * es, (lg.y - 1.7) * es, lg.len * es, 3.4 * es, 1.4 * es);
          c.fill();
          c.fillStyle = lg.end;
          c.beginPath();
          c.arc(lg.len * 0.5 * es, lg.y * es, 1.45 * es, 0, Math.PI * 2);
          c.fill();
        }
        // Twine tying the firewood bundle
        c.strokeStyle = '#C9A25B';
        c.lineWidth = Math.max(0.9, 1.1 * es);
        c.beginPath();
        c.moveTo(0, -5.2 * es);
        c.lineTo(0, 2.4 * es);
        c.stroke();
        c.restore();
      } else if (isCamping && (campPhase === 'warm' || campPhase === 'eat') && e.campRoast) {
        const es = e.size * this.d;
        const handX = e.x + e.dir * 8 * es;
        const handY = gy - 19 * es;
        const sway = Math.sin(this.t * 2.2 + (e.campIndex ?? 0)) * 2.2 * es;
        let tipX = e.x + e.dir * 23 * es;
        let tipY = gy - 15 * es + sway;
        let mallowScale = 1;
        if (campPhase === 'eat') {
          const ep = Math.min(1, (e.campTimer ?? 0) / 1.48);
          const mouthX = e.x + e.dir * 3.5 * es;
          const mouthY = gy - 33 * es;
          if (ep < 0.42) {
            // Pull stick back smoothly up toward the elf's mouth
            const u = ep / 0.42;
            const ease = u * u * (3 - 2 * u);
            tipX = tipX + (mouthX - tipX) * ease;
            tipY = tipY + (mouthY - tipY) * ease;
            mallowScale = 1;
          } else if (ep < 0.98) {
            // Bite & chew the toasted marshmallow until gone!
            const u = (ep - 0.42) / 0.56;
            tipX = mouthX + Math.sin(u * Math.PI * 5) * 0.9 * es;
            tipY = mouthY + Math.abs(Math.sin(u * Math.PI * 5)) * 1.1 * es;
            mallowScale = Math.max(0, 1 - u * 1.35);
          } else {
            // Lower empty stick cleanly before turning to leave
            const u = (ep - 0.98) / 0.5;
            const ease = u * u * (3 - 2 * u);
            tipX = mouthX + (e.x + e.dir * 16 * es - mouthX) * ease;
            tipY = mouthY + (gy - 18 * es - mouthY) * ease;
            mallowScale = 0;
          }
        }
        c.save();
        c.strokeStyle = '#6B4226';
        c.lineWidth = Math.max(1.0, 1.4 * es);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(handX, handY);
        c.lineTo(tipX, tipY);
        c.stroke();
        // Toasted marshmallow at tip (shrinks & disappears as elf eats it!)
        if (mallowScale > 0.06) {
          c.fillStyle = '#FFF8EE';
          c.beginPath();
          c.ellipse(tipX, tipY, 2.4 * es * mallowScale, 1.9 * es * mallowScale, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = 'rgba(205, 130, 62, 0.55)';
          c.beginPath();
          c.arc(tipX + e.dir * 0.7 * es * mallowScale, tipY + 0.3 * es, 1.2 * es * mallowScale, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
    }

    // Floating warm campfire embers & drifting soft smoke puffs
    if (this.campEmbers.length > 0) {
      const smokeSp = this.smokeSoftSprite;
      for (const em of this.campEmbers) {
        const p = em.life / em.maxLife;
        const alpha = em.isSmoke ? (1 - p) * 0.24 : (1 - p) * (0.75 + 0.25 * Math.sin(this.t * 18 + em.life * 10));
        if (alpha <= 0.01) continue;
        c.save();
        c.globalAlpha = Math.max(0, Math.min(1, alpha));
        if (em.isSmoke && smokeSp) {
          c.drawImage(smokeSp, em.x - em.r, em.y - em.r, em.r * 2, em.r * 2);
        } else {
          c.fillStyle = em.color;
          c.beginPath();
          c.arc(em.x, em.y, em.r * (1 - p * 0.4), 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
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

    // Sculpted team snow walls for cover (drawn after elves so crouched elves peek over!)
    for (const bw of this.battleWalls) {
      if (bw.fade <= 0.01) continue;
      const wgy = this.h - 4 * this.d - this.pileAt(bw.x);
      const hpClamped = Math.max(0.08, Math.min(1, bw.hp));
      const wW = bw.width;
      const wH = Math.max(4 * this.d, bw.height * hpClamped);
      const hw = wW * 0.5;
      const flash = bw.hitFlash > 0 ? Math.min(1, bw.hitFlash / 0.25) : 0;
      const shadeCol = this.nightF > 0.45 ? 'rgb(142, 174, 212)' : 'rgb(186, 212, 236)';
      const midCol = this.nightF > 0.45 ? 'rgb(186, 212, 238)' : 'rgb(228, 240, 252)';
      const capCol = this.nightF > 0.45 ? 'rgb(222, 236, 252)' : 'rgb(252, 254, 255)';
      c.save();
      c.globalAlpha = bw.fade;
      // Soft ground contact shadow
      c.fillStyle = 'rgba(18, 38, 66, 0.24)';
      c.beginPath();
      c.ellipse(bw.x, wgy + 1.5 * this.d, hw * 1.15, 2.8 * this.d, 0, 0, Math.PI * 2);
      c.fill();
      // Main sculpted snow wall body
      c.fillStyle = midCol;
      c.beginPath();
      c.moveTo(bw.x - hw * 1.1, wgy + 1.5 * this.d);
      c.quadraticCurveTo(bw.x - hw * 1.05, wgy - wH * 0.78, bw.x - hw * 0.72, wgy - wH * 0.94);
      c.quadraticCurveTo(bw.x, wgy - wH * 1.12, bw.x + hw * 0.72, wgy - wH * 0.94);
      c.quadraticCurveTo(bw.x + hw * 1.05, wgy - wH * 0.78, bw.x + hw * 1.1, wgy + 1.5 * this.d);
      c.closePath();
      c.fill();
      // Subtle snow-block shaded bottom half & seams
      c.fillStyle = shadeCol;
      c.globalAlpha = bw.fade * 0.45;
      c.beginPath();
      c.moveTo(bw.x - hw * 1.08, wgy + 1.5 * this.d);
      c.quadraticCurveTo(bw.x - hw * 0.9, wgy - wH * 0.38, bw.x, wgy - wH * 0.34);
      c.quadraticCurveTo(bw.x + hw * 0.9, wgy - wH * 0.38, bw.x + hw * 1.08, wgy + 1.5 * this.d);
      c.closePath();
      c.fill();
      if (hpClamped > 0.35) {
        c.strokeStyle = shadeCol;
        c.lineWidth = Math.max(0.8, 1.0 * this.d);
        c.globalAlpha = bw.fade * 0.55;
        c.beginPath();
        c.moveTo(bw.x - hw * 0.78, wgy - wH * 0.46);
        c.quadraticCurveTo(bw.x, wgy - wH * 0.54, bw.x + hw * 0.78, wgy - wH * 0.46);
        c.moveTo(bw.x - hw * 0.1, wgy - wH * 0.48);
        c.lineTo(bw.x - hw * 0.08, wgy + 0.5 * this.d);
        c.moveTo(bw.x + hw * 0.34, wgy - wH * 0.85);
        c.lineTo(bw.x + hw * 0.32, wgy - wH * 0.48);
        c.stroke();
      }
      // Bright crest cap along the top edge
      c.globalAlpha = bw.fade;
      c.fillStyle = capCol;
      c.beginPath();
      c.moveTo(bw.x - hw * 0.86, wgy - wH * 0.76);
      c.quadraticCurveTo(bw.x, wgy - wH * 1.15, bw.x + hw * 0.86, wgy - wH * 0.76);
      c.quadraticCurveTo(bw.x, wgy - wH * 0.82, bw.x - hw * 0.86, wgy - wH * 0.76);
      c.closePath();
      c.fill();
      // Tiny reserve snowballs tucked behind the team's wall edge
      if (hpClamped > 0.25) {
        const teamDir = bw.team === 0 ? 1 : -1;
        const rBall = 2.8 * this.d * Math.max(0.75, Math.min(1.2, this.elfScale));
        for (let sb = 0; sb < 2; sb++) {
          const bx = bw.x - teamDir * (hw * 0.72 - sb * rBall * 1.65);
          const by = wgy - rBall * 0.8;
          c.fillStyle = shadeCol;
          c.beginPath();
          c.arc(bx, by + 0.5 * this.d, rBall, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = capCol;
          c.beginPath();
          c.arc(bx - 0.3 * rBall, by - 0.2 * rBall, rBall * 0.82, 0, Math.PI * 2);
          c.fill();
        }
      }
      // Subtle soft white hit flash when struck by an opposing snowball
      if (flash > 0.02) {
        c.globalAlpha = bw.fade * flash * 0.55;
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.ellipse(bw.x, wgy - wH * 0.52, hw * 0.96, wH * 0.52, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Arcing snowballs between the two opposing elf teams (layered fills, zero per-frame RadialGradient)
    for (const tb of this.teamBalls) {
      const br = Math.max(2.5, tb.r);
      c.save();
      c.fillStyle = rgbCss(shadeSnow, 0.45);
      c.beginPath();
      c.arc(tb.x + 0.6 * this.d, tb.y + 0.9 * this.d, br, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = rgbCss(brightSnow);
      c.beginPath();
      c.arc(tb.x, tb.y, br, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = tb.team === 0 ? 'rgba(230, 57, 70, 0.30)' : 'rgba(37, 99, 235, 0.30)';
      c.beginPath();
      c.arc(tb.x, tb.y, br * 0.95, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255, 255, 255, 0.88)';
      c.beginPath();
      c.arc(tb.x - br * 0.28, tb.y - br * 0.28, br * 0.34, 0, Math.PI * 2);
      c.fill();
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

    this.ensurePerfSprites();
    const glowWhite = this.softWhiteGlow;
    const glowGold = this.softGoldGlow;

    // Reusable layer buckets (0 array allocations/frame)
    const l0 = this.flakeLayer0;
    const l1 = this.flakeLayer1;
    const l2 = this.flakeLayer2;
    l0.length = 0;
    l1.length = 0;
    l2.length = 0;
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      if (f.depth < 0.34) l0.push(f);
      else if (f.depth < 0.78) l1.push(f);
      else l2.push(f);
    }
    const layers = [l0, l1, l2];

    for (let layer = 0; layer < 3; layer++) {
      const bucket = layers[layer];
      for (let i = 0; i < bucket.length; i++) {
        const f = bucket[i];

        const pileY = this.h - 4 * this.d - this.pileAt(f.x);
        const distSnow = pileY - f.y;
        const landFade = distSnow <= 0 ? 0 : distSnow < landDist ? distSnow / landDist : 1;
        if (landFade <= 0.02) continue;

        const depthAlpha =
          layer === 0
            ? f.alpha * (0.42 + 0.35 * (f.depth / 0.34))
            : layer === 1
            ? f.alpha * 0.92
            : f.alpha * (0.58 - (f.depth - 0.78) * 1.15);
        const alpha = Math.max(0.06, Math.min(0.95, depthAlpha * landFade));

        let col = layer === 0 ? coolMist : baseSnow;
        let warmProx = 0;
        if (hasLanternGlow) {
          const dx = f.x - lanX;
          const dy = f.y - lanY;
          const d2 = dx * dx + dy * dy;
          if (d2 < lanR2) {
            warmProx = 1 - Math.sqrt(d2) / lanR;
            col = lerpColor(col, warmLantern, warmProx * 0.56 * this.nightF);
          }
        }

        const sizeScale =
          layer === 0
            ? 0.5 + f.depth * 0.55
            : layer === 1
            ? 0.78 + f.depth * 0.48
            : 1.25 + (f.depth - 0.78) * 2.15;
        const r = f.r * sizeScale;

        // Close foreground camera bokeh flakes (single soft radial sprite blit instead of 3 arc fills)
        if (layer === 2) {
          if (glowWhite) {
            const br = r * 1.9;
            c.globalAlpha = alpha * 0.85;
            c.drawImage(
              warmProx > 0.25 && glowGold ? glowGold : glowWhite,
              f.x - br,
              f.y - br,
              br * 2,
              br * 2
            );
            c.globalAlpha = 1;
          } else {
            c.fillStyle = rgbCss(col, alpha * 0.42);
            c.beginPath();
            c.arc(f.x, f.y, r * 1.22, 0, Math.PI * 2);
            c.fill();
          }
          continue;
        }

        if (f.kind === 0) {
          // Organic fluffy snow tuft with single pre-baked powdery halo
          if (glowWhite) {
            const hr = r * 1.55;
            c.globalAlpha = alpha * 0.55;
            c.drawImage(
              warmProx > 0.28 && glowGold ? glowGold : glowWhite,
              f.x - hr,
              f.y - hr,
              hr * 2,
              hr * 2
            );
            c.globalAlpha = 1;
          }
          c.fillStyle = rgbCss(col, alpha * 0.78);
          c.beginPath();
          const cr = Math.max(0.75 * this.d, r * 0.82);
          c.arc(f.x, f.y, cr, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = rgbCss({ r: 255, g: 255, b: 255 }, alpha * 0.88);
          c.beginPath();
          c.arc(f.x, f.y, Math.max(0.5 * this.d, r * 0.44), 0, Math.PI * 2);
          c.fill();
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

          if (glowWhite) {
            const hr = rx * 1.15;
            c.globalAlpha = alpha * 0.32;
            c.drawImage(
              warmProx > 0.28 && glowGold ? glowGold : glowWhite,
              f.x - hr,
              f.y - hr,
              hr * 2,
              hr * 2
            );
            c.globalAlpha = 1;
          }

          c.save();
          c.translate(f.x, f.y);
          c.rotate(bank);
          c.fillStyle = rgbCss(col, alpha * (0.78 + 0.22 * glint));
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          c.fill();

          if (glint > 0.38) {
            c.fillStyle = `rgba(255, 255, 255, ${alpha * glint * 0.65})`;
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

          if (glowWhite) {
            const hr = arm * 1.08;
            c.globalAlpha = alpha * 0.3;
            c.drawImage(
              warmProx > 0.28 && glowGold ? glowGold : glowWhite,
              f.x - hr,
              f.y - hr,
              hr * 2,
              hr * 2
            );
            c.globalAlpha = 1;
          }

          c.save();
          c.translate(f.x, f.y);
          c.rotate(f.rot);
          c.scale(1, yForeshorten);

          c.strokeStyle = rgbCss(col, alpha * (0.82 + 0.16 * glint));
          c.lineCap = 'round';
          c.lineWidth = Math.max(0.65 * this.d, r * 0.24);
          const detailed = r >= 1.85 * this.d;
          c.beginPath();
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI) / 3;
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            c.moveTo(-ca * arm, -sa * arm);
            c.lineTo(ca * arm, sa * arm);
            if (detailed) {
              const bLen = arm * 0.36;
              for (let di = -1; di <= 1; di += 2) {
                const bx = di * ca * arm * 0.56;
                const by = di * sa * arm * 0.56;
                const a1 = ang + 0.6;
                const a2 = ang - 0.6;
                c.moveTo(bx, by);
                c.lineTo(bx + di * Math.cos(a1) * bLen, by + di * Math.sin(a1) * bLen);
                c.moveTo(bx, by);
                c.lineTo(bx + di * Math.cos(a2) * bLen, by + di * Math.sin(a2) * bLen);
              }
            }
          }
          c.stroke();

          c.fillStyle = rgbCss({ r: 255, g: 255, b: 255 }, alpha * (0.78 + 0.22 * glint));
          c.beginPath();
          c.arc(0, 0, Math.max(0.55 * this.d, r * (0.26 + 0.14 * glint)), 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
    }
  }

  private chairliftScale(): number {
    return Math.max(0.55, Math.min(1.65, this.elfScale * 0.92 * (this.chairliftSizePct / 100))) * this.d;
  }

  private chairliftAnchorY(): number {
    return Math.max(46 * this.d, Math.min(this.h * 0.68, this.h * (this.chairliftHeightPct / 100)));
  }

  private chairliftCableY(x: number): number {
    const anchor = this.chairliftAnchorY();
    const sag = Math.min(26 * this.d, this.h * 0.032);
    const leftX = 18 * this.d;
    const rightX = Math.max(leftX + 10, this.w - 18 * this.d);
    const u = Math.max(0, Math.min(1, (x - leftX) / (rightX - leftX)));
    const arc = 4 * u * (1 - u);
    const bounce = this.chairliftCableBounce * Math.sin(this.t * 20 + u * Math.PI) * 2.2 * this.d * arc;
    let extra = 0;
    if (this.chairCableDragging) {
      const px = this.chairCableDragX;
      const pull = this.chairCableDragPull;
      const shape = x <= px
        ? Math.max(0, Math.min(1, (x - leftX) / Math.max(1, px - leftX)))
        : Math.max(0, Math.min(1, (rightX - x) / Math.max(1, rightX - px)));
      const taut = Math.pow(shape, 0.9);
      const slingRatio = Math.max(0, (Math.abs(pull) - 38 * this.d) / (46 * this.d));
      const tremor = slingRatio > 0 ? Math.sin(this.t * 48 + u * 18) * 1.1 * this.d * slingRatio * taut : 0;
      extra = pull * taut + tremor;
    } else if (this.chairCableWaveActive) {
      const dist = Math.abs(x - this.chairCableWaveX);
      const cWave = 540 * this.d;
      const front = Math.max(0, Math.min(1, (this.chairCableWaveAge * cWave - dist) / (72 * this.d)));
      const decay = Math.exp(-this.chairCableWaveAge * 2.15);
      extra = this.chairCableWaveAmp * decay * Math.cos(this.chairCableWaveAge * 30 - dist / (58 * this.d)) * front * Math.max(0.2, arc);
    }
    return anchor + sag * arc + bounce + extra;
  }

  private chairliftNextGap(): number {
    let minG = 3.4;
    let maxG = 11.2;
    let minSep = 1.65;
    switch (this.chairliftFreq) {
      case 0: minG = 11.0; maxG = 26.0; minSep = 3.2; break;
      case 1: minG = 6.5; maxG = 16.5; minSep = 2.4; break;
      case 3: minG = 2.4; maxG = 7.2; minSep = 1.15; break;
      case 4: minG = 1.9; maxG = 5.2; minSep = 0.85; break;
      default: minG = 3.4; maxG = 11.2; minSep = 1.65; break;
    }
    const recent = this.chairliftRecentGaps;
    let best = minG + Math.random() * (maxG - minG);
    let bestScore = -1;
    for (let tries = 0; tries < 16; tries++) {
      const cand = minG + Math.random() * (maxG - minG);
      let minDist = Infinity;
      for (const prev of recent) {
        const d = Math.abs(cand - prev);
        if (d < minDist) minDist = d;
      }
      if (minDist >= minSep) {
        best = cand;
        break;
      }
      if (minDist > bestScore) {
        bestScore = minDist;
        best = cand;
      }
    }
    recent.push(best);
    if (recent.length > 3) recent.shift();
    return best;
  }

  private refillChairliftMixQueue(lenOverride?: number): number {
    const len = lenOverride ?? (5 + Math.floor(Math.random() * 4));
    const queue: number[] = [];
    if (this.chairliftVehicle === 2) {
      // Télécabines seules
      for (let i = 0; i < len; i++) queue.push(3);
    } else if (this.chairliftVehicle === 1) {
      // Télésièges seuls
      const maxEmpty = Math.max(1, Math.floor(len * 0.35));
      const emptyCount = Math.floor(Math.random() * (maxEmpty + 1));
      const duoProb = 0.42 + Math.random() * 0.32;
      for (let i = 0; i < len; i++) {
        queue.push(i < emptyCount ? 0 : Math.random() < duoProb ? 2 : 1);
      }
    } else {
      // Mélange télésièges & télécabines
      const maxEmpty = Math.max(1, Math.floor(len * 0.35));
      const emptyCount = Math.floor(Math.random() * (maxEmpty + 1)); // 0 .. maxEmpty randomly!
      const gondolaProb = 0.38;
      const duoProb = 0.42 + Math.random() * 0.32;
      for (let i = 0; i < len; i++) {
        if (i < emptyCount) {
          queue.push(0); // empty frosted chair
        } else if (Math.random() < gondolaProb) {
          queue.push(3); // cozy alpine gondola (télécabine) with 2-3 elves inside!
        } else {
          queue.push(Math.random() < duoProb ? 2 : 1); // solo or duo elf chair
        }
      }
      if (!queue.includes(3) && queue.length >= 2) {
        const replaceIdx = queue.findIndex((v) => v > 0);
        queue[replaceIdx >= 0 ? replaceIdx : 0] = 3;
      }
    }
    // Fisher-Yates shuffle so empty/solo/duo/gondola order is completely unpredictable
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = queue[i];
      queue[i] = queue[j];
      queue[j] = tmp;
    }
    this.chairliftMixQueue = queue;
    return len;
  }

  private spawnChairliftChair() {
    const d = this.d;
    const dir = this.chairliftActiveDir;
    const startX = dir > 0 ? -56 * d : this.w + 56 * d;
    const baseSpd = (34 + Math.random() * 4) * d;
    if (this.chairliftMixQueue.length === 0) {
      this.refillChairliftMixQueue();
    }
    let slotCount = this.chairliftMixQueue.shift() ?? (this.chairliftVehicle === 2 ? 3 : 1);
    if (this.chairliftVehicle === 2) {
      slotCount = 3;
    } else if (this.chairliftVehicle === 1 && slotCount === 3) {
      slotCount = Math.random() < 0.55 ? 2 : 1;
    }
    // Avoid an overly long streak of empty chairs across wave boundaries
    if (slotCount === 0 && this.chairliftEmptyStreak >= 2) {
      slotCount =
        this.chairliftVehicle === 1
          ? Math.random() < 0.55 ? 2 : 1
          : Math.random() < 0.45 ? 3 : Math.random() < 0.6 ? 2 : 1;
    }
    const isGondola = slotCount === 3;
    const frosted = slotCount === 0;
    this.chairliftEmptyStreak = frosted ? this.chairliftEmptyStreak + 1 : 0;
    const cabinPalettes: Array<[string, string]> = [
      ['#B91C1C', '#FEF3C7'], // Alpine Ruby & Cream
      ['#0369A1', '#E0F2FE'], // Glacier Blue & Ice
      ['#15803D', '#FEF9C3'], // Pine Green & Gold
      ['#B45309', '#FFFBEB'], // Vintage Amber & Cream
      ['#6D28D9', '#F3E8FF'], // Berry Plum & Frost
    ];
    const [cabinColor, cabinStripe] = cabinPalettes[Math.floor(Math.random() * cabinPalettes.length)];
    const riders: ChairRider[] = [];
    if (!frosted) {
      const count = isGondola ? (Math.random() < 0.55 ? 3 : 2) : slotCount;
      const gogglePalette = ['#38BDF8', '#FBBF24', '#FB7185', '#34D399', '#A78BFA'];
      const skiPalette = ['#DC2626', '#2563EB', '#059669', '#D97706', '#7C3AED', '#EC4899'];
      const attitudes: Array<'wave' | 'kick' | 'laugh' | 'cocoa' | 'barUp'> =
        count >= 2
          ? ['laugh', 'wave', 'kick', 'cocoa', 'barUp']
          : ['wave', 'kick', 'cocoa', 'barUp'];
      const chairAtt = attitudes[Math.floor(Math.random() * attitudes.length)];
      const usedStyles = new Set<number>();
      for (let k = 0; k < count; k++) {
        let st = Math.floor(Math.random() * ELF_SPECS.length);
        while (usedStyles.has(st) && usedStyles.size < ELF_SPECS.length) {
          st = (st + 1) % ELF_SPECS.length;
        }
        usedStyles.add(st);
        const att: ChairRider['attitude'] =
          k === 1 && chairAtt === 'cocoa'
            ? 'wave'
            : k === 1 && chairAtt === 'wave'
              ? 'kick'
              : k === 2
                ? 'laugh'
                : chairAtt;
        const gear: 'ski' | 'snowboard' = Math.random() < this.chairliftSnowboardPct / 100 ? 'snowboard' : 'ski';
        riders.push({
          style: st,
          gogglesUp: Math.random() < 0.5,
          goggleColor: gogglePalette[Math.floor(Math.random() * gogglePalette.length)],
          skiColor: skiPalette[Math.floor(Math.random() * skiPalette.length)],
          gear,
          phase: Math.random() * Math.PI * 2,
          attitude: att,
          breathTimer: Math.random() * 3.2,
          blinkTimer: Math.random() * 3.6,
        });
      }
    }
    this.chairliftChairs.push({
      x: startX,
      dir,
      speed: isGondola ? baseSpd * 0.96 : baseSpd,
      swingAng: (Math.random() - 0.5) * (isGondola ? 0.05 : 0.08),
      swingVel: 0,
      skiSwing: 0,
      skiVel: 0,
      barOpen: 0,
      riders,
      kind: isGondola ? 'gondola' : 'chair',
      cabinColor,
      cabinStripe,
      partyMode: isGondola && Math.random() < 0.25,
      frosted,
      leftWheelHit: false,
      rightWheelHit: false,
      laughTimer: 0,
      seed: Math.random() * 100,
      snowCap: frosted ? 1 : isGondola ? 0.72 : 0.45,
    });
  }

  private chairRiderSlotX(ch: ChairliftChair, riderIdx: number): number {
    const n = ch.riders.length;
    if (ch.kind === 'gondola') {
      if (n >= 3) return riderIdx === 0 ? -12.5 : riderIdx === 1 ? 0 : 12.5;
      if (n === 2) return riderIdx === 0 ? -9.5 : 9.5;
      return 0;
    }
    return n === 2 ? (riderIdx === 0 ? -9.5 : 9.5) : 0;
  }

  private chairRiderWorldAnchor(ch: ChairliftChair, riderIdx: number, chScale: number): { x: number; y: number; barX: number; barY: number } {
    const cableY = this.chairliftCableY(ch.x);
    const slotX = this.chairRiderSlotX(ch, riderIdx);
    const cosA = Math.cos(ch.swingAng);
    const sinA = Math.sin(ch.swingAng);
    const lx = slotX * chScale;
    const ly = (ch.kind === 'gondola' ? 39.5 : 30.2) * chScale;
    const barLy = (ch.kind === 'gondola' ? 31.5 : 24.5 - ch.barOpen * 12.5) * chScale;
    return {
      x: ch.x + lx * cosA - ly * sinA,
      y: cableY + lx * sinA + ly * cosA,
      barX: ch.x + lx * cosA - barLy * sinA,
      barY: cableY + lx * sinA + barLy * cosA,
    };
  }

  private releaseChairRiderToParachute(dr: ChairDragState) {
    if (this.draggingChairRider === dr) {
      this.draggingChairRider = null;
    }
    const ch = dr.chair;
    const idx = ch.riders.indexOf(dr.rider);
    if (idx !== -1) {
      ch.riders.splice(idx, 1);
      ch.swingVel += -Math.sign(dr.x - ch.x || ch.dir) * 1.9;
      ch.laughTimer = 1.6;
      this.chairliftCableBounce = Math.max(this.chairliftCableBounce, 1.0);
      this.emitSnowBurstAt(ch.x, this.chairliftCableY(ch.x) + 28 * this.d, 8, 68 * this.d);
    }
    const chScale = this.chairliftScale();
    const dir = ch.dir;
    if (this.parachuteElves.length >= 10) {
      const dropIdx = this.parachuteElves.findIndex((p) => p.state === 'landed' || p.state === 'walk');
      this.parachuteElves.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }
    this.parachuteElves.push({
      rider: dr.rider,
      dir,
      x: dr.x,
      y: dr.y,
      vx: Math.max(-75 * this.d, Math.min(75 * this.d, dr.vx * 0.3 + dir * 18 * this.d)),
      vy: Math.max(12 * this.d, Math.min(120 * this.d, dr.vy * 0.25 + 22 * this.d)),
      scale: chScale,
      state: 'fall',
      stateTimer: 0,
      swayAng: 0,
      swayVel: (Math.random() - 0.5) * 1.6,
      chuteOpen: 0,
      chuteVel: 0,
      chuteDeflate: 0,
      deflateSide: dr.vx >= 0 ? 1 : -1,
      punctured: false,
      tearU: 0,
      tearSide: 1,
      tearProgress: 0,
      airJetTimer: 0,
      starTimer: 0,
      walkDir: dr.x < this.w * 0.5 ? -1 : 1,
      glidePhase: Math.random() * Math.PI * 2,
      sprayTimer: 0,
    });
    this.audio.playElfGiggle();
    this.vibratePattern([24, 22, 16]);
  }

  private updateChairlift(dt: number) {
    if (!this.chairliftOn || this.w === 0) return;
    const d = this.d;
    this.chairliftCableBounce = Math.max(0, this.chairliftCableBounce - dt * 2.4);
    if (this.chairCableDragCreakCd > 0) {
      this.chairCableDragCreakCd = Math.max(0, this.chairCableDragCreakCd - dt);
    }
    if (this.chairCableWaveActive) {
      this.chairCableWaveAge += dt;
      if (this.chairCableWaveAge > 2.4 || Math.abs(this.chairCableWaveAmp * Math.exp(-this.chairCableWaveAge * 2.15)) < 0.35 * d) {
        this.chairCableWaveActive = false;
        this.chairCableWaveAmp = 0;
      }
    }

    // Direction handling for "Les deux" (switch only when haul line clears!)
    if (this.chairliftDir === 2 && this.chairliftBatchLeft <= 0 && this.chairliftChairs.length === 0) {
      this.chairliftActiveDir = -this.chairliftActiveDir;
      this.chairliftBatchLeft = this.refillChairliftMixQueue(3 + Math.floor(Math.random() * 4));
      this.chairliftSpawnTimer = Math.min(this.chairliftSpawnTimer, 1.5);
    } else if (this.chairliftDir === 0) {
      this.chairliftActiveDir = 1;
    } else if (this.chairliftDir === 1) {
      this.chairliftActiveDir = -1;
    }

    const canSpawn = this.chairliftDir !== 2 || this.chairliftBatchLeft > 0;
    this.chairliftSpawnTimer -= dt;
    if (this.chairliftSpawnTimer <= 0 && canSpawn && this.chairliftChairs.length < 7) {
      this.spawnChairliftChair();
      if (this.chairliftDir === 2) this.chairliftBatchLeft--;
      this.chairliftSpawnTimer = this.chairliftNextGap();
    }

    const wheelSpeed = this.chairliftActiveDir * 2.4;
    this.chairliftWheelPhase += dt * wheelSpeed;

    const leftWheelX = 22 * d;
    const rightWheelX = this.w - 22 * d;
    const windTorque = Math.sin(this.t * 1.15) * 0.14 + this.snowGust * 0.008;

    for (let i = this.chairliftChairs.length - 1; i >= 0; i--) {
      const ch = this.chairliftChairs[i];
      ch.x += ch.dir * ch.speed * dt;
      ch.laughTimer = Math.max(0, ch.laughTimer - dt);

      // Gentle pulley wheel bump when crossing side brackets
      if (!ch.leftWheelHit && Math.abs(ch.x - leftWheelX) < 10 * d) {
        ch.leftWheelHit = true;
        ch.swingVel += ch.dir * 0.72;
        ch.skiVel += ch.dir * 0.55;
        this.chairliftCableBounce = Math.max(this.chairliftCableBounce, 0.45);
      }
      if (!ch.rightWheelHit && Math.abs(ch.x - rightWheelX) < 10 * d) {
        ch.rightWheelHit = true;
        ch.swingVel -= ch.dir * 0.72;
        ch.skiVel -= ch.dir * 0.55;
        this.chairliftCableBounce = Math.max(this.chairliftCableBounce, 0.45);
      }

      // Damped pendulum physics for chair + trailing independent swing for dangling skis
      const gust = windTorque + Math.sin(this.t * 1.85 + ch.seed) * 0.08;
      ch.swingVel += (-13.5 * ch.swingAng - 2.35 * ch.swingVel + gust) * dt;
      ch.swingAng += ch.swingVel * dt;
      ch.swingAng = Math.max(-0.55, Math.min(0.55, ch.swingAng));

      ch.skiVel += (-18.0 * (ch.skiSwing - ch.swingAng * 0.65) - 2.8 * ch.skiVel) * dt;
      ch.skiSwing += ch.skiVel * dt;
      ch.skiSwing = Math.max(-0.62, Math.min(0.62, ch.skiSwing));

      // Elastic traveling cable wave shakes each chair & sheds snow as the crest arrives!
      if (this.chairCableWaveActive && !ch.waveHit) {
        const dist = Math.abs(ch.x - this.chairCableWaveX);
        const waveFront = this.chairCableWaveAge * 540 * d;
        if (dist <= waveFront) {
          ch.waveHit = true;
          const power = Math.min(1.4, (Math.abs(this.chairCableWaveAmp) / (28 * d)) * Math.exp(-this.chairCableWaveAge * 1.1));
          const pushDir = ch.x >= this.chairCableWaveX ? 1 : -1;
          ch.swingVel += pushDir * (2.2 + power * 2.4);
          ch.skiVel += pushDir * (2.5 + power * 2.6);
          ch.laughTimer = Math.max(ch.laughTimer, 1.45);
          if (ch.snowCap > 0.1 || ch.frosted) {
            const seatY = this.chairliftCableY(ch.x) + 32 * this.chairliftScale();
            this.emitSnowBurstAt(ch.x, seatY - 4 * d, ch.frosted ? 10 : 6, (54 + power * 36) * d);
            ch.snowCap = Math.max(0, ch.snowCap - 0.35);
            if (this.chairSnowDrops.length < 58 && (ch.frosted || power > 0.65)) {
              const drops = ch.frosted ? 2 : 1;
              for (let k = 0; k < drops; k++) {
                if (this.chairSnowDrops.length >= 60) break;
                this.chairSnowDrops.push({
                  x: ch.x + (Math.random() - 0.5) * 22 * d,
                  y: seatY,
                  vx: (Math.random() - 0.5) * 32 * d,
                  vy: (16 + Math.random() * 28) * d,
                  r: (2.0 + Math.random() * 1.8) * d,
                  life: 0,
                  maxLife: 4.5,
                });
              }
            }
          }
        }
      }

      // Chair upward recoil hop physics (from slingshot release!)
      if (ch.hopY || ch.hopVy) {
        let hy = (ch.hopY ?? 0) + (ch.hopVy ?? 0) * dt;
        let hvy = (ch.hopVy ?? 0) + (-140 * hy - 12 * (ch.hopVy ?? 0)) * dt;
        if (Math.abs(hy) < 0.25 && Math.abs(hvy) < 4) {
          hy = 0;
          hvy = 0;
        }
        ch.hopY = hy;
        ch.hopVy = hvy;
      }

      // Safety bar smoothly raises mid-ride for 'barUp' riders
      const prog = ch.dir > 0 ? ch.x / Math.max(1, this.w) : 1 - ch.x / Math.max(1, this.w);
      const wantsBarUp = ch.riders.some((r) => r.attitude === 'barUp') && prog > 0.44 && prog < 0.78;
      ch.barOpen += ((wantsBarUp ? 1 : 0) - ch.barOpen) * Math.min(1, dt * 3.5);

      for (const r of ch.riders) {
        r.breathTimer = (r.breathTimer + dt) % 3.4;
        r.blinkTimer = (r.blinkTimer + dt) % 3.7;
        if (r.reliefTimer && r.reliefTimer > 0) {
          r.reliefTimer = Math.max(0, r.reliefTimer - dt);
        }
      }

      if ((ch.dir > 0 && ch.x > this.w + 72 * d) || (ch.dir < 0 && ch.x < -72 * d)) {
        if (this.draggingChairRider && this.draggingChairRider.chair === ch) {
          this.releaseChairRiderToParachute(this.draggingChairRider);
        }
        this.chairliftChairs.splice(i, 1);
      }
    }

    // If user is clinging onto a rider while the chair moves past break radius, detach gracefully
    if (this.draggingChairRider) {
      const dr = this.draggingChairRider;
      const chScale = this.chairliftScale();
      const anchor = this.chairRiderWorldAnchor(dr.chair, dr.riderIdx, chScale);
      const dist = Math.hypot(dr.x - anchor.x, dr.y - 6 * chScale - anchor.y);
      if (dr.moved > 12 * d && dist > 120 * chScale) {
        this.releaseChairRiderToParachute(dr);
      }
    }

    // Update falling snow clumps shaken loose from tapped chairs
    for (let i = this.chairSnowDrops.length - 1; i >= 0; i--) {
      const sd = this.chairSnowDrops[i];
      sd.life += dt;
      sd.vy += 260 * d * dt;
      sd.vx += Math.sin(this.t * 4 + i) * 14 * d * dt;
      sd.x += sd.vx * dt;
      sd.y += sd.vy * dt;
      const gy = this.h - 4 * d - this.pileAt(sd.x);
      if (sd.y >= gy || sd.life >= sd.maxLife) {
        if (sd.y >= gy) this.emitSnowBurstAt(sd.x, gy - 2 * d, 5, 42 * d);
        this.chairSnowDrops.splice(i, 1);
      }
    }

    // Update elves parachuting down under their festive red Christmas umbrella!
    const starColors = SnowEngine.PARACHUTE_STAR_COLORS;
    for (let i = this.parachuteElves.length - 1; i >= 0; i--) {
      const pe = this.parachuteElves[i];
      pe.stateTimer += dt;
      pe.rider.breathTimer = (pe.rider.breathTimer + dt) % 3.4;
      pe.rider.blinkTimer = (pe.rider.blinkTimer + dt) % 3.7;
      const gy = this.h - 4 * d - this.pileAt(pe.x) - 6 * pe.scale;

      if (pe.state === 'fall') {
        pe.vy += 320 * d * dt;
        pe.vx *= Math.max(0, 1 - 1.5 * dt);
        pe.x += pe.vx * dt;
        pe.y += pe.vy * dt;
        pe.swayAng = Math.sin(this.t * 10 + pe.rider.phase) * 0.25;
        if ((pe.stateTimer >= 0.42 && pe.vy >= -25 * d) || (pe.vy > 0 && gy - pe.y < 118 * d)) {
          pe.state = 'parachute';
          pe.stateTimer = 0;
          // Crisp deployment shock: canopy begins pinched and snaps outward
          pe.chuteOpen = 0.08;
          pe.chuteVel = 4.6;
          pe.chuteDeflate = 0;
          pe.deflateSide = pe.vx >= 0 ? 1 : -1;
          pe.vy = Math.min(pe.vy, 38 * d);
          // Subtle star burst as the festive canopy deploys!
          for (let k = 0; k < 10 && this.parachuteStars.length < 90; k++) {
            const ang = (k / 10) * Math.PI * 2 + Math.random() * 0.4;
            const spd = (24 + Math.random() * 44) * d;
            this.parachuteStars.push({
              x: pe.x,
              y: pe.y - 48 * pe.scale,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 14 * d,
              size: (2.6 + Math.random() * 2.0) * d,
              color: starColors[k % starColors.length],
              life: 0,
              maxLife: 0.85 + Math.random() * 0.45,
              rot: Math.random() * Math.PI * 2,
            });
          }
          this.audio.playElfGiggle();
        }
      } else if (pe.state === 'parachute') {
        // Underdamped spring-damper inflation with realistic billowing overshoot
        pe.chuteVel += ((1 - pe.chuteOpen) * 52 - pe.chuteVel * 7.4) * dt;
        pe.chuteOpen = Math.max(0.04, Math.min(1.22, pe.chuteOpen + pe.chuteVel * dt));
        pe.chuteDeflate = Math.max(0, pe.chuteDeflate - dt * 4);
        const wind = this.snowGust * 0.38 + Math.sin(this.t * 1.35 + pe.rider.phase) * 16 * d;
        pe.vx += (wind - pe.vx) * Math.min(1, dt * 1.9);
        const openFactor = Math.min(1, pe.chuteOpen);
        const targetVy = (48 + (1 - openFactor) * 95 + Math.sin(this.t * 2.4 + pe.rider.phase) * 6.5) * d;
        pe.vy += (targetVy - pe.vy) * Math.min(1, dt * (3.6 + openFactor * 1.4));
        pe.x = Math.max(28 * d, Math.min(this.w - 28 * d, pe.x + pe.vx * dt));
        pe.y += pe.vy * dt;

        // Damped pendulum swing driven by horizontal airflow & wind gusts
        pe.swayVel += (-10.2 * pe.swayAng - 2.15 * pe.swayVel + (pe.vx / (40 * d)) * 0.5 + Math.sin(this.t * 2.0 + pe.rider.phase) * 0.24) * dt;
        pe.swayAng = Math.max(-0.44, Math.min(0.44, pe.swayAng + pe.swayVel * dt));

        // Delicate sparkle trail drifting off the canopy rim
        pe.starTimer -= dt;
        if (pe.starTimer <= 0 && this.parachuteStars.length < 90) {
          pe.starTimer = 0.09 + Math.random() * 0.06;
          this.parachuteStars.push({
            x: pe.x + (Math.random() - 0.5) * 44 * pe.scale,
            y: pe.y - (52 + Math.random() * 14) * pe.scale,
            vx: -pe.vx * 0.22 + (Math.random() - 0.5) * 16 * d,
            vy: (-14 - Math.random() * 18) * d,
            size: (2.0 + Math.random() * 2.0) * d,
            color: starColors[Math.floor(Math.random() * starColors.length)],
            life: 0,
            maxLife: 0.9 + Math.random() * 0.5,
            rot: Math.random() * Math.PI * 2,
          });
        }
      } else if (pe.state === 'punctured') {
        // Realistic damaged canopy: gradual rip, controlled "falling-leaf" S-curve pendulum glide
        pe.tearProgress = Math.min(1, pe.tearProgress + dt * 0.95);
        pe.chuteOpen = Math.max(0.62, pe.chuteOpen - dt * 0.12);
        pe.chuteDeflate = Math.min(0.48, pe.chuteDeflate + dt * 0.16);

        const swingFreq = 2.75 + pe.tearProgress * 0.85;
        const swingWave = Math.sin(pe.stateTimer * swingFreq + pe.rider.phase);
        const swingSlope = Math.cos(pe.stateTimer * swingFreq + pe.rider.phase);

        // Steady, realistic sink rate that softens slightly at the apex of each side-slip
        const airCatch = Math.abs(swingSlope);
        const targetVy = (86 + pe.tearProgress * 44 - airCatch * 28) * d;
        pe.vy += (targetVy - pe.vy) * Math.min(1, dt * 3.8);

        // Graceful zig-zag S-gliding with a subtle net drift toward the torn side
        const glideAmp = (74 + pe.tearProgress * 22) * d;
        const drift = pe.tearSide * (22 + pe.tearProgress * 14) * d + this.snowGust * 0.28;
        const targetVx = drift + swingWave * glideAmp;
        pe.vx += (targetVx - pe.vx) * Math.min(1, dt * 3.0);
        pe.x = Math.max(28 * d, Math.min(this.w - 28 * d, pe.x + pe.vx * dt));
        pe.y += pe.vy * dt;

        // Elf stays upright with realistic damped pendulum banking (±33° max, never flips upside down)
        const targetAng = Math.max(-0.58, Math.min(0.58, -(pe.vx / (92 * d)) * 0.42 + pe.tearSide * 0.12));
        pe.swayVel += ((targetAng - pe.swayAng) * 16 - pe.swayVel * 4.4) * dt;
        pe.swayAng = Math.max(-0.62, Math.min(0.62, pe.swayAng + pe.swayVel * dt));

        // Subtle mist of escaping air drifting upward from the tear hole
        pe.airJetTimer -= dt;
        if (pe.airJetTimer <= 0 && this.puffs.length < 340) {
          pe.airJetTimer = 0.055;
          const localHoleX = pe.tearU * (30.5 * (1 - pe.tearProgress * 0.45)) * pe.scale;
          const localHoleY = (-58 + pe.tearProgress * 6) * pe.scale;
          const cosA = Math.cos(pe.swayAng);
          const sinA = Math.sin(pe.swayAng);
          const holeX = pe.x + cosA * localHoleX - sinA * localHoleY;
          const holeY = pe.y + sinA * localHoleX + cosA * localHoleY;
          this.puffs.push({
            x: holeX,
            y: holeY,
            vx: -pe.vx * 0.28 + pe.tearSide * (14 + Math.random() * 14) * d,
            vy: (-32 - Math.random() * 20) * d,
            r: (1.7 + Math.random() * 1.9) * d,
            big: false,
            life: 0,
            maxLife: 0.46 + Math.random() * 0.24,
          });
        }
      } else if (pe.state === 'crashed') {
        // Realistic off-balance landing: short forward snow skid decelerating with powder spray
        pe.vx *= Math.max(0, 1 - dt * 4.2);
        pe.x = Math.max(24 * d, Math.min(this.w - 24 * d, pe.x + pe.vx * dt));
        pe.y = gy;
        const tNorm = Math.min(1, pe.stateTimer / 1.05);
        const targetDeflate = tNorm * tNorm * (3 - 2 * tNorm);
        // Never snap-reinflate when transitioning from punctured descent!
        pe.chuteDeflate = Math.max(pe.chuteDeflate, targetDeflate);
        pe.chuteVel = 0;

        if (pe.stateTimer < 0.55 && Math.abs(pe.vx) > 12 * d && Math.random() < dt * 24) {
          this.emitSnowBurstAt(pe.x - Math.sign(pe.vx || 1) * 5 * pe.scale, gy + 3 * d, 2, 54 * d);
        }
        if (pe.stateTimer > 0.88) {
          pe.chuteOpen = Math.max(0, pe.chuteOpen - dt * 1.85);
          pe.swayAng *= Math.max(0, 1 - dt * 7.5);
        }
        if (pe.stateTimer >= 1.55) {
          pe.state = 'walk';
          pe.stateTimer = 0;
          pe.dir = pe.walkDir;
          pe.swayAng = 0;
        }
      } else if (pe.state === 'landed') {
        pe.y = gy;
        // Slow, gentle air-drain settling onto the snow (smoothstep eases down softly at the end)
        const tNorm = Math.min(1, pe.stateTimer / 1.15);
        const targetDeflate = tNorm * tNorm * (3 - 2 * tNorm);
        pe.chuteDeflate = Math.max(pe.chuteDeflate, targetDeflate);
        pe.chuteVel = 0;
        if (pe.stateTimer > 0.92) {
          pe.chuteOpen = Math.max(0, pe.chuteOpen - dt * 1.8);
        }
        pe.swayAng *= Math.max(0, 1 - dt * 8.5);
        if (pe.stateTimer >= 1.28) {
          pe.state = 'walk';
          pe.stateTimer = 0;
          pe.dir = pe.walkDir;
        }
      } else {
        // Realistically glide off-screen: skiers push with poles in rhythmic surges, snowboarders carve smoothly!
        pe.chuteOpen = Math.max(0, pe.chuteOpen - dt * 2.6);
        pe.chuteDeflate = Math.min(1, pe.chuteDeflate + dt * 1.4);
        const isBoard = pe.rider.gear === 'snowboard';
        pe.glidePhase += dt * (isBoard ? 4.4 : 4.6);
        const pushPulse = Math.max(0, Math.sin(pe.glidePhase));
        const speedPx = isBoard
          ? (68 + Math.sin(pe.glidePhase * 0.85) * 14) * d
          : (46 + pushPulse * 44) * d;
        pe.x += pe.walkDir * speedPx * dt;
        pe.y = this.h - 4 * d - this.pileAt(pe.x) - 6 * pe.scale;

        // Crisp white snow spray behind snowboard edge / ski tails & pole plant puffs!
        pe.sprayTimer -= dt;
        if (pe.sprayTimer <= 0 && this.chairSnowDrops.length < 56) {
          pe.sprayTimer = isBoard ? 0.055 : 0.09;
          const tailX = pe.x - pe.walkDir * (isBoard ? 11.5 : 9) * pe.scale;
          const snowY = pe.y + 4.8 * pe.scale;
          this.chairSnowDrops.push({
            x: tailX,
            y: snowY,
            vx: -pe.walkDir * (isBoard ? 30 + Math.random() * 28 : 16 + Math.random() * 18) * d,
            vy: (-34 - Math.random() * (isBoard ? 38 : 22)) * d,
            r: (isBoard ? 1.7 + Math.random() * 1.4 : 1.3 + Math.random() * 1.0) * d,
            life: 0,
            maxLife: isBoard ? 0.55 : 0.42,
          });
          // Small snow puff right where ski poles plant into the snow!
          if (!isBoard && pushPulse > 0.72 && this.chairSnowDrops.length < 58) {
            const poleX = pe.x + pe.walkDir * 7 * pe.scale;
            this.chairSnowDrops.push({
              x: poleX,
              y: snowY,
              vx: -pe.walkDir * (12 + Math.random() * 14) * d,
              vy: (-26 - Math.random() * 22) * d,
              r: (1.3 + Math.random() * 0.9) * d,
              life: 0,
              maxLife: 0.36,
            });
          }
        }

        if (pe.x < -58 * d || pe.x > this.w + 58 * d) {
          this.parachuteElves.splice(i, 1);
        }
        continue;
      }

      if ((pe.state === 'fall' || pe.state === 'parachute' || pe.state === 'punctured') && pe.y >= gy) {
        const wasPunctured = pe.state === 'punctured' || pe.punctured;
        pe.y = gy;
        pe.vy = 0;
        pe.stateTimer = 0;
        pe.deflateSide = pe.punctured
          ? pe.tearSide
          : this.snowGust > 6 * d ? 1 : this.snowGust < -6 * d ? -1 : pe.vx >= 0 ? 1 : -1;
        if (wasPunctured) {
          pe.state = 'crashed';
          // Keep glide momentum for a natural forward snow skid & tip-over onto the side
          const skidDir = Math.abs(pe.vx) > 8 * d ? Math.sign(pe.vx) : pe.tearSide;
          pe.vx = skidDir * Math.max(58 * d, Math.abs(pe.vx) * 0.95);
          pe.swayAng = skidDir * 0.85;
          pe.swayVel = 0;
          this.emitSnowBurstAt(pe.x, gy + 2 * d, 18, 92 * d);
          this.audio.playSnowThump(false);
          this.vibratePattern([22, 18]);
        } else {
          pe.state = 'landed';
          this.emitSnowBurstAt(pe.x, gy + 2 * d, 12, 62 * d);
          this.emitFunPopups(pe.x, gy - 26 * pe.scale, 4, true);
          this.vibratePattern([16]);
        }
      }
    }

    // Update twinkling parachute trail stars
    for (let i = this.parachuteStars.length - 1; i >= 0; i--) {
      const st = this.parachuteStars[i];
      st.life += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.vy += 12 * d * dt;
      st.rot += 2.2 * dt;
      if (st.life >= st.maxLife) {
        this.parachuteStars.splice(i, 1);
      }
    }
  }

  private drawChairlift(c: CanvasRenderingContext2D) {
    if (!this.chairliftOn || this.w === 0) return;
    const d = this.d;
    const anchorY = this.chairliftAnchorY();
    const chScale = this.chairliftScale();
    const nightF = this.nightF;
    this.ensurePerfSprites();

    // 1. Curved steel haul cable crossing the upper sky (exact quadratic fast path at rest)
    const sag = Math.min(26 * d, this.h * 0.032);
    const leftX = 18 * d;
    const rightX = Math.max(leftX + 10, this.w - 18 * d);
    c.save();
    c.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      const yOff = pass === 0 ? 0 : -0.7 * d;
      if (pass === 0) {
        const slingHot = this.chairCableDragging && this.chairCableDragPull >= 46 * d;
        c.strokeStyle = slingHot
          ? 'rgba(251, 191, 36, 0.92)'
          : nightF > 0.45 ? 'rgba(51, 65, 85, 0.88)' : 'rgba(30, 41, 59, 0.72)';
        c.lineWidth = Math.max(1.3, (slingHot ? 2.15 : 1.85) * d);
      } else {
        c.strokeStyle = nightF > 0.45 ? 'rgba(186, 214, 245, 0.34)' : 'rgba(255, 255, 255, 0.45)';
        c.lineWidth = Math.max(0.6, 0.8 * d);
      }
      c.beginPath();
      if (!this.chairCableDragging && !this.chairCableWaveActive && this.chairliftCableBounce < 0.008) {
        c.moveTo(0, anchorY + yOff);
        c.lineTo(leftX, anchorY + yOff);
        c.quadraticCurveTo((leftX + rightX) * 0.5, anchorY + sag * 2 + yOff, rightX, anchorY + yOff);
        c.lineTo(this.w, anchorY + yOff);
      } else {
        const steps = this.chairCableDragging || this.chairCableWaveActive ? 28 : 18;
        c.moveTo(0, anchorY + yOff);
        for (let s = 0; s <= steps; s++) {
          const px = leftX + (s / steps) * (rightX - leftX);
          c.lineTo(px, this.chairliftCableY(px) + yOff);
        }
        c.lineTo(this.w, anchorY + yOff);
      }
      c.stroke();
    }

    // 2. Discreet side alpine steel mounting brackets + spinning pulley wheels + night lamps
    for (const side of [-1, 1]) {
      const isLeft = side < 0;
      const edgeX = isLeft ? 0 : this.w;
      const wheelX = isLeft ? 22 * d : this.w - 22 * d;
      const braceY = anchorY + 18 * d;
      c.strokeStyle = nightF > 0.45 ? '#334155' : '#475569';
      c.lineWidth = Math.max(2.2, 3.0 * d);
      c.beginPath();
      c.moveTo(edgeX, anchorY - 5 * d);
      c.lineTo(wheelX + side * 6 * d, anchorY - 5 * d);
      c.moveTo(edgeX, braceY);
      c.lineTo(wheelX - side * 2 * d, anchorY - 4 * d);
      c.stroke();

      // Sheave housing bar & 3 spinning pulley wheels
      c.strokeStyle = '#64748B';
      c.lineWidth = Math.max(1.2, 1.6 * d);
      c.beginPath();
      c.moveTo(wheelX - 9 * d, anchorY - 2.5 * d);
      c.lineTo(wheelX + 9 * d, anchorY - 2.5 * d);
      c.stroke();
      for (const ox of [-7 * d, 0, 7 * d]) {
        const wx = wheelX + ox;
        const wy = this.chairliftCableY(wx) - 2.6 * d;
        c.fillStyle = '#1E293B';
        c.beginPath();
        c.arc(wx, wy, 2.8 * d, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#94A3B8';
        c.lineWidth = 0.8 * d;
        c.stroke();
        const spokeA = this.chairliftWheelPhase;
        c.beginPath();
        c.moveTo(wx + Math.cos(spokeA) * 2.1 * d, wy + Math.sin(spokeA) * 2.1 * d);
        c.lineTo(wx - Math.cos(spokeA) * 2.1 * d, wy - Math.sin(spokeA) * 2.1 * d);
        c.stroke();
      }

      // Warm amber night lamp atop each alpine pylon bracket
      const lampX = wheelX + side * 4 * d;
      const lampY = anchorY - 8.5 * d;
      if (nightF > 0.35 && this.softGoldGlow) {
        const gr = 18 * d;
        c.globalAlpha = Math.min(0.85, nightF * 0.72 * (0.9 + 0.1 * Math.sin(this.t * 4.2 + side)));
        c.drawImage(this.softGoldGlow, lampX - gr, lampY - gr, gr * 2, gr * 2);
        c.globalAlpha = 1;
      }
      c.fillStyle = nightF > 0.35 ? '#FFE590' : '#94A3B8';
      c.beginPath();
      c.arc(lampX, lampY, 2.3 * d, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 3. Draw each hanging chairlift seat OR cozy alpine gondola (télécabine) with riders!
    for (const ch of this.chairliftChairs) {
      const cableY = this.chairliftCableY(ch.x) + (ch.hopY ?? 0);
      const dir = ch.dir;
      const swing = ch.swingAng;

      if (ch.kind === 'gondola') {
        const cabW = ch.riders.length >= 3 ? 52 : 44;
        const cabTop = 17.5;
        const cabBot = 50.5;
        const cabH = cabBot - cabTop;
        const winTop = 21.0;
        const winBot = 36.2;

        const isParty = Boolean(ch.partyMode);
        const discoPalette = ['#FF2E93', '#00F0FF', '#A855F7', '#FFE600', '#38BDF8', '#4ADE80'];
        const colorStep = this.t * 2.8 + ch.seed;
        const cIdxA = Math.floor(colorStep) % discoPalette.length;
        const cIdxB = (cIdxA + 2) % discoPalette.length;
        const cIdxC = (cIdxA + 4) % discoPalette.length;
        const discoColA = discoPalette[cIdxA];
        const discoColB = discoPalette[cIdxB];
        const discoColC = discoPalette[cIdxC];
        const beat = 0.5 + 0.5 * Math.sin(this.t * 10.5 + ch.seed);
        const beatBounce = isParty ? -Math.abs(Math.sin(this.t * 9.5 + ch.seed)) * 0.9 : 0;

        c.save();
        c.translate(ch.x, cableY);
        c.rotate(swing + (isParty ? Math.sin(this.t * 7.5 + ch.seed) * 0.025 : 0));
        c.scale(chScale, chScale);

        // Dual-roller heavy alpine grip clamp riding the haul cable
        c.fillStyle = '#334155';
        c.beginPath();
        c.roundRect(-6.5, -3.8, 13, 5.8, 2.0);
        c.fill();
        c.fillStyle = '#94A3B8';
        c.beginPath();
        c.arc(-3.0, -0.9, 1.4, 0, Math.PI * 2);
        c.arc(3.0, -0.9, 1.4, 0, Math.PI * 2);
        c.fill();

        // Heavy-duty gondola hanger arm descending to roof bracket
        c.strokeStyle = '#334155';
        c.lineWidth = 2.6;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(0, 1.8);
        c.lineTo(0, 9.5);
        c.quadraticCurveTo(-dir * 4.5, 13.5, 0, 17.5);
        c.stroke();
        c.strokeStyle = '#64748B';
        c.lineWidth = 1.0;
        c.beginPath();
        c.moveTo(0.8, 2.2);
        c.lineTo(0.8, 9.5);
        c.stroke();

        // Apply subtle rhythmic club bounce to the gondola cabin body
        if (isParty) c.translate(0, beatBounce);

        // Ambient glow radiating around normal cabins at night (party cabins keep disco light strictly inside the 3 windows!)
        if (!isParty && nightF > 0.35 && this.softGoldGlow) {
          c.save();
          c.globalAlpha = Math.min(0.68, nightF * 0.56);
          c.drawImage(this.softGoldGlow, -cabW * 0.85, cabTop - 6, cabW * 1.7, cabH + 14);
          c.restore();
        }

        // Roof mount plate & realistic beacon
        c.fillStyle = '#1E293B';
        c.beginPath();
        c.roundRect(-9, cabTop - 2.6, 18, 3.6, 1.4);
        c.fill();
        c.fillStyle = nightF > 0.35 ? '#FFE590' : '#FBBF24';
        c.beginPath();
        c.arc(0, cabTop - 3.6, 1.65, 0, Math.PI * 2);
        c.fill();

        // Exterior side ski & snowboard rack holding colorful gear!
        const rackX = -dir * (cabW * 0.5 + 1.8);
        c.strokeStyle = '#475569';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(rackX, 26);
        c.lineTo(rackX, 46);
        c.stroke();
        // Tiny strapped skis & snowboard on the cabin side
        c.strokeStyle = '#EF4444';
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(rackX - dir * 1.3, 22);
        c.lineTo(rackX - dir * 1.3, 45);
        c.stroke();
        c.strokeStyle = '#38BDF8';
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(rackX - dir * 3.1, 25);
        c.lineTo(rackX - dir * 3.1, 44);
        c.stroke();

        // Cabin outer silhouette (always realistic painted alpine capsule)
        c.fillStyle = ch.cabinColor;
        c.beginPath();
        c.roundRect(-cabW * 0.5, cabTop, cabW, cabH, [10, 10, 8, 8]);
        c.fill();

        // Interior window cavity (nightclub neon backdrop OR cozy warm golden interior)
        const interiorGrad = c.createLinearGradient(0, winTop, 0, winBot);
        if (isParty) {
          interiorGrad.addColorStop(0, '#120526');
          interiorGrad.addColorStop(0.55, discoColB);
          interiorGrad.addColorStop(1, discoColA);
        } else if (nightF > 0.35) {
          interiorGrad.addColorStop(0, '#FFF3C4');
          interiorGrad.addColorStop(1, '#F59E0B');
        } else {
          interiorGrad.addColorStop(0, '#E0F2FE');
          interiorGrad.addColorStop(1, '#FEF3C7');
        }
        c.fillStyle = interiorGrad;
        c.beginPath();
        c.roundRect(-cabW * 0.44, winTop, cabW * 0.88, winBot - winTop, [6.5, 6.5, 2.5, 2.5]);
        c.fill();

        // Clip interior effects & elves inside the panoramic cabin glass
        c.save();
        c.beginPath();
        c.roundRect(-cabW * 0.44, winTop, cabW * 0.88, winBot - winTop, [6.5, 6.5, 2.5, 2.5]);
        c.clip();

        // Nightclub dark backdrop wash, 3 flashing multicolor window panes, sweeping spotlight beams & bokeh dots strictly inside glass
        if (isParty) {
          c.save();
          const glassX0 = -cabW * 0.44;
          const glassW = cabW * 0.88;
          const paneW = glassW / 3;
          const paneColors = [discoColA, discoColB, discoColC];
          for (let pi = 0; pi < 3; pi++) {
            const flash = 0.5 + 0.5 * Math.sin(this.t * (8.5 + pi * 1.9) + pi * 2.0 + ch.seed);
            c.globalAlpha = 0.52 + flash * 0.4;
            c.fillStyle = paneColors[pi];
            c.fillRect(glassX0 + pi * paneW, winTop, paneW + 0.4, winBot - winTop);
          }
          c.globalAlpha = 0.42;
          c.fillStyle = '#0B0318';
          c.fillRect(-cabW * 0.46, winTop, cabW * 0.92, winBot - winTop);
          c.restore();

          const dbY = winTop + 3.8;
          // 3 sweeping diagonal disco laser cones fanning out from the mirror ball
          for (let bi = 0; bi < 3; bi++) {
            const sweep = Math.sin(this.t * (3.4 + bi * 0.9) + bi * 2.1 + ch.seed) * (cabW * 0.46);
            const beamCol = bi === 0 ? discoColA : bi === 1 ? discoColB : discoColC;
            c.save();
            c.globalAlpha = 0.38 + beat * 0.22;
            c.fillStyle = beamCol;
            c.beginPath();
            c.moveTo(0, dbY);
            c.lineTo(sweep - 5.5, winBot + 1);
            c.lineTo(sweep + 5.5, winBot + 1);
            c.closePath();
            c.fill();
            c.restore();
          }
          // Shimmering floating disco bokeh dots across the club wall
          for (let di = 0; di < 6; di++) {
            const bx = Math.sin(this.t * (2.1 + di * 0.45) + di * 1.7 + ch.seed) * (cabW * 0.36);
            const by = winTop + 2.8 + ((di * 3.1 + this.t * 4.2) % (winBot - winTop - 3.5));
            c.save();
            c.globalAlpha = 0.5 + 0.4 * Math.sin(this.t * 9 + di * 2.3);
            c.fillStyle = discoPalette[(cIdxA + di) % discoPalette.length];
            c.beginPath();
            c.arc(bx, by, 1.05, 0, Math.PI * 2);
            c.fill();
            c.restore();
          }
        }

        ch.riders.forEach((rider, idx) => {
          if (this.draggingChairRider && this.draggingChairRider.rider === rider) return;
          const spec = ELF_SPECS[rider.style % ELF_SPECS.length];
          const rx = this.chairRiderSlotX(ch, idx);
          const laughing = isParty || ch.laughTimer > 0 || rider.attitude === 'laugh' || (rider.reliefTimer ?? 0) > 0;
          const danceSway = isParty ? Math.sin(this.t * 6.8 + rider.phase + idx * 1.7) * 0.22 : 0;
          const bob = isParty
            ? Math.abs(Math.sin(this.t * 10.2 + rider.phase + idx * 1.25)) * 2.8
            : Math.abs(Math.sin(this.t * (laughing ? 12 : 3.2) + rider.phase + idx) * (laughing ? 1.1 : 0.45));
          const danceShiftX = isParty ? Math.sin(this.t * 6.8 + rider.phase + idx * 1.7) * 1.35 : 0;

          c.save();
          c.translate(rx + danceShiftX, winBot + 5.8 - bob);
          if (isParty) c.rotate(danceSway);
          c.scale(0.76, 0.76);

          // Tiny cozy shoulders visible above the cabin sill
          c.fillStyle = spec.tunic;
          c.beginPath();
          c.roundRect(-5.8, -10.5, 11.6, 10.5, 3.4);
          c.fill();
          c.fillStyle = spec.scarf;
          c.beginPath();
          c.roundRect(-5.0, -11.4, 10.0, 2.8, 1.3);
          c.fill();

          // Dancing raised arms in party mode, OR cute wave/cocoa normally
          if (isParty) {
            for (const armSide of [-1, 1]) {
              const pump = Math.sin(this.t * 10.8 + rider.phase + idx * 1.4 + (armSide < 0 ? 0 : Math.PI)) * 0.55;
              c.save();
              c.translate(armSide * 4.8, -9.2);
              c.rotate(armSide * (2.25 + pump));
              c.strokeStyle = spec.tunic;
              c.lineWidth = 2.6;
              c.lineCap = 'round';
              c.beginPath();
              c.moveTo(0, 0);
              c.lineTo(0, 6.4);
              c.stroke();
              c.fillStyle = discoPalette[(cIdxA + idx + (armSide > 0 ? 1 : 0)) % discoPalette.length];
              c.beginPath();
              c.arc(0, 6.8, 1.75, 0, Math.PI * 2);
              c.fill();
              c.restore();
            }
          } else if (rider.attitude === 'wave' || ch.laughTimer > 0) {
            const wAng = Math.sin(this.t * 14 + idx) * 0.45;
            c.save();
            c.translate(dir * 4.8, -9.2);
            c.rotate(-dir * 2.2 + wAng);
            c.strokeStyle = spec.tunic;
            c.lineWidth = 2.6;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(0, 6.2);
            c.stroke();
            c.fillStyle = spec.belt;
            c.beginPath();
            c.arc(0, 6.6, 1.7, 0, Math.PI * 2);
            c.fill();
            c.restore();
          } else if (rider.attitude === 'cocoa') {
            c.fillStyle = '#DC2626';
            c.beginPath();
            c.roundRect(dir * 2.2 - 2.0, -9.5, 4.0, 4.2, 0.8);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.ellipse(dir * 2.2, -9.5, 1.8, 0.65, 0, 0, Math.PI * 2);
            c.fill();
          }

          // Elf head & rosy cheeks
          c.fillStyle = spec.skin;
          c.beginPath();
          c.arc(0, -15.4, 5.2, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = 'rgba(244, 114, 134, 0.5)';
          c.beginPath();
          c.arc(-2.5, -14.2, 1.05, 0, Math.PI * 2);
          c.arc(2.5, -14.2, 1.05, 0, Math.PI * 2);
          c.fill();

          // Happy eyes & smile
          const happyEyes = laughing || rider.blinkTimer < 0.14;
          if (rider.gogglesUp) {
            for (const ex of [-1.7, 1.7]) {
              if (happyEyes) {
                c.strokeStyle = '#1E293B';
                c.lineWidth = 0.9;
                c.beginPath();
                c.arc(ex, -15.8, 0.95, Math.PI, Math.PI * 2);
                c.stroke();
              } else {
                c.fillStyle = '#1E293B';
                c.beginPath();
                c.arc(ex, -15.9, 0.9, 0, Math.PI * 2);
                c.fill();
              }
            }
          }
          c.strokeStyle = '#7C2D12';
          c.lineWidth = 0.85;
          c.beginPath();
          c.arc(0, -13.8, laughing ? 1.7 : 1.25, 0.12 * Math.PI, 0.88 * Math.PI);
          c.stroke();

          // Pointed winter hat + fluffy fur brim + pom-pom
          const pomSw = Math.sin(this.t * (isParty ? 12.0 : 6.0) + rider.phase) * (isParty ? 2.1 : 1.1);
          c.fillStyle = spec.hat;
          c.beginPath();
          c.moveTo(-5.5, -18.3);
          c.lineTo(5.5, -18.3);
          c.quadraticCurveTo(1.8, -23.8, -dir * (2.6 + pomSw), -26.0);
          c.quadraticCurveTo(-3.2, -23.6, -5.5, -18.3);
          c.closePath();
          c.fill();
          c.fillStyle = spec.trim;
          c.beginPath();
          c.roundRect(-5.9, -19.6, 11.8, 2.2, 1.1);
          c.fill();
          c.beginPath();
          c.arc(-dir * (2.6 + pomSw), -26.2, 1.6, 0, Math.PI * 2);
          c.fill();

          // Colorful alpine goggles
          const gY = rider.gogglesUp ? -20.0 : -15.7;
          c.strokeStyle = '#0F172A';
          c.lineWidth = 1.05;
          c.fillStyle = isParty ? discoColC : rider.goggleColor;
          c.beginPath();
          c.roundRect(-4.4, gY - 1.9, 8.8, 3.6, 1.5);
          c.fill();
          c.stroke();
          c.restore();
        });

        // Spinning Mirror Disco Ball hanging from the ceiling inside the nightclub gondola!
        if (isParty) {
          const dbY = winTop + 3.9;
          const dbR = 2.95;
          c.strokeStyle = '#CBD5E1';
          c.lineWidth = 0.7;
          c.beginPath();
          c.moveTo(0, winTop - 0.5);
          c.lineTo(0, dbY - dbR + 0.2);
          c.stroke();

          // Faceted rotating sphere clipped to circle
          c.save();
          c.beginPath();
          c.arc(0, dbY, dbR, 0, Math.PI * 2);
          c.clip();
          c.fillStyle = '#475569';
          c.fillRect(-dbR, dbY - dbR, dbR * 2, dbR * 2);
          const spinShift = (this.t * 3.8 + ch.seed) % 1.4;
          const tileW = 1.4;
          const tileH = 1.3;
          for (let row = -2; row <= 2; row++) {
            for (let col = -3; col <= 3; col++) {
              const tx = col * tileW + spinShift - 0.7;
              const ty = dbY + row * tileH - 0.65;
              const hash = Math.abs(Math.sin(row * 12.7 + col * 5.3 + Math.floor(this.t * 5.5)));
              if (hash > 0.72) {
                c.fillStyle = '#FFFFFF';
              } else if (hash > 0.42) {
                c.fillStyle = discoPalette[(cIdxA + row + col + 12) % discoPalette.length];
              } else {
                c.fillStyle = '#94A3B8';
              }
              c.fillRect(tx, ty, tileW - 0.2, tileH - 0.2);
            }
          }
          c.restore();

          // Crisp rim + twinkling star glints on the mirror ball
          c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
          c.lineWidth = 0.45;
          c.beginPath();
          c.arc(0, dbY, dbR, 0, Math.PI * 2);
          c.stroke();
          if (beat > 0.45) {
            const gx = Math.cos(this.t * 8 + ch.seed) * 1.4;
            const gy = dbY - 1.1;
            const sr = 1.6 + beat * 1.1;
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 0.65;
            c.beginPath();
            c.moveTo(gx - sr, gy);
            c.lineTo(gx + sr, gy);
            c.moveTo(gx, gy - sr);
            c.lineTo(gx, gy + sr);
            c.stroke();
          }

          // Pulsing neon mini-equalizer bar strip along the bottom edge of the cabin window
          const eqCount = 9;
          const eqW = (cabW * 0.76) / eqCount;
          for (let ei = 0; ei < eqCount; ei++) {
            const eh = 0.9 + Math.abs(Math.sin(this.t * 11 + ei * 1.1 + ch.seed)) * 2.2;
            c.fillStyle = discoPalette[(cIdxA + ei) % discoPalette.length];
            c.globalAlpha = 0.75;
            c.fillRect(-cabW * 0.38 + ei * eqW + 0.3, winBot - eh, eqW - 0.6, eh);
          }
          c.globalAlpha = 1;
        }
        c.restore();

        // Diagonal glossy reflection sheen across panoramic window glass
        c.fillStyle = 'rgba(255, 255, 255, 0.22)';
        c.beginPath();
        c.moveTo(-cabW * 0.36, winTop + 0.5);
        c.lineTo(-cabW * 0.20, winTop + 0.5);
        c.lineTo(-cabW * 0.33, winBot - 0.5);
        c.lineTo(-cabW * 0.42, winBot - 0.5);
        c.closePath();
        c.fill();

        // Realistic dark metallic window frame & mullions (3 clean windows on party gondolas!)
        c.strokeStyle = 'rgba(30, 41, 59, 0.78)';
        c.lineWidth = 1.25;
        c.beginPath();
        c.roundRect(-cabW * 0.44, winTop, cabW * 0.88, winBot - winTop, [6.5, 6.5, 2.5, 2.5]);
        c.stroke();
        c.strokeStyle = 'rgba(15, 23, 42, 0.72)';
        c.lineWidth = 1.1;
        c.beginPath();
        if (isParty) {
          const mulOffset = (cabW * 0.88) / 6;
          c.moveTo(-mulOffset, winTop);
          c.lineTo(-mulOffset, winBot);
          c.moveTo(mulOffset, winTop);
          c.lineTo(mulOffset, winBot);
        } else {
          c.moveTo(0, winTop);
          c.lineTo(0, cabBot - 1);
          if (ch.riders.length >= 3) {
            c.moveTo(-cabW * 0.16, winTop);
            c.lineTo(-cabW * 0.16, winBot);
            c.moveTo(cabW * 0.16, winTop);
            c.lineTo(cabW * 0.16, winBot);
          }
        }
        c.stroke();

        // Realistic waist stripe & glossy upper highlight
        c.fillStyle = ch.cabinStripe;
        c.fillRect(-cabW * 0.5 + 0.5, winBot + 2.2, cabW - 1, 2.6);
        c.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(-cabW * 0.42, cabTop + 1.4);
        c.lineTo(cabW * 0.42, cabTop + 1.4);
        c.stroke();

        // Bottom rubber bumper guard rail
        c.fillStyle = '#1E293B';
        c.beginPath();
        c.roundRect(-cabW * 0.46, cabBot - 2.6, cabW * 0.92, 3.2, 1.4);
        c.fill();

        // Cozy snow dusting piled across the rounded gondola roof
        if (ch.snowCap > 0.08) {
          c.fillStyle = `rgba(244, 249, 255, ${(0.92 * Math.min(1, ch.snowCap)).toFixed(2)})`;
          c.beginPath();
          c.roundRect(-cabW * 0.42, cabTop - 1.6, cabW * 0.84, 3.6, 1.8);
          c.fill();
        }

        c.restore();
        continue;
      }

      const isDuo = ch.riders.length === 2;
      const benchW = isDuo ? 44 : 28;

      c.save();
      c.translate(ch.x, cableY);
      c.rotate(swing);
      c.scale(chScale, chScale);

      // Steel grip clamp riding the haul cable
      c.fillStyle = '#334155';
      c.beginPath();
      c.roundRect(-4.5, -3.2, 9, 5.2, 1.8);
      c.fill();
      c.fillStyle = '#94A3B8';
      c.beginPath();
      c.arc(0, -0.8, 1.4, 0, Math.PI * 2);
      c.fill();

      // Tiny warm night LED accent on hanger clamp
      if (nightF > 0.4) {
        if (this.softGoldGlow) {
          c.save();
          c.globalAlpha = nightF * 0.52;
          c.drawImage(this.softGoldGlow, -10, -2, 20, 20);
          c.restore();
        }
        c.fillStyle = '#FFE590';
        c.beginPath();
        c.arc(0, 7.5, 1.5, 0, Math.PI * 2);
        c.fill();
      }

      // Curved J-bar suspension hanger arm down to bench
      c.strokeStyle = '#334155';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(0, 1.5);
      c.lineTo(0, 14);
      c.quadraticCurveTo(-dir * 11, 18, -dir * 8, 30);
      c.lineTo(0, 32);
      c.stroke();

      // Slatted wooden chair backrest
      c.fillStyle = '#1E293B';
      c.fillRect(-benchW * 0.5, 17, benchW, 13);
      c.fillStyle = '#B45309';
      c.beginPath();
      c.roundRect(-benchW * 0.48, 17.8, benchW * 0.96, 4.2, 1.2);
      c.roundRect(-benchW * 0.48, 23.2, benchW * 0.96, 4.2, 1.2);
      c.fill();
      c.strokeStyle = '#FDE68A';
      c.lineWidth = 0.55;
      c.beginPath();
      c.moveTo(-benchW * 0.46, 18.2);
      c.lineTo(benchW * 0.46, 18.2);
      c.stroke();

      // Subtle snow dusting along top of backrest
      if (ch.snowCap > 0.08) {
        c.fillStyle = `rgba(244, 249, 255, ${(0.88 * Math.min(1, ch.snowCap)).toFixed(2)})`;
        c.beginPath();
        c.roundRect(-benchW * 0.48, 15.6, benchW * 0.96, ch.frosted ? 3.8 : 2.3, 1.6);
        c.fill();
      }

      // Draw dangling skis OR snowboard behind bench edge FIRST so seat & boots sit naturally in front
      const drawRiderGear = (rx: number, rider: ChairRider, idx: number) => {
        const kickOff =
          rider.attitude === 'kick' || ch.laughTimer > 0
            ? Math.sin(this.t * (ch.laughTimer > 0 ? 11 : 4.2) + rider.phase + idx * 1.4) * 0.24
            : 0;
        const skiAng = ch.skiSwing - swing * 0.5 + kickOff;
        c.save();
        c.translate(rx, 35.5);
        c.rotate(skiAng);
        if (rider.gear === 'snowboard') {
          // Strapped twin-tip snowboard held horizontally flat beneath the dangling boots
          c.save();
          c.translate(0, 2.2);
          c.rotate(dir * 0.04);
          c.fillStyle = rider.skiColor;
          c.beginPath();
          c.roundRect(-12.2, -2.4, 24.4, 4.8, 2.4);
          c.fill();
          // Crisp white center racing stripe
          c.strokeStyle = 'rgba(255,255,255,0.82)';
          c.lineWidth = 1.0;
          c.beginPath();
          c.moveTo(-8.4, 0);
          c.lineTo(8.4, 0);
          c.stroke();
          // Side-by-side bindings where boots rest flat
          c.fillStyle = '#0F172A';
          c.fillRect(-5.6, -2.6, 2.8, 5.2);
          c.fillRect(2.8, -2.6, 2.8, 5.2);
          // Dark board edge outline
          c.strokeStyle = '#0F172A';
          c.lineWidth = 0.9;
          c.beginPath();
          c.roundRect(-12.2, -2.4, 24.4, 4.8, 2.4);
          c.stroke();
          c.restore();
        } else {
          for (const ox of [-2.4, 2.4]) {
            c.save();
            c.translate(ox, 0);
            c.rotate(dir * 0.08);
            c.strokeStyle = rider.skiColor;
            c.lineWidth = 2.0;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-1, -1);
            c.lineTo(dir * 8, 13);
            c.quadraticCurveTo(dir * 10.5, 16.5, dir * 13.5, 14.5);
            c.stroke();
            c.strokeStyle = 'rgba(255,255,255,0.65)';
            c.lineWidth = 0.65;
            c.beginPath();
            c.moveTo(0, 1);
            c.lineTo(dir * 7, 11.5);
            c.stroke();
            c.restore();
          }
        }
        c.restore();
      };

      if (!ch.frosted) {
        ch.riders.forEach((rider, idx) => {
          if (this.draggingChairRider && this.draggingChairRider.rider === rider) return;
          const rx = isDuo ? (idx === 0 ? -9.5 : 9.5) : 0;
          drawRiderGear(rx, rider, idx);
        });
      }

      // Wooden bench seat slat
      c.fillStyle = '#92400E';
      c.beginPath();
      c.roundRect(-benchW * 0.5, 30.2, benchW, 4.4, 1.6);
      c.fill();
      c.fillStyle = '#D97706';
      c.beginPath();
      c.roundRect(-benchW * 0.48, 30.4, benchW * 0.96, 1.8, 0.8);
      c.fill();

      // Empty frosted chair: thicker cozy snow blanket + tiny crystal icicle
      if (ch.frosted) {
        c.fillStyle = 'rgba(235, 245, 255, 0.94)';
        c.beginPath();
        c.roundRect(-benchW * 0.46, 27.2, benchW * 0.92, 4.0, 2.0);
        c.fill();
        c.fillStyle = 'rgba(186, 230, 253, 0.85)';
        c.beginPath();
        c.moveTo(-6, 34.4);
        c.lineTo(-3.5, 34.4);
        c.lineTo(-4.8, 41.2);
        c.closePath();
        c.moveTo(7, 34.4);
        c.lineTo(9.2, 34.4);
        c.lineTo(8.1, 39.2);
        c.closePath();
        c.fill();
      } else {
        // Draw cute seated elf riders with goggles, scarves, breath vapor, cocoa & attitudes!
        ch.riders.forEach((rider, idx) => {
          if (this.draggingChairRider && this.draggingChairRider.rider === rider) return;
          const spec = ELF_SPECS[rider.style % ELF_SPECS.length];
          const rx = isDuo ? (idx === 0 ? -9.5 : 9.5) : 0;
          const laughing = ch.laughTimer > 0 || rider.attitude === 'laugh' || (rider.reliefTimer ?? 0) > 0;
          const giggleBob = laughing ? Math.abs(Math.sin(this.t * 14 + idx)) * 1.4 : 0;
          const kickOff =
            rider.attitude === 'kick' || ch.laughTimer > 0
              ? Math.sin(this.t * (ch.laughTimer > 0 ? 11 : 4.2) + rider.phase + idx * 1.4) * 2.4
              : 0;

          c.save();
          c.translate(rx, 30.2 - giggleBob);

          // Dangling boots under bench front edge
          c.fillStyle = spec.boots;
          c.beginPath();
          c.roundRect(-4.6 + kickOff * 0.4, 2.8, 4.2, 4.6, 1.6);
          c.roundRect(0.6 - kickOff * 0.4, 2.8, 4.2, 4.6, 1.6);
          c.fill();
          c.fillStyle = '#FFFFFF';
          c.fillRect(-4.5 + kickOff * 0.4, 2.4, 4.0, 1.3);
          c.fillRect(0.7 - kickOff * 0.4, 2.4, 4.0, 1.3);

          // Ski poles tucked diagonally beside skier riders only (snowboarders don't use poles!)
          if (rider.gear !== 'snowboard') {
            c.strokeStyle = '#94A3B8';
            c.lineWidth = 1.1;
            c.beginPath();
            c.moveTo(dir * 5.8, -10.5);
            c.lineTo(dir * 8.2, 12);
            c.stroke();
            c.fillStyle = '#0F172A';
            c.beginPath();
            c.arc(dir * 7.8, 9.8, 1.4, 0, Math.PI * 2);
            c.fill();
          }

          // Seated tunic torso
          c.fillStyle = spec.tunic;
          c.beginPath();
          c.roundRect(-6.0, -10.5, 12.0, 11.4, 3.6);
          c.fill();
          c.fillStyle = spec.belt;
          c.fillRect(-6.0, -3.5, 12.0, 2.2);
          c.fillStyle = spec.buckle;
          c.fillRect(-1.5, -3.7, 3.0, 2.6);

          // Fluttering striped winter scarf whipping behind in the chair breeze
          const sWave = Math.sin(this.t * 8.5 + rider.phase) * 2.4;
          c.strokeStyle = spec.scarf;
          c.lineWidth = 2.8;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(0, -10.4);
          c.quadraticCurveTo(-dir * 6.5, -10.2 + sWave * 0.5, -dir * 12.5, -7.2 + sWave);
          c.stroke();
          c.fillStyle = spec.scarfStripe;
          c.beginPath();
          c.arc(-dir * 6.8, -9.8 + sWave * 0.4, 1.1, 0, Math.PI * 2);
          c.fill();

          // Head & rosy cheeks
          c.fillStyle = spec.skin;
          c.beginPath();
          c.arc(0, -15.4, 5.4, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = 'rgba(244, 114, 134, 0.48)';
          c.beginPath();
          c.arc(-2.6, -14.2, 1.1, 0, Math.PI * 2);
          c.arc(2.6, -14.2, 1.1, 0, Math.PI * 2);
          c.fill();

          // Eyes (happy curved arcs when laughing or blinking)
          const happyEyes = laughing || rider.blinkTimer < 0.14;
          if (rider.gogglesUp) {
            for (const ex of [-1.8, 1.8]) {
              if (happyEyes) {
                c.strokeStyle = '#1E293B';
                c.lineWidth = 0.9;
                c.beginPath();
                c.arc(ex, -15.8, 1.0, Math.PI, Math.PI * 2);
                c.stroke();
              } else {
                c.fillStyle = '#1E293B';
                c.beginPath();
                c.arc(ex, -15.9, 0.95, 0, Math.PI * 2);
                c.fill();
              }
            }
          }

          // Smile
          c.strokeStyle = '#7C2D12';
          c.lineWidth = 0.85;
          c.beginPath();
          c.arc(0, -13.8, laughing ? 1.8 : 1.3, 0.12 * Math.PI, 0.88 * Math.PI);
          c.stroke();

          // Pointed winter hat + fluffy fur brim + bouncing pom-pom
          const pomSw = Math.sin(this.t * 6.5 + rider.phase) * 1.4;
          c.fillStyle = spec.hat;
          c.beginPath();
          c.moveTo(-5.8, -18.4);
          c.lineTo(5.8, -18.4);
          c.quadraticCurveTo(2.0, -24.5, -dir * (3.2 + pomSw), -27.2);
          c.quadraticCurveTo(-3.6, -24.2, -5.8, -18.4);
          c.closePath();
          c.fill();
          c.fillStyle = spec.trim;
          c.beginPath();
          c.roundRect(-6.2, -19.8, 12.4, 2.4, 1.2);
          c.fill();
          c.beginPath();
          c.arc(-dir * (3.2 + pomSw), -27.4, 1.75, 0, Math.PI * 2);
          c.fill();

          // Colorful alpine ski goggles (either over eyes or pushed up on hat brim!)
          const gY = rider.gogglesUp ? -20.2 : -15.8;
          c.strokeStyle = '#0F172A';
          c.lineWidth = 1.1;
          c.fillStyle = rider.goggleColor;
          c.beginPath();
          c.roundRect(-4.6, gY - 2.0, 9.2, 3.8, 1.6);
          c.fill();
          c.stroke();
          // Glossy lens reflection (golden glint at night!)
          c.strokeStyle = nightF > 0.45 ? 'rgba(255, 229, 144, 0.92)' : 'rgba(255, 255, 255, 0.85)';
          c.lineWidth = 0.95;
          c.beginPath();
          c.moveTo(-3.1, gY + 0.9);
          c.lineTo(-1.0, gY - 1.2);
          c.moveTo(1.1, gY + 0.9);
          c.lineTo(2.8, gY - 1.0);
          c.stroke();

          // Attitude props: waving arm OR steaming mug of hot chocolate!
          if (rider.attitude === 'wave' || ch.laughTimer > 0) {
            const wAng = Math.sin(this.t * 14 + idx) * 0.42;
            c.save();
            c.translate(dir * 5.2, -8.5);
            c.rotate(-dir * 2.25 + wAng);
            c.strokeStyle = spec.tunic;
            c.lineWidth = 2.8;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(0, 7.2);
            c.stroke();
            c.fillStyle = spec.belt;
            c.beginPath();
            c.arc(0, 7.6, 1.8, 0, Math.PI * 2);
            c.fill();
            c.restore();
          } else if (rider.attitude === 'cocoa') {
            // Cozy red mug of steaming hot chocolate held close
            c.fillStyle = '#DC2626';
            c.beginPath();
            c.roundRect(dir * 2.2 - 2.1, -9.2, 4.4, 4.6, 0.9);
            c.fill();
            c.fillStyle = '#FFFFFF';
            c.beginPath();
            c.ellipse(dir * 2.2 + 0.1, -9.2, 2.0, 0.7, 0, 0, Math.PI * 2);
            c.fill();
            // Delicate curling steam wisps
            c.strokeStyle = 'rgba(255, 255, 255, 0.62)';
            c.lineWidth = 0.7;
            for (let s = 0; s < 2; s++) {
              const st = (this.t * 1.6 + s * 0.5 + rider.phase) % 1;
              c.beginPath();
              c.moveTo(dir * 2.2 + (s - 0.5) * 1.4, -10.2 - st * 4.5);
              c.lineTo(dir * 2.2 + (s - 0.5) * 1.4 + Math.sin(st * 6) * 1.2, -13.0 - st * 5.2);
              c.stroke();
            }
          }

          // Cold winter breath vapor puff
          if (rider.breathTimer < 0.9) {
            const bp = rider.breathTimer / 0.9;
            c.fillStyle = `rgba(225, 244, 255, ${(Math.sin(bp * Math.PI) * 0.42).toFixed(3)})`;
            c.beginPath();
            c.arc(dir * (5.2 + bp * 4.5), -14.2 - bp * 3.0, 1.4 + bp * 1.6, 0, Math.PI * 2);
            c.fill();
          }
          c.restore();
        });
      }

      // Protective front steel safety bar (smoothly rises mid-ride for 'barUp' riders!)
      const barY = 24.5 - ch.barOpen * 12.5;
      c.strokeStyle = nightF > 0.45 ? '#CBD5E1' : '#334155';
      c.lineWidth = 1.65;
      c.beginPath();
      c.moveTo(-benchW * 0.5, 19);
      c.lineTo(-benchW * 0.5, barY);
      c.lineTo(benchW * 0.5, barY);
      c.lineTo(benchW * 0.5, 19);
      c.stroke();
      if (nightF > 0.45) {
        c.strokeStyle = 'rgba(255, 229, 144, 0.52)';
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(-benchW * 0.45, barY - 0.6);
        c.lineTo(benchW * 0.45, barY - 0.6);
        c.stroke();
      }

      c.restore();
    }

    // 4. Falling snow clumps dropped when tapping a chairlift seat
    if (this.chairSnowDrops.length > 0) {
      c.save();
      c.fillStyle = 'rgba(244, 249, 255, 0.94)';
      for (const sd of this.chairSnowDrops) {
        c.beginPath();
        c.arc(sd.x, sd.y, sd.r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // 5. Elf clinging desperately with one hand to the safety bar while pulled!
    if (this.draggingChairRider) {
      const dr = this.draggingChairRider;
      const ch = dr.chair;
      const chScale = this.chairliftScale();
      const anchor = this.chairRiderWorldAnchor(ch, dr.riderIdx, chScale);
      const spec = ELF_SPECS[dr.rider.style % ELF_SPECS.length];

      // Stretched arm & gloved hand clinging tightly to the chairlift safety bar
      c.save();
      c.strokeStyle = spec.tunic;
      c.lineWidth = 3.2 * chScale;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(dr.x, dr.y - 9 * chScale);
      c.lineTo(anchor.barX, anchor.barY);
      c.stroke();
      c.fillStyle = spec.belt;
      c.beginPath();
      c.arc(anchor.barX, anchor.barY, 2.3 * chScale, 0, Math.PI * 2);
      c.fill();

      // Dangling body leaning under the clinging arm with furiously kicking skis!
      const hangAng = Math.max(-0.55, Math.min(0.55, (dr.x - anchor.barX) / Math.max(18 * chScale, Math.abs(dr.y - anchor.barY) + 18 * chScale)));
      this.drawDetachedChairElf(c, dr.rider, dr.x, dr.y, ch.dir, chScale, hangAng * 0.65, true, 0, false);
      c.restore();
    }

    // 6. Sparkle star trail behind Christmas umbrella parachutes
    if (this.parachuteStars.length > 0) {
      c.save();
      for (const st of this.parachuteStars) {
        const a = Math.max(0, 1 - st.life / st.maxLife);
        c.save();
        c.translate(st.x, st.y);
        c.rotate(st.rot);
        c.globalAlpha = a * 0.95;
        c.fillStyle = st.color;
        c.beginPath();
        const r = st.size * (0.65 + 0.35 * Math.sin(this.t * 14 + st.rot));
        for (let p = 0; p < 8; p++) {
          const rad = p % 2 === 0 ? r : r * 0.38;
          const ang = (p / 8) * Math.PI * 2;
          if (p === 0) c.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        c.closePath();
        c.fill();
        c.restore();
      }
      c.restore();
    }

    // 7. Elves falling, parachuting, crashing (if punctured!), then realistically skiing with poles OR carving on snowboards!
    for (const pe of this.parachuteElves) {
      const isCrashed = pe.state === 'crashed';
      const onGround = pe.state === 'landed' || pe.state === 'walk' || isCrashed;
      const gy = this.h - 4 * d - this.pileAt(pe.x) - 6 * pe.scale;
      const groundDist = Math.max(0, gy - pe.y);
      let slopeTilt = pe.swayAng;
      if (isCrashed) {
        // Stunned buried angle with brief comedic wiggle before popping back upright
        const recoverT = Math.max(0, Math.min(1, (pe.stateTimer - 1.05) / 0.45));
        const wiggle = pe.stateTimer > 0.72 && pe.stateTimer < 1.25
          ? Math.sin(this.t * 28 + pe.rider.phase) * 0.14
          : 0;
        slopeTilt = pe.swayAng * (1 - recoverT) + wiggle;
      } else if (onGround) {
        const yL = this.pileAt(pe.x - 10 * d);
        const yR = this.pileAt(pe.x + 10 * d);
        slopeTilt = Math.max(-0.28, Math.min(0.28, Math.atan2(yL - yR, 20 * d)));
      }
      // Subtle altitude ground shadow directly on the snow while parachuting, falling or plummeting
      if (!onGround && groundDist < 300 * d) {
        const shadowT = Math.max(0, 1 - groundDist / (300 * d));
        const shadAlpha = (0.05 + shadowT * (pe.punctured ? 0.28 : 0.2)) * (0.4 + Math.min(1, pe.chuteOpen) * 0.6);
        const shadRx = (10 + Math.min(1, pe.chuteOpen) * (pe.punctured ? 9 : 18)) * pe.scale * (0.55 + shadowT * 0.55);
        const shadRy = (2.0 + shadowT * 2.4) * pe.scale;
        c.fillStyle = `rgba(15, 23, 42, ${shadAlpha.toFixed(3)})`;
        c.beginPath();
        c.ellipse(pe.x, gy + 6.2 * pe.scale, shadRx, shadRy, 0, 0, Math.PI * 2);
        c.fill();
      }
      // Light landing sink during snow skid (never buried upside down)
      const buryOffset = isCrashed
        ? (1 - Math.max(0, Math.min(1, (pe.stateTimer - 0.72) / 0.45))) * 3.0 * pe.scale
        : 0;
      const canopyLag = pe.state === 'parachute' || pe.state === 'punctured'
        ? Math.max(-0.26, Math.min(0.26, -pe.swayVel * 0.065 - (pe.vx / (85 * d)) * 0.12))
        : 0;
      const landCrouch = pe.state === 'landed' && pe.stateTimer < 0.34
        ? Math.sin((pe.stateTimer / 0.34) * Math.PI) * 2.4
        : 0;
      this.drawDetachedChairElf(
        c,
        pe.rider,
        pe.x,
        pe.y + buryOffset,
        pe.dir,
        pe.scale,
        slopeTilt,
        pe.state === 'fall' || pe.state === 'punctured',
        pe.chuteOpen,
        onGround,
        pe.state === 'walk',
        pe.glidePhase,
        pe.chuteDeflate,
        pe.deflateSide,
        canopyLag,
        landCrouch,
        groundDist / Math.max(0.1, pe.scale),
        pe.punctured,
        pe.tearU,
        pe.tearProgress
      );
      // Soft disturbed snow furrow around the sliding elf (no cartoon stars)
      if (isCrashed) {
        const moundFade = pe.stateTimer < 0.9 ? 1 : Math.max(0, 1 - (pe.stateTimer - 0.9) / 0.55);
        if (moundFade > 0.04) {
          c.save();
          c.globalAlpha = moundFade * 0.85;
          c.fillStyle = 'rgba(148, 163, 184, 0.28)';
          c.beginPath();
          c.ellipse(pe.x, gy + 5.8 * pe.scale, 15 * pe.scale, 2.8 * pe.scale, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#F1F5F9';
          c.beginPath();
          c.ellipse(pe.x + Math.sign(pe.vx || pe.tearSide) * 6 * pe.scale, gy + 5.2 * pe.scale, 9 * pe.scale, 3.2 * pe.scale, 0, Math.PI, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
    }
  }

  private drawDetachedChairElf(
    c: CanvasRenderingContext2D,
    rider: ChairRider,
    x: number,
    y: number,
    dir: number,
    sc: number,
    tiltAng: number,
    panicking: boolean,
    chuteOpen: number,
    onGround: boolean,
    isGliding = false,
    glidePhase = 0,
    chuteDeflate = 0,
    deflateSide = 1,
    canopyLag = 0,
    landCrouch = 0,
    groundDistLocal = 999,
    punctured = false,
    tearU = 0,
    tearProgress = 0
  ) {
    const spec = ELF_SPECS[rider.style % ELF_SPECS.length];
    const nightF = this.nightF;
    const dSign = dir >= 0 ? 1 : -1;
    const isBoard = rider.gear === 'snowboard';

    // Realistic double-pole push cycle for skiers & dynamic carving sway for snowboarders
    const pushSin = isGliding ? Math.sin(glidePhase) : 0;
    const pushCos = isGliding ? Math.cos(glidePhase) : 0;
    const pushForce = Math.max(0, pushSin); // 0..1 when pushing poles backward
    const bodyLean = onGround
      ? isBoard
        ? dSign * (0.06 + Math.sin(glidePhase * 0.9) * 0.08)
        : dSign * (isGliding ? 0.12 + pushForce * 0.14 : 0.04)
      : 0;
    const bodyBob = (onGround && isGliding
      ? isBoard
        ? Math.abs(Math.sin(glidePhase * 0.9)) * 1.4
        : pushForce * 1.8
      : 0) + landCrouch;

    c.save();
    c.translate(x, y);
    c.rotate(tiltAng);
    c.scale(sc, sc);

    const showChute = chuteOpen > 0.04;
    const deflate = Math.max(0, Math.min(1, chuteDeflate));
    const ripT = punctured ? Math.max(0, Math.min(1, tearProgress)) : 0;
    const handDrop = deflate * 5.2;
    const handLX = -6.8 + deflateSide * deflate * 1.8;
    const handRX = 6.8 + deflateSide * deflate * 1.8;
    const handLY = -16.8 + handDrop + bodyBob * 0.6;
    const handRY = -16.8 + handDrop + bodyBob * 0.6;

    // 1. Realistic multi-gore festive parachute canopy, vent, cavity, rigging & airflow wisps
    if (showChute) {
      const open = Math.min(1.22, chuteOpen);
      const inflate = Math.min(1, open);
      // Calm damping reaches exact 0 on the snow so fabric, ribs & torn shreds come smoothly to rest
      const calm = (1 - deflate) * (1 - deflate);
      const isSettling = deflate > 0.01;
      const breath = 1 + Math.sin(this.t * (punctured ? 20 : 4.8) + rider.phase) * (0.024 + ripT * 0.045) * inflate * calm;
      const ripNarrow = 1 - ripT * 0.54;
      const widthScale = isSettling
        ? Math.pow(Math.max(0.85, inflate), 0.72) * (1 + deflate * 0.05) * ripNarrow
        : Math.pow(inflate, 0.72) * (open > 1 ? 1 + (open - 1) * 0.85 : 1) * ripNarrow;
      const elong = 1 + (1 - inflate) * 0.42 * (1 - deflate) + ripT * 0.24 * (1 - deflate);
      const canopyR = 30.5 * widthScale * breath;
      const canopyH = Math.max(2.8, 19.2 * (isSettling ? 1 : Math.min(1.14, open)) * elong * (2 - breath) * (1 - deflate * 0.82));
      // Gentle resting placement just behind the elf — never jumps sideways or dives underground during fade
      const canopyX = deflateSide * deflate * 11 + canopyLag * 12 * calm;
      const canopyY = -55 + (1 - inflate) * 20 * (1 - deflate) - ripT * 4.5 * calm + deflate * 58.2;
      const canopyTilt = canopyLag * calm + deflateSide * deflate * 0.14;
      const cosT = Math.cos(canopyTilt);
      const sinT = Math.sin(canopyTilt);
      const rimAlpha = isSettling
        ? Math.max(0, Math.min(1, (chuteOpen - 0.04) / 0.58))
        : Math.min(1, (chuteOpen - 0.04) / 0.18);

      const toElfX = (lx: number, ly: number) => canopyX + lx * cosT - ly * sinT;
      const toElfY = (lx: number, ly: number) => canopyY + lx * sinT + ly * cosT;

      // 7 curved anchor points along scalloped front skirt (-1 .. +1)
      const tabU = [-1, -0.667, -0.333, 0, 0.333, 0.667, 1];
      const frontTabX = new Array<number>(7);
      const frontTabY = new Array<number>(7);
      for (let k = 0; k < 7; k++) {
        const u = tabU[k];
        const arch = (1 - u * u) * 3.0 * (1 - deflate * 0.85);
        const ripIndent = punctured ? Math.max(0, 1 - Math.abs(u - tearU) * 2.2) * ripT * -6.5 * (1 - deflate * 0.72) : 0;
        const flutter = Math.sin(this.t * (punctured ? 26 : 12.5) + rider.phase + k * 1.12) * (0.95 + ripT * 3.2) * inflate * calm;
        const lx = u * canopyR;
        const ly = arch + flutter + ripIndent;
        frontTabX[k] = toElfX(lx, ly);
        frontTabY[k] = toElfY(lx, ly);
      }

      // Soft warm moon/lantern rim glow behind canopy at night
      if (nightF > 0.35 && this.softGoldGlow) {
        c.save();
        c.globalAlpha = nightF * 0.32 * rimAlpha * (1 - deflate * 0.55);
        c.drawImage(this.softGoldGlow, canopyX - canopyR * 1.35, canopyY - canopyH - 22, canopyR * 2.7, canopyH + 54);
        c.restore();
      }

      // Delicate upward airflow slipstream wisps curving past canopy edges during descent
      if (deflate < 0.35 && inflate > 0.35) {
        const wispAlpha = (1 - deflate / 0.35) * 0.28 * rimAlpha;
        c.save();
        c.strokeStyle = `rgba(241, 245, 249, ${wispAlpha.toFixed(3)})`;
        c.lineWidth = 0.85;
        c.lineCap = 'round';
        for (const side of [-1, 1]) {
          const drift = ((this.t * 2.4 + rider.phase * 0.7 + (side > 0 ? 0.5 : 0)) % 1);
          const wy0 = canopyY + 12 - drift * 18;
          const wx0 = canopyX + side * (canopyR + 2.5 + Math.sin(drift * Math.PI) * 3.5);
          c.beginPath();
          c.moveTo(wx0, wy0 + 7);
          c.quadraticCurveTo(wx0 + side * 1.8, wy0 - 1, wx0 - side * 2.2, wy0 - 10);
          c.stroke();
        }
        c.restore();
      }

      // Rear suspension lines (behind dark inner cavity, connecting back canopy edge to risers)
      c.save();
      c.globalAlpha = rimAlpha;
      const rearLineAlpha = nightF > 0.4 ? 0.42 : 0.48;
      c.strokeStyle = `rgba(203, 213, 225, ${rearLineAlpha})`;
      c.lineWidth = 0.65;
      c.beginPath();
      const rearU = [-0.74, -0.34, 0, 0.34, 0.74];
      for (let k = 0; k < rearU.length; k++) {
        const u = rearU[k];
        const rx = toElfX(u * canopyR * 0.94, -2.8 * inflate * (1 - deflate * 0.8));
        const ry = toElfY(u * canopyR * 0.94, -2.8 * inflate * (1 - deflate * 0.8));
        const hx = k < 2 ? handLX : k > 2 ? handRX : (u < 0 ? handLX : handRX);
        const hy = k < 2 ? handLY : k > 2 ? handRY : handLY;
        const bow = (1 - inflate) * 5.0 * (1 - deflate) * (u < 0 ? -1 : 1) + deflate * 2.6 * deflateSide;
        const mx = (rx + hx) * 0.5 + bow * 0.6;
        const my = (ry + hy) * 0.5 + deflate * 3.0;
        c.moveTo(rx, ry);
        c.quadraticCurveTo(mx, my, hx, hy);
      }
      c.stroke();

      // Canopy local dome geometry
      c.save();
      c.translate(canopyX, canopyY);
      c.rotate(canopyTilt);

      // Dark concave recessed inner cavity (gives unmistakable 3D dome volume!)
      if (deflate < 0.92) {
        const cavRy = Math.max(1.4, (4.8 * inflate + 0.6) * (1 - deflate * 0.65));
        const cavGrad = c.createLinearGradient(0, -cavRy * 1.4, 0, cavRy * 1.2);
        cavGrad.addColorStop(0, '#450A0A');
        cavGrad.addColorStop(0.55, '#7F1D1D');
        cavGrad.addColorStop(1, '#2D0A0F');
        c.fillStyle = cavGrad;
        c.beginPath();
        c.ellipse(0, 0.4 * (1 - deflate), canopyR * 0.985, cavRy, 0, 0, Math.PI * 2);
        c.fill();

        // Faint interior structural seam ribs visible inside underside
        c.strokeStyle = 'rgba(255, 240, 220, 0.16)';
        c.lineWidth = 0.6;
        for (let k = 1; k < 6; k++) {
          const u = tabU[k];
          c.beginPath();
          c.moveTo(u * canopyR * 0.9, -0.4);
          c.quadraticCurveTo(u * canopyR * 0.42, -cavRy * 0.88, 0, -cavRy * 0.95);
          c.stroke();
        }
      }

      // 6 volumetric curved gores radiating from apex vent down to scalloped skirt rim
      // Festive palette with directional top-left sunlit/moonlit shading: Crimson / Ivory / Ruby / Ivory / Crimson / Deep Crimson
      const goreFills: [string, string][] = [
        ['#991B1B', '#7F1D1D'], // far left shadow crimson
        ['#F1F5F9', '#CBD5E1'], // left ivory
        ['#EF4444', '#DC2626'], // sunlit ruby red
        ['#DC2626', '#B91C1C'], // mid-right crimson
        ['#E2E8F0', '#94A3B8'], // shaded right ivory
        ['#991B1B', '#6B1117'], // far right deep shadow crimson
      ];
      const apexW = Math.max(1.8, canopyR * 0.14);
      const apexY = -canopyH;
      const skirtLy = new Array<number>(7);
      for (let k = 0; k < 7; k++) {
        const u = tabU[k];
        const ripIndent = punctured ? Math.max(0, 1 - Math.abs(u - tearU) * 2.2) * ripT * -6.5 * (1 - deflate * 0.72) : 0;
        skirtLy[k] = (1 - u * u) * 3.0 * (1 - deflate * 0.85) +
          Math.sin(this.t * (punctured ? 26 : 12.5) + rider.phase + k * 1.12) * (0.95 + ripT * 3.2) * inflate * calm +
          ripIndent;
      }

      for (let g = 0; g < 6; g++) {
        const u0 = tabU[g];
        const u1 = tabU[g + 1];
        const x0 = u0 * canopyR;
        const y0 = skirtLy[g];
        const x1 = u1 * canopyR;
        const y1 = skirtLy[g + 1];
        const ax0 = u0 * apexW;
        const ax1 = u1 * apexW;
        // Control points bulge outward spherically for true pressurized ripstop nylon curvature
        const c0x = x0 * 0.92;
        const c0y = apexY + (y0 - apexY) * 0.16;
        const c1x = x1 * 0.92;
        const c1y = apexY + (y1 - apexY) * 0.16;
        const midX = (x0 + x1) * 0.5;
        const scallopRise = 3.2 * inflate * (1 - deflate * 0.72);
        const midY = (y0 + y1) * 0.5 - scallopRise;

        const gGrad = c.createLinearGradient(0, apexY, (x0 + x1) * 0.35, Math.max(y0, y1));
        gGrad.addColorStop(0, goreFills[g][0]);
        gGrad.addColorStop(1, goreFills[g][1]);
        c.fillStyle = gGrad;
        c.beginPath();
        c.moveTo(ax0, apexY);
        c.quadraticCurveTo(c0x, c0y, x0, y0);
        c.quadraticCurveTo(midX, midY, x1, y1);
        c.quadraticCurveTo(c1x, c1y, ax1, apexY);
        c.closePath();
        c.fill();

        // Subtle pressurized panel puff sheen on upper-left of each gore
        if (g >= 1 && g <= 3 && deflate < 0.7) {
          c.fillStyle = `rgba(255, 255, 255, ${(g === 2 ? 0.16 : 0.1) * (1 - deflate)})`;
          c.beginPath();
          c.moveTo(ax0, apexY + 0.6);
          c.quadraticCurveTo(c0x * 0.94, c0y, midX * 0.92, (y0 + y1) * 0.5 - scallopRise * 0.85);
          c.quadraticCurveTo((ax0 + ax1) * 0.5, apexY + canopyH * 0.34, ax0, apexY + 0.6);
          c.closePath();
          c.fill();
        }
      }

      // Stitched vertical radial seam ribs + subtle highlight thread between gores
      c.lineWidth = 0.72;
      for (let k = 1; k < 6; k++) {
        const u = tabU[k];
        const xk = u * canopyR;
        const yk = skirtLy[k];
        const axk = u * apexW;
        const cxk = xk * 0.92;
        const cyk = apexY + (yk - apexY) * 0.16;
        c.strokeStyle = 'rgba(69, 10, 10, 0.38)';
        c.beginPath();
        c.moveTo(axk, apexY);
        c.quadraticCurveTo(cxk, cyk, xk, yk);
        c.stroke();
        c.strokeStyle = 'rgba(254, 243, 199, 0.42)';
        c.lineWidth = 0.38;
        c.beginPath();
        c.moveTo(axk + 0.4, apexY);
        c.quadraticCurveTo(cxk + 0.5, cyk, xk + 0.45, yk);
        c.stroke();
        c.lineWidth = 0.72;
      }

      // Soft directional specular highlight crescent on top-left dome
      if (deflate < 0.85) {
        c.fillStyle = `rgba(255, 255, 255, ${(nightF > 0.45 ? 0.16 : 0.22) * (1 - deflate * 0.8)})`;
        c.beginPath();
        c.ellipse(-canopyR * 0.28, apexY + canopyH * 0.34, canopyR * 0.28, canopyH * 0.14, -0.34, 0, Math.PI * 2);
        c.fill();
      }

      // Reinforced scalloped gold-stitched hem tape along lower skirt rim
      c.strokeStyle = '#F59E0B';
      c.lineWidth = 1.05;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(tabU[0] * canopyR, skirtLy[0]);
      for (let g = 0; g < 6; g++) {
        const x0 = tabU[g] * canopyR;
        const y0 = skirtLy[g];
        const x1 = tabU[g + 1] * canopyR;
        const y1 = skirtLy[g + 1];
        const midX = (x0 + x1) * 0.5;
        const midY = (y0 + y1) * 0.5 - 3.2 * inflate * (1 - deflate * 0.72);
        c.quadraticCurveTo(midX, midY, x1, y1);
      }
      c.stroke();

      // Reinforced apex vent (stabilizer air hole) & tiny stitched bridle ring at crown
      const ventRx = apexW * 1.05;
      const ventRy = Math.max(1.0, 2.0 * (1 - deflate * 0.5));
      c.fillStyle = '#3B0712';
      c.beginPath();
      c.ellipse(0, apexY + 0.4, ventRx, ventRy, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#FDE68A';
      c.lineWidth = 0.85;
      c.stroke();
      // Tiny top stabilizer loop / cap tab
      c.fillStyle = '#FBBF24';
      c.beginPath();
      c.arc(0, apexY - 1.3 * (1 - deflate * 0.5), 1.3, 0, Math.PI * 2);
      c.fill();

      // Small black/gold webbing attachment loops at every suspension tab
      c.fillStyle = '#1E293B';
      for (let k = 0; k < 7; k++) {
        c.beginPath();
        c.arc(tabU[k] * canopyR, skirtLy[k] + 0.3, 0.9, 0, Math.PI * 2);
        c.fill();
      }

      // Jagged visible puncture rip cavity + frayed ripstop teeth + fluttering torn nylon ribbons!
      if (punctured) {
        const hx = tearU * canopyR * 0.78;
        const hy = -canopyH * 0.46;
        const hW = (3.4 + ripT * 5.2) * (1 - deflate * 0.35);
        const hH = (2.6 + ripT * 4.4) * (1 - deflate * 0.45);
        c.fillStyle = '#1F0609';
        c.strokeStyle = '#FEF3C7';
        c.lineWidth = 0.75;
        c.beginPath();
        c.moveTo(hx - hW, hy + hH * 0.15);
        c.lineTo(hx - hW * 0.42, hy - hH * 0.85);
        c.lineTo(hx + hW * 0.08, hy - hH * 0.38);
        c.lineTo(hx + hW * 0.56, hy - hH);
        c.lineTo(hx + hW, hy + hH * 0.1);
        c.lineTo(hx + hW * 0.45, hy + hH * 0.82);
        c.lineTo(hx - hW * 0.18, hy + hH * 0.46);
        c.lineTo(hx - hW * 0.62, hy + hH * 0.95);
        c.closePath();
        c.fill();
        c.stroke();

        // 3 frayed fabric shreds settle calmly onto the collapsed canopy
        c.lineCap = 'round';
        for (let si = 0; si < 3; si++) {
          const sx0 = hx + (si - 1) * hW * 0.45;
          const sy0 = hy - hH * 0.35;
          const whip = Math.sin(this.t * 30 + si * 2.1 + rider.phase) * (2.6 + ripT * 3.2) * calm;
          const len = (5.2 + ripT * 6.5) * (1 - deflate * 0.65);
          c.strokeStyle = si === 1 ? '#F8FAFC' : '#DC2626';
          c.lineWidth = si === 1 ? 1.15 : 1.45;
          c.beginPath();
          c.moveTo(sx0, sy0);
          c.quadraticCurveTo(sx0 + whip * 0.7, sy0 - len * 0.5, sx0 - whip, sy0 - len);
          c.stroke();
        }
      }
      c.restore(); // end canopy local transform

      // Front taut suspension lines (left 4 -> left riser ring, right 4 -> right riser ring)
      // Subtle dark casing first so white lines stay ultra-crisp against bright snowy skies too
      const drawFrontLines = (color: string, lw: number) => {
        c.strokeStyle = color;
        c.lineWidth = lw;
        c.beginPath();
        for (let k = 0; k < 7; k++) {
          const tx = frontTabX[k];
          const ty = frontTabY[k];
          const targets = k === 3 ? [0, 1] : k < 3 ? [0] : [1];
          for (const tgt of targets) {
            const hx = tgt === 0 ? handLX : handRX;
            const hy = tgt === 0 ? handLY : handRY;
            const bowDir = k < 3 ? -1 : k > 3 ? 1 : (tgt === 0 ? -0.4 : 0.4);
            const bow = (1 - inflate) * 5.8 * (1 - deflate) * bowDir + deflate * (2.2 * deflateSide + 0.9 * bowDir);
            const sagY = deflate * 3.2;
            c.moveTo(tx, ty);
            c.quadraticCurveTo((tx + hx) * 0.5 + bow, (ty + hy) * 0.5 + sagY, hx, hy);
          }
        }
        c.stroke();
      };
      drawFrontLines('rgba(15, 23, 42, 0.28)', 1.25);
      drawFrontLines(nightF > 0.4 ? 'rgba(254, 243, 199, 0.92)' : 'rgba(248, 250, 252, 0.94)', 0.72);
      c.restore();
    }

    // Helper to draw a realistic metallic alpine ski pole (shaft + grip + strap + basket + steel tip)
    const drawSkiPole = (hx: number, hy: number, tx: number, ty: number) => {
      c.save();
      c.lineCap = 'round';
      // Shaft shadow/dark core
      c.strokeStyle = '#475569';
      c.lineWidth = 1.35;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(tx, ty);
      c.stroke();
      // Aluminum metallic gleam along upper shaft
      c.strokeStyle = '#E2E8F0';
      c.lineWidth = 0.55;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(hx + (tx - hx) * 0.85, hy + (ty - hy) * 0.85);
      c.stroke();
      // Snow basket disc near the pole tip
      const ang = Math.atan2(ty - hy, tx - hx);
      const bx = hx + (tx - hx) * 0.82;
      const by = hy + (ty - hy) * 0.82;
      c.strokeStyle = '#0F172A';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(bx - Math.sin(ang) * 2.4, by + Math.cos(ang) * 2.4);
      c.lineTo(bx + Math.sin(ang) * 2.4, by - Math.cos(ang) * 2.4);
      c.stroke();
      // Handle grip
      c.strokeStyle = '#1E293B';
      c.lineWidth = 2.0;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(hx + (tx - hx) * 0.14, hy + (ty - hy) * 0.14);
      c.stroke();
      c.restore();
    };

    // Subtle snow contact shadow underneath skis or snowboard when grounded
    if (onGround) {
      c.fillStyle = 'rgba(15, 23, 42, 0.18)';
      c.beginPath();
      c.ellipse(0, 6.2, isBoard ? 14.5 : 12.5, 2.2, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Back ski pole drawn BEHIND the elf torso for realistic 3D depth!
    if (onGround && !isBoard && chuteOpen <= 0.06) {
      const armReach = isGliding ? Math.cos(glidePhase + 0.15) * 4.2 : 1.0;
      const tipShift = isGliding ? -pushSin * 11.5 - 1.5 : -2.5;
      const hxBack = dSign * (4.2 + armReach);
      const hyBack = -7.6 + bodyBob;
      const txBack = dSign * (2.5 + tipShift);
      const tyBack = 5.4 - Math.max(0, -pushSin) * 2.8;
      drawSkiPole(hxBack, hyBack, txBack, tyBack);
    }

    // 2. Equipment: Twin-tip snowboard OR pair of curved alpine skis
    const kickRate = panicking ? 17 : onGround ? 5 : 4;
    const kickAmp = panicking ? 0.42 : onGround ? 0.04 : 0.14;
    const kickAng = Math.sin(this.t * kickRate + rider.phase) * kickAmp;

    if (isBoard) {
      c.save();
      c.translate(0, 5.2);
      if (!onGround) {
        c.rotate(kickAng * 0.65);
      }
      // Twin-tip wide curved snowboard with racing stripe & steel edge
      c.fillStyle = rider.skiColor;
      c.beginPath();
      c.moveTo(-13.5, -1.2);
      c.quadraticCurveTo(-11.8, 1.4, -8.5, 1.4);
      c.lineTo(8.5, 1.4);
      c.quadraticCurveTo(11.8, 1.4, 13.5, -1.2);
      c.quadraticCurveTo(11.0, -0.4, 8.2, -0.5);
      c.lineTo(-8.2, -0.5);
      c.quadraticCurveTo(-11.0, -0.4, -13.5, -1.2);
      c.closePath();
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.82)';
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(-8.5, 0.2);
      c.lineTo(8.5, 0.2);
      c.stroke();
      // Front & rear snowboard bindings
      c.fillStyle = '#0F172A';
      c.fillRect(-5.6, -1.9, 3.0, 2.0);
      c.fillRect(2.6, -1.9, 3.0, 2.0);
      c.restore();
    } else {
      const strideOff = onGround && isGliding ? pushCos * 1.9 : 0;
      for (const ox of [-2.4, 2.4]) {
        const sShift = ox < 0 ? strideOff : -strideOff;
        c.save();
        c.translate(ox + sShift * dSign, 5.4);
        c.rotate(onGround ? 0 : (ox < 0 ? kickAng : -kickAng));
        c.strokeStyle = rider.skiColor;
        c.lineWidth = 2.05;
        c.lineCap = 'round';
        c.beginPath();
        if (onGround) {
          c.moveTo(-dSign * 9.5, 0.4);
          c.lineTo(dSign * 8.2, 0.4);
          c.quadraticCurveTo(dSign * 11.4, 0.1, dSign * 13.0, -2.6);
        } else {
          c.moveTo(-dSign * 4, -2);
          c.lineTo(dSign * 6, 8);
          c.quadraticCurveTo(dSign * 8.5, 10.5, dSign * 11, 9);
        }
        c.stroke();
        // Crisp ski edge highlight
        if (onGround) {
          c.strokeStyle = 'rgba(255,255,255,0.65)';
          c.lineWidth = 0.65;
          c.beginPath();
          c.moveTo(-dSign * 7.8, 0.1);
          c.lineTo(dSign * 8.0, 0.1);
          c.stroke();
        }
        c.restore();
      }
    }

    // 3. Boots (wide sideways stance on snowboard, subtle stride on skis, gentle brace before touchdown)
    const bracing = !onGround && chuteOpen > 0.25 && groundDistLocal < 58;
    const legShift = panicking ? Math.sin(this.t * 17 + rider.phase) * 2.6 : 0;
    const braceLift = bracing ? -1.4 : 0;
    c.fillStyle = spec.boots;
    if (isBoard && onGround) {
      c.beginPath();
      c.roundRect(-6.0, 1.0, 4.2, 4.5, 1.5);
      c.roundRect(1.8, 1.0, 4.2, 4.5, 1.5);
      c.fill();
      c.fillStyle = '#FFFFFF';
      c.fillRect(-5.8, 0.7, 3.8, 1.1);
      c.fillRect(2.0, 0.7, 3.8, 1.1);
    } else {
      const sOff = onGround && isGliding ? pushCos * 1.4 : 0;
      c.beginPath();
      c.roundRect(-4.6 + legShift * 0.5 - sOff * dSign, 1.0 + braceLift, 4.2, 4.8, 1.6);
      c.roundRect(0.6 - legShift * 0.5 + sOff * dSign, 1.0 + braceLift, 4.2, 4.8, 1.6);
      c.fill();
    }

    // Upper body group leans dynamically forward while pushing on skis or carving on snowboard!
    c.save();
    c.translate(0, bodyBob);
    c.rotate(bodyLean);

    // Compact packed parachute rig peeking behind shoulders during freefall
    if (panicking && chuteOpen <= 0.06) {
      c.fillStyle = '#7F1D1D';
      c.beginPath();
      c.roundRect(-dSign * 7.2 - 1.8, -10.2, 3.6, 8.2, 1.4);
      c.fill();
      c.strokeStyle = '#F59E0B';
      c.lineWidth = 0.7;
      c.stroke();
    }

    // Back arm raised gracefully for balance on snowboard
    if (onGround && isBoard && chuteOpen <= 0.06) {
      const bal = Math.sin(glidePhase * 0.9) * 0.18;
      c.save();
      c.translate(-dSign * 4.8, -8.2);
      c.rotate(dSign * (1.28 + bal));
      c.strokeStyle = spec.tunic;
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 7.0);
      c.stroke();
      c.fillStyle = spec.belt;
      c.beginPath();
      c.arc(0, 7.2, 1.7, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // 4. Tunic torso & belt
    c.fillStyle = spec.tunic;
    c.beginPath();
    c.roundRect(-6.0, -10.5, 12.0, 11.4, 3.6);
    c.fill();
    c.fillStyle = spec.belt;
    c.fillRect(-6.0, -3.5, 12.0, 2.2);
    c.fillStyle = spec.buckle;
    c.fillRect(-1.5, -3.7, 3.0, 2.6);

    // Parachute shoulder & chest harness with metallic quick-release buckle (during fall & descent)
    if (chuteOpen > 0.06 || panicking) {
      c.strokeStyle = '#451A03';
      c.lineWidth = 1.15;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-4.1, -10.3);
      c.lineTo(-2.7, -2.5);
      c.moveTo(4.1, -10.3);
      c.lineTo(2.7, -2.5);
      c.moveTo(-3.4, -6.8);
      c.lineTo(3.4, -6.8);
      c.stroke();
      c.fillStyle = '#CBD5E1';
      c.fillRect(-1.1, -7.8, 2.2, 2.0);
    }

    // 5. Fluttering scarf streaming upward in fall or whipping behind when gliding fast
    const sWave = Math.sin(this.t * (isGliding ? 14 : 12) + rider.phase) * 3.0;
    c.strokeStyle = spec.scarf;
    c.lineWidth = 2.8;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -10.2);
    if (!onGround) {
      c.quadraticCurveTo(-dSign * 6, -15 + sWave * 0.4, -dSign * 10, -21 + sWave);
    } else {
      const trailLen = isGliding ? 15.5 : 12.5;
      c.quadraticCurveTo(-dSign * 7.5, -10.5 + sWave * 0.4, -dSign * trailLen, -7.2 + sWave);
    }
    c.stroke();

    // 6. Both arms gripping parachute risers & steering toggles OR waving frantically OR driving ski pole OR carving arm!
    if (chuteOpen > 0.06) {
      const hlxLocal = handLX;
      const hrxLocal = handRX;
      const hlyLocal = handLY - bodyBob;
      const hryLocal = handRY - bodyBob;
      // Dual dark woven risers linking shoulders to control rings
      c.strokeStyle = '#57280B';
      c.lineWidth = 1.25;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-4.1, -9.8);
      c.lineTo(hlxLocal, hlyLocal);
      c.moveTo(4.1, -9.8);
      c.lineTo(hrxLocal, hryLocal);
      c.stroke();

      // Both arms raised symmetrically to hold the left & right steering toggles
      c.strokeStyle = spec.tunic;
      c.lineWidth = 2.55;
      c.beginPath();
      c.moveTo(-4.8, -8.8);
      c.quadraticCurveTo(-7.2, -12.6, hlxLocal, hlyLocal);
      c.moveTo(4.8, -8.8);
      c.quadraticCurveTo(7.2, -12.6, hrxLocal, hryLocal);
      c.stroke();

      // Tiny metallic D-rings + red/gold steering toggle loops inside gloved hands
      c.strokeStyle = '#F59E0B';
      c.lineWidth = 0.9;
      c.beginPath();
      c.arc(hlxLocal, hlyLocal - 0.6, 1.35, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(hrxLocal, hryLocal - 0.6, 1.35, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = spec.belt;
      c.beginPath();
      c.arc(hlxLocal, hlyLocal, 1.65, 0, Math.PI * 2);
      c.arc(hrxLocal, hryLocal, 1.65, 0, Math.PI * 2);
      c.fill();
    } else if (panicking) {
      const wAng = Math.sin(this.t * 19 + rider.phase) * 0.55;
      c.save();
      c.translate(-dSign * 5.2, -8.5);
      c.rotate(dSign * 2.25 + wAng);
      c.strokeStyle = spec.tunic;
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 7.6);
      c.stroke();
      c.fillStyle = spec.belt;
      c.beginPath();
      c.arc(0, 7.8, 1.8, 0, Math.PI * 2);
      c.fill();
      c.restore();
    } else if (onGround && isBoard) {
      // Front arm reaching forward/out for cool snowboard balance!
      const bal = Math.sin(glidePhase * 0.9 + 0.5) * 0.2;
      c.save();
      c.translate(dSign * 4.8, -8.2);
      c.rotate(-dSign * (1.22 + bal));
      c.strokeStyle = spec.tunic;
      c.lineWidth = 2.7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 7.2);
      c.stroke();
      c.fillStyle = spec.belt;
      c.beginPath();
      c.arc(0, 7.4, 1.75, 0, Math.PI * 2);
      c.fill();
      c.restore();
    } else if (onGround && !isBoard) {
      // Front arm actively gripping and pushing the foreground ski pole!
      const armSwing = isGliding ? pushCos * 4.4 : 1.0;
      const hx = dSign * (3.6 + armSwing);
      const hy = -6.8 + (isGliding ? Math.max(0, pushSin) * 1.4 : 0);
      c.strokeStyle = spec.tunic;
      c.lineWidth = 2.7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(dSign * 2.0, -8.6);
      c.lineTo(hx, hy);
      c.stroke();
      c.fillStyle = spec.belt;
      c.beginPath();
      c.arc(hx, hy, 1.75, 0, Math.PI * 2);
      c.fill();
    }

    // 7. Head, rosy cheeks, eyes & expression
    c.fillStyle = spec.skin;
    c.beginPath();
    c.arc(0, -15.4, 5.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(244, 114, 134, 0.48)';
    c.beginPath();
    c.arc(-2.6, -14.2, 1.1, 0, Math.PI * 2);
    c.arc(2.6, -14.2, 1.1, 0, Math.PI * 2);
    c.fill();
    if (rider.gogglesUp) {
      c.fillStyle = '#1E293B';
      for (const ex of [-1.8, 1.8]) {
        c.beginPath();
        c.arc(ex, -15.8, panicking ? 1.15 : 0.9, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (panicking) {
      c.fillStyle = '#7C2D12';
      c.beginPath();
      c.arc(0, -13.1, 1.35, 0, Math.PI * 2);
      c.fill();
    } else {
      c.strokeStyle = '#7C2D12';
      c.lineWidth = 0.85;
      c.beginPath();
      c.arc(0, -13.8, 1.6, 0.12 * Math.PI, 0.88 * Math.PI);
      c.stroke();
    }

    // 8. Pointed winter hat + goggles
    const pomSw = Math.sin(this.t * (isGliding ? 11 : 8) + rider.phase) * 1.8;
    c.fillStyle = spec.hat;
    c.beginPath();
    c.moveTo(-5.8, -18.4);
    c.lineTo(5.8, -18.4);
    c.quadraticCurveTo(2.0, -24.5, -dSign * (3.2 + pomSw), -27.2);
    c.quadraticCurveTo(-3.6, -24.2, -5.8, -18.4);
    c.closePath();
    c.fill();
    c.fillStyle = spec.trim;
    c.beginPath();
    c.roundRect(-6.2, -19.8, 12.4, 2.4, 1.2);
    c.fill();
    c.beginPath();
    c.arc(-dSign * (3.2 + pomSw), -27.4, 1.75, 0, Math.PI * 2);
    c.fill();

    const gY = rider.gogglesUp ? -20.2 : -15.8;
    c.strokeStyle = '#0F172A';
    c.lineWidth = 1.1;
    c.fillStyle = rider.goggleColor;
    c.beginPath();
    c.roundRect(-4.6, gY - 2.0, 9.2, 3.8, 1.6);
    c.fill();
    c.stroke();
    c.strokeStyle = nightF > 0.45 ? 'rgba(255, 229, 144, 0.92)' : 'rgba(255, 255, 255, 0.85)';
    c.lineWidth = 0.95;
    c.beginPath();
    c.moveTo(-3.1, gY + 0.9);
    c.lineTo(-1.0, gY - 1.2);
    c.moveTo(1.1, gY + 0.9);
    c.lineTo(2.8, gY - 1.0);
    c.stroke();

    c.restore(); // end upper body lean

    // Front ski pole drawn IN FRONT of elf body, planting cleanly on the snow surface!
    if (onGround && !isBoard && chuteOpen <= 0.06) {
      const armSwing = isGliding ? pushCos * 4.4 : 1.0;
      const hxLocal = dSign * (3.6 + armSwing);
      const hyLocal = -6.8 + (isGliding ? Math.max(0, pushSin) * 1.4 : 0);
      const txLocal = dSign * (isGliding ? 3.5 - pushSin * 11.5 : 4.2);
      const tyLocal = 5.4 - (isGliding ? Math.max(0, -pushSin) * 3.0 : 0);
      drawSkiPole(hxLocal, hyLocal, txLocal, tyLocal);
    }

    c.restore();
  }

  private initWeatherAtmosphere() {
    this.weatherClouds = [];
    for (let i = 0; i < 9; i++) {
      const layer = i % 2;
      this.weatherClouds.push({
        x: Math.random() * 1.3 - 0.15,
        y: layer === 0 ? 0.04 + Math.random() * 0.14 : 0.14 + Math.random() * 0.15,
        w: layer === 0 ? 0.24 + Math.random() * 0.18 : 0.18 + Math.random() * 0.15,
        h: layer === 0 ? 0.065 + Math.random() * 0.035 : 0.045 + Math.random() * 0.03,
        spd: (layer === 0 ? 0.008 : 0.015) + Math.random() * 0.008,
        seed: Math.random() * 100,
        layer,
      });
    }
    this.weatherRainDrops = [];
  }

  private updateWeather(dt: number) {
    let targetCloud = 0;
    let targetFog = 0;
    let targetRain = 0;
    let targetStorm = 0;
    if (this.weatherActive) {
      const cov = this.weatherCloudCover / 100;
      switch (this.weatherCondition) {
        case 'clear':
          targetCloud = Math.max(0, cov * 0.25);
          break;
        case 'partly_cloudy':
          targetCloud = Math.max(0.38, cov * 0.72);
          break;
        case 'cloudy':
          targetCloud = Math.max(0.82, cov);
          break;
        case 'fog':
          targetCloud = Math.max(0.68, cov);
          targetFog = 0.92;
          break;
        case 'rain':
          targetCloud = Math.max(0.85, cov);
          targetRain = Math.max(0.32, this.weatherIntensity);
          targetFog = 0.22 * this.weatherIntensity;
          break;
        case 'snow':
          targetCloud = Math.max(0.55, cov * 0.85);
          targetFog = 0.16 * this.weatherIntensity;
          break;
        case 'storm':
          targetCloud = 1.0;
          targetRain = Math.max(0.82, this.weatherIntensity);
          targetStorm = 1.0;
          targetFog = 0.28;
          break;
      }
    }
    const lerpRate = Math.min(1, dt * 1.4);
    this.weatherCloudMix += (targetCloud - this.weatherCloudMix) * lerpRate;
    this.weatherFogMix += (targetFog - this.weatherFogMix) * lerpRate;
    this.weatherRainMix += (targetRain - this.weatherRainMix) * lerpRate;
    this.weatherStormMix += (targetStorm - this.weatherStormMix) * lerpRate;

    if (
      this.weatherCloudMix < 0.01 &&
      this.weatherFogMix < 0.01 &&
      this.weatherRainMix < 0.01 &&
      this.weatherStormMix < 0.01 &&
      this.weatherFlashAlpha < 0.01
    ) {
      return;
    }

    if (this.weatherClouds.length === 0) {
      this.initWeatherAtmosphere();
    }

    const windBoost = 1 + Math.min(2.4, this.weatherWindKmh / 24);
    for (const cl of this.weatherClouds) {
      cl.x += cl.spd * windBoost * dt;
      if (cl.x - cl.w * 0.6 > 1.15) {
        cl.x = -cl.w * 0.65 - 0.05;
      }
    }

    // Raindrops & splashes
    const desiredDrops = this.weatherRainMix > 0.04 ? Math.round(28 + this.weatherRainMix * 112) : 0;
    const d = this.d;
    while (this.weatherRainDrops.length < desiredDrops) {
      this.weatherRainDrops.push({
        x: Math.random() * (this.w + 80 * d) - 40 * d,
        y: Math.random() * this.h,
        len: (11 + Math.random() * 14) * d * (0.75 + this.weatherRainMix * 0.45),
        spd: (380 + Math.random() * 210) * d * (0.82 + this.weatherRainMix * 0.35),
        a: 0.25 + Math.random() * 0.38,
      });
    }
    if (this.weatherRainDrops.length > desiredDrops) {
      this.weatherRainDrops.length = desiredDrops;
    }

    const windDx = (18 + this.weatherWindKmh * 2.2) * d + this.tilt * 110 * d;
    for (let i = 0; i < this.weatherRainDrops.length; i++) {
      const r = this.weatherRainDrops[i];
      r.x += windDx * dt;
      r.y += r.spd * dt;
      const gy = this.h - 4 * d - this.pileAt(Math.max(0, Math.min(this.w, r.x)));
      if (r.y >= gy) {
        if (this.weatherSplashes.length < 48 && Math.random() < 0.42) {
          this.weatherSplashes.push({
            x: r.x,
            y: gy + 1 * d,
            life: 0,
            maxLife: 0.24 + Math.random() * 0.14,
            r: (3.2 + Math.random() * 3.8) * d,
          });
        }
        r.x = Math.random() * (this.w + 120 * d) - 60 * d;
        r.y = -20 * d - Math.random() * 60 * d;
      } else if (r.x > this.w + 60 * d) {
        r.x = -40 * d;
      } else if (r.x < -60 * d) {
        r.x = this.w + 40 * d;
      }
    }

    for (let i = this.weatherSplashes.length - 1; i >= 0; i--) {
      const sp = this.weatherSplashes[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.weatherSplashes.splice(i, 1);
      }
    }

    // Occasional gentle lightning flash during thunderstorms
    if (this.weatherStormMix > 0.35) {
      this.weatherFlashTimer -= dt;
      if (this.weatherFlashTimer <= 0) {
        this.weatherFlashAlpha = 0.45 + Math.random() * 0.35;
        this.weatherFlashForkX = 0.18 + Math.random() * 0.64;
        this.weatherFlashTimer = 4.2 + Math.random() * 6.5;
      }
    }
    if (this.weatherFlashAlpha > 0) {
      this.weatherFlashAlpha = Math.max(0, this.weatherFlashAlpha - dt * 2.4);
    }
  }

  private drawWeatherSky(c: CanvasRenderingContext2D) {
    const cloudMix = this.weatherCloudMix;
    const fogMix = this.weatherFogMix;
    const stormMix = this.weatherStormMix;
    if (cloudMix < 0.01 && fogMix < 0.01 && this.weatherFlashAlpha < 0.01) return;

    const w = this.w;
    const h = this.h;
    const d = this.d;
    const night = this.nightF;

    c.save();

    // Subtle overcast sky wash (cool slate by day, deep moody indigo by night)
    if (cloudMix > 0.02) {
      const washA = cloudMix * (0.14 + stormMix * 0.28 + night * 0.08);
      c.fillStyle = stormMix > 0.25
        ? `rgba(18, 26, 44, ${washA.toFixed(3)})`
        : night > 0.45
          ? `rgba(30, 42, 68, ${washA.toFixed(3)})`
          : `rgba(148, 168, 192, ${washA.toFixed(3)})`;
      c.fillRect(0, 0, w, h * 0.65);
    }

    // Lightning sky flash & soft forked bolt
    if (this.weatherFlashAlpha > 0.02) {
      c.fillStyle = `rgba(218, 236, 255, ${(this.weatherFlashAlpha * 0.42).toFixed(3)})`;
      c.fillRect(0, 0, w, h);
      const fx = this.weatherFlashForkX * w;
      c.strokeStyle = `rgba(240, 249, 255, ${Math.min(1, this.weatherFlashAlpha * 1.35).toFixed(3)})`;
      c.lineWidth = Math.max(1.4, 2.2 * d);
      c.beginPath();
      c.moveTo(fx, h * 0.02);
      c.lineTo(fx - 14 * d, h * 0.14);
      c.lineTo(fx + 10 * d, h * 0.22);
      c.lineTo(fx - 8 * d, h * 0.36);
      c.stroke();
    }

    // Soft layered drifting clouds
    if (cloudMix > 0.02 && this.weatherClouds.length > 0) {
      const baseR = Math.round(235 - night * 170 - stormMix * 75);
      const baseG = Math.round(240 - night * 162 - stormMix * 72);
      const baseB = Math.round(248 - night * 138 - stormMix * 62);
      for (const cl of this.weatherClouds) {
        const cx = cl.x * w;
        const cy = cl.y * h + Math.sin(this.t * 0.35 + cl.seed) * 3 * d;
        const cw = cl.w * w;
        const ch = cl.h * h;
        const alpha = Math.min(0.86, cloudMix * (cl.layer === 0 ? 0.56 : 0.44) + stormMix * 0.16);
        c.fillStyle = `rgba(${Math.max(24, baseR)}, ${Math.max(30, baseG)}, ${Math.max(46, baseB)}, ${alpha.toFixed(3)})`;
        c.beginPath();
        c.ellipse(cx, cy, cw * 0.42, ch * 0.65, 0, 0, Math.PI * 2);
        c.ellipse(cx - cw * 0.24, cy + ch * 0.12, cw * 0.3, ch * 0.5, 0, 0, Math.PI * 2);
        c.ellipse(cx + cw * 0.25, cy + ch * 0.14, cw * 0.31, ch * 0.48, 0, 0, Math.PI * 2);
        c.ellipse(cx - cw * 0.06, cy - ch * 0.24, cw * 0.26, ch * 0.5, 0, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Drifting misty fog bands
    if (fogMix > 0.02) {
      const fogR = Math.round(220 - night * 120);
      const fogG = Math.round(230 - night * 114);
      const fogB = Math.round(242 - night * 98);
      for (let b = 0; b < 3; b++) {
        const by = h * (0.48 + b * 0.16) + Math.sin(this.t * 0.22 + b * 1.9) * 14 * d;
        const bx = ((this.t * (0.015 + b * 0.008) + b * 0.37) % 1.4 - 0.2) * w;
        const g = c.createRadialGradient(bx, by, 10 * d, bx, by, w * 0.55);
        const a = fogMix * (0.24 + b * 0.05);
        g.addColorStop(0, `rgba(${fogR}, ${fogG}, ${fogB}, ${a.toFixed(3)})`);
        g.addColorStop(1, `rgba(${fogR}, ${fogG}, ${fogB}, 0)`);
        c.fillStyle = g;
        c.fillRect(0, by - h * 0.24, w, h * 0.48);
      }
    }

    c.restore();
  }

  private drawWeatherRain(c: CanvasRenderingContext2D) {
    if (this.weatherRainMix < 0.02 && this.weatherSplashes.length === 0) return;
    const d = this.d;
    const windDx = (18 + this.weatherWindKmh * 2.2) * d + this.tilt * 110 * d;
    const slant = windDx * 0.036;
    c.save();
    c.lineCap = 'round';
    if (this.weatherRainDrops.length > 0) {
      const baseColor = this.nightF > 0.45 ? '186, 218, 250' : '216, 234, 252';
      c.lineWidth = Math.max(0.85, 1.15 * d);
      for (let i = 0; i < this.weatherRainDrops.length; i++) {
        const r = this.weatherRainDrops[i];
        c.strokeStyle = `rgba(${baseColor}, ${(r.a * this.weatherRainMix).toFixed(3)})`;
        c.beginPath();
        c.moveTo(r.x, r.y);
        c.lineTo(r.x + slant * 0.9, r.y + r.len);
        c.stroke();
      }
    }
    if (this.weatherSplashes.length > 0) {
      c.lineWidth = Math.max(0.8, 1.0 * d);
      for (let i = 0; i < this.weatherSplashes.length; i++) {
        const sp = this.weatherSplashes[i];
        const p = sp.life / sp.maxLife;
        const a = (1 - p) * 0.5 * this.weatherRainMix;
        const rx = sp.r * (0.4 + p * 1.1);
        c.strokeStyle = `rgba(215, 236, 255, ${a.toFixed(3)})`;
        c.beginPath();
        c.ellipse(sp.x, sp.y, rx, rx * 0.34, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
    c.restore();
  }

  // ==================== FESTIVE EVENTS, NYE COUNTDOWN & SEATED ELVES ====================

  private getEffectiveEventMode(): number {
    if (this.eventMode !== 0) return this.eventMode;
    const now = new Date();
    const m = now.getMonth(); // 0=Jan, 11=Dec
    const day = now.getDate();
    if (this.eventAutoNye && ((m === 11 && day === 31) || (m === 0 && day === 1))) return 2;
    if (m === 11 && day >= 24 && day <= 26) return 3;
    return 1;
  }

  private pickThemedFirework(): { style: FireworkStyle; primary: string; secondary: string } {
    const effMode = this.getEffectiveEventMode();
    if (effMode === 2) {
      // Réveillon / Nouvel An : or champagne, argent diamant, bleu nuit & formes étoilées/saule
      const pals: Array<[string, string]> = [
        ['#FFD700', '#FFF8DC'],
        ['#E2E8F0', '#FFD166'],
        ['#F59E0B', '#FFFFFF'],
        ['#38BDF8', '#FEF3C7'],
        ['#FDE047', '#F472B6'],
      ];
      const styles: FireworkStyle[] = ['star', 'kamuro', 'willow', 'chrysanthemum', 'ring', 'spiral', 'rainbow'];
      const p = pals[Math.floor(Math.random() * pals.length)];
      return { style: styles[Math.floor(Math.random() * styles.length)], primary: p[0], secondary: p[1] };
    }
    if (effMode === 3) {
      // Fête de Noël : rouge Père Noël, vert sapin, or chaud, blanc neige & flocons/étoiles/cœurs
      const pals: Array<[string, string]> = [
        ['#DC2626', '#FEF3C7'],
        ['#16A34A', '#FFD166'],
        ['#FFFFFF', '#EF4444'],
        ['#FFD166', '#22C55E'],
        ['#F43F5E', '#E0F2FE'],
      ];
      const styles: FireworkStyle[] = ['snowflake', 'snowflake', 'star', 'heart', 'willow', 'chrysanthemum', 'ring'];
      const p = pals[Math.floor(Math.random() * pals.length)];
      return { style: styles[Math.floor(Math.random() * styles.length)], primary: p[0], secondary: p[1] };
    }
    if (effMode === 4) {
      // Nuit de gala : violet royal, fuchsia, saphir, or rose & papillons/cœurs/anneaux
      const pals: Array<[string, string]> = [
        ['#A855F7', '#FDE047'],
        ['#EC4899', '#E0F2FE'],
        ['#38BDF8', '#F472B6'],
        ['#2DD4BF', '#C084FC'],
        ['#F59E0B', '#E879F9'],
      ];
      const styles: FireworkStyle[] = ['butterfly', 'heart', 'ring', 'rainbow', 'spiral', 'star', 'kamuro'];
      const p = pals[Math.floor(Math.random() * pals.length)];
      return { style: styles[Math.floor(Math.random() * styles.length)], primary: p[0], secondary: p[1] };
    }
    const pal = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
    return {
      style: FIREWORK_STYLES[Math.floor(Math.random() * FIREWORK_STYLES.length)],
      primary: pal[0],
      secondary: pal[1],
    };
  }

  private getThemedSpectatorOutfit(styleIdx: number, effMode: number): {
    tunic: string;
    belt: string;
    scarf: string;
    hat: string;
    trim: string;
    partyHatColor: string;
    partyStripe: string;
    bowtie: boolean;
  } {
    const base = ELF_SPECS[styleIdx % ELF_SPECS.length];
    if (effMode === 2) {
      // Réveillon / Nouvel An : 12 tenues de soirée uniques (smoking, champagne, velours, satin, argent)
      const nyeList = [
        { tunic: '#1E293B', belt: '#F59E0B', scarf: '#FEF3C7', hat: '#0F172A', trim: '#FFD166', partyHatColor: '#F59E0B', partyStripe: '#FFFBEB', bowtie: true },
        { tunic: '#B45309', belt: '#FEF3C7', scarf: '#1E293B', hat: '#D97706', trim: '#FFFFFF', partyHatColor: '#1E293B', partyStripe: '#FCD34D', bowtie: true },
        { tunic: '#1E3A8A', belt: '#FDE047', scarf: '#E0F2FE', hat: '#172554', trim: '#FDE047', partyHatColor: '#FBBF24', partyStripe: '#FFFFFF', bowtie: true },
        { tunic: '#7F1D1D', belt: '#FCD34D', scarf: '#FEF3C7', hat: '#991B1B', trim: '#FDE68A', partyHatColor: '#E2E8F0', partyStripe: '#F59E0B', bowtie: true },
        { tunic: '#334155', belt: '#E2E8F0', scarf: '#FCD34D', hat: '#1E293B', trim: '#E2E8F0', partyHatColor: '#D97706', partyStripe: '#FEF3C7', bowtie: true },
        { tunic: '#065F46', belt: '#FCD34D', scarf: '#FEF3C7', hat: '#064E3B', trim: '#FDE047', partyHatColor: '#10B981', partyStripe: '#FEF08A', bowtie: true },
        { tunic: '#581C87', belt: '#FDE68A', scarf: '#E2E8F0', hat: '#3B0764', trim: '#FDE047', partyHatColor: '#C084FC', partyStripe: '#FFFFFF', bowtie: true },
        { tunic: '#E2E8F0', belt: '#0F172A', scarf: '#D97706', hat: '#CBD5E1', trim: '#0F172A', partyHatColor: '#0F172A', partyStripe: '#FFD166', bowtie: true },
        { tunic: '#9A3412', belt: '#FDE047', scarf: '#FFEDD5', hat: '#7C2D12', trim: '#FCD34D', partyHatColor: '#FB923C', partyStripe: '#FFFBEB', bowtie: true },
        { tunic: '#0E7490', belt: '#FDE047', scarf: '#CFFAFE', hat: '#155E75', trim: '#FFFFFF', partyHatColor: '#22D3EE', partyStripe: '#0F172A', bowtie: true },
        { tunic: '#4C1D95', belt: '#F9A8D4', scarf: '#FEF3C7', hat: '#2E1065', trim: '#F9A8D4', partyHatColor: '#F472B6', partyStripe: '#FDE047', bowtie: true },
        { tunic: '#27272A', belt: '#FDA4AF', scarf: '#E4E4E7', hat: '#18181B', trim: '#FDA4AF', partyHatColor: '#F43F5E', partyStripe: '#FEF3C7', bowtie: true },
      ];
      return nyeList[styleIdx % nyeList.length];
    }
    if (effMode === 3) {
      // Fête de Noël : 12 tenues uniques (rouge, sapin, crème, pain d'épices, houx, givré)
      const xmasList = [
        { tunic: '#DC2626', belt: '#1E293B', scarf: '#16A34A', hat: '#DC2626', trim: '#FFFFFF', partyHatColor: '#DC2626', partyStripe: '#FFFFFF', bowtie: false },
        { tunic: '#15803D', belt: '#F59E0B', scarf: '#DC2626', hat: '#15803D', trim: '#FEF3C7', partyHatColor: '#16A34A', partyStripe: '#FEF08A', bowtie: false },
        { tunic: '#B91C1C', belt: '#FCD34D', scarf: '#FFFFFF', hat: '#B91C1C', trim: '#FFFFFF', partyHatColor: '#B91C1C', partyStripe: '#FFD166', bowtie: false },
        { tunic: '#166534', belt: '#DC2626', scarf: '#FDE047', hat: '#166534', trim: '#FFFFFF', partyHatColor: '#DC2626', partyStripe: '#16A34A', bowtie: false },
        { tunic: '#991B1B', belt: '#16A34A', scarf: '#FEF3C7', hat: '#DC2626', trim: '#FDE68A', partyHatColor: '#15803D', partyStripe: '#FFFFFF', bowtie: false },
        { tunic: '#047857', belt: '#FFFFFF', scarf: '#EF4444', hat: '#065F46', trim: '#FFFFFF', partyHatColor: '#059669', partyStripe: '#EF4444', bowtie: false },
        { tunic: '#F8FAFC', belt: '#DC2626', scarf: '#16A34A', hat: '#DC2626', trim: '#F1F5F9', partyHatColor: '#EF4444', partyStripe: '#22C55E', bowtie: false },
        { tunic: '#BE123C', belt: '#FDE047', scarf: '#DCFCE7', hat: '#9F1239', trim: '#FFFFFF', partyHatColor: '#E11D48', partyStripe: '#FDE047', bowtie: false },
        { tunic: '#14532D', belt: '#FCD34D', scarf: '#FECACA', hat: '#14532D', trim: '#FDE68A', partyHatColor: '#15803D', partyStripe: '#FCD34D', bowtie: false },
        { tunic: '#92400E', belt: '#FFFFFF', scarf: '#DC2626', hat: '#78350F', trim: '#FEF3C7', partyHatColor: '#B45309', partyStripe: '#FFFFFF', bowtie: false },
        { tunic: '#0F766E', belt: '#DC2626', scarf: '#FFFFFF', hat: '#115E59', trim: '#E2E8F0', partyHatColor: '#14B8A6', partyStripe: '#DC2626', bowtie: false },
        { tunic: '#701A75', belt: '#FCD34D', scarf: '#BBF7D0', hat: '#86198F', trim: '#FFFFFF', partyHatColor: '#DC2626', partyStripe: '#FEF08A', bowtie: false },
      ];
      return xmasList[styleIdx % xmasList.length];
    }
    if (effMode === 4) {
      // Nuit de gala : 12 tenues uniques (violet, fuchsia, saphir, turquoise, indigo, rubis, corail)
      const galaList = [
        { tunic: '#6B21A8', belt: '#FDE047', scarf: '#F9A8D4', hat: '#581C87', trim: '#FDE047', partyHatColor: '#A855F7', partyStripe: '#FDE047', bowtie: true },
        { tunic: '#BE185D', belt: '#FBCFE8', scarf: '#E0F2FE', hat: '#9D174D', trim: '#FFFFFF', partyHatColor: '#EC4899', partyStripe: '#FFFFFF', bowtie: true },
        { tunic: '#0369A1', belt: '#FDE047', scarf: '#BAE6FD', hat: '#0C4A6E', trim: '#E0F2FE', partyHatColor: '#38BDF8', partyStripe: '#F472B6', bowtie: true },
        { tunic: '#0F766E', belt: '#E2E8F0', scarf: '#C4B5FD', hat: '#115E59', trim: '#FDE68A', partyHatColor: '#2DD4BF', partyStripe: '#FFFFFF', bowtie: true },
        { tunic: '#3730A3', belt: '#F472B6', scarf: '#E0E7FF', hat: '#312E81', trim: '#FBCFE8', partyHatColor: '#818CF8', partyStripe: '#FDE047', bowtie: true },
        { tunic: '#9333EA', belt: '#FFFFFF', scarf: '#DDD6FE', hat: '#7E22CE', trim: '#E9D5FF', partyHatColor: '#C084FC', partyStripe: '#38BDF8', bowtie: true },
        { tunic: '#E11D48', belt: '#FDE68A', scarf: '#FFE4E6', hat: '#9F1239', trim: '#FECDD3', partyHatColor: '#FB7185', partyStripe: '#FDE047', bowtie: true },
        { tunic: '#0284C7', belt: '#F472B6', scarf: '#FFFFFF', hat: '#0369A1', trim: '#BAE6FD', partyHatColor: '#0EA5E9', partyStripe: '#FDE68A', bowtie: true },
        { tunic: '#C026D3', belt: '#FDE047', scarf: '#FAE8FF', hat: '#86198F', trim: '#F5D0FE', partyHatColor: '#E879F9', partyStripe: '#FFFFFF', bowtie: true },
        { tunic: '#EA580C', belt: '#FEF3C7', scarf: '#F9A8D4', hat: '#C2410C', trim: '#FED7AA', partyHatColor: '#FB923C', partyStripe: '#F472B6', bowtie: true },
        { tunic: '#0891B2', belt: '#FBCFE8', scarf: '#E0F2FE', hat: '#155E75', trim: '#67E8F9', partyHatColor: '#06B6D4', partyStripe: '#FFFFFF', bowtie: true },
        { tunic: '#4338CA', belt: '#2DD4BF', scarf: '#FDE047', hat: '#312E81', trim: '#C7D2FE', partyHatColor: '#6366F1', partyStripe: '#2DD4BF', bowtie: true },
      ];
      return galaList[styleIdx % galaList.length];
    }
    const extraNormal = [
      { tunic: '#0284C7', belt: '#FEF3C7', scarf: '#F43F5E', hat: '#0369A1', trim: '#FFFFFF', partyHatColor: '#38BDF8', partyStripe: '#FFFFFF', bowtie: false },
      { tunic: '#9F123C', belt: '#6EE7B7', scarf: '#FEF3C7', hat: '#881337', trim: '#FDE68A', partyHatColor: '#F43F5E', partyStripe: '#FDE047', bowtie: false },
    ];
    if (styleIdx >= 10) return extraNormal[(styleIdx - 10) % extraNormal.length];
    const normalPartyColors = ['#F59E0B', '#EF4444', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#14B8A6', '#F97316', '#EAB308', '#6366F1'];
    return {
      tunic: base.tunic,
      belt: base.belt,
      scarf: base.scarf,
      hat: base.hat,
      trim: base.trim,
      partyHatColor: normalPartyColors[styleIdx % normalPartyColors.length],
      partyStripe: '#FEF3C7',
      bowtie: false,
    };
  }

  private spawnNyeSpectators(tightDelay = false) {
    const isNarrow = this.w < 460 * this.d;
    const total = isNarrow ? 8 : 11;
    // Build organic natural clusters (duos/trios snuggled close + solo elves + varied depth)
    const anchors: Array<{ x: number; depthY: number }> = [];
    const clusterCount = isNarrow ? 3 : 4;
    const centers: number[] = [];
    for (let cIdx = 0; cIdx < clusterCount; cIdx++) {
      let cx = 0.11 + Math.random() * 0.78;
      for (let t = 0; t < 12; t++) {
        if (centers.every((other) => Math.abs(other - cx) > 0.16)) break;
        cx = 0.09 + Math.random() * 0.82;
      }
      centers.push(cx);
    }
    // Fill spots: some cozy pairs/trios closely touching, some lonely watchers
    let placed = 0;
    for (const cx of centers) {
      if (placed >= total) break;
      const groupSize = Math.random() < 0.35 ? 1 : Math.random() < 0.65 ? 2 : 3;
      const baseDepth = (Math.random() - 0.35) * 14; // -5 .. +9 px depth offset
      for (let m = 0; m < groupSize && placed < total; m++) {
        const offset = groupSize === 1 ? 0 : (m - (groupSize - 1) * 0.5) * (0.046 + Math.random() * 0.022);
        anchors.push({
          x: Math.max(0.06, Math.min(0.94, cx + offset)),
          depthY: Math.max(-7, Math.min(11, baseDepth + (Math.random() - 0.5) * 4)),
        });
        placed++;
      }
    }
    while (anchors.length < total) {
      anchors.push({
        x: 0.08 + Math.random() * 0.84,
        depthY: (Math.random() - 0.4) * 16,
      });
    }
    // Sort back-to-front by depthY so foreground elves naturally overlap background ones!
    anchors.sort((a, b) => a.depthY - b.depthY);

    // Shuffle 12 unique outfit indices so EVERY elf is dressed differently!
    const stylePool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let i = stylePool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = stylePool[i];
      stylePool[i] = stylePool[j];
      stylePool[j] = tmp;
    }

    const effMode = this.getEffectiveEventMode();
    this.nyeSpectators = anchors.map((pt, i) => {
      const fromLeft = Math.random() < 0.82 ? pt.x < 0.5 : Math.random() < 0.5;
      const startX = fromLeft ? -0.07 - Math.random() * 0.04 : 1.07 + Math.random() * 0.04;
      const dist = Math.abs(pt.x - startX);
      const seat: 'chair' | 'ground' = Math.random() < 0.5 ? 'chair' : 'ground';
      const propRoll = Math.random();
      const prop: 'sparkler' | 'cocoa' | 'cheer' =
        propRoll < 0.38 ? 'sparkler' : propRoll < 0.68 ? 'cocoa' : 'cheer';
      const partyHat = effMode === 3 ? Math.random() < 0.18 : Math.random() < 0.68;
      const depthScale = 0.86 + ((pt.depthY + 7) / 18) * 0.24;
      // Gentle progressive stagger: farther elves leave slightly sooner so everyone arrives comfortably before 0
      const maxDelay = tightDelay ? (dist > 0.45 ? 4.5 : 9.5) : 7.0;
      return {
        xRatio: startX,
        targetXRatio: pt.x,
        depthY: pt.depthY,
        seat,
        state: 'waiting',
        startDelay: Math.random() * maxDelay,
        walkSpeed: 0.055 + Math.random() * 0.032,
        walkPhase: Math.random() * Math.PI * 2,
        seatBlend: 0,
        style: stylePool[i % stylePool.length],
        partyHat,
        prop,
        dir: pt.x < 0.5 ? 1 : -1,
        walkDir: fromLeft ? 1 : -1,
        phase: Math.random() * Math.PI * 2,
        appear: 1,
        scale: depthScale,
        stepPuffCd: Math.random() * 0.2,
      };
    });
  }

  private startNyeShow(isMidnightAuto: boolean) {
    this.nyePhase = 'countdown';
    this.nyeTimer = 30.0;
    this.nyeLastSec = 30;
    this.nyeShowDuration = isMidnightAuto ? 75 : 28;
    this.nyeSalvoTimer = 0.2;
    this.nyeBannerTimer = 0;
    this.nyeCheerTimer = 0;
    this.nyeLeaveTimer = -1;
    this.nyeDismissed = false;
    this.spawnNyeSpectators(true);
  }

  private launchShowFirework(startX: number, targetYRatio: number) {
    const d = this.d;
    const themedFw = this.pickThemedFirework();
    const startY = Math.max(this.h * 0.72, this.h - 14 * d - this.pileAt(startX));
    const targetY = Math.max(46 * d, Math.min(this.h * 0.48, this.h * targetYRatio));
    const targetX = Math.max(36 * d, Math.min(this.w - 36 * d, startX + (Math.random() - 0.5) * 90 * d));
    const flightTime = 0.55 + Math.random() * 0.25;
    const gRocket = 240 * d;
    const vx0 = (targetX - startX) / flightTime;
    const vy0 = (targetY - startY - 0.5 * gRocket * flightTime * flightTime) / flightTime;
    this.fireworkRockets.push({
      x: startX,
      y: startY,
      vx: vx0,
      vy: vy0,
      gravity: gRocket,
      trail: [{ x: startX, y: startY }],
      trailAcc: 0,
      color: themedFw.primary,
      secondaryColor: themedFw.secondary,
      style: themedFw.style,
      life: 0,
      flightTime,
      smokeAcc: 0,
      sparkAcc: 0,
    });
    this.audio.playFireworkLaunch();
    this.nyeCheerTimer = 1.6;
  }

  private spawnNyeConfettiBurst(count: number) {
    const effMode = this.getEffectiveEventMode();
    const palette =
      effMode === 3
        ? ['#DC2626', '#16A34A', '#FFD166', '#FFFFFF', '#FDE68A']
        : effMode === 4
          ? ['#A855F7', '#EC4899', '#38BDF8', '#FDE047', '#FFFFFF']
          : ['#FFD166', '#FFF8DC', '#E2E8F0', '#F59E0B', '#38BDF8', '#FFFFFF'];
    const cap = this.batterySaverActive ? Math.floor(count * 0.5) : count;
    for (let i = 0; i < cap; i++) {
      this.nyeConfetti.push({
        x: Math.random() * this.w,
        y: -10 * this.d - Math.random() * this.h * 0.25,
        vx: (Math.random() - 0.5) * 58 * this.d,
        vy: (36 + Math.random() * 68) * this.d,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7,
        color: palette[i % palette.length],
        size: (3 + Math.random() * 3.5) * this.d,
        life: 0,
        maxLife: 4.5 + Math.random() * 3.5,
      });
    }
  }

  private updateFestiveEvents(dt: number) {
    if (this.w === 0 || this.h === 0) return;

    // Auto-trigger real New Year's Eve countdown on Dec 31 at 23:59:30
    if (this.eventAutoNye && this.nyePhase === 'idle' && this.nyeLeaveTimer < 0) {
      const now = new Date();
      if (
        now.getMonth() === 11 &&
        now.getDate() === 31 &&
        now.getHours() === 23 &&
        now.getMinutes() === 59 &&
        now.getSeconds() >= 30 &&
        this.nyeAutoFiredYear !== now.getFullYear()
      ) {
        this.nyeAutoFiredYear = now.getFullYear();
        this.startNyeShow(true);
      }
    }

    if (this.nyeCheerTimer > 0) this.nyeCheerTimer = Math.max(0, this.nyeCheerTimer - dt);
    if (this.nyeBannerTimer > 0) this.nyeBannerTimer = Math.max(0, this.nyeBannerTimer - dt);

    // Post-show 2-second grace delay before all elves stand up and leave together
    if (this.nyeLeaveTimer > 0) {
      this.nyeLeaveTimer -= dt;
      if (this.nyeLeaveTimer <= 0) {
        this.nyeLeaveTimer = -1;
        this.nyeDismissed = true;
        for (const s of this.nyeSpectators) {
          if (s.state === 'waiting') {
            s.state = 'leaving';
            s.seatBlend = 0;
            s.xRatio = s.xRatio < 0.5 ? -0.15 : 1.15;
          } else {
            s.state = 'leaving';
            s.walkDir = s.xRatio < 0.5 ? -1 : 1;
          }
        }
      }
    }

    // Only keep spectator elves during an active countdown/show, the 2s post-show pause,
    // or ambient firework modes (NYE=2 / Gala=4) before dismissal — never in Christmas (3) with no fireworks!
    const effMode = this.getEffectiveEventMode();
    const keepSpectators =
      this.nyePhase !== 'idle' ||
      this.nyeLeaveTimer > 0 ||
      (!this.nyeDismissed && (effMode === 2 || effMode === 4));
    if (keepSpectators && this.nyeSpectators.length === 0) {
      this.spawnNyeSpectators(false);
    }
    const isHurry = this.nyePhase === 'countdown' && this.nyeTimer > 25;
    for (let i = this.nyeSpectators.length - 1; i >= 0; i--) {
      const s = this.nyeSpectators[i];
      if (!keepSpectators && s.state !== 'leaving') {
        if (s.state === 'waiting') {
          this.nyeSpectators.splice(i, 1);
          continue;
        }
        s.state = 'leaving';
        s.walkDir = s.xRatio < 0.5 ? -1 : 1;
      }
      if (s.state === 'waiting') {
        s.startDelay -= dt;
        if (s.startDelay <= 0) {
          s.state = 'walking';
        }
      } else if (s.state === 'walking') {
        const diff = s.targetXRatio - s.xRatio;
        const speedMult = isHurry ? 1.65 : 1.0;
        const step = s.walkSpeed * speedMult * dt;
        s.walkPhase += dt * (isHurry ? 10.5 + s.walkSpeed * 22 : 6.2 + s.walkSpeed * 12);
        s.walkDir = diff >= 0 ? 1 : -1;
        // Soft snow puffs at walking boots
        if (!this.batterySaverActive) {
          s.stepPuffCd -= dt;
          if (s.stepPuffCd <= 0 && s.xRatio > 0.01 && s.xRatio < 0.99 && this.chairSnowDrops.length < 70) {
            s.stepPuffCd = isHurry ? 0.16 + Math.random() * 0.1 : 0.28 + Math.random() * 0.16;
            const sx = s.xRatio * this.w;
            const sy = this.h - 4 * this.d - this.pileAt(sx) + s.depthY * this.d;
            this.chairSnowDrops.push({
              x: sx,
              y: sy,
              vx: -s.walkDir * (14 + Math.random() * 14) * this.d,
              vy: -(16 + Math.random() * 16) * this.d,
              r: (1.0 + Math.random() * 1.1) * this.d,
              life: 0,
              maxLife: 0.34,
            });
          }
        }
        if (Math.abs(diff) <= step) {
          s.xRatio = s.targetXRatio;
          s.state = 'seated';
        } else {
          s.xRatio += Math.sign(diff) * step;
        }
      } else if (s.state === 'seated') {
        s.seatBlend = Math.min(1, s.seatBlend + dt * 2.2);
      } else if (s.state === 'leaving') {
        if (s.seatBlend > 0) {
          s.seatBlend = Math.max(0, s.seatBlend - dt * 2.8);
        } else {
          const dir = s.walkDir === 0 ? (s.xRatio < 0.5 ? -1 : 1) : Math.sign(s.walkDir);
          s.walkDir = dir;
          s.walkPhase += dt * 7.2;
          s.xRatio += dir * (Math.max(0.06, s.walkSpeed) * 1.25) * dt;
          if (s.xRatio < -0.12 || s.xRatio > 1.12) {
            this.nyeSpectators.splice(i, 1);
          }
        }
      }
    }

    if (this.nyePhase === 'countdown') {
      this.nyeTimer -= dt;
      const secLeft = Math.ceil(this.nyeTimer);
      if (secLeft < this.nyeLastSec && secLeft >= 1) {
        this.nyeLastSec = secLeft;
        this.nyeCheerTimer = 0.7;
      }
      if (this.nyeTimer <= 0) {
        this.nyePhase = 'show';
        this.nyeTimer = this.nyeShowDuration;
        this.nyeBannerTimer = 6.5;
        this.nyeSalvoTimer = 0.05;
        this.spawnNyeConfettiBurst(90);
        // Opening grand salvo
        this.launchShowFirework(this.w * 0.25, 0.20);
        this.launchShowFirework(this.w * 0.50, 0.14);
        this.launchShowFirework(this.w * 0.75, 0.20);
      }
    } else if (this.nyePhase === 'show') {
      this.nyeTimer -= dt;
      this.nyeSalvoTimer -= dt;
      if (this.nyeSalvoTimer <= 0) {
        const isSaver = this.batterySaverActive;
        const count = isSaver ? 1 : this.nyeTimer < 6 ? 3 : Math.random() < 0.55 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const lx = (0.14 + Math.random() * 0.72) * this.w;
          const ly = 0.12 + Math.random() * 0.24;
          this.launchShowFirework(lx, ly);
        }
        if (Math.random() < 0.35) this.spawnNyeConfettiBurst(20);
        this.nyeSalvoTimer = isSaver ? 1.55 : this.nyeTimer < 6 ? 0.58 : 0.78 + Math.random() * 0.65;
      }
      if (this.nyeTimer <= 0) {
        this.nyePhase = 'idle';
        this.nyeLeaveTimer = 2.0;
      }
    } else if (effMode === 2 || effMode === 4) {
      // Gentle rhythmic fireworks in one-click NYE or Gala mode
      this.galaFireworkTimer -= dt;
      if (this.galaFireworkTimer <= 0) {
        const lx = (0.16 + Math.random() * 0.68) * this.w;
        const ly = 0.13 + Math.random() * 0.22;
        this.launchShowFirework(lx, ly);
        if (!this.batterySaverActive && Math.random() < 0.4) {
          this.launchShowFirework((0.16 + Math.random() * 0.68) * this.w, 0.16 + Math.random() * 0.2);
        }
        this.galaFireworkTimer = this.batterySaverActive ? 5.2 : effMode === 2 ? 2.6 + Math.random() * 2.0 : 3.4 + Math.random() * 2.4;
      }
    }

    // Update falling confetti
    for (let i = this.nyeConfetti.length - 1; i >= 0; i--) {
      const cf = this.nyeConfetti[i];
      cf.life += dt;
      cf.x += (cf.vx + Math.sin(this.t * 3.2 + i) * 20 * this.d) * dt;
      cf.y += cf.vy * dt;
      cf.rot += cf.vrot * dt;
      if (cf.life >= cf.maxLife || cf.y > this.h + 16 * this.d) {
        this.nyeConfetti.splice(i, 1);
      }
    }
  }

  private drawFestiveGarland(c: CanvasRenderingContext2D) {
    const effMode = this.getEffectiveEventMode();
    const showGarland =
      this.nyePhase !== 'idle' ||
      this.nyeLeaveTimer > 0 ||
      this.nyeSpectators.length > 0 ||
      (!this.nyeDismissed && (this.eventMode === 2 || this.eventMode === 3 || this.eventMode === 4));
    if (!showGarland) return;
    const d = this.d;
    const colors =
      effMode === 3
        ? ['#EF4444', '#FBBF24', '#22C55E', '#FFFBEB']
        : ['#FFD166', '#FFFFFF', '#60D5FF', '#F9A8D4'];
    const span = Math.min(this.w * 0.46, 260 * d);
    const bulbs = this.batterySaverActive ? 7 : 10;

    c.save();
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : this.w;
      const x1 = side < 0 ? span : this.w - span;
      const y0 = 6 * d;
      const y1 = 2 * d;
      const cx = (x0 + x1) * 0.5;
      const cy = 44 * d;

      c.strokeStyle = 'rgba(20, 32, 34, 0.72)';
      c.lineWidth = 1.6 * d;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo(cx, cy, x1, y1);
      c.stroke();

      for (let i = 1; i < bulbs; i++) {
        const u = i / bulbs;
        const bx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1;
        const by = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
        const tw = 0.55 + 0.45 * Math.sin(this.t * 3.8 + i * 1.4 + side);
        const col = colors[i % colors.length];
        if (!this.batterySaverActive) {
          c.fillStyle = col;
          c.globalAlpha = 0.28 * tw;
          c.beginPath();
          c.arc(bx, by + 2.5 * d, 7.5 * d, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 0.78 + 0.22 * tw;
        c.fillStyle = col;
        c.beginPath();
        c.arc(bx, by + 2.5 * d, 2.7 * d, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }

  private drawNyeSpectators(c: CanvasRenderingContext2D) {
    if (this.nyeSpectators.length === 0) return;
    const d = this.d;
    const effMode = this.getEffectiveEventMode();
    const cheering = this.nyeCheerTimer > 0 || this.nyePhase === 'show';

    c.save();
    for (const s of this.nyeSpectators) {
      if (s.state === 'waiting') continue;
      if (s.xRatio < -0.09 || s.xRatio > 1.09) continue;

      const outfit = this.getThemedSpectatorOutfit(s.style, effMode);
      const px = s.xRatio * this.w;
      const groundY = this.h - 4 * d - this.pileAt(px) + s.depthY * d;
      const sc = s.scale * Math.max(0.74, Math.min(1.26, this.elfScale)) * d;
      const isWalking = s.state === 'walking' || (s.state === 'leaving' && s.seatBlend <= 0.05);
      const isHurry = isWalking && s.state === 'walking' && this.nyePhase === 'countdown' && this.nyeTimer > 25;
      const faceDir = isWalking ? s.walkDir : s.dir;
      const seatT = s.seatBlend; // 0 = standing/walking, 1 = comfortably seated
      const walkBob = isWalking ? Math.abs(Math.sin(s.walkPhase)) * (isHurry ? 3.2 : 1.6) : 0;
      const cheerBob = seatT > 0.7 ? Math.abs(Math.sin(this.t * (cheering ? 7.5 : 2.6) + s.phase)) * (cheering ? 2.4 : 0.7) : 0;

      c.save();
      c.translate(px, groundY);
      c.scale(sc, sc);

      // Soft contact shadow on snow
      c.fillStyle = 'rgba(15, 23, 42, 0.28)';
      c.beginPath();
      c.ellipse(0, 1.5, s.seat === 'chair' && seatT > 0.2 ? 11.5 : 9.2, 3.1, 0, 0, Math.PI * 2);
      c.fill();

      // Folding wooden alpine chair unfolds cleanly as the elf sits down!
      let seatOffsetY = 0;
      if (s.seat === 'chair' && seatT > 0.04) {
        c.save();
        c.globalAlpha = Math.min(1, seatT * 1.4);
        c.scale(0.55 + 0.45 * seatT, 0.65 + 0.35 * seatT);
        c.strokeStyle = '#78350F';
        c.lineWidth = 2.2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-8, 1);
        c.lineTo(7, -11);
        c.moveTo(8, 1);
        c.lineTo(-7, -11);
        c.moveTo(-faceDir * 7.5, -11);
        c.lineTo(-faceDir * 9.5, -24);
        c.stroke();
        c.fillStyle = effMode === 2 ? '#1E293B' : effMode === 4 ? '#581C87' : '#991B1B';
        c.beginPath();
        c.roundRect(-faceDir * 10.5 - 2.5, -24.5, 5, 8, 1.5);
        c.fill();
        c.strokeStyle = '#FCD34D';
        c.lineWidth = 0.8;
        c.stroke();
        c.fillStyle = '#92400E';
        c.beginPath();
        c.roundRect(-9.5, -12, 19, 3.2, 1.2);
        c.fill();
        c.fillStyle = effMode === 2 ? '#D97706' : effMode === 4 ? '#A855F7' : '#B91C1C';
        c.beginPath();
        c.roundRect(-8.5, -13.6, 17, 2.4, 1);
        c.fill();
        c.restore();
        seatOffsetY = -11.5 * seatT;
      } else if (s.seat === 'ground' && seatT > 0.2) {
        seatOffsetY = 2.0 * seatT;
      }

      // Legs & cozy boots (walking stride OR seated dangle/outstretched)
      const standHipY = -10.5;
      const bodyOffsetY = seatOffsetY + standHipY * (1 - seatT) - walkBob - cheerBob * 0.45;
      c.save();
      c.translate(0, bodyOffsetY);
      if (isHurry) c.rotate(faceDir * 0.10);
      c.strokeStyle = '#1E293B';
      c.lineWidth = 3.8;
      c.lineCap = 'round';
      if (isWalking) {
        const stride = Math.sin(s.walkPhase) * (isHurry ? 5.8 : 3.8);
        c.beginPath();
        c.moveTo(-1.5, -1);
        c.lineTo(-stride, 9.2);
        c.moveTo(1.5, -1);
        c.lineTo(stride, 9.2);
        c.stroke();
        c.fillStyle = '#451A03';
        c.beginPath();
        c.ellipse(-stride + faceDir * 1.4, 10.0, 3.2, 2.0, 0, 0, Math.PI * 2);
        c.ellipse(stride + faceDir * 1.4, 10.0, 3.2, 2.0, 0, 0, Math.PI * 2);
        c.fill();
      } else if (s.seat === 'chair') {
        const kick = Math.sin(this.t * (cheering ? 8 : 3) + s.phase) * (cheering ? 2.2 : 0.7);
        c.beginPath();
        c.moveTo(-3.2, 0);
        c.lineTo(faceDir * 5 + kick * 0.4, 8.2);
        c.moveTo(3.2, -0.5);
        c.lineTo(faceDir * 7 - kick * 0.4, 8.5);
        c.stroke();
        c.fillStyle = '#451A03';
        c.beginPath();
        c.ellipse(faceDir * 5.8 + kick * 0.4, 8.8, 3.2, 2.1, 0, 0, Math.PI * 2);
        c.ellipse(faceDir * 7.8 - kick * 0.4, 9.1, 3.2, 2.1, 0, 0, Math.PI * 2);
        c.fill();
      } else {
        c.beginPath();
        c.moveTo(-3, -2.5);
        c.lineTo(faceDir * 8.5, -1.6);
        c.moveTo(3, -2.5);
        c.lineTo(faceDir * 10.5, -0.8);
        c.stroke();
        c.fillStyle = '#451A03';
        c.beginPath();
        c.ellipse(faceDir * 9.2, -2.2, 2.8, 3.4, faceDir * 0.3, 0, Math.PI * 2);
        c.ellipse(faceDir * 11.4, -1.3, 2.8, 3.4, faceDir * 0.3, 0, Math.PI * 2);
        c.fill();
      }

      // Themed torso + belt + scarf + optional golden bow tie
      c.fillStyle = outfit.tunic;
      c.beginPath();
      c.roundRect(-6.8, -14.5, 13.6, 13.5, 4.5);
      c.fill();
      c.fillStyle = outfit.belt;
      c.fillRect(-6.6, -6.5, 13.2, 2.2);
      c.fillStyle = outfit.scarf;
      c.beginPath();
      c.roundRect(-5.8, -15.8, 11.6, 3.2, 1.5);
      c.fill();
      if (outfit.bowtie) {
        c.fillStyle = '#FCD34D';
        c.beginPath();
        c.moveTo(0, -12.6);
        c.lineTo(-2.8, -14.0);
        c.lineTo(-2.8, -11.2);
        c.closePath();
        c.moveTo(0, -12.6);
        c.lineTo(2.8, -14.0);
        c.lineTo(2.8, -11.2);
        c.closePath();
        c.fill();
      }

      // Arms (swinging while walking, OR festive prop while seated!)
      if (isWalking) {
        const armSw = Math.sin(s.walkPhase) * (isHurry ? 5.4 : 3.0);
        c.strokeStyle = outfit.tunic;
        c.lineWidth = 2.8;
        c.beginPath();
        c.moveTo(-4.8, -12.2);
        c.lineTo(-4.8 + armSw, -5.2);
        c.moveTo(4.8, -12.2);
        c.lineTo(4.8 - armSw, -5.2);
        c.stroke();
        c.fillStyle = outfit.belt;
        c.beginPath();
        c.arc(-4.8 + armSw, -4.8, 1.7, 0, Math.PI * 2);
        c.arc(4.8 - armSw, -4.8, 1.7, 0, Math.PI * 2);
        c.fill();
      } else {
        const armWave = Math.sin(this.t * (cheering ? 12 : 4) + s.phase) * 0.28;
        if (s.prop === 'sparkler') {
          const hx = faceDir * 9.8;
          const hy = -22.5 + Math.sin(this.t * 6 + s.phase) * 2.2;
          c.strokeStyle = outfit.tunic;
          c.lineWidth = 3.0;
          c.beginPath();
          c.moveTo(faceDir * 5.2, -13);
          c.lineTo(hx, hy + 5.5);
          c.stroke();
          c.strokeStyle = '#94A3B8';
          c.lineWidth = 1.0;
          c.beginPath();
          c.moveTo(hx, hy + 5.5);
          c.lineTo(hx + faceDir * 2.5, hy - 3.5);
          c.stroke();
          const sx = hx + faceDir * 2.5;
          const sy = hy - 3.5;
          const sr = 2.6 + Math.sin(this.t * 28 + s.phase) * 1.1;
          c.fillStyle = '#FEF08A';
          c.beginPath();
          c.arc(sx, sy, sr, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#FFFFFF';
          c.lineWidth = 0.9;
          for (let r = 0; r < 6; r++) {
            const ang = this.t * 6 + (r * Math.PI) / 3;
            c.beginPath();
            c.moveTo(sx, sy);
            c.lineTo(sx + Math.cos(ang) * (sr + 2.8), sy + Math.sin(ang) * (sr + 2.8));
            c.stroke();
          }
        } else if (s.prop === 'cocoa') {
          c.strokeStyle = outfit.tunic;
          c.lineWidth = 2.8;
          c.beginPath();
          c.moveTo(-4.8, -12.5);
          c.lineTo(faceDir * 1.2, -10.2);
          c.moveTo(4.8, -12.5);
          c.lineTo(faceDir * 3.8, -10.2);
          c.stroke();
          c.fillStyle = effMode === 2 ? '#D97706' : effMode === 4 ? '#9333EA' : '#DC2626';
          c.beginPath();
          c.roundRect(faceDir * 2.2 - 2.3, -13.2, 4.6, 4.8, 0.9);
          c.fill();
          c.fillStyle = '#FFFFFF';
          c.fillRect(faceDir * 2.2 - 1.9, -13.6, 3.8, 1.1);
        } else {
          c.strokeStyle = outfit.tunic;
          c.lineWidth = 2.8;
          c.beginPath();
          c.moveTo(-5.2, -13.2);
          c.lineTo(-8.5, -21 - (cheering ? 2.5 : 0) + armWave * 6);
          c.moveTo(5.2, -13.2);
          c.lineTo(8.5, -21 - (cheering ? 2.5 : 0) - armWave * 6);
          c.stroke();
          c.fillStyle = outfit.belt;
          c.beginPath();
          c.arc(-8.5, -21.5 - (cheering ? 2.5 : 0) + armWave * 6, 1.9, 0, Math.PI * 2);
          c.arc(8.5, -21.5 - (cheering ? 2.5 : 0) - armWave * 6, 1.9, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Head tilted upward when seated watching fireworks, level when walking in
      c.save();
      c.translate(0, -19.8);
      c.rotate(isWalking ? faceDir * 0.04 : -faceDir * 0.22);
      c.fillStyle = ELF_SPECS[s.style % ELF_SPECS.length].skin;
      c.beginPath();
      c.arc(0, 0, 5.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(244, 114, 134, 0.5)';
      c.beginPath();
      c.arc(-2.6, 1.2, 1.1, 0, Math.PI * 2);
      c.arc(2.6, 1.2, 1.1, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0F172A';
      c.beginPath();
      c.arc(isWalking ? faceDir * 1.4 - 1.2 : -1.8, isWalking ? -0.4 : -1.5, 0.9, 0, Math.PI * 2);
      c.arc(isWalking ? faceDir * 1.4 + 1.2 : 1.8, isWalking ? -0.4 : -1.5, 0.9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#7C2D12';
      c.beginPath();
      c.arc(0, 1.6, !isWalking && cheering ? 1.4 : 1.0, 0, Math.PI * 2);
      c.fill();

      // Themed hat (party cone hat OR classic elf hat)
      if (s.partyHat) {
        c.fillStyle = outfit.partyHatColor;
        c.beginPath();
        c.moveTo(-5.2, -3.5);
        c.lineTo(5.2, -3.5);
        c.lineTo(0, -15.5);
        c.closePath();
        c.fill();
        c.strokeStyle = outfit.partyStripe;
        c.lineWidth = 1.0;
        c.beginPath();
        c.moveTo(-3.4, -7.2);
        c.lineTo(3.4, -7.2);
        c.moveTo(-1.8, -11.2);
        c.lineTo(1.8, -11.2);
        c.stroke();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.arc(0, -16, 1.9, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = outfit.hat;
        c.beginPath();
        c.moveTo(-5.6, -3.5);
        c.lineTo(5.6, -3.5);
        c.quadraticCurveTo(1.5, -10.5, -faceDir * 3.8, -13.2);
        c.quadraticCurveTo(-3.5, -9.5, -5.6, -3.5);
        c.closePath();
        c.fill();
        c.fillStyle = outfit.trim;
        c.beginPath();
        c.roundRect(-6, -4.6, 12, 2.3, 1.1);
        c.fill();
        c.beginPath();
        c.arc(-faceDir * 3.8, -13.4, 1.7, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      c.restore();
      c.restore();
    }
    c.restore();
  }

  private drawNyeOverlay(c: CanvasRenderingContext2D) {
    const d = this.d;

    // Falling golden confetti
    if (this.nyeConfetti.length > 0) {
      c.save();
      for (const cf of this.nyeConfetti) {
        const a = Math.max(0, 1 - cf.life / cf.maxLife);
        c.save();
        c.globalAlpha = a * 0.92;
        c.translate(cf.x, cf.y);
        c.rotate(cf.rot);
        c.fillStyle = cf.color;
        c.fillRect(-cf.size * 0.5, -cf.size * 0.25, cf.size, cf.size * 0.5);
        c.restore();
      }
      c.restore();
    }

    // Countdown number (30 .. 1)
    if (this.nyePhase === 'countdown') {
      const sec = Math.max(1, Math.ceil(this.nyeTimer));
      const frac = this.nyeTimer - Math.floor(this.nyeTimer);
      const pop = 1 + Math.pow(frac, 2.2) * 0.24;
      const cx = this.w * 0.5;
      const cy = this.h * 0.30;

      c.save();
      c.translate(cx, cy);
      c.scale(pop, pop);

      const g = c.createRadialGradient(0, 0, 8 * d, 0, 0, 68 * d);
      g.addColorStop(0, 'rgba(255, 224, 120, 0.38)');
      g.addColorStop(1, 'rgba(255, 224, 120, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 68 * d, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = 'rgba(255, 217, 125, 0.72)';
      c.lineWidth = 3 * d;
      c.beginPath();
      c.arc(0, 0, 46 * d, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
      c.stroke();

      c.font = `800 ${Math.round((sec >= 10 ? 44 : 52) * d)}px system-ui, -apple-system, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#FFF8DC';
      c.shadowColor = 'rgba(245, 158, 11, 0.85)';
      c.shadowBlur = 18 * d;
      c.fillText(String(sec), 0, 2 * d);
      c.restore();
    } else if (this.nyeBannerTimer > 0) {
      const fade = Math.min(1, this.nyeBannerTimer / 1.2);
      const cx = this.w * 0.5;
      const cy = this.h * 0.28;
      const year = new Date().getFullYear();

      c.save();
      c.globalAlpha = fade;
      c.translate(cx, cy);
      const pulse = 1 + Math.sin(this.t * 5) * 0.04;
      c.scale(pulse, pulse);
      c.font = `800 ${Math.round(Math.min(44 * d, this.w * 0.095))}px system-ui, -apple-system, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(245, 158, 11, 0.9)';
      c.shadowBlur = 22 * d;
      c.fillStyle = '#FFE39A';
      c.fillText('Bonne Année !', 0, -10 * d);
      c.font = `700 ${Math.round(Math.min(26 * d, this.w * 0.06))}px system-ui, -apple-system, sans-serif`;
      c.fillStyle = '#FFFFFF';
      c.fillText(`${year}`, 0, 22 * d);
      c.restore();
    }
  }
}
