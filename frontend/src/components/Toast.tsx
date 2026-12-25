"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function ToastContainer() {
  const { toasts, dismissToast } = useAuth();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 md:right-5 left-4 sm:left-auto z-[1200] flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none">
      {toasts.map((toast) => {
        const tone =
          toast.type === "success"
            ? "bg-[#1E3A8A] text-white border-[#2EC4B6]"
            : toast.type === "error"
            ? "bg-rose-600 text-white border-rose-500"
            : "bg-[#1E3A8A] text-white border-[#F2C14E]/60";

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-float backdrop-blur-sm transition-all ${tone}`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            ) : toast.type === "error" ? (
              <AlertCircle size={18} className="text-white shrink-0 mt-0.5" />
            ) : (
              <Info size={18} className="text-amber-400 shrink-0 mt-0.5" />
            )}
            <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>
            <button
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100 transition-opacity shrink-0"
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
