import type { TeamUserRow } from "./user-status";

export const TEAM_USER_DB_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  active: true,
  passwordHash: true,
  totpEnabled: true,
  inviteSentAt: true,
  inviteExpiresAt: true,
  inviteEmailError: true,
  passwordSetAt: true,
  createdAt: true,
  _count: {
    select: {
      assignedLeads: true,
      siteVisits: true,
      addedLeads: true,
    },
  },
} as const;

export interface RawTeamUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  active: boolean;
  passwordHash: string;
  totpEnabled: boolean;
  inviteSentAt: Date | null;
  inviteExpiresAt: Date | null;
  inviteEmailError: string | null;
  passwordSetAt: Date | null;
  createdAt: Date;
  _count: {
    assignedLeads: number;
    siteVisits: number;
    addedLeads: number;
  };
}

export function serializeTeamUser(user: RawTeamUserRecord): TeamUserRow {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    active: user.active,
    hasPassword: Boolean(user.passwordHash),
    totpEnabled: user.totpEnabled,
    inviteSentAt: user.inviteSentAt ? user.inviteSentAt.toISOString() : null,
    inviteExpiresAt: user.inviteExpiresAt ? user.inviteExpiresAt.toISOString() : null,
    inviteEmailError: user.inviteEmailError,
    passwordSetAt: user.passwordSetAt ? user.passwordSetAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    _count: user._count,
  };
}
