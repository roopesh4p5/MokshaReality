import React from "react";
import type { Metadata } from "next";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy & Data Protection Notice",
  description: `Privacy Policy and consent practices for ${BRAND.name}.`,
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#141418]">
        Privacy Policy &amp; Data Protection Notice
      </h1>
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-[#3A3732] leading-relaxed">
        <p>
          <strong>{BRAND.name}</strong> (represented by {BRAND.advisorName}, {BRAND.address}) respects your privacy and handles personal information in accordance with applicable Indian data protection principles, including explicit consent at enquiry submission.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#141418] pt-2">
          1. Information We Collect
        </h2>
        <p>
          When you submit a property enquiry, site visit request, service consultation, or owner listing form, we collect your name, phone number, email address (if provided), city/locality preferences, budget range, and message alongside page source context and timestamp.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#141418] pt-2">
          2. How We Use &amp; Protect Your Data
        </h2>
        <p>
          Your information is used strictly to provide requested real estate advisory, schedule site visits, share brochures/cost sheets, and coordinate home-loan or legal assistance. Access within our CRM is role-restricted, and we never sell customer contact data to third-party telemarketers.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#141418] pt-2">
          3. Cookies, Local Preferences &amp; Contact
        </h2>
        <p>
          Saved projects, comparison selections, and saved searches are stored locally in your browser so you can browse without mandatory registration. To update or request deletion of your CRM record, email{" "}
          <a href={`mailto:${BRAND.email}`} className="text-[#8A6D3B] underline">
            {BRAND.email}
          </a>{" "}
          or call {BRAND.phoneDisplay}.
        </p>
      </div>
    </div>
  );
}
