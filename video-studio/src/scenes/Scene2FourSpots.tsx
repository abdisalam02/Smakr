import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { CHICKEN_SPOTS, ChickenSpot } from '../data/spots';
import { SpotLogoMark } from '../components/SpotLogos';
import { ComicSpeechBubble } from '../components/ComicSpeechBubble';

// Scene 2 local timeline (starts at global frame 420 inside slower Warm Oat Curtain seal, total 1156 frames):
// - local 0..54      (global 420..474): Smooth slow Warm Oat Curtain unblur/reveal as Host Mascot enters from left
// - local 54..168    (global 474..588): Oslo Overview — 4 pins drop 1-by-1 (54, 74, 94, 114) + overview bubble
// - local 168..1156  (global 588..1576): Smooth map pan -> Pin piercing address bar -> Hero Logo -> Endless 3-Dish Coverflow
export const SCENE2_SPOT_STARTS = [168, 418, 664, 910];
export const SCENE2_DURATION = 1156;
const SPOT_DURATIONS = [250, 246, 246, 246];
const PAN_DURATIONS = [34, 30, 30, 30];
export const SCENE2_PIN_DROP_FRAMES = [54, 74, 94, 114];

// Exact local dish-swipe frames (8 swipes) & spot presentation beats for SFX + gentle mascot nod
export const SCENE2_DISH_SWIPE_LOCAL_FRAMES = [266, 342, 512, 588, 758, 834, 1004, 1080];
export const SCENE2_SPOT_PRESENT_LOCAL_FRAMES = [188, 434, 680, 926];

// Centered lower on Oslo so PAN + all 4 spots sit generously below header and above enlarged Host Mascot!
const OVERVIEW_CAM = { scale: 1.24, tx: -128, ty: 268 };

function computeSpotCam(spot: ChickenSpot) {
  const scale = spot.rank === 4 ? 1.92 : 1.85;
  const px = (spot.mapX / 100) * 1080;
  const py = (spot.mapY / 100) * 1920;
  const minTx = 1080 - 1080 * scale;
  const minTy = 1920 - 1920 * scale;
  // Center active push-pin tip at x=500, y=282 so the red pin physically pins the crisp unscaled address bar below!
  const tx = Math.max(minTx, Math.min(0, 500 - px * scale));
  const ty = Math.max(minTy, Math.min(260, 282 - py * scale));
  return { scale, tx, ty };
}

const SPOT_CAMS = CHICKEN_SPOTS.map(computeSpotCam);

// Clean White Address + Rating + Price Tier Bar pinned directly UNDER the glossy red push-pin (ZERO pointer arrow!)
const PinnedAddressBarBelow: React.FC<{ spot: ChickenSpot; scaleIn: number }> = ({ spot, scaleIn }) => {
  if (scaleIn <= 0.01) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: 'calc(100% - 10px)',
        zIndex: 1,
        opacity: scaleIn,
        transform: `translateX(-50%) translate3d(0, ${(1 - scaleIn) * -10}px, 0) scale(${0.88 + scaleIn * 0.12})`,
        transformOrigin: 'center top',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 9,
          whiteSpace: 'nowrap',
          backgroundColor: '#FFFFFF',
          border: '2.5px solid #181615',
          borderRadius: 999,
          padding: '10px 20px 9px',
          boxShadow: '0 10px 26px rgba(24, 22, 21, 0.22)',
        }}
      >
        {/* Subtle needle entry dimple so the red pin visually pierces the top-center of the bar */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 4,
            width: 7,
            height: 4,
            marginLeft: -3.5,
            borderRadius: '50%',
            backgroundColor: 'rgba(24, 22, 21, 0.34)',
          }}
        />
        <svg width="16" height="19" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
          <path
            d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"
            fill="#E84A27"
          />
        </svg>
        <span
          style={{
            fontFamily: 'GeneralSans, sans-serif',
            fontWeight: 800,
            fontSize: 19,
            lineHeight: 1,
            letterSpacing: '-0.02em',
            color: '#181615',
          }}
        >
          {spot.streetAddress}
        </span>
        <span style={{ color: '#A8A29E', fontWeight: 700, fontSize: 16 }}>·</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <svg width="15" height="15" viewBox="0 0 24 24">
            <path
              d="M12 2.4l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.28l-5.84 3.08 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"
              fill="#FBBC04"
            />
          </svg>
          <span
            style={{
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 800,
              fontSize: 18,
              lineHeight: 1,
              color: '#181615',
            }}
          >
            {spot.googleRating}
          </span>
        </span>
        <span style={{ color: '#A8A29E', fontWeight: 700, fontSize: 16 }}>·</span>
        <span
          style={{
            fontFamily: 'GeneralSans, sans-serif',
            fontWeight: 800,
            fontSize: 18,
            lineHeight: 1,
            letterSpacing: '0.04em',
          }}
        >
          <span style={{ color: '#181615' }}>{'$'.repeat(spot.priceTier)}</span>
          {spot.priceTier < 3 && (
            <span style={{ color: '#D1CCC4' }}>{'$'.repeat(3 - spot.priceTier)}</span>
          )}
        </span>
      </div>
    </div>
  );
};

// Freestanding In-Map Pin: hidden for active spot (rendered crisp at 1:1 viewport scale above map aura!)
const BrandedPushPin: React.FC<{
  spot: ChickenSpot;
  camScale: number;
  dropProgress: number;
  isActive: boolean;
  isOverview: boolean;
  overviewLogoAlpha: number;
}> = ({ spot, camScale, dropProgress, isActive, isOverview, overviewLogoAlpha }) => {
  if (dropProgress <= 0.01 || isActive) return null;

  const px = (spot.mapX / 100) * 1080;
  const py = (spot.mapY / 100) * 1920;
  const invScale = 1 / camScale;
  const dropOffsetY = (1 - dropProgress) * -140;
  const activeScale = isOverview ? 0.96 : 0.78;
  const baseOpacity = isOverview ? Math.min(1, dropProgress * 1.4) : Math.min(1, dropProgress) * 0.42;
  const showOverviewLogo = overviewLogoAlpha > 0.02;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: 20 + spot.rank,
        transform: `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%) scale(${invScale * activeScale}) translate3d(0, ${dropOffsetY}px, 0)`,
        transformOrigin: 'center bottom',
        opacity: baseOpacity,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {showOverviewLogo && (
        <div style={{ opacity: overviewLogoAlpha }}>
          <SpotLogoMark spotId={spot.id} size="overview" />
        </div>
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 3,
          width: isOverview ? 44 : 36,
          height: isOverview ? 76 : 62,
          marginTop: showOverviewLogo ? -6 : 0,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: -3,
            width: 24,
            height: 8,
            marginLeft: -12,
            borderRadius: '50%',
            backgroundColor: 'rgba(24, 22, 21, 0.34)',
            filter: 'blur(2px)',
          }}
        />
        <Img
          src={staticFile('scene/push-pin.png')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            transform: 'rotate(18deg)',
            transformOrigin: '50% 94%',
            filter: 'drop-shadow(0 6px 10px rgba(24, 22, 21, 0.28))',
          }}
        />
      </div>
    </div>
  );
};

// Crisp 1:1 Viewport Overlay for the Active Glossy Red Push-Pin piercing the Clean White Address Bar Below!
const ActivePinnedAddressOverlay: React.FC<{
  spot: ChickenSpot;
  camTx: number;
  camTy: number;
  camScale: number;
  pillSpring: number;
}> = ({ spot, camTx, camTy, camScale, pillSpring }) => {
  const px = (spot.mapX / 100) * 1080 * camScale + camTx;
  const py = (spot.mapY / 100) * 1920 * camScale + camTy;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: 44,
        transform: `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`,
        transformOrigin: 'center bottom',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          width: 44,
          height: 76,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: -3,
            width: 24,
            height: 8,
            marginLeft: -12,
            borderRadius: '50%',
            backgroundColor: 'rgba(24, 22, 21, 0.34)',
            filter: 'blur(2px)',
          }}
        />
        <Img
          src={staticFile('scene/push-pin.png')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            transform: 'rotate(18deg)',
            transformOrigin: '50% 94%',
            filter: 'drop-shadow(0 6px 10px rgba(24, 22, 21, 0.28))',
          }}
        />
      </div>

      <PinnedAddressBarBelow spot={spot} scaleIn={pillSpring} />
    </div>
  );
};

// Hero Logo Stage: enlarged freestanding spot logos blooming right below the pinned address bar
const HeroLogoSpotlightDeck: React.FC<{
  activeSpotIdx: number;
  logoSlideProgress: number;
  deckIn: number;
  frame: number;
  fps: number;
}> = ({ activeSpotIdx, logoSlideProgress, deckIn, frame, fps }) => {
  if (deckIn <= 0.01) return null;

  const STEP = 740;
  const centerX = 496;
  const trackX = centerX - STEP / 2 - logoSlideProgress * STEP;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 348,
        height: 236,
        zIndex: 33,
        opacity: deckIn,
        transform: `translate3d(0, ${(1 - deckIn) * 44}px, 0) scale(${0.92 + deckIn * 0.08})`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          height: '100%',
          transform: `translate3d(${trackX}px, 0, 0)`,
          willChange: 'transform',
        }}
      >
        {CHICKEN_SPOTS.map((spot, idx) => {
          const offsetFromActive = idx - logoSlideProgress;
          const absDist = Math.abs(offsetFromActive);
          const isActive = activeSpotIdx === idx;
          const focusOpacity = interpolate(absDist, [0, 0.6, 1.05], [1, 0.4, 0.1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const focusScale = interpolate(absDist, [0, 0.85], [1.0, 0.72], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const tiltY = Math.max(-16, Math.min(16, offsetFromActive * -14));
          const bobY = isActive ? Math.sin((frame / fps) * 2.2) * 3.0 : 0;

          return (
            <div
              key={spot.id}
              style={{
                width: STEP,
                height: '100%',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: focusOpacity,
                transform: `perspective(1200px) rotateY(${tiltY}deg) translate3d(0, ${bobY}px, 0) scale(${focusScale})`,
              }}
            >
              <SpotLogoMark spotId={spot.id} size="hero" />
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Endless Circular 3-Dish Skiper-UI Coverflow: LEFT & RIGHT sides ALWAYS filled seamlessly via virtual wrap slots [-1..3]!
const VIRTUAL_SLOTS = [-1, 0, 1, 2, 3];

const SkiperDishCoverflow: React.FC<{
  spot: ChickenSpot;
  spotLocalFrame: number;
  spotDuration: number;
  uiDelay: number;
  dish2Start: number;
  dish3Start: number;
  fadeOutAtEnd: boolean;
}> = ({ spot, spotLocalFrame, spotDuration, uiDelay, dish2Start, dish3Start, fadeOutAtEnd }) => {
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: Math.max(0, spotLocalFrame - uiDelay),
    fps,
    config: { damping: 17, stiffness: 185 },
  });
  const exitFade = fadeOutAtEnd
    ? interpolate(spotLocalFrame, [spotDuration - 10, spotDuration], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  // Elastic Skiper-UI swipe progression across 0 -> 1 -> 2 (~1.2s spotlight hold per dish)
  const swipe1 = spring({
    frame: Math.max(0, spotLocalFrame - dish2Start),
    fps,
    config: { damping: 16, stiffness: 140, mass: 0.92 },
  });
  const swipe2 = spring({
    frame: Math.max(0, spotLocalFrame - dish3Start),
    fps,
    config: { damping: 16, stiffness: 140, mass: 0.92 },
  });
  const activeDishProgress = swipe1 + swipe2;

  const CARD_W = 540;
  const CARD_H = 492;
  const CENTER_X = 496; // Clears TikTok right rail (138px margin) while looking visually centered

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 604,
        height: 540,
        zIndex: 35,
        opacity: enter * exitFade,
        transform: `translate3d(0, ${(1 - enter) * 20}px, 0)`,
        pointerEvents: 'none',
      }}
    >
      {/* Endless 3-Card Circular Coverflow Stage */}
      <div style={{ position: 'relative', width: 1080, height: CARD_H }}>
        {VIRTUAL_SLOTS.map((slot) => {
          const dishIdx = ((slot % 3) + 3) % 3;
          const dish = spot.dishes[dishIdx];
          const rel = slot - activeDishProgress;
          const absRel = Math.abs(rel);
          if (absRel > 1.78) return null;

          const tx = rel * 412;
          const scale = interpolate(absRel, [0, 1, 1.78], [1.0, 0.76, 0.64], {
            extrapolateRight: 'clamp',
          });
          const rotY = interpolate(rel, [-1.5, 0, 1.5], [18, 0, -18], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const ty = interpolate(absRel, [0, 1, 1.78], [0, 22, 34], {
            extrapolateRight: 'clamp',
          });
          // Solid opacity within the 3 visible slots so map labels NEVER bleed through; fade gently as far slots exit window
          const cardOpacity = interpolate(absRel, [0, 1.15, 1.75], [1, 1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const zIdx = Math.round(20 - absRel * 10);

          const focusStart = dishIdx === 0 ? uiDelay : dishIdx === 1 ? dish2Start : dish3Start;
          const focusEnd = dishIdx === 0 ? dish2Start : dishIdx === 1 ? dish3Start : spotDuration;
          const kbScale = interpolate(spotLocalFrame, [focusStart, focusEnd], [1.0, 1.045], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const titleAlpha = interpolate(absRel, [0, 0.45], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const dimOverlayAlpha = interpolate(absRel, [0, 0.85], [0, 0.3], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          return (
            <div
              key={`${spot.id}-slot-${slot}`}
              style={{
                position: 'absolute',
                left: CENTER_X - CARD_W / 2,
                top: 0,
                width: CARD_W,
                height: CARD_H,
                zIndex: zIdx,
                borderRadius: 34,
                overflow: 'hidden',
                backgroundColor: '#24201D',
                border: '4px solid #FFFFFF',
                boxShadow:
                  absRel < 0.35
                    ? '0 28px 54px rgba(24, 22, 21, 0.28)'
                    : '0 14px 32px rgba(24, 22, 21, 0.18)',
                opacity: cardOpacity,
                transform: `perspective(1200px) translate3d(${tx}px, ${ty}px, 0) rotateY(${rotY}deg) scale(${scale})`,
                willChange: 'transform, opacity',
              }}
            >
              <Img
                src={staticFile(dish.src)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  transform: `scale(${absRel < 0.6 ? kbScale : 1})`,
                }}
              />
              {dimOverlayAlpha > 0.01 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: `rgba(250, 247, 242, ${dimOverlayAlpha})`,
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(24,22,21,0) 54%, rgba(24,22,21,0.90) 100%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 26,
                  right: 26,
                  bottom: 22,
                  opacity: titleAlpha,
                  transform: `translate3d(0, ${(1 - titleAlpha) * 8}px, 0)`,
                }}
              >
                <div
                  style={{
                    fontFamily: 'GeneralSans, sans-serif',
                    fontWeight: 800,
                    fontSize: 33,
                    lineHeight: 1.12,
                    color: '#FFFFFF',
                    letterSpacing: '-0.022em',
                    textShadow: '0 3px 14px rgba(0,0,0,0.62)',
                  }}
                >
                  {dish.title}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Skiper-UI Capsule Pagination Indicators */}
      <div
        style={{
          position: 'absolute',
          left: CENTER_X,
          top: 514,
          transform: 'translateX(-50%)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          backgroundColor: 'rgba(250, 247, 242, 0.90)',
          padding: '6px 12px',
          borderRadius: 999,
          boxShadow: '0 6px 16px rgba(24, 22, 21, 0.08)',
        }}
      >
        {spot.dishes.map((_, idx) => {
          const proximity = Math.max(0, 1 - Math.abs(idx - activeDishProgress));
          const pillW = 8 + proximity * 24;
          return (
            <div
              key={idx}
              style={{
                width: pillW,
                height: 8,
                borderRadius: 999,
                backgroundColor: proximity > 0.5 ? '#E84A27' : 'rgba(24, 22, 21, 0.24)',
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export const Scene2FourSpots: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let activeSpotIdx = -1;
  for (let i = SCENE2_SPOT_STARTS.length - 1; i >= 0; i--) {
    if (frame >= SCENE2_SPOT_STARTS[i]) {
      activeSpotIdx = i;
      break;
    }
  }

  // Smooth Easing.inOut(Easing.cubic) map pans across Oslo
  const p0 = interpolate(frame, [SCENE2_SPOT_STARTS[0], SCENE2_SPOT_STARTS[0] + PAN_DURATIONS[0]], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p1 = interpolate(frame, [SCENE2_SPOT_STARTS[1], SCENE2_SPOT_STARTS[1] + PAN_DURATIONS[1]], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p2 = interpolate(frame, [SCENE2_SPOT_STARTS[2], SCENE2_SPOT_STARTS[2] + PAN_DURATIONS[2]], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const p3 = interpolate(frame, [SCENE2_SPOT_STARTS[3], SCENE2_SPOT_STARTS[3] + PAN_DURATIONS[3]], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const camScale =
    OVERVIEW_CAM.scale +
    (SPOT_CAMS[0].scale - OVERVIEW_CAM.scale) * p0 +
    (SPOT_CAMS[1].scale - SPOT_CAMS[0].scale) * p1 +
    (SPOT_CAMS[2].scale - SPOT_CAMS[1].scale) * p2 +
    (SPOT_CAMS[3].scale - SPOT_CAMS[2].scale) * p3;

  const camTx =
    OVERVIEW_CAM.tx +
    (SPOT_CAMS[0].tx - OVERVIEW_CAM.tx) * p0 +
    (SPOT_CAMS[1].tx - SPOT_CAMS[0].tx) * p1 +
    (SPOT_CAMS[2].tx - SPOT_CAMS[1].tx) * p2 +
    (SPOT_CAMS[3].tx - SPOT_CAMS[2].tx) * p3;

  const camTy =
    OVERVIEW_CAM.ty +
    (SPOT_CAMS[0].ty - OVERVIEW_CAM.ty) * p0 +
    (SPOT_CAMS[1].ty - SPOT_CAMS[0].ty) * p1 +
    (SPOT_CAMS[2].ty - SPOT_CAMS[1].ty) * p2 +
    (SPOT_CAMS[3].ty - SPOT_CAMS[2].ty) * p3;

  const overviewLogoAlpha = interpolate(frame, [SCENE2_SPOT_STARTS[0], SCENE2_SPOT_STARTS[0] + 18], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const activeSpot = activeSpotIdx >= 0 ? CHICKEN_SPOTS[activeSpotIdx] : null;
  const activeSpotLocalFrame = activeSpotIdx >= 0 ? frame - SCENE2_SPOT_STARTS[activeSpotIdx] : 0;
  const activeSpotDuration = activeSpotIdx >= 0 ? SPOT_DURATIONS[activeSpotIdx] : 246;
  const isPanPeak = activeSpotIdx >= 0 && activeSpotLocalFrame >= 6 && activeSpotLocalFrame <= 26;

  // Per-spot UI & 3-dish timing (~1.2s per dish spotlight)
  const uiDelay = activeSpotIdx === 0 ? 20 : 16;
  const dish2Start = uiDelay + 78;
  const dish3Start = dish2Start + 76;

  const deckIn = spring({
    frame: Math.max(0, frame - (SCENE2_SPOT_STARTS[0] + 20)),
    fps,
    config: { damping: 17, stiffness: 165 },
  });
  const logoSlideProgress = p1 + p2 + p3;

  const overviewBubbleIn = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 16, stiffness: 205 },
  });
  const overviewBubbleOut = interpolate(frame, [152, 166], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const overviewBubbleAlpha = Math.min(overviewBubbleIn, overviewBubbleOut);

  const spotBubbleIn = spring({
    frame: Math.max(0, activeSpotLocalFrame - uiDelay),
    fps,
    config: { damping: 16, stiffness: 200 },
  });
  const spotExitFade =
    activeSpotIdx >= 0 && activeSpotIdx < 3
      ? interpolate(
          activeSpotLocalFrame,
          [activeSpotDuration - 8, activeSpotDuration],
          [1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        )
      : 1;

  const pinPillSpring = spring({
    frame: Math.max(0, activeSpotLocalFrame - (uiDelay - 4)),
    fps,
    config: { damping: 15, stiffness: 215 },
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAF7F2', overflow: 'hidden' }}>
      {/* LIVE PANNING REAL OSLO MAP */}
      <CameraMotionBlur samples={isPanPeak ? 4 : 1} shutterAngle={150}>
        <AbsoluteFill>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 1080,
              height: 1920,
              transform: `translate3d(${camTx}px, ${camTy}px, 0) scale(${camScale})`,
              transformOrigin: '0 0',
              willChange: 'transform',
            }}
          >
            <Img
              src={staticFile('scene/pure_oslo_map_9_16.png')}
              style={{
                position: 'absolute',
                inset: 0,
                width: 1080,
                height: 1920,
                objectFit: 'cover',
                display: 'block',
              }}
            />

            {CHICKEN_SPOTS.map((spot, idx) => {
              const pinDrop = spring({
                frame: Math.max(0, frame - SCENE2_PIN_DROP_FRAMES[idx]),
                fps,
                config: { damping: 13, stiffness: 220 },
              });
              return (
                <BrandedPushPin
                  key={spot.id}
                  spot={spot}
                  camScale={camScale}
                  dropProgress={pinDrop}
                  isActive={activeSpotIdx === idx}
                  isOverview={activeSpotIdx === -1}
                  overviewLogoAlpha={overviewLogoAlpha}
                />
              );
            })}
          </div>
        </AbsoluteFill>
      </CameraMotionBlur>

      {/* CRISP ACTIVE PUSH-PIN + PINNED ADDRESS BAR OVERLAY (unscaled 1:1 & above map logo aura!) */}
      {activeSpot && (
        <ActivePinnedAddressOverlay
          spot={activeSpot}
          camTx={camTx}
          camTy={camTy}
          camScale={camScale}
          pillSpring={pinPillSpring}
        />
      )}

      {/* CRISP TOP & BOTTOM WARM OAT FADES (behind persistent header zIndex 60) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: activeSpot ? 226 : 335,
          background: activeSpot
            ? 'linear-gradient(180deg, #FAF7F2 0%, #FAF7F2 70%, rgba(250,247,242,0) 100%)'
            : 'linear-gradient(180deg, #FAF7F2 0%, #FAF7F2 84%, rgba(250,247,242,0) 100%)',
          zIndex: 28,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 315,
          background:
            'linear-gradient(0deg, #FAF7F2 0%, rgba(250,247,242,0.98) 42%, rgba(250,247,242,0.68) 70%, rgba(250,247,242,0) 100%)',
          zIndex: 28,
          pointerEvents: 'none',
        }}
      />

      {/* ENLARGED HERO FREESTANDING LOGO DECK (no under-logo text pill!) */}
      <HeroLogoSpotlightDeck
        activeSpotIdx={activeSpotIdx}
        logoSlideProgress={logoSlideProgress}
        deckIn={deckIn}
        frame={frame}
        fps={fps}
      />

      {/* ENDLESS 3-DISH SKIPER-UI COVERFLOW CAROUSEL (both sides ALWAYS filled!) */}
      {activeSpot && (
        <SkiperDishCoverflow
          key={activeSpot.id}
          spot={activeSpot}
          spotLocalFrame={activeSpotLocalFrame}
          spotDuration={activeSpotDuration}
          uiDelay={uiDelay}
          dish2Start={dish2Start}
          dish3Start={dish3Start}
          fadeOutAtEnd={activeSpotIdx < 3}
        />
      )}

      {/* ENLARGED OVERVIEW SPEECH BUBBLE BESIDE LARGER HOST MASCOT */}
      {activeSpot === null && overviewBubbleAlpha > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: 316,
            right: 126,
            top: 1248,
            zIndex: 36,
            opacity: overviewBubbleAlpha,
            transform: `translate3d(0, ${(1 - overviewBubbleIn) * 16}px, 0)`,
          }}
        >
          <ComicSpeechBubble tiltDeg={-0.5}>
            <div
              style={{
                fontFamily: 'GeneralSans, sans-serif',
                fontWeight: 800,
                fontSize: 27,
                lineHeight: 1.32,
                color: '#181615',
                letterSpacing: '-0.018em',
                paddingTop: 2,
                paddingBottom: 2,
              }}
            >
              Skip the queue at Storo —
              <br />
              <span style={{ color: '#E84A27' }}>4 local Oslo fried chicken spots.</span>
            </div>
          </ComicSpeechBubble>
        </div>
      )}

      {/* BIG STEADY SPEECH BUBBLE PER RESTAURANT (easy to read while endless dish coverflow swipes!) */}
      {activeSpot !== null && (
        <div
          key={`bubble-${activeSpot.id}`}
          style={{
            position: 'absolute',
            left: 316,
            right: 126,
            top: 1248,
            zIndex: 36,
            opacity: spotBubbleIn * spotExitFade,
            transform: `translate3d(0, ${(1 - spotBubbleIn) * 14}px, 0)`,
          }}
        >
          <ComicSpeechBubble tiltDeg={-0.5}>
            <div
              style={{
                fontFamily: 'GeneralSans, sans-serif',
                fontWeight: 800,
                fontSize: 17.5,
                letterSpacing: '0.075em',
                textTransform: 'uppercase',
                color: '#E84A27',
                marginBottom: 5,
              }}
            >
              {activeSpot.name} · {activeSpot.neighborhood}
            </div>
            <div
              style={{
                fontFamily: 'GeneralSans, sans-serif',
                fontWeight: 700,
                fontSize: 25.5,
                lineHeight: 1.30,
                color: '#181615',
                letterSpacing: '-0.016em',
              }}
            >
              {activeSpot.shortDescription}
            </div>
          </ComicSpeechBubble>
        </div>
      )}
    </AbsoluteFill>
  );
};
