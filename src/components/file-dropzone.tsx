"use client";

import * as React from "react";
import { UploadCloud, FileText, X, Trash2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatBytes, MAX_FILE_SIZE_BYTES } from "@/lib/utils";

export interface FileDropzoneProps {
  accept: string;
  acceptLabel: string;
  multiple?: boolean;
  maxFiles?: number;
  maxSizeBytes?: number;
  files: File[];
  onFilesChange: (files: File[]) => void;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
  hint?: string;
}

export function FileDropzone({
  accept,
  acceptLabel,
  multiple = false,
  maxFiles = 50,
  maxSizeBytes = MAX_FILE_SIZE_BYTES,
  files,
  onFilesChange,
  disabled = false,
  className,
  compact = false,
  hint,
}: FileDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const acceptedTokens = React.useMemo(
    () =>
      accept
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    [accept]
  );

  const isFileAccepted = React.useCallback(
    (file: File) => {
      if (acceptedTokens.length === 0 || acceptedTokens.includes("*/*")) return true;
      const fileName = file.name.toLowerCase();
      const fileType = (file.type || "").toLowerCase();
      return acceptedTokens.some((token) => {
        if (token.startsWith(".")) return fileName.endsWith(token);
        if (token.endsWith("/*")) {
          const prefix = token.slice(0, -1);
          return fileType.startsWith(prefix);
        }
        return fileType === token;
      });
    },
    [acceptedTokens]
  );

  const handleIncomingFiles = React.useCallback(
    (incoming: FileList | File[]) => {
      setError(null);
      const list = Array.from(incoming);
      if (list.length === 0) return;

      const valid: File[] = [];
      const errors: string[] = [];

      for (const file of list) {
        if (!isFileAccepted(file)) {
          errors.push(`"${file.name}" is not a supported format (${acceptLabel}).`);
          continue;
        }
        if (file.size > maxSizeBytes) {
          errors.push(
            `"${file.name}" exceeds the ${formatBytes(maxSizeBytes, 0)} file limit.`
          );
          continue;
        }
        if (file.size === 0) {
          errors.push(`"${file.name}" is empty (0 bytes).`);
          continue;
        }
        valid.push(file);
      }

      if (errors.length > 0) {
        setError(errors[0]);
      }

      if (valid.length === 0) return;

      if (multiple) {
        const merged = [...files, ...valid].slice(0, maxFiles);
        if (files.length + valid.length > maxFiles) {
          setError(`Maximum ${maxFiles} files allowed at once.`);
        }
        onFilesChange(merged);
      } else {
        onFilesChange([valid[0]]);
      }
    },
    [acceptLabel, files, isFileAccepted, maxFiles, maxSizeBytes, multiple, onFilesChange]
  );

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    handleIncomingFiles(e.dataTransfer.files);
  };

  const removeFile = (idx: number) => {
    const next = files.filter((_, i) => i !== idx);
    onFilesChange(next);
    setError(null);
  };

  const clearAll = () => {
    onFilesChange([]);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`Upload ${acceptLabel} files`}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all duration-200 cursor-pointer",
          compact ? "p-6" : "p-10 sm:p-12",
          isDragging
            ? "border-primary bg-primary/8 scale-[1.005]"
            : "border-input bg-muted/50 hover:border-primary hover:bg-muted/80",
          disabled && "pointer-events-none opacity-60"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              handleIncomingFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />

        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs transition-transform duration-200 group-hover:scale-105">
          <UploadCloud className="h-7 w-7" />
        </div>

        <p className="text-base font-semibold text-foreground">
          {isDragging ? "Drop files right here" : `Drop ${acceptLabel} here, or click to browse`}
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {hint ||
            `${multiple ? "Multiple files supported" : "Single file"} • Up to ${formatBytes(maxSizeBytes, 0)} • Processed privately on your device`}
        </p>

        <Button
          type="button"
          variant="default"
          size="sm"
          className="mt-5 pointer-events-none"
          tabIndex={-1}
        >
          Browse Files
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {files.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Selected {files.length === 1 ? "File" : `Files (${files.length})`}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAll}
              disabled={disabled}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Clear all
            </Button>
          </div>
          <ul className="divide-y divide-border/70 max-h-60 overflow-y-auto">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${file.size}-${idx}`}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => removeFile(idx)}
                  disabled={disabled}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
