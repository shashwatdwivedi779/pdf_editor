"use client";

import { loadPdfDocument, renderPageToCanvas } from "@/lib/pdf-client";
import { sanitizeFilename, yieldToMain } from "@/lib/utils";

async function loadPdfLib() {
  return import("pdf-lib");
}

async function loadCantooPdfLib() {
  return import("@cantoo/pdf-lib");
}

async function loadJSZip() {
  return (await import("jszip")).default;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const cleaned = hex.replace("#", "").trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfs(
  files: File[],
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error("Please upload at least 2 PDF files to merge.");
  }
  const { PDFDocument } = await loadPdfLib();
  const merged = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const bytes = await files[i].arrayBuffer();
    let src;
    try {
      src = await PDFDocument.load(bytes);
    } catch {
      throw new Error(
        `"${files[i].name}" appears to be corrupted or password-protected. Unlock it first.`
      );
    }
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    onProgress?.(Math.round(((i + 1) / files.length) * 95));
    await yieldToMain();
  }
  const output = await merged.save({ useObjectStreams: true });
  onProgress?.(100);
  return output;
}

export interface SplitResultItem {
  filename: string;
  bytes: Uint8Array;
  pageLabel: string;
}

export async function splitPdf(
  file: File,
  mode: "all" | "fixed" | "ranges",
  options: { chunkSize?: number; rangeGroups?: number[][] },
  onProgress?: (pct: number) => void
): Promise<{ items: SplitResultItem[]; zipBlob?: Blob }> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const baseName = sanitizeFilename(file.name, "split");

  let groups: { indices: number[]; label: string }[] = [];

  if (mode === "all") {
    for (let i = 0; i < total; i++) {
      groups.push({ indices: [i], label: `page-${i + 1}` });
    }
  } else if (mode === "fixed") {
    const step = Math.max(1, options.chunkSize || 1);
    for (let start = 0; start < total; start += step) {
      const end = Math.min(total, start + step);
      const indices: number[] = [];
      for (let j = start; j < end; j++) indices.push(j);
      groups.push({
        indices,
        label: indices.length === 1 ? `page-${start + 1}` : `pages-${start + 1}-${end}`,
      });
    }
  } else {
    const rangeGroups = options.rangeGroups || [];
    if (rangeGroups.length === 0) {
      throw new Error("Please specify at least one valid page range.");
    }
    groups = rangeGroups.map((indices, idx) => ({
      indices,
      label: `part-${idx + 1}-pages-${indices.map((n) => n + 1).join("_").slice(0, 24)}`,
    }));
  }

  const items: SplitResultItem[] = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const dest = await PDFDocument.create();
    const copied = await dest.copyPages(src, g.indices);
    copied.forEach((p) => dest.addPage(p));
    const outBytes = await dest.save({ useObjectStreams: true });
    items.push({
      filename: `${baseName}-${g.label}.pdf`,
      bytes: outBytes,
      pageLabel: g.indices.map((n) => n + 1).join(", "),
    });
    onProgress?.(Math.round(((i + 1) / groups.length) * 90));
  }

  let zipBlob: Blob | undefined;
  if (items.length > 1) {
    const JSZip = await loadJSZip();
    const zip = new JSZip();
    items.forEach((item) => zip.file(item.filename, item.bytes));
    zipBlob = await zip.generateAsync({ type: "blob" });
  }

  onProgress?.(100);
  return { items, zipBlob };
}

export async function extractPdfPages(
  file: File,
  selectedIndices: number[],
  separateFiles = false
): Promise<{ singleBytes?: Uint8Array; zipBlob?: Blob }> {
  if (selectedIndices.length === 0) {
    throw new Error("Select at least one page to extract.");
  }
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const baseName = sanitizeFilename(file.name, "extracted");

  if (!separateFiles) {
    const dest = await PDFDocument.create();
    const copied = await dest.copyPages(src, selectedIndices);
    copied.forEach((p) => dest.addPage(p));
    const singleBytes = await dest.save({ useObjectStreams: true });
    return { singleBytes };
  }

  const JSZip = await loadJSZip();
  const zip = new JSZip();
  for (const idx of selectedIndices) {
    const dest = await PDFDocument.create();
    const [copied] = await dest.copyPages(src, [idx]);
    dest.addPage(copied);
    const out = await dest.save({ useObjectStreams: true });
    zip.file(`${baseName}-page-${idx + 1}.pdf`, out);
  }
  const zipBlob = await zip.generateAsync({ type: "blob" });
  return { zipBlob };
}

export async function deletePdfPages(
  file: File,
  indicesToDelete: number[]
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const deleteSet = new Set(indicesToDelete);
  const keepIndices: number[] = [];

  for (let i = 0; i < total; i++) {
    if (!deleteSet.has(i)) keepIndices.push(i);
  }

  if (keepIndices.length === 0) {
    throw new Error("You cannot delete every page in the PDF. Keep at least 1 page.");
  }

  const dest = await PDFDocument.create();
  const copied = await dest.copyPages(src, keepIndices);
  copied.forEach((p) => dest.addPage(p));
  return dest.save({ useObjectStreams: true });
}

export async function rotatePdfPages(
  file: File,
  rotationsByIndex: Record<number, number>
): Promise<Uint8Array> {
  const { PDFDocument, degrees } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();

  pages.forEach((page, idx) => {
    const delta = rotationsByIndex[idx] || 0;
    if (delta !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + delta + 360) % 360));
    }
  });

  return doc.save({ useObjectStreams: true });
}

export async function rebuildPdfWithOrder(
  file: File,
  orderedSourceIndices: number[]
): Promise<Uint8Array> {
  if (orderedSourceIndices.length === 0) {
    throw new Error("Document must contain at least one page.");
  }
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const dest = await PDFDocument.create();
  const copied = await dest.copyPages(src, orderedSourceIndices);
  copied.forEach((p) => dest.addPage(p));
  return dest.save({ useObjectStreams: true });
}

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "top-right"
  | "top-left";

export interface PageNumberOptions {
  position: PageNumberPosition;
  format: "number" | "page-n" | "n-of-total" | "page-n-of-total";
  startNumber: number;
  skipFirstPage: boolean;
  fontSize: number;
  margin: number;
  colorHex: string;
}

export async function addPageNumbersToPdf(
  file: File,
  options: PageNumberOptions
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const [r, g, b] = hexToRgbTuple(options.colorHex);

  pages.forEach((page, idx) => {
    if (options.skipFirstPage && idx === 0) return;

    const num = options.startNumber + idx - (options.skipFirstPage ? 1 : 0);
    const effectiveTotal = options.skipFirstPage ? total - 1 : total;

    let label = String(num);
    if (options.format === "page-n") label = `Page ${num}`;
    else if (options.format === "n-of-total") label = `${num} / ${effectiveTotal}`;
    else if (options.format === "page-n-of-total") label = `Page ${num} of ${effectiveTotal}`;

    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);

    let x = width / 2 - textWidth / 2;
    if (options.position.endsWith("left")) x = options.margin;
    else if (options.position.endsWith("right")) x = width - options.margin - textWidth;

    const y = options.position.startsWith("top")
      ? height - options.margin - options.fontSize
      : options.margin;

    page.drawText(label, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(r, g, b),
    });
  });

  return doc.save({ useObjectStreams: true });
}

export interface WatermarkOptions {
  type: "text" | "image";
  text?: string;
  imageFile?: File | null;
  fontSize: number;
  colorHex: string;
  opacity: number; // 0.05..1
  rotation: number; // degrees
  tiled: boolean;
  imageScale: number; // 0.1..0.9
}

export async function addWatermarkToPdf(
  file: File,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb, degrees } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();

  if (options.type === "text") {
    const text = (options.text || "CONFIDENTIAL").trim();
    if (!text) throw new Error("Please enter watermark text.");
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const [r, g, b] = hexToRgbTuple(options.colorHex);

    for (const page of pages) {
      const { width, height } = page.getSize();
      const textWidth = font.widthOfTextAtSize(text, options.fontSize);

      if (options.tiled) {
        const stepX = Math.max(textWidth + 90, 200);
        const stepY = Math.max(options.fontSize * 3.5, 160);
        for (let x = -width * 0.2; x < width * 1.2; x += stepX) {
          for (let y = -height * 0.1; y < height * 1.1; y += stepY) {
            page.drawText(text, {
              x,
              y,
              size: options.fontSize,
              font,
              color: rgb(r, g, b),
              opacity: options.opacity,
              rotate: degrees(options.rotation),
            });
          }
        }
      } else {
        const rad = (options.rotation * Math.PI) / 180;
        const cx = width / 2;
        const cy = height / 2;
        const x = cx - (textWidth / 2) * Math.cos(rad);
        const y = cy - (textWidth / 2) * Math.sin(rad);
        page.drawText(text, {
          x,
          y,
          size: options.fontSize,
          font,
          color: rgb(r, g, b),
          opacity: options.opacity,
          rotate: degrees(options.rotation),
        });
      }
    }
  } else {
    if (!options.imageFile) {
      throw new Error("Please upload a PNG or JPG logo image for the watermark.");
    }
    const imgBytes = await options.imageFile.arrayBuffer();
    const isPng =
      options.imageFile.type === "image/png" ||
      options.imageFile.name.toLowerCase().endsWith(".png");
    const embeddedImg = isPng
      ? await doc.embedPng(imgBytes)
      : await doc.embedJpg(imgBytes);

    for (const page of pages) {
      const { width, height } = page.getSize();
      const targetW = width * options.imageScale;
      const scale = targetW / embeddedImg.width;
      const drawW = embeddedImg.width * scale;
      const drawH = embeddedImg.height * scale;

      if (options.tiled) {
        const stepX = Math.max(drawW + 80, 180);
        const stepY = Math.max(drawH + 80, 180);
        for (let x = 20; x < width; x += stepX) {
          for (let y = 20; y < height; y += stepY) {
            page.drawImage(embeddedImg, {
              x,
              y,
              width: drawW * 0.6,
              height: drawH * 0.6,
              opacity: options.opacity,
              rotate: degrees(options.rotation),
            });
          }
        }
      } else {
        page.drawImage(embeddedImg, {
          x: (width - drawW) / 2,
          y: (height - drawH) / 2,
          width: drawW,
          height: drawH,
          opacity: options.opacity,
          rotate: degrees(options.rotation),
        });
      }
    }
  }

  return doc.save({ useObjectStreams: true });
}

export interface ProtectPdfOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
}

export async function protectPdf(
  file: File,
  options: ProtectPdfOptions
): Promise<Uint8Array> {
  if (!options.userPassword || options.userPassword.length < 3) {
    throw new Error("Please enter a password with at least 3 characters.");
  }
  const { PDFDocument: EncryptedPDFDocument } = await loadCantooPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await EncryptedPDFDocument.load(bytes);
  doc.encrypt({
    userPassword: options.userPassword,
    ownerPassword: options.ownerPassword || options.userPassword,
    permissions: {
      printing: options.allowPrinting ? "highResolution" : false,
      modifying: options.allowModifying,
      copying: options.allowCopying,
      annotating: options.allowModifying,
      fillingForms: options.allowModifying,
      contentAccessibility: true,
      documentAssembly: options.allowModifying,
    },
  });
  return doc.save();
}

export async function unlockPdf(file: File, password: string): Promise<Uint8Array> {
  if (!password) {
    throw new Error("Please enter the authorized password for this PDF.");
  }
  const { PDFDocument: EncryptedPDFDocument } = await loadCantooPdfLib();
  const bytes = await file.arrayBuffer();
  try {
    const doc = await EncryptedPDFDocument.load(bytes, { password });
    // Rebuild into a clean unencrypted PDFDocument
    const clean = await EncryptedPDFDocument.create();
    const copied = await clean.copyPages(doc, doc.getPageIndices());
    copied.forEach((p) => clean.addPage(p));
    return clean.save();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.toLowerCase().includes("password") || msg.toLowerCase().includes("encrypt")) {
      throw new Error("Incorrect password or unsupported encryption algorithm.");
    }
    throw new Error("Could not unlock this PDF. Verify the password and try again.");
  }
}

export interface CompressionResult {
  bytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  targetSize: number;
  targetMet: boolean;
  savedPercent: number;
  methodUsed: string;
}

function applyCanvasGrayscale(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
  }
  ctx.putImageData(imgData, 0, 0);
}

async function assemblePdfFromCanvases(
  renderedPages: { canvas: HTMLCanvasElement; width: number; height: number }[],
  jpegQuality: number
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const outDoc = await PDFDocument.create();
  outDoc.setProducer("ShashDoc");
  outDoc.setCreator("ShashDoc");

  for (const rp of renderedPages) {
    const jpegBlob = await new Promise<Blob>((resolve, reject) =>
      rp.canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("JPEG encoding failed"))),
        "image/jpeg",
        jpegQuality
      )
    );
    const jpegBytes = await jpegBlob.arrayBuffer();
    const embedded = await outDoc.embedJpg(jpegBytes);
    const outPage = outDoc.addPage([rp.width, rp.height]);
    outPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: rp.width,
      height: rp.height,
    });
  }

  return outDoc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function compressPdfToTargetSize(
  file: File,
  targetBytes: number,
  options: { grayscale?: boolean } = {},
  onProgress?: (pct: number, status?: string) => void
): Promise<CompressionResult> {
  if (!Number.isFinite(targetBytes) || targetBytes < 5 * 1024) {
    throw new Error("Please enter a target size of at least 5 KB.");
  }

  const originalBuffer = await file.arrayBuffer();
  const originalSize = file.size;

  onProgress?.(8, "Running lossless structural optimization...");
  const { PDFDocument } = await loadPdfLib();
  const structuralDoc = await PDFDocument.load(originalBuffer, { ignoreEncryption: true });
  structuralDoc.setTitle("");
  structuralDoc.setAuthor("");
  structuralDoc.setSubject("");
  structuralDoc.setKeywords([]);
  structuralDoc.setProducer("ShashDoc");
  structuralDoc.setCreator("ShashDoc");
  const structuralBytes = await structuralDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  });

  // If structural optimization already meets or beats the user's target size, keep lossless crispness!
  if (structuralBytes.byteLength <= targetBytes) {
    const chosen =
      structuralBytes.byteLength < originalSize
        ? structuralBytes
        : new Uint8Array(originalBuffer);
    onProgress?.(100, "Target met losslessly!");
    return {
      bytes: chosen,
      originalSize,
      compressedSize: chosen.byteLength,
      targetSize: targetBytes,
      targetMet: true,
      savedPercent: Math.max(0, Math.round(((originalSize - chosen.byteLength) / originalSize) * 100)),
      methodUsed: "Lossless structural optimization (already within target size)",
    };
  }

  const pdfDoc = await loadPdfDocument(originalBuffer);
  const numPages = pdfDoc.numPages;

  // Pick an intelligent starting scale tier based on per-page byte budget
  const allScales = [1.35, 1.0, 0.72, 0.52, 0.38, 0.28, 0.2, 0.14];
  const perPageBudget = Math.max(1500, (targetBytes - 2000) / Math.max(1, numPages));
  let startIdx = 0;
  if (perPageBudget < 10_000) startIdx = 4;
  else if (perPageBudget < 24_000) startIdx = 3;
  else if (perPageBudget < 55_000) startIdx = 2;
  else if (perPageBudget < 120_000) startIdx = 1;

  const candidateScales = allScales.slice(startIdx);
  let bestUnderTarget: { bytes: Uint8Array; scale: number; quality: number } | null = null;
  let smallestOverall: { bytes: Uint8Array; scale: number; quality: number } = {
    bytes: structuralBytes,
    scale: 1,
    quality: 1,
  };

  try {
    for (let sIdx = 0; sIdx < candidateScales.length; sIdx++) {
      const scale = candidateScales[sIdx];
      const baseProgress = 12 + Math.round((sIdx / candidateScales.length) * 78);
      onProgress?.(
        baseProgress,
        `Rendering ${numPages} page(s) at ${Math.round(scale * 100)}% scale...`
      );

      // Render all pages ONCE at this scale tier and cache canvases for fast binary search
      const renderedPages: { canvas: HTMLCanvasElement; width: number; height: number }[] = [];
      try {
        for (let p = 1; p <= numPages; p++) {
          const page = await pdfDoc.getPage(p);
          const vp1 = page.getViewport({ scale: 1 });
          const { canvas } = await renderPageToCanvas(pdfDoc, p, scale);
          if (options.grayscale) {
            applyCanvasGrayscale(canvas);
          }
          renderedPages.push({ canvas, width: vp1.width, height: vp1.height });
          page.cleanup();
          await yieldToMain();
        }

        // Test lowest practical quality at this scale first
        const minQ = 0.05;
        const maxQ = 0.9;
        onProgress?.(baseProgress + 4, `Checking target size fit at ${Math.round(scale * 100)}% scale...`);
        const lowBytes = await assemblePdfFromCanvases(renderedPages, minQ);
        if (lowBytes.byteLength < smallestOverall.bytes.byteLength) {
          smallestOverall = { bytes: lowBytes, scale, quality: minQ };
        }

        if (lowBytes.byteLength > targetBytes) {
          // Even min quality at this scale is still above target -> move to smaller scale tier
          continue;
        }

        // This scale CAN fit under targetBytes! Binary-search highest JPEG quality that stays <= targetBytes
        bestUnderTarget = { bytes: lowBytes, scale, quality: minQ };

        const highBytes = await assemblePdfFromCanvases(renderedPages, maxQ);
        if (highBytes.byteLength <= targetBytes) {
          bestUnderTarget = { bytes: highBytes, scale, quality: maxQ };
          break;
        }

        let lo = minQ;
        let hi = maxQ;
        for (let iter = 0; iter < 6; iter++) {
          const mid = Number(((lo + hi) / 2).toFixed(3));
          onProgress?.(
            Math.min(96, baseProgress + 8 + iter * 3),
            `Tuning quality (${Math.round(mid * 100)}%) for exact target size...`
          );
          const midBytes = await assemblePdfFromCanvases(renderedPages, mid);
          await yieldToMain();

          if (midBytes.byteLength <= targetBytes) {
            bestUnderTarget = { bytes: midBytes, scale, quality: mid };
            lo = mid;
          } else {
            hi = mid;
          }
          if (midBytes.byteLength < smallestOverall.bytes.byteLength) {
            smallestOverall = { bytes: midBytes, scale, quality: mid };
          }
        }

        // Found highest possible visual clarity within targetBytes!
        break;
      } finally {
        // Release every canvas immediately
        for (const rp of renderedPages) {
          rp.canvas.width = 0;
          rp.canvas.height = 0;
        }
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  onProgress?.(100, "Compression complete!");

  if (bestUnderTarget) {
    const { bytes, scale, quality } = bestUnderTarget;
    return {
      bytes,
      originalSize,
      compressedSize: bytes.byteLength,
      targetSize: targetBytes,
      targetMet: true,
      savedPercent: Math.max(0, Math.round(((originalSize - bytes.byteLength) / originalSize) * 100)),
      methodUsed: `Adaptive target tuning (${Math.round(scale * 100)}% scale, ${Math.round(quality * 100)}% quality${options.grayscale ? ", grayscale" : ""})`,
    };
  }

  // If physical floor is slightly above an ultra-tiny target (e.g., 5 KB on a 20-page PDF), return smallest valid PDF
  const chosen =
    smallestOverall.bytes.byteLength < originalSize
      ? smallestOverall.bytes
      : new Uint8Array(originalBuffer);
  return {
    bytes: chosen,
    originalSize,
    compressedSize: chosen.byteLength,
    targetSize: targetBytes,
    targetMet: chosen.byteLength <= targetBytes,
    savedPercent: Math.max(0, Math.round(((originalSize - chosen.byteLength) / originalSize) * 100)),
    methodUsed: `Maximum possible reduction reached (${Math.round(smallestOverall.scale * 100)}% scale${options.grayscale ? ", grayscale" : ""})`,
  };
}
