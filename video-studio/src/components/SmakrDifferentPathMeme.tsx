import React from 'react';
import { Img, staticFile } from 'remotion';

interface WalkerNode {
  x: number; // px in 900x720 coordinate space
  y: number;
  scale: number;
  src: string;
  flipX?: boolean;
}

const CROWD_SPRITES = [
  'mascot/crowd-puffer.svg',
  'mascot/crowd-cable.svg',
  'mascot/crowd-turban.svg',
  'mascot/crowd-scarf.svg',
  'mascot/crowd-parka-beanie.svg',
  'mascot/crowd-coat-shades.svg',
  'mascot/crowd-hoodie-paprika.svg',
  'mascot/crowd-coffee-tired.svg',
  'mascot/crowd-shaved-suspicious.svg',
  'mascot/crowd-norwegian.svg',
];

// Large equal-sized crowd sprites packing the right path (same size tier as the hero mascot!)
const RIGHT_CROWD_NODES: WalkerNode[] = [
  // Upper-right crowd
  { x: 760, y: 185, scale: 1.02, src: CROWD_SPRITES[2] },
  { x: 676, y: 238, scale: 1.06, src: CROWD_SPRITES[5], flipX: true },
  { x: 792, y: 242, scale: 1.06, src: CROWD_SPRITES[0] },
  { x: 598, y: 292, scale: 1.1, src: CROWD_SPRITES[7] },
  { x: 708, y: 296, scale: 1.1, src: CROWD_SPRITES[4], flipX: true },
  // Mid-branch dense crowd
  { x: 526, y: 356, scale: 1.14, src: CROWD_SPRITES[3] },
  { x: 644, y: 368, scale: 1.14, src: CROWD_SPRITES[9], flipX: true },
  { x: 742, y: 360, scale: 1.14, src: CROWD_SPRITES[6] },
  { x: 462, y: 426, scale: 1.18, src: CROWD_SPRITES[8], flipX: true },
  { x: 576, y: 438, scale: 1.18, src: CROWD_SPRITES[1] },
  { x: 688, y: 444, scale: 1.18, src: CROWD_SPRITES[0], flipX: true },
  // Foreground trunk approaching the fork
  { x: 422, y: 506, scale: 1.22, src: CROWD_SPRITES[2], flipX: true },
  { x: 534, y: 516, scale: 1.22, src: CROWD_SPRITES[4] },
  { x: 644, y: 524, scale: 1.22, src: CROWD_SPRITES[5], flipX: true },
  { x: 382, y: 592, scale: 1.24, src: CROWD_SPRITES[7] },
  { x: 498, y: 602, scale: 1.24, src: CROWD_SPRITES[3], flipX: true },
  { x: 616, y: 612, scale: 1.24, src: CROWD_SPRITES[6] },
  { x: 448, y: 684, scale: 1.26, src: CROWD_SPRITES[1], flipX: true },
  { x: 574, y: 690, scale: 1.26, src: CROWD_SPRITES[8] },
];

const SpriteOnRoad: React.FC<{
  node: WalkerNode;
  isHero?: boolean;
}> = ({ node, isHero = false }) => {
  const bustH = 78 * node.scale;
  const bustW = bustH * (960 / 1265);

  return (
    <div
      style={{
        position: 'absolute',
        left: node.x - bustW / 2,
        top: node.y - bustH,
        width: bustW,
        height: bustH,
        pointerEvents: 'none',
      }}
    >
      {/* Clean diagonal concrete shadow with zero orange glow */}
      <div
        style={{
          position: 'absolute',
          left: bustW * 0.42,
          bottom: -2,
          width: bustW * 1.32,
          height: 11 * node.scale,
          borderRadius: '50%',
          background: 'rgba(24, 22, 21, 0.28)',
          transform: 'rotate(-16deg)',
          transformOrigin: 'left center',
          filter: 'blur(2px)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: bustW,
          height: bustH,
          zIndex: 2,
          transform: node.flipX ? 'scaleX(-1)' : undefined,
          filter: isHero ? undefined : 'brightness(0.76) saturate(0.7) contrast(1.06)',
        }}
      >
        <Img
          src={staticFile(node.src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
};

export const SmakrDifferentPathMeme: React.FC<{ width?: number; height?: number }> = ({
  width = 900,
  height = 720,
}) => {
  const scaleX = width / 900;
  const scaleY = height / 720;

  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#98A2AA',
      }}
    >
      <div
        style={{
          width: 900,
          height: 720,
          position: 'relative',
          transform: `scale(${scaleX}, ${scaleY})`,
          transformOrigin: 'top left',
        }}
      >
        {/* Minimalist Y-Fork Terrain: wide clear left path so Smakr mascot stands squarely in the middle */}
        <svg viewBox="0 0 900 720" width={900} height={720} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="sm-meme-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#828E98" />
              <stop offset="50%" stopColor="#9FA9B2" />
              <stop offset="100%" stopColor="#939EA7" />
            </linearGradient>
            <linearGradient id="sm-meme-road" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1F4F7" />
              <stop offset="55%" stopColor="#E1E6EB" />
              <stop offset="100%" stopColor="#CBD2D9" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="900" height="720" fill="url(#sm-meme-sky)" />

          {/* Wide generous left branch (y=110..335 at left edge) + big crowded right fork */}
          <path
            d="M 196 720 C 266 530, 294 420, 0 326 L 0 112 C 184 168, 344 252, 444 338 C 584 226, 742 138, 900 76 L 900 248 C 728 338, 636 468, 684 720 Z"
            fill="url(#sm-meme-road)"
          />

          <path
            d="M 196 720 C 266 530, 294 420, 0 326"
            fill="none"
            stroke="#505962"
            strokeWidth="5.5"
          />
          <path
            d="M 0 112 C 184 168, 344 252, 444 338 C 584 226, 742 138, 900 76"
            fill="none"
            stroke="#505962"
            strokeWidth="6"
          />
          <path
            d="M 684 720 C 636 468, 728 338, 900 248"
            fill="none"
            stroke="#505962"
            strokeWidth="6"
          />

          <polygon points="444,338 464,348 900,82 900,76" fill="#323A42" opacity="0.24" />
        </svg>

        {/* Lone Smakr Mascot placed cleanly in the MIDDLE of the empty left lane, zero glow */}
        <SpriteOnRoad
          node={{
            x: 242,
            y: 342,
            scale: 1.2,
            src: 'mascot/smakr-thinking-sweater.svg',
            flipX: true,
          }}
          isHero
        />

        {/* Dense crowd sprites as big as the main sprite filling the crowded RIGHT lane */}
        {RIGHT_CROWD_NODES.map((node, i) => (
          <SpriteOnRoad key={`cw-${i}`} node={node} />
        ))}
      </div>
    </div>
  );
};
