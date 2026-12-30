import Link from "next/link";
import { FileQuestion, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center space-y-5">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <FileQuestion className="h-8 w-8" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Tool Page Not Found</h1>
        <p className="text-sm text-muted-foreground">
          The document tool you&apos;re looking for doesn&apos;t exist or has moved. Explore all 34
          free PDF, image, OCR, and QR tools on the dashboard.
        </p>
      </div>
      <Button asChild size="lg">
        <Link href="/">
          <ArrowLeft className="h-4 w-4" />
          Back to All Tools
        </Link>
      </Button>
    </div>
  );
}
