import type { MetadataRoute } from "next";
import { guidePath, guides } from "@/domain/guides";
import { appUrl } from "@/lib/app-url";

// The pages anyone can open without a session. A traveller's own trips, their
// account and what they saved are not here, and never should be. Without an
// origin (APP_URL) there is no address to give, so the list is empty.
const PUBLIC = [
  "/",
  "/new",
  "/routes",
  ...guides.map(guidePath),
  "/explore",
  "/plans",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return base ? PUBLIC.map((path) => ({ url: new URL(path, base).href })) : [];
}
