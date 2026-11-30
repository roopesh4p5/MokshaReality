"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck } from "lucide-react";

export default function PostPropertyPage() {
  const [step, setStep] = useState(1);
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [contactPreference, setContactPreference] = useState("WHATSAPP_AND_CALL");

  const [city, setCity] = useState("Bengaluru");
  const [locality, setLocality] = useState("");
  const [address, setAddress] = useState("");
  const [transactionType, setTransactionType] = useState("BUY");
  const [propertyType, setPropertyType] = useState("APARTMENT");
  const [bhk, setBhk] = useState("3 BHK");
  const [areaSqft, setAreaSqft] = useState("1650");

  const [expectedPriceDisplay, setExpectedPriceDisplay] = useState("");
  const [priceLakhs, setPriceLakhs] = useState("165");
  const [availability, setAvailability] = useState("Immediate");
  const [description, setDescription] = useState("");

  const [photoChoice, setPhotoChoice] = useState("/images/interior-luxury-living.jpg");
  const [documentsNote, setDocumentsNote] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/owner-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerName,
          ownerPhone,
          ownerEmail,
          contactPreference,
          consentAccepted,
          city,
          locality,
          address,
          transactionType,
          propertyType,
          bhk,
          areaSqft: Number(areaSqft) || 1200,
          expectedPriceDisplay: expectedPriceDisplay || `₹${priceLakhs} Lakhs`,
          priceLakhs: Number(priceLakhs) || 100,
          availability,
          description,
          photos: [photoChoice],
          documentsNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit property.");
      } else {
        setSubmittedId(data.submission.id);
      }
    } catch {
      setError("Network error while submitting.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="bg-white border border-[#C8A46B]/50 rounded-3xl p-8 space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Submitted for Advisor Review
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#141418]">
            Property Received — Pending Verification
          </h1>
          <p className="text-sm text-[#5D5850]">
            Thank you, <strong>{ownerName}</strong>. Your submission has been logged in Moksha Realty&apos;s CRM. Neelima Gupta&apos;s verification team will review title/pricing details before publishing.
          </p>
          <div className="pt-3 flex justify-center gap-3">
            <Link
              href="/properties"
              className="px-5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold"
            >
              Browse Verified Properties
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-full border border-[#E6DFD3] text-xs font-semibold"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const steps = ["Owner Details", "Property Specs", "Price & Availability", "Media & Consent"];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2 text-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Owner Mandate Desk
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          List Your Property for Sale, Resale or Lease
        </h1>
        <p className="text-sm text-[#5D5850]">
          All owner submissions go through verification by Neelima Gupta before public showcase—keeping your privacy protected.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div
              key={label}
              className={`p-3 rounded-xl border text-center text-xs font-semibold transition ${
                active
                  ? "bg-[#121216] text-[#E7CFA4] border-[#121216]"
                  : done
                  ? "bg-[#F3EFE8] text-[#141418] border-[#C8A46B]"
                  : "bg-white text-[#8A8377] border-[#E6DFD3]"
              }`}
            >
              <span className="block text-[10px] opacity-75">Step {num}</span>
              <span className="hidden sm:inline">{label}</span>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm"
      >
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">1. Owner Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Preferred Contact Channel</label>
                <select
                  value={contactPreference}
                  onChange={(e) => setContactPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="WHATSAPP_AND_CALL">WhatsApp &amp; Phone Call</option>
                  <option value="WHATSAPP_ONLY">WhatsApp Only</option>
                  <option value="SCHEDULED_CALL">Scheduled Call Only</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">2. Property Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Transaction *</label>
                <select
                  value={transactionType}
                  onChange={(e) => setTransactionType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="BUY">Sell (Resale)</option>
                  <option value="RENT">Rent Out</option>
                  <option value="LEASE">Commercial Lease</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="Bengaluru">Bengaluru (Bangalore)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Locality *</label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Whitefield / Sarjapur Road"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Property Type</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="APARTMENT">Apartment</option>
                  <option value="VILLA">Villa</option>
                  <option value="INDEPENDENT_HOUSE">Independent House</option>
                  <option value="PLOT">Plot</option>
                  <option value="OFFICE">Office Space</option>
                  <option value="SHOP">Shop / Showroom</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Configuration / BHK</label>
                <input
                  type="text"
                  value={bhk}
                  onChange={(e) => setBhk(e.target.value)}
                  placeholder="e.g. 3 BHK"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Area (sq.ft) *</label>
                <input
                  type="number"
                  required
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Building / Community Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Project or street name, landmark"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">3. Price &amp; Availability</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Expected Price / Monthly Rent Display *
                </label>
                <input
                  type="text"
                  required
                  value={expectedPriceDisplay}
                  onChange={(e) => setExpectedPriceDisplay(e.target.value)}
                  placeholder="e.g. ₹1.85 Cr or ₹65,000 / month"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Numeric Value (in ₹ Lakhs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={priceLakhs}
                  onChange={(e) => setPriceLakhs(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              >
                <option value="Immediate">Immediate</option>
                <option value="Within 30 Days">Within 30 Days</option>
                <option value="Within 3 Months">Within 3 Months</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Property Highlights</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Floor number, facing, furnishing, parking, Khata / OC details..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold">
              4. Photos, Documents &amp; Verification Consent
            </h2>
            <div>
              <label className="block text-xs font-medium mb-1">
                Representative Property Category Image
              </label>
              <select
                value={photoChoice}
                onChange={(e) => setPhotoChoice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              >
                <option value="/images/interior-luxury-living.jpg">Luxury Apartment Interior</option>
                <option value="/images/project-devanahalli-villas.jpg">Villa Exterior</option>
                <option value="/images/project-kanakapura-plots.jpg">Residential Plot</option>
                <option value="/images/project-sarjapur-enclave.jpg">Commercial / Residential Enclave</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Title / Khata / RERA Document Note (Optional)
              </label>
              <input
                type="text"
                value={documentsNote}
                onChange={(e) => setDocumentsNote(e.target.value)}
                placeholder="e.g. A-Khata, OC received, Sale Deed ready for verification"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              />
            </div>
            <label className="flex items-start gap-2.5 p-4 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs text-[#4A453E] cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                required
                className="mt-0.5 accent-[#121216]"
              />
              <span>
                I confirm that I am the authorized owner/representative of this property and consent to Moksha Realty verifying these details before publishing.
              </span>
            </label>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-[#F0EAE0]">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E6DFD3] text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#6E685F]">
              <ShieldCheck className="w-4 h-4 text-[#C8A46B]" />
              Reviewed by Neelima Gupta
            </span>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold"
            >
              Continue
              <ArrowRight className="w-4 h-4 text-[#C8A46B]" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#D5B57D]"
            >
              {submitting ? "Submitting..." : "Submit Property for Review"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
