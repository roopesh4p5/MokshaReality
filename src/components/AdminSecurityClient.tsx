"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Smartphone,
  RefreshCw,
  KeyRound,
  Copy,
  Check,
  Download,
  Users,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import { useDialog } from "./DialogProvider";

export interface TeamUserSecurityRow {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  totpEnabled: boolean;
  totpVerifiedAt: string | null;
  remainingRecoveryCodesCount: number;
}

export function AdminSecurityClient({
  currentUser,
  canManageTeam,
  initialTeamUsers,
}: {
  currentUser: TeamUserSecurityRow;
  canManageTeam: boolean;
  initialTeamUsers: TeamUserSecurityRow[];
}) {
  const dialog = useDialog();
  const [me, setMe] = useState(currentUser);
  const [teamUsers, setTeamUsers] = useState(initialTeamUsers);

  // Rotate / setup state
  const [rotatePassword, setRotatePassword] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualSecret, setManualSecret] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Recovery regeneration state
  const [regenCode, setRegenCode] = useState("");
  const [newRecoveryCodes, setNewRecoveryCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleStartRotate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/totp/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "START_ENROLL_OR_ROTATE",
          password: rotatePassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to start authenticator setup.");
        return;
      }
      setQrDataUrl(data.qrDataUrl || "");
      setManualSecret(data.manualSecret || "");
      setVerifyCode("");
      setRotatePassword("");
    } catch {
      setError("Network error while generating QR code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmRotate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/totp/confirm-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code.");
        return;
      }

      setQrDataUrl("");
      setManualSecret("");
      setVerifyCode("");
      setNewRecoveryCodes(data.recoveryCodes || []);
      const nowIso = new Date().toISOString();
      setMe((prev) => ({
        ...prev,
        totpEnabled: true,
        totpVerifiedAt: nowIso,
        remainingRecoveryCodesCount: (data.recoveryCodes || []).length,
      }));
      setTeamUsers((prev) =>
        prev.map((u) =>
          u.id === me.id
            ? {
                ...u,
                totpEnabled: true,
                totpVerifiedAt: nowIso,
                remainingRecoveryCodesCount: (data.recoveryCodes || []).length,
              }
            : u
        )
      );
      setMessage("Authenticator app updated and verified! Save your new recovery codes below.");
    } catch {
      setError("Network error while verifying code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerateCodes(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/totp/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REGENERATE_RECOVERY_CODES",
          code: regenCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to regenerate recovery codes.");
        return;
      }
      setRegenCode("");
      setNewRecoveryCodes(data.recoveryCodes || []);
      setMe((prev) => ({
        ...prev,
        remainingRecoveryCodesCount: (data.recoveryCodes || []).length,
      }));
      setTeamUsers((prev) =>
        prev.map((u) =>
          u.id === me.id
            ? { ...u, remainingRecoveryCodesCount: (data.recoveryCodes || []).length }
            : u
        )
      );
      setMessage("Generated 8 fresh recovery backup codes.");
    } catch {
      setError("Network error while regenerating recovery codes.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminResetUser(user: TeamUserSecurityRow) {
    const confirmed = await dialog.confirm({
      title: "Reset Authenticator 2FA?",
      message: `Reset Authenticator TOTP for ${user.name} (${user.email})?`,
      note: "They will be required to scan a new QR code on their next sign in.",
      confirmLabel: "Reset 2FA",
      cancelLabel: "Cancel",
      tone: "warning",
    });
    if (!confirmed) return;

    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/totp/users/${user.id}/reset`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset user 2FA.");
        return;
      }

      setTeamUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, totpEnabled: false, totpVerifiedAt: null, remainingRecoveryCodesCount: 0 }
            : u
        )
      );
      if (user.id === me.id) {
        setMe((prev) => ({
          ...prev,
          totpEnabled: false,
          totpVerifiedAt: null,
          remainingRecoveryCodesCount: 0,
        }));
      }
      setMessage(`Reset Authenticator 2FA for ${user.email}. They will re-enroll at next sign in.`);
    } catch {
      setError("Network error while resetting user 2FA.");
    } finally {
      setBusy(false);
    }
  }

  function downloadCodes() {
    const content = [
      "Moksha Realty — 2FA Recovery Backup Codes",
      `Account: ${me.email}`,
      `Generated: ${new Date().toISOString()}`,
      "",
      ...newRecoveryCodes.map((c, idx) => `${idx + 1}. ${c}`),
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `moksha-2fa-recovery-${me.email.split("@")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
          Workspace Security
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
          Authenticator 2FA (TOTP) Settings
        </h1>
        <p className="text-sm text-[#5D5850] mt-1">
          Every Moksha Realty team account uses Time-based One-Time Passwords (TOTP) with Google Authenticator, Apple Passwords, or 1Password.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-700" />
          <span>{message}</span>
        </div>
      )}

      {/* Newly Generated Recovery Codes */}
      {newRecoveryCodes.length > 0 && (
        <div className="bg-[#121216] text-[#FAF8F5] rounded-3xl p-6 space-y-4 border border-[#C8A46B]/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#E7CFA4]">
                Save Your One-Time Recovery Codes
              </h2>
              <p className="text-xs text-[#CFC9BE]">
                These codes are displayed only once. Store them safely in case you switch or lose your phone.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(newRecoveryCodes.join("\n"));
                  setCopiedCodes(true);
                  setTimeout(() => setCopiedCodes(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1C1C22] border border-[#2E2E38] text-xs font-semibold"
              >
                {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#C8A46B]" />}
                {copiedCodes ? "Copied" : "Copy All"}
              </button>
              <button
                type="button"
                onClick={downloadCodes}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Download .txt
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {newRecoveryCodes.map((code) => (
              <div
                key={code}
                className="py-2 px-3 rounded-xl bg-[#1C1C22] border border-[#2C2C35] font-mono text-xs text-center text-[#E7CFA4]"
              >
                {code}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personal TOTP Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Authenticator Setup / Rotation */}
        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#8A6D3B]" />
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  Your Authenticator App
                </h2>
              </div>
              <p className="text-xs text-[#5D5850]">
                Account: <strong className="text-[#141418]">{me.email}</strong>
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                me.totpEnabled
                  ? "bg-emerald-100 text-emerald-900"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {me.totpEnabled ? "2FA Active" : "Not Configured"}
            </span>
          </div>

          {me.totpEnabled && me.totpVerifiedAt && (
            <p className="text-xs text-[#6E685F]">
              Verified on {new Date(me.totpVerifiedAt).toLocaleString("en-IN")} ·{" "}
              <strong className="text-[#141418]">{me.remainingRecoveryCodesCount}</strong> backup
              recovery code{me.remainingRecoveryCodesCount === 1 ? "" : "s"} remaining.
            </p>
          )}

          {!qrDataUrl ? (
            <form onSubmit={handleStartRotate} className="space-y-3 pt-2 border-t border-[#F0EAE0]">
              <p className="text-xs text-[#5D5850]">
                {me.totpEnabled
                  ? "Moving to a new phone? Confirm your password to generate a new authenticator QR code."
                  : "Set up your authenticator app now."}
              </p>
              {me.totpEnabled && (
                <div>
                  <label className="block text-xs font-medium text-[#5D5850] mb-1">
                    Current Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={rotatePassword}
                    onChange={(e) => setRotatePassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E]"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C8A46B] ${busy ? "animate-spin" : ""}`} />
                {me.totpEnabled ? "Rotate Authenticator QR" : "Generate Authenticator QR"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmRotate} className="space-y-4 pt-2 border-t border-[#F0EAE0]">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3]">
                <div className="p-2 rounded-xl bg-white border border-[#E6DFD3] shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrDataUrl} alt="TOTP QR Code" width={160} height={160} />
                </div>
                <div className="space-y-2 text-xs">
                  <p className="font-semibold text-[#141418]">
                    Scan with your Authenticator app
                  </p>
                  <p className="text-[#5D5850]">
                    Or enter this key manually:
                  </p>
                  <div className="p-2 rounded-lg bg-white border border-[#E2DAD0] font-mono text-[11px] break-all">
                    {manualSecret}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(manualSecret.replace(/\s+/g, ""));
                      setCopiedSecret(true);
                      setTimeout(() => setCopiedSecret(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 text-[#8A6D3B] font-semibold hover:underline"
                  >
                    {copiedSecret ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedSecret ? "Copied Key" : "Copy Key"}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5D5850] mb-1">
                  Enter 6-Digit Verification Code *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={7}
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] font-mono text-lg tracking-[0.3em] text-center"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold"
                >
                  Confirm &amp; Save Authenticator
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQrDataUrl("");
                    setManualSecret("");
                  }}
                  className="px-4 py-2.5 rounded-full border border-[#D8CFC0] text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Card 2: Recovery Backup Codes */}
        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#8A6D3B]" />
            <h2 className="font-display text-2xl font-semibold text-[#141418]">
              Recovery Backup Codes
            </h2>
          </div>
          <p className="text-xs text-[#5D5850]">
            You currently have{" "}
            <strong className="text-[#141418]">{me.remainingRecoveryCodesCount}</strong> unused
            recovery code{me.remainingRecoveryCodesCount === 1 ? "" : "s"}. Generating new codes invalidates any previous unused codes.
          </p>

          <form onSubmit={handleRegenerateCodes} className="space-y-3 pt-2 border-t border-[#F0EAE0]">
            <div>
              <label className="block text-xs font-medium text-[#5D5850] mb-1">
                Confirm with Current 6-Digit Authenticator Code *
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={7}
                disabled={!me.totpEnabled}
                placeholder="000000"
                value={regenCode}
                onChange={(e) => setRegenCode(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] font-mono text-lg tracking-[0.3em] text-center disabled:opacity-50"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !me.totpEnabled}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D8CFC0] bg-white text-[#141418] text-xs font-semibold hover:border-[#C8A46B] disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#8A6D3B]" />
              Regenerate 8 Recovery Codes
            </button>
          </form>
        </div>
      </div>

      {/* Team 2FA Directory (Super Admin / Admin only) */}
      {canManageTeam && (
        <div className="bg-white border border-[#E6DFD3] rounded-3xl overflow-hidden shadow-sm">
          <div className="p-5 sm:p-6 border-b border-[#EFE9DF] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#8A6D3B]" />
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  Team Authenticator (2FA) Status ({teamUsers.length})
                </h2>
                <p className="text-xs text-[#5D5850]">
                  All users automatically set up TOTP on sign in. Reset a user&apos;s 2FA here if they lose their phone.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm min-w-[700px]">
              <thead className="bg-[#FAF8F5] border-b border-[#E6DFD3] text-[11px] uppercase tracking-wider text-[#6E685F]">
                <tr>
                  <th className="p-4">Team Member</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">2FA Status</th>
                  <th className="p-4">Backup Codes</th>
                  <th className="p-4 text-right">Admin Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9DF]">
                {teamUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="p-4">
                      <p className="font-semibold text-[#141418]">{u.name}</p>
                      <p className="text-xs text-[#6E685F]">{u.email}</p>
                    </td>
                    <td className="p-4 text-xs font-semibold text-[#8A6D3B]">
                      {u.role.replace(/_/g, " ")}
                    </td>
                    <td className="p-4">
                      {u.totpEnabled ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          2FA Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-semibold">
                          Setup on Next Login
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-xs text-[#5D5850]">
                      {u.totpEnabled ? `${u.remainingRecoveryCodesCount} left` : "—"}
                    </td>
                    <td className="p-4 text-right">
                      {u.totpEnabled ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleAdminResetUser(u)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6DFD3] text-xs font-semibold text-[#5D5850] hover:border-rose-300 hover:text-rose-700"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset 2FA
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#8A8377]">Pending enrollment</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
