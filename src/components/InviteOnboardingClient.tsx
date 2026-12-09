"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { MokshaLogo } from "@/components/MokshaLogo";
import { useToast } from "@/components/ToastProvider";
import { formatRoleLabel, getDefaultWorkspaceRoute } from "@/lib/roles";

type InviteStep = "LOADING" | "ERROR" | "SET_PASSWORD" | "ENROLL" | "RECOVERY_CODES";

interface InvitedUserInfo {
  name: string;
  email: string;
  role: string;
}

export function InviteOnboardingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const token = (searchParams.get("token") || "").trim();

  const [step, setStep] = useState<InviteStep>(token ? "LOADING" : "ERROR");
  const [errorMessage, setErrorMessage] = useState(
    token ? "" : "No invitation token was found in this link."
  );
  const [userInfo, setUserInfo] = useState<InvitedUserInfo | null>(null);

  // Step 1: Password state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Step 2: 2FA Enroll state
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualSecret, setManualSecret] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [totpCode, setTotpCode] = useState("");

  // Step 3: Recovery codes
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    async function verifyInvite() {
      try {
        const res = await fetch(
          `/api/auth/invite?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.valid) {
          setStep("ERROR");
          setErrorMessage(
            data.error || "This invitation link is invalid or has expired."
          );
          return;
        }
        setUserInfo(data.user);
        setStep("SET_PASSWORD");
      } catch {
        if (!cancelled) {
          setStep("ERROR");
          setErrorMessage("Unable to verify invitation right now.");
        }
      }
    }

    verifyInvite();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password too short", "Use at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match", "Please re-enter the same password.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/invite/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Activation failed", data.error || "Unable to save password.");
        return;
      }

      if (data.nextStep === "ENROLL") {
        setQrDataUrl(data.qrDataUrl || "");
        setManualSecret(data.manualSecret || "");
        setStep("ENROLL");
        toast.success("Password saved", "Now register your 2FA authenticator app.");
      } else {
        toast.success("Account activated");
        router.replace(getDefaultWorkspaceRoute(data.user?.role || userInfo?.role || ""));
        router.refresh();
      }
    } catch {
      toast.error("Network error", "Unable to save password right now.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmTotp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/totp/confirm-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(
          "Verification failed",
          data.error || "Invalid 6-digit authenticator code."
        );
        return;
      }

      setRecoveryCodes(data.recoveryCodes || []);
      setStep("RECOVERY_CODES");
      toast.success("Authenticator 2FA enabled");
    } catch {
      toast.error("Network error", "Unable to confirm 2FA setup.");
    } finally {
      setBusy(false);
    }
  }

  function handleCopySecret() {
    if (!manualSecret) return;
    navigator.clipboard.writeText(manualSecret.replace(/\s+/g, ""));
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  }

  function handleCopyRecoveryCodes() {
    navigator.clipboard.writeText(recoveryCodes.join("\n"));
    setCopiedCodes(true);
    setTimeout(() => setCopiedCodes(false), 2000);
  }

  function handleDownloadRecoveryCodes() {
    const text = [
      "Moksha Realty — Workspace 2FA Recovery Codes",
      `Account: ${userInfo?.email || ""}`,
      `Generated: ${new Date().toISOString()}`,
      "",
      "Keep these one-time codes in a safe place:",
      ...recoveryCodes.map((c, i) => `${i + 1}. ${c}`),
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "moksha-realty-2fa-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeStepNumber =
    step === "SET_PASSWORD" ? 1 : step === "ENROLL" ? 2 : step === "RECOVERY_CODES" ? 3 : 0;

  return (
    <div className="min-h-screen bg-[#121216] text-[#FAF8F5] flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <MokshaLogo variant="light" />
          </div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C8A46B]">
            Team Account Activation
          </p>
        </div>

        {/* 3-Step Onboarding Indicator */}
        {activeStepNumber > 0 && (
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            {[
              { num: 1, label: "Set Password" },
              { num: 2, label: "2FA Setup" },
              { num: 3, label: "Dashboard" },
            ].map((item) => {
              const done = activeStepNumber > item.num;
              const current = activeStepNumber === item.num;
              return (
                <div
                  key={item.num}
                  className={`rounded-xl px-2.5 py-2 border text-center font-medium transition ${
                    current
                      ? "bg-[#1C1C22] border-[#C8A46B] text-[#E7CFA4]"
                      : done
                        ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
                        : "bg-[#17171C] border-[#292932] text-[#7D776D]"
                  }`}
                >
                  {item.num}. {item.label}
                </div>
              );
            })}
          </div>
        )}

        {step === "LOADING" && (
          <div className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-8 text-center space-y-3 shadow-2xl">
            <p className="text-sm text-[#D8D2C8]">Verifying your invitation link...</p>
          </div>
        )}

        {step === "ERROR" && (
          <div className="bg-[#1C1C22] border border-rose-500/30 rounded-3xl p-7 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h1 className="text-base font-semibold text-white">
                  Invitation Unavailable
                </h1>
                <p className="text-xs text-[#B7B0A4] leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            <Link
              href="/app/login"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#D5B57D]"
            >
              Go to Workspace Sign In
            </Link>
          </div>
        )}

        {/* STEP 1: SET PASSWORD */}
        {step === "SET_PASSWORD" && userInfo && (
          <form
            onSubmit={handleSetPassword}
            className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <KeyRound className="w-4 h-4 text-[#C8A46B]" />
                Create Your Password
              </div>
              <p className="text-xs text-[#B7B0A4]">
                Welcome <strong className="text-white">{userInfo.name}</strong> (
                {formatRoleLabel(userInfo.role)}). Set a strong password for your workspace login.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#121216] border border-[#2E2E38] flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#C8A46B] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#9E978B]">
                  Account Email
                </p>
                <p className="text-xs font-medium text-white truncate">{userInfo.email}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#B7B0A4] mb-1">
                New Password (min 8 characters)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-[#121216] border border-[#2E2E38] text-sm text-white focus:outline-none focus:border-[#C8A46B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9E978B] hover:text-[#E7CFA4]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#B7B0A4] mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-[#121216] border border-[#2E2E38] text-sm text-white focus:outline-none focus:border-[#C8A46B]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9E978B] hover:text-[#E7CFA4]"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition disabled:opacity-50"
            >
              {busy ? "Saving Password..." : "Save Password & Continue to 2FA"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* STEP 2: REGISTER AUTHENTICATOR (2FA) */}
        {step === "ENROLL" && (
          <form
            onSubmit={handleConfirmTotp}
            className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Smartphone className="w-4 h-4 text-[#C8A46B]" />
                Register Authenticator App (2FA)
              </div>
              <p className="text-xs text-[#B7B0A4]">
                Scan this QR code in Google Authenticator, Apple Passwords, 1Password, or Microsoft Authenticator.
              </p>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="Authenticator TOTP QR Code"
                  width={200}
                  height={200}
                  className="rounded-lg"
                />
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#121216] border border-[#2E2E38] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#9E978B]">
                <span>Manual Setup Key</span>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  className="inline-flex items-center gap-1 text-[#C8A46B] hover:underline"
                >
                  {copiedSecret ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedSecret ? "Copied" : "Copy Key"}
                </button>
              </div>
              <p className="font-mono text-xs text-white break-all tracking-wider">
                {manualSecret}
              </p>
            </div>

            <div>
              <label className="block text-xs text-[#B7B0A4] mb-1">
                Enter 6-Digit Code from Authenticator
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={7}
                autoFocus
                placeholder="000000"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#121216] border border-[#2E2E38] text-center font-mono text-xl tracking-[0.35em] text-white focus:outline-none focus:border-[#C8A46B]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition disabled:opacity-50"
            >
              {busy ? "Verifying..." : "Enable 2FA & Activate Account"}
            </button>
          </form>
        )}

        {/* STEP 3: RECOVERY CODES -> DASHBOARD */}
        {step === "RECOVERY_CODES" && (
          <div className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                Account Activated &amp; 2FA Enabled
              </div>
              <p className="text-xs text-[#B7B0A4]">
                Save these 8 one-time recovery codes in a safe place. Each code works once if you lose access to your authenticator device.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl bg-[#121216] border border-[#2E2E38]">
              {recoveryCodes.map((code) => (
                <div
                  key={code}
                  className="font-mono text-xs text-center py-1.5 px-2 rounded-lg bg-[#1C1C22] text-[#E7CFA4] border border-[#2C2C35]"
                >
                  {code}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyRecoveryCodes}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[#2E2E38] bg-[#121216] text-xs font-semibold text-white hover:border-[#C8A46B]"
              >
                {copiedCodes ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#C8A46B]" />
                )}
                {copiedCodes ? "Copied" : "Copy Codes"}
              </button>
              <button
                type="button"
                onClick={handleDownloadRecoveryCodes}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-[#2E2E38] bg-[#121216] text-xs font-semibold text-white hover:border-[#C8A46B]"
              >
                <Download className="w-3.5 h-3.5 text-[#C8A46B]" />
                Download .txt
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                router.replace(getDefaultWorkspaceRoute(userInfo?.role || ""));
                router.refresh();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition"
            >
              Go to Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#B7B0A4] hover:text-[#C8A46B]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
