export type EditorToolMode =
  | "select"
  | "pen"
  | "highlighter"
  | "eraser"
  | "line"
  | "rect"
  | "circle"
  | "arrow"
  | "text"
  | "edit-text";

export interface EditorPageSourcePdf {
  type: "pdf";
  docIndex: number;
  pageIndex: number; // 0-based page index in source doc
}

export interface EditorPageSourceBlank {
  type: "blank";
}

export interface EditorPageModel {
  id: string;
  source: EditorPageSourcePdf | EditorPageSourceBlank;
  width: number; // PDF points
  height: number; // PDF points
  rotation: number; // user-applied rotation (0, 90, 180, 270)
  bgDataUrl: string | null;
  thumbDataUrl: string | null;
  fabricJson: string | null;
  history: string[];
  historyIndex: number;
}

export interface SelectedObjectProps {
  kind: "text" | "image" | "shape" | "path" | "other";
  stroke: string;
  fill: string;
  strokeWidth: number;
  opacity: number;
  angle: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  underline: boolean;
  textAlign: string;
  textBgColor: string;
  width: number;
  height: number;
}

export const EDITOR_FONTS = [
  "Inter, Arial, sans-serif",
  "Georgia, serif",
  "Times New Roman, serif",
  "Courier New, monospace",
  "Verdana, sans-serif",
  "Trebuchet MS, sans-serif",
];

export const EDITOR_SWATCHES = [
  "#111827",
  "#dc2626",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#facc15",
  "#ffffff",
];
