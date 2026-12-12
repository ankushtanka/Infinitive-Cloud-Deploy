import { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Share2,
  DollarSign,
  TrendingUp,
  Users,
  Copy,
  CheckCircle2,
  ExternalLink,
  Zap,
  Gift,
  MousePointerClick,
  CreditCard,
  Building2,
  Wallet,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Award,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { affiliateApi, AffiliateProfile, ReferralItem, PayoutItem } from "@/lib/affiliate-api";

const WHMCS_AFFILIATES = "https://client.infinitivecloud.com/affiliates.php";

const AffiliateProgram = () => {
  // Join Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [upiId, setUpiId] = useState("");
  const [bankDetails, setBankDetails] = useState("");
  const [joining, setJoining] = useState(false);

  // Dashboard State
  const [userEmail, setUserEmail] = useState("");
  const [userCode, setUserCode] = useState("");
  const [affiliate, setAffiliate] = useState<AffiliateProfile | null>(null);
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [minPayout, setMinPayout] = useState(1000);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Calculator State
  const [referredCount, setReferredCount] = useState(25);
  const avgOrderValue = 3500; // ₹3,500 average order
  const commissionRate = 15; // 15%

  // Payout Request Modal
  const [payoutModalOpen, setPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutMethod, setPayoutMethod] = useState("UPI");
  const [payoutDetails, setPayoutDetails] = useState("");
  const [requestingPayout, setRequestingPayout] = useState(false);

  // Custom Deep Link Generator
  const [landingPage, setLandingPage] = useState("/solutions/vps-server");

  // Load existing affiliate session if stored
  useEffect(() => {
    const saved = localStorage.getItem("ic_affiliate_user");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.email || parsed.code) {
          setUserEmail(parsed.email || "");
          setUserCode(parsed.code || "");
          fetchDashboard(parsed.email, parsed.code);
        }
      } catch {
        /* ignore */
      }
    }
  }, []);

  const fetchDashboard = async (eMail?: string, cOde?: string) => {
    setLoadingDashboard(true);
    try {
      const res = await affiliateApi.getDashboard({ email: eMail || userEmail, code: cOde || userCode });
      if (res.success) {
        setAffiliate(res.affiliate);
        setReferrals(res.referrals || []);
        setPayouts(res.payouts || []);
        if (res.settings?.minPayoutAmount) setMinPayout(res.settings.minPayoutAmount);

        // Store session
        localStorage.setItem(
          "ic_affiliate_user",
          JSON.stringify({ email: res.affiliate.email, code: res.affiliate.affiliateCode })
        );
      }
    } catch {
      /* ignore dashboard load error if guest */
    } finally {
      setLoadingDashboard(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    setJoining(true);
    try {
      const res = await affiliateApi.joinProgram({
        name,
        email,
        phone,
        payoutDetails: { upiId, bankName: bankDetails },
      });
      if (res.success && res.affiliate) {
        setAffiliate(res.affiliate);
        setUserEmail(res.affiliate.email);
        setUserCode(res.affiliate.affiliateCode);
        localStorage.setItem(
          "ic_affiliate_user",
          JSON.stringify({ email: res.affiliate.email, code: res.affiliate.affiliateCode })
        );
        toast({
          title: "Welcome to the Partner Program!",
          description: `Your referral code is ${res.affiliate.affiliateCode}`,
        });
        fetchDashboard(res.affiliate.email, res.affiliate.affiliateCode);
      }
    } catch (err: any) {
      toast({
        title: "Registration Error",
        description: err.message || "Failed to register affiliate account.",
        variant: "destructive",
      });
    } finally {
      setJoining(false);
    }
  };

  const handlePayoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affiliate) return;

    const amt = Number(payoutAmount);
    if (!amt || amt <= 0) {
      toast({ title: "Error", description: "Please enter a valid payout amount.", variant: "destructive" });
      return;
    }

    setRequestingPayout(true);
    try {
      const res = await affiliateApi.requestPayout({
        email: affiliate.email,
        code: affiliate.affiliateCode,
        amount: amt,
        paymentMethod: payoutMethod,
        paymentDetails: payoutDetails || upiId || affiliate.payoutDetails?.upiId || "",
      });

      if (res.success) {
        toast({
          title: "Payout Requested",
          description: `Your payout request of ₹${amt} has been submitted for review.`,
        });
        setPayoutModalOpen(false);
        fetchDashboard(affiliate.email, affiliate.affiliateCode);
      }
    } catch (err: any) {
      toast({ title: "Payout Failed", description: err.message, variant: "destructive" });
    } finally {
      setRequestingPayout(false);
    }
  };

  const getPrimaryRefLink = () => {
    const code = affiliate?.affiliateCode || "YOUR_CODE";
    return `https://infinitivecloud.com/?ref=${code}`;
  };

  const getDeepRefLink = () => {
    const code = affiliate?.affiliateCode || "YOUR_CODE";
    return `https://infinitivecloud.com${landingPage}?ref=${code}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    toast({ title: "Copied!", description: "Referral link copied to clipboard." });
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Calculator monthly earnings
  const monthlyEarnings = Math.round((referredCount * avgOrderValue * commissionRate) / 100);
  const annualEarnings = monthlyEarnings * 12;

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Affiliate Partner Program | Infinitive Cloud</title>
        <meta
          name="description"
          content="Join the Infinitive Cloud Affiliate Program and earn 15% recurring commissions on web hosting, VPS, and cloud servers."
        />
      </Helmet>

      <Navigation />

      <main className="pt-28 pb-20">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-12 md:py-20 border-b border-border/40 bg-gradient-to-b from-primary/5 via-background to-background">
          <div className="container mx-auto px-4 max-w-6xl text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-6">
              <Sparkles className="w-3.5 h-3.5" /> High Paying Growth Partnership Program
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-foreground tracking-tight mb-4 max-w-3xl mx-auto">
              Partner With Infinitive Cloud & <span className="text-gradient">Earn 15% Commission</span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
              Recommend India's fastest cloud hosting & VPS infrastructure to your clients, audience, or network and earn industry-leading commissions on every sale.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              {affiliate ? (
                <Button
                  className="btn-gradient glow-effect h-12 px-8 font-bold text-base gap-2"
                  onClick={() => {
                    const el = document.getElementById("affiliate-dashboard");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Share2 className="w-5 h-5" /> Access Affiliate Dashboard
                </Button>
              ) : (
                <Button
                  className="btn-gradient glow-effect h-12 px-8 font-bold text-base gap-2"
                  onClick={() => {
                    const el = document.getElementById("join-form");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Zap className="w-5 h-5" /> Join Affiliate Program Now
                </Button>
              )}
              <a href={WHMCS_AFFILIATES} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="h-12 px-6 font-bold gap-2 text-base border-primary/30">
                  <ExternalLink className="w-4 h-4" /> WHMCS Affiliate Portal
                </Button>
              </a>
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="py-12 bg-muted/30">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="border-primary/10 shadow-soft">
                <CardContent className="p-5 flex items-start gap-3">
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 shrink-0">
                    <DollarSign className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-base">High Commissions</h3>
                    <p className="text-xs text-muted-foreground mt-1">Earn 15% revenue share or flat ₹500+ bonuses per active referral.</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/10 shadow-soft">
                <CardContent className="p-5 flex items-start gap-3">
                  <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                    <MousePointerClick className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-base">60-Day Cookies</h3>
                    <p className="text-xs text-muted-foreground mt-1">Visitors stay attributed to your account for 60 days after clicking your link.</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/10 shadow-soft">
                <CardContent className="p-5 flex items-start gap-3">
                  <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-600 shrink-0">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-base">Instant Payouts</h3>
                    <p className="text-xs text-muted-foreground mt-1">Withdraw directly via UPI, Bank NEFT, PayPal, or hosting credits.</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/10 shadow-soft">
                <CardContent className="p-5 flex items-start gap-3">
                  <div className="p-3 rounded-xl bg-purple-500/10 text-purple-600 shrink-0">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-base">Real-Time Stats</h3>
                    <p className="text-xs text-muted-foreground mt-1">Track clicks, conversions, orders, and payout status live.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Interactive Earnings Calculator */}
        <section className="py-12 border-b border-border/30">
          <div className="container mx-auto px-4 max-w-4xl">
            <Card className="border-primary/20 shadow-medium overflow-hidden">
              <CardHeader className="bg-primary/5 pb-4 border-b border-border/30">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-bold flex items-center gap-2">
                      <CalculatorIcon className="w-5 h-5 text-primary" /> Affiliate Earnings Calculator
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground mt-0.5">
                      Estimate your potential revenue based on monthly customer referrals
                    </CardDescription>
                  </div>
                  <Badge className="bg-primary/20 text-primary border-primary/30 font-bold">15% Share</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <Label className="text-sm font-bold text-foreground">Referred Sales / Month</Label>
                        <span className="text-base font-black text-primary bg-primary/10 px-3 py-0.5 rounded-full">
                          {referredCount} Orders
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={100}
                        value={referredCount}
                        onChange={(e) => setReferredCount(Number(e.target.value))}
                        className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      />
                      <div className="flex justify-between text-[11px] text-muted-foreground mt-1">
                        <span>1 customer</span>
                        <span>50 customers</span>
                        <span>100 customers</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-muted/50 space-y-1 text-xs text-muted-foreground">
                      <p>• Estimated Average Order: <strong className="text-foreground">₹{avgOrderValue.toLocaleString()}</strong></p>
                      <p>• Commission Rate: <strong className="text-foreground">{commissionRate}%</strong></p>
                      <p>• Cookie Duration: <strong className="text-foreground">60 Days</strong></p>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-primary/10 via-card to-cyan-500/10 p-6 rounded-2xl border border-primary/20 text-center space-y-4">
                    <div>
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Estimated Monthly Earnings</span>
                      <div className="text-3xl md:text-4xl font-black text-primary mt-1">
                        ₹{monthlyEarnings.toLocaleString()}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-border/50">
                      <span className="text-xs text-muted-foreground">Potential Annual Earnings:</span>
                      <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        ₹{annualEarnings.toLocaleString()} / year
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Affiliate Dashboard (If Logged In) or Registration Form */}
        <section id="affiliate-dashboard" className="py-12">
          <div className="container mx-auto px-4 max-w-5xl">
            {affiliate ? (
              <div className="space-y-6">
                {/* Header Welcome */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border/50 shadow-soft">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-primary/10 text-primary">
                      <Share2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-foreground">{affiliate.name}</h2>
                        <Badge
                          variant="outline"
                          className={
                            affiliate.status === "Active"
                              ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30"
                              : "bg-amber-500/15 text-amber-600 border-amber-500/30"
                          }
                        >
                          {affiliate.status}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">
                        Code: <span className="text-primary font-bold">{affiliate.affiliateCode}</span> • Rate: {affiliate.commissionRate}%
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs font-bold"
                      onClick={() => setPayoutModalOpen(true)}
                      disabled={affiliate.pendingBalance < minPayout}
                    >
                      <Wallet className="w-3.5 h-3.5 text-primary" /> Request Payout
                    </Button>
                    <a href={WHMCS_AFFILIATES} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" className="btn-gradient text-xs font-bold gap-1.5">
                        <ExternalLink className="w-3.5 h-3.5" /> WHMCS Portal
                      </Button>
                    </a>
                  </div>
                </div>

                {/* KPI Overview Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4 flex flex-col justify-between h-full">
                      <span className="text-xs font-medium text-muted-foreground">Total Clicks</span>
                      <div className="flex items-baseline justify-between mt-2">
                        <span className="text-2xl font-black text-foreground">{affiliate.totalClicks}</span>
                        <MousePointerClick className="w-4 h-4 text-primary" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 flex flex-col justify-between h-full">
                      <span className="text-xs font-medium text-muted-foreground">Conversions</span>
                      <div className="flex items-baseline justify-between mt-2">
                        <span className="text-2xl font-black text-foreground">{affiliate.totalSignups}</span>
                        <Users className="w-4 h-4 text-emerald-500" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 flex flex-col justify-between h-full">
                      <span className="text-xs font-medium text-muted-foreground">Available Balance</span>
                      <div className="flex items-baseline justify-between mt-2">
                        <span className="text-2xl font-black text-primary">₹{affiliate.pendingBalance.toFixed(2)}</span>
                        <Wallet className="w-4 h-4 text-primary" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 flex flex-col justify-between h-full">
                      <span className="text-xs font-medium text-muted-foreground">Total Paid Out</span>
                      <div className="flex items-baseline justify-between mt-2">
                        <span className="text-2xl font-black text-foreground">₹{affiliate.paidBalance.toFixed(2)}</span>
                        <DollarSign className="w-4 h-4 text-cyan-500" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Main Tabs */}
                <Tabs defaultValue="links" className="w-full">
                  <TabsList className="grid grid-cols-4 w-full bg-muted/60 p-1">
                    <TabsTrigger value="links" className="text-xs font-bold">Referral Links</TabsTrigger>
                    <TabsTrigger value="referrals" className="text-xs font-bold">Referrals ({referrals.length})</TabsTrigger>
                    <TabsTrigger value="payouts" className="text-xs font-bold">Payouts ({payouts.length})</TabsTrigger>
                    <TabsTrigger value="assets" className="text-xs font-bold">Marketing Assets</TabsTrigger>
                  </TabsList>

                  {/* TAB 1: Links */}
                  <TabsContent value="links" className="mt-4 space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg font-bold">Your Main Referral Link</CardTitle>
                        <CardDescription className="text-xs">
                          Share this link on your blog, social media, or email to track referred signups
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Input value={getPrimaryRefLink()} readOnly className="font-mono text-sm bg-muted/40" />
                          <Button
                            className="btn-gradient shrink-0 gap-1.5 font-bold"
                            onClick={() => copyToClipboard(getPrimaryRefLink())}
                          >
                            {copiedLink ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copiedLink ? "Copied!" : "Copy Link"}
                          </Button>
                        </div>

                        {/* Deep Link Generator */}
                        <div className="pt-4 border-t border-border/40 space-y-3">
                          <h4 className="font-bold text-sm text-foreground">Deep Link Generator</h4>
                          <p className="text-xs text-muted-foreground">Select a specific product page to create a custom target link:</p>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                            {[
                              { label: "VPS Servers", path: "/solutions/vps-server" },
                              { label: "Cloud Hosting", path: "/solutions/cloud-hosting" },
                              { label: "Dedicated Servers", path: "/solutions/dedicated-servers" },
                            ].map((item) => (
                              <Button
                                key={item.path}
                                variant={landingPage === item.path ? "default" : "outline"}
                                size="sm"
                                className="text-xs font-semibold justify-start"
                                onClick={() => setLandingPage(item.path)}
                              >
                                {item.label}
                              </Button>
                            ))}
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <Input value={getDeepRefLink()} readOnly className="font-mono text-xs bg-muted/40" />
                            <Button size="sm" variant="outline" onClick={() => copyToClipboard(getDeepRefLink())}>
                              <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* TAB 2: Referrals */}
                  <TabsContent value="referrals" className="mt-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg font-bold">Referral Sales Log</CardTitle>
                        <CardDescription className="text-xs">
                          Real-time status of orders placed through your referral code
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {referrals.length === 0 ? (
                          <div className="text-center py-8 text-muted-foreground">
                            <Share2 className="w-10 h-10 mx-auto opacity-30 mb-2" />
                            <p className="text-sm font-medium">No referred orders recorded yet.</p>
                            <p className="text-xs text-muted-foreground mt-1">Start sharing your link to earn your first commission!</p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-b border-border/40 text-muted-foreground text-left">
                                  <th className="py-2.5 px-3">Date</th>
                                  <th className="py-2.5 px-3">Product / Plan</th>
                                  <th className="py-2.5 px-3">Order Value</th>
                                  <th className="py-2.5 px-3">Commission</th>
                                  <th className="py-2.5 px-3 text-right">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/30">
                                {referrals.map((r) => (
                                  <tr key={r._id} className="hover:bg-muted/30">
                                    <td className="py-2.5 px-3 text-muted-foreground">{new Date(r.date).toLocaleDateString()}</td>
                                    <td className="py-2.5 px-3 font-semibold text-foreground">{r.productName || "Hosting Service"}</td>
                                    <td className="py-2.5 px-3 text-foreground font-mono">₹{r.orderAmount}</td>
                                    <td className="py-2.5 px-3 font-bold text-primary font-mono">₹{r.commissionAmount.toFixed(2)}</td>
                                    <td className="py-2.5 px-3 text-right">
                                      <Badge
                                        variant="outline"
                                        className={
                                          r.status === "Approved" || r.status === "Paid"
                                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                            : r.status === "Pending"
                                            ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                            : "bg-red-500/10 text-red-600 border-red-500/30"
                                        }
                                      >
                                        {r.status}
                                      </Badge>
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

                  {/* TAB 3: Payouts */}
                  <TabsContent value="payouts" className="mt-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-lg font-bold">Payout Requests History</CardTitle>
                          <CardDescription className="text-xs">Minimum payout threshold: ₹{minPayout}</CardDescription>
                        </div>
                        <Button
                          size="sm"
                          className="btn-gradient text-xs font-bold gap-1"
                          onClick={() => setPayoutModalOpen(true)}
                          disabled={affiliate.pendingBalance < minPayout}
                        >
                          <Wallet className="w-3.5 h-3.5" /> Request Payout
                        </Button>
                      </CardHeader>
                      <CardContent>
                        {payouts.length === 0 ? (
                          <p className="text-center text-muted-foreground py-8 text-sm">No payout requests submitted yet.</p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-b border-border/40 text-muted-foreground text-left">
                                  <th className="py-2.5 px-3">Date</th>
                                  <th className="py-2.5 px-3">Method</th>
                                  <th className="py-2.5 px-3">Amount</th>
                                  <th className="py-2.5 px-3">Tx Ref</th>
                                  <th className="py-2.5 px-3 text-right">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border/30">
                                {payouts.map((p) => (
                                  <tr key={p._id} className="hover:bg-muted/30">
                                    <td className="py-2.5 px-3 text-muted-foreground">{new Date(p.requestedAt).toLocaleDateString()}</td>
                                    <td className="py-2.5 px-3 font-medium text-foreground">{p.paymentMethod}</td>
                                    <td className="py-2.5 px-3 font-bold text-foreground font-mono">₹{p.amount}</td>
                                    <td className="py-2.5 px-3 text-muted-foreground font-mono text-[11px]">{p.transactionId || "—"}</td>
                                    <td className="py-2.5 px-3 text-right">
                                      <Badge
                                        variant="outline"
                                        className={
                                          p.status === "Paid"
                                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                            : p.status === "Pending"
                                            ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                            : "bg-red-500/10 text-red-600 border-red-500/30"
                                        }
                                      >
                                        {p.status}
                                      </Badge>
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

                  {/* TAB 4: Marketing Assets */}
                  <TabsContent value="assets" className="mt-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg font-bold">Promotional Badges & Banners</CardTitle>
                        <CardDescription className="text-xs">Embed these code snippets on your website or blog</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                          <h4 className="text-xs font-bold text-foreground">Standard Banner Embed (HTML)</h4>
                          <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg text-[11px] overflow-x-auto font-mono">
                            {`<a href="${getPrimaryRefLink()}" target="_blank">\n  <img src="https://infinitivecloud.com/assets/logo-icon.webp" alt="Infinitive Cloud Hosting" width="300"/>\n</a>`}
                          </pre>
                          <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => copyToClipboard(`<a href="${getPrimaryRefLink()}" target="_blank">\n  <img src="https://infinitivecloud.com/assets/logo-icon.webp" alt="Infinitive Cloud Hosting" width="300"/>\n</a>`)}>
                            <Copy className="w-3 h-3 mr-1" /> Copy Embed Snippet
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            ) : (
              /* Registration / Join Form */
              <div id="join-form" className="max-w-xl mx-auto">
                <Card className="border-border/50 shadow-xl">
                  <CardHeader className="text-center pb-2">
                    <div className="mx-auto p-3 rounded-xl bg-primary/10 w-fit mb-2">
                      <Share2 className="w-7 h-7 text-primary" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Join the Affiliate Program</CardTitle>
                    <CardDescription className="text-xs mt-1">
                      Register in 30 seconds and start earning 15% revenue share immediately
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="pt-4">
                    <form onSubmit={handleJoin} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullname">Full Name *</Label>
                        <Input
                          id="fullname"
                          placeholder="John Doe"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address *</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="john@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number (Optional)</Label>
                        <Input
                          id="phone"
                          placeholder="+91 9876543210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="upi">Preferred UPI ID / Payout Details</Label>
                        <Input
                          id="upi"
                          placeholder="yourname@upi or Bank Account Details"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                        />
                      </div>

                      <Button type="submit" className="w-full btn-gradient h-11 font-bold text-base" disabled={joining}>
                        {joining ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                        {joining ? "Registering..." : "Become an Affiliate Partner"}
                      </Button>
                    </form>

                    <div className="relative my-6">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-border" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-card px-2 text-muted-foreground font-semibold">Already Have An Account?</span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter registered email or code"
                          value={userEmail}
                          onChange={(e) => setUserEmail(e.target.value)}
                        />
                        <Button variant="outline" className="font-bold shrink-0" onClick={() => fetchDashboard(userEmail, "")}>
                          Access Dashboard
                        </Button>
                      </div>
                      <a href={WHMCS_AFFILIATES} target="_blank" rel="noopener noreferrer" className="block text-center text-xs text-primary font-bold hover:underline">
                        Open WHMCS Affiliate Portal <ArrowRight className="w-3 h-3 inline" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Payout Request Modal */}
      <Dialog open={payoutModalOpen} onOpenChange={setPayoutModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" /> Request Payout
            </DialogTitle>
            <DialogDescription className="text-xs">
              Available Balance: <strong className="text-primary">₹{affiliate?.pendingBalance.toFixed(2)}</strong> (Min: ₹{minPayout})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePayoutSubmit} className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Payout Amount (₹)</Label>
              <Input
                type="number"
                min={minPayout}
                max={affiliate?.pendingBalance || 0}
                placeholder={`Min ₹${minPayout}`}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                value={payoutMethod}
                onChange={(e) => setPayoutMethod(e.target.value)}
              >
                <option value="UPI">UPI Transfer</option>
                <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                <option value="PayPal">PayPal</option>
                <option value="WHMCS Credit">WHMCS Account Credit</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label>Payout Details (UPI ID / Bank / PayPal)</Label>
              <Input
                placeholder="e.g. john@upi or Account # + IFSC"
                value={payoutDetails}
                onChange={(e) => setPayoutDetails(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full btn-gradient font-bold" disabled={requestingPayout}>
              {requestingPayout ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {requestingPayout ? "Submitting..." : "Submit Payout Request"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

function CalculatorIcon(props: any) {
  return (
    <svg {...props} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  );
}

function Sparkles(props: any) {
  return (
    <svg {...props} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  );
}

export default AffiliateProgram;
