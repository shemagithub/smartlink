"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/CartProvider";
import { cn } from "@/lib/utils";

type Toast = {
  id: number;
  message: string;
  actionHref?: string;
  actionLabel?: string;
};

type ToastContextValue = {
  pushToast: (toast: Omit<Toast, "id">) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function ToastViewport({ toasts }: { toasts: Toast[] }) {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const cartCheckoutBar = pathname.startsWith("/cart") && itemCount > 0;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-3 sm:px-4 md:bottom-6",
        cartCheckoutBar
          ? "bottom-[calc(9.75rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(5.75rem+env(safe-area-inset-bottom))]",
      )}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl bg-accent px-3 py-3 text-sm text-white shadow-lg sm:px-4"
          role="status"
        >
          <span className="min-w-0 break-words">{toast.message}</span>
          {toast.actionHref && toast.actionLabel ? (
            <Link
              href={toast.actionHref}
              className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25"
            >
              {toast.actionLabel}
            </Link>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const pushToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = Date.now();
    setToasts((current) => [...current, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 2800);
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
