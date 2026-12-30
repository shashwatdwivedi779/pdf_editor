import * as React from "react";
import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { NavigationProgress } from "@/components/navigation-progress";
import { SITE_NAME, SITE_URL } from "@/lib/utils";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#090b10" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: `${SITE_NAME} — Free Online PDF Editor, PDF Maker, Converter, KB Compressor & OCR`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "ShashDoc (igec-shash.in) — Free Online PDF Editor & PDF Maker. Edit PDF text, create PDFs, convert PDF to Word/Excel/PPT/JPG, compress PDF & photos to exact KB (50KB, 100KB), extract text from images (OCR), and build QR codes privately in your browser.",
  keywords: [
    "PDF editor",
    "free online PDF editor",
    "PDF maker",
    "online PDF maker free",
    "create PDF online",
    "edit PDF online free",
    "ShashDoc",
    "PDF to Word converter",
    "PDF to Word convertor",
    "image text extractor",
    "extract text from image",
    "compress PDF to 50KB",
    "compress PDF to 100KB",
    "compress image to 20KB",
    "compress image to 50KB",
    "merge PDF online free",
    "split PDF",
    "JPG to PDF",
    "PDF to JPG",
    "QR code generator with logo",
    "OCR PDF",
    "protect PDF with password",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [{ url: "/ShashDoc_logo.webp", type: "image/webp" }],
    shortcut: [{ url: "/ShashDoc_logo.webp", type: "image/webp" }],
    apple: [{ url: "/ShashDoc_logo.webp", type: "image/webp" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Everything You Need to Work with PDF`,
    description:
      "Edit PDFs, convert PDF to Word/Excel/PPT, compress PDF & photos to exact KB size, extract text from images (OCR), and create custom QR codes free.",
    url: SITE_URL,
    images: [
      {
        url: "/ShashDoc_logo.webp",
        width: 1024,
        height: 1024,
        alt: `${SITE_NAME} — PDF, Image & QR Toolkit`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Free PDF Editor, Converter, Exact KB Compressor & OCR`,
    description:
      "All-in-one browser-powered PDF & document workspace. Fast, private, zero watermarks.",
    images: ["/ShashDoc_logo.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  category: "productivity",
  other: {
    "google-adsense-account": "ca-pub-8669544189706416",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8669544189706416"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased selection:bg-primary/20 selection:text-foreground">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <React.Suspense fallback={null}>
            <NavigationProgress />
          </React.Suspense>
          <div className="relative flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <Toaster richColors position="bottom-right" closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
