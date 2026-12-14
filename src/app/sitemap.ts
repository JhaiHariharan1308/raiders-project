import type { MetadataRoute } from "next";
import { brandConfig } from "@/lib/config/brand";

const PUBLIC_ROUTES = [
  "",
  "/coverage",
  "/how-it-works",
  "/services",
  "/why-us",
  "/pricing",
  "/safety",
  "/about",
  "/faq",
  "/contact",
  "/register",
  "/login",
  "/driver/register",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = brandConfig.appUrl.replace(/\/$/, "");
  const now = new Date();
  return PUBLIC_ROUTES.map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/coverage" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/coverage" ? 0.9 : 0.6,
  }));
}
