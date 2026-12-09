import React, { Suspense } from "react";
import { InviteOnboardingClient } from "@/components/InviteOnboardingClient";

export const dynamic = "force-dynamic";

export default function AdminInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#121216] text-[#FAF8F5] flex items-center justify-center p-4 text-sm">
          Loading invitation...
        </div>
      }
    >
      <InviteOnboardingClient />
    </Suspense>
  );
}
