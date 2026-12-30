import * as React from "react";
import Link from "next/link";
import { ChevronRight, CheckCircle2, Shield, ArrowRight, Search } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/primitives";
import { AdSlot } from "@/components/ad-slot";
import { ToolIcon } from "@/components/tool-icon";
import { getToolBySlug, type ToolDefinition } from "@/lib/tools-registry";
import { SITE_NAME, SITE_URL, cn } from "@/lib/utils";

interface ToolPageShellProps {
  tool: ToolDefinition;
  children: React.ReactNode;
  fullWidthWorkspace?: boolean;
  hideSidebarAd?: boolean;
}

export function ToolPageShell({
  tool,
  children,
  fullWidthWorkspace = false,
  hideSidebarAd = false,
}: ToolPageShellProps) {
  const relatedTools = tool.relatedSlugs
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is ToolDefinition => Boolean(t));

  const canonicalUrl = `${SITE_URL}/${tool.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `${tool.name} — ${SITE_NAME}`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any (Web Browser)",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        description: tool.seoDescription,
        featureList: tool.features,
        image: `${SITE_URL}/ShashDoc_logo.webp`,
        url: canonicalUrl,
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: SITE_URL,
          logo: `${SITE_URL}/ShashDoc_logo.webp`,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: `${SITE_NAME} Home`,
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: tool.name,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "HowTo",
        name: `How to use ${tool.name} on ${SITE_NAME}`,
        description: tool.seoDescription,
        step: tool.steps.map((text, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          text,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: tool.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Header Banner Ad — clearly separated from controls and never shown over full-canvas editor */}
      {!fullWidthWorkspace && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <AdSlot placement="header" />
        </div>
      )}

      {/* Main Tool Section */}
      <section
        className={cn(
          "mx-auto px-4 py-6 sm:px-6 lg:px-8",
          fullWidthWorkspace ? "max-w-[1600px]" : "max-w-7xl"
        )}
      >
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <Link href="/" className="hover:text-foreground transition-colors">
            {SITE_NAME}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-foreground">{tool.name}</span>
        </nav>

        {/* Title Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-xs",
                tool.color
              )}
            >
              <ToolIcon name={tool.icon} className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {tool.h1}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base leading-relaxed">
                {tool.subtitle}
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-600/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            100% Private Browser Processing
          </div>
        </div>

        {/* Interactive Workspace + Optional Desktop Sidebar Ad */}
        {fullWidthWorkspace || hideSidebarAd ? (
          <div className="w-full">{children}</div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
            <div className="min-w-0">{children}</div>
            <div className="hidden xl:flex flex-col gap-4">
              <AdSlot placement="sidebar" className="sticky top-20" />
            </div>
          </div>
        )}
      </section>

      {/* Content Ad Placement */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <AdSlot placement="content" />
      </div>

      {/* SEO Educational Content: Steps, Features, FAQs, Popular Queries, Related Tools */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* How to Use */}
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              How to use {tool.name}
            </h2>
            <ol className="space-y-3.5">
              {tool.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <span className="text-sm text-muted-foreground leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Key Features */}
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Why use {SITE_NAME} for {tool.name}?
            </h2>
            <ul className="space-y-3">
              {tool.features.map((feat, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm text-muted-foreground leading-relaxed">{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-bold tracking-tight text-foreground mb-2">
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {tool.faqs.map((faq, idx) => (
              <AccordionItem key={idx} value={`faq-${idx}`}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* Common Tasks / Search Tags (Semantic SEO Relevance) */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Search className="h-4 w-4 text-primary" />
            <h2>Popular {tool.name} Tasks</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {tool.keywords.map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center rounded-lg border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>

        {/* Related Tools */}
        {relatedTools.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Related Document Tools
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedTools.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/${rel.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                >
                  <div>
                    <div
                      className={cn(
                        "mb-3 flex h-10 w-10 items-center justify-center rounded-xl border",
                        rel.color
                      )}
                    >
                      <ToolIcon name={rel.icon} className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                      {rel.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {rel.shortDescription}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center text-xs font-semibold text-primary">
                    Open tool
                    <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Footer Ad Placement */}
        <AdSlot placement="footer" />
      </section>
    </div>
  );
}
