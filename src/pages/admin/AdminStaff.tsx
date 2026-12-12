import { useEffect, useState } from "react";
import { useAdmin } from "@/contexts/AdminContext";
import {
  apiGetStaff,
  apiGetRoleMatrix,
  apiCreateStaff,
  apiUpdateStaff,
  apiUpdateStaffStatus,
  apiDeleteStaff,
  apiCreateRoleMatrix,
  apiUpdateRoleMatrix,
  apiDeleteRoleMatrix,
  CMSStaffMember,
  StaffRole,
  StaffPermission,
  StaffStatus,
  RoleMatrixItem,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import {
  Users,
  Shield,
  ShieldCheck,
  UserPlus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Lock,
  Eye,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Key,
  Layers,
  Loader2,
  Check,
  UserCheck,
  UserX,
  Plus,
  X,
  CheckSquare,
  Square,
} from "lucide-react";

const ROLE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Admin: { bg: "bg-rose-500/10", text: "text-rose-400", border: "border-rose-500/30" },
  Sales: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/30" },
  Support: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/30" },
  Marketing: { bg: "bg-purple-500/10", text: "text-purple-400", border: "border-purple-500/30" },
  Finance: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/30" },
};

const getRoleStyle = (role: string) => {
  if (ROLE_COLORS[role]) return ROLE_COLORS[role];
  return { bg: "bg-cyan-500/10", text: "text-cyan-400", border: "border-cyan-500/30" };
};

const PERMISSION_BADGES: Record<string, { bg: string; text: string }> = {
  "View only": { bg: "bg-slate-800", text: "text-slate-400" },
  Edit: { bg: "bg-blue-900/50", text: "text-blue-300" },
  Delete: { bg: "bg-amber-900/50", text: "text-amber-300" },
  "Full access": { bg: "bg-emerald-900/50", text: "text-emerald-300" },
};

const STANDARD_MODULES = [
  "Dashboard",
  "Sales Analytics",
  "Lead CRM",
  "Email Marketing",
  "Orders",
  "CMS & Pages",
  "Pricing & Coupons",
  "Staff Management",
  "SEO Management",
  "Blog Posts",
  "Products",
  "Domain Pricing",
  "Affiliates",
];

const ALL_PERMISSIONS: StaffPermission[] = ["View only", "Edit", "Delete", "Full access"];

const AdminStaff = () => {
  const { token } = useAdmin();
  const [staff, setStaff] = useState<CMSStaffMember[]>([]);
  const [matrix, setMatrix] = useState<RoleMatrixItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & State
  const [activeTab, setActiveTab] = useState("directory");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [permissionFilter, setPermissionFilter] = useState<string>("all");

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<CMSStaffMember | null>(null);

  // RBAC Role Modal State
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleMatrixItem | null>(null);
  const [roleForm, setRoleForm] = useState({
    role: "",
    description: "",
    modules: [] as string[],
    allowedPermissions: [] as StaffPermission[],
    customModule: "",
  });
  const [submittingRole, setSubmittingRole] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: "",
    email: "",
    username: "",
    password: "",
    role: "Support" as StaffRole,
    permission: "View only" as StaffPermission,
    department: "Operations",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (showRefresh = false) => {
    if (!token) return;
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [staffRes, matrixRes] = await Promise.all([
        apiGetStaff(token),
        apiGetRoleMatrix(token),
      ]);
      setStaff(staffRes);
      setMatrix(matrixRes);
    } catch (err: any) {
      toast({ title: "Error loading staff data", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  // Handle Add or Update Staff
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!form.name.trim() || !form.email.trim() || !form.username.trim()) {
      toast({ title: "Validation Error", description: "Name, email, and username are required.", variant: "destructive" });
      return;
    }
    if (!editingStaff && !form.password) {
      toast({ title: "Validation Error", description: "Password is required for new staff account.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      if (editingStaff) {
        await apiUpdateStaff(editingStaff._id, form, token);
        toast({ title: "Staff Updated", description: `Updated details for ${form.name}.` });
      } else {
        await apiCreateStaff(form, token);
        toast({ title: "Staff Created", description: `Created team account for ${form.name}.` });
      }
      setIsAddEditOpen(false);
      setForm({ name: "", email: "", username: "", password: "", role: "Support", permission: "View only", department: "Operations" });
      setEditingStaff(null);
      loadData();
    } catch (err: any) {
      toast({ title: "Error saving staff member", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Account Status
  const handleToggleStatus = async (id: string, currentStatus: StaffStatus) => {
    if (!token) return;
    const newStatus: StaffStatus = currentStatus === "active" ? "suspended" : "active";
    try {
      await apiUpdateStaffStatus(id, newStatus, token);
      toast({ title: "Status Updated", description: `Account status set to ${newStatus}.` });
      setStaff((prev) => prev.map((s) => (s._id === id ? { ...s, status: newStatus } : s)));
    } catch (err: any) {
      toast({ title: "Status Update Failed", description: err.message, variant: "destructive" });
    }
  };

  // Delete Staff
  const handleDelete = async (id: string, name: string) => {
    if (!token || !confirm(`Are you sure you want to remove staff member '${name}'?`)) return;
    try {
      await apiDeleteStaff(id, token);
      toast({ title: "Staff Member Removed", description: `Deleted ${name}.` });
      setStaff((prev) => prev.filter((s) => s._id !== id));
    } catch (err: any) {
      toast({ title: "Delete Failed", description: err.message, variant: "destructive" });
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (s: CMSStaffMember) => {
    setEditingStaff(s);
    setForm({
      name: s.name,
      email: s.email,
      username: s.username,
      password: "", // Leave blank to keep existing password
      role: s.role,
      permission: s.permission,
      department: s.department || "Operations",
    });
    setIsAddEditOpen(true);
  };

  // RBAC Role Action Handlers
  const handleOpenAddRole = () => {
    setEditingRole(null);
    setRoleForm({
      role: "",
      description: "",
      modules: ["Dashboard"],
      allowedPermissions: ["View only"],
      customModule: "",
    });
    setIsRoleModalOpen(true);
  };

  const handleOpenEditRole = (item: RoleMatrixItem) => {
    setEditingRole(item);
    setRoleForm({
      role: item.role,
      description: item.description || "",
      modules: [...item.modules],
      allowedPermissions: [...item.allowedPermissions],
      customModule: "",
    });
    setIsRoleModalOpen(true);
  };

  const handleToggleModule = (mod: string) => {
    setRoleForm((prev) => {
      const exists = prev.modules.includes(mod);
      return {
        ...prev,
        modules: exists ? prev.modules.filter((m) => m !== mod) : [...prev.modules, mod],
      };
    });
  };

  const handleAddCustomModule = () => {
    const mod = roleForm.customModule.trim();
    if (!mod) return;
    if (!roleForm.modules.includes(mod)) {
      setRoleForm((prev) => ({
        ...prev,
        modules: [...prev.modules, mod],
        customModule: "",
      }));
    } else {
      setRoleForm((prev) => ({ ...prev, customModule: "" }));
    }
  };

  const handleTogglePermission = (perm: StaffPermission) => {
    setRoleForm((prev) => {
      const exists = prev.allowedPermissions.includes(perm);
      return {
        ...prev,
        allowedPermissions: exists
          ? prev.allowedPermissions.filter((p) => p !== perm)
          : [...prev.allowedPermissions, perm],
      };
    });
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!roleForm.role.trim()) {
      toast({ title: "Validation Error", description: "Role name is required.", variant: "destructive" });
      return;
    }
    if (roleForm.allowedPermissions.length === 0) {
      toast({ title: "Validation Error", description: "At least one allowed permission must be selected.", variant: "destructive" });
      return;
    }

    setSubmittingRole(true);
    try {
      if (editingRole) {
        const res = await apiUpdateRoleMatrix(
          editingRole.role,
          {
            description: roleForm.description,
            modules: roleForm.modules,
            allowedPermissions: roleForm.allowedPermissions,
          },
          token
        );
        toast({ title: "Role Updated", description: `Updated permissions for '${res.role?.role || editingRole.role}'.` });
      } else {
        const res = await apiCreateRoleMatrix(
          {
            role: roleForm.role.trim(),
            description: roleForm.description,
            modules: roleForm.modules,
            allowedPermissions: roleForm.allowedPermissions,
          },
          token
        );
        toast({ title: "Role Created", description: `Created new RBAC role '${res.role?.role}'.` });
      }
      setIsRoleModalOpen(false);
      loadData();
    } catch (err: any) {
      toast({ title: "Error saving RBAC role", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleDeleteRole = async (roleName: string) => {
    if (!token || !confirm(`Are you sure you want to delete custom RBAC role '${roleName}'?`)) return;
    try {
      await apiDeleteRoleMatrix(roleName, token);
      toast({ title: "Role Deleted", description: `Removed role '${roleName}'.` });
      loadData();
    } catch (err: any) {
      toast({ title: "Role Deletion Failed", description: err.message, variant: "destructive" });
    }
  };

  // Filter staff list
  const filteredStaff = staff.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.username.toLowerCase().includes(search.toLowerCase()) ||
      s.department.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || s.role === roleFilter;
    const matchesPermission = permissionFilter === "all" || s.permission === permissionFilter;
    return matchesSearch && matchesRole && matchesPermission;
  });

  const activeStaffCount = staff.filter((s) => s.status === "active").length;
  const fullAccessCount = staff.filter((s) => s.permission === "Full access").length;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-rose-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Staff & RBAC Management</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Manage employee accounts, assign roles (Admin, Sales, Support, Marketing, Finance), and enforce granular permissions.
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
            size="sm"
            onClick={() => {
              setEditingStaff(null);
              setForm({ name: "", email: "", username: "", password: "", role: "Support", permission: "View only", department: "Operations" });
              setIsAddEditOpen(true);
            }}
            className="btn-gradient font-bold gap-2 text-xs shadow-lg shadow-rose-500/10"
          >
            <UserPlus className="w-4 h-4" /> Add Staff Member
          </Button>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Staff Members</p>
              <h3 className="text-2xl font-black text-white mt-1">{staff.length}</h3>
              <p className="text-xs text-emerald-400 mt-1 font-medium flex items-center gap-1">
                <UserCheck className="w-3 h-3" /> {activeStaffCount} active accounts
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
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Roles Diversity</p>
              <h3 className="text-2xl font-black text-purple-400 mt-1">5 Roles</h3>
              <p className="text-xs text-slate-400 mt-1">Admin, Sales, Support, Mkt, Fin</p>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Briefcase className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Full Access Admins</p>
              <h3 className="text-2xl font-black text-rose-400 mt-1">{fullAccessCount}</h3>
              <p className="text-xs text-rose-400 mt-1 font-medium">Unrestricted privileges</p>
            </div>
            <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <Key className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">RBAC Policy</p>
              <h3 className="text-2xl font-black text-emerald-400 mt-1">Enforced</h3>
              <p className="text-xs text-slate-400 mt-1">Granular permission locks</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800 p-1 rounded-xl">
          <TabsTrigger value="directory" className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs font-bold gap-2">
            <Users className="w-3.5 h-3.5" /> Staff Directory
          </TabsTrigger>
          <TabsTrigger value="matrix" className="data-[state=active]:bg-primary data-[state=active]:text-white text-xs font-bold gap-2">
            <Shield className="w-3.5 h-3.5" /> Role & Permission Matrix
          </TabsTrigger>
        </TabsList>

        {/* ===== TAB 1: STAFF DIRECTORY ===== */}
        <TabsContent value="directory" className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <Input
                placeholder="Search staff name, email, department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-slate-800 border-slate-700 text-white text-xs h-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white text-xs h-9">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200 text-xs">
                  <SelectItem value="all">All Roles ({matrix.length})</SelectItem>
                  {matrix.map((m) => (
                    <SelectItem key={m.role} value={m.role}>
                      {m.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={permissionFilter} onValueChange={setPermissionFilter}>
                <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white text-xs h-9">
                  <SelectValue placeholder="All Permissions" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200 text-xs">
                  <SelectItem value="all">All Permissions</SelectItem>
                  <SelectItem value="View only">View only</SelectItem>
                  <SelectItem value="Edit">Edit</SelectItem>
                  <SelectItem value="Delete">Delete</SelectItem>
                  <SelectItem value="Full access">Full access</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Directory Table */}
          <Card className="bg-slate-900/80 border-slate-800">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-800/40 text-slate-400 uppercase tracking-wider font-bold">
                    <th className="px-4 py-3">Employee Name</th>
                    <th className="px-4 py-3">Username & Email</th>
                    <th className="px-4 py-3">Assigned Role</th>
                    <th className="px-4 py-3">Permission Level</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-500">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                        Loading staff members...
                      </td>
                    </tr>
                  ) : filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-500">
                        No staff members found matching filters.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((s) => {
                      const roleStyle = getRoleStyle(s.role);
                      const permStyle = PERMISSION_BADGES[s.permission] || PERMISSION_BADGES["View only"];

                      return (
                        <tr key={s._id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-bold text-white">
                            {s.name}
                            <div className="text-[11px] text-slate-500 font-normal">
                              Joined {new Date(s.createdAt).toLocaleDateString("en-IN")}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <span className="font-mono text-slate-300 block">{s.username}</span>
                            <span className="text-slate-500 font-mono text-[11px] block">{s.email}</span>
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}
                            >
                              {s.role}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${permStyle.bg} ${permStyle.text}`}>
                              {s.permission}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-slate-300 font-medium">{s.department || "Operations"}</td>

                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                s.status === "active"
                                  ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                  : s.status === "suspended"
                                  ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
                                  : "bg-slate-500/20 text-slate-400 border-slate-500/30"
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-right space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleStatus(s._id, s.status)}
                              className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white h-7 px-2 text-[11px]"
                              title="Toggle Active / Suspended Status"
                            >
                              {s.status === "active" ? <UserX className="w-3 h-3 text-rose-400" /> : <UserCheck className="w-3 h-3 text-emerald-400" />}
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenEdit(s)}
                              className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white h-7 px-2 text-[11px]"
                            >
                              <Edit className="w-3 h-3" /> Edit
                            </Button>

                            <button
                              onClick={() => handleDelete(s._id, s.name)}
                              className="p-1 rounded bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 inline-flex items-center justify-center align-middle"
                              title="Remove Staff Member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== TAB 2: ROLE & PERMISSION MATRIX ===== */}
        <TabsContent value="matrix" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-rose-400" /> Role-Based Access Control (RBAC) Matrix
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Detailed breakdown of access rights, module permissions, and privilege levels across {matrix.length} employee roles.
              </p>
            </div>
            <Button onClick={handleOpenAddRole} className="btn-gradient font-bold text-xs gap-1.5 h-9 shrink-0">
              <Plus className="w-4 h-4" /> Add New Role
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matrix.map((item) => {
              const roleStyle = getRoleStyle(item.role);
              return (
                <Card key={item.role} className="bg-slate-900/80 border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all">
                  <CardHeader className="pb-3 border-b border-slate-800 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}>
                        {item.role}
                      </span>
                      {item.isSystem && (
                        <Badge variant="outline" className="bg-slate-800/80 text-slate-400 border-slate-700 text-[10px]">
                          System
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenEditRole(item)}
                        className="h-7 px-2 text-slate-400 hover:text-white hover:bg-slate-800 text-xs gap-1"
                        title="Edit Role & Permissions"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </Button>

                      {!item.isSystem && (
                        <button
                          onClick={() => handleDeleteRole(item.role)}
                          className="p-1.5 rounded text-rose-400 hover:bg-rose-500/20 transition-colors"
                          title="Delete Custom Role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 space-y-4 text-xs">
                    <p className="text-slate-300 leading-relaxed font-medium">{item.description || "No description provided."}</p>

                    <div>
                      <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider block mb-2">Accessible Modules:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.modules.map((m) => (
                          <Badge key={m} variant="outline" className="bg-slate-800 text-slate-200 border-slate-700 text-[10px]">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80">
                      <span className="text-slate-400 font-semibold uppercase text-[10px] tracking-wider block mb-2">Allowed Permissions:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.allowedPermissions.map((p) => {
                          const pStyle = PERMISSION_BADGES[p] || PERMISSION_BADGES["View only"];
                          return (
                            <span key={p} className={`px-2 py-0.5 rounded text-[10px] font-bold ${pStyle.bg} ${pStyle.text}`}>
                              {p}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* ===== ADD / EDIT STAFF MODAL ===== */}
      <Dialog open={isAddEditOpen} onOpenChange={setIsAddEditOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              {editingStaff ? <Edit className="w-5 h-5 text-primary" /> : <UserPlus className="w-5 h-5 text-rose-400" />}
              {editingStaff ? "Edit Staff Account" : "Add New Staff Member"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Full Name *</Label>
              <Input
                required
                placeholder="e.g. Rahul Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Email Address *</Label>
                <Input
                  required
                  type="email"
                  placeholder="rahul@infinitivecloud.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Username *</Label>
                <Input
                  required
                  placeholder="rahul_sales"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">
                {editingStaff ? "Password (Leave blank to keep unchanged)" : "Account Password *"}
              </Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-slate-300">Employee Role *</Label>
                <Select value={form.role} onValueChange={(val) => setForm({ ...form, role: val as StaffRole })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    {matrix.map((m) => (
                      <SelectItem key={m.role} value={m.role}>
                        {m.role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-slate-300">Permission Level *</Label>
                <Select value={form.permission} onValueChange={(val) => setForm({ ...form, permission: val as StaffPermission })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                    <SelectItem value="View only">View only</SelectItem>
                    <SelectItem value="Edit">Edit</SelectItem>
                    <SelectItem value="Delete">Delete</SelectItem>
                    <SelectItem value="Full access">Full access</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Department</Label>
              <Input
                placeholder="e.g. Sales & Account Management"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddEditOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="btn-gradient font-bold gap-2">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editingStaff ? "Update Staff" : "Save Staff Account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===== ADD / EDIT RBAC ROLE MODAL ===== */}
      <Dialog open={isRoleModalOpen} onOpenChange={setIsRoleModalOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-rose-400" />
              {editingRole ? `Edit Role Permissions: ${editingRole.role}` : "Create New RBAC Role"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveRole} className="space-y-4 text-xs">
            <div className="space-y-1">
              <Label className="text-slate-300">Role Name *</Label>
              <Input
                required
                disabled={!!editingRole?.isSystem}
                placeholder="e.g. DevOps Lead, Compliance Manager"
                value={roleForm.role}
                onChange={(e) => setRoleForm({ ...roleForm, role: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white disabled:opacity-60 font-medium"
              />
              {editingRole?.isSystem && (
                <p className="text-[10px] text-slate-500">Core system role names cannot be renamed.</p>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-slate-300">Description</Label>
              <Input
                placeholder="Short summary of responsibilities and privilege level"
                value={roleForm.description}
                onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            {/* Accessible Modules */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <Label className="text-slate-300 font-bold block">Accessible System Modules *</Label>
              <p className="text-[11px] text-slate-400">Click to select or deselect modules accessible by this role:</p>

              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-2.5 bg-slate-950/60 rounded-lg border border-slate-800">
                {STANDARD_MODULES.map((mod) => {
                  const isSelected = roleForm.modules.includes(mod);
                  return (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => handleToggleModule(mod)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5 border ${
                        isSelected
                          ? "bg-primary/20 text-primary border-primary/40 font-bold"
                          : "bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200"
                      }`}
                    >
                      {isSelected ? <CheckSquare className="w-3 h-3 text-primary" /> : <Square className="w-3 h-3 text-slate-500" />}
                      {mod}
                    </button>
                  );
                })}
                {roleForm.modules
                  .filter((m) => !STANDARD_MODULES.includes(m))
                  .map((customMod) => (
                    <button
                      key={customMod}
                      type="button"
                      onClick={() => handleToggleModule(customMod)}
                      className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1.5"
                    >
                      <CheckSquare className="w-3 h-3 text-purple-400" />
                      {customMod}
                      <X className="w-3 h-3 text-rose-400 ml-1 hover:opacity-80" />
                    </button>
                  ))}
              </div>

              {/* Custom Module Input */}
              <div className="flex items-center gap-2 pt-1">
                <Input
                  placeholder="Add custom module name..."
                  value={roleForm.customModule}
                  onChange={(e) => setRoleForm({ ...roleForm, customModule: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomModule();
                    }
                  }}
                  className="bg-slate-800 border-slate-700 text-white text-xs h-8"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddCustomModule}
                  className="border-slate-700 bg-slate-800 text-slate-300 hover:text-white h-8 px-3 text-xs shrink-0"
                >
                  Add Module
                </Button>
              </div>
            </div>

            {/* Allowed Permission Levels */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <Label className="text-slate-300 font-bold block">Allowed Action Permissions *</Label>
              <div className="grid grid-cols-2 gap-2">
                {ALL_PERMISSIONS.map((perm) => {
                  const isChecked = roleForm.allowedPermissions.includes(perm);
                  const pStyle = PERMISSION_BADGES[perm] || PERMISSION_BADGES["View only"];
                  return (
                    <div
                      key={perm}
                      onClick={() => handleTogglePermission(perm)}
                      className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-between transition-all ${
                        isChecked
                          ? `bg-slate-800/90 border-slate-600`
                          : `bg-slate-950/40 border-slate-800 text-slate-500 hover:border-slate-700`
                      }`}
                    >
                      <span className={`text-xs font-bold ${isChecked ? pStyle.text : "text-slate-400"}`}>{perm}</span>
                      {isChecked ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-slate-600" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRoleModalOpen(false)}
                className="border-slate-700 bg-slate-800 text-slate-300"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingRole} className="btn-gradient font-bold gap-2">
                {submittingRole ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editingRole ? "Save Role Changes" : "Create RBAC Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminStaff;
