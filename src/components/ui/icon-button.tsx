"use client";

import React from "react";

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: React.ReactNode;
  label: string;
  variant?: "ghost" | "subtle" | "accent" | "danger";
  size?: "sm" | "md";
  active?: boolean;
  dotColor?: "success" | "warning" | "error" | null;
}

const VARIANT_CLASSES: Record<NonNullable<IconButtonProps["variant"]>, string> = {
  ghost:
    "text-[#52525B] hover:bg-[#ECEAE3] hover:text-[#18181B] active:bg-[#E4E1D8]",
  subtle:
    "bg-[#F4F3EF] border border-[#E5E3DC] text-[#18181B] hover:bg-[#ECEAE3]",
  accent: "bg-[#0F766E] text-white hover:bg-[#115E59]",
  danger: "text-[#BE123C] hover:bg-[#FFF1F2]",
};

const DOT_CLASSES: Record<NonNullable<IconButtonProps["dotColor"]>, string> = {
  success: "bg-[#047857]",
  warning: "bg-[#B45309]",
  error: "bg-[#BE123C]",
};

export function IconButton({
  icon,
  label,
  variant = "ghost",
  size = "md",
  active = false,
  dotColor = null,
  className = "",
  ...rest
}: IconButtonProps) {
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 min-w-[32px]"
      : "h-9 w-9 sm:h-8 sm:w-8 min-w-[36px] sm:min-w-[32px]";

  const activeClass = active ? "bg-[#ECEAE3] text-[#18181B]" : "";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`relative inline-flex items-center justify-center rounded-lg transition-colors duration-150 disabled:opacity-45 disabled:pointer-events-none shrink-0 ${sizeClass} ${VARIANT_CLASSES[variant]} ${activeClass} ${className}`}
      {...rest}
    >
      {icon}
      {dotColor && (
        <span
          aria-hidden="true"
          className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${DOT_CLASSES[dotColor]}`}
        />
      )}
    </button>
  );
}
