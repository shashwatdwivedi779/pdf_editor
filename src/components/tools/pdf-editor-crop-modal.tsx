"use client";

import * as React from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CropModalProps {
  imageSrc: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

export function EditorImageCropModal({ imageSrc, onCancel, onConfirm }: CropModalProps) {
  const imgRef = React.useRef<HTMLImageElement>(null);
  const [box, setBox] = React.useState({ x: 10, y: 10, w: 80, h: 80 }); // percentages 0..100
  const [dragging, setDragging] = React.useState<null | {
    mode: "move" | "se";
    startX: number;
    startY: number;
    orig: { x: number; y: number; w: number; h: number };
    rect: DOMRect;
  }>(null);

  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const dxPct = ((e.clientX - dragging.startX) / dragging.rect.width) * 100;
      const dyPct = ((e.clientY - dragging.startY) / dragging.rect.height) * 100;
      if (dragging.mode === "move") {
        const nx = Math.max(0, Math.min(100 - dragging.orig.w, dragging.orig.x + dxPct));
        const ny = Math.max(0, Math.min(100 - dragging.orig.h, dragging.orig.y + dyPct));
        setBox({ ...dragging.orig, x: nx, y: ny });
      } else {
        const nw = Math.max(10, Math.min(100 - dragging.orig.x, dragging.orig.w + dxPct));
        const nh = Math.max(10, Math.min(100 - dragging.orig.y, dragging.orig.h + dyPct));
        setBox({ ...dragging.orig, w: nw, h: nh });
      }
    };
    const onUp = () => setDragging(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging]);

  const handleApply = () => {
    const img = imgRef.current;
    if (!img) return;
    const sx = Math.round((box.x / 100) * img.naturalWidth);
    const sy = Math.round((box.y / 100) * img.naturalHeight);
    const sw = Math.max(4, Math.round((box.w / 100) * img.naturalWidth));
    const sh = Math.max(4, Math.round((box.h / 100) * img.naturalHeight));

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const dataUrl = canvas.toDataURL("image/png");
    canvas.width = 0;
    canvas.height = 0;
    onConfirm(dataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold">Crop Inserted Image</h3>
            <p className="text-xs text-muted-foreground">
              Drag the selection frame to reposition, or drag the bottom-right corner handle to resize.
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center justify-center rounded-xl bg-muted/50 p-4 max-h-[60vh] overflow-hidden">
          <div ref={containerRef} className="relative inline-block select-none">
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop source"
              className="block max-h-[52vh] max-w-full object-contain"
              draggable={false}
            />
            {/* Crop Overlay Box */}
            <div
              onMouseDown={(e) => {
                e.preventDefault();
                if (!containerRef.current) return;
                setDragging({
                  mode: "move",
                  startX: e.clientX,
                  startY: e.clientY,
                  orig: box,
                  rect: containerRef.current.getBoundingClientRect(),
                });
              }}
              style={{
                left: `${box.x}%`,
                top: `${box.y}%`,
                width: `${box.w}%`,
                height: `${box.h}%`,
              }}
              className="absolute border-2 border-indigo-500 bg-indigo-500/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] cursor-move"
            >
              <div
                onMouseDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  if (!containerRef.current) return;
                  setDragging({
                    mode: "se",
                    startX: e.clientX,
                    startY: e.clientY,
                    orig: box,
                    rect: containerRef.current.getBoundingClientRect(),
                  });
                }}
                className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-indigo-600 cursor-se-resize shadow"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={handleApply}>
            <Check className="h-4 w-4" />
            Apply Crop
          </Button>
        </div>
      </div>
    </div>
  );
}
