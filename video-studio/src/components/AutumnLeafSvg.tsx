import React from 'react';

export type SmakrLeafKind =
  | 'norwegian-maple'
  | 'golden-sugar-maple'
  | 'crimson-maple'
  | 'nordic-oak'
  | 'golden-birch';

interface AutumnLeafSvgProps {
  kind: SmakrLeafKind;
  size?: number;
  style?: React.CSSProperties;
}

const LEAF_SPECS: Record<
  SmakrLeafKind,
  { bodyPath: string; fill: string; stemPath: string; stemStroke: string; veinPath: string }
> = {
  'norwegian-maple': {
    bodyPath:
      'M50 5 C54 20 72 22 70 34 C78 35 88 44 82 56 C74 54 70 60 66 70 C60 68 56 76 53 82 L47 82 C44 76 40 68 34 70 C30 60 26 54 18 56 C12 44 22 35 30 34 C28 22 46 20 50 5 Z',
    fill: '#e84a27',
    stemPath: 'M50 82 L50 96',
    stemStroke: '#9a3412',
    veinPath: 'M50 16 L50 82 M50 40 L68 28 M50 40 L32 28 M50 58 L72 50 M50 58 L28 50 M50 70 L62 66 M50 70 L38 66',
  },
  'golden-sugar-maple': {
    bodyPath:
      'M50 6 C55 22 75 25 72 37 C82 39 90 48 84 60 C76 58 72 64 68 72 C62 70 57 77 53 82 L47 82 C43 77 38 70 32 72 C28 64 24 58 16 60 C10 48 18 39 28 37 C25 25 45 22 50 6 Z',
    fill: '#f59e0b',
    stemPath: 'M50 82 L50 96',
    stemStroke: '#b45309',
    veinPath: 'M50 18 L50 82 M50 42 L67 30 M50 42 L33 30 M50 60 L70 54 M50 60 L30 54',
  },
  'crimson-maple': {
    bodyPath:
      'M50 6 C52 24 64 26 76 18 C70 30 84 36 90 48 C76 48 76 58 72 70 C64 66 58 74 53 82 L47 82 C42 74 36 66 28 70 C24 58 24 48 10 48 C16 36 30 30 24 18 C36 26 48 24 50 6 Z',
    fill: '#be123c',
    stemPath: 'M50 82 L50 97',
    stemStroke: '#881337',
    veinPath: 'M50 20 L50 82 M50 45 L72 32 M50 45 L28 32 M50 62 L74 56 M50 62 L26 56',
  },
  'nordic-oak': {
    bodyPath: 'M50 8 C62 16 75 28 68 44 C78 52 74 66 53 82 L47 82 C26 66 22 52 32 44 C25 28 38 16 50 8 Z',
    fill: '#ea580c',
    stemPath: 'M50 82 L50 96',
    stemStroke: '#9a3412',
    veinPath: 'M50 16 L50 82 M50 36 L65 28 M50 36 L35 28 M50 54 L66 48 M50 54 L34 48 M50 68 L62 64 M50 68 L38 64',
  },
  'golden-birch': {
    bodyPath: 'M50 10 C66 26 76 52 52 82 L48 82 C24 52 34 26 50 10 Z',
    fill: '#d97706',
    stemPath: 'M50 82 L50 95',
    stemStroke: '#78350f',
    veinPath: 'M50 20 L50 82 M50 38 L64 30 M50 38 L36 30 M50 56 L64 50 M50 56 L36 50 M50 70 L60 66 M50 70 L40 66',
  },
};

export const AutumnLeafSvg: React.FC<AutumnLeafSvgProps> = ({ kind, size = 38, style }) => {
  const spec = LEAF_SPECS[kind];
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      style={{
        display: 'block',
        filter: 'drop-shadow(0 6px 8px rgba(24,22,21,0.22))',
        ...style,
      }}
    >
      <path d={spec.bodyPath} fill={spec.fill} stroke="#181615" strokeWidth="2.4" strokeLinejoin="round" />
      <path d={spec.stemPath} stroke={spec.stemStroke} strokeWidth="3.2" strokeLinecap="round" />
      <path d={spec.veinPath} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" fill="none" />
    </svg>
  );
};
