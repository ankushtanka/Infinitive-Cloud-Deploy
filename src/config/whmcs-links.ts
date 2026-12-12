export const WHMCS_BASE = 'https://client.infinitivecloud.com';

export const WHMCS_LOGIN_URL = `${WHMCS_BASE}/login.php`;
export const WHMCS_REGISTER_URL = `${WHMCS_BASE}/register.php`;
export const WHMCS_CLIENT_AREA_URL = `${WHMCS_BASE}/clientarea.php`;
export const WHMCS_DOMAIN_REGISTER_URL = `${WHMCS_BASE}/cart.php?a=add&domain=register`;
export const WHMCS_DOMAIN_TRANSFER_URL = `${WHMCS_BASE}/cart.php?a=add&domain=transfer`;

/** Direct add-to-cart link for a known WHMCS product ID */
export function whmcsCartUrl(pid: number, promocode?: string): string {
  const base = `${WHMCS_BASE}/cart.php?a=add&pid=${pid}`;
  return promocode ? `${base}&promocode=${encodeURIComponent(promocode.trim())}` : base;
}

/** Domain registration link — pre-fills the searched domain into the WHMCS
 *  domain search box. Uses the standard `query=<full-domain>` deep-link format
 *  (no separate `tld` param, which triggers WHMCS's instant captcha-gated check). */
export function whmcsDomainUrl(domain: string, promocode?: string): string {
  const base = `${WHMCS_BASE}/cart.php?a=add&domain=register&query=${encodeURIComponent(domain.trim())}`;
  return promocode ? `${base}&promocode=${encodeURIComponent(promocode.trim())}` : base;
}

