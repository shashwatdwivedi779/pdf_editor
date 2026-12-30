"use client";

import { sanitizeFilename, yieldToMain } from "@/lib/utils";

export interface ProcessedImageResult {
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
  blob: Blob;
  url: string;
  targetMet?: boolean;
}

export async function loadImageDimensions(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const dims = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return dims;
}

function extensionForMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export async function compressImageFile(
  file: File,
  options: {
    quality: number; // 0.1..1
    outputMime: "auto" | "image/jpeg" | "image/webp" | "image/png";
    maxDimension?: number;
  }
): Promise<ProcessedImageResult> {
  const bitmap = await createImageBitmap(file);
  let targetW = bitmap.width;
  let targetH = bitmap.height;

  if (options.maxDimension && Math.max(targetW, targetH) > options.maxDimension) {
    const scale = options.maxDimension / Math.max(targetW, targetH);
    targetW = Math.max(1, Math.round(targetW * scale));
    targetH = Math.max(1, Math.round(targetH * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D Canvas unavailable.");

  const mime =
    options.outputMime === "auto"
      ? file.type === "image/png"
        ? "image/webp"
        : file.type === "image/webp"
          ? "image/webp"
          : "image/jpeg"
      : options.outputMime;

  if (mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image compression failed"))),
      mime,
      options.quality
    )
  );
  canvas.width = 0;
  canvas.height = 0;

  const ext = extensionForMime(mime);
  return {
    originalName: file.name,
    outputName: `${sanitizeFilename(file.name, "image")}-compressed.${ext}`,
    originalSize: file.size,
    outputSize: blob.size,
    width: targetW,
    height: targetH,
    blob,
    url: URL.createObjectURL(blob),
  };
}

/**
 * Compresses an image to fit accurately at or below `targetBytes` (e.g., 20 KB, 50 KB, 100 KB)
 * using binary search over quality + automatic resolution scaling when needed.
 */
export async function compressImageToTargetSize(
  file: File,
  targetBytes: number,
  options: {
    outputMime: "image/jpeg" | "image/webp";
    maxDimension?: number;
  }
): Promise<ProcessedImageResult> {
  if (!Number.isFinite(targetBytes) || targetBytes < 2 * 1024) {
    throw new Error("Please enter a target size of at least 2 KB.");
  }

  const bitmap = await createImageBitmap(file);
  const mime = options.outputMime;
  const ext = extensionForMime(mime);

  let baseW = bitmap.width;
  let baseH = bitmap.height;
  if (options.maxDimension && Math.max(baseW, baseH) > options.maxDimension) {
    const s = options.maxDimension / Math.max(baseW, baseH);
    baseW = Math.max(1, Math.round(baseW * s));
    baseH = Math.max(1, Math.round(baseH * s));
  }

  const encodeCanvas = (canvas: HTMLCanvasElement, q: number): Promise<Blob> =>
    new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Image encoding failed"))),
        mime,
        q
      )
    );

  const scales = [1.0, 0.85, 0.72, 0.58, 0.45, 0.34, 0.25, 0.18, 0.12, 0.08];
  let bestUnder: { blob: Blob; w: number; h: number } | null = null;
  let smallest: { blob: Blob; w: number; h: number } | null = null;

  try {
    for (const scale of scales) {
      const w = Math.max(16, Math.round(baseW * scale));
      const h = Math.max(16, Math.round(baseH * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D Canvas unavailable.");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      if (mime === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(bitmap, 0, 0, w, h);

      try {
        // Test minimum quality at this scale first
        const minQ = 0.05;
        const maxQ = 0.96;
        const lowBlob = await encodeCanvas(canvas, minQ);
        if (!smallest || lowBlob.size < smallest.blob.size) {
          smallest = { blob: lowBlob, w, h };
        }

        if (lowBlob.size > targetBytes) {
          await yieldToMain();
          continue;
        }

        // Fits at this resolution -> binary search highest quality <= targetBytes
        bestUnder = { blob: lowBlob, w, h };
        const highBlob = await encodeCanvas(canvas, maxQ);
        if (highBlob.size <= targetBytes) {
          bestUnder = { blob: highBlob, w, h };
          break;
        }

        let lo = minQ;
        let hi = maxQ;
        for (let iter = 0; iter < 7; iter++) {
          const mid = Number(((lo + hi) / 2).toFixed(3));
          const midBlob = await encodeCanvas(canvas, mid);
          if (midBlob.size <= targetBytes) {
            bestUnder = { blob: midBlob, w, h };
            lo = mid;
          } else {
            hi = mid;
          }
          if (!smallest || midBlob.size < smallest.blob.size) {
            smallest = { blob: midBlob, w, h };
          }
        }
        await yieldToMain();
        break;
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } finally {
    bitmap.close();
  }

  const chosen = bestUnder || smallest!;
  const kbLabel = `${Math.round(targetBytes / 1024)}kb`;
  return {
    originalName: file.name,
    outputName: `${sanitizeFilename(file.name, "image")}-${kbLabel}.${ext}`,
    originalSize: file.size,
    outputSize: chosen.blob.size,
    width: chosen.w,
    height: chosen.h,
    blob: chosen.blob,
    url: URL.createObjectURL(chosen.blob),
    targetMet: Boolean(bestUnder),
  };
}

export async function resizeImageFile(
  file: File,
  options: {
    width?: number;
    height?: number;
    percent?: number;
    maintainAspect: boolean;
    outputMime?: "image/jpeg" | "image/png" | "image/webp";
    quality?: number;
  }
): Promise<ProcessedImageResult> {
  const bitmap = await createImageBitmap(file);
  let targetW = bitmap.width;
  let targetH = bitmap.height;

  if (options.percent && options.percent > 0) {
    targetW = Math.max(1, Math.round((bitmap.width * options.percent) / 100));
    targetH = Math.max(1, Math.round((bitmap.height * options.percent) / 100));
  } else if (options.width && options.height) {
    if (options.maintainAspect) {
      const ratio = Math.min(options.width / bitmap.width, options.height / bitmap.height);
      targetW = Math.max(1, Math.round(bitmap.width * ratio));
      targetH = Math.max(1, Math.round(bitmap.height * ratio));
    } else {
      targetW = Math.max(1, Math.round(options.width));
      targetH = Math.max(1, Math.round(options.height));
    }
  } else if (options.width) {
    targetW = Math.max(1, Math.round(options.width));
    targetH = Math.max(1, Math.round((bitmap.height * targetW) / bitmap.width));
  } else if (options.height) {
    targetH = Math.max(1, Math.round(options.height));
    targetW = Math.max(1, Math.round((bitmap.width * targetH) / bitmap.height));
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D Canvas unavailable.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const mime =
    options.outputMime ||
    (file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg");

  if (mime === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image resize failed"))),
      mime,
      options.quality ?? 0.92
    )
  );
  canvas.width = 0;
  canvas.height = 0;

  const ext = extensionForMime(mime);
  return {
    originalName: file.name,
    outputName: `${sanitizeFilename(file.name, "image")}-${targetW}x${targetH}.${ext}`,
    originalSize: file.size,
    outputSize: blob.size,
    width: targetW,
    height: targetH,
    blob,
    url: URL.createObjectURL(blob),
  };
}

export async function convertImageFormat(
  file: File,
  targetMime: "image/jpeg" | "image/png" | "image/webp",
  quality = 0.92,
  bgColor = "#ffffff"
): Promise<ProcessedImageResult> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D Canvas unavailable.");

  if (targetMime === "image/jpeg") {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0);
  const width = bitmap.width;
  const height = bitmap.height;
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Format conversion failed"))),
      targetMime,
      quality
    )
  );
  canvas.width = 0;
  canvas.height = 0;

  const ext = extensionForMime(targetMime);
  return {
    originalName: file.name,
    outputName: `${sanitizeFilename(file.name, "image")}.${ext}`,
    originalSize: file.size,
    outputSize: blob.size,
    width,
    height,
    blob,
    url: URL.createObjectURL(blob),
  };
}

export async function cropImageFile(
  file: File,
  crop: { x: number; y: number; width: number; height: number },
  transform: {
    rotation: number; // 0, 90, 180, 270
    flipH: boolean;
    flipV: boolean;
    outputMime: "image/png" | "image/jpeg" | "image/webp";
    quality: number;
  }
): Promise<ProcessedImageResult> {
  const bitmap = await createImageBitmap(file);

  // First apply rotation & flip onto an intermediate canvas
  const rad = ((transform.rotation % 360) * Math.PI) / 180;
  const swapDims = Math.abs(transform.rotation % 180) === 90;
  const tCanvas = document.createElement("canvas");
  tCanvas.width = swapDims ? bitmap.height : bitmap.width;
  tCanvas.height = swapDims ? bitmap.width : bitmap.height;
  const tCtx = tCanvas.getContext("2d")!;
  tCtx.translate(tCanvas.width / 2, tCanvas.height / 2);
  tCtx.rotate(rad);
  tCtx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
  tCtx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  bitmap.close();

  // Crop requested pixel rectangle from transformed image
  const sx = Math.max(0, Math.min(tCanvas.width - 1, Math.round(crop.x)));
  const sy = Math.max(0, Math.min(tCanvas.height - 1, Math.round(crop.y)));
  const sw = Math.max(1, Math.min(tCanvas.width - sx, Math.round(crop.width)));
  const sh = Math.max(1, Math.min(tCanvas.height - sy, Math.round(crop.height)));

  const outCanvas = document.createElement("canvas");
  outCanvas.width = sw;
  outCanvas.height = sh;
  const outCtx = outCanvas.getContext("2d")!;
  if (transform.outputMime === "image/jpeg") {
    outCtx.fillStyle = "#ffffff";
    outCtx.fillRect(0, 0, sw, sh);
  }
  outCtx.drawImage(tCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  const blob = await new Promise<Blob>((resolve, reject) =>
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Crop export failed"))),
      transform.outputMime,
      transform.quality
    )
  );
  tCanvas.width = 0;
  tCanvas.height = 0;
  outCanvas.width = 0;
  outCanvas.height = 0;

  const ext = extensionForMime(transform.outputMime);
  return {
    originalName: file.name,
    outputName: `${sanitizeFilename(file.name, "cropped")}-cropped.${ext}`,
    originalSize: file.size,
    outputSize: blob.size,
    width: sw,
    height: sh,
    blob,
    url: URL.createObjectURL(blob),
  };
}

export async function bundleImagesAsZip(
  items: { filename: string; blob: Blob }[]
): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const used = new Set<string>();
  for (const item of items) {
    let name = item.filename;
    let counter = 2;
    while (used.has(name)) {
      const dot = item.filename.lastIndexOf(".");
      name =
        dot > 0
          ? `${item.filename.slice(0, dot)}-${counter}${item.filename.slice(dot)}`
          : `${item.filename}-${counter}`;
      counter++;
    }
    used.add(name);
    zip.file(name, item.blob);
  }
  return zip.generateAsync({ type: "blob" });
}
