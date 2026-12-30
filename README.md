# ShashDoc — All-in-One PDF & Document Workspace

A production-quality, privacy-first Next.js (App Router, TypeScript, Tailwind CSS) web application providing **34+ functional PDF, Office conversion, Exact KB Compressor, Image, OCR, PDF Maker, and QR Code tools**.

## Highlights

- **Privacy-First Local Processing**: All PDF editing, merging, splitting, compression, encryption/decryption, image manipulation, OCR, and QR generation run directly in the browser using `pdf-lib`, `@cantoo/pdf-lib`, `pdfjs-dist`, `Fabric.js`, `Tesseract.js`, `JSZip`, `Mammoth.js`, `docx`, `xlsx`, `PptxGenJS`, and `qrcode`.
- **Advanced PDF Editor (`/pdf-editor`)**: Visual Fabric.js canvas over rendered PDF pages with freehand pen, highlighter, eraser, lines, shapes, arrows, text insertion, click-to-edit existing text overlays, image upload & visual cropping, per-page undo/redo, drag-and-drop page management, PDF page import, zoom/fit controls, fullscreen mode, and accurate high-DPI PDF export.
- **Complete Tool Suite (37 Static SEO Routes)**:
  - **PDF Converter**: PDF to Word, Word to PDF, PDF to Excel, Excel to PDF, PDF to PowerPoint, PowerPoint to PDF, PDF to JPG, PDF to PNG, JPG to PDF, PNG to PDF
  - **PDF Editor**: Advanced PDF Editor, Add Watermark, Add Page Numbers
  - **PDF Organizer**: Merge PDF, Split PDF, Extract Pages, Delete Pages, Rotate PDF, Reorder Pages, Duplicate Pages, Compress PDF (Low / Recommended / High)
  - **PDF Maker**: Multi-page PDF Maker Workspace, HTML to PDF, Text to PDF
  - **Image Tools**: Image to PDF, Image Compressor, Image Resizer, Image Cropper, PNG to JPG, JPG to PNG, WebP Converter, Extract Images from PDF
  - **QR Code Generator**: 9 QR types (URL, Text, Email, Phone, WhatsApp, Wi-Fi, vCard, SMS, Location), custom logos, rounded/dot/square styling, PNG/SVG/PDF export, and Batch ZIP generator
  - **Document Tools**: Protect PDF (password encryption), Unlock PDF (authorized decryption)
  - **OCR Tools**: Image to Text (12+ languages, TXT/DOCX export), Scanned PDF to Searchable PDF (word-aligned invisible text layer)
- **SEO & Monetization Ready**: Statically generated tool pages (`generateStaticParams`), unique titles & meta descriptions, canonical URLs, Open Graph tags, `SoftwareApplication` + `FAQPage` JSON-LD, `/sitemap.xml`, `/robots.txt`, and non-intrusive responsive AdSense placements (`header`, `sidebar`, `content`, `footer`).

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Optional Environment Variables

Create a `.env.local` file for production deployment:

```env
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-xxxxxxxxxxxxxxxx
```

## Optional LibreOffice Backend Worker

`/api/convert/office` automatically detects `soffice` / LibreOffice on the host machine when installed for server-side Office-to-PDF conversion. When LibreOffice is not installed, Word (`Mammoth.js`) and PowerPoint (`JSZip` XML slide renderer) seamlessly run client-side in the browser with zero configuration.
