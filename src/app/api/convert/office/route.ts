import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

const execFileAsync = promisify(execFile);

const ALLOWED_EXTS = new Set([".docx", ".doc", ".xlsx", ".xls", ".pptx", ".ppt", ".odt", ".ods", ".odp"]);
const MAX_SERVER_BYTES = 50 * 1024 * 1024;

async function findLibreOfficeBinary(): Promise<string | null> {
  const candidates =
    process.platform === "win32"
      ? [
          "soffice",
          "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
          "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
        ]
      : ["soffice", "libreoffice", "/usr/bin/soffice", "/usr/local/bin/soffice"];

  for (const bin of candidates) {
    try {
      await execFileAsync(bin, ["--version"], { timeout: 3000 });
      return bin;
    } catch {
      continue;
    }
  }
  return null;
}

export async function GET() {
  const bin = await findLibreOfficeBinary();
  return NextResponse.json({
    libreOfficeAvailable: Boolean(bin),
    mode: bin ? "libreoffice-worker" : "browser-fallback",
  });
}

export async function POST(request: Request) {
  const bin = await findLibreOfficeBinary();
  if (!bin) {
    return NextResponse.json(
      {
        error: "LibreOffice worker is not installed on this host. Using browser conversion engine.",
        code: "LIBREOFFICE_UNAVAILABLE",
      },
      { status: 501 }
    );
  }

  let tmpDir: string | null = null;
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file upload." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_SERVER_BYTES) {
      return NextResponse.json({ error: "Invalid file size." }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json({ error: "Unsupported office file format." }, { status: 400 });
    }

    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "shashdoc-"));
    const safeBase = crypto.randomBytes(8).toString("hex");
    const inputPath = path.join(tmpDir, `${safeBase}${ext}`);
    const outputPath = path.join(tmpDir, `${safeBase}.pdf`);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(inputPath, buffer);

    await execFileAsync(
      bin,
      ["--headless", "--convert-to", "pdf", "--outdir", tmpDir, inputPath],
      { timeout: 60_000 }
    );

    const pdfBytes = await fs.readFile(outputPath);
    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Conversion failed." },
      { status: 500 }
    );
  } finally {
    if (tmpDir) {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
