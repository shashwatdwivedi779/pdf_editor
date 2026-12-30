"use client";

import * as React from "react";
import { Lock, Unlock, Eye, EyeOff, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { FileDropzone } from "@/components/file-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/primitives";
import { protectPdf, unlockPdf } from "@/lib/pdf-organizer";
import { downloadUint8Array, sanitizeFilename } from "@/lib/utils";

export function SecurityPdfTool({ mode }: { mode: "protect" | "unlock" }) {
  const [files, setFiles] = React.useState<File[]>([]);
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPass, setShowPass] = React.useState(false);
  const [allowPrinting, setAllowPrinting] = React.useState(true);
  const [allowCopying, setAllowCopying] = React.useState(false);
  const [allowModifying, setAllowModifying] = React.useState(false);
  const [processing, setProcessing] = React.useState(false);

  const strength = React.useMemo(() => {
    if (!password) return 0;
    let score = 1;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!files[0]) return;

    if (mode === "protect") {
      if (password.length < 3) {
        toast.error("Password must be at least 3 characters.");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }

    setProcessing(true);
    try {
      const base = sanitizeFilename(files[0].name, "document");
      if (mode === "protect") {
        const bytes = await protectPdf(files[0], {
          userPassword: password,
          ownerPassword: password,
          allowPrinting,
          allowCopying,
          allowModifying,
        });
        downloadUint8Array(bytes, `${base}-protected.pdf`);
        toast.success("PDF encrypted with password and downloaded!");
      } else {
        const bytes = await unlockPdf(files[0], password);
        downloadUint8Array(bytes, `${base}-unlocked.pdf`);
        toast.success("PDF unlocked and downloaded!");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operation failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <FileDropzone
            accept=".pdf,application/pdf"
            acceptLabel="a PDF file"
            files={files}
            onFilesChange={setFiles}
            disabled={processing}
          />

          <div className="max-w-md space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pdf-password">
                {mode === "protect" ? "Set Open Password" : "Authorized PDF Password"}
              </Label>
              <div className="relative">
                <Input
                  id="pdf-password"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "protect" ? "Enter a strong password" : "Enter document password"
                  }
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === "protect" && password && (
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-full ${
                        strength >= lvl
                          ? strength <= 1
                            ? "bg-red-500"
                            : strength <= 2
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          : "bg-muted"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {mode === "protect" && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="pdf-password-confirm">Confirm Password</Label>
                  <Input
                    id="pdf-password-confirm"
                    type={showPass ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </div>

                <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Document Permissions
                  </p>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="perm-print" className="cursor-pointer">
                      Allow Printing
                    </Label>
                    <Switch
                      id="perm-print"
                      checked={allowPrinting}
                      onCheckedChange={setAllowPrinting}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="perm-copy" className="cursor-pointer">
                      Allow Copying Text &amp; Graphics
                    </Label>
                    <Switch
                      id="perm-copy"
                      checked={allowCopying}
                      onCheckedChange={setAllowCopying}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="perm-mod" className="cursor-pointer">
                      Allow Editing &amp; Annotations
                    </Label>
                    <Switch
                      id="perm-mod"
                      checked={allowModifying}
                      onCheckedChange={setAllowModifying}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          <Button type="submit" size="lg" disabled={!files[0] || !password || processing}>
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "protect" ? (
              <Lock className="h-4 w-4" />
            ) : (
              <Unlock className="h-4 w-4" />
            )}
            {processing
              ? mode === "protect"
                ? "Encrypting..."
                : "Unlocking..."
              : mode === "protect"
                ? "Protect PDF & Download"
                : "Unlock PDF & Download"}
            <Download className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
