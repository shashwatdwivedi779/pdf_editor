import type { EditorToolMode } from "@/components/tools/pdf-editor-types";

function svgCursor(svg: string, hotX: number, hotY: number, fallback = "crosshair"): string {
  const encoded = encodeURIComponent(svg.replace(/\s+/g, " ").trim());
  return `url("data:image/svg+xml;utf8,${encoded}") ${hotX} ${hotY}, ${fallback}`;
}

function safeHex(color: string, fallback = "#1d4ed8"): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : fallback;
}

/**
 * Generates distinct, high-contrast custom SVG cursors (with white halo + crisp dark stroke)
 * so every PDF Editor tool displays its own recognizable icon directly on the canvas.
 */
export function getEditorToolCursor(tool: EditorToolMode, strokeColor: string): string {
  const ink = safeHex(strokeColor, "#1d4ed8");

  switch (tool) {
    case "select":
      return "default";

    case "pen":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M4 24l2.5-7.5L19.5 3.5a2.8 2.8 0 0 1 4 4L10.5 20.5 4 24z" fill="#ffffff" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M4 24l2.5-7.5L19.5 3.5a2.8 2.8 0 0 1 4 4L10.5 20.5 4 24z" fill="${ink}" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M16.5 6.5l4 4" stroke="#ffffff" stroke-width="1.6"/>
          <circle cx="4" cy="24" r="1.4" fill="#0f172a"/>
        </svg>`,
        3,
        24,
        "crosshair"
      );

    case "highlighter": {
      const hiColor = ink === "#111827" ? "#facc15" : ink;
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M3 23l5-2 13-13-4-4-13 13-1 6z" fill="#ffffff" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M8 21l13-13-4-4-13 13 4 4z" fill="${hiColor}" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M3 23l5-2-4-4-1 6z" fill="#fef08a" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>
          <line x1="2" y1="25" x2="12" y2="25" stroke="${hiColor}" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
        3,
        23,
        "crosshair"
      );
    }

    case "eraser":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M5 17l10-10a2.5 2.5 0 0 1 3.5 0l5 5a2.5 2.5 0 0 1 0 3.5L15.5 23.5H9L5 19.5a2 2 0 0 1 0-2.5z" fill="#ffffff" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M5 17l10-10a2.5 2.5 0 0 1 3.5 0l5 5a2.5 2.5 0 0 1 0 3.5L15.5 23.5H9L5 19.5a2 2 0 0 1 0-2.5z" fill="#fda4af" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M10.5 11.5l7 7-2 2H9l-3.5-3.5 5-5.5z" fill="#ffffff" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>
          <line x1="4" y1="25.5" x2="18" y2="25.5" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`,
        6,
        22,
        "pointer"
      );

    case "text":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M5 4h10M10 4v18M5 22h10" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M5 4h10M10 4v18M5 22h10" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
          <rect x="15" y="13" width="11" height="12" rx="2.5" fill="#3730a3" stroke="#ffffff" stroke-width="1.4"/>
          <text x="20.5" y="22.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="9.5" font-weight="bold" fill="#ffffff">T</text>
        </svg>`,
        10,
        13,
        "text"
      );

    case "edit-text":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M4 4h10M9 4v18M4 22h10" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
          <path d="M4 4h10M9 4v18M4 22h10" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
          <path d="M15 22l1.6-4.4 6.8-6.8a1.6 1.6 0 0 1 2.3 2.3L19 20l-4 2z" fill="#f59e0b" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round"/>
        </svg>`,
        9,
        13,
        "text"
      );

    case "line":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M8 2v12M2 8h12" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M8 2v12M2 8h12" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="14" y1="24" x2="25" y2="14" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
          <line x1="14" y1="24" x2="25" y2="14" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        8,
        8,
        "crosshair"
      );

    case "rect":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M8 2v12M2 8h12" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M8 2v12M2 8h12" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
          <rect x="13.5" y="14.5" width="11.5" height="9.5" rx="1.5" fill="#ffffff" stroke="${ink}" stroke-width="2"/>
        </svg>`,
        8,
        8,
        "crosshair"
      );

    case "circle":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M8 2v12M2 8h12" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M8 2v12M2 8h12" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="19.5" cy="19.5" r="5.5" fill="#ffffff" stroke="${ink}" stroke-width="2"/>
        </svg>`,
        8,
        8,
        "crosshair"
      );

    case "arrow":
      return svgCursor(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
          <path d="M8 2v12M2 8h12" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M8 2v12M2 8h12" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M14 24L24 14M17.5 14H24v6.5" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M14 24L24 14M17.5 14H24v6.5" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        8,
        8,
        "crosshair"
      );
  }
}

export const EDITOR_TOOL_HINTS: Record<EditorToolMode, string> = {
  select: "Click any element to move, resize, rotate, or customize its properties.",
  pen: "Drag freely across the PDF page to draw smooth ink strokes.",
  highlighter: "Drag over text or lines to add translucent marker highlights.",
  eraser: "Click or drag across any annotation, drawing, shape, or text box to erase it.",
  line: "Click and drag to draw a straight line.",
  rect: "Click and drag to draw a rectangle.",
  circle: "Click and drag to draw a circle or ellipse.",
  arrow: "Click and drag to draw a directional arrow.",
  text: "Click anywhere on the page to insert a new editable text box.",
  "edit-text": "Click directly on existing PDF text to create a matched white-backed editable overlay.",
};
