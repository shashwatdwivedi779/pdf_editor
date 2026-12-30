"use client";

import * as React from "react";
import {
  Globe,
  Type,
  Mail,
  Phone,
  MessageCircle,
  Wifi,
  Contact,
  MessageSquare,
  MapPin,
  Download,
  FileCode2,
  FileText,
  ImagePlus,
  Trash2,
  Archive,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Slider, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";
import {
  buildQrPayload,
  exportQrToPdf,
  generateQrSvgString,
  renderQrToCanvas,
  type QrContentType,
  type QrErrorLevel,
  type QrPayloadFields,
  type QrRenderSettings,
  type QrStyleMode,
} from "@/lib/qr-engine";
import { downloadBlob, downloadUint8Array, cn } from "@/lib/utils";

const QR_TYPES: { id: QrContentType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "url", label: "URL", icon: Globe },
  { id: "text", label: "Text", icon: Type },
  { id: "email", label: "Email", icon: Mail },
  { id: "phone", label: "Phone", icon: Phone },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "wifi", label: "Wi-Fi", icon: Wifi },
  { id: "vcard", label: "vCard", icon: Contact },
  { id: "sms", label: "SMS", icon: MessageSquare },
  { id: "location", label: "Location", icon: MapPin },
];

export function QrCodeTool() {
  const [qrType, setQrType] = React.useState<QrContentType>("url");
  const [fields, setFields] = React.useState<QrPayloadFields>({
    url: "https://igec-shash.in",
    text: "Welcome to ShashDoc PDF Workspace!",
    emailTo: "hello@example.com",
    emailSubject: "Document Inquiry",
    emailBody: "",
    phone: "+1 555 0199",
    whatsappPhone: "15550199",
    whatsappMessage: "Hi! I scanned your QR code.",
    wifiSsid: "OfficeGuestWiFi",
    wifiPassword: "",
    wifiEncryption: "WPA",
    wifiHidden: false,
    vcardFirst: "Alex",
    vcardLast: "Morgan",
    vcardOrg: "ShashDoc Inc.",
    vcardTitle: "Product Lead",
    vcardPhone: "+1 555 0199",
    vcardEmail: "alex@example.com",
    vcardUrl: "https://igec-shash.in",
    smsPhone: "+1 555 0199",
    smsBody: "Hello!",
    lat: "37.7749",
    lng: "-122.4194",
  });

  const [settings, setSettings] = React.useState<QrRenderSettings>({
    fgColor: "#111827",
    bgColor: "#ffffff",
    size: 512,
    margin: 3,
    errorLevel: "M",
    style: "rounded",
    logoDataUrl: null,
    logoScale: 0.2,
  });

  const [batchLines, setBatchLines] = React.useState(
    "https://igec-shash.in/pdf-editor\nhttps://igec-shash.in/pdf-maker\nhttps://igec-shash.in/compress-pdf"
  );
  const [batching, setBatching] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const logoInputRef = React.useRef<HTMLInputElement>(null);

  const payload = React.useMemo(() => buildQrPayload(qrType, fields), [qrType, fields]);

  // Live instant canvas re-render whenever payload or settings change
  React.useEffect(() => {
    if (!canvasRef.current) return;
    renderQrToCanvas(canvasRef.current, payload, settings).catch(() => {});
  }, [payload, settings]);

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setSettings((s) => ({
        ...s,
        logoDataUrl: String(reader.result || ""),
        errorLevel: "H", // Auto-upgrade to High error correction so logo scans reliably
      }));
      toast.success("Center logo added (error correction set to High for scan reliability).");
    };
    reader.readAsDataURL(file);
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `qrcode-${qrType}.png`);
        toast.success("Downloaded PNG QR code!");
      }
    }, "image/png");
  };

  const downloadSvg = () => {
    const svg = generateQrSvgString(payload, settings);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, `qrcode-${qrType}.svg`);
    toast.success("Downloaded vector SVG QR code!");
  };

  const downloadPdf = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const bytes = await exportQrToPdf(canvas, payload);
      downloadUint8Array(bytes, `qrcode-${qrType}.pdf`);
      toast.success("Downloaded print-ready PDF QR code!");
    } catch {
      toast.error("Failed to export PDF.");
    }
  };

  const handleBatchDownload = async () => {
    const entries = batchLines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (entries.length === 0) {
      toast.error("Enter at least one line to generate batch QR codes.");
      return;
    }
    setBatching(true);
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      const tmpCanvas = document.createElement("canvas");
      for (let i = 0; i < entries.length; i++) {
        const value = entries[i];
        await renderQrToCanvas(tmpCanvas, value, settings);
        const pngBlob = await new Promise<Blob>((resolve, reject) =>
          tmpCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG failed"))), "image/png")
        );
        const safeLabel = value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 28) || `item-${i + 1}`;
        zip.file(`qr-${String(i + 1).padStart(2, "0")}-${safeLabel}.png`, pngBlob);
        zip.file(
          `qr-${String(i + 1).padStart(2, "0")}-${safeLabel}.svg`,
          generateQrSvgString(value, settings)
        );
      }
      tmpCanvas.width = 0;
      tmpCanvas.height = 0;
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `shashdoc-batch-qrcodes-${entries.length}.zip`);
      toast.success(`Generated ${entries.length} QR codes (PNG + SVG) in ZIP!`);
    } catch {
      toast.error("Batch generation failed.");
    } finally {
      setBatching(false);
    }
  };

  const setField = <K extends keyof QrPayloadFields>(key: K, val: QrPayloadFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <Tabs defaultValue="single" className="space-y-4">
      <TabsList>
        <TabsTrigger value="single">Single QR Studio</TabsTrigger>
        <TabsTrigger value="batch">Batch QR Generator (ZIP)</TabsTrigger>
      </TabsList>

      <TabsContent value="single">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
          {/* Left: Type Selector, Fields, Customization */}
          <Card>
            <CardContent className="p-6 space-y-6">
              {/* 9 QR Type Pills */}
              <div className="space-y-2">
                <Label>1. Choose QR Code Type</Label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {QR_TYPES.map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setQrType(t.id)}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition-all cursor-pointer",
                          qrType === t.id
                            ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                            : "border-border hover:bg-accent"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Content Form */}
              <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  2. Enter Content
                </p>

                {qrType === "url" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="qr-url">Website URL</Label>
                    <Input
                      id="qr-url"
                      value={fields.url}
                      onChange={(e) => setField("url", e.target.value)}
                      placeholder="https://example.com"
                    />
                  </div>
                )}

                {qrType === "text" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="qr-text">Plain Text</Label>
                    <Textarea
                      id="qr-text"
                      rows={3}
                      value={fields.text}
                      onChange={(e) => setField("text", e.target.value)}
                      placeholder="Enter any message or code..."
                    />
                  </div>
                )}

                {qrType === "email" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Recipient Email</Label>
                      <Input
                        value={fields.emailTo}
                        onChange={(e) => setField("emailTo", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Subject</Label>
                      <Input
                        value={fields.emailSubject}
                        onChange={(e) => setField("emailSubject", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label>Body</Label>
                      <Textarea
                        rows={2}
                        value={fields.emailBody}
                        onChange={(e) => setField("emailBody", e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {qrType === "phone" && (
                  <div className="space-y-1.5">
                    <Label>Phone Number</Label>
                    <Input
                      value={fields.phone}
                      onChange={(e) => setField("phone", e.target.value)}
                      placeholder="+1 555 0199"
                    />
                  </div>
                )}

                {qrType === "whatsapp" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>WhatsApp Number (with country code)</Label>
                      <Input
                        value={fields.whatsappPhone}
                        onChange={(e) => setField("whatsappPhone", e.target.value)}
                        placeholder="15550199"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Pre-filled Message</Label>
                      <Input
                        value={fields.whatsappMessage}
                        onChange={(e) => setField("whatsappMessage", e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {qrType === "wifi" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Network Name (SSID)</Label>
                      <Input
                        value={fields.wifiSsid}
                        onChange={(e) => setField("wifiSsid", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Password</Label>
                      <Input
                        value={fields.wifiPassword}
                        onChange={(e) => setField("wifiPassword", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Encryption</Label>
                      <select
                        value={fields.wifiEncryption}
                        onChange={(e) =>
                          setField(
                            "wifiEncryption",
                            e.target.value as QrPayloadFields["wifiEncryption"]
                          )
                        }
                        className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        <option value="WPA">WPA / WPA2 / WPA3</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">Open (No Password)</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 pt-6">
                      <Switch
                        id="wifi-hidden"
                        checked={fields.wifiHidden}
                        onCheckedChange={(v) => setField("wifiHidden", v)}
                      />
                      <Label htmlFor="wifi-hidden">Hidden SSID</Label>
                    </div>
                  </div>
                )}

                {qrType === "vcard" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="First Name"
                      value={fields.vcardFirst}
                      onChange={(e) => setField("vcardFirst", e.target.value)}
                    />
                    <Input
                      placeholder="Last Name"
                      value={fields.vcardLast}
                      onChange={(e) => setField("vcardLast", e.target.value)}
                    />
                    <Input
                      placeholder="Company / Organization"
                      value={fields.vcardOrg}
                      onChange={(e) => setField("vcardOrg", e.target.value)}
                    />
                    <Input
                      placeholder="Job Title"
                      value={fields.vcardTitle}
                      onChange={(e) => setField("vcardTitle", e.target.value)}
                    />
                    <Input
                      placeholder="Phone"
                      value={fields.vcardPhone}
                      onChange={(e) => setField("vcardPhone", e.target.value)}
                    />
                    <Input
                      placeholder="Email"
                      value={fields.vcardEmail}
                      onChange={(e) => setField("vcardEmail", e.target.value)}
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder="Website URL"
                      value={fields.vcardUrl}
                      onChange={(e) => setField("vcardUrl", e.target.value)}
                    />
                  </div>
                )}

                {qrType === "sms" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>Phone Number</Label>
                      <Input
                        value={fields.smsPhone}
                        onChange={(e) => setField("smsPhone", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>SMS Message</Label>
                      <Input
                        value={fields.smsBody}
                        onChange={(e) => setField("smsBody", e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {qrType === "location" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Latitude</Label>
                      <Input
                        value={fields.lat}
                        onChange={(e) => setField("lat", e.target.value)}
                        placeholder="37.7749"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Longitude</Label>
                      <Input
                        value={fields.lng}
                        onChange={(e) => setField("lng", e.target.value)}
                        placeholder="-122.4194"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Design & Appearance */}
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  3. Customize Design
                </p>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label className="text-xs">Foreground</Label>
                    <input
                      type="color"
                      value={settings.fgColor}
                      onChange={(e) => setSettings((s) => ({ ...s, fgColor: e.target.value }))}
                      className="h-9 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Background</Label>
                    <input
                      type="color"
                      value={settings.bgColor}
                      onChange={(e) => setSettings((s) => ({ ...s, bgColor: e.target.value }))}
                      className="h-9 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Module Style</Label>
                    <select
                      value={settings.style}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, style: e.target.value as QrStyleMode }))
                      }
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                    >
                      <option value="square">Classic Square</option>
                      <option value="rounded">Rounded Blocks</option>
                      <option value="dots">Modern Dots</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Error Correction</Label>
                    <select
                      value={settings.errorLevel}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, errorLevel: e.target.value as QrErrorLevel }))
                      }
                      className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                    >
                      <option value="L">Low (7%)</option>
                      <option value="M">Medium (15%)</option>
                      <option value="Q">Quartile (25%)</option>
                      <option value="H">High (30% • Best for logos)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label className="text-xs">Resolution Size</Label>
                      <span className="text-muted-foreground">{settings.size} × {settings.size} px</span>
                    </div>
                    <Slider
                      value={[settings.size]}
                      min={256}
                      max={1024}
                      step={64}
                      onValueChange={([v]) => setSettings((s) => ({ ...s, size: v }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label className="text-xs">Quiet-Zone Margin</Label>
                      <span className="text-muted-foreground">{settings.margin} modules</span>
                    </div>
                    <Slider
                      value={[settings.margin]}
                      min={0}
                      max={8}
                      step={1}
                      onValueChange={([v]) => setSettings((s) => ({ ...s, margin: v }))}
                    />
                  </div>
                </div>

                {/* Custom Center Logo */}
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleLogoUpload(f);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    {settings.logoDataUrl ? "Change Center Logo" : "Add Center Logo"}
                  </Button>
                  {settings.logoDataUrl && (
                    <>
                      <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                        <span className="text-xs text-muted-foreground">Logo Size</span>
                        <Slider
                          value={[Math.round(settings.logoScale * 100)]}
                          min={14}
                          max={26}
                          step={1}
                          onValueChange={([v]) => setSettings((s) => ({ ...s, logoScale: v / 100 }))}
                        />
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => setSettings((s) => ({ ...s, logoDataUrl: null }))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Right: Live Preview & Export */}
          <Card className="h-fit sticky top-20">
            <CardContent className="p-6 flex flex-col items-center space-y-5">
              <div className="text-center">
                <p className="text-sm font-semibold">Live QR Code Preview</p>
                <p className="text-xs text-muted-foreground">Updates instantaneously as you type</p>
              </div>

              <div className="rounded-2xl border border-border bg-checkerboard p-4 shadow-inner">
                <canvas
                  ref={canvasRef}
                  className="h-64 w-64 rounded-xl shadow-sm bg-white"
                  aria-label="Live generated QR code"
                />
              </div>

              <div className="w-full rounded-lg bg-muted/40 px-3 py-2 text-[11px] font-mono text-muted-foreground break-all max-h-20 overflow-y-auto">
                {payload}
              </div>

              <div className="grid w-full grid-cols-3 gap-2">
                <Button type="button" onClick={downloadPng}>
                  <Download className="h-4 w-4" />
                  PNG
                </Button>
                <Button type="button" variant="outline" onClick={downloadSvg}>
                  <FileCode2 className="h-4 w-4" />
                  SVG
                </Button>
                <Button type="button" variant="outline" onClick={downloadPdf}>
                  <FileText className="h-4 w-4" />
                  PDF
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      {/* Batch QR Generator */}
      <TabsContent value="batch">
        <Card>
          <CardContent className="p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold">Batch QR Code Generator</h3>
              <p className="text-sm text-muted-foreground">
                Enter one URL, product SKU, or text string per line. All QR codes inherit your
                current colors, style, size, and logo settings and export as PNG + SVG inside one ZIP.
              </p>
            </div>

            <Textarea
              rows={8}
              value={batchLines}
              onChange={(e) => setBatchLines(e.target.value)}
              placeholder={"https://example.com/item-1\nhttps://example.com/item-2"}
              className="font-mono text-xs"
            />

            <Button type="button" size="lg" onClick={handleBatchDownload} disabled={batching}>
              {batching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
              {batching ? "Generating ZIP..." : "Generate Batch QR Codes (ZIP)"}
            </Button>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
