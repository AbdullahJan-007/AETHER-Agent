"use client";

import React, { useId } from "react";

interface AetherLogoProps {
  className?: string;
  size?: number;
}

/**
 * Precision 3-tone AETHER Prism mark blending Cobalt, Teal, and Warm Copper
 * for crisp contrast on both Obsidian Dark and Light Studio surfaces.
 */
export function AetherLogo({ className = "", size = 24 }: AetherLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradLeft = `aether-l-${uid}`;
  const gradRight = `aether-r-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AETHER"
      role="img"
    >
      <defs>
        <linearGradient id={gradLeft} x1="12" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={gradRight} x1="32" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
      </defs>
      <path d="M32 6L10 56H21.5L32 29.5V6Z" fill={`url(#${gradLeft})`} />
      <path d="M32 6L54 56H42.5L32 29.5V6Z" fill={`url(#${gradRight})`} />
      <path d="M24.5 41.5H39.5L42.5 48.5H21.5L24.5 41.5Z" fill="#F59E0B" />
    </svg>
  );
}
