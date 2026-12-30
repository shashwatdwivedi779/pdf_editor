"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type AdPlacement = "header" | "sidebar" | "content" | "footer";

interface AdSlotProps {
  placement: AdPlacement;
  slotId?: string;
  className?: string;
}

const DEFAULT_ADSENSE_CLIENT = "ca-pub-8669544189706416";

const PLACEMENT_META: Record<
  AdPlacement,
  { minHeight: string; format: string }
> = {
  header: {
    minHeight: "min-h-[90px]",
    format: "horizontal",
  },
  sidebar: {
    minHeight: "min-h-[260px]",
    format: "vertical",
  },
  content: {
    minHeight: "min-h-[100px]",
    format: "auto",
  },
  footer: {
    minHeight: "min-h-[90px]",
    format: "horizontal",
  },
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({ placement, slotId, className }: AdSlotProps) {
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || DEFAULT_ADSENSE_CLIENT;
  const meta = PLACEMENT_META[placement];
  const pushedRef = React.useRef(false);

  React.useEffect(() => {
    if (pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors during dev/adblockers/double-mount
    }
  }, []);

  return (
    <aside
      aria-label={`Advertisement (${placement})`}
      data-ad-placement={placement}
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-border/70 bg-card/60 p-2 text-center select-none",
        meta.minHeight,
        "flex flex-col items-center justify-center gap-1",
        className
      )}
    >
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        Advertisement
      </span>
      <ins
        className="adsbygoogle block w-full"
        style={{ display: "block" }}
        data-ad-client={adsenseClient}
        {...(slotId ? { "data-ad-slot": slotId } : {})}
        data-ad-format={meta.format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
