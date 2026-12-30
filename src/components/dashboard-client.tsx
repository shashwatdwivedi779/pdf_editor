"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  ShieldCheck,
  Zap,
  Globe,
  ArrowRight,
  X,
  Star,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/brand-logo";
import { ToolIcon } from "@/components/tool-icon";
import { AdSlot } from "@/components/ad-slot";
import {
  TOOL_CATEGORIES,
  TOOLS,
  getPopularTools,
  getToolsByCategory,
  type ToolCategoryId,
  type ToolDefinition,
} from "@/lib/tools-registry";
import { cn } from "@/lib/utils";

const ToolCard = React.memo(function ToolCard({
  tool,
  isOpening,
  onOpen,
  onPrefetch,
}: {
  tool: ToolDefinition;
  isOpening: boolean;
  onOpen: (slug: string) => void;
  onPrefetch: (slug: string) => void;
}) {
  return (
    <Link
      href={`/${tool.slug}`}
      onClick={() => onOpen(tool.slug)}
      onMouseEnter={() => onPrefetch(tool.slug)}
      onFocus={() => onPrefetch(tool.slug)}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] dark:shadow-none transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isOpening ? "border-primary ring-2 ring-primary/25 bg-primary/[0.03]" : "border-border"
      )}
    >
      <div>
        <div className="mb-3.5 flex items-start justify-between gap-2">
          <div
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105",
              tool.color
            )}
          >
            {isOpening ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ToolIcon name={tool.icon} className="h-5 w-5" />
            )}
          </div>
          {tool.badge && (
            <Badge
              variant="secondary"
              className="text-[10px] font-bold border border-border/80 text-foreground"
            >
              {tool.badge}
            </Badge>
          )}
        </div>
        <h3 className="font-bold text-base tracking-tight text-foreground group-hover:text-primary transition-colors">
          {tool.name}
        </h3>
        <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed line-clamp-2">
          {tool.shortDescription}
        </p>
      </div>
      <div className="mt-4 flex items-center text-xs font-bold text-primary">
        <span>{isOpening ? "Opening tool..." : "Open tool"}</span>
        {isOpening ? (
          <Loader2 className="ml-1.5 h-3.5 w-3.5 animate-spin" />
        ) : (
          <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        )}
      </div>
    </Link>
  );
});

export function DashboardClient() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const deferredSearch = React.useDeferredValue(search);
  const [activeCategory, setActiveCategory] = React.useState<ToolCategoryId | "all">("all");
  const [openingSlug, setOpeningSlug] = React.useState<string | null>(null);
  const prefetchedRef = React.useRef<Set<string>>(new Set());

  const handlePrefetch = React.useCallback(
    (slug: string) => {
      if (prefetchedRef.current.has(slug)) return;
      prefetchedRef.current.add(slug);
      router.prefetch(`/${slug}`);
    },
    [router]
  );

  const handleOpen = React.useCallback((slug: string) => {
    setOpeningSlug(slug);
  }, []);

  // Support URL ?q= search query (for Google Sitelinks Searchbox)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) setSearch(q);
  }, []);

  const popularTools = React.useMemo(() => getPopularTools(), []);

  const searchResults = React.useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return null;
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q)) ||
        t.category.toLowerCase().includes(q)
    );
  }, [deferredSearch]);

  const visibleCategories = React.useMemo(() => {
    if (activeCategory === "all") return TOOL_CATEGORIES;
    return TOOL_CATEGORIES.filter((c) => c.id === activeCategory);
  }, [activeCategory]);

  return (
    <div>
      {/* Hero Section — Crisp high-contrast card surface with subtle architectural tint */}
      <section className="relative overflow-hidden border-b border-border bg-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(55,48,163,0.08),_transparent_58%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.18),_transparent_60%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 flex flex-col items-center gap-3">
              <BrandLogo
                variant="full"
                className="h-20 w-20 rounded-2xl shadow-md ring-1 ring-border"
              />
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                ShashDoc • 34 Free Browser-Powered PDF, Image, OCR &amp; QR Tools
              </div>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[54px] leading-[1.1]">
              Everything You Need to{" "}
              <span className="text-primary">Work with PDF</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base font-medium text-muted-foreground sm:text-lg leading-relaxed">
              Create, edit, convert, compress to exact KB size, extract text from images, and
              manage documents online for free—100% private in your browser.
            </p>

            {/* Search Bar */}
            <div className="mx-auto mt-8 max-w-xl">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-4 h-5 w-5 text-muted-foreground" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Try: image text extractor, pdf to word convertor, compress to 50kb..."
                  aria-label="Search PDF and document tools"
                  className="h-13 w-full rounded-2xl border-2 border-border bg-background pl-12 pr-12 text-sm font-medium text-foreground shadow-xs outline-none transition-all placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/15"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick CTA Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/pdf-editor">
                  Open PDF Editor
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/compress-pdf">Compress PDF to Exact KB</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/ocr">Image Text Extractor</Link>
              </Button>
            </div>

            {/* Trust Highlights */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-foreground/85">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Files stay private on your device
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Zero lag • Instant local processing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-primary" />
                Works on desktop, tablet &amp; mobile
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Top Banner Ad */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <AdSlot placement="header" />
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-14">
        {/* Search Results Mode */}
        {searchResults ? (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Search Results ({searchResults.length})
              </h2>
              <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                Show all tools
              </Button>
            </div>
            {searchResults.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                <p className="text-base font-bold text-foreground">
                  No tools found matching &ldquo;{search}&rdquo;
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try searching for merge, edit, compress 50kb, pdf to word, image text extractor, or qr.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {searchResults.map((tool) => (
                  <ToolCard
                    key={tool.slug}
                    tool={tool}
                    isOpening={openingSlug === tool.slug}
                    onOpen={handleOpen}
                    onPrefetch={handlePrefetch}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Frequently Used Tools */}
            <section aria-labelledby="frequent-tools-heading" className="space-y-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary mb-1">
                    <Star className="h-3.5 w-3.5 fill-primary" />
                    Most Popular
                  </div>
                  <h2
                    id="frequent-tools-heading"
                    className="text-2xl font-extrabold tracking-tight text-foreground"
                  >
                    Frequently Used Tools
                  </h2>
                </div>
                <p className="text-sm font-medium text-muted-foreground">
                  Jump straight into our fastest everyday document workflows.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {popularTools.map((tool) => (
                  <ToolCard
                    key={tool.slug}
                    tool={tool}
                    isOpening={openingSlug === tool.slug}
                    onOpen={handleOpen}
                    onPrefetch={handlePrefetch}
                  />
                ))}
              </div>
            </section>

            {/* Category Filter Pills */}
            <div className="sticky top-16 z-30 -mx-4 bg-card/95 px-4 py-3 backdrop-blur-md border-y border-border sm:mx-0 sm:rounded-2xl sm:border sm:px-4 shadow-xs">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setActiveCategory("all")}
                  className={cn(
                    "shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    activeCategory === "all"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-foreground hover:bg-accent"
                  )}
                >
                  All Categories ({TOOLS.length})
                </button>
                {TOOL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      "shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                      activeCategory === cat.id
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted text-foreground hover:bg-accent"
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Categorized Tool Sections */}
            <div className="space-y-14">
              {visibleCategories.map((cat, idx) => {
                const catTools = getToolsByCategory(cat.id);
                return (
                  <React.Fragment key={cat.id}>
                    <section id={cat.id} className="space-y-5 scroll-mt-32">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "h-7 w-1.5 rounded-full bg-gradient-to-b",
                              cat.accent
                            )}
                          />
                          <div>
                            <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                              {cat.name}
                            </h2>
                            <p className="text-sm font-medium text-muted-foreground">
                              {cat.description}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className="self-start sm:self-auto bg-card font-bold text-foreground"
                        >
                          {catTools.length} {catTools.length === 1 ? "tool" : "tools"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {catTools.map((tool) => (
                          <ToolCard
                            key={tool.slug}
                            tool={tool}
                            isOpening={openingSlug === tool.slug}
                            onOpen={handleOpen}
                            onPrefetch={handlePrefetch}
                          />
                        ))}
                      </div>
                    </section>

                    {idx === 2 && <AdSlot placement="content" />}
                  </React.Fragment>
                );
              })}
            </div>
          </>
        )}

        {/* Footer Ad */}
        <AdSlot placement="footer" />
      </div>
    </div>
  );
}
