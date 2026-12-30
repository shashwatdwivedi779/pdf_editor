import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { TOOL_CATEGORIES, getToolsByCategory } from "@/lib/tools-registry";
import { SITE_NAME } from "@/lib/utils";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-3 group w-fit">
              <BrandLogo
                variant="full"
                className="h-14 w-14 rounded-2xl transition-transform group-hover:scale-105"
              />
              <div className="flex flex-col">
                <span className="text-lg font-extrabold tracking-tight text-foreground leading-none">
                  {SITE_NAME}
                </span>
                <span className="mt-1 text-[11px] font-bold tracking-wider text-muted-foreground">
                  PDF • IMAGE • QR TOOLKIT
                </span>
              </div>
            </Link>
            <p className="max-w-sm text-sm text-muted-foreground leading-relaxed">
              {SITE_NAME} is a complete, privacy-first PDF and document workspace. Edit PDFs,
              convert to Word/Excel/PPT, compress PDF &amp; images to exact KB sizes, extract
              text from images (OCR), and build custom QR codes right in your browser for free.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Client-Side First • Zero Unnecessary Retention
            </div>
          </div>

          {/* Categories */}
          {TOOL_CATEGORIES.slice(0, 3).map((cat) => (
            <div key={cat.id} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {cat.name}
              </h3>
              <ul className="space-y-2">
                {getToolsByCategory(cat.id)
                  .slice(0, 6)
                  .map((tool) => (
                    <li key={tool.slug}>
                      <Link
                        href={`/${tool.slug}`}
                        className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Secondary Category Links */}
        <div className="mt-10 border-t border-border pt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {TOOL_CATEGORIES.slice(3).map((cat) => (
            <div key={cat.id} className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {cat.name}
              </h4>
              <ul className="space-y-1.5">
                {getToolsByCategory(cat.id)
                  .slice(0, 5)
                  .map((tool) => (
                    <li key={tool.slug}>
                      <Link
                        href={`/${tool.slug}`}
                        className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <p className="text-xs font-medium text-muted-foreground">
            © {new Date().getFullYear()} {SITE_NAME}. All tools free to use directly in your browser.
          </p>
          <div className="flex items-center gap-4 text-xs font-semibold text-muted-foreground">
            <Link href="/sitemap.xml" className="hover:text-foreground">
              Sitemap
            </Link>
            <Link href="/pdf-editor" className="hover:text-foreground">
              PDF Editor
            </Link>
            <Link href="/compress-pdf" className="hover:text-foreground">
              Compress to KB
            </Link>
            <Link href="/ocr" className="hover:text-foreground">
              Image Text Extractor
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
