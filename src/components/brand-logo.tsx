import * as React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  /** "mark" zooms cleanly into the S-ribbon emblem for compact icon slots; "full" shows the complete logo */
  variant?: "mark" | "full";
  className?: string;
}

export function BrandLogo({ variant = "mark", className }: BrandLogoProps) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-xl border border-slate-900/15 dark:border-white/15 bg-[#0f1826] shadow-xs",
        variant === "mark" ? "h-10 w-10" : "h-16 w-16",
        className
      )}
    >
      <img
        src="/ShashDoc_logo.webp"
        alt="ShashDoc logo"
        loading="eager"
        decoding="async"
        className={cn(
          "h-full w-full object-cover select-none",
          variant === "mark" ? "object-[50%_18%] scale-[1.32]" : "object-center"
        )}
      />
    </div>
  );
}
