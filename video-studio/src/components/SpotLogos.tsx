import React from 'react';
import { Img, staticFile } from 'remotion';

interface SpotLogoProps {
  spotId: string;
  size?: 'overview' | 'active' | 'card' | 'hero';
}

const FREESTANDING_LOGO_SPECS: Record<
  string,
  {
    logoSrc: string;
    overviewW: number;
    overviewH: number;
    activeW: number;
    activeH: number;
    cardW: number;
    cardH: number;
    heroW: number;
    heroH: number;
  }
> = {
  '175-c-k-fried': {
    logoSrc: 'logos/175-c-k-fried.png',
    overviewW: 214,
    overviewH: 112,
    activeW: 294,
    activeH: 154,
    cardW: 138,
    cardH: 74,
    heroW: 510,
    heroH: 234,
  },
  'hot-temper': {
    logoSrc: 'logos/hot-temper.png',
    overviewW: 222,
    overviewH: 94,
    activeW: 304,
    activeH: 128,
    cardW: 144,
    cardH: 64,
    heroW: 530,
    heroH: 216,
  },
  'down-south-deli': {
    logoSrc: 'logos/down-south-deli.png',
    overviewW: 168,
    overviewH: 128,
    activeW: 226,
    activeH: 172,
    cardW: 108,
    cardH: 84,
    heroW: 320,
    heroH: 232,
  },
  'pan-by-bread-n-butter': {
    logoSrc: 'logos/pan-by-bread-n-butter.png',
    overviewW: 146,
    overviewH: 146,
    activeW: 178,
    activeH: 178,
    cardW: 94,
    cardH: 94,
    heroW: 232,
    heroH: 232,
  },
};

// Official real restaurant logos floating cleanly & freestanding over the Oslo Map or Scene 3 cards (zero boxes!)
export const SpotLogoMark: React.FC<SpotLogoProps> = ({ spotId, size = 'overview' }) => {
  const spec = FREESTANDING_LOGO_SPECS[spotId] ?? FREESTANDING_LOGO_SPECS['175-c-k-fried'];
  const w =
    size === 'hero'
      ? spec.heroW
      : size === 'active'
      ? spec.activeW
      : size === 'card'
      ? spec.cardW
      : spec.overviewW;
  const h =
    size === 'hero'
      ? spec.heroH
      : size === 'active'
      ? spec.activeH
      : size === 'card'
      ? spec.cardH
      : spec.overviewH;
  const isMapLogo = size !== 'card';
  const isHero = size === 'hero';

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: w,
        height: h,
        flexShrink: 0,
      }}
    >
      {/* Feathered borderless Warm Oat aura behind map logos so busy map street text softens & logo POPS! */}
      {isMapLogo && (
        <div
          style={{
            position: 'absolute',
            inset: isHero ? -34 : size === 'active' ? -14 : -8,
            borderRadius: '50%',
            background: isHero
              ? 'radial-gradient(circle, rgba(250,247,242,0.98) 0%, rgba(250,247,242,0.88) 54%, rgba(250,247,242,0) 78%)'
              : size === 'active'
              ? 'radial-gradient(circle, rgba(250,247,242,0.92) 0%, rgba(250,247,242,0.72) 52%, rgba(250,247,242,0) 78%)'
              : 'radial-gradient(circle, rgba(250,247,242,0.84) 0%, rgba(250,247,242,0.52) 50%, rgba(250,247,242,0) 76%)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />
      )}
      <Img
        src={staticFile(spec.logoSrc)}
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          objectPosition: 'center center',
          display: 'block',
          filter:
            size === 'card'
              ? 'drop-shadow(0 2px 6px rgba(24, 22, 21, 0.12))'
              : isHero
              ? 'drop-shadow(0 0 12px #FAF7F2) drop-shadow(0 0 6px #FAF7F2) drop-shadow(0 18px 28px rgba(24, 22, 21, 0.24))'
              : 'drop-shadow(0 0 8px #FAF7F2) drop-shadow(0 0 4px #FAF7F2) drop-shadow(0 7px 14px rgba(24, 22, 21, 0.28))',
        }}
      />
    </div>
  );
};
