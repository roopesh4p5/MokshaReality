export type CanonicalRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "DIGITAL_MARKETING"
  | "SALES_EXECUTIVE";

export type UserRole =
  | CanonicalRole
  | "SALES_MANAGER"
  | "CONTENT_MANAGER";

export const TEAM_ROLE_OPTIONS: {
  value: CanonicalRole;
  label: string;
  description: string;
}[] = [
  {
    value: "SUPER_ADMIN",
    label: "Super Admin",
    description: "Full access including adding, editing, and removing team users.",
  },
  {
    value: "ADMIN",
    label: "Admin",
    description: "Manage projects, leads, lead assignment, site visits, and approvals.",
  },
  {
    value: "DIGITAL_MARKETING",
    label: "Digital Marketing",
    description: "Add client leads with location, project interest, and campaign source.",
  },
  {
    value: "SALES_EXECUTIVE",
    label: "Sales Executive / Telecaller",
    description: "Access only assigned leads and assigned site visits, log calls & follow-ups.",
  },
];

export function isValidTeamRole(role: string): role is CanonicalRole {
  return (
    role === "SUPER_ADMIN" ||
    role === "ADMIN" ||
    role === "DIGITAL_MARKETING" ||
    role === "SALES_EXECUTIVE"
  );
}

export function formatRoleLabel(role: string): string {
  const match = TEAM_ROLE_OPTIONS.find((opt) => opt.value === role);
  if (match) return match.label;
  return role.replace(/_/g, " ");
}

export function canManageUsers(role: UserRole): boolean {
  return role === "SUPER_ADMIN";
}

export function canManageTeamSecurity(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export function canAssignLeads(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export function canCreateLeadsInCrm(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN" || role === "DIGITAL_MARKETING";
}

export function isSalesExecutiveRole(role: UserRole): boolean {
  return role === "SALES_EXECUTIVE";
}

export function getDefaultWorkspaceRoute(role: UserRole | string): string {
  if (role === "SALES_EXECUTIVE" || role === "SALES_MANAGER") {
    return "/app/admin/leads";
  }
  return "/app/admin";
}

export function canAccessModule(
  role: UserRole,
  module: "projects" | "leads" | "users" | "visits" | "security"
): boolean {
  if (module === "security") return true;
  if (module === "users") return role === "SUPER_ADMIN";
  if (role === "SUPER_ADMIN") return true;
  if (role === "ADMIN") return true;
  if (role === "DIGITAL_MARKETING") return module === "leads";
  if (role === "SALES_EXECUTIVE") return module === "leads" || module === "visits";
  if (role === "SALES_MANAGER") return module === "leads" || module === "visits";
  if (role === "CONTENT_MANAGER") return module === "projects";
  return false;
}
