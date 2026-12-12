import { useEffect, useState } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import {
  apiGetEmailStats,
  apiGetCampaigns,
  apiCreateCampaign,
  apiSendCampaign,
  apiDeleteCampaign,
  apiGetEmailTemplates,
  apiSaveEmailTemplate,
  apiDeleteEmailTemplate,
  apiGetSubscribers,
  apiSubscribeEmail,
  apiSendTestEmail,
  CMSEmailCampaign,
  CMSEmailTemplate,
  CMSEmailSubscriber,
  EmailMarketingStats,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import {
  Mail,
  Send,
  Users,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  Zap,
  Clock,
  ShoppingCart,
  CreditCard,
  FileCode,
  Eye,
  Loader2,
  TrendingUp,
  Search,
  Check,
  AlertTriangle,
  Play,
  Layers,
} from "lucide-react";

const AdminEmailMarketing = () => {
  const { token } = useAdmin();
  const [stats, setStats] = useState<EmailMarketingStats | null>(null);
  const [campaigns, setCampaigns] = useState<CMSEmailCampaign[]>([]);
  const [templates, setTemplates] = useState<CMSEmailTemplate[]>([]);
  const [subscribers, setSubscribers] = useState<CMSEmailSubscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Tab & Filters
  const [activeTab, setActiveTab] = useState("campaigns");
  const [subscriberSearch, setSubscriberSearch] = useState("");

  // Modals & Editors
  const [isCreateCampaignOpen, setIsCreateCampaignOpen] = useState(false);
  const [isEditTemplateOpen, setIsEditTemplateOpen] = useState(false);
  const [isAddSubscriberOpen, setIsAddSubscriberOpen] = useState(false);
  const [isTestEmailOpen, setIsTestEmailOpen] = useState(false);
  const [previewContent, setPreviewContent] = useState<string | null>(null);

  // Campaign Form state
  const [campaignForm, setCampaignForm] = useState({
    title: "",
    subject: "",
    segment: "All Clients" as CMSEmailCampaign["segment"],
    content: "",
  });
  const [submittingCampaign, setSubmittingCampaign] = useState(false);
  const [sendingCampaignId, setSendingCampaignId] = useState<string | null>(null);

  // Template Form state
  const [templateForm, setTemplateForm] = useState<Partial<CMSEmailTemplate>>({
    name: "",
    subject: "",
    category: "custom",
    content: "",
  });
  const [submittingTemplate, setSubmittingTemplate] = useState(false);

  // Subscriber Form state
  const [subForm, setSubForm] = useState({ email: "", name: "", source: "Admin Manual" });
  const [submittingSub, setSubmittingSub] = useState(false);

  // Test Email state
  const [testEmail, setTestEmail] = useState("");
  const [testSubject, setTestSubject] = useState("Test Email - Infinitive Cloud");
  const [testContent, setTestContent] = useState("<p>This is a test email sent from the Infinitive Cloud Email Marketing System.</p>");
  const [sendingTest, setSendingTest] = useState(false);

  // Automations state (local toggle toggles)
  const [automations, setAutomations] = useState({
    welcome: true,
    cart: true,
    renewal: true,
    payment: true,
  });

  const loadData = async (showRefresh = false) => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [statsRes, campsRes, tplsRes, subsRes] = await Promise.all([
        apiGetEmailStats(token).catch(() => null),
        apiGetCampaigns(token).catch(() => []),
        apiGetEmailTemplates(token).catch(() => []),
        apiGetSubscribers(token).catch(() => []),
      ]);
      if (statsRes) setStats(statsRes);
      if (Array.isArray(campsRes)) setCampaigns(campsRes);
      if (Array.isArray(tplsRes)) setTemplates(tplsRes);
      if (Array.isArray(subsRes)) setSubscribers(subsRes);
    } catch (err: any) {
      toast({ title: "Error loading email data", description: err?.message || "Failed to load data", variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Create Campaign
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !campaignForm.title.trim() || !campaignForm.subject.trim() || !campaignForm.content.trim()) {
      toast({ title: "Validation Error", description: "Please fill in title, subject, and email content.", variant: "destructive" });
      return;
    }
    setSubmittingCampaign(true);
    try {
      await apiCreateCampaign(campaignForm, token);
      toast({ title: "Campaign Created", description: "Saved as draft campaign." });
      setIsCreateCampaignOpen(false);
      setCampaignForm({ title: "", subject: "", segment: "All Clients", content: "" });
      loadData();
    } catch (err: any) {
      toast({ title: "Error creating campaign", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingCampaign(false);
    }
  };

  // Trigger Send Campaign
  const handleSendCampaign = async (id: string) => {
    if (!token || !confirm("Are you sure you want to send this bulk email campaign now?")) return;
    setSendingCampaignId(id);
    try {
      const result = await apiSendCampaign(id, token);
      toast({ title: "Campaign Sent!", description: result.message });
      loadData();
    } catch (err: any) {
      toast({ title: "Send Failed", description: err.message, variant: "destructive" });
    } finally {
      setSendingCampaignId(null);
    }
  };

  // Delete Campaign
  const handleDeleteCampaign = async (id: string) => {
    if (!token || !confirm("Are you sure you want to delete this campaign?")) return;
    try {
      await apiDeleteCampaign(id, token);
      toast({ title: "Campaign Deleted" });
      setCampaigns((prev) => prev.filter((c) => c._id !== id));
    } catch (err: any) {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" });
    }
  };

  // Save Template
  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !templateForm.name?.trim() || !templateForm.subject?.trim() || !templateForm.content?.trim()) {
      toast({ title: "Validation Error", description: "Fill in template name, subject, and content.", variant: "destructive" });
      return;
    }
    setSubmittingTemplate(true);
    try {
      await apiSaveEmailTemplate(templateForm, token);
      toast({ title: "Template Saved", description: "HTML template updated successfully." });
      setIsEditTemplateOpen(false);
      setTemplateForm({ name: "", subject: "", category: "custom", content: "" });
      loadData();
    } catch (err: any) {
      toast({ title: "Save Failed", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingTemplate(false);
    }
  };

  // Add Subscriber
  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.email.trim() || !subForm.email.includes("@")) {
      toast({ title: "Invalid Email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    setSubmittingSub(true);
    try {
      await apiSubscribeEmail(subForm.email.trim(), subForm.name.trim(), subForm.source);
      toast({ title: "Subscriber Added", description: `Added ${subForm.email} to subscriber list.` });
      setIsAddSubscriberOpen(false);
      setSubForm({ email: "", name: "", source: "Admin Manual" });
      loadData();
    } catch (err: any) {
      toast({ title: "Error adding subscriber", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingSub(false);
    }
  };

  // Send Test Email
  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !testEmail.trim() || !testEmail.includes("@")) {
      toast({ title: "Invalid Email", description: "Enter recipient email for test message.", variant: "destructive" });
      return;
    }
    setSendingTest(true);
    try {
      const res = await apiSendTestEmail(testEmail.trim(), testSubject.trim(), testContent, token);
      toast({ title: "Test Email Sent", description: res.message });
      setIsTestEmailOpen(false);
    } catch (err: any) {
      toast({ title: "Test Send Failed", description: err.message, variant: "destructive" });
    } finally {
      setSendingTest(false);
    }
  };

  // Helper to load template into campaign builder
  const handleLoadTemplateIntoCampaign = (tpl: CMSEmailTemplate) => {
    setCampaignForm({
      ...campaignForm,
      subject: tpl.subject,
      content: tpl.content,
    });
    setIsCreateCampaignOpen(true);
  };

  const filteredSubscribers = subscribers.filter(
    (s) =>
      s.email.toLowerCase().includes(subscriberSearch.toLowerCase()) ||
      (s.name && s.name.toLowerCase().includes(subscriberSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Mail className="w-7 h-7 text-primary" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Email Marketing System</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Broadcast bulk newsletters, design HTML templates, segment audiences, and manage automated drip emails.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 gap-2 text-xs"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsTestEmailOpen(true)}
            className="border-slate-700 bg-slate-800 text-slate-200 hover:text-white text-xs gap-2"
          >
            <Send className="w-4 h-4 text-emerald-400" /> Send Test Email
          </Button>

          <Button
            size="sm"
            onClick={() => setIsCreateCampaignOpen(true)}
            className="btn-gradient font-bold gap-2 text-xs shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </Button>
        </div>
      </div>

      {/* Overview Analytics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Emails Sent</p>
              <h3 className="text-2xl font-black text-white mt-1">{(stats?.totalEmailsSent ?? 0).toLocaleString()}</h3>
              <p className="text-xs text-emerald-400 mt-1 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {stats?.totalSuccess ?? 0} delivered successfully
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Mail className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Subscribers</p>
              <h3 className="text-2xl font-black text-white mt-1">{(stats?.activeSubscribers ?? 0).toLocaleString()}</h3>
              <p className="text-xs text-slate-400 mt-1">Confirmed newsletter contacts</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Users className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Campaigns</p>
              <h3 className="text-2xl font-black text-purple-400 mt-1">{stats?.campaignsCount ?? 0}</h3>
              <p className="text-xs text-purple-400 mt-1 font-medium">Broadcast & drip drafts</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Layers className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Delivery Rate</p>
              <h3 className="text-2xl font-black text-cyan-400 mt-1">{stats?.openRate ?? 98.5}%</h3>
              <p className="text-xs text-slate-400 mt-1">SMTP inbox placement</p>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs System */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800 p-1 rounded-xl">
          <TabsTrigger value="campaigns" className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs font-bold gap-2">
            <Send className="w-3.5 h-3.5" /> Bulk Campaigns
          </TabsTrigger>
          <TabsTrigger value="automations" className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs font-bold gap-2">
            <Zap className="w-3.5 h-3.5" /> Automations & Triggers
          </TabsTrigger>
          <TabsTrigger value="templates" className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs font-bold gap-2">
            <FileCode className="w-3.5 h-3.5" /> HTML Templates
          </TabsTrigger>
          <TabsTrigger value="subscribers" className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs font-bold gap-2">
            <Users className="w-3.5 h-3.5" /> Subscribers & Segments
          </TabsTrigger>
        </TabsList>

        {/* ===== TAB 1: BULK CAMPAIGNS ===== */}
        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" /> Email Campaigns
            </h3>
            <Button size="sm" onClick={() => setIsCreateCampaignOpen(true)} className="btn-gradient font-bold text-xs gap-1">
              <Plus className="w-3.5 h-3.5" /> Create Campaign
            </Button>
          </div>

          <Card className="bg-slate-900/80 border-slate-800">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 text-xs uppercase tracking-wider font-bold">
                    <th className="px-4 py-3">Campaign Title</th>
                    <th className="px-4 py-3">Subject Line</th>
                    <th className="px-4 py-3">Target Segment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-center">Delivery Stats</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-500">
                        No campaigns created yet. Click "Create Campaign" to broadcast emails.
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-bold text-white">
                          {c.title}
                          <div className="text-[11px] text-slate-500 font-normal">
                            Created {new Date(c.createdAt).toLocaleDateString("en-IN")}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-300 max-w-[220px] truncate">{c.subject}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30 text-[10px]">
                            {c.segment}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              c.status === "sent"
                                ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                : c.status === "sending"
                                ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                                : "bg-slate-500/20 text-slate-400 border-slate-500/30"
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {c.stats?.totalSent > 0 ? (
                            <span className="font-mono text-emerald-400 font-bold">
                              {c.stats.successCount} / {c.stats.totalSent} ({Math.round((c.stats.successCount / c.stats.totalSent) * 100)}%)
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPreviewContent(c.content)}
                            className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white h-7 px-2 text-[11px]"
                          >
                            <Eye className="w-3 h-3" /> Preview
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleSendCampaign(c._id)}
                            disabled={sendingCampaignId === c._id}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-7 px-2.5 text-[11px] gap-1"
                          >
                            {sendingCampaignId === c._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                            Send Now
                          </Button>
                          <button
                            onClick={() => handleDeleteCampaign(c._id)}
                            className="p-1 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 inline-flex items-center justify-center align-middle"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== TAB 2: AUTOMATIONS ===== */}
        <TabsContent value="automations" className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" /> Automated Drip Sequences
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Configure event-triggered automated emails for user onboarding, abandoned carts, and billing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Welcome Email */}
            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base text-white">Welcome Onboarding Email</CardTitle>
                    <CardDescription className="text-xs text-slate-400">Triggered immediately upon client registration</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={automations.welcome}
                  onCheckedChange={(val) => setAutomations({ ...automations, welcome: val })}
                />
              </CardHeader>
              <CardContent className="text-xs space-y-3 text-slate-300 border-t border-slate-800 pt-3">
                <div className="flex justify-between text-slate-400">
                  <span>Trigger:</span> <span className="text-white font-medium">New User Account / Form Signup</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Delay:</span> <span className="text-emerald-400 font-bold">Instant (0 mins)</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/50 text-slate-400 italic">
                  {"\"Welcome to Infinitive Cloud, {{name}}! Use promo WELCOME20 for 20% OFF.\""}
                </div>
              </CardContent>
            </Card>

            {/* Abandoned Cart */}
            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base text-white">Abandoned Cart Recovery</CardTitle>
                    <CardDescription className="text-xs text-slate-400">Reminds visitors of uncompleted checkout orders</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={automations.cart}
                  onCheckedChange={(val) => setAutomations({ ...automations, cart: val })}
                />
              </CardHeader>
              <CardContent className="text-xs space-y-3 text-slate-300 border-t border-slate-800 pt-3">
                <div className="flex justify-between text-slate-400">
                  <span>Trigger:</span> <span className="text-white font-medium">Items left in cart without checkout</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Delay:</span> <span className="text-amber-400 font-bold">24 Hours after abandon</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/50 text-slate-400 italic">
                  {"\"Did you leave something behind, {{name}}? Complete your order now.\""}
                </div>
              </CardContent>
            </Card>

            {/* Service Renewal */}
            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base text-white">Service Renewal Notice</CardTitle>
                    <CardDescription className="text-xs text-slate-400">WHMCS domain & hosting expiration alerts</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={automations.renewal}
                  onCheckedChange={(val) => setAutomations({ ...automations, renewal: val })}
                />
              </CardHeader>
              <CardContent className="text-xs space-y-3 text-slate-300 border-t border-slate-800 pt-3">
                <div className="flex justify-between text-slate-400">
                  <span>Trigger:</span> <span className="text-white font-medium">WHMCS Service Expiration Date</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Schedule:</span> <span className="text-purple-400 font-bold">7 Days & 1 Day before due date</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/50 text-slate-400 italic">
                  {"\"Renewal Notice: Your service {{service}} expires on {{dueDate}}\""}
                </div>
              </CardContent>
            </Card>

            {/* Overdue Payment */}
            <Card className="bg-slate-900/80 border-slate-800">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base text-white">Overdue Invoice Payment Reminder</CardTitle>
                    <CardDescription className="text-xs text-slate-400">Automated alerts for unpaid invoices</CardDescription>
                  </div>
                </div>
                <Switch
                  checked={automations.payment}
                  onCheckedChange={(val) => setAutomations({ ...automations, payment: val })}
                />
              </CardHeader>
              <CardContent className="text-xs space-y-3 text-slate-300 border-t border-slate-800 pt-3">
                <div className="flex justify-between text-slate-400">
                  <span>Trigger:</span> <span className="text-white font-medium">Unpaid Invoice Status</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Schedule:</span> <span className="text-rose-400 font-bold">On Due Date & +3 Days</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/50 text-slate-400 italic">
                  {"\"Payment due for Invoice #{{invoiceId}} — Amount ₹{{amount}}\""}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ===== TAB 3: HTML TEMPLATES ===== */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <FileCode className="w-5 h-5 text-primary" /> HTML Template Library
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage reusable email designs with dynamic merge tags: <code className="text-primary font-mono font-bold">&#123;&#123;name&#125;&#125;</code>, <code className="text-primary font-mono font-bold">&#123;&#123;service&#125;&#125;</code>, <code className="text-primary font-mono font-bold">&#123;&#123;dueDate&#125;&#125;</code>, <code className="text-primary font-mono font-bold">&#123;&#123;paymentUrl&#125;&#125;</code>.
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setTemplateForm({ name: "", subject: "", category: "custom", content: "" });
                setIsEditTemplateOpen(true);
              }}
              className="btn-gradient font-bold text-xs gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Template
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tpl) => (
              <Card key={tpl._id} className="bg-slate-900/80 border-slate-800 flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-white text-base">{tpl.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5 font-mono">{tpl.subject}</p>
                    </div>
                    <Badge variant="outline" className="capitalize bg-purple-500/10 text-purple-400 border-purple-500/30 text-[10px]">
                      {tpl.category}
                    </Badge>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400 font-mono max-h-24 overflow-hidden">
                    {tpl.content.substring(0, 150)}...
                  </div>
                </CardContent>

                <div className="p-4 border-t border-slate-800/80 bg-slate-900/50 flex items-center justify-between">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPreviewContent(tpl.content)}
                    className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white text-xs gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview HTML
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleLoadTemplateIntoCampaign(tpl)}
                      className="bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30 text-xs font-bold gap-1"
                    >
                      <Send className="w-3.5 h-3.5" /> Use in Campaign
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setTemplateForm(tpl);
                        setIsEditTemplateOpen(true);
                      }}
                      className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white text-xs"
                    >
                      Edit
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ===== TAB 4: SUBSCRIBERS ===== */}
        <TabsContent value="subscribers" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="Search subscribers..."
                  value={subscriberSearch}
                  onChange={(e) => setSubscriberSearch(e.target.value)}
                  className="pl-9 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 text-xs h-9"
                />
              </div>
            </div>

            <Button size="sm" onClick={() => setIsAddSubscriberOpen(true)} className="btn-gradient font-bold text-xs gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Subscriber
            </Button>
          </div>

          <Card className="bg-slate-900/80 border-slate-800">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 text-xs uppercase tracking-wider font-bold">
                    <th className="px-4 py-3">Email Address</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Subscription Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Subscribed Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {filteredSubscribers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-slate-500">
                        No subscribers found.
                      </td>
                    </tr>
                  ) : (
                    filteredSubscribers.map((s) => (
                      <tr key={s._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-bold text-white font-mono">{s.email}</td>
                        <td className="px-4 py-3 text-slate-300">{s.name || "—"}</td>
                        <td className="px-4 py-3 text-slate-400">{s.source}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            {s.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500">
                          {new Date(s.createdAt).toLocaleDateString("en-IN")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ===== CREATE CAMPAIGN MODAL ===== */}
      <Dialog open={isCreateCampaignOpen} onOpenChange={setIsCreateCampaignOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" /> Create Bulk Email Campaign
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateCampaign} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Campaign Title *</Label>
                <Input
                  required
                  placeholder="e.g. Independence Day Sale Announcement"
                  value={campaignForm.title}
                  onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Target Audience Segment</Label>
                <Select
                  value={campaignForm.segment}
                  onValueChange={(val) => setCampaignForm({ ...campaignForm, segment: val as any })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    <SelectItem value="All Clients">All Clients & Leads</SelectItem>
                    <SelectItem value="CRM Leads">CRM Leads Only</SelectItem>
                    <SelectItem value="Subscribers">Newsletter Subscribers</SelectItem>
                    <SelectItem value="Abandoned Cart">Abandoned Cart Users</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Email Subject Line *</Label>
              <Input
                required
                placeholder="e.g. Special Offer: 20% OFF Cloud Servers for {{name}}!"
                value={campaignForm.subject}
                onChange={(e) => setCampaignForm({ ...campaignForm, subject: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white font-mono"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between mb-1">
                <Label className="text-slate-300">HTML Email Content *</Label>
                <span className="text-[11px] text-slate-400">Supports merge tags: <code className="text-primary">&#123;&#123;name&#125;&#125;</code></span>
              </div>
              <Textarea
                required
                rows={10}
                placeholder="<h2>Hello {{name}},</h2><p>Check out our latest hosting plans...</p>"
                value={campaignForm.content}
                onChange={(e) => setCampaignForm({ ...campaignForm, content: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white font-mono text-xs"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateCampaignOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingCampaign} className="btn-gradient font-bold gap-2">
                {submittingCampaign ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Save Draft Campaign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== EDIT TEMPLATE MODAL ===== */}
      <Dialog open={isEditTemplateOpen} onOpenChange={setIsEditTemplateOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <FileCode className="w-5 h-5 text-primary" /> Save HTML Email Template
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveTemplate} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Template Name *</Label>
                <Input
                  required
                  placeholder="e.g. Summer Flash Sale Template"
                  value={templateForm.name || ""}
                  onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Category</Label>
                <Select
                  value={templateForm.category || "custom"}
                  onValueChange={(val) => setTemplateForm({ ...templateForm, category: val as any })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    <SelectItem value="welcome">Welcome</SelectItem>
                    <SelectItem value="cart">Cart Abandonment</SelectItem>
                    <SelectItem value="renewal">Renewal</SelectItem>
                    <SelectItem value="payment">Payment</SelectItem>
                    <SelectItem value="promotional">Promotional</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Default Email Subject *</Label>
              <Input
                required
                placeholder="e.g. Important Notice for {{name}}"
                value={templateForm.subject || ""}
                onChange={(e) => setTemplateForm({ ...templateForm, subject: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">HTML Code *</Label>
              <Textarea
                required
                rows={12}
                value={templateForm.content || ""}
                onChange={(e) => setTemplateForm({ ...templateForm, content: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white font-mono text-xs"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditTemplateOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingTemplate} className="btn-gradient font-bold gap-2">
                {submittingTemplate ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== ADD SUBSCRIBER MODAL ===== */}
      <Dialog open={isAddSubscriberOpen} onOpenChange={setIsAddSubscriberOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" /> Add Subscriber
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddSubscriber} className="space-y-4 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Email Address *</Label>
              <Input
                required
                type="email"
                placeholder="client@example.com"
                value={subForm.email}
                onChange={(e) => setSubForm({ ...subForm, email: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-slate-300">Full Name</Label>
              <Input
                placeholder="John Doe"
                value={subForm.name}
                onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddSubscriberOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingSub} className="btn-gradient font-bold gap-2">
                {submittingSub ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Subscriber
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== SEND TEST EMAIL MODAL ===== */}
      <Dialog open={isTestEmailOpen} onOpenChange={setIsTestEmailOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-emerald-400" /> Send Test Email via SMTP
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSendTestEmail} className="space-y-4 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Recipient Email *</Label>
              <Input
                required
                type="email"
                placeholder="admin@infinitivecloud.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-slate-300">Subject</Label>
              <Input
                value={testSubject}
                onChange={(e) => setTestSubject(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTestEmailOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={sendingTest} className="bg-emerald-600 hover:bg-emerald-500 font-bold gap-2 text-white">
                {sendingTest ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send Test Message
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== HTML PREVIEW MODAL ===== */}
      <Dialog open={!!previewContent} onOpenChange={() => setPreviewContent(null)}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-3xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" /> Live HTML Email Preview
            </DialogTitle>
          </DialogHeader>
          <div className="bg-white rounded-xl p-4 overflow-y-auto max-h-[60vh]">
            <iframe
              srcDoc={previewContent || ""}
              className="w-full h-[450px] border-0"
              title="Email Preview"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPreviewContent(null)}
              className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            >
              Close Preview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEmailMarketing;
