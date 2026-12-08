import React from 'react';

interface ComicSpeechBubbleProps {
  children: React.ReactNode;
  tailSide?: 'left';
  tiltDeg?: number;
}

// Hand-drawn sketchy charcoal speech bubble inspired by editorial crayon/pen callouts
export const ComicSpeechBubble: React.FC<ComicSpeechBubbleProps> = ({
  children,
  tiltDeg = -0.5,
}) => {
  const rawId = React.useId();
  const filterId = `sketch-ink-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        transform: `rotate(${tiltDeg}deg)`,
        transformOrigin: 'left center',
        filter: 'drop-shadow(0 12px 24px rgba(24, 22, 21, 0.12))',
      }}
    >
      {/* Stretched organic rounded-rectangle body + slightly displaced charcoal sketch outline */}
      <svg
        viewBox="0 0 640 210"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: -8,
          width: 'calc(100% + 16px)',
          height: 'calc(100% + 16px)',
          overflow: 'visible',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <defs>
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>

        {/* Clean crisp Warm Paper fill (never distorted by displacement) */}
        <path
          d="M 48 18 C 190 9, 455 9, 592 20 C 622 24, 632 54, 630 106 C 628 158, 616 188, 582 193 C 446 202, 188 202, 50 194 C 20 191, 12 162, 14 106 C 16 52, 22 23, 48 18 Z"
          fill="#FFFDF9"
        />

        {/* Sketchy charcoal hand-inked outline */}
        <path
          d="M 48 18 C 190 9, 455 9, 592 20 C 622 24, 632 54, 630 106 C 628 158, 616 188, 582 193 C 446 202, 188 202, 50 194 C 20 191, 12 162, 14 106 C 16 52, 22 23, 48 18 Z"
          fill="none"
          stroke="#181615"
          strokeWidth="6.5"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${filterId})`}
        />
      </svg>

      {/* Fixed-aspect upper-left inner corner sketch highlight */}
      <svg
        width="30"
        height="24"
        viewBox="0 0 30 24"
        style={{
          position: 'absolute',
          left: 11,
          top: 10,
          pointerEvents: 'none',
          zIndex: 2,
          overflow: 'visible',
        }}
      >
        <path
          d="M 4 19 C 4 9, 11 4, 23 4"
          fill="none"
          stroke="#181615"
          strokeWidth="4.6"
          strokeLinecap="round"
          opacity="0.88"
        />
      </svg>

      {/* Fixed-aspect lower-right inner corner sketch highlight */}
      <svg
        width="32"
        height="24"
        viewBox="0 0 32 24"
        style={{
          position: 'absolute',
          right: 11,
          bottom: 10,
          pointerEvents: 'none',
          zIndex: 2,
          overflow: 'visible',
        }}
      >
        <path
          d="M 7 19 C 19 19, 27 14, 28 4"
          fill="none"
          stroke="#181615"
          strokeWidth="4.6"
          strokeLinecap="round"
          opacity="0.88"
        />
      </svg>

      {/* Non-stretching curved comma speech tail pointing down-left toward the mascot */}
      <svg
        width="54"
        height="42"
        viewBox="0 0 54 42"
        style={{
          position: 'absolute',
          left: 34,
          bottom: -28,
          pointerEvents: 'none',
          zIndex: 2,
          overflow: 'visible',
        }}
      >
        {/* White bridge filling seamlessly into bubble interior across bottom outline */}
        <path
          d="M 15 2 L 42 2 L 41 12 C 39 24, 24 34, 6 37 C 19 27, 21 17, 15 11 Z"
          fill="#FFFDF9"
        />
        {/* Tapered comma outline curves */}
        <path
          d="M 15 10 C 22 17, 19 28, 6 37 C 27 34, 41 21, 41 10"
          fill="none"
          stroke="#181615"
          strokeWidth="6.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${filterId})`}
        />
      </svg>

      {/* Text Content cleanly padded inside sketchy frame */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          padding: '22px 36px 24px 38px',
        }}
      >
        {children}
      </div>
    </div>
  );
};
