"use client";

import * as React from "react";
import { Download, Loader2, Minimize2, CheckCircle2, AlertTriangle, Gauge } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Progress, Switch } from "@/components/ui/primitives";
import {
  compressPdfToTargetSize,
  type CompressionResult,
} from "@/lib/pdf-organizer";
import { downloadUint8Array, formatBytes, sanitizeFilename, cn } from "@/lib/utils";

const PRESETS: { label: string; value: number; unit: "KB" | "MB" }[] = [
  { label: "20 KB", value: 20, unit: "KB" },
  { label: "50 KB", value: 50, unit: "KB" },
  { label: "100 KB", value: 100, unit: "KB" },
  { label: "200 KB", value: 200, unit: "KB" },
  { label: "500 KB", value: 500, unit: "KB" },
  { label: "1 MB", value: 1, unit: "MB" },
];

export function CompressPdfTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [targetValue, setTargetValue] = React.useState<string>("100");
  const [unit, setUnit] = React.useState<"KB" | "MB">("KB");
  const [grayscale, setGrayscale] = React.useState(false);
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [statusText, setStatusText] = React.useState("");
  const [result, setResult] = React.useState<CompressionResult | null>(null);

  const targetBytes = React.useMemo(() => {
    const num = parseFloat(targetValue);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round(num * (unit === "MB" ? 1024 * 1024 : 1024));
  }, [targetValue, unit]);

  const handleCompress = async () => {
    if (!files[0]) return;
    if (targetBytes < 5 * 1024) {
      toast.error("Please enter a target size of at least 5 KB.");
      return;
    }

    setProcessing(true);
    setProgress(4);
    setStatusText("Starting adaptive target-size compression...");
    setResult(null);

    try {
      const res = await compressPdfToTargetSize(
        files[0],
        targetBytes,
        { grayscale },
        (pct, status) => {
          setProgress(pct);
          if (status) setStatusText(status);
        }
      );
      setResult(res);
      if (res.targetMet) {
        toast.success(
          `Compressed to ${formatBytes(res.compressedSize)} (within ${targetValue} ${unit} target)!`
        );
      } else {
        toast.warning(
          `Reached smallest possible PDF size (${formatBytes(res.compressedSize)}). Try enabling Grayscale for further reduction.`
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to compress PDF.");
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
            setResult(null);
          }}
          disabled={processing}
        />

        {/* Target Size Selector Panel */}
        <div className="rounded-2xl border border-border bg-muted/40 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-primary" />
              <Label htmlFor="target-pdf-size" className="text-sm font-bold">
                Desired Output PDF Size
              </Label>
            </div>
            {files[0] && (
              <span className="text-xs font-semibold text-muted-foreground">
                Original file: <strong className="text-foreground">{formatBytes(files[0].size)}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Input
                id="target-pdf-size"
                type="number"
                min={5}
                step="any"
                value={targetValue}
                onChange={(e) => {
                  setTargetValue(e.target.value);
                  setResult(null);
                }}
                className="w-36 font-semibold text-base"
                placeholder="e.g. 50"
              />
              <div className="inline-flex rounded-lg border border-border bg-card p-1">
                {(["KB", "MB"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      setUnit(u);
                      setResult(null);
                    }}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                      unit === u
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
              <span className="text-xs font-semibold text-muted-foreground mr-1">Quick presets:</span>
              {PRESETS.map((p) => {
                const isActive =
                  String(p.value) === targetValue && p.unit === unit;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setTargetValue(String(p.value));
                      setUnit(p.unit);
                      setResult(null);
                    }}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-bold transition-all cursor-pointer",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-card text-foreground hover:border-primary/60 hover:bg-accent"
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Switch
              id="pdf-grayscale"
              checked={grayscale}
              onCheckedChange={(v) => {
                setGrayscale(v);
                setResult(null);
              }}
            />
            <Label htmlFor="pdf-grayscale" className="text-xs font-semibold cursor-pointer">
              Grayscale optimization (recommended for squeezing large scanned PDFs down to 20–50 KB)
            </Label>
          </div>
        </div>

        {processing && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-muted-foreground">
              <span>{statusText || "Compressing PDF..."}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {result && (
          <div
            className={cn(
              "rounded-2xl border p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
              result.targetMet
                ? "border-emerald-600/35 bg-emerald-500/10"
                : "border-amber-600/35 bg-amber-500/10"
            )}
          >
            <div className="space-y-1">
              <div
                className={cn(
                  "flex items-center gap-2 font-bold text-sm",
                  result.targetMet
                    ? "text-emerald-800 dark:text-emerald-300"
                    : "text-amber-900 dark:text-amber-300"
                )}
              >
                {result.targetMet ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {result.targetMet
                  ? `Target Met! Output is ${formatBytes(result.compressedSize)} (${result.savedPercent}% smaller)`
                  : `Minimum Size Reached: ${formatBytes(result.compressedSize)} (Target was ${formatBytes(result.targetSize)})`}
              </div>
              <p className="text-xs font-medium text-muted-foreground">
                {formatBytes(result.originalSize)} →{" "}
                <strong className="text-foreground">{formatBytes(result.compressedSize)}</strong> •{" "}
                {result.methodUsed}
              </p>
            </div>
            <Button
              type="button"
              onClick={() =>
                downloadUint8Array(
                  result.bytes,
                  `${sanitizeFilename(files[0]?.name || "document")}-${targetValue}${unit.toLowerCase()}.pdf`
                )
              }
            >
              <Download className="h-4 w-4" />
              Download PDF ({formatBytes(result.compressedSize)})
            </Button>
          </div>
        )}

        <Button
          type="button"
          size="lg"
          disabled={!files[0] || targetBytes < 5 * 1024 || processing}
          onClick={handleCompress}
        >
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Minimize2 className="h-4 w-4" />
          )}
          {processing
            ? "Optimizing to Target Size..."
            : `Compress PDF to ${targetValue || "?"} ${unit}`}
        </Button>
      </CardContent>
    </Card>
  );
}
