"use client";

import * as React from "react";
import {
  RotateCw,
  RotateCcw,
  Trash2,
  CopyPlus,
  Download,
  Loader2,
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Check,
  FileOutput,
} from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/primitives";
import { Label } from "@/components/ui/input";
import { renderPdfThumbnails, type RenderedThumbnail } from "@/lib/pdf-client";
import {
  deletePdfPages,
  extractPdfPages,
  rebuildPdfWithOrder,
  rotatePdfPages,
} from "@/lib/pdf-organizer";
import { downloadBlob, downloadUint8Array, sanitizeFilename, cn } from "@/lib/utils";

export type PdfPagesMode = "extract" | "delete" | "rotate" | "reorder" | "duplicate";

interface PageCardState {
  uid: string;
  sourceIndex: number; // 0-based page index in original PDF
  pageNumber: number;
  dataUrl: string;
  rotation: number;
}

export function PdfPagesTool({ mode }: { mode: PdfPagesMode }) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [pages, setPages] = React.useState<PageCardState[]>([]);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [separateZip, setSeparateZip] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [processing, setProcessing] = React.useState(false);
  const [dragIdx, setDragIdx] = React.useState<number | null>(null);

  const file = files[0] || null;

  const handleFilesChange = async (nextFiles: File[]) => {
    setFiles(nextFiles);
    setPages([]);
    setSelected(new Set());
    if (!nextFiles[0]) return;

    setLoading(true);
    try {
      const { thumbnails } = await renderPdfThumbnails(nextFiles[0], 0.4);
      setPages(
        thumbnails.map((t: RenderedThumbnail, idx: number) => ({
          uid: `p-${idx}-${Date.now()}`,
          sourceIndex: idx,
          pageNumber: t.pageNumber,
          dataUrl: t.dataUrl,
          rotation: 0,
        }))
      );
    } catch {
      toast.error("Failed to read PDF pages. Ensure the file is valid and unlocked.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (uid: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const rotatePage = (uid: string, delta: number) => {
    setPages((prev) =>
      prev.map((p) => (p.uid === uid ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p))
    );
  };

  const rotateAll = (delta: number) => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + delta + 360) % 360 })));
  };

  const movePage = (from: number, to: number) => {
    if (to < 0 || to >= pages.length) return;
    const copy = [...pages];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    setPages(copy);
  };

  const duplicateAt = (idx: number) => {
    const src = pages[idx];
    const clone: PageCardState = {
      ...src,
      uid: `clone-${src.sourceIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const copy = [...pages];
    copy.splice(idx + 1, 0, clone);
    setPages(copy);
    toast.success(`Duplicated Page ${src.pageNumber}`);
  };

  const removeCopyAt = (idx: number) => {
    if (pages.length <= 1) {
      toast.error("Keep at least 1 page.");
      return;
    }
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleApply = async () => {
    if (!file || pages.length === 0) return;
    setProcessing(true);
    const base = sanitizeFilename(file.name, "document");
    try {
      if (mode === "extract") {
        const indices = pages
          .filter((p) => selected.has(p.uid))
          .map((p) => p.sourceIndex);
        if (indices.length === 0) {
          toast.error("Click one or more pages to select them for extraction.");
          return;
        }
        const res = await extractPdfPages(file, indices, separateZip);
        if (res.zipBlob) {
          downloadBlob(res.zipBlob, `${base}-extracted-pages.zip`);
        } else if (res.singleBytes) {
          downloadUint8Array(res.singleBytes, `${base}-extracted.pdf`);
        }
        toast.success(`Extracted ${indices.length} page(s)!`);
      } else if (mode === "delete") {
        const toDelete = pages
          .filter((p) => selected.has(p.uid))
          .map((p) => p.sourceIndex);
        if (toDelete.length === 0) {
          toast.error("Click the pages you want to delete first.");
          return;
        }
        const bytes = await deletePdfPages(file, toDelete);
        downloadUint8Array(bytes, `${base}-trimmed.pdf`);
        toast.success(`Removed ${toDelete.length} page(s) and downloaded PDF!`);
      } else if (mode === "rotate") {
        const rotMap: Record<number, number> = {};
        pages.forEach((p) => {
          rotMap[p.sourceIndex] = p.rotation;
        });
        const bytes = await rotatePdfPages(file, rotMap);
        downloadUint8Array(bytes, `${base}-rotated.pdf`);
        toast.success("Saved rotated PDF!");
      } else if (mode === "reorder" || mode === "duplicate") {
        const order = pages.map((p) => p.sourceIndex);
        const bytes = await rebuildPdfWithOrder(file, order);
        downloadUint8Array(
          bytes,
          `${base}-${mode === "reorder" ? "reordered" : "duplicated"}.pdf`
        );
        toast.success(`Saved PDF with ${order.length} pages!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operation failed.");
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

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Generating page thumbnails...
          </div>
        )}

        {pages.length > 0 && (
          <>
            {/* Mode-Specific Quick Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center gap-2">
                {(mode === "extract" || mode === "delete") && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelected(new Set(pages.map((p) => p.uid)))}
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setSelected(
                          new Set(pages.filter((_, i) => i % 2 === 0).map((p) => p.uid))
                        )
                      }
                    >
                      Odd Pages
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setSelected(
                          new Set(pages.filter((_, i) => i % 2 === 1).map((p) => p.uid))
                        )
                      }
                    >
                      Even Pages
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelected(new Set())}
                    >
                      Clear ({selected.size})
                    </Button>
                  </>
                )}

                {mode === "rotate" && (
                  <>
                    <Button type="button" size="sm" variant="outline" onClick={() => rotateAll(90)}>
                      <RotateCw className="h-3.5 w-3.5" />
                      Rotate All 90° CW
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => rotateAll(-90)}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Rotate All 90° CCW
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => rotateAll(180)}>
                      Rotate All 180°
                    </Button>
                  </>
                )}

                {mode === "reorder" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPages((prev) => [...prev].reverse())}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Reverse Page Order
                  </Button>
                )}

                {mode === "duplicate" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setPages((prev) => [
                        ...prev,
                        ...prev.map((p, i) => ({
                          ...p,
                          uid: `dup-all-${i}-${Date.now()}`,
                        })),
                      ])
                    }
                  >
                    <CopyPlus className="h-3.5 w-3.5" />
                    Duplicate Entire Document
                  </Button>
                )}
              </div>

              {mode === "extract" && (
                <div className="flex items-center gap-2">
                  <Switch
                    id="separate-zip"
                    checked={separateZip}
                    onCheckedChange={setSeparateZip}
                  />
                  <Label htmlFor="separate-zip" className="text-xs cursor-pointer">
                    Save each page as separate PDF (ZIP)
                  </Label>
                </div>
              )}

              <span className="text-xs font-medium text-muted-foreground">
                {pages.length} {pages.length === 1 ? "page" : "pages"}
              </span>
            </div>

            {/* Visual Page Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {pages.map((p, idx) => {
                const isSel = selected.has(p.uid);
                return (
                  <div
                    key={p.uid}
                    draggable={mode === "reorder"}
                    onDragStart={() => mode === "reorder" && setDragIdx(idx)}
                    onDragOver={(e) => mode === "reorder" && e.preventDefault()}
                    onDrop={() => {
                      if (mode === "reorder" && dragIdx !== null && dragIdx !== idx) {
                        movePage(dragIdx, idx);
                      }
                      setDragIdx(null);
                    }}
                    onClick={() => {
                      if (mode === "extract" || mode === "delete") toggleSelect(p.uid);
                    }}
                    className={cn(
                      "group relative flex flex-col items-center rounded-xl border p-2.5 transition-all bg-card",
                      (mode === "extract" || mode === "delete") && "cursor-pointer",
                      mode === "reorder" && "cursor-grab active:cursor-grabbing",
                      isSel && mode === "extract" && "border-primary bg-primary/5 ring-2 ring-primary/30",
                      isSel && mode === "delete" && "border-destructive bg-destructive/5 ring-2 ring-destructive/30",
                      !isSel && "border-border hover:border-primary/40"
                    )}
                  >
                    {/* Badge */}
                    {(mode === "extract" || mode === "delete") && (
                      <div
                        className={cn(
                          "absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                          isSel && mode === "extract"
                            ? "border-primary bg-primary text-white"
                            : isSel && mode === "delete"
                              ? "border-destructive bg-destructive text-white"
                              : "border-border bg-background/90 text-muted-foreground"
                        )}
                      >
                        {isSel ? (
                          mode === "delete" ? (
                            <Trash2 className="h-3.5 w-3.5" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )
                        ) : (
                          idx + 1
                        )}
                      </div>
                    )}

                    {/* Preview Image */}
                    <div className="flex h-40 w-full items-center justify-center overflow-hidden rounded-lg bg-muted/40 p-2">
                      <img
                        src={p.dataUrl}
                        alt={`Page ${p.pageNumber}`}
                        style={{ transform: `rotate(${p.rotation}deg)` }}
                        className="max-h-full max-w-full rounded object-contain bg-white shadow-xs transition-transform duration-200"
                      />
                    </div>

                    <p className="mt-2 text-xs font-medium text-muted-foreground">
                      {mode === "reorder" || mode === "duplicate"
                        ? `#${idx + 1} (Orig. p.${p.pageNumber})`
                        : `Page ${p.pageNumber}`}
                      {mode === "rotate" && p.rotation !== 0 ? ` • ${p.rotation}°` : ""}
                    </p>

                    {/* Per-card Action Controls */}
                    {mode === "rotate" && (
                      <div className="mt-2 flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          aria-label="Rotate left"
                          onClick={(e) => {
                            e.stopPropagation();
                            rotatePage(p.uid, -90);
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          aria-label="Rotate right"
                          onClick={(e) => {
                            e.stopPropagation();
                            rotatePage(p.uid, 90);
                          }}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}

                    {mode === "reorder" && (
                      <div className="mt-2 flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          disabled={idx === 0}
                          aria-label="Move earlier"
                          onClick={() => movePage(idx, idx - 1)}
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="h-7 w-7"
                          disabled={idx === pages.length - 1}
                          aria-label="Move later"
                          onClick={() => movePage(idx, idx + 1)}
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}

                    {mode === "duplicate" && (
                      <div className="mt-2 flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() => duplicateAt(idx)}
                        >
                          <CopyPlus className="h-3 w-3 mr-1" />
                          Clone
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          aria-label="Remove page copy"
                          onClick={() => removeCopyAt(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="button" size="lg" onClick={handleApply} disabled={processing}>
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : mode === "extract" ? (
                  <FileOutput className="h-4 w-4" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {mode === "extract" && `Extract Selected (${selected.size})`}
                {mode === "delete" && `Remove Selected (${selected.size}) & Download`}
                {mode === "rotate" && "Save Rotated PDF"}
                {mode === "reorder" && "Save Reordered PDF"}
                {mode === "duplicate" && `Save PDF (${pages.length} Pages)`}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
