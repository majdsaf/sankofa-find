import { BadgeCheck, Clock } from "lucide-react";
import type { ReactNode } from "react";
import { verifiedLabel } from "@/lib/format";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white hover:bg-accent-deep",
  secondary: "border border-ink/25 bg-white text-ink hover:border-ink",
  ghost: "text-ink hover:bg-ink/5",
  danger: "border border-red-800/40 bg-white text-red-800 hover:border-red-800 hover:bg-red-50",
};
const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-12 px-6 text-base",
};

/** Class string shared by <button>, <a> and next/link so every action looks the same. */
export function buttonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string): string {
  return cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className);
}

export const inputStyles =
  "w-full rounded-md border border-ink/25 bg-white px-3.5 text-[15px] text-ink placeholder:text-ink/45 transition-colors hover:border-ink/50 focus:border-ink aria-[invalid=true]:border-red-700";

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, required, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold">
        {label}
        {required ? <span className="sr-only"> (required)</span> : null}
      </label>
      {hint ? (
        <p id={`${htmlFor}-hint`} className="text-sm text-ink/60">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm font-medium text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** A mainstream brand rendered struck through: the visual shorthand for "swap this out". */
export function SwappedBrand({ children, href }: { children: ReactNode; href?: string }) {
  const inner = (
    <s className="decoration-accent decoration-2 [text-decoration-skip-ink:none]">{children}</s>
  );
  const classes = "inline-flex rounded-full border border-ink/15 bg-paper px-2.5 py-0.5 text-sm text-ink/75";
  return href ? (
    <a href={href} className={cn(classes, "hover:border-ink hover:text-ink")}>
      {inner}
    </a>
  ) : (
    <span className={classes}>{inner}</span>
  );
}

export function VerifiedBadge({ date }: { date: Date }) {
  const { text, stale } = verifiedLabel(date);
  return stale ? (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-800">
      <Clock className="h-4 w-4" aria-hidden />
      Last verified {text}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-verify">
      <BadgeCheck className="h-4 w-4" aria-hidden />
      Verified {text}
    </span>
  );
}

export function SampleBadge() {
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">Sample listing</span>
  );
}
