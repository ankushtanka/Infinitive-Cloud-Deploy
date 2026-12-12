import { API_BASE } from "./api";

// ── WhatsApp Types ────────────────────────────────────────────────────────────
export type TemplateCategory = "Marketing" | "Utility" | "Follow-up" | "Onboarding" | "Support";
export type CampaignSegment = "All Leads" | "High-Value Leads" | "Won Leads" | "Contacted Leads" | "New Leads" | "Custom Numbers";
export type CampaignStatus = "draft" | "scheduled" | "sending" | "sent" | "failed";
export type MatchType = "exact" | "contains" | "starts_with";

export interface WhatsAppStats {
  totalSent: number;
  totalDelivered: number;
  totalRead: number;
  deliveryRate: number;
  readRate: number;
  activeTemplates: number;
  activeAutomations: number;
}

export interface WhatsAppTemplate {
  _id: string;
  name: string;
  category: TemplateCategory;
  language: string;
  body: string;
  header?: string;
  footer?: string;
  buttons?: string[];
  status: "Draft" | "Approved" | "Archived";
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppCampaign {
  _id: string;
  title: string;
  templateId: string;
  templateName: string;
  segment: CampaignSegment;
  customNumbers?: string[];
  status: CampaignStatus;
  scheduledAt?: string | null;
  sentAt?: string | null;
  stats: {
    totalRecipients: number;
    sentCount: number;
    deliveredCount: number;
    readCount: number;
    failCount: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppAutomation {
  _id: string;
  name: string;
  triggerStage: string;
  delayHours: number;
  templateId: string;
  templateName: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppAutoResponse {
  _id: string;
  keyword: string;
  matchType: MatchType;
  replyText: string;
  templateId?: string;
  enabled: boolean;
  triggerCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppSettings {
  _id?: string;
  provider: "Meta API" | "UltraMsg" | "Twilio" | "Generic Webhook";
  phoneNumberId: string;
  businessAccountId: string;
  accessToken: string;
  webhookVerifyToken: string;
  senderPhone: string;
  autoResponseEnabled: boolean;
  defaultFallbackReply: string;
  updatedAt?: string;
}

async function parseError(res: Response, fallback: string): Promise<Error> {
  const err = (await res.json().catch(() => ({ error: fallback, message: fallback }))) as {
    error?: string;
    message?: string;
  };
  return new Error(err.error || err.message || fallback);
}

// ── WhatsApp API Methods ──────────────────────────────────────────────────────
export async function apiGetWhatsAppStats(token: string): Promise<WhatsAppStats> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch WhatsApp stats");
  const data = await res.json();
  return data.stats;
}

// Templates
export async function apiGetWhatsAppTemplates(token: string): Promise<WhatsAppTemplate[]> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/templates`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch WhatsApp templates");
  const data = await res.json();
  return data.templates || [];
}

export async function apiCreateWhatsAppTemplate(
  data: Partial<WhatsAppTemplate>,
  token: string
): Promise<{ success: boolean; template: WhatsAppTemplate }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/templates`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to create template");
  return res.json();
}

export async function apiDeleteWhatsAppTemplate(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/templates/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete template");
}

// Campaigns
export async function apiGetWhatsAppCampaigns(token: string): Promise<WhatsAppCampaign[]> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/campaigns`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch campaigns");
  const data = await res.json();
  return data.campaigns || [];
}

export async function apiCreateWhatsAppCampaign(
  data: Partial<WhatsAppCampaign>,
  token: string
): Promise<{ success: boolean; campaign: WhatsAppCampaign }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/campaigns`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to create campaign");
  return res.json();
}

export async function apiSendWhatsAppCampaign(
  id: string,
  token: string
): Promise<{ success: boolean; message: string; campaign: WhatsAppCampaign }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/campaigns/${id}/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to send campaign");
  return res.json();
}

export async function apiDeleteWhatsAppCampaign(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/campaigns/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete campaign");
}

// Automations
export async function apiGetWhatsAppAutomations(token: string): Promise<WhatsAppAutomation[]> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/automations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch automations");
  const data = await res.json();
  return data.automations || [];
}

export async function apiCreateWhatsAppAutomation(
  data: Partial<WhatsAppAutomation>,
  token: string
): Promise<{ success: boolean; automation: WhatsAppAutomation }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/automations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to save automation");
  return res.json();
}

export async function apiToggleWhatsAppAutomation(
  id: string,
  enabled: boolean,
  token: string
): Promise<{ success: boolean; automation: WhatsAppAutomation }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/automations/${id}/toggle`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ enabled }),
  });
  if (!res.ok) throw await parseError(res, "Failed to toggle automation");
  return res.json();
}

export async function apiDeleteWhatsAppAutomation(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/automations/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete automation");
}

// Auto Responses
export async function apiGetWhatsAppAutoResponses(token: string): Promise<WhatsAppAutoResponse[]> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/auto-responses`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch auto responses");
  const data = await res.json();
  return data.autoResponses || [];
}

export async function apiCreateWhatsAppAutoResponse(
  data: Partial<WhatsAppAutoResponse>,
  token: string
): Promise<{ success: boolean; autoResponse: WhatsAppAutoResponse }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/auto-responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to save auto response");
  return res.json();
}

export async function apiDeleteWhatsAppAutoResponse(id: string, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/auto-responses/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to delete auto response");
}

// Settings & Test Send
export async function apiGetWhatsAppSettings(token: string): Promise<WhatsAppSettings> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/settings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw await parseError(res, "Failed to fetch settings");
  const data = await res.json();
  return data.settings;
}

export async function apiSaveWhatsAppSettings(
  data: Partial<WhatsAppSettings>,
  token: string
): Promise<{ success: boolean; message: string; settings: WhatsAppSettings }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/settings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await parseError(res, "Failed to save settings");
  return res.json();
}

export async function apiTestSendWhatsApp(
  recipientPhone: string,
  message: string,
  token: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/whatsapp-marketing/test-send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ recipientPhone, message }),
  });
  if (!res.ok) throw await parseError(res, "Test send failed");
  return res.json();
}
