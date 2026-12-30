import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function sanitizeFilename(name: string, fallback = "document"): string {
  const base = name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9._-\s]/g, "").trim();
  return base || fallback;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function downloadUint8Array(
  bytes: Uint8Array,
  filename: string,
  mimeType = "application/pdf"
): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  downloadBlob(blob, filename);
}

/**
 * Yields control briefly back to the browser's main thread between heavy
 * loop iterations so animations, progress bars, and clicks stay 60fps.
 */
export function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && "requestAnimationFrame" in window) {
      window.requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

export function parsePageRanges(input: string, maxPage: number): number[] {
  const result: number[] = [];
  const seen = new Set<number>();
  const parts = input
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes("-")) {
      const [startStr, endStr] = part.split("-").map((s) => s.trim());
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (Number.isNaN(start) || Number.isNaN(end)) {
        throw new Error(`Invalid page range "${part}". Use formats like 1-3, 5.`);
      }
      const lo = Math.max(1, Math.min(start, end));
      const hi = Math.min(maxPage, Math.max(start, end));
      if (lo > maxPage || hi < 1) continue;
      for (let p = lo; p <= hi; p++) {
        if (!seen.has(p)) {
          seen.add(p);
          result.push(p - 1);
        }
      }
    } else {
      const p = parseInt(part, 10);
      if (Number.isNaN(p) || p < 1 || p > maxPage) {
        throw new Error(`Page "${part}" is out of range (1–${maxPage}).`);
      }
      if (!seen.has(p)) {
        seen.add(p);
        result.push(p - 1);
      }
    }
  }
  return result;
}

export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB client-side limit
export const SITE_NAME = "ShashDoc";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://igec-shash.in"
).replace(/\/+$/, "");
