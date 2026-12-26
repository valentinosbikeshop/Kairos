import React from 'react';

export interface GabiMascotProps {
  className?: string;
}

const C = {
  o: '#5A4A52',
  w: '#FFFCFD',
  c: '#F7E9DE',
  b: '#F4AFC4',
  s: '#8BBDF0',
  p: '#F3AFC6',
  g: '#FFE19E',
} as const;

const svgBase = {
  fill: 'none',
} as const;

/** Floppy-eared cloud puppy with a tiny sky ribbon bow and blush cheeks. */
export function CloudPuppyMini({ className = 'h-8 w-10' }: GabiMascotProps) {
  return (
    <svg {...svgBase} aria-hidden="true" focusable="false" viewBox="0 0 56 40" className={`pointer-events-none select-none shrink-0 ${className}`}>
      <path d="M17 19C10 18 3.5 21 3 26.2C2.6 30.2 6.8 31.8 11.4 29.8C13.8 28.8 15.8 27 17.5 25" fill={C.w} stroke={C.o} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M39 19C46 18 52.5 21 53 26.2C53.4 30.2 49.2 31.8 44.6 29.8C42.2 28.8 40.2 27 38.5 25" fill={C.w} stroke={C.o} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M41.5 31.2C44.8 30.8 46.2 33.4 44.2 35.4C42.4 37.2 39.2 36.2 39.4 33.8" fill={C.w} stroke={C.o} strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="28" cy="23.5" rx="13.5" ry="11.5" fill={C.w} stroke={C.o} strokeWidth="1.8" />
      <path d="M19.5 14.5C16.2 12.2 14.8 14.4 16.2 16.4C17.2 17.6 18.7 16.5 19.5 15.4M20.2 14.8C22.8 11.9 24.9 13.7 23.7 16C22.9 17.5 21.1 16.6 20.2 15.5" fill={C.s} stroke={C.o} strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="19.9" cy="15.2" r="1.4" fill={C.w} stroke={C.o} strokeWidth="1.3" />
      <ellipse cx="20.4" cy="25.6" rx="2.7" ry="1.6" fill={C.b} opacity=".72" />
      <ellipse cx="35.6" cy="25.6" rx="2.7" ry="1.6" fill={C.b} opacity=".72" />
      <circle cx="22.8" cy="22.6" r="1.45" fill={C.o} />
      <circle cx="33.2" cy="22.6" r="1.45" fill={C.o} />
      <path d="M26 24.8C26.7 25.9 27.6 25.9 28 24.8C28.4 25.9 29.3 25.9 30 24.8" stroke={C.o} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Sweet mini bunny with soft upright ears and a sakura ribbon bow. */
export function RibbonBunnyMini({ className = 'h-8 w-8' }: GabiMascotProps) {
  return (
    <svg {...svgBase} aria-hidden="true" focusable="false" viewBox="0 0 48 44" className={`pointer-events-none select-none shrink-0 ${className}`}>
      <path d="M17.5 19.5C15 11.2 14.8 4.4 18.6 4.2C22 4 22.8 10.6 22 18M26 18C25.2 10.6 26 4 29.4 4.2C33.2 4.4 33 11.2 30.5 19.5" fill={C.w} stroke={C.o} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.4 15.8C17.4 11.4 17.5 7.8 18.9 7.8C20.2 7.8 20.5 11.3 20.1 15.6M27.9 15.6C27.5 11.3 27.8 7.8 29.1 7.8C30.5 7.8 30.6 11.4 29.6 15.8" fill={C.b} opacity=".52" />
      <ellipse cx="24" cy="27.5" rx="12.5" ry="10.8" fill={C.w} stroke={C.o} strokeWidth="1.8" />
      <path d="M29.4 17.6C27.2 15.4 25.8 17.4 27.2 19.2C28 20 29 19.1 29.4 18.2M30.1 17.6C32.4 15.4 34 17.3 32.6 19.2C31.7 20 30.6 19.1 30.1 18.2" fill={C.p} stroke={C.o} strokeWidth="1.35" strokeLinejoin="round" />
      <circle cx="29.8" cy="18.1" r="1.2" fill={C.w} stroke={C.o} strokeWidth="1.2" />
      <ellipse cx="16.8" cy="29.8" rx="2.4" ry="1.4" fill={C.b} opacity=".72" />
      <ellipse cx="31.2" cy="29.8" rx="2.4" ry="1.4" fill={C.b} opacity=".72" />
      <circle cx="19.5" cy="26.8" r="1.35" fill={C.o} />
      <circle cx="28.5" cy="26.8" r="1.35" fill={C.o} />
      <path d="M22.8 29.4L24 30.3L25.2 29.4" stroke={C.o} strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Cozy cream bear with round ears and a miniature sky heart badge. */
export function CreamBearMini({ className = 'h-8 w-8' }: GabiMascotProps) {
  return (
    <svg {...svgBase} aria-hidden="true" focusable="false" viewBox="0 0 48 42" className={`pointer-events-none select-none shrink-0 ${className}`}>
      <circle cx="13.5" cy="13.5" r="5" fill={C.c} stroke={C.o} strokeWidth="1.8" />
      <circle cx="13.5" cy="13.5" r="2.2" fill={C.b} opacity=".55" />
      <circle cx="34.5" cy="13.5" r="5" fill={C.c} stroke={C.o} strokeWidth="1.8" />
      <circle cx="34.5" cy="13.5" r="2.2" fill={C.b} opacity=".55" />
      <ellipse cx="24" cy="23.5" rx="13.2" ry="11.6" fill={C.c} stroke={C.o} strokeWidth="1.8" />
      <ellipse cx="24" cy="26.2" rx="4.6" ry="3.4" fill={C.w} />
      <ellipse cx="16" cy="26" rx="2.3" ry="1.4" fill={C.b} opacity=".68" />
      <ellipse cx="32" cy="26" rx="2.3" ry="1.4" fill={C.b} opacity=".68" />
      <circle cx="18.8" cy="22.4" r="1.4" fill={C.o} />
      <circle cx="29.2" cy="22.4" r="1.4" fill={C.o} />
      <ellipse cx="24" cy="25.2" rx="1.6" ry="1.15" fill={C.o} />
      <path d="M22.2 27.6C23.1 28.4 24.9 28.4 25.8 27.6" stroke={C.o} strokeWidth="1.35" strokeLinecap="round" />
      <path d="M24 38.6C24 38.6 19.6 35.9 20.1 33.8C20.5 32.1 22.8 32 24 33.6C25.2 32 27.5 32.1 27.9 33.8C28.4 35.9 24 38.6 24 38.6Z" fill={C.s} stroke={C.o} strokeWidth="1.35" strokeLinejoin="round" />
    </svg>
  );
}

/** Smiling pastel cloud paired with a crisp 4-point sparkle star. */
export function StarCloudMini({ className = 'h-8 w-10' }: GabiMascotProps) {
  return (
    <svg {...svgBase} aria-hidden="true" focusable="false" viewBox="0 0 54 38" className={`pointer-events-none select-none shrink-0 ${className}`}>
      <path d="M44 6L45.4 10.6L50 12L45.4 13.4L44 18L42.6 13.4L38 12L42.6 10.6L44 6Z" fill={C.g} stroke={C.o} strokeWidth="1.35" strokeLinejoin="round" />
      <path d="M12.5 31C8.2 31 5 27.9 5 24C5 20.6 7.5 17.8 10.8 17.2C11.9 12.6 16 9.5 21 9.5C24.8 9.5 28.2 11.4 30.1 14.5C31.2 14.1 32.4 13.9 33.6 13.9C38.2 13.9 42 17.5 42 22.2C42 27 38.2 31 33.4 31H12.5Z" fill={C.w} stroke={C.o} strokeWidth="1.8" strokeLinejoin="round" />
      <ellipse cx="16.6" cy="24.5" rx="2.3" ry="1.3" fill={C.b} opacity=".72" />
      <ellipse cx="30.6" cy="24.5" rx="2.3" ry="1.3" fill={C.b} opacity=".72" />
      <circle cx="19.2" cy="22" r="1.35" fill={C.o} />
      <circle cx="28" cy="22" r="1.35" fill={C.o} />
      <path d="M21.8 24.4C22.9 25.5 24.3 25.5 25.4 24.4" stroke={C.o} strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  );
}
