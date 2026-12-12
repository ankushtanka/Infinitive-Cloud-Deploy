import { getClientConfig } from '@/lib/clientConfig';

export const getApiBase = (): string => {
  const configuredApiUrl = getClientConfig('VITE_API_URL');
  const envUrl = configuredApiUrl?.trim()?.replace(/\/$/, "");

  if (typeof window !== "undefined" && window.location) {
    const hostname = window.location.hostname;
    const isLocalhost =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]";

    if (!isLocalhost) {
      if (configuredApiUrl === undefined && (!envUrl || envUrl.includes("localhost") || envUrl.includes("127.0.0.1"))) {
        return "https://infinitive-cloud-backend.vercel.app";
      }
    }
  }

  return envUrl || "";
};

export const API_BASE = getApiBase();

async function parseError(res: Response, fallback: string): Promise<Error> {
  const err = await res.json().catch(() => ({ error: fallback, message: fallback })) as {
    error?: string;
    message?: string;
  };

  return new Error(err.error || err.message || fallback);
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export async function apiLogin(username: string, password: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw await parseError(res, "Invalid credentials");
  return (await res.json() as { token: string }).token;
}

// ── Content (existing pages) ──────────────────────────────────────────────────
export async function apiFetchContent(pageKey: string): Promise<Record<string, string>> {
  try {
    const res = await fetch(`${API_BASE}/api/content/${pageKey}`);
    if (!res.ok) return {};
    return res.json();
  } catch {
    return {};
  }
}

export async function apiSaveContent(
  pageKey: string,
  content: Record<string, string>,
  token: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/content/${pageKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(content),
  });
  if (!res.ok) {
    throw await parseError(res, "Failed to save");
  }
}

export async function apiResetContent(pageKey: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/content/${pageKey}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to reset");
}

// ── Pages (CMS) ───────────────────────────────────────────────────────────────
export interface CMSPage {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  scheduledAt: string | null;
  template: string;
  sections: CMSSection[];
  seo: CMSSeo;
  createdAt: string;
  updatedAt: string;
}

export interface CMSSection {
  id: string;
  type: "hero" | "cta" | "services" | "testimonials" | "pricing" | "faq" | "stats" | "text" | "custom";
  order: number;
  visible: boolean;
  data: Record<string, unknown>;
}

export interface CMSSeo {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  robots?: string;
  canonical?: string;
}

export async function apiGetPageBySlug(slug: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages/slug/${slug}`);
  if (!res.ok) throw new Error("Page not found");
  return res.json();
}

export async function apiGetAllPages(token: string): Promise<CMSPage[]> {
  const res = await fetch(`${API_BASE}/api/pages/all`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch pages");
  return res.json();
}

export async function apiGetPage(id: string, token: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Page not found");
  return res.json();
}

export async function apiCreatePage(data: Partial<CMSPage>, token: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw await parseError(res, "Failed to create page");
  }
  return res.json();
}

export async function apiUpdatePage(id: string, data: Partial<CMSPage>, token: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update page");
  return res.json();
}

export async function apiUpdatePageSections(id: string, sections: CMSSection[], token: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages/${id}/sections`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sections }),
  });
  if (!res.ok) throw new Error("Failed to save sections");
  return res.json();
}

export async function apiSetPageStatus(id: string, status: "draft" | "published", token: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update status");
  return res.json();
}

export async function apiDuplicatePage(id: string, token: string): Promise<CMSPage> {
  const res = await fetch(`${API_BASE}/api/pages/${id}/duplicate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to duplicate page");
  return res.json();
}

export async function apiDeletePage(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/pages/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to delete page");
}

// ── Blogs ─────────────────────────────────────────────────────────────────────
export interface CMSBlog {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featuredImage: string;
  status: "draft" | "published";
  scheduledAt: string | null;
  category: string;
  tags: string[];
  author: string;
  readTime: number;
  seo: CMSSeo;
  createdAt: string;
  updatedAt: string;
}

export async function apiGetAllBlogs(token: string): Promise<CMSBlog[]> {
  const res = await fetch(`${API_BASE}/api/blogs/all`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch blogs");
  return res.json();
}

export async function apiGetBlog(id: string, token: string): Promise<CMSBlog> {
  const res = await fetch(`${API_BASE}/api/blogs/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Blog not found");
  return res.json();
}

export async function apiCreateBlog(data: Partial<CMSBlog>, token: string): Promise<CMSBlog> {
  const res = await fetch(`${API_BASE}/api/blogs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw await parseError(res, "Failed to create blog");
  }
  return res.json();
}

export async function apiUpdateBlog(id: string, data: Partial<CMSBlog>, token: string): Promise<CMSBlog> {
  const res = await fetch(`${API_BASE}/api/blogs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update blog");
  return res.json();
}

export async function apiSetBlogStatus(id: string, status: "draft" | "published", token: string): Promise<CMSBlog> {
  const res = await fetch(`${API_BASE}/api/blogs/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update status");
  return res.json();
}

export async function apiDeleteBlog(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/blogs/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to delete blog");
}

// ── Menus ─────────────────────────────────────────────────────────────────────
export interface CMSMenuItem {
  id: string;
  label: string;
  url: string;
  target: "_self" | "_blank";
  children: CMSMenuItem[];
}

export interface CMSMenu {
  id: string;
  name: string;
  location: "header" | "footer" | "mega";
  items: CMSMenuItem[];
  updatedAt: string;
}

export async function apiGetAllMenus(token: string): Promise<CMSMenu[]> {
  const res = await fetch(`${API_BASE}/api/menus`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch menus");
  return res.json();
}

export async function apiSaveMenu(menu: CMSMenu, token: string): Promise<CMSMenu> {
  const method = menu.id ? "PUT" : "POST";
  const url = menu.id ? `${API_BASE}/api/menus/${menu.id}` : `${API_BASE}/api/menus`;
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(menu),
  });
  if (!res.ok) throw new Error("Failed to save menu");
  return res.json();
}

export async function apiDeleteMenu(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/menus/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to delete menu");
}

// ── SEO ───────────────────────────────────────────────────────────────────────

export interface SEOGlobal {
  siteTitle: string; titleSeparator: string; defaultDescription: string;
  defaultKeywords: string; googleAnalyticsId: string; googleSearchConsoleId: string;
  bingVerification: string; canonicalBase: string;
}

export interface SEOSchemaOrg {
  name: string; url: string; logo: string; description: string;
  email: string; phone: string; address: string; sameAs: string[];
}
export interface SEOSchemas {
  organization: SEOSchemaOrg;
  faqs: { question: string; answer: string }[];
  products: { name: string; description: string; price: string; currency: string }[];
  blogs: { name: string; description: string; url: string }[];
  reviews: { author: string; rating: number; text: string; itemName: string }[];
}
export interface SEOMonitorIssue {
  page: string;
  missing: string[];
  source: "static" | "cms" | "blog";
  editUrl: string;
  publicUrl: string;
  key?: string;
  id?: string;
}
export interface SEOMonitorResult {
  score: number;
  missingMeta: SEOMonitorIssue[];
  duplicateTitles: { title: string; pages: string[] }[];
  noIndexPages: string[];
  totalPages: number;
  totalIssues: number;
}

export async function apiGetSEOGlobal(): Promise<SEOGlobal> {
  return fetch(`${API_BASE}/api/seo/global`).then((r) => r.json());
}
export async function apiSaveSEOGlobal(data: SEOGlobal, token: string): Promise<SEOGlobal> {
  const res = await fetch(`${API_BASE}/api/seo/global`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save");
  return res.json();
}
export async function apiGetRobots(): Promise<string> {
  return fetch(`${API_BASE}/api/seo/robots`).then((r) => r.text());
}
export async function apiSaveRobots(content: string, token: string): Promise<void> {
  await fetch(`${API_BASE}/api/seo/robots`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content }),
  });
}
export interface SitemapResult { xml: string; stats: { total: number; staticPages: number; cmsPages: number; blogPages: number } }
export async function apiGetSitemap(): Promise<SitemapResult> {
  const res = await fetch(`${API_BASE}/api/seo/sitemap`, { headers: { Accept: "application/json" } });
  return res.json();
}
export async function apiGetSchemas(): Promise<SEOSchemas> {
  return fetch(`${API_BASE}/api/seo/schemas`).then((r) => r.json());
}
export async function apiSaveSchemas(data: SEOSchemas, token: string): Promise<SEOSchemas> {
  const res = await fetch(`${API_BASE}/api/seo/schemas`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save");
  return res.json();
}
export async function apiGetSEOMonitor(token: string): Promise<SEOMonitorResult> {
  const res = await fetch(`${API_BASE}/api/seo/monitor`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Failed to fetch monitor");
  return res.json();
}

// ── Pricing Engine ────────────────────────────────────────────────────────────
export interface CurrencyRate {
  code: string;
  symbol: string;
  rate: number;
  isDefault: boolean;
  name: string;
}

export interface ProductPriceOverride {
  pid?: number | null;
  planKey?: string;
  name?: string;
  category?: string;
  monthlyPrice?: number;
  quarterlyPrice?: number;
  annualPrice?: number;
  discountPct?: number;
  customBadge?: string;
}

export interface DynamicPricingEngineSettings {
  gstPercent: number;
  gstRate: number;
  monthlyDiscountPct: number;
  quarterlyDiscountPct: number;
  annualDiscountPct: number;
  currencies: CurrencyRate[];
  productOverrides: Record<string, ProductPriceOverride>;
  updatedAt?: string;
}

export async function apiGetPricingEngine(): Promise<DynamicPricingEngineSettings> {
  try {
    const res = await fetch(`${API_BASE}/api/pricing-engine`);
    if (!res.ok) throw new Error("Failed to fetch pricing engine settings");
    return res.json();
  } catch {
    return {
      gstPercent: 18,
      gstRate: 0.18,
      monthlyDiscountPct: 0,
      quarterlyDiscountPct: 10,
      annualDiscountPct: 20,
      currencies: [
        { code: "INR", symbol: "₹", rate: 1.0, isDefault: true, name: "Indian Rupee" },
        { code: "USD", symbol: "$", rate: 0.012, isDefault: false, name: "US Dollar" },
        { code: "EUR", symbol: "€", rate: 0.011, isDefault: false, name: "Euro" },
        { code: "GBP", symbol: "£", rate: 0.0095, isDefault: false, name: "British Pound" },
      ],
      productOverrides: {},
    };
  }
}

export async function apiSavePricingEngine(
  data: Partial<DynamicPricingEngineSettings>,
  token: string
): Promise<DynamicPricingEngineSettings> {
  const res = await fetch(`${API_BASE}/api/pricing-engine`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to save pricing engine settings");
  const result = await res.json();
  return result.settings;
}

// ── Forms (Nodemailer API) ───────────────────────────────────────────────────
export async function apiSubmitContactForm(payload: Record<string, any>): Promise<void> {
  const res = await fetch(`${API_BASE}/api/forms/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseError(res, "Failed to submit contact request");
}

export async function apiSubmitInternshipForm(formData: FormData): Promise<void> {
  const res = await fetch(`${API_BASE}/api/forms/internship`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw await parseError(res, "Failed to submit internship application");
}

export async function apiSubmitExpertCallback(payload: Record<string, any>): Promise<void> {
  const res = await fetch(`${API_BASE}/api/forms/expert-callback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseError(res, "Failed to submit callback request");
}

// ── Coupons ──────────────────────────────────────────────────────────────────
export interface CMSCoupon {
  _id?: string;
  code: string;
  description?: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  expiryDate?: string | Date | null;
  usageLimitTotal?: number | null;
  usageCount?: number;
  usageLimitPerUser?: number;
  productSpecific?: {
    enabled: boolean;
    pids: number[];
    categories: string[];
  };
  isAffiliate?: boolean;
  affiliateCode?: string;
  firstTimeUserOnly?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CouponValidationResult {
  valid: boolean;
  code?: string;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  discountAmount?: number;
  isAffiliate?: boolean;
  affiliateCode?: string;
  description?: string;
  message?: string;
}

export async function apiGetAllCoupons(token: string): Promise<CMSCoupon[]> {
  const res = await fetch(`${API_BASE}/api/coupons/all`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch coupons");
  return res.json();
}

export async function apiCreateCoupon(data: Partial<CMSCoupon>, token: string): Promise<CMSCoupon> {
  const res = await fetch(`${API_BASE}/api/coupons`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to create coupon");
  return res.json();
}

export async function apiUpdateCoupon(id: string, data: Partial<CMSCoupon>, token: string): Promise<CMSCoupon> {
  const res = await fetch(`${API_BASE}/api/coupons/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to update coupon");
  return res.json();
}

export async function apiDeleteCoupon(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/coupons/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to delete coupon");
}

export async function apiValidateCoupon(payload: {
  code: string;
  orderAmount: number;
  items?: any[];
  isNewCustomer?: boolean;
}): Promise<CouponValidationResult> {
  const res = await fetch(`${API_BASE}/api/coupons/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok && !data.message) {
    throw new Error("Failed to validate promo code");
  }
  return data;
}

export async function apiGetPublicCoupons(): Promise<CMSCoupon[]> {
  try {
    const res = await fetch(`${API_BASE}/api/coupons/public`);
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

// ── Lead Management CRM ───────────────────────────────────────────────────────
export type LeadSource =
  | "Contact Form"
  | "WhatsApp"
  | "Landing Page"
  | "Expert Callback"
  | "Custom Quote"
  | "Manual";

export type LeadStatus =
  | "New Lead"
  | "Contacted"
  | "Qualified"
  | "Proposal Sent"
  | "Won"
  | "Lost";

export interface CMSLeadNote {
  _id?: string;
  note: string;
  author: string;
  createdAt?: string;
}

export interface CMSLead {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  service?: string;
  source: LeadSource;
  status: LeadStatus;
  value: number;
  message?: string;
  notes: CMSLeadNote[];
  assignedTo?: string;
  meta?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface LeadStats {
  totalLeads: number;
  newLeadsToday: number;
  totalPipelineValue: number;
  totalWonValue: number;
  conversionRate: number;
  byStatus: Record<LeadStatus, number>;
  bySource: Record<string, number>;
}

export async function apiGetLeads(
  token: string,
  params?: { status?: string; source?: string; search?: string }
): Promise<{ success: boolean; count: number; leads: CMSLead[] }> {
  const query = new URLSearchParams();
  if (params?.status) query.append("status", params.status);
  if (params?.source) query.append("source", params.source);
  if (params?.search) query.append("search", params.search);

  const res = await fetch(`${API_BASE}/api/leads?${query.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch leads");
  return res.json();
}

export async function apiGetLeadStats(token: string): Promise<LeadStats> {
  const res = await fetch(`${API_BASE}/api/leads/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch lead stats");
  return res.json();
}

export async function apiCreateLead(data: Partial<CMSLead>): Promise<{ success: boolean; lead: CMSLead }> {
  const res = await fetch(`${API_BASE}/api/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to submit lead");
  return res.json();
}

export async function apiUpdateLeadStatus(
  id: string,
  status: LeadStatus,
  token: string,
  note?: string
): Promise<{ success: boolean; lead: CMSLead }> {
  const res = await fetch(`${API_BASE}/api/leads/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status, note }),
  });
  if (!res.ok) throw await parseError(res, "Failed to update lead status");
  return res.json();
}

export async function apiUpdateLead(
  id: string,
  data: Partial<CMSLead>,
  token: string
): Promise<{ success: boolean; lead: CMSLead }> {
  const res = await fetch(`${API_BASE}/api/leads/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to update lead");
  return res.json();
}

export async function apiAddLeadNote(
  id: string,
  note: string,
  token: string,
  author = "Admin"
): Promise<{ success: boolean; lead: CMSLead }> {
  const res = await fetch(`${API_BASE}/api/leads/${id}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ note, author }),
  });
  if (!res.ok) throw await parseError(res, "Failed to add note");
  return res.json();
}

export async function apiDeleteLead(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/leads/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete lead");
}

// ── Email Marketing System ───────────────────────────────────────────────────
export interface CMSEmailCampaign {
  _id: string;
  title: string;
  subject: string;
  content: string;
  segment: "All Clients" | "CRM Leads" | "Subscribers" | "Abandoned Cart" | "Custom";
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  scheduledAt?: string;
  sentAt?: string;
  stats: {
    totalSent: number;
    successCount: number;
    failCount: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CMSEmailTemplate {
  _id: string;
  name: string;
  subject: string;
  category: "welcome" | "cart" | "renewal" | "payment" | "promotional" | "custom";
  content: string;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CMSEmailSubscriber {
  _id: string;
  email: string;
  name?: string;
  status: "subscribed" | "unsubscribed";
  source: string;
  createdAt: string;
}

export interface EmailMarketingStats {
  totalEmailsSent: number;
  totalSuccess: number;
  totalFailed: number;
  activeSubscribers: number;
  totalLeads: number;
  openRate: number;
  campaignsCount: number;
}

export async function apiGetEmailStats(token: string): Promise<EmailMarketingStats> {
  const res = await fetch(`${API_BASE}/api/email-marketing/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch email stats");
  return res.json();
}

export async function apiGetCampaigns(token: string): Promise<CMSEmailCampaign[]> {
  const res = await fetch(`${API_BASE}/api/email-marketing/campaigns`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch campaigns");
  const data = await res.json();
  return data.campaigns || [];
}

export async function apiCreateCampaign(
  data: Partial<CMSEmailCampaign>,
  token: string
): Promise<{ success: boolean; campaign: CMSEmailCampaign }> {
  const res = await fetch(`${API_BASE}/api/email-marketing/campaigns`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to create campaign");
  return res.json();
}

export async function apiSendCampaign(
  id: string,
  token: string,
  customRecipients?: string[]
): Promise<{ success: boolean; message: string; stats: any }> {
  const res = await fetch(`${API_BASE}/api/email-marketing/campaigns/${id}/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ customRecipients }),
  });
  if (!res.ok) throw await parseError(res, "Failed to send campaign");
  return res.json();
}

export async function apiDeleteCampaign(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/email-marketing/campaigns/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete campaign");
}

export async function apiGetEmailTemplates(token: string): Promise<CMSEmailTemplate[]> {
  const res = await fetch(`${API_BASE}/api/email-marketing/templates`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch templates");
  const data = await res.json();
  return data.templates || [];
}

export async function apiSaveEmailTemplate(
  data: Partial<CMSEmailTemplate>,
  token: string
): Promise<{ success: boolean; template: CMSEmailTemplate }> {
  const res = await fetch(`${API_BASE}/api/email-marketing/templates`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to save template");
  return res.json();
}

export async function apiDeleteEmailTemplate(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/email-marketing/templates/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete template");
}

export async function apiGetSubscribers(token: string): Promise<CMSEmailSubscriber[]> {
  const res = await fetch(`${API_BASE}/api/email-marketing/subscribers`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch subscribers");
  const data = await res.json();
  return data.subscribers || [];
}

export async function apiSubscribeEmail(
  email: string,
  name?: string,
  source?: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/email-marketing/subscribers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, name, source }),
  });
  if (!res.ok) throw await parseError(res, "Failed to subscribe");
  return res.json();
}

export async function apiSendTestEmail(
  recipientEmail: string,
  subject: string,
  content: string,
  token: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/email-marketing/test-send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ recipientEmail, subject, content }),
  });
  if (!res.ok) throw await parseError(res, "Failed to send test email");
  return res.json();
}

// ── Sales & Financial Dashboard ───────────────────────────────────────────────
export interface SalesSummary {
  totalRevenue: number;
  mrr: number;
  arr: number;
  churnRate: number;
  churnedMRR: number;
  newCustomersToday: number;
  newCustomersMonth: number;
}

export interface SalesPeriodBreakdown {
  daily: { amount: number; previousAmount: number; growthPct: number };
  weekly: { amount: number; growthPct: number };
  monthly: { amount: number; growthPct: number };
  annual: { amount: number; growthPct: number };
}

export interface RevenueChartPoint {
  label: string;
  revenue: number;
  ordersCount: number;
}

export interface CategorySalesBreakdown {
  name: string;
  revenue: number;
  percentage: number;
  color: string;
}

export interface TransactionFeedItem {
  id: string;
  clientName: string;
  service: string;
  amount: number;
  status: string;
  gateway: string;
  date: string;
}

export async function apiGetSalesSummary(token: string): Promise<SalesSummary> {
  const res = await fetch(`${API_BASE}/api/sales-analytics/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch sales summary");
  return res.json();
}

export async function apiGetSalesPeriod(token: string): Promise<SalesPeriodBreakdown> {
  const res = await fetch(`${API_BASE}/api/sales-analytics/period`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch sales period breakdown");
  return res.json();
}

export async function apiGetSalesChartData(
  token: string,
  timeframe = "30d"
): Promise<{ timeframe: string; points: RevenueChartPoint[] }> {
  const res = await fetch(`${API_BASE}/api/sales-analytics/chart?timeframe=${timeframe}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch revenue chart data");
  return res.json();
}

export async function apiGetCategoryBreakdown(token: string): Promise<CategorySalesBreakdown[]> {
  const res = await fetch(`${API_BASE}/api/sales-analytics/category-breakdown`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch category breakdown");
  const data = await res.json();
  return data.categories || [];
}

export async function apiGetRecentTransactions(token: string): Promise<TransactionFeedItem[]> {
  const res = await fetch(`${API_BASE}/api/sales-analytics/transactions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch transactions");
  const data = await res.json();
  return data.transactions || [];
}

// ── Staff Management & RBAC System ───────────────────────────────────────────
export type StaffRole = "Admin" | "Sales" | "Support" | "Marketing" | "Finance" | (string & {});
export type StaffPermission = "View only" | "Edit" | "Delete" | "Full access" | (string & {});
export type StaffStatus = "active" | "inactive" | "suspended";

export interface CMSStaffMember {
  _id: string;
  name: string;
  email: string;
  username: string;
  role: StaffRole;
  permission: StaffPermission;
  department: string;
  status: StaffStatus;
  lastActive: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoleMatrixItem {
  _id?: string;
  role: StaffRole;
  description: string;
  modules: string[];
  allowedPermissions: StaffPermission[];
  isSystem?: boolean;
}

export async function apiGetStaff(
  token: string,
  params?: { role?: string; permission?: string; search?: string }
): Promise<CMSStaffMember[]> {
  const query = new URLSearchParams(params as any).toString();
  const url = `${API_BASE}/api/staff${query ? `?${query}` : ""}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch staff members");
  const data = await res.json();
  return data.staff || [];
}

export async function apiGetRoleMatrix(token: string): Promise<RoleMatrixItem[]> {
  const res = await fetch(`${API_BASE}/api/staff/matrix`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch role matrix");
  const data = await res.json();
  return data.matrix || [];
}

export async function apiCreateStaff(
  data: Partial<CMSStaffMember> & { password?: string },
  token: string
): Promise<{ success: boolean; staff: CMSStaffMember }> {
  const res = await fetch(`${API_BASE}/api/staff`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to create staff member");
  return res.json();
}

export async function apiUpdateStaff(
  id: string,
  data: Partial<CMSStaffMember> & { password?: string },
  token: string
): Promise<{ success: boolean; staff: CMSStaffMember }> {
  const res = await fetch(`${API_BASE}/api/staff/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to update staff member");
  return res.json();
}

export async function apiUpdateStaffStatus(
  id: string,
  status: StaffStatus,
  token: string
): Promise<{ success: boolean; staff: CMSStaffMember }> {
  const res = await fetch(`${API_BASE}/api/staff/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw await parseError(res, "Failed to update status");
  return res.json();
}

export async function apiDeleteStaff(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/staff/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete staff member");
}

export async function apiCreateRoleMatrix(
  data: Partial<RoleMatrixItem>,
  token: string
): Promise<{ success: boolean; role: RoleMatrixItem }> {
  const res = await fetch(`${API_BASE}/api/staff/matrix`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to create RBAC role");
  return res.json();
}

export async function apiUpdateRoleMatrix(
  roleName: string,
  data: Partial<RoleMatrixItem>,
  token: string
): Promise<{ success: boolean; role: RoleMatrixItem }> {
  const res = await fetch(`${API_BASE}/api/staff/matrix/${encodeURIComponent(roleName)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to update RBAC role");
  return res.json();
}

export async function apiDeleteRoleMatrix(roleName: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/staff/matrix/${encodeURIComponent(roleName)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete RBAC role");
}







