"use client";

import * as React from "react";
import { ArrowUp, ArrowDown, Download, Files, Loader2, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/primitives";
import { getPdfPageCount, mergePdfs } from "@/lib/pdf-organizer";
import { downloadUint8Array, formatBytes } from "@/lib/utils";

interface PdfQueueItem {
  id: string;
  file: File;
  pageCount: number | null;
}

export function MergePdfTool() {
  const [items, setItems] = React.useState<PdfQueueItem[]>([]);
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [resultBytes, setResultBytes] = React.useState<Uint8Array | null>(null);
  const [dragIdx, setDragIdx] = React.useState<number | null>(null);

  const handleFilesChange = async (files: File[]) => {
    setResultBytes(null);
    const next: PdfQueueItem[] = files.map((file, i) => {
      const existing = items.find((it) => it.file === file);
      return existing || { id: `${file.name}-${file.size}-${Date.now()}-${i}`, file, pageCount: null };
    });
    setItems(next);

    // Count pages asynchronously
    for (const item of next) {
      if (item.pageCount === null) {
        try {
          const count = await getPdfPageCount(item.file);
          setItems((prev) =>
            prev.map((p) => (p.id === item.id ? { ...p, pageCount: count } : p))
          );
        } catch {
          setItems((prev) =>
            prev.map((p) => (p.id === item.id ? { ...p, pageCount: -1 } : p))
          );
        }
      }
    }
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setItems(copy);
    setResultBytes(null);
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setResultBytes(null);
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      toast.error("Please add at least 2 PDF files to merge.");
      return;
    }
    setProcessing(true);
    setProgress(5);
    try {
      const bytes = await mergePdfs(
        items.map((i) => i.file),
        setProgress
      );
      setResultBytes(bytes);
      toast.success(`Merged ${items.length} PDFs (${formatBytes(bytes.byteLength)})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to merge PDFs.");
    } finally {
      setProcessing(false);
    }
  };

  const totalPages = items.reduce((acc, i) => acc + (i.pageCount && i.pageCount > 0 ? i.pageCount : 0), 0);

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept=".pdf,application/pdf"
          acceptLabel="PDF files"
          multiple
          files={items.map((i) => i.file)}
          onFilesChange={handleFilesChange}
          disabled={processing}
          hint="Drop 2 or more PDF files • Drag rows below to control merge order"
        />

        {items.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">
                Merge Sequence ({items.length} files • {totalPages} total pages)
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setItems([]);
                  setResultBytes(null);
                }}
              >
                Reset
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null && dragIdx !== idx) moveItem(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3 cursor-grab active:cursor-grabbing hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(item.file.size)} •{" "}
                        {item.pageCount === null
                          ? "Reading pages..."
                          : item.pageCount === -1
                            ? "Encrypted / unreadable"
                            : `${item.pageCount} ${item.pageCount === 1 ? "page" : "pages"}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Move up"
                      disabled={idx === 0 || processing}
                      onClick={() => moveItem(idx, idx - 1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Move down"
                      disabled={idx === items.length - 1 || processing}
                      onClick={() => moveItem(idx, idx + 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove file"
                      disabled={processing}
                      onClick={() => removeItem(idx)}
                      className="hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {processing && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Merging PDF pages...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="lg"
            onClick={handleMerge}
            disabled={items.length < 2 || processing}
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Files className="h-4 w-4" />
            )}
            {processing ? "Merging..." : `Merge ${items.length || 0} PDFs`}
          </Button>

          {resultBytes && (
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={() => downloadUint8Array(resultBytes, "merged-document.pdf")}
              className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Download Merged PDF ({formatBytes(resultBytes.byteLength)})
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
