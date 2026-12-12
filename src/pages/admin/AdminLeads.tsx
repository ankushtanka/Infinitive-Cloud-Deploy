import { useEffect, useState, useCallback } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import {
  apiGetLeads,
  apiGetLeadStats,
  apiCreateLead,
  apiUpdateLeadStatus,
  apiUpdateLead,
  apiAddLeadNote,
  apiDeleteLead,
  apiGetStaff,
  CMSLead,
  CMSStaffMember,
  LeadStatus,
  LeadSource,
  LeadStats,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Users,
  Search,
  Plus,
  RefreshCw,
  Loader2,
  TrendingUp,
  DollarSign,
  Sparkles,
  Phone,
  Mail,
  Building2,
  MessageSquare,
  Kanban,
  Table as TableIcon,
  Trash2,
  ExternalLink,
  ChevronRight,
  Send,
  UserCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Tag,
  Share2,
  Download,
  ArrowRight,
  ArrowLeft,
  Flame,
  User,
  Edit,
  Copy,
  Check,
} from "lucide-react";

const STAGES: { id: LeadStatus; label: string; color: string; bg: string; border: string }[] = [
  { id: "New Lead", label: "New Lead", color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/30" },
  { id: "Contacted", label: "Contacted", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/30" },
  { id: "Qualified", label: "Qualified", color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/30" },
  { id: "Proposal Sent", label: "Proposal Sent", color: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/30" },
  { id: "Won", label: "Won", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/30" },
  { id: "Lost", label: "Lost", color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/30" },
];

const SOURCES: LeadSource[] = [
  "Contact Form",
  "WhatsApp",
  "Landing Page",
  "Expert Callback",
  "Custom Quote",
  "Manual",
];

const sourceBadge = (src: LeadSource) => {
  switch (src) {
    case "WhatsApp":
      return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    case "Contact Form":
      return "bg-blue-500/20 text-blue-400 border-blue-500/30";
    case "Expert Callback":
      return "bg-purple-500/20 text-purple-400 border-purple-500/30";
    case "Custom Quote":
      return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    case "Landing Page":
      return "bg-cyan-500/20 text-cyan-400 border-cyan-500/30";
    default:
      return "bg-slate-500/20 text-slate-400 border-slate-500/30";
  }
};

const fmtCur = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const getWhatsAppUrl = (phone: string, name: string, service?: string, customText?: string) => {
  const clean = phone.replace(/[^0-9]/g, "");
  const msg = encodeURIComponent(
    customText ||
      `Hi ${name}, thank you for contacting Infinitive Cloud regarding ${service || "our cloud solutions"}! How can we assist you with your requirements today?`
  );
  return `https://wa.me/${clean}?text=${msg}`;
};

const AdminLeads = () => {
  const { token } = useAdmin();
  const [leads, setLeads] = useState<CMSLead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [staffList, setStaffList] = useState<CMSStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & View
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedSource, setSelectedSource] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Modals
  const [activeLead, setActiveLead] = useState<CMSLead | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CMSLead | null>(null);
  const [newNote, setNewNote] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  // Form state for Add Lead
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    service: "General Inquiry",
    source: "Manual" as LeadSource,
    status: "New Lead" as LeadStatus,
    value: "0",
    assignedTo: "Unassigned",
    message: "",
  });
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Form state for Edit Lead
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    service: "General Inquiry",
    source: "Manual" as LeadSource,
    status: "New Lead" as LeadStatus,
    value: "0",
    assignedTo: "Unassigned",
    message: "",
  });
  const [submittingEdit, setSubmittingEdit] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadData = useCallback(async (showRefresh = false) => {
    if (!token) return;
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [leadsRes, statsRes, staffRes] = await Promise.all([
        apiGetLeads(token, {
          status: selectedStatus !== "all" ? selectedStatus : undefined,
          source: selectedSource !== "all" ? selectedSource : undefined,
          search: debouncedSearch.trim() || undefined,
        }),
        apiGetLeadStats(token),
        apiGetStaff(token).catch(() => []),
      ]);
      setLeads(leadsRes.leads || []);
      setStats(statsRes);
      setStaffList(staffRes || []);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Failed to load CRM data";
      toast({ title: "Error loading CRM data", description: errMsg, variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, selectedStatus, selectedSource, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle stage change
  const handleStatusChange = async (leadId: string, newStage: LeadStatus) => {
    if (!token) return;
    try {
      const result = await apiUpdateLeadStatus(leadId, newStage, token);
      toast({ title: "Stage Updated", description: `Moved lead to ${newStage}` });
      setLeads((prev) => prev.map((l) => (l._id === leadId ? result.lead : l)));
      if (activeLead && activeLead._id === leadId) {
        setActiveLead(result.lead);
      }
      // reload stats asynchronously
      apiGetLeadStats(token).then(setStats).catch(() => {});
    } catch (err: any) {
      toast({ title: "Update Failed", description: err.message, variant: "destructive" });
    }
  };

  // One-click stage advancement
  const handleAdvanceStage = async (lead: CMSLead, direction: "next" | "prev") => {
    if (!token) return;
    const currentIndex = STAGES.findIndex((s) => s.id === lead.status);
    if (currentIndex === -1) return;
    const targetIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1;
    if (targetIndex < 0 || targetIndex >= STAGES.length) return;
    const nextStage = STAGES[targetIndex].id;
    await handleStatusChange(lead._id, nextStage);
  };

  // Open Edit Modal
  const handleOpenEditLead = (lead: CMSLead) => {
    setEditingLead(lead);
    setEditForm({
      name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || "",
      company: lead.company || "",
      service: lead.service || "General Inquiry",
      source: lead.source || "Manual",
      status: lead.status || "New Lead",
      value: String(lead.value || 0),
      assignedTo: lead.assignedTo || "Unassigned",
      message: lead.message || "",
    });
    setIsEditOpen(true);
  };

  // Save Lead Edit
  const handleSaveEditLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingLead) return;
    if (!editForm.name.trim() || (!editForm.email.trim() && !editForm.phone.trim())) {
      toast({ title: "Validation Error", description: "Name and Email or Phone required.", variant: "destructive" });
      return;
    }

    setSubmittingEdit(true);
    try {
      const payload: Partial<CMSLead> = {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        company: editForm.company.trim(),
        service: editForm.service.trim(),
        source: editForm.source,
        status: editForm.status,
        value: Number(editForm.value) || 0,
        assignedTo: editForm.assignedTo,
        message: editForm.message.trim(),
      };
      const res = await apiUpdateLead(editingLead._id, payload, token);
      toast({ title: "Lead Updated", description: `Updated details for ${editForm.name}.` });
      setIsEditOpen(false);
      setEditingLead(null);
      setLeads((prev) => prev.map((l) => (l._id === res.lead._id ? res.lead : l)));
      if (activeLead && activeLead._id === res.lead._id) {
        setActiveLead(res.lead);
      }
      loadData();
    } catch (err: any) {
      toast({ title: "Edit Failed", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Export CSV Helper
  const handleExportCSV = () => {
    if (leads.length === 0) {
      toast({ title: "Export Warning", description: "No leads available to export.", variant: "destructive" });
      return;
    }
    const headers = ["Lead Name", "Email", "Phone", "Company", "Service", "Source", "Status", "Value (INR)", "Assigned To", "Created Date"];
    const rows = leads.map((l) => [
      `"${(l.name || "").replace(/"/g, '""')}"`,
      `"${(l.email || "").replace(/"/g, '""')}"`,
      `"${(l.phone || "").replace(/"/g, '""')}"`,
      `"${(l.company || "").replace(/"/g, '""')}"`,
      `"${(l.service || "").replace(/"/g, '""')}"`,
      `"${l.source || ""}"`,
      `"${l.status || ""}"`,
      l.value || 0,
      `"${l.assignedTo || "Unassigned"}"`,
      `"${new Date(l.createdAt).toLocaleDateString("en-IN")}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Infinitive_Leads_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: "CSV Exported", description: `Exported ${leads.length} leads to CSV.` });
  };

  // Add note to active lead
  const handleAddNote = async () => {
    if (!token || !activeLead || !newNote.trim()) return;
    setAddingNote(true);
    try {
      const res = await apiAddLeadNote(activeLead._id, newNote.trim(), token);
      toast({ title: "Note Added", description: "Internal activity logged." });
      setActiveLead(res.lead);
      setLeads((prev) => prev.map((l) => (l._id === res.lead._id ? res.lead : l)));
      setNewNote("");
    } catch (err: any) {
      toast({ title: "Failed to add note", description: err.message, variant: "destructive" });
    } finally {
      setAddingNote(false);
    }
  };

  // Delete lead
  const handleDeleteLead = async (leadId: string) => {
    if (!token || !confirm("Are you sure you want to delete this lead?")) return;
    try {
      await apiDeleteLead(leadId, token);
      toast({ title: "Lead Deleted", description: "Lead removed from CRM." });
      setLeads((prev) => prev.filter((l) => l._id !== leadId));
      if (activeLead && activeLead._id === leadId) {
        setIsDetailOpen(false);
        setActiveLead(null);
      }
      apiGetLeadStats(token).then(setStats).catch(() => {});
    } catch (err: any) {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" });
    }
  };

  // Submit manual new lead
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name.trim() || (!addForm.email.trim() && !addForm.phone.trim())) {
      toast({ title: "Validation Error", description: "Name and Email or Phone required.", variant: "destructive" });
      return;
    }
    setSubmittingAdd(true);
    try {
      const payload: Partial<CMSLead> = {
        name: addForm.name.trim(),
        email: addForm.email.trim(),
        phone: addForm.phone.trim(),
        company: addForm.company.trim(),
        service: addForm.service.trim(),
        source: addForm.source,
        status: addForm.status,
        value: Number(addForm.value) || 0,
        message: addForm.message.trim(),
        notes: addForm.message ? [{ note: `Initial Note: ${addForm.message.trim()}`, author: "Admin" }] : [],
      };
      await apiCreateLead(payload);
      toast({ title: "Lead Created", description: `Added ${addForm.name} to CRM pipeline.` });
      setIsAddOpen(false);
      setAddForm({
        name: "", email: "", phone: "", company: "",
        service: "General Inquiry", source: "Manual", status: "New Lead", value: "0", message: "",
      });
      loadData();
    } catch (err: any) {
      toast({ title: "Create Failed", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingAdd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-7 h-7 text-primary" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Lead Management CRM</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Capture, track, and convert leads from contact forms, WhatsApp, and landing pages across 6 sales pipeline stages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 gap-1.5 text-xs h-9"
            title="Export current lead list to CSV file"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Export CSV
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
            onClick={() => setIsAddOpen(true)}
            className="btn-gradient font-bold gap-1.5 shadow-lg shadow-primary/20 text-xs h-9"
          >
            <Plus className="w-4 h-4" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Pipeline Leads</p>
              <h3 className="text-2xl font-black text-white mt-1">{stats?.totalLeads ?? 0}</h3>
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                <Sparkles className="w-3 h-3" /> {stats?.newLeadsToday ?? 0} new today
              </p>
            </div>
            <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Users className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Pipeline Value</p>
              <h3 className="text-2xl font-black text-white mt-1">{fmtCur(stats?.totalPipelineValue ?? 0)}</h3>
              <p className="text-xs text-slate-400 mt-1">Estimated deal value</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <DollarSign className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Deals Won Value</p>
              <h3 className="text-2xl font-black text-emerald-400 mt-1">{fmtCur(stats?.totalWonValue ?? 0)}</h3>
              <p className="text-xs text-emerald-400 mt-1 font-medium">Closed Won revenue</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Win Conversion Rate</p>
              <h3 className="text-2xl font-black text-cyan-400 mt-1">{stats?.conversionRate ?? 0}%</h3>
              <p className="text-xs text-slate-400 mt-1">Lead to Won ratio</p>
            </div>
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Control Bar: Filters & View Mode Toggle */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 p-3 rounded-xl">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <Input
              placeholder="Search leads by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 text-sm h-9"
            />
          </div>

          <Select value={selectedSource} onValueChange={setSelectedSource}>
            <SelectTrigger className="w-[160px] bg-slate-800 border-slate-700 text-slate-200 text-xs h-9">
              <SelectValue placeholder="All Sources" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
              <SelectItem value="all">All Sources</SelectItem>
              {SOURCES.map((src) => (
                <SelectItem key={src} value={src}>{src}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="w-[160px] bg-slate-800 border-slate-700 text-slate-200 text-xs h-9">
              <SelectValue placeholder="All Stages" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
              <SelectItem value="all">All Stages</SelectItem>
              {STAGES.map((st) => (
                <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg self-start md:self-auto border border-slate-700">
          <button
            onClick={() => setViewMode("kanban")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              viewMode === "kanban" ? "bg-primary text-white shadow" : "text-slate-400 hover:text-white"
            }`}
          >
            <Kanban className="w-3.5 h-3.5" /> Pipeline Board
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              viewMode === "table" ? "bg-primary text-white shadow" : "text-slate-400 hover:text-white"
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" /> Data Table
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="h-96 flex items-center justify-center bg-slate-900/50 rounded-2xl border border-slate-800">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : viewMode === "kanban" ? (
        /* ===== KANBAN BOARD VIEW ===== */
        <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          {STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage.id);
            const stageValue = stageLeads.reduce((acc, l) => acc + (l.value || 0), 0);

            return (
              <div
                key={stage.id}
                className="flex flex-col w-[310px] shrink-0 bg-slate-900/80 rounded-xl border border-slate-800 p-3.5 h-[750px] shadow-lg"
              >
                {/* Column Header */}
                <div className="flex flex-col gap-1.5 mb-3 pb-2.5 border-b border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${stage.bg} border ${stage.border}`} />
                      <h4 className="text-sm font-bold text-white tracking-wide">{stage.label}</h4>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${stage.bg} ${stage.color} border ${stage.border}`}>
                      {stageLeads.length}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 font-medium flex items-center justify-between px-0.5">
                    <span>Valuation:</span>
                    <span className="font-mono text-emerald-400 font-bold text-xs">{fmtCur(stageValue)}</span>
                  </div>
                </div>

                {/* Cards Container */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {stageLeads.length === 0 ? (
                    <div className="h-32 border border-dashed border-slate-800/80 rounded-xl flex items-center justify-center text-slate-600 text-xs italic">
                      No leads in {stage.label}
                    </div>
                  ) : (
                    stageLeads.map((lead) => {
                      const isHighValue = (lead.value || 0) >= 50000;
                      const stageIdx = STAGES.findIndex((s) => s.id === lead.status);

                      return (
                        <div
                          key={lead._id}
                          onClick={() => { setActiveLead(lead); setIsDetailOpen(true); }}
                          className="p-4 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 hover:border-primary/60 transition-all cursor-pointer shadow-md group flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="font-bold text-sm text-white group-hover:text-primary transition-colors line-clamp-1">
                                {lead.name}
                              </h5>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase shrink-0 ${sourceBadge(lead.source)}`}>
                                {lead.source}
                              </span>
                            </div>

                            {lead.company && (
                              <p className="text-xs text-slate-400 flex items-center gap-1.5">
                                <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                <span className="truncate">{lead.company}</span>
                              </p>
                            )}

                            <p className="text-xs text-slate-300 flex items-center gap-1.5">
                              <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span className="truncate">{lead.service || "General Inquiry"}</span>
                            </p>

                            {lead.assignedTo && lead.assignedTo !== "Unassigned" && (
                              <div className="mt-1 flex items-center gap-1.5 text-[10px] text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-md w-fit">
                                <User className="w-3 h-3 text-purple-400" /> {lead.assignedTo}
                              </div>
                            )}

                            {isHighValue && (
                              <div className="mt-1 flex items-center gap-1.5 text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md w-fit">
                                <Flame className="w-3 h-3 text-amber-400 fill-amber-400" /> High Value Deal
                              </div>
                            )}
                          </div>

                          <div className="pt-2.5 border-t border-slate-700/60">
                            <div className="flex items-center justify-between text-xs mb-2.5">
                              <span className="font-bold font-mono text-emerald-400 text-sm">
                                {lead.value > 0 ? fmtCur(lead.value) : "₹0"}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {new Date(lead.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                              </span>
                            </div>

                            {/* Quick Action Controls */}
                            <div className="flex items-center justify-between gap-1 pt-1 bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
                              {/* Stage Navigation Arrows */}
                              <div className="flex items-center gap-1">
                                <button
                                  disabled={stageIdx <= 0}
                                  onClick={(e) => { e.stopPropagation(); handleAdvanceStage(lead, "prev"); }}
                                  className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 disabled:hover:text-slate-400 transition-colors"
                                  title="Move to Previous Stage"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  disabled={stageIdx >= STAGES.length - 1}
                                  onClick={(e) => { e.stopPropagation(); handleAdvanceStage(lead, "next"); }}
                                  className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 disabled:hover:text-slate-400 transition-colors"
                                  title="Move to Next Stage"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleOpenEditLead(lead); }}
                                  className="p-1.5 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                                  title="Edit Lead Details"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>

                                {lead.phone && (
                                  <a
                                    href={getWhatsAppUrl(lead.phone, lead.name, lead.service)}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1.5 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
                                    title="Send WhatsApp Message"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                  </a>
                                )}

                                <button
                                  onClick={(e) => { e.stopPropagation(); handleDeleteLead(lead._id); }}
                                  className="p-1.5 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-colors"
                                  title="Delete Lead"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ===== TABLE VIEW ===== */
        <Card className="bg-slate-900/80 border-slate-800 overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 text-xs uppercase tracking-wider font-bold">
                  <th className="px-4 py-3">Lead Name</th>
                  <th className="px-4 py-3">Contact Info</th>
                  <th className="px-4 py-3">Service / Interest</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Pipeline Stage</th>
                  <th className="px-4 py-3 text-right">Deal Value</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-500">
                      No leads match the criteria.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => {
                    const stConfig = STAGES.find((s) => s.id === lead.status) || STAGES[0];
                    return (
                      <tr
                        key={lead._id}
                        onClick={() => { setActiveLead(lead); setIsDetailOpen(true); }}
                        className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 font-bold text-white">
                          <div>{lead.name}</div>
                          {lead.company && <div className="text-[11px] text-slate-400 font-normal">{lead.company}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {lead.email && <div className="flex items-center gap-1 text-slate-300"><Mail className="w-3 h-3 text-slate-500" />{lead.email}</div>}
                          {lead.phone && <div className="flex items-center gap-1 text-slate-400 mt-0.5"><Phone className="w-3 h-3 text-slate-500" />{lead.phone}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-300 font-medium">{lead.service || "General Inquiry"}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${sourceBadge(lead.source)}`}>
                            {lead.source}
                          </span>
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <Select
                            value={lead.status}
                            onValueChange={(val) => handleStatusChange(lead._id, val as LeadStatus)}
                          >
                            <SelectTrigger className={`h-7 text-xs border ${stConfig.border} ${stConfig.bg} ${stConfig.color} font-bold px-2 py-0`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                              {STAGES.map((st) => (
                                <SelectItem key={st.id} value={st.id} className="text-xs">{st.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                          {lead.value > 0 ? fmtCur(lead.value) : "₹0"}
                        </td>
                        <td className="px-4 py-3 text-slate-400">
                          {new Date(lead.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                        </td>
                        <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleOpenEditLead(lead)}
                              className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20"
                              title="Edit Lead Details"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            {lead.phone && (
                              <a
                                href={getWhatsAppUrl(lead.phone, lead.name, lead.service)}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                                title="WhatsApp"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              onClick={() => handleDeleteLead(lead._id)}
                              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* ===== LEAD DETAIL MODAL / DRAWER ===== */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-3xl max-h-[90vh] overflow-y-auto">
          {activeLead && (
            <>
              <DialogHeader className="border-b border-slate-800 pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                      {activeLead.name}
                      <span className={`px-2 py-0.5 rounded text-xs font-bold border uppercase ${sourceBadge(activeLead.source)}`}>
                        {activeLead.source}
                      </span>
                    </DialogTitle>
                    {activeLead.company && (
                      <p className="text-sm text-slate-400 flex items-center gap-1 mt-1">
                        <Building2 className="w-4 h-4 text-slate-500" /> {activeLead.company}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setIsDetailOpen(false);
                        handleOpenEditLead(activeLead);
                      }}
                      className="border-slate-700 bg-slate-800 text-slate-200 hover:text-white text-xs gap-1"
                    >
                      <Edit className="w-3.5 h-3.5 text-blue-400" /> Edit Details
                    </Button>
                    {activeLead.phone && (
                      <a
                        href={getWhatsAppUrl(activeLead.phone, activeLead.name, activeLead.service)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-1 text-xs">
                          <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                        </Button>
                      </a>
                    )}
                    {activeLead.email && (
                      <a href={`mailto:${activeLead.email}`}>
                        <Button size="sm" variant="outline" className="border-slate-700 bg-slate-800 text-slate-200 hover:text-white text-xs gap-1">
                          <Mail className="w-3.5 h-3.5" /> Email
                        </Button>
                      </a>
                    )}
                    {activeLead.phone && (
                      <a href={`tel:${activeLead.phone}`}>
                        <Button size="sm" variant="outline" className="border-slate-700 bg-slate-800 text-slate-200 hover:text-white text-xs gap-1">
                          <Phone className="w-3.5 h-3.5" /> Call
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </DialogHeader>

              {/* Stage Progress Pills */}
              <div className="py-2">
                <Label className="text-xs text-slate-400 font-semibold mb-2 block uppercase tracking-wider">Pipeline Stage</Label>
                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((st) => {
                    const isActive = activeLead.status === st.id;
                    return (
                      <button
                        key={st.id}
                        onClick={() => handleStatusChange(activeLead._id, st.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          isActive
                            ? `${st.bg} ${st.color} ${st.border} ring-1 ring-primary`
                            : "bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800"
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lead Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-800/40 border border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500 block mb-1">Email Address</span>
                  <span className="text-slate-200 font-mono select-all">{activeLead.email || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Phone Number</span>
                  <span className="text-slate-200 font-mono select-all">{activeLead.phone || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Service / Plan</span>
                  <span className="text-slate-200 font-semibold">{activeLead.service || "General"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Estimated Deal Value</span>
                  <span className="text-emerald-400 font-mono font-bold text-sm">{fmtCur(activeLead.value || 0)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Assigned Agent</span>
                  <span className="text-slate-200 font-semibold">{activeLead.assignedTo || "Unassigned"}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Captured On</span>
                  <span className="text-slate-300">
                    {new Date(activeLead.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Inquiry Message */}
              {activeLead.message && (
                <div className="space-y-1">
                  <Label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Customer Message / Requirement</Label>
                  <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700 text-slate-200 text-xs leading-relaxed whitespace-pre-wrap">
                    {activeLead.message}
                  </div>
                </div>
              )}

              {/* Activity & Internal Notes Log */}
              <div className="space-y-3 pt-2">
                <Label className="text-xs text-slate-400 font-semibold uppercase tracking-wider flex items-center justify-between">
                  <span>Activity & Internal Notes</span>
                  <span className="text-[11px] text-slate-500">{activeLead.notes?.length || 0} entries</span>
                </Label>

                {/* Add Note Form */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Add internal note or activity log..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleAddNote(); }}
                    className="bg-slate-800 border-slate-700 text-white text-xs h-9"
                  />
                  <Button
                    size="sm"
                    onClick={handleAddNote}
                    disabled={addingNote || !newNote.trim()}
                    className="btn-gradient font-bold text-xs gap-1 shrink-0"
                  >
                    {addingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Add Note
                  </Button>
                </div>

                {/* Notes List Timeline */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(!activeLead.notes || activeLead.notes.length === 0) ? (
                    <p className="text-slate-600 text-xs italic text-center py-3">No activity notes recorded yet.</p>
                  ) : (
                    activeLead.notes.slice().reverse().map((n, i) => (
                      <div key={i} className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 text-xs space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-primary">{n.author || "Admin"}</span>
                          <span className="text-slate-500">
                            {new Date(n.createdAt || Date.now()).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <p className="text-slate-200">{n.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <DialogFooter className="border-t border-slate-800 pt-4 flex justify-between">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteLead(activeLead._id)}
                  className="bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 gap-1 text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Lead
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDetailOpen(false)}
                  className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ===== ADD LEAD MANUAL MODAL ===== */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" /> Add New Lead
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateLead} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Full Name *</Label>
                <Input
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Company Name</Label>
                <Input
                  placeholder="e.g. Acme Tech Pvt Ltd"
                  value={addForm.company}
                  onChange={(e) => setAddForm({ ...addForm, company: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Email Address</Label>
                <Input
                  type="email"
                  placeholder="rahul@example.com"
                  value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Phone Number</Label>
                <Input
                  placeholder="+91 9876543210"
                  value={addForm.phone}
                  onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Service / Plan Interest</Label>
                <Input
                  placeholder="e.g. Pro VPS Cloud"
                  value={addForm.service}
                  onChange={(e) => setAddForm({ ...addForm, service: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Estimated Deal Value (₹)</Label>
                <Input
                  type="number"
                  placeholder="15000"
                  value={addForm.value}
                  onChange={(e) => setAddForm({ ...addForm, value: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Lead Source</Label>
                <Select
                  value={addForm.source}
                  onValueChange={(val) => setAddForm({ ...addForm, source: val as LeadSource })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    {SOURCES.map((src) => (
                      <SelectItem key={src} value={src}>{src}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Initial Pipeline Stage</Label>
                <Select
                  value={addForm.status}
                  onValueChange={(val) => setAddForm({ ...addForm, status: val as LeadStatus })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    {STAGES.map((st) => (
                      <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Assigned Account Manager</Label>
              <Select
                value={addForm.assignedTo}
                onValueChange={(val) => setAddForm({ ...addForm, assignedTo: val })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {staffList.map((s) => (
                    <SelectItem key={s._id} value={s.name}>
                      {s.name} ({s.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Notes / Requirements</Label>
              <Textarea
                placeholder="Initial requirement description or meeting notes..."
                value={addForm.message}
                onChange={(e) => setAddForm({ ...addForm, message: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white text-xs h-20"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingAdd} className="btn-gradient font-bold gap-2">
                {submittingAdd ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Lead
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== EDIT LEAD MODAL ===== */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Edit className="w-5 h-5 text-blue-400" /> Edit Lead Details
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveEditLead} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Full Name *</Label>
                <Input
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Company Name</Label>
                <Input
                  placeholder="e.g. Acme Tech Pvt Ltd"
                  value={editForm.company}
                  onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Email Address</Label>
                <Input
                  type="email"
                  placeholder="rahul@example.com"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Phone Number</Label>
                <Input
                  placeholder="+91 9876543210"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Service / Plan Interest</Label>
                <Input
                  placeholder="e.g. Pro VPS Cloud"
                  value={editForm.service}
                  onChange={(e) => setEditForm({ ...editForm, service: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Estimated Deal Value (₹)</Label>
                <Input
                  type="number"
                  placeholder="15000"
                  value={editForm.value}
                  onChange={(e) => setEditForm({ ...editForm, value: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Lead Source</Label>
                <Select
                  value={editForm.source}
                  onValueChange={(val) => setEditForm({ ...editForm, source: val as LeadSource })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    {SOURCES.map((src) => (
                      <SelectItem key={src} value={src}>{src}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-slate-300">Pipeline Stage</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(val) => setEditForm({ ...editForm, status: val as LeadStatus })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    {STAGES.map((st) => (
                      <SelectItem key={st.id} value={st.id}>{st.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Assigned Account Manager</Label>
              <Select
                value={editForm.assignedTo}
                onValueChange={(val) => setEditForm({ ...editForm, assignedTo: val })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                  <SelectItem value="Unassigned">Unassigned</SelectItem>
                  {staffList.map((s) => (
                    <SelectItem key={s._id} value={s.name}>
                      {s.name} ({s.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Requirements / Summary</Label>
              <Textarea
                placeholder="Update requirements or deal context..."
                value={editForm.message}
                onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white text-xs h-20"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingEdit} className="btn-gradient font-bold gap-2">
                {submittingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Update Lead
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminLeads;
