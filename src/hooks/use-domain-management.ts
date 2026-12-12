import { useState, useCallback } from "react";
import { MIDDLEWARE_URL, placeOrder } from "@/lib/whmcs";

interface DomainApiResponse {
  success?: boolean;
  result?: string;
  error?: string;
  message?: string;
  [key: string]: unknown;
}

interface WhoisData {
  [key: string]: unknown;
}

interface ClientDomain {
  domainname?: string;
  domain?: string;
  status?: string;
  nextduedate?: string;
  [key: string]: unknown;
}

/**
 * Direct WHMCS middleware call (form-urlencoded, like the old edge function).
 * Bracket keys (e.g. "domains[0]") are decoded into PHP arrays server-side.
 * Browser-forbidden headers (User-Agent/Referer/Origin) are set automatically.
 */
async function callMiddleware(params: Record<string, string>): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(MIDDLEWARE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params).toString(),
      signal: controller.signal,
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Server returned an unexpected response. Please try again.');
    }
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Dispatcher that replicates the former Supabase `domain-management` edge
 * function entirely on the client — every action now talks to the WHMCS
 * middleware directly. Response shapes are kept identical so the hooks below
 * (and their consumers) need no changes.
 */
async function callDomainApi(body: Record<string, unknown>): Promise<DomainApiResponse> {
  const action = body.action as string;

  switch (action) {
    case 'DomainTransfer': {
      const b = body as Record<string, any>;
      // 1. Create or fetch the client
      const clientData = await callMiddleware({
        action: 'AddClient',
        firstname: b.firstName || 'Domain',
        lastname: b.lastName || 'Transfer',
        email: b.email,
        phonenumber: b.phone || '',
        address1: b.address1 || '',
        city: b.city || '',
        state: b.state || '',
        postcode: b.postcode || '',
        country: b.country || 'IN',
        password2: crypto.randomUUID().slice(0, 16),
      });

      let clientId: number;
      if (clientData?.result === 'success') {
        clientId = clientData.clientid;
      } else if (typeof clientData?.message === 'string' && /duplicate|already exists/i.test(clientData.message)) {
        const existing = await callMiddleware({ action: 'GetClientsDetails', email: b.email });
        if (existing?.result === 'success') {
          clientId = Number(existing.id ?? existing.userid ?? existing.client?.id);
        } else {
          return { success: false, error: 'Failed to find existing client' };
        }
      } else {
        return { success: false, error: 'Failed to create client', details: clientData };
      }

      // 2. Place the transfer order
      const orderParams: Record<string, string> = {
        action: 'AddOrder',
        clientid: String(clientId),
        paymentmethod: b.paymentMethod || 'razorpay',
        'domains[0]': b.domain,
        'domaintype[0]': 'transfer',
        'regperiod[0]': String(b.regperiod || 1),
        'eppcode[0]': b.eppcode,
      };
      if (Array.isArray(b.nameservers)) {
        b.nameservers
          .filter((n: string) => n && n.trim())
          .forEach((n: string, i: number) => { orderParams[`nameserver${i + 1}`] = n.trim(); });
      }
      const result = await callMiddleware(orderParams);

      // 3. Mark paid (only when a payment id was supplied)
      if (result?.result === 'success' && b.razorpayPaymentId && result.invoiceid) {
        await callMiddleware({ action: 'AddInvoicePayment', invoiceid: String(result.invoiceid), transid: b.razorpayPaymentId, gateway: 'razorpay' });
        await callMiddleware({ action: 'AcceptOrder', orderid: String(result.orderid) });
      }

      return {
        success: result?.result === 'success',
        orderId: result?.orderid,
        invoiceId: result?.invoiceid,
        clientId,
        message: result?.message || (result?.result === 'success' ? 'Transfer initiated successfully' : 'Transfer failed'),
      };
    }

    case 'GetNameservers':
      return callMiddleware({ action: 'DomainGetNameservers', domain: body.domain as string });

    case 'UpdateNameservers': {
      const nsParams: Record<string, string> = { action: 'DomainUpdateNameservers', domain: body.domain as string };
      (body.nameservers as string[]).forEach((ns, i) => { nsParams[`ns${i + 1}`] = ns.trim(); });
      return callMiddleware(nsParams);
    }

    case 'GetWhoisInfo':
      return callMiddleware({ action: 'DomainWhois', domain: body.domain as string });

    case 'UpdateWhoisInfo': {
      const whoisParams: Record<string, string> = { action: 'DomainUpdateWhoisInfo', domain: body.domain as string };
      const contactdetails = body.contactdetails as Record<string, Record<string, string>>;
      for (const [type, fields] of Object.entries(contactdetails)) {
        for (const [key, value] of Object.entries(fields)) {
          whoisParams[`contactdetails[${type}][${key}]`] = value;
        }
      }
      return callMiddleware(whoisParams);
    }

    case 'DomainRenew': {
      const b = body as Record<string, any>;
      const result = await callMiddleware({ action: 'DomainRenew', domain: b.domain, regperiod: String(b.regperiod || 1) });
      if (result?.result === 'success' && b.razorpayPaymentId && result.invoiceid) {
        await callMiddleware({ action: 'AddInvoicePayment', invoiceid: String(result.invoiceid), transid: b.razorpayPaymentId, gateway: 'razorpay' });
      }
      return result;
    }

    case 'GetTLDPricing':
      return callMiddleware({ action: 'GetTLDPricing' });

    case 'GetClientDomains': {
      const clientInfo = await callMiddleware({ action: 'GetClientsDetails', email: body.email as string });
      if (clientInfo?.result !== 'success') {
        return { error: 'Client not found', domains: [] };
      }
      const cid = clientInfo.id || clientInfo.userid || clientInfo.client?.id;
      const result = await callMiddleware({ action: 'GetClientsDomains', clientid: String(cid), limitnum: '100' });
      return { ...result, clientId: cid };
    }

    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

export function useDomainTransfer() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DomainApiResponse | null>(null);

  const transfer = useCallback(async (data: {
    domain: string;
    eppcode: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    address1?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
    regperiod?: number;
    nameservers?: string[];
    razorpayPaymentId?: string;
    paymentMethod?: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      // Route through the middleware's `complete_order` action (which supports
      // domain transfers via domain_action + eppcode) — the same proven path
      // used for hosting/domain-registration orders.
      const order = await placeOrder({
        domain: data.domain,
        domain_action: 'transfer',
        eppcode: data.eppcode,
        regperiod: data.regperiod || 1,
        firstname: data.firstName,
        lastname: data.lastName,
        email: data.email,
        phonenumber: data.phone,
        address1: data.address1,
        city: data.city,
        state: data.state,
        postcode: data.postcode,
        country: data.country || 'IN',
        paymentmethod: data.paymentMethod || 'razorpay',
      });

      const res: DomainApiResponse = {
        success: order?.result === 'success',
        orderId: order?.order_id,
        invoiceId: order?.invoice_id,
        clientId: order?.client_id,
        message: (order as { message?: string })?.message,
      };

      if (res.success) {
        setResult(res);
      } else {
        setError(res.message || 'Transfer failed');
      }
      return res;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { transfer, loading, error, result };
}

export function useNameservers() {
  const [loading, setLoading] = useState(false);
  const [nameservers, setNameservers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const getNameservers = useCallback(async (domain: string) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await callDomainApi({ action: 'GetNameservers', domain });
      const ns: string[] = [res.ns1, res.ns2, res.ns3, res.ns4, res.ns5].filter(Boolean);
      setNameservers(ns);
      return ns;
    } catch (e: any) {
      setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const updateNameservers = useCallback(async (domain: string, ns: string[]) => {
    setLoading(true);
    setError(null);
    try {
      const res = await callDomainApi({ action: 'UpdateNameservers', domain, nameservers: ns });
      if (res.result === 'success') {
        setNameservers(ns);
      } else {
        setError(res.message || 'Failed to update nameservers');
      }
      return res;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { nameservers, getNameservers, updateNameservers, loading, error };
}

export function useWhoisInfo() {
  const [loading, setLoading] = useState(false);
  const [whoisData, setWhoisData] = useState<WhoisData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getWhois = useCallback(async (domain: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await callDomainApi({ action: 'GetWhoisInfo', domain });
      setWhoisData(res);
      return res;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateWhois = useCallback(async (domain: string, contactdetails: Record<string, unknown>) => {
    setLoading(true);
    setError(null);
    try {
      const res = await callDomainApi({ action: 'UpdateWhoisInfo', domain, contactdetails });
      if (res.result === 'success') {
        setWhoisData(contactdetails);
      } else {
        setError(res.message || 'Failed to update WHOIS info');
      }
      return res;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { whoisData, getWhois, updateWhois, loading, error };
}

export function useDomainRenewal() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const renew = useCallback(async (domain: string, regperiod = 1, razorpayPaymentId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await callDomainApi({ action: 'DomainRenew', domain, regperiod, razorpayPaymentId });
      if (res.result !== 'success') {
        setError(res.message || 'Renewal failed');
      }
      return res;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { renew, loading, error };
}

export function useTLDPricing() {
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState<Record<string, unknown> | null>(null);

  const fetchPricing = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await callDomainApi({ action: 'GetTLDPricing' });
      setPricing(res.pricing || res);
      return res;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { pricing, fetchPricing, loading };
}

export function useClientDomains() {
  const [loading, setLoading] = useState(false);
  const [domains, setDomains] = useState<ClientDomain[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchDomains = useCallback(async (email: string) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await callDomainApi({ action: 'GetClientDomains', email });
      const domainList = res.domains?.domain || [];
      setDomains(Array.isArray(domainList) ? domainList : [domainList]);
      return res;
    } catch (e: any) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { domains, fetchDomains, loading, error };
}
