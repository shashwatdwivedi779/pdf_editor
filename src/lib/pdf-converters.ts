"use client";

import {
  extractPageTextItems,
  loadPdfDocument,
  renderPageToCanvas,
  renderPageToDataUrl,
} from "@/lib/pdf-client";
import { sanitizeFilename, yieldToMain } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Helper: Optional Backend LibreOffice Worker                               */
/* -------------------------------------------------------------------------- */
async function tryLibreOfficeBackend(file: File): Promise<Uint8Array | null> {
  try {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/convert/office", {
      method: "POST",
      body: form,
    });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 100) return null;
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*  Helper: Render HTML string cleanly to multi-page PDF                      */
/* -------------------------------------------------------------------------- */
export interface HtmlPdfOptions {
  pageSize: "a4" | "letter" | "a3";
  orientation: "portrait" | "landscape";
  marginMm: number;
}

export async function renderHtmlStringToPdf(
  htmlContent: string,
  options: HtmlPdfOptions,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  onProgress?.(10);
  const pageDimsMm: Record<"a4" | "letter" | "a3", [number, number]> = {
    a4: [210, 297],
    letter: [215.9, 279.4],
    a3: [297, 420],
  };
  const [rawW, rawH] = pageDimsMm[options.pageSize];
  const pageW = options.orientation === "landscape" ? rawH : rawW;
  const pageH = options.orientation === "landscape" ? rawW : rawH;
  const margin = Math.max(5, Math.min(35, options.marginMm));
  const printableW = pageW - margin * 2;
  const printableH = pageH - margin * 2;

  // Render inside an isolated offscreen container styled with clean print typography
  const pxPerMm = 3.7795275591;
  const containerWidthPx = Math.round(printableW * pxPerMm);

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-100000px";
  host.style.top = "0";
  host.style.width = `${containerWidthPx}px`;
  host.style.background = "#ffffff";
  host.style.color = "#111827";
  host.style.fontFamily = "Inter, Arial, Helvetica, sans-serif";
  host.style.fontSize = "13px";
  host.style.lineHeight = "1.6";
  host.style.padding = "4px";
  host.style.boxSizing = "border-box";

  // Inject clean base document styles scoped inside host
  const styleBlock = `
    <style>
      .shashdoc-render * { box-sizing: border-box; max-width: 100%; }
      .shashdoc-render h1 { font-size: 24px; font-weight: 700; margin: 0 0 12px; color: #111827; }
      .shashdoc-render h2 { font-size: 19px; font-weight: 700; margin: 16px 0 8px; color: #111827; }
      .shashdoc-render h3 { font-size: 16px; font-weight: 600; margin: 12px 0 6px; color: #1f2937; }
      .shashdoc-render p { margin: 0 0 10px; }
      .shashdoc-render ul, .shashdoc-render ol { margin: 0 0 10px; padding-left: 22px; }
      .shashdoc-render table { width: 100%; border-collapse: collapse; margin: 12px 0; }
      .shashdoc-render th, .shashdoc-render td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; }
      .shashdoc-render th { background: #f3f4f6; font-weight: 600; }
      .shashdoc-render img { max-width: 100%; height: auto; }
    </style>
    <div class="shashdoc-render">${htmlContent}</div>
  `;
  host.innerHTML = styleBlock;
  document.body.appendChild(host);

  try {
    // Wait briefly for any data-URI images to decode
    const imgs = Array.from(host.querySelectorAll("img"));
    await Promise.all(
      imgs.map(
        (img) =>
          img.complete ||
          new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
      )
    );

    onProgress?.(35);
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas-pro"),
      import("jspdf"),
    ]);
    const canvas = await html2canvas(host, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
    });
    onProgress?.(70);

    const pdf = new jsPDF({
      orientation: options.orientation,
      unit: "mm",
      format: options.pageSize,
    });

    const imgWidthPx = canvas.width;
    const imgHeightPx = canvas.height;
    const pxPerPrintableMm = imgWidthPx / printableW;
    const sliceHeightPx = Math.floor(printableH * pxPerPrintableMm);

    let yOffsetPx = 0;
    let pageIdx = 0;

    while (yOffsetPx < imgHeightPx) {
      const currentSliceH = Math.min(sliceHeightPx, imgHeightPx - yOffsetPx);
      const sliceCanvas = document.createElement("canvas");
      sliceCanvas.width = imgWidthPx;
      sliceCanvas.height = currentSliceH;
      const sctx = sliceCanvas.getContext("2d");
      if (sctx) {
        sctx.fillStyle = "#ffffff";
        sctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        sctx.drawImage(
          canvas,
          0,
          yOffsetPx,
          imgWidthPx,
          currentSliceH,
          0,
          0,
          imgWidthPx,
          currentSliceH
        );
      }

      const sliceDataUrl = sliceCanvas.toDataURL("image/jpeg", 0.92);
      const sliceHeightMm = currentSliceH / pxPerPrintableMm;

      if (pageIdx > 0) pdf.addPage();
      pdf.addImage(sliceDataUrl, "JPEG", margin, margin, printableW, sliceHeightMm);

      sliceCanvas.width = 0;
      sliceCanvas.height = 0;
      yOffsetPx += currentSliceH;
      pageIdx++;
    }

    canvas.width = 0;
    canvas.height = 0;
    onProgress?.(100);
    return new Uint8Array(pdf.output("arraybuffer"));
  } finally {
    document.body.removeChild(host);
  }
}

/* -------------------------------------------------------------------------- */
/*  1. PDF -> Word (DOCX)                                                     */
/* -------------------------------------------------------------------------- */
export async function pdfToWord(
  file: File,
  mode: "structured" | "visual" = "structured",
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak, ImageRun } = await import(
    "docx"
  );
  const buffer = await file.arrayBuffer();
  const pdfDoc = await loadPdfDocument(buffer);
  const children: InstanceType<typeof Paragraph>[] = [];

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      if (pageNum > 1) {
        children.push(new Paragraph({ children: [new PageBreak()] }));
      }

      if (mode === "visual") {
        const { canvas, width, height } = await renderPageToCanvas(pdfDoc, pageNum, 1.5);
        const pngBlob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))),
            "image/png"
          )
        );
        canvas.width = 0;
        canvas.height = 0;
        const imgBuf = await pngBlob.arrayBuffer();
        const maxW = 580;
        const ratio = Math.min(1, maxW / width);
        children.push(
          new Paragraph({
            children: [
              new ImageRun({
                type: "png",
                data: new Uint8Array(imgBuf),
                transformation: {
                  width: Math.round(width * ratio),
                  height: Math.round(height * ratio),
                },
              }),
            ],
          })
        );
      } else {
        const { items } = await extractPageTextItems(pdfDoc, pageNum);
        if (items.length === 0) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: `[Page ${pageNum} contains no selectable text — try Visual mode or OCR]`,
                  italics: true,
                  color: "666666",
                }),
              ],
            })
          );
        } else {
          // Group tokens by vertical baseline (y within 5pt tolerance)
          const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
          const lines: { y: number; maxFont: number; text: string }[] = [];

          for (const item of sorted) {
            const last = lines[lines.length - 1];
            if (last && Math.abs(last.y - item.y) <= Math.max(4, item.fontSize * 0.45)) {
              last.text += (last.text.endsWith(" ") ? "" : " ") + item.str;
              last.maxFont = Math.max(last.maxFont, item.fontSize);
            } else {
              lines.push({ y: item.y, maxFont: item.fontSize, text: item.str });
            }
          }

          // Compute median font size to infer headings
          const fontSizes = lines.map((l) => l.maxFont).sort((a, b) => a - b);
          const medianFont = fontSizes[Math.floor(fontSizes.length / 2)] || 12;

          for (const line of lines) {
            const trimmed = line.text.trim();
            if (!trimmed) continue;
            if (line.maxFont >= medianFont * 1.45 && trimmed.length < 120) {
              children.push(
                new Paragraph({
                  heading: HeadingLevel.HEADING_1,
                  children: [new TextRun({ text: trimmed, bold: true })],
                  spacing: { before: 200, after: 100 },
                })
              );
            } else if (line.maxFont >= medianFont * 1.2 && trimmed.length < 120) {
              children.push(
                new Paragraph({
                  heading: HeadingLevel.HEADING_2,
                  children: [new TextRun({ text: trimmed, bold: true })],
                  spacing: { before: 140, after: 80 },
                })
              );
            } else {
              children.push(
                new Paragraph({
                  children: [
                    new TextRun({
                      text: trimmed,
                      size: Math.max(18, Math.min(32, Math.round(line.maxFont * 2))),
                    }),
                  ],
                  spacing: { after: 100 },
                })
              );
            }
          }
        }
      }

      onProgress?.(Math.round((pageNum / pdfDoc.numPages) * 90));
    }
  } finally {
    await pdfDoc.destroy();
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(doc);
  onProgress?.(100);
  return blob;
}

/* -------------------------------------------------------------------------- */
/*  2. Word (DOCX) -> PDF                                                     */
/* -------------------------------------------------------------------------- */
export async function extractDocxPreviewHtml(file: File): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  return result.value || "<p>(Empty Word document)</p>";
}

export async function wordToPdf(
  file: File,
  options: HtmlPdfOptions,
  onProgress?: (pct: number) => void
): Promise<{ bytes: Uint8Array; engine: "libreoffice" | "browser" }> {
  onProgress?.(15);
  // Attempt server LibreOffice conversion first if configured/available
  const backendPdf = await tryLibreOfficeBackend(file);
  if (backendPdf) {
    onProgress?.(100);
    return { bytes: backendPdf, engine: "libreoffice" };
  }

  const html = await extractDocxPreviewHtml(file);
  const bytes = await renderHtmlStringToPdf(html, options, (p) =>
    onProgress?.(20 + Math.round(p * 0.8))
  );
  return { bytes, engine: "browser" };
}

/* -------------------------------------------------------------------------- */
/*  3. PDF -> Excel (XLSX)                                                    */
/* -------------------------------------------------------------------------- */
export async function pdfToExcel(
  file: File,
  sheetMode: "per-page" | "combined" = "per-page",
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; previewRows: string[][] }> {
  const XLSX = await import("xlsx");
  const buffer = await file.arrayBuffer();
  const pdfDoc = await loadPdfDocument(buffer);
  const workbook = XLSX.utils.book_new();
  const combinedRows: string[][] = [];
  let previewRows: string[][] = [];

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const { items } = await extractPageTextItems(pdfDoc, pageNum);
      const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);

      // Cluster into visual rows
      const rowClusters: { y: number; tokens: typeof items }[] = [];
      for (const item of sorted) {
        const last = rowClusters[rowClusters.length - 1];
        if (last && Math.abs(last.y - item.y) <= Math.max(4, item.fontSize * 0.45)) {
          last.tokens.push(item);
        } else {
          rowClusters.push({ y: item.y, tokens: [item] });
        }
      }

      // Split tokens within each row into columns based on horizontal gaps
      const pageRows: string[][] = rowClusters.map((row) => {
        const toks = row.tokens.sort((a, b) => a.x - b.x);
        const cells: string[] = [];
        let current = "";
        let prevEnd = -1;

        for (const t of toks) {
          if (prevEnd >= 0 && t.x - prevEnd > Math.max(12, t.fontSize * 1.1)) {
            cells.push(current.trim());
            current = t.str;
          } else {
            current += (current ? " " : "") + t.str;
          }
          prevEnd = t.x + t.width;
        }
        if (current.trim()) cells.push(current.trim());
        return cells;
      });

      if (pageNum === 1) {
        previewRows = pageRows.slice(0, 12);
      }

      if (sheetMode === "per-page") {
        const ws = XLSX.utils.aoa_to_sheet(
          pageRows.length > 0 ? pageRows : [["(No selectable text found on this page)"]]
        );
        XLSX.utils.book_append_sheet(workbook, ws, `Page ${pageNum}`);
      } else {
        if (pageNum > 1) combinedRows.push([]);
        combinedRows.push([`--- Page ${pageNum} ---`]);
        combinedRows.push(...pageRows);
      }

      onProgress?.(Math.round((pageNum / pdfDoc.numPages) * 90));
    }
  } finally {
    await pdfDoc.destroy();
  }

  if (sheetMode === "combined") {
    const ws = XLSX.utils.aoa_to_sheet(
      combinedRows.length > 0 ? combinedRows : [["(No tabular text extracted)"]]
    );
    XLSX.utils.book_append_sheet(workbook, ws, "Extracted Data");
  }

  const outArray = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  onProgress?.(100);
  return {
    blob: new Blob([outArray], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    previewRows,
  };
}

/* -------------------------------------------------------------------------- */
/*  4. Excel (XLSX / XLS / CSV) -> PDF                                        */
/* -------------------------------------------------------------------------- */
export async function inspectSpreadsheetSheets(file: File): Promise<string[]> {
  const XLSX = await import("xlsx");
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  return wb.SheetNames;
}

export async function excelToPdf(
  file: File,
  options: { orientation: "portrait" | "landscape"; selectedSheets?: string[] },
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  onProgress?.(20);
  const [XLSX, { jsPDF }, { default: autoTable }] = await Promise.all([
    import("xlsx"),
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const sheetNames =
    options.selectedSheets && options.selectedSheets.length > 0
      ? wb.SheetNames.filter((n) => options.selectedSheets!.includes(n))
      : wb.SheetNames;

  if (sheetNames.length === 0) {
    throw new Error("Please select at least one sheet to convert.");
  }

  const pdf = new jsPDF({
    orientation: options.orientation,
    unit: "pt",
    format: "a4",
  });

  sheetNames.forEach((name, idx) => {
    if (idx > 0) pdf.addPage();
    const sheet = wb.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
    const cleanRows = rows
      .filter((r) => Array.isArray(r) && r.some((cell) => String(cell).trim() !== ""))
      .map((r) => r.map((cell) => String(cell ?? "")));

    pdf.setFontSize(13);
    pdf.setTextColor(30, 41, 59);
    pdf.text(name, 36, 36);

    if (cleanRows.length === 0) {
      pdf.setFontSize(10);
      pdf.setTextColor(120, 120, 120);
      pdf.text("(Empty worksheet)", 36, 58);
    } else {
      const head = [cleanRows[0]];
      const body = cleanRows.slice(1);
      autoTable(pdf, {
        startY: 48,
        head,
        body: body.length > 0 ? body : undefined,
        theme: "grid",
        styles: {
          fontSize: 8.5,
          cellPadding: 4,
          overflow: "linebreak",
        },
        headStyles: {
          fillColor: [79, 70, 229],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        margin: { left: 32, right: 32, top: 48, bottom: 32 },
      });
    }

    onProgress?.(25 + Math.round(((idx + 1) / sheetNames.length) * 70));
  });

  onProgress?.(100);
  return new Uint8Array(pdf.output("arraybuffer"));
}

/* -------------------------------------------------------------------------- */
/*  5. PDF -> PowerPoint (PPTX)                                               */
/* -------------------------------------------------------------------------- */
export async function pdfToPowerPoint(
  file: File,
  mode: "visual" | "editable" = "visual",
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const buffer = await file.arrayBuffer();
  const pdfDoc = await loadPdfDocument(buffer);
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const slide = pptx.addSlide();

      if (mode === "visual") {
        const { dataUrl, width, height } = await renderPageToDataUrl(
          pdfDoc,
          pageNum,
          1.8,
          "image/jpeg",
          0.9
        );
        const slideW = 10; // inches for 16x9
        const slideH = 5.625;
        const pageAspect = width / height;
        const slideAspect = slideW / slideH;
        let drawW = slideW;
        let drawH = slideH;
        if (pageAspect > slideAspect) {
          drawH = slideW / pageAspect;
        } else {
          drawW = slideH * pageAspect;
        }
        slide.addImage({
          data: dataUrl,
          x: (slideW - drawW) / 2,
          y: (slideH - drawH) / 2,
          w: drawW,
          h: drawH,
        });
      } else {
        const { items, width, height } = await extractPageTextItems(pdfDoc, pageNum);
        const slideW = 10;
        const slideH = 5.625;
        const scaleX = slideW / width;
        const scaleY = slideH / height;

        // Group into lines so text boxes are editable and tidy
        const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
        const lines: { x: number; y: number; fontSize: number; text: string }[] = [];
        for (const t of sorted) {
          const last = lines[lines.length - 1];
          if (last && Math.abs(last.y - t.y) <= Math.max(4, t.fontSize * 0.45)) {
            last.text += " " + t.str;
          } else {
            lines.push({ x: t.x, y: t.y, fontSize: t.fontSize, text: t.str });
          }
        }

        if (lines.length === 0) {
          slide.addText(`Slide ${pageNum} (No selectable text)`, {
            x: 0.5,
            y: 2.4,
            w: 9,
            h: 0.6,
            fontSize: 18,
            color: "666666",
            align: "center",
          });
        } else {
          for (const line of lines.slice(0, 40)) {
            slide.addText(line.text, {
              x: Math.max(0.2, Math.min(9.2, line.x * scaleX)),
              y: Math.max(0.15, Math.min(5.2, line.y * scaleY)),
              w: Math.max(1.5, slideW - line.x * scaleX - 0.2),
              h: Math.max(0.3, (line.fontSize * 1.4) / 72),
              fontSize: Math.max(9, Math.min(36, Math.round(line.fontSize * 0.8))),
              color: "111827",
            });
          }
        }
      }

      onProgress?.(Math.round((pageNum / pdfDoc.numPages) * 90));
    }
  } finally {
    await pdfDoc.destroy();
  }

  const output = (await pptx.write({ outputType: "blob" })) as Blob;
  onProgress?.(100);
  return output;
}

/* -------------------------------------------------------------------------- */
/*  6. PowerPoint (PPTX) -> PDF                                               */
/* -------------------------------------------------------------------------- */
export async function powerPointToPdf(
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ bytes: Uint8Array; slideCount: number; engine: "libreoffice" | "browser" }> {
  onProgress?.(10);
  const [{ PDFDocument, StandardFonts, rgb }, { default: JSZip }] = await Promise.all([
    import("pdf-lib"),
    import("jszip"),
  ]);
  const backendPdf = await tryLibreOfficeBackend(file);
  if (backendPdf) {
    const doc = await PDFDocument.load(backendPdf);
    onProgress?.(100);
    return { bytes: backendPdf, slideCount: doc.getPageCount(), engine: "libreoffice" };
  }

  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideEntries = Object.keys(zip.files)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || "0", 10);
      return na - nb;
    });

  if (slideEntries.length === 0) {
    throw new Error("No slides found inside this .pptx file. Please upload a valid .pptx deck.");
  }

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const parser = new DOMParser();

  // Standard 16:9 widescreen PDF slide (960 x 540 pt)
  const slideW = 960;
  const slideH = 540;

  for (let idx = 0; idx < slideEntries.length; idx++) {
    const slidePath = slideEntries[idx];
    const xmlStr = await zip.file(slidePath)!.async("text");
    const xml = parser.parseFromString(xmlStr, "application/xml");

    const page = pdfDoc.addPage([slideW, slideH]);
    // Clean subtle slide card background
    page.drawRectangle({
      x: 0,
      y: 0,
      width: slideW,
      height: slideH,
      color: rgb(1, 1, 1),
    });
    page.drawRectangle({
      x: 0,
      y: slideH - 8,
      width: slideW,
      height: 8,
      color: rgb(0.31, 0.27, 0.9),
    });

    // Extract slide images via relationships if present
    const slideFileName = slidePath.split("/").pop()!;
    const relPath = `ppt/slides/_rels/${slideFileName}.rels`;
    const embeddedImages: { bytes: Uint8Array; isPng: boolean }[] = [];
    if (zip.file(relPath)) {
      const relXml = parser.parseFromString(
        await zip.file(relPath)!.async("text"),
        "application/xml"
      );
      const rels = Array.from(relXml.getElementsByTagName("Relationship"));
      for (const rel of rels) {
        const target = rel.getAttribute("Target") || "";
        if (target.includes("media/")) {
          const mediaName = target.split("media/").pop()!;
          const mediaFile = zip.file(`ppt/media/${mediaName}`);
          if (mediaFile && /\.(png|jpe?g)$/i.test(mediaName)) {
            const bytes = await mediaFile.async("uint8array");
            embeddedImages.push({ bytes, isPng: mediaName.toLowerCase().endsWith(".png") });
          }
        }
      }
    }

    // Extract paragraphs (<a:p>) from slide XML
    const paragraphs: string[] = [];
    const pNodes = Array.from(xml.getElementsByTagNameNS("*", "p"));
    for (const pNode of pNodes) {
      const tNodes = Array.from(pNode.getElementsByTagNameNS("*", "t"));
      const line = tNodes
        .map((t) => t.textContent || "")
        .join("")
        .trim();
      if (line) paragraphs.push(line);
    }

    const hasImage = embeddedImages.length > 0;
    const textMaxWidth = hasImage ? slideW * 0.54 : slideW - 96;
    let cursorY = slideH - 64;

    // Render slide text paragraphs cleanly with word wrapping
    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const text = paragraphs[pIdx].replace(/[^\x20-\x7E\u00A0-\u00FF]/g, " ");
      const isTitle = pIdx === 0;
      const font = isTitle ? fontBold : fontRegular;
      const fontSize = isTitle ? 26 : 15;
      const lineHeight = fontSize * 1.45;

      const words = text.split(/\s+/);
      let currentLine = isTitle ? "" : "• ";
      const wrappedLines: string[] = [];

      for (const word of words) {
        const candidate = currentLine ? `${currentLine} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, fontSize) > textMaxWidth && currentLine) {
          wrappedLines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = candidate;
        }
      }
      if (currentLine) wrappedLines.push(currentLine);

      for (const wl of wrappedLines) {
        if (cursorY < 48) break;
        page.drawText(wl, {
          x: 48,
          y: cursorY,
          size: fontSize,
          font,
          color: isTitle ? rgb(0.08, 0.09, 0.14) : rgb(0.22, 0.25, 0.32),
        });
        cursorY -= lineHeight;
      }
      cursorY -= isTitle ? 16 : 8;
    }

    // Draw first embedded image on right side if present
    if (hasImage) {
      try {
        const imgInfo = embeddedImages[0];
        const embedded = imgInfo.isPng
          ? await pdfDoc.embedPng(imgInfo.bytes)
          : await pdfDoc.embedJpg(imgInfo.bytes);
        const boxW = slideW * 0.36;
        const boxH = slideH - 120;
        const scale = Math.min(boxW / embedded.width, boxH / embedded.height);
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;
        page.drawImage(embedded, {
          x: slideW - drawW - 44,
          y: (slideH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      } catch {
        // Ignore unsupported image subformats gracefully
      }
    }

    // Slide number footer
    page.drawText(`Slide ${idx + 1} / ${slideEntries.length}`, {
      x: slideW - 110,
      y: 20,
      size: 10,
      font: fontRegular,
      color: rgb(0.55, 0.58, 0.65),
    });

    onProgress?.(15 + Math.round(((idx + 1) / slideEntries.length) * 80));
  }

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress?.(100);
  return { bytes: outBytes, slideCount: slideEntries.length, engine: "browser" };
}

/* -------------------------------------------------------------------------- */
/*  7. PDF -> JPG / PNG                                                       */
/* -------------------------------------------------------------------------- */
export interface RenderedPdfImage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export async function pdfToImages(
  file: File,
  format: "jpg" | "png",
  options: { dpi: 72 | 150 | 300; quality?: number },
  onProgress?: (pct: number) => void
): Promise<{ images: RenderedPdfImage[]; zipBlob?: Blob }> {
  const buffer = await file.arrayBuffer();
  const pdfDoc = await loadPdfDocument(buffer);
  const scale = options.dpi / 72;
  const mimeType = format === "png" ? "image/png" : "image/jpeg";
  const quality = options.quality ?? 0.9;
  const baseName = sanitizeFilename(file.name, "page");
  const images: RenderedPdfImage[] = [];

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const { canvas, width, height } = await renderPageToCanvas(pdfDoc, pageNum, scale);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Image encoding failed"))),
          mimeType,
          quality
        )
      );
      canvas.width = 0;
      canvas.height = 0;
      images.push({
        pageNumber: pageNum,
        filename: `${baseName}-page-${pageNum}.${format}`,
        blob,
        url: URL.createObjectURL(blob),
        width,
        height,
      });
      onProgress?.(Math.round((pageNum / pdfDoc.numPages) * 90));
      await yieldToMain();
    }
  } finally {
    await pdfDoc.destroy();
  }

  let zipBlob: Blob | undefined;
  if (images.length > 1) {
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    for (const img of images) {
      zip.file(img.filename, img.blob);
    }
    zipBlob = await zip.generateAsync({ type: "blob" });
  }

  onProgress?.(100);
  return { images, zipBlob };
}

/* -------------------------------------------------------------------------- */
/*  8. Images (JPG / PNG / WebP) -> PDF                                       */
/* -------------------------------------------------------------------------- */
export interface ImagesToPdfOptions {
  pageSize: "fit" | "a4" | "letter" | "a3";
  orientation: "portrait" | "landscape";
  marginPt: number;
}

async function normalizeImageToEmbeddableBytes(
  file: File
): Promise<{ bytes: ArrayBuffer; kind: "png" | "jpg" }> {
  const lower = file.name.toLowerCase();
  if (file.type === "image/jpeg" || lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return { bytes: await file.arrayBuffer(), kind: "jpg" };
  }
  if (file.type === "image/png" || lower.endsWith(".png")) {
    return { bytes: await file.arrayBuffer(), kind: "png" };
  }
  // Convert WebP / BMP / GIF via canvas to PNG so pdf-lib embeds it cleanly
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable.");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Image decode failed"))), "image/png")
  );
  canvas.width = 0;
  canvas.height = 0;
  return { bytes: await blob.arrayBuffer(), kind: "png" };
}

export async function imagesToPdf(
  files: File[],
  options: ImagesToPdfOptions,
  onProgress?: (pct: number) => void
): Promise<Uint8Array> {
  if (files.length === 0) throw new Error("Please upload at least one image.");
  const { PDFDocument } = await import("pdf-lib");
  const pdfDoc = await PDFDocument.create();
  const pageDimsPt: Record<"a4" | "letter" | "a3", [number, number]> = {
    a4: [595.28, 841.89],
    letter: [612, 792],
    a3: [841.89, 1190.55],
  };

  for (let i = 0; i < files.length; i++) {
    const { bytes, kind } = await normalizeImageToEmbeddableBytes(files[i]);
    const embedded =
      kind === "png" ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

    if (options.pageSize === "fit") {
      const m = options.marginPt;
      const page = pdfDoc.addPage([embedded.width + m * 2, embedded.height + m * 2]);
      page.drawImage(embedded, {
        x: m,
        y: m,
        width: embedded.width,
        height: embedded.height,
      });
    } else {
      const [rw, rh] = pageDimsPt[options.pageSize];
      const pw = options.orientation === "landscape" ? rh : rw;
      const ph = options.orientation === "landscape" ? rw : rh;
      const page = pdfDoc.addPage([pw, ph]);
      const availW = Math.max(20, pw - options.marginPt * 2);
      const availH = Math.max(20, ph - options.marginPt * 2);
      const scale = Math.min(availW / embedded.width, availH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      page.drawImage(embedded, {
        x: (pw - drawW) / 2,
        y: (ph - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }

    onProgress?.(Math.round(((i + 1) / files.length) * 95));
  }

  const out = await pdfDoc.save({ useObjectStreams: true });
  onProgress?.(100);
  return out;
}

/* -------------------------------------------------------------------------- */
/*  9. Text -> PDF (Pure Crisp Vector Text)                                   */
/* -------------------------------------------------------------------------- */
export interface TextToPdfOptions {
  title?: string;
  fontFamily: "helvetica" | "times" | "courier";
  fontSize: number;
  lineHeight: number;
  pageSize: "a4" | "letter" | "a3";
  marginPt: number;
  includePageNumbers: boolean;
}

export async function textToPdf(
  text: string,
  options: TextToPdfOptions
): Promise<Uint8Array> {
  if (!text.trim()) throw new Error("Please enter or upload text content.");
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdfDoc = await PDFDocument.create();

  const fontMap = {
    helvetica: [StandardFonts.Helvetica, StandardFonts.HelveticaBold],
    times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold],
    courier: [StandardFonts.Courier, StandardFonts.CourierBold],
  } as const;
  const [regularKey, boldKey] = fontMap[options.fontFamily];
  const font = await pdfDoc.embedFont(regularKey);
  const boldFont = await pdfDoc.embedFont(boldKey);

  const dims: Record<"a4" | "letter" | "a3", [number, number]> = {
    a4: [595.28, 841.89],
    letter: [612, 792],
    a3: [841.89, 1190.55],
  };
  const [pw, ph] = dims[options.pageSize];
  const margin = options.marginPt;
  const maxWidth = pw - margin * 2;
  const stepY = options.fontSize * options.lineHeight;

  const sanitizePdfText = (s: string) => s.replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, " ");
  const rawLines = sanitizePdfText(text).replace(/\r\n/g, "\n").split("\n");

  const wrapped: string[] = [];
  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      wrapped.push("");
      continue;
    }
    const words = rawLine.split(" ");
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, options.fontSize) > maxWidth && current) {
        wrapped.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) wrapped.push(current);
  }

  let page = pdfDoc.addPage([pw, ph]);
  let y = ph - margin;

  if (options.title?.trim()) {
    page.drawText(sanitizePdfText(options.title.trim()), {
      x: margin,
      y: y - 18,
      size: 18,
      font: boldFont,
      color: rgb(0.08, 0.09, 0.14),
    });
    y -= 40;
  }

  for (const line of wrapped) {
    if (y - stepY < margin + 16) {
      page = pdfDoc.addPage([pw, ph]);
      y = ph - margin;
    }
    if (line) {
      page.drawText(line, {
        x: margin,
        y: y - options.fontSize,
        size: options.fontSize,
        font,
        color: rgb(0.12, 0.14, 0.18),
      });
    }
    y -= stepY;
  }

  if (options.includePageNumbers) {
    const pages = pdfDoc.getPages();
    pages.forEach((p, idx) => {
      const label = `Page ${idx + 1} of ${pages.length}`;
      const lw = font.widthOfTextAtSize(label, 9);
      p.drawText(label, {
        x: (pw - lw) / 2,
        y: Math.max(18, margin / 2),
        size: 9,
        font,
        color: rgb(0.5, 0.52, 0.58),
      });
    });
  }

  return pdfDoc.save({ useObjectStreams: true });
}
