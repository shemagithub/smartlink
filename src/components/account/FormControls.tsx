"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EyeIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

export function EyeOffIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 3l18 18M10.1 10.2A2.6 2.6 0 0 0 12 14.6c.5 0 1-.1 1.4-.4M7.2 7.5C5 9 3.4 11.2 2.5 12c0 0 3.5 6.5 9.5 6.5 1.7 0 3.2-.4 4.5-1M10.8 5.6C11.2 5.5 11.6 5.5 12 5.5 18 5.5 21.5 12 21.5 12c-.4.7-1 1.7-1.8 2.7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5.5" y="11" width="13" height="9" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M8.5 11V8.5a3.5 3.5 0 0 1 7 0V11"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

const fieldShell =
  "group relative overflow-hidden rounded-2xl border border-[#c8d5e3] bg-[linear-gradient(180deg,#f7fafc_0%,#eef3f8_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition duration-200 focus-within:border-brand focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(10,47,82,0.12)]";

const fieldInput =
  "min-w-0 w-full flex-1 bg-transparent py-3.5 text-sm text-brand-deep outline-none placeholder:text-[#8a9aab]";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  leading?: ReactNode;
};

export function TextField({
  label,
  hint,
  leading,
  className,
  id,
  disabled,
  ...props
}: TextFieldProps) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-[13px] font-semibold tracking-wide text-brand-deep">
        {label}
      </label>
      <div
        className={cn(
          fieldShell,
          disabled && "cursor-not-allowed opacity-70",
          className,
        )}
      >
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-brand/70 transition group-focus-within:bg-accent" />
        <div className="flex items-center gap-2 px-3.5">
          {leading ? <span className="shrink-0 text-brand/70">{leading}</span> : null}
          <input id={fieldId} disabled={disabled} className={fieldInput} {...props} />
        </div>
      </div>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
  hint?: string;
  /** Dark theme variant for admin login. */
  tone?: "light" | "dark";
};

export function PasswordField({
  label,
  hint,
  className,
  id,
  tone = "light",
  disabled,
  ...props
}: PasswordFieldProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const [visible, setVisible] = useState(false);
  const dark = tone === "dark";

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={fieldId}
        className={cn(
          "block text-[13px] font-semibold tracking-wide",
          dark ? "text-white/70" : "text-brand-deep",
        )}
      >
        {label}
      </label>
      <div
        className={cn(
          "group relative overflow-hidden rounded-2xl border transition duration-200",
          dark
            ? "border-white/10 bg-[#111d31] focus-within:border-[#2f6fed]/70"
            : fieldShell,
          disabled && "cursor-not-allowed opacity-70",
          className,
        )}
      >
        {!dark ? (
          <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-brand/70 transition group-focus-within:bg-accent" />
        ) : null}
        <div className="flex items-center gap-2 px-3">
          <span
            className={cn(
              "shrink-0",
              dark ? "text-white/40" : "text-brand/70",
            )}
          >
            <LockIcon />
          </span>
          <input
            id={fieldId}
            type={visible ? "text" : "password"}
            disabled={disabled}
            className={cn(
              fieldInput,
              "py-3.5",
              dark && "text-white placeholder:text-white/30",
            )}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition active:scale-95",
              dark
                ? "text-white/55 hover:bg-white/8 hover:text-white"
                : "text-brand/70 hover:bg-brand-soft hover:text-brand",
            )}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            title={visible ? "Hide password" : "Show password"}
            tabIndex={0}
          >
            {visible ? <EyeOffIcon className="h-[18px] w-[18px]" /> : <EyeIcon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>
      {hint ? (
        <p className={cn("text-xs", dark ? "text-white/45" : "text-muted")}>{hint}</p>
      ) : null}
    </div>
  );
}
