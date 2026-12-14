import type { MetadataRoute } from "next";
import { brandConfig } from "@/lib/config/brand";

export default function robots(): MetadataRoute.Robots {
  const base = brandConfig.appUrl.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/driver/register"],
        disallow: ["/admin", "/customer", "/api/", "/driver/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
