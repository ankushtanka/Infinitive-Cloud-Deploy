/**
 * API Client for Affiliate Management System
 */

import { API_BASE } from "./api";

export interface AffiliateProfile {
  _id: string;
  clientId?: string;
  affiliateCode: string;
  name: string;
  email: string;
  phone?: string;
  status: "Pending" | "Active" | "Suspended" | "Rejected";
  commissionRate: number;
  fixedCommission: number;
  totalClicks: number;
  totalSignups: number;
  totalEarned: number;
  pendingBalance: number;
  paidBalance: number;
  payoutDetails?: {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
    paypalEmail?: string;
  };
  createdAt: string;
}

export interface ReferralItem {
  _id: string;
  affiliateId: string;
  affiliateCode: string;
  visitorIp?: string;
  referredEmail?: string;
  orderId?: string;
  productName?: string;
  orderAmount: number;
  commissionAmount: number;
  status: "Pending" | "Approved" | "Paid" | "Cancelled";
  date: string;
}

export interface PayoutItem {
  _id: string;
  affiliateId: string;
  affiliateCode: string;
  amount: number;
  paymentMethod: "Bank Transfer" | "UPI" | "PayPal" | "WHMCS Credit";
  paymentDetails: string;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
  transactionId?: string;
  notes?: string;
  requestedAt: string;
  processedAt?: string;
}

export interface ProgramSettings {
  defaultCommissionRate: number;
  defaultFixedCommission: number;
  minPayoutAmount: number;
  cookieDurationDays: number;
  autoApproveAffiliates: boolean;
}

class AffiliateApiClient {
  private getAuthHeader(): Record<string, string> {
    const token = localStorage.getItem("admin_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...this.getAuthHeader(),
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Request failed");
    }
    return data as T;
  }

  // Public / Client API
  async joinProgram(payload: {
    name: string;
    email: string;
    phone?: string;
    payoutDetails?: Record<string, string>;
  }) {
    return this.request<{ success: boolean; message: string; affiliate: AffiliateProfile }>(
      "/api/affiliates/join",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  async getDashboard(params: { email?: string; code?: string }) {
    const query = new URLSearchParams();
    if (params.email) query.append("email", params.email);
    if (params.code) query.append("code", params.code);

    return this.request<{
      success: boolean;
      affiliate: AffiliateProfile;
      referrals: ReferralItem[];
      payouts: PayoutItem[];
      settings: { minPayoutAmount: number; cookieDurationDays: number };
    }>(`/api/affiliates/dashboard?${query.toString()}`);
  }

  async trackClick(code: string) {
    return this.request<{ success: boolean; message: string }>("/api/affiliates/track-click", {
      method: "POST",
      body: JSON.stringify({ code }),
    });
  }

  async requestPayout(payload: {
    email?: string;
    code?: string;
    amount: number;
    paymentMethod: string;
    paymentDetails?: string;
  }) {
    return this.request<{ success: boolean; message: string; payout: PayoutItem }>(
      "/api/affiliates/request-payout",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  // Admin API
  async getAdminStats() {
    return this.request<{
      success: boolean;
      stats: {
        totalAffiliates: number;
        activeAffiliates: number;
        pendingAffiliates: number;
        totalReferrals: number;
        totalRevenue: number;
        totalCommissions: number;
        pendingPayoutsAmount: number;
        pendingPayoutsCount: number;
      };
    }>("/api/affiliates/admin/stats");
  }

  async getAdminAffiliates(search?: string, status?: string) {
    const query = new URLSearchParams();
    if (search) query.append("search", search);
    if (status) query.append("status", status);

    return this.request<{ success: boolean; affiliates: AffiliateProfile[] }>(
      `/api/affiliates/admin/list?${query.toString()}`
    );
  }

  async updateAffiliateStatus(id: string, status: string) {
    return this.request<{ success: boolean; message: string; affiliate: AffiliateProfile }>(
      `/api/affiliates/admin/${id}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status }),
      }
    );
  }

  async updateAffiliateCommission(id: string, commissionRate: number, fixedCommission: number = 0) {
    return this.request<{ success: boolean; message: string; affiliate: AffiliateProfile }>(
      `/api/affiliates/admin/${id}/commission`,
      {
        method: "PUT",
        body: JSON.stringify({ commissionRate, fixedCommission }),
      }
    );
  }

  async getAdminPayouts(status?: string) {
    const query = new URLSearchParams();
    if (status) query.append("status", status);

    return this.request<{ success: boolean; payouts: PayoutItem[] }>(
      `/api/affiliates/admin/payouts?${query.toString()}`
    );
  }

  async updatePayoutStatus(id: string, status: string, transactionId?: string, notes?: string) {
    return this.request<{ success: boolean; message: string; payout: PayoutItem }>(
      `/api/affiliates/admin/payouts/${id}`,
      {
        method: "PUT",
        body: JSON.stringify({ status, transactionId, notes }),
      }
    );
  }

  async addManualReferral(payload: {
    affiliateCode: string;
    referredEmail?: string;
    productName?: string;
    orderAmount: number;
    customCommission?: number;
  }) {
    return this.request<{ success: boolean; message: string; referral: ReferralItem }>(
      "/api/affiliates/admin/referrals/add",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  async getSettings() {
    return this.request<{ success: boolean; settings: ProgramSettings }>("/api/affiliates/admin/settings");
  }

  async updateSettings(settings: Partial<ProgramSettings>) {
    return this.request<{ success: boolean; message: string; settings: ProgramSettings }>(
      "/api/affiliates/admin/settings",
      {
        method: "PUT",
        body: JSON.stringify(settings),
      }
    );
  }
}

export const affiliateApi = new AffiliateApiClient();
