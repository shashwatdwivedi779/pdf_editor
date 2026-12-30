"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const LoadingPane = () => (
  <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-border bg-card">
    <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      Loading tool workspace...
    </div>
  </div>
);

const PdfEditorLoader = dynamic(
  () => import("@/components/tools/pdf-editor-loader").then((m) => m.PdfEditorLoader),
  { ssr: false, loading: LoadingPane }
);
const MergePdfTool = dynamic(
  () => import("@/components/tools/merge-pdf-tool").then((m) => m.MergePdfTool),
  { ssr: false, loading: LoadingPane }
);
const SplitPdfTool = dynamic(
  () => import("@/components/tools/split-pdf-tool").then((m) => m.SplitPdfTool),
  { ssr: false, loading: LoadingPane }
);
const PdfPagesTool = dynamic(
  () => import("@/components/tools/pdf-pages-tool").then((m) => m.PdfPagesTool),
  { ssr: false, loading: LoadingPane }
);
const PageNumbersTool = dynamic(
  () => import("@/components/tools/page-numbers-tool").then((m) => m.PageNumbersTool),
  { ssr: false, loading: LoadingPane }
);
const WatermarkTool = dynamic(
  () => import("@/components/tools/watermark-tool").then((m) => m.WatermarkTool),
  { ssr: false, loading: LoadingPane }
);
const SecurityPdfTool = dynamic(
  () => import("@/components/tools/security-pdf-tool").then((m) => m.SecurityPdfTool),
  { ssr: false, loading: LoadingPane }
);
const CompressPdfTool = dynamic(
  () => import("@/components/tools/compress-pdf-tool").then((m) => m.CompressPdfTool),
  { ssr: false, loading: LoadingPane }
);
const PdfMakerTool = dynamic(
  () => import("@/components/tools/pdf-maker-tool").then((m) => m.PdfMakerTool),
  { ssr: false, loading: LoadingPane }
);
const QrCodeTool = dynamic(
  () => import("@/components/tools/qr-code-tool").then((m) => m.QrCodeTool),
  { ssr: false, loading: LoadingPane }
);
const OfficeConverterTool = dynamic(
  () => import("@/components/tools/office-converter-tool").then((m) => m.OfficeConverterTool),
  { ssr: false, loading: LoadingPane }
);
const PdfToImageTool = dynamic(
  () => import("@/components/tools/pdf-image-converter-tool").then((m) => m.PdfToImageTool),
  { ssr: false, loading: LoadingPane }
);
const ImagesToPdfTool = dynamic(
  () => import("@/components/tools/pdf-image-converter-tool").then((m) => m.ImagesToPdfTool),
  { ssr: false, loading: LoadingPane }
);
const HtmlToPdfTool = dynamic(
  () => import("@/components/tools/html-text-pdf-tool").then((m) => m.HtmlToPdfTool),
  { ssr: false, loading: LoadingPane }
);
const TextToPdfTool = dynamic(
  () => import("@/components/tools/html-text-pdf-tool").then((m) => m.TextToPdfTool),
  { ssr: false, loading: LoadingPane }
);
const BatchImageTool = dynamic(
  () => import("@/components/tools/image-utilities-tool").then((m) => m.BatchImageTool),
  { ssr: false, loading: LoadingPane }
);
const ImageCropperTool = dynamic(
  () => import("@/components/tools/image-utilities-tool").then((m) => m.ImageCropperTool),
  { ssr: false, loading: LoadingPane }
);
const ExtractPdfImagesTool = dynamic(
  () => import("@/components/tools/image-utilities-tool").then((m) => m.ExtractPdfImagesTool),
  { ssr: false, loading: LoadingPane }
);
const OcrTool = dynamic(
  () => import("@/components/tools/ocr-tool").then((m) => m.OcrTool),
  { ssr: false, loading: LoadingPane }
);

export function ToolRenderer({ slug }: { slug: string }) {
  switch (slug) {
    // PDF Editor
    case "pdf-editor":
      return <PdfEditorLoader />;

    // PDF Organizer
    case "merge-pdf":
      return <MergePdfTool />;
    case "split-pdf":
      return <SplitPdfTool />;
    case "extract-pdf-pages":
      return <PdfPagesTool mode="extract" />;
    case "delete-pdf-pages":
      return <PdfPagesTool mode="delete" />;
    case "rotate-pdf":
      return <PdfPagesTool mode="rotate" />;
    case "reorder-pdf-pages":
      return <PdfPagesTool mode="reorder" />;
    case "duplicate-pdf-pages":
      return <PdfPagesTool mode="duplicate" />;
    case "add-page-numbers":
      return <PageNumbersTool />;
    case "add-watermark":
      return <WatermarkTool />;
    case "protect-pdf":
      return <SecurityPdfTool mode="protect" />;
    case "unlock-pdf":
      return <SecurityPdfTool mode="unlock" />;
    case "compress-pdf":
      return <CompressPdfTool />;

    // PDF Maker & Markup
    case "pdf-maker":
      return <PdfMakerTool />;
    case "html-to-pdf":
      return <HtmlToPdfTool />;
    case "text-to-pdf":
      return <TextToPdfTool />;

    // Office & PDF Converters
    case "pdf-to-word":
      return <OfficeConverterTool mode="pdf-to-word" />;
    case "word-to-pdf":
      return <OfficeConverterTool mode="word-to-pdf" />;
    case "pdf-to-excel":
      return <OfficeConverterTool mode="pdf-to-excel" />;
    case "excel-to-pdf":
      return <OfficeConverterTool mode="excel-to-pdf" />;
    case "pdf-to-powerpoint":
      return <OfficeConverterTool mode="pdf-to-powerpoint" />;
    case "powerpoint-to-pdf":
      return <OfficeConverterTool mode="powerpoint-to-pdf" />;
    case "pdf-to-jpg":
      return <PdfToImageTool format="jpg" />;
    case "pdf-to-png":
      return <PdfToImageTool format="png" />;
    case "jpg-to-pdf":
      return <ImagesToPdfTool accept="image/jpeg,.jpg,.jpeg" acceptLabel="JPG / JPEG images" />;
    case "png-to-pdf":
      return <ImagesToPdfTool accept="image/png,.png" acceptLabel="PNG images" />;
    case "image-to-pdf":
      return (
        <ImagesToPdfTool
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          acceptLabel="JPG, PNG, or WebP images"
        />
      );

    // Image Tools
    case "image-compressor":
      return <BatchImageTool mode="compress" />;
    case "image-resizer":
      return <BatchImageTool mode="resize" />;
    case "image-cropper":
      return <ImageCropperTool />;
    case "png-to-jpg":
      return <BatchImageTool mode="png-to-jpg" />;
    case "jpg-to-png":
      return <BatchImageTool mode="jpg-to-png" />;
    case "webp-converter":
      return <BatchImageTool mode="webp" />;
    case "extract-images-from-pdf":
      return <ExtractPdfImagesTool />;

    // QR Code Generator
    case "qr-code-generator":
      return <QrCodeTool />;

    // OCR Tools
    case "ocr":
      return <OcrTool mode="image" />;
    case "ocr-pdf":
      return <OcrTool mode="pdf" />;

    default:
      return null;
  }
}
