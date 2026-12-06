"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  Copy,
  Check,
  Download,
  KeyRound,
  Smartphone,
} from "lucide-react";
import { MokshaLogo } from "@/components/MokshaLogo";

type LoginStep = "CREDENTIALS" | "ENROLL" | "RECOVERY_CODES" | "VERIFY";

interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function AdminLoginView() {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>("CREDENTIALS");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualSecret, setManualSecret] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [totpCode, setTotpCode] = useState("");
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }

      setAuthUser(data.user || null);
      setTotpCode("");
      setUseRecoveryCode(false);

      if (data.setupRequired) {
        setQrDataUrl(data.qrDataUrl || "");
        setManualSecret(data.manualSecret || "");
        setStep("ENROLL");
      } else if (data.requiresTotp) {
        setStep("VERIFY");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmSetup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/totp/confirm-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code");
        return;
      }

      setRecoveryCodes(data.recoveryCodes || []);
      setStep("RECOVERY_CODES");
    } catch {
      setError("Network error while confirming 2FA setup.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/totp/verify-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode, useRecoveryCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while verifying 2FA code.");
    } finally {
      setLoading(false);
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
      `Account: ${authUser?.email || email}`,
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

  function resetToCredentials() {
    setStep("CREDENTIALS");
    setError(null);
    setTotpCode("");
    setQrDataUrl("");
    setManualSecret("");
    setUseRecoveryCode(false);
  }

  return (
    <div className="min-h-screen bg-[#121216] text-[#FAF8F5] flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <MokshaLogo variant="light" />
          </div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#C8A46B]">
            Advisor Workspace &amp; Lead CRM
          </p>
        </div>

        {/* STEP 1: EMAIL & PASSWORD */}
        {step === "CREDENTIALS" && (
          <form
            onSubmit={handleLogin}
            className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Lock className="w-4 h-4 text-[#C8A46B]" />
              Advisor Sign In
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs text-[#B7B0A4] mb-1">Advisor / Team Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#121216] border border-[#2E2E38] text-sm text-white focus:outline-none focus:border-[#C8A46B]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#B7B0A4] mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-[#121216] border border-[#2E2E38] text-sm text-white focus:outline-none focus:border-[#C8A46B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9E978B] hover:text-[#E7CFA4] transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition"
            >
              {loading ? "Verifying Credentials..." : "Continue"}
            </button>
          </form>
        )}

        {/* STEP 2A: FIRST-TIME TOTP AUTHENTICATOR SETUP */}
        {step === "ENROLL" && (
          <form
            onSubmit={handleConfirmSetup}
            className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Smartphone className="w-4 h-4 text-[#C8A46B]" />
                Set Up Authenticator App (2FA)
              </div>
              <p className="text-xs text-[#B7B0A4]">
                Welcome <strong className="text-white">{authUser?.name || email}</strong>. Scan this QR code with Google Authenticator, Apple Passwords, 1Password, or Microsoft Authenticator.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {error}
              </div>
            )}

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
                <span>Manual Setup Key (Time-based)</span>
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
              disabled={loading}
              className="w-full py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition"
            >
              {loading ? "Enabling 2FA..." : "Verify & Enable 2FA"}
            </button>

            <button
              type="button"
              onClick={resetToCredentials}
              className="w-full text-center text-xs text-[#9E978B] hover:text-white"
            >
              Use a different account
            </button>
          </form>
        )}

        {/* STEP 2B: SAVE RECOVERY CODES AFTER SETUP */}
        {step === "RECOVERY_CODES" && (
          <div className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                Authenticator 2FA Enabled
              </div>
              <p className="text-xs text-[#B7B0A4]">
                Save these 8 one-time recovery codes in a safe place. Each code can be used once if you lose access to your authenticator device.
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
                {copiedCodes ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#C8A46B]" />}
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
              onClick={() => router.refresh()}
              className="w-full py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition"
            >
              I&apos;ve Saved My Codes — Enter Workspace
            </button>
          </div>
        )}

        {/* STEP 2C: VERIFY EXISTING TOTP */}
        {step === "VERIFY" && (
          <form
            onSubmit={handleVerifyLogin}
            className="bg-[#1C1C22] border border-[#2D2D36] rounded-3xl p-7 space-y-5 shadow-2xl"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-[#C8A46B]" />
                Two-Factor Verification
              </div>
              <p className="text-xs text-[#B7B0A4]">
                Signed in as <strong className="text-white">{authUser?.email || email}</strong>.{" "}
                {useRecoveryCode
                  ? "Enter one of your 8-character recovery backup codes."
                  : "Enter the 6-digit code from your authenticator app."}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs text-[#B7B0A4] mb-1">
                {useRecoveryCode ? "Recovery Backup Code" : "6-Digit Authenticator Code"}
              </label>
              <input
                type="text"
                inputMode={useRecoveryCode ? "text" : "numeric"}
                autoComplete="one-time-code"
                required
                autoFocus
                maxLength={useRecoveryCode ? 12 : 7}
                placeholder={useRecoveryCode ? "XXXX-XXXX" : "000000"}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#121216] border border-[#2E2E38] text-center font-mono text-xl tracking-[0.28em] text-white focus:outline-none focus:border-[#C8A46B]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-[#C8A46B] text-[#121216] text-sm font-semibold hover:bg-[#D5B57D] transition"
            >
              {loading ? "Verifying..." : "Verify & Enter Workspace"}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setUseRecoveryCode((v) => !v);
                  setTotpCode("");
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-[#C8A46B] hover:underline"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {useRecoveryCode ? "Use Authenticator App" : "Use Recovery Code"}
              </button>
              <button
                type="button"
                onClick={resetToCredentials}
                className="text-[#9E978B] hover:text-white"
              >
                Switch Account
              </button>
            </div>
          </form>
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
