"use client";

import * as React from "react";
import {
  Download,
  Loader2,
  Archive,
  ArrowUp,
  ArrowDown,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { Progress, Slider } from "@/components/ui/primitives";
import {
  imagesToPdf,
  pdfToImages,
  type ImagesToPdfOptions,
  type RenderedPdfImage,
} from "@/lib/pdf-converters";
import { downloadBlob, downloadUint8Array, formatBytes, sanitizeFilename } from "@/lib/utils";

export function PdfToImageTool({ format }: { format: "jpg" | "png" }) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [dpi, setDpi] = React.useState<72 | 150 | 300>(150);
  const [quality, setQuality] = React.useState(90);
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [images, setImages] = React.useState<RenderedPdfImage[]>([]);
  const [zipBlob, setZipBlob] = React.useState<Blob | null>(null);

  React.useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.url));
    };
  }, [images]);

  const handleConvert = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(5);
    images.forEach((img) => URL.revokeObjectURL(img.url));
    setImages([]);
    setZipBlob(null);

    try {
      const res = await pdfToImages(
        files[0],
        format,
        { dpi, quality: quality / 100 },
        setProgress
      );
      setImages(res.images);
      setZipBlob(res.zipBlob || null);
      toast.success(`Rendered ${res.images.length} ${format.toUpperCase()} image(s)!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to render PDF pages.");
    } finally {
      setProcessing(false);
    }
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
            setZipBlob(null);
          }}
          disabled={processing}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 max-w-lg">
          <div className="space-y-1.5">
            <Label>Resolution (DPI)</Label>
            <select
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value) as 72 | 150 | 300)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value={72}>72 DPI (Screen / Fast)</option>
              <option value={150}>150 DPI (Standard / Sharp)</option>
              <option value={300}>300 DPI (Print Quality)</option>
            </select>
          </div>

          {format === "jpg" && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>JPEG Quality</Label>
                <span className="text-muted-foreground">{quality}%</span>
              </div>
              <Slider
                value={[quality]}
                min={40}
                max={100}
                step={5}
                onValueChange={([v]) => setQuality(v)}
              />
            </div>
          )}
        </div>

        {processing && <Progress value={progress} />}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="lg" disabled={!files[0] || processing} onClick={handleConvert}>
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImageIcon className="h-4 w-4" />
            )}
            {processing ? "Rendering..." : `Convert PDF to ${format.toUpperCase()}`}
          </Button>

          {zipBlob && (
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={() =>
                downloadBlob(
                  zipBlob,
                  `${sanitizeFilename(files[0]?.name || "pages")}-${format}.zip`
                )
              }
              className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              <Archive className="h-4 w-4" />
              Download All ({images.length}) as ZIP
            </Button>
          )}
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {images.map((img) => (
              <div
                key={img.pageNumber}
                className="rounded-xl border border-border bg-muted/20 p-2.5 space-y-2"
              >
                <div className="flex h-40 items-center justify-center overflow-hidden rounded-lg bg-white p-1">
                  <img
                    src={img.url}
                    alt={`Page ${img.pageNumber}`}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">Page {img.pageNumber}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {img.width}×{img.height} • {formatBytes(img.blob.size)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="h-8 w-8 shrink-0"
                    aria-label={`Download page ${img.pageNumber}`}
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

export function ImagesToPdfTool({
  accept = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  acceptLabel = "JPG, PNG, or WebP images",
}: {
  accept?: string;
  acceptLabel?: string;
}) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [previews, setPreviews] = React.useState<string[]>([]);
  const [options, setOptions] = React.useState<ImagesToPdfOptions>({
    pageSize: "a4",
    orientation: "portrait",
    marginPt: 24,
  });
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const move = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= files.length) return;
    const copy = [...files];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setFiles(copy);
  };

  const handleBuild = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress(5);
    try {
      const bytes = await imagesToPdf(files, options, setProgress);
      const base =
        files.length === 1 ? sanitizeFilename(files[0].name, "images") : "images-combined";
      downloadUint8Array(bytes, `${base}.pdf`);
      toast.success(`Created PDF from ${files.length} image(s)!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create PDF.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept={accept}
          acceptLabel={acceptLabel}
          multiple
          files={files}
          onFilesChange={setFiles}
          disabled={processing}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Page Size</Label>
            <select
              value={options.pageSize}
              onChange={(e) =>
                setOptions((o) => ({
                  ...o,
                  pageSize: e.target.value as ImagesToPdfOptions["pageSize"],
                }))
              }
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="a3">A3</option>
              <option value="fit">Fit to Image Dimensions</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Orientation</Label>
            <select
              disabled={options.pageSize === "fit"}
              value={options.orientation}
              onChange={(e) =>
                setOptions((o) => ({
                  ...o,
                  orientation: e.target.value as "portrait" | "landscape",
                }))
              }
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-50"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Page Margin</Label>
            <select
              value={options.marginPt}
              onChange={(e) => setOptions((o) => ({ ...o, marginPt: Number(e.target.value) }))}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value={0}>No Margin (0 pt)</option>
              <option value={18}>Small (18 pt)</option>
              <option value={24}>Standard (24 pt)</option>
              <option value={48}>Wide (48 pt)</option>
            </select>
          </div>
        </div>

        {files.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="rounded-xl border border-border bg-muted/20 p-2 space-y-2"
              >
                <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg bg-white p-1">
                  {previews[idx] && (
                    <img
                      src={previews[idx]}
                      alt={f.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  )}
                </div>
                <p className="truncate text-[11px] font-medium">
                  {idx + 1}. {f.name}
                </p>
                <div className="flex items-center justify-between gap-1">
                  <div className="flex gap-0.5">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      disabled={idx === files.length - 1}
                      onClick={() => move(idx, 1)}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 text-muted-foreground hover:text-destructive"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {processing && <Progress value={progress} />}

        <Button type="button" size="lg" disabled={files.length === 0 || processing} onClick={handleBuild}>
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {processing ? "Building PDF..." : `Create PDF (${files.length} image${files.length === 1 ? "" : "s"})`}
        </Button>
      </CardContent>
    </Card>
  );
}
