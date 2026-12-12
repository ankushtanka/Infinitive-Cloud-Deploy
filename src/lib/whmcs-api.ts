/**
 * WHMCS API client for frontend
 * This client communicates with our backend proxy which handles WHMCS API calls
 */

import { API_BASE } from "./api";

interface WHMCSResponse {
  success: boolean;
  data?: any;
  message?: string;
}

class WHMCSApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' = 'GET',
    body?: any
  ): Promise<T> {
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
    };

    if (body && method !== 'GET') {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}/api/whmcs${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'WHMCS API request failed');
    }

    return data as T;
  }

  // Test connection
  async testConnection(): Promise<{ success: boolean; message: string }> {
    return this.request('/test');
  }

  // Products
  /**
   * Get products matching provided criteria
   * @param options - Query options
   * @param options.pid - Product ID(s). Can be a single ID, array of IDs, or comma-separated string
   * @param options.gid - Group ID to retrieve products in a specific group
   * @param options.module - Module name to retrieve products utilising a specific module
   */
  async getProducts(options: {
    pid?: number | number[] | string;
    gid?: number;
    module?: string;
  } = {}) {
    const params = new URLSearchParams();
    
    if (options.pid !== undefined) {
      if (Array.isArray(options.pid)) {
        params.append('pid', options.pid.join(','));
      } else {
        params.append('pid', options.pid.toString());
      }
    }
    
    if (options.gid !== undefined) {
      params.append('gid', options.gid.toString());
    }
    
    if (options.module !== undefined) {
      params.append('module', options.module);
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/products${query}`);
  }

  async updateProduct(pid: number, updates: any) {
    return this.request(`/products/${pid}`, 'PUT', updates);
  }

  async updateProductPricing(pid: number, pricing: any) {
    return this.request(`/products/${pid}/pricing`, 'POST', pricing);
  }

  // Orders
  async getOrders(status?: string, limit?: number) {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (limit) params.append('limit', limit.toString());

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/orders${query}`);
  }

  async getOrderDetails(orderId: number) {
    return this.request(`/orders/${orderId}`);
  }

  async acceptOrder(orderId: number) {
    return this.request(`/orders/${orderId}/accept`, 'POST');
  }

  async cancelOrder(orderId: number) {
    return this.request(`/orders/${orderId}/cancel`, 'POST');
  }

  // Clients
  async getClients(limit?: number, search?: string) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (search) params.append('search', search);

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/clients${query}`);
  }

  async getClientDetails(clientId: number) {
    return this.request(`/clients/${clientId}`);
  }

  // Domains
  async getDomains(limit?: number, search?: string) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (search) params.append('search', search);

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/domains${query}`);
  }

  async getDomainPricing() {
    return this.request('/domains/pricing');
  }

  async updateDomainPricing(tld: string, pricing: any) {
    return this.request(`/domains/pricing/${tld}`, 'POST', pricing);
  }

  // Invoices
  async getInvoices(clientId?: number, limit?: number) {
    const params = new URLSearchParams();
    if (clientId) params.append('clientId', clientId.toString());
    if (limit) params.append('limit', limit.toString());

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/invoices${query}`);
  }

  async getInvoiceDetails(invoiceId: number) {
    return this.request(`/invoices/${invoiceId}`);
  }
}

export const whmcsApi = new WHMCSApiClient();