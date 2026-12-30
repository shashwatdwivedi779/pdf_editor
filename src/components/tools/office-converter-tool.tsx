"use client";

import * as React from "react";
import { Download, Loader2, RefreshCw, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { Progress } from "@/components/ui/primitives";
import {
  excelToPdf,
  extractDocxPreviewHtml,
  inspectSpreadsheetSheets,
  pdfToExcel,
  pdfToPowerPoint,
  pdfToWord,
  powerPointToPdf,
  wordToPdf,
} from "@/lib/pdf-converters";
import { downloadBlob, downloadUint8Array, formatBytes, sanitizeFilename } from "@/lib/utils";

export type OfficeConverterMode =
  | "pdf-to-word"
  | "word-to-pdf"
  | "pdf-to-excel"
  | "excel-to-pdf"
  | "pdf-to-powerpoint"
  | "powerpoint-to-pdf";

const CONFIG: Record<
  OfficeConverterMode,
  { accept: string; acceptLabel: string; buttonLabel: string; outExt: string }
> = {
  "pdf-to-word": {
    accept: ".pdf,application/pdf",
    acceptLabel: "a PDF file",
    buttonLabel: "Convert to Word (.docx)",
    outExt: "docx",
  },
  "word-to-pdf": {
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    acceptLabel: "a Word (.docx) file",
    buttonLabel: "Convert Word to PDF",
    outExt: "pdf",
  },
  "pdf-to-excel": {
    accept: ".pdf,application/pdf",
    acceptLabel: "a PDF file",
    buttonLabel: "Convert to Excel (.xlsx)",
    outExt: "xlsx",
  },
  "excel-to-pdf": {
    accept:
      ".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv",
    acceptLabel: "an Excel (.xlsx, .xls) or CSV file",
    buttonLabel: "Convert Spreadsheet to PDF",
    outExt: "pdf",
  },
  "pdf-to-powerpoint": {
    accept: ".pdf,application/pdf",
    acceptLabel: "a PDF file",
    buttonLabel: "Convert to PowerPoint (.pptx)",
    outExt: "pptx",
  },
  "powerpoint-to-pdf": {
    accept:
      ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    acceptLabel: "a PowerPoint (.pptx) file",
    buttonLabel: "Convert PowerPoint to PDF",
    outExt: "pdf",
  },
};

export function OfficeConverterTool({ mode }: { mode: OfficeConverterMode }) {
  const cfg = CONFIG[mode];
  const [files, setFiles] = React.useState<File[]>([]);
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  // Mode-specific options & previews
  const [wordMode, setWordMode] = React.useState<"structured" | "visual">("structured");
  const [excelSheetMode, setExcelSheetMode] = React.useState<"per-page" | "combined">("per-page");
  const [pptMode, setPptMode] = React.useState<"visual" | "editable">("visual");
  const [pageSize, setPageSize] = React.useState<"a4" | "letter">("a4");
  const [orientation, setOrientation] = React.useState<"portrait" | "landscape">(
    mode === "excel-to-pdf" ? "landscape" : "portrait"
  );
  const [docxPreviewHtml, setDocxPreviewHtml] = React.useState<string | null>(null);
  const [availableSheets, setAvailableSheets] = React.useState<string[]>([]);
  const [selectedSheets, setSelectedSheets] = React.useState<string[]>([]);
  const [excelPreviewRows, setExcelPreviewRows] = React.useState<string[][]>([]);

  const [outputBlob, setOutputBlob] = React.useState<Blob | null>(null);
  const [outputBytes, setOutputBytes] = React.useState<Uint8Array | null>(null);
  const [outputFilename, setOutputFilename] = React.useState("");

  const handleFilesChange = async (next: File[]) => {
    setFiles(next);
    setOutputBlob(null);
    setOutputBytes(null);
    setDocxPreviewHtml(null);
    setAvailableSheets([]);
    setSelectedSheets([]);
    setExcelPreviewRows([]);

    const f = next[0];
    if (!f) return;

    if (mode === "word-to-pdf") {
      try {
        const html = await extractDocxPreviewHtml(f);
        setDocxPreviewHtml(html);
      } catch {
        toast.error("Could not preview this .docx file.");
      }
    } else if (mode === "excel-to-pdf") {
      try {
        const sheets = await inspectSpreadsheetSheets(f);
        setAvailableSheets(sheets);
        setSelectedSheets(sheets);
      } catch {
        toast.error("Could not read sheets from this spreadsheet.");
      }
    }
  };

  const handleConvert = async () => {
    const file = files[0];
    if (!file) return;
    setProcessing(true);
    setProgress(5);
    setOutputBlob(null);
    setOutputBytes(null);
    const base = sanitizeFilename(file.name, "converted");

    try {
      if (mode === "pdf-to-word") {
        const blob = await pdfToWord(file, wordMode, setProgress);
        setOutputBlob(blob);
        setOutputFilename(`${base}.docx`);
        toast.success("Converted PDF to Word (.docx)!");
      } else if (mode === "word-to-pdf") {
        const res = await wordToPdf(
          file,
          { pageSize, orientation, marginMm: 16 },
          setProgress
        );
        setOutputBytes(res.bytes);
        setOutputFilename(`${base}.pdf`);
        toast.success(
          `Converted Word to PDF (${res.engine === "libreoffice" ? "LibreOffice worker" : "Browser engine"})!`
        );
      } else if (mode === "pdf-to-excel") {
        const res = await pdfToExcel(file, excelSheetMode, setProgress);
        setOutputBlob(res.blob);
        setExcelPreviewRows(res.previewRows);
        setOutputFilename(`${base}.xlsx`);
        toast.success("Converted PDF to Excel (.xlsx)!");
      } else if (mode === "excel-to-pdf") {
        const bytes = await excelToPdf(
          file,
          { orientation, selectedSheets },
          setProgress
        );
        setOutputBytes(bytes);
        setOutputFilename(`${base}.pdf`);
        toast.success("Converted spreadsheet to PDF!");
      } else if (mode === "pdf-to-powerpoint") {
        const blob = await pdfToPowerPoint(file, pptMode, setProgress);
        setOutputBlob(blob);
        setOutputFilename(`${base}.pptx`);
        toast.success("Converted PDF to PowerPoint (.pptx)!");
      } else if (mode === "powerpoint-to-pdf") {
        const res = await powerPointToPdf(file, setProgress);
        setOutputBytes(res.bytes);
        setOutputFilename(`${base}.pdf`);
        toast.success(`Converted ${res.slideCount} slide(s) to PDF!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Conversion failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownload = () => {
    if (outputBlob) downloadBlob(outputBlob, outputFilename);
    else if (outputBytes) downloadUint8Array(outputBytes, outputFilename);
  };

  const outputSize = outputBlob ? outputBlob.size : outputBytes ? outputBytes.byteLength : 0;

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept={cfg.accept}
          acceptLabel={cfg.acceptLabel}
          files={files}
          onFilesChange={handleFilesChange}
          disabled={processing}
        />

        {/* Mode-specific options */}
        {mode === "pdf-to-word" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                id: "structured",
                title: "Editable Structured Text",
                desc: "Detects headings, paragraphs, and page breaks for direct editing in Word.",
              },
              {
                id: "visual",
                title: "Visual Page Snapshots",
                desc: "Embeds high-resolution rendered pages for complex graphics or scanned layouts.",
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWordMode(opt.id as "structured" | "visual")}
                className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  wordMode === opt.id
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <p className="text-sm font-semibold">{opt.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
              </button>
            ))}
          </div>
        )}

        {mode === "pdf-to-excel" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                id: "per-page",
                title: "One Worksheet per Page",
                desc: "Each PDF page becomes its own cleanly organized Excel tab.",
              },
              {
                id: "combined",
                title: "Single Combined Worksheet",
                desc: "Merge all extracted tables into one continuous sheet.",
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setExcelSheetMode(opt.id as "per-page" | "combined")}
                className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  excelSheetMode === opt.id
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <p className="text-sm font-semibold">{opt.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
              </button>
            ))}
          </div>
        )}

        {mode === "pdf-to-powerpoint" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                id: "visual",
                title: "High-Fidelity Slides",
                desc: "Preserves exact layout, charts, and visuals crisply on 16:9 slides.",
              },
              {
                id: "editable",
                title: "Editable Text Slides",
                desc: "Extracts PDF text into editable PowerPoint text boxes.",
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPptMode(opt.id as "visual" | "editable")}
                className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  pptMode === opt.id
                    ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <p className="text-sm font-semibold">{opt.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
              </button>
            ))}
          </div>
        )}

        {mode === "word-to-pdf" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 max-w-md">
              <div className="space-y-1">
                <Label>Page Size</Label>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value as "a4" | "letter")}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="a4">A4</option>
                  <option value="letter">US Letter</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Orientation</Label>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as "portrait" | "landscape")}
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            </div>

            {docxPreviewHtml && (
              <div className="space-y-1.5">
                <Label>Document Preview</Label>
                <div
                  className="max-h-64 overflow-y-auto rounded-xl border border-border bg-white p-5 text-sm text-slate-900 prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: docxPreviewHtml }}
                />
              </div>
            )}
          </div>
        )}

        {mode === "excel-to-pdf" && (
          <div className="space-y-4">
            <div className="max-w-xs space-y-1">
              <Label>Page Orientation</Label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as "portrait" | "landscape")}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="landscape">Landscape (Best for wide tables)</option>
                <option value="portrait">Portrait</option>
              </select>
            </div>

            {availableSheets.length > 0 && (
              <div className="space-y-2">
                <Label>Worksheets to Include</Label>
                <div className="flex flex-wrap gap-2">
                  {availableSheets.map((name) => {
                    const active = selectedSheets.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() =>
                          setSelectedSheets((prev) =>
                            prev.includes(name)
                              ? prev.filter((s) => s !== name)
                              : [...prev, name]
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {processing && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Converting document...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {excelPreviewRows.length > 0 && (
          <div className="space-y-2">
            <Label>Extracted Table Preview (First Rows)</Label>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <tbody>
                  {excelPreviewRows.map((row, ri) => (
                    <tr key={ri} className="border-b border-border/60 last:border-0">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-1.5 whitespace-nowrap">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="lg"
            disabled={!files[0] || processing}
            onClick={handleConvert}
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {processing ? "Converting..." : cfg.buttonLabel}
          </Button>

          {(outputBlob || outputBytes) && (
            <Button
              type="button"
              size="lg"
              variant="secondary"
              onClick={handleDownload}
              className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4" />
              Download {outputFilename} ({formatBytes(outputSize)})
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
