"use client";

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";

export type ToastTone = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastApi {
  show: (toast: Omit<ToastItem, "id"> & { durationMs?: number }) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const TONE_META: Record<
  ToastTone,
  {
    borderClass: string;
    iconClass: string;
    Icon: typeof CheckCircle2;
    defaultDuration: number;
  }
> = {
  success: {
    borderClass: "border-[#C8A46B]/50",
    iconClass: "text-emerald-400",
    Icon: CheckCircle2,
    defaultDuration: 3800,
  },
  error: {
    borderClass: "border-rose-500/50",
    iconClass: "text-rose-400",
    Icon: AlertTriangle,
    defaultDuration: 5500,
  },
  warning: {
    borderClass: "border-amber-400/50",
    iconClass: "text-amber-300",
    Icon: ShieldAlert,
    defaultDuration: 4500,
  },
  info: {
    borderClass: "border-[#C8A46B]/40",
    iconClass: "text-[#C8A46B]",
    Icon: Info,
    defaultDuration: 3800,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    ({
      tone,
      title,
      description,
      durationMs,
    }: Omit<ToastItem, "id"> & { durationMs?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const timeout = durationMs ?? TONE_META[tone].defaultDuration;

      setToasts((prev) => [...prev.slice(-4), { id, tone, title, description }]);

      const timer = setTimeout(() => {
        dismiss(id);
      }, timeout);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      dismiss,
      success: (title, description) => show({ tone: "success", title, description }),
      error: (title, description) => show({ tone: "error", title, description }),
      warning: (title, description) => show({ tone: "warning", title, description }),
      info: (title, description) => show({ tone: "info", title, description }),
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed top-4 right-4 z-[130] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((item) => {
          const meta = TONE_META[item.tone];
          const Icon = meta.Icon;
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto bg-[#121216]/95 backdrop-blur-md text-[#FAF8F5] border ${meta.borderClass} rounded-2xl p-3.5 shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-150`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${meta.iconClass}`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#FAF8F5] leading-snug">
                  {item.title}
                </p>
                {item.description && (
                  <p className="text-[11px] text-[#CFC9BE] mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-full text-[#9E978B] hover:text-white hover:bg-white/10 transition shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside <ToastProvider>");
  }
  return ctx;
}
