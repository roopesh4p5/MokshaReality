import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getDefaultWorkspaceRoute } from "@/lib/roles";
import { AdminLoginView } from "@/components/AdminLoginView";

export const dynamic = "force-dynamic";

export default async function TeamLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect(getDefaultWorkspaceRoute(session.role));
  }

  return <AdminLoginView />;
}
