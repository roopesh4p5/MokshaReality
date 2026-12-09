"use client";

import React, { useMemo, useState } from "react";
import {
  UserPlus,
  Trash2,
  Pencil,
  ShieldCheck,
  Search,
  X,
  CheckCircle2,
  Ban,
} from "lucide-react";
import { TEAM_ROLE_OPTIONS, formatRoleLabel } from "@/lib/roles";
import { useDialog } from "./DialogProvider";
import { useToast } from "./ToastProvider";

export interface TeamUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  active: boolean;
  totpEnabled: boolean;
  createdAt: string;
  _count: {
    assignedLeads: number;
    siteVisits: number;
    addedLeads: number;
  };
}

const ROLE_BADGE_STYLES: Record<string, string> = {
  SUPER_ADMIN: "bg-[#121216] text-[#E6C994] border-[#C8A46B]/60",
  ADMIN: "bg-indigo-50 text-indigo-900 border-indigo-200",
  DIGITAL_MARKETING: "bg-purple-50 text-purple-900 border-purple-200",
  SALES_EXECUTIVE: "bg-emerald-50 text-emerald-900 border-emerald-200",
};

export function AdminUsersClient({
  currentUserId,
  initialUsers,
}: {
  currentUserId: string;
  initialUsers: TeamUserRow[];
}) {
  const dialog = useDialog();
  const toast = useToast();
  const [users, setUsers] = useState<TeamUserRow[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  // Create modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createEmail, setCreateEmail] = useState("");
  const [createPhone, setCreatePhone] = useState("");
  const [createRole, setCreateRole] = useState("SALES_EXECUTIVE");
  const [createPassword, setCreatePassword] = useState("");
  const [saving, setSaving] = useState(false);

  // Edit modal state
  const [editingUser, setEditingUser] = useState<TeamUserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editRole, setEditRole] = useState("SALES_EXECUTIVE");
  const [editPassword, setEditPassword] = useState("");

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {
      SUPER_ADMIN: 0,
      ADMIN: 0,
      DIGITAL_MARKETING: 0,
      SALES_EXECUTIVE: 0,
    };
    for (const u of users) {
      counts[u.role] = (counts[u.role] || 0) + 1;
    }
    return counts;
  }, [users]);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${u.name} ${u.email} ${u.phone || ""} ${formatRoleLabel(u.role)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, search]);

  async function handleCreateUser(e: React.FormEvent) {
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
          password: createPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not add user", data.error || "Unable to create user.");
        return;
      }
      setUsers((prev) => [...prev, { ...data.user, createdAt: data.user.createdAt }]);
      setShowCreateModal(false);
      setCreateName("");
      setCreateEmail("");
      setCreatePhone("");
      setCreatePassword("");
      setCreateRole("SALES_EXECUTIVE");
      toast.success(
        `Added ${data.user.name}`,
        `${formatRoleLabel(data.user.role)} · They will set up 2FA on first sign-in.`
      );
    } catch {
      toast.error("Network error", "Unable to create user right now.");
    } finally {
      setSaving(false);
    }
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
    toast.success(
      `${user.name} ${!user.active ? "activated" : "deactivated"}`
    );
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
    toast.success(`Removed ${user.name}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Super Admin Access Control
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            Team &amp; User Management ({users.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E] whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4 text-[#C8A46B]" />
          Add User
        </button>
      </div>

      {/* 4 Role Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {TEAM_ROLE_OPTIONS.map((roleOpt) => (
          <button
            key={roleOpt.value}
            type="button"
            onClick={() =>
              setRoleFilter((prev) => (prev === roleOpt.value ? "ALL" : roleOpt.value))
            }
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
            placeholder="Search by name, email, phone, or role..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All 4 Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Team Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm min-w-[820px]">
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
                        ROLE_BADGE_STYLES[user.role] || "bg-stone-100 text-stone-800 border-stone-200"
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
                    ) : (
                      <span className="text-[#8A8377]">Setup on login</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        user.active
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-stone-100 text-stone-600 border border-stone-200"
                      }`}
                    >
                      {user.active ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </>
                      ) : (
                        <>
                          <Ban className="w-3 h-3" /> Inactive
                        </>
                      )}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(user)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D8CFC0] text-xs font-medium hover:border-[#C8A46B]"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      {!isSelf && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(user)}
                            className="px-3 py-1.5 rounded-full border border-[#D8CFC0] text-xs font-medium hover:border-[#121216]"
                          >
                            {user.active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            title="Remove user"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                          >
                            <Trash2 className="w-3 h-3" /> Remove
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

      {/* Add User Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E6DFD3] w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8A6D3B] font-semibold">
                  Super Admin
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  Add Team User
                </h2>
              </div>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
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
                <label className="block font-medium text-[#5D5850] mb-1">Email Address *</label>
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

              <div>
                <label className="block font-medium text-[#5D5850] mb-1">
                  Temporary Password * (min 6 chars)
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                  placeholder="Enter initial password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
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
                  className="flex-1 py-2.5 rounded-full bg-[#121216] text-white font-semibold hover:bg-[#26262E] disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create User"}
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
                  placeholder="Optional new password"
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
