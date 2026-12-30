"use client";

import * as React from "react";
import {
  Download,
  Loader2,
  Archive,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Crop,
  Sparkles,
  Link2,
  Unlink2,
} from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Progress, Slider } from "@/components/ui/primitives";
import {
  bundleImagesAsZip,
  compressImageFile,
  compressImageToTargetSize,
  convertImageFormat,
  cropImageFile,
  loadImageDimensions,
  resizeImageFile,
  type ProcessedImageResult,
} from "@/lib/image-tools";
import { extractEmbeddedImagesFromPdf, type ExtractedPdfImage } from "@/lib/pdf-client";
import { downloadBlob, formatBytes, sanitizeFilename, cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Batch Image Compressor / Resizer / Format Converters                      */
/* -------------------------------------------------------------------------- */
export type BatchImageMode = "compress" | "resize" | "png-to-jpg" | "jpg-to-png" | "webp";

export function BatchImageTool({ mode }: { mode: BatchImageMode }) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [compressMode, setCompressMode] = React.useState<"target" | "quality">("target");
  const [targetSizeVal, setTargetSizeVal] = React.useState<string>("50");
  const [targetUnit, setTargetUnit] = React.useState<"KB" | "MB">("KB");
  const [quality, setQuality] = React.useState(80);
  const [maxDimension, setMaxDimension] = React.useState<string>("");
  const [targetMime, setTargetMime] = React.useState<"auto" | "image/jpeg" | "image/png" | "image/webp">(
    mode === "png-to-jpg"
      ? "image/jpeg"
      : mode === "jpg-to-png"
        ? "image/png"
        : mode === "webp"
          ? "image/webp"
          : "image/jpeg"
  );
  const [bgColor, setBgColor] = React.useState("#ffffff");

  // Resize options
  const [resizeBy, setResizeBy] = React.useState<"pixels" | "percent">("pixels");
  const [width, setWidth] = React.useState(1280);
  const [height, setHeight] = React.useState(720);
  const [percent, setPercent] = React.useState(50);
  const [lockAspect, setLockAspect] = React.useState(true);
  const [origRatio, setOrigRatio] = React.useState<number>(16 / 9);

  const [processing, setProcessing] = React.useState(false);
  const [results, setResults] = React.useState<ProcessedImageResult[]>([]);

  React.useEffect(() => {
    return () => results.forEach((r) => URL.revokeObjectURL(r.url));
  }, [results]);

  const handleFilesChange = async (next: File[]) => {
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setResults([]);
    setFiles(next);

    if (mode === "resize" && next[0]) {
      try {
        const dims = await loadImageDimensions(next[0]);
        setWidth(dims.width);
        setHeight(dims.height);
        setOrigRatio(dims.width / Math.max(1, dims.height));
      } catch {
        // Ignore
      }
    }
  };

  const handleProcess = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    results.forEach((r) => URL.revokeObjectURL(r.url));
    setResults([]);

    try {
      const out: ProcessedImageResult[] = [];
      for (const f of files) {
        if (mode === "compress") {
          const maxDim = parseInt(maxDimension, 10);
          if (compressMode === "target") {
            const num = parseFloat(targetSizeVal);
            const targetBytes = Math.round(
              (Number.isFinite(num) && num > 0 ? num : 50) *
                (targetUnit === "MB" ? 1024 * 1024 : 1024)
            );
            const effectiveMime: "image/jpeg" | "image/webp" =
              targetMime === "image/webp" ? "image/webp" : "image/jpeg";
            out.push(
              await compressImageToTargetSize(f, targetBytes, {
                outputMime: effectiveMime,
                maxDimension: Number.isFinite(maxDim) && maxDim > 0 ? maxDim : undefined,
              })
            );
          } else {
            out.push(
              await compressImageFile(f, {
                quality: quality / 100,
                outputMime: targetMime,
                maxDimension: Number.isFinite(maxDim) && maxDim > 0 ? maxDim : undefined,
              })
            );
          }
        } else if (mode === "resize") {
          out.push(
            await resizeImageFile(f, {
              width: resizeBy === "pixels" ? width : undefined,
              height: resizeBy === "pixels" ? height : undefined,
              percent: resizeBy === "percent" ? percent : undefined,
              maintainAspect: lockAspect,
              quality: quality / 100,
            })
          );
        } else if (mode === "png-to-jpg") {
          out.push(await convertImageFormat(f, "image/jpeg", quality / 100, bgColor));
        } else if (mode === "jpg-to-png") {
          out.push(await convertImageFormat(f, "image/png", 1));
        } else {
          const mime = targetMime === "auto" ? "image/webp" : targetMime;
          out.push(await convertImageFormat(f, mime, quality / 100, bgColor));
        }
      }
      setResults(out);
      toast.success(`Processed ${out.length} image(s) successfully!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image processing failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadZip = async () => {
    const zip = await bundleImagesAsZip(
      results.map((r) => ({ filename: r.outputName, blob: r.blob }))
    );
    downloadBlob(zip, `shashdoc-images-${mode}.zip`);
  };

  const accept =
    mode === "png-to-jpg"
      ? "image/png,.png"
      : mode === "jpg-to-png"
        ? "image/jpeg,.jpg,.jpeg"
        : "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

  const acceptLabel =
    mode === "png-to-jpg"
      ? "PNG images"
      : mode === "jpg-to-png"
        ? "JPG / JPEG images"
        : "JPG, PNG, or WebP images";

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept={accept}
          acceptLabel={acceptLabel}
          multiple
          files={files}
          onFilesChange={handleFilesChange}
          disabled={processing}
        />

        {/* Controls per mode */}
        {mode === "compress" && (
          <div className="space-y-4 rounded-2xl border border-border bg-muted/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-border bg-card p-1">
                <button
                  type="button"
                  onClick={() => setCompressMode("target")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                    compressMode === "target"
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-accent"
                  )}
                >
                  Target File Size (KB / MB)
                </button>
                <button
                  type="button"
                  onClick={() => setCompressMode("quality")}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                    compressMode === "quality"
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-accent"
                  )}
                >
                  Manual Quality %
                </button>
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                Exact KB tuning for forms, passports &amp; web uploads
              </span>
            </div>

            {compressMode === "target" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={2}
                      step="any"
                      aria-label="Target image size"
                      value={targetSizeVal}
                      onChange={(e) => setTargetSizeVal(e.target.value)}
                      className="w-32 font-bold text-base"
                      placeholder="50"
                    />
                    <div className="inline-flex rounded-lg border border-border bg-card p-1">
                      {(["KB", "MB"] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setTargetUnit(u)}
                          className={cn(
                            "rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                            targetUnit === u
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground hover:bg-accent"
                          )}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "10 KB", v: "10", u: "KB" as const },
                      { label: "20 KB", v: "20", u: "KB" as const },
                      { label: "50 KB", v: "50", u: "KB" as const },
                      { label: "100 KB", v: "100", u: "KB" as const },
                      { label: "200 KB", v: "200", u: "KB" as const },
                      { label: "500 KB", v: "500", u: "KB" as const },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setTargetSizeVal(preset.v);
                          setTargetUnit(preset.u);
                        }}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer",
                          targetSizeVal === preset.v && targetUnit === preset.u
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:border-primary/60 hover:bg-accent"
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 max-w-lg">
                  <div className="space-y-1">
                    <Label>Output Format</Label>
                    <select
                      value={targetMime === "image/webp" ? "image/webp" : "image/jpeg"}
                      onChange={(e) => setTargetMime(e.target.value as typeof targetMime)}
                      className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                    >
                      <option value="image/jpeg">JPG / JPEG (Universal)</option>
                      <option value="image/webp">WebP (Sharper at tiny KB)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Max Dimension Cap (px, optional)</Label>
                    <Input
                      type="number"
                      placeholder="Auto-fit for target KB"
                      value={maxDimension}
                      onChange={(e) => setMaxDimension(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label>Compression Quality</Label>
                    <span className="font-semibold text-muted-foreground">{quality}%</span>
                  </div>
                  <Slider
                    value={[quality]}
                    min={15}
                    max={95}
                    step={5}
                    onValueChange={([v]) => setQuality(v)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Output Format</Label>
                  <select
                    value={targetMime}
                    onChange={(e) => setTargetMime(e.target.value as typeof targetMime)}
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                  >
                    <option value="auto">Smart Auto (Best Size)</option>
                    <option value="image/webp">WebP (Smallest)</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/png">PNG</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Max Width/Height (px, optional)</Label>
                  <Input
                    type="number"
                    placeholder="Keep original"
                    value={maxDimension}
                    onChange={(e) => setMaxDimension(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {mode === "resize" && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={resizeBy === "pixels" ? "default" : "outline"}
                onClick={() => setResizeBy("pixels")}
              >
                By Exact Pixels
              </Button>
              <Button
                type="button"
                size="sm"
                variant={resizeBy === "percent" ? "default" : "outline"}
                onClick={() => setResizeBy("percent")}
              >
                By Percentage
              </Button>
            </div>

            {resizeBy === "pixels" ? (
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-36 space-y-1">
                  <Label>Width (px)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={width}
                    onChange={(e) => {
                      const w = Math.max(1, parseInt(e.target.value || "1", 10));
                      setWidth(w);
                      if (lockAspect) setHeight(Math.max(1, Math.round(w / origRatio)));
                    }}
                  />
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant={lockAspect ? "default" : "outline"}
                  title="Lock aspect ratio"
                  onClick={() => setLockAspect((l) => !l)}
                >
                  {lockAspect ? <Link2 className="h-4 w-4" /> : <Unlink2 className="h-4 w-4" />}
                </Button>
                <div className="w-36 space-y-1">
                  <Label>Height (px)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={height}
                    onChange={(e) => {
                      const h = Math.max(1, parseInt(e.target.value || "1", 10));
                      setHeight(h);
                      if (lockAspect) setWidth(Math.max(1, Math.round(h * origRatio)));
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-w-md">
                <div className="flex flex-wrap gap-2">
                  {[25, 50, 75, 150, 200].map((p) => (
                    <Button
                      key={p}
                      type="button"
                      size="sm"
                      variant={percent === p ? "default" : "outline"}
                      onClick={() => setPercent(p)}
                    >
                      {p}%
                    </Button>
                  ))}
                </div>
                <Slider
                  value={[percent]}
                  min={10}
                  max={250}
                  step={5}
                  onValueChange={([v]) => setPercent(v)}
                />
              </div>
            )}
          </div>
        )}

        {(mode === "png-to-jpg" || mode === "webp") && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 max-w-2xl">
            {mode === "webp" && (
              <div className="space-y-1">
                <Label>Convert To</Label>
                <select
                  value={targetMime}
                  onChange={(e) => setTargetMime(e.target.value as typeof targetMime)}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="image/webp">WebP</option>
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPG</option>
                </select>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Quality</Label>
                <span className="text-muted-foreground">{quality}%</span>
              </div>
              <Slider
                value={[quality]}
                min={30}
                max={100}
                step={5}
                onValueChange={([v]) => setQuality(v)}
              />
            </div>
            {(mode === "png-to-jpg" || targetMime === "image/jpeg") && (
              <div className="space-y-1">
                <Label>Transparency Fill</Label>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                />
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="lg" disabled={files.length === 0 || processing} onClick={handleProcess}>
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {processing
              ? "Processing..."
              : mode === "compress" && compressMode === "target"
                ? `Compress to ${targetSizeVal || "?"} ${targetUnit}`
                : `Process ${files.length || ""} Image${files.length === 1 ? "" : "s"}`}
          </Button>

          {results.length > 1 && (
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={handleDownloadZip}
              className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              <Archive className="h-4 w-4" />
              Download All ({results.length}) as ZIP
            </Button>
          )}
        </div>

        {results.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r, i) => {
              const deltaPct = Math.round(((r.originalSize - r.outputSize) / Math.max(1, r.originalSize)) * 100);
              return (
                <div
                  key={i}
                  className="rounded-xl border border-border bg-muted/20 p-3 flex flex-col gap-3"
                >
                  <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-checkerboard p-2">
                    <img src={r.url} alt={r.outputName} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{r.outputName}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {r.width}×{r.height} • {formatBytes(r.originalSize)} →{" "}
                        <strong className="text-foreground">{formatBytes(r.outputSize)}</strong>
                        {deltaPct > 0 ? ` (-${deltaPct}%)` : ""}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-8 w-8 shrink-0"
                      onClick={() => downloadBlob(r.blob, r.outputName)}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Interactive Visual Image Cropper                                          */
/* -------------------------------------------------------------------------- */
export function ImageCropperTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [naturalDims, setNaturalDims] = React.useState({ w: 0, h: 0 });
  const [box, setBox] = React.useState({ x: 10, y: 10, w: 80, h: 80 }); // %
  const [aspect, setAspect] = React.useState<number | null>(null);
  const [rotation, setRotation] = React.useState(0);
  const [flipH, setFlipH] = React.useState(false);
  const [flipV, setFlipV] = React.useState(false);
  const [outputMime, setOutputMime] = React.useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [processing, setProcessing] = React.useState(false);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = React.useState<null | {
    mode: "move" | "se";
    startX: number;
    startY: number;
    orig: { x: number; y: number; w: number; h: number };
    rect: DOMRect;
  }>(null);

  React.useEffect(() => {
    if (!files[0]) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setPreviewUrl(url);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setBox({ x: 10, y: 10, w: 80, h: 80 });
    return () => URL.revokeObjectURL(url);
  }, [files]);

  const effectiveDims = React.useMemo(() => {
    const swap = rotation % 180 !== 0;
    return {
      w: swap ? naturalDims.h : naturalDims.w,
      h: swap ? naturalDims.w : naturalDims.h,
    };
  }, [naturalDims, rotation]);

  const applyAspectPreset = (ratio: number | null) => {
    setAspect(ratio);
    if (!ratio || !effectiveDims.w || !effectiveDims.h) return;
    const imgRatio = effectiveDims.w / effectiveDims.h;
    let wPct = 75;
    let hPct = (wPct * imgRatio) / ratio;
    if (hPct > 85) {
      hPct = 85;
      wPct = (hPct * ratio) / imgRatio;
    }
    setBox({
      x: (100 - wPct) / 2,
      y: (100 - hPct) / 2,
      w: wPct,
      h: hPct,
    });
  };

  React.useEffect(() => {
    if (!dragState) return;
    const onMove = (e: MouseEvent) => {
      const dx = ((e.clientX - dragState.startX) / dragState.rect.width) * 100;
      const dy = ((e.clientY - dragState.startY) / dragState.rect.height) * 100;
      if (dragState.mode === "move") {
        setBox({
          ...dragState.orig,
          x: Math.max(0, Math.min(100 - dragState.orig.w, dragState.orig.x + dx)),
          y: Math.max(0, Math.min(100 - dragState.orig.h, dragState.orig.y + dy)),
        });
      } else {
        const nw = Math.max(8, Math.min(100 - dragState.orig.x, dragState.orig.w + dx));
        let nh = Math.max(8, Math.min(100 - dragState.orig.y, dragState.orig.h + dy));
        if (aspect && effectiveDims.w && effectiveDims.h) {
          const imgRatio = effectiveDims.w / effectiveDims.h;
          nh = Math.min(100 - dragState.orig.y, (nw * imgRatio) / aspect);
        }
        setBox({ ...dragState.orig, w: nw, h: nh });
      }
    };
    const onUp = () => setDragState(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragState, aspect, effectiveDims]);

  const handleCropDownload = async () => {
    if (!files[0] || !effectiveDims.w) return;
    setProcessing(true);
    try {
      const res = await cropImageFile(
        files[0],
        {
          x: (box.x / 100) * effectiveDims.w,
          y: (box.y / 100) * effectiveDims.h,
          width: (box.w / 100) * effectiveDims.w,
          height: (box.h / 100) * effectiveDims.h,
        },
        { rotation, flipH, flipV, outputMime, quality: 0.94 }
      );
      downloadBlob(res.blob, res.outputName);
      URL.revokeObjectURL(res.url);
      toast.success(`Cropped to ${res.width}×${res.height}px and downloaded!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Crop failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          acceptLabel="an image to crop"
          files={files}
          onFilesChange={setFiles}
        />

        {previewUrl && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: "Free", val: null },
                  { label: "1:1", val: 1 },
                  { label: "16:9", val: 16 / 9 },
                  { label: "4:3", val: 4 / 3 },
                  { label: "3:2", val: 3 / 2 },
                ].map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    size="sm"
                    variant={aspect === preset.val ? "default" : "outline"}
                    onClick={() => applyAspectPreset(preset.val)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  90°
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={flipH ? "default" : "outline"}
                  onClick={() => setFlipH((f) => !f)}
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={flipV ? "default" : "outline"}
                  onClick={() => setFlipV((f) => !f)}
                >
                  <FlipVertical2 className="h-3.5 w-3.5" />
                </Button>
                <select
                  value={outputMime}
                  onChange={(e) => setOutputMime(e.target.value as typeof outputMime)}
                  className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>
            </div>

            <div className="flex justify-center rounded-2xl border border-border bg-muted/40 p-6 overflow-hidden">
              <div ref={stageRef} className="relative inline-block select-none overflow-hidden">
                <img
                  src={previewUrl}
                  alt="Crop stage"
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setNaturalDims({ w: img.naturalWidth, h: img.naturalHeight });
                  }}
                  style={{
                    transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                  }}
                  className="block max-h-[460px] max-w-full object-contain"
                />
                <div
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (!stageRef.current) return;
                    setDragState({
                      mode: "move",
                      startX: e.clientX,
                      startY: e.clientY,
                      orig: box,
                      rect: stageRef.current.getBoundingClientRect(),
                    });
                  }}
                  style={{
                    left: `${box.x}%`,
                    top: `${box.y}%`,
                    width: `${box.w}%`,
                    height: `${box.h}%`,
                  }}
                  className="absolute border-2 border-primary bg-primary/10 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] cursor-move"
                >
                  <div
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      if (!stageRef.current) return;
                      setDragState({
                        mode: "se",
                        startX: e.clientX,
                        startY: e.clientY,
                        orig: box,
                        rect: stageRef.current.getBoundingClientRect(),
                      });
                    }}
                    className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-primary cursor-se-resize shadow"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Selected Crop:{" "}
                <strong>
                  {Math.round((box.w / 100) * effectiveDims.w)} ×{" "}
                  {Math.round((box.h / 100) * effectiveDims.h)} px
                </strong>
              </p>
              <Button type="button" size="lg" onClick={handleCropDownload} disabled={processing}>
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Crop className="h-4 w-4" />
                )}
                Crop &amp; Download Image
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Extract Embedded Images from PDF                                          */
/* -------------------------------------------------------------------------- */
export function ExtractPdfImagesTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [images, setImages] = React.useState<ExtractedPdfImage[]>([]);
  const [scanned, setScanned] = React.useState(false);

  React.useEffect(() => {
    return () => images.forEach((img) => URL.revokeObjectURL(img.url));
  }, [images]);

  const handleExtract = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(5);
    setScanned(false);
    images.forEach((i) => URL.revokeObjectURL(i.url));
    setImages([]);

    try {
      const found = await extractEmbeddedImagesFromPdf(files[0], setProgress);
      setImages(found);
      setScanned(true);
      if (found.length === 0) {
        toast.info("No embedded raster images found in this PDF.");
      } else {
        toast.success(`Extracted ${found.length} embedded image(s)!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Extraction failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    const zip = await bundleImagesAsZip(
      images.map((img) => ({ filename: img.filename, blob: img.blob }))
    );
    downloadBlob(zip, `${sanitizeFilename(files[0]?.name || "pdf")}-images.zip`);
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept=".pdf,application/pdf"
          acceptLabel="a PDF file"
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            images.forEach((i) => URL.revokeObjectURL(i.url));
            setImages([]);
            setScanned(false);
          }}
          disabled={processing}
        />

        {processing && <Progress value={progress} />}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="lg" disabled={!files[0] || processing} onClick={handleExtract}>
            {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {processing ? "Scanning PDF..." : "Extract Embedded Images"}
          </Button>
          {images.length > 1 && (
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={handleDownloadAll}
              className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              <Archive className="h-4 w-4" />
              Download All ({images.length}) as ZIP
            </Button>
          )}
        </div>

        {scanned && images.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No embedded raster photos were found inside this PDF (it may contain only vector text/shapes).
            Use <strong>PDF to PNG</strong> to render full pages as images instead.
          </div>
        )}

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {images.map((img) => (
              <div
                key={img.id}
                className={cn("rounded-xl border border-border bg-muted/20 p-2.5 space-y-2")}
              >
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-lg bg-checkerboard p-1">
                  <img
                    src={img.url}
                    alt={img.filename}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">Page {img.pageNumber}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {img.width}×{img.height} • {formatBytes(img.blob.size)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="h-8 w-8 shrink-0"
                    onClick={() => downloadBlob(img.blob, img.filename)}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
