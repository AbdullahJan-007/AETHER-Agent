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
    "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)] active:bg-[var(--surface-active)]",
  subtle:
    "bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)]",
  accent: "studio-cta",
  danger: "text-[var(--status-error)] hover:bg-[var(--status-error-bg)]",
};

const DOT_CLASSES: Record<NonNullable<IconButtonProps["dotColor"]>, string> = {
  success: "bg-[#14B8A6]",
  warning: "bg-[#F59E0B]",
  error: "bg-[#FB7185]",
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

  const activeClass = active
    ? "bg-[var(--surface-hover)] text-[var(--ink-primary)] border border-[var(--border-strong)]"
    : "";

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
