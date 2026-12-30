"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type AdPlacement = "header" | "sidebar" | "content" | "footer";

interface AdSlotProps {
  placement: AdPlacement;
  className?: string;
}

const PLACEMENT_META: Record<
  AdPlacement,
  { label: string; minHeight: string; format: string }
> = {
  header: {
    label: "Banner Ad Placement (728×90 / Responsive)",
    minHeight: "min-h-[88px]",
    format: "horizontal",
  },
  sidebar: {
    label: "Sidebar Ad Placement (300×250 / 300×600)",
    minHeight: "min-h-[260px]",
    format: "vertical",
  },
  content: {
    label: "In-Content Ad Placement (Responsive)",
    minHeight: "min-h-[96px]",
    format: "auto",
  },
  footer: {
    label: "Footer Ad Placement (728×90 / Responsive)",
    minHeight: "min-h-[88px]",
    format: "horizontal",
  },
};

export function AdSlot({ placement, className }: AdSlotProps) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const meta = PLACEMENT_META[placement];

  return (
    <aside
      aria-label={`Advertisement (${placement})`}
      data-ad-placement={placement}
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-dashed border-border bg-card/75 p-3 text-center select-none",
        meta.minHeight,
        "flex flex-col items-center justify-center gap-1",
        className
      )}
    >
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Advertisement
      </span>
      {adsenseClient ? (
        <ins
          className="adsbygoogle block w-full"
          data-ad-client={adsenseClient}
          data-ad-format={meta.format}
          data-full-width-responsive="true"
        />
      ) : (
        <p className="text-xs font-medium text-muted-foreground">{meta.label}</p>
      )}
    </aside>
  );
}
