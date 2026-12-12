import { useState, useEffect, useCallback } from "react";
import {
  apiGetPricingEngine,
  DynamicPricingEngineSettings,
  CurrencyRate,
} from "@/lib/api";

export function getPlanOverrideKey(
  plan: { pid?: number | null; id?: string; name: string },
  catId?: string
): string {
  if (plan.pid !== null && plan.pid !== undefined && plan.pid > 0) {
    return String(plan.pid);
  }
  if (plan.id) return plan.id;
  const slug = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return catId ? `${catId}-${slug}` : slug;
}

export function useDynamicPricing() {
  const [settings, setSettings] = useState<DynamicPricingEngineSettings>({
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
  });
  const [loading, setLoading] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState<string>("INR");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGetPricingEngine();
      if (data) {
        setSettings(data);
        const defaultCurr = data.currencies?.find((c) => c.isDefault);
        if (defaultCurr) {
          setSelectedCurrency(defaultCurr.code);
        }
      }
    } catch {
      // fallback to initial defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Helper to get override for a plan
  const getOverrideForPlan = useCallback(
    (plan: { pid?: number | null; id?: string; name: string }, catId?: string) => {
      const key = getPlanOverrideKey(plan, catId);
      const overrides = settings.productOverrides || {};
      if (overrides[key]) return overrides[key];
      if (plan.pid !== null && plan.pid !== undefined && overrides[String(plan.pid)]) {
        return overrides[String(plan.pid)];
      }
      if (plan.id && overrides[plan.id]) {
        return overrides[plan.id];
      }
      return undefined;
    },
    [settings.productOverrides]
  );

  // Helper to format currency
  const formatPrice = useCallback(
    (amountInINR: number, currencyCode?: string): string => {
      const currCode = currencyCode || selectedCurrency;
      const currObj =
        settings.currencies?.find((c) => c.code === currCode) || {
          code: "INR",
          symbol: "₹",
          rate: 1.0,
        };

      const converted = amountInINR * currObj.rate;

      if (currObj.code === "INR") {
        return "₹" + Math.round(converted).toLocaleString("en-IN");
      }
      return `${currObj.symbol}${converted.toFixed(2)}`;
    },
    [selectedCurrency, settings.currencies]
  );

  // Helper to calculate GST tax amount
  const calculateGST = useCallback(
    (subtotal: number): number => {
      return Math.round(subtotal * (settings.gstRate ?? (settings.gstPercent / 100)));
    },
    [settings.gstRate, settings.gstPercent]
  );

  return {
    settings,
    loading,
    selectedCurrency,
    setSelectedCurrency,
    formatPrice,
    calculateGST,
    getOverrideForPlan,
    reload: loadSettings,
  };
}
