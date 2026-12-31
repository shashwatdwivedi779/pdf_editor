import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/utils";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Free Online PDF Editor, PDF Maker, Converter & OCR Suite`,
    short_name: SITE_NAME,
    description:
      "Edit PDFs, convert PDF to Word/Excel/PPT/JPG, compress PDF & images to exact KB size, extract text from images (OCR), and create custom QR codes privately in your browser.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6fa",
    theme_color: "#3730a3",
    icons: [
      {
        src: "/favicon-48x48.png",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "/favicon-96x96.png",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
