import type { MetadataRoute } from "next";
import { getStoreCompany } from "@backend/lib/settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const company = await getStoreCompany();

  return {
    name: company.name,
    short_name: company.shortName,
    description: company.seoDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#f3f6f9",
    theme_color: "#06192d",
    lang: "en-RW",
    categories: ["shopping", "electronics"],
    icons: [
      {
        src: company.faviconUrl || company.logoUrl || "/smartlink-logo.png",
        sizes: "any",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
