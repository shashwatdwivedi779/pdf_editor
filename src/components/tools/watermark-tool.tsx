"use client";

import * as React from "react";
import { Download, Loader2, Stamp } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Slider, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import { addWatermarkToPdf, type WatermarkOptions } from "@/lib/pdf-organizer";
import { downloadUint8Array, sanitizeFilename } from "@/lib/utils";

export function WatermarkTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [logoFiles, setLogoFiles] = React.useState<File[]>([]);
  const [logoPreview, setLogoPreview] = React.useState<string | null>(null);
  const [options, setOptions] = React.useState<WatermarkOptions>({
    type: "text",
    text: "CONFIDENTIAL",
    fontSize: 48,
    colorHex: "#6366f1",
    opacity: 0.25,
    rotation: 45,
    tiled: false,
    imageScale: 0.4,
  });
  const [processing, setProcessing] = React.useState(false);

  React.useEffect(() => {
    if (!logoFiles[0]) {
      setLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(logoFiles[0]);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFiles]);

  const handleApply = async () => {
    if (!files[0]) return;
    setProcessing(true);
    try {
      const bytes = await addWatermarkToPdf(files[0], {
        ...options,
        imageFile: logoFiles[0] || null,
      });
      downloadUint8Array(bytes, `${sanitizeFilename(files[0].name)}-watermarked.pdf`);
      toast.success("Watermark applied and PDF downloaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to watermark PDF.");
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
          <div className="space-y-4">
            <Tabs
              value={options.type}
              onValueChange={(v) => setOptions((o) => ({ ...o, type: v as "text" | "image" }))}
            >
              <TabsList className="w-full">
                <TabsTrigger value="text" className="flex-1">
                  Text Watermark
                </TabsTrigger>
                <TabsTrigger value="image" className="flex-1">
                  Image / Logo Watermark
                </TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="wm-text">Watermark Text</Label>
                  <Input
                    id="wm-text"
                    value={options.text}
                    onChange={(e) => setOptions((o) => ({ ...o, text: e.target.value }))}
                    placeholder="CONFIDENTIAL, DRAFT, SAMPLE..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-size">Font Size ({options.fontSize}pt)</Label>
                    <Slider
                      value={[options.fontSize]}
                      min={14}
                      max={110}
                      step={2}
                      onValueChange={([v]) => setOptions((o) => ({ ...o, fontSize: v }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-color">Text Color</Label>
                    <input
                      id="wm-color"
                      type="color"
                      value={options.colorHex}
                      onChange={(e) => setOptions((o) => ({ ...o, colorHex: e.target.value }))}
                      className="h-9 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="image" className="space-y-4 pt-2">
                <FileDropzone
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  acceptLabel="a PNG or JPG logo"
                  files={logoFiles}
                  onFilesChange={setLogoFiles}
                  compact
                />
                <div className="space-y-1.5">
                  <Label>Logo Width ({Math.round(options.imageScale * 100)}% of page)</Label>
                  <Slider
                    value={[Math.round(options.imageScale * 100)]}
                    min={15}
                    max={85}
                    step={5}
                    onValueChange={([v]) => setOptions((o) => ({ ...o, imageScale: v / 100 }))}
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="space-y-2">
              <Label>Opacity ({Math.round(options.opacity * 100)}%)</Label>
              <Slider
                value={[Math.round(options.opacity * 100)]}
                min={5}
                max={100}
                step={5}
                onValueChange={([v]) => setOptions((o) => ({ ...o, opacity: v / 100 }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Rotation Angle ({options.rotation}°)</Label>
              <Slider
                value={[options.rotation]}
                min={-90}
                max={90}
                step={5}
                onValueChange={([v]) => setOptions((o) => ({ ...o, rotation: v }))}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <Switch
                id="wm-tiled"
                checked={options.tiled}
                onCheckedChange={(v) => setOptions((o) => ({ ...o, tiled: v }))}
              />
              <Label htmlFor="wm-tiled" className="cursor-pointer">
                Tile watermark repeatedly across the entire page
              </Label>
            </div>
          </div>

          {/* Live Preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-muted/30 p-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Watermark Preview
            </p>
            <div className="relative h-72 w-52 overflow-hidden rounded-lg border border-border bg-white shadow-sm p-5">
              <div className="space-y-2.5 opacity-15">
                <div className="h-3 w-2/3 rounded bg-slate-900" />
                <div className="h-2 w-full rounded bg-slate-700" />
                <div className="h-2 w-5/6 rounded bg-slate-700" />
                <div className="h-2 w-full rounded bg-slate-700" />
                <div className="h-2 w-4/5 rounded bg-slate-700" />
                <div className="h-2 w-full rounded bg-slate-700" />
              </div>

              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {options.type === "text" ? (
                  <span
                    style={{
                      color: options.colorHex,
                      opacity: options.opacity,
                      transform: `rotate(${-options.rotation}deg)`,
                      fontSize: `${Math.min(28, Math.max(11, options.fontSize * 0.45))}px`,
                    }}
                    className="font-bold tracking-wider whitespace-nowrap select-none"
                  >
                    {options.text || "CONFIDENTIAL"}
                  </span>
                ) : logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Watermark logo preview"
                    style={{
                      opacity: options.opacity,
                      transform: `rotate(${-options.rotation}deg)`,
                      width: `${Math.round(options.imageScale * 100)}%`,
                    }}
                    className="object-contain"
                  />
                ) : (
                  <span className="text-xs text-slate-400">Upload a logo to preview</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <Button type="button" size="lg" disabled={!files[0] || processing} onClick={handleApply}>
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Stamp className="h-4 w-4" />
          )}
          {processing ? "Watermarking..." : "Apply Watermark & Download"}
          <Download className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
