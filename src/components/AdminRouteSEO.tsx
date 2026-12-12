import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { PAGE_DEFAULTS } from "@/config/page-defaults";
import { apiFetchContent } from "@/lib/api";
import PageSEO from "@/components/PageSEO";

const DEFAULT_OG_IMAGE = "https://infinitivecloud.com/og-image.png";
const BASE_URL = "https://infinitivecloud.com";

const STATIC_PAGE_KEYS: Record<string, string> = {
  "/": "home",
  "/about": "about",
  "/pricing": "pricing",
  "/careers": "careers",
  "/blog": "blog",
  "/contact": "contact",
  "/quote": "quote",
  "/privacy": "privacy",
  "/terms": "terms",
  "/sla": "sla",
  "/refund": "refund",
  "/solutions": "solutions",
  "/knowledgebase": "knowledgebase",
  "/solutions/shared-hosting": "shared-hosting",
  "/solutions/vps-hosting": "vps-hosting",
  "/solutions/cloud-hosting": "cloud-hosting",
  "/solutions/dedicated-servers": "dedicated-servers",
  "/solutions/reseller-hosting": "reseller-hosting",
  "/solutions/wordpress-hosting": "wordpress-hosting",
  "/solutions/woocommerce-hosting": "woocommerce-hosting",
  "/solutions/nodejs-hosting": "nodejs-hosting",
  "/solutions/n8n-hosting": "n8n-hosting",
  "/solutions/openclaw": "openclaw",
  "/solutions/vps-server": "vps-server",
  "/solutions/gpu-dedicated-server": "gpu-server",
  "/solutions/streaming-servers": "streaming-servers",
  "/solutions/server-management": "server-management",
  "/solutions/server-licenses": "server-licenses",
  "/solutions/domains": "domains",
  "/solutions/ssl-certificates": "ssl-certificates",
  "/solutions/email-security": "email-security",
  "/solutions/google-workspace": "google-workspace",
  "/solutions/cloud-migration": "cloud-migration",
  "/solutions/web-development": "web-development",
  "/solutions/mobile-apps": "mobile-apps",
  "/solutions/ai-solutions": "ai-solutions",
  "/solutions/odoo-solutions": "odoo-solutions",
};

const absoluteUrl = (pathOrUrl: string) => {
  if (!pathOrUrl) return "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${BASE_URL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
};

export default function AdminRouteSEO() {
  const { pathname } = useLocation();
  const pageKey = STATIC_PAGE_KEYS[pathname.replace(/\/$/, "") || "/"];
  const [content, setContent] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    let alive = true;
    setContent(null);

    if (!pageKey) return;

    apiFetchContent(pageKey).then((saved) => {
      if (!alive) return;
      setContent({ ...(PAGE_DEFAULTS[pageKey] ?? {}), ...(saved ?? {}) });
    });

    return () => {
      alive = false;
    };
  }, [pageKey]);

  if (!pageKey || !content) return null;

  const canonical = absoluteUrl(content.canonical || pathname);
  const title = content.meta_title || PAGE_DEFAULTS[pageKey]?.meta_title;
  const description = content.meta_description || PAGE_DEFAULTS[pageKey]?.meta_description;

  if (!title || !description) return null;

  return (
    <PageSEO
      title={title}
      description={description}
      canonical={canonical}
      keywords={content.meta_keywords}
      noindex={content.robots?.includes("noindex")}
      ogTitle={content.og_title || title}
      ogDescription={content.og_description || description}
      ogImage={content.og_image || DEFAULT_OG_IMAGE}
    />
  );
}
