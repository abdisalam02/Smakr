import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import './fonts.css';
import { getScene1MascotState, Scene1KfcQueue } from './scenes/Scene1KfcQueue';
import {
  Scene2FourSpots,
  SCENE2_DISH_SWIPE_LOCAL_FRAMES,
  SCENE2_DURATION,
  SCENE2_PIN_DROP_FRAMES,
  SCENE2_SPOT_PRESENT_LOCAL_FRAMES,
  SCENE2_SPOT_STARTS,
} from './scenes/Scene2FourSpots';
import { Scene3SmakrFinale } from './scenes/Scene3SmakrFinale';
import { MascotPeep } from './components/PeepSprite';
import {
  SmakrWordmarkHeader,
  STICKER_OUTLINE_FILTER,
  SubtleFilmGrainOverlay,
} from './components/EditorialPrimitives';

const SCENE1_END = 424;
const SCENE2_START = 420;
const SCENE3_START = 1572;

// Slower, silky-smooth Warm Oat Top/Bottom Curtain closing gently as mascot exits right (f370..416) & unblurring onto Map (f426..474)
const WarmOatCurtainFade: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < 370 || frame > 476) return null;

  const closeP = interpolate(frame, [370, 416], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const openP = interpolate(frame, [426, 474], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const cover = closeP * (1 - openP);
  const curtainHeight = interpolate(cover, [0, 1], [0, 1140]);
  const fullCenterOpacity = interpolate(cover, [0.76, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 48, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: curtainHeight,
          background:
            'linear-gradient(180deg, #FAF7F2 0%, #FAF7F2 72%, rgba(250, 247, 242, 0.45) 88%, rgba(250, 247, 242, 0) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: curtainHeight,
          background:
            'linear-gradient(0deg, #FAF7F2 0%, #FAF7F2 72%, rgba(250, 247, 242, 0.45) 88%, rgba(250, 247, 242, 0) 100%)',
        }}
      />
      {fullCenterOpacity > 0.01 && (
        <AbsoluteFill style={{ backgroundColor: '#FAF7F2', opacity: fullCenterOpacity }} />
      )}
    </AbsoluteFill>
  );
};

// Persistent Top SMAKR Header (zIndex 60 ABOVE Curtain Fade!): Logo stays locked while subtitles morph cleanly
const PersistentSmakrHeader: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const logoIn = spring({ frame: Math.max(0, frame - 3), fps, config: { damping: 18, stiffness: 190 } });
  const s1HeadlineIn = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 16, stiffness: 195 } });
  const s1KickerIn = spring({ frame: Math.max(0, frame - 16), fps, config: { damping: 18, stiffness: 185 } });

  const s1Out = interpolate(frame, [396, 414], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const s1Alpha = s1HeadlineIn * s1Out;

  const s2OverviewIn = interpolate(frame, [416, 440], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const s2OverviewOut = interpolate(frame, [574, 594], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const s2OverviewAlpha = frame >= 416 && frame <= 596 ? s2OverviewIn * s2OverviewOut : 0;

  const s3Alpha = interpolate(frame, [SCENE3_START, SCENE3_START + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: 56,
        right: 56,
        top: 132,
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      <div style={{ opacity: logoIn, transform: `translate3d(0, ${(1 - logoIn) * -12}px, 0)` }}>
        <SmakrWordmarkHeader align="center" fontSize={62} showDivider />
      </div>

      <div style={{ position: 'relative', width: '100%', height: 164, marginTop: 10 }}>
        {s1Alpha > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              opacity: s1Alpha,
              transform: `translate3d(0, ${(1 - s1HeadlineIn) * 20 - (1 - s1Out) * 10}px, 0)`,
            }}
          >
            <div
              style={{
                fontFamily: 'GeneralSans, sans-serif',
                fontWeight: 800,
                fontSize: 54,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                color: '#181615',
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
                opacity: s1KickerIn,
              }}
            >
              + STORO · LONG LINE · OSLO
            </div>
          </div>
        )}

        {s2OverviewAlpha > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              opacity: s2OverviewAlpha,
              transform: `translate3d(0, ${(1 - s2OverviewIn) * 14 - (1 - s2OverviewOut) * 10}px, 0)`,
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 800,
              fontSize: 44,
              lineHeight: 1.08,
              letterSpacing: '-0.028em',
              color: '#181615',
              textShadow: '0 2px 12px rgba(250,247,242,0.92)',
            }}
          >
            4 local spots <span style={{ color: '#E84A27' }}>pinned in Oslo.</span>
          </div>
        )}

        {s3Alpha > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              opacity: s3Alpha,
              transform: `translate3d(0, ${(1 - s3Alpha) * 14}px, 0)`,
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 800,
              fontSize: 50,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
              color: '#181615',
              textShadow: '0 2px 14px rgba(250,247,242,0.96)',
            }}
          >
            All 4 pinned live <span style={{ color: '#E84A27' }}>on smakr.no.</span>
          </div>
        )}
      </div>
    </div>
  );
};

// Continuous Hero Mascot (f120..f1872):
// Walks past Storo line ALL THE WAY off the right edge (f268..410) -> walks smoothly IN from left edge (f428..476) into enlarged host spot (24, 1238)!
const ContinuousHeroMascot: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  if (frame < 120) return null;
  if (frame >= 410 && frame < 428) return null; // Cleanly off-screen across curtain seal

  let x = 24;
  let y = 1238;
  const height = 392;
  let tiltDeg = 0;
  let isSweater = false;

  // Subtle presentation nod whenever mascot introduces a new restaurant
  let spotNod = 0;
  if (frame >= 476 && frame < SCENE3_START) {
    for (const localBeat of SCENE2_SPOT_PRESENT_LOCAL_FRAMES) {
      const df = frame - (SCENE2_START + localBeat);
      if (df >= 0 && df < 24) {
        spotNod = Math.sin((df / 24) * Math.PI);
        break;
      }
    }
  }

  if (frame < 410) {
    const s1 = getScene1MascotState(frame, fps, 266);
    x = s1.screenX;
    y = s1.screenY;
    tiltDeg = s1.heroTiltDeg;
    isSweater = true;
  } else if (frame < 476) {
    // Walk cleanly in from LEFT edge as the Oslo Map unblurs/reveals!
    const enterP = interpolate(frame, [428, 476], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    });
    const stridePhase = ((frame - 428) / fps) * (Math.PI / 0.25);
    const settleDamp = interpolate(enterP, [0.8, 1], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const walkBounce = -Math.abs(Math.sin(stridePhase)) * 12 * settleDamp;
    x = -295 + (24 - -295) * enterP;
    y = 1238 + walkBounce;
    tiltDeg = Math.sin(stridePhase) * 2.8 * settleDamp;
    isSweater = false;
  } else {
    const idleBob = Math.sin(((frame - 476) / fps) * 2.4) * 3.5;
    x = 24;
    y = 1238 + idleBob - spotNod * 7;
    tiltDeg = spotNod * 1.5;
    isSweater = false;
  }

  const width = height * (960 / 1265);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: 55,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height,
          transform: `translate3d(${x}px, ${y}px, 0) rotate(${tiltDeg}deg)`,
          transformOrigin: 'center bottom',
          filter: STICKER_OUTLINE_FILTER,
          willChange: 'transform',
        }}
      >
        <MascotPeep
          src={isSweater ? 'mascot/smakr-thinking-sweater.svg' : 'mascot/smakr-host-pointing.svg'}
          height={height}
        />
      </div>
    </div>
  );
};

// Master 31.20-second 60fps Vertical Ad (1080 x 1920, 1872 frames)
export const KfcOsloAd: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Gentle smooth unblur opening on Scene 2 as curtain clears (f426..f474)
  const scene2BlurPx =
    frame >= SCENE2_START && frame < 474
      ? interpolate(frame, [426, 474], [9, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#FAF7F2', overflow: 'hidden' }}>
      {/* SCENE 1 (0..424): Storo Queue Arrival + Extended Stroll Past Line Off Right Edge */}
      {frame < SCENE1_END && (
        <Sequence from={0} durationInFrames={SCENE1_END}>
          <Scene1KfcQueue memeVariant="smakr" exitStartFrame={266} hideHeroAfterFrame={0} hideTopHeader />
        </Sequence>
      )}

      {/* SCENE 2 (420..1576): Oslo Map + Endless 3-Dish Coverflow w/ Slower Smooth Unblur Reveal */}
      {frame >= SCENE2_START && frame < SCENE2_START + SCENE2_DURATION && (
        <Sequence from={SCENE2_START} durationInFrames={SCENE2_DURATION}>
          <AbsoluteFill
            style={
              scene2BlurPx > 0.1
                ? { filter: `blur(${scene2BlurPx}px)`, transform: `scale(${1 + scene2BlurPx * 0.003})` }
                : undefined
            }
          >
            <Scene2FourSpots />
          </AbsoluteFill>
        </Sequence>
      )}

      {/* SLOWER TOP & BOTTOM WARM OAT CURTAIN FADE TRANSITION */}
      <WarmOatCurtainFade frame={frame} />

      {/* SCENE 3 (1572..1872 = 5.00s): Extended Route Finale */}
      <Sequence from={SCENE3_START} durationInFrames={300}>
        <Scene3SmakrFinale />
      </Sequence>

      {/* PERSISTENT SMAKR HEADER (stays locked on top across curtain fade!) */}
      <PersistentSmakrHeader frame={frame} fps={fps} />

      {/* CONTINUOUS HERO MASCOT (walks off right edge -> enters from left edge -> bigger host!) */}
      <ContinuousHeroMascot frame={frame} fps={fps} />

      {/* BEAT-SYNCED 48kHz STEREO SFX LAYER */}
      {[32, 194, 204, 288].map((sfxFrame) => (
        <Sequence key={`bub-${sfxFrame}`} from={sfxFrame} durationInFrames={18}>
          <Audio src={staticFile('sfx/pop-bubble.wav')} volume={0.2} />
        </Sequence>
      ))}
      <Sequence from={392} durationInFrames={32}>
        <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.22} />
      </Sequence>
      {SCENE2_PIN_DROP_FRAMES.map((localF) => {
        const gF = SCENE2_START + localF;
        return (
          <Sequence key={`pin-${gF}`} from={gF} durationInFrames={18}>
            <Audio src={staticFile('sfx/pop-pin.wav')} volume={0.26} />
          </Sequence>
        );
      })}
      {[...SCENE2_SPOT_STARTS.map((f) => SCENE2_START + f), SCENE3_START].map((gF) => (
        <Sequence key={`pan-${gF}`} from={gF} durationInFrames={26}>
          <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.24} />
        </Sequence>
      ))}
      {SCENE2_DISH_SWIPE_LOCAL_FRAMES.map((localF) => {
        const gF = SCENE2_START + localF;
        return (
          <Sequence key={`swipe-${gF}`} from={gF} durationInFrames={24}>
            <Audio src={staticFile('sfx/whoosh-soft.wav')} volume={0.18} />
          </Sequence>
        );
      })}
      {[1580, 1590, 1600, 1610].map((gF) => (
        <Sequence key={`fin-${gF}`} from={gF} durationInFrames={18}>
          <Audio src={staticFile('sfx/pop-pin.wav')} volume={0.22} />
        </Sequence>
      ))}

      {/* EDITORIAL 30fps SUBTLE FILM GRAIN OVERLAY */}
      <SubtleFilmGrainOverlay frame={frame} />
    </AbsoluteFill>
  );
};
