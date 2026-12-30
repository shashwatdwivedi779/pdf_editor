import { DashboardClient } from "@/components/dashboard-client";
import { TOOLS } from "@/lib/tools-registry";
import { SITE_NAME, SITE_URL } from "@/lib/utils";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        alternateName: ["ShashDoc PDF", "ShashDoc Online PDF Tools"],
        url: SITE_URL,
        description:
          "Free all-in-one PDF & Document Workspace: PDF editor, PDF to Word converter, exact KB PDF & image compressor, image text extractor (OCR), PDF maker, and QR code generator.",
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/ShashDoc_logo.webp`,
      },
      {
        "@type": "ItemList",
        name: `${SITE_NAME} Free Online PDF & Document Tools`,
        numberOfItems: TOOLS.length,
        itemListElement: TOOLS.slice(0, 16).map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: t.name,
          url: `${SITE_URL}/${t.slug}`,
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DashboardClient />
    </>
  );
}
