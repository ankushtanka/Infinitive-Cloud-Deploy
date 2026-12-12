import { useEffect, useState, useCallback } from "react";
import { Helmet } from "react-helmet";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Share2,
  Users,
  DollarSign,
  Wallet,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Settings,
  Plus,
  Edit2,
  Loader2,
  ShieldCheck,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  affiliateApi,
  AffiliateProfile,
  PayoutItem,
  ProgramSettings,
} from "@/lib/affiliate-api";

const AdminAffiliates = () => {
  const [stats, setStats] = useState<any>(null);
  const [affiliates, setAffiliates] = useState<AffiliateProfile[]>([]);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [settings, setSettings] = useState<ProgramSettings | null>(null);

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Edit Commission Modal
  const [selectedAffiliate, setSelectedAffiliate] = useState<AffiliateProfile | null>(null);
  const [editCommissionOpen, setEditCommissionOpen] = useState(false);
  const [rateInput, setRateInput] = useState("15");
  const [fixedInput, setFixedInput] = useState("0");
  const [updatingCommission, setUpdatingCommission] = useState(false);

  // Manual Referral Modal
  const [addReferralOpen, setAddReferralOpen] = useState(false);
  const [refAffiliateCode, setRefAffiliateCode] = useState("");
  const [refProduct, setRefProduct] = useState("VPS Hosting Plan");
  const [refOrderAmount, setRefOrderAmount] = useState("3500");
  const [addingReferral, setAddingReferral] = useState(false);

  // Payout Process Modal
  const [selectedPayout, setSelectedPayout] = useState<PayoutItem | null>(null);
  const [processPayoutOpen, setProcessPayoutOpen] = useState(false);
  const [txIdInput, setTxIdInput] = useState("");
  const [payoutNotes, setPayoutNotes] = useState("");
  const [processingPayout, setProcessingPayout] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, affRes, payoutsRes, settingsRes] = await Promise.all([
        affiliateApi.getAdminStats().catch(() => null),
        affiliateApi.getAdminAffiliates(searchQuery, statusFilter).catch(() => ({ affiliates: [] })),
        affiliateApi.getAdminPayouts().catch(() => ({ payouts: [] })),
        affiliateApi.getSettings().catch(() => null),
      ]);

      if (statsRes?.success) setStats(statsRes.stats);
      if (affRes?.affiliates) setAffiliates(affRes.affiliates);
      if (payoutsRes?.payouts) setPayouts(payoutsRes.payouts);
      if (settingsRes?.settings) setSettings(settingsRes.settings);
    } catch {
      toast({ title: "Error", description: "Failed to load affiliate admin data.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await affiliateApi.updateAffiliateStatus(id, newStatus);
      if (res.success) {
        toast({ title: "Status Updated", description: res.message });
        loadData();
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAffiliate) return;

    setUpdatingCommission(true);
    try {
      const res = await affiliateApi.updateAffiliateCommission(
        selectedAffiliate._id,
        Number(rateInput),
        Number(fixedInput)
      );
      if (res.success) {
        toast({ title: "Success", description: "Commission rates updated." });
        setEditCommissionOpen(false);
        loadData();
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setUpdatingCommission(false);
    }
  };

  const handleProcessPayout = async (status: "Paid" | "Rejected") => {
    if (!selectedPayout) return;

    setProcessingPayout(true);
    try {
      const res = await affiliateApi.updatePayoutStatus(selectedPayout._id, status, txIdInput, payoutNotes);
      if (res.success) {
        toast({ title: "Payout Processed", description: `Payout marked as ${status}.` });
        setProcessPayoutOpen(false);
        loadData();
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setProcessingPayout(false);
    }
  };

  const handleAddReferralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refAffiliateCode.trim()) return;

    setAddingReferral(true);
    try {
      const res = await affiliateApi.addManualReferral({
        affiliateCode: refAffiliateCode,
        productName: refProduct,
        orderAmount: Number(refOrderAmount),
      });
      if (res.success) {
        toast({ title: "Referral Added", description: res.message });
        setAddReferralOpen(false);
        loadData();
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setAddingReferral(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      const res = await affiliateApi.updateSettings(settings);
      if (res.success) {
        toast({ title: "Settings Saved", description: "Affiliate program settings updated." });
        loadData();
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Affiliate Management | Admin Panel</title>
      </Helmet>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Share2 className="w-6 h-6 text-primary" /> Affiliate Management System
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Manage partners, track referral revenue, approve payout requests & configure commission rules.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="border-slate-700 text-slate-300 gap-1.5" onClick={loadData}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
          <Button size="sm" className="btn-gradient text-xs font-bold gap-1.5" onClick={() => setAddReferralOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Credit Manual Referral
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <span className="text-xs text-slate-400 font-medium">Total Affiliates</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-white">{stats?.totalAffiliates ?? 0}</span>
              <Users className="w-4 h-4 text-primary" />
            </div>
            <p className="text-[11px] text-emerald-400 mt-1">{stats?.activeAffiliates ?? 0} Active Partners</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <span className="text-xs text-slate-400 font-medium">Referred Sales Volume</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-white">₹{(stats?.totalRevenue ?? 0).toLocaleString()}</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{stats?.totalReferrals ?? 0} Total Orders</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <span className="text-xs text-slate-400 font-medium">Commissions Earned</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-emerald-400">₹{(stats?.totalCommissions ?? 0).toLocaleString()}</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">System Revenue Share</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <span className="text-xs text-slate-400 font-medium">Pending Payout Requests</span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-amber-400">₹{(stats?.pendingPayoutsAmount ?? 0).toLocaleString()}</span>
              <Wallet className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-[11px] text-amber-400 mt-1">{stats?.pendingPayoutsCount ?? 0} Requests Awaiting</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="affiliates" className="w-full">
        <TabsList className="bg-slate-900 border border-slate-800 p-1">
          <TabsTrigger value="affiliates" className="text-xs font-bold">Affiliate Partners ({affiliates.length})</TabsTrigger>
          <TabsTrigger value="payouts" className="text-xs font-bold">Payout Requests ({payouts.length})</TabsTrigger>
          <TabsTrigger value="settings" className="text-xs font-bold">Program Settings</TabsTrigger>
        </TabsList>

        {/* TAB 1: Affiliates List */}
        <TabsContent value="affiliates" className="mt-4 space-y-4">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="py-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search by name, email, or ref code..."
                    className="pl-9 bg-slate-950 border-slate-800 text-white text-xs"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    className="bg-slate-950 border border-slate-800 text-white text-xs rounded-md px-3 h-9"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : affiliates.length === 0 ? (
                <p className="text-center text-slate-400 py-12 text-sm">No affiliate accounts found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-left bg-slate-950">
                        <th className="py-3 px-4">Partner</th>
                        <th className="py-3 px-4">Code</th>
                        <th className="py-3 px-4">Rate</th>
                        <th className="py-3 px-4">Clicks</th>
                        <th className="py-3 px-4">Earned</th>
                        <th className="py-3 px-4">Balance</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {affiliates.map((a) => (
                        <tr key={a._id} className="hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-semibold text-white">
                            <div>{a.name}</div>
                            <div className="text-[11px] text-slate-400 font-normal">{a.email}</div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-primary">{a.affiliateCode}</td>
                          <td className="py-3 px-4 font-semibold text-white">{a.commissionRate}%</td>
                          <td className="py-3 px-4 font-mono text-slate-300">{a.totalClicks}</td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-400">₹{a.totalEarned.toFixed(2)}</td>
                          <td className="py-3 px-4 font-mono font-bold text-amber-400">₹{a.pendingBalance.toFixed(2)}</td>
                          <td className="py-3 px-4">
                            <Badge
                              variant="outline"
                              className={
                                a.status === "Active"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                  : a.status === "Pending"
                                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                                  : "bg-red-500/10 text-red-400 border-red-500/30"
                              }
                            >
                              {a.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs text-slate-300 hover:text-white"
                              onClick={() => {
                                setSelectedAffiliate(a);
                                setRateInput(a.commissionRate.toString());
                                setFixedInput(a.fixedCommission.toString());
                                setEditCommissionOpen(true);
                              }}
                            >
                              <Edit2 className="w-3 h-3 mr-1" /> Rate
                            </Button>
                            {a.status !== "Active" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-emerald-400 border-emerald-500/30"
                                onClick={() => handleStatusChange(a._id, "Active")}
                              >
                                Approve
                              </Button>
                            )}
                            {a.status === "Active" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs text-red-400 border-red-500/30"
                                onClick={() => handleStatusChange(a._id, "Suspended")}
                              >
                                Suspend
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Payout Requests Queue */}
        <TabsContent value="payouts" className="mt-4">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="py-4">
              <CardTitle className="text-base font-bold text-white">Payout Requests Queue</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {payouts.length === 0 ? (
                <p className="text-center text-slate-400 py-12 text-sm">No payout requests in history.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-left bg-slate-950">
                        <th className="py-3 px-4">Affiliate Code</th>
                        <th className="py-3 px-4">Requested Date</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Payment Details</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {payouts.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono font-bold text-primary">{p.affiliateCode}</td>
                          <td className="py-3 px-4 text-slate-400">{new Date(p.requestedAt).toLocaleDateString()}</td>
                          <td className="py-3 px-4 font-medium text-white">{p.paymentMethod}</td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-400">₹{p.amount}</td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-300">{p.paymentDetails || "—"}</td>
                          <td className="py-3 px-4">
                            <Badge
                              variant="outline"
                              className={
                                p.status === "Paid"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                  : p.status === "Pending"
                                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                                  : "bg-red-500/10 text-red-400 border-red-500/30"
                              }
                            >
                              {p.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            {p.status === "Pending" && (
                              <Button
                                size="sm"
                                className="btn-gradient h-7 text-xs font-bold"
                                onClick={() => {
                                  setSelectedPayout(p);
                                  setTxIdInput("");
                                  setPayoutNotes("");
                                  setProcessPayoutOpen(true);
                                }}
                              >
                                Process Payout
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Program Settings */}
        <TabsContent value="settings" className="mt-4">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" /> Affiliate Program Configuration
              </CardTitle>
            </CardHeader>
            <CardContent>
              {settings && (
                <form onSubmit={handleSaveSettings} className="space-y-6 max-w-xl">
                  <div className="space-y-2">
                    <Label className="text-white text-xs font-bold">Default Commission Rate (%)</Label>
                    <Input
                      type="number"
                      className="bg-slate-950 border-slate-800 text-white"
                      value={settings.defaultCommissionRate}
                      onChange={(e) => setSettings({ ...settings, defaultCommissionRate: Number(e.target.value) })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-white text-xs font-bold">Minimum Payout Amount (₹)</Label>
                    <Input
                      type="number"
                      className="bg-slate-950 border-slate-800 text-white"
                      value={settings.minPayoutAmount}
                      onChange={(e) => setSettings({ ...settings, minPayoutAmount: Number(e.target.value) })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-white text-xs font-bold">Cookie Tracking Duration (Days)</Label>
                    <Input
                      type="number"
                      className="bg-slate-950 border-slate-800 text-white"
                      value={settings.cookieDurationDays}
                      onChange={(e) => setSettings({ ...settings, cookieDurationDays: Number(e.target.value) })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div>
                      <div className="text-white font-bold text-xs">Auto-Approve New Affiliates</div>
                      <div className="text-slate-400 text-[11px]">Automatically mark newly registered affiliates as Active</div>
                    </div>
                    <Switch
                      checked={settings.autoApproveAffiliates}
                      onCheckedChange={(c) => setSettings({ ...settings, autoApproveAffiliates: c })}
                    />
                  </div>

                  <Button type="submit" className="btn-gradient font-bold">
                    Save Program Settings
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Commission Modal */}
      <Dialog open={editCommissionOpen} onOpenChange={setEditCommissionOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Commission Rate — {selectedAffiliate?.affiliateCode}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveCommission} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label className="text-xs">Commission Rate (%)</Label>
              <Input
                type="number"
                className="bg-slate-950 border-slate-800 text-white"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Fixed Commission per Sale (₹)</Label>
              <Input
                type="number"
                className="bg-slate-950 border-slate-800 text-white"
                value={fixedInput}
                onChange={(e) => setFixedInput(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full btn-gradient font-bold" disabled={updatingCommission}>
              {updatingCommission ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Save Commission Rates
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Process Payout Modal */}
      <Dialog open={processPayoutOpen} onOpenChange={setProcessPayoutOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Process Payout Request — ₹{selectedPayout?.amount}</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Method: {selectedPayout?.paymentMethod} • Details: {selectedPayout?.paymentDetails}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label className="text-xs">Transaction ID / Reference #</Label>
              <Input
                placeholder="e.g. UTR-9872198273"
                className="bg-slate-950 border-slate-800 text-white"
                value={txIdInput}
                onChange={(e) => setTxIdInput(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Admin Notes (Optional)</Label>
              <Input
                placeholder="Paid via bank IMPS"
                className="bg-slate-950 border-slate-800 text-white"
                value={payoutNotes}
                onChange={(e) => setPayoutNotes(e.target.value)}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                className="flex-1 btn-gradient font-bold"
                onClick={() => handleProcessPayout("Paid")}
                disabled={processingPayout}
              >
                Mark As Paid
              </Button>
              <Button
                variant="outline"
                className="border-red-500/30 text-red-400 font-bold"
                onClick={() => handleProcessPayout("Rejected")}
                disabled={processingPayout}
              >
                Reject Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Referral Modal */}
      <Dialog open={addReferralOpen} onOpenChange={setAddReferralOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Credit Manual Referral</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Manually attribute an order commission to an affiliate partner
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddReferralSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label className="text-xs">Affiliate Code *</Label>
              <Input
                placeholder="e.g. INF-PARTNER-102"
                className="bg-slate-950 border-slate-800 text-white uppercase"
                value={refAffiliateCode}
                onChange={(e) => setRefAffiliateCode(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Product Name</Label>
              <Input
                className="bg-slate-950 border-slate-800 text-white"
                value={refProduct}
                onChange={(e) => setRefProduct(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Order Amount (₹)</Label>
              <Input
                type="number"
                className="bg-slate-950 border-slate-800 text-white"
                value={refOrderAmount}
                onChange={(e) => setRefOrderAmount(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full btn-gradient font-bold" disabled={addingReferral}>
              {addingReferral ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Credit Referral Commission
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminAffiliates;
