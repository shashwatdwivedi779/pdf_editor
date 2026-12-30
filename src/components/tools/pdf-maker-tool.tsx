"use client";

import * as React from "react";
import {
  Plus,
  ImagePlus,
  FilePlus,
  Trash2,
  CopyPlus,
  ArrowUp,
  ArrowDown,
  Download,
  Loader2,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Slider } from "@/components/ui/primitives";
import { downloadUint8Array, sanitizeFilename, cn } from "@/lib/utils";

type PageSizeKey = "a4" | "a3" | "letter" | "custom";

interface MakerPage {
  id: string;
  kind: "compose" | "imported-pdf";
  title: string;
  body: string;
  fontFamily: "helvetica" | "times" | "courier";
  titleSize: number;
  bodySize: number;
  textColor: string;
  textAlign: "left" | "center" | "right";
  imageFile?: File | null;
  imageUrl?: string | null;
  imagePosition: "top" | "center" | "bottom";
  imageWidthPct: number;
  importedPdfFile?: File;
  importedPdfName?: string;
}

const MM_TO_PT = 72 / 25.4;

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace("#", "").padEnd(6, "0").slice(0, 6);
  const n = parseInt(c, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function createDefaultPage(index: number): MakerPage {
  return {
    id: `mp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: "compose",
    title: index === 1 ? "Document Title" : `Section ${index}`,
    body:
      index === 1
        ? "Write your document content here. You can combine formatted text, embedded images, custom page backgrounds, and imported PDF pages into a single professional PDF."
        : "Add notes, descriptions, or attach an image to this page.",
    fontFamily: "helvetica",
    titleSize: 22,
    bodySize: 12,
    textColor: "#111827",
    textAlign: "left",
    imageFile: null,
    imageUrl: null,
    imagePosition: "bottom",
    imageWidthPct: 75,
  };
}

export function PdfMakerTool() {
  const [docTitle, setDocTitle] = React.useState("my-custom-document");
  const [pageSize, setPageSize] = React.useState<PageSizeKey>("a4");
  const [customW, setCustomW] = React.useState(210);
  const [customH, setCustomH] = React.useState(297);
  const [orientation, setOrientation] = React.useState<"portrait" | "landscape">("portrait");
  const [marginMm, setMarginMm] = React.useState(18);
  const [bgColor, setBgColor] = React.useState("#ffffff");

  const [pages, setPages] = React.useState<MakerPage[]>(() => [createDefaultPage(1)]);
  const [activeId, setActiveId] = React.useState<string>(() => pages[0]?.id || "");
  const [building, setBuilding] = React.useState(false);

  const imgInputRef = React.useRef<HTMLInputElement>(null);
  const pdfImportRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!pages.some((p) => p.id === activeId) && pages[0]) {
      setActiveId(pages[0].id);
    }
  }, [pages, activeId]);

  // Cleanup blob URLs on unmount
  const pagesRef = React.useRef(pages);
  pagesRef.current = pages;
  React.useEffect(() => {
    return () => {
      pagesRef.current.forEach((p) => {
        if (p.imageUrl) URL.revokeObjectURL(p.imageUrl);
      });
    };
  }, []);

  const activePage = pages.find((p) => p.id === activeId) || pages[0];

  const dimsMm = React.useMemo(() => {
    const base: Record<PageSizeKey, [number, number]> = {
      a4: [210, 297],
      a3: [297, 420],
      letter: [215.9, 279.4],
      custom: [Math.max(50, customW), Math.max(50, customH)],
    };
    const [w, h] = base[pageSize];
    return orientation === "landscape" ? { w: h, h: w } : { w, h };
  }, [pageSize, customW, customH, orientation]);

  const updateActive = (patch: Partial<MakerPage>) => {
    setPages((prev) => prev.map((p) => (p.id === activePage.id ? { ...p, ...patch } : p)));
  };

  const addBlankComposePage = () => {
    const next = createDefaultPage(pages.length + 1);
    setPages((prev) => [...prev, next]);
    setActiveId(next.id);
  };

  const addImagePages = (files: FileList) => {
    const added: MakerPage[] = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((f) => ({
        ...createDefaultPage(pages.length + 1),
        title: "",
        body: "",
        imageFile: f,
        imageUrl: URL.createObjectURL(f),
        imagePosition: "center",
        imageWidthPct: 90,
      }));
    if (added.length === 0) return;
    setPages((prev) => [...prev, ...added]);
    setActiveId(added[0].id);
    toast.success(`Added ${added.length} image page(s)`);
  };

  const addImportedPdf = (files: FileList) => {
    const added: MakerPage[] = Array.from(files)
      .filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"))
      .map((f) => ({
        ...createDefaultPage(pages.length + 1),
        kind: "imported-pdf",
        title: f.name,
        body: "",
        importedPdfFile: f,
        importedPdfName: f.name,
      }));
    if (added.length === 0) return;
    setPages((prev) => [...prev, ...added]);
    setActiveId(added[0].id);
    toast.success(`Added ${added.length} PDF document block(s)`);
  };

  const movePage = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= pages.length) return;
    const copy = [...pages];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setPages(copy);
  };

  const duplicatePage = (idx: number) => {
    const src = pages[idx];
    const clone: MakerPage = {
      ...src,
      id: `mp-clone-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      imageUrl: src.imageFile ? URL.createObjectURL(src.imageFile) : null,
    };
    const copy = [...pages];
    copy.splice(idx + 1, 0, clone);
    setPages(copy);
    setActiveId(clone.id);
  };

  const deletePage = (idx: number) => {
    if (pages.length <= 1) {
      toast.error("Keep at least 1 page.");
      return;
    }
    const removed = pages[idx];
    if (removed.imageUrl) URL.revokeObjectURL(removed.imageUrl);
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleGeneratePdf = async () => {
    setBuilding(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const pdfDoc = await PDFDocument.create();
      const pw = dimsMm.w * MM_TO_PT;
      const ph = dimsMm.h * MM_TO_PT;
      const marginPt = marginMm * MM_TO_PT;
      const [bgR, bgG, bgB] = hexToRgb(bgColor);

      const fontCache = {
        helvetica: [
          await pdfDoc.embedFont(StandardFonts.Helvetica),
          await pdfDoc.embedFont(StandardFonts.HelveticaBold),
        ],
        times: [
          await pdfDoc.embedFont(StandardFonts.TimesRoman),
          await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
        ],
        courier: [
          await pdfDoc.embedFont(StandardFonts.Courier),
          await pdfDoc.embedFont(StandardFonts.CourierBold),
        ],
      };

      const sanitize = (s: string) => s.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, " ");

      for (const mp of pages) {
        if (mp.kind === "imported-pdf" && mp.importedPdfFile) {
          const srcBytes = await mp.importedPdfFile.arrayBuffer();
          const srcDoc = await PDFDocument.load(srcBytes);
          const copied = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
          copied.forEach((p) => pdfDoc.addPage(p));
          continue;
        }

        const page = pdfDoc.addPage([pw, ph]);
        page.drawRectangle({
          x: 0,
          y: 0,
          width: pw,
          height: ph,
          color: rgb(bgR, bgG, bgB),
        });

        const [regularFont, boldFont] = fontCache[mp.fontFamily];
        const [tr, tg, tb] = hexToRgb(mp.textColor);
        const contentW = Math.max(40, pw - marginPt * 2);
        const contentH = Math.max(40, ph - marginPt * 2);

        // Prepare optional embedded image
        let embeddedImg = null;
        if (mp.imageFile) {
          const lower = mp.imageFile.name.toLowerCase();
          if (mp.imageFile.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            embeddedImg = await pdfDoc.embedJpg(await mp.imageFile.arrayBuffer());
          } else if (mp.imageFile.type === "image/png" || lower.endsWith(".png")) {
            embeddedImg = await pdfDoc.embedPng(await mp.imageFile.arrayBuffer());
          } else {
            const bmp = await createImageBitmap(mp.imageFile);
            const c = document.createElement("canvas");
            c.width = bmp.width;
            c.height = bmp.height;
            c.getContext("2d")!.drawImage(bmp, 0, 0);
            bmp.close();
            const b = await new Promise<Blob>((res) => c.toBlob((bl) => res(bl!), "image/png"));
            c.width = 0;
            c.height = 0;
            embeddedImg = await pdfDoc.embedPng(await b.arrayBuffer());
          }
        }

        let cursorY = ph - marginPt;

        const drawImg = (yTop: number, maxH: number) => {
          if (!embeddedImg) return 0;
          const desiredW = contentW * (mp.imageWidthPct / 100);
          const scale = Math.min(desiredW / embeddedImg.width, maxH / embeddedImg.height);
          const dw = embeddedImg.width * scale;
          const dh = embeddedImg.height * scale;
          page.drawImage(embeddedImg, {
            x: marginPt + (contentW - dw) / 2,
            y: yTop - dh,
            width: dw,
            height: dh,
          });
          return dh;
        };

        if (embeddedImg && mp.imagePosition === "top") {
          const usedH = drawImg(cursorY, contentH * 0.55);
          cursorY -= usedH + 16;
        }

        if (embeddedImg && mp.imagePosition === "center" && !mp.title.trim() && !mp.body.trim()) {
          const desiredW = contentW * (mp.imageWidthPct / 100);
          const scale = Math.min(desiredW / embeddedImg.width, contentH / embeddedImg.height);
          const dw = embeddedImg.width * scale;
          const dh = embeddedImg.height * scale;
          page.drawImage(embeddedImg, {
            x: (pw - dw) / 2,
            y: (ph - dh) / 2,
            width: dw,
            height: dh,
          });
          continue;
        }

        // Draw Title
        if (mp.title.trim()) {
          const t = sanitize(mp.title.trim());
          const tw = boldFont.widthOfTextAtSize(t, mp.titleSize);
          let tx = marginPt;
          if (mp.textAlign === "center") tx = marginPt + Math.max(0, (contentW - tw) / 2);
          else if (mp.textAlign === "right") tx = marginPt + Math.max(0, contentW - tw);

          page.drawText(t, {
            x: tx,
            y: cursorY - mp.titleSize,
            size: mp.titleSize,
            font: boldFont,
            color: rgb(tr, tg, tb),
          });
          cursorY -= mp.titleSize * 1.65;
        }

        // Draw Body Text with Wrapping
        if (mp.body.trim()) {
          const rawLines = sanitize(mp.body).replace(/\r\n/g, "\n").split("\n");
          const stepY = mp.bodySize * 1.5;

          for (const raw of rawLines) {
            if (!raw.trim()) {
              cursorY -= stepY * 0.7;
              continue;
            }
            const words = raw.split(" ");
            let line = "";
            const wrapped: string[] = [];
            for (const w of words) {
              const cand = line ? `${line} ${w}` : w;
              if (regularFont.widthOfTextAtSize(cand, mp.bodySize) > contentW && line) {
                wrapped.push(line);
                line = w;
              } else {
                line = cand;
              }
            }
            if (line) wrapped.push(line);

            for (const wl of wrapped) {
              if (cursorY - stepY < marginPt) break;
              const lw = regularFont.widthOfTextAtSize(wl, mp.bodySize);
              let lx = marginPt;
              if (mp.textAlign === "center") lx = marginPt + Math.max(0, (contentW - lw) / 2);
              else if (mp.textAlign === "right") lx = marginPt + Math.max(0, contentW - lw);

              page.drawText(wl, {
                x: lx,
                y: cursorY - mp.bodySize,
                size: mp.bodySize,
                font: regularFont,
                color: rgb(tr, tg, tb),
              });
              cursorY -= stepY;
            }
          }
        }

        if (embeddedImg && mp.imagePosition !== "top") {
          const availH = Math.max(80, cursorY - marginPt - 12);
          drawImg(cursorY - 12, availH);
        }
      }

      const bytes = await pdfDoc.save({ useObjectStreams: true });
      downloadUint8Array(bytes, `${sanitizeFilename(docTitle, "document")}.pdf`);
      toast.success(`Generated PDF (${pages.length} item(s))!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden multi-image & PDF importers */}
      <input
        ref={imgInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addImagePages(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={pdfImportRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addImportedPdf(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Global Document Setup Bar */}
      <Card>
        <CardContent className="p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 items-end">
          <div className="space-y-1.5 lg:col-span-2">
            <Label htmlFor="maker-name">Output Filename</Label>
            <Input
              id="maker-name"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="my-document"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="maker-size">Page Size</Label>
            <select
              id="maker-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as PageSizeKey)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="a4">A4 (210 × 297 mm)</option>
              <option value="letter">US Letter (216 × 279 mm)</option>
              <option value="a3">A3 (297 × 420 mm)</option>
              <option value="custom">Custom Size (mm)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="maker-orient">Orientation</Label>
            <select
              id="maker-orient"
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as "portrait" | "landscape")}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="maker-margin">Margin ({marginMm} mm)</Label>
            <Input
              id="maker-margin"
              type="number"
              min={5}
              max={50}
              value={marginMm}
              onChange={(e) => setMarginMm(Math.max(5, parseInt(e.target.value || "15", 10)))}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="maker-bg">Background</Label>
            <input
              id="maker-bg"
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
            />
          </div>

          {pageSize === "custom" && (
            <div className="sm:col-span-2 lg:col-span-6 grid grid-cols-2 gap-3 max-w-sm">
              <div className="space-y-1">
                <Label>Width (mm)</Label>
                <Input
                  type="number"
                  min={50}
                  max={600}
                  value={customW}
                  onChange={(e) => setCustomW(Math.max(50, parseInt(e.target.value || "210", 10)))}
                />
              </div>
              <div className="space-y-1">
                <Label>Height (mm)</Label>
                <Input
                  type="number"
                  min={50}
                  max={800}
                  value={customH}
                  onChange={(e) => setCustomH(Math.max(50, parseInt(e.target.value || "297", 10)))}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main 3-Column Builder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr_360px]">
        {/* Left: Page List */}
        <Card className="flex flex-col">
          <CardContent className="p-4 space-y-3 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Pages ({pages.length})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <Button type="button" size="sm" variant="outline" onClick={addBlankComposePage}>
                <Plus className="h-3.5 w-3.5" />
                Add Text / Layout Page
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => imgInputRef.current?.click()}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Add Image Page(s)
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => pdfImportRef.current?.click()}
              >
                <FilePlus className="h-3.5 w-3.5" />
                Append Existing PDF
              </Button>
            </div>

            <div className="space-y-2 pt-2 max-h-[460px] overflow-y-auto">
              {pages.map((p, idx) => (
                <div
                  key={p.id}
                  onClick={() => setActiveId(p.id)}
                  className={cn(
                    "rounded-xl border p-2.5 text-xs transition-all cursor-pointer",
                    p.id === activePage?.id
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold truncate">
                      {idx + 1}. {p.kind === "imported-pdf" ? p.importedPdfName : p.title || "Image Page"}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        movePage(idx, -1);
                      }}
                      className="rounded p-1 hover:bg-accent disabled:opacity-30 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        movePage(idx, 1);
                      }}
                      className="rounded p-1 hover:bg-accent disabled:opacity-30 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicatePage(idx);
                      }}
                      className="rounded p-1 hover:bg-accent cursor-pointer"
                      aria-label="Duplicate page"
                    >
                      <CopyPlus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deletePage(idx);
                      }}
                      className="ml-auto rounded p-1 hover:bg-destructive/15 hover:text-destructive cursor-pointer"
                      aria-label="Delete page"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Center: Active Page Controls */}
        <Card>
          <CardContent className="p-5 space-y-4">
            {activePage?.kind === "imported-pdf" ? (
              <div className="rounded-xl border border-dashed border-border p-10 text-center space-y-2">
                <FileText className="mx-auto h-10 w-10 text-primary" />
                <p className="font-semibold text-sm">{activePage.importedPdfName}</p>
                <p className="text-xs text-muted-foreground">
                  All pages from this uploaded PDF will be inserted directly at this position when
                  generating your document.
                </p>
              </div>
            ) : (
              activePage && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="pg-heading">Page Heading</Label>
                    <Input
                      id="pg-heading"
                      value={activePage.title}
                      onChange={(e) => updateActive({ title: e.target.value })}
                      placeholder="Optional page heading"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pg-body">Body Content</Label>
                    <Textarea
                      id="pg-body"
                      rows={7}
                      value={activePage.body}
                      onChange={(e) => updateActive({ body: e.target.value })}
                      placeholder="Write paragraphs, lists, or notes..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="space-y-1">
                      <Label className="text-xs">Font</Label>
                      <select
                        value={activePage.fontFamily}
                        onChange={(e) =>
                          updateActive({
                            fontFamily: e.target.value as MakerPage["fontFamily"],
                          })
                        }
                        className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="helvetica">Helvetica</option>
                        <option value="times">Times Roman</option>
                        <option value="courier">Courier</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Align</Label>
                      <select
                        value={activePage.textAlign}
                        onChange={(e) =>
                          updateActive({
                            textAlign: e.target.value as MakerPage["textAlign"],
                          })
                        }
                        className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Body Size</Label>
                      <Input
                        type="number"
                        min={8}
                        max={32}
                        className="h-9"
                        value={activePage.bodySize}
                        onChange={(e) =>
                          updateActive({ bodySize: Math.max(8, parseInt(e.target.value || "12", 10)) })
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Text Color</Label>
                      <input
                        type="color"
                        value={activePage.textColor}
                        onChange={(e) => updateActive({ textColor: e.target.value })}
                        className="h-9 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                      />
                    </div>
                  </div>

                  {/* Page Image Attachment */}
                  <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Page Image (Optional)
                      </Label>
                      {activePage.imageFile && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs text-destructive"
                          onClick={() => {
                            if (activePage.imageUrl) URL.revokeObjectURL(activePage.imageUrl);
                            updateActive({ imageFile: null, imageUrl: null });
                          }}
                        >
                          Remove Image
                        </Button>
                      )}
                    </div>

                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (activePage.imageUrl) URL.revokeObjectURL(activePage.imageUrl);
                        updateActive({ imageFile: f, imageUrl: URL.createObjectURL(f) });
                      }}
                    />

                    {activePage.imageFile && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label className="text-xs">Image Position</Label>
                          <select
                            value={activePage.imagePosition}
                            onChange={(e) =>
                              updateActive({
                                imagePosition: e.target.value as MakerPage["imagePosition"],
                              })
                            }
                            className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                          >
                            <option value="top">Top of Page</option>
                            <option value="center">Center</option>
                            <option value="bottom">Below Text</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">
                            Image Width ({activePage.imageWidthPct}%)
                          </Label>
                          <Slider
                            value={[activePage.imageWidthPct]}
                            min={25}
                            max={100}
                            step={5}
                            onValueChange={([v]) => updateActive({ imageWidthPct: v })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )
            )}

            <div className="pt-2">
              <Button
                type="button"
                size="lg"
                onClick={handleGeneratePdf}
                disabled={building || pages.length === 0}
                className="w-full sm:w-auto"
              >
                {building ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                {building ? "Building PDF..." : "Generate & Download PDF"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right: Live Page Preview */}
        <Card>
          <CardContent className="p-4 flex flex-col items-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Live Page Preview ({Math.round(dimsMm.w)} × {Math.round(dimsMm.h)} mm)
            </p>
            <div
              style={{
                aspectRatio: `${dimsMm.w} / ${dimsMm.h}`,
                backgroundColor: bgColor,
                padding: `${Math.max(8, Math.round((marginMm / dimsMm.w) * 280))}px`,
              }}
              className="w-full max-w-[310px] overflow-hidden rounded-lg border border-border shadow-md flex flex-col"
            >
              {activePage?.kind === "imported-pdf" ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center text-slate-500">
                  <FileText className="h-8 w-8 mb-2" />
                  <p className="text-xs font-medium">{activePage.importedPdfName}</p>
                  <p className="text-[10px]">Imported PDF pages</p>
                </div>
              ) : (
                activePage && (
                  <div
                    style={{
                      color: activePage.textColor,
                      textAlign: activePage.textAlign,
                      fontFamily:
                        activePage.fontFamily === "times"
                          ? "Georgia, serif"
                          : activePage.fontFamily === "courier"
                            ? "monospace"
                            : "sans-serif",
                    }}
                    className="flex flex-1 flex-col gap-2 overflow-hidden"
                  >
                    {activePage.imageUrl && activePage.imagePosition === "top" && (
                      <img
                        src={activePage.imageUrl}
                        alt="Page preview"
                        style={{ width: `${activePage.imageWidthPct}%` }}
                        className="mx-auto max-h-36 object-contain rounded"
                      />
                    )}
                    {activePage.title && (
                      <h4
                        style={{ fontSize: `${Math.max(11, activePage.titleSize * 0.55)}px` }}
                        className="font-bold leading-tight"
                      >
                        {activePage.title}
                      </h4>
                    )}
                    {activePage.body && (
                      <p
                        style={{ fontSize: `${Math.max(7, activePage.bodySize * 0.6)}px` }}
                        className="whitespace-pre-wrap leading-relaxed opacity-90"
                      >
                        {activePage.body}
                      </p>
                    )}
                    {activePage.imageUrl && activePage.imagePosition !== "top" && (
                      <img
                        src={activePage.imageUrl}
                        alt="Page preview"
                        style={{ width: `${activePage.imageWidthPct}%` }}
                        className="mx-auto mt-auto max-h-40 object-contain rounded"
                      />
                    )}
                  </div>
                )
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
