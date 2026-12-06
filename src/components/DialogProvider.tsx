"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";

export type DialogTone = "default" | "danger" | "warning" | "success" | "info";

export interface ConfirmOptions {
  title: string;
  message: string;
  note?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger" | "warning";
}

export interface AlertOptions {
  title: string;
  message: string;
  note?: string;
  buttonLabel?: string;
  tone?: "info" | "success" | "warning" | "danger";
}

interface ActiveDialogState {
  kind: "confirm" | "alert";
  title: string;
  message: string;
  note?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone: DialogTone;
}

interface DialogContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<void>;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<ActiveDialogState | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const closeWith = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    if (resolverRef.current) {
      resolverRef.current(false);
    }
    setDialog({
      kind: "confirm",
      title: options.title,
      message: options.message,
      note: options.note,
      confirmLabel: options.confirmLabel || "Confirm",
      cancelLabel: options.cancelLabel || "Cancel",
      tone: options.tone || "default",
    });
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const alert = useCallback((options: AlertOptions): Promise<void> => {
    if (resolverRef.current) {
      resolverRef.current(false);
    }
    setDialog({
      kind: "alert",
      title: options.title,
      message: options.message,
      note: options.note,
      confirmLabel: options.buttonLabel || "OK",
      tone: options.tone || "info",
    });
    return new Promise<void>((resolve) => {
      resolverRef.current = () => resolve();
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeWith(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, closeWith]);

  const toneStyles = (() => {
    switch (dialog?.tone) {
      case "danger":
        return {
          iconBg: "bg-rose-100 text-rose-700 border-rose-200",
          confirmBtn: "bg-rose-700 text-white hover:bg-rose-800",
          Icon: AlertTriangle,
        };
      case "warning":
        return {
          iconBg: "bg-amber-100 text-amber-800 border-amber-200",
          confirmBtn: "bg-[#121216] text-[#FAF8F5] hover:bg-[#26262E]",
          Icon: ShieldAlert,
        };
      case "success":
        return {
          iconBg: "bg-emerald-100 text-emerald-800 border-emerald-200",
          confirmBtn: "bg-[#121216] text-[#FAF8F5] hover:bg-[#26262E]",
          Icon: CheckCircle2,
        };
      default:
        return {
          iconBg: "bg-[#FAF8F5] text-[#8A6D3B] border-[#E6DFD3]",
          confirmBtn: "bg-[#121216] text-[#FAF8F5] hover:bg-[#26262E]",
          Icon: Info,
        };
    }
  })();

  const Icon = toneStyles.Icon;

  return (
    <DialogContext.Provider value={{ confirm, alert }}>
      {children}

      {dialog && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => closeWith(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="moksha-dialog-title"
        >
          <div
            className="bg-white border border-[#E6DFD3] rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => closeWith(false)}
              aria-label="Close popup"
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#6E685F] hover:bg-[#FAF8F5] hover:text-[#141418] transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3.5 pr-6">
              <div
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${toneStyles.iconBg}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2
                  id="moksha-dialog-title"
                  className="font-display text-2xl font-semibold text-[#141418] leading-snug"
                >
                  {dialog.title}
                </h2>
                <p className="text-sm text-[#4A453E] leading-relaxed">{dialog.message}</p>
              </div>
            </div>

            {dialog.note && (
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs text-[#5D5850] leading-relaxed">
                {dialog.note}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              {dialog.kind === "confirm" && (
                <button
                  type="button"
                  onClick={() => closeWith(false)}
                  className="px-4 py-2.5 rounded-full border border-[#D8CFC0] bg-white text-xs font-semibold text-[#141418] hover:border-[#C8A46B] transition"
                >
                  {dialog.cancelLabel}
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => closeWith(true)}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold transition ${toneStyles.confirmBtn}`}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error("useDialog must be used inside <DialogProvider>");
  }
  return ctx;
}
