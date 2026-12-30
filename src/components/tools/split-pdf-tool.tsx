"use client";

import * as React from "react";
import { Download, Loader2, Scissors, Archive } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Progress } from "@/components/ui/primitives";
import { renderPdfThumbnails, type RenderedThumbnail } from "@/lib/pdf-client";
import { splitPdf, type SplitResultItem } from "@/lib/pdf-organizer";
import { downloadBlob, downloadUint8Array, formatBytes, parsePageRanges, sanitizeFilename } from "@/lib/utils";

export function SplitPdfTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [thumbnails, setThumbnails] = React.useState<RenderedThumbnail[]>([]);
  const [loadingThumbs, setLoadingThumbs] = React.useState(false);
  const [mode, setMode] = React.useState<"ranges" | "fixed" | "all">("ranges");
  const [rangeInput, setRangeInput] = React.useState("1-1");
  const [chunkSize, setChunkSize] = React.useState(1);
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [results, setResults] = React.useState<{ items: SplitResultItem[]; zipBlob?: Blob } | null>(null);

  const file = files[0] || null;

  const handleFilesChange = async (nextFiles: File[]) => {
    setFiles(nextFiles);
    setResults(null);
    setThumbnails([]);
    if (!nextFiles[0]) return;

    setLoadingThumbs(true);
    try {
      const { pageCount, thumbnails: thumbs } = await renderPdfThumbnails(nextFiles[0], 0.35);
      setThumbnails(thumbs);
      setRangeInput(pageCount > 1 ? `1-${Math.ceil(pageCount / 2)}; ${Math.ceil(pageCount / 2) + 1}-${pageCount}` : "1");
    } catch {
      toast.error("Could not load this PDF. Make sure it is a valid, unlocked PDF.");
    } finally {
      setLoadingThumbs(false);
    }
  };

  const handleSplit = async () => {
    if (!file || thumbnails.length === 0) return;
    setProcessing(true);
    setProgress(5);
    try {
      let rangeGroups: number[][] | undefined;
      if (mode === "ranges") {
        const segments = rangeInput
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean);
        rangeGroups = segments.map((seg) => parsePageRanges(seg, thumbnails.length));
        if (rangeGroups.some((g) => g.length === 0)) {
          throw new Error("One of your page ranges had no valid pages.");
        }
      }

      const res = await splitPdf(
        file,
        mode,
        { chunkSize, rangeGroups },
        setProgress
      );
      setResults(res);
      toast.success(`Created ${res.items.length} split PDF ${res.items.length === 1 ? "file" : "files"}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to split PDF.");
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
          onFilesChange={handleFilesChange}
          disabled={processing}
        />

        {loadingThumbs && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Rendering page previews...
          </div>
        )}

        {thumbnails.length > 0 && (
          <>
            {/* Mode Selector */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { id: "ranges", title: "Custom Ranges", desc: "Split into specific groups (separate with ;)" },
                { id: "fixed", title: "Fixed Chunks", desc: "Every N pages into a new PDF" },
                { id: "all", title: "Every Page", desc: "1 separate PDF per page" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id as "ranges" | "fixed" | "all")}
                  className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    mode === opt.id
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
                </button>
              ))}
            </div>

            {mode === "ranges" && (
              <div className="space-y-2">
                <Label htmlFor="split-ranges">
                  Range Groups (separate output files with semicolons <code>;</code>, e.g.{" "}
                  <code>1-2; 3-5; 6</code>)
                </Label>
                <Input
                  id="split-ranges"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="1-2; 3-4"
                />
              </div>
            )}

            {mode === "fixed" && (
              <div className="max-w-xs space-y-2">
                <Label htmlFor="chunk-size">Pages per split PDF</Label>
                <Input
                  id="chunk-size"
                  type="number"
                  min={1}
                  max={thumbnails.length}
                  value={chunkSize}
                  onChange={(e) => setChunkSize(Math.max(1, parseInt(e.target.value || "1", 10)))}
                />
              </div>
            )}

            {/* Thumbnail Strip */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Document Pages ({thumbnails.length})
              </p>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6 max-h-64 overflow-y-auto p-1">
                {thumbnails.map((t) => (
                  <div
                    key={t.pageNumber}
                    className="rounded-lg border border-border bg-muted/20 p-1.5 text-center"
                  >
                    <img
                      src={t.dataUrl}
                      alt={`Page ${t.pageNumber}`}
                      className="mx-auto max-h-28 w-auto rounded object-contain bg-white"
                    />
                    <span className="mt-1 block text-[11px] font-medium text-muted-foreground">
                      Page {t.pageNumber}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {processing && <Progress value={progress} />}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" onClick={handleSplit} disabled={processing}>
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Scissors className="h-4 w-4" />
                )}
                {processing ? "Splitting..." : "Split PDF"}
              </Button>

              {results?.zipBlob && (
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() =>
                    downloadBlob(
                      results.zipBlob!,
                      `${sanitizeFilename(file?.name || "split")}-split-pdfs.zip`
                    )
                  }
                  className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                >
                  <Archive className="h-4 w-4" />
                  Download All as ZIP ({results.items.length} files)
                </Button>
              )}
            </div>

            {results && results.items.length > 0 && (
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Generated Files ({results.items.length})
                </p>
                <div className="divide-y divide-border/70 max-h-60 overflow-y-auto">
                  {results.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.filename}</p>
                        <p className="text-xs text-muted-foreground">
                          Pages: {item.pageLabel} • {formatBytes(item.bytes.byteLength)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => downloadUint8Array(item.bytes, item.filename)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
