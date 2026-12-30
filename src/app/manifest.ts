import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/utils";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Free Online PDF Editor, Converter, Compressor & OCR Suite`,
    short_name: SITE_NAME,
    description:
      "Edit PDFs, convert PDF to Word/Excel/PPT/JPG, compress PDF & images to exact KB size, extract text from images (OCR), and create custom QR codes privately in your browser.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6fa",
    theme_color: "#3730a3",
    icons: [
      {
        src: "/ShashDoc_logo.webp",
        sizes: "512x512",
        type: "image/webp",
        purpose: "any",
      },
    ],
  };
}
