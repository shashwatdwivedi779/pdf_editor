"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Moon,
  Sun,
  Search,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import { ToolIcon } from "@/components/tool-icon";
import { TOOL_CATEGORIES, TOOLS, getToolsByCategory } from "@/lib/tools-registry";
import { SITE_NAME, cn } from "@/lib/utils";

export function Header() {
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(query);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMegaOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredTools = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 10);
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDescription.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
    ).slice(0, 12);
  }, [deferredQuery]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-card/95 backdrop-blur-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <BrandLogo
                variant="mark"
                className="h-10 w-10 transition-transform duration-150 group-hover:scale-105"
              />
              <div className="flex flex-col">
                <span className="text-base font-extrabold tracking-tight leading-none text-foreground">
                  {SITE_NAME}
                </span>
                <span className="text-[10px] font-bold text-muted-foreground tracking-wider mt-0.5">
                  PDF • IMAGE • QR TOOLKIT
                </span>
              </div>
            </Link>

            {/* Primary Nav */}
            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
              <Link
                href="/pdf-editor"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors"
              >
                PDF Editor
              </Link>
              <Link
                href="/merge-pdf"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors"
              >
                Merge
              </Link>
              <Link
                href="/compress-pdf"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors"
              >
                Compress KB
              </Link>
              <Link
                href="/ocr"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors"
              >
                Image OCR
              </Link>
              <Link
                href="/qr-code-generator"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors"
              >
                QR Studio
              </Link>
              <div
                className="relative"
                onMouseEnter={() => setMegaOpen(true)}
                onMouseLeave={() => setMegaOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setMegaOpen((o) => !o)}
                  aria-expanded={megaOpen}
                  className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
                >
                  All Tools
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform", megaOpen && "rotate-180")}
                  />
                </button>

                {megaOpen && (
                  <div className="absolute left-0 top-full pt-2 w-[780px] -translate-x-24">
                    <div className="rounded-2xl border border-border bg-popover p-5 shadow-2xl grid grid-cols-4 gap-5">
                      {TOOL_CATEGORIES.map((cat) => (
                        <div key={cat.id} className="space-y-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            {cat.shortName}
                          </p>
                          <ul className="space-y-1">
                            {getToolsByCategory(cat.id)
                              .slice(0, 6)
                              .map((tool) => (
                                <li key={tool.slug}>
                                  <Link
                                    href={`/${tool.slug}`}
                                    onClick={() => setMegaOpen(false)}
                                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-semibold text-foreground hover:bg-accent hover:text-primary transition-colors"
                                  >
                                    <ToolIcon name={tool.icon} className="h-3.5 w-3.5 shrink-0 text-primary" />
                                    <span className="truncate">{tool.name}</span>
                                  </Link>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search all tools"
              className="hidden sm:flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Search tools...</span>
              <kbd className="ml-2 rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-mono font-semibold text-foreground">
                Ctrl K
              </kbd>
            </button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              aria-label="Search tools"
              className="sm:hidden"
            >
              <Search className="h-4 w-4" />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Toggle light and dark theme"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            <Button asChild size="sm" className="hidden md:inline-flex">
              <Link href="/pdf-editor">
                <Sparkles className="h-3.5 w-3.5" />
                Open Editor
              </Link>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Toggle menu"
              onClick={() => setMobileOpen((o) => !o)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-border bg-card px-4 py-4 lg:hidden max-h-[80vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2 mb-4">
              <Button asChild variant="default" size="sm" onClick={() => setMobileOpen(false)}>
                <Link href="/pdf-editor">PDF Editor</Link>
              </Button>
              <Button asChild variant="outline" size="sm" onClick={() => setMobileOpen(false)}>
                <Link href="/compress-pdf">Compress to KB</Link>
              </Button>
            </div>
            <div className="space-y-4">
              {TOOL_CATEGORIES.map((cat) => (
                <div key={cat.id}>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    {cat.name}
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {getToolsByCategory(cat.id).map((tool) => (
                      <Link
                        key={tool.slug}
                        href={`/${tool.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-foreground hover:bg-accent"
                      >
                        <ToolIcon name={tool.icon} className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="truncate">{tool.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Command Palette Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 backdrop-blur-xs p-4 pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any tool (e.g., image text extractor, pdf to word, 50kb compress)..."
                className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-2">
              {filteredTools.length === 0 ? (
                <p className="py-10 text-center text-sm font-medium text-muted-foreground">
                  No tools match &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <ul className="space-y-1">
                  {filteredTools.map((tool) => (
                    <li key={tool.slug}>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                          router.push(`/${tool.slug}`);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-accent transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                              tool.color
                            )}
                          >
                            <ToolIcon name={tool.icon} className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">{tool.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {tool.shortDescription}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
