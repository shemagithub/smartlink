import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/product/", "/category/", "/installments", "/track"],
        disallow: [
          "/admin",
          "/admin/",
          "/account",
          "/account/",
          "/cart",
          "/checkout",
          "/checkout/",
          "/search",
          "/api/",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: ["/", "/shop", "/product/", "/category/", "/installments", "/track", "/sitemap.xml"],
        disallow: ["/admin", "/account", "/cart", "/checkout", "/api/"],
      },
      {
        userAgent: "GPTBot",
        allow: ["/", "/shop", "/product/", "/category/", "/installments"],
        disallow: ["/admin", "/account", "/cart", "/checkout", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
