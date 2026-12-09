import { NextRequest, NextResponse } from "next/server";
import {
  ChatTurnMessage,
  runProjectAssistantChat,
} from "@/lib/project-assistant";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];

    const history: ChatTurnMessage[] = rawMessages
      .filter(
        (m: unknown): m is { role: "user" | "assistant"; content: string } =>
          Boolean(m) &&
          typeof m === "object" &&
          ((m as { role?: string }).role === "user" ||
            (m as { role?: string }).role === "assistant") &&
          typeof (m as { content?: unknown }).content === "string"
      )
      .map((m: { role: "user" | "assistant"; content: string }) => ({
        role: m.role,
        content: m.content,
      }));

    if (history.length === 0) {
      return NextResponse.json(
        { error: "Please enter a question to ask Neelima's AI concierge." },
        { status: 400 }
      );
    }

    const result = await runProjectAssistantChat(history);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Assistant error";
    if (message === "GROQ_API_KEY_MISSING") {
      return NextResponse.json(
        {
          error:
            "AI Concierge is not configured yet (missing GROQ_API_KEY). You can still reach Neelima directly on WhatsApp.",
          missingApiKey: true,
        },
        { status: 503 }
      );
    }
    console.error("[assistant] Groq chat error:", message);
    return NextResponse.json(
      { error: "Unable to get a response right now. Please try again or chat on WhatsApp." },
      { status: 500 }
    );
  }
}
