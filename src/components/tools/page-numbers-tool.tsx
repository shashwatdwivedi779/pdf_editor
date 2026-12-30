"use client";

import * as React from "react";
import { Download, Hash, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/primitives";
import {
  addPageNumbersToPdf,
  type PageNumberOptions,
  type PageNumberPosition,
} from "@/lib/pdf-organizer";
import { downloadUint8Array, sanitizeFilename, cn } from "@/lib/utils";

const POSITIONS: { id: PageNumberPosition; label: string }[] = [
  { id: "top-left", label: "Top Left" },
  { id: "top-center", label: "Top Center" },
  { id: "top-right", label: "Top Right" },
  { id: "bottom-left", label: "Bottom Left" },
  { id: "bottom-center", label: "Bottom Center" },
  { id: "bottom-right", label: "Bottom Right" },
];

export function PageNumbersTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [options, setOptions] = React.useState<PageNumberOptions>({
    position: "bottom-center",
    format: "page-n-of-total",
    startNumber: 1,
    skipFirstPage: false,
    fontSize: 11,
    margin: 28,
    colorHex: "#374151",
  });
  const [processing, setProcessing] = React.useState(false);

  const previewSample = React.useMemo(() => {
    const n = options.startNumber;
    if (options.format === "number") return String(n);
    if (options.format === "page-n") return `Page ${n}`;
    if (options.format === "n-of-total") return `${n} / 10`;
    return `Page ${n} of 10`;
  }, [options.format, options.startNumber]);

  const handleRun = async () => {
    if (!files[0]) return;
    setProcessing(true);
    try {
      const bytes = await addPageNumbersToPdf(files[0], options);
      downloadUint8Array(bytes, `${sanitizeFilename(files[0].name)}-numbered.pdf`);
      toast.success("Page numbers added and PDF downloaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add page numbers.");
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
          onFilesChange={setFiles}
          disabled={processing}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Controls */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Placement Position</Label>
              <div className="grid grid-cols-3 gap-2">
                {POSITIONS.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => setOptions((o) => ({ ...o, position: pos.id }))}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                      options.position === pos.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-accent"
                    )}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pn-format">Number Format</Label>
                <select
                  id="pn-format"
                  value={options.format}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      format: e.target.value as PageNumberOptions["format"],
                    }))
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="number">1, 2, 3</option>
                  <option value="page-n">Page 1, Page 2</option>
                  <option value="n-of-total">1 / 10</option>
                  <option value="page-n-of-total">Page 1 of 10</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pn-start">Starting Number</Label>
                <Input
                  id="pn-start"
                  type="number"
                  min={1}
                  value={options.startNumber}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      startNumber: Math.max(1, parseInt(e.target.value || "1", 10)),
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pn-size">Font Size (pt)</Label>
                <Input
                  id="pn-size"
                  type="number"
                  min={6}
                  max={36}
                  value={options.fontSize}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      fontSize: Math.max(6, parseInt(e.target.value || "11", 10)),
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pn-margin">Margin (pt)</Label>
                <Input
                  id="pn-margin"
                  type="number"
                  min={8}
                  max={100}
                  value={options.margin}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      margin: Math.max(8, parseInt(e.target.value || "28", 10)),
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pn-color">Color</Label>
                <input
                  id="pn-color"
                  type="color"
                  value={options.colorHex}
                  onChange={(e) => setOptions((o) => ({ ...o, colorHex: e.target.value }))}
                  className="h-10 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <Switch
                id="skip-first"
                checked={options.skipFirstPage}
                onCheckedChange={(v) => setOptions((o) => ({ ...o, skipFirstPage: v }))}
              />
              <Label htmlFor="skip-first" className="cursor-pointer">
                Skip first page (keep cover page unnumbered)
              </Label>
            </div>
          </div>

          {/* Live Placement Preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-muted/30 p-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Page Layout Preview
            </p>
            <div className="relative h-64 w-48 rounded-lg border border-border bg-white shadow-sm p-4 flex flex-col justify-between">
              <div className="space-y-2 opacity-20 mt-4">
                <div className="h-2.5 w-3/4 rounded bg-slate-900" />
                <div className="h-2 w-full rounded bg-slate-700" />
                <div className="h-2 w-5/6 rounded bg-slate-700" />
                <div className="h-2 w-full rounded bg-slate-700" />
                <div className="h-2 w-2/3 rounded bg-slate-700" />
              </div>
              <span
                style={{
                  color: options.colorHex,
                  fontSize: `${Math.min(16, Math.max(9, options.fontSize))}px`,
                }}
                className={cn(
                  "absolute font-medium",
                  options.position.startsWith("top") ? "top-2.5" : "bottom-2.5",
                  options.position.endsWith("left") && "left-3",
                  options.position.endsWith("center") && "left-1/2 -translate-x-1/2",
                  options.position.endsWith("right") && "right-3"
                )}
              >
                {previewSample}
              </span>
            </div>
          </div>
        </div>

        <Button
          type="button"
          size="lg"
          disabled={!files[0] || processing}
          onClick={handleRun}
        >
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Hash className="h-4 w-4" />
          )}
          {processing ? "Applying..." : "Add Page Numbers & Download"}
          <Download className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
