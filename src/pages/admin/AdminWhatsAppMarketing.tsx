import { useEffect, useState, useCallback } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import {
  apiGetWhatsAppStats,
  apiGetWhatsAppTemplates,
  apiCreateWhatsAppTemplate,
  apiDeleteWhatsAppTemplate,
  apiGetWhatsAppCampaigns,
  apiCreateWhatsAppCampaign,
  apiSendWhatsAppCampaign,
  apiDeleteWhatsAppCampaign,
  apiGetWhatsAppAutomations,
  apiCreateWhatsAppAutomation,
  apiToggleWhatsAppAutomation,
  apiDeleteWhatsAppAutomation,
  apiGetWhatsAppAutoResponses,
  apiCreateWhatsAppAutoResponse,
  apiDeleteWhatsAppAutoResponse,
  apiGetWhatsAppSettings,
  apiSaveWhatsAppSettings,
  apiTestSendWhatsApp,
  WhatsAppStats,
  WhatsAppTemplate,
  WhatsAppCampaign,
  WhatsAppAutomation,
  WhatsAppAutoResponse,
  WhatsAppSettings,
  CampaignSegment,
} from "@/lib/whatsapp-api";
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
  MessageSquare,
  Send,
  Users,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  Zap,
  Clock,
  Settings,
  Loader2,
  TrendingUp,
  Search,
  Check,
  Play,
  FileText,
  Bot,
  Flame,
  Key,
  Smartphone,
  Copy,
  Layers,
  ArrowRight,
} from "lucide-react";

const AdminWhatsAppMarketing = () => {
  const { token } = useAdmin();
  const [stats, setStats] = useState<WhatsAppStats | null>(null);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [campaigns, setCampaigns] = useState<WhatsAppCampaign[]>([]);
  const [automations, setAutomations] = useState<WhatsAppAutomation[]>([]);
  const [autoResponses, setAutoResponses] = useState<WhatsAppAutoResponse[]>([]);
  const [settings, setSettings] = useState<WhatsAppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState("templates");

  // Modals state
  const [isTemplateOpen, setIsTemplateOpen] = useState(false);
  const [isCampaignOpen, setIsCampaignOpen] = useState(false);
  const [isAutomationOpen, setIsAutomationOpen] = useState(false);
  const [isAutoResponseOpen, setIsAutoResponseOpen] = useState(false);
  const [isTestSendOpen, setIsTestSendOpen] = useState(false);

  // Template Form
  const [tplForm, setTplForm] = useState<Partial<WhatsAppTemplate>>({
    name: "",
    category: "Marketing",
    body: "",
    header: "",
    footer: "",
    buttons: ["Learn More"],
  });
  const [submittingTpl, setSubmittingTpl] = useState(false);

  // Campaign Form
  const [campForm, setCampForm] = useState({
    title: "",
    templateId: "",
    segment: "All Leads" as CampaignSegment,
    customNumbers: "",
  });
  const [submittingCamp, setSubmittingCamp] = useState(false);
  const [sendingCampId, setSendingCampId] = useState<string | null>(null);

  // Automation Form
  const [autoForm, setAutoForm] = useState({
    name: "",
    triggerStage: "New Lead",
    delayHours: 1,
    templateId: "",
  });
  const [submittingAuto, setSubmittingAuto] = useState(false);

  // Auto Response Form
  const [respForm, setRespForm] = useState({
    keyword: "",
    matchType: "contains" as "exact" | "contains" | "starts_with",
    replyText: "",
  });
  const [submittingResp, setSubmittingResp] = useState(false);

  // Test Send Form
  const [testPhone, setTestPhone] = useState("+91");
  const [testMsg, setTestMsg] = useState("Hi! This is a test WhatsApp message from Infinitive Cloud Admin Panel.");
  const [sendingTest, setSendingTest] = useState(false);

  // Settings Form
  const [settingsForm, setSettingsForm] = useState<Partial<WhatsAppSettings>>({
    provider: "Meta API",
    phoneNumberId: "",
    businessAccountId: "",
    accessToken: "",
    senderPhone: "+91 98765 43210",
    defaultFallbackReply: "",
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const loadData = useCallback(
    async (showRefresh = false) => {
      if (!token) {
        setLoading(false);
        return;
      }
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [statsRes, tplsRes, campsRes, autosRes, respsRes, settsRes] = await Promise.all([
          apiGetWhatsAppStats(token).catch(() => null),
          apiGetWhatsAppTemplates(token).catch(() => []),
          apiGetWhatsAppCampaigns(token).catch(() => []),
          apiGetWhatsAppAutomations(token).catch(() => []),
          apiGetWhatsAppAutoResponses(token).catch(() => []),
          apiGetWhatsAppSettings(token).catch(() => null),
        ]);

        if (statsRes) setStats(statsRes);
        if (Array.isArray(tplsRes)) setTemplates(tplsRes);
        if (Array.isArray(campsRes)) setCampaigns(campsRes);
        if (Array.isArray(autosRes)) setAutomations(autosRes);
        if (Array.isArray(respsRes)) setAutoResponses(respsRes);
        if (settsRes) {
          setSettings(settsRes);
          setSettingsForm(settsRes);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Error loading WhatsApp data";
        toast({ title: "Error", description: msg, variant: "destructive" });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Create Template Submit
  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !tplForm.name?.trim() || !tplForm.body?.trim()) {
      toast({ title: "Validation Error", description: "Template name and body content are required.", variant: "destructive" });
      return;
    }
    setSubmittingTpl(true);
    try {
      await apiCreateWhatsAppTemplate(tplForm, token);
      toast({ title: "Template Created", description: `Added template "${tplForm.name}"` });
      setIsTemplateOpen(false);
      setTplForm({ name: "", category: "Marketing", body: "", header: "", footer: "", buttons: ["Learn More"] });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create template";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSubmittingTpl(false);
    }
  };

  // Delete Template
  const handleDeleteTemplate = async (id: string) => {
    if (!token || !confirm("Are you sure you want to delete this template?")) return;
    try {
      await apiDeleteWhatsAppTemplate(id, token);
      toast({ title: "Template Deleted", description: "Template removed." });
      setTemplates((prev) => prev.filter((t) => t._id !== id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete template";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  // Create Campaign Submit
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !campForm.title.trim() || !campForm.templateId) {
      toast({ title: "Validation Error", description: "Please enter title and select a template.", variant: "destructive" });
      return;
    }
    setSubmittingCamp(true);
    try {
      const tpl = templates.find((t) => t._id === campForm.templateId);
      const customArr = campForm.customNumbers
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      await apiCreateWhatsAppCampaign(
        {
          title: campForm.title.trim(),
          templateId: campForm.templateId,
          templateName: tpl?.name || "WhatsApp Template",
          segment: campForm.segment,
          customNumbers: customArr,
        },
        token
      );
      toast({ title: "Campaign Drafted", description: `Campaign "${campForm.title}" ready.` });
      setIsCampaignOpen(false);
      setCampForm({ title: "", templateId: "", segment: "All Leads", customNumbers: "" });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create campaign";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSubmittingCamp(false);
    }
  };

  // Send Campaign Instant
  const handleSendCampaign = async (id: string) => {
    if (!token) return;
    setSendingCampId(id);
    try {
      const res = await apiSendWhatsAppCampaign(id, token);
      toast({ title: "Campaign Dispatched", description: res.message });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to send campaign";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSendingCampId(null);
    }
  };

  // Delete Campaign
  const handleDeleteCampaign = async (id: string) => {
    if (!token || !confirm("Delete campaign record?")) return;
    try {
      await apiDeleteWhatsAppCampaign(id, token);
      toast({ title: "Campaign Deleted" });
      setCampaigns((prev) => prev.filter((c) => c._id !== id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete campaign";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  // Create Automation Submit
  const handleCreateAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !autoForm.name.trim() || !autoForm.templateId) {
      toast({ title: "Validation Error", description: "Name and template selection required.", variant: "destructive" });
      return;
    }
    setSubmittingAuto(true);
    try {
      const tpl = templates.find((t) => t._id === autoForm.templateId);
      await apiCreateWhatsAppAutomation(
        {
          name: autoForm.name.trim(),
          triggerStage: autoForm.triggerStage,
          delayHours: Number(autoForm.delayHours) || 1,
          templateId: autoForm.templateId,
          templateName: tpl?.name || "WhatsApp Template",
          enabled: true,
        },
        token
      );
      toast({ title: "Automation Created", description: `Added automated rule for ${autoForm.triggerStage}` });
      setIsAutomationOpen(false);
      setAutoForm({ name: "", triggerStage: "New Lead", delayHours: 1, templateId: "" });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save automation";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSubmittingAuto(false);
    }
  };

  // Toggle Automation Switch
  const handleToggleAutomation = async (id: string, current: boolean) => {
    if (!token) return;
    try {
      await apiToggleWhatsAppAutomation(id, !current, token);
      toast({ title: "Automation Updated", description: `Rule ${!current ? "enabled" : "disabled"}.` });
      setAutomations((prev) => prev.map((a) => (a._id === id ? { ...a, enabled: !current } : a)));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to toggle rule";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  // Delete Automation
  const handleDeleteAutomation = async (id: string) => {
    if (!token || !confirm("Delete automation rule?")) return;
    try {
      await apiDeleteWhatsAppAutomation(id, token);
      toast({ title: "Rule Deleted" });
      setAutomations((prev) => prev.filter((a) => a._id !== id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete automation";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  // Create Auto-Response Submit
  const handleCreateAutoResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !respForm.keyword.trim() || !respForm.replyText.trim()) {
      toast({ title: "Validation Error", description: "Keyword and reply text are required.", variant: "destructive" });
      return;
    }
    setSubmittingResp(true);
    try {
      await apiCreateWhatsAppAutoResponse(
        {
          keyword: respForm.keyword.trim().toUpperCase(),
          matchType: respForm.matchType,
          replyText: respForm.replyText.trim(),
          enabled: true,
        },
        token
      );
      toast({ title: "Auto-Response Saved", description: `Rule for keyword "${respForm.keyword}" added.` });
      setIsAutoResponseOpen(false);
      setRespForm({ keyword: "", matchType: "contains", replyText: "" });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save auto response";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSubmittingResp(false);
    }
  };

  // Delete Auto-Response
  const handleDeleteAutoResponse = async (id: string) => {
    if (!token || !confirm("Delete auto-response rule?")) return;
    try {
      await apiDeleteWhatsAppAutoResponse(id, token);
      toast({ title: "Rule Removed" });
      setAutoResponses((prev) => prev.filter((r) => r._id !== id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete auto response";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  // Save Settings Submit
  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingSettings(true);
    try {
      await apiSaveWhatsAppSettings(settingsForm, token);
      toast({ title: "Settings Saved", description: "WhatsApp provider configuration updated successfully." });
      loadData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save settings";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSavingSettings(false);
    }
  };

  // Test Send Submit
  const handleTestSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !testPhone.trim() || !testMsg.trim()) return;
    setSendingTest(true);
    try {
      const res = await apiTestSendWhatsApp(testPhone.trim(), testMsg.trim(), token);
      toast({ title: "Test Sent!", description: res.message });
      setIsTestSendOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Test send failed";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSendingTest(false);
    }
  };

  // Helper variable inserter for Template form
  const insertVariable = (varName: string) => {
    setTplForm((prev) => ({
      ...prev,
      body: (prev.body || "") + ` {{${varName}}}`,
    }));
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-16">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">WhatsApp Marketing & Automations</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Dispatch bulk WhatsApp campaigns, design message templates, automate lead follow-ups & configure instant auto-responses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsTestSendOpen(true)}
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 gap-1.5 text-xs h-9 font-bold"
          >
            <Smartphone className="w-3.5 h-3.5" /> Test Message
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 gap-1.5 text-xs h-9"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setIsCampaignOpen(true)}
            className="btn-gradient font-bold gap-1.5 shadow-lg shadow-primary/20 text-xs h-9"
          >
            <Send className="w-3.5 h-3.5" /> New Campaign
          </Button>
        </div>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Broadcasts Sent</p>
              <h3 className="text-2xl font-black text-white mt-1">{stats?.totalSent ?? 0}</h3>
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3" /> {stats?.totalDelivered ?? 0} delivered
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Send className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Delivery Rate</p>
              <h3 className="text-2xl font-black text-emerald-400 mt-1">{stats?.deliveryRate ?? 0}%</h3>
              <p className="text-xs text-slate-400 mt-1">Gateway success ratio</p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Message Read Rate</p>
              <h3 className="text-2xl font-black text-cyan-400 mt-1">{stats?.readRate ?? 0}%</h3>
              <p className="text-xs text-slate-400 mt-1">Recipient engagement</p>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Sparkles className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Lead Automations</p>
              <h3 className="text-2xl font-black text-purple-400 mt-1">{stats?.activeAutomations ?? 0}</h3>
              <p className="text-xs text-slate-400 mt-1">{stats?.activeTemplates ?? 0} templates available</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Zap className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs Container */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-900 border border-slate-800 p-1 rounded-xl">
          <TabsTrigger value="templates" className="text-xs font-bold gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Message Templates ({templates.length})
          </TabsTrigger>
          <TabsTrigger value="campaigns" className="text-xs font-bold gap-1.5">
            <Send className="w-3.5 h-3.5" /> Bulk Campaigns ({campaigns.length})
          </TabsTrigger>
          <TabsTrigger value="automations" className="text-xs font-bold gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" /> Lead Follow-ups ({automations.length})
          </TabsTrigger>
          <TabsTrigger value="auto-responses" className="text-xs font-bold gap-1.5">
            <Bot className="w-3.5 h-3.5 text-cyan-400" /> Auto Responses ({autoResponses.length})
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-xs font-bold gap-1.5">
            <Settings className="w-3.5 h-3.5" /> Gateway Settings
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: TEMPLATES MANAGER */}
        <TabsContent value="templates" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">WhatsApp Message Templates</h3>
            <Button size="sm" onClick={() => setIsTemplateOpen(true)} className="btn-gradient font-bold text-xs gap-1.5 h-8">
              <Plus className="w-3.5 h-3.5" /> Create Template
            </Button>
          </div>

          {loading ? (
            <div className="h-64 flex items-center justify-center bg-slate-900/50 rounded-2xl border border-slate-800">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : templates.length === 0 ? (
            <Card className="bg-slate-900/80 border-slate-800 p-12 text-center">
              <p className="text-slate-400 text-sm">No WhatsApp message templates created yet.</p>
              <Button size="sm" onClick={() => setIsTemplateOpen(true)} className="btn-gradient font-bold mt-4">
                Create First Template
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((tpl) => (
                <Card key={tpl._id} className="bg-slate-900/90 border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                          {tpl.name}
                          <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                            {tpl.category}
                          </Badge>
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-400 mt-0.5">Language: {tpl.language}</CardDescription>
                      </div>
                      <Badge className="bg-emerald-600 text-white text-[10px] font-bold">{tpl.status}</Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-2">
                    {/* Live WhatsApp Bubble Preview */}
                    <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-800/40 text-xs space-y-2 relative shadow-inner">
                      {tpl.header && <p className="font-bold text-white">{tpl.header}</p>}
                      <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{tpl.body}</p>
                      {tpl.footer && <p className="text-[11px] text-slate-400 border-t border-emerald-800/30 pt-1.5">{tpl.footer}</p>}

                      {tpl.buttons && tpl.buttons.length > 0 && (
                        <div className="pt-2 flex flex-wrap gap-1.5 border-t border-emerald-800/40">
                          {tpl.buttons.map((btn, i) => (
                            <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-800/30 text-emerald-300 text-[11px] font-semibold border border-emerald-700/40">
                              {btn}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>Placeholders: name, service, company, link</span>
                      <button
                        onClick={() => handleDeleteTemplate(tpl._id)}
                        className="text-rose-400 hover:text-rose-300 transition-colors p-1"
                        title="Delete Template"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: BULK CAMPAIGNS */}
        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Bulk WhatsApp Broadcast Campaigns</h3>
            <Button size="sm" onClick={() => setIsCampaignOpen(true)} className="btn-gradient font-bold text-xs gap-1.5 h-8">
              <Plus className="w-3.5 h-3.5" /> Create Campaign
            </Button>
          </div>

          <Card className="bg-slate-900/80 border-slate-800 overflow-hidden">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 text-xs uppercase tracking-wider font-bold">
                    <th className="px-4 py-3">Campaign Title</th>
                    <th className="px-4 py-3">Template</th>
                    <th className="px-4 py-3">Target Segment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Recipients / Delivery</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-500">
                        No WhatsApp campaigns created yet.
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((camp) => (
                      <tr key={camp._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-bold text-white">
                          {camp.title}
                          <div className="text-[11px] text-slate-400 font-normal">
                            {camp.sentAt ? `Sent on ${new Date(camp.sentAt).toLocaleString("en-IN")}` : "Draft"}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-300 font-medium">{camp.templateName}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30 text-[10px]">
                            {camp.segment}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              camp.status === "sent"
                                ? "bg-emerald-600 text-white"
                                : camp.status === "sending"
                                ? "bg-amber-600 text-white"
                                : "bg-slate-700 text-slate-300"
                            }
                          >
                            {camp.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">
                          <span className="text-emerald-400 font-bold">{camp.stats?.deliveredCount || 0}</span> / {camp.stats?.totalRecipients || 0}
                          <div className="text-[10px] text-cyan-400">{camp.stats?.readCount || 0} read</div>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1">
                          {camp.status !== "sent" && (
                            <Button
                              size="sm"
                              disabled={sendingCampId === camp._id}
                              onClick={() => handleSendCampaign(camp._id)}
                              className="btn-gradient font-bold text-xs h-7 gap-1"
                            >
                              {sendingCampId === camp._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                              Dispatch
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteCampaign(camp._id)}
                            className="text-rose-400 hover:text-rose-300 h-7 p-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: LEAD FOLLOW-UP AUTOMATIONS */}
        <TabsContent value="automations" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Automated Lead Stage Follow-Ups</h3>
            <Button size="sm" onClick={() => setIsAutomationOpen(true)} className="btn-gradient font-bold text-xs gap-1.5 h-8">
              <Plus className="w-3.5 h-3.5" /> Add Rule
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {automations.map((auto) => (
              <Card key={auto._id} className="bg-slate-900/80 border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" />
                    <div>
                      <h4 className="font-bold text-white text-sm">{auto.name}</h4>
                      <p className="text-xs text-slate-400">Trigger Stage: <strong className="text-primary">{auto.triggerStage}</strong></p>
                    </div>
                  </div>
                  <Switch
                    checked={auto.enabled}
                    onCheckedChange={() => handleToggleAutomation(auto._id, auto.enabled)}
                  />
                </div>

                <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Delay Timer:</span>
                    <span className="font-mono font-bold text-emerald-400">{auto.delayHours} Hour(s) after stage change</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Assigned WhatsApp Template:</span>
                    <span className="font-semibold text-white">{auto.templateName}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end text-xs">
                  <button onClick={() => handleDeleteAutomation(auto._id)} className="text-rose-400 hover:text-rose-300 transition-colors">
                    Remove Rule
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 4: AUTO RESPONSES */}
        <TabsContent value="auto-responses" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Keyword Auto-Responders</h3>
            <Button size="sm" onClick={() => setIsAutoResponseOpen(true)} className="btn-gradient font-bold text-xs gap-1.5 h-8">
              <Plus className="w-3.5 h-3.5" /> Add Keyword Rule
            </Button>
          </div>

          <Card className="bg-slate-900/80 border-slate-800 overflow-hidden">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 text-xs uppercase tracking-wider font-bold">
                    <th className="px-4 py-3">Trigger Keyword</th>
                    <th className="px-4 py-3">Match Condition</th>
                    <th className="px-4 py-3">Automatic Reply Message</th>
                    <th className="px-4 py-3 text-right">Trigger Count</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {autoResponses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-slate-500">
                        No auto-response rules configured.
                      </td>
                    </tr>
                  ) : (
                    autoResponses.map((res) => (
                      <tr key={res._id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-cyan-400">{res.keyword}</td>
                        <td className="px-4 py-3 text-slate-300 uppercase text-[10px] font-semibold">{res.matchType}</td>
                        <td className="px-4 py-3 text-slate-200 max-w-md truncate">{res.replyText}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">{res.triggerCount}</td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteAutoResponse(res._id)}
                            className="text-rose-400 hover:text-rose-300 h-7 p-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: GATEWAY SETTINGS */}
        <TabsContent value="settings" className="space-y-4">
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-emerald-400" /> WhatsApp Provider & API Gateway
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Configure Meta WhatsApp Cloud API credentials, UltraMsg, Twilio, or custom webhooks.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSettingsSubmit} className="space-y-4 max-w-xl text-xs">
                <div className="space-y-1">
                  <Label className="text-slate-300">API Provider</Label>
                  <Select
                    value={settingsForm.provider}
                    onValueChange={(val) => setSettingsForm({ ...settingsForm, provider: val as any })}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                      <SelectItem value="Meta API">Meta WhatsApp Cloud API (Recommended)</SelectItem>
                      <SelectItem value="UltraMsg">UltraMsg API Gateway</SelectItem>
                      <SelectItem value="Twilio">Twilio WhatsApp API</SelectItem>
                      <SelectItem value="Generic Webhook">Generic Webhook Endpoint</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-slate-300">Phone Number ID</Label>
                    <Input
                      placeholder="109823746198273"
                      value={settingsForm.phoneNumberId}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phoneNumberId: e.target.value })}
                      className="bg-slate-800 border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-slate-300">Business Account ID</Label>
                    <Input
                      placeholder="9872198273198"
                      value={settingsForm.businessAccountId}
                      onChange={(e) => setSettingsForm({ ...settingsForm, businessAccountId: e.target.value })}
                      className="bg-slate-800 border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-slate-300">Access Token / API Key</Label>
                  <Input
                    type="password"
                    placeholder="EAAG..."
                    value={settingsForm.accessToken}
                    onChange={(e) => setSettingsForm({ ...settingsForm, accessToken: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-slate-300">Sender Business Phone Number</Label>
                  <Input
                    placeholder="+91 98765 43210"
                    value={settingsForm.senderPhone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, senderPhone: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-slate-300">Default Auto-Response Fallback Reply</Label>
                  <Textarea
                    placeholder="Fallback message when keyword isn't recognized..."
                    value={settingsForm.defaultFallbackReply}
                    onChange={(e) => setSettingsForm({ ...settingsForm, defaultFallbackReply: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white text-xs h-20"
                  />
                </div>

                <Button type="submit" disabled={savingSettings} className="btn-gradient font-bold gap-2">
                  {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save Gateway Credentials
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* CREATE TEMPLATE MODAL */}
      <Dialog open={isTemplateOpen} onOpenChange={setIsTemplateOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-400" /> Create WhatsApp Template
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateTemplate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Template Name *</Label>
                <Input
                  required
                  placeholder="e.g. Lead Followup Pro"
                  value={tplForm.name}
                  onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Category</Label>
                <Select
                  value={tplForm.category}
                  onValueChange={(val) => setTplForm({ ...tplForm, category: val as any })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    <SelectItem value="Marketing">Marketing</SelectItem>
                    <SelectItem value="Utility">Utility</SelectItem>
                    <SelectItem value="Follow-up">Follow-up</SelectItem>
                    <SelectItem value="Onboarding">Onboarding</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Header Text (Optional)</Label>
              <Input
                placeholder="e.g. Exclusive Cloud Offer 🚀"
                value={tplForm.header}
                onChange={(e) => setTplForm({ ...tplForm, header: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-slate-300">Message Body *</Label>
                <div className="flex gap-1 text-[10px]">
                  <button type="button" onClick={() => insertVariable("name")} className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-emerald-400">
                    + name
                  </button>
                  <button type="button" onClick={() => insertVariable("service")} className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-emerald-400">
                    + service
                  </button>
                  <button type="button" onClick={() => insertVariable("company")} className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-emerald-400">
                    + company
                  </button>
                </div>
              </div>
              <Textarea
                required
                placeholder="Hi {{name}}, thank you for inquiring about {{service}}..."
                value={tplForm.body}
                onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white text-xs h-24"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Footer Note (Optional)</Label>
              <Input
                placeholder="e.g. Infinitive Cloud Services"
                value={tplForm.footer}
                onChange={(e) => setTplForm({ ...tplForm, footer: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <DialogFooter className="pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsTemplateOpen(false)} className="border-slate-700 bg-slate-800 text-slate-300">
                Cancel
              </Button>
              <Button type="submit" disabled={submittingTpl} className="btn-gradient font-bold gap-2">
                {submittingTpl ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Save Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE CAMPAIGN MODAL */}
      <Dialog open={isCampaignOpen} onOpenChange={setIsCampaignOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" /> Create WhatsApp Broadcast Campaign
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateCampaign} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Campaign Title *</Label>
              <Input
                required
                placeholder="e.g. Q3 NVMe Server Offer"
                value={campForm.title}
                onChange={(e) => setCampForm({ ...campForm, title: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Select Template *</Label>
              <Select
                value={campForm.templateId}
                onValueChange={(val) => setCampForm({ ...campForm, templateId: val })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue placeholder="Choose template" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  {templates.map((t) => (
                    <SelectItem key={t._id} value={t._id}>
                      {t.name} ({t.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Target Audience Segment</Label>
              <Select
                value={campForm.segment}
                onValueChange={(val) => setCampForm({ ...campForm, segment: val as CampaignSegment })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  <SelectItem value="All Leads">All CRM Leads</SelectItem>
                  <SelectItem value="High-Value Leads">High-Value Deals (&gt; ₹50k)</SelectItem>
                  <SelectItem value="New Leads">New Leads Stage</SelectItem>
                  <SelectItem value="Won Leads">Closed Won Clients</SelectItem>
                  <SelectItem value="Custom Numbers">Custom Phone List</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {campForm.segment === "Custom Numbers" && (
              <div className="space-y-1">
                <Label className="text-slate-300">Custom Phone Numbers (One per line)</Label>
                <Textarea
                  placeholder="+919876543210&#10;+919123456789"
                  value={campForm.customNumbers}
                  onChange={(e) => setCampForm({ ...campForm, customNumbers: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white text-xs h-20 font-mono"
                />
              </div>
            )}

            <DialogFooter className="pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsCampaignOpen(false)} className="border-slate-700 bg-slate-800 text-slate-300">
                Cancel
              </Button>
              <Button type="submit" disabled={submittingCamp} className="btn-gradient font-bold gap-2">
                {submittingCamp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Create Campaign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE AUTOMATION MODAL */}
      <Dialog open={isAutomationOpen} onOpenChange={setIsAutomationOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" /> Create Follow-Up Automation Rule
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateAutomation} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Rule Name *</Label>
              <Input
                required
                placeholder="e.g. 24h Proposal Check-in"
                value={autoForm.name}
                onChange={(e) => setAutoForm({ ...autoForm, name: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Trigger Lead Stage</Label>
                <Select
                  value={autoForm.triggerStage}
                  onValueChange={(val) => setAutoForm({ ...autoForm, triggerStage: val })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    <SelectItem value="New Lead">New Lead</SelectItem>
                    <SelectItem value="Contacted">Contacted</SelectItem>
                    <SelectItem value="Qualified">Qualified</SelectItem>
                    <SelectItem value="Proposal Sent">Proposal Sent</SelectItem>
                    <SelectItem value="Won">Won</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Delay Hours</Label>
                <Input
                  type="number"
                  min={1}
                  value={autoForm.delayHours}
                  onChange={(e) => setAutoForm({ ...autoForm, delayHours: Number(e.target.value) || 1 })}
                  className="bg-slate-800 border-slate-700 text-white font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">WhatsApp Template to Dispatch</Label>
              <Select
                value={autoForm.templateId}
                onValueChange={(val) => setAutoForm({ ...autoForm, templateId: val })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue placeholder="Choose template" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  {templates.map((t) => (
                    <SelectItem key={t._id} value={t._id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsAutomationOpen(false)} className="border-slate-700 bg-slate-800 text-slate-300">
                Cancel
              </Button>
              <Button type="submit" disabled={submittingAuto} className="btn-gradient font-bold gap-2">
                {submittingAuto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Save Automation Rule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE AUTO-RESPONSE MODAL */}
      <Dialog open={isAutoResponseOpen} onOpenChange={setIsAutoResponseOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-cyan-400" /> Create Keyword Auto-Responder
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateAutoResponse} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Trigger Keyword *</Label>
                <Input
                  required
                  placeholder="e.g. PRICE, VPS, SUPPORT"
                  value={respForm.keyword}
                  onChange={(e) => setRespForm({ ...respForm, keyword: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white uppercase font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Match Condition</Label>
                <Select
                  value={respForm.matchType}
                  onValueChange={(val) => setRespForm({ ...respForm, matchType: val as any })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    <SelectItem value="contains">Contains Keyword</SelectItem>
                    <SelectItem value="exact">Exact Match</SelectItem>
                    <SelectItem value="starts_with">Starts With</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Automatic Reply Message *</Label>
              <Textarea
                required
                placeholder="Message text sent automatically when customer messages this keyword..."
                value={respForm.replyText}
                onChange={(e) => setRespForm({ ...respForm, replyText: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white text-xs h-24"
              />
            </div>

            <DialogFooter className="pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsAutoResponseOpen(false)} className="border-slate-700 bg-slate-800 text-slate-300">
                Cancel
              </Button>
              <Button type="submit" disabled={submittingResp} className="btn-gradient font-bold gap-2">
                {submittingResp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Save Keyword Rule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* TEST SEND MODAL */}
      <Dialog open={isTestSendOpen} onOpenChange={setIsTestSendOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-emerald-400" /> Send Test WhatsApp Message
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleTestSendSubmit} className="space-y-3 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Recipient Phone Number</Label>
              <Input
                required
                placeholder="+91 98765 43210"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Test Message Content</Label>
              <Textarea
                required
                value={testMsg}
                onChange={(e) => setTestMsg(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white text-xs h-20"
              />
            </div>

            <DialogFooter className="pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setIsTestSendOpen(false)} className="border-slate-700 bg-slate-800 text-slate-300">
                Cancel
              </Button>
              <Button type="submit" disabled={sendingTest} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-2">
                {sendingTest ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Dispatch Test
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminWhatsAppMarketing;
