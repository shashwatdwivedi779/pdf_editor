"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const PdfEditorWorkspace = dynamic(
  () =>
    import("@/components/tools/pdf-editor-workspace").then((m) => m.PdfEditorWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[70vh] items-center justify-center rounded-2xl border border-border bg-card">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading Interactive PDF Editor...</p>
        </div>
      </div>
    ),
  }
);

export function PdfEditorLoader() {
  return <PdfEditorWorkspace />;
}
