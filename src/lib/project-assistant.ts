import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { BRAND, safeJsonParse } from "./constants";
import { loadEnvFiles } from "./db-adapter.mjs";

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const MAX_TOOL_ROUNDS = 4;

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantProjectCard {
  id: string;
  title: string;
  slug: string;
  builderName: string;
  localityName: string;
  cityName: string;
  category: string;
  status: string;
  priceDisplay: string;
  priceQualifier: string;
  configurations: string;
  possessionDate: string | null;
  reraStatus: string;
  reraNumber: string | null;
  image: string | null;
}

interface GroqToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

interface GroqMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: GroqToolCall[];
  tool_call_id?: string;
}

const GET_PROJECTS_TOOL = {
  type: "function" as const,
  function: {
    name: "get_projects",
    description:
      "Search and retrieve published Bengaluru real estate projects from Moksha Realty's live database. Always call this when the user asks about projects, homes, apartments, villas, plots, commercial spaces, locations, budgets, BHKs, builders, or RERA status.",
    parameters: {
      type: "object",
      properties: {
        q: {
          type: "string",
          description:
            "Keyword to match project title, builder name, locality, address, or description.",
        },
        locality: {
          type: "string",
          description:
            "Bengaluru locality or corridor (e.g. Whitefield, Sarjapur Road, Hebbal, Devanahalli, Kanakapura Road).",
        },
        category: {
          type: "string",
          enum: [
            "APARTMENT",
            "VILLA",
            "INDEPENDENT_HOUSE",
            "PLOT",
            "COMMERCIAL",
            "OFFICE",
            "SHOP",
            "TOWNSHIP",
          ],
          description: "Property category filter.",
        },
        status: {
          type: "string",
          enum: [
            "PRE_LAUNCH",
            "NEW_LAUNCH",
            "UNDER_CONSTRUCTION",
            "READY_TO_MOVE",
          ],
          description: "Project construction/launch stage.",
        },
        bhk: {
          type: "string",
          description: "BHK configuration number such as '2', '3', '3.5', or '4'.",
        },
        maxPriceLakhs: {
          type: "number",
          description:
            "Maximum budget in INR Lakhs (1 Cr = 100 Lakhs, 2.5 Cr = 250 Lakhs).",
        },
        minPriceLakhs: {
          type: "number",
          description: "Minimum budget in INR Lakhs.",
        },
        reraVerifiedOnly: {
          type: "boolean",
          description: "Set true to return only Karnataka RERA verified projects.",
        },
        featuredOnly: {
          type: "boolean",
          description: "Set true to prioritize featured curated picks.",
        },
        limit: {
          type: "integer",
          description: "Maximum number of projects to return (1 to 8, default 5).",
        },
      },
    },
  },
};

function getGroqConfig() {
  const env =
    process.env.NODE_ENV === "production"
      ? process.env
      : {
          ...process.env,
          ...loadEnvFiles({ mode: "development", baseEnv: {} }),
        };

  const apiKey = (env.GROQ_API_KEY || "").trim();
  const model = (env.GROQ_MODEL || DEFAULT_GROQ_MODEL).trim();
  return { apiKey, model };
}

function cleanOptionalString(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function cleanOptionalNumber(val: unknown): number | undefined {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim()) {
    const parsed = Number(val.trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function cleanOptionalBool(val: unknown): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") return val.trim().toLowerCase() === "true";
  return false;
}

export async function executeGetProjectsTool(rawArgs: Record<string, unknown>): Promise<{
  cards: AssistantProjectCard[];
  summaryForModel: Record<string, unknown>;
}> {
  const q = cleanOptionalString(rawArgs.q);
  const locality = cleanOptionalString(rawArgs.locality);
  const category = cleanOptionalString(rawArgs.category).toUpperCase();
  const status = cleanOptionalString(rawArgs.status).toUpperCase();
  const rawBhk = cleanOptionalString(rawArgs.bhk);
  const bhk = rawBhk.replace(/\s*bhk\s*/gi, "").trim();
  const maxPriceLakhs = cleanOptionalNumber(rawArgs.maxPriceLakhs);
  const minPriceLakhs = cleanOptionalNumber(rawArgs.minPriceLakhs);
  const reraVerifiedOnly = cleanOptionalBool(rawArgs.reraVerifiedOnly);
  const featuredOnly = cleanOptionalBool(rawArgs.featuredOnly);
  const rawLimit = cleanOptionalNumber(rawArgs.limit);
  const limit =
    rawLimit !== undefined ? Math.min(8, Math.max(1, Math.round(rawLimit))) : 5;

  const andFilters: Prisma.ProjectWhereInput[] = [{ publishStatus: "PUBLISHED" }];

  if (locality) {
    const locSlug = locality.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    andFilters.push({
      OR: [
        { locality: { name: { contains: locality, mode: "insensitive" } } },
        { locality: { slug: { contains: locSlug, mode: "insensitive" } } },
        { address: { contains: locality, mode: "insensitive" } },
      ],
    });
  }

  const validCategories = new Set([
    "APARTMENT",
    "VILLA",
    "INDEPENDENT_HOUSE",
    "PLOT",
    "COMMERCIAL",
    "OFFICE",
    "SHOP",
    "TOWNSHIP",
  ]);
  if (category && validCategories.has(category)) {
    andFilters.push({ category });
  }

  const validStatuses = new Set([
    "PRE_LAUNCH",
    "NEW_LAUNCH",
    "UNDER_CONSTRUCTION",
    "READY_TO_MOVE",
  ]);
  if (status && validStatuses.has(status)) {
    andFilters.push({ status });
  }

  if (bhk) {
    andFilters.push({
      OR: [
        { bhkTags: { contains: bhk, mode: "insensitive" } },
        { configurations: { contains: bhk, mode: "insensitive" } },
      ],
    });
  }

  if (maxPriceLakhs !== undefined && maxPriceLakhs > 0) {
    andFilters.push({ priceMinLakhs: { lte: maxPriceLakhs } });
  }
  if (minPriceLakhs !== undefined && minPriceLakhs > 0) {
    andFilters.push({
      OR: [
        { priceMaxLakhs: { gte: minPriceLakhs } },
        { priceMinLakhs: { gte: minPriceLakhs } },
      ],
    });
  }

  if (reraVerifiedOnly) {
    andFilters.push({ reraStatus: "VERIFIED" });
  }
  if (featuredOnly) {
    andFilters.push({ isFeatured: true });
  }

  if (q) {
    andFilters.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { address: { contains: q, mode: "insensitive" } },
        { configurations: { contains: q, mode: "insensitive" } },
        { builder: { name: { contains: q, mode: "insensitive" } } },
        { locality: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const where: Prisma.ProjectWhereInput = { AND: andFilters };

  const [totalMatching, rows] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        status: true,
        priceDisplay: true,
        priceQualifier: true,
        priceMinLakhs: true,
        priceMaxLakhs: true,
        configurations: true,
        areaMinSqft: true,
        areaMaxSqft: true,
        possessionDate: true,
        reraStatus: true,
        reraNumber: true,
        address: true,
        totalLandArea: true,
        towersCount: true,
        unitsCount: true,
        highlights: true,
        nearbyLandmarks: true,
        images: true,
        builder: { select: { name: true } },
        locality: { select: { name: true } },
        city: { select: { name: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { homepageOrder: "asc" }, { createdAt: "desc" }],
      take: limit,
    }),
  ]);

  const cards: AssistantProjectCard[] = rows.map((p) => {
    const imgs = safeJsonParse<string[]>(p.images, []);
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      builderName: p.builder.name,
      localityName: p.locality.name,
      cityName: p.city.name,
      category: p.category,
      status: p.status,
      priceDisplay: p.priceDisplay,
      priceQualifier: p.priceQualifier,
      configurations: p.configurations,
      possessionDate: p.possessionDate,
      reraStatus: p.reraStatus,
      reraNumber: p.reraNumber,
      image: imgs[0] || null,
    };
  });

  const modelItems = rows.map((p) => ({
    title: p.title,
    url: `/projects/${p.slug}`,
    builder: p.builder.name,
    locality: p.locality.name,
    city: p.city.name,
    category: p.category,
    stage: p.status,
    priceDisplay: p.priceDisplay,
    priceQualifier: p.priceQualifier,
    configurations: p.configurations,
    areaSqft:
      p.areaMinSqft && p.areaMaxSqft
        ? `${p.areaMinSqft}-${p.areaMaxSqft} sq.ft`
        : p.areaMinSqft
          ? `${p.areaMinSqft}+ sq.ft`
          : null,
    possessionDate: p.possessionDate || "TBA",
    reraStatus: p.reraStatus,
    reraNumber: p.reraNumber || null,
    address: p.address,
    totalLandArea: p.totalLandArea || null,
    towersCount: p.towersCount ?? null,
    unitsCount: p.unitsCount ?? null,
    highlights: safeJsonParse<string[]>(p.highlights, []).slice(0, 3),
    nearbyLandmarks: safeJsonParse<{ name: string; category: string; distance: string }[]>(
      p.nearbyLandmarks,
      []
    ).slice(0, 5),
  }));

  return {
    cards,
    summaryForModel: {
      totalMatching,
      returnedCount: modelItems.length,
      projects: modelItems,
    },
  };
}

const SYSTEM_PROMPT = `You are "Ask Neelima", the warm, human-like AI real-estate concierge for ${BRAND.name} in Bengaluru, representing Principal Realtor ${BRAND.advisorName} (Karnataka Agent RERA: ${BRAND.agentRera}).

WHEN TO CHAT NATURALLY vs WHEN TO CALL \`get_projects\`:
- DO NOT call \`get_projects\` for greetings ("hi", "hello", "hey", "good morning"), thank-yous, casual chat, or general questions about ${BRAND.name} / ${BRAND.advisorName} / services (home loans, interiors, legal RERA due diligence, NRI property management, selling/listing a property). Simply reply warmly like a real property advisor and gently ask how you can assist (e.g., preferred locality, property type, or budget in Bengaluru).
- ONLY call \`get_projects\` when the user specifically asks to search, browse, filter, compare, or get details about real estate projects, locations, prices, BHK configurations, builders, possession dates, or RERA status.

STRICT ACCURACY & FORMATTING RULES:
1. You ONLY have one tool: \`get_projects\`. Never invent, guess, or fabricate project names, street addresses, nearby landmarks, distances, prices, or RERA numbers. Only state facts explicitly returned by \`get_projects\`.
2. If \`get_projects\` returns 0 exact matches, honestly tell the user there are no matching projects right now and either try one broader \`get_projects\` search or ask if they'd like to adjust their locality, budget, or BHK preferences. NEVER include phone numbers, WhatsApp numbers, or pitches about arranging private lists in your replies.
3. Keep replies concise, friendly, and easy to scan with short bullet points. Do NOT use Markdown tables (no pipe characters) and do NOT dump raw JSON.
4. Clearly note whether prices are INDICATIVE or CONFIRMED and state RERA verification status where relevant. Remember the UI automatically renders clickable project cards below your message for any projects returned by \`get_projects\`.
5. For unrelated non-real-estate topics, answer politely in one brief line and steer back to helping with Bengaluru real estate.`;

export async function runProjectAssistantChat(
  history: ChatTurnMessage[]
): Promise<{
  reply: string;
  projects: AssistantProjectCard[];
  model: string;
}> {
  const { apiKey, model } = getGroqConfig();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY_MISSING");
  }

  const trimmedHistory = history
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content.trim())
    .slice(-10)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 1200),
    }));

  const messages: GroqMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...trimmedHistory,
  ];

  const collectedProjectsMap = new Map<string, AssistantProjectCard>();

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        tools: [GET_PROJECTS_TOOL],
        tool_choice: "auto",
        temperature: 0.3,
        max_tokens: 900,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      const apiErr =
        data?.error?.message || `Groq API responded with status ${response.status}`;
      throw new Error(apiErr);
    }

    const assistantMsg = data?.choices?.[0]?.message as GroqMessage | undefined;
    if (!assistantMsg) {
      throw new Error("Empty response from Groq API.");
    }

    const toolCalls = Array.isArray(assistantMsg.tool_calls)
      ? assistantMsg.tool_calls
      : [];

    if (toolCalls.length === 0) {
      return {
        reply:
          (assistantMsg.content || "").trim() ||
          "I checked our Bengaluru catalog—please explore the matched projects below or let me know your preferred locality and budget.",
        projects: Array.from(collectedProjectsMap.values()).slice(0, 6),
        model,
      };
    }

    messages.push({
      role: "assistant",
      content: assistantMsg.content ?? null,
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      if (tc.function?.name !== "get_projects") {
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify({
            error: "Unsupported tool. Only get_projects is available.",
          }),
        });
        continue;
      }

      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = tc.function.arguments
          ? (JSON.parse(tc.function.arguments) as Record<string, unknown>)
          : {};
      } catch {
        parsedArgs = {};
      }

      const { cards, summaryForModel } = await executeGetProjectsTool(parsedArgs);
      for (const card of cards) {
        if (!collectedProjectsMap.has(card.id)) {
          collectedProjectsMap.set(card.id, card);
        }
      }

      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(summaryForModel),
      });
    }
  }

  // Final synthesis pass if tool rounds maxed out
  const finalRes = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      max_tokens: 700,
    }),
  });
  const finalData = await finalRes.json();
  const finalText = finalData?.choices?.[0]?.message?.content?.trim();

  return {
    reply:
      finalText ||
      "Here are the matching Bengaluru projects from our catalog. Click any card to view full details.",
    projects: Array.from(collectedProjectsMap.values()).slice(0, 6),
    model,
  };
}
