import type { MetadataRoute } from "next";
import { PRIVATE_PREFIXES } from "@/lib/routes";
import { siteUrl } from "@/lib/siteUrl";

/**
 * /robots.txt: todo el contenido público se puede rastrear (Google lo necesita para aprobar y
 * ubicar los anuncios). Lo privado no: igual pide sesión, pero así no gasta rastreo.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [...PRIVATE_PREFIXES.map((p) => `${p}/`), ...PRIVATE_PREFIXES, "/ventana/", "/api/", "/auth/"],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
