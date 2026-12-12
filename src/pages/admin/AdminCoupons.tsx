import { useEffect, useState } from "react";
import {
  apiGetAllCoupons,
  apiCreateCoupon,
  apiUpdateCoupon,
  apiDeleteCoupon,
  CMSCoupon,
} from "@/lib/api";
import { useAdmin } from "@/contexts/AdminContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tag,
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Calendar,
  Users,
  ShieldAlert,
  Percent,
  DollarSign,
  UserCheck,
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  Package,
  Handshake,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PRODUCT_CATEGORIES } from "@/config/whmcs-products";

const AdminCoupons = () => {
  const { toast } = useToast();
  const { token } = useAdmin();
  const [coupons, setCoupons] = useState<CMSCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CMSCoupon | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState<number | "">(10);
  const [minOrderAmount, setMinOrderAmount] = useState<number | "">(0);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<number | "">("");
  const [expiryDate, setExpiryDate] = useState<string>("");
  const [usageLimitTotal, setUsageLimitTotal] = useState<number | "">("");
  const [usageLimitPerUser, setUsageLimitPerUser] = useState<number | "">(1);

  // Advanced toggles
  const [productSpecificEnabled, setProductSpecificEnabled] = useState(false);
  const [productPids, setProductPids] = useState<string>("");
  const [productCategories, setProductCategories] = useState<string[]>([]);

  const [isAffiliate, setIsAffiliate] = useState(false);
  const [affiliateCode, setAffiliateCode] = useState("");

  const [firstTimeUserOnly, setFirstTimeUserOnly] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Load coupons
  const loadCoupons = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiGetAllCoupons(token);
      setCoupons(data);
    } catch (err: any) {
      toast({
        title: "Failed to load coupons",
        description: err.message || "Could not fetch coupons",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, [token]);

  // Open Create Dialog
  const handleOpenCreate = () => {
    setEditingCoupon(null);
    setCode("");
    setDescription("");
    setDiscountType("percentage");
    setDiscountValue(10);
    setMinOrderAmount(0);
    setMaxDiscountAmount("");
    setExpiryDate("");
    setUsageLimitTotal("");
    setUsageLimitPerUser(1);
    setProductSpecificEnabled(false);
    setProductPids("");
    setProductCategories([]);
    setIsAffiliate(false);
    setAffiliateCode("");
    setFirstTimeUserOnly(false);
    setIsActive(true);
    setDialogOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (coupon: CMSCoupon) => {
    setEditingCoupon(coupon);
    setCode(coupon.code);
    setDescription(coupon.description || "");
    setDiscountType(coupon.discountType);
    setDiscountValue(coupon.discountValue);
    setMinOrderAmount(coupon.minOrderAmount ?? 0);
    setMaxDiscountAmount(coupon.maxDiscountAmount ?? "");
    setExpiryDate(
      coupon.expiryDate
        ? new Date(coupon.expiryDate).toISOString().split("T")[0]
        : ""
    );
    setUsageLimitTotal(coupon.usageLimitTotal ?? "");
    setUsageLimitPerUser(coupon.usageLimitPerUser ?? 1);

    setProductSpecificEnabled(coupon.productSpecific?.enabled ?? false);
    setProductPids(coupon.productSpecific?.pids?.join(", ") || "");
    setProductCategories(coupon.productSpecific?.categories || []);

    setIsAffiliate(coupon.isAffiliate ?? false);
    setAffiliateCode(coupon.affiliateCode || "");

    setFirstTimeUserOnly(coupon.firstTimeUserOnly ?? false);
    setIsActive(coupon.isActive);
    setDialogOpen(true);
  };

  // Save Coupon (Create or Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!code.trim()) {
      toast({ title: "Validation Error", description: "Coupon code is required", variant: "destructive" });
      return;
    }
    if (!discountValue || Number(discountValue) <= 0) {
      toast({ title: "Validation Error", description: "Discount value must be greater than 0", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const pidsArray = productPids
        .split(",")
        .map((p) => parseInt(p.trim(), 10))
        .filter((p) => !isNaN(p));

      const payload: Partial<CMSCoupon> = {
        code: code.trim().toUpperCase(),
        description: description.trim(),
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: minOrderAmount !== "" ? Number(minOrderAmount) : 0,
        maxDiscountAmount: maxDiscountAmount !== "" ? Number(maxDiscountAmount) : undefined,
        expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null,
        usageLimitTotal: usageLimitTotal !== "" ? Number(usageLimitTotal) : null,
        usageLimitPerUser: usageLimitPerUser !== "" ? Number(usageLimitPerUser) : 1,
        productSpecific: {
          enabled: productSpecificEnabled,
          pids: pidsArray,
          categories: productCategories,
        },
        isAffiliate,
        affiliateCode: affiliateCode.trim(),
        firstTimeUserOnly,
        isActive,
      };

      if (editingCoupon && editingCoupon._id) {
        await apiUpdateCoupon(editingCoupon._id, payload, token);
        toast({ title: "Coupon Updated!", description: `Coupon ${payload.code} saved successfully.` });
      } else {
        await apiCreateCoupon(payload, token);
        toast({ title: "Coupon Created!", description: `Coupon ${payload.code} created successfully.` });
      }

      setDialogOpen(false);
      loadCoupons();
    } catch (err: any) {
      toast({
        title: "Save Failed",
        description: err.message || "Failed to save coupon",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Delete Coupon
  const handleDelete = async (id: string, couponCode: string) => {
    if (!token) return;
    if (!confirm(`Are you sure you want to delete coupon '${couponCode}'?`)) return;

    try {
      await apiDeleteCoupon(id, token);
      toast({ title: "Coupon Deleted", description: `Coupon ${couponCode} has been removed.` });
      loadCoupons();
    } catch (err: any) {
      toast({
        title: "Delete Failed",
        description: err.message || "Could not delete coupon",
        variant: "destructive",
      });
    }
  };

  // Toggle Active Status Quick Action
  const handleToggleActive = async (coupon: CMSCoupon) => {
    if (!token || !coupon._id) return;
    try {
      await apiUpdateCoupon(coupon._id, { isActive: !coupon.isActive }, token);
      toast({
        title: coupon.isActive ? "Coupon Deactivated" : "Coupon Activated",
        description: `${coupon.code} status updated.`,
      });
      loadCoupons();
    } catch (err: any) {
      toast({ title: "Update Failed", description: err.message, variant: "destructive" });
    }
  };

  // Filtered Coupons List
  const filteredCoupons = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.affiliateCode && c.affiliateCode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Tag className="w-6 h-6 text-primary" /> Coupon Management
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Create and manage promotional discount codes, expiry dates, usage limits, affiliate links & product-specific coupons.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadCoupons}
            disabled={loading}
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Reload
          </Button>
          <Button size="sm" onClick={handleOpenCreate} className="btn-gradient font-bold">
            <Plus className="w-4 h-4 mr-2" />
            Create Coupon
          </Button>
        </div>
      </div>

      {/* Search & Stats Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search coupons by code, affiliate, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-slate-800/80 border-slate-700 text-white h-11"
          />
        </div>

        <Card className="bg-slate-800/50 border-slate-700 p-3 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Coupons</div>
            <div className="text-xl font-black text-white">{coupons.length}</div>
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700 p-3 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Active Coupons</div>
            <div className="text-xl font-black text-white">
              {coupons.filter((c) => c.isActive).length}
            </div>
          </div>
        </Card>
      </div>

      {/* Coupon List Table / Cards */}
      {loading ? (
        <div className="text-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading coupons...</p>
        </div>
      ) : filteredCoupons.length === 0 ? (
        <Card className="bg-slate-800/40 border-slate-700 p-8 text-center">
          <Tag className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Coupons Found</h3>
          <p className="text-slate-400 text-sm mb-4">
            {searchQuery ? "No promo codes match your search query." : "You haven't created any promotional coupons yet."}
          </p>
          <Button size="sm" onClick={handleOpenCreate} className="btn-gradient font-bold mx-auto">
            <Plus className="w-4 h-4 mr-2" /> Create First Coupon
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredCoupons.map((c) => {
            const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date();

            return (
              <Card
                key={c._id || c.code}
                className={`bg-slate-800/50 border-slate-700 relative overflow-hidden transition-all hover:border-slate-600 ${
                  !c.isActive ? "opacity-60" : ""
                }`}
              >
                {/* Status Bar */}
                <div
                  className={`h-1 w-full ${
                    !c.isActive
                      ? "bg-slate-600"
                      : isExpired
                      ? "bg-amber-500"
                      : "bg-gradient-to-r from-primary to-accent"
                  }`}
                />

                <CardContent className="p-5 space-y-4">
                  {/* Title & Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-white font-mono bg-slate-900/80 px-2.5 py-1 rounded border border-slate-700">
                          {c.code}
                        </span>
                        {c.isActive ? (
                          isExpired ? (
                            <Badge variant="outline" className="border-amber-500/40 text-amber-400 bg-amber-500/10 text-[10px]">
                              Expired
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 text-[10px]">
                              Active
                            </Badge>
                          )
                        ) : (
                          <Badge variant="outline" className="border-slate-600 text-slate-400 bg-slate-800 text-[10px]">
                            Inactive
                          </Badge>
                        )}
                      </div>
                      {c.description && (
                        <p className="text-slate-400 text-xs mt-1.5 line-clamp-2">{c.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(c)}
                        className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-700"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(c._id!, c.code)}
                        className="h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Discount Banner */}
                  <div className="bg-slate-900/60 rounded-xl p-3 flex items-center justify-between border border-slate-700/60">
                    <div>
                      <span className="text-xs text-slate-400 block">Discount</span>
                      <span className="text-xl font-black text-primary">
                        {c.discountType === "percentage" ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                      </span>
                    </div>
                    {c.minOrderAmount && c.minOrderAmount > 0 ? (
                      <span className="text-[11px] text-slate-400 bg-slate-800 px-2 py-1 rounded border border-slate-700">
                        Min Order: ₹{c.minOrderAmount}
                      </span>
                    ) : null}
                  </div>

                  {/* Feature Badges */}
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {c.firstTimeUserOnly && (
                      <span className="inline-flex items-center gap-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">
                        <UserCheck className="w-3 h-3" /> First-time User Only
                      </span>
                    )}

                    {c.isAffiliate && (
                      <span className="inline-flex items-center gap-1 bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded">
                        <Handshake className="w-3 h-3" /> Affiliate: {c.affiliateCode || "Partner"}
                      </span>
                    )}

                    {c.productSpecific?.enabled && (
                      <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
                        <Package className="w-3 h-3" /> Product-Specific
                      </span>
                    )}
                  </div>

                  {/* Limits & Expiry Row */}
                  <div className="text-xs text-slate-400 border-t border-slate-700/60 pt-3 space-y-1">
                    <div className="flex justify-between">
                      <span>Expiry Date:</span>
                      <span className="text-slate-200 font-medium">
                        {c.expiryDate ? new Date(c.expiryDate).toLocaleDateString("en-IN") : "Never (No Expiry)"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Usage Count:</span>
                      <span className="text-slate-200 font-medium">
                        {c.usageCount ?? 0} / {c.usageLimitTotal != null ? c.usageLimitTotal : "∞ Unlimited"}
                      </span>
                    </div>
                  </div>

                  {/* Quick Toggle Switch */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-400">Active Status</span>
                    <Switch
                      checked={c.isActive}
                      onCheckedChange={() => handleToggleActive(c)}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT COUPON DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <Tag className="w-5 h-5 text-primary" />
              {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : "Create New Coupon"}
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Configure discount rules, expiry dates, usage limits, affiliate attribution, and product restrictions.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5 py-2">
            {/* Code & Description */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300 font-semibold text-xs uppercase">Coupon Code *</Label>
                <Input
                  placeholder="e.g. WELCOME50"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="bg-slate-800 border-slate-700 text-white font-mono font-bold uppercase h-10"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300 font-semibold text-xs uppercase">Discount Type & Value *</Label>
                <div className="flex gap-2">
                  <Select value={discountType} onValueChange={(val: any) => setDiscountType(val)}>
                    <SelectTrigger className="w-32 bg-slate-800 border-slate-700 text-white h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 text-white">
                      <SelectItem value="percentage">Percentage (%)</SelectItem>
                      <SelectItem value="fixed">Fixed (₹)</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    placeholder="20"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="bg-slate-800 border-slate-700 text-white font-bold h-10 flex-1"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300 font-semibold text-xs uppercase">Description / Internal Note</Label>
              <Input
                placeholder="e.g. 20% discount on all web hosting plans for Independence Day offer"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white text-xs h-9"
              />
            </div>

            {/* Min Order & Max Discount Cap */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300 font-semibold text-xs uppercase">Min Order Amount (₹)</Label>
                <Input
                  type="number"
                  placeholder="0 (no minimum)"
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="bg-slate-800 border-slate-700 text-white h-9 text-xs"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300 font-semibold text-xs uppercase">Max Discount Cap (₹)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 500 (Optional max cap)"
                  value={maxDiscountAmount}
                  onChange={(e) => setMaxDiscountAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="bg-slate-800 border-slate-700 text-white h-9 text-xs"
                />
              </div>
            </div>

            {/* Expiry Date & Usage Limits */}
            <div className="border-t border-slate-800 pt-4 space-y-4">
              <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Expiry Date & Usage Restrictions
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-300 text-xs">Expiry Date</Label>
                  <Input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white h-9 text-xs"
                  />
                  <p className="text-[10px] text-slate-500">Leave blank for no expiration.</p>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300 text-xs">Total Max Usage Limit</Label>
                  <Input
                    type="number"
                    placeholder="e.g. 100 (Blank = Unlimited)"
                    value={usageLimitTotal}
                    onChange={(e) => setUsageLimitTotal(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
                    className="bg-slate-800 border-slate-700 text-white h-9 text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300 text-xs">Limit Per User</Label>
                  <Input
                    type="number"
                    placeholder="1"
                    value={usageLimitPerUser}
                    onChange={(e) => setUsageLimitPerUser(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
                    className="bg-slate-800 border-slate-700 text-white h-9 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Target Audience Switches */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4" /> Special Customer & Affiliate Rules
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-slate-800/40 border-slate-800 p-3 flex items-center justify-between">
                  <div>
                    <Label className="text-white text-xs font-bold">First-Time User Only</Label>
                    <p className="text-[11px] text-slate-400">Restrict promo code to new customers only</p>
                  </div>
                  <Switch checked={firstTimeUserOnly} onCheckedChange={setFirstTimeUserOnly} />
                </Card>

                <Card className="bg-slate-800/40 border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-white text-xs font-bold">Affiliate Coupon</Label>
                      <p className="text-[11px] text-slate-400">Link coupon to an affiliate partner code</p>
                    </div>
                    <Switch checked={isAffiliate} onCheckedChange={setIsAffiliate} />
                  </div>
                  {isAffiliate && (
                    <Input
                      placeholder="Affiliate Partner Code (e.g. AFF-1024)"
                      value={affiliateCode}
                      onChange={(e) => setAffiliateCode(e.target.value)}
                      className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-mono"
                    />
                  )}
                </Card>
              </div>
            </div>

            {/* Product-Specific Coupons */}
            <div className="border-t border-slate-800 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
                  <Package className="w-4 h-4" /> Product-Specific Restrictions
                </h4>
                <Switch checked={productSpecificEnabled} onCheckedChange={setProductSpecificEnabled} />
              </div>

              {productSpecificEnabled && (
                <Card className="bg-slate-800/40 border-slate-800 p-4 space-y-3">
                  <div className="space-y-2">
                    <Label className="text-slate-300 text-xs">Restrict to Specific WHMCS Product PIDs</Label>
                    <Input
                      placeholder="e.g. 1, 2, 3 (Comma-separated PIDs)"
                      value={productPids}
                      onChange={(e) => setProductPids(e.target.value)}
                      className="bg-slate-800 border-slate-700 text-white h-8 text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-slate-300 text-xs">Or Restrict to Product Categories</Label>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {PRODUCT_CATEGORIES.map((cat) => {
                        const selected = productCategories.includes(cat.cartType);
                        return (
                          <Badge
                            key={cat.id}
                            variant="outline"
                            onClick={() => {
                              setProductCategories((prev) =>
                                selected
                                  ? prev.filter((c) => c !== cat.cartType)
                                  : [...prev, cat.cartType]
                              );
                            }}
                            className={`cursor-pointer text-xs py-1 px-2.5 transition-all ${
                              selected
                                ? "bg-primary text-primary-foreground border-primary"
                                : "border-slate-700 text-slate-400 hover:text-white"
                            }`}
                          >
                            {cat.title}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              )}
            </div>

            <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Label className="text-white text-xs font-bold">Enable Coupon Status</Label>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} className="text-slate-400">
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="btn-gradient font-bold">
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : editingCoupon ? <Edit className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {saving ? "Saving..." : editingCoupon ? "Update Coupon" : "Create Coupon"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminCoupons;
