import React from 'react';
import { Img, staticFile } from 'remotion';

// Shared editorial primitives mirroring Smakr's latest ads (Bánh Mì, Pop-Ups, Early Snow Ramen)

export const SmakrWordmarkHeader: React.FC<{
  align?: 'center' | 'right';
  fontSize?: number;
  showDivider?: boolean;
}> = ({ align = 'center', fontSize = 52, showDivider = true }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: align === 'right' ? 'flex-end' : 'center',
      }}
    >
      <span
        style={{
          fontFamily: 'Comico, sans-serif',
          fontSize,
          lineHeight: 0.96,
          letterSpacing: '0.045em',
          color: '#E84A27',
          textShadow: '0 2px 12px rgba(250, 247, 242, 0.96)',
        }}
      >
        SMAKR
      </span>
      {showDivider && (
        <div
          style={{
            width: align === 'right' ? 104 : Math.round(fontSize * 2.15),
            height: 4.5,
            borderRadius: 999,
            backgroundColor: 'rgba(232, 74, 39, 0.68)',
            marginTop: 8,
          }}
        />
      )}
    </div>
  );
};

export const MinimalEditorialFooter: React.FC<{
  totalDots: number;
  activeIndex: number; // 1-based
  rightLabel: string;
}> = ({ totalDots, activeIndex, rightLabel }) => {
  return (
    <div
      style={{
        position: 'absolute',
        left: 52,
        right: 52,
        bottom: 66,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {Array.from({ length: totalDots }, (_, idx) => {
          const isActive = idx + 1 === activeIndex;
          return (
            <div
              key={idx}
              style={{
                width: isActive ? 32 : 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: isActive ? '#E84A27' : 'rgba(24, 22, 21, 0.22)',
              }}
            />
          );
        })}
      </div>

      <div
        style={{
          fontFamily: 'GeneralSans, sans-serif',
          fontWeight: 700,
          fontSize: 22,
          color: '#E84A27',
          letterSpacing: '-0.01em',
        }}
      >
        {rightLabel}
      </div>
    </div>
  );
};

export const OsloMapBackdrop: React.FC<{
  scrimColor?: string;
  mapOpacity?: number;
  mapTransform?: string;
  topFade?: boolean;
  bottomFade?: boolean;
}> = ({
  scrimColor = 'rgba(250, 247, 242, 0.22)',
  mapOpacity = 1,
  mapTransform,
  topFade = true,
  bottomFade = true,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        backgroundColor: '#FAF7F2',
      }}
    >
      <Img
        src={staticFile('scene/pure_oslo_map_9_16.png')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: mapOpacity,
          transform: mapTransform,
          transformOrigin: 'center center',
          filter: 'saturate(0.95) contrast(1.01)',
          display: 'block',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: scrimColor,
        }}
      />
      {topFade && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(250,247,242,0.98) 0%, rgba(250,247,242,0.92) 13%, rgba(250,247,242,0.45) 18%, rgba(250,247,242,0) 23%)',
          }}
        />
      )}
      {bottomFade && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(0deg, #FAF7F2 0%, rgba(250,247,242,0.96) 9%, rgba(250,247,242,0.58) 14%, rgba(250,247,242,0) 19%)',
          }}
        />
      )}
    </div>
  );
};

// White die-cut sticker outline filter matching SmakrMascotRig stickerOutline in Pop-Ups & Early Snow!
export const STICKER_OUTLINE_FILTER =
  'drop-shadow(3px 0 0 #FFFFFF) drop-shadow(-3px 0 0 #FFFFFF) drop-shadow(0 3px 0 #FFFFFF) drop-shadow(0 -3px 0 #FFFFFF) drop-shadow(0 18px 34px rgba(24,22,21,0.18))';

// Subtle 30fps editorial film grain overlay (2-frame cadence avoids harsh flicker at 60fps)
export const SubtleFilmGrainOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const seed = Math.floor(frame / 2) % 97;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 90,
        pointerEvents: 'none',
        opacity: 0.032,
        mixBlendMode: 'multiply',
      }}
    >
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ display: 'block', width: '100%', height: '100%' }}>
        <filter id="smakr-editorial-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter="url(#smakr-editorial-grain)" />
      </svg>
    </div>
  );
};
