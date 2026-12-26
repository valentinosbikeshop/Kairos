'use client';

import React from 'react';
import {
  CloudPuppyMini,
  CreamBearMini,
  RibbonBunnyMini,
  StarCloudMini,
} from '@/components/gabi/GabiMascots';

/** Tiny companion peeking beside the header brand without adding row height. */
export function GabiHeaderCompanion({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none select-none inline-flex shrink-0 items-center justify-center -my-1"
    >
      <CloudPuppyMini className="h-[24px] w-[34px] gabi-mascot-bob" />
    </span>
  );
}

/** Miniature mascot peeking along the top-left edge of the bottom nav bar. */
export function GabiCornerPeek({ active, tab }: { active: boolean; tab?: string }) {
  if (!active) return null;

  let mascot: React.ReactNode;
  switch (tab) {
    case 'timer':
      mascot = <StarCloudMini className="h-[24px] w-[34px]" />;
      break;
    case 'analytics':
      mascot = <CreamBearMini className="h-[26px] w-[30px]" />;
      break;
    case 'history':
      mascot = <RibbonBunnyMini className="h-[27px] w-[30px]" />;
      break;
    case 'workout':
    default:
      mascot = <CloudPuppyMini className="h-[25px] w-[35px]" />;
      break;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-x-0 bottom-[calc(var(--k-nav-h)+var(--k-safe-bottom)-4px)] z-[41] mx-auto flex w-full md:max-w-[460px] justify-start px-2.5 opacity-95"
    >
      <div className="gabi-mascot-peek drop-shadow-[0_2px_6px_rgb(var(--gabi-shadow-ink)/0.16)]">
        {mascot}
      </div>
    </div>
  );
}

/** Ultra-subtle pastel ribbon bar & sparkle indicator for the active nav tab. */
export function GabiNavAccent({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <span
      aria-hidden="true"
      className="k-nav-pill-enter pointer-events-none select-none absolute top-[1px] flex items-center gap-0.5"
    >
      <span className="h-[2.5px] w-4 rounded-full bg-gothic" />
      <svg
        viewBox="0 0 12 12"
        fill="none"
        className="h-2.5 w-2.5 gabi-sparkle-soft"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M6 1L7.3 4.7L11 6L7.3 7.3L6 11L4.7 7.3L1 6L4.7 4.7L6 1Z"
          fill="#F3AFC6"
          stroke="#2A5BA0"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
