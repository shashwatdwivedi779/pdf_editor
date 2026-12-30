"use client";

import { loadPdfDocument, renderPageToCanvas } from "@/lib/pdf-client";

export const OCR_LANGUAGES = [
  { code: "eng", label: "English" },
  { code: "spa", label: "Spanish (Español)" },
  { code: "fra", label: "French (Français)" },
  { code: "deu", label: "German (Deutsch)" },
  { code: "ita", label: "Italian (Italiano)" },
  { code: "por", label: "Portuguese (Português)" },
  { code: "hin", label: "Hindi (हिन्दी)" },
  { code: "chi_sim", label: "Chinese Simplified (简体中文)" },
  { code: "jpn", label: "Japanese (日本語)" },
  { code: "kor", label: "Korean (한국어)" },
  { code: "ara", label: "Arabic (العربية)" },
  { code: "rus", label: "Russian (Русский)" },
] as const;

export interface OcrImageResult {
  text: string;
  confidence: number;
  wordCount: number;
}

export async function runImageOcr(
  file: File,
  language: string,
  onProgress?: (pct: number, status: string) => void
): Promise<OcrImageResult> {
  const Tesseract = await import("tesseract.js");
  onProgress?.(5, "Initializing OCR Web Worker...");

  const worker = await Tesseract.createWorker(language, 1, {
    logger: (m) => {
      if (m.status === "recognizing text") {
        onProgress?.(Math.min(98, Math.round(20 + m.progress * 78)), "Recognizing text...");
      } else if (m.status) {
        onProgress?.(Math.min(20, Math.round(m.progress * 20)), m.status);
      }
    },
  });

  try {
    const result = await worker.recognize(file);
    const text = (result.data.text || "").trim();
    const confidence = Math.round(result.data.confidence || 0);
    const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;
    onProgress?.(100, "Complete");
    return { text, confidence, wordCount };
  } finally {
    await worker.terminate();
  }
}

export async function createDocxFromOcrText(text: string): Promise<Blob> {
  const { Document, Packer, Paragraph, TextRun } = await import("docx");
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const doc = new Document({
    sections: [
      {
        children: lines.map(
          (line) =>
            new Paragraph({
              children: [new TextRun({ text: line })],
              spacing: { after: 100 },
            })
        ),
      },
    ],
  });
  return Packer.toBlob(doc);
}

interface TesseractWordBox {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export async function runSearchablePdfOcr(
  file: File,
  language: string,
  onProgress?: (pct: number, status: string) => void
): Promise<{ pdfBytes: Uint8Array; extractedText: string; pageCount: number }> {
  const [Tesseract, { PDFDocument, StandardFonts, rgb }] = await Promise.all([
    import("tesseract.js"),
    import("pdf-lib"),
  ]);
  const originalBuffer = await file.arrayBuffer();
  const pdfJsDoc = await loadPdfDocument(originalBuffer);
  const outPdf = await PDFDocument.load(originalBuffer, { ignoreEncryption: true });
  const font = await outPdf.embedFont(StandardFonts.Helvetica);

  onProgress?.(5, "Starting OCR Web Worker...");
  const worker = await Tesseract.createWorker(language, 1);
  const allTextParts: string[] = [];

  try {
    const totalPages = pdfJsDoc.numPages;
    const renderScale = 2.0;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onProgress?.(
        Math.round(((pageNum - 1) / totalPages) * 90) + 5,
        `Recognizing page ${pageNum} of ${totalPages}...`
      );
      const { canvas } = await renderPageToCanvas(pdfJsDoc, pageNum, renderScale);
      const pngDataUrl = canvas.toDataURL("image/png");
      const imgW = canvas.width;
      const imgH = canvas.height;
      canvas.width = 0;
      canvas.height = 0;

      const result = await worker.recognize(pngDataUrl, {}, { blocks: true });
      const pageText = (result.data.text || "").trim();
      allTextParts.push(`--- Page ${pageNum} ---\n${pageText}`);

      // Extract word bounding boxes across Tesseract v6 block/paragraph/line/word hierarchy
      const words: TesseractWordBox[] = [];
      const blocks = result.data.blocks || [];
      for (const block of blocks) {
        for (const para of block.paragraphs || []) {
          for (const line of para.lines || []) {
            for (const word of line.words || []) {
              if (word.text && word.bbox) {
                words.push({ text: word.text, bbox: word.bbox });
              }
            }
          }
        }
      }

      const pdfPage = outPdf.getPage(pageNum - 1);
      const { width: pdfW, height: pdfH } = pdfPage.getSize();
      const sx = pdfW / imgW;
      const sy = pdfH / imgH;

      for (const w of words) {
        const clean = w.text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "").trim();
        if (!clean) continue;
        const boxH = Math.max(4, (w.bbox.y1 - w.bbox.y0) * sy);
        const fontSize = Math.max(5, Math.min(72, boxH * 0.85));
        const x = Math.max(0, w.bbox.x0 * sx);
        const y = Math.max(0, pdfH - w.bbox.y1 * sy);

        try {
          pdfPage.drawText(clean, {
            x,
            y,
            size: fontSize,
            font,
            color: rgb(0, 0, 0),
            opacity: 0.001, // Invisible selectable & Ctrl+F searchable overlay
          });
        } catch {
          // Skip unencodable glyphs cleanly
        }
      }
    }

    onProgress?.(98, "Saving searchable PDF...");
    const pdfBytes = await outPdf.save({ useObjectStreams: true });
    onProgress?.(100, "Complete");
    return {
      pdfBytes,
      extractedText: allTextParts.join("\n\n"),
      pageCount: totalPages,
    };
  } finally {
    await worker.terminate();
    await pdfJsDoc.destroy();
  }
}
