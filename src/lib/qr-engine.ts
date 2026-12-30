"use client";

import QRCode from "qrcode";

export type QrContentType =
  | "url"
  | "text"
  | "email"
  | "phone"
  | "whatsapp"
  | "wifi"
  | "vcard"
  | "sms"
  | "location";

export type QrStyleMode = "square" | "rounded" | "dots";
export type QrErrorLevel = "L" | "M" | "Q" | "H";

export interface QrPayloadFields {
  url: string;
  text: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  phone: string;
  whatsappPhone: string;
  whatsappMessage: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEncryption: "WPA" | "WEP" | "nopass";
  wifiHidden: boolean;
  vcardFirst: string;
  vcardLast: string;
  vcardOrg: string;
  vcardTitle: string;
  vcardPhone: string;
  vcardEmail: string;
  vcardUrl: string;
  smsPhone: string;
  smsBody: string;
  lat: string;
  lng: string;
}

export interface QrRenderSettings {
  fgColor: string;
  bgColor: string;
  size: number;
  margin: number;
  errorLevel: QrErrorLevel;
  style: QrStyleMode;
  logoDataUrl?: string | null;
  logoScale: number; // 0.14..0.28
}

export function buildQrPayload(type: QrContentType, f: QrPayloadFields): string {
  switch (type) {
    case "url": {
      const v = f.url.trim();
      if (!v) return "https://igec-shash.in";
      return /^https?:\/\//i.test(v) ? v : `https://${v}`;
    }
    case "text":
      return f.text.trim() || "Hello from ShashDoc!";
    case "email": {
      const params = new URLSearchParams();
      if (f.emailSubject.trim()) params.set("subject", f.emailSubject.trim());
      if (f.emailBody.trim()) params.set("body", f.emailBody.trim());
      const q = params.toString();
      return `mailto:${f.emailTo.trim()}${q ? `?${q}` : ""}`;
    }
    case "phone":
      return `tel:${f.phone.replace(/[^\d+]/g, "")}`;
    case "whatsapp": {
      const num = f.whatsappPhone.replace(/[^\d]/g, "");
      const msg = f.whatsappMessage.trim();
      return `https://wa.me/${num}${msg ? `?text=${encodeURIComponent(msg)}` : ""}`;
    }
    case "wifi": {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
      return `WIFI:T:${f.wifiEncryption};S:${esc(f.wifiSsid)};P:${esc(f.wifiPassword)};H:${f.wifiHidden ? "true" : "false"};;`;
    }
    case "vcard": {
      const fullName = `${f.vcardFirst} ${f.vcardLast}`.trim() || "Contact";
      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${f.vcardLast};${f.vcardFirst};;;`,
        `FN:${fullName}`,
        f.vcardOrg ? `ORG:${f.vcardOrg}` : "",
        f.vcardTitle ? `TITLE:${f.vcardTitle}` : "",
        f.vcardPhone ? `TEL;TYPE=CELL:${f.vcardPhone}` : "",
        f.vcardEmail ? `EMAIL:${f.vcardEmail}` : "",
        f.vcardUrl ? `URL:${f.vcardUrl}` : "",
        "END:VCARD",
      ]
        .filter(Boolean)
        .join("\n");
    }
    case "sms":
      return `SMSTO:${f.smsPhone.replace(/[^\d+]/g, "")}:${f.smsBody}`;
    case "location":
      return `geo:${f.lat.trim() || "37.7749"},${f.lng.trim() || "-122.4194"}`;
  }
}

function isFinderModule(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export async function renderQrToCanvas(
  canvas: HTMLCanvasElement,
  payload: string,
  settings: QrRenderSettings
): Promise<void> {
  const qr = QRCode.create(payload || " ", {
    errorCorrectionLevel: settings.errorLevel,
  });
  const count = qr.modules.size;
  const marginModules = Math.max(0, settings.margin);
  const totalModules = count + marginModules * 2;
  const size = settings.size;
  const cell = size / totalModules;

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background
  ctx.fillStyle = settings.bgColor;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = settings.fgColor;

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.modules.get(r, c)) continue;
      const x = (c + marginModules) * cell;
      const y = (r + marginModules) * cell;
      const finder = isFinderModule(r, c, count);

      if (settings.style === "dots" && !finder) {
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, cell * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (settings.style === "rounded") {
        drawRoundedRect(ctx, x + cell * 0.04, y + cell * 0.04, cell * 0.92, cell * 0.92, cell * 0.32);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  // Optional Center Logo
  if (settings.logoDataUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const logoBox = size * settings.logoScale;
        const pad = Math.max(6, logoBox * 0.14);
        const bgBox = logoBox + pad * 2;
        const bx = (size - bgBox) / 2;
        const by = (size - bgBox) / 2;

        ctx.fillStyle = settings.bgColor;
        drawRoundedRect(ctx, bx, by, bgBox, bgBox, Math.min(14, bgBox * 0.18));
        ctx.fill();

        const ratio = Math.min(logoBox / img.width, logoBox / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = settings.logoDataUrl!;
    });
  }
}

export function generateQrSvgString(payload: string, settings: QrRenderSettings): string {
  const qr = QRCode.create(payload || " ", {
    errorCorrectionLevel: settings.errorLevel,
  });
  const count = qr.modules.size;
  const marginModules = Math.max(0, settings.margin);
  const totalModules = count + marginModules * 2;
  const size = settings.size;
  const cell = size / totalModules;

  const shapes: string[] = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.modules.get(r, c)) continue;
      const x = ((c + marginModules) * cell).toFixed(2);
      const y = ((r + marginModules) * cell).toFixed(2);
      const finder = isFinderModule(r, c, count);

      if (settings.style === "dots" && !finder) {
        const cx = ((c + marginModules + 0.5) * cell).toFixed(2);
        const cy = ((r + marginModules + 0.5) * cell).toFixed(2);
        const rad = (cell * 0.42).toFixed(2);
        shapes.push(`<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${settings.fgColor}" />`);
      } else if (settings.style === "rounded") {
        const w = (cell * 0.92).toFixed(2);
        const rx = (cell * 0.32).toFixed(2);
        shapes.push(
          `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${rx}" ry="${rx}" fill="${settings.fgColor}" />`
        );
      } else {
        const w = (cell + 0.3).toFixed(2);
        shapes.push(`<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${settings.fgColor}" />`);
      }
    }
  }

  let logoSvg = "";
  if (settings.logoDataUrl) {
    const logoBox = size * settings.logoScale;
    const pad = Math.max(6, logoBox * 0.14);
    const bgBox = logoBox + pad * 2;
    const bx = ((size - bgBox) / 2).toFixed(2);
    const by = ((size - bgBox) / 2).toFixed(2);
    const lx = ((size - logoBox) / 2).toFixed(2);
    const ly = ((size - logoBox) / 2).toFixed(2);
    const rx = Math.min(14, bgBox * 0.18).toFixed(2);
    logoSvg = `
      <rect x="${bx}" y="${by}" width="${bgBox.toFixed(2)}" height="${bgBox.toFixed(2)}" rx="${rx}" fill="${settings.bgColor}" />
      <image href="${settings.logoDataUrl}" x="${lx}" y="${ly}" width="${logoBox.toFixed(2)}" height="${logoBox.toFixed(2)}" preserveAspectRatio="xMidYMid meet" />
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="100%" height="100%" fill="${settings.bgColor}" />
  ${shapes.join("\n  ")}
  ${logoSvg}
</svg>`;
}

export async function exportQrToPdf(
  canvas: HTMLCanvasElement,
  label?: string
): Promise<Uint8Array> {
  const { PDFDocument, rgb } = await import("pdf-lib");
  const pngBlob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("QR PNG failed"))), "image/png")
  );
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const img = await pdf.embedPng(await pngBlob.arrayBuffer());
  const drawSize = 360;
  page.drawImage(img, {
    x: (595.28 - drawSize) / 2,
    y: (841.89 - drawSize) / 2 + 20,
    width: drawSize,
    height: drawSize,
  });

  if (label?.trim()) {
    page.drawText(label.trim().slice(0, 72), {
      x: 72,
      y: (841.89 - drawSize) / 2 - 20,
      size: 11,
      color: rgb(0.3, 0.32, 0.38),
    });
  }

  return pdf.save();
}
