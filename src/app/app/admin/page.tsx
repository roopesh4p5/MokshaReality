import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  Users,
  CalendarClock,
  CheckCircle2,
  Clock,
  ClipboardCheck,
  Flame,
} from "lucide-react";
import {
  canAccessModule,
  getAdminSession,
  isSalesExecutiveRole,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/AdminShell";
import { AdminLoginView } from "@/components/AdminLoginView";
import { LEAD_STAGES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const session = await getAdminSession();
  if (!session) {
    return <AdminLoginView />;
  }

  // Sales Executives / Telecallers only access Lead CRM (assigned) & Site Visits (assigned).
  if (isSalesExecutiveRole(session.role)) {
    redirect("/app/admin/leads");
  }

  const canProjects = canAccessModule(session.role, "projects");
  const canVisits = canAccessModule(session.role, "visits");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const followUpCutoff = new Date(startOfToday.getTime() + 86400000 * 3);

  const [
    totalProjects,
    activeProjects,
    upcomingProjects,
    totalProperties,
    pendingSubmissions,
    totalLeads,
    newLeadsToday,
    hotLeads,
    followUpsDue,
    scheduledVisits,
    convertedLeads,
    lostLeads,
    recentLeads,
    upcomingVisits,
  ] = await Promise.all([
    canProjects ? prisma.project.count() : Promise.resolve(0),
    canProjects ? prisma.project.count({ where: { publishStatus: "PUBLISHED" } }) : Promise.resolve(0),
    canProjects
      ? prisma.project.count({
          where: { status: { in: ["PRE_LAUNCH", "NEW_LAUNCH"] }, publishStatus: "PUBLISHED" },
        })
      : Promise.resolve(0),
    canProjects ? prisma.property.count({ where: { publishStatus: "PUBLISHED" } }) : Promise.resolve(0),
    canProjects ? prisma.ownerSubmission.count({ where: { status: "PENDING_REVIEW" } }) : Promise.resolve(0),
    prisma.lead.count(),
    prisma.lead.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.lead.count({ where: { leadTemperature: "HOT", status: { notIn: ["CONVERTED", "LOST_ON_HOLD"] } } }),
    prisma.lead.count({
      where: {
        nextFollowUp: { lte: followUpCutoff },
        status: { notIn: ["CONVERTED", "LOST_ON_HOLD"] },
      },
    }),
    canVisits ? prisma.siteVisit.count({ where: { status: "SCHEDULED" } }) : Promise.resolve(0),
    prisma.lead.count({ where: { status: "CONVERTED" } }),
    prisma.lead.count({ where: { status: "LOST_ON_HOLD" } }),
    prisma.lead.findMany({
      include: { assignedTo: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    canVisits
      ? prisma.siteVisit.findMany({
          where: { status: "SCHEDULED" },
          orderBy: { scheduledAt: "asc" },
          take: 5,
        })
      : Promise.resolve([]),
  ]);

  const kpis = [
    ...(canProjects
      ? [
          { label: "Active Projects", value: `${activeProjects} / ${totalProjects}`, icon: Building2 },
          { label: "Pre & New Launches", value: upcomingProjects, icon: Clock },
          { label: "Resale / Rental Units", value: totalProperties, icon: Building2 },
          { label: "Pending Owner Approvals", value: pendingSubmissions, icon: ClipboardCheck },
        ]
      : []),
    { label: "Total CRM Leads", value: totalLeads, icon: Users },
    { label: "New Leads Today", value: newLeadsToday, icon: Users },
    { label: "Hot Follow-Ups", value: hotLeads, icon: Flame },
    { label: "Follow-Ups Due (48h)", value: followUpsDue, icon: Clock },
    ...(canVisits
      ? [{ label: "Site Visits Scheduled", value: scheduledVisits, icon: CalendarClock }]
      : []),
    { label: "Converted Deals", value: convertedLeads, icon: CheckCircle2 },
    { label: "Lost / On Hold", value: lostLeads, icon: Users },
  ];

  return (
    <AdminShell session={session}>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Moksha Realty Operations
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            {canProjects ? "Executive Dashboard" : "Marketing & Lead Overview"}
          </h1>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-4 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between text-[#8A6D3B]">
                  <span className="text-[11px] font-medium text-[#6E685F]">{kpi.label}</span>
                  <Icon className="w-4 h-4 text-[#C8A46B]" />
                </div>
                <p className="font-display text-3xl font-semibold text-[#141418]">{kpi.value}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Leads */}
          <div
            className={`${
              canVisits ? "lg:col-span-7" : "lg:col-span-12"
            } bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#141418]">
                Recent Enquiries
              </h2>
              <Link href="/app/admin/leads" className="text-xs font-semibold text-[#8A6D3B] hover:underline">
                View All Leads →
              </Link>
            </div>
            <div className="divide-y divide-[#EFE9DF]">
              {recentLeads.map((l) => {
                const stage = LEAD_STAGES.find((s) => s.key === l.status);
                return (
                  <div key={l.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-sm text-[#141418]">
                        {l.name} <span className="font-mono text-[11px] text-[#8A8377]">({l.leadCode})</span>
                      </p>
                      <p className="text-[#5D5850]">
                        {l.phone} · {l.preferredLocality || l.city || "Bengaluru"} ·{" "}
                        {l.interestedProjectName || "General Enquiry"}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                        stage?.color || "bg-stone-100"
                      }`}
                    >
                      {stage?.label || l.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scheduled Site Visits */}
          {canVisits && (
            <div className="lg:col-span-5 bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  Upcoming Site Visits
                </h2>
                <Link href="/app/admin/visits" className="text-xs font-semibold text-[#8A6D3B] hover:underline">
                  Manage Visits →
                </Link>
              </div>
              {upcomingVisits.length === 0 ? (
                <p className="text-sm text-[#5D5850]">No upcoming site visits scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingVisits.map((v) => (
                    <div
                      key={v.id}
                      className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs space-y-1"
                    >
                      <p className="font-semibold text-sm text-[#141418]">{v.projectName}</p>
                      <p className="text-[#5D5850]">
                        Client: {v.customerName} ({v.customerPhone})
                      </p>
                      <p className="text-[#8A6D3B] font-medium">
                        {new Date(v.scheduledAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
