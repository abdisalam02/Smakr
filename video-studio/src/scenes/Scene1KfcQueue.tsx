import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { AutumnLeafSvg, SmakrLeafKind } from '../components/AutumnLeafSvg';
import { MascotPeep } from '../components/PeepSprite';
import { SmakrWordmarkHeader } from '../components/EditorialPrimitives';
import { SmakrDifferentPathMeme } from '../components/SmakrDifferentPathMeme';

interface StationaryPeepSpec {
  id: string;
  x: number;
  src: string;
  height: number;
  row: 'back' | 'front';
  phase: number;
  impatience: number;
}

interface WalkingPeepSpec {
  id: string;
  src: string;
  height: number;
  row: 'back' | 'front';
  startX: number;
  endX: number;
  startFrame: number;
  durationFrames: number;
  phase: number;
  zIndex?: number;
}

export const SCENE1_HERO_BASELINE_Y = 1604;

// Shared exact Scene 1 mascot + camera math so KfcOsloAd can render ONE continuous mascot across Scene 1 -> Scene 2!
export function getScene1MascotState(frame: number, fps: number, exitStartFrame?: number) {
  const t = frame / fps;
  const camScale = interpolate(frame, [0, 140], [1.028, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const introDriftX = interpolate(frame, [0, 140], [8, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Continuous single-world horizontal camera tracking scroll down the entire 2400px Storo block (extended unhurried 140f walk!)
  const exitWalkProgress =
    exitStartFrame === undefined
      ? 0
      : interpolate(frame, [exitStartFrame + 2, exitStartFrame + 112], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.sin),
        });
  const worldScrollX = -1320 * exitWalkProgress;
  const camX = introDriftX + worldScrollX;

  // Hero Smakr Mascot: waits 2.00s (f0..f120) while crowd arrives -> enters from LEFT (f120..f194) -> meme hold -> walks ALL THE WAY off right edge!
  const HERO_WALK_START = 120;
  const HERO_WALK_DURATION = 74;
  const heroLocalF = Math.max(0, frame - HERO_WALK_START);
  const heroWalkProgress = Math.min(1, heroLocalF / HERO_WALK_DURATION);
  const heroEased = Easing.out(Easing.cubic)(heroWalkProgress);
  const heroEntryX = -295 + (392 - -295) * heroEased;
  const heroExitDeltaX =
    exitStartFrame === undefined
      ? 0
      : interpolate(frame, [exitStartFrame + 2, exitStartFrame + 142], [0, 2080], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.sin),
        });
  const heroX = heroEntryX + heroExitDeltaX;

  const entryWalkEnergy =
    frame < HERO_WALK_START
      ? 0
      : interpolate(heroWalkProgress, [0.85, 1], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const exitWalkEnergy =
    exitStartFrame === undefined
      ? 0
      : interpolate(frame, [exitStartFrame + 2, exitStartFrame + 14], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const heroWalkEnergy = Math.max(entryWalkEnergy, exitWalkEnergy);
  const isExiting = exitStartFrame !== undefined && frame >= exitStartFrame;
  const heroStridePhase = isExiting
    ? ((frame - exitStartFrame) / fps) * (Math.PI / 0.28)
    : (heroLocalF / fps) * (Math.PI / 0.24);
  const strideBounceAmp = isExiting ? 13 : 17;
  const strideTiltAmp = isExiting ? 3.0 : 3.8;
  const heroWalkBounceY = -Math.abs(Math.sin(heroStridePhase)) * strideBounceAmp * heroWalkEnergy;
  const heroIdleBobY = Math.sin(t * 2.5) * 3.0 * (1 - heroWalkEnergy);
  const heroTiltDeg =
    Math.sin(heroStridePhase) * strideTiltAmp * heroWalkEnergy +
    Math.sin(t * 1.45) * 1.0 * (1 - heroWalkEnergy);

  const worldY = SCENE1_HERO_BASELINE_Y - 392 + heroWalkBounceY + heroIdleBobY;
  // Exact projected viewport coordinates matching CSS: translateY(-88px) translate3d(camX, 0, 0) scale(camScale) w/ origin (410, 1150)
  const screenX = (heroX - 410) * camScale + 410 + camX;
  const screenY = (worldY - 1150) * camScale + 1150 - 88;

  return {
    camScale,
    camX,
    worldScrollX,
    heroX,
    worldY,
    screenX,
    screenY,
    heroTiltDeg,
    heroWalkEnergy,
    scale: camScale,
  };
}

// Crisp, BIGGER, 100% NON-SMILING Oslo winter queue stretching along the entire 2400px Storo block!
// Opening visible spots stop at x=702 so arrivals walk in visibly from the right during f0..f120.
const STATIONARY_QUEUE: StationaryPeepSpec[] = [
  // Back staggered depth row (door b1..b3 + off-screen Vitaminveien tail b7..b15)
  { id: 'b1', x: 422, src: 'mascot/crowd-coffee-tired.svg', height: 312, row: 'back', phase: 0.4, impatience: 1.05 },
  { id: 'b2', x: 544, src: 'mascot/crowd-hoodie-paprika.svg', height: 316, row: 'back', phase: 1.7, impatience: 0.9 },
  { id: 'b3', x: 668, src: 'mascot/crowd-turban.svg', height: 320, row: 'back', phase: 2.5, impatience: 1.1 },
  { id: 'b7', x: 1172, src: 'mascot/crowd-scarf.svg', height: 316, row: 'back', phase: 2.6, impatience: 1.06 },
  { id: 'b8', x: 1298, src: 'mascot/crowd-puffer.svg', height: 318, row: 'back', phase: 0.7, impatience: 0.98 },
  { id: 'b9', x: 1424, src: 'mascot/crowd-coat-shades.svg', height: 312, row: 'back', phase: 1.9, impatience: 1.02 },
  { id: 'b10', x: 1552, src: 'mascot/crowd-norwegian.svg', height: 316, row: 'back', phase: 0.5, impatience: 0.92 },
  { id: 'b11', x: 1680, src: 'mascot/crowd-hoodie-paprika.svg', height: 318, row: 'back', phase: 2.2, impatience: 1.08 },
  { id: 'b12', x: 1808, src: 'mascot/crowd-turban.svg', height: 320, row: 'back', phase: 1.1, impatience: 0.96 },
  { id: 'b13', x: 1936, src: 'mascot/crowd-coffee-tired.svg', height: 312, row: 'back', phase: 2.9, impatience: 1.04 },
  { id: 'b14', x: 2064, src: 'mascot/crowd-shaved-suspicious.svg', height: 314, row: 'back', phase: 0.3, impatience: 0.95 },
  { id: 'b15', x: 2192, src: 'mascot/crowd-parka-beanie.svg', height: 318, row: 'back', phase: 1.6, impatience: 1.01 },

  // Front hero queue row (door f1..f3 + off-screen Vitaminveien tail f7..f14)
  { id: 'f1', x: 432, src: 'mascot/crowd-puffer.svg', height: 364, row: 'front', phase: 0.2, impatience: 1.1 },
  { id: 'f2', x: 566, src: 'mascot/crowd-cable.svg', height: 358, row: 'front', phase: 1.4, impatience: 0.92 },
  { id: 'f3', x: 702, src: 'mascot/crowd-norwegian.svg', height: 360, row: 'front', phase: 2.3, impatience: 1.04 },
  { id: 'f7', x: 1238, src: 'mascot/crowd-coffee-tired.svg', height: 356, row: 'front', phase: 1.9, impatience: 1.05 },
  { id: 'f8', x: 1372, src: 'mascot/crowd-turban.svg', height: 364, row: 'front', phase: 2.7, impatience: 0.97 },
  { id: 'f9', x: 1508, src: 'mascot/crowd-shaved-suspicious.svg', height: 358, row: 'front', phase: 0.8, impatience: 1.02 },
  { id: 'f10', x: 1644, src: 'mascot/crowd-parka-beanie.svg', height: 360, row: 'front', phase: 2.1, impatience: 0.93 },
  { id: 'f11', x: 1780, src: 'mascot/crowd-puffer.svg', height: 362, row: 'front', phase: 1.3, impatience: 1.07 },
  { id: 'f12', x: 1916, src: 'mascot/crowd-norwegian.svg', height: 358, row: 'front', phase: 2.5, impatience: 0.99 },
  { id: 'f13', x: 2052, src: 'mascot/crowd-cable.svg', height: 356, row: 'front', phase: 0.4, impatience: 1.03 },
  { id: 'f14', x: 2188, src: 'mascot/crowd-scarf.svg', height: 356, row: 'front', phase: 1.8, impatience: 0.95 },
];

// Live commuters striding into the back of the visible queue during the 2.00s opening (f0..f148) + far tail!
const WALKING_ARRIVALS: WalkingPeepSpec[] = [
  { id: 'arr1', src: 'mascot/crowd-shaved-suspicious.svg', height: 312, row: 'back', startX: 1120, endX: 794, startFrame: 4, durationFrames: 54, phase: 0.9 },
  { id: 'arr2', src: 'mascot/crowd-scarf.svg', height: 356, row: 'front', startX: 1150, endX: 842, startFrame: 18, durationFrames: 58, phase: 1.1, zIndex: 23 },
  { id: 'arr3', src: 'mascot/crowd-parka-beanie.svg', height: 318, row: 'back', startX: 1160, endX: 916, startFrame: 40, durationFrames: 56, phase: 3.1 },
  { id: 'arr4', src: 'mascot/crowd-coat-shades.svg', height: 356, row: 'front', startX: 1180, endX: 968, startFrame: 58, durationFrames: 56, phase: 2.8, zIndex: 22 },
  { id: 'arr5', src: 'mascot/crowd-cable.svg', height: 314, row: 'back', startX: 1200, endX: 1044, startFrame: 76, durationFrames: 54, phase: 1.2 },
  { id: 'arr6', src: 'mascot/crowd-hoodie-paprika.svg', height: 360, row: 'front', startX: 1250, endX: 1102, startFrame: 92, durationFrames: 54, phase: 0.6, zIndex: 21 },
  {
    id: 'w1',
    src: 'mascot/crowd-parka-beanie.svg',
    height: 316,
    row: 'back',
    startX: 2440,
    endX: 2304,
    startFrame: 210,
    durationFrames: 120,
    phase: 0.3,
  },
  {
    id: 'w3',
    src: 'mascot/crowd-coat-shades.svg',
    height: 356,
    row: 'front',
    startX: 2460,
    endX: 2314,
    startFrame: 250,
    durationFrames: 110,
    phase: 2.0,
    zIndex: 11,
  },
];

const AUTUMN_LEAVES: Array<{
  id: string;
  kind: SmakrLeafKind;
  size: number;
  startX: number;
  startY: number;
  driftX: number;
  driftY: number;
  rotSpeed: number;
  spinYSpeed: number;
  delay: number;
}> = [
  { id: 'l1', kind: 'norwegian-maple', size: 38, startX: 842, startY: 740, driftX: -128, driftY: 360, rotSpeed: 1.7, spinYSpeed: 2.8, delay: 4 },
  { id: 'l2', kind: 'golden-sugar-maple', size: 36, startX: 982, startY: 790, driftX: -96, driftY: 390, rotSpeed: -2.1, spinYSpeed: 3.2, delay: 48 },
  { id: 'l3', kind: 'crimson-maple', size: 34, startX: 790, startY: 830, driftX: -145, driftY: 320, rotSpeed: 1.5, spinYSpeed: 2.4, delay: 96 },
  { id: 'l4', kind: 'nordic-oak', size: 38, startX: 1018, startY: 750, driftX: -115, driftY: 375, rotSpeed: -1.8, spinYSpeed: 3.0, delay: 148 },
  { id: 'l5', kind: 'golden-birch', size: 32, startX: 896, startY: 815, driftX: -102, driftY: 340, rotSpeed: 2.2, spinYSpeed: 3.5, delay: 204 },
  { id: 'l6', kind: 'norwegian-maple', size: 36, startX: 952, startY: 724, driftX: -136, driftY: 380, rotSpeed: -1.6, spinYSpeed: 2.6, delay: 258 },
];

const CLOUD_PUFFS = [
  { cx: 132, cy: 102, r: 74 },
  { cx: 228, cy: 82, r: 80 },
  { cx: 328, cy: 96, r: 74 },
  { cx: 88, cy: 168, r: 70 },
  { cx: 386, cy: 164, r: 72 },
  { cx: 122, cy: 226, r: 68 },
  { cx: 214, cy: 240, r: 72 },
  { cx: 304, cy: 238, r: 70 },
  { cx: 372, cy: 220, r: 62 },
];

export const Scene1KfcQueue: React.FC<{
  memeVariant?: 'original' | 'smakr';
  exitStartFrame?: number;
  hideHeroAfterFrame?: number;
  hideTopHeader?: boolean;
}> = ({ memeVariant = 'smakr', exitStartFrame, hideHeroAfterFrame, hideTopHeader = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const {
    camScale,
    camX,
    heroX,
    worldY,
    heroTiltDeg,
  } = getScene1MascotState(frame, fps, exitStartFrame);

  const neonGlowOpacity =
    frame >= 16 && frame <= 20 ? 0.25 : 0.7 + Math.sin(t * 5.0) * 0.14;

  const guardBreathY = Math.sin(t * 2.1) * 2.4;
  const guardTiltDeg = Math.sin(t * 1.15) * 0.85;

  const headerSpring = spring({ frame: frame - 3, fps, config: { damping: 18, stiffness: 190 } });
  const headlineSpring = spring({ frame: frame - 8, fps, config: { damping: 16, stiffness: 195 } });
  const kickerSpring = spring({ frame: frame - 16, fps, config: { damping: 18, stiffness: 185 } });
  const bottomCopySpring = spring({ frame: frame - 24, fps, config: { damping: 18, stiffness: 175 } });

  // Speech bubble 1 holds cleanly through opening crowd arrivals, fading right before mascot stops
  const bubble1In = spring({ frame: frame - 32, fps, config: { damping: 15, stiffness: 215 } });
  const bubble1Out = interpolate(frame, [156, 170], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bubble1Opacity = Math.min(bubble1In, bubble1Out);

  // Second speech bubble further down the extended Vitaminveien block as mascot walks past, fading cleanly before curtain!
  const bubble2In =
    exitStartFrame === undefined
      ? 0
      : spring({ frame: Math.max(0, frame - (exitStartFrame + 22)), fps, config: { damping: 16, stiffness: 195 } });
  const bubble2Out =
    exitStartFrame === undefined
      ? 0
      : interpolate(frame, [exitStartFrame + 98, exitStartFrame + 114], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const bubble2Opacity = Math.min(bubble2In, bubble2Out);

  // Ascending thought-cloud puffs & puffy meme bubble right after mascot stops in center (f194..272)
  const dot1In = spring({ frame: frame - 194, fps, config: { damping: 13, stiffness: 250 } });
  const dot2In = spring({ frame: frame - 199, fps, config: { damping: 13, stiffness: 250 } });
  const thoughtCloudIn = spring({ frame: frame - 204, fps, config: { damping: 14, stiffness: 210 } });
  const thoughtExit =
    exitStartFrame === undefined
      ? 1
      : interpolate(frame, [exitStartFrame - 4, exitStartFrame + 6], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  const dot1Pop = dot1In * thoughtExit;
  const dot2Pop = dot2In * thoughtExit;
  const thoughtCloudPop = thoughtCloudIn * thoughtExit;
  const thoughtDriftY = Math.sin(t * 2.4) * 4;
  const memeZoom = interpolate(frame, [204, 272], [1.0, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const showInternalHero = hideHeroAfterFrame === undefined || frame < hideHeroAfterFrame;

  const FRONT_BASELINE_Y = 1564;
  const HERO_BASELINE_Y = SCENE1_HERO_BASELINE_Y;
  const BACK_BASELINE_Y = 1506;

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAF7F2', overflow: 'hidden' }}>
      {/* WORLD LAYER: EXTENDED 2400px STORO STREET PANORAMA + LONG LIVE QUEUE */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 2400,
          height: 1920,
          transform: `translateY(-88px) translate3d(${camX}px, 0, 0) scale(${camScale})`,
          transformOrigin: '410px 1150px',
          willChange: 'transform',
        }}
      >
        <Img
          src={staticFile('scene/kfc-storo-facade-bg.svg')}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 2400,
            height: 1920,
            display: 'block',
          }}
        />

        {/* Subtle warm neon glow pulse over HELLO OSLO */}
        <div
          style={{
            position: 'absolute',
            left: 222,
            top: 998,
            width: 176,
            height: 112,
            borderRadius: 24,
            background: 'radial-gradient(circle, rgba(255,30,45,0.32) 0%, rgba(255,247,186,0.14) 52%, transparent 74%)',
            opacity: neonGlowOpacity,
            pointerEvents: 'none',
          }}
        />

        {/* Drifting real Smakr Nordic autumn leaves detaching from the Storo tree */}
        {AUTUMN_LEAVES.map((leaf) => {
          const lf = frame - leaf.delay;
          if (lf < 0 || lf > 240) return null;
          const p = lf / 240;
          const x = leaf.startX + leaf.driftX * p + Math.sin(p * Math.PI * 3.8) * 26;
          const y = leaf.startY + leaf.driftY * p;
          const rotZ = lf * leaf.rotSpeed;
          const tiltScaleY = 0.55 + Math.abs(Math.cos((lf / fps) * leaf.spinYSpeed)) * 0.45;
          const op = interpolate(p, [0, 0.1, 0.82, 1], [0, 0.96, 0.9, 0]);
          return (
            <div
              key={leaf.id}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                opacity: op,
                transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotZ}deg) scaleY(${tiltScaleY})`,
                zIndex: 31,
                pointerEvents: 'none',
                willChange: 'transform',
              }}
            >
              <AutumnLeafSvg kind={leaf.kind} size={leaf.size} />
            </div>
          );
        })}

        {/* BACK QUEUE ROW (crisp non-smiling winter crowd across full 2400px street) */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 2400,
            height: BACK_BASELINE_Y,
            overflow: 'hidden',
            zIndex: 10,
          }}
        >
          {STATIONARY_QUEUE.filter((p) => p.row === 'back').map((p) => {
            const bobY = Math.sin(t * 2.9 * p.impatience + p.phase) * 4;
            const leanDeg = Math.sin(t * 1.45 * p.impatience + p.phase) * 1.1;
            const topY = BACK_BASELINE_Y - p.height + 10 + bobY;
            return (
              <div
                key={p.id}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${p.x}px, ${topY}px, 0) rotate(${leanDeg}deg)`,
                  transformOrigin: 'center bottom',
                  filter: 'brightness(0.93)',
                  willChange: 'transform',
                }}
              >
                <MascotPeep src={p.src} height={p.height} flipX />
              </div>
            );
          })}

          {WALKING_ARRIVALS.filter((p) => p.row === 'back').map((w) => {
            const localF = Math.max(0, frame - w.startFrame);
            const walkProgress = Math.min(1, localF / w.durationFrames);
            const eased = Easing.out(Easing.cubic)(walkProgress);
            const x = w.startX + (w.endX - w.startX) * eased;
            const walkEnergy =
              frame < w.startFrame
                ? 0
                : interpolate(walkProgress, [0.82, 1], [1, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
            const stridePhase = (localF / fps) * (Math.PI / 0.3) + w.phase;
            const walkBounceY = -Math.abs(Math.sin(stridePhase)) * 13 * walkEnergy;
            const idleBobY = Math.sin(t * 2.7 + w.phase) * 3.5 * (1 - walkEnergy);
            const swayDeg = Math.sin(stridePhase) * 3.0 * walkEnergy;
            const topY = BACK_BASELINE_Y - w.height + 10 + walkBounceY + idleBobY;

            return (
              <div
                key={w.id}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${x}px, ${topY}px, 0) rotate(${swayDeg}deg)`,
                  transformOrigin: 'center bottom',
                  filter: 'brightness(0.93)',
                  willChange: 'transform',
                }}
              >
                <MascotPeep src={w.src} height={w.height} flipX />
              </div>
            );
          })}
        </div>

        {/* FRONT HERO LAYER: BIG VEKTER GUARD + MAIN QUEUE */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 2400,
            height: FRONT_BASELINE_Y,
            overflow: 'hidden',
            zIndex: 20,
          }}
        >
          {/* Distinct Norwegian VEKTER Guard (big 396px scale) */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transform: `translate3d(146px, ${FRONT_BASELINE_Y - 396 + 12 + guardBreathY}px, 0) rotate(${guardTiltDeg}deg)`,
              transformOrigin: 'center bottom',
              zIndex: 28,
              willChange: 'transform',
            }}
          >
            <MascotPeep src="mascot/smakr-security-guard.svg" height={396} />
          </div>

          {STATIONARY_QUEUE.filter((p) => p.row === 'front').map((p, idx) => {
            const bobY = Math.sin(t * 3.1 * p.impatience + p.phase) * 4.5;
            const peekX = Math.sin(t * 1.2 + p.phase) * 2.5;
            const leanDeg = Math.sin(t * 1.5 * p.impatience + p.phase) * 1.2;
            const topY = FRONT_BASELINE_Y - p.height + 12 + bobY;

            return (
              <div
                key={p.id}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${p.x + peekX}px, ${topY}px, 0) rotate(${leanDeg}deg)`,
                  transformOrigin: 'center bottom',
                  zIndex: 26 - idx,
                  willChange: 'transform',
                }}
              >
                <MascotPeep src={p.src} height={p.height} flipX />
              </div>
            );
          })}

          {/* Front arrivals walking in visibly from the RIGHT to join the back of the line */}
          {WALKING_ARRIVALS.filter((p) => p.row === 'front').map((w, idx) => {
            const localF = Math.max(0, frame - w.startFrame);
            const walkProgress = Math.min(1, localF / w.durationFrames);
            const eased = Easing.out(Easing.cubic)(walkProgress);
            const x = w.startX + (w.endX - w.startX) * eased;
            const walkEnergy =
              frame < w.startFrame
                ? 0
                : interpolate(walkProgress, [0.84, 1], [1, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
            const stridePhase = (localF / fps) * (Math.PI / 0.29) + w.phase;
            const walkBounceY = -Math.abs(Math.sin(stridePhase)) * 15 * walkEnergy;
            const idleBobY = Math.sin(t * 2.8 + w.phase) * 3.8 * (1 - walkEnergy);
            const swayDeg = Math.sin(stridePhase) * 3.4 * walkEnergy;
            const topY = FRONT_BASELINE_Y - w.height + 12 + walkBounceY + idleBobY;

            return (
              <div
                key={w.id}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: `translate3d(${x}px, ${topY}px, 0) rotate(${swayDeg}deg)`,
                  transformOrigin: 'center bottom',
                  zIndex: w.zIndex ?? 29 + idx,
                  willChange: 'transform',
                }}
              >
                <MascotPeep src={w.src} height={w.height} flipX />
              </div>
            );
          })}
        </div>

        {/* FOREGROUND QUEUE STANCHION (EXTENDED ALL THE WAY TO x=2380) + VENTETID 45 MIN+ A-FRAME */}
        <svg
          viewBox="0 0 2400 1920"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 2400,
            height: 1920,
            pointerEvents: 'none',
            zIndex: 32,
          }}
        >
          <line x1="0" y1="1562" x2="2400" y2="1562" stroke="#181615" strokeWidth="6" />
          <path
            d="M 412 1474 Q 600 1492, 788 1474 Q 976 1492, 1164 1474 Q 1352 1492, 1540 1474 Q 1728 1492, 1916 1474 Q 2104 1492, 2292 1474 L 2410 1480"
            fill="none"
            stroke="#181615"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M 412 1474 Q 600 1492, 788 1474 Q 976 1492, 1164 1474 Q 1352 1492, 1540 1474 Q 1728 1492, 1916 1474 Q 2104 1492, 2292 1474 L 2410 1480"
            fill="none"
            stroke="#E4002B"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          {[412, 788, 1164, 1540, 1916, 2292].map((postX) => (
            <g key={`st-${postX}`}>
              <rect x={postX - 8} y="1436" width="16" height="136" rx="6" fill="#23272F" stroke="#181615" strokeWidth="4" />
              <ellipse cx={postX} cy="1572" rx="28" ry="8" fill="#181615" />
            </g>
          ))}

          <g transform="translate(22, 1424)">
            <polygon points="10,0 116,0 130,144 -6,144" fill="#181615" stroke="#181615" strokeWidth="7" strokeLinejoin="round" />
            <line x1="116" y1="8" x2="140" y2="140" stroke="#181615" strokeWidth="8" strokeLinecap="round" />
            <polygon points="18,12 108,12 118,130 8,130" fill="#23272F" />
            <text x="63" y="42" textAnchor="middle" fontFamily="GeneralSans, Arial, sans-serif" fontWeight="700" fontSize="14" letterSpacing="1.2" fill="#FAF7F2">
              STORO
            </text>
            <text x="63" y="88" textAnchor="middle" fontFamily="Comico, sans-serif" fontSize="34" fill="#E84A27">
              LANG
            </text>
            <text x="63" y="116" textAnchor="middle" fontFamily="GeneralSans, Arial, sans-serif" fontWeight="800" fontSize="16" letterSpacing="1" fill="#FAF7F2">
              KØ
            </text>
          </g>
        </svg>

        {/* HERO SMAKR MASCOT: ENTERS FROM LEFT, STOPS AT CENTER, THEN WALKS PAST ENTIRE 2400px QUEUE! */}
        {showInternalHero && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 2400,
              height: HERO_BASELINE_Y,
              overflow: 'hidden',
              zIndex: 35,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${heroX}px, ${worldY}px, 0) rotate(${heroTiltDeg}deg)`,
                transformOrigin: 'center bottom',
                willChange: 'transform',
              }}
            >
              <MascotPeep src="mascot/smakr-thinking-sweater.svg" height={392} />
            </div>
          </div>
        )}

        {/* SECOND SPEECH BUBBLE FURTHER DOWN THE ENDLESS LINE AS MASCOT WALKS PAST */}
        {bubble2Opacity > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              zIndex: 36,
              opacity: bubble2Opacity,
              transform: `translate3d(1475px, 1122px, 0) scale(${0.86 + bubble2Opacity * 0.14})`,
              transformOrigin: 'left bottom',
              backgroundColor: '#FFFFFF',
              color: '#181615',
              borderRadius: 22,
              padding: '12px 22px',
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 700,
              fontSize: 23,
              letterSpacing: '-0.01em',
              boxShadow: '0 16px 36px rgba(24,22,21,0.18)',
              whiteSpace: 'nowrap',
            }}
          >
            Around the block?!
            <div
              style={{
                position: 'absolute',
                left: 34,
                bottom: -8,
                width: 16,
                height: 16,
                backgroundColor: '#FFFFFF',
                transform: 'rotate(45deg)',
                borderRadius: 2,
              }}
            />
          </div>
        )}

        {/* SOFT NORDIC EDITORIAL SPEECH BUBBLE ON QUEUE MEMBER BEFORE MASCOT STOPS */}
        {bubble1Opacity > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              zIndex: 36,
              opacity: bubble1Opacity,
              transform: `translate3d(786px, ${1126 + (1 - bubble1In) * 16}px, 0) scale(${0.86 + bubble1In * 0.14})`,
              transformOrigin: 'left bottom',
              backgroundColor: '#FFFFFF',
              color: '#181615',
              borderRadius: 22,
              padding: '12px 22px',
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 700,
              fontSize: 23,
              letterSpacing: '-0.01em',
              boxShadow: '0 16px 36px rgba(24,22,21,0.18)',
            }}
          >
            Long wait?
            <div
              style={{
                position: 'absolute',
                left: 34,
                bottom: -8,
                width: 16,
                height: 16,
                backgroundColor: '#FFFFFF',
                transform: 'rotate(45deg)',
                borderRadius: 2,
              }}
            />
          </div>
        )}

        {/* ASCENDING THOUGHT PUFFS + PUFFY CLOUD BUBBLE (TOP-PRIORITIZED MEME CROP) ABOVE STOPPED MASCOT */}
        {dot1Pop > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 22,
              height: 22,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '3px solid #181615',
              boxShadow: '0 8px 18px rgba(24,22,21,0.22)',
              zIndex: 36,
              opacity: dot1Pop,
              transform: `translate3d(518px, ${1188 + thoughtDriftY * 0.35}px, 0) scale(${dot1Pop})`,
            }}
          />
        )}

        {dot2Pop > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: '3px solid #181615',
              boxShadow: '0 10px 22px rgba(24,22,21,0.22)',
              zIndex: 36,
              opacity: dot2Pop,
              transform: `translate3d(496px, ${1144 + thoughtDriftY * 0.65}px, 0) scale(${dot2Pop})`,
            }}
          />
        )}

        {thoughtCloudPop > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 476,
              height: 326,
              zIndex: 37,
              opacity: thoughtCloudPop,
              transform: `translate3d(366px, ${798 + thoughtDriftY}px, 0) scale(${0.7 + thoughtCloudPop * 0.3})`,
              transformOrigin: '42% 100%',
              filter: 'drop-shadow(0 22px 36px rgba(24,22,21,0.28))',
            }}
          >
            {/* Outer seamless puffy cloud frame + userSpaceOnUse clipPath definition */}
            <svg
              viewBox="0 0 476 326"
              width={476}
              height={326}
              style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}
            >
              <defs>
                <clipPath id="meme-thought-cloud-clip" clipPathUnits="userSpaceOnUse">
                  {CLOUD_PUFFS.map((p, idx) => (
                    <circle key={`c-${idx}`} cx={p.cx} cy={p.cy} r={p.r - 14} />
                  ))}
                  <ellipse cx={236} cy={164} rx={138} ry={88} />
                </clipPath>
              </defs>

              {/* Outer crisp ink edge behind white puffs */}
              <g fill="#181615" stroke="#181615" strokeWidth="7">
                {CLOUD_PUFFS.map((p, idx) => (
                  <circle key={`o-${idx}`} cx={p.cx} cy={p.cy} r={p.r} />
                ))}
                <ellipse cx={236} cy={164} rx={152} ry={102} />
              </g>

              {/* Solid white seamless cloud body covering inner strokes */}
              <g fill="#FFFFFF">
                {CLOUD_PUFFS.map((p, idx) => (
                  <circle key={`w-${idx}`} cx={p.cx} cy={p.cy} r={p.r} />
                ))}
                <ellipse cx={236} cy={164} rx={152} ry={102} />
              </g>
            </svg>

            {/* Inner puffy cloud clipped meme image: objectPosition '50% 13%' prioritizes top fork & solo path */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                clipPath: 'url(#meme-thought-cloud-clip)',
                backgroundColor: '#D6DDE2',
              }}
            >
              {memeVariant === 'smakr' ? (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    transform: `scale(${1 + (memeZoom - 1) * 0.45})`,
                    transformOrigin: '50% 48%',
                  }}
                >
                  <SmakrDifferentPathMeme width={476} height={326} />
                </div>
              ) : (
                <Img
                  src={staticFile('scene/different-path-meme.jpg')}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: '50% 13%',
                    display: 'block',
                    transform: `scale(${memeZoom})`,
                    transformOrigin: '45% 24%',
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* TOP & BOTTOM WARM OAT ATMOSPHERIC FADES (Clean solid backing behind header & sidewalk copy without washing out scene!) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 410,
          background:
            'linear-gradient(180deg, rgba(250,247,242,1) 0%, rgba(250,247,242,1) 74%, rgba(250,247,242,0.85) 86%, rgba(250,247,242,0) 100%)',
          zIndex: 38,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 390,
          background:
            'linear-gradient(0deg, rgba(250,247,242,1) 0%, rgba(250,247,242,0.96) 54%, rgba(250,247,242,0.86) 78%, rgba(250,247,242,0) 100%)',
          zIndex: 38,
          pointerEvents: 'none',
        }}
      />

      {/* CLEAN NORDIC EDITORIAL HEADER (Only shown when not controlled by PersistentSmakrHeader) */}
      {!hideTopHeader && (
        <div
          style={{
            position: 'absolute',
            left: 56,
            right: 56,
            top: 136,
            zIndex: 45,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ opacity: headerSpring, transform: `translateY(${(1 - headerSpring) * -14}px)` }}>
            <SmakrWordmarkHeader align="center" fontSize={62} showDivider />
          </div>

          <div
            style={{
              marginTop: 10,
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 800,
              fontSize: 54,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: '#181615',
              opacity: headlineSpring,
              transform: `translateY(${(1 - headlineSpring) * 24}px)`,
            }}
          >
            KFC just opened at Storo.
            <br />
            <span style={{ color: '#E84A27' }}>4 Oslo fried chicken spots.</span>
          </div>

          <div
            style={{
              marginTop: 10,
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 700,
              fontSize: 17.5,
              letterSpacing: '0.14em',
              color: '#292524',
              opacity: kickerSpring,
              transform: `translateY(${(1 - kickerSpring) * 14}px)`,
            }}
          >
            + STORO · LONG LINE · OSLO
          </div>
        </div>
      )}

      {/* CLEAN BOTTOM SIDEWALK SUBCOPY (Below crowd & A-frame on Warm Oat sidewalk, safely above 305px IG/TikTok bottom bar!) */}
      <div
        style={{
          position: 'absolute',
          left: 56,
          right: 146,
          bottom: 306,
          zIndex: 45,
          opacity: bottomCopySpring,
          transform: `translateY(${(1 - bottomCopySpring) * 22}px)`,
        }}
      >
        <div
          style={{
            fontFamily: 'GeneralSans, sans-serif',
            fontWeight: 700,
            fontSize: 27,
            lineHeight: 1.28,
            letterSpacing: '-0.018em',
            color: '#181615',
          }}
        >
          Line down Vitaminveien? Check 4 local fried chicken spots worth trying across Oslo.
        </div>
      </div>
    </AbsoluteFill>
  );
};
