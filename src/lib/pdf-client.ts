"use client";

import type * as PdfJsLib from "pdfjs-dist";
import { yieldToMain } from "@/lib/utils";

let pdfjsPromise: Promise<typeof PdfJsLib> | null = null;

export async function getPdfJs(): Promise<typeof PdfJsLib> {
  if (typeof window === "undefined") {
    throw new Error("PDF rendering is only available in the browser.");
  }
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return lib;
    });
  }
  return pdfjsPromise;
}

export async function loadPdfDocument(
  data: ArrayBuffer | Uint8Array,
  password?: string
): Promise<PdfJsLib.PDFDocumentProxy> {
  const pdfjs = await getPdfJs();
  const copy =
    data instanceof Uint8Array
      ? new Uint8Array(data)
      : new Uint8Array(data.slice(0));
  const loadingTask = pdfjs.getDocument({
    data: copy,
    password,
    useSystemFonts: true,
  });
  return loadingTask.promise;
}

export interface RenderedThumbnail {
  pageNumber: number;
  width: number;
  height: number;
  dataUrl: string;
}

export async function renderPageToCanvas(
  pdfDoc: PdfJsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.5
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to initialize 2D canvas context.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  page.cleanup();
  return { canvas, width: viewport.width, height: viewport.height };
}

export async function renderPageToDataUrl(
  pdfDoc: PdfJsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.5,
  mimeType: "image/jpeg" | "image/png" = "image/jpeg",
  quality = 0.88
): Promise<{ dataUrl: string; width: number; height: number }> {
  const { canvas, width, height } = await renderPageToCanvas(pdfDoc, pageNumber, scale);
  const dataUrl = canvas.toDataURL(mimeType, quality);
  canvas.width = 0;
  canvas.height = 0;
  return { dataUrl, width, height };
}

export async function renderPdfThumbnails(
  file: File,
  scale = 0.45,
  onProgress?: (pct: number) => void
): Promise<{ pageCount: number; thumbnails: RenderedThumbnail[] }> {
  const buffer = await file.arrayBuffer();
  const pdfDoc = await loadPdfDocument(buffer);
  const pageCount = pdfDoc.numPages;
  const thumbnails: RenderedThumbnail[] = [];

  for (let i = 1; i <= pageCount; i++) {
    const { dataUrl, width, height } = await renderPageToDataUrl(
      pdfDoc,
      i,
      scale,
      "image/jpeg",
      0.78
    );
    thumbnails.push({ pageNumber: i, width, height, dataUrl });
    onProgress?.(Math.round((i / pageCount) * 100));
    if (i % 3 === 0) await yieldToMain();
  }

  await pdfDoc.destroy();
  return { pageCount, thumbnails };
}

export interface PdfTextToken {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
}

export async function extractPageTextItems(
  pdfDoc: PdfJsLib.PDFDocumentProxy,
  pageNumber: number
): Promise<{ width: number; height: number; items: PdfTextToken[] }> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const textContent = await page.getTextContent();
  const items: PdfTextToken[] = [];

  for (const raw of textContent.items) {
    if (!("str" in raw)) continue;
    const str = raw.str;
    if (!str || !str.trim()) continue;
    const tx = raw.transform; // [a, b, c, d, e, f]
    const fontSize = Math.hypot(tx[0], tx[1]) || Math.abs(tx[3]) || 12;
    const x = tx[4];
    const y = viewport.height - tx[5]; // top-down y
    items.push({
      str,
      x,
      y,
      width: raw.width || str.length * fontSize * 0.5,
      height: raw.height || fontSize,
      fontSize,
      fontName: raw.fontName || "sans-serif",
    });
  }

  page.cleanup();
  return { width: viewport.width, height: viewport.height, items };
}

export interface ExtractedPdfImage {
  id: string;
  pageNumber: number;
  width: number;
  height: number;
  blob: Blob;
  url: string;
  filename: string;
}

export async function extractEmbeddedImagesFromPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ExtractedPdfImage[]> {
  const pdfjs = await getPdfJs();
  const buffer = await file.arrayBuffer();
  const pdfDoc = await loadPdfDocument(buffer);
  const results: ExtractedPdfImage[] = [];
  const seenKeys = new Set<string>();
  const OPS = pdfjs.OPS;

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      // Force operator list resolution + render to offscreen tiny canvas so objs are decoded
      const viewport = page.getViewport({ scale: 0.5 });
      const tmpCanvas = document.createElement("canvas");
      tmpCanvas.width = Math.max(1, Math.floor(viewport.width));
      tmpCanvas.height = Math.max(1, Math.floor(viewport.height));
      const tmpCtx = tmpCanvas.getContext("2d");
      if (tmpCtx) {
        await page.render({ canvasContext: tmpCtx, viewport, canvas: tmpCanvas }).promise;
      }
      tmpCanvas.width = 0;
      tmpCanvas.height = 0;

      const opList = await page.getOperatorList();
      let pageImgIndex = 0;

      for (let i = 0; i < opList.fnArray.length; i++) {
        const fn = opList.fnArray[i];
        let imgObj: Record<string, unknown> | null = null;
        let uniqueKey = "";

        if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
          const objId = String(opList.argsArray[i][0]);
          uniqueKey = `${pageNum}-${objId}`;
          if (seenKeys.has(uniqueKey)) continue;
          try {
            imgObj = (page.objs.has(objId)
              ? page.objs.get(objId)
              : page.commonObjs.has(objId)
                ? page.commonObjs.get(objId)
                : null) as Record<string, unknown> | null;
          } catch {
            imgObj = null;
          }
        } else if (fn === OPS.paintInlineImageXObject) {
          uniqueKey = `${pageNum}-inline-${i}`;
          imgObj = opList.argsArray[i][0] as Record<string, unknown>;
        }

        if (!imgObj) continue;
        const width = Number(imgObj.width || 0);
        const height = Number(imgObj.height || 0);
        if (width < 8 || height < 8) continue;

        seenKeys.add(uniqueKey);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;

        let drawn = false;
        if (imgObj.bitmap instanceof ImageBitmap) {
          ctx.drawImage(imgObj.bitmap, 0, 0);
          drawn = true;
        } else if (imgObj.data && (imgObj.data instanceof Uint8ClampedArray || imgObj.data instanceof Uint8Array)) {
          const rawData = imgObj.data;
          const imgData = ctx.createImageData(width, height);
          const pixels = width * height;
          if (rawData.length === pixels * 4) {
            imgData.data.set(rawData);
            drawn = true;
          } else if (rawData.length === pixels * 3) {
            for (let p = 0, q = 0; p < rawData.length; p += 3, q += 4) {
              imgData.data[q] = rawData[p];
              imgData.data[q + 1] = rawData[p + 1];
              imgData.data[q + 2] = rawData[p + 2];
              imgData.data[q + 3] = 255;
            }
            drawn = true;
          } else if (rawData.length === pixels) {
            for (let p = 0, q = 0; p < rawData.length; p++, q += 4) {
              const v = rawData[p];
              imgData.data[q] = v;
              imgData.data[q + 1] = v;
              imgData.data[q + 2] = v;
              imgData.data[q + 3] = 255;
            }
            drawn = true;
          }
          if (drawn) ctx.putImageData(imgData, 0, 0);
        }

        if (!drawn) {
          canvas.width = 0;
          canvas.height = 0;
          continue;
        }

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), "image/png")
        );
        canvas.width = 0;
        canvas.height = 0;

        if (blob) {
          pageImgIndex++;
          results.push({
            id: `${pageNum}-${pageImgIndex}-${results.length}`,
            pageNumber: pageNum,
            width,
            height,
            blob,
            url: URL.createObjectURL(blob),
            filename: `page-${pageNum}-image-${pageImgIndex}.png`,
          });
        }
      }

      page.cleanup();
      onProgress?.(Math.round((pageNum / pdfDoc.numPages) * 100));
    }
  } finally {
    await pdfDoc.destroy();
  }

  return results;
}
