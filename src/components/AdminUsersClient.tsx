"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  UserPlus,
  Trash2,
  Pencil,
  ShieldCheck,
  Search,
  X,
  CheckCircle2,
  Ban,
  Mail,
  Send,
  Copy,
  Check,
  Clock,
  AlertTriangle,
  UserCheck,
  Loader2,
} from "lucide-react";
import { TEAM_ROLE_OPTIONS, formatRoleLabel } from "@/lib/roles";
import {
  ONBOARDING_STATUS_META,
  TeamUserRow,
  UserOnboardingStatus,
  deriveUserOnboardingStatus,
} from "@/lib/user-status";
import { useDialog } from "./DialogProvider";
import { useToast } from "./ToastProvider";
import { PaginationControls } from "./PaginationControls";
import type { PaginationMeta } from "@/lib/pagination";

const ROLE_BADGE_STYLES: Record<string, string> = {
  SUPER_ADMIN: "bg-[#121216] text-[#E6C994] border-[#C8A46B]/60",
  ADMIN: "bg-indigo-50 text-indigo-900 border-indigo-200",
  DIGITAL_MARKETING: "bg-purple-50 text-purple-900 border-purple-200",
  SALES_EXECUTIVE: "bg-emerald-50 text-emerald-900 border-emerald-200",
};

function formatShortTimestamp(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function StatusIcon({ status }: { status: UserOnboardingStatus }) {
  if (status === "ACTIVE") return <CheckCircle2 className="w-3 h-3" />;
  if (status === "INVITE_SENT") return <Mail className="w-3 h-3" />;
  if (status === "PENDING_2FA" || status === "INVITE_EXPIRED") {
    return <Clock className="w-3 h-3" />;
  }
  if (status === "INVITE_FAILED") return <AlertTriangle className="w-3 h-3" />;
  return <Ban className="w-3 h-3" />;
}

export function AdminUsersClient({
  currentUserId,
  initialUsers,
  initialPagination,
  initialRoleCounts,
}: {
  currentUserId: string;
  initialUsers: TeamUserRow[];
  initialPagination: PaginationMeta;
  initialRoleCounts: Record<string, number>;
}) {
  const dialog = useDialog();
  const toast = useToast();
  const [users, setUsers] = useState<TeamUserRow[]>(initialUsers);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>(initialRoleCounts);
  const [loadingPage, setLoadingPage] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | UserOnboardingStatus>("ALL");
  const requestIdRef = useRef(0);
  const hasMountedRef = useRef(false);

  // Invite links returned by create/resend in this session (handy fallback if SMTP is not yet set)
  const [inviteLinks, setInviteLinks] = useState<Record<string, string>>({});
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  // Create (Invite) modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createRole, setCreateRole] = useState("SALES_EXECUTIVE");
  const [saving, setSaving] = useState(false);

  // Edit modal state
  const [editingUser, setEditingUser] = useState<TeamUserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState("SALES_EXECUTIVE");
  const [editPassword, setEditPassword] = useState("");

  const fetchUsersPage = useCallback(
    async (opts: {
      page: number;
      limit: number;
      q: string;
      role: string;
      status: "ALL" | UserOnboardingStatus;
    }) => {
      const reqId = ++requestIdRef.current;
      setLoadingPage(true);
      try {
        const params = new URLSearchParams({
          page: String(opts.page),
          limit: String(opts.limit),
        });
        if (opts.q.trim()) params.set("q", opts.q.trim());
        if (opts.role !== "ALL") params.set("role", opts.role);
        if (opts.status !== "ALL") params.set("status", opts.status);

        const res = await fetch(`/api/users?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (reqId !== requestIdRef.current) return;
        setUsers(data.users || []);
        if (data.pagination) setPagination(data.pagination);
      } catch {
        toast.error("Network error", "Could not load team users.");
      } finally {
        if (reqId === requestIdRef.current) setLoadingPage(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchUsersPage({
        page: 1,
        limit: pagination.limit,
        q: search,
        role: roleFilter,
        status: statusFilter,
      });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filtered = users;

  async function handleInviteUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createName,
          email: createEmail,
          phone: createPhone || null,
          role: createRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not invite user", data.error || "Unable to create user.");
        return;
      }

      setRoleCounts((prev) => ({
        ...prev,
        [data.user.role]: (prev[data.user.role] || 0) + 1,
      }));
      if (data.inviteUrl) {
        setInviteLinks((prev) => ({ ...prev, [data.user.id]: data.inviteUrl }));
      }
      setShowCreateModal(false);
      setCreateName("");
      setCreateEmail("");
      setCreatePhone("");
      setCreateRole("SALES_EXECUTIVE");
      void fetchUsersPage({
        page: 1,
        limit: pagination.limit,
        q: search,
        role: roleFilter,
        status: statusFilter,
      });

      if (data.emailSent) {
        toast.success(
          `Invite emailed to ${data.user.name}`,
          `${data.user.email} · Link valid for 48 hours.`
        );
      } else {
        toast.warning(
          `Added ${data.user.name} (Email not sent)`,
          data.emailError || "Configure SMTP in .env or copy the invite link from the table."
        );
      }
    } catch {
      toast.error("Network error", "Unable to invite user right now.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResendInvite(user: TeamUserRow) {
    setResendingId(user.id);
    try {
      const res = await fetch(`/api/users/${user.id}/resend-invite`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not resend invite", data.error || "Failed to resend.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      if (data.inviteUrl) {
        setInviteLinks((prev) => ({ ...prev, [user.id]: data.inviteUrl }));
      }
      if (data.emailSent) {
        toast.success(`Invite resent to ${user.email}`);
      } else {
        toast.warning(
          "Invite link regenerated (Email failed)",
          data.emailError || "Check SMTP settings or use Copy Link."
        );
      }
    } catch {
      toast.error("Network error", "Unable to resend invite right now.");
    } finally {
      setResendingId(null);
    }
  }

  function handleCopyInviteLink(userId: string) {
    const link = inviteLinks[userId];
    if (!link) return;
    navigator.clipboard.writeText(link);
    setCopiedUserId(userId);
    toast.info("Invite link copied to clipboard");
    setTimeout(() => setCopiedUserId(null), 2000);
  }

  function openEdit(user: TeamUserRow) {
    setEditingUser(user);
    setEditName(user.name);
    setEditPhone(user.phone || "");
    setEditRole(user.role);
    setEditPassword("");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          phone: editPhone || null,
          role: editRole,
          ...(editPassword.trim() ? { password: editPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not update user", data.error || "Unable to update user.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === editingUser.id ? { ...data.user } : u))
      );
      setEditingUser(null);
      toast.success(`Updated ${data.user.name}`);
    } catch {
      toast.error("Network error", "Unable to update user right now.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(user: TeamUserRow) {
    const actionLabel = user.active ? "Deactivate" : "Reactivate";
    const confirmed = await dialog.confirm({
      title: `${actionLabel} ${user.name}?`,
      message: user.active
        ? `${user.name} will immediately lose access to the CRM until reactivated.`
        : `${user.name} will regain access with their assigned ${formatRoleLabel(user.role)} permissions.`,
      confirmLabel: actionLabel,
      tone: user.active ? "danger" : "default",
    });
    if (!confirmed) return;

    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !user.active }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Action blocked", data.error || "Unable to update user status.");
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...data.user } : u)));
    toast.success(`${user.name} ${!user.active ? "activated" : "deactivated"}`);
  }

  async function handleDeleteUser(user: TeamUserRow) {
    const confirmed = await dialog.confirm({
      title: `Remove ${user.name}?`,
      message:
        `Permanently delete ${user.email} (${formatRoleLabel(user.role)})? ` +
        `Any assigned leads (${user._count.assignedLeads}) and visits will be unassigned without losing history.`,
      confirmLabel: "Remove User",
      tone: "danger",
    });
    if (!confirmed) return;

    const res = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Cannot remove user", data.error || "Failed to remove user.");
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    setRoleCounts((prev) => ({
      ...prev,
      [user.role]: Math.max(0, (prev[user.role] || 0) - 1),
    }));
    toast.success(`Removed ${user.name}`);
    void fetchUsersPage({
      page: pagination.page,
      limit: pagination.limit,
      q: search,
      role: roleFilter,
      status: statusFilter,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Super Admin Access Control
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            Team &amp; User Management ({pagination.total})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E] whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4 text-[#C8A46B]" />
          Invite Team User
        </button>
      </div>

      {/* 4 Role Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {TEAM_ROLE_OPTIONS.map((roleOpt) => (
          <button
            key={roleOpt.value}
            type="button"
            onClick={() => {
              const nextRole = roleFilter === roleOpt.value ? "ALL" : roleOpt.value;
              setRoleFilter(nextRole);
              void fetchUsersPage({
                page: 1,
                limit: pagination.limit,
                q: search,
                role: nextRole,
                status: statusFilter,
              });
            }}
            className={`text-left p-4 rounded-2xl border transition shadow-sm ${
              roleFilter === roleOpt.value
                ? "bg-[#121216] text-white border-[#C8A46B]"
                : "bg-white border-[#E6DFD3] hover:border-[#C8A46B]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-[11px] uppercase tracking-wider font-semibold ${
                  roleFilter === roleOpt.value ? "text-[#E6C994]" : "text-[#8A6D3B]"
                }`}
              >
                {roleOpt.label}
              </span>
              <span className="font-display text-2xl font-semibold">
                {roleCounts[roleOpt.value] || 0}
              </span>
            </div>
            <p
              className={`mt-1.5 text-[11px] leading-relaxed ${
                roleFilter === roleOpt.value ? "text-stone-300" : "text-[#5D5850]"
              }`}
            >
              {roleOpt.description}
            </p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#8A8377] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, role, or status..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            const nextRole = e.target.value;
            setRoleFilter(nextRole);
            void fetchUsersPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              role: nextRole,
              status: statusFilter,
            });
          }}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All 4 Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            const nextStatus = e.target.value as "ALL" | UserOnboardingStatus;
            setStatusFilter(nextStatus);
            void fetchUsersPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              role: roleFilter,
              status: nextStatus,
            });
          }}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          {(Object.keys(ONBOARDING_STATUS_META) as UserOnboardingStatus[]).map((key) => (
            <option key={key} value={key}>
              {ONBOARDING_STATUS_META[key].label}
            </option>
          ))}
        </select>
      </div>

      {/* Team Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm min-w-[920px]">
          <thead className="bg-[#FAF8F5] border-b border-[#E6DFD3] text-[11px] uppercase tracking-wider text-[#6E685F]">
            <tr>
              <th className="p-4">Team Member</th>
              <th className="p-4">Role</th>
              <th className="p-4">Workload</th>
              <th className="p-4">2FA</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DF]">
            {filtered.map((user) => {
              const isSelf = user.id === currentUserId;
              const status = deriveUserOnboardingStatus(user);
              const meta = ONBOARDING_STATUS_META[status];
              const freshInviteLink = inviteLinks[user.id];

              return (
                <tr key={user.id} className="hover:bg-[#FAF8F5]/60">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#141418]">{user.name}</span>
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F2ECE1] text-[#8A6D3B] text-[10px] font-semibold">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5D5850]">
                      {user.email} {user.phone ? `· ${user.phone}` : ""}
                    </p>
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        ROLE_BADGE_STYLES[user.role] ||
                        "bg-stone-100 text-stone-800 border-stone-200"
                      }`}
                    >
                      {formatRoleLabel(user.role)}
                    </span>
                  </td>
                  <td className="p-4 text-xs text-[#5D5850]">
                    <span>{user._count.assignedLeads} assigned leads</span>
                    <span className="block text-[11px] text-[#8A8377]">
                      {user._count.siteVisits} visits · {user._count.addedLeads} added
                    </span>
                  </td>
                  <td className="p-4 text-xs">
                    {user.totpEnabled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" /> Enabled
                      </span>
                    ) : !user.hasPassword ? (
                      <span className="text-[#8A8377]">Setup on invite</span>
                    ) : (
                      <span className="text-amber-700">Setup on login</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      title={user.inviteEmailError || meta.hint}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.badgeClass}`}
                    >
                      <StatusIcon status={status} />
                      {meta.label}
                    </span>
                    <p className="mt-1 text-[11px] text-[#6E685F] max-w-[220px] truncate">
                      {status === "INVITE_SENT" && user.inviteSentAt
                        ? `Sent ${formatShortTimestamp(user.inviteSentAt)}`
                        : status === "INVITE_FAILED" && user.inviteEmailError
                          ? user.inviteEmailError
                          : meta.hint}
                    </p>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {!user.hasPassword && user.active && (
                        <button
                          type="button"
                          disabled={resendingId === user.id}
                          onClick={() => handleResendInvite(user)}
                          title={resendingId === user.id ? "Sending invite..." : "Resend invite email"}
                          aria-label={resendingId === user.id ? "Sending invite" : "Resend invite email"}
                          className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-[#C8A46B] bg-[#FAF6EE] text-[#6F5426] hover:bg-[#F3E9D4] disabled:opacity-50 transition"
                        >
                          {resendingId === user.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      {freshInviteLink && !user.hasPassword && (
                        <button
                          type="button"
                          onClick={() => handleCopyInviteLink(user.id)}
                          title={copiedUserId === user.id ? "Invite link copied" : "Copy invite link"}
                          aria-label="Copy invite link"
                          className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-[#D8CFC0] text-[#4B463F] hover:border-[#C8A46B] hover:text-[#141418] transition"
                        >
                          {copiedUserId === user.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(user)}
                        title="Edit user"
                        aria-label="Edit user"
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-[#D8CFC0] text-[#4B463F] hover:border-[#C8A46B] hover:text-[#141418] transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!isSelf && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(user)}
                            title={user.active ? "Deactivate user" : "Activate user"}
                            aria-label={user.active ? "Deactivate user" : "Activate user"}
                            className={`w-8 h-8 rounded-full inline-flex items-center justify-center border transition ${
                              user.active
                                ? "border-[#D8CFC0] text-[#6E685F] hover:border-amber-500 hover:text-amber-700"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {user.active ? (
                              <Ban className="w-3.5 h-3.5" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            title="Remove user"
                            aria-label="Remove user"
                            className="w-8 h-8 rounded-full inline-flex items-center justify-center border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <PaginationControls
        pagination={pagination}
        loading={loadingPage}
        itemLabel="team members"
        onPageChange={(nextPage) =>
          void fetchUsersPage({
            page: nextPage,
            limit: pagination.limit,
            q: search,
            role: roleFilter,
            status: statusFilter,
          })
        }
        onLimitChange={(nextLimit) =>
          void fetchUsersPage({
            page: 1,
            limit: nextLimit,
            q: search,
            role: roleFilter,
            status: statusFilter,
          })
        }
      />

      {/* Invite User Modal (No Password) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E6DFD3] w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8A6D3B] font-semibold">
                  Super Admin
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  Invite Team User
                </h2>
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] flex items-start gap-2.5 text-xs text-[#5D5850]">
              <Mail className="w-4 h-4 text-[#8A6D3B] shrink-0 mt-0.5" />
              <p>
                No password is set by admin. We will email a secure 48-hour invite link so the user sets their own password, registers their 2FA Authenticator app, and enters the dashboard.
              </p>
            </div>

            <form onSubmit={handleInviteUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Full Name *</label>
                <input
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Karthik Rao"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder="karthik@moksharealty.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Phone Number</label>
                <input
                  value={createPhone}
                  onChange={(e) => setCreatePhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Role *</label>
                <select
                  value={createRole}
                  onChange={(e) => setCreateRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] font-medium"
                >
                  {TEAM_ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#6E685F]">
                  {TEAM_ROLE_OPTIONS.find((r) => r.value === createRole)?.description}
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 rounded-full border border-[#D8CFC0] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#121216] text-white font-semibold hover:bg-[#26262E] disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 text-[#C8A46B]" />
                  {saving ? "Sending Invite..." : "Send Invite Email"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E6DFD3] w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8A6D3B] font-semibold">
                  Update Team Member
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  {editingUser.name}
                </h2>
              </div>
              <button type="button" onClick={() => setEditingUser(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Full Name *</label>
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Phone Number</label>
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Role *</label>
                <select
                  value={editRole}
                  disabled={editingUser.id === currentUserId}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] font-medium disabled:opacity-60"
                >
                  {TEAM_ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">
                  Reset Password (leave blank to keep unchanged)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Optional emergency password reset"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-2.5 rounded-full border border-[#D8CFC0] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-full bg-[#121216] text-white font-semibold hover:bg-[#26262E] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
