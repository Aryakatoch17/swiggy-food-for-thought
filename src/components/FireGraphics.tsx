'use client';

import React from 'react';

interface FlameEdgeProps {
  color?: string;
  flip?: boolean;
  className?: string;
}

/**
 * Bold organic flame silhouette edge divider inspired by the FireFork brand aesthetic.
 */
export function FlameEdge({ color = '#F4F1EC', flip = false, className = '' }: FlameEdgeProps) {
  return (
    <svg
      viewBox="0 0 1200 72"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block w-full h-6 sm:h-9 pointer-events-none select-none ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <path
        fill={color}
        d="M0,72 L0,46 C22,52 34,26 48,14 C56,28 52,42 66,46 C82,50 92,18 110,4 C116,24 114,42 128,44 C146,48 158,32 174,20 C178,34 186,44 202,42 C222,40 232,12 252,2 C258,24 256,42 276,46 C294,50 304,30 322,16 C328,32 338,44 358,44 C378,44 388,18 408,6 C416,24 414,40 434,44 C452,48 464,34 480,18 C488,32 496,44 514,44 C534,44 548,10 568,0 C574,22 574,40 594,44 C612,48 624,28 640,16 C648,30 658,44 676,44 C696,44 708,20 728,6 C734,24 736,42 756,44 C774,46 786,30 802,18 C810,34 820,44 838,44 C858,44 872,12 892,4 C898,26 896,42 918,46 C936,50 946,32 962,18 C970,34 980,44 1000,44 C1020,44 1032,18 1052,6 C1058,24 1058,42 1078,44 C1098,46 1110,28 1126,14 C1134,30 1144,44 1164,44 C1180,44 1190,34 1200,26 L1200,72 Z"
      />
    </svg>
  );
}

/**
 * Custom bold flame-fork emblem mark for Swiggy CampusPass+.
 */
export function CampusFlameLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M21.5 3C21.5 3 27 8.8 27 14.5C27 16.5 26.2 18.2 25 19.5C26.5 19.1 28 17.8 28.8 16C31.8 19.2 33 23.1 32 27.2C30.8 32.3 26.1 36.5 20.1 36.5C13.6 36.5 8.5 31.6 8.5 24.8C8.5 18.9 12.6 14.8 15.2 12.1C15.1 14.4 16 16.1 17.1 17.2C16.2 12.1 18.8 6.8 21.5 3Z"
        fill="currentColor"
      />
      <path
        d="M17.5 18.5V24.5M20 17.2V24.5M22.5 18.5V24.5M17.5 24.2C17.5 26 22.5 26 22.5 24.2M20 25.5V33"
        stroke="#12100E"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Circular stamp badge echoing the bottom-right seal on the FireFork poster.
 */
export function CircularStampSeal({
  label = '• VERIFIED PASS • CAMPUS 2.0 ',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div className={`relative w-24 h-24 sm:w-28 sm:h-28 select-none ${className}`}>
      <svg viewBox="0 0 120 120" className="w-full h-full animate-spin-slow">
        <defs>
          <path
            id="stampCirclePath"
            d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
          />
        </defs>
        <circle cx="60" cy="60" r="56" fill="#12100E" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
        <text fill="#FFFFFF" fontSize="9.8" fontWeight="700" letterSpacing="2.4">
          <textPath href="#stampCirclePath">{label}</textPath>
        </text>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-11 h-11 rounded-full bg-[#FF3B00] flex items-center justify-center text-white shadow-lg">
          <CampusFlameLogo className="w-7 h-7" />
        </div>
      </div>
    </div>
  );
}
