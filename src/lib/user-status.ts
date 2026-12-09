export type UserOnboardingStatus =
  | "ACTIVE"
  | "PENDING_2FA"
  | "INVITE_SENT"
  | "INVITE_EXPIRED"
  | "INVITE_FAILED"
  | "INACTIVE";

export interface TeamUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  active: boolean;
  hasPassword: boolean;
  totpEnabled: boolean;
  inviteSentAt: string | null;
  inviteExpiresAt: string | null;
  inviteEmailError: string | null;
  passwordSetAt: string | null;
  createdAt: string;
  _count: {
    assignedLeads: number;
    siteVisits: number;
    addedLeads: number;
  };
}

export function deriveUserOnboardingStatus(user: {
  active: boolean;
  hasPassword: boolean;
  totpEnabled: boolean;
  inviteSentAt: string | Date | null;
  inviteExpiresAt: string | Date | null;
  inviteEmailError: string | null;
}): UserOnboardingStatus {
  if (!user.active) {
    return "INACTIVE";
  }
  if (!user.hasPassword) {
    if (user.inviteEmailError || !user.inviteSentAt) {
      return "INVITE_FAILED";
    }
    if (user.inviteExpiresAt && new Date(user.inviteExpiresAt).getTime() < Date.now()) {
      return "INVITE_EXPIRED";
    }
    return "INVITE_SENT";
  }
  if (!user.totpEnabled) {
    return "PENDING_2FA";
  }
  return "ACTIVE";
}

export const ONBOARDING_STATUS_META: Record<
  UserOnboardingStatus,
  { label: string; badgeClass: string; hint: string }
> = {
  ACTIVE: {
    label: "Active",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    hint: "Password set & 2FA active",
  },
  PENDING_2FA: {
    label: "Pending 2FA",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    hint: "Password set, authenticator setup pending",
  },
  INVITE_SENT: {
    label: "Email Sent",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    hint: "Invite sent, awaiting password & 2FA setup",
  },
  INVITE_EXPIRED: {
    label: "Invite Expired",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
    hint: "Invite link expired — resend invite",
  },
  INVITE_FAILED: {
    label: "Pending Email",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    hint: "Invite email not sent — check SMTP or resend",
  },
  INACTIVE: {
    label: "Inactive",
    badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
    hint: "Account disabled",
  },
};
