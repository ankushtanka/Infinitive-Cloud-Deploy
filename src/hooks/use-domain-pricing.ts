import { useEffect, useState } from "react";
import { MIDDLEWARE_URL } from "@/lib/whmcs";
import { apiFetchContent } from "@/lib/api";

export interface DomainPriceEntry {
  register: number | null;
  renew: number | null;
  original?: number | null;
}

const parsePrice = (val: unknown): number | null => {
  if (!val) return null;
  if (typeof val === "object") {
    const first = Object.values(val as Record<string, string>)[0];
    return parsePrice(first);
  }
  const n = parseFloat(String(val));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

export const DEFAULT_DOMAIN_PRICES: Record<string, DomainPriceEntry> = {
  ".com": { register: 799, renew: 999, original: 1199 },
  ".in": { register: 449, renew: 549, original: 699 },
  ".co.in": { register: 299, renew: 399, original: 499 },
  ".net": { register: 899, renew: 1099, original: 1299 },
  ".org": { register: 749, renew: 899, original: 1099 },
  ".online": { register: 199, renew: 399, original: 599 },
  ".site": { register: 199, renew: 299, original: 499 },
  ".xyz": { register: 99, renew: 199, original: 299 },
  ".store": { register: 299, renew: 499, original: 699 },
  ".tech": { register: 399, renew: 599, original: 799 },
  ".io": { register: 2499, renew: 2999, original: 3499 },
  ".dev": { register: 999, renew: 1199, original: 1499 },
};

// Module-level cache initialized with defaults for INSTANT rendering
let cachedPrices: Record<string, DomainPriceEntry> = { ...DEFAULT_DOMAIN_PRICES };
let isDbLoaded = false;
let fetchPromise: Promise<Record<string, DomainPriceEntry>> | null = null;

async function loadPrices(): Promise<Record<string, DomainPriceEntry>> {
  if (isDbLoaded) return cachedPrices;

  const map: Record<string, DomainPriceEntry> = {};

  // 1. Fetch Admin saved domain prices from MongoDB database
  try {
    const dbData = await apiFetchContent("domain_prices");
    if (dbData && typeof dbData === "object" && Object.keys(dbData).length > 0) {
      for (const [ext, rawVal] of Object.entries(dbData)) {
        let val: any = rawVal;
        if (typeof rawVal === "string") {
          try { val = JSON.parse(rawVal); } catch {}
        }
        if (val && typeof val === "object") {
          const reg = parsePrice(val.price);
          const ren = parsePrice(val.renew);
          const orig = parsePrice(val.original);
          if (reg !== null || ren !== null) {
            const key = ext.startsWith(".") ? ext : `.${ext}`;
            map[key] = { register: reg, renew: ren, original: orig };
          }
        }
      }
    }
  } catch { /* fall through */ }

  // If Admin panel pricing found in DB, use it immediately and skip slow WHMCS network calls!
  if (Object.keys(map).length > 0) {
    cachedPrices = { ...DEFAULT_DOMAIN_PRICES, ...map };
    isDbLoaded = true;
    return cachedPrices;
  }

  // 2. Fallback ONLY if DB returned nothing: 2-second max timeout WHMCS fetch
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(MIDDLEWARE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "get_tld_pricing" }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const data = await res.json();

    if (data?.result === "success" && data?.pricing && typeof data.pricing === "object") {
      for (const [tld, pricing] of Object.entries(data.pricing as Record<string, any>)) {
        const reg = parsePrice((pricing as any)?.register);
        const ren = parsePrice((pricing as any)?.renew);
        if (reg !== null || ren !== null) {
          map[`.${tld}`] = { register: reg, renew: ren };
        }
      }
    }
  } catch { /* fall through */ }

  if (Object.keys(map).length > 0) {
    cachedPrices = { ...DEFAULT_DOMAIN_PRICES, ...map };
  } else {
    cachedPrices = { ...DEFAULT_DOMAIN_PRICES };
  }
  isDbLoaded = true;
  return cachedPrices;
}

const listeners = new Set<() => void>();

function notifyAll() {
  listeners.forEach((fn) => fn());
}

export function useDomainPricing(_tlds?: string[]) {
  const [prices, setPrices] = useState<Record<string, DomainPriceEntry>>(cachedPrices);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const update = () => {
      setPrices({ ...cachedPrices });
      setLoading(false);
    };

    listeners.add(update);

    if (!fetchPromise && !isDbLoaded) {
      fetchPromise = loadPrices().then((res) => {
        notifyAll();
        return res;
      });
    } else {
      setPrices({ ...cachedPrices });
    }

    return () => { listeners.delete(update); };
  }, []);

  return { prices, loading };
}

