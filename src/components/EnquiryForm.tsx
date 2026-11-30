"use client";

import React, { useState } from "react";
import { CheckCircle2, MessageCircle, Send } from "lucide-react";

interface EnquiryFormProps {
  projectId?: string;
  projectName?: string;
  defaultCity?: string;
  defaultLocality?: string;
  source?: string;
  sourcePage?: string;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function EnquiryForm({
  projectId,
  projectName,
  defaultCity = "Bengaluru",
  defaultLocality = "",
  source = "CONTACT_FORM",
  sourcePage = "/",
  title = "Request Private Consultation",
  subtitle = "Speak directly with Neelima Gupta for floor plans, verified RERA status, and curated options.",
  compact = false,
}: EnquiryFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState(defaultCity);
  const [budget, setBudget] = useState("₹1.5 Cr – ₹3 Cr");
  const [bhk, setBhk] = useState("3 BHK");
  const [buyingTimeline, setBuyingTimeline] = useState("Within 3 Months");
  const [message, setMessage] = useState(
    projectName
      ? `Please share verified pricing, floor plans, and availability for ${projectName}.`
      : ""
  );
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    leadCode: string;
    whatsappUrl: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: email || undefined,
          city,
          preferredLocality: defaultLocality || undefined,
          budget,
          bhk,
          buyingTimeline,
          interestedProjectId: projectId,
          interestedProjectName: projectName,
          message,
          source,
          sourcePage,
          consentAccepted: consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit enquiry.");
      } else {
        setSuccess({ leadCode: data.leadCode, whatsappUrl: data.whatsappUrl });
      }
    } catch {
      setError("Network error. Please try again or reach us on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="bg-white border border-[#C8A46B]/50 rounded-2xl p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Enquiry Registered · {success.leadCode}
          </p>
          <h4 className="font-display text-2xl font-semibold text-[#141418] mt-1">
            Thank You, {name}
          </h4>
          <p className="text-sm text-[#5D5850] mt-2">
            Neelima Gupta&apos;s advisory desk has received your request and will connect shortly.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
          <a
            href={success.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 transition"
          >
            <MessageCircle className="w-4 h-4" />
            Continue on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              setSuccess(null);
              setName("");
              setPhone("");
            }}
            className="px-4 py-2.5 rounded-full border border-[#E6DFD3] text-xs font-semibold text-[#1A1A1F] hover:bg-[#FAF8F5]"
          >
            Send Another Enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#E6DFD3] rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
    >
      <div>
        <h3 className="font-display text-2xl font-semibold text-[#141418]">{title}</h3>
        <p className="text-xs sm:text-sm text-[#5D5850] mt-1">{subtitle}</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#C8A46B]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Mobile / WhatsApp *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#C8A46B]"
          />
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? "" : "sm:grid-cols-2"} gap-3`}>
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Email (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#C8A46B]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Preferred City
          </label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#C8A46B]"
          >
            <option value="Bengaluru">Bengaluru (Bangalore)</option>
            <option value="Bengaluru NRI">NRI Buying in Bengaluru</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Budget Range
          </label>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
          >
            <option value="Under ₹1 Cr">Under ₹1 Cr</option>
            <option value="₹1 Cr – ₹1.5 Cr">₹1 Cr – ₹1.5 Cr</option>
            <option value="₹1.5 Cr – ₹3 Cr">₹1.5 Cr – ₹3 Cr</option>
            <option value="₹3 Cr – ₹5 Cr">₹3 Cr – ₹5 Cr</option>
            <option value="₹5 Cr+">₹5 Cr+</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Configuration
          </label>
          <select
            value={bhk}
            onChange={(e) => setBhk(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
          >
            <option value="2 BHK">2 BHK</option>
            <option value="2.5 BHK">2.5 BHK</option>
            <option value="3 BHK">3 BHK</option>
            <option value="3.5 BHK">3.5 BHK</option>
            <option value="4+ BHK / Villa">4+ BHK / Villa</option>
            <option value="Plot / Commercial">Plot / Commercial</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#4A453E] mb-1">
            Timeline
          </label>
          <select
            value={buyingTimeline}
            onChange={(e) => setBuyingTimeline(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
          >
            <option value="Immediate">Immediate</option>
            <option value="Within 3 Months">Within 3 Months</option>
            <option value="3 – 6 Months">3 – 6 Months</option>
            <option value="6 – 12 Months">6 – 12 Months</option>
            <option value="Exploring / Research">Exploring</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#4A453E] mb-1">
          Message / Requirements
        </label>
        <textarea
          rows={compact ? 2 : 3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your preferred localities, facing, or loan needs..."
          className="w-full px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#C8A46B]"
        />
      </div>

      <label className="flex items-start gap-2 text-[11px] text-[#6E685F] cursor-pointer">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          required
          className="mt-0.5 accent-[#121216]"
        />
        <span>
          I authorize Moksha Realty (Neelima Gupta) to contact me via phone, WhatsApp, or email regarding curated properties in accordance with the Privacy Policy.
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#121216] text-[#FAF8F5] text-sm font-semibold hover:bg-[#26262E] disabled:opacity-60 transition"
      >
        <Send className="w-4 h-4 text-[#C8A46B]" />
        {submitting ? "Registering Enquiry..." : "Request Verified Details"}
      </button>
    </form>
  );
}
