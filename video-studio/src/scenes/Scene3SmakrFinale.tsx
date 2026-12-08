import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { CHICKEN_SPOTS } from '../data/spots';
import {
  OsloMapBackdrop,
} from '../components/EditorialPrimitives';
import { SpotLogoMark } from '../components/SpotLogos';
import { ComicSpeechBubble } from '../components/ComicSpeechBubble';

const ROUTE_PATH_D =
  'M 620 350 C 490 440, 370 470, 268 552 C 385 650, 520 675, 612 758 C 510 855, 380 890, 282 964';

// Airy balanced positions clear of IG Reels / Organic TikTok UI (Top 150px, Right 146px rail, Bottom 330px!)
const FINALE_MAP_CARDS = [
  {
    spotIndex: 3, // PAN — Storo (top right, max x = 438 + 494 = 932px)
    left: 438,
    top: 374,
    tilt: '2.0deg',
    priceShort: '149 KR',
    pinX: 620,
    pinY: 350,
  },
  {
    spotIndex: 2, // Down South Deli — St. Hanshaugen (upper left)
    left: 50,
    top: 576,
    tilt: '-2.2deg',
    priceShort: '269 KR',
    pinX: 268,
    pinY: 552,
  },
  {
    spotIndex: 1, // Hot Temper — Grünerløkka (middle right, max x = 436 + 494 = 930px)
    left: 436,
    top: 782,
    tilt: '1.8deg',
    priceShort: '150 KR',
    pinX: 612,
    pinY: 758,
  },
  {
    spotIndex: 0, // 175°C K-Fried — Vulkan (lower left, ends ~y=1118)
    left: 56,
    top: 988,
    tilt: '-1.6deg',
    priceShort: '159 KR',
    pinX: 282,
    pinY: 964,
  },
];

export const Scene3SmakrFinale: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = spring({ frame, fps, config: { damping: 20, stiffness: 185 } });
  const routeDraw = interpolate(frame, [6, 56], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const closerIn = spring({ frame: frame - 18, fps, config: { damping: 16, stiffness: 195 } });
  const evolvedRoute = evolvePath(routeDraw, ROUTE_PATH_D);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#FAF7F2',
        opacity: fadeIn,
        overflow: 'hidden',
      }}
    >
      {/* FULL-BLEED REAL OSLO MAP WITH TIGHT CRISP WARM OAT TOP & BOTTOM FADES */}
      <OsloMapBackdrop
        mapOpacity={1}
        mapTransform="scale(1.18) translate(-2%, 2%)"
        scrimColor="rgba(250, 247, 242, 0.14)"
        topFade
        bottomFade
      />

      {/* ANIMATED DASHED BURNT PAPRIKA ROUTE TRAIL ACROSS SAFE-ZONE PINS */}
      <svg
        viewBox="0 0 1080 1920"
        width="1080"
        height="1920"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 14,
          pointerEvents: 'none',
        }}
      >
        <defs>
          <mask id="smakr-route-mask">
            <path
              d={ROUTE_PATH_D}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeDasharray={evolvedRoute.strokeDasharray}
              strokeDashoffset={evolvedRoute.strokeDashoffset}
              strokeLinecap="round"
            />
          </mask>
        </defs>
        <path
          d={ROUTE_PATH_D}
          fill="none"
          stroke="#E84A27"
          strokeWidth="5.5"
          strokeDasharray="13 12"
          strokeLinecap="round"
          mask="url(#smakr-route-mask)"
          opacity="0.78"
        />
      </svg>

      {/* 4 FLOATING EDITORIAL POLAROID SPOT CARDS ON THE REAL OSLO MAP */}
      {FINALE_MAP_CARDS.map((item, idx) => {
        const spot = CHICKEN_SPOTS[item.spotIndex];
        const cardPop = spring({
          frame: Math.max(0, frame - (8 + idx * 10)),
          fps,
          config: { damping: 14, stiffness: 210 },
        });
        const cardTiltX = (1 - cardPop) * 14;

        return (
          <React.Fragment key={spot.id}>
            {/* Real Map Pin Dot */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 30,
                height: 30,
                borderRadius: '50%',
                backgroundColor: '#E84A27',
                border: '4px solid #FFFFFF',
                boxShadow: '0 8px 20px rgba(232,74,39,0.4)',
                zIndex: 22,
                transform: `translate3d(${item.pinX - 15}px, ${item.pinY - 15}px, 0) scale(${cardPop})`,
              }}
            />

            {/* Crisp White Floating Card: [Photo] [Big Logo Left] [Name · Neighborhood · Rating · $$$ Right] */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 494,
                backgroundColor: 'rgba(255, 255, 255, 0.97)',
                borderRadius: 22,
                padding: '12px 15px',
                boxShadow: '0 20px 44px rgba(24, 22, 21, 0.16)',
                border: '1px solid rgba(24, 22, 21, 0.06)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                zIndex: 20,
                opacity: cardPop,
                transform: `translate3d(${item.left}px, ${item.top + (1 - cardPop) * 28}px, 0) perspective(1000px) rotateX(${cardTiltX}deg) rotate(${item.tilt}) scale(${0.9 + cardPop * 0.1})`,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: 100,
                  height: 100,
                  borderRadius: 16,
                  overflow: 'hidden',
                  flexShrink: 0,
                  backgroundColor: '#EFE9DF',
                }}
              >
                <Img
                  src={staticFile(spot.dishes[0].src)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>

              {/* Bigger Logo positioned cleanly on the LEFT of card content */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <SpotLogoMark spotId={spot.id} size="card" />
              </div>

              {/* Crisp Name, Neighborhood · Rating & Price Tier stacked on the RIGHT */}
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    fontFamily: 'GeneralSans, sans-serif',
                    fontWeight: 800,
                    fontSize: 22,
                    lineHeight: 1.12,
                    letterSpacing: '-0.02em',
                    color: '#181615',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {spot.shortName}
                </div>
                <div
                  style={{
                    marginTop: 3,
                    fontFamily: 'GeneralSans, sans-serif',
                    fontWeight: 600,
                    fontSize: 14.5,
                    color: '#57534E',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {spot.neighborhood} · {spot.googleRating}★
                </div>
                <div
                  style={{
                    marginTop: 7,
                    backgroundColor: '#F5F1EB',
                    border: '1px solid rgba(24, 22, 21, 0.09)',
                    borderRadius: 999,
                    padding: '4px 11px',
                    fontFamily: 'GeneralSans, sans-serif',
                    fontWeight: 800,
                    fontSize: 15,
                    letterSpacing: '0.06em',
                  }}
                >
                  <span style={{ color: '#181615' }}>{'$'.repeat(spot.priceTier)}</span>
                  {spot.priceTier < 3 && (
                    <span style={{ color: '#CCC6BC' }}>{'$'.repeat(3 - spot.priceTier)}</span>
                  )}
                </div>
              </div>
            </div>
          </React.Fragment>
        );
      })}

      {/* ENLARGED SKETCHY SPEECH BUBBLE BESIDE LARGER HOST MASCOT */}
      <div
        style={{
          position: 'absolute',
          left: 316,
          right: 126,
          top: 1248,
          zIndex: 30,
          opacity: closerIn,
          transform: `translate3d(0, ${(1 - closerIn) * 20}px, 0)`,
        }}
      >
        <ComicSpeechBubble tiltDeg={-0.5}>
          <div
            style={{
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 800,
              fontSize: 31,
              lineHeight: 1.16,
              letterSpacing: '-0.024em',
              color: '#181615',
            }}
          >
            Discover more spots on{' '}
            <span style={{ fontFamily: 'Comico, sans-serif', color: '#E84A27', fontWeight: 400, letterSpacing: '0.03em' }}>
              SMAKR.NO
            </span>
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: 'GeneralSans, sans-serif',
              fontWeight: 700,
              fontSize: 22,
              lineHeight: 1.32,
              color: '#44403C',
            }}
          >
            Full menus, tags &amp; live hours. Which Oslo chicken spot are you hitting first?
          </div>
        </ComicSpeechBubble>
      </div>
    </AbsoluteFill>
  );
};
