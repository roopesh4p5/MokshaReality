import React from "react";
import type { Metadata } from "next";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of Use & RERA Advertising Disclaimers",
  description: `Terms of service, indicative pricing notices, and RERA disclosures for ${BRAND.name}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#141418]">
        Terms of Service &amp; RERA Disclaimers
      </h1>
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-[#3A3732] leading-relaxed">
        <h2 className="font-display text-2xl font-semibold text-[#141418]">
          1. Agent vs. Project RERA Distinction
        </h2>
        <p>
          {BRAND.advisorName} ({BRAND.name}) operates under Karnataka Agent RERA Registration <strong>{BRAND.agentRera}</strong>. This registration pertains strictly to the real estate agent/advisory practice and must not be construed as an individual project&apos;s RERA registration. Verified project-specific Karnataka RERA numbers are displayed individually on each project page where applicable.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#141418] pt-2">
          2. Indicative Pre-Launch &amp; Pricing Disclaimers
        </h2>
        <p>
          Any pricing labelled &ldquo;Indicative&rdquo;, expected possession timelines, floor area estimates, or pre-launch briefs are presented for informational discovery only and are subject to change by the developer. No unverified pre-launch project or unit inventory should be treated as confirmed for allotment until formal RERA registration and official developer cost sheets are issued.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#141418] pt-2">
          3. Home Loan, EMI &amp; Legal Services
        </h2>
        <p>
          EMI calculator figures are mathematical estimates; final sanction, interest rates, and loan terms depend solely on the lender. Legal and interior consultations are advisory services subject to separate engagement terms.
        </p>
      </div>
    </div>
  );
}
