"use client"

import * as React from "react"
import {
  UsersIcon,
  UserIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  EyeIcon,
  DotsThreeVerticalIcon,
  PencilSimpleIcon,
  TrashIcon,
  PowerIcon,
  WarningCircleIcon,
  EnvelopeSimpleIcon,
  FolderOpenIcon,
  XIcon
} from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { Dropdown } from "@/components/ui/dropdown"
import { toast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { apiClient } from "@/lib/api"
import { isCustomerRole } from "@/lib/permissions"
import { useRouter } from "@/lib/router-compat"
import { useAppStore } from "@/store"
import { DataTable } from "@/components/ui/data-table"
import { ColumnDef, SortingState } from "@tanstack/react-table"
import { createPortal } from "react-dom"

export type UserRole = 'super_admin' | 'project_lead' | 'assessment_specialist' | 'customer';
export type UserStatus = 'active' | 'pending' | 'suspended';
export type SubscriptionStatus = 'none' | 'active' | 'expired' | 'cancelled';

export interface UserData {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  subscriptionStatus: SubscriptionStatus;
  subscriptionPackage?: string | null;
  department: string;
  status: UserStatus;
  lastActive: string;
  avatarBg: string;
  assignedProjectsCount: number;
  createdAt: string;
}

const ITEMS_PER_PAGE = 10;



const DEPARTMENTS = [
  "Executive Board",
  "Real Estate Development",
  "Urban Analytics",
  "Infrastructure Planning",
  "Finance & Accounting",
  "Community Relations",
  "Housing & Land Use",
  "External Audit"
];

interface BrandRedSelectOption {
  value: string;
  label: string;
}

interface BrandRedSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: BrandRedSelectOption[];
  disabled?: boolean;
  className?: string;
}

function BrandRedSelect({ value, onChange, options, disabled, className }: BrandRedSelectProps) {
  return (
    <Dropdown
      value={value}
      onChange={onChange}
      options={options}
      disabled={disabled}
      fullWidth
      size="md"
      align="left"
      highlightSelected={false}
      className={className}
    />
  );
}

const ROLE_OPTIONS: BrandRedSelectOption[] = [
  { value: "super_admin", label: "Super Admin" },
  { value: "project_lead", label: "Project Lead" },
  { value: "assessment_specialist", label: "Assessment Specialist" },
  { value: "customer", label: "Client" },
];

const SUBSCRIPTION_STATUS_OPTIONS: BrandRedSelectOption[] = [
  { value: "none", label: "No subscription" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_OPTIONS: BrandRedSelectOption[] = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "suspended", label: "Block" },
];

const DEPARTMENT_OPTIONS: BrandRedSelectOption[] = DEPARTMENTS.map(d => ({ value: d, label: d }));

function mapApiUser(u: any): UserData {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: (['client_viewer', 'viewer', 'subscriber'].includes(u.role) ? 'customer' : u.role) || 'customer',
    subscriptionStatus: (u.subscriptionStatus || 'none') as SubscriptionStatus,
    subscriptionPackage: u.subscriptionPackage || null,
    department: u.department || 'Planning Board',
    status: u.status || 'active',
    lastActive: u.lastActive ? new Date(u.lastActive).toLocaleDateString() : 'Just now',
    avatarBg: u.avatarBg || 'bg-slate-700 text-white',
    assignedProjectsCount: u.assignedProjectsCount || 0,
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : '2026-01-01',
  };
}

export default function UsersPage() {
  const { currentUser } = useAppStore();
  const router = useRouter();
  const [users, setUsers] = React.useState<UserData[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = React.useState<boolean>(true);
  const [openingRelatedProject, setOpeningRelatedProject] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = React.useState<string>("");
  const [selectedRole, setSelectedRole] = React.useState<string>("all");
  const [selectedStatus, setSelectedStatus] = React.useState<string>("all");
  const [currentPage, setCurrentPage] = React.useState<number>(1);
  const [pageSize, setPageSize] = React.useState(ITEMS_PER_PAGE);
  const [totalItems, setTotalItems] = React.useState(0);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [mounted, setMounted] = React.useState(false);
  const isFirstSearchDebounce = React.useRef(true);

  // Current user's authenticated role
  const userRole = (currentUser?.role as UserRole) || 'customer';

  React.useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("search")) {
      const s = params.get("search") || "";
      setSearchQuery(s);
      setDebouncedSearch(s);
    }
    const role = params.get("role");
    if (role && ["super_admin", "project_lead", "assessment_specialist", "customer"].includes(role)) {
      setSelectedRole(role);
    }
    const st = params.get("status");
    if (st && ["active", "pending", "suspended"].includes(st)) setSelectedStatus(st);
    if (params.get("page")) setCurrentPage(Math.max(1, parseInt(params.get("page") || "1", 10)));
    if (params.get("limit")) {
      setPageSize(Math.max(1, parseInt(params.get("limit") || String(ITEMS_PER_PAGE), 10)));
    }
  }, []);

  React.useEffect(() => {
    if (isFirstSearchDebounce.current) {
      isFirstSearchDebounce.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 600);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  React.useEffect(() => {
    if (typeof window === "undefined" || !mounted) return;
    const params = new URLSearchParams();
    if (currentPage > 1) params.set("page", String(currentPage));
    if (pageSize !== ITEMS_PER_PAGE) params.set("limit", String(pageSize));
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
    if (selectedRole !== "all") params.set("role", selectedRole);
    if (selectedStatus !== "all") params.set("status", selectedStatus);
    const newQuery = params.toString() ? `?${params.toString()}` : "";
    window.history.replaceState(null, "", `/users${newQuery}`);
  }, [currentPage, pageSize, debouncedSearch, selectedRole, selectedStatus, mounted]);

  const fetchUsers = React.useCallback(async () => {
    setIsLoadingUsers(true);
    try {
      const res = await apiClient.getUsers({
        search: debouncedSearch.trim(),
        role: selectedRole,
        status: selectedStatus,
        page: currentPage,
        limit: pageSize,
      });
      if (res) {
        setUsers((res.data || []).map(mapApiUser));
        setTotalItems(typeof res.total === "number" ? res.total : (res.data || []).length);
      } else {
        setUsers([]);
        setTotalItems(0);
      }
    } catch (err) {
      console.error('Failed to load users from backend:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  }, [debouncedSearch, selectedRole, selectedStatus, currentPage, pageSize]);

  React.useEffect(() => {
    if (mounted) fetchUsers();
  }, [fetchUsers, mounted]);

  // Menu & Modal States
  const [activeMenuUserId, setActiveMenuUserId] = React.useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = React.useState<{ top: number; left: number; openUp: boolean } | null>(null);
  const actionButtonRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const [isAddUserOpen, setIsAddUserOpen] = React.useState<boolean>(false);
  const [editingUser, setEditingUser] = React.useState<UserData | null>(null);
  const [deletingUser, setDeletingUser] = React.useState<UserData | null>(null);
  const [profileDrawerUser, setProfileDrawerUser] = React.useState<UserData | null>(null);

  const closeActionMenu = React.useCallback(() => {
    setActiveMenuUserId(null);
    setActionMenuPos(null);
  }, []);

  const openRelatedProject = React.useCallback(async (user: UserData) => {
    if (openingRelatedProject) return;
    setOpeningRelatedProject(true);
    try {
      const result = await apiClient.getProjects({
        customerUserId: user.id,
        page: 1,
        limit: 1,
      });
      const list = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : [];
      const project = list[0];
      if (!project?.id) {
        toast.error("No related project found for this client.");
        return;
      }
      router.push(`/projects/${project.id}`);
    } catch {
      toast.error("Could not open the related project.");
    } finally {
      setOpeningRelatedProject(false);
    }
  }, [openingRelatedProject, router]);

  const openActionMenu = React.useCallback((userId: string) => {
    if (activeMenuUserId === userId) {
      closeActionMenu();
      return;
    }
    const btn = actionButtonRefs.current[userId];
    if (!btn) {
      setActiveMenuUserId(userId);
      return;
    }
    const rect = btn.getBoundingClientRect();
    const menuHeight = 300;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight + 12;
    setActionMenuPos({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left: Math.max(12, rect.right - 224),
      openUp,
    });
    setActiveMenuUserId(userId);
  }, [activeMenuUserId, closeActionMenu]);

  // Form States for Add/Edit
  const [formName, setFormName] = React.useState<string>("");
  const [formEmail, setFormEmail] = React.useState<string>("");
  const [formPassword, setFormPassword] = React.useState<string>("RoseAssociates123!");
  const [formRole, setFormRole] = React.useState<UserRole>("assessment_specialist");
  const [formDepartment, setFormDepartment] = React.useState<string>(DEPARTMENTS[0]);
  const [formStatus, setFormStatus] = React.useState<UserStatus>("active");

  // RBAC Permission Check Helpers
  const isSuperAdmin = userRole === 'super_admin';
  const canAddUser = isSuperAdmin || userRole === 'project_lead';

  const canEditUser = (targetUser: UserData) => {
    if (isSuperAdmin) return true;
    if (userRole === 'project_lead') return targetUser.role !== 'super_admin';
    return false;
  };

  const canChangeRole = (targetUser: UserData) => {
    return isSuperAdmin;
  };

  const canDeleteUser = (targetUser: UserData) => {
    if (!isSuperAdmin) return false;
    return targetUser.email !== 'admin@roseassociates.com' && targetUser.id !== 'usr-001';
  };

  const canToggleStatus = (targetUser: UserData) => {
    if (isSuperAdmin) return targetUser.email !== 'admin@roseassociates.com' && targetUser.id !== 'usr-001';
    if (userRole === 'project_lead') return targetUser.role !== 'super_admin';
    return false;
  };

  // Client-side sort of current page only
  const paginatedUsers = React.useMemo(() => {
    if (sorting.length === 0) return users;
    const { id, desc } = sorting[0];
    return [...users].sort((a, b) => {
      const av = (a as any)[id];
      const bv = (b as any)[id];
      return desc
        ? String(bv ?? "").localeCompare(String(av ?? ""))
        : String(av ?? "").localeCompare(String(bv ?? ""));
    });
  }, [users, sorting]);

  // Form Handlers
  const handleOpenAddUser = () => {
    if (!canAddUser) {
      toast.error(`Permission Denied: Your current role (${userRole.toUpperCase()}) cannot add new users. Super Admin privilege required.`);
      return;
    }
    setFormName("");
    setFormEmail("");
    setFormPassword("RoseAssociates123!");
    setFormRole("assessment_specialist");
    setFormDepartment(DEPARTMENTS[0]);
    setFormStatus("active");
    setIsAddUserOpen(true);
  };

  const handleSaveAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    const res = await apiClient.createUser({
      name: formName.trim(),
      email: formEmail.trim(),
      password: formPassword || "RoseAssociates123!",
      role: formRole,
      department: formDepartment,
      status: formStatus,
    });

    if (res.success) {
      await fetchUsers();
      setIsAddUserOpen(false);
      toast.success(`User ${formName.trim()} created successfully!`);
    } else {
      toast.error(res.message || "Failed to create user");
    }
  };

  const handleOpenEditUser = (user: UserData) => {
    if (!canEditUser(user)) {
      toast.error(`Permission Denied: Your role (${userRole.toUpperCase()}) cannot edit this user.`);
      return;
    }
    setEditingUser(user);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormRole(user.role);
    setFormDepartment(user.department);
    setFormStatus(user.status);
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const res = await apiClient.updateUser(editingUser.id, {
      name: formName.trim(),
      role: canChangeRole(editingUser) ? formRole : editingUser.role,
      department: formDepartment,
      status: canToggleStatus(editingUser) ? formStatus : editingUser.status,
    });

    if (res.success) {
      await fetchUsers();
      setEditingUser(null);
      toast.success(`User ${formName} updated successfully!`);
    } else {
      toast.error(res.message || "Failed to update user");
    }
  };

  const handleToggleUserStatus = async (user: UserData) => {
    if (!canToggleStatus(user)) {
      toast.error(`Permission Denied: Cannot modify status for ${user.name}.`);
      return;
    }
    const newStatus: UserStatus = user.status === 'active' ? 'suspended' : 'active';
    const res = await apiClient.updateUser(user.id, { status: newStatus });
    if (res.success) {
      await fetchUsers();
      toast.success(`User ${user.name} is now ${newStatus.toUpperCase()}`);
    } else {
      toast.error(res.message || "Failed to update user status");
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    if (!canDeleteUser(deletingUser)) {
      toast.error(`Permission Denied: Cannot delete ${deletingUser.name}.`);
      setDeletingUser(null);
      return;
    }
    const res = await apiClient.deleteUser(deletingUser.id);
    if (res.success) {
      await fetchUsers();
      toast.success(`User ${deletingUser.name} deleted.`);
    } else {
      toast.error(res.message || "Failed to delete user");
    }
    setDeletingUser(null);
  };

  // Helper Badge Renderers
  const renderRoleBadge = (role: UserRole | string) => {
    switch (role) {
      case 'super_admin':
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-[#7c0d15]/15 text-[#7c0d15] border border-[#7c0d15]/30 inline-block w-fit">
            Super Admin
          </span>
        );
      case 'project_lead':
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 inline-block w-fit">
            Project Lead
          </span>
        );
      case 'assessment_specialist':
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block w-fit">
            Assessment Specialist
          </span>
        );
      case 'customer':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 inline-block w-fit">
            Client
          </span>
        );
    }
  };

  const renderSubscriptionBadge = (status: SubscriptionStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block w-fit">
            Subscribed
          </span>
        );
      case 'expired':
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 inline-block w-fit">
            Expired
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 inline-block w-fit">
            Cancelled
          </span>
        );
      case 'none':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold bg-slate-50 text-slate-500 border border-slate-200 inline-block w-fit">
            No plan
          </span>
        );
    }
  };

  const renderStatusBadge = (status: UserStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-block text-[11px] font-extrabold text-white bg-emerald-600 px-3 py-1 rounded-md shadow-2xs">
            Active
          </span>
        );
      case 'pending':
        return (
          <span className="inline-block text-[11px] font-extrabold text-white bg-amber-600 px-3 py-1 rounded-md shadow-2xs">
            Pending
          </span>
        );
      case 'suspended':
      default:
        return (
          <span className="inline-block text-[11px] font-extrabold text-white bg-[#7c0d15] px-3 py-1 rounded-md shadow-2xs">
            Block
          </span>
        );
    }
  };

  const userColumns = React.useMemo<ColumnDef<UserData>[]>(() => [
    {
      accessorKey: "name",
      header: "User Details",
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center gap-2.5">
            <div
              onClick={() => setProfileDrawerUser(user)}
              className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-500 flex items-center justify-center shrink-0 shadow-2xs cursor-pointer hover:bg-slate-200/70 hover:scale-105 transition-all"
            >
              <UserIcon weight="duotone" className="w-4 h-4 text-slate-500" />
            </div>
            <div>
              <div
                onClick={() => setProfileDrawerUser(user)}
                className="font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
              >
                {user.name}
              </div>
              <div className="text-[11px] text-slate-400 font-medium">{user.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "role",
      header: "Role & Permissions",
      cell: ({ row }) => renderRoleBadge(row.original.role),
    },
    {
      accessorKey: "subscriptionStatus",
      header: "Subscription",
      cell: ({ row }) => (
        <div className="space-y-1">
          {renderSubscriptionBadge(row.original.subscriptionStatus)}
          {row.original.subscriptionPackage && (
            <div className="text-[10px] font-semibold text-slate-400">{row.original.subscriptionPackage}</div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "department",
      header: "Department",
      cell: ({ row }) => (
        <span className="text-slate-700 font-bold text-xs">{row.original.department}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => renderStatusBadge(row.original.status),
    },
    {
      accessorKey: "lastActive",
      header: "Last Active",
      cell: ({ row }) => (
        <span className="text-slate-500 text-[11px] font-semibold">{row.original.lastActive}</span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      meta: { align: "right", cellClassName: "w-[72px]" },
      cell: ({ row }) => {
        const user = row.original;
        return (
          <Button
            ref={(el) => {
              actionButtonRefs.current[user.id] = el;
            }}
            size="sm"
            variant="ghost"
            onClick={() => openActionMenu(user.id)}
            className="w-7 h-7 p-0 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 inline-flex items-center justify-center cursor-pointer transition-colors"
            title="Actions"
          >
            <DotsThreeVerticalIcon weight="bold" className="w-3.5 h-3.5" />
          </Button>
        );
      },
    },
  ], [openActionMenu]);

  const activeMenuUser = activeMenuUserId
    ? users.find((u) => u.id === activeMenuUserId) || paginatedUsers.find((u) => u.id === activeMenuUserId) || null
    : null;

  return (
    <div className="space-y-3 sm:space-y-3.5 w-full pb-0">

      {/* Header Banner & Interactive RBAC Role Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#7c0d15]/10 text-[#7c0d15] border border-[#7c0d15]/20">
            <UsersIcon weight="duotone" className="w-5 h-5 text-[#b5111b]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-tight">Users Management</h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage organization team members & role-based access control (RBAC)
            </p>
          </div>
        </div>


      </div>

      {/* Action menu portal — avoids DataTable overflow clipping */}
      {activeMenuUser && actionMenuPos && typeof document !== "undefined" && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={closeActionMenu} />
          <div
            className="fixed z-[70] w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 animate-in fade-in zoom-in-95 duration-150"
            style={{
              top: actionMenuPos.openUp ? undefined : actionMenuPos.top,
              bottom: actionMenuPos.openUp ? window.innerHeight - actionMenuPos.top : undefined,
              left: actionMenuPos.left,
            }}
          >
            <div className="px-3 py-2 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
              User Actions:
            </div>
            {isCustomerRole(activeMenuUser.role) ? (
              <>
                <button
                  onClick={() => {
                    setProfileDrawerUser(activeMenuUser);
                    closeActionMenu();
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <EyeIcon weight="duotone" className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>View Client Profile</span>
                </button>
                <button
                  onClick={() => {
                    closeActionMenu();
                    void openRelatedProject(activeMenuUser);
                  }}
                  disabled={openingRelatedProject}
                  className={cn(
                    "w-full text-left px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-2.5 transition-colors",
                    openingRelatedProject
                      ? "text-slate-300 cursor-not-allowed"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer",
                  )}
                >
                  <FolderOpenIcon weight="duotone" className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{openingRelatedProject ? "Opening project…" : "View Related Project"}</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setProfileDrawerUser(activeMenuUser);
                  closeActionMenu();
                }}
                className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <EyeIcon weight="duotone" className="w-4 h-4 text-blue-600 shrink-0" />
                <span>View Profile Details</span>
              </button>
            )}
            <button
              onClick={() => {
                handleOpenEditUser(activeMenuUser);
                closeActionMenu();
              }}
              disabled={!canEditUser(activeMenuUser)}
              className={cn(
                "w-full text-left px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-2.5 transition-colors",
                canEditUser(activeMenuUser)
                  ? "text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  : "text-slate-300 cursor-not-allowed",
              )}
            >
              <PencilSimpleIcon weight="duotone" className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Edit Details</span>
            </button>
            <button
              onClick={async () => {
                if (!isSuperAdmin) {
                  toast.error("Only Super Admins can send set-password emails.");
                  closeActionMenu();
                  return;
                }
                if (activeMenuUser.status === "suspended") {
                  toast.error("Activate the user before sending a set-password email.");
                  closeActionMenu();
                  return;
                }
                closeActionMenu();
                const res = await apiClient.sendUserSetPassword(activeMenuUser.id);
                if (res.success) toast.success(res.message || "Set-password email sent");
                else toast.error(res.message || "Failed to send set-password email");
              }}
              disabled={!isSuperAdmin || activeMenuUser.status === "suspended"}
              className={cn(
                "w-full text-left px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-2.5 transition-colors",
                isSuperAdmin && activeMenuUser.status !== "suspended"
                  ? "text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  : "text-slate-300 cursor-not-allowed",
              )}
            >
              <EnvelopeSimpleIcon weight="duotone" className="w-4 h-4 text-[#B5111B] shrink-0" />
              <span>
                {activeMenuUser.status === "pending" ? "Send set-password email" : "Send password reset email"}
              </span>
            </button>
            <button
              onClick={() => {
                handleToggleUserStatus(activeMenuUser);
                closeActionMenu();
              }}
              disabled={!canToggleStatus(activeMenuUser)}
              className={cn(
                "w-full text-left px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-2.5 transition-colors",
                canToggleStatus(activeMenuUser)
                  ? activeMenuUser.status === "active"
                    ? "text-slate-700 hover:bg-rose-50 hover:text-rose-900 cursor-pointer"
                    : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 cursor-pointer"
                  : "text-slate-300 cursor-not-allowed",
              )}
            >
              <PowerIcon weight="duotone" className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{activeMenuUser.status === "active" ? "Suspend Access" : "Activate User"}</span>
            </button>
            <button
              onClick={() => {
                if (!canDeleteUser(activeMenuUser)) {
                  toast.error("Permission Denied: Only Admins can delete users.");
                } else {
                  setDeletingUser(activeMenuUser);
                }
                closeActionMenu();
              }}
              disabled={!canDeleteUser(activeMenuUser)}
              className={cn(
                "w-full text-left px-3 py-2 text-xs font-semibold rounded-xl flex items-center gap-2.5 transition-colors border-t border-slate-100 mt-1 pt-2",
                canDeleteUser(activeMenuUser)
                  ? "text-rose-600 hover:bg-rose-50 hover:text-rose-800 cursor-pointer"
                  : "text-slate-300 cursor-not-allowed",
              )}
            >
              <TrashIcon weight="duotone" className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Delete User</span>
            </button>
          </div>
        </>,
        document.body,
      )}

          {/* Toolbar + shared DataTable (no outer card — DataTable has its own chrome) */}
          <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">

          {/* Search Input & Role Tabs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <MagnifyingGlassIcon weight="bold" className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search user name, email, department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <XIcon weight="bold" className="w-3 h-3" />
                </button>
              )}
            </div>

          </div>

          {/* Role / Status Filters & Add User Button */}
          <div className="flex items-center gap-2 shrink-0">
            <Dropdown
              value={selectedRole}
              onChange={(v) => {
                setSelectedRole(v);
                setCurrentPage(1);
              }}
              align="right"
              title="FILTER BY ROLE:"
              options={[
                { value: "all", label: "All Roles" },
                { value: "super_admin", label: "Super Admins" },
                { value: "project_lead", label: "Project Leads" },
                { value: "assessment_specialist", label: "Specialists" },
                { value: "customer", label: "Clients" },
              ]}
            />

            <Dropdown
              value={selectedStatus}
              onChange={(v) => {
                setSelectedStatus(v);
                setCurrentPage(1);
              }}
              align="right"
              title="FILTER BY STATUS:"
              options={[
                { value: "all", label: "All Statuses" },
                { value: "active", label: "Active" },
                { value: "pending", label: "Pending" },
                { value: "suspended", label: "Block" },
              ]}
            />

            <Button
              onClick={handleOpenAddUser}
              disabled={!canAddUser}
              className={cn(
                "rounded-xl text-xs font-bold px-3.5 py-1.5 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer",
                canAddUser
                  ? "bg-[#7c0d15] hover:bg-[#b5111b] text-white"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed"
              )}
              title={canAddUser ? "Add New User" : `Restricted to Super Admin / Project Lead (Current: ${userRole.toUpperCase()})`}
            >
              <PlusIcon weight="bold" className="w-3.5 h-3.5" />
              <span>Add New User</span>
            </Button>
          </div>
        </div>

        <DataTable
          columns={userColumns}
          data={paginatedUsers}
          totalItems={totalItems}
          page={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={isLoadingUsers}
          emptyMessage="No users matching your filters found."
        />
      </div>

      {/* MODAL 1: Add New User Modal */}
      {isAddUserOpen && (
        <Modal
          isOpen={isAddUserOpen}
          onClose={() => setIsAddUserOpen(false)}
          title="Add New Team Member"
          className="max-w-md w-[94%] sm:w-full rounded-2xl"
        >
          <form onSubmit={handleSaveAddUser} className="space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Eleanor Vance"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Email Address *</label>
              <input
                type="email"
                required
                placeholder="e.g. evance@roseassociates.com"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Role & Access</label>
                <BrandRedSelect
                  value={formRole}
                  onChange={(val) => setFormRole(val as UserRole)}
                  options={ROLE_OPTIONS}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Initial Status</label>
                <BrandRedSelect
                  value={formStatus}
                  onChange={(val) => setFormStatus(val as UserStatus)}
                  options={STATUS_OPTIONS}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Department / Organization</label>
              <BrandRedSelect
                value={formDepartment}
                onChange={(val) => setFormDepartment(val)}
                options={DEPARTMENT_OPTIONS}
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddUserOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#7c0d15] hover:bg-[#b5111b] text-white rounded-xl text-xs font-bold px-4"
              >
                Create User
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL 2: Edit User Modal */}
      {editingUser && (
        <Modal
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          title={`Edit User: ${editingUser.name}`}
          className="max-w-md w-[94%] sm:w-full rounded-2xl"
        >
          <form onSubmit={handleSaveEditUser} className="space-y-4 text-left">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Role & Access</label>
                <BrandRedSelect
                  value={formRole}
                  disabled={!canChangeRole(editingUser)}
                  onChange={(val) => setFormRole(val as UserRole)}
                  options={ROLE_OPTIONS}
                />
                {!canChangeRole(editingUser) && (
                  <p className="text-[10px] text-amber-600 font-medium mt-0.5">Role modification requires Admin role</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Account Status</label>
                <BrandRedSelect
                  value={formStatus}
                  disabled={!canToggleStatus(editingUser)}
                  onChange={(val) => setFormStatus(val as UserStatus)}
                  options={STATUS_OPTIONS}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Department</label>
              <BrandRedSelect
                value={formDepartment}
                onChange={(val) => setFormDepartment(val)}
                options={DEPARTMENT_OPTIONS}
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#7c0d15] hover:bg-[#b5111b] text-white rounded-xl text-xs font-bold px-4"
              >
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL 3: Delete Confirmation Popup */}
      {deletingUser && (
        <Modal
          isOpen={!!deletingUser}
          onClose={() => setDeletingUser(null)}
          title="Confirm User Deletion"
          className="max-w-md w-[94%] sm:w-full rounded-2xl"
        >
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-3 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 font-bold">
                <WarningCircleIcon weight="duotone" className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h4 className="text-xs font-bold">Delete this user?</h4>
                <p className="text-[11px] text-rose-700 mt-0.5 leading-snug">
                  <strong className="font-extrabold">{deletingUser.name}</strong> ({deletingUser.email}) will lose access to the portal.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setDeletingUser(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDeleteUser}
                className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold px-4"
              >
                Delete Account
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* DRAWER: Profile Details Slide-Over Panel */}
      {profileDrawerUser && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setProfileDrawerUser(null)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 animate-in slide-in-from-right duration-300 flex flex-col justify-between">
              <div className="p-4 sm:p-5 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 border border-slate-200/80 text-slate-500 flex items-center justify-center shadow-2xs">
                    <UserIcon weight="duotone" className="w-5 h-5 text-slate-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      {isCustomerRole(profileDrawerUser.role) ? "Client Profile" : "Profile Details"}
                    </p>
                    <h3 className="text-base font-extrabold text-slate-900 leading-tight">{profileDrawerUser.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{profileDrawerUser.email}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setProfileDrawerUser(null)}
                  className="w-8 h-8 p-0 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <XIcon weight="bold" className="w-4 h-4" />
                </Button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-left">
                <div className="p-4 bg-slate-50/90 border border-slate-200/90 rounded-2xl space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Account Overview</span>
                    <div className="flex items-center gap-1.5">
                      {renderRoleBadge(profileDrawerUser.role)}
                      {isCustomerRole(profileDrawerUser.role) && renderSubscriptionBadge(profileDrawerUser.subscriptionStatus)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-0.5">
                      <span className="text-slate-400 block text-[10px] font-extrabold uppercase tracking-wider">
                        {isCustomerRole(profileDrawerUser.role) ? "Status" : "Department"}
                      </span>
                      <span className="font-black text-slate-900 text-xs">
                        {isCustomerRole(profileDrawerUser.role)
                          ? profileDrawerUser.status === "suspended"
                            ? "Blocked"
                            : profileDrawerUser.status === "pending"
                              ? "Pending"
                              : "Active"
                          : profileDrawerUser.department}
                      </span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-0.5">
                      <span className="text-slate-400 block text-[10px] font-extrabold uppercase tracking-wider">
                        {isCustomerRole(profileDrawerUser.role) ? "Last Active" : "Assigned Projects"}
                      </span>
                      <span className="font-black text-[#B5111B] text-xs">
                        {isCustomerRole(profileDrawerUser.role)
                          ? profileDrawerUser.lastActive
                          : `${profileDrawerUser.assignedProjectsCount} Active`}
                      </span>
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-0.5">
                    <span className="text-slate-400 block text-[10px] font-extrabold uppercase tracking-wider">Account Created</span>
                    <span className="font-black text-slate-900 text-xs">{profileDrawerUser.createdAt}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                <span className="text-xs text-slate-500 font-medium">User ID: {profileDrawerUser.id}</span>
                <Button
                  onClick={() => setProfileDrawerUser(null)}
                  className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold px-4 py-2 cursor-pointer"
                >
                  Close Profile
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
