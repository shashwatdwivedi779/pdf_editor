import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolPageShell } from "@/components/tool-page-shell";
import { ToolRenderer } from "@/components/tools/tool-renderer";
import { TOOLS, getToolBySlug } from "@/lib/tools-registry";
import { SITE_NAME, SITE_URL } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ tool: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool: slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return {};

  const canonical = `${SITE_URL}/${tool.slug}`;

  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    keywords: tool.keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: SITE_NAME,
      title: `${tool.seoTitle} | ${SITE_NAME}`,
      description: tool.seoDescription,
      images: [
        {
          url: "/ShashDoc_logo.webp",
          width: 1024,
          height: 1024,
          alt: `${tool.name} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: tool.seoTitle,
      description: tool.seoDescription,
      images: ["/ShashDoc_logo.webp"],
    },
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ tool: string }>;
}) {
  const { tool: slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const isWideWorkspace = slug === "pdf-editor" || slug === "pdf-maker" || slug === "qr-code-generator";

  return (
    <ToolPageShell
      tool={tool}
      fullWidthWorkspace={slug === "pdf-editor"}
      hideSidebarAd={isWideWorkspace}
    >
      <ToolRenderer slug={tool.slug} />
    </ToolPageShell>
  );
}
