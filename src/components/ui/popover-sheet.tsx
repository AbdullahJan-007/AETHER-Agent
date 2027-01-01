"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { IconButton } from "./icon-button";

export interface PopoverSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  align?: "left" | "right";
  children: React.ReactNode;
}

/**
 * Mobile-safe floating popover sheet.
 * Anchors full-width with 12px horizontal margin on small phones (`fixed inset-x-3 top-14`),
 * and snaps cleanly to its trigger corner on `sm+` screens. Always includes click-outside
 * dismissal and Escape key close so popovers never clip off-screen or stay stuck.
 */
export function PopoverSheet({
  isOpen,
  onClose,
  title,
  align = "right",
  children,
}: PopoverSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const alignClass = align === "left" ? "sm:left-0" : "sm:right-0";

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-[#18181B]/20 sm:bg-transparent"
      />
      <div
        role="dialog"
        aria-label={title}
        className={`fixed inset-x-3 top-14 z-50 sm:absolute sm:inset-x-auto sm:top-11 sm:w-80 ${alignClass} bg-white border border-[#D1CEC5] rounded-xl shadow-lg p-3.5 text-[#18181B] max-h-[80dvh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#E5E3DC]">
          <span className="text-xs font-semibold text-[#18181B]">{title}</span>
          <IconButton
            size="sm"
            label={`Close ${title}`}
            icon={<X className="w-3.5 h-3.5" aria-hidden="true" />}
            onClick={onClose}
          />
        </div>
        {children}
      </div>
    </>
  );
}
