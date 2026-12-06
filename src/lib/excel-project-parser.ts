/**
 * Smart real-estate spreadsheet parser and duplicate detector for Moksha Realty.
 * Handles messy developer/broker Excel & CSV sheets (multi-line cells, bare Cr
 * decimals, L/Cr ranges, BHK blocks, Google Maps links, SOLD OUT flags, etc.)
 * and normalizes them into Moksha Realty's Prisma Project schema.
 */

export type CanonicalColumnKey =
  | "title"
  | "type"
  | "location"
  | "possessionDate"
  | "totalLand"
  | "dimensionsAndPrices"
  | "specification"
  | "stage"
  | "builder"
  | "city"
  | "reraNumber";

export interface ColumnMapping {
  title?: string;
  type?: string;
  location?: string;
  possessionDate?: string;
  totalLand?: string;
  dimensionsAndPrices?: string;
  specification?: string;
  stage?: string;
  builder?: string;
  city?: string;
  reraNumber?: string;
}

export interface ParsedFloorPlan {
  title: string;
  config: string;
  areaSqft: string;
  priceNote: string;
  image: string;
}

export interface LookupBuilder {
  id: string;
  name: string;
  slug: string;
}

export interface LookupCity {
  id: string;
  name: string;
  slug: string;
}

export interface LookupLocality {
  id: string;
  name: string;
  slug: string;
  cityId: string;
}

export interface ExistingProjectSnapshot {
  id: string;
  title: string;
  slug: string;
  builderId: string;
  builderName: string;
  cityId: string;
  localityId: string;
  localityName: string;
  address: string;
  category: string;
  status: string;
  priceDisplay: string;
  priceMinLakhs: number | null;
  priceMaxLakhs: number | null;
  configurations: string;
  possessionDate: string | null;
  totalLandArea: string | null;
  unitsCount: number | null;
  reraNumber: string | null;
  publishStatus: string;
  description: string;
  updatedAt: string;
}

export interface ParsedProjectCandidate {
  rowIndex: number; // 1-based data row index
  rawRow: Record<string, string>;
  title: string;
  slugBase: string;
  builderId: string | null;
  builderName: string;
  builderMatchedExisting: boolean;
  cityId: string;
  cityName: string;
  localityId: string;
  localityName: string;
  localityInferred: boolean;
  address: string;
  latitude: number;
  longitude: number;
  category: "APARTMENT" | "VILLA" | "PLOT" | "COMMERCIAL" | "TOWNSHIP" | "INDEPENDENT_HOUSE";
  status: "PRE_LAUNCH" | "NEW_LAUNCH" | "UNDER_CONSTRUCTION" | "READY_TO_MOVE";
  isSoldOut: boolean;
  priceMinLakhs: number | null;
  priceMaxLakhs: number | null;
  priceDisplay: string;
  priceQualifier: "INDICATIVE" | "CONFIRMED";
  configurations: string;
  bhkTags: string;
  areaMinSqft: number | null;
  areaMaxSqft: number | null;
  totalLandArea: string | null;
  towersCount: number | null;
  unitsCount: number | null;
  possessionDate: string | null;
  reraNumber: string | null;
  reraStatus: "VERIFIED" | "PENDING_VERIFICATION" | "NOT_APPLICABLE";
  description: string;
  highlights: string[];
  amenities: string[];
  floorPlans: ParsedFloorPlan[];
  images: string[];
  mapUrl: string | null;
  warnings: string[];
}

export interface DuplicateFieldDiff {
  field: string;
  existingValue: string;
  incomingValue: string;
}

export interface DuplicateMatchInfo {
  kind: "EXACT_DB" | "SIMILAR_DB" | "IN_SHEET_EXACT" | "IN_SHEET_SIMILAR";
  confidence: number; // 0-100
  reasons: string[];
  existingProject?: ExistingProjectSnapshot;
  inSheetRowIndex?: number;
  inSheetTitle?: string;
  fieldDiffs: DuplicateFieldDiff[];
}

export interface PreviewRowResult {
  candidate: ParsedProjectCandidate;
  duplicate: DuplicateMatchInfo | null;
  recommendedAction: "CREATE" | "SKIP" | "UPDATE";
}

// Known Bengaluru developer prefixes to infer builder names cleanly when no Builder column exists
const KNOWN_DEVELOPER_PREFIXES: { pattern: RegExp; canonical: string }[] = [
  { pattern: /^provident\b/i, canonical: "Provident Housing" },
  { pattern: /^purva\b|^puravankara\b/i, canonical: "Puravankara Limited" },
  { pattern: /^brigade\b/i, canonical: "Brigade Group" },
  { pattern: /^prestige\b/i, canonical: "Prestige Group" },
  { pattern: /^sobha\b/i, canonical: "Sobha Limited" },
  { pattern: /^godrej\b/i, canonical: "Godrej Properties" },
  { pattern: /^assetz\b/i, canonical: "Assetz Property Group" },
  { pattern: /^sattva\b|^salarpuria\b/i, canonical: "Sattva Group" },
  { pattern: /^pavani\b/i, canonical: "Pavani Group" },
  { pattern: /^sbr\b/i, canonical: "SBR Group" },
  { pattern: /^sowparnika\b/i, canonical: "Sowparnika Projects" },
  { pattern: /^total\s+environment\b/i, canonical: "Total Environment" },
  { pattern: /^shriram\b/i, canonical: "Shriram Properties" },
  { pattern: /^sumadhura\b/i, canonical: "Sumadhura Group" },
  { pattern: /^casagrand\b/i, canonical: "Casagrand" },
  { pattern: /^lodha\b/i, canonical: "Lodha Group" },
  { pattern: /^mahindra\b/i, canonical: "Mahindra Lifespaces" },
  { pattern: /^tata\b/i, canonical: "Tata Housing" },
  { pattern: /^century\b/i, canonical: "Century Real Estate" },
  { pattern: /^embassy\b/i, canonical: "Embassy Group" },
  { pattern: /^mana\b/i, canonical: "Mana Projects" },
  { pattern: /^bharatiya\b|^bhartiya\b/i, canonical: "Bhartiya Urban" },
  { pattern: /^l&t\b|^l\s*&\s*t\b/i, canonical: "L&T Realty" },
  { pattern: /^adani\b/i, canonical: "Adani Realty" },
  { pattern: /^dsr\b/i, canonical: "DSR Infrastructure" },
  { pattern: /^nambiar\b/i, canonical: "Nambiar Builders" },
  { pattern: /^rohan\b/i, canonical: "Rohan Builders" },
  { pattern: /^vaishnavi\b/i, canonical: "Vaishnavi Group" },
  { pattern: /^kolte\b/i, canonical: "Kolte-Patil Developers" },
];

// Coordinates by locality slug so map pins land in the right Bengaluru micro-market
const LOCALITY_COORDS: Record<string, { lat: number; lng: number }> = {
  whitefield: { lat: 12.9698, lng: 77.75 },
  "sarjapur-road": { lat: 12.9094, lng: 77.6975 },
  hebbal: { lat: 13.0452, lng: 77.5892 },
  devanahalli: { lat: 13.2145, lng: 77.6743 },
  "kanakapura-road": { lat: 12.8632, lng: 77.5295 },
  "electronic-city": { lat: 12.8452, lng: 77.6602 },
  yelahanka: { lat: 13.1007, lng: 77.5963 },
  thanisandra: { lat: 13.0623, lng: 77.6305 },
  hennur: { lat: 13.0449, lng: 77.6479 },
  "bannerghatta-road": { lat: 12.8891, lng: 77.597 },
  varthur: { lat: 12.9378, lng: 77.7438 },
};

// Sub-area keyword aliases to map Bengaluru locations to existing localities
const LOCALITY_KEYWORD_ALIASES: { keywords: string[]; slug: string; latOffset?: [number, number] }[] = [
  { keywords: ["soukya", "hope farm", "hopefarm", "itpl", "kadugodi", "channasandra"], slug: "whitefield", latOffset: [0.008, 0.014] },
  { keywords: ["katamnallur", "hoskote", "budigere", "golden triangle", "krishnarajapuram", "kr puram", "krpuram", "delhi public school whitefield", "dps whitefield", "whitefield"], slug: "whitefield", latOffset: [0.015, 0.018] },
  { keywords: ["varthur", "panathur", "balagere", "gunjur"], slug: "varthur" },
  { keywords: ["sarjapur", "dommasandra", "carmelaram", "wipro sez", "hosa road", "haralur"], slug: "sarjapur-road" },
  { keywords: ["hebbal", "manyata", "nagawara"], slug: "hebbal" },
  { keywords: ["devanahalli", "ivc road", "airport", "aerospace", "sadahalli"], slug: "devanahalli" },
  { keywords: ["kanakapura", "silk institute", "thalaghattapura", "uttarahalli"], slug: "kanakapura-road" },
  { keywords: ["electronic city", "e-city", "ecity", "bommasandra", "hosur road", "chandapura"], slug: "electronic-city" },
  { keywords: ["yelahanka", "jakkur", "kogilu"], slug: "yelahanka" },
  { keywords: ["thanisandra", "bhartiya city", "rachenahalli"], slug: "thanisandra" },
  { keywords: ["hennur", "bagalur", "kothanur"], slug: "hennur" },
  { keywords: ["bannerghatta", "hulimavu", "gottigere", "arekere"], slug: "bannerghatta-road" },
];

const CATEGORY_DEFAULT_IMAGES: Record<ParsedProjectCandidate["category"], string[]> = {
  APARTMENT: ["/images/project-whitefield-towers.jpg", "/images/interior-luxury-living.jpg"],
  VILLA: ["/images/project-devanahalli-villas.jpg", "/images/interior-luxury-living.jpg"],
  PLOT: ["/images/project-kanakapura-plots.jpg", "/images/hero-luxury-residence.jpg"],
  TOWNSHIP: ["/images/project-sarjapur-enclave.jpg", "/images/project-whitefield-towers.jpg"],
  COMMERCIAL: ["/images/project-bengaluru-commercial.jpg", "/images/hero-luxury-residence.jpg"],
  INDEPENDENT_HOUSE: ["/images/project-devanahalli-villas.jpg", "/images/interior-luxury-living.jpg"],
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .replace(/projet/g, "project")
    .replace(/possesion/g, "possession")
    .replace(/dimention|dimenson/g, "dimension")
    .replace(/specificaton/g, "specification")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function inferColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const rules: { key: CanonicalColumnKey; patterns: RegExp[] }[] = [
    {
      key: "title",
      patterns: [/^project\s*name$/, /^property\s*name$/, /^title$/, /^name$/, /^project$/],
    },
    {
      key: "type",
      patterns: [/^type$/, /^property\s*type$/, /^category$/, /^segment$/],
    },
    {
      key: "location",
      patterns: [/^location$/, /^address$/, /^locality$/, /^area$/, /^micro\s*market$/],
    },
    {
      key: "possessionDate",
      patterns: [/^possession/, /^handover/, /^completion/],
    },
    {
      key: "totalLand",
      patterns: [/^total\s*land/, /^land/, /^acre/, /^project\s*details$/],
    },
    {
      key: "dimensionsAndPrices",
      patterns: [/dimension/, /price/, /pricing/, /config.*price/, /unit.*price/],
    },
    {
      key: "specification",
      patterns: [/specification/, /highlight/, /amenit/, /description/, /feature/, /remark/, /note/],
    },
    {
      key: "stage",
      patterns: [/^stage$/, /^status$/, /^launch\s*stage$/, /^project\s*stage$/],
    },
    {
      key: "builder",
      patterns: [/^builder/, /^developer/, /^promoter/],
    },
    {
      key: "city",
      patterns: [/^city$/, /^region$/],
    },
    {
      key: "reraNumber",
      patterns: [/rera/],
    },
  ];

  const usedHeaders = new Set<string>();
  for (const rule of rules) {
    for (const h of headers) {
      if (usedHeaders.has(h)) continue;
      const norm = normalizeHeader(h);
      if (rule.patterns.some((p) => p.test(norm))) {
        mapping[rule.key] = h;
        usedHeaders.add(h);
        break;
      }
    }
  }
  return mapping;
}

function cleanText(val: string | undefined | null): string {
  return (val || "")
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .trim();
}

function smartTitleCase(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => {
      // Preserve acronyms / parentheses / mixed case like SBR, (Magnus)
      if (word.toUpperCase() === word && word.length <= 4) return word;
      if (/[A-Z]/.test(word.slice(1))) return word;
      if (word.startsWith("(") && word.length > 1) {
        return "(" + word.charAt(1).toUpperCase() + word.slice(2);
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function formatLakhsCompact(lakhs: number): string {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    const formatted = Math.abs(cr - Math.round(cr)) < 0.001 ? Math.round(cr).toString() : cr.toFixed(2);
    return `₹${formatted} Cr`;
  }
  const formatted = Number.isInteger(lakhs) ? lakhs.toFixed(0) : lakhs.toFixed(2).replace(/\.?0+$/, "");
  return `₹${formatted} L`;
}

function parseCategoryAndSoldOut(rawType: string): {
  category: ParsedProjectCandidate["category"];
  isSoldOut: boolean;
} {
  const lower = rawType.toLowerCase();
  const isSoldOut = /sold\s*out/i.test(lower);
  let category: ParsedProjectCandidate["category"] = "APARTMENT";
  if (/villa/i.test(lower)) category = "VILLA";
  else if (/plot/i.test(lower)) category = "PLOT";
  else if (/township/i.test(lower)) category = "TOWNSHIP";
  else if (/commercial|office|retail|shop/i.test(lower)) category = "COMMERCIAL";
  else if (/independent|row\s*house/i.test(lower)) category = "INDEPENDENT_HOUSE";
  return { category, isSoldOut };
}

function parsePossessionAndRera(rawPossession: string): {
  possessionDate: string | null;
  reraNote: string | null;
  reraNumber: string | null;
} {
  const cleaned = cleanText(rawPossession);
  if (!cleaned) return { possessionDate: null, reraNote: null, reraNumber: null };

  const reraIdMatch = cleaned.match(/PRM\/[A-Z]{2}\/RERA\/[^\s,;]+/i);
  const reraNumber = reraIdMatch ? reraIdMatch[0].toUpperCase() : null;

  const lines = cleaned
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const nonReraLines: string[] = [];
  const reraLines: string[] = [];
  for (const line of lines) {
    if (/^rera\b/i.test(line) && !reraIdMatch) {
      reraLines.push(line.replace(/^rera\s*[-:]?\s*/i, "RERA: "));
    } else if (!reraIdMatch || !line.includes(reraIdMatch[0])) {
      nonReraLines.push(line);
    }
  }

  let base = nonReraLines.join(" · ");
  // Normalize "DEC 2027" -> "Dec 2027", "2025 Dec" -> "Dec 2025"
  base = base.replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/gi, (m) => {
    return m.charAt(0).toUpperCase() + m.slice(1).toLowerCase();
  });
  const yearMonthMatch = base.match(/^(20\d{2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/i);
  if (yearMonthMatch) {
    base = `${yearMonthMatch[2].charAt(0).toUpperCase() + yearMonthMatch[2].slice(1).toLowerCase()} ${yearMonthMatch[1]}`;
  }

  const reraNote = reraLines.length > 0 ? reraLines.join(", ") : null;
  const possessionDate = [base, reraNote ? `(${reraNote})` : ""].filter(Boolean).join(" ") || null;

  return { possessionDate, reraNote, reraNumber };
}

function inferStatus(
  rawStage: string,
  rawPossession: string,
  rawSpec: string,
  isSoldOut: boolean
): ParsedProjectCandidate["status"] {
  const combined = `${rawStage} ${rawPossession}`.toLowerCase();
  if (/pre[\s-]*launch|eoi/i.test(combined)) return "PRE_LAUNCH";
  if (/new[\s-]*launch/i.test(combined)) return "NEW_LAUNCH";
  if (/ready\s*to\s*move|rtm|oc\s*received|completed/i.test(combined)) return "READY_TO_MOVE";
  if (/under\s*construction|ongoing/i.test(combined)) return "UNDER_CONSTRUCTION";

  // Check specification for pre-launch offers if stage wasn't explicit
  if (/pre[\s-]*launch/i.test(rawSpec)) return "PRE_LAUNCH";

  // Infer from year in possession date relative to current year
  const yearMatch = rawPossession.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    const yr = Number(yearMatch[1]);
    const nowYear = new Date().getFullYear();
    if (yr < nowYear) return "READY_TO_MOVE";
    if (yr === nowYear) {
      // Check month if present
      const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
      const mIdx = months.findIndex((m) => rawPossession.toLowerCase().includes(m));
      if (mIdx >= 0 && mIdx < new Date().getMonth()) {
        return "READY_TO_MOVE";
      }
    }
    return "UNDER_CONSTRUCTION";
  }

  if (isSoldOut) return "READY_TO_MOVE";
  return "NEW_LAUNCH";
}

function parseTotalLand(rawLand: string): {
  totalLandArea: string | null;
  unitsCount: number | null;
  towersCount: number | null;
  landHighlights: string[];
  eoiNote: string | null;
  landBhkHint: string[];
} {
  const text = cleanText(rawLand);
  if (!text) {
    return {
      totalLandArea: null,
      unitsCount: null,
      towersCount: null,
      landHighlights: [],
      eoiNote: null,
      landBhkHint: [],
    };
  }

  let totalLandArea: string | null = null;
  const acreMatch = text.match(/(\d+(?:\.\d+)?)\s*acres?/i);
  if (acreMatch) {
    totalLandArea = `${acreMatch[1]} Acres`;
  }

  let unitsCount: number | null = null;
  const unitsMatch =
    text.match(/(?:units|apartments|total\s*apartments|no\s*of\s*units)\s*[:-]?\s*(\d{2,5})/i) ||
    text.match(/(\d{2,5})\s*(?:units|apartments)\b/i);
  if (unitsMatch) {
    unitsCount = Number(unitsMatch[1]);
  }

  let towersCount: number | null = null;
  const towersMatch =
    text.match(/(?:residential\s*towers|total\s*towers|towers)\s*[:-]?\s*(\d{1,3})/i) ||
    text.match(/(\d{1,3})\s*towers?\b/i);
  if (towersMatch) {
    towersCount = Number(towersMatch[1]);
  }

  const landHighlights: string[] = [];
  const floorMatch = text.match(/(?:2B\+G\+\d+|B\+G\+\d+|G\+\d+|\d+\s*floors?(?:\s*\([^)]+\))?)/i);
  if (floorMatch) {
    landHighlights.push(`Structure: ${floorMatch[0].replace(/\s+/g, " ").trim()}`);
  }

  const openSpaceMatch = text.match(/(\d{2,3}\s*%\s*open\s*space)/i);
  if (openSpaceMatch) {
    landHighlights.push(openSpaceMatch[1].replace(/\s+/g, " ").trim());
  }

  let eoiNote: string | null = null;
  const eoiMatch = text.match(/EOI\s*(?:AMOUNT)?[\s:\n-]*([^\n]+)/i);
  if (eoiMatch) {
    eoiNote = `EOI Amount: ${eoiMatch[1].trim()}`;
    landHighlights.push(eoiNote);
  }

  const landBhkHint: string[] = [];
  const bhkListMatch = text.match(/(?:offering|configurations?)\s*[:-]?\s*([0-9.,&\s]+)\s*bhk/i);
  if (bhkListMatch) {
    const nums = bhkListMatch[1].match(/\d+(?:\.\d+)?/g) || [];
    for (const n of nums) {
      if (!landBhkHint.includes(n)) landBhkHint.push(n);
    }
  }

  return {
    totalLandArea,
    unitsCount,
    towersCount,
    landHighlights,
    eoiNote,
    landBhkHint,
  };
}

/**
 * Extracts prices (in Lakhs) from a snippet of Dimensions & PRICES text.
 * Supports:
 *   - "89.99L +", "78 to 95L", "From ₹99 Lakhs"
 *   - "1.02cr +", "1.20Cr+", "₹1.05 Cr to ₹1.21 Cr", "1.01cr to 1.3cr"
 *   - Bare Crore decimals when paired with sqft/BHK lines like "0.77 - 0.8", "1.36 - 1.42", "2.68-2.80"
 */
function extractPricesInLakhsFromText(snippet: string): {
  lakhs: number[];
  hasPlus: boolean;
  isApprox: boolean;
  extraNotes: string | null;
} {
  const lakhs: number[] = [];
  const hasPlus = /\d\s*(?:l|lac|lakh|lakhs|cr|crore|crores)?\s*\+/i.test(snippet);
  const isApprox = /approx/i.test(snippet);

  const extraMatch = snippet.match(/\+\s*(GST[^\n]*)/i);
  const extraNotes = extraMatch ? `+${extraMatch[1].trim()}` : null;

  // Strip sqft / bhk / T / floor expressions before scanning numbers so we don't mistake sqft for price
  let work = snippet
    .replace(/\d+(?:\.\d+)?\s*bhk\b/gi, " ")
    .replace(/\b\d+\s*t\b(?:\s*\+\s*study)?/gi, " ")
    .replace(/G\+\d+/gi, " ")
    .replace(/₹/g, " ");

  // 1. Explicit range with shared unit: "78 to 95L", "1.01cr to 1.3cr", "1.05 Cr to 1.21 Cr"
  work = work.replace(
    /(\d+(?:\.\d+)?)\s*(cr|crore|crores|l|lac|lakh|lakhs)?\s*(?:-|to|–)\s*(\d+(?:\.\d+)?)\s*(cr|crore|crores|l|lac|lakh|lakhs)\b/gi,
    (_m, n1, u1, n2, u2) => {
      const unit2 = (u2 || "").toLowerCase();
      const unit1 = (u1 || unit2).toLowerCase();
      const v1 = parseFloat(n1) * (unit1.startsWith("c") ? 100 : 1);
      const v2 = parseFloat(n2) * (unit2.startsWith("c") ? 100 : 1);
      if (v1 > 5 && v1 < 50000) lakhs.push(v1);
      if (v2 > 5 && v2 < 50000) lakhs.push(v2);
      return " ";
    }
  );

  // 2. Single explicit unit values: "89.99L", "1.02cr", "From 99 Lakhs"
  work = work.replace(
    /(\d+(?:\.\d+)?)\s*(cr|crore|crores|l|lac|lakh|lakhs)\b/gi,
    (_m, n, u) => {
      const unit = u.toLowerCase();
      const v = parseFloat(n) * (unit.startsWith("c") ? 100 : 1);
      if (v > 5 && v < 50000) lakhs.push(v);
      return " ";
    }
  );

  // 3. Bare Crore decimals like "0.77 - 0.8", "1.36 - 1.42", "2.68-2.80" (remove sqft ranges first!)
  const withoutAreas = work
    .replace(/\d{3,5}\s*(?:-|to|–)\s*\d{3,5}\s*(?:sq\.?\s*ft|sft)?/gi, " ")
    .replace(/\b\d{3,5}\s*(?:sq\.?\s*ft|sft)?/gi, " ");

  const decimalRangeRegex = /(\d+\.\d+)\s*(?:-|to|–)\s*(\d+(?:\.\d+)?)/g;
  let dm: RegExpExecArray | null;
  while ((dm = decimalRangeRegex.exec(withoutAreas)) !== null) {
    const a = parseFloat(dm[1]);
    const b = parseFloat(dm[2]);
    // In Indian real estate price tables, bare decimals between 0.25 and 25 denote Crores (e.g., 0.77 - 0.8 = 77L - 80L)
    if (a >= 0.25 && a <= 25 && b >= 0.25 && b <= 25) {
      lakhs.push(Math.round(a * 100 * 100) / 100);
      lakhs.push(Math.round(b * 100 * 100) / 100);
    }
  }

  return { lakhs, hasPlus, isApprox, extraNotes };
}

function extractAreasSqftFromText(snippet: string): number[] {
  const areas: number[] = [];
  // Remove price expressions first so we never mistake a price for area, and separate attached units like 986Sqft
  const cleaned = snippet
    .replace(/\d+(?:\.\d+)?\s*(?:cr|crore|crores|l|lac|lakh|lakhs)\b/gi, " ")
    .replace(/₹\s*\d+(?:\.\d+)?/g, " ")
    .replace(/\d+\.\d+/g, " ") // decimals are almost always Cr prices or 2.5 BHK
    .replace(/\d+(?:\.\d+)?\s*bhk\b/gi, " ")
    .replace(/G\+\d+/gi, " ")
    .replace(/(sq\.?\s*ft|sft)/gi, " $1 ");

  const matches = cleaned.match(/\b(\d{3,4})\b/g) || [];
  for (const m of matches) {
    const val = Number(m);
    if (val >= 300 && val <= 9999) {
      areas.push(val);
    }
  }
  return areas;
}

function parseDimensionsAndPrices(
  rawDimPrice: string,
  category: ParsedProjectCandidate["category"],
  landBhkHint: string[]
): {
  configurations: string;
  bhkTags: string;
  areaMinSqft: number | null;
  areaMaxSqft: number | null;
  priceMinLakhs: number | null;
  priceMaxLakhs: number | null;
  priceDisplay: string;
  priceQualifier: "INDICATIVE" | "CONFIRMED";
  floorPlans: ParsedFloorPlan[];
  pricingNote: string | null;
} {
  const text = cleanText(rawDimPrice);
  const defaultImg = CATEGORY_DEFAULT_IMAGES[category][1] || CATEGORY_DEFAULT_IMAGES[category][0];

  if (!text) {
    const bhkTags = landBhkHint.length > 0 ? landBhkHint.join(",") : category === "PLOT" ? "PLOT" : "2,3";
    const configurations =
      landBhkHint.length > 0
        ? formatBhkList(landBhkHint)
        : category === "PLOT"
        ? "Residential Plots"
        : "2 & 3 BHK";
    return {
      configurations,
      bhkTags,
      areaMinSqft: null,
      areaMaxSqft: null,
      priceMinLakhs: null,
      priceMaxLakhs: null,
      priceDisplay: "Price on Request (Indicative)",
      priceQualifier: "INDICATIVE",
      floorPlans: [],
      pricingNote: null,
    };
  }

  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^["'o•*-]+\s*/i, "").trim())
    .filter((l) => l.length > 0 && !/^total\s*floor/i.test(l));

  // Segment lines into BHK blocks whenever a line contains a BHK mention
  interface BhkBlock {
    bhkNum: string;
    label: string;
    lines: string[];
  }
  const blocks: BhkBlock[] = [];
  let currentBlock: BhkBlock | null = null;

  for (const line of lines) {
    const bhkMatch = line.match(/(\d+(?:\.\d+)?)\s*bhk(?:\s*(?:comfort|grand|luxe|luxury|premium|\+\s*\d+t|\d+t|\+\s*study))*/i);
    if (bhkMatch) {
      const bhkNum = bhkMatch[1];
      // Build a clean title for this configuration variant
      let variant = bhkMatch[0]
        .replace(/(\d+(?:\.\d+)?)\s*bhk/i, "$1 BHK")
        .replace(/\s+/g, " ")
        .trim();
      if (/study/i.test(line) && !/study/i.test(variant)) {
        variant += " + Study";
      }
      currentBlock = {
        bhkNum,
        label: variant,
        lines: [line],
      };
      blocks.push(currentBlock);
    } else if (currentBlock) {
      currentBlock.lines.push(line);
    }
  }

  const allBhkNums = new Set<string>(landBhkHint);
  const allAreas: number[] = [];
  const allPricesLakhs: number[] = [];
  const floorPlans: ParsedFloorPlan[] = [];
  let anyPlus = false;
  let anyApprox = false;
  let pricingNote: string | null = null;

  if (blocks.length > 0) {
    for (const block of blocks) {
      allBhkNums.add(block.bhkNum);
      const joined = block.lines.join(" ");
      const areas = extractAreasSqftFromText(joined);
      const priceInfo = extractPricesInLakhsFromText(joined);

      if (priceInfo.hasPlus) anyPlus = true;
      if (priceInfo.isApprox) anyApprox = true;
      if (priceInfo.extraNotes && !pricingNote) pricingNote = priceInfo.extraNotes;

      areas.forEach((a) => allAreas.push(a));
      priceInfo.lakhs.forEach((p) => allPricesLakhs.push(p));

      const minA = areas.length > 0 ? Math.min(...areas) : null;
      const maxA = areas.length > 0 ? Math.max(...areas) : null;
      const areaSqft =
        minA && maxA
          ? minA === maxA
            ? `${minA.toLocaleString("en-IN")} sq.ft`
            : `${minA.toLocaleString("en-IN")} – ${maxA.toLocaleString("en-IN")} sq.ft`
          : "Area TBA";

      const minP = priceInfo.lakhs.length > 0 ? Math.min(...priceInfo.lakhs) : null;
      const maxP = priceInfo.lakhs.length > 0 ? Math.max(...priceInfo.lakhs) : null;
      let priceNote = "Price on Request";
      if (minP !== null && maxP !== null) {
        if (Math.abs(minP - maxP) < 0.01) {
          priceNote = `${/from/i.test(joined) ? "From " : ""}${formatLakhsCompact(minP)}${priceInfo.hasPlus ? "+" : ""}`;
        } else {
          priceNote = `${formatLakhsCompact(minP)} – ${formatLakhsCompact(maxP)}${priceInfo.hasPlus ? "+" : ""}`;
        }
      }

      floorPlans.push({
        title: block.label.includes("Comfort") || block.label.includes("Grand")
          ? block.label
          : `${block.label} Residence`,
        config: `${block.bhkNum} BHK`,
        areaSqft,
        priceNote,
        image: defaultImg,
      });
    }
  } else {
    // Fallback if no BHK labels found (e.g. Plots or Commercial)
    const areas = extractAreasSqftFromText(text);
    const priceInfo = extractPricesInLakhsFromText(text);
    areas.forEach((a) => allAreas.push(a));
    priceInfo.lakhs.forEach((p) => allPricesLakhs.push(p));
    anyPlus = priceInfo.hasPlus;
    anyApprox = priceInfo.isApprox;
    pricingNote = priceInfo.extraNotes;
  }

  const areaMinSqft = allAreas.length > 0 ? Math.min(...allAreas) : null;
  const areaMaxSqft = allAreas.length > 0 ? Math.max(...allAreas) : null;
  const priceMinLakhs = allPricesLakhs.length > 0 ? Math.min(...allPricesLakhs) : null;
  const priceMaxLakhs = allPricesLakhs.length > 0 ? Math.max(...allPricesLakhs) : null;

  let priceDisplay = "Price on Request (Indicative)";
  if (priceMinLakhs !== null && priceMaxLakhs !== null) {
    if (Math.abs(priceMinLakhs - priceMaxLakhs) < 0.01) {
      priceDisplay = `${formatLakhsCompact(priceMinLakhs)}${anyPlus ? "+" : ""}`;
    } else {
      priceDisplay = `${formatLakhsCompact(priceMinLakhs)} – ${formatLakhsCompact(priceMaxLakhs)}${anyPlus ? "+" : ""}`;
    }
    if (anyApprox) {
      priceDisplay += " (Approx.)";
    }
  }

  const sortedBhks = Array.from(allBhkNums).sort((a, b) => parseFloat(a) - parseFloat(b));
  const bhkTags =
    sortedBhks.length > 0 ? sortedBhks.join(",") : category === "PLOT" ? "PLOT" : "2,3";
  const configurations =
    sortedBhks.length > 0
      ? formatBhkList(sortedBhks)
      : category === "PLOT"
      ? areaMinSqft && areaMaxSqft
        ? `${areaMinSqft} – ${areaMaxSqft} sq.ft Plots`
        : "Residential Plots"
      : "2 & 3 BHK";

  return {
    configurations,
    bhkTags,
    areaMinSqft,
    areaMaxSqft,
    priceMinLakhs,
    priceMaxLakhs,
    priceDisplay,
    priceQualifier: priceMinLakhs !== null && !anyApprox ? "CONFIRMED" : "INDICATIVE",
    floorPlans,
    pricingNote,
  };
}

function formatBhkList(bhks: string[]): string {
  if (bhks.length === 0) return "2 & 3 BHK";
  if (bhks.length === 1) return `${bhks[0]} BHK`;
  return `${bhks.slice(0, -1).join(", ")} & ${bhks[bhks.length - 1]} BHK`;
}

function parseSpecification(rawSpec: string): {
  highlights: string[];
  amenities: string[];
  mapUrl: string | null;
  specTextClean: string;
} {
  const cleaned = cleanText(rawSpec);
  if (!cleaned) {
    return {
      highlights: [],
      amenities: ["Clubhouse", "Landscaped Gardens", "24/7 Security"],
      mapUrl: null,
      specTextClean: "",
    };
  }

  const mapMatch = cleaned.match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.com)[^\s)]+/i);
  const mapUrl = mapMatch ? mapMatch[0] : null;

  const lines = cleaned
    .split(/\n+/)
    .map((l) =>
      l
        .replace(/^[\d]+[.)]\s*/, "")
        .replace(/^[*•\-–]+\s*/, "")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter((l) => l.length > 2 && (!mapUrl || !l.includes(mapUrl)));

  const highlights = lines.slice(0, 8);

  // Extract recognizable amenities
  const amenitySet = new Set<string>();
  const clubMatch = cleaned.match(/(\d[\d,]*\s*(?:sft|sq\.?\s*ft)\s*(?:exclusive\s*)?club\s*house|club\s*house\s*[-:]?\s*\d[\d,]*\s*(?:sft|sq\.?\s*ft))/i);
  if (clubMatch) {
    amenitySet.add(clubMatch[0].replace(/\s+/g, " ").replace(/sft/gi, "sq.ft").trim());
  } else if (/club\s*house/i.test(cleaned)) {
    amenitySet.add("Luxury Clubhouse");
  }
  if (/swimming\s*pool|pool/i.test(cleaned)) amenitySet.add("Swimming Pool");
  if (/landscaped|garden|open\s*space/i.test(cleaned)) {
    const openMatch = cleaned.match(/(\d{2}\s*%?\+?\s*open\s*space|more\s*than\s*\d{2}%\s*open\s*space)/i);
    amenitySet.add(openMatch ? openMatch[0].replace(/\s+/g, " ").trim() : "Landscaped Gardens");
  }
  if (/vastu/i.test(cleaned)) amenitySet.add("Vastu Compliant");
  if (/sustainab/i.test(cleaned)) amenitySet.add("Sustainable Architecture");
  if (/no\s*common\s*wall/i.test(cleaned)) amenitySet.add("No Common Walls");
  if (/gym|fitness/i.test(cleaned)) amenitySet.add("Fitness Centre");
  if (/24\/7|security/i.test(cleaned)) amenitySet.add("24/7 Security");

  const amenityCountMatch = cleaned.match(/amenities\s*[-:]?\s*(\d+\+)/i);
  if (amenityCountMatch) {
    amenitySet.add(`${amenityCountMatch[1]} Lifestyle Amenities`);
  }

  if (amenitySet.size === 0) {
    amenitySet.add("Clubhouse");
    amenitySet.add("Landscaped Gardens");
    amenitySet.add("24/7 Security");
  }

  return {
    highlights,
    amenities: Array.from(amenitySet),
    mapUrl,
    specTextClean: lines.join(". "),
  };
}

function matchBuilder(
  explicitBuilder: string,
  projectTitle: string,
  builders: LookupBuilder[]
): { builderId: string | null; builderName: string; matchedExisting: boolean } {
  const candidates: string[] = [];
  if (explicitBuilder.trim()) {
    candidates.push(explicitBuilder.trim());
  }

  for (const pref of KNOWN_DEVELOPER_PREFIXES) {
    if (pref.pattern.test(projectTitle)) {
      candidates.push(pref.canonical);
      break;
    }
  }

  const firstWord = projectTitle.trim().split(/\s+/)[0] || "";
  if (firstWord.length >= 2) {
    candidates.push(firstWord);
  }

  for (const cand of candidates) {
    const candLow = cand.toLowerCase();
    const candFirst = candLow.split(/\s+/)[0];
    const match = builders.find((b) => {
      const bLow = b.name.toLowerCase();
      return (
        bLow === candLow ||
        bLow.includes(candLow) ||
        candLow.includes(bLow) ||
        (candFirst.length >= 3 && bLow.startsWith(candFirst))
      );
    });
    if (match) {
      return { builderId: match.id, builderName: match.name, matchedExisting: true };
    }
  }

  const fallbackName =
    candidates[0] || (firstWord ? `${smartTitleCase(firstWord)} Group` : "Moksha Curated Developer");

  return { builderId: null, builderName: fallbackName, matchedExisting: false };
}

function matchCityAndLocality(
  rawLocation: string,
  rawCity: string,
  cities: LookupCity[],
  localities: LookupLocality[],
  rowIndex: number
): {
  cityId: string;
  cityName: string;
  localityId: string;
  localityName: string;
  localityInferred: boolean;
  lat: number;
  lng: number;
} {
  const defaultCity =
    cities.find((c) => c.slug === "bangalore" || /bengaluru|bangalore/i.test(c.name)) || cities[0];
  let matchedCity = defaultCity;

  const combinedCityText = `${rawCity} ${rawLocation}`.toLowerCase();
  for (const c of cities) {
    if (combinedCityText.includes(c.name.toLowerCase()) || combinedCityText.includes(c.slug)) {
      matchedCity = c;
      break;
    }
  }

  const cityLocalities = localities.filter((l) => l.cityId === matchedCity.id);
  const locLower = rawLocation.toLowerCase();

  // 1. Direct locality name match
  let matchedLocality = cityLocalities.find(
    (l) => locLower.includes(l.name.toLowerCase()) || locLower.includes(l.slug.replace(/-/g, " "))
  );
  let localityInferred = false;
  let latOffset: [number, number] = [0, 0];

  // 2. Alias keyword match (e.g. Soukya Road / Katamnallur / Golden Triangle -> Whitefield)
  if (!matchedLocality) {
    for (const alias of LOCALITY_KEYWORD_ALIASES) {
      if (alias.keywords.some((kw) => locLower.includes(kw))) {
        const found = cityLocalities.find((l) => l.slug === alias.slug);
        if (found) {
          matchedLocality = found;
          localityInferred = true;
          if (alias.latOffset) latOffset = alias.latOffset;
          break;
        }
      }
    }
  }

  // 3. Fallback to first locality (Whitefield) with warning flag
  if (!matchedLocality) {
    matchedLocality = cityLocalities.find((l) => l.slug === "whitefield") || cityLocalities[0] || localities[0];
    localityInferred = true;
  }

  const baseCoords = LOCALITY_COORDS[matchedLocality.slug] || { lat: 12.9716, lng: 77.5946 };
  // Slight deterministic jitter so pins from the same locality don't stack on identical pixels
  const jitterLat = ((rowIndex % 7) - 3) * 0.0028 + latOffset[0];
  const jitterLng = (((rowIndex * 3) % 7) - 3) * 0.0028 + latOffset[1];

  return {
    cityId: matchedCity.id,
    cityName: matchedCity.name,
    localityId: matchedLocality.id,
    localityName: matchedLocality.name,
    localityInferred,
    lat: Number((baseCoords.lat + jitterLat).toFixed(5)),
    lng: Number((baseCoords.lng + jitterLng).toFixed(5)),
  };
}

export function parseRawRowToCandidate(
  rawRow: Record<string, string>,
  mapping: ColumnMapping,
  rowIndex: number,
  lookups: {
    builders: LookupBuilder[];
    cities: LookupCity[];
    localities: LookupLocality[];
  }
): ParsedProjectCandidate {
  const get = (key: CanonicalColumnKey) => {
    const col = mapping[key];
    return col ? cleanText(rawRow[col]) : "";
  };

  const rawTitle = get("title");
  const title = smartTitleCase(rawTitle || `Untitled Project ${rowIndex}`);
  const rawType = get("type");
  const rawLocation = get("location");
  const rawPossession = get("possessionDate");
  const rawLand = get("totalLand");
  const rawDimPrice = get("dimensionsAndPrices");
  const rawSpec = get("specification");
  const rawStage = get("stage");
  const rawBuilder = get("builder");
  const rawCity = get("city");
  const rawRera = get("reraNumber");

  const warnings: string[] = [];
  if (!rawTitle) warnings.push("Missing project name");

  const { category, isSoldOut } = parseCategoryAndSoldOut(rawType);
  if (isSoldOut) {
    warnings.push("Marked SOLD OUT in spreadsheet — review status before publishing");
  }

  const { possessionDate, reraNote, reraNumber: parsedRera } = parsePossessionAndRera(rawPossession);
  const reraNumber = rawRera || parsedRera || null;
  const reraStatus: ParsedProjectCandidate["reraStatus"] = reraNumber
    ? "VERIFIED"
    : "PENDING_VERIFICATION";

  const status = inferStatus(rawStage, rawPossession, rawSpec, isSoldOut);
  const landInfo = parseTotalLand(rawLand);
  const dimPrice = parseDimensionsAndPrices(rawDimPrice, category, landInfo.landBhkHint);
  const specInfo = parseSpecification(rawSpec);

  const builderInfo = matchBuilder(rawBuilder, title, lookups.builders);
  if (!builderInfo.matchedExisting) {
    warnings.push(`New builder "${builderInfo.builderName}" will be created on import`);
  }

  const locInfo = matchCityAndLocality(
    rawLocation,
    rawCity,
    lookups.cities,
    lookups.localities,
    rowIndex
  );
  if (locInfo.localityInferred) {
    warnings.push(`Locality mapped to ${locInfo.localityName} — please verify`);
  }

  if (dimPrice.priceMinLakhs === null) {
    warnings.push("No pricing found in sheet — set to Price on Request");
  }

  const cleanAddress = rawLocation
    ? rawLocation.replace(/\n+/g, ", ").replace(/\s*,\s*/g, ", ").replace(/,\s*$/, "")
    : `${locInfo.localityName}, ${locInfo.cityName}`;

  const highlights = [...landInfo.landHighlights, ...specInfo.highlights];
  if (dimPrice.pricingNote) {
    highlights.push(`Pricing Note: ${dimPrice.pricingNote}`);
  }
  if (isSoldOut) {
    highlights.unshift("Developer Inventory Status: Sold Out (Resale / Waitlist Enquiries)");
  }

  const summaryParts = [
    `${title} by ${builderInfo.builderName} is an upcoming ${category.toLowerCase().replace("_", " ")} development in ${cleanAddress}.`,
    landInfo.totalLandArea
      ? `Spread across ${landInfo.totalLandArea}${landInfo.unitsCount ? ` with ${landInfo.unitsCount} residences` : ""}${landInfo.towersCount ? ` across ${landInfo.towersCount} towers` : ""}.`
      : "",
    `Offering ${dimPrice.configurations}${dimPrice.areaMinSqft && dimPrice.areaMaxSqft ? ` (${dimPrice.areaMinSqft.toLocaleString("en-IN")} – ${dimPrice.areaMaxSqft.toLocaleString("en-IN")} sq.ft)` : ""}.`,
    specInfo.specTextClean ? specInfo.specTextClean : "",
    reraNote ? `RERA Timeline: ${reraNote}.` : "",
  ].filter(Boolean);

  return {
    rowIndex,
    rawRow,
    title,
    slugBase: slugify(title) || `project-${rowIndex}`,
    builderId: builderInfo.builderId,
    builderName: builderInfo.builderName,
    builderMatchedExisting: builderInfo.matchedExisting,
    cityId: locInfo.cityId,
    cityName: locInfo.cityName,
    localityId: locInfo.localityId,
    localityName: locInfo.localityName,
    localityInferred: locInfo.localityInferred,
    address: cleanAddress,
    latitude: locInfo.lat,
    longitude: locInfo.lng,
    category,
    status,
    isSoldOut,
    priceMinLakhs: dimPrice.priceMinLakhs,
    priceMaxLakhs: dimPrice.priceMaxLakhs,
    priceDisplay: dimPrice.priceDisplay,
    priceQualifier: dimPrice.priceQualifier,
    configurations: dimPrice.configurations,
    bhkTags: dimPrice.bhkTags,
    areaMinSqft: dimPrice.areaMinSqft,
    areaMaxSqft: dimPrice.areaMaxSqft,
    totalLandArea: landInfo.totalLandArea,
    towersCount: landInfo.towersCount,
    unitsCount: landInfo.unitsCount,
    possessionDate,
    reraNumber,
    reraStatus,
    description: summaryParts.join(" "),
    highlights: Array.from(new Set(highlights)).slice(0, 10),
    amenities: specInfo.amenities,
    floorPlans: dimPrice.floorPlans,
    images: CATEGORY_DEFAULT_IMAGES[category],
    mapUrl: specInfo.mapUrl,
    warnings,
  };
}

// ============================================================================
// Smart Duplicate Detection (Exact, Base-Name, Fuzzy Bigram + Token, In-Sheet)
// ============================================================================

function normalizeForComparison(str: string): string {
  return str
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeFullAlphaNum(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getBigrams(str: string): Set<string> {
  const s = str.replace(/\s+/g, "");
  const out = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) {
    out.add(s.slice(i, i + 2));
  }
  return out;
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const bigA = getBigrams(a);
  const bigB = getBigrams(b);
  if (bigA.size === 0 || bigB.size === 0) return 0;
  let intersection = 0;
  for (const bg of bigA) {
    if (bigB.has(bg)) intersection++;
  }
  return (2 * intersection) / (bigA.size + bigB.size);
}

function tokenJaccard(a: string, b: string): number {
  const tokA = new Set(a.split(" ").filter(Boolean));
  const tokB = new Set(b.split(" ").filter(Boolean));
  if (tokA.size === 0 || tokB.size === 0) return 0;
  let inter = 0;
  for (const t of tokA) {
    if (tokB.has(t)) inter++;
  }
  return inter / (tokA.size + tokB.size - inter);
}

function computeFieldDiffs(
  incoming: ParsedProjectCandidate,
  existing: ExistingProjectSnapshot
): DuplicateFieldDiff[] {
  const diffs: DuplicateFieldDiff[] = [];
  if (incoming.priceDisplay !== existing.priceDisplay) {
    diffs.push({
      field: "Price",
      existingValue: existing.priceDisplay,
      incomingValue: incoming.priceDisplay,
    });
  }
  if ((incoming.possessionDate || "TBA") !== (existing.possessionDate || "TBA")) {
    diffs.push({
      field: "Possession",
      existingValue: existing.possessionDate || "TBA",
      incomingValue: incoming.possessionDate || "TBA",
    });
  }
  if (incoming.status !== existing.status) {
    diffs.push({
      field: "Stage",
      existingValue: existing.status.replace(/_/g, " "),
      incomingValue: incoming.status.replace(/_/g, " "),
    });
  }
  if (incoming.configurations !== existing.configurations) {
    diffs.push({
      field: "Configurations",
      existingValue: existing.configurations,
      incomingValue: incoming.configurations,
    });
  }
  if (incoming.totalLandArea && incoming.totalLandArea !== existing.totalLandArea) {
    diffs.push({
      field: "Land Area",
      existingValue: existing.totalLandArea || "—",
      incomingValue: incoming.totalLandArea,
    });
  }
  if (incoming.unitsCount && incoming.unitsCount !== existing.unitsCount) {
    diffs.push({
      field: "Units",
      existingValue: existing.unitsCount ? String(existing.unitsCount) : "—",
      incomingValue: String(incoming.unitsCount),
    });
  }
  return diffs;
}

export function detectDuplicatesForBatch(
  candidates: ParsedProjectCandidate[],
  existingProjects: ExistingProjectSnapshot[]
): PreviewRowResult[] {
  const results: PreviewRowResult[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    const candFull = normalizeFullAlphaNum(cand.title);
    const candBase = normalizeForComparison(cand.title);

    let bestDbMatch: {
      project: ExistingProjectSnapshot;
      score: number;
      exact: boolean;
      reasons: string[];
    } | null = null;

    for (const ex of existingProjects) {
      const reasons: string[] = [];
      let score = 0;
      let exact = false;

      // 1. RERA exact match
      if (
        cand.reraNumber &&
        ex.reraNumber &&
        cand.reraNumber.trim().toUpperCase() === ex.reraNumber.trim().toUpperCase()
      ) {
        score = 100;
        exact = true;
        reasons.push(`Identical RERA ID (${cand.reraNumber})`);
      }

      const exFull = normalizeFullAlphaNum(ex.title);
      const exBase = normalizeForComparison(ex.title);

      // 2. Exact title match
      if (!exact && candFull && exFull && candFull === exFull) {
        score = 100;
        exact = true;
        reasons.push(`Exact project name match with "${ex.title}"`);
      }

      // 3. Base name match (e.g. ignoring parenthetical "(Magnus)" or "(Phase 2)")
      if (!exact && candBase && exBase && candBase.length >= 5 && candBase === exBase) {
        score = Math.max(score, 93);
        reasons.push(`Matches base project name "${ex.title}"`);
      }

      // 4. Fuzzy similarity + containment
      if (!exact) {
        const dice = diceSimilarity(candFull, exFull);
        const jaccard = tokenJaccard(candFull, exFull);
        let sim = Math.max(dice, jaccard * 0.95);

        // Containment boost (e.g., "Brigade Citrine" vs "Brigade Citrine Whitefield")
        if (
          candBase.length >= 6 &&
          exBase.length >= 6 &&
          (candBase.includes(exBase) || exBase.includes(candBase))
        ) {
          sim = Math.max(sim, 0.84);
        }

        // Context boost when same locality or same builder
        if (sim >= 0.62) {
          if (cand.localityId === ex.localityId) {
            sim = Math.min(0.96, sim + 0.06);
            reasons.push(`Same locality (${ex.localityName})`);
          }
          if (cand.builderId && cand.builderId === ex.builderId) {
            sim = Math.min(0.97, sim + 0.06);
            reasons.push(`Same builder (${ex.builderName})`);
          }
        }

        const pct = Math.round(sim * 100);
        if (pct >= 74 && pct > score) {
          score = pct;
          reasons.unshift(`${pct}% name similarity with "${ex.title}"`);
        }
      }

      // 5. Google Maps URL match
      if (cand.mapUrl && ex.description.includes(cand.mapUrl)) {
        score = Math.max(score, 95);
        reasons.push("Same Google Maps location link");
      }

      if (score >= 74 && (!bestDbMatch || score > bestDbMatch.score)) {
        bestDbMatch = {
          project: ex,
          score,
          exact,
          reasons: Array.from(new Set(reasons)),
        };
      }
    }

    // Also check intra-sheet duplicates against earlier rows in this batch
    let bestInSheet: {
      rowIndex: number;
      title: string;
      score: number;
      exact: boolean;
      reasons: string[];
    } | null = null;

    for (let j = 0; j < i; j++) {
      const prev = candidates[j];
      const prevFull = normalizeFullAlphaNum(prev.title);
      const prevBase = normalizeForComparison(prev.title);

      if (candFull && prevFull && candFull === prevFull) {
        bestInSheet = {
          rowIndex: prev.rowIndex,
          title: prev.title,
          score: 100,
          exact: true,
          reasons: [`Duplicate of Row #${prev.rowIndex} ("${prev.title}") in this spreadsheet`],
        };
        break;
      }

      const sim = Math.max(diceSimilarity(candFull, prevFull), tokenJaccard(candFull, prevFull));
      const baseMatch = candBase.length >= 5 && candBase === prevBase;
      const pct = baseMatch ? 92 : Math.round(sim * 100);
      if (pct >= 78 && (!bestInSheet || pct > bestInSheet.score)) {
        bestInSheet = {
          rowIndex: prev.rowIndex,
          title: prev.title,
          score: pct,
          exact: false,
          reasons: [`${pct}% similar to Row #${prev.rowIndex} ("${prev.title}") in this spreadsheet`],
        };
      }
    }

    // Prefer exact DB match, then exact in-sheet match, then highest similarity match
    let duplicate: DuplicateMatchInfo | null = null;
    if (bestDbMatch && (!bestInSheet || bestDbMatch.score >= bestInSheet.score)) {
      duplicate = {
        kind: bestDbMatch.exact ? "EXACT_DB" : "SIMILAR_DB",
        confidence: bestDbMatch.score,
        reasons: bestDbMatch.reasons,
        existingProject: bestDbMatch.project,
        fieldDiffs: computeFieldDiffs(cand, bestDbMatch.project),
      };
    } else if (bestInSheet) {
      duplicate = {
        kind: bestInSheet.exact ? "IN_SHEET_EXACT" : "IN_SHEET_SIMILAR",
        confidence: bestInSheet.score,
        reasons: bestInSheet.reasons,
        inSheetRowIndex: bestInSheet.rowIndex,
        inSheetTitle: bestInSheet.title,
        fieldDiffs: [],
      };
    }

    const recommendedAction: PreviewRowResult["recommendedAction"] = duplicate
      ? "SKIP"
      : "CREATE";

    results.push({
      candidate: cand,
      duplicate,
      recommendedAction,
    });
  }

  return results;
}
