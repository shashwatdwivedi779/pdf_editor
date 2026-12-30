"use client";

import * as React from "react";
import {
  ScanText,
  FileSearch,
  Loader2,
  Copy,
  Check,
  Download,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/primitives";
import {
  OCR_LANGUAGES,
  createDocxFromOcrText,
  runImageOcr,
  runSearchablePdfOcr,
} from "@/lib/ocr-tools";
import { downloadBlob, downloadUint8Array, formatBytes, sanitizeFilename } from "@/lib/utils";

export function OcrTool({ mode }: { mode: "image" | "pdf" }) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [language, setLanguage] = React.useState("eng");
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [statusText, setStatusText] = React.useState("");
  const [extractedText, setExtractedText] = React.useState("");
  const [confidence, setConfidence] = React.useState<number | null>(null);
  const [pdfResult, setPdfResult] = React.useState<Uint8Array | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [imgPreview, setImgPreview] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (mode !== "image" || !files[0]) {
      setImgPreview(null);
      return;
    }
    const url = URL.createObjectURL(files[0]);
    setImgPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [files, mode]);

  const handleRunOcr = async () => {
    if (!files[0]) return;
    setProcessing(true);
    setProgress(2);
    setStatusText("Starting OCR engine...");
    setExtractedText("");
    setConfidence(null);
    setPdfResult(null);

    try {
      if (mode === "image") {
        const res = await runImageOcr(files[0], language, (pct, status) => {
          setProgress(pct);
          setStatusText(status);
        });
        setExtractedText(res.text);
        setConfidence(res.confidence);
        toast.success(`Extracted ${res.wordCount} words (${res.confidence}% confidence)!`);
      } else {
        const res = await runSearchablePdfOcr(files[0], language, (pct, status) => {
          setProgress(pct);
          setStatusText(status);
        });
        setPdfResult(res.pdfBytes);
        setExtractedText(res.extractedText);
        toast.success(`Searchable PDF ready (${res.pageCount} page(s) recognized)!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "OCR processing failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleCopy = async () => {
    if (!extractedText) return;
    await navigator.clipboard.writeText(extractedText);
    setCopied(true);
    toast.success("Copied text to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const base = sanitizeFilename(files[0]?.name || "ocr", "ocr");
    downloadBlob(new Blob([extractedText], { type: "text/plain;charset=utf-8" }), `${base}-ocr.txt`);
  };

  const handleDownloadDocx = async () => {
    const base = sanitizeFilename(files[0]?.name || "ocr", "ocr");
    const blob = await createDocxFromOcrText(extractedText);
    downloadBlob(blob, `${base}-ocr.docx`);
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept={
            mode === "image"
              ? "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              : ".pdf,application/pdf"
          }
          acceptLabel={mode === "image" ? "an image (PNG, JPG, WebP)" : "a scanned PDF file"}
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setExtractedText("");
            setPdfResult(null);
            setConfidence(null);
          }}
          disabled={processing}
        />

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-64 space-y-1.5">
            <Label htmlFor="ocr-lang">Document Language</Label>
            <select
              id="ocr-lang"
              value={language}
              disabled={processing}
              onChange={(e) => setLanguage(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {OCR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <Button type="button" size="lg" disabled={!files[0] || processing} onClick={handleRunOcr}>
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "image" ? (
              <ScanText className="h-4 w-4" />
            ) : (
              <FileSearch className="h-4 w-4" />
            )}
            {processing
              ? "Recognizing Text..."
              : mode === "image"
                ? "Extract Text (OCR)"
                : "Convert to Searchable PDF"}
          </Button>
        </div>

        {processing && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{statusText || "Running OCR Web Worker..."}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {pdfResult && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                Searchable PDF Generated ({formatBytes(pdfResult.byteLength)})
              </p>
              <p className="text-xs text-muted-foreground">
                An invisible word-aligned text layer has been embedded so you can Ctrl+F search and copy text.
              </p>
            </div>
            <Button
              type="button"
              onClick={() =>
                downloadUint8Array(
                  pdfResult,
                  `${sanitizeFilename(files[0]?.name || "document")}-searchable.pdf`
                )
              }
            >
              <Download className="h-4 w-4" />
              Download Searchable PDF
            </Button>
          </div>
        )}

        {(extractedText || imgPreview) && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {imgPreview && (
              <div className="space-y-1.5">
                <Label>Uploaded Image</Label>
                <div className="flex max-h-80 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/30 p-3">
                  <img
                    src={imgPreview}
                    alt="OCR source"
                    className="max-h-72 max-w-full object-contain rounded"
                  />
                </div>
              </div>
            )}

            {extractedText && (
              <div className={`space-y-2 ${!imgPreview ? "lg:col-span-2" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>
                    Recognized Text{" "}
                    {confidence !== null && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        (Confidence: {confidence}%)
                      </span>
                    )}
                  </Label>
                  <div className="flex items-center gap-1.5">
                    <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleDownloadTxt}>
                      <Download className="h-3.5 w-3.5" />
                      .TXT
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleDownloadDocx}>
                      <FileText className="h-3.5 w-3.5" />
                      .DOCX
                    </Button>
                  </div>
                </div>
                <Textarea
                  rows={12}
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  className="font-mono text-xs leading-relaxed"
                />
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
