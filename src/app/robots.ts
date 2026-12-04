import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            // Áreas privadas e utilitárias. Login, busca e filtros usam noindex/canonical no próprio HTML.
            disallow: ["/panel", "/settings", "/notifications", "/api", "/design-system"],
        },
        sitemap: `${siteUrl()}/sitemap.xml`,
        host: siteUrl(),
    };
}
