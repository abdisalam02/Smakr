import React from 'react';
import { Img, staticFile } from 'remotion';

// Atlas dimensions verified from frontend/public/boot/peeps-atlas-baked.json:
// 8 cols x 6 rows, 240x324 per cell -> total 1920 x 1944
const ATLAS_COLS = 8;
const ATLAS_ROWS = 6;
const CELL_W = 240;
const CELL_H = 324;
const ATLAS_W = ATLAS_COLS * CELL_W; // 1920
const ATLAS_H = ATLAS_ROWS * CELL_H; // 1944

interface AtlasPeepProps {
  slot: number; // 0..47 clean Boot Lab atlas index
  height: number;
  flipX?: boolean;
  style?: React.CSSProperties;
}

export const AtlasPeep: React.FC<AtlasPeepProps> = ({ slot, height, flipX = false, style }) => {
  const col = slot % ATLAS_COLS;
  const row = Math.floor(slot / ATLAS_COLS);
  const scale = height / CELL_H;
  const width = CELL_W * scale;

  return (
    <div
      style={{
        width,
        height,
        overflow: 'hidden',
        position: 'relative',
        transform: flipX ? 'scaleX(-1)' : undefined,
        transformOrigin: 'center bottom',
        ...style,
      }}
    >
      <Img
        src={staticFile('boot/peeps-atlas-baked.webp')}
        style={{
          position: 'absolute',
          width: ATLAS_W * scale,
          height: ATLAS_H * scale,
          left: -(col * CELL_W * scale),
          top: -(row * CELL_H * scale),
          maxWidth: 'none',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

interface MascotPeepProps {
  src: string; // e.g. 'mascot/smakr-puffer.svg'
  height: number;
  flipX?: boolean;
  style?: React.CSSProperties;
}

export const MascotPeep: React.FC<MascotPeepProps> = ({ src, height, flipX = false, style }) => {
  // Canonical Smakr SVG aspect is 960 x 1265 (~0.7589)
  const width = height * (960 / 1265);
  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        transform: flipX ? 'scaleX(-1)' : undefined,
        transformOrigin: 'center bottom',
        ...style,
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
