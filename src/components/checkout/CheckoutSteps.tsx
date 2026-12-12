import { cn } from "@/lib/utils";

const steps = [
  { id: 1, label: "Delivery" },
  { id: 2, label: "Details" },
  { id: 3, label: "Pay" },
];

export function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="mb-6 flex items-center gap-1.5 sm:mb-8 sm:gap-3" aria-label="Checkout progress">
      {steps.map((step, index) => {
        const active = current === step.id;
        const done = current > step.id;
        return (
          <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold sm:h-8 sm:w-8 sm:text-xs",
                  active || done
                    ? "bg-accent text-white"
                    : "bg-brand-soft text-muted",
                )}
              >
                {done ? "✓" : step.id}
              </span>
              <span
                className={cn(
                  "truncate text-[11px] font-semibold sm:text-sm",
                  active ? "text-brand-deep" : done ? "hidden text-brand-deep min-[380px]:inline" : "hidden text-muted min-[380px]:inline",
                )}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span
                className={cn(
                  "h-0.5 min-w-2 flex-1 rounded-full",
                  done ? "bg-accent" : "bg-border",
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
