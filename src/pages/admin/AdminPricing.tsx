import { useEffect, useState } from "react";
import { apiFetchContent, apiSaveContent, apiGetPricingEngine, apiSavePricingEngine, DynamicPricingEngineSettings, CurrencyRate, ProductPriceOverride } from "@/lib/api";
import { useAdmin } from "@/contexts/AdminContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  Save,
  RefreshCw,
  Globe,
  CheckCircle2,
  AlertCircle,
  Percent,
  DollarSign,
  Package,
  Layers,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { whmcsApi } from "@/lib/whmcs-api";
import { PRODUCT_CATEGORIES } from "@/config/whmcs-products";
import { getPlanOverrideKey } from "@/hooks/useDynamicPricing";

interface TldRow {
  ext: string;
  label: string;
  price: number;
  original: number;
  renew: number;
}

const DEFAULT_TLDS: TldRow[] = [
  { ext: ".com",    label: ".com",    price: 799,  original: 1199, renew: 999  },
  { ext: ".in",     label: ".in",     price: 449,  original: 699,  renew: 549  },
  { ext: ".co.in",  label: ".co.in",  price: 299,  original: 499,  renew: 399  },
  { ext: ".net",    label: ".net",    price: 899,  original: 1299, renew: 1099 },
  { ext: ".org",    label: ".org",    price: 749,  original: 1099, renew: 899  },
  { ext: ".online", label: ".online", price: 199,  original: 599,  renew: 399  },
  { ext: ".site",   label: ".site",   price: 199,  original: 499,  renew: 299  },
  { ext: ".xyz",    label: ".xyz",    price: 99,   original: 299,  renew: 199  },
  { ext: ".store",  label: ".store",  price: 299,  original: 699,  renew: 499  },
  { ext: ".tech",   label: ".tech",   price: 399,  original: 799,  renew: 599  },
  { ext: ".io",     label: ".io",     price: 2499, original: 3499, renew: 2999 },
  { ext: ".dev",    label: ".dev",    price: 999,  original: 1499, renew: 1199 },
];

const AdminPricing = () => {
  const { toast } = useToast();
  const { token } = useAdmin();
  const [tlds, setTlds] = useState<TldRow[]>(DEFAULT_TLDS);
  const [engine, setEngine] = useState<DynamicPricingEngineSettings>({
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
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [syncingWhmcs, setSyncingWhmcs] = useState(false);

  // Load all pricing data
  const loadAllData = async () => {
    setLoading(true);
    try {
      // 1. Load domain prices
      const domainData = await apiFetchContent("domain_prices");
      if (domainData && Object.keys(domainData).length > 0) {
        const savedPrices = domainData as unknown as Record<string, { price: number; original: number; renew: number }>;
        setTlds(DEFAULT_TLDS.map((t) => ({
          ...t,
          price: savedPrices[t.ext]?.price ?? t.price,
          original: savedPrices[t.ext]?.original ?? t.original,
          renew: savedPrices[t.ext]?.renew ?? t.renew,
        })));
      }

      // 2. Load dynamic pricing engine settings
      const engineData = await apiGetPricingEngine();
      if (engineData) {
        setEngine(engineData);
      }
    } catch {
      // keep default fallbacks
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Save Dynamic Pricing Engine Settings
  const handleSaveEngine = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const updated = await apiSavePricingEngine(engine, token);
      setEngine(updated);
      setSaved(true);
      toast({ title: "Pricing Engine Saved!", description: "GST, currencies, discounts, and plan prices updated successfully." });
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: (err as Error)?.message ?? "Unknown error",
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  // Save Domain Prices
  const handleSaveTlds = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const payload: Record<string, string> = {};
      tlds.forEach((t) => {
        payload[t.ext] = JSON.stringify({ price: t.price, original: t.original, renew: t.renew });
      });
      await apiSaveContent("domain_prices", payload, token);
      setSaved(true);
      toast({ title: "Domain Prices saved!", description: "Domain prices updated successfully." });
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: (err as Error)?.message ?? "Unknown error",
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  // Sync Plan Pricing directly to WHMCS via WHMCS API
  const handleSyncWhmcs = async (pid: number | null | undefined, planKey: string) => {
    if (!pid) return;
    const override = engine.productOverrides[planKey] || engine.productOverrides[String(pid)];
    if (!override) return;
    setSyncingWhmcs(true);
    try {
      await whmcsApi.updateProductPricing(pid, {
        monthly: override.monthlyPrice ?? 0,
        quarterly: override.quarterlyPrice ?? 0,
        annually: override.annualPrice ?? 0,
      });
      toast({ title: "WHMCS Synced!", description: `Product #${pid} prices synced directly to WHMCS API.` });
    } catch (err: unknown) {
      toast({
        title: "WHMCS Sync Failed",
        description: (err as Error)?.message ?? "Could not connect to WHMCS API.",
        variant: "destructive",
      });
    }
    setSyncingWhmcs(false);
  };

  // Helper for updating product override
  const updateProductOverride = (planKey: string, field: keyof ProductPriceOverride, value: any) => {
    setEngine((prev) => {
      const existing = prev.productOverrides[planKey] || { planKey };
      return {
        ...prev,
        productOverrides: {
          ...prev.productOverrides,
          [planKey]: {
            ...existing,
            [field]: value,
          },
        },
      };
    });
  };

  // Helper for updating Currency Rates
  const updateCurrency = (code: string, field: keyof CurrencyRate, value: any) => {
    setEngine((prev) => ({
      ...prev,
      currencies: prev.currencies.map((c) =>
        c.code === code ? { ...c, [field]: value } : c
      ),
    }));
  };

  const setAsDefaultCurrency = (code: string) => {
    setEngine((prev) => ({
      ...prev,
      currencies: prev.currencies.map((c) => ({
        ...c,
        isDefault: c.code === code,
        rate: c.code === code ? 1.0 : c.rate,
      })),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-primary" /> Dynamic Pricing Engine
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage Monthly, Quarterly, Annual prices, Currency rates, Discounts, and GST tax without developer support.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAllData}
            disabled={loading}
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Reload
          </Button>
          <Button
            size="sm"
            onClick={handleSaveEngine}
            disabled={saving || loading}
            className="btn-gradient font-bold"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : saved ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {saving ? "Saving..." : saved ? "Saved!" : "Save All Changes"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="cycles" className="space-y-6">
        <TabsList className="bg-slate-800 border border-slate-700 p-1 rounded-xl">
          <TabsTrigger value="cycles" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold flex items-center gap-2">
            <Package className="w-4 h-4" /> Plan Cycles (Monthly/Quarterly/Annual)
          </TabsTrigger>
          <TabsTrigger value="gst" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold flex items-center gap-2">
            <Percent className="w-4 h-4" /> GST & Tax Settings
          </TabsTrigger>
          <TabsTrigger value="currencies" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold flex items-center gap-2">
            <DollarSign className="w-4 h-4" /> Currency Rates
          </TabsTrigger>
          <TabsTrigger value="tlds" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold flex items-center gap-2">
            <Globe className="w-4 h-4" /> Domain TLD Prices
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Plan Cycles Pricing Engine */}
        <TabsContent value="cycles" className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-lg font-bold flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary" /> Hosting Plan Cycle Prices & Discounts
              </CardTitle>
              <CardDescription className="text-slate-400 text-xs">
                Set custom **Monthly**, **Quarterly**, and **Annual** prices for each WHMCS hosting package. Changes automatically update the website pricing cards & cart summary.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {PRODUCT_CATEGORIES.map((cat) => (
                <div key={cat.id} className="space-y-4 border-b border-slate-700/60 pb-6 last:border-0">
                  <h3 className="text-sm font-bold text-primary uppercase tracking-wider">{cat.title}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {cat.plans.map((plan) => {
                      const planKey = getPlanOverrideKey(plan, cat.id);
                      const override = engine.productOverrides[planKey] || (plan.pid ? engine.productOverrides[String(plan.pid)] : undefined) || {};
                      const currentPid = override.pid !== undefined ? override.pid : plan.pid;
                      const monthly = override.monthlyPrice ?? plan.fallbackMonthly ?? 199;
                      const quarterly = override.quarterlyPrice ?? Math.round(monthly * 3 * 0.9);
                      const annual = override.annualPrice ?? plan.fallbackAnnually ?? Math.round(monthly * 12 * 0.8);

                      return (
                        <Card key={plan.name} className="bg-slate-900/60 border-slate-700/80 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white text-base">{plan.name}</span>
                            <div className="flex items-center gap-1.5">
                              <Label className="text-[10px] text-slate-400">PID:</Label>
                              <Input
                                type="number"
                                placeholder="None"
                                value={currentPid ?? ""}
                                onChange={(e) => updateProductOverride(planKey, "pid", e.target.value ? parseInt(e.target.value) : null)}
                                className="bg-slate-800 border-slate-700 text-white h-6 w-16 text-[11px] font-mono text-center px-1"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <Label className="text-[10px] text-slate-400 uppercase">Monthly ₹</Label>
                              <Input
                                type="number"
                                value={monthly}
                                onChange={(e) => updateProductOverride(planKey, "monthlyPrice", parseFloat(e.target.value) || 0)}
                                className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-bold"
                              />
                            </div>
                            <div>
                              <Label className="text-[10px] text-slate-400 uppercase">Quarterly ₹</Label>
                              <Input
                                type="number"
                                value={quarterly}
                                onChange={(e) => updateProductOverride(planKey, "quarterlyPrice", parseFloat(e.target.value) || 0)}
                                className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-bold"
                              />
                            </div>
                            <div>
                              <Label className="text-[10px] text-slate-400 uppercase">Annual ₹</Label>
                              <Input
                                type="number"
                                value={annual}
                                onChange={(e) => updateProductOverride(planKey, "annualPrice", parseFloat(e.target.value) || 0)}
                                className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-bold"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-slate-400">
                              Savings Preview: <span className="text-primary font-bold">{monthly > 0 ? Math.round(100 - (annual / (monthly * 12)) * 100) : 0}% off</span> annually
                            </span>
                            {currentPid ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleSyncWhmcs(currentPid, planKey)}
                                disabled={syncingWhmcs}
                                className="h-7 text-[10px] border-slate-700 text-slate-300 hover:bg-slate-800"
                              >
                                Sync to WHMCS API
                              </Button>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">Custom Plan</span>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: GST & Tax Settings */}
        <TabsContent value="gst" className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-lg font-bold flex items-center gap-2">
                <Percent className="w-5 h-5 text-primary" /> GST & Tax Rate Settings
              </CardTitle>
              <CardDescription className="text-slate-400 text-xs">
                Configure the dynamic GST tax percentage applied to cart checkout without needing developer updates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-slate-300 font-semibold text-sm">GST Tax Rate (%)</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={engine.gstPercent}
                      onChange={(e) => setEngine((prev) => ({ ...prev, gstPercent: parseFloat(e.target.value) || 0 }))}
                      className="bg-slate-700/50 border-slate-600 text-white font-black text-lg h-12 pr-10"
                    />
                    <span className="absolute right-4 top-3 text-slate-400 font-bold">%</span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Current rate: <span className="text-primary font-bold">{engine.gstPercent}% GST</span> (Rate Multiplier: {engine.gstPercent / 100})
                  </p>
                </div>

                <Card className="bg-slate-900/60 border-slate-700 p-4 space-y-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Live Checkout Tax Calculation Preview</h4>
                  <div className="text-xs text-slate-400 space-y-1">
                    <div className="flex justify-between">
                      <span>Sample Order Subtotal:</span>
                      <span className="text-white">₹1,000.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST Tax ({engine.gstPercent}%):</span>
                      <span className="text-primary font-bold">₹{(1000 * (engine.gstPercent / 100)).toFixed(2)}</span>
                    </div>
                    <div className="border-t border-slate-800 pt-1 flex justify-between font-bold text-white">
                      <span>Grand Total:</span>
                      <span className="text-emerald-400">₹{(1000 * (1 + engine.gstPercent / 100)).toFixed(2)}</span>
                    </div>
                  </div>
                </Card>
              </div>

              <div className="border-t border-slate-700/60 pt-4">
                <h4 className="text-sm font-bold text-white mb-3">Global Billing Cycle Discount Rules</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs text-slate-400">Monthly Discount %</Label>
                    <Input
                      type="number"
                      value={engine.monthlyDiscountPct}
                      onChange={(e) => setEngine((prev) => ({ ...prev, monthlyDiscountPct: parseFloat(e.target.value) || 0 }))}
                      className="bg-slate-700/50 border-slate-600 text-white h-9 text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-400">Quarterly Discount %</Label>
                    <Input
                      type="number"
                      value={engine.quarterlyDiscountPct}
                      onChange={(e) => setEngine((prev) => ({ ...prev, quarterlyDiscountPct: parseFloat(e.target.value) || 0 }))}
                      className="bg-slate-700/50 border-slate-600 text-white h-9 text-sm"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-slate-400">Annual Discount %</Label>
                    <Input
                      type="number"
                      value={engine.annualDiscountPct}
                      onChange={(e) => setEngine((prev) => ({ ...prev, annualDiscountPct: parseFloat(e.target.value) || 0 }))}
                      className="bg-slate-700/50 border-slate-600 text-white h-9 text-sm"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Multi-Currency Rates */}
        <TabsContent value="currencies" className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white text-lg font-bold flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-primary" /> Multi-Currency Exchange Rates
              </CardTitle>
              <CardDescription className="text-slate-400 text-xs">
                Configure international currency exchange rates relative to base INR (₹ 1.0).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {engine.currencies.map((curr) => (
                  <Card key={curr.code} className="bg-slate-900/60 border-slate-700 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-primary">{curr.symbol}</span>
                        <span className="font-bold text-white">{curr.code}</span>
                        <span className="text-xs text-slate-400">({curr.name})</span>
                      </div>
                      {curr.isDefault ? (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          Default Base
                        </span>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAsDefaultCurrency(curr.code)}
                          className="h-6 text-[10px] text-slate-400 hover:text-white"
                        >
                          Make Default
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-[10px] text-slate-400">Symbol</Label>
                        <Input
                          value={curr.symbol}
                          onChange={(e) => updateCurrency(curr.code, "symbol", e.target.value)}
                          className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-bold"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px] text-slate-400">Rate (vs INR 1.0)</Label>
                        <Input
                          type="number"
                          step="0.0001"
                          value={curr.rate}
                          onChange={(e) => updateCurrency(curr.code, "rate", parseFloat(e.target.value) || 1.0)}
                          className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-bold"
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: Domain TLD Prices */}
        <TabsContent value="tlds" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tlds.map((tld) => (
              <Card key={tld.ext} className="bg-slate-800/50 border-slate-700 hover:border-slate-600 transition-all">
                <CardHeader className="pb-3 pt-4 px-5">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" />
                    <CardTitle className="text-white text-base font-black">{tld.label}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="px-5 pb-5 space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-slate-400 text-[10px] uppercase tracking-wider">Register ₹</Label>
                      <Input
                        type="number"
                        value={tld.price}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 0;
                          setTlds((prev) => prev.map((t) => t.ext === tld.ext ? { ...t, price: val } : t));
                        }}
                        className="bg-slate-700/50 border-slate-600 text-white h-9 text-sm font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-slate-400 text-[10px] uppercase tracking-wider">Renew ₹</Label>
                      <Input
                        type="number"
                        value={tld.renew}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 0;
                          setTlds((prev) => prev.map((t) => t.ext === tld.ext ? { ...t, renew: val } : t));
                        }}
                        className="bg-slate-700/50 border-slate-600 text-white h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-slate-400 text-[10px] uppercase tracking-wider">MRP ₹</Label>
                      <Input
                        type="number"
                        value={tld.original}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 0;
                          setTlds((prev) => prev.map((t) => t.ext === tld.ext ? { ...t, original: val } : t));
                        }}
                        className="bg-slate-700/50 border-slate-600 text-slate-300 h-9 text-sm"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleSaveTlds}
              disabled={saving || loading}
              className="btn-gradient font-bold px-8"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              {saving ? "Saving..." : "Save Domain Prices"}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminPricing;
