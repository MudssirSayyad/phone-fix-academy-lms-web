import React from 'react';
import { cn } from '@/lib/utils';

interface CircuitDoodlePatternProps {
  variant?: 'dark' | 'light';
  animated?: boolean;
  className?: string;
}

/**
 * Crisp PCB circuit-board, microchip, and solder-via SVG background pattern
 * matching the Phone Fix Academy Android app aesthetic.
 */
export function CircuitDoodlePattern({
  variant = 'light',
  animated = true,
  className,
}: CircuitDoodlePatternProps) {
  const strokeColor =
    variant === 'dark' ? 'rgba(125, 211, 252, 0.16)' : 'rgba(29, 78, 216, 0.08)';
  const accentColor =
    variant === 'dark' ? 'rgba(52, 211, 153, 0.24)' : 'rgba(13, 148, 136, 0.12)';
  const chipFill =
    variant === 'dark' ? 'rgba(15, 23, 42, 0.35)' : 'rgba(239, 246, 255, 0.5)';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden select-none',
        className
      )}
    >
      <svg
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1200 720"
      >
        <defs>
          <pattern
            id={`pcb-grid-${variant}`}
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
          >
            {/* Orthogonal + 45deg PCB Traces */}
            <path
              d="M 0 40 H 64 L 84 60 H 160"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 40 240 V 176 L 60 156 V 104"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 180 0 V 50 L 200 70 H 240"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M 110 240 V 196 L 132 174 H 210 L 226 190 H 240"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Signal flow trace */}
            <path
              d="M 0 130 H 46 L 68 108 H 138 L 154 124 H 240"
              fill="none"
              stroke={accentColor}
              strokeWidth="1.6"
              strokeDasharray="8 10"
              className={animated ? 'animate-pcb-flow' : undefined}
            />

            {/* Microchip IC Package */}
            <g transform="translate(150, 74)">
              <rect
                x="0"
                y="0"
                width="36"
                height="36"
                rx="6"
                fill={chipFill}
                stroke={strokeColor}
                strokeWidth="1.6"
              />
              <rect
                x="9"
                y="9"
                width="18"
                height="18"
                rx="3"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.2"
              />
              {/* IC Pins */}
              <path
                d="M -6 10 H 0 M -6 18 H 0 M -6 26 H 0 M 36 10 H 42 M 36 18 H 42 M 36 26 H 42 M 10 -6 V 0 M 18 -6 V 0 M 26 -6 V 0 M 10 36 V 42 M 18 36 V 42 M 26 36 V 42"
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>

            {/* Solder Vias / Pads */}
            <circle cx="60" cy="104" r="3.5" fill="none" stroke={accentColor} strokeWidth="1.6" />
            <circle cx="160" cy="60" r="3.5" fill="none" stroke={strokeColor} strokeWidth="1.6" />
            <circle cx="110" cy="240" r="3" fill={accentColor} />
            <circle cx="180" cy="156" r="4" fill="none" stroke={accentColor} strokeWidth="1.5" />
            <circle cx="84" cy="196" r="2.8" fill={strokeColor} />
          </pattern>
        </defs>
        <rect width="1200" height="720" fill={`url(#pcb-grid-${variant})`} />
      </svg>
    </div>
  );
}
