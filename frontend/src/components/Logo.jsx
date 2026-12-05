import React, { useId } from "react";

// The MediSync logo: a medical cross with a heartbeat line, plus the name.
// Drawn as SVG so it stays sharp at any size. `light` is for dark backgrounds.
export const LogoMark = ({ size = 36 }) => {
  const gradientId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#${gradientId})`} />
      <path d="M16.5 9h7v7.5H31v7h-7.5V31h-7v-7.5H9v-7h7.5z" fill="#fff" />
      <path
        d="M9.5 20h6l2.2-4.2 3.6 8.4 2.4-4.2h6.8"
        fill="none"
        stroke="#0f766e"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const Logo = ({ light = false, size = 36 }) => {
  return (
    <span className={light ? "logo logo-light" : "logo"}>
      <LogoMark size={size} />
      <span className="logo-text">
        Medi<span>Sync</span>
      </span>
    </span>
  );
};

export default Logo;
