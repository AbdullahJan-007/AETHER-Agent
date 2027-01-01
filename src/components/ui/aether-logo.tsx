"use client";

import React from "react";

interface AetherLogoProps {
  className?: string;
  size?: number;
  variant?: "light" | "dark";
}

/**
 * Architectural two-tone AETHER Prism mark (v3.0 Studio).
 * High-contrast monochrome graphite + deep slate-teal accent, zero AI-slop gradients.
 */
export function AetherLogo({
  className = "",
  size = 24,
  variant = "light",
}: AetherLogoProps) {
  const primary = variant === "dark" ? "#FAF9F7" : "#18181B";
  const secondary = variant === "dark" ? "#A1A1AA" : "#52525B";
  const accent = variant === "dark" ? "#2DD4BF" : "#0F766E";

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
      <path d="M32 6L10 56H21L32 29L32 6Z" fill={primary} />
      <path d="M32 6L54 56H43L32 29L32 6Z" fill={secondary} />
      <path d="M24.5 41H39.5L42.5 48H21.5L24.5 41Z" fill={accent} />
    </svg>
  );
}
