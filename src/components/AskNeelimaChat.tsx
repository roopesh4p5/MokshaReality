"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Loader2,
  MapPin,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { buildWhatsAppUrl, PROJECT_STATUS_META } from "@/lib/constants";
import type { AssistantProjectCard } from "@/lib/project-assistant";
import { AiMorphSphere } from "./AiMorphSphere";

interface UiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  projects?: AssistantProjectCard[];
  isError?: boolean;
}

const STARTER_PROMPTS = [
  "3 BHK in Whitefield under ₹2.5 Cr",
  "Upcoming pre-launch projects",
  "Ready to move luxury villas",
  "RERA verified apartments in Hebbal",
];

const WELCOME_MESSAGE: UiChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Namaste! I'm Neelima's AI Property Concierge for Moksha Realty. Ask me about Bengaluru apartments, villas, plotted developments, pre-launch prices, RERA status, or localities—and I'll pull live matches from our curated catalog.",
};

function renderFormattedLine(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <React.Fragment key={keyPrefix}>
      {parts.map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={`${keyPrefix}-${i}`} className="font-semibold text-[#141418]">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={`${keyPrefix}-${i}`}>{part}</React.Fragment>;
      })}
    </React.Fragment>
  );
}

function FormattedMessageText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-[#2A292E]">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        if (/^[-•*]\s+/.test(line.trim())) {
          const content = line.trim().replace(/^[-•*]\s+/, "");
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="text-[#8A6D3B] mt-0.5">•</span>
              <span>{renderFormattedLine(content, `l-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedLine(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

export function AskNeelimaChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<UiChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const msgCounterRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => clearTimeout(focusTimer);
  }, [open, messages, sending]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: UiChatMessage = {
      id: `u-${++msgCounterRef.current}`,
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome" && !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${++msgCounterRef.current}`,
            role: "assistant",
            content:
              data.error ||
              "I couldn't reach our property assistant right now. Please try again or message Neelima directly on WhatsApp.",
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${++msgCounterRef.current}`,
          role: "assistant",
          content: data.reply || "Here is what I found in our Bengaluru catalog.",
          projects: Array.isArray(data.projects) ? data.projects : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${++msgCounterRef.current}`,
          role: "assistant",
          content:
            "Network error while searching projects. Please check your connection or connect on WhatsApp.",
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleReset() {
    if (sending) return;
    setMessages([WELCOME_MESSAGE]);
    setInput("");
  }

  return (
    <>
      {/* Chat Drawer (expands smoothly from bottom-right orb position) */}
      <section
        aria-label="Ask Neelima AI Property Concierge"
        aria-hidden={!open}
        className={`fixed bottom-5 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[410px] h-[560px] max-h-[84vh] bg-[#FAF8F5] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden origin-bottom-right transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-[0.22] translate-y-4 pointer-events-none"
        }`}
      >
        {/* Header */}
        <div className="bg-[#121216] text-[#FAF8F5] pl-2.5 pr-3.5 py-2 border-b border-[#C8A46B]/40 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {open && <AiMorphSphere size={54} tight />}
            <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold leading-tight text-white truncate">
                  Ask Neelima
                </h2>
                <p className="text-[11px] text-[#C8A46B] truncate">
                  AI Concierge · Curated Bengaluru Projects
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                title="Switch to WhatsApp"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#134E3A] text-white text-[11px] font-semibold hover:bg-[#176148] transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleReset}
                title="New conversation"
                aria-label="Reset chat"
                className="p-1.5 rounded-full text-[#B7B0A4] hover:text-white hover:bg-[#1F1F26] transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close chat"
                aria-label="Close Ask Neelima chat"
                className="p-1.5 rounded-full text-[#B7B0A4] hover:text-white hover:bg-[#1F1F26] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                {msg.role === "user" ? (
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#121216] text-[#FAF8F5] px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm">
                    {msg.content}
                  </div>
                ) : (
                  <div className="max-w-[94%] space-y-2.5">
                    <div
                      className={`rounded-2xl rounded-bl-sm px-3.5 py-3 shadow-sm border ${
                        msg.isError
                          ? "bg-rose-50 border-rose-200"
                          : "bg-white border-[#E6DFD3]"
                      }`}
                    >
                      <FormattedMessageText text={msg.content} />
                      {msg.isError && (
                        <a
                          href={buildWhatsAppUrl()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#134E3A] text-white text-xs font-semibold hover:bg-[#176148]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Chat on WhatsApp
                        </a>
                      )}
                    </div>

                    {/* Tool-fetched Project Cards */}
                    {msg.projects && msg.projects.length > 0 && (
                      <div className="space-y-2">
                        {msg.projects.map((p) => {
                          const stageLabel =
                            PROJECT_STATUS_META[p.status]?.label ||
                            p.status.replace(/_/g, " ");
                          return (
                            <Link
                              key={p.id}
                              href={`/projects/${p.slug}`}
                              onClick={() => setOpen(false)}
                              className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-[#E6DFD3] hover:border-[#C8A46B] shadow-sm transition"
                            >
                              <div className="w-16 h-16 rounded-xl bg-[#1C1C22] overflow-hidden shrink-0 flex items-center justify-center">
                                {p.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={p.image}
                                    alt={p.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition"
                                  />
                                ) : (
                                  <Building2 className="w-5 h-5 text-[#C8A46B]" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A6D3B] truncate">
                                    {p.builderName} · {stageLabel}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8A6D3B] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                                </div>
                                <p className="font-display text-base font-semibold text-[#141418] truncate leading-tight">
                                  {p.title}
                                </p>
                                <p className="text-[11px] text-[#5D5850] flex items-center gap-1 truncate">
                                  <MapPin className="w-3 h-3 text-[#C8A46B] shrink-0" />
                                  {p.localityName} · {p.configurations}
                                </p>
                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="text-xs font-semibold text-[#121216]">
                                    {p.priceDisplay}
                                  </span>
                                  {p.reraStatus === "VERIFIED" && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 font-medium">
                                      <ShieldCheck className="w-3 h-3" /> RERA
                                    </span>
                                  )}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Quick Starter Prompts on fresh chat */}
            {messages.length === 1 && !sending && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] uppercase tracking-wider text-[#8A8377] font-semibold">
                  Try asking
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="px-3 py-1.5 rounded-full bg-white border border-[#E2DAD0] text-[11px] font-medium text-[#2A292E] hover:border-[#C8A46B] hover:bg-[#FAF6EE] transition text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-white border border-[#E6DFD3] px-3.5 py-2.5 text-xs text-[#5D5850] inline-flex items-center gap-2 shadow-sm">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8A46B]" />
                  Thinking...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 bg-white border-t border-[#E6DFD3] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              disabled={sending}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about projects, budget, locality, BHK..."
              className="flex-1 px-3.5 py-2.5 rounded-full border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm text-[#141418] focus:outline-none focus:border-[#C8A46B] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#121216] text-[#C8A46B] inline-flex items-center justify-center hover:bg-[#272730] disabled:opacity-40 transition shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
      </section>

      {/* Floating Orb Trigger Button (only visible when chat is closed) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open AI Property Assistant"
        aria-expanded={open}
        tabIndex={open ? -1 : 0}
        className={`fixed bottom-5 right-5 z-50 inline-flex items-center justify-center p-0 m-0 border-0 bg-transparent shadow-none focus:outline-none transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? "opacity-0 scale-50 pointer-events-none"
            : "opacity-100 scale-100 hover:scale-105 pointer-events-auto"
        }`}
      >
        {!open && <AiMorphSphere size={120} />}
      </button>
    </>
  );
}
