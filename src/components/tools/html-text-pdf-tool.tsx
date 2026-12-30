"use client";

import * as React from "react";
import { Download, Loader2, Code2, AlignLeft } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Progress, Switch } from "@/components/ui/primitives";
import { renderHtmlStringToPdf, textToPdf, type HtmlPdfOptions } from "@/lib/pdf-converters";
import { downloadUint8Array, sanitizeFilename } from "@/lib/utils";

const SAMPLE_HTML = `<h1>Project Proposal</h1>
<p>Prepared with <strong>ShashDoc HTML to PDF</strong>. Edit this markup or upload an <code>.html</code> file.</p>
<h2>Deliverables</h2>
<table>
  <thead>
    <tr><th>Phase</th><th>Scope</th><th>Status</th></tr>
  </thead>
  <tbody>
    <tr><td>Phase 1</td><td>Design & Architecture</td><td>Completed</td></tr>
    <tr><td>Phase 2</td><td>Core PDF Workspace</td><td>In Production</td></tr>
    <tr><td>Phase 3</td><td>QA & Launch</td><td>Ready</td></tr>
  </tbody>
</table>
<p>Every heading, list, table, and inline CSS rule renders crisply into a paginated PDF document.</p>`;

export function HtmlToPdfTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [html, setHtml] = React.useState(SAMPLE_HTML);
  const [options, setOptions] = React.useState<HtmlPdfOptions>({
    pageSize: "a4",
    orientation: "portrait",
    marginMm: 15,
  });
  const [processing, setProcessing] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  const handleFileUpload = async (next: File[]) => {
    setFiles(next);
    if (next[0]) {
      const content = await next[0].text();
      setHtml(content);
      toast.success(`Loaded ${next[0].name}`);
    }
  };

  const handleConvert = async () => {
    if (!html.trim()) {
      toast.error("Please enter HTML markup or upload an .html file.");
      return;
    }
    setProcessing(true);
    setProgress(10);
    try {
      const bytes = await renderHtmlStringToPdf(html, options, setProgress);
      const base = files[0] ? sanitizeFilename(files[0].name, "webpage") : "html-document";
      downloadUint8Array(bytes, `${base}.pdf`);
      toast.success("Converted HTML to PDF!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to render HTML.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept=".html,.htm,text/html"
          acceptLabel="an HTML file (optional)"
          files={files}
          onFilesChange={handleFileUpload}
          compact
          hint="Upload an .html file or edit HTML/CSS directly below"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label>Page Size</Label>
            <select
              value={options.pageSize}
              onChange={(e) =>
                setOptions((o) => ({ ...o, pageSize: e.target.value as HtmlPdfOptions["pageSize"] }))
              }
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="a3">A3</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label>Orientation</Label>
            <select
              value={options.orientation}
              onChange={(e) =>
                setOptions((o) => ({ ...o, orientation: e.target.value as "portrait" | "landscape" }))
              }
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label>Margin (mm)</Label>
            <Input
              type="number"
              min={5}
              max={35}
              value={options.marginMm}
              onChange={(e) =>
                setOptions((o) => ({ ...o, marginMm: Math.max(5, parseInt(e.target.value || "15", 10)) }))
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="html-source">HTML &amp; Inline CSS</Label>
            <Textarea
              id="html-source"
              rows={13}
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              className="font-mono text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Live Visual Preview</Label>
            <div className="h-[296px] overflow-auto rounded-xl border border-border bg-white p-5 text-slate-900">
              <div
                className="text-sm leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:p-1.5 [&_td]:border [&_td]:border-slate-300 [&_td]:p-1.5"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          </div>
        </div>

        {processing && <Progress value={progress} />}

        <Button type="button" size="lg" disabled={processing} onClick={handleConvert}>
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Code2 className="h-4 w-4" />
          )}
          {processing ? "Rendering PDF..." : "Convert HTML to PDF"}
          <Download className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

export function TextToPdfTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [title, setTitle] = React.useState("");
  const [text, setText] = React.useState(
    "Welcome to ShashDoc Text to PDF.\n\nPaste plain text, meeting notes, source code, or upload a .txt / .md file to generate a crisp, selectable vector PDF document with automatic line wrapping and multi-page pagination."
  );
  const [fontFamily, setFontFamily] = React.useState<"helvetica" | "times" | "courier">("helvetica");
  const [fontSize, setFontSize] = React.useState(12);
  const [lineHeight, setLineHeight] = React.useState(1.5);
  const [pageSize, setPageSize] = React.useState<"a4" | "letter" | "a3">("a4");
  const [marginPt, setMarginPt] = React.useState(50);
  const [includePageNumbers, setIncludePageNumbers] = React.useState(true);
  const [processing, setProcessing] = React.useState(false);

  const handleFileUpload = async (next: File[]) => {
    setFiles(next);
    if (next[0]) {
      const content = await next[0].text();
      setText(content);
      if (!title) setTitle(sanitizeFilename(next[0].name, ""));
      toast.success(`Loaded ${next[0].name}`);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error("Please enter text or upload a text file.");
      return;
    }
    setProcessing(true);
    try {
      const bytes = await textToPdf(text, {
        title,
        fontFamily,
        fontSize,
        lineHeight,
        pageSize,
        marginPt,
        includePageNumbers,
      });
      const base = title ? sanitizeFilename(title) : files[0] ? sanitizeFilename(files[0].name) : "text-document";
      downloadUint8Array(bytes, `${base}.pdf`);
      toast.success("Vector PDF generated and downloaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6 space-y-6">
        <FileDropzone
          accept=".txt,.md,.log,.csv,text/plain"
          acceptLabel="a TXT or Markdown file (optional)"
          files={files}
          onFilesChange={handleFileUpload}
          compact
          hint="Upload a .txt / .md file or type text directly below"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="txt-title">Document Title (Optional)</Label>
            <Input
              id="txt-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting Notes"
            />
          </div>
          <div className="space-y-1">
            <Label>Font</Label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as "helvetica" | "times" | "courier")}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="helvetica">Helvetica (Sans)</option>
              <option value="times">Times Roman (Serif)</option>
              <option value="courier">Courier (Monospace)</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label>Font Size ({fontSize} pt)</Label>
            <Input
              type="number"
              min={8}
              max={28}
              value={fontSize}
              onChange={(e) => setFontSize(Math.max(8, parseInt(e.target.value || "12", 10)))}
            />
          </div>
          <div className="space-y-1">
            <Label>Page Size</Label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as "a4" | "letter" | "a3")}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="a3">A3</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Label className="text-xs">Line Spacing:</Label>
            <select
              value={lineHeight}
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value={1.2}>Compact (1.2×)</option>
              <option value={1.5}>Standard (1.5×)</option>
              <option value={1.8}>Relaxed (1.8×)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Label className="text-xs">Margin:</Label>
            <select
              value={marginPt}
              onChange={(e) => setMarginPt(Number(e.target.value))}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value={32}>Narrow</option>
              <option value={50}>Standard</option>
              <option value={72}>Wide (1 inch)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="txt-pn"
              checked={includePageNumbers}
              onCheckedChange={setIncludePageNumbers}
            />
            <Label htmlFor="txt-pn" className="text-xs cursor-pointer">
              Add Page Numbers
            </Label>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="txt-body">Text Content</Label>
          <Textarea
            id="txt-body"
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type text..."
          />
        </div>

        <Button type="button" size="lg" disabled={processing} onClick={handleGenerate}>
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <AlignLeft className="h-4 w-4" />
          )}
          {processing ? "Generating..." : "Convert Text to PDF"}
          <Download className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
