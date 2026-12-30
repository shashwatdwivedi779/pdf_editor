"use client";

import * as React from "react";
import * as fabric from "fabric";
import {
  MousePointer2,
  Pencil,
  Highlighter,
  Eraser,
  Minus,
  Square,
  Circle as CircleIcon,
  ArrowUpRight,
  Type,
  FilePenLine,
  ImagePlus,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  Save,
  Download,
  Plus,
  CopyPlus,
  RotateCw,
  Trash2,
  FilePlus,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Crop,
  Layers,
  Loader2,
  UploadCloud,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Slider } from "@/components/ui/primitives";
import {
  extractPageTextItems,
  loadPdfDocument,
  renderPageToDataUrl,
  type PdfTextToken,
} from "@/lib/pdf-client";
import { downloadUint8Array, sanitizeFilename, cn } from "@/lib/utils";
import {
  EDITOR_FONTS,
  EDITOR_SWATCHES,
  type EditorPageModel,
  type EditorToolMode,
  type SelectedObjectProps,
} from "@/components/tools/pdf-editor-types";
import {
  EDITOR_TOOL_HINTS,
  getEditorToolCursor,
} from "@/components/tools/pdf-editor-cursors";
import { EditorImageCropModal } from "@/components/tools/pdf-editor-crop-modal";

// Safe icon fallback for Fit Width/Page
function FitIcon({ className }: { className?: string }) {
  return <Layers className={className} />;
}

interface LoadedSourceDoc {
  name: string;
  bytes: Uint8Array;
}

const DEFAULT_A4_W = 595.28;
const DEFAULT_A4_H = 841.89;

export function PdfEditorWorkspace() {
  const [sourceDocs, setSourceDocs] = React.useState<LoadedSourceDoc[]>([]);
  const [pages, setPages] = React.useState<EditorPageModel[]>([]);
  const [activePageId, setActivePageId] = React.useState<string | null>(null);
  const [documentName, setDocumentName] = React.useState("edited-document");
  const [loading, setLoading] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  // Tool & brush state
  const [tool, setTool] = React.useState<EditorToolMode>("select");
  const [strokeColor, setStrokeColor] = React.useState("#1d4ed8");
  const [fillColor, setFillColor] = React.useState("transparent");
  const [strokeWidth, setStrokeWidth] = React.useState(3);
  const [opacity, setOpacity] = React.useState(1);
  const [fontSize, setFontSize] = React.useState(18);
  const [fontFamily, setFontFamily] = React.useState(EDITOR_FONTS[0]);

  // Selection & viewport state
  const [selectedProps, setSelectedProps] = React.useState<SelectedObjectProps | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [dragThumbIdx, setDragThumbIdx] = React.useState<number | null>(null);
  const [cropTargetSrc, setCropTargetSrc] = React.useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = React.useState(false);

  // Refs
  const workspaceRef = React.useRef<HTMLDivElement>(null);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const canvasElRef = React.useRef<HTMLCanvasElement>(null);
  const fabricRef = React.useRef<fabric.Canvas | null>(null);
  const suppressHistoryRef = React.useRef(false);
  const pagesRef = React.useRef<EditorPageModel[]>([]);
  const activePageIdRef = React.useRef<string | null>(null);
  const sourceDocsRef = React.useRef<LoadedSourceDoc[]>([]);
  const textCacheRef = React.useRef<Map<string, PdfTextToken[]>>(new Map());
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const importPdfInputRef = React.useRef<HTMLInputElement>(null);
  const imageInputRef = React.useRef<HTMLInputElement>(null);
  const historyDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  pagesRef.current = pages;
  activePageIdRef.current = activePageId;
  sourceDocsRef.current = sourceDocs;

  const activeCursor = React.useMemo(
    () => getEditorToolCursor(tool, strokeColor),
    [tool, strokeColor]
  );

  const activePage = React.useMemo(
    () => pages.find((p) => p.id === activePageId) || null,
    [pages, activePageId]
  );

  // Compute effective display dimensions considering user rotation
  const effectiveDims = React.useMemo(() => {
    if (!activePage) return { width: DEFAULT_A4_W, height: DEFAULT_A4_H };
    const swap = activePage.rotation % 180 !== 0;
    return {
      width: swap ? activePage.height : activePage.width,
      height: swap ? activePage.width : activePage.height,
    };
  }, [activePage]);

  /* ---------------------------------------------------------------------- */
  /*  Persist current Fabric canvas state into pages[]                      */
  /* ---------------------------------------------------------------------- */
  const snapshotCurrentCanvas = React.useCallback((pushToHistory = false) => {
    const fc = fabricRef.current;
    const pid = activePageIdRef.current;
    if (!fc || !pid || suppressHistoryRef.current) return;

    const json = JSON.stringify(fc.toJSON());
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== pid) return p;
        if (!pushToHistory) {
          return { ...p, fabricJson: json };
        }
        const truncated = p.history.slice(0, p.historyIndex + 1);
        if (truncated[truncated.length - 1] === json) {
          return { ...p, fabricJson: json };
        }
        const nextStack = [...truncated, json].slice(-40);
        return {
          ...p,
          fabricJson: json,
          history: nextStack,
          historyIndex: nextStack.length - 1,
        };
      })
    );
    if (pushToHistory) setHasUnsavedChanges(true);
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Read selected Fabric object properties into right inspector           */
  /* ---------------------------------------------------------------------- */
  const syncSelectedProps = React.useCallback(() => {
    const fc = fabricRef.current;
    if (!fc) {
      setSelectedProps(null);
      return;
    }
    const obj = fc.getActiveObject();
    if (!obj) {
      setSelectedProps(null);
      return;
    }

    const isText = obj instanceof fabric.IText || obj instanceof fabric.Textbox || obj.type === "textbox" || obj.type === "i-text";
    const isImage = obj instanceof fabric.FabricImage || obj.type === "image";
    const isPath = obj instanceof fabric.Path || obj.type === "path";

    const textObj = obj as fabric.Textbox;
    setSelectedProps({
      kind: isText ? "text" : isImage ? "image" : isPath ? "path" : "shape",
      stroke: typeof obj.stroke === "string" ? obj.stroke : "#111827",
      fill: typeof obj.fill === "string" ? obj.fill : "transparent",
      strokeWidth: Number(obj.strokeWidth ?? 2),
      opacity: Number(obj.opacity ?? 1),
      angle: Math.round(Number(obj.angle ?? 0)),
      fontFamily: isText ? String(textObj.fontFamily || EDITOR_FONTS[0]) : EDITOR_FONTS[0],
      fontSize: isText ? Number(textObj.fontSize || 18) : 18,
      fontWeight: isText ? String(textObj.fontWeight || "normal") : "normal",
      fontStyle: isText ? String(textObj.fontStyle || "normal") : "normal",
      underline: isText ? Boolean(textObj.underline) : false,
      textAlign: isText ? String(textObj.textAlign || "left") : "left",
      textBgColor: isText ? String(textObj.backgroundColor || "") : "",
      width: Math.round(obj.getScaledWidth()),
      height: Math.round(obj.getScaledHeight()),
    });
  }, []);

  /* ---------------------------------------------------------------------- */
  /*  Render PDF file into EditorPageModel[]                                */
  /* ---------------------------------------------------------------------- */
  const loadPdfIntoEditor = React.useCallback(
    async (file: File, append = false) => {
      setLoading(true);
      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const pdfDoc = await loadPdfDocument(bytes);
        const docIndex = append ? sourceDocsRef.current.length : 0;

        const newPages: EditorPageModel[] = [];
        for (let i = 1; i <= pdfDoc.numPages; i++) {
          const page = await pdfDoc.getPage(i);
          const vp1 = page.getViewport({ scale: 1 });
          const { dataUrl: bgDataUrl } = await renderPageToDataUrl(pdfDoc, i, 2.0, "image/jpeg", 0.92);
          const { dataUrl: thumbDataUrl } = await renderPageToDataUrl(pdfDoc, i, 0.35, "image/jpeg", 0.78);
          page.cleanup();
          const emptyJson = JSON.stringify({ version: "6.6.6", objects: [] });
          newPages.push({
            id: `pg-${Date.now()}-${docIndex}-${i}`,
            source: { type: "pdf", docIndex, pageIndex: i - 1 },
            width: vp1.width,
            height: vp1.height,
            rotation: 0,
            bgDataUrl,
            thumbDataUrl,
            fabricJson: emptyJson,
            history: [emptyJson],
            historyIndex: 0,
          });
        }
        await pdfDoc.destroy();

        if (append) {
          snapshotCurrentCanvas(false);
          setSourceDocs((prev) => [...prev, { name: file.name, bytes }]);
          setPages((prev) => [...prev, ...newPages]);
          toast.success(`Imported ${newPages.length} page(s) from ${file.name}`);
        } else {
          textCacheRef.current.clear();
          setSourceDocs([{ name: file.name, bytes }]);
          setDocumentName(sanitizeFilename(file.name, "edited-document"));
          setPages(newPages);
          setActivePageId(newPages[0]?.id || null);
          setHasUnsavedChanges(false);
          toast.success(`Loaded ${file.name} (${newPages.length} pages)`);
        }
      } catch {
        toast.error("Could not open PDF. Ensure the file is valid and not password-locked.");
      } finally {
        setLoading(false);
      }
    },
    [snapshotCurrentCanvas]
  );

  const startBlankDocument = () => {
    const emptyJson = JSON.stringify({ version: "6.6.6", objects: [] });
    const blank: EditorPageModel = {
      id: `blank-${Date.now()}`,
      source: { type: "blank" },
      width: DEFAULT_A4_W,
      height: DEFAULT_A4_H,
      rotation: 0,
      bgDataUrl: null,
      thumbDataUrl: null,
      fabricJson: emptyJson,
      history: [emptyJson],
      historyIndex: 0,
    };
    setSourceDocs([]);
    setDocumentName("new-document");
    setPages([blank]);
    setActivePageId(blank.id);
    setHasUnsavedChanges(false);
  };

  /* ---------------------------------------------------------------------- */
  /*  Initialize & Rehydrate Fabric.js Canvas on activePageId / dims change */
  /* ---------------------------------------------------------------------- */
  React.useEffect(() => {
    if (!activePage || !canvasElRef.current) return;

    if (fabricRef.current) {
      fabricRef.current.dispose();
      fabricRef.current = null;
    }

    const fc = new fabric.Canvas(canvasElRef.current, {
      width: effectiveDims.width,
      height: effectiveDims.height,
      selection: true,
      preserveObjectStacking: true,
      backgroundColor: "transparent",
    });
    fabricRef.current = fc;

    const loadState = async () => {
      suppressHistoryRef.current = true;
      try {
        if (activePage.fabricJson) {
          await fc.loadFromJSON(JSON.parse(activePage.fabricJson));
          fc.renderAll();
        }
      } catch {
        // Ignore empty/invalid JSON
      } finally {
        suppressHistoryRef.current = false;
      }
    };
    loadState();

    const onModified = () => {
      syncSelectedProps();
      snapshotCurrentCanvas(true);
    };
    const onPathCreated = () => {
      snapshotCurrentCanvas(true);
    };
    const onSelection = () => syncSelectedProps();

    fc.on("object:modified", onModified);
    fc.on("path:created", onPathCreated);
    fc.on("text:changed", onModified);
    fc.on("selection:created", onSelection);
    fc.on("selection:updated", onSelection);
    fc.on("selection:cleared", () => setSelectedProps(null));

    return () => {
      fc.dispose();
      fabricRef.current = null;
    };
    // Re-init only when active page ID or its rotated dimensions change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage?.id, effectiveDims.width, effectiveDims.height]);

  /* ---------------------------------------------------------------------- */
  /*  Configure Fabric.js interaction mode for current tool                 */
  /* ---------------------------------------------------------------------- */
  React.useEffect(() => {
    const fc = fabricRef.current;
    if (!fc) return;

    // Reset handlers
    fc.off("mouse:down");
    fc.off("mouse:move");
    fc.off("mouse:up");

    fc.isDrawingMode = false;
    fc.selection = tool === "select";
    fc.defaultCursor = activeCursor;
    fc.freeDrawingCursor = activeCursor;
    fc.hoverCursor = tool === "select" ? "move" : activeCursor;
    if (fc.upperCanvasEl) {
      fc.upperCanvasEl.style.cursor = activeCursor;
    }
    fc.forEachObject((obj) => {
      obj.selectable = tool === "select" || tool === "eraser";
      obj.evented = tool === "select" || tool === "eraser";
      obj.hoverCursor = tool === "select" ? "move" : activeCursor;
    });

    if (tool === "pen" || tool === "highlighter") {
      fc.isDrawingMode = true;
      const brush = new fabric.PencilBrush(fc);
      if (tool === "highlighter") {
        brush.width = Math.max(14, strokeWidth * 4);
        // Convert hex to translucent rgba for true highlighter feel
        const hex = strokeColor.replace("#", "");
        const r = parseInt(hex.slice(0, 2) || "fa", 16);
        const g = parseInt(hex.slice(2, 4) || "cc", 16);
        const b = parseInt(hex.slice(4, 6) || "15", 16);
        brush.color = `rgba(${r}, ${g}, ${b}, ${Math.min(0.45, Math.max(0.2, opacity * 0.4))})`;
      } else {
        brush.width = strokeWidth;
        brush.color = strokeColor;
      }
      fc.freeDrawingBrush = brush;
      fc.freeDrawingCursor = activeCursor;
      if (fc.upperCanvasEl) {
        fc.upperCanvasEl.style.cursor = activeCursor;
      }
      return;
    }

    if (tool === "eraser") {
      let erasing = false;
      const eraseTarget = (opt: fabric.TPointerEventInfo) => {
        if (opt.target) {
          fc.remove(opt.target);
          fc.discardActiveObject();
          fc.renderAll();
          snapshotCurrentCanvas(true);
        }
      };
      fc.on("mouse:down", (opt) => {
        erasing = true;
        eraseTarget(opt);
      });
      fc.on("mouse:move", (opt) => {
        if (erasing) eraseTarget(opt);
      });
      fc.on("mouse:up", () => {
        erasing = false;
      });
      return;
    }

    if (tool === "text" || tool === "edit-text") {
      fc.on("mouse:down", async (opt) => {
        const ptr = fc.getScenePoint(opt.e);
        let initialText = "Click to edit text";
        let boxX = ptr.x;
        let boxY = ptr.y;
        let boxW = 190;
        let boxFontSize = fontSize;
        let bg = "";

        if (tool === "edit-text") {
          bg = "#ffffff";
          initialText = "Replacement text";
          const currentPage = pagesRef.current.find((p) => p.id === activePageIdRef.current);
          if (currentPage && currentPage.source.type === "pdf") {
            const cacheKey = `${currentPage.source.docIndex}-${currentPage.source.pageIndex}`;
            let tokens = textCacheRef.current.get(cacheKey);
            if (!tokens) {
              const srcDoc = sourceDocsRef.current[currentPage.source.docIndex];
              if (srcDoc) {
                try {
                  const pdfJsDoc = await loadPdfDocument(srcDoc.bytes);
                  const extracted = await extractPageTextItems(
                    pdfJsDoc,
                    currentPage.source.pageIndex + 1
                  );
                  tokens = extracted.items;
                  textCacheRef.current.set(cacheKey, tokens);
                  await pdfJsDoc.destroy();
                } catch {
                  tokens = [];
                }
              }
            }

            if (tokens && tokens.length > 0) {
              // Find closest text token to click point
              let best: PdfTextToken | null = null;
              let bestDist = 36;
              for (const tok of tokens) {
                const cx = tok.x + tok.width / 2;
                const cy = tok.y - tok.height / 2;
                const inBox =
                  ptr.x >= tok.x - 10 &&
                  ptr.x <= tok.x + tok.width + 10 &&
                  ptr.y >= tok.y - tok.height - 8 &&
                  ptr.y <= tok.y + 8;
                const d = inBox ? 0 : Math.hypot(ptr.x - cx, ptr.y - cy);
                if (d < bestDist) {
                  bestDist = d;
                  best = tok;
                }
              }
              if (best) {
                // Collect same-line tokens near best
                const lineTokens = tokens
                  .filter((t) => Math.abs(t.y - best!.y) <= Math.max(4, best!.fontSize * 0.45))
                  .sort((a, b) => a.x - b.x);
                const minX = lineTokens[0].x;
                const maxX = Math.max(...lineTokens.map((t) => t.x + t.width));
                initialText = lineTokens.map((t) => t.str).join(" ");
                boxX = Math.max(0, minX - 2);
                boxY = Math.max(0, best.y - best.fontSize - 2);
                boxW = Math.max(80, maxX - minX + 16);
                boxFontSize = Math.max(9, Math.round(best.fontSize));
              }
            }
          }
        }

        const tb = new fabric.Textbox(initialText, {
          left: boxX,
          top: boxY,
          width: boxW,
          fontSize: boxFontSize,
          fontFamily,
          fill: strokeColor === "#ffffff" ? "#111827" : strokeColor,
          backgroundColor: bg,
          opacity,
          padding: 3,
        });
        fc.add(tb);
        fc.setActiveObject(tb);
        tb.enterEditing();
        tb.selectAll();
        fc.renderAll();
        snapshotCurrentCanvas(true);
        setTool("select");
      });
      return;
    }

    // Shape drawing tools: line, rect, circle, arrow
    if (tool === "line" || tool === "rect" || tool === "circle" || tool === "arrow") {
      let drawing = false;
      let startX = 0;
      let startY = 0;
      let activeShape: fabric.FabricObject | null = null;

      fc.on("mouse:down", (opt) => {
        drawing = true;
        const ptr = fc.getScenePoint(opt.e);
        startX = ptr.x;
        startY = ptr.y;

        if (tool === "rect") {
          activeShape = new fabric.Rect({
            left: startX,
            top: startY,
            width: 1,
            height: 1,
            stroke: strokeColor,
            strokeWidth,
            fill: fillColor === "transparent" ? "rgba(0,0,0,0)" : fillColor,
            opacity,
          });
        } else if (tool === "circle") {
          activeShape = new fabric.Ellipse({
            left: startX,
            top: startY,
            rx: 1,
            ry: 1,
            stroke: strokeColor,
            strokeWidth,
            fill: fillColor === "transparent" ? "rgba(0,0,0,0)" : fillColor,
            opacity,
          });
        } else {
          activeShape = new fabric.Line([startX, startY, startX, startY], {
            stroke: strokeColor,
            strokeWidth,
            opacity,
          });
        }

        if (activeShape) {
          fc.add(activeShape);
        }
      });

      fc.on("mouse:move", (opt) => {
        if (!drawing || !activeShape) return;
        const ptr = fc.getScenePoint(opt.e);
        if (tool === "rect" && activeShape instanceof fabric.Rect) {
          activeShape.set({
            left: Math.min(startX, ptr.x),
            top: Math.min(startY, ptr.y),
            width: Math.abs(ptr.x - startX),
            height: Math.abs(ptr.y - startY),
          });
        } else if (tool === "circle" && activeShape instanceof fabric.Ellipse) {
          activeShape.set({
            left: Math.min(startX, ptr.x),
            top: Math.min(startY, ptr.y),
            rx: Math.abs(ptr.x - startX) / 2,
            ry: Math.abs(ptr.y - startY) / 2,
          });
        } else if (activeShape instanceof fabric.Line) {
          activeShape.set({ x2: ptr.x, y2: ptr.y });
        }
        fc.renderAll();
      });

      fc.on("mouse:up", (opt) => {
        if (!drawing || !activeShape) return;
        drawing = false;
        const ptr = fc.getScenePoint(opt.e);

        if (tool === "arrow" && activeShape instanceof fabric.Line) {
          fc.remove(activeShape);
          const dx = ptr.x - startX;
          const dy = ptr.y - startY;
          if (Math.hypot(dx, dy) > 4) {
            const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
            const headSize = Math.max(10, strokeWidth * 4);
            const line = new fabric.Line([startX, startY, ptr.x, ptr.y], {
              stroke: strokeColor,
              strokeWidth,
              opacity,
            });
            const head = new fabric.Triangle({
              left: ptr.x,
              top: ptr.y,
              originX: "center",
              originY: "center",
              width: headSize,
              height: headSize * 1.2,
              fill: strokeColor,
              opacity,
              angle: angleDeg + 90,
            });
            const group = new fabric.Group([line, head], { opacity });
            fc.add(group);
            fc.setActiveObject(group);
          }
        } else {
          activeShape.setCoords();
          fc.setActiveObject(activeShape);
        }

        activeShape = null;
        fc.renderAll();
        snapshotCurrentCanvas(true);
      });
    }
  }, [
    tool,
    activeCursor,
    strokeColor,
    fillColor,
    strokeWidth,
    opacity,
    fontSize,
    fontFamily,
    snapshotCurrentCanvas,
  ]);

  /* ---------------------------------------------------------------------- */
  /*  Undo / Redo                                                           */
  /* ---------------------------------------------------------------------- */
  const applyHistoryStep = React.useCallback(
    async (delta: -1 | 1) => {
      const fc = fabricRef.current;
      const current = pagesRef.current.find((p) => p.id === activePageIdRef.current);
      if (!fc || !current) return;

      const targetIdx = current.historyIndex + delta;
      if (targetIdx < 0 || targetIdx >= current.history.length) return;

      const json = current.history[targetIdx];
      suppressHistoryRef.current = true;
      try {
        await fc.loadFromJSON(JSON.parse(json));
        fc.discardActiveObject();
        fc.renderAll();
        setSelectedProps(null);
        setPages((prev) =>
          prev.map((p) =>
            p.id === current.id ? { ...p, fabricJson: json, historyIndex: targetIdx } : p
          )
        );
      } finally {
        suppressHistoryRef.current = false;
      }
    },
    []
  );

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const fc = fabricRef.current;
      if (!fc) return;
      const activeObj = fc.getActiveObject();
      const isEditingText =
        activeObj &&
        "isEditing" in activeObj &&
        Boolean((activeObj as fabric.IText).isEditing);
      if (isEditingText) return;
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        applyHistoryStep(e.shiftKey ? 1 : -1);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        applyHistoryStep(1);
      } else if ((e.key === "Delete" || e.key === "Backspace") && activeObj) {
        e.preventDefault();
        fc.remove(activeObj);
        fc.discardActiveObject();
        fc.renderAll();
        setSelectedProps(null);
        snapshotCurrentCanvas(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyHistoryStep, snapshotCurrentCanvas]);

  /* ---------------------------------------------------------------------- */
  /*  Insert Image                                                          */
  /* ---------------------------------------------------------------------- */
  const handleInsertImageFile = async (file: File) => {
    const fc = fabricRef.current;
    if (!fc) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      try {
        const img = await fabric.FabricImage.fromURL(dataUrl);
        const maxW = fc.getWidth() * 0.48;
        const maxH = fc.getHeight() * 0.48;
        const scale = Math.min(1, maxW / (img.width || 200), maxH / (img.height || 200));
        img.set({
          left: (fc.getWidth() - (img.width || 200) * scale) / 2,
          top: (fc.getHeight() - (img.height || 200) * scale) / 2,
          scaleX: scale,
          scaleY: scale,
          opacity,
          lockUniScaling: false,
        });
        fc.add(img);
        fc.setActiveObject(img);
        fc.renderAll();
        setTool("select");
        syncSelectedProps();
        snapshotCurrentCanvas(true);
        toast.success("Image inserted. Drag handles to resize or rotate.");
      } catch {
        toast.error("Failed to insert image.");
      }
    };
    reader.readAsDataURL(file);
  };

  /* ---------------------------------------------------------------------- */
  /*  Update Selected Object Properties                                     */
  /* ---------------------------------------------------------------------- */
  const updateSelectedObject = (patch: Record<string, unknown>, debounceHistory = false) => {
    const fc = fabricRef.current;
    const obj = fc?.getActiveObject();
    if (!fc || !obj) return;
    obj.set(patch);
    obj.setCoords();
    fc.requestRenderAll();
    syncSelectedProps();
    if (debounceHistory) {
      if (historyDebounceRef.current) clearTimeout(historyDebounceRef.current);
      historyDebounceRef.current = setTimeout(() => {
        snapshotCurrentCanvas(true);
      }, 220);
    } else {
      snapshotCurrentCanvas(true);
    }
  };

  const deleteSelectedObject = () => {
    const fc = fabricRef.current;
    const obj = fc?.getActiveObject();
    if (!fc || !obj) return;
    fc.remove(obj);
    fc.discardActiveObject();
    fc.renderAll();
    setSelectedProps(null);
    snapshotCurrentCanvas(true);
  };

  const openCropForSelectedImage = () => {
    const fc = fabricRef.current;
    const obj = fc?.getActiveObject();
    if (!obj || !(obj instanceof fabric.FabricImage)) return;
    const el = obj.getElement() as HTMLImageElement | HTMLCanvasElement;
    if ("src" in el && el.src) {
      setCropTargetSrc(el.src);
    } else if (el instanceof HTMLCanvasElement) {
      setCropTargetSrc(el.toDataURL("image/png"));
    }
  };

  const handleConfirmImageCrop = async (croppedDataUrl: string) => {
    setCropTargetSrc(null);
    const fc = fabricRef.current;
    const obj = fc?.getActiveObject();
    if (!fc || !obj || !(obj instanceof fabric.FabricImage)) return;

    const left = obj.left ?? 40;
    const top = obj.top ?? 40;
    const angle = obj.angle ?? 0;
    const op = obj.opacity ?? 1;
    const prevW = obj.getScaledWidth();

    const newImg = await fabric.FabricImage.fromURL(croppedDataUrl);
    const scale = Math.min(1, prevW / (newImg.width || 200));
    newImg.set({ left, top, angle, opacity: op, scaleX: scale, scaleY: scale });
    fc.remove(obj);
    fc.add(newImg);
    fc.setActiveObject(newImg);
    fc.renderAll();
    syncSelectedProps();
    snapshotCurrentCanvas(true);
    toast.success("Image cropped!");
  };

  /* ---------------------------------------------------------------------- */
  /*  Page Management Controls                                              */
  /* ---------------------------------------------------------------------- */
  const selectPage = (id: string) => {
    if (id === activePageId) return;
    snapshotCurrentCanvas(false);
    setActivePageId(id);
    setSelectedProps(null);
  };

  const addBlankPage = () => {
    snapshotCurrentCanvas(false);
    const emptyJson = JSON.stringify({ version: "6.6.6", objects: [] });
    const blank: EditorPageModel = {
      id: `blank-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      source: { type: "blank" },
      width: activePage?.width || DEFAULT_A4_W,
      height: activePage?.height || DEFAULT_A4_H,
      rotation: 0,
      bgDataUrl: null,
      thumbDataUrl: null,
      fabricJson: emptyJson,
      history: [emptyJson],
      historyIndex: 0,
    };
    const idx = pages.findIndex((p) => p.id === activePageId);
    const copy = [...pages];
    copy.splice(idx >= 0 ? idx + 1 : copy.length, 0, blank);
    setPages(copy);
    setActivePageId(blank.id);
    setHasUnsavedChanges(true);
    toast.success("Added blank page");
  };

  const duplicatePage = (id: string) => {
    snapshotCurrentCanvas(false);
    const latest = pagesRef.current;
    const idx = latest.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const src = latest[idx];
    const clone: EditorPageModel = {
      ...src,
      id: `dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      history: [...src.history],
    };
    const copy = [...latest];
    copy.splice(idx + 1, 0, clone);
    setPages(copy);
    setActivePageId(clone.id);
    setHasUnsavedChanges(true);
    toast.success("Duplicated page");
  };

  const rotatePageById = (id: string) => {
    snapshotCurrentCanvas(false);
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
    setHasUnsavedChanges(true);
  };

  const deletePageById = (id: string) => {
    if (pages.length <= 1) {
      toast.error("Cannot delete the only remaining page.");
      return;
    }
    const idx = pages.findIndex((p) => p.id === id);
    const remaining = pages.filter((p) => p.id !== id);
    setPages(remaining);
    if (activePageId === id) {
      setActivePageId(remaining[Math.max(0, idx - 1)].id);
    }
    setHasUnsavedChanges(true);
    toast.success("Page deleted");
  };

  const reorderPage = (from: number, to: number) => {
    if (to < 0 || to >= pages.length) return;
    snapshotCurrentCanvas(false);
    const copy = [...pages];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setPages(copy);
    setHasUnsavedChanges(true);
  };

  /* ---------------------------------------------------------------------- */
  /*  Zoom & Fullscreen Controls                                            */
  /* ---------------------------------------------------------------------- */
  const fitToWidth = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const availW = Math.max(240, vp.clientWidth - 64);
    setZoom(Math.max(0.35, Math.min(2.5, Number((availW / effectiveDims.width).toFixed(2)))));
  };

  const fitToPage = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const availW = Math.max(240, vp.clientWidth - 64);
    const availH = Math.max(240, vp.clientHeight - 80);
    const scale = Math.min(availW / effectiveDims.width, availH / effectiveDims.height);
    setZoom(Math.max(0.35, Math.min(2.5, Number(scale.toFixed(2)))));
  };

  /* ---------------------------------------------------------------------- */
  /*  Save & Export Genuine Edited PDF via pdf-lib                          */
  /* ---------------------------------------------------------------------- */
  const handleSaveChanges = () => {
    snapshotCurrentCanvas(true);
    setHasUnsavedChanges(false);
    toast.success("All page edits saved in workspace.");
  };

  const handleDownloadPdf = async () => {
    if (pages.length === 0) return;
    snapshotCurrentCanvas(false);
    setExporting(true);

    try {
      const { PDFDocument, degrees } = await import("pdf-lib");
      // Grab freshest pages including current live Fabric canvas
      const liveJson = fabricRef.current ? JSON.stringify(fabricRef.current.toJSON()) : null;
      const exportPages = pagesRef.current.map((p) =>
        p.id === activePageIdRef.current && liveJson ? { ...p, fabricJson: liveJson } : p
      );

      // Pre-load source PDFDocuments once
      const loadedPdfLibDocs = await Promise.all(
        sourceDocsRef.current.map((d) => PDFDocument.load(d.bytes))
      );

      const outDoc = await PDFDocument.create();

      for (const pg of exportPages) {
        let outPage;
        if (pg.source.type === "pdf") {
          const srcDoc = loadedPdfLibDocs[pg.source.docIndex];
          if (!srcDoc) continue;
          const [copied] = await outDoc.copyPages(srcDoc, [pg.source.pageIndex]);
          if (pg.rotation !== 0) {
            const cur = copied.getRotation().angle;
            copied.setRotation(degrees((cur + pg.rotation) % 360));
          }
          outPage = outDoc.addPage(copied);
        } else {
          const swap = pg.rotation % 180 !== 0;
          outPage = outDoc.addPage([
            swap ? pg.height : pg.width,
            swap ? pg.width : pg.height,
          ]);
        }

        // Rasterize Fabric annotations at 2.5x resolution onto transparent overlay PNG
        if (pg.fabricJson) {
          const parsed = JSON.parse(pg.fabricJson);
          if (Array.isArray(parsed.objects) && parsed.objects.length > 0) {
            const swap = pg.rotation % 180 !== 0;
            const canvasW = swap ? pg.height : pg.width;
            const canvasH = swap ? pg.width : pg.height;
            const staticEl = document.createElement("canvas");
            staticEl.width = canvasW;
            staticEl.height = canvasH;
            const staticCanvas = new fabric.StaticCanvas(staticEl, {
              width: canvasW,
              height: canvasH,
              backgroundColor: "transparent",
            });
            await staticCanvas.loadFromJSON(parsed);
            staticCanvas.renderAll();

            const dataUrl = staticCanvas.toDataURL({
              format: "png",
              multiplier: 2.5,
            });
            staticCanvas.dispose();

            const pngResp = await fetch(dataUrl);
            const pngBytes = await pngResp.arrayBuffer();
            const embeddedOverlay = await outDoc.embedPng(pngBytes);
            const { width: pageW, height: pageH } = outPage.getSize();
            outPage.drawImage(embeddedOverlay, {
              x: 0,
              y: 0,
              width: pageW,
              height: pageH,
            });
          }
        }
      }

      const finalBytes = await outDoc.save({ useObjectStreams: true });
      downloadUint8Array(finalBytes, `${documentName}-edited.pdf`);
      setHasUnsavedChanges(false);
      toast.success("Edited PDF exported successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export edited PDF.");
    } finally {
      setExporting(false);
    }
  };

  const canUndo = activePage ? activePage.historyIndex > 0 : false;
  const canRedo = activePage ? activePage.historyIndex < activePage.history.length - 1 : false;

  /* ---------------------------------------------------------------------- */
  /*  Empty / Onboarding Upload State                                       */
  /* ---------------------------------------------------------------------- */
  if (pages.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 sm:p-12 text-center shadow-xs space-y-6">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) loadPdfIntoEditor(f, false);
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f && (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"))) {
              loadPdfIntoEditor(f, false);
            } else {
              toast.error("Please drop a valid PDF file.");
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className="mx-auto max-w-2xl cursor-pointer rounded-2xl border-2 border-dashed border-border bg-muted/25 p-10 transition-all hover:border-primary/60 hover:bg-muted/40"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            {loading ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <UploadCloud className="h-8 w-8" />
            )}
          </div>
          <h2 className="text-xl font-bold tracking-tight">
            {loading ? "Opening PDF Workspace..." : "Drop a PDF here to start editing"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Draw freehand, highlight, insert &amp; edit text, place &amp; crop images, manage pages,
            and export a clean PDF—100% inside your browser.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button type="button" size="lg" disabled={loading}>
              Choose PDF File
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={loading}
              onClick={(e) => {
                e.stopPropagation();
                startBlankDocument();
              }}
            >
              <Plus className="h-4 w-4" />
              Start with Blank Page
            </Button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /*  Full Interactive Editor Workspace                                     */
  /* ---------------------------------------------------------------------- */
  const toolButtons: { id: EditorToolMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "select", label: "Select / Move", icon: MousePointer2 },
    { id: "pen", label: "Freehand Pen", icon: Pencil },
    { id: "highlighter", label: "Highlighter", icon: Highlighter },
    { id: "eraser", label: "Eraser", icon: Eraser },
    { id: "line", label: "Line", icon: Minus },
    { id: "rect", label: "Rectangle", icon: Square },
    { id: "circle", label: "Circle / Ellipse", icon: CircleIcon },
    { id: "arrow", label: "Arrow", icon: ArrowUpRight },
    { id: "text", label: "Insert Text", icon: Type },
    { id: "edit-text", label: "Edit Existing Text", icon: FilePenLine },
  ];

  return (
    <div
      ref={workspaceRef}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        isFullscreen ? "fixed inset-0 z-50 rounded-none border-0" : "h-[82vh] min-h-[660px]"
      )}
    >
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadPdfIntoEditor(f, false);
          e.target.value = "";
        }}
      />
      <input
        ref={importPdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadPdfIntoEditor(f, true);
          e.target.value = "";
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleInsertImageFile(f);
          e.target.value = "";
        }}
      />

      {/* TOP TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/35 px-3 py-2">
        {/* Left: Editing Tool Palette */}
        <div className="flex flex-wrap items-center gap-1">
          {toolButtons.map((btn) => {
            const Icon = btn.icon;
            const active = tool === btn.id;
            return (
              <Button
                key={btn.id}
                type="button"
                size="sm"
                variant={active ? "default" : "ghost"}
                title={btn.label}
                aria-label={btn.label}
                aria-pressed={active}
                onClick={() => setTool(btn.id)}
                className="h-8 px-2.5 text-xs"
              >
                <Icon className="h-4 w-4" />
                <span className="hidden xl:inline">{btn.label.split(" ")[0]}</span>
              </Button>
            );
          })}

          <div className="mx-1 h-5 w-px bg-border" />

          <Button
            type="button"
            size="sm"
            variant="ghost"
            title="Insert Image (PNG, JPG, WebP)"
            onClick={() => imageInputRef.current?.click()}
            className="h-8 px-2.5 text-xs"
          >
            <ImagePlus className="h-4 w-4" />
            <span className="hidden xl:inline">Image</span>
          </Button>
        </div>

        {/* Right: Undo/Redo, Fullscreen, Save, Download */}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={() => applyHistoryStep(-1)}
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={() => applyHistoryStep(1)}
          >
            <Redo2 className="h-4 w-4" />
          </Button>

          <div className="mx-0.5 h-5 w-px bg-border" />

          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Editor"}
            aria-label="Toggle Fullscreen"
            onClick={() => setIsFullscreen((f) => !f)}
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleSaveChanges}
            className="h-8 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{hasUnsavedChanges ? "Save*" : "Saved"}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={exporting}
            className="h-8 text-xs"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exporting ? "Exporting..." : "Download PDF"}
          </Button>
        </div>
      </div>

      {/* BODY: Left Pages Sidebar | Central Canvas | Right Properties Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: Page Thumbnails & Page Management */}
        <aside className="hidden md:flex w-52 shrink-0 flex-col border-r border-border bg-muted/20">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pages ({pages.length})
            </span>
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                title="Add blank page"
                onClick={addBlankPage}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                title="Import pages from another PDF"
                onClick={() => importPdfInputRef.current?.click()}
              >
                <FilePlus className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {pages.map((p, idx) => {
              const isActive = p.id === activePageId;
              return (
                <div
                  key={p.id}
                  draggable
                  onDragStart={() => setDragThumbIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragThumbIdx !== null && dragThumbIdx !== idx) {
                      reorderPage(dragThumbIdx, idx);
                    }
                    setDragThumbIdx(null);
                  }}
                  onClick={() => selectPage(p.id)}
                  className={cn(
                    "group relative rounded-xl border p-2 transition-all cursor-pointer bg-card",
                    isActive
                      ? "border-primary ring-2 ring-primary/25 shadow-xs"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <div className="flex h-28 items-center justify-center overflow-hidden rounded-md bg-muted/40 p-1">
                    {p.thumbDataUrl ? (
                      <img
                        src={p.thumbDataUrl}
                        alt={`Page ${idx + 1}`}
                        style={{ transform: `rotate(${p.rotation}deg)` }}
                        className="max-h-full max-w-full bg-white object-contain shadow-xs transition-transform"
                      />
                    ) : (
                      <div className="h-24 w-16 rounded border border-dashed border-border bg-white flex items-center justify-center text-[10px] text-slate-400">
                        Blank
                      </div>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-foreground">Page {idx + 1}</span>
                    <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                      <button
                        type="button"
                        title="Move up"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderPage(idx, idx - 1);
                        }}
                        className="rounded p-0.5 hover:bg-accent disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Move down"
                        disabled={idx === pages.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderPage(idx, idx + 1);
                        }}
                        className="rounded p-0.5 hover:bg-accent disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Rotate 90°"
                        onClick={(e) => {
                          e.stopPropagation();
                          rotatePageById(p.id);
                        }}
                        className="rounded p-0.5 hover:bg-accent cursor-pointer"
                      >
                        <RotateCw className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate page"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicatePage(p.id);
                        }}
                        className="rounded p-0.5 hover:bg-accent cursor-pointer"
                      >
                        <CopyPlus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete page"
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePageById(p.id);
                        }}
                        className="rounded p-0.5 hover:bg-destructive/15 hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-border p-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full text-xs"
              onClick={() => fileInputRef.current?.click()}
            >
              Open Different PDF
            </Button>
          </div>
        </aside>

        {/* CENTRAL CANVAS AREA */}
        <div
          ref={viewportRef}
          className="relative flex-1 overflow-auto bg-slate-200/80 dark:bg-zinc-900/90 p-6 sm:p-10"
        >
          {/* Active Tool Status Pill showing tool's own icon & hint */}
          <div className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border border-border bg-card/95 px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-xs">
            {(() => {
              const activeDef = toolButtons.find((b) => b.id === tool);
              const ActiveToolIcon = activeDef?.icon || MousePointer2;
              return (
                <>
                  <ActiveToolIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>{activeDef?.label}:</span>
                  <span className="font-normal text-muted-foreground">
                    {EDITOR_TOOL_HINTS[tool]}
                  </span>
                </>
              );
            })()}
          </div>

          <div className="flex min-h-full items-start justify-center">
            <div
              style={{
                width: `${effectiveDims.width * zoom}px`,
                height: `${effectiveDims.height * zoom}px`,
                cursor: activeCursor,
              }}
              className="relative shrink-0 shadow-2xl ring-1 ring-black/15 bg-white"
            >
              {/* Scaled inner page wrapper */}
              <div
                style={{
                  width: `${effectiveDims.width}px`,
                  height: `${effectiveDims.height}px`,
                  transform: `scale(${zoom})`,
                  transformOrigin: "top left",
                }}
                className="relative overflow-hidden bg-white"
              >
                {/* Base PDF Rendered Image Layer (non-interactive backdrop) */}
                {activePage?.bgDataUrl && (
                  <img
                    src={activePage.bgDataUrl}
                    alt="PDF Page Backdrop"
                    draggable={false}
                    style={{
                      width: `${activePage.width}px`,
                      height: `${activePage.height}px`,
                      transform:
                        activePage.rotation === 0
                          ? undefined
                          : activePage.rotation === 90
                            ? `translate(${activePage.height}px, 0px) rotate(90deg)`
                            : activePage.rotation === 180
                              ? `translate(${activePage.width}px, ${activePage.height}px) rotate(180deg)`
                              : `translate(0px, ${activePage.width}px) rotate(270deg)`,
                      transformOrigin: "top left",
                    }}
                    className="pointer-events-none absolute left-0 top-0 select-none"
                  />
                )}

                {/* Interactive Fabric.js Overlay Canvas */}
                <div className="absolute inset-0">
                  <canvas ref={canvasElRef} />
                </div>
              </div>
            </div>
          </div>

          {/* FLOATING BOTTOM ZOOM CONTROLS */}
          <div className="sticky bottom-3 left-1/2 z-20 mx-auto mt-6 flex w-fit items-center gap-1 rounded-full border border-border bg-card/95 px-2.5 py-1.5 shadow-lg backdrop-blur-md">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-7 w-7 rounded-full"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-[48px] text-center text-xs font-semibold tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-7 w-7 rounded-full"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
            <div className="mx-1 h-4 w-px bg-border" />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 rounded-full px-2.5 text-xs"
              onClick={fitToPage}
            >
              <FitIcon className="h-3 w-3 mr-1" />
              Fit Page
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 rounded-full px-2.5 text-xs"
              onClick={fitToWidth}
            >
              Fit Width
            </Button>
          </div>
        </div>

        {/* RIGHT SIDEBAR: Tool & Selected Object Properties */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-l border-border bg-muted/20 overflow-y-auto p-4 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {selectedProps ? "Selected Object" : "Tool Style Settings"}
            </p>
          </div>

          {/* Swatches & Color Picker */}
          <div className="space-y-2">
            <Label className="text-xs">
              {selectedProps?.kind === "text" ? "Text Color" : "Stroke / Ink Color"}
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {EDITOR_SWATCHES.map((hex) => {
                const current =
                  selectedProps?.kind === "text"
                    ? selectedProps.fill
                    : selectedProps
                      ? selectedProps.stroke
                      : strokeColor;
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Color ${hex}`}
                    onClick={() => {
                      setStrokeColor(hex);
                      if (selectedProps?.kind === "text") updateSelectedObject({ fill: hex });
                      else if (selectedProps) updateSelectedObject({ stroke: hex });
                    }}
                    style={{ backgroundColor: hex }}
                    className={cn(
                      "h-6 w-6 rounded-full border cursor-pointer transition-transform hover:scale-110",
                      current === hex ? "ring-2 ring-primary ring-offset-2" : "border-border"
                    )}
                  />
                );
              })}
              <input
                type="color"
                aria-label="Custom color"
                value={
                  selectedProps?.kind === "text" && selectedProps.fill.startsWith("#")
                    ? selectedProps.fill
                    : strokeColor
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setStrokeColor(val);
                  if (selectedProps?.kind === "text") updateSelectedObject({ fill: val });
                  else if (selectedProps) updateSelectedObject({ stroke: val });
                }}
                className="h-6 w-7 cursor-pointer rounded border border-border bg-background p-0"
              />
            </div>
          </div>

          {/* Shape Fill Color */}
          {(!selectedProps || selectedProps.kind === "shape") && (
            <div className="space-y-2">
              <Label className="text-xs">Shape Fill</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={
                    (selectedProps ? selectedProps.fill : fillColor) === "transparent" ||
                    (selectedProps?.fill === "rgba(0,0,0,0)")
                      ? "default"
                      : "outline"
                  }
                  className="h-7 text-xs"
                  onClick={() => {
                    setFillColor("transparent");
                    if (selectedProps) updateSelectedObject({ fill: "rgba(0,0,0,0)" });
                  }}
                >
                  None
                </Button>
                <input
                  type="color"
                  aria-label="Shape fill color"
                  value={fillColor === "transparent" ? "#e0e7ff" : fillColor}
                  onChange={(e) => {
                    setFillColor(e.target.value);
                    if (selectedProps) updateSelectedObject({ fill: e.target.value });
                  }}
                  className="h-7 w-12 cursor-pointer rounded border border-border bg-background p-0.5"
                />
              </div>
            </div>
          )}

          {/* Stroke Width */}
          {(!selectedProps || selectedProps.kind === "shape" || selectedProps.kind === "path") && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label className="text-xs">Stroke Thickness</Label>
                <span className="text-muted-foreground">
                  {selectedProps ? selectedProps.strokeWidth : strokeWidth}px
                </span>
              </div>
              <Slider
                value={[selectedProps ? selectedProps.strokeWidth : strokeWidth]}
                min={1}
                max={24}
                step={1}
                onValueChange={([v]) => {
                  setStrokeWidth(v);
                  if (selectedProps) updateSelectedObject({ strokeWidth: v }, true);
                }}
              />
            </div>
          )}

          {/* Opacity */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <Label className="text-xs">Opacity</Label>
              <span className="text-muted-foreground">
                {Math.round((selectedProps ? selectedProps.opacity : opacity) * 100)}%
              </span>
            </div>
            <Slider
              value={[Math.round((selectedProps ? selectedProps.opacity : opacity) * 100)]}
              min={10}
              max={100}
              step={5}
              onValueChange={([v]) => {
                const op = v / 100;
                setOpacity(op);
                if (selectedProps) updateSelectedObject({ opacity: op }, true);
              }}
            />
          </div>

          {/* Text-Specific Controls */}
          {(!selectedProps || selectedProps.kind === "text") && (
            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Typography
              </p>

              <div className="space-y-1">
                <Label className="text-xs">Font Family</Label>
                <select
                  value={selectedProps?.kind === "text" ? selectedProps.fontFamily : fontFamily}
                  onChange={(e) => {
                    setFontFamily(e.target.value);
                    if (selectedProps?.kind === "text") {
                      updateSelectedObject({ fontFamily: e.target.value });
                    }
                  }}
                  className="flex h-8 w-full rounded-lg border border-input bg-background px-2 text-xs"
                >
                  {EDITOR_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f.split(",")[0]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Font Size (px)</Label>
                <Input
                  type="number"
                  min={8}
                  max={96}
                  className="h-8 text-xs"
                  value={selectedProps?.kind === "text" ? selectedProps.fontSize : fontSize}
                  onChange={(e) => {
                    const sz = Math.max(8, parseInt(e.target.value || "16", 10));
                    setFontSize(sz);
                    if (selectedProps?.kind === "text") updateSelectedObject({ fontSize: sz });
                  }}
                />
              </div>

              {selectedProps?.kind === "text" && (
                <>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant={selectedProps.fontWeight === "bold" ? "default" : "outline"}
                      className="h-8 w-8"
                      title="Bold"
                      onClick={() =>
                        updateSelectedObject({
                          fontWeight: selectedProps.fontWeight === "bold" ? "normal" : "bold",
                        })
                      }
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant={selectedProps.fontStyle === "italic" ? "default" : "outline"}
                      className="h-8 w-8"
                      title="Italic"
                      onClick={() =>
                        updateSelectedObject({
                          fontStyle: selectedProps.fontStyle === "italic" ? "normal" : "italic",
                        })
                      }
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant={selectedProps.underline ? "default" : "outline"}
                      className="h-8 w-8"
                      title="Underline"
                      onClick={() =>
                        updateSelectedObject({ underline: !selectedProps.underline })
                      }
                    >
                      <Underline className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    {(["left", "center", "right"] as const).map((align) => (
                      <Button
                        key={align}
                        type="button"
                        size="icon"
                        variant={selectedProps.textAlign === align ? "default" : "outline"}
                        className="h-8 flex-1"
                        title={`Align ${align}`}
                        onClick={() => updateSelectedObject({ textAlign: align })}
                      >
                        {align === "left" && <AlignLeft className="h-3.5 w-3.5" />}
                        {align === "center" && <AlignCenter className="h-3.5 w-3.5" />}
                        {align === "right" && <AlignRight className="h-3.5 w-3.5" />}
                      </Button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Text Box Fill (Cover Background)</Label>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={!selectedProps.textBgColor ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => updateSelectedObject({ backgroundColor: "" })}
                      >
                        Clear
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={selectedProps.textBgColor === "#ffffff" ? "default" : "outline"}
                        className="h-7 text-xs"
                        onClick={() => updateSelectedObject({ backgroundColor: "#ffffff" })}
                      >
                        White
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Selected Object Transform & Actions */}
          {selectedProps && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <Label className="text-xs">Rotation</Label>
                  <span className="text-muted-foreground">{selectedProps.angle}°</span>
                </div>
                <Slider
                  value={[selectedProps.angle]}
                  min={-180}
                  max={180}
                  step={1}
                  onValueChange={([v]) => updateSelectedObject({ angle: v }, true)}
                />
              </div>

              <div className="text-[11px] text-muted-foreground">
                Dimensions: {selectedProps.width} × {selectedProps.height} px
              </div>

              {selectedProps.kind === "image" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={openCropForSelectedImage}
                >
                  <Crop className="h-3.5 w-3.5" />
                  Crop Selected Image
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="w-full"
                onClick={deleteSelectedObject}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Element
              </Button>
            </div>
          )}
        </aside>
      </div>

      {/* Crop Modal for Inserted Images */}
      {cropTargetSrc && (
        <EditorImageCropModal
          imageSrc={cropTargetSrc}
          onCancel={() => setCropTargetSrc(null)}
          onConfirm={handleConfirmImageCrop}
        />
      )}
    </div>
  );
}
