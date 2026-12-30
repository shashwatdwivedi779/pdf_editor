export type ToolCategoryId =
  | "pdf-converter"
  | "pdf-editor"
  | "pdf-organizer"
  | "pdf-maker"
  | "image-tools"
  | "qr-code"
  | "document-tools"
  | "ocr-tools";

export interface ToolCategory {
  id: ToolCategoryId;
  name: string;
  shortName: string;
  description: string;
  accent: string;
}

export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  slug: string;
  name: string;
  shortDescription: string;
  category: ToolCategoryId;
  icon: string;
  color: string;
  popular?: boolean;
  badge?: string;
  seoTitle: string;
  seoDescription: string;
  h1: string;
  subtitle: string;
  steps: string[];
  features: string[];
  faqs: ToolFAQ[];
  relatedSlugs: string[];
  keywords: string[];
}

export const TOOL_CATEGORIES: ToolCategory[] = [
  {
    id: "pdf-converter",
    name: "PDF Converter",
    shortName: "Converter",
    description: "Convert PDFs to and from Word, Excel, PowerPoint, JPG, PNG, HTML, and Text.",
    accent: "from-blue-600 to-indigo-700",
  },
  {
    id: "pdf-editor",
    name: "PDF Editor",
    shortName: "Editor",
    description: "Visually edit PDFs with text, freehand drawing, shapes, images, watermarks, and page numbers.",
    accent: "from-indigo-600 to-violet-700",
  },
  {
    id: "pdf-organizer",
    name: "PDF Organizer",
    shortName: "Organizer",
    description: "Merge, split, extract, delete, rotate, reorder, duplicate, and compress PDFs to exact KB size.",
    accent: "from-rose-600 to-orange-600",
  },
  {
    id: "pdf-maker",
    name: "PDF Maker",
    shortName: "PDF Maker",
    description: "Build custom multi-page PDF documents from scratch using images, text, and layouts.",
    accent: "from-emerald-600 to-teal-700",
  },
  {
    id: "image-tools",
    name: "Image Tools",
    shortName: "Images",
    description: "Compress images to exact KB size, resize, crop, convert formats, and extract images from PDFs.",
    accent: "from-amber-600 to-orange-600",
  },
  {
    id: "qr-code",
    name: "QR Code Generator",
    shortName: "QR Code",
    description: "Design custom QR codes with logos, styles, colors, and batch export in PNG, SVG, and PDF.",
    accent: "from-cyan-600 to-blue-700",
  },
  {
    id: "document-tools",
    name: "Document Tools",
    shortName: "Documents",
    description: "Protect PDFs with password encryption and unlock authorized password-protected PDFs.",
    accent: "from-slate-700 to-slate-900",
  },
  {
    id: "ocr-tools",
    name: "OCR Tools",
    shortName: "OCR",
    description: "Image text extractor (OCR) and scanned PDF to searchable PDF converter in 12+ languages.",
    accent: "from-fuchsia-600 to-pink-700",
  },
];

export const TOOLS: ToolDefinition[] = [
  // 1. PDF EDITOR
  {
    slug: "pdf-editor",
    name: "Advanced PDF Editor",
    shortDescription: "Edit text, draw freehand, insert images, highlight, add shapes, and manage PDF pages visually.",
    category: "pdf-editor",
    icon: "PenTool",
    color: "bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border-indigo-600/25",
    popular: true,
    badge: "Workspace",
    seoTitle: "PDF Editor Online Free — Edit PDF Text, Draw, Highlight & Insert Images",
    seoDescription: "Best free online PDF Editor on ShashDoc. Edit PDF text directly, draw with pen, highlight, erase annotations, insert & crop images, manage pages, and download clean PDFs with zero watermarks.",
    h1: "PDF Editor Online Free",
    subtitle: "Visually annotate, draw, highlight, edit text, insert images, and reorganize PDF pages right in your browser.",
    steps: [
      "Upload any PDF document or start with a blank canvas inside the interactive workspace.",
      "Pick any tool—Pen, Highlighter, Eraser, Shapes, Text, Edit Existing Text, or Insert Image—with dedicated tool cursors.",
      "Customize fonts, colors, stroke widths, opacity, and rotation in the right-hand properties inspector.",
      "Manage pages in the thumbnail sidebar (add, duplicate, rotate, reorder, import, or delete) and click Download PDF.",
    ],
    features: [
      "100% browser-side rendering and export with zero server uploads",
      "Distinct tool-specific cursors for Pen, Highlighter, Eraser, Text, and Shapes",
      "Full undo/redo history per page with Ctrl+Z / Ctrl+Y keyboard shortcuts",
      "Rich text boxes plus click-to-edit overlay editing for existing PDF text",
      "Image insertion with drag-resize, rotation, opacity, and interactive crop",
    ],
    faqs: [
      {
        question: "Will my edits appear when opened in Adobe Acrobat or Chrome?",
        answer: "Yes. Every text box, drawing, shape, highlight, and inserted image is accurately embedded into standard PDF pages at high resolution.",
      },
      {
        question: "Are my confidential PDF files uploaded to a server?",
        answer: "No. All rendering, editing, and PDF generation run locally inside your browser for maximum speed and privacy.",
      },
      {
        question: "Can I edit existing text inside a PDF?",
        answer: "Yes. Select the Edit Text tool and click directly on existing PDF text to cover and replace it cleanly without corrupting the document structure.",
      },
    ],
    relatedSlugs: ["merge-pdf", "add-watermark", "add-page-numbers", "compress-pdf"],
    keywords: [
      "pdf editor",
      "free online pdf editor",
      "edit pdf online",
      "edit pdf text free",
      "annotate pdf online",
      "draw on pdf",
      "highlight pdf online",
      "insert image into pdf",
      "shashdoc pdf editor",
    ],
  },

  // 2. PDF ORGANIZER
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    shortDescription: "Combine multiple PDF files into one organized document in your exact preferred order.",
    category: "pdf-organizer",
    icon: "Files",
    color: "bg-rose-600/10 text-rose-700 dark:text-rose-300 border-rose-600/25",
    popular: true,
    seoTitle: "Merge PDF Online Free — Combine & Join Multiple PDF Files Instantly",
    seoDescription: "Merge PDF files online free without watermarks or limits. Drag and drop to reorder pages and combine multiple PDFs into one document privately in your browser.",
    h1: "Merge PDF Online Free",
    subtitle: "Combine multiple PDF files into one seamless document in the exact order you want.",
    steps: [
      "Drag and drop two or more PDF files into the upload area or click Browse Files.",
      "Drag files up or down to arrange the exact merge order and inspect page counts.",
      "Click Merge PDFs to assemble a single combined PDF document.",
      "Download your merged PDF immediately with zero watermarks.",
    ],
    features: [
      "Preserves original page dimensions, fonts, and vector crispness",
      "Drag-and-drop reordering with live page count summaries",
      "Private client-side processing with no file retention",
    ],
    faqs: [
      {
        question: "Is there a limit on how many PDFs I can merge?",
        answer: "You can merge dozens of PDF files in a single batch as long as the combined size stays within browser memory limits (up to 100 MB per file).",
      },
      {
        question: "Does merging PDFs reduce image or text quality?",
        answer: "Not at all. ShashDoc copies original PDF pages losslessly using pdf-lib without re-compressing text or vector graphics.",
      },
    ],
    relatedSlugs: ["split-pdf", "reorder-pdf-pages", "compress-pdf", "pdf-editor"],
    keywords: [
      "merge pdf",
      "merge pdf online free",
      "combine pdf files",
      "join pdf online",
      "pdf merger free",
      "pdf combiner",
    ],
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    shortDescription: "Separate a PDF into individual pages, fixed page chunks, or custom page ranges.",
    category: "pdf-organizer",
    icon: "Scissors",
    color: "bg-orange-600/10 text-orange-700 dark:text-orange-300 border-orange-600/25",
    popular: true,
    seoTitle: "Split PDF Online Free — Separate PDF Pages & Custom Ranges",
    seoDescription: "Split PDF files into separate documents by custom page ranges, fixed intervals, or individual pages. Download a single PDF or a ZIP archive instantly.",
    h1: "Split PDF Online Free",
    subtitle: "Divide any PDF into separate documents by custom ranges, fixed page counts, or individual pages.",
    steps: [
      "Upload your PDF document to inspect all page thumbnails and total page count.",
      "Choose a split mode: Custom Ranges (e.g., 1-3; 4-6), Fixed Chunks, or Every Page.",
      "Click Split PDF to generate each resulting document.",
      "Download the generated PDF or a bundled ZIP archive containing all split files.",
    ],
    features: [
      "Visual page preview so you know exact page numbers before splitting",
      "Supports custom ranges, fixed-size chunks, and single-page extraction",
      "Automatic ZIP packaging for multi-file outputs",
    ],
    faqs: [
      {
        question: "How do I enter custom ranges?",
        answer: "Enter semicolon-separated groups like 1-3; 4-7; 8 to create three separate PDF files corresponding to each range.",
      },
      {
        question: "Are the split PDFs lossless?",
        answer: "Yes. Splitting copies exact page objects directly into new PDF containers with zero quality loss.",
      },
    ],
    relatedSlugs: ["extract-pdf-pages", "delete-pdf-pages", "merge-pdf", "reorder-pdf-pages"],
    keywords: [
      "split pdf",
      "split pdf online free",
      "divide pdf",
      "separate pdf pages",
      "pdf splitter online",
      "cut pdf pages",
    ],
  },
  {
    slug: "extract-pdf-pages",
    name: "Extract PDF Pages",
    shortDescription: "Select specific pages visually and save them as a brand-new PDF file.",
    category: "pdf-organizer",
    icon: "FileOutput",
    color: "bg-amber-600/10 text-amber-800 dark:text-amber-300 border-amber-600/25",
    seoTitle: "Extract Pages from PDF Online Free — Visual PDF Page Extractor",
    seoDescription: "Visually select and extract specific pages from any PDF document into a new clean PDF file or ZIP archive. Fast, accurate, and 100% private.",
    h1: "Extract PDF Pages",
    subtitle: "Click the exact pages you need and export them as a new standalone PDF document.",
    steps: [
      "Upload a PDF file to render live page thumbnails.",
      "Click individual pages or use Odd/Even/Select All shortcuts.",
      "Choose whether to merge selected pages into one PDF or save each as a separate file in a ZIP.",
      "Click Extract Selected and download immediately.",
    ],
    features: [
      "Interactive visual thumbnail grid with click-to-select",
      "Quick selection for odd pages, even pages, or all pages",
      "Export as combined PDF or separate files in a ZIP",
    ],
    faqs: [
      {
        question: "Does extracting pages alter my original file?",
        answer: "No. Your original file remains untouched on your device; a fresh PDF is generated with only the selected pages.",
      },
    ],
    relatedSlugs: ["delete-pdf-pages", "split-pdf", "reorder-pdf-pages", "duplicate-pdf-pages"],
    keywords: [
      "extract pdf pages",
      "extract pages from pdf free",
      "save specific pdf pages",
      "pdf page extractor online",
    ],
  },
  {
    slug: "delete-pdf-pages",
    name: "Delete PDF Pages",
    shortDescription: "Remove unwanted pages from any PDF document with visual page previews.",
    category: "pdf-organizer",
    icon: "Trash2",
    color: "bg-red-600/10 text-red-700 dark:text-red-300 border-red-600/25",
    seoTitle: "Delete Pages from PDF Online Free — Remove Unwanted PDF Pages",
    seoDescription: "Quickly delete unwanted pages from a PDF file online for free. Preview every page, mark pages for removal, and download the cleaned PDF instantly.",
    h1: "Delete PDF Pages",
    subtitle: "Preview every page in your PDF, select the ones you no longer need, and remove them cleanly.",
    steps: [
      "Upload your PDF document to view page thumbnails.",
      "Click any pages you want to remove (marked clearly in red).",
      "Click Remove Selected to rebuild the PDF without those pages.",
      "Download your trimmed PDF file.",
    ],
    features: [
      "Visual confirmation before deletion",
      "Supports selecting multiple pages, odd/even pages, or individual thumbnails",
      "Instant client-side processing",
    ],
    faqs: [
      {
        question: "Can I undo a page selection before downloading?",
        answer: "Yes, simply click any marked page again to unmark it, or click Clear before generating the output.",
      },
    ],
    relatedSlugs: ["extract-pdf-pages", "reorder-pdf-pages", "split-pdf", "pdf-editor"],
    keywords: [
      "delete pdf pages",
      "remove pages from pdf",
      "remove pdf pages online free",
      "trim pdf pages",
    ],
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    shortDescription: "Rotate individual PDF pages or the entire document 90°, 180°, or 270° permanently.",
    category: "pdf-organizer",
    icon: "RotateCw",
    color: "bg-sky-600/10 text-sky-700 dark:text-sky-300 border-sky-600/25",
    seoTitle: "Rotate PDF Online Free — Permanently Rotate & Save PDF Pages",
    seoDescription: "Permanently rotate individual PDF pages or an entire PDF document 90°, 180°, or 270° with live visual preview. Free and private in your browser.",
    h1: "Rotate PDF Pages",
    subtitle: "Fix sideways or upside-down scans by rotating individual pages or the whole document.",
    steps: [
      "Upload your PDF to inspect all page thumbnails.",
      "Rotate individual pages with per-page buttons or apply a global rotation to all pages.",
      "Click Save Rotated PDF to permanently apply the new orientation.",
      "Download your properly oriented PDF.",
    ],
    features: [
      "Per-page and batch rotation controls (90° CW, 90° CCW, 180°)",
      "Live thumbnail orientation preview",
      "Lossless PDF page rotation",
    ],
    faqs: [
      {
        question: "Will the rotation stay saved when opened in other PDF viewers?",
        answer: "Yes. We write the updated rotation angle directly into each PDF page dictionary so every viewer displays it correctly.",
      },
    ],
    relatedSlugs: ["reorder-pdf-pages", "delete-pdf-pages", "merge-pdf", "pdf-editor"],
    keywords: [
      "rotate pdf",
      "rotate pdf online free",
      "turn pdf pages",
      "fix upside down pdf",
      "rotate and save pdf",
    ],
  },
  {
    slug: "reorder-pdf-pages",
    name: "Reorder PDF Pages",
    shortDescription: "Drag and drop PDF page thumbnails to rearrange pages into the perfect sequence.",
    category: "pdf-organizer",
    icon: "ArrowUpDown",
    color: "bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border-indigo-600/25",
    seoTitle: "Reorder PDF Pages Online Free — Drag & Drop PDF Page Organizer",
    seoDescription: "Rearrange, sort, or reverse pages in any PDF document using intuitive drag-and-drop page thumbnails. Fast, free, and private.",
    h1: "Reorder PDF Pages",
    subtitle: "Drag and drop page thumbnails or reverse page order to organize your PDF effortlessly.",
    steps: [
      "Upload your PDF to load visual thumbnails of every page.",
      "Drag thumbnails into your desired order or use Reverse Order / arrow controls.",
      "Click Save Reordered PDF to rebuild the document.",
      "Download your reorganized PDF.",
    ],
    features: [
      "Smooth drag-and-drop reordering and keyboard-accessible move buttons",
      "One-click Reverse Page Order option",
      "Original page numbering badges for easy reference",
    ],
    faqs: [
      {
        question: "Can I reverse the entire page order of a scanned PDF?",
        answer: "Yes. Click the Reverse Page Order button to flip all pages from last to first in a single click.",
      },
    ],
    relatedSlugs: ["duplicate-pdf-pages", "rotate-pdf", "merge-pdf", "delete-pdf-pages"],
    keywords: [
      "reorder pdf pages",
      "rearrange pdf pages",
      "organize pdf online",
      "reverse pdf pages",
      "sort pdf pages",
    ],
  },
  {
    slug: "duplicate-pdf-pages",
    name: "Duplicate PDF Pages",
    shortDescription: "Clone one or more pages inside a PDF and place copies exactly where you need them.",
    category: "pdf-organizer",
    icon: "CopyPlus",
    color: "bg-teal-600/10 text-teal-700 dark:text-teal-300 border-teal-600/25",
    seoTitle: "Duplicate PDF Pages Online Free — Clone & Repeat Pages in a PDF",
    seoDescription: "Duplicate specific pages inside a PDF document as many times as needed with live thumbnail previews. Free and private in your browser.",
    h1: "Duplicate PDF Pages",
    subtitle: "Clone any PDF page one or multiple times and arrange copies with live visual thumbnails.",
    steps: [
      "Upload your PDF to display all page thumbnails.",
      "Click Clone on any page thumbnail to insert an immediate copy (or duplicate the whole PDF).",
      "Remove accidental duplicates as needed.",
      "Click Save PDF to export the updated document.",
    ],
    features: [
      "Instant one-click page cloning with copy count indicators",
      "Ability to duplicate all pages or individual pages",
      "Lossless page copying with full formatting preserved",
    ],
    faqs: [
      {
        question: "Can I duplicate a single-page template into a multi-page PDF?",
        answer: "Yes. Upload a 1-page PDF and click Clone as many times as needed to create repeated pages.",
      },
    ],
    relatedSlugs: ["reorder-pdf-pages", "extract-pdf-pages", "merge-pdf", "pdf-editor"],
    keywords: [
      "duplicate pdf pages",
      "clone pdf page",
      "repeat pdf page online",
      "copy pages in pdf",
    ],
  },
  {
    slug: "add-page-numbers",
    name: "Add Page Numbers",
    shortDescription: "Insert customizable page numbers with position, format, font size, and margin controls.",
    category: "pdf-editor",
    icon: "Hash",
    color: "bg-purple-600/10 text-purple-700 dark:text-purple-300 border-purple-600/25",
    seoTitle: "Add Page Numbers to PDF Online Free — Custom Footer & Header Numbering",
    seoDescription: "Add clean, customizable page numbers to any PDF file online for free. Choose position, format (1, Page 1 of N), start number, font size, and color.",
    h1: "Add Page Numbers to PDF",
    subtitle: "Stamp crisp vector page numbers in headers or footers with full typography and placement control.",
    steps: [
      "Upload the PDF document you want to number.",
      "Select position (6 header/footer placements), format (e.g., Page 1 of 10), starting number, and optional skip-first-page cover setting.",
      "Customize font size, text color, and edge margin.",
      "Click Add Page Numbers & Download.",
    ],
    features: [
      "6 header and footer alignment positions",
      "Multiple numbering templates (1, 1 / N, Page 1, Page 1 of N)",
      "Option to skip cover page and customize starting page number",
    ],
    faqs: [
      {
        question: "Can I skip numbering the cover page?",
        answer: "Yes. Toggle 'Skip first page' so page numbering begins cleanly on page 2.",
      },
    ],
    relatedSlugs: ["add-watermark", "pdf-editor", "merge-pdf", "pdf-maker"],
    keywords: [
      "add page numbers to pdf",
      "number pdf pages online",
      "pdf page numbering tool",
      "insert page numbers in pdf",
    ],
  },
  {
    slug: "add-watermark",
    name: "Add Watermark",
    shortDescription: "Stamp text or logo watermarks across PDF pages with opacity, rotation, and tiling.",
    category: "pdf-editor",
    icon: "Stamp",
    color: "bg-fuchsia-600/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-600/25",
    seoTitle: "Add Watermark to PDF Online Free — Text & Logo PDF Watermarking",
    seoDescription: "Protect and brand your PDFs with custom text or PNG logo watermarks. Control opacity, angle, font size, color, and diagonal tiling.",
    h1: "Add Watermark to PDF",
    subtitle: "Apply custom text or logo watermarks across every page with full control over opacity, angle, and layout.",
    steps: [
      "Upload your PDF document.",
      "Choose Text Watermark or Image/Logo Watermark and customize text, color, opacity, scale, and rotation.",
      "Select single-center placement or repeated tiled watermark pattern.",
      "Click Apply Watermark & Download.",
    ],
    features: [
      "Supports both vector text watermarks and transparent PNG/JPG logo watermarks",
      "Diagonal, horizontal, or custom angle rotation with opacity slider",
      "Optional tiled grid mode for confidential document protection",
    ],
    faqs: [
      {
        question: "Can I upload a transparent PNG logo as a watermark?",
        answer: "Yes. Switch to the Image Watermark tab, upload your PNG logo, and adjust scale and opacity.",
      },
    ],
    relatedSlugs: ["protect-pdf", "add-page-numbers", "pdf-editor", "compress-pdf"],
    keywords: [
      "add watermark to pdf",
      "watermark pdf online free",
      "stamp pdf",
      "logo watermark on pdf",
      "confidential watermark pdf",
    ],
  },
  {
    slug: "compress-pdf",
    name: "Compress PDF to Exact Size",
    shortDescription: "Reduce any PDF to your exact desired KB or MB target size (e.g., 1 MB → 50 KB, 100 KB, 200 KB).",
    category: "pdf-organizer",
    icon: "Minimize2",
    color: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/25",
    popular: true,
    badge: "Exact KB",
    seoTitle: "Compress PDF to 50KB, 100KB, 200KB Online Free — Exact Size PDF Compressor",
    seoDescription: "Compress PDF to exact KB or MB size online free with ShashDoc. Reduce 1 MB PDF to 50 KB, 100 KB, 200 KB, or any custom target size with adaptive quality tuning.",
    h1: "Compress PDF to Exact Target Size",
    subtitle: "Enter your exact desired size in KB or MB (such as 50 KB, 100 KB, or 200 KB) and ShashDoc automatically tunes compression to hit your target.",
    steps: [
      "Upload your PDF document to inspect its original size and page count.",
      "Enter your exact desired target size in KB or MB—or click a quick preset like 50 KB, 100 KB, 200 KB, or 500 KB.",
      "Optionally enable Grayscale optimization when compressing large scans to ultra-small sizes.",
      "Click Compress to Target Size and download your optimized PDF immediately.",
    ],
    features: [
      "Adaptive binary-search compression engineered to hit exact KB / MB targets",
      "One-click presets for common form limits (20 KB, 50 KB, 100 KB, 200 KB, 500 KB, 1 MB)",
      "Optional grayscale mode for ultra-tight government, exam, and portal upload limits",
      "100% private client-side processing with honest before/after size readouts",
    ],
    faqs: [
      {
        question: "Can I really compress a 1 MB PDF down to 50 KB?",
        answer: "Yes! Enter 50 and select KB. ShashDoc adaptively tunes page resolution and JPEG compression (and optionally grayscale) using binary search to get your PDF cleanly under 50 KB while maximizing readability.",
      },
      {
        question: "What if my PDF is already smaller than the target size?",
        answer: "ShashDoc runs lossless structural optimization and ensures your output is never inflated beyond your original file.",
      },
    ],
    relatedSlugs: ["image-compressor", "merge-pdf", "pdf-to-jpg", "protect-pdf"],
    keywords: [
      "compress pdf",
      "compress pdf to 50kb",
      "compress pdf to 100kb",
      "compress pdf to 200kb",
      "reduce pdf size in kb",
      "pdf compressor online free",
      "pdf size reducer",
      "shrink pdf to exact size",
      "1mb pdf to 50kb",
    ],
  },

  // 3. PDF CONVERTER
  {
    slug: "pdf-to-word",
    name: "PDF to Word Converter",
    shortDescription: "Convert PDF documents into editable Microsoft Word (.docx) files preserving paragraphs and headings.",
    category: "pdf-converter",
    icon: "FileText",
    color: "bg-blue-600/10 text-blue-700 dark:text-blue-300 border-blue-600/25",
    popular: true,
    seoTitle: "PDF to Word Converter Free Online — Convert PDF to Editable DOCX",
    seoDescription: "Free online PDF to Word converter (convertor) by ShashDoc. Convert PDF to editable Microsoft Word (.docx) documents while preserving headings, paragraphs, and page breaks.",
    h1: "PDF to Word Converter (DOCX)",
    subtitle: "Extract structured text, headings, and layout from PDF documents into real editable .docx files.",
    steps: [
      "Drop your PDF document into the uploader.",
      "Choose Structured Editable Text or Visual Page Snapshots mode.",
      "Click Convert to Word to generate a valid Microsoft Word .docx file.",
      "Download your .docx file and open it in Word, Google Docs, or LibreOffice.",
    ],
    features: [
      "Generates genuine OpenXML (.docx) documents compatible with Word & Google Docs",
      "Detects headings, paragraph spacing, and page breaks from PDF typography",
      "Optional visual page-snapshot mode for complex graphical PDFs",
    ],
    faqs: [
      {
        question: "Can I edit the resulting Word file in Microsoft Word and Google Docs?",
        answer: "Yes. The output is a standard .docx file compatible with Microsoft Word, Google Docs, Apple Pages, and LibreOffice Writer.",
      },
      {
        question: "What if my PDF is a scanned image?",
        answer: "For scanned PDFs without selectable text, run our OCR: Scanned PDF to Searchable PDF tool first or enable Visual Page Snapshots mode.",
      },
    ],
    relatedSlugs: ["word-to-pdf", "pdf-to-excel", "pdf-to-powerpoint", "ocr-pdf"],
    keywords: [
      "pdf to word",
      "pdf to word converter",
      "pdf to word convertor",
      "convert pdf to word free",
      "pdf to docx online",
      "editable word from pdf",
      "pdf to doc converter online",
    ],
  },
  {
    slug: "word-to-pdf",
    name: "Word to PDF Converter",
    shortDescription: "Convert Word (.docx) documents into clean, print-ready PDF files with formatting preserved.",
    category: "pdf-converter",
    icon: "FileCheck2",
    color: "bg-blue-700/10 text-blue-800 dark:text-blue-300 border-blue-700/25",
    popular: true,
    seoTitle: "Word to PDF Converter Online Free — Convert DOCX to PDF Instantly",
    seoDescription: "Convert Microsoft Word (.docx) files into polished, shareable PDF documents online for free. Keeps headings, tables, bullet lists, and embedded images intact.",
    h1: "Word to PDF Converter",
    subtitle: "Convert .docx documents into clean, consistently formatted PDF files ready to print or share.",
    steps: [
      "Upload your .docx Word file.",
      "Preview the formatted document and select page size (A4 or Letter) and orientation.",
      "Click Convert Word to PDF to generate crisp paginated output.",
      "Download your finished PDF immediately.",
    ],
    features: [
      "Preserves headings, bold/italic formatting, bullet lists, tables, and embedded images",
      "Live formatted document preview before downloading",
      "Uses LibreOffice backend when available, with seamless browser-side fallback",
    ],
    faqs: [
      {
        question: "Which Word formats are supported?",
        answer: "Modern Microsoft Word .docx files are supported natively in the browser, and legacy .doc files are supported when the LibreOffice worker is configured.",
      },
    ],
    relatedSlugs: ["pdf-to-word", "excel-to-pdf", "powerpoint-to-pdf", "html-to-pdf"],
    keywords: [
      "word to pdf",
      "word to pdf converter",
      "word to pdf convertor",
      "docx to pdf online free",
      "convert word document to pdf",
    ],
  },
  {
    slug: "pdf-to-excel",
    name: "PDF to Excel Converter",
    shortDescription: "Extract tabular data from PDF pages into structured Microsoft Excel (.xlsx) spreadsheets.",
    category: "pdf-converter",
    icon: "Table",
    color: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/25",
    popular: true,
    seoTitle: "PDF to Excel Converter Online Free — Extract PDF Tables to XLSX",
    seoDescription: "Convert PDF tables, invoices, and reports into clean Microsoft Excel (.xlsx) spreadsheets online for free. Automatically aligns rows and columns per page.",
    h1: "PDF to Excel Converter (XLSX)",
    subtitle: "Detect rows and columns in PDF documents and export structured .xlsx workbooks.",
    steps: [
      "Upload a PDF containing tables, invoices, or structured data.",
      "Choose whether to put each PDF page on its own worksheet or combine into one sheet.",
      "Click Convert to Excel to analyze coordinates and build the .xlsx workbook.",
      "Preview extracted rows and download your Excel spreadsheet.",
    ],
    features: [
      "Coordinate-based row and column clustering for accurate table alignment",
      "Supports single combined sheet or one sheet per PDF page",
      "Instant table preview before downloading .xlsx",
    ],
    faqs: [
      {
        question: "Does it open in Excel and Google Sheets?",
        answer: "Yes. It exports standard .xlsx workbooks compatible with Microsoft Excel, Google Sheets, and LibreOffice Calc.",
      },
    ],
    relatedSlugs: ["excel-to-pdf", "pdf-to-word", "pdf-to-powerpoint", "ocr"],
    keywords: [
      "pdf to excel",
      "pdf to excel converter",
      "pdf to excel convertor",
      "pdf to xlsx online free",
      "extract table from pdf to excel",
    ],
  },
  {
    slug: "excel-to-pdf",
    name: "Excel to PDF Converter",
    shortDescription: "Convert Excel (.xlsx, .xls, .csv) spreadsheets into cleanly formatted multi-page PDF tables.",
    category: "pdf-converter",
    icon: "FileSpreadsheet",
    color: "bg-green-600/10 text-green-700 dark:text-green-300 border-green-600/25",
    seoTitle: "Excel to PDF Converter Online Free — Convert XLSX, XLS & CSV to PDF",
    seoDescription: "Convert Excel spreadsheets (.xlsx, .xls, .csv) into crisp landscape or portrait PDF tables with automatic headers and pagination.",
    h1: "Excel to PDF Converter",
    subtitle: "Turn spreadsheets and CSV data into clean, paginated PDF tables ready for reporting.",
    steps: [
      "Upload an .xlsx, .xls, or .csv spreadsheet file.",
      "Choose page orientation (Landscape recommended for wide sheets) and select sheets to include.",
      "Click Convert Spreadsheet to PDF to generate crisp vector tables.",
      "Download your formatted PDF report.",
    ],
    features: [
      "Supports multi-sheet workbooks (.xlsx, .xls) and CSV files",
      "Clean alternating row shading, auto-fitted columns, and repeating headers",
      "Portrait or Landscape orientation selector",
    ],
    faqs: [
      {
        question: "Are all worksheets included in the PDF?",
        answer: "Yes. Every non-empty sheet is rendered with its sheet title header, and you can toggle individual sheets before exporting.",
      },
    ],
    relatedSlugs: ["pdf-to-excel", "word-to-pdf", "powerpoint-to-pdf", "pdf-maker"],
    keywords: [
      "excel to pdf",
      "excel to pdf converter",
      "xlsx to pdf online free",
      "csv to pdf converter",
      "spreadsheet to pdf",
    ],
  },
  {
    slug: "pdf-to-powerpoint",
    name: "PDF to PowerPoint",
    shortDescription: "Transform PDF pages into editable PowerPoint (.pptx) presentation slides.",
    category: "pdf-converter",
    icon: "Presentation",
    color: "bg-orange-600/10 text-orange-700 dark:text-orange-300 border-orange-600/25",
    seoTitle: "PDF to PowerPoint Converter Online Free — Convert PDF to PPTX Slides",
    seoDescription: "Convert PDF pages into Microsoft PowerPoint (.pptx) presentations online for free. Choose high-fidelity slide visuals or editable text slides.",
    h1: "PDF to PowerPoint Converter (PPTX)",
    subtitle: "Turn PDF slide decks and documents into real PowerPoint .pptx presentations.",
    steps: [
      "Upload your PDF file.",
      "Choose High-Fidelity Slides or Editable Text Slides.",
      "Click Convert to PowerPoint to assemble your .pptx presentation.",
      "Download and present in PowerPoint, Keynote, or Google Slides.",
    ],
    features: [
      "Automatic 16:9 widescreen slide sizing",
      "Choice between high-resolution visual slides or editable text boxes",
      "Generates standard .pptx files natively in browser",
    ],
    faqs: [
      {
        question: "Which mode preserves complex slide graphics best?",
        answer: "High-Fidelity Slides renders each PDF page crisply at high DPI so charts, backgrounds, and typography look identical to the original PDF.",
      },
    ],
    relatedSlugs: ["powerpoint-to-pdf", "pdf-to-word", "pdf-to-jpg", "pdf-to-png"],
    keywords: [
      "pdf to powerpoint",
      "pdf to ppt converter",
      "pdf to pptx online free",
      "convert pdf to slides",
    ],
  },
  {
    slug: "powerpoint-to-pdf",
    name: "PowerPoint to PDF",
    shortDescription: "Convert PowerPoint (.pptx) decks into crisp, portable PDF handouts.",
    category: "pdf-converter",
    icon: "MonitorPlay",
    color: "bg-amber-700/10 text-amber-800 dark:text-amber-300 border-amber-700/25",
    seoTitle: "PowerPoint to PDF Converter Online Free — Convert PPTX to PDF",
    seoDescription: "Convert PowerPoint (.pptx) presentations into clean widescreen PDF slides ready for sharing and printing.",
    h1: "PowerPoint to PDF Converter",
    subtitle: "Export .pptx presentations into universal, crisp PDF slide decks.",
    steps: [
      "Upload your .pptx presentation file.",
      "Click Convert PowerPoint to PDF to generate a matching widescreen PDF.",
      "Download your shareable PDF slide deck.",
    ],
    features: [
      "Parses OpenXML slide text frames, titles, bullets, and embedded slide images",
      "Uses LibreOffice backend when available, with reliable client-side PPTX renderer fallback",
      "Maintains 16:9 widescreen slide aspect ratios cleanly",
    ],
    faqs: [
      {
        question: "Does it support embedded images in slides?",
        answer: "Yes. Both slide text content and embedded PNG/JPEG slide media are extracted and positioned on the corresponding PDF pages.",
      },
    ],
    relatedSlugs: ["pdf-to-powerpoint", "word-to-pdf", "excel-to-pdf", "compress-pdf"],
    keywords: [
      "powerpoint to pdf",
      "ppt to pdf converter",
      "pptx to pdf online free",
      "slides to pdf",
    ],
  },
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    shortDescription: "Render PDF pages as crisp high-resolution JPG images individually or as a ZIP archive.",
    category: "pdf-converter",
    icon: "Image",
    color: "bg-pink-600/10 text-pink-700 dark:text-pink-300 border-pink-600/25",
    popular: true,
    seoTitle: "PDF to JPG Converter Online Free — High-DPI PDF to Image",
    seoDescription: "Convert every page of a PDF into high-quality JPG images online free. Pick 72, 150, or 300 DPI resolution, preview pages, and download as JPG or ZIP.",
    h1: "PDF to JPG Converter",
    subtitle: "Export PDF pages as sharp JPG images with customizable DPI resolution and quality.",
    steps: [
      "Upload your PDF file.",
      "Choose output resolution (72, 150, or 300 DPI) and JPEG quality.",
      "Click Convert PDF to JPG to render each page.",
      "Download individual JPG images or grab all pages in one ZIP archive.",
    ],
    features: [
      "Selectable 72, 150, and 300 DPI rendering",
      "Individual page download plus one-click Download All (ZIP)",
      "Visual gallery preview of every rendered page",
    ],
    faqs: [
      {
        question: "What DPI should I choose?",
        answer: "150 DPI is ideal for web sharing and presentations, while 300 DPI provides print-ready sharpness.",
      },
    ],
    relatedSlugs: ["pdf-to-png", "jpg-to-pdf", "extract-images-from-pdf", "compress-pdf"],
    keywords: [
      "pdf to jpg",
      "pdf to jpg converter",
      "pdf to jpeg online free",
      "convert pdf to image",
      "pdf pages to jpg",
    ],
  },
  {
    slug: "pdf-to-png",
    name: "PDF to PNG",
    shortDescription: "Convert PDF pages into lossless, ultra-sharp PNG images with crisp text clarity.",
    category: "pdf-converter",
    icon: "ImagePlus",
    color: "bg-rose-600/10 text-rose-700 dark:text-rose-300 border-rose-600/25",
    seoTitle: "PDF to PNG Converter Online Free — Lossless PDF Page Images",
    seoDescription: "Convert PDF documents into lossless PNG images with selectable DPI resolution up to 300 DPI. Ideal for diagrams, UI mockups, and crisp typography.",
    h1: "PDF to PNG Converter",
    subtitle: "Render PDF pages as crisp, lossless PNG graphics with zero JPEG compression artifacts.",
    steps: [
      "Upload your PDF file.",
      "Select desired resolution (72, 150, or 300 DPI).",
      "Click Convert PDF to PNG to render lossless page images.",
      "Download individual PNGs or a complete ZIP archive.",
    ],
    features: [
      "Lossless PNG output preserves sharp text and vector diagrams",
      "High-DPI rendering up to 300 DPI",
      "Batch ZIP export for multi-page PDFs",
    ],
    faqs: [
      {
        question: "When should I use PNG instead of JPG?",
        answer: "Use PNG for documents with sharp text, diagrams, line art, or screenshots where compression artifacts would be noticeable.",
      },
    ],
    relatedSlugs: ["pdf-to-jpg", "png-to-pdf", "extract-images-from-pdf", "png-to-jpg"],
    keywords: [
      "pdf to png",
      "pdf to png converter online free",
      "convert pdf to png high quality",
      "lossless pdf image",
    ],
  },
  {
    slug: "jpg-to-pdf",
    name: "JPG to PDF",
    shortDescription: "Combine one or more JPG photos into a polished PDF with custom page sizes and margins.",
    category: "pdf-converter",
    icon: "FileImage",
    color: "bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border-indigo-600/25",
    popular: true,
    seoTitle: "JPG to PDF Converter Online Free — Combine Photos into One PDF",
    seoDescription: "Convert JPG and JPEG images to a single PDF document online free. Reorder images, choose A4, Letter, or Fit-to-Image sizing, set margins, and download.",
    h1: "JPG to PDF Converter",
    subtitle: "Turn single or multiple JPG images into a clean, print-ready PDF document in seconds.",
    steps: [
      "Drag and drop one or more JPG/JPEG images.",
      "Reorder images and configure page size (A4, Letter, A3, or Fit to Image), orientation, and margin.",
      "Click Create PDF to embed your images cleanly.",
      "Download your finished PDF.",
    ],
    features: [
      "Supports batch image uploads with reordering",
      "Fit-to-Image or standardized A4 / Letter / A3 paper layouts",
      "Adjustable margins and portrait/landscape orientation",
    ],
    faqs: [
      {
        question: "Can I combine 20+ JPG photos into one PDF?",
        answer: "Yes. Upload multiple JPGs at once, arrange their order, and ShashDoc places each photo cleanly on its own page.",
      },
    ],
    relatedSlugs: ["png-to-pdf", "image-to-pdf", "pdf-to-jpg", "pdf-maker"],
    keywords: [
      "jpg to pdf",
      "jpg to pdf converter",
      "jpeg to pdf online free",
      "photo to pdf converter",
      "combine jpg to pdf",
    ],
  },
  {
    slug: "png-to-pdf",
    name: "PNG to PDF",
    shortDescription: "Convert PNG graphics and screenshots into sharp multi-page PDF documents.",
    category: "pdf-converter",
    icon: "Images",
    color: "bg-cyan-600/10 text-cyan-700 dark:text-cyan-300 border-cyan-600/25",
    seoTitle: "PNG to PDF Converter Online Free — Combine PNGs & Screenshots into PDF",
    seoDescription: "Convert PNG images and screenshots into a single high-resolution PDF file online free with custom page sizes, orientation, and margins.",
    h1: "PNG to PDF Converter",
    subtitle: "Combine lossless PNG images and screenshots into one cleanly formatted PDF.",
    steps: [
      "Upload one or multiple PNG files.",
      "Arrange page order and pick page size, orientation, and margins.",
      "Click Create PDF.",
      "Download your crisp PDF document.",
    ],
    features: [
      "Embeds PNG images natively without unnecessary lossy re-encoding",
      "Batch upload and reordering",
      "Supports Fit-to-Image, A4, A3, and US Letter layouts",
    ],
    faqs: [
      {
        question: "What happens to transparent areas in PNGs?",
        answer: "Transparent backgrounds are cleanly composited onto the white PDF page background.",
      },
    ],
    relatedSlugs: ["jpg-to-pdf", "image-to-pdf", "pdf-to-png", "png-to-jpg"],
    keywords: [
      "png to pdf",
      "png to pdf converter online free",
      "convert screenshots to pdf",
      "combine png to pdf",
    ],
  },

  // 4. PDF MAKER
  {
    slug: "pdf-maker",
    name: "PDF Maker Workspace",
    shortDescription: "Create multi-page PDFs from scratch using text, images, uploaded PDFs, and custom page layouts.",
    category: "pdf-maker",
    icon: "FilePlus2",
    color: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/25",
    popular: true,
    badge: "Creator",
    seoTitle: "PDF Maker Online Free — Create Custom Multi-Page PDFs from Text & Images",
    seoDescription: "Free online PDF Maker by ShashDoc. Create custom multi-page PDF documents from images, formatted text, and uploaded PDFs with A4/A3/Letter/custom page sizes, margins, and live preview.",
    h1: "PDF Maker Online Free",
    subtitle: "Design and assemble custom multi-page PDFs from text, images, and existing documents.",
    steps: [
      "Configure document setup: page size (A4, A3, Letter, or Custom), orientation, margins, and background color.",
      "Add pages using formatted text blocks, uploaded images with alignment controls, or pages imported from existing PDFs.",
      "Reorder, duplicate, or preview every page live in the document canvas.",
      "Click Generate & Download PDF to export your finished document.",
    ],
    features: [
      "A4, A3, Letter, and custom width/height dimensions in millimeters",
      "Portrait and landscape orientation with adjustable margins and page backgrounds",
      "Mix text pages, image pages, and imported PDF pages in a single document",
      "Live interactive page preview before exporting",
    ],
    faqs: [
      {
        question: "Can I combine formatted text pages with image pages and existing PDFs?",
        answer: "Yes. Each page in PDF Maker can be a formatted text layout, an image layout, or an imported PDF file.",
      },
    ],
    relatedSlugs: ["pdf-editor", "html-to-pdf", "text-to-pdf", "image-to-pdf"],
    keywords: [
      "pdf maker",
      "create pdf online free",
      "pdf creator",
      "make pdf from images and text",
      "custom pdf builder",
    ],
  },
  {
    slug: "html-to-pdf",
    name: "HTML to PDF",
    shortDescription: "Convert HTML files or custom HTML/CSS markup into crisp multi-page PDFs.",
    category: "pdf-maker",
    icon: "Code2",
    color: "bg-teal-600/10 text-teal-700 dark:text-teal-300 border-teal-600/25",
    seoTitle: "HTML to PDF Converter Online Free — Render HTML & CSS to PDF",
    seoDescription: "Convert .html files or pasted HTML/CSS code into clean, paginated PDF documents online free with live preview and page size options.",
    h1: "HTML to PDF Converter",
    subtitle: "Paste HTML/CSS or upload an .html file, preview the layout live, and export to PDF.",
    steps: [
      "Paste HTML markup into the code editor or upload an .html file.",
      "Check the live visual preview and configure page size (A4/Letter), orientation, and margins.",
      "Click Convert HTML to PDF to render the document cleanly across pages.",
      "Download your generated PDF.",
    ],
    features: [
      "Live HTML preview with built-in clean invoice/report starter templates",
      "Supports inline CSS, tables, headings, and typography",
      "Automatic multi-page pagination with clean margins",
    ],
    faqs: [
      {
        question: "Can I include CSS styles in my HTML?",
        answer: "Yes. Both inline style attributes and <style> blocks are applied cleanly during rendering.",
      },
    ],
    relatedSlugs: ["text-to-pdf", "pdf-maker", "word-to-pdf", "pdf-editor"],
    keywords: [
      "html to pdf",
      "html to pdf converter online free",
      "convert html code to pdf",
      "webpage markup to pdf",
    ],
  },
  {
    slug: "text-to-pdf",
    name: "Text to PDF",
    shortDescription: "Transform plain text or .txt files into cleanly typeset vector PDF documents.",
    category: "pdf-maker",
    icon: "AlignLeft",
    color: "bg-slate-600/10 text-slate-800 dark:text-slate-300 border-slate-600/25",
    seoTitle: "Text to PDF Converter Online Free — Convert TXT & Notes to Clean PDF",
    seoDescription: "Convert plain text or .txt/.md files into crisp vector PDF documents with selectable font family, size, margins, and automatic pagination.",
    h1: "Text to PDF Converter",
    subtitle: "Turn notes, code, or .txt files into crisp, selectable vector PDF documents.",
    steps: [
      "Type or paste text directly, or upload a .txt / .md file.",
      "Customize font family (Helvetica, Times, Courier), font size, line height, page size, and margins.",
      "Optionally enable document title header and automatic page numbers.",
      "Click Convert Text to PDF and download instantly.",
    ],
    features: [
      "Pure vector PDF text that stays sharp at any zoom level",
      "Automatic word wrapping and multi-page pagination",
      "Supports Helvetica, Times Roman, and Courier monospace fonts",
    ],
    faqs: [
      {
        question: "Is the text selectable and searchable in the output PDF?",
        answer: "Yes. Text is written directly as native PDF vector text streams so it can be copied, searched, and printed cleanly.",
      },
    ],
    relatedSlugs: ["html-to-pdf", "pdf-maker", "word-to-pdf", "add-page-numbers"],
    keywords: [
      "text to pdf",
      "txt to pdf converter",
      "convert text to pdf online free",
      "notes to pdf",
    ],
  },

  // 5. IMAGE TOOLS
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    shortDescription: "Convert JPG, PNG, and WebP images into one customizable multi-page PDF document.",
    category: "image-tools",
    icon: "ImageDown",
    color: "bg-amber-600/10 text-amber-800 dark:text-amber-300 border-amber-600/25",
    popular: true,
    seoTitle: "Image to PDF Converter Online Free — JPG, PNG & WebP to PDF",
    seoDescription: "Combine JPG, PNG, and WebP images into one professional PDF file online free. Reorder images, choose A4/Letter/Fit sizing and margins, and download.",
    h1: "Image to PDF Converter",
    subtitle: "Combine JPG, PNG, and WebP images into a single cleanly formatted PDF document.",
    steps: [
      "Drag and drop JPG, PNG, or WebP images into the uploader.",
      "Reorder images and pick page size, orientation, and margin.",
      "Click Create PDF to build your document.",
      "Download your multi-page PDF.",
    ],
    features: [
      "Mix JPG, PNG, and WebP images in a single PDF",
      "Fit-to-Image, A4, A3, and US Letter sizing options",
      "Fast multi-image ordering",
    ],
    faqs: [
      {
        question: "Can I mix PNG, JPG, and WebP images together?",
        answer: "Yes. WebP images are automatically decoded and embedded alongside JPG and PNG files seamlessly.",
      },
    ],
    relatedSlugs: ["jpg-to-pdf", "png-to-pdf", "image-compressor", "pdf-maker"],
    keywords: [
      "image to pdf",
      "image to pdf converter",
      "images to pdf online free",
      "webp to pdf",
      "pictures to pdf",
    ],
  },
  {
    slug: "image-compressor",
    name: "Image Compressor to Exact Size",
    shortDescription: "Compress JPG, PNG, and WebP photos to an exact KB or MB size (20 KB, 50 KB, 100 KB, custom).",
    category: "image-tools",
    icon: "Shrink",
    color: "bg-orange-600/10 text-orange-700 dark:text-orange-300 border-orange-600/25",
    popular: true,
    badge: "Exact KB",
    seoTitle: "Compress Image to 20KB, 50KB, 100KB Online Free — Exact Size Photo Compressor",
    seoDescription: "Compress JPG, PNG, and WebP images to an exact KB or MB target size online free. Hit 20 KB, 50 KB, 100 KB, or any custom size for forms, passports, and web uploads.",
    h1: "Compress Image to Exact KB Size",
    subtitle: "Type your exact desired image size in KB or MB (like 20 KB or 50 KB) and ShashDoc tunes quality & dimensions to match it.",
    steps: [
      "Upload one or more JPG, PNG, or WebP images.",
      "Enter your exact target size in KB or MB (or click 10 KB, 20 KB, 50 KB, 100 KB, 200 KB presets).",
      "Click Compress Images to run adaptive target-size compression locally.",
      "Verify the exact output KB size and download individually or as a ZIP.",
    ],
    features: [
      "Exact Target Size (KB / MB) binary-search engine plus optional Manual Quality mode",
      "One-click presets for passport photos, exam forms, and web thumbnails (10 KB – 500 KB)",
      "Automatically scales dimensions only if needed to meet ultra-small KB budgets",
      "Batch compression with individual and ZIP downloads",
    ],
    faqs: [
      {
        question: "Can I compress a 3 MB phone photo down to 50 KB or 20 KB?",
        answer: "Yes! Enter 50 KB (or 20 KB). ShashDoc binary-searches JPEG/WebP quality and smoothly adjusts resolution if needed so the exported photo fits cleanly under your exact KB limit.",
      },
      {
        question: "Does compression work offline in my browser?",
        answer: "Yes. Image compression uses your browser's native Canvas encoding engine with zero server uploads.",
      },
    ],
    relatedSlugs: ["compress-pdf", "image-resizer", "webp-converter", "image-to-pdf"],
    keywords: [
      "image compressor",
      "compress image to 50kb",
      "compress image to 20kb",
      "compress jpeg to 50kb",
      "reduce photo size in kb",
      "photo size reducer online free",
      "passport photo compressor",
    ],
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    shortDescription: "Resize images by exact pixels or percentage while optionally locking aspect ratio.",
    category: "image-tools",
    icon: "Maximize2",
    color: "bg-yellow-600/10 text-yellow-800 dark:text-yellow-300 border-yellow-600/25",
    seoTitle: "Image Resizer Online Free — Resize Photos by Exact Pixels or Percent",
    seoDescription: "Resize JPG, PNG, and WebP images to exact pixel dimensions or percentage presets while maintaining aspect ratio. Supports batch resizing.",
    h1: "Image Resizer Online",
    subtitle: "Change image dimensions accurately by pixels or percentage with aspect-ratio lock.",
    steps: [
      "Upload one or more images to inspect their original pixel dimensions.",
      "Enter target width/height (with optional aspect lock) or pick a percentage preset.",
      "Click Process Images to generate high-quality resampled outputs.",
      "Download resized images individually or as a ZIP.",
    ],
    features: [
      "Exact pixel resizing and quick percentage presets (25%, 50%, 75%, 150%)",
      "Aspect ratio lock prevents accidental stretching",
      "Supports batch resizing of multiple images",
    ],
    faqs: [
      {
        question: "Can I resize multiple images at the same time?",
        answer: "Yes. Upload multiple photos, choose a target width or percentage scale, and download all resized images in a ZIP.",
      },
    ],
    relatedSlugs: ["image-cropper", "image-compressor", "webp-converter", "image-to-pdf"],
    keywords: [
      "image resizer",
      "resize image online free",
      "change photo dimensions",
      "photo resizer in pixels",
    ],
  },
  {
    slug: "image-cropper",
    name: "Image Cropper",
    shortDescription: "Visually crop, rotate, and flip images with aspect-ratio presets and instant export.",
    category: "image-tools",
    icon: "Crop",
    color: "bg-lime-600/10 text-lime-800 dark:text-lime-300 border-lime-600/25",
    seoTitle: "Image Cropper Online Free — Crop, Rotate & Flip Photos Visually",
    seoDescription: "Crop images visually with interactive handles and aspect ratio presets (1:1, 16:9, 4:3, 3:2, Free). Rotate, flip, and download in PNG, JPG, or WebP.",
    h1: "Image Cropper Online",
    subtitle: "Frame the exact portion of your image with interactive crop handles, aspect ratios, and rotation.",
    steps: [
      "Upload any JPG, PNG, or WebP image.",
      "Drag the interactive crop box or choose an aspect ratio preset (Free, 1:1, 16:9, 4:3, 3:2).",
      "Optionally rotate 90° or flip horizontally/vertically.",
      "Click Crop & Download Image.",
    ],
    features: [
      "Interactive visual crop frame with live pixel dimensions",
      "Aspect ratio presets for avatars, thumbnails, and banners",
      "Rotate and flip controls plus output format selector",
    ],
    faqs: [
      {
        question: "Does cropping reduce quality of the kept region?",
        answer: "No. Cropping extracts exact pixels from the full-resolution source image.",
      },
    ],
    relatedSlugs: ["image-resizer", "image-compressor", "png-to-jpg", "pdf-editor"],
    keywords: [
      "image cropper",
      "crop image online free",
      "crop photo online",
      "square photo cropper",
    ],
  },
  {
    slug: "png-to-jpg",
    name: "PNG to JPG",
    shortDescription: "Convert PNG images to lightweight JPG files with customizable background fill and quality.",
    category: "image-tools",
    icon: "RefreshCw",
    color: "bg-sky-600/10 text-sky-700 dark:text-sky-300 border-sky-600/25",
    seoTitle: "PNG to JPG Converter Online Free — Fast Batch Image Conversion",
    seoDescription: "Convert PNG images to JPG format quickly in your browser. Choose background color for transparent PNGs, adjust JPEG quality, and download as ZIP.",
    h1: "PNG to JPG Converter",
    subtitle: "Convert PNG graphics to smaller, universally supported JPG images with custom transparency fill.",
    steps: [
      "Upload one or more PNG images.",
      "Pick a background fill color (default white) for transparent areas and set JPEG quality.",
      "Click Process Images.",
      "Download converted JPG files or a ZIP archive.",
    ],
    features: [
      "Custom background fill color for transparent PNGs",
      "Quality slider for controlling file size",
      "Batch conversion with ZIP export",
    ],
    faqs: [
      {
        question: "Why do I pick a background color?",
        answer: "JPG does not support transparency, so choosing white (or any brand color) ensures clean edges without black artifacts.",
      },
    ],
    relatedSlugs: ["jpg-to-png", "webp-converter", "image-compressor", "jpg-to-pdf"],
    keywords: [
      "png to jpg",
      "png to jpg converter online free",
      "convert png to jpeg",
      "batch png to jpg",
    ],
  },
  {
    slug: "jpg-to-png",
    name: "JPG to PNG",
    shortDescription: "Convert JPG/JPEG photos into lossless PNG format with batch processing.",
    category: "image-tools",
    icon: "Repeat",
    color: "bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border-indigo-600/25",
    seoTitle: "JPG to PNG Converter Online Free — Lossless Photo Conversion",
    seoDescription: "Convert JPG and JPEG photos into lossless PNG images instantly in your browser with batch ZIP download support.",
    h1: "JPG to PNG Converter",
    subtitle: "Convert JPG photos to lossless PNG images ready for editing and design workflows.",
    steps: [
      "Drop one or more JPG/JPEG files into the uploader.",
      "Click Process Images to encode lossless PNG outputs.",
      "Download individual PNG images or all files as a ZIP.",
    ],
    features: [
      "Instant lossless PNG encoding in the browser",
      "Batch conversion with preview and size comparison",
      "Zero watermarks and zero uploads",
    ],
    faqs: [
      {
        question: "Are multiple JPG files supported at once?",
        answer: "Yes. Drop multiple JPG files and download all converted PNGs in a single ZIP archive.",
      },
    ],
    relatedSlugs: ["png-to-jpg", "webp-converter", "png-to-pdf", "image-cropper"],
    keywords: [
      "jpg to png",
      "jpg to png converter online free",
      "jpeg to png",
      "convert jpg to png",
    ],
  },
  {
    slug: "webp-converter",
    name: "WebP Converter",
    shortDescription: "Convert images to modern WebP format or convert WebP back into PNG and JPG.",
    category: "image-tools",
    icon: "Sparkles",
    color: "bg-cyan-600/10 text-cyan-700 dark:text-cyan-300 border-cyan-600/25",
    seoTitle: "WebP Converter Online Free — Convert WebP to PNG/JPG or Images to WebP",
    seoDescription: "Convert PNG and JPG images to lightweight WebP for faster web pages, or convert WebP files back to standard PNG and JPG formats.",
    h1: "WebP Image Converter",
    subtitle: "Two-way image conversion: optimize PNG/JPG into WebP or convert WebP into PNG/JPG.",
    steps: [
      "Upload JPG, PNG, or WebP images.",
      "Select your target format (WebP, PNG, or JPG) and quality level.",
      "Click Process Images to convert the batch locally.",
      "Download converted images individually or as a ZIP.",
    ],
    features: [
      "Bidirectional conversion: To WebP and From WebP",
      "Adjustable quality slider with size delta comparison",
      "Batch conversion with ZIP download",
    ],
    faqs: [
      {
        question: "How much smaller is WebP compared to PNG or JPG?",
        answer: "WebP typically reduces file sizes by 25–45% compared to equivalent JPG and PNG files while keeping crisp visual quality.",
      },
    ],
    relatedSlugs: ["image-compressor", "png-to-jpg", "jpg-to-png", "image-to-pdf"],
    keywords: [
      "webp converter",
      "webp to png",
      "webp to jpg",
      "png to webp",
      "jpg to webp online free",
    ],
  },
  {
    slug: "extract-images-from-pdf",
    name: "Extract Images from PDF",
    shortDescription: "Detect and extract embedded photos and graphics directly out of any PDF file.",
    category: "image-tools",
    icon: "FolderDown",
    color: "bg-violet-600/10 text-violet-700 dark:text-violet-300 border-violet-600/25",
    seoTitle: "Extract Images from PDF Online Free — Save Embedded PDF Photos",
    seoDescription: "Extract all embedded images and graphics from a PDF document at their original resolution. Preview every image and download individually or as a ZIP.",
    h1: "Extract Images from PDF",
    subtitle: "Scan any PDF document to recover embedded photos and graphics at full resolution.",
    steps: [
      "Upload a PDF file containing photos, logos, or diagrams.",
      "ShashDoc scans every page's PDF operator stream to extract embedded raster images.",
      "Preview every extracted image with its page number and pixel dimensions.",
      "Download individual PNG images or export every extracted image in a single ZIP.",
    ],
    features: [
      "Extracts genuine embedded image XObjects directly from PDF streams",
      "Shows page origin and pixel dimensions for each recovered asset",
      "One-click ZIP archive download for all extracted images",
    ],
    faqs: [
      {
        question: "What if a PDF contains only vector graphics or text?",
        answer: "If no embedded raster images exist, you can use PDF to PNG to render full pages as crisp lossless images.",
      },
    ],
    relatedSlugs: ["pdf-to-png", "pdf-to-jpg", "image-compressor", "pdf-editor"],
    keywords: [
      "extract images from pdf",
      "pdf image extractor online free",
      "get photos from pdf",
      "save pictures from pdf",
    ],
  },

  // 6. QR CODE GENERATOR
  {
    slug: "qr-code-generator",
    name: "QR Code Generator",
    shortDescription: "Generate custom styled QR codes for URLs, Wi-Fi, vCard, WhatsApp, email, and more with logos.",
    category: "qr-code",
    icon: "QrCode",
    color: "bg-cyan-600/10 text-cyan-700 dark:text-cyan-300 border-cyan-600/25",
    popular: true,
    badge: "Live Studio",
    seoTitle: "Free Custom QR Code Generator with Logo — PNG, SVG, PDF & Batch ZIP",
    seoDescription: "Create customized QR codes free with ShashDoc for URLs, Wi-Fi, vCard contacts, WhatsApp, Email, SMS, Phone, and Location. Add logos, colors, rounded dots, and download PNG, SVG, or PDF.",
    h1: "Free QR Code Generator",
    subtitle: "Design scannable, branded QR codes with custom logos, colors, styles, and batch generation.",
    steps: [
      "Select a QR type: Website URL, Text, Email, Phone, WhatsApp, Wi-Fi, Contact vCard, SMS, or Location.",
      "Enter your content and watch the live QR code preview update instantaneously.",
      "Customize foreground/background colors, rounded/dot styling, size, margin, error correction, and optional center logo.",
      "Download as high-res PNG, crisp vector SVG, or print-ready PDF—or switch to Batch mode for multiple QR codes.",
    ],
    features: [
      "Supports all 9 standard QR payload types (URL, Text, Email, Phone, WhatsApp, Wi-Fi, vCard, SMS, Geo)",
      "Custom center logo upload with automatic High error correction",
      "Classic square, rounded, and dot module styles with live preview",
      "Export in PNG, vector SVG, and PDF—plus Batch ZIP generator",
    ],
    faqs: [
      {
        question: "Do generated QR codes expire?",
        answer: "Never. All QR codes are static, standard-compliant codes that work forever with zero redirects or subscriptions.",
      },
      {
        question: "Will my QR code still scan if I add a center logo?",
        answer: "Yes. When you upload a logo, ShashDoc automatically enables High (H — 30%) error correction and pads the logo cleanly for reliable scanning.",
      },
    ],
    relatedSlugs: ["pdf-maker", "add-watermark", "image-to-pdf", "pdf-editor"],
    keywords: [
      "qr code generator",
      "free qr code generator with logo",
      "wifi qr code generator",
      "vcard qr code generator",
      "whatsapp qr code",
      "qr code svg png pdf",
    ],
  },

  // 7. DOCUMENT TOOLS
  {
    slug: "protect-pdf",
    name: "Protect PDF",
    shortDescription: "Encrypt PDF files with a strong user password and configurable print/copy permissions.",
    category: "document-tools",
    icon: "Lock",
    color: "bg-slate-600/10 text-slate-800 dark:text-slate-300 border-slate-600/25",
    popular: true,
    seoTitle: "Protect PDF with Password Online Free — Encrypt & Lock PDF Locally",
    seoDescription: "Lock and encrypt PDF documents with a password right in your browser using ShashDoc. Control printing, copying, and editing permissions with zero server uploads.",
    h1: "Protect PDF with Password",
    subtitle: "Encrypt sensitive PDF documents locally with password protection and granular permissions.",
    steps: [
      "Upload the PDF file you want to protect.",
      "Enter a strong password and configure permissions for printing, copying, and editing.",
      "Click Protect PDF & Download to encrypt the document locally in your browser.",
    ],
    features: [
      "Real standard PDF password encryption performed 100% locally",
      "Granular permission toggles for printing, text copying, and modification",
      "Password strength indicator and confirmation check",
    ],
    faqs: [
      {
        question: "Is my password sent to any server?",
        answer: "Never. Both the PDF file and your password stay strictly inside your browser memory during encryption.",
      },
      {
        question: "Can I recover the PDF if I forget the password?",
        answer: "No. Because ShashDoc uses genuine PDF encryption and never stores your password, make sure to save your password safely.",
      },
    ],
    relatedSlugs: ["unlock-pdf", "add-watermark", "compress-pdf", "merge-pdf"],
    keywords: [
      "protect pdf",
      "password protect pdf online free",
      "encrypt pdf",
      "lock pdf with password",
    ],
  },
  {
    slug: "unlock-pdf",
    name: "Unlock PDF",
    shortDescription: "Remove password restrictions from PDF files you are authorized to access.",
    category: "document-tools",
    icon: "Unlock",
    color: "bg-zinc-600/10 text-zinc-800 dark:text-zinc-300 border-zinc-600/25",
    seoTitle: "Unlock PDF Online Free — Remove Password from Authorized PDFs",
    seoDescription: "Decrypt and save an unlocked copy of a password-protected PDF when you have the authorized password. Runs 100% privately in your browser.",
    h1: "Unlock PDF",
    subtitle: "Enter the authorized password to decrypt your PDF and save an unrestricted copy.",
    steps: [
      "Upload the password-protected PDF file.",
      "Enter the document password that authorizes opening the file.",
      "Click Unlock PDF & Download to decrypt and save a clean unlocked PDF.",
    ],
    features: [
      "Decrypts authorized password-protected PDFs locally in your browser",
      "Removes open-password and owner copy/print restrictions",
      "Clear validation feedback if the entered password is incorrect",
    ],
    faqs: [
      {
        question: "Can this tool bypass encryption without the password?",
        answer: "For documents protected with a user open password, you must provide the authorized password to decrypt the file legally and accurately.",
      },
    ],
    relatedSlugs: ["protect-pdf", "pdf-editor", "merge-pdf", "compress-pdf"],
    keywords: [
      "unlock pdf",
      "remove pdf password online free",
      "decrypt pdf online",
      "pdf password remover",
    ],
  },

  // 8. OCR TOOLS
  {
    slug: "ocr",
    name: "Image Text Extractor (OCR)",
    shortDescription: "Extract editable text from photos, screenshots, and scans in 12+ languages instantly.",
    category: "ocr-tools",
    icon: "ScanText",
    color: "bg-fuchsia-600/10 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-600/25",
    popular: true,
    badge: "Multi-Language",
    seoTitle: "Image Text Extractor Online Free (OCR) — Extract Text from Image & Photo",
    seoDescription: "Free online Image Text Extractor (OCR) by ShashDoc. Extract editable text from JPG, PNG, WebP photos and screenshots in 12+ languages. Export to TXT or Word DOCX.",
    h1: "Image Text Extractor (Free Online OCR)",
    subtitle: "Extract clean, editable text from screenshots, photos, receipts, and scanned images in seconds.",
    steps: [
      "Upload an image (JPG, PNG, WebP) or screenshot containing printed text.",
      "Choose the document language (English, Hindi, Spanish, French, German, Chinese, Japanese, Arabic, and more).",
      "Click Extract Text (OCR) to run recognition inside a dedicated Web Worker.",
      "Copy the extracted text or download it as a .txt or Word .docx file.",
    ],
    features: [
      "Powered by Tesseract.js inside Web Workers so your browser stays fast",
      "Supports 12+ world languages including English and Hindi with confidence score",
      "One-click Copy, Download .txt, or Download .docx",
    ],
    faqs: [
      {
        question: "How accurate is this Image Text Extractor?",
        answer: "For clean printed documents, books, and screenshots at readable resolution, recognition accuracy regularly exceeds 95–99%.",
      },
      {
        question: "Can it extract text from screenshots and phone photos?",
        answer: "Yes! Upload any PNG, JPG, or WebP screenshot or camera photo and copy the extracted text in one click.",
      },
    ],
    relatedSlugs: ["ocr-pdf", "pdf-to-word", "image-cropper", "text-to-pdf"],
    keywords: [
      "image text extractor",
      "extract text from image",
      "image to text converter",
      "photo to text converter",
      "picture to text",
      "screenshot to text",
      "online ocr free",
      "jpg to text",
      "png to text",
    ],
  },
  {
    slug: "ocr-pdf",
    name: "OCR: Searchable PDF",
    shortDescription: "Convert scanned image-only PDFs into selectable, Ctrl+F searchable PDF documents.",
    category: "ocr-tools",
    icon: "FileSearch",
    color: "bg-pink-600/10 text-pink-700 dark:text-pink-300 border-pink-600/25",
    seoTitle: "OCR PDF Online Free — Convert Scanned PDF to Searchable PDF",
    seoDescription: "Make scanned PDFs searchable and selectable by embedding an invisible word-aligned OCR text layer directly over each page in your browser.",
    h1: "OCR: Scanned PDF to Searchable PDF",
    subtitle: "Add an invisible, accurately aligned text layer to scanned PDFs so you can select, copy, and search text.",
    steps: [
      "Upload your scanned or image-based PDF document.",
      "Select the language of the document text.",
      "Click Convert to Searchable PDF to run OCR page-by-page with live progress.",
      "Download your searchable PDF (and optionally copy or save the extracted plain text).",
    ],
    features: [
      "Preserves the exact visual appearance of the original scanned PDF",
      "Embeds word-aligned invisible text so Ctrl+F search and copy/paste work accurately",
      "Multi-language recognition running in a Web Worker",
    ],
    faqs: [
      {
        question: "Will OCR change how my scanned pages look?",
        answer: "No. The original scanned page visual remains identical while an invisible selectable text layer is placed precisely over every recognized word.",
      },
    ],
    relatedSlugs: ["ocr", "pdf-to-word", "compress-pdf", "pdf-editor"],
    keywords: [
      "ocr pdf",
      "ocr pdf online free",
      "scanned pdf to searchable pdf",
      "make pdf searchable",
      "extract text from scanned pdf",
    ],
  },
];

export const TOOL_MAP: Record<string, ToolDefinition> = Object.fromEntries(
  TOOLS.map((tool) => [tool.slug, tool])
);

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOL_MAP[slug];
}

export function getToolsByCategory(categoryId: ToolCategoryId): ToolDefinition[] {
  return TOOLS.filter((t) => t.category === categoryId);
}

export function getPopularTools(): ToolDefinition[] {
  return TOOLS.filter((t) => t.popular);
}
