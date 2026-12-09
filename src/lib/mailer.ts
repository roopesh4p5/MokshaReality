import crypto from "node:crypto";
import nodemailer from "nodemailer";
import type { NextRequest } from "next/server";
import { BRAND } from "./constants";
import { loadEnvFiles } from "./db-adapter.mjs";

const INVITE_TTL_MS = 1000 * 60 * 60 * 48; // 48 hours

export function hashInviteToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateInviteToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashInviteToken(rawToken),
    expiresAt: new Date(Date.now() + INVITE_TTL_MS),
  };
}

function getRuntimeEnv() {
  return process.env.NODE_ENV === "production"
    ? process.env
    : {
        ...process.env,
        ...loadEnvFiles({ mode: "development", baseEnv: {} }),
      };
}

export function resolveRequestBaseUrl(req: NextRequest): string {
  const env = getRuntimeEnv();
  const configuredAppUrl = (env.APP_URL || env.INVITE_BASE_URL || "").trim();
  if (configuredAppUrl) {
    return configuredAppUrl.replace(/\/$/, "");
  }

  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/$/, "");
  }
  const host = req.headers.get("host");
  if (host) {
    const proto = host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
    return `${proto}://${host}`.replace(/\/$/, "");
  }
  if (req.nextUrl?.origin) {
    return req.nextUrl.origin.replace(/\/$/, "");
  }
  return "https://moksha-realty.vercel.app";
}

function getSmtpConfig() {
  // In local dev, read `.env*` from disk so SMTP edits apply immediately without restarting `next dev`.
  const env = getRuntimeEnv();

  const host = (env.SMTP_HOST || "").trim();
  const port = Number(env.SMTP_PORT || "587") || 587;
  const secureEnv = (env.SMTP_SECURE || "").trim().toLowerCase();
  const secure = secureEnv === "true" || port === 465;
  const user = (env.SMTP_USER || "").trim();
  const pass = (env.SMTP_PASS || "").trim();
  const fromEmail = (env.SMTP_FROM_EMAIL || user || "moksharealty.in@gmail.com").trim();
  const fromName = (env.SMTP_FROM_NAME || BRAND.name).trim();

  return { host, port, secure, user, pass, fromEmail, fromName };
}

export function isSmtpConfigured(): boolean {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendTeamInviteEmail(params: {
  toEmail: string;
  toName: string;
  roleLabel: string;
  invitedByName: string;
  inviteUrl: string;
}): Promise<{ sent: true } | { sent: false; error: string }> {
  const cfg = getSmtpConfig();

  if (!cfg.host || !cfg.user || !cfg.pass) {
    return {
      sent: false,
      error: "SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured.",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });

    const safeName = escapeHtml(params.toName);
    const safeEmail = escapeHtml(params.toEmail);
    const safeRole = escapeHtml(params.roleLabel);
    const safeInviter = escapeHtml(params.invitedByName);
    const safeUrl = escapeHtml(params.inviteUrl);

    const subject = `You're invited to ${BRAND.name} Workspace — Set Your Password & 2FA`;

    const text = [
      `Hello ${params.toName},`,
      "",
      `You are invited to join the ${BRAND.name} Advisor Workspace as ${params.roleLabel}.`,
      "",
      "To activate your account, open the link below to:",
      "1. Set your personal password",
      "2. Register your 2FA Authenticator app",
      "3. Enter your dashboard",
      "",
      params.inviteUrl,
      "",
      "This invitation link expires in 48 hours.",
      "",
      "Account Details:",
      `Name: ${params.toName}`,
      `Login Email: ${params.toEmail}`,
      `Assigned Role: ${params.roleLabel}`,
      `Invited By: ${params.invitedByName}`,
      "",
      "If you did not expect this email, you can safely ignore it.",
      "",
      `— ${BRAND.name}`,
    ].join("\n");

    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#FAF8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1A1A1F;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E6DFD3;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#121216;padding:28px 32px;border-bottom:3px solid #C8A46B;">
              <div style="font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:#C8A46B;font-weight:700;">
                ${escapeHtml(BRAND.name)} · Advisor Workspace
              </div>
              <h1 style="margin:8px 0 0;font-size:22px;font-weight:600;color:#FAF8F5;">
                Welcome to the Team, ${safeName}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:14px;line-height:1.6;color:#3D3A35;">
              <p style="margin:0 0 16px;">
                You are invited to join the <strong>${escapeHtml(BRAND.name)}</strong> workspace with the role <strong>${safeRole}</strong>.
              </p>
              <p style="margin:0 0 20px;">
                Click the button below to set your password, register your 2FA Authenticator app, and access your dashboard:
              </p>
              <div style="text-align:center;margin:24px 0;">
                <a href="${safeUrl}" style="display:inline-block;background:#121216;color:#FAF8F5;text-decoration:none;font-weight:600;font-size:14px;padding:13px 28px;border-radius:999px;border:1px solid #C8A46B;">
                  Set Password &amp; Activate Account
                </a>
              </div>
              <p style="margin:20px 0 8px;font-size:12px;color:#6E685F;">
                Or copy and paste this link into your browser (valid for 48 hours):
              </p>
              <p style="margin:0 0 22px;font-size:12px;word-break:break-all;color:#8A6D3B;">
                <a href="${safeUrl}" style="color:#8A6D3B;">${safeUrl}</a>
              </p>
              <div style="background:#FAF8F5;border:1px solid #E6DFD3;border-radius:12px;padding:14px 16px;margin:0 0 20px;font-size:13px;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8A6D3B;font-weight:700;margin-bottom:6px;">
                  Account Details
                </div>
                <div><span style="color:#6E685F;">Name:</span> <strong>${safeName}</strong></div>
                <div style="margin-top:4px;"><span style="color:#6E685F;">Login Email:</span> <strong>${safeEmail}</strong></div>
                <div style="margin-top:4px;"><span style="color:#6E685F;">Assigned Role:</span> <strong>${safeRole}</strong></div>
                <div style="margin-top:4px;"><span style="color:#6E685F;">Invited By:</span> <strong>${safeInviter}</strong></div>
              </div>
              <p style="margin:0;font-size:12px;color:#8A8377;border-top:1px solid #EFE9DF;padding-top:16px;">
                This is an automated message from ${escapeHtml(BRAND.name)}. Please do not reply to this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    await transporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
      to: params.toEmail,
      subject,
      text,
      html,
    });

    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to send email via SMTP.";
    console.error("[mailer] Team invite email failed:", msg);
    return { sent: false, error: msg };
  }
}
