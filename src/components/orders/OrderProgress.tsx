import { cn } from "@/lib/utils";
import {
  buildOrderTrackSteps,
  statusHeadline,
  statusMessage,
  type FulfillmentMethod,
} from "@/lib/order-tracking";

export function OrderProgress({
  paymentStatus,
  status,
  method = "delivery",
  compact = false,
}: {
  paymentStatus: string;
  status: string;
  method?: FulfillmentMethod;
  compact?: boolean;
}) {
  const steps = buildOrderTrackSteps({ paymentStatus, status, method });
  const headline = statusHeadline({ paymentStatus, status, method });
  const message = statusMessage({ paymentStatus, status, method });

  return (
    <div className={cn(!compact && "rounded-2xl border border-border bg-brand-soft/30 p-4 sm:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Order progress
          </p>
          <p className="mt-1 text-base font-bold text-brand-deep sm:text-lg">{headline}</p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
            paymentStatus === "paid" && status === "delivered"
              ? "bg-emerald-50 text-emerald-700"
              : paymentStatus === "failed" || status === "cancelled"
                ? "bg-red-50 text-red-700"
                : paymentStatus !== "paid"
                  ? "bg-amber-50 text-amber-800"
                  : "bg-sky-50 text-sky-800",
          )}
        >
          {headline}
        </span>
      </div>
      {!compact ? <p className="mt-2 text-sm text-muted">{message}</p> : null}

      <ol className={cn("mt-4", compact ? "space-y-2" : "space-y-3")}>
        {steps.map((step, index) => (
          <li key={step.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                  step.state === "done" && "bg-emerald-600 text-white",
                  step.state === "current" && "bg-accent text-white",
                  step.state === "failed" && "bg-red-600 text-white",
                  step.state === "upcoming" && "bg-white text-muted border border-border",
                )}
              >
                {step.state === "done" ? "✓" : step.state === "failed" ? "!" : index + 1}
              </span>
              {index < steps.length - 1 ? (
                <span
                  className={cn(
                    "mt-1 w-0.5 flex-1 min-h-4",
                    step.state === "done" ? "bg-emerald-400" : "bg-border",
                  )}
                />
              ) : null}
            </div>
            <div className={cn("pb-2", compact ? "pt-0.5" : "pt-0.5")}>
              <p
                className={cn(
                  "text-sm font-semibold",
                  step.state === "upcoming" ? "text-muted" : "text-brand-deep",
                )}
              >
                {step.label}
              </p>
              {!compact ? (
                <p className="mt-0.5 text-xs text-muted">{step.detail}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
