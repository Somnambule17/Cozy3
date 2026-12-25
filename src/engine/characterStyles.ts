import { lerpColor, multiplyRgb, parseHex, RGB, rgbCss } from './scenes';

export interface BellSnowDot {
  x: number;
  y: number;
  r: number;
}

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

export function drawElfBoot(
  c: CanvasRenderingContext2D,
  hipX: number,
  stride: number,
  lift: number,
  bootColor: string,
  shade: boolean,
  hipDrop = 0,
  kneeForward = 0,
  hasSkates = false
) {
  const footX = hipX + stride;
  const footY = -lift - (hasSkates ? 2.6 : 0);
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

  // Realistic contoured ice-skate blade with heel/sole plate, crisscross lacing & toe pick
  if (hasSkates) {
    // Crisscross boot laces on instep
    c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    c.lineWidth = 0.55;
    c.beginPath();
    c.moveTo(footX + 1.0, footY - 5.2);
    c.lineTo(footX + 2.8, footY - 4.1);
    c.moveTo(footX + 2.8, footY - 5.2);
    c.lineTo(footX + 1.0, footY - 4.1);
    c.moveTo(footX + 1.4, footY - 3.6);
    c.lineTo(footX + 3.2, footY - 2.6);
    c.stroke();

    // Sole plate & twin sleek sculpted chrome stanchions
    c.fillStyle = shade ? '#6E7F93' : '#8A9EB3';
    c.fillRect(footX - 3.4, footY - 0.5, 7.6, 1.0);
    c.strokeStyle = shade ? '#8A9AB0' : '#B7C8DB';
    c.lineWidth = 1.25;
    c.beginPath();
    c.moveTo(footX - 2.4, footY + 0.3);
    c.lineTo(footX - 2.6, footY + 2.5);
    c.moveTo(footX + 2.6, footY + 0.3);
    c.lineTo(footX + 2.9, footY + 2.5);
    c.stroke();

    // Longer rockered forged steel blade with curved front toe-pick
    c.strokeStyle = shade ? '#9DB2C8' : '#CFE2F5';
    c.lineWidth = 1.65;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(footX - 6.0, footY + 2.25);
    c.quadraticCurveTo(footX + 0.4, footY + 2.95, footX + 7.2, footY + 2.35);
    c.quadraticCurveTo(footX + 9.4, footY + 2.0, footX + 10.1, footY + 0.4);
    c.stroke();

    // Razor-sharp gleaming edge reflection
    c.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    c.lineWidth = 0.72;
    c.beginPath();
    c.moveTo(footX - 5.2, footY + 2.05);
    c.quadraticCurveTo(footX + 0.6, footY + 2.6, footX + 6.8, footY + 2.1);
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(footX + 9.7, footY + 0.95, 0.55, 0, Math.PI * 2);
    c.fill();
  }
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
    drilling?: boolean;
    drillPhase?: number;
    drillReach?: number; // target horizontal reach in local elf units
    skates?: boolean;
    skating?: boolean;
    skatePose?: 'glide' | 'spin' | 'brake' | 'fall' | 'lace';
    sledPose?: 'none' | 'seat' | 'pull' | 'leap' | 'rideBack';
    sledCheer?: boolean;
    skiing?: boolean;
    skiPose?: 'stride' | 'tuck' | 'jump' | 'brake';
    polePhase?: number;
    crouch?: number; // 0..1 hip squat & knee flexion
    lean?: number; // 0..1 forward torso lean
    lookY?: number; // -1 upward .. 1 downward gaze
    lookX?: number; // -1 backward .. 1 forward gaze in elf-local space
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
    drilling = false,
    drillPhase = 0,
    drillReach = 15,
    skates = false,
    skating = false,
    skatePose = 'glide',
    sledPose = 'none',
    sledCheer = false,
    skiing = false,
    skiPose = 'stride',
    polePhase = 0,
    crouch = 0,
    lean = 0,
    lookY = 0,
    lookX,
    holdBall = 0,
    snowHands = 0,
    blink = 0,
    breathAlpha = 0,
    nightF = 0,
    t = 0,
  } = opts;

  const isSeatedSled = sledPose === 'seat' || sledPose === 'rideBack';
  const isPullingSled = sledPose === 'pull';
  const isLeapingSled = sledPose === 'leap';
  const isSkiStride = skiing && skiPose === 'stride';
  const isSkiTuck = skiing && skiPose === 'tuck';
  const isSkiJump = skiing && skiPose === 'jump';
  const isSkiBrake = skiing && skiPose === 'brake';
  const isSkateGlide = skating && skatePose === 'glide';
  const isSkateSpin = skating && skatePose === 'spin';
  const isSkateBrake = skating && skatePose === 'brake';
  const isSkateFall = skating && skatePose === 'fall';
  const skateStroke = isSkateGlide ? Math.sin(stridePhase) : 0;
  const skatePushWave = isSkateGlide ? Math.max(0, -Math.cos(stridePhase)) : 0;
  const bobY = isSeatedSled
    ? 0
    : isSkiTuck
      ? Math.sin(t * 22) * 0.4
      : isSkiStride
        ? Math.abs(Math.sin(polePhase)) * 1.15
        : isSkateGlide
          ? Math.abs(skateStroke) * 1.1 + skatePushWave * 0.9
          : isSkateSpin
            ? 1.9 + Math.sin(t * 14) * 0.4
            : running
              ? Math.abs(Math.sin(stridePhase)) * 2.4
              : pushing
                ? Math.abs(Math.sin(stridePhase)) * 1.4
                : 0;
  const pomBounce =
    (isSkiTuck || isSeatedSled
      ? Math.sin(t * 15 + stridePhase) * 2.9
      : isSkiStride || isPullingSled || isSkateGlide || running
        ? Math.sin(stridePhase * 2 - 0.8) * 2.8
        : isSkateSpin
          ? 4.2
          : Math.sin(t * 2.5) * 0.6) +
    lean * 2.0;
  const scarfFlutter = isSkiTuck
    ? 2.2
    : isSeatedSled || isSkiJump || isSkateSpin
      ? 1.85
      : isSkiStride || isPullingSled || isSkateGlide
        ? 1.55
        : running
          ? 1
          : pushing
            ? 0.5
            : 0.25;
  const hipDrop = isSeatedSled ? 10.6 : crouch * 9.8;
  const kneeForward = isSeatedSled ? 8.2 : crouch * 7.6;
  const torsoPivotY = -13 + hipDrop;
  const bodyPitch = isSeatedSled
    ? (sledCheer ? -0.18 : sledPose === 'rideBack' ? 0.14 : -0.06) + Math.sin(t * 9 + stridePhase) * 0.03
    : isLeapingSled
      ? 0.28
      : isSkiTuck
        ? 0.72
        : isSkiBrake
          ? -0.22
          : isSkiJump
            ? 0.16
            : isSkiStride
              ? 0.34 + Math.sin(polePhase) * 0.09
              : isSkateBrake
                ? -0.34
                : isSkateFall
                  ? -0.68
                  : isSkateGlide
                    ? lean * 0.56 + skateStroke * 0.055
                    : pushing
                      ? 0.16 + Math.sin(pushPhase) * 0.03
                      : lean * 0.48;

  c.save();
  c.translate(0, -bobY);

  // Far leg + front leg anchored to ground (or tucked seated / astride skis!)
  const drawSkiBlade = (footX: number, footY: number, tilt: number, shade: boolean) => {
    c.save();
    c.translate(footX, footY);
    c.rotate(tilt);
    // Wooden ski body with curved upturned alpine tip
    c.strokeStyle = shade ? '#7C2D12' : '#B91C1C';
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-14.5, 1.0);
    c.lineTo(10.5, 1.0);
    c.quadraticCurveTo(16.0, 0.8, 19.2, -4.4);
    c.stroke();
    // Crisp light wood/stripe accent along ski edge
    c.strokeStyle = shade ? '#FDE68A' : '#FEF3C7';
    c.lineWidth = 0.85;
    c.beginPath();
    c.moveTo(-12.5, 0.35);
    c.lineTo(10.0, 0.35);
    c.quadraticCurveTo(14.8, 0.2, 17.5, -3.5);
    c.stroke();
    // Steel binding clip directly under the boot
    c.fillStyle = shade ? '#64748B' : '#CBD5E1';
    c.fillRect(-3.8, -1.6, 8.2, 2.2);
    c.restore();
  };

  if (isSeatedSled) {
    // Back leg bent forward resting flat on wooden sled slats
    c.strokeStyle = '#1B2430';
    c.lineWidth = 4.2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-1.5, -15 + hipDrop);
    c.lineTo(7.5, -11.8 + hipDrop * 0.72);
    c.lineTo(12.2, -5.0);
    c.stroke();
    c.fillStyle = spec.boots;
    c.beginPath();
    c.roundRect(10.2, -7.8, 6.8, 5.2, 2.2);
    c.fill();
    c.fillStyle = '#F4F8FF';
    c.beginPath();
    c.arc(10.6, -5.4, 1.8, 0, Math.PI * 2);
    c.fill();
    // Front leg slightly ahead
    c.strokeStyle = '#253342';
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(1.5, -15 + hipDrop);
    c.lineTo(9.8, -11.2 + hipDrop * 0.72);
    c.lineTo(14.8, -4.6);
    c.stroke();
    c.fillStyle = spec.boots;
    c.beginPath();
    c.roundRect(12.6, -7.4, 7.2, 5.4, 2.2);
    c.fill();
    c.fillStyle = '#FFD166';
    c.beginPath();
    c.arc(19.6, -6.2, 1.4, 0, Math.PI * 2);
    c.fill();
  } else if (skiing) {
    const skiSlideBack = isSkiStride ? Math.sin(polePhase + Math.PI) * 5.2 - 1.5 : isSkiBrake ? 3.8 : -2.6;
    const skiSlideFront = isSkiStride ? Math.sin(polePhase) * 5.2 + 2.2 : isSkiBrake ? -0.6 : 2.6;
    const skiLiftBack = isSkiJump ? 3.0 : 0;
    const skiLiftFront = isSkiJump ? 4.2 : 0;
    const skiTilt = isSkiJump ? -0.24 : isSkiBrake ? 0.10 : 0;
    drawSkiBlade(-2.2 + skiSlideBack, -skiLiftBack - 0.5, skiTilt, true);
    drawElfBoot(c, -2.2, skiSlideBack, skiLiftBack + 0.6, spec.boots, true, hipDrop, kneeForward, false);
    drawSkiBlade(2.2 + skiSlideFront, -skiLiftFront - 0.5, isSkiBrake ? -0.06 : skiTilt, false);
    drawElfBoot(c, 2.2, skiSlideFront, skiLiftFront + 0.6, spec.boots, false, hipDrop, kneeForward, false);
  } else {
    const strideBack = isLeapingSled
      ? -6.5
      : isSkateGlide
        ? Math.sin(stridePhase + Math.PI) * 9.8 - 3.1
        : isSkateSpin
          ? -1.8
          : isSkateBrake
            ? 5.6
            : isSkateFall
              ? 8.0
              : running || isPullingSled
                ? Math.sin(stridePhase + Math.PI) * 7.8
                : pushing
                  ? Math.sin(stridePhase + Math.PI) * 4.8 - 3.0
                  : crouch > 0.05
                    ? -3.2 - crouch * 2.0
                    : -3;
    const liftBack = isLeapingSled
      ? 6.2
      : isSkateGlide
        ? Math.max(0, Math.cos(stridePhase + Math.PI)) * 6.0
        : isSkateSpin
          ? 5.4
          : isSkateFall
            ? 3.8
            : running || isPullingSled
              ? Math.max(0, Math.cos(stridePhase + Math.PI)) * 4.8
              : pushing
                ? Math.max(0, Math.cos(stridePhase + Math.PI)) * 2.2
                : 0;
    drawElfBoot(c, -2.5, strideBack, liftBack, spec.boots, true, hipDrop, kneeForward, skates);

    const strideFront = isLeapingSled
      ? 6.8
      : isSkateGlide
        ? skateStroke * 8.6 + 2.4
        : isSkateSpin
          ? 0.8
          : isSkateBrake
            ? 1.4
            : isSkateFall
              ? 4.6
              : running || isPullingSled
                ? Math.sin(stridePhase) * 7.8
                : pushing
                  ? Math.sin(stridePhase) * 4.8 + 1.5
                  : crouch > 0.05
                    ? 3.0 + crouch * 1.5
                    : 3.2;
    const liftFront = isLeapingSled
      ? 4.8
      : isSkateGlide
        ? Math.max(0, Math.cos(stridePhase)) * 1.9
        : isSkateFall
          ? 1.8
          : running || isPullingSled
            ? Math.max(0, Math.cos(stridePhase)) * 4.8
            : pushing
              ? Math.max(0, Math.cos(stridePhase)) * 2.2
              : 0;
    drawElfBoot(c, 2.5, strideFront, liftFront, spec.boots, false, hipDrop, kneeForward, skates);
  }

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
  if (isSeatedSled) {
    if (sledCheer) {
      backArmAng = -2.55 + Math.sin(t * 16) * 0.16;
      backArmLenX = 5.8;
      backArmLenY = 7.4;
    } else if (sledPose === 'rideBack') {
      // Holding forward onto the passenger's shoulders / rails
      backArmAng = -0.82;
      backArmLenX = 8.4;
      backArmLenY = 3.8;
    } else {
      // Gripping front sled side rails tightly
      backArmAng = -0.45;
      backArmLenX = 7.6;
      backArmLenY = 6.2;
    }
  } else if (isPullingSled) {
    // Reaching backward firmly holding the taut sled rope!
    backArmAng = 1.05 + Math.sin(stridePhase) * 0.12;
    backArmLenX = 5.6;
    backArmLenY = 7.8;
  } else if (isLeapingSled) {
    backArmAng = -2.05;
    backArmLenX = 7.0;
    backArmLenY = 6.8;
  } else if (skiing) {
    if (isSkiTuck) {
      backArmAng = 0.78;
      backArmLenX = 5.5;
      backArmLenY = 6.8;
    } else if (isSkiJump) {
      backArmAng = -1.68 + Math.sin(t * 12) * 0.1;
      backArmLenX = 8.2;
      backArmLenY = 3.2;
    } else if (isSkiBrake) {
      backArmAng = -1.05;
      backArmLenX = 8.6;
      backArmLenY = 3.0;
    } else {
      // Alternating pole-plant swing
      backArmAng = 0.25 + Math.sin(polePhase + Math.PI) * 0.78;
      backArmLenX = 6.8;
      backArmLenY = 7.0;
    }
  } else if (isSkateSpin) {
    // Graceful tucked figure-skater spin arms overhead
    backArmAng = -2.65 + Math.sin(t * 16) * 0.08;
    backArmLenX = 5.2;
    backArmLenY = 6.2;
  } else if (isSkateBrake) {
    backArmAng = -1.15;
    backArmLenX = 9.0;
    backArmLenY = 2.4;
  } else if (isSkateFall) {
    backArmAng = -1.75 + Math.sin(t * 22) * 0.58;
    backArmLenX = 8.0;
    backArmLenY = 4.6;
  } else if (isSkateGlide) {
    backArmAng = -0.35 + Math.sin(stridePhase) * 0.68;
    backArmLenX = 7.4;
    backArmLenY = 5.8;
  } else if (running) {
    backArmAng = Math.sin(stridePhase) * 0.55;
  } else if (drilling) {
    // Both arms stretched straight forward gripping the spinning ice auger T-crank!
    const crankX = Math.cos(drillPhase) * 2.6;
    const crankY = Math.sin(drillPhase) * 1.1;
    const reach = Math.max(11.5, Math.min(24, drillReach));
    backArmAng = 0.04 + Math.sin(drillPhase) * 0.06;
    backArmLenX = reach - crankX;
    backArmLenY = 4.2 + crankY;
  } else if (pushing) {
    backArmAng = -1.05 + Math.sin(pushPhase) * 0.14;
  } else if (rolling) {
    if (buildStage < 0.30) {
      // Low pushing hands rolling the growing base snowball
      backArmAng = -0.58 + Math.sin(rollPhase) * 0.24;
      backArmLenX = 8.4;
      backArmLenY = 6.0;
    } else if (buildStage < 0.54) {
      // Lifting torso ball, then brisk smoothing pats
      const pat = buildStage > 0.44 ? Math.sin(rollPhase * 2.4) * 0.32 : 0;
      backArmAng = -1.05 + pat + Math.sin(rollPhase) * 0.14;
      backArmLenX = 7.8;
      backArmLenY = 4.6;
    } else if (buildStage < 0.72) {
      // Reaching up to place the head snowball
      backArmAng = -1.62 + Math.sin(rollPhase * 0.9) * 0.12;
      backArmLenX = 6.8;
      backArmLenY = 4.0;
    } else if (buildStage < 0.88) {
      // Delicate forward taps placing twig arms, carrot, scarf & hat
      backArmAng = -1.32 + Math.sin(rollPhase * 2.0) * 0.22;
      backArmLenX = 7.8;
      backArmLenY = 3.6;
    } else {
      // Joyful cheer arms raised high overhead!
      backArmAng = -2.62 + Math.sin(t * 16) * 0.18;
      backArmLenX = 5.4;
      backArmLenY = 6.6;
    }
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
  // Ski pole in back hand (drawn behind torso)
  if (skiing) {
    const poleAng = isSkiTuck ? 1.18 : isSkiJump ? 0.55 : isSkiBrake ? 0.85 : 0.42 + Math.sin(polePhase + Math.PI) * 0.25;
    c.save();
    c.translate(backArmLenX * 1.06, backArmLenY * 1.06);
    c.rotate(-backArmAng - bodyPitch + poleAng);
    c.strokeStyle = '#334155';
    c.lineWidth = 1.25;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -1.5);
    c.lineTo(-19, 14);
    c.stroke();
    // Little round snow basket near tip
    c.fillStyle = '#0F172A';
    c.beginPath();
    c.ellipse(-16.2, 11.9, 2.4, 1.0, -0.62, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // Handheld miniature golden lantern at night when walking
  if (nightF > 0.45 && !throwing && !rolling && !pushing && !drilling && !skating && !skiing && sledPose === 'none') {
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
  const hasGazeX = lookX !== undefined;
  const rawGazeX = hasGazeX ? lookX * 0.62 : 0.2 + lookY * 0.2;
  const rawGazeY = hasGazeX ? lookY * 0.62 : lookY * 0.55;
  const gazeMag = Math.hypot(rawGazeX, rawGazeY);
  const clampScale = hasGazeX && gazeMag > 0.6 ? 0.6 / gazeMag : 1;
  const pOx = rawGazeX * clampScale;
  const pOy = rawGazeY * clampScale;
  const glintOx = hasGazeX ? pOx * 0.72 + 0.14 : 0.55;
  const glintOy = hasGazeX ? pOy * 0.72 - 0.18 : -0.4 + lookY * 0.35;
  const browShift = hasGazeX ? Math.max(-1.05, Math.min(0.45, lookY * 0.85)) : 0;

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
      c.arc(ex + pOx, -43.1 + pOy, 1.05, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(ex + glintOx, -43.1 + glintOy, 0.45, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Mischievous eyebrows
  c.strokeStyle = spec.hair;
  c.lineWidth = 1.05;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-4.0, -45.2 + browShift);
  c.quadraticCurveTo(-2.4, -46.0 + browShift, -1.1, -45.1 + browShift);
  c.moveTo(1.3, -45.1 + browShift);
  c.quadraticCurveTo(2.8, -46.1 + browShift, 4.3, -45.0 + browShift);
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
  } else if (drilling) {
    // Front arm stretched straight forward gripping the opposite end of the auger crank!
    const crankX = Math.cos(drillPhase) * 2.6;
    const crankY = Math.sin(drillPhase) * 1.1;
    const reach = Math.max(11.5, Math.min(24, drillReach));
    frontArmX = 4.5;
    frontArmY = -29;
    frontArmAng = 0.06 - Math.sin(drillPhase) * 0.06;
    mx = reach + crankX;
    my = 4.4 - crankY;
  } else if (pushing) {
    frontArmAng = -0.18 + Math.sin(pushPhase + 0.6) * 0.14;
    frontArmX = 5;
    frontArmY = -28;
    mx = 9.5;
    my = 1.5;
  } else if (rolling) {
    if (buildStage < 0.30) {
      frontArmAng = -0.45 + Math.sin(rollPhase + 1.0) * 0.22;
      frontArmX = 5.6;
      frontArmY = -28;
      mx = 9.8;
      my = 3.0;
    } else if (buildStage < 0.54) {
      const pat = buildStage > 0.44 ? -Math.sin(rollPhase * 2.4) * 0.32 : 0;
      frontArmAng = -0.92 + pat + Math.sin(rollPhase + 1.1) * 0.14;
      frontArmX = 5.2;
      frontArmY = -28;
      mx = 9.2;
      my = 1.6;
    } else if (buildStage < 0.72) {
      frontArmAng = -1.52 + Math.sin(rollPhase * 0.9 + 0.6) * 0.12;
      frontArmX = 4.6;
      frontArmY = -29;
      mx = 7.8;
      my = 0.8;
    } else if (buildStage < 0.88) {
      frontArmAng = -1.24 + Math.cos(rollPhase * 2.0) * 0.22;
      frontArmX = 4.8;
      frontArmY = -29;
      mx = 8.6;
      my = 1.0;
    } else {
      frontArmAng = 2.62 - Math.sin(t * 16) * 0.18;
      frontArmX = -4.2;
      frontArmY = -30;
      mx = -5.4;
      my = 6.6;
    }
  } else if (isSeatedSled) {
    if (sledCheer) {
      frontArmX = -4.2;
      frontArmY = -30;
      frontArmAng = 2.55 - Math.sin(t * 16) * 0.16;
      mx = -5.8;
      my = 7.4;
    } else if (sledPose === 'rideBack') {
      frontArmX = 3.5;
      frontArmY = -28;
      frontArmAng = -0.78;
      mx = 8.4;
      my = 3.6;
    } else {
      frontArmX = -3.8;
      frontArmY = -29;
      frontArmAng = -0.52;
      mx = 6.2;
      my = 6.6;
    }
  } else if (isPullingSled) {
    frontArmX = -4.5;
    frontArmY = -29;
    frontArmAng = 0.56 - Math.sin(stridePhase) * 0.1;
    mx = -6.8;
    my = 8.4;
  } else if (isLeapingSled) {
    frontArmX = -4.2;
    frontArmY = -30;
    frontArmAng = -1.95;
    mx = 6.8;
    my = -4.6;
  } else if (skiing) {
    if (isSkiTuck) {
      frontArmX = -4.2;
      frontArmY = -29;
      frontArmAng = 0.85;
      mx = -6.6;
      my = 6.2;
    } else if (isSkiJump) {
      frontArmX = -4.2;
      frontArmY = -29;
      frontArmAng = 1.62 - Math.sin(t * 12) * 0.1;
      mx = -8.4;
      my = 3.4;
    } else if (isSkiBrake) {
      frontArmX = -4.2;
      frontArmY = -29;
      frontArmAng = 1.05;
      mx = -8.8;
      my = 2.8;
    } else {
      frontArmX = -4.0;
      frontArmY = -29;
      frontArmAng = -0.15 + Math.sin(polePhase) * 0.78;
      mx = 6.8;
      my = 6.8;
    }
  } else if (isSkateSpin) {
    frontArmX = -4.2;
    frontArmY = -30;
    frontArmAng = 2.65 - Math.sin(t * 16) * 0.08;
    mx = -5.0;
    my = 6.2;
  } else if (isSkateBrake) {
    frontArmX = -4.2;
    frontArmY = -29;
    frontArmAng = 1.05;
    mx = -8.8;
    my = 2.8;
  } else if (isSkateFall) {
    frontArmX = -4;
    frontArmY = -29;
    frontArmAng = 1.75 - Math.sin(t * 22) * 0.58;
    mx = -7.8;
    my = 4.4;
  } else if (isSkateGlide) {
    frontArmX = -4;
    frontArmY = -30;
    frontArmAng = 0.35 - Math.sin(stridePhase) * 0.68;
    mx = -7.2;
    my = 5.8;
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
  // Ski pole in front hand (matching back hand pole with snow basket)
  if (skiing) {
    const poleAng = isSkiTuck
      ? 1.12
      : isSkiJump
        ? 0.48
        : isSkiBrake
          ? 0.76
          : 0.42 + Math.sin(polePhase) * 0.26;
    c.save();
    c.translate(mx, my);
    c.rotate(-frontArmAng - bodyPitch + poleAng);
    c.strokeStyle = '#475569';
    c.lineWidth = 1.35;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -1.6);
    c.lineTo(-19.5, 14.5);
    c.stroke();
    // Little grip strap highlight
    c.strokeStyle = '#E2E8F0';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-0.5, -1.2);
    c.lineTo(-3.2, 0.8);
    c.stroke();
    // Round snow basket near pole tip
    c.fillStyle = '#0F172A';
    c.beginPath();
    c.ellipse(-16.6, 12.4, 2.5, 1.05, -0.62, 0, Math.PI * 2);
    c.fill();
    c.restore();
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
