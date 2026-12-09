export const BRAND = {
  name: "Moksha Realty",
  previousName: "NG Realty",
  tagline: "Find Your Space. Keep The Grace.",
  subtitle: "Luxury Real Estate Advisory & Curated Property Discovery",
  advisorName: "Neelima Gupta",
  advisorTitle: "Principal Realtor & Founder",
  phoneDisplay: "+91 80735 57133",
  phoneHref: "tel:+918073557133",
  whatsappDigits: "918073557133",
  email: "neelimagupta.realtor@gmail.com",
  address: "16/1 SK Nilaya, 21st Cross, Kanakanagara, Bengaluru – 560032",
  agentRera: "PRM/KA/RERA/1251/309/AG/250523/005815",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://moksharealty.com",
} as const;

export function buildWhatsAppUrl(message?: string): string {
  const defaultMsg =
    "Hello Neelima, I would like to schedule a private real estate consultation with Moksha Realty.";
  return `https://wa.me/${BRAND.whatsappDigits}?text=${encodeURIComponent(
    message || defaultMsg
  )}`;
}

export function buildProjectWhatsAppUrl(projectTitle: string, localityName: string): string {
  const msg = `Hello Neelima, I am interested in learning more about ${projectTitle} in ${localityName}. Please share the price sheet, floor plans, RERA verification details, and availability.`;
  return buildWhatsAppUrl(msg);
}

export const PROJECT_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; slug: string }
> = {
  PRE_LAUNCH: {
    label: "Pre-Launch",
    badgeClass: "bg-amber-950/80 text-amber-200 border border-amber-500/40",
    slug: "pre-launch",
  },
  NEW_LAUNCH: {
    label: "New Launch",
    badgeClass: "bg-[#2A2018] text-[#E6C994] border border-[#C8A46B]/50",
    slug: "new-launch",
  },
  UNDER_CONSTRUCTION: {
    label: "Under Construction",
    badgeClass: "bg-stone-800 text-stone-200 border border-stone-600/50",
    slug: "under-construction",
  },
  READY_TO_MOVE: {
    label: "Ready to Move",
    badgeClass: "bg-emerald-950/80 text-emerald-200 border border-emerald-500/40",
    slug: "ready-to-move",
  },
};

export const CATEGORY_LABELS: Record<string, string> = {
  APARTMENT: "Luxury Apartments",
  VILLA: "Signature Villas",
  INDEPENDENT_HOUSE: "Independent Houses",
  PLOT: "Plotted Developments",
  COMMERCIAL: "Commercial Spaces",
  OFFICE: "Grade-A Offices",
  SHOP: "Retail & Showrooms",
  TOWNSHIP: "Integrated Townships",
};

export const RERA_STATUS_LABELS: Record<string, { label: string; tone: string }> = {
  VERIFIED: {
    label: "Project RERA Verified",
    tone: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  PENDING_VERIFICATION: {
    label: "RERA Pending / Indicative",
    tone: "text-amber-800 bg-amber-50 border-amber-200",
  },
  NOT_APPLICABLE: {
    label: "RERA Not Applicable",
    tone: "text-stone-600 bg-stone-100 border-stone-200",
  },
};

export const LEAD_STAGES = [
  { key: "NEW", label: "New Lead", color: "bg-sky-100 text-sky-900 border-sky-200" },
  { key: "CONTACTED", label: "Contacted", color: "bg-indigo-100 text-indigo-900 border-indigo-200" },
  { key: "QUALIFIED", label: "Qualified", color: "bg-violet-100 text-violet-900 border-violet-200" },
  { key: "SITE_VISIT_SCHEDULED", label: "Site Visit Scheduled", color: "bg-amber-100 text-amber-900 border-amber-200" },
  { key: "SITE_VISIT_COMPLETED", label: "Visit Completed", color: "bg-orange-100 text-orange-900 border-orange-200" },
  { key: "NEGOTIATION", label: "Negotiation", color: "bg-rose-100 text-rose-900 border-rose-200" },
  { key: "CONVERTED", label: "Converted", color: "bg-emerald-100 text-emerald-900 border-emerald-200" },
  { key: "LOST_ON_HOLD", label: "Lost / On Hold", color: "bg-stone-200 text-stone-700 border-stone-300" },
] as const;

export const LEAD_TEMPERATURES = [
  {
    key: "HOT",
    label: "Hot",
    description: "High urgency & immediate follow-up",
    color: "bg-rose-100 text-rose-900 border-rose-300",
  },
  {
    key: "WARM",
    label: "Warm",
    description: "Active follow-up & steady interest",
    color: "bg-amber-100 text-amber-900 border-amber-300",
  },
  {
    key: "COLD",
    label: "Cold",
    description: "Low urgency / long-term nurture",
    color: "bg-sky-100 text-sky-900 border-sky-200",
  },
] as const;

export const CLIENT_INTEREST_LEVELS = [
  { key: "SITE_VISIT_READY", label: "Ready for Site Visit" },
  { key: "HIGH", label: "High Interest" },
  { key: "MEDIUM", label: "Medium Interest" },
  { key: "LOW", label: "Low / Exploring" },
  { key: "NOT_INTERESTED", label: "Not Interested" },
] as const;

export const LEAD_SOURCES = [
  { key: "DIGITAL_MARKETING", label: "Digital Marketing" },
  { key: "META_ADS", label: "Meta / Facebook Ads" },
  { key: "GOOGLE_ADS", label: "Google Ads" },
  { key: "INSTAGRAM", label: "Instagram Campaign" },
  { key: "WHATSAPP", label: "WhatsApp Enquiry" },
  { key: "WEBSITE", label: "Website Enquiry" },
  { key: "REFERRAL", label: "Client Referral" },
  { key: "WALK_IN", label: "Walk-In" },
  { key: "COLD_CALL", label: "Telecalling / Cold Call" },
] as const;

export const CALL_OUTCOMES = [
  "Connected - Interested",
  "Connected - Site Visit Agreed",
  "Connected - Callback Requested",
  "Ringing / No Answer",
  "Switched Off / Busy",
  "Wrong Number",
  "Not Interested",
] as const;

export const SERVICES_DATA = [
  {
    slug: "home-loans",
    title: "Home Loans & Mortgage Advisory",
    shortTitle: "Home Loans",
    summary:
      "Compare indicative home loan rates across SBI, HDFC, ICICI, Axis, and Kotak with end-to-end documentation support.",
    disclaimer:
      "Moksha Realty provides home-loan facilitation and documentation coordination only. Final loan sanction, interest rate, LTV, and disbursement terms remain solely at the discretion of the lending institution.",
    highlights: [
      "Pre-approved project tie-ups across Bengaluru",
      "Balance transfer and top-up loan structuring",
      "NRI home loan documentation & GPA guidance",
      "Interactive EMI planning prior to booking",
    ],
    showEmiCalculator: true,
  },
  {
    slug: "interior-design",
    title: "Bespoke Interior Design & Turnkey Execution",
    shortTitle: "Interior Design",
    summary:
      "Transform bare-shell residences and luxury villas into warm, functional living spaces curated to your family lifestyle.",
    disclaimer:
      "Design timelines, material specifications, and turnkey estimates are finalized after site inspection and scope sign-off.",
    highlights: [
      "Concept-to-handover architectural & interior styling",
      "Modular kitchens, custom wardrobes & lighting plans",
      "Vastu-aligned spatial planning for apartments & villas",
      "Dedicated project coordination for outstation & NRI owners",
    ],
    showEmiCalculator: false,
  },
  {
    slug: "legal-assistance",
    title: "Legal Due Diligence & RERA Verification",
    shortTitle: "Legal Assistance",
    summary:
      "Independent title verification, RERA filing checks, sale agreement review, and registration coordination before you commit.",
    disclaimer:
      "Legal coordination is facilitated through empanelled property advocates. Buyers are encouraged to review independent legal opinions prior to execution of agreements.",
    highlights: [
      "Mother deed, EC (Encumbrance Certificate) & A-Khata checks",
      "RERA registration cross-verification with Karnataka RERA",
      "Builder-buyer agreement & allotment clause review",
      "Sub-registrar office & stamp duty coordination",
    ],
    showEmiCalculator: false,
  },
  {
    slug: "property-management",
    title: "NRI & Owner Property Management",
    shortTitle: "Property Management",
    summary:
      "White-glove asset stewardship for NRIs and multi-city investors—from handover snag checks to tenant onboarding.",
    disclaimer:
      "Management scope, rental guarantees (none implied), and maintenance fees are governed by an explicit service mandate.",
    highlights: [
      "Pre-handover quality & snag inspection",
      "Verified corporate & family tenant placement",
      "Periodic inspection reports with photo documentation",
      "Dedicated remote coordination across US, UK, UAE & Singapore time zones",
    ],
    showEmiCalculator: false,
  },
  {
    slug: "investment-advisory",
    title: "Pre-Launch & Strategic Investment Advisory",
    shortTitle: "Investment Advisory",
    summary:
      "Data-backed entry into high-appreciation growth corridors across North, East & South Bengaluru.",
    disclaimer:
      "Real estate returns and appreciation projections are market-linked and indicative; past corridor performance does not guarantee future yields.",
    highlights: [
      "Early access to upcoming & EOI-stage developer launches",
      "Micro-market rental yield & infrastructure corridor analysis",
      "Portfolio diversification across residential & Grade-A commercial",
      "Exit strategy & capital-gains optimization support",
    ],
    showEmiCalculator: false,
  },
  {
    slug: "resale-rental",
    title: "Resale, Rental & Commercial Leasing",
    shortTitle: "Resale & Rental",
    summary:
      "Curated resale mandates, premium residential rentals, and commercial leasing backed by verified buyer screening.",
    disclaimer:
      "All resale and rental listings undergo owner verification and title confirmation prior to public showcase.",
    highlights: [
      "Accurate market valuation benchmarking",
      "Professional listing presentation & qualified buyer visits",
      "Leave & License / Lease agreement coordination",
      "Zero spam—privacy-first private showings",
    ],
    showEmiCalculator: false,
  },
] as const;

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function formatLakhsToDisplay(lakhs: number): string {
  if (lakhs >= 100) {
    return `₹${(lakhs / 100).toFixed(2).replace(/\.00$/, "")} Cr`;
  }
  return `₹${lakhs.toFixed(0)} Lakhs`;
}
