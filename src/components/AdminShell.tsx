"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  CalendarClock,
  ClipboardCheck,
  FileSpreadsheet,
  ShieldCheck,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { MokshaLogo } from "./MokshaLogo";
import { SessionPayload } from "@/lib/auth";

export function AdminShell({
  session,
  children,
}: {
  session: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { label: "Dashboard", href: "/app/admin", icon: LayoutDashboard },
    { label: "Projects CMS", href: "/app/admin/projects", icon: Building2 },
    { label: "Bulk Excel Upload", href: "/app/admin/projects/bulk-upload", icon: FileSpreadsheet },
    { label: "Lead CRM", href: "/app/admin/leads", icon: Users },
    { label: "Site Visits", href: "/app/admin/visits", icon: CalendarClock },
    { label: "Owner Submissions", href: "/app/admin/submissions", icon: ClipboardCheck },
    { label: "Security & 2FA", href: "/app/admin/security", icon: ShieldCheck },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/app/admin");
    router.refresh();
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#F5F2EC] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:h-screen lg:overflow-y-auto bg-[#121216] text-[#FAF8F5] border-b lg:border-b-0 lg:border-r border-[#2A2A32] p-5 flex flex-col justify-between gap-6 shrink-0 overflow-hidden">
        <div className="space-y-6">
          <MokshaLogo variant="light" compact />

          <div className="p-3 rounded-xl bg-[#1C1C22] border border-[#2C2C35] text-xs space-y-0.5">
            <p className="font-semibold text-white">{session.name}</p>
            <p className="text-[#C8A46B] text-[10px] uppercase tracking-wider font-semibold">
              {session.role.replace("_", " ")}
            </p>
          </div>

          <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/app/admin" || item.href === "/app/admin/projects"
                  ? pathname === item.href
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? "bg-[#C8A46B] text-[#121216] font-semibold"
                      : "text-[#CFC9BE] hover:bg-[#1E1E25]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[#26262E]">
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#2E2E38] text-xs text-[#D7D1C7] hover:border-[#C8A46B]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#1C1C22] text-xs text-rose-300 hover:bg-rose-950/40"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 lg:h-screen lg:overflow-y-auto p-5 sm:p-8 overflow-x-hidden">{children}</div>
    </div>
  );
}
